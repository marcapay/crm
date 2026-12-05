// Webhook Oficial Direto — Evolution API v2.3.8 -> CRM Araújo Imóveis (MALU)
// URL de produção: https://crm.araujoimoveiscaratinga.com.br/api/evolution-webhook
import {
  checkEvolutionConnection,
  parseEvolutionWebhook,
  sendWhatsAppImage,
  sendWhatsAppLocation,
  sendWhatsAppText,
  verifyWebhookAuth,
} from './_malu/evolution.js';
import { processMaluTurn } from './_malu/engine.js';
import {
  acquireMessageLock,
  enqueueMessage,
  getOrCreateConversation,
  isBotSentMessage,
  isDuplicateMessage,
  loadMaluStore,
  markBotMessageSent,
  markHumanInitiatedOnCard,
  markMessageProcessed,
  processWaitingLeadTimeouts,
  releaseMessageLock,
  saveMaluStore,
} from './_malu/store.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-webhook-secret, webhook-authorization, apikey');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // GET — Monitoramento da conexão, fila e status da Malu (sem expor chaves!)
  if (req.method === 'GET') {
    const store = await loadMaluStore({ forceRefresh: true });
    const movedWaiting = processWaitingLeadTimeouts(store);
    if (movedWaiting.length > 0) {
      await saveMaluStore(store);
    }
    const evoHealth = await checkEvolutionConnection(store.config?.evolutionInstance);
    const queue = store.messageQueue || [];

    return res.status(200).json({
      ok: true,
      service: 'malu-evolution-webhook',
      agentEnabled: Boolean(store.config?.enabled),
      webhookAuthConfigured: Boolean(process.env.EVO_WEBHOOK_SECRET),
      evolution: evoHealth,
      queueStats: {
        total: queue.length,
        delivered: queue.filter((q) => q.status === 'delivered').length,
        failed: queue.filter((q) => q.status === 'failed').length,
        queued: queue.filter((q) => q.status === 'queued').length,
      },
      activeConversations: Object.keys(store.conversations || {}).length,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 1. Autenticação segura do Webhook
  const auth = verifyWebhookAuth(req);
  if (!auth.ok) {
    return res.status(401).json({ success: false, error: auth.error });
  }

  let lockedMessageId = '';
  try {
    const parsed = parseEvolutionWebhook(req.body);
    if (!parsed.valid) {
      return res.status(200).json({ success: true, ignored: true, reason: parsed.reason });
    }

    // Lock imediato contra execuções simultâneas do mesmo messageId
    if (parsed.messageId && !acquireMessageLock(parsed.messageId)) {
      return res.status(200).json({ success: true, ignored: true, reason: 'concurrent_duplicate_locked' });
    }
    lockedMessageId = parsed.messageId || '';

    const store = await loadMaluStore({ forceRefresh: true });
    const config = store.config;

    // 2. Ignorar grupos do WhatsApp por padrão
    if (parsed.isGroup && config.ignoreGroups !== false) {
      return res.status(200).json({ success: true, ignored: true, reason: 'group_ignored' });
    }

    if (!parsed.phone) {
      return res.status(200).json({ success: true, ignored: true, reason: 'invalid_phone' });
    }

    // 3. Controle persistente de idempotência pelo messageId (gravado ANTES do processamento)
    if (parsed.messageId && isDuplicateMessage(store, parsed.messageId)) {
      return res.status(200).json({ success: true, ignored: true, reason: 'duplicate_message' });
    }
    if (parsed.messageId) {
      markMessageProcessed(store, parsed.messageId);
      await saveMaluStore(store);
    }

    // 4. Prevenção de loops + detecção de resposta humana fora da plataforma (fromMe === true)
    if (parsed.fromMe) {
      if (parsed.messageId && isBotSentMessage(store, parsed.messageId)) {
        await saveMaluStore(store);
        return res.status(200).json({ success: true, ignored: true, reason: 'bot_echo_prevented' });
      }

      const conv = getOrCreateConversation(store, parsed.phone, { remoteJid: parsed.remoteJid });
      // Verifica se o fromMe é eco da própria resposta recém-enviada pela Malu (race condition da Evolution)
      const normIncoming = String(parsed.text || '').trim().toLowerCase();
      const nowMs = Date.now();
      const recentReplyTexts = Array.isArray(conv?.lastBotReplyTexts) ? conv.lastBotReplyTexts : [];
      const recentBotEcho =
        conv &&
        ((parsed.mediaType === 'location' || parsed.mediaType === 'image') &&
          nowMs - Number(conv.lastBotReplyAt || 0) < 120_000) ||
        (conv &&
          normIncoming &&
          ((conv.lastBotReplyText &&
            conv.lastBotReplyText.trim().toLowerCase() === normIncoming &&
            nowMs - Number(conv.lastBotReplyAt || 0) < 120_000) ||
            (recentReplyTexts.some((t) => String(t || '').trim().toLowerCase() === normIncoming) &&
              nowMs - Number(conv.lastBotReplyAt || 0) < 120_000) ||
            (conv.messages || [])
              .slice(-10)
              .some(
                (m) =>
                  m.sender === 'malu' &&
                  String(m.text || '').trim().toLowerCase() === normIncoming &&
                  nowMs - new Date(m.timestamp || 0).getTime() < 120_000
              )));

      if (recentBotEcho) {
        if (parsed.messageId) markBotMessageSent(store, parsed.messageId);
        await saveMaluStore(store);
        return res.status(200).json({ success: true, ignored: true, reason: 'bot_echo_text_prevented' });
      }

      // Resposta humana real enviada fora da plataforma (WhatsApp Web / celular)
      if (conv) {
        if (parsed.text) {
          conv.messages.push({
            id: parsed.messageId || `m_human_${Date.now()}`,
            sender: 'human',
            text: parsed.text,
            timestamp: new Date().toISOString(),
          });
        }
        if (config.disableOutside !== false || config.pauseOnHuman !== false) {
          conv.humanPaused = true;
          conv.status = 'human_paused';
          conv.assumedBy = conv.assumedBy || 'Atendimento Externo (WhatsApp)';
          conv.assumedAt = new Date().toISOString();
        }
        conv.updatedAt = new Date().toISOString();
        // Se atendente humano iniciou tratativa de um card em "Novos Leads", avança o MESMO card para "Em Qualificação"
        markHumanInitiatedOnCard(store, {
          phone: parsed.phone,
          operatorName: conv.assumedBy || null,
        });
      }
      await saveMaluStore(store);
      return res.status(200).json({
        success: true,
        action: 'human_outside_detected_agent_paused',
        phone: parsed.phone,
      });
    }

    // 5. Mensagem do cliente recebida (!fromMe)
    if (!parsed.text) {
      await saveMaluStore(store);
      return res.status(200).json({ success: true, ignored: true, reason: 'empty_text' });
    }

    // Trava física anti-loop (circuit breaker): impede responder duas vezes ao mesmo texto do mesmo número em < 15s
    const existingConv = store.conversations?.[parsed.phone];
    const nowTs = Date.now();
    if (
      existingConv &&
      existingConv.lastInboundText &&
      existingConv.lastInboundText.trim().toLowerCase() === parsed.text.trim().toLowerCase() &&
      nowTs - Number(existingConv.lastInboundAt || 0) < 15_000
    ) {
      return res.status(200).json({ success: true, ignored: true, reason: 'duplicate_text_cooldown' });
    }

    const queueEntry = enqueueMessage(store, {
      phone: parsed.phone,
      remoteJid: parsed.remoteJid,
      direction: 'inbound',
      status: 'processing',
      attempts: 1,
      text: parsed.text,
    });

    // Se a Malu ainda NÃO foi ativada em produção pelo administrador, apenas registra histórico sem responder
    if (!config.enabled) {
      const conv = getOrCreateConversation(store, parsed.phone, {
        name: parsed.pushName || 'Cliente',
        remoteJid: parsed.remoteJid,
      });
      if (conv) {
        conv.lastInboundText = parsed.text;
        conv.lastInboundAt = nowTs;
        conv.messages.push({
          id: parsed.messageId || `m_in_${Date.now()}`,
          sender: 'contact',
          text: parsed.text,
          timestamp: new Date().toISOString(),
        });
        conv.updatedAt = new Date().toISOString();
      }
      queueEntry.status = 'skipped';
      queueEntry.error = 'Malu desativada em produção (aguardando ativação do administrador).';
      queueEntry.updatedAt = new Date().toISOString();
      await saveMaluStore(store);

      return res.status(200).json({
        success: true,
        agentEnabled: false,
        queued: true,
        message: 'Mensagem registrada; atendimento automático da Malu desativado.',
      });
    }

    // 6. Processar turno no motor da Malu
    const result = await processMaluTurn({
      store,
      phone: parsed.phone,
      name: parsed.pushName || 'Cliente',
      text: parsed.text,
      remoteJid: parsed.remoteJid,
      origin: 'whatsapp',
      messageId: parsed.messageId || '',
      dryRun: false,
    });

    if (result.conversation) {
      result.conversation.lastInboundText = parsed.text;
      result.conversation.lastInboundAt = nowTs;
    }

    if (result.skipped) {
      queueEntry.status = 'skipped';
      queueEntry.error = result.reason;
      queueEntry.updatedAt = new Date().toISOString();
      await saveMaluStore(store);
      return res.status(200).json({
        success: true,
        skipped: true,
        reason: result.reason,
        returnAlert: result.returnAlert || null,
      });
    }

    // 7. Se houver notificação ao especialista, tenta encaminhar ANTES de confirmar ao cliente
    // (evita afirmar falsamente que encaminhou caso o envio da notificação falhe)
    let notificationDelivery = null;
    let finalReplyText = result.replyText;
    if (result.specialistNotification && result.specialistNotification.willSend) {
      const notifRes = await sendWhatsAppText({
        to: result.specialistNotification.targetPhone,
        text: result.specialistNotification.message,
        instanceOverride: config.evolutionInstance || parsed.instance,
        provider: config.whatsappProvider || 'evolution',
      });
      if (notifRes.ok && notifRes.messageId) {
        markBotMessageSent(store, notifRes.messageId);
      }
      notificationDelivery = {
        ok: notifRes.ok,
        targetName: result.specialistNotification.targetName,
        error: notifRes.error || null,
      };
      if (!notifRes.ok && /encaminhei/i.test(finalReplyText || '')) {
        finalReplyText = `Anotei sua solicitação de atendimento humano, mas ocorreu uma instabilidade ao notificar o responsável agora. Por favor, aguarde um instante que nossa equipe atenderá você por aqui.`;
      }
    }

    queueEntry.replyText = finalReplyText;

    const actionsToSend =
      Array.isArray(result.replyActions) && result.replyActions.length > 0
        ? result.replyActions
        : [{ type: 'text', text: finalReplyText }];

    // Persiste todos os textos ANTES do envio para neutralizar race condition do webhook fromMe
    if (result.conversation) {
      result.conversation.lastBotReplyText = finalReplyText;
      result.conversation.lastBotReplyTexts = actionsToSend
        .filter((a) => a.type === 'text' || a.caption)
        .map((a) => a.text || a.caption);
      result.conversation.lastBotReplyAt = Date.now();
    }
    await saveMaluStore(store);

    // 8. Enviar uma mensagem por vez com pequeno intervalo natural (evita disparo simultâneo)
    const isTestEnv = process.env.MALU_STORE_MODE === 'memory' || process.env.NODE_ENV === 'test';
    const pauseBetween = (ms) => (isTestEnv ? Promise.resolve() : new Promise((r) => setTimeout(r, ms)));

    let sendRes = { ok: true, error: null };
    const targetTo = parsed.remoteJid || parsed.phone;
    const targetInst = config.evolutionInstance || parsed.instance;

    for (let i = 0; i < actionsToSend.length; i++) {
      if (i > 0) {
        await pauseBetween(1800);
      }
      const action = actionsToSend[i];
      let stepRes;
      if (action.type === 'location') {
        stepRes = await sendWhatsAppLocation({
          to: targetTo,
          latitude: action.latitude,
          longitude: action.longitude,
          name: action.name,
          address: action.address,
          instanceOverride: targetInst,
        });
      } else if (action.type === 'image' && action.mediaUrl) {
        stepRes = await sendWhatsAppImage({
          to: targetTo,
          mediaUrl: action.mediaUrl,
          caption: action.caption || '',
          instanceOverride: targetInst,
        });
      } else {
        stepRes = await sendWhatsAppText({
          to: targetTo,
          text: action.text,
          instanceOverride: targetInst,
          provider: config.whatsappProvider || 'evolution',
          linkPreview: Boolean(action.linkPreview),
        });
      }

      if (stepRes.ok && stepRes.messageId) {
        markBotMessageSent(store, stepRes.messageId);
      }
      if (!stepRes.ok) {
        sendRes = stepRes;
      }
    }

    if (sendRes.ok) {
      queueEntry.status = 'delivered';
      queueEntry.error = null;
    } else {
      queueEntry.status = 'failed';
      queueEntry.error = sendRes.error || 'Falha no envio via Evolution API';
    }
    queueEntry.updatedAt = new Date().toISOString();

    await saveMaluStore(store);

    return res.status(200).json({
      success: true,
      delivered: sendRes.ok,
      deliveryError: sendRes.ok ? null : sendRes.error,
      queueId: queueEntry.id,
      kanbanUpdate: result.kanbanUpdate,
      returnAlert: result.returnAlert || null,
      maturity: result.maturity,
      notificationDelivery,
    });
  } catch (err) {
    console.error('[EVOLUTION WEBHOOK] Critical error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Erro interno ao processar webhook da Evolution',
    });
  } finally {
    releaseMessageLock(lockedMessageId);
  }
}

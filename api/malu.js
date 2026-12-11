// API Unificada da MALU | Configurações, Simulador (dryRun), Controle de Atendimento Humano e Fila
import { checkEvolutionConnection, sendWhatsAppText } from './_malu/evolution.js';
import { processMaluTurn, resolveAgentName } from './_malu/engine.js';
import { MALU_KEY_CONTROL_RULE, MALU_PIPELINES } from './_malu/prompt.js';
import { getServerAiConfig, getServerOpenAiKey } from './_lib/aiConfig.js';
import {
  applyManualKanbanMove,
  assignKanbanCardResponsible,
  getDefaultMaluConfig,
  getOrCreateConversation,
  loadMaluStore,
  markBotMessageSent,
  markHumanInitiatedOnCard,
  markReturnAlertRead,
  normalizePhone,
  processWaitingLeadTimeouts,
  resetMaluContactState,
  restoreMaluContactState,
  saveMaluConfigDirect,
  saveMaluStore,
} from './_malu/store.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    // Fast-path: Extração de dados de imóvel por IA usando a chave OpenAI centralizada no servidor do CRM
    if (req.method === 'POST' && req.body?.action === 'ai_extract') {
      const { systemPrompt, text, images = [], model } = req.body || {};
      const cfg = await getServerAiConfig();
      const apiKey = (cfg.openaiApiKey || '').trim();

      if (!apiKey) {
        return res.status(503).json({
          success: false,
          error: 'Chave OpenAI do servidor não configurada.',
        });
      }

      const userContent = [{ type: 'text', text: String(text || '').slice(0, 30000) }];
      const safeImages = Array.isArray(images) ? images.slice(0, 4) : [];
      for (const imgUrl of safeImages) {
        if (typeof imgUrl === 'string' && (imgUrl.startsWith('data:image/') || imgUrl.startsWith('http'))) {
          userContent.push({
            type: 'image_url',
            image_url: { url: imgUrl, detail: 'low' },
          });
        }
      }

      const targetModel = String(model || cfg.model || 'gpt-4o').trim();
      const callOpenAi = async (mdl) => {
        const resAi = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: mdl,
            messages: [
              { role: 'system', content: String(systemPrompt || 'Extraia os dados do imóvel em JSON.') },
              { role: 'user', content: userContent.length === 1 ? userContent[0].text : userContent },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.1,
          }),
        });
        return resAi;
      };

      let aiRes = await callOpenAi(targetModel);
      if (!aiRes.ok && targetModel !== 'gpt-4o-mini') {
        aiRes = await callOpenAi('gpt-4o-mini');
      }

      if (!aiRes.ok) {
        const errBody = await aiRes.text().catch(() => '');
        console.warn('[API /api/malu ai_extract] OpenAI error:', aiRes.status, errBody.slice(0, 200));
        return res.status(502).json({
          success: false,
          error: `Erro na API OpenAI (${aiRes.status}).`,
        });
      }

      const aiJson = await aiRes.json();
      const content = aiJson?.choices?.[0]?.message?.content;
      if (!content) {
        return res.status(502).json({ success: false, error: 'Resposta vazia da OpenAI.' });
      }

      const parsed = JSON.parse(content);
      return res.status(200).json({
        success: true,
        provider: 'openai',
        model: aiJson.model || targetModel,
        data: parsed,
      });
    }

    const store = await loadMaluStore({ forceRefresh: true });

    if (req.method === 'GET') {
      const action = String(req.query?.action || 'config');

      if (action === 'health') {
        const evo = await checkEvolutionConnection(store.config?.evolutionInstance);
        const queue = store.messageQueue || [];
        const serverOpenAiKey = await getServerOpenAiKey();
        return res.status(200).json({
          success: true,
          agentEnabled: Boolean(store.config?.enabled),
          openaiConfigured: Boolean(serverOpenAiKey),
          evolutionApiKeyConfigured: Boolean((process.env.EVO_API_KEY || '').trim()),
          webhookSecretConfigured: Boolean((process.env.EVO_WEBHOOK_SECRET || '').trim()),
          webhookUrl: `${(store.config?.crmBaseUrl || 'https://crm.araujoimoveiscaratinga.com.br').replace(/\/+$/, '')}/api/evolution-webhook`,
          evolution: evo,
          queue: {
            total: queue.length,
            delivered: queue.filter((q) => q.status === 'delivered').length,
            failed: queue.filter((q) => q.status === 'failed').length,
            recentFailures: queue.filter((q) => q.status === 'failed').slice(-10),
          },
        });
      }

      if (action === 'conversations') {
        const movedWaiting = processWaitingLeadTimeouts(store);
        if (movedWaiting.length > 0) {
          await saveMaluStore(store);
        }
        const isSimulatorConv = (c) => {
          if (!c) return true;
          const orig = String(c.origin || '').toLowerCase();
          const phone = String(c.phone || '').replace(/\D/g, '');
          return Boolean(
            c.isSimulator ||
            orig === 'simulador' ||
            orig === 'site_simulador' ||
            phone === '5533900000000' ||
            phone === '5533900009999'
          );
        };
        const list = Object.values(store.conversations || {})
          .filter((c) => !isSimulatorConv(c))
          .sort(
            (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
          );
        return res.status(200).json({
          success: true,
          conversations: list,
          kanbanCards: Array.isArray(store.kanbanCards) ? store.kanbanCards : [],
          returnAlerts: Array.isArray(store.returnAlerts) ? store.returnAlerts : [],
          movedToWaitingCount: movedWaiting.length,
          siteLeadsCount: Object.keys(store.siteLeads || {}).length,
        });
      }

      if (action === 'kanban') {
        const movedWaiting = processWaitingLeadTimeouts(store);
        if (movedWaiting.length > 0) {
          await saveMaluStore(store);
        }
        return res.status(200).json({
          success: true,
          kanbanCards: Array.isArray(store.kanbanCards) ? store.kanbanCards : [],
          returnAlerts: Array.isArray(store.returnAlerts) ? store.returnAlerts : [],
          movedToWaitingCount: movedWaiting.length,
        });
      }

      if (action === 'check_waiting_leads') {
        const nowMs = req.query?.nowMs ? Number(req.query.nowMs) : Date.now();
        const movedWaiting = processWaitingLeadTimeouts(store, { nowMs });
        if (movedWaiting.length > 0) {
          await saveMaluStore(store);
        }
        return res.status(200).json({
          success: true,
          movedCount: movedWaiting.length,
          movedCardIds: movedWaiting.map((c) => c.id),
          timeoutHours: Number(store.config?.waitingLeadTimeoutHours ?? 24),
        });
      }

      if (action === 'alerts') {
        return res.status(200).json({
          success: true,
          returnAlerts: Array.isArray(store.returnAlerts) ? store.returnAlerts : [],
        });
      }

      // Default: config (nunca retorna segredos)
      const activeConfig = { ...getDefaultMaluConfig(), ...(store.config || {}) };
      if (activeConfig.isDefault && activeConfig.behaviorPrompt && !/CONTROLE DE CHAVES/i.test(activeConfig.behaviorPrompt)) {
        activeConfig.behaviorPrompt = `${activeConfig.behaviorPrompt.trim()}\n\n${MALU_KEY_CONTROL_RULE}`;
      }
      return res.status(200).json({
        success: true,
        config: activeConfig,
        pipelines: MALU_PIPELINES,
        webhookUrl: `${(activeConfig.crmBaseUrl || 'https://crm.araujoimoveiscaratinga.com.br').replace(/\/+$/, '')}/api/evolution-webhook`,
      });
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const action = String(body.action || '');

      // 1. Salvar configurações da tela Configurações > Agente
      if (action === 'save_config') {
        const incoming = body.config || {};
        // Nunca aceita nem persiste chaves de API enviadas pelo frontend
        const {
          apiKey: _ignored1,
          openAiApiKey: _ignored2,
          evoApiKey: _ignored3,
          ...safeIncoming
        } = incoming;

        const nextConfig = {
          ...getDefaultMaluConfig(),
          ...(store.config || {}),
          ...safeIncoming,
          isDefault: false,
          updatedAt: safeIncoming.updatedAt || new Date().toISOString(),
        };
        nextConfig.agentName = resolveAgentName(nextConfig);
        store.config = nextConfig;

        const directSaved = await saveMaluConfigDirect(store.config);
        await saveMaluStore(store, { force: true });
        return res.status(200).json({
          success: true,
          cloudSynced: Boolean(directSaved || !store._isTransientFallback),
          message: 'Configurações da Malu salvas com sucesso.',
          config: store.config,
        });
      }

      // 2. Simulador da Aba TESTE (100% dryRun — nunca envia WhatsApp real!)
      if (action === 'simulate') {
        const text = String(body.text || '').trim();
        if (!text) {
          return res.status(400).json({ success: false, error: 'Texto de simulação obrigatório.' });
        }

        const simPhone = normalizePhone(body.simPhone || '5533900000000');
        const resetSession = body.reset === true;

        // Trabalha em clone isolado ou sessão de teste dedicada (nunca afeta clientes reais)
        const simStore = {
          ...store,
          config: {
            ...store.config,
            ...(body.configOverride || {}),
          },
          conversations: {
            [simPhone]: resetSession
              ? undefined
              : store.conversations?.[simPhone]
                ? JSON.parse(JSON.stringify(store.conversations[simPhone]))
                : undefined,
          },
          siteLeads: store.siteLeads || {},
        };
        if (!simStore.conversations[simPhone]) delete simStore.conversations[simPhone];

        const result = await processMaluTurn({
          store: simStore,
          phone: simPhone,
          name: body.simName || 'Cliente Teste (Simulador)',
          text,
          origin: body.siteContext ? 'site_simulador' : 'simulador',
          messageId: body.messageId || '',
          dryRun: true,
          siteContextOverride: body.siteContext || null,
        });

        // Persiste apenas a sessão isolada de teste (marcada como simulador para nunca vazar em Prospectos/Clientes)
        store.conversations = store.conversations || {};
        if (simStore.conversations[simPhone]) {
          simStore.conversations[simPhone].isSimulator = true;
        }
        store.conversations[simPhone] = simStore.conversations[simPhone];
        await saveMaluStore(store);

        return res.status(200).json({
          success: true,
          dryRun: true,
          replyText: result.replyText,
          replyActions: result.replyActions || [{ type: 'text', text: result.replyText, linkPreview: false }],
          contactDestination: result.contactDestination || null,
          humanRequestCount: Number(result.humanRequestCount || 0),
          intent: result.intent,
          maturity: result.maturity,
          profile: result.profile,
          exactProperty: result.exactProperty,
          compatibleProperties: (result.compatibleProperties || []).map((p) => ({
            code: p.code,
            title: p.title,
            neighborhood: p.neighborhood,
            city: p.city,
            price: p.price,
            transaction: p.transaction,
          })),
          demandRegistered: result.demandRegistered,
          kanbanUpdate: result.kanbanUpdate,
          specialistNotificationPreview: result.specialistNotification || null,
        });
      }

      // 3. Limpar sessão do simulador
      if (action === 'reset_simulator') {
        const simPhone = normalizePhone(body.simPhone || '5533900000000');
        if (store.conversations && store.conversations[simPhone]) {
          delete store.conversations[simPhone];
          await saveMaluStore(store);
        }
        return res.status(200).json({ success: true, message: 'Sessão de teste reiniciada.' });
      }

      // 4. Controle de Atendimento Humano (Assumir / Pausar / Reativar / Atribuir Corretor)
      if (action === 'handoff_control') {
        const phone = normalizePhone(body.phone || '');
        const mode = String(body.mode || 'pause'); // pause | resume | assign
        const operatorName = String(body.operatorName || 'Corretor').trim();

        if (!phone) {
          return res.status(400).json({ success: false, error: 'Telefone obrigatório.' });
        }

        const conv = getOrCreateConversation(store, phone, { name: body.clientName || 'Cliente' });
        if (mode === 'pause') {
          conv.humanPaused = true;
          conv.status = 'human_paused';
          conv.assumedBy = operatorName;
          conv.assumedAt = new Date().toISOString();
          if (body.assignedBroker) conv.assignedBroker = body.assignedBroker;
        } else if (mode === 'resume') {
          conv.humanPaused = false;
          conv.status = 'active';
          conv.resumedBy = operatorName;
          conv.resumedAt = new Date().toISOString();
        } else if (mode === 'assign') {
          conv.assignedBroker = body.assignedBroker || operatorName;
          if (body.assignedUserId) conv.assignedUserId = body.assignedUserId;
          if (body.assignedUserEmail) conv.assignedUserEmail = String(body.assignedUserEmail).trim().toLowerCase();
          if (body.assignedBrokerPhone) conv.assignedBrokerPhone = normalizePhone(body.assignedBrokerPhone);
          assignKanbanCardResponsible(store, {
            phone,
            assignedBroker: conv.assignedBroker,
            assignedUserId: conv.assignedUserId || null,
            assignedUserEmail: conv.assignedUserEmail || null,
          });
        }

        if (mode === 'pause') {
          markHumanInitiatedOnCard(store, {
            phone,
            operatorName: body.assignedBroker || operatorName,
            userId: body.assignedUserId || null,
            userEmail: body.assignedUserEmail || null,
          });
          if (body.assignedBroker || body.assignedUserId || body.assignedUserEmail) {
            assignKanbanCardResponsible(store, {
              phone,
              assignedBroker: body.assignedBroker || operatorName,
              assignedUserId: body.assignedUserId || null,
              assignedUserEmail: body.assignedUserEmail || null,
            });
          }
        }

        conv.updatedAt = new Date().toISOString();
        await saveMaluStore(store);

        return res.status(200).json({
          success: true,
          phone,
          humanPaused: conv.humanPaused,
          assumedBy: conv.assumedBy,
          assignedBroker: conv.assignedBroker,
          status: conv.status,
        });
      }

      // 4B. Registrar movimentação manual de card no Kanban (preserva contra sobrescrita da Malu)
      if (action === 'manual_move_card') {
        const updatedCard = applyManualKanbanMove(store, {
          cardId: body.cardId,
          phone: body.phone,
          targetColumn: body.targetColumn,
          pipelineId: body.pipelineId,
          pipelineName: body.pipelineName,
        });
        await saveMaluStore(store);
        return res.status(200).json({ success: true, card: updatedCard });
      }

      // 4C. Marcar alerta interno de retorno de lead qualificado como lido
      if (action === 'mark_alert_read') {
        const updatedAlert = markReturnAlertRead(store, {
          alertId: body.alertId,
          cardId: body.cardId,
          phone: body.phone,
          userId: body.userId,
          userEmail: body.userEmail,
          userName: body.userName,
        });
        await saveMaluStore(store);
        return res.status(200).json({ success: true, alert: updatedAlert });
      }

      // 4D. Atribuir responsável a um card no Kanban
      if (action === 'assign_card_responsible') {
        const updatedCard = assignKanbanCardResponsible(store, {
          cardId: body.cardId,
          phone: body.phone,
          assignedBroker: body.assignedBroker,
          assignedUserId: body.assignedUserId,
          assignedUserEmail: body.assignedUserEmail,
        });
        await saveMaluStore(store);
        return res.status(200).json({ success: true, card: updatedCard });
      }

      // 4E. Reset reversível e restrito a UM ÚNICO contato (preserva mensagens, cards, clientes e histórico)
      if (action === 'reset_contact_state') {
        if (body.confirmContactReset !== true) {
          return res.status(400).json({
            success: false,
            error: 'Confirmação explícita (confirmContactReset: true) obrigatória.',
          });
        }
        const resetRes = resetMaluContactState(store, {
          phone: body.phone,
          instance: body.instance || null,
          reason: body.reason || 'manual_test_reset',
        });
        if (!resetRes.ok) {
          return res.status(400).json({ success: false, error: resetRes.error });
        }
        await saveMaluStore(store);
        return res.status(200).json({ success: true, ...resetRes });
      }

      // 4F. Restaurar estado arquivado de um contato (reversão do reset)
      if (action === 'restore_contact_state') {
        const restoreRes = restoreMaluContactState(store, { phone: body.phone });
        if (!restoreRes.ok) {
          return res.status(400).json({ success: false, error: restoreRes.error });
        }
        await saveMaluStore(store);
        return res.status(200).json({ success: true, ...restoreRes });
      }

      // 5. Reprocessar mensagens com falha na fila persistente
      if (action === 'retry_queue') {
        const failedItems = (store.messageQueue || []).filter((q) => q.status === 'failed' && q.replyText);
        let retried = 0;
        let delivered = 0;

        for (const item of failedItems.slice(0, 10)) {
          retried += 1;
          item.attempts = (item.attempts || 0) + 1;
          const sendRes = await sendWhatsAppText({
            to: item.remoteJid || item.phone,
            text: item.replyText,
            instanceOverride: store.config?.evolutionInstance,
            provider: store.config?.whatsappProvider || 'evolution',
          });
          if (sendRes.ok) {
            if (sendRes.messageId) markBotMessageSent(store, sendRes.messageId);
            item.status = 'delivered';
            item.error = null;
            delivered += 1;
          } else {
            item.error = sendRes.error || 'Falha no reenvio';
          }
          item.updatedAt = new Date().toISOString();
        }

        await saveMaluStore(store);
        return res.status(200).json({ success: true, retried, delivered });
      }

      return res.status(400).json({ success: false, error: 'Ação inválida.' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[API /api/malu] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Erro interno' });
  }
}

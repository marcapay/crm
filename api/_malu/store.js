// Persistência em nuvem e memória para a central de relacionamento MALU | Araújo Imóveis
import {
  MALU_DEFINITIVE_PROMPT,
  MALU_DEFAULT_GREETING,
  MALU_DEFAULT_KNOWLEDGE,
  MALU_DEFAULT_ROUTING_RULES,
  MALU_DEFAULT_SPECIALIST_OFFER,
} from './prompt.js';

const BUCKET_ID = process.env.KV_BUCKET_ID || 'araujo_imoveis_crm_users_v2';
const MALU_STORE_PTR_KEY = 'araujo_malu_store_ptr_v1';

function encodeBase64Url(str) {
  return Buffer.from(str, 'utf-8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

function decodeBase64Url(safeStr) {
  if (!safeStr) return '';
  const clean = safeStr.replace(/"/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  return Buffer.from(padded, 'base64').toString('utf-8');
}

export function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }
  return digits;
}

export function getDefaultMaluConfig() {
  return {
    agentName: 'Malu',
    companyName: 'Araújo Imóveis',
    // Segurança operacional: inicia DESATIVADA em produção até validação e autorização do administrador
    enabled: false,
    provider: 'openai',
    model: process.env.MALU_OPENAI_MODEL || 'gpt-4o-mini',
    temperature: 0.35,
    maxTokens: 380,
    maxHistory: 20,
    splitResponses: false,
    disableOutside: true,
    ignoreGroups: true,
    pauseOnHuman: true,
    routeMode: 'ai',
    greetingMessage: MALU_DEFAULT_GREETING,
    specialistOfferMessage: MALU_DEFAULT_SPECIALIST_OFFER,
    behaviorPrompt: MALU_DEFINITIVE_PROMPT,
    knowledgeText: MALU_DEFAULT_KNOWLEDGE,
    routingRules: MALU_DEFAULT_ROUTING_RULES,
    // Configurável no CRM — nunca fixado em código
    specialistNotifyPhone: process.env.MALU_SPECIALIST_PHONE || '',
    specialistNotifyName: process.env.MALU_SPECIALIST_NAME || 'Marcelo',
    crmBaseUrl: process.env.NEXT_PUBLIC_CRM_URL || 'https://crm.araujoimoveiscaratinga.com.br',
    // Informações do escritório / retirada de chaves (configuráveis via /api/malu save_config)
    officeHours: '8h às 18h',
    officeAddress: 'Rua Raul Soares, nº 171, Centro de Caratinga',
    officeReference: 'prédio amarelo ao lado da Prefeitura Municipal de Caratinga',
    officeLocationName: 'Araújo Imóveis',
    officeLocationAddress: 'Rua Raul Soares, 171 - Centro, Caratinga - MG',
    officeLatitude: -19.7892,
    officeLongitude: -42.1434,
    officeMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Rua+Raul+Soares%2C+171%2C+Centro%2C+Caratinga%2C+MG',
    officePhotoUrl: '', // URL pública da foto do prédio amarelo (pendente de envio)
    whatsappProvider: 'evolution', // pronto para migração futura: 'meta_cloud'
    evolutionInstance: process.env.EVO_INSTANCE || 'araujo-imoveis',
    updatedAt: new Date().toISOString(),
  };
}

function createEmptyStore() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    config: getDefaultMaluConfig(),
    conversations: {}, // keyed by normalized phone
    kanbanCards: [], // persistência real dos cards do Kanban no backend (funciona mesmo com aba fechada)
    siteLeads: {}, // keyed by normalized phone or refCode
    processedMessageIds: {}, // messageId -> timestampMs
    sentBotMessageIds: {}, // messageId -> timestampMs (prevenção de loops)
    messageQueue: [], // fila persistente de mensagens com status de entrega
  };
}

let memoryStore = null;

export function resetMemoryStoreForTests() {
  memoryStore = createEmptyStore();
  return memoryStore;
}

function isMemoryOnlyMode() {
  return process.env.MALU_STORE_MODE === 'memory' || process.env.NODE_ENV === 'test';
}

export async function loadMaluStore({ forceRefresh = false } = {}) {
  if (isMemoryOnlyMode()) {
    if (!memoryStore) memoryStore = createEmptyStore();
    return memoryStore;
  }

  if (memoryStore && !forceRefresh) {
    return memoryStore;
  }

  try {
    const ptrRes = await fetch(
      `https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/${MALU_STORE_PTR_KEY}`,
      { cache: 'no-store' }
    );
    if (ptrRes.ok) {
      const raw = await ptrRes.text();
      if (raw && raw !== '""' && raw !== '"null"' && raw !== 'null') {
        const url = decodeBase64Url(raw);
        if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
          const dataRes = await fetch(url, { cache: 'no-store' });
          if (dataRes.ok) {
            const parsed = await dataRes.json();
            if (parsed && typeof parsed === 'object') {
              memoryStore = {
                ...createEmptyStore(),
                ...parsed,
                config: {
                  ...getDefaultMaluConfig(),
                  ...(parsed.config || {}),
                },
              };
              return memoryStore;
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn('[MALU STORE] loadMaluStore fallback:', err.message);
  }

  if (!memoryStore) memoryStore = createEmptyStore();
  return memoryStore;
}

export async function saveMaluStore(store) {
  store.updatedAt = new Date().toISOString();

  // Compactação segura para evitar crescimento ilimitado
  const now = Date.now();
  const dedupEntries = Object.entries(store.processedMessageIds || {})
    .filter(([, ts]) => now - Number(ts) < 24 * 60 * 60 * 1000)
    .slice(-500);
  store.processedMessageIds = Object.fromEntries(dedupEntries);

  const sentEntries = Object.entries(store.sentBotMessageIds || {})
    .filter(([, ts]) => now - Number(ts) < 24 * 60 * 60 * 1000)
    .slice(-500);
  store.sentBotMessageIds = Object.fromEntries(sentEntries);

  if (Array.isArray(store.messageQueue) && store.messageQueue.length > 300) {
    store.messageQueue = store.messageQueue.slice(-300);
  }

  memoryStore = store;

  if (isMemoryOnlyMode()) {
    return store;
  }

  try {
    const dpRes = await fetch('https://dpaste.org/api/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        content: JSON.stringify(store),
        expiry_days: '365',
        format: 'url',
      }),
    });

    if (dpRes.ok) {
      const dpUrl = (await dpRes.text()).trim();
      const rawUrl = `${dpUrl}/raw`;
      const encoded = encodeBase64Url(rawUrl);
      await fetch(
        `https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/${MALU_STORE_PTR_KEY}/${encoded}`,
        { method: 'POST' }
      );
    }
  } catch (err) {
    console.error('[MALU STORE] saveMaluStore error:', err.message);
  }

  return store;
}

// Lock em memória para bloquear execuções simultâneas do mesmo messageId
const inFlightMessageIds = new Map();

export function acquireMessageLock(messageId) {
  if (!messageId) return true;
  const now = Date.now();
  for (const [k, ts] of inFlightMessageIds.entries()) {
    if (now - ts > 60_000) inFlightMessageIds.delete(k);
  }
  if (inFlightMessageIds.has(messageId)) return false;
  inFlightMessageIds.set(messageId, now);
  return true;
}

export function releaseMessageLock(messageId) {
  if (messageId) inFlightMessageIds.delete(messageId);
}

export function isDuplicateMessage(store, messageId) {
  if (!messageId) return false;
  return Boolean(store.processedMessageIds && store.processedMessageIds[messageId]);
}

export function markMessageProcessed(store, messageId) {
  if (!messageId) return;
  store.processedMessageIds = store.processedMessageIds || {};
  store.processedMessageIds[messageId] = Date.now();
}

export function markBotMessageSent(store, messageId) {
  if (!messageId) return;
  store.sentBotMessageIds = store.sentBotMessageIds || {};
  store.sentBotMessageIds[messageId] = Date.now();
}

export function isBotSentMessage(store, messageId) {
  if (!messageId) return false;
  return Boolean(store.sentBotMessageIds && store.sentBotMessageIds[messageId]);
}

export function enqueueMessage(store, item) {
  store.messageQueue = store.messageQueue || [];
  const entry = {
    id: item.id || `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    phone: normalizePhone(item.phone),
    remoteJid: item.remoteJid || '',
    direction: item.direction || 'inbound',
    status: item.status || 'queued', // queued | processing | delivered | failed | skipped
    attempts: item.attempts || 0,
    text: item.text || '',
    replyText: item.replyText || '',
    error: item.error || null,
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.messageQueue.push(entry);
  return entry;
}

export function getOrCreateConversation(store, phone, initialData = {}) {
  const norm = normalizePhone(phone);
  if (!norm) return null;

  store.conversations = store.conversations || {};
  if (!store.conversations[norm]) {
    store.conversations[norm] = {
      phone: norm,
      remoteJid: initialData.remoteJid || `${norm}@s.whatsapp.net`,
      name: initialData.name || 'Cliente',
      origin: initialData.origin || 'whatsapp',
      status: 'active', // active | human_paused
      humanPaused: false,
      assumedBy: null,
      assumedAt: null,
      assignedBroker: initialData.assignedBroker || null,
      assignedBrokerPhone: initialData.assignedBrokerPhone || null,
      greeted: false,
      maturityLevel: 1,
      maturityCode: 'EM_PESQUISA',
      intent: 'indefinido',
      pipelineId: 'pipe_novo_lead',
      pipelineName: 'Novo Lead / Qualificação',
      columnId: 'col_novo_lead',
      columnName: 'Novos Leads',
      demands: [],
      extractedProfile: {
        tipoImovel: '',
        cidade: '',
        bairro: '',
        faixaValor: '',
        quartos: '',
        garagem: '',
        formaPagamento: '',
        prazo: '',
        finalidadeAvaliacao: '',
        relacaoImovel: '',
        codigoImovel: '',
        tituloImovel: '',
        linkImovel: '',
      },
      siteContext: null,
      offeredSpecialist: false,
      notifiedOpportunityKeys: [],
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  const conv = store.conversations[norm];
  if (initialData.name && (!conv.name || conv.name === 'Cliente' || conv.name === 'Lead WhatsApp')) {
    conv.name = initialData.name;
  }
  if (initialData.remoteJid && !conv.remoteJid) {
    conv.remoteJid = initialData.remoteJid;
  }
  conv.updatedAt = new Date().toISOString();
  return conv;
}

export function upsertBackendKanbanCard(store, conv, { isCommercialOpportunity = true } = {}) {
  if (!store || !conv || !conv.phone) return null;
  store.kanbanCards = Array.isArray(store.kanbanCards) ? store.kanbanCards : [];

  const cleanPhone = normalizePhone(conv.phone);
  const suffix = cleanPhone.slice(-8);
  const clientId = `c_wa_${cleanPhone}`;
  const demandKey = conv.intent || 'indefinido';

  // Localiza card existente para o mesmo cliente (evita duplicidade para a mesma demanda)
  const existingIdx = store.kanbanCards.findIndex(
    (card) =>
      card &&
      (card.clientId === clientId ||
        card.id === `k_wa_${suffix}` ||
        (card.maluPhone && normalizePhone(card.maluPhone).endsWith(suffix)))
  );

  // Pedidos puramente informativos (só endereço ou retirada de chaves) NÃO criam oportunidade comercial fictícia
  if (!isCommercialOpportunity && existingIdx === -1) {
    return null;
  }

  const propLabel = conv.extractedProfile?.codigoImovel
    ? `${conv.extractedProfile.codigoImovel}${conv.extractedProfile.tituloImovel ? ` (${conv.extractedProfile.tituloImovel})` : ''}`
    : conv.extractedProfile?.tipoImovel || 'A definir';
  const entryTime = conv.createdAt
    ? new Date(conv.createdAt).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
    : new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const lastHistory = (conv.messages || [])
    .slice(-4)
    .map((m) => `${m.sender === 'contact' ? 'Cliente' : 'Malu'}: ${m.text}`)
    .join('\n');

  const cardDesc = [
    `WhatsApp: ${cleanPhone}`,
    `Origem: ${conv.origin || 'whatsapp'}`,
    `Entrada: ${entryTime}`,
    `Pipeline: ${conv.pipelineName || 'Novo Lead / Qualificação'}`,
    `Demanda: ${demandKey}`,
    `Imóvel: ${propLabel}`,
    conv.assignedBroker ? `Corretor: ${conv.assignedBroker}` : null,
    `Maturidade: Nível ${conv.maturityLevel || 1}`,
    '',
    'Histórico recente:',
    lastHistory,
  ]
    .filter((l) => l !== null)
    .join('\n');

  const cardTitle = `${conv.name && conv.name !== 'Cliente' ? conv.name : cleanPhone} - ${conv.pipelineName || 'Novo Lead'}`;
  const priority = (conv.maturityLevel || 1) >= 4 ? 'Alta' : (conv.maturityLevel || 1) >= 3 ? 'Média' : 'Baixa';

  if (existingIdx === -1) {
    const newCard = {
      id: `k_wa_${suffix}`,
      clientId,
      maluPhone: cleanPhone,
      instanceName: store.config?.evolutionInstance || 'araujo-imoveis',
      demandKey,
      pipelineId: conv.pipelineId || 'pipe_novo_lead',
      pipelineName: conv.pipelineName || 'Novo Lead / Qualificação',
      column: conv.columnId || 'col_novo_lead',
      columnName: conv.columnName || 'Novos Leads',
      stageKey: conv.stageKey || 'NOVO_LEAD',
      stageRank: Number(conv.stageRank || 0),
      propertyCode: conv.extractedProfile?.codigoImovel || '',
      assignedBroker: conv.assignedBroker || null,
      title: cardTitle,
      desc: cardDesc,
      priority,
      date: new Date().toISOString().split('T')[0],
      manuallyMoved: false,
      createdAt: conv.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.kanbanCards.unshift(newCard);
    return newCard;
  }

  // Atualiza o MESMO card existente (preservando alterações manuais, histórico, imóvel e corretor)
  const existing = store.kanbanCards[existingIdx];
  const incomingRank = Number(conv.stageRank || 0);
  const existingRank = Number(existing.stageRank || 0);
  const movedFromGeneralToSpecific =
    existing.pipelineId === 'pipe_novo_lead' &&
    conv.pipelineId &&
    conv.pipelineId !== 'pipe_novo_lead';
  const switchedDemandPipeline =
    isCommercialOpportunity &&
    conv.pipelineId &&
    conv.pipelineId !== 'pipe_novo_lead' &&
    existing.pipelineId !== conv.pipelineId;

  const canAutoMove =
    !existing.manuallyMoved &&
    isCommercialOpportunity &&
    (movedFromGeneralToSpecific || switchedDemandPipeline || incomingRank > existingRank);

  const updated = {
    ...existing,
    title: isCommercialOpportunity ? cardTitle : existing.title,
    desc: cardDesc,
    demandKey: isCommercialOpportunity && demandKey !== 'indefinido' ? demandKey : existing.demandKey,
    pipelineId: canAutoMove ? conv.pipelineId : existing.pipelineId,
    pipelineName: canAutoMove ? conv.pipelineName : existing.pipelineName,
    column: canAutoMove ? conv.columnId : existing.column,
    columnName: canAutoMove ? conv.columnName : existing.columnName,
    stageKey: canAutoMove ? conv.stageKey : existing.stageKey,
    stageRank: canAutoMove
      ? (movedFromGeneralToSpecific || switchedDemandPipeline ? incomingRank : Math.max(existingRank, incomingRank))
      : existingRank,
    propertyCode: conv.extractedProfile?.codigoImovel || existing.propertyCode || '',
    assignedBroker: existing.assignedBroker || conv.assignedBroker || null,
    priority: isCommercialOpportunity ? priority : existing.priority,
    updatedAt: new Date().toISOString(),
  };

  store.kanbanCards[existingIdx] = updated;
  return updated;
}

export function applyManualKanbanMove(store, { cardId, phone, targetColumn, pipelineId, pipelineName }) {
  store.kanbanCards = Array.isArray(store.kanbanCards) ? store.kanbanCards : [];
  const normPhone = normalizePhone(phone || '');
  const idx = store.kanbanCards.findIndex(
    (c) =>
      c &&
      ((cardId && c.id === cardId) ||
        (normPhone && c.maluPhone && normalizePhone(c.maluPhone).endsWith(normPhone.slice(-8))))
  );
  if (idx === -1) return null;
  store.kanbanCards[idx] = {
    ...store.kanbanCards[idx],
    column: targetColumn || store.kanbanCards[idx].column,
    pipelineId: pipelineId || store.kanbanCards[idx].pipelineId,
    pipelineName: pipelineName || store.kanbanCards[idx].pipelineName,
    manuallyMoved: true,
    manuallyMovedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return store.kanbanCards[idx];
}

export async function fetchLivePropertiesFromCloud() {
  if (isMemoryOnlyMode() && Array.isArray(globalThis.__MALU_TEST_PROPERTIES__)) {
    return globalThis.__MALU_TEST_PROPERTIES__;
  }

  const crmHost = (process.env.NEXT_PUBLIC_CRM_URL || 'https://crm.araujoimoveiscaratinga.com.br').replace(/\/+$/, '');
  try {
    const res = await fetch(`${crmHost}/api/properties`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
    }
  } catch (err) {
    console.warn('[MALU STORE] fetchLivePropertiesFromCloud error:', err.message);
  }
  return [];
}

export async function registerRentalDemandInCRM(demandPayload) {
  if (isMemoryOnlyMode()) {
    globalThis.__MALU_TEST_DEMANDS__ = globalThis.__MALU_TEST_DEMANDS__ || [];
    globalThis.__MALU_TEST_DEMANDS__.push(demandPayload);
    return { success: true, mocked: true, demanda: demandPayload };
  }

  const crmHost = (process.env.NEXT_PUBLIC_CRM_URL || 'https://crm.araujoimoveiscaratinga.com.br').replace(/\/+$/, '');
  try {
    const res = await fetch(`${crmHost}/api/properties`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_demanda',
        demanda: demandPayload,
      }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('[MALU STORE] registerRentalDemandInCRM error:', err.message);
  }
  return { success: false };
}

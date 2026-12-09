// Persistência em nuvem e memória para a central de relacionamento MALU | Araújo Imóveis
import {
  MALU_DEFINITIVE_PROMPT,
  MALU_DEFAULT_GREETING,
  MALU_DEFAULT_KNOWLEDGE,
  MALU_DEFAULT_ROUTING_RULES,
  MALU_DEFAULT_SPECIALIST_OFFER,
} from './prompt.js';
import { isSupabaseConfigured, readJsonFromSupabase, writeJsonToSupabase } from '../_lib/supabaseStore.js';

const BUCKET_ID = process.env.KV_BUCKET_ID || 'araujo_imoveis_crm_users_v2';
const MALU_STORE_PTR_KEY = 'araujo_malu_store_ptr_v1';
const MALU_CONFIG_PTR_KEY = 'araujo_malu_cfg_ptr_v1';

async function uploadJsonToDpaste(obj) {
  const dpRes = await fetch('https://dpaste.org/api/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      content: JSON.stringify(obj),
      expiry_days: '365',
      format: 'url',
    }),
  });
  if (!dpRes.ok) {
    console.warn('[MALU STORE] dpaste upload failed:', dpRes.status);
    return null;
  }
  const dpUrl = (await dpRes.text()).trim();
  if (!dpUrl.startsWith('http://') && !dpUrl.startsWith('https://')) return null;
  return `${dpUrl.replace(/\/+$/, '')}/raw`;
}

async function updateKvPointer(key, rawUrl) {
  const encoded = encodeBase64Url(rawUrl);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(
        `https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/${key}/${encoded}`,
        { method: 'POST' }
      );
      if (res.ok) return true;
    } catch (err) {
      console.warn(`[MALU STORE] updateKvPointer ${key} attempt ${attempt} failed:`, err.message);
    }
    if (attempt < 3) await new Promise((r) => setTimeout(r, 250 * attempt));
  }
  return false;
}

export async function saveMaluConfigDirect(config) {
  if (!config || typeof config !== 'object') return false;
  if (isMemoryOnlyMode()) return true;
  try {
    const payload = {
      ...config,
      isDefault: false,
      updatedAt: config.updatedAt || new Date().toISOString(),
    };
    if (isSupabaseConfigured()) {
      await writeJsonToSupabase('malu-config', payload);
      return true;
    }
    const rawUrl = await uploadJsonToDpaste(payload);
    if (!rawUrl) return false;
    return await updateKvPointer(MALU_CONFIG_PTR_KEY, rawUrl);
  } catch (err) {
    console.warn('[MALU STORE] saveMaluConfigDirect error:', err.message);
    return false;
  }
}

export async function loadMaluConfigDirect() {
  if (isMemoryOnlyMode()) return null;
  if (isSupabaseConfigured()) {
    try {
      const parsed = await readJsonFromSupabase('malu-config');
      if (parsed && typeof parsed === 'object') return parsed;
    } catch (sbErr) {
      console.warn('[MALU STORE] loadMaluConfigDirect Supabase error:', sbErr.message);
    }
  }
  try {
    const ptrRes = await fetch(
      `https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/${MALU_CONFIG_PTR_KEY}`,
      { cache: 'no-store' }
    );
    if (!ptrRes.ok) return null;
    const rawPtr = (await ptrRes.text()).trim();
    if (!rawPtr || rawPtr === '""' || rawPtr === '"null"' || rawPtr === 'null') return null;
    const url = decodeBase64Url(rawPtr);
    if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) return null;
    const dataRes = await fetch(url, { cache: 'no-store' });
    if (!dataRes.ok) return null;
    const parsed = await dataRes.json();
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (err) {
    console.warn('[MALU STORE] loadMaluConfigDirect error:', err.message);
    return null;
  }
}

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
    // Destinos oficiais de contato da Araújo Imóveis
    destinations: {
      comercial: {
        name: 'Marcelo Marques',
        whatsappLink: 'https://wa.me/message/I5HDZX465FLSG1',
      },
      juridico: {
        name: 'Reginaldo Oliveira',
        whatsappLink: 'https://wa.me/message/6GA5CORIF3SGJ1',
      },
      outroCorretorTelefone: '(33) 3040-0919',
    },
    // Informações do escritório / retirada de chaves (configuráveis via /api/malu save_config)
    officeHours: '8h às 18h',
    officeAddress: 'Rua Raul Soares, nº 171, Centro, Caratinga',
    officeReference: 'ao lado da Prefeitura de Caratinga',
    officeLocationName: 'Araújo Imóveis',
    officeLocationAddress: 'Rua Raul Soares, 171 - Centro, Caratinga - MG',
    officeLatitude: -19.7892,
    officeLongitude: -42.1434,
    officeMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Rua+Raul+Soares%2C+171%2C+Centro%2C+Caratinga%2C+MG',
    officePhotoUrl: 'https://crm.araujoimoveiscaratinga.com.br/fachada-escritorio-araujo.jpg',
    officePhotoCaption: 'Esta é a fachada do prédio onde fica nosso escritório, ao lado da Prefeitura de Caratinga.',
    whatsappProvider: 'evolution', // pronto para migração futura: 'meta_cloud'
    evolutionInstance: process.env.EVO_INSTANCE || 'araujo-imoveis',
    // Responsáveis configurados por pipeline (somente os cadastrados explicitamente no CRM)
    pipelineResponsibles: {},
    // Prazo configurável (em horas) para mover card de "Em Qualificação" sem resposta para "Aguardando lead"
    waitingLeadTimeoutHours: 24,
    isDefault: true,
    updatedAt: null,
  };
}

function createEmptyStore() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    config: getDefaultMaluConfig(),
    conversations: {}, // keyed by normalized phone
    kanbanCards: [], // persistência real dos cards do Kanban no backend (funciona mesmo com aba fechada)
    returnAlerts: [], // alertas internos persistentes quando lead qualificado retorna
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

  if (memoryStore && !forceRefresh && !memoryStore._isTransientFallback) {
    return memoryStore;
  }

  const mergeDirectConfig = (targetStore, directCfg) => {
    if (!directCfg || typeof directCfg !== 'object') return targetStore;
    const storeTs = targetStore?.config?.updatedAt ? Date.parse(targetStore.config.updatedAt) : 0;
    const directTs = directCfg.updatedAt ? Date.parse(directCfg.updatedAt) : 0;
    if (!storeTs || directTs >= storeTs || targetStore._isTransientFallback) {
      targetStore.config = {
        ...getDefaultMaluConfig(),
        ...(targetStore.config || {}),
        ...directCfg,
      };
    }
    return targetStore;
  };

  const directConfigPromise = loadMaluConfigDirect();

  let loadedFromCloud = false;
  let pointerFound = false;
  let pointerExpired = false;

  // 0. Primário oficial: Supabase Storage (sem 503, preserva memória e histórico da conversa 100%)
  if (isSupabaseConfigured()) {
    try {
      const parsed = await readJsonFromSupabase('malu-store');
      if (parsed && typeof parsed === 'object') {
        memoryStore = mergeDirectConfig(
          {
            ...createEmptyStore(),
            ...parsed,
            _isTransientFallback: false,
            config: {
              ...getDefaultMaluConfig(),
              ...(parsed.config || {}),
              isDefault: false,
            },
          },
          await directConfigPromise
        );
        return memoryStore;
      }
      // Arquivo ainda não existe no Supabase (primeiro uso): permite inicialização limpa
      const fallbackOrEmpty = memoryStore && !memoryStore._isTransientFallback ? memoryStore : createEmptyStore();
      fallbackOrEmpty._isTransientFallback = false;
      mergeDirectConfig(fallbackOrEmpty, await directConfigPromise);
      memoryStore = fallbackOrEmpty;
      return memoryStore;
    } catch (sbErr) {
      console.warn('[MALU STORE] loadMaluStore Supabase error:', sbErr.message);
    }
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const ptrRes = await fetch(
        `https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/${MALU_STORE_PTR_KEY}`,
        { cache: 'no-store' }
      );
      if (ptrRes.ok) {
        const raw = (await ptrRes.text()).trim();
        if (!raw || raw === '""' || raw === '"null"' || raw === 'null') {
          // Bucket realmente vazio (primeiro uso legítimo)
          pointerFound = false;
          loadedFromCloud = true;
          break;
        }
        const url = decodeBase64Url(raw);
        if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
          pointerFound = true;
          const dataRes = await fetch(url, { cache: 'no-store' });
          if (dataRes.ok) {
            const parsed = await dataRes.json();
            if (parsed && typeof parsed === 'object') {
              memoryStore = mergeDirectConfig(
                {
                  ...createEmptyStore(),
                  ...parsed,
                  _isTransientFallback: false,
                  config: {
                    ...getDefaultMaluConfig(),
                    ...(parsed.config || {}),
                    isDefault: false,
                  },
                },
                await directConfigPromise
              );
              return memoryStore;
            }
          } else if (dataRes.status === 404 || dataRes.status === 410) {
            // Paste antigo expirou permanentemente no dpaste -> libera gravação limpa para curar o ponteiro
            pointerExpired = true;
            loadedFromCloud = true;
            break;
          }
        }
      }
    } catch (err) {
      console.warn(`[MALU STORE] loadMaluStore attempt ${attempt} failed:`, err.message);
    }
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }

  const directCfg = await directConfigPromise;

  if (loadedFromCloud && (!pointerFound || pointerExpired)) {
    if (!memoryStore || pointerExpired) memoryStore = createEmptyStore();
    memoryStore._isTransientFallback = false;
    mergeDirectConfig(memoryStore, directCfg);
    return memoryStore;
  }

  // Falha transitória de rede ao ler KV/dpaste: preserva último memoryStore válido ou marca fallback para NUNCA sobrescrever a nuvem!
  if (memoryStore && !memoryStore._isTransientFallback) {
    mergeDirectConfig(memoryStore, directCfg);
    return memoryStore;
  }
  const fallback = createEmptyStore();
  fallback._isTransientFallback = true;
  mergeDirectConfig(fallback, directCfg);
  memoryStore = fallback;
  return memoryStore;
}

export async function saveMaluStore(store, { force = false } = {}) {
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

  if (force) {
    store._isTransientFallback = false;
  }

  memoryStore = store;

  if (isMemoryOnlyMode()) {
    return store;
  }

  // Proteção crítica anti-wipe: NUNCA sobrescreve a nuvem com um store vazio gerado por falha transitória de leitura
  if (store._isTransientFallback) {
    console.warn('[MALU STORE] saveMaluStore bloqueado: store em modo fallback transitório (nuvem preservada).');
    return store;
  }

  try {
    if (isSupabaseConfigured()) {
      await writeJsonToSupabase('malu-store', store);
      return store;
    }
    const rawUrl = await uploadJsonToDpaste(store);
    if (rawUrl) {
      await updateKvPointer(MALU_STORE_PTR_KEY, rawUrl);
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
      askedSlots: [],
      deferredSlots: [],
      lastAskedSlot: null,
      awaitingName: false,
      nameConfirmed: false,
      nameDeclined: false,
      interestTag: '',
      archivedMaluStates: [],
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  const conv = store.conversations[norm];
  if (!conv.nameConfirmed && initialData.name && (!conv.name || conv.name === 'Cliente' || conv.name === 'Lead WhatsApp')) {
    conv.name = initialData.name;
  }
  if (initialData.remoteJid && !conv.remoteJid) {
    conv.remoteJid = initialData.remoteJid;
  }
  conv.updatedAt = new Date().toISOString();
  return conv;
}

const QUALIFIED_STAGE_KEYS = new Set(['QUALIFICADO', 'VISITA_CONFIRMADA']);
const QUALIFIED_COLUMN_IDS = new Set([
  'col_imoveis_selecionados',
  'col_visita_agendada',
  'col_proposta_enviada',
  'col_em_negociacao',
  'col_documentacao',
  'col_contrato_fechado',
  'col_aluguel_visita',
  'col_aluguel_demanda',
  'col_compra_oportunidade',
  'col_compra_prioritario',
  'col_venda_especialista',
  'col_avaliacao_especialista',
]);

export function isCardQualified(card) {
  if (!card) return false;
  const inSpecificPipeline = Boolean(card.pipelineId && card.pipelineId !== 'pipe_novo_lead');
  if (!inSpecificPipeline) return false;
  return (
    Number(card.stageRank || 0) >= 2 ||
    QUALIFIED_STAGE_KEYS.has(String(card.stageKey || '').toUpperCase()) ||
    QUALIFIED_COLUMN_IDS.has(String(card.column || ''))
  );
}

export function findKanbanCardByPhone(store, phone) {
  if (!store || !phone) return null;
  const cards = Array.isArray(store.kanbanCards) ? store.kanbanCards : [];
  const cleanPhone = normalizePhone(phone);
  if (!cleanPhone) return null;
  const suffix = cleanPhone.slice(-8);
  const clientId = `c_wa_${cleanPhone}`;
  return (
    cards.find(
      (card) =>
        card &&
        (card.clientId === clientId ||
          card.id === `k_wa_${suffix}` ||
          (card.maluPhone && normalizePhone(card.maluPhone).endsWith(suffix)))
    ) || null
  );
}

function buildKanbanCardDescription(conv, cleanPhone, demandKey) {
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

  return [
    `WhatsApp: ${cleanPhone}`,
    `Origem: ${conv.origin || 'whatsapp'}`,
    `Entrada: ${entryTime}`,
    `Pipeline: ${conv.pipelineName || 'Novo Lead / Qualificação'}`,
    `Demanda: ${demandKey}`,
    conv.interestTag ? `Interesse: ${conv.interestTag}` : null,
    `Imóvel: ${propLabel}`,
    conv.assignedBroker ? `Corretor: ${conv.assignedBroker}` : null,
    `Maturidade: Nível ${conv.maturityLevel || 1}`,
    '',
    'Histórico recente:',
    lastHistory,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

export function ensureInitialNovosLeadsCard(store, conv, { nowIso = new Date().toISOString() } = {}) {
  if (!store || !conv || !conv.phone) return null;
  store.kanbanCards = Array.isArray(store.kanbanCards) ? store.kanbanCards : [];

  const cleanPhone = normalizePhone(conv.phone);
  const suffix = cleanPhone.slice(-8);
  const clientId = `c_wa_${cleanPhone}`;

  const existing = findKanbanCardByPhone(store, cleanPhone);
  if (existing) return existing;

  const displayName = conv.name && conv.name !== 'Cliente' ? conv.name : cleanPhone;
  const entryCard = {
    id: `k_wa_${suffix}`,
    clientId,
    maluPhone: cleanPhone,
    instanceName: store.config?.evolutionInstance || 'araujo-imoveis',
    demandKey: conv.intent || 'indefinido',
    pipelineId: 'pipe_novo_lead',
    pipelineName: 'Novo Lead / Qualificação',
    column: 'col_novo_lead',
    columnName: 'Novos Leads',
    stageKey: 'NOVO_LEAD',
    stageRank: 0,
    propertyCode: conv.extractedProfile?.codigoImovel || '',
    assignedBroker: conv.assignedBroker || null,
    assignedUserId: conv.assignedUserId || null,
    assignedUserEmail: conv.assignedUserEmail || null,
    title: `${displayName} - Novo Lead / Qualificação`,
    desc: buildKanbanCardDescription(
      { ...conv, pipelineName: 'Novo Lead / Qualificação' },
      cleanPhone,
      conv.intent || 'indefinido'
    ),
    priority: 'Baixa',
    date: nowIso.split('T')[0],
    manuallyMoved: false,
    inboundTurnCount: 1,
    enteredNovosLeadsAt: nowIso,
    lastInboundAt: nowIso,
    lastOutboundAt: nowIso,
    stageHistory: [
      {
        pipelineId: 'pipe_novo_lead',
        pipelineName: 'Novo Lead / Qualificação',
        column: 'col_novo_lead',
        columnName: 'Novos Leads',
        stageKey: 'NOVO_LEAD',
        at: nowIso,
        reason: 'entrada_inicial',
      },
    ],
    createdAt: conv.createdAt || nowIso,
    updatedAt: nowIso,
  };

  store.kanbanCards.unshift(entryCard);
  return entryCard;
}

export function upsertBackendKanbanCard(
  store,
  conv,
  { isCommercialOpportunity = true, nowIso = new Date().toISOString() } = {}
) {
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

  // REGRA 1 (Entrada obrigatória em Novos Leads):
  // Na primeira mensagem válida de nova demanda comercial ou indefinida, grava 1 único card em
  // "Novo Lead / Qualificação" -> "Novos Leads" e MANTÉM ali (resposta automática da Malu não avança o card).
  if (existingIdx === -1 && isCommercialOpportunity) {
    const created = ensureInitialNovosLeadsCard(store, conv, { nowIso });
    return created;
  }

  const existing = store.kanbanCards[existingIdx];
  const alreadyQualified = isCardQualified(existing);
  const prevHistory = Array.isArray(existing.stageHistory) ? [...existing.stageHistory] : [];
  const nextInboundTurnCount = Number(existing.inboundTurnCount || 1) + 1;
  const displayName = conv.name && conv.name !== 'Cliente' ? conv.name : cleanPhone;
  const priority = (conv.maturityLevel || 1) >= 4 ? 'Alta' : (conv.maturityLevel || 1) >= 3 ? 'Média' : 'Baixa';

  let nextPipelineId = existing.pipelineId;
  let nextPipelineName = existing.pipelineName;
  let nextColumn = existing.column;
  let nextColumnName = existing.columnName;
  let nextStageKey = existing.stageKey;
  let nextStageRank = Number(existing.stageRank || 0);

  if (!existing.manuallyMoved && !alreadyQualified && isCommercialOpportunity) {
    const inNovosLeads = existing.pipelineId === 'pipe_novo_lead' && existing.column === 'col_novo_lead';
    const inEmQualificacao = existing.pipelineId === 'pipe_novo_lead' && existing.column === 'col_em_qualificacao';
    const inAguardandoLead = existing.pipelineId === 'pipe_novo_lead' && existing.column === 'col_qualificado';
    const hasDefinedDestination = Boolean(conv.pipelineId && conv.pipelineId !== 'pipe_novo_lead');

    if (inNovosLeads) {
      // Cliente continuou a conversa após a 1ª entrada -> avança PRIMEIRO para "Em Qualificação"
      prevHistory.push({
        pipelineId: 'pipe_novo_lead',
        pipelineName: 'Novo Lead / Qualificação',
        column: 'col_em_qualificacao',
        columnName: 'Em Qualificação',
        stageKey: 'EM_QUALIFICACAO',
        at: nowIso,
        reason: 'cliente_continuou',
      });
      nextPipelineId = 'pipe_novo_lead';
      nextPipelineName = 'Novo Lead / Qualificação';
      nextColumn = 'col_em_qualificacao';
      nextColumnName = 'Em Qualificação';
      nextStageKey = 'EM_QUALIFICACAO';
      nextStageRank = 1;

      // Se a demanda comercial já está claramente definida, encaminha o MESMO card ao pipeline correto
      if (hasDefinedDestination) {
        nextPipelineId = conv.pipelineId;
        nextPipelineName = conv.pipelineName || nextPipelineName;
        nextColumn = conv.columnId || nextColumn;
        nextColumnName = conv.columnName || nextColumnName;
        nextStageKey = conv.stageKey || 'EM_QUALIFICACAO';
        nextStageRank = Math.max(1, Number(conv.stageRank || 1));
        prevHistory.push({
          pipelineId: nextPipelineId,
          pipelineName: nextPipelineName,
          column: nextColumn,
          columnName: nextColumnName,
          stageKey: nextStageKey,
          at: nowIso,
          reason: 'roteamento_intencao',
        });
      }
    } else if (inAguardandoLead) {
      // Cliente em "Aguardando lead" voltou -> retoma o MESMO card em "Em Qualificação" com histórico intacto
      prevHistory.push({
        pipelineId: 'pipe_novo_lead',
        pipelineName: 'Novo Lead / Qualificação',
        column: 'col_em_qualificacao',
        columnName: 'Em Qualificação',
        stageKey: 'EM_QUALIFICACAO',
        at: nowIso,
        reason: 'retorno_aguardando_lead',
      });
      nextPipelineId = 'pipe_novo_lead';
      nextPipelineName = 'Novo Lead / Qualificação';
      nextColumn = 'col_em_qualificacao';
      nextColumnName = 'Em Qualificação';
      nextStageKey = 'EM_QUALIFICACAO';
      nextStageRank = 1;

      if (hasDefinedDestination) {
        nextPipelineId = conv.pipelineId;
        nextPipelineName = conv.pipelineName || nextPipelineName;
        nextColumn = conv.columnId || nextColumn;
        nextColumnName = conv.columnName || nextColumnName;
        nextStageKey = conv.stageKey || 'EM_QUALIFICACAO';
        nextStageRank = Math.max(1, Number(conv.stageRank || 1));
        prevHistory.push({
          pipelineId: nextPipelineId,
          pipelineName: nextPipelineName,
          column: nextColumn,
          columnName: nextColumnName,
          stageKey: nextStageKey,
          at: nowIso,
          reason: 'roteamento_intencao',
        });
      }
    } else if (inEmQualificacao) {
      // Em Qualificação -> roteia assim que a demanda estiver definida
      if (hasDefinedDestination) {
        nextPipelineId = conv.pipelineId;
        nextPipelineName = conv.pipelineName || nextPipelineName;
        nextColumn = conv.columnId || nextColumn;
        nextColumnName = conv.columnName || nextColumnName;
        nextStageKey = conv.stageKey || 'EM_QUALIFICACAO';
        nextStageRank = Math.max(1, Number(conv.stageRank || 1));
        prevHistory.push({
          pipelineId: nextPipelineId,
          pipelineName: nextPipelineName,
          column: nextColumn,
          columnName: nextColumnName,
          stageKey: nextStageKey,
          at: nowIso,
          reason: 'roteamento_intencao',
        });
      }
    } else {
      // Já está em um pipeline de destino (ainda não qualificado): permite avanço progressivo ou troca explícita de demanda
      const incomingRank = Number(conv.stageRank || 0);
      const existingRank = Number(existing.stageRank || 0);
      const switchedDemandPipeline = hasDefinedDestination && existing.pipelineId !== conv.pipelineId;
      if (switchedDemandPipeline || incomingRank > existingRank) {
        nextPipelineId = conv.pipelineId || existing.pipelineId;
        nextPipelineName = conv.pipelineName || existing.pipelineName;
        nextColumn = conv.columnId || existing.column;
        nextColumnName = conv.columnName || existing.columnName;
        nextStageKey = conv.stageKey || existing.stageKey;
        nextStageRank = switchedDemandPipeline ? incomingRank : Math.max(existingRank, incomingRank);
        if (nextPipelineId !== existing.pipelineId || nextColumn !== existing.column) {
          prevHistory.push({
            pipelineId: nextPipelineId,
            pipelineName: nextPipelineName,
            column: nextColumn,
            columnName: nextColumnName,
            stageKey: nextStageKey,
            at: nowIso,
            reason: switchedDemandPipeline ? 'roteamento_intencao' : 'avanco_qualificacao',
          });
        }
      }
    }
  }

  const cardDesc = buildKanbanCardDescription(
    { ...conv, pipelineName: nextPipelineName },
    cleanPhone,
    alreadyQualified ? existing.demandKey : demandKey
  );
  const cardTitle = `${displayName} - ${nextPipelineName || 'Novo Lead'}`;

  const updated = {
    ...existing,
    title: alreadyQualified ? existing.title : (isCommercialOpportunity ? cardTitle : existing.title),
    desc: cardDesc,
    demandKey: alreadyQualified
      ? existing.demandKey
      : (isCommercialOpportunity && demandKey !== 'indefinido' ? demandKey : existing.demandKey),
    pipelineId: nextPipelineId,
    pipelineName: nextPipelineName,
    column: nextColumn,
    columnName: nextColumnName,
    stageKey: nextStageKey,
    stageRank: nextStageRank,
    propertyCode: conv.extractedProfile?.codigoImovel || existing.propertyCode || '',
    assignedBroker: existing.assignedBroker || conv.assignedBroker || null,
    assignedUserId: existing.assignedUserId || conv.assignedUserId || null,
    assignedUserEmail: existing.assignedUserEmail || conv.assignedUserEmail || null,
    priority: alreadyQualified ? existing.priority : (isCommercialOpportunity ? priority : existing.priority),
    inboundTurnCount: nextInboundTurnCount,
    lastInboundAt: nowIso,
    lastOutboundAt: nowIso,
    stageHistory: prevHistory,
    updatedAt: nowIso,
  };

  store.kanbanCards[existingIdx] = updated;
  return updated;
}

export function markHumanInitiatedOnCard(
  store,
  { phone, operatorName = null, userId = null, userEmail = null, nowIso = new Date().toISOString() } = {}
) {
  if (!store || !phone) return null;
  store.kanbanCards = Array.isArray(store.kanbanCards) ? store.kanbanCards : [];
  const cleanPhone = normalizePhone(phone);
  const suffix = cleanPhone.slice(-8);
  const idx = store.kanbanCards.findIndex(
    (c) =>
      c &&
      (c.clientId === `c_wa_${cleanPhone}` ||
        c.id === `k_wa_${suffix}` ||
        (c.maluPhone && normalizePhone(c.maluPhone).endsWith(suffix)))
  );
  if (idx === -1) return null;

  const existing = store.kanbanCards[idx];
  const next = {
    ...existing,
    lastOutboundAt: nowIso,
    updatedAt: nowIso,
  };

  if (operatorName && !next.assignedBroker) next.assignedBroker = operatorName;
  if (userId && !next.assignedUserId) next.assignedUserId = userId;
  if (userEmail && !next.assignedUserEmail) next.assignedUserEmail = String(userEmail).trim().toLowerCase();

  // Quando atendente humano inicia a tratativa de um card em "Novos Leads", move o MESMO card para "Em Qualificação"
  if (!existing.manuallyMoved && existing.pipelineId === 'pipe_novo_lead' && existing.column === 'col_novo_lead') {
    next.column = 'col_em_qualificacao';
    next.columnName = 'Em Qualificação';
    next.stageKey = 'EM_QUALIFICACAO';
    next.stageRank = 1;
    next.stageHistory = [
      ...(Array.isArray(existing.stageHistory) ? existing.stageHistory : []),
      {
        pipelineId: 'pipe_novo_lead',
        pipelineName: 'Novo Lead / Qualificação',
        column: 'col_em_qualificacao',
        columnName: 'Em Qualificação',
        stageKey: 'EM_QUALIFICACAO',
        at: nowIso,
        reason: 'tratativa_humana',
      },
    ];
    if (store.conversations?.[cleanPhone]) {
      store.conversations[cleanPhone].columnId = 'col_em_qualificacao';
      store.conversations[cleanPhone].columnName = 'Em Qualificação';
      store.conversations[cleanPhone].stageKey = 'EM_QUALIFICACAO';
      store.conversations[cleanPhone].stageRank = 1;
    }
  }

  store.kanbanCards[idx] = next;
  return next;
}

export function processWaitingLeadTimeouts(store, { nowMs = Date.now() } = {}) {
  if (!store || !Array.isArray(store.kanbanCards)) return [];
  const timeoutHours = Number(store.config?.waitingLeadTimeoutHours ?? 24);
  if (!Number.isFinite(timeoutHours) || timeoutHours <= 0) return [];
  const thresholdMs = timeoutHours * 60 * 60 * 1000;
  const nowIso = new Date(nowMs).toISOString();
  const movedCards = [];

  for (let i = 0; i < store.kanbanCards.length; i++) {
    const card = store.kanbanCards[i];
    if (!card) continue;
    // Move APENAS cards em "Em Qualificação" que ainda não foram encaminhados e não tiveram movimentação manual
    // Quem nunca respondeu à 1ª mensagem continua em "Novos Leads" (col_novo_lead)
    if (card.manuallyMoved) continue;
    if (card.pipelineId !== 'pipe_novo_lead' || card.column !== 'col_em_qualificacao') continue;

    const lastPromptMs = card.lastOutboundAt ? new Date(card.lastOutboundAt).getTime() : 0;
    const lastReplyMs = card.lastInboundAt ? new Date(card.lastInboundAt).getTime() : 0;
    if (!lastPromptMs) continue;

    // Confirma que NÃO houve resposta do cliente depois da pergunta enviada
    if (lastReplyMs > lastPromptMs) continue;

    if (nowMs - lastPromptMs >= thresholdMs) {
      const updated = {
        ...card,
        column: 'col_qualificado',
        columnName: 'Aguardando lead',
        stageKey: 'AGUARDANDO_LEAD',
        movedToWaitingAt: nowIso,
        stageHistory: [
          ...(Array.isArray(card.stageHistory) ? card.stageHistory : []),
          {
            pipelineId: 'pipe_novo_lead',
            pipelineName: 'Novo Lead / Qualificação',
            column: 'col_qualificado',
            columnName: 'Aguardando lead',
            stageKey: 'AGUARDANDO_LEAD',
            at: nowIso,
            reason: 'timeout_sem_resposta',
          },
        ],
        updatedAt: nowIso,
      };
      store.kanbanCards[i] = updated;
      movedCards.push(updated);

      const cleanPhone = normalizePhone(card.maluPhone || '');
      if (cleanPhone && store.conversations?.[cleanPhone]) {
        store.conversations[cleanPhone].columnId = 'col_qualificado';
        store.conversations[cleanPhone].columnName = 'Aguardando lead';
        store.conversations[cleanPhone].stageKey = 'AGUARDANDO_LEAD';
        store.conversations[cleanPhone].updatedAt = nowIso;
      }
    }
  }

  return movedCards;
}

function resolvePipelineResponsible(store, pipelineId) {
  const configured = store?.config?.pipelineResponsibles?.[pipelineId];
  if (!configured) return null;
  if (typeof configured === 'string') {
    const trimmed = configured.trim();
    if (!trimmed) return null;
    return {
      userId: null,
      userEmail: trimmed.includes('@') ? trimmed.toLowerCase() : null,
      userName: trimmed.includes('@') ? null : trimmed,
    };
  }
  if (typeof configured === 'object') {
    const userId = configured.userId || configured.id || null;
    const userEmail = configured.userEmail || configured.email || null;
    const userName = configured.userName || configured.name || null;
    if (!userId && !userEmail && !userName) return null;
    return {
      userId: userId ? String(userId) : null,
      userEmail: userEmail ? String(userEmail).trim().toLowerCase() : null,
      userName: userName ? String(userName).trim() : null,
    };
  }
  return null;
}

export function resolveResponsibleForCard(store, card, conv = null) {
  const cardUserId = card?.assignedUserId || conv?.assignedUserId || null;
  const cardUserEmail = card?.assignedUserEmail || conv?.assignedUserEmail || null;
  const cardUserName = card?.assignedBroker || conv?.assignedBroker || null;
  if (cardUserId || cardUserEmail || cardUserName) {
    return {
      source: 'card',
      unassigned: false,
      userId: cardUserId ? String(cardUserId) : null,
      userEmail: cardUserEmail ? String(cardUserEmail).trim().toLowerCase() : null,
      userName: cardUserName ? String(cardUserName).trim() : null,
    };
  }

  const pipeResp = resolvePipelineResponsible(store, card?.pipelineId);
  if (pipeResp) {
    return {
      source: 'pipeline',
      unassigned: false,
      ...pipeResp,
    };
  }

  return {
    source: 'none',
    unassigned: true,
    userId: null,
    userEmail: null,
    userName: null,
  };
}

export function upsertQualifiedLeadReturnAlert(store, { conv, card, messageText = '', messageId = '' } = {}) {
  if (!store || !card || !isCardQualified(card)) return null;
  const cleanText = String(messageText || '').trim();
  if (!cleanText) return null;

  store.returnAlerts = Array.isArray(store.returnAlerts) ? store.returnAlerts : [];

  const cleanPhone = normalizePhone(card.maluPhone || conv?.phone || '');
  const nowIso = new Date().toISOString();
  const responsible = resolveResponsibleForCard(store, card, conv);
  const crmBaseUrl = String(store?.config?.crmBaseUrl || 'https://crm.araujoimoveiscaratinga.com.br').replace(/\/+$/, '');
  const clientId = card.clientId || `c_wa_${cleanPhone}`;
  const conversationUrl = `${crmBaseUrl}/?module=conversas&clientId=${encodeURIComponent(clientId)}&phone=${encodeURIComponent(cleanPhone)}`;

  const existingIdx = store.returnAlerts.findIndex(
    (a) =>
      a &&
      a.status !== 'read' &&
      (a.cardId === card.id || (cleanPhone && normalizePhone(a.phone) === cleanPhone))
  );

  if (existingIdx !== -1) {
    const existing = store.returnAlerts[existingIdx];
    // Idempotência: mesmo messageId não incrementa nem duplica alerta
    if (messageId && existing.lastMessageId === messageId) {
      return existing;
    }
    const updatedAlert = {
      ...existing,
      leadName: conv?.name && conv.name !== 'Cliente' ? conv.name : existing.leadName,
      pipelineId: card.pipelineId,
      pipelineName: card.pipelineName,
      columnId: card.column,
      columnName: card.columnName || existing.columnName,
      targetUserId: responsible.userId,
      targetUserEmail: responsible.userEmail,
      targetUserName: responsible.userName,
      responsibleSource: responsible.source,
      unassigned: responsible.unassigned,
      status: responsible.unassigned ? 'unassigned' : 'pending',
      unreadCount: Number(existing.unreadCount || 1) + 1,
      lastMessageText: cleanText.slice(0, 240),
      lastMessageId: messageId || existing.lastMessageId || '',
      conversationUrl,
      updatedAt: nowIso,
    };
    store.returnAlerts[existingIdx] = updatedAlert;

    card.hasNewMessage = !responsible.unassigned;
    card.newMessageCount = updatedAlert.unreadCount;
    card.lastCustomerMessageText = updatedAlert.lastMessageText;
    card.lastCustomerMessageAt = nowIso;
    card.unassignedReturn = Boolean(responsible.unassigned);
    card.returnAlertId = updatedAlert.id;
    return updatedAlert;
  }

  const newAlert = {
    id: `alert_${card.id}_${Date.now()}`,
    type: 'qualified_lead_return',
    cardId: card.id,
    clientId,
    phone: cleanPhone,
    conversationUrl,
    leadName: conv?.name && conv.name !== 'Cliente' ? conv.name : (card.title || cleanPhone),
    pipelineId: card.pipelineId,
    pipelineName: card.pipelineName,
    columnId: card.column,
    columnName: card.columnName || card.column,
    targetUserId: responsible.userId,
    targetUserEmail: responsible.userEmail,
    targetUserName: responsible.userName,
    responsibleSource: responsible.source,
    unassigned: responsible.unassigned,
    status: responsible.unassigned ? 'unassigned' : 'pending',
    unreadCount: 1,
    lastMessageText: cleanText.slice(0, 240),
    lastMessageId: messageId || '',
    createdAt: nowIso,
    updatedAt: nowIso,
    readAt: null,
    readBy: null,
  };

  store.returnAlerts.unshift(newAlert);
  if (store.returnAlerts.length > 200) {
    store.returnAlerts = store.returnAlerts.slice(0, 200);
  }

  card.hasNewMessage = !responsible.unassigned;
  card.newMessageCount = 1;
  card.lastCustomerMessageText = newAlert.lastMessageText;
  card.lastCustomerMessageAt = nowIso;
  card.unassignedReturn = Boolean(responsible.unassigned);
  card.returnAlertId = newAlert.id;

  return newAlert;
}

export function markReturnAlertRead(store, { alertId, cardId, phone, userId, userEmail, userName } = {}) {
  if (!store) return null;
  store.returnAlerts = Array.isArray(store.returnAlerts) ? store.returnAlerts : [];
  store.kanbanCards = Array.isArray(store.kanbanCards) ? store.kanbanCards : [];

  const cleanPhone = normalizePhone(phone || '');
  const nowIso = new Date().toISOString();
  let matched = null;

  store.returnAlerts.forEach((alert) => {
    if (!alert || alert.status === 'read') return;
    const isMatch =
      (alertId && alert.id === alertId) ||
      (cardId && alert.cardId === cardId) ||
      (cleanPhone && normalizePhone(alert.phone) === cleanPhone);
    if (isMatch) {
      alert.status = 'read';
      alert.readAt = nowIso;
      alert.readBy = userName || userEmail || userId || 'usuario';
      alert.updatedAt = nowIso;
      matched = alert;
    }
  });

  const targetCardId = cardId || matched?.cardId;
  const targetPhone = cleanPhone || normalizePhone(matched?.phone || '');
  const card = store.kanbanCards.find(
    (c) =>
      c &&
      ((targetCardId && c.id === targetCardId) ||
        (targetPhone && c.maluPhone && normalizePhone(c.maluPhone).endsWith(targetPhone.slice(-8))))
  );
  if (card) {
    card.hasNewMessage = false;
    card.newMessageCount = 0;
    card.unassignedReturn = false;
    card.updatedAt = nowIso;
  }

  return matched;
}

export function assignKanbanCardResponsible(
  store,
  { cardId, phone, assignedBroker, assignedUserId = null, assignedUserEmail = null } = {}
) {
  if (!store) return null;
  store.kanbanCards = Array.isArray(store.kanbanCards) ? store.kanbanCards : [];
  const cleanPhone = normalizePhone(phone || '');
  const idx = store.kanbanCards.findIndex(
    (c) =>
      c &&
      ((cardId && c.id === cardId) ||
        (cleanPhone && c.maluPhone && normalizePhone(c.maluPhone).endsWith(cleanPhone.slice(-8))))
  );
  if (idx === -1) return null;

  const updated = {
    ...store.kanbanCards[idx],
    assignedBroker: assignedBroker || null,
    assignedUserId: assignedUserId || null,
    assignedUserEmail: assignedUserEmail ? String(assignedUserEmail).trim().toLowerCase() : null,
    updatedAt: new Date().toISOString(),
  };
  store.kanbanCards[idx] = updated;

  const convPhone = normalizePhone(updated.maluPhone || cleanPhone);
  if (convPhone && store.conversations?.[convPhone]) {
    store.conversations[convPhone].assignedBroker = updated.assignedBroker;
    store.conversations[convPhone].assignedUserId = updated.assignedUserId;
    store.conversations[convPhone].assignedUserEmail = updated.assignedUserEmail;
  }

  return updated;
}

export function resetMaluContactState(store, { phone, instance = null, reason = 'manual_test_reset' } = {}) {
  if (!store) return { ok: false, error: 'Store inválido.' };
  const cleanPhone = normalizePhone(phone || '');
  if (!cleanPhone || cleanPhone.length < 10) {
    return { ok: false, error: 'Número com DDD obrigatório para reset restrito a um único contato.' };
  }
  const activeInstance = store.config?.evolutionInstance || 'araujo-imoveis';
  if (instance && String(instance).trim() !== activeInstance) {
    return {
      ok: false,
      error: `Instância divergente: informada "${instance}", ativa "${activeInstance}".`,
    };
  }

  store.conversations = store.conversations || {};
  const conv = store.conversations[cleanPhone];
  if (!conv) {
    return {
      ok: true,
      existed: false,
      phone: cleanPhone,
      instance: activeInstance,
      message: 'Contato ainda não possui estado salvo na Malu (já será tratado como primeiro contato).',
    };
  }

  const nowIso = new Date().toISOString();
  const snapshot = {
    archivedAt: nowIso,
    reason,
    greeted: Boolean(conv.greeted),
    intent: conv.intent || 'indefinido',
    extractedProfile: conv.extractedProfile ? JSON.parse(JSON.stringify(conv.extractedProfile)) : null,
    demands: Array.isArray(conv.demands) ? JSON.parse(JSON.stringify(conv.demands)) : [],
    askedSlots: Array.isArray(conv.askedSlots) ? [...conv.askedSlots] : [],
    deferredSlots: Array.isArray(conv.deferredSlots) ? [...conv.deferredSlots] : [],
    lastAskedSlot: conv.lastAskedSlot || null,
    humanRequestCount: Number(conv.humanRequestCount || 0),
    countedHumanMessageIds: Array.isArray(conv.countedHumanMessageIds) ? [...conv.countedHumanMessageIds] : [],
    awaitingResumeChoice: Boolean(conv.awaitingResumeChoice),
    inFreshTriage: Boolean(conv.inFreshTriage),
    offeredSpecialist: Boolean(conv.offeredSpecialist),
    siteContext: conv.siteContext ? JSON.parse(JSON.stringify(conv.siteContext)) : null,
    sentSiteLinkAlugar: Boolean(conv.sentSiteLinkAlugar),
    sentSiteLinkComprar: Boolean(conv.sentSiteLinkComprar),
  };

  conv.archivedMaluStates = Array.isArray(conv.archivedMaluStates) ? conv.archivedMaluStates : [];
  conv.archivedMaluStates.push(snapshot);
  if (conv.archivedMaluStates.length > 10) {
    conv.archivedMaluStates = conv.archivedMaluStates.slice(-10);
  }

  // Zera APENAS o estado que a Malu consulta para este contato (preserva messages, kanbanCards, clientes e histórico arquivado)
  conv.greeted = false;
  conv.intent = 'indefinido';
  conv.extractedProfile = {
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
  };
  conv.demands = [];
  conv.askedSlots = [];
  conv.deferredSlots = [];
  conv.lastAskedSlot = null;
  conv.awaitingName = false;
  conv.nameConfirmed = false;
  conv.nameDeclined = false;
  conv.interestTag = '';
  conv.humanRequestCount = 0;
  conv.countedHumanMessageIds = [];
  conv.awaitingResumeChoice = false;
  conv.inFreshTriage = false;
  conv.offeredSpecialist = false;
  conv.siteContext = null;
  conv.sentSiteLinkAlugar = false;
  conv.sentSiteLinkComprar = false;
  conv.awaitingPropertyCode = false;
  conv.humanPaused = false;
  conv.status = 'active';
  conv.lastResetAt = nowIso;
  conv.updatedAt = nowIso;

  return {
    ok: true,
    existed: true,
    reversible: true,
    phone: cleanPhone,
    instance: activeInstance,
    preservedMessagesCount: (conv.messages || []).length,
    preservedKanbanCardsCount: (store.kanbanCards || []).length,
    archivedStatesCount: conv.archivedMaluStates.length,
    resetAt: nowIso,
  };
}

export function restoreMaluContactState(store, { phone } = {}) {
  if (!store) return { ok: false, error: 'Store inválido.' };
  const cleanPhone = normalizePhone(phone || '');
  const conv = store.conversations?.[cleanPhone];
  if (!conv || !Array.isArray(conv.archivedMaluStates) || conv.archivedMaluStates.length === 0) {
    return { ok: false, error: 'Nenhum estado arquivado encontrado para restaurar neste contato.' };
  }
  const snap = conv.archivedMaluStates.pop();
  conv.greeted = snap.greeted;
  conv.intent = snap.intent;
  conv.extractedProfile = snap.extractedProfile || conv.extractedProfile;
  conv.demands = snap.demands || [];
  conv.askedSlots = snap.askedSlots || [];
  conv.deferredSlots = snap.deferredSlots || [];
  conv.lastAskedSlot = snap.lastAskedSlot || null;
  conv.humanRequestCount = snap.humanRequestCount || 0;
  conv.countedHumanMessageIds = snap.countedHumanMessageIds || [];
  conv.awaitingResumeChoice = snap.awaitingResumeChoice || false;
  conv.inFreshTriage = snap.inFreshTriage || false;
  conv.offeredSpecialist = snap.offeredSpecialist || false;
  conv.siteContext = snap.siteContext || null;
  conv.sentSiteLinkAlugar = snap.sentSiteLinkAlugar || false;
  conv.sentSiteLinkComprar = snap.sentSiteLinkComprar || false;
  conv.updatedAt = new Date().toISOString();
  return { ok: true, phone: cleanPhone, restoredFrom: snap.archivedAt };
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
    const res = await fetch(`${crmHost}/api/properties?includeAll=1`, { cache: 'no-store' });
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

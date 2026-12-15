// Serverless endpoint to manage system users globally across all devices
// Primary storage: Supabase Storage (crm-data/users.json) — 100% reliable, zero 503.
// Legacy fallback: dpaste.org + keyvalue.immanuel.co (only if SUPABASE_URL is not set).
import { isSupabaseConfigured, readJsonFromSupabase, writeJsonToSupabase } from './_lib/supabaseStore.js';

const BUCKET_ID = process.env.KV_BUCKET_ID || "araujo_imoveis_crm_users_v2";
const USERS_STORE_KEY = "users_store_v3";
const USERS_CACHE_TTL_MS = 4000;

export const defaultUsers = [
  {
    id: "u_1787097965702",
    name: "Marcelo",
    email: "marcaiasolucoes@gmail.com",
    role: "Administrador",
    status: "Ativo",
    password: "123456",
    color: "#3b82f6"
  },
  {
    id: "u_miguel_colaborador",
    name: "Miguel",
    email: "miguelmr.pessoal@gmail.com",
    role: "Administrador",
    status: "Ativo",
    password: "123456",
    color: "#10b981"
  }
];

const SEED_CONTRACT_PORTAL_USERS = [
  {
    id: "usr_prop_patricia_reis",
    name: "Patricia Ribeiro Alves Reis",
    email: "patricia.reis@araujoimoveis.com.br",
    phone: "(33) 99914-1089",
    cpf: "819.899.891-87",
    rg: "1.698.745 / SSP-DF",
    address: "Rua Professor Olinto, nº 331, Casa, Caratinga-MG",
    role: "Proprietário",
    status: "Ativo",
    password: "819899",
    color: "#ec4899"
  },
  {
    id: "usr_inq_felipe_ferreira",
    name: "Felipe José Ferreira",
    email: "felipe.ferreira@araujoimoveis.com.br",
    phone: "(33) 99828-1437",
    cpf: "020.845.106-43",
    rg: "MG-20.183.288 / SSP-MG",
    address: "Rua Professor Olinto, nº 331, Apartamento 01, Nossa Senhora Aparecida, Caratinga-MG",
    role: "Inquilino",
    status: "Ativo",
    password: "020845",
    color: "#f97316"
  },
  {
    id: "usr_prop_genadir_silva",
    name: "Genadir Florentino da Silva",
    email: "genadir.silva@araujoimoveis.com.br",
    phone: "",
    cpf: "058.493.436-01",
    rg: "MG-13268271 SSP",
    address: "Cabeceira do Jacutinga, s/n, Distrito de Santa Luzia, Caratinga-MG",
    role: "Proprietário",
    status: "Ativo",
    password: "058493",
    color: "#8b5cf6"
  },
  {
    id: "usr_inq_elisabeth_batalha",
    name: "Elisabeth Carlos Batalha",
    email: "elisabeth.batalha@araujoimoveis.com.br",
    phone: "",
    cpf: "565.385.966-49",
    rg: "MG3690547 SSP",
    address: "Rua Raimunda Lopes da Cunha, nº 125, Bairro Limoeiro, Caratinga-MG",
    spouse: "Silvio das Dores Gonçalves de Sousa (CPF 041.830.916-75)",
    role: "Inquilino",
    status: "Ativo",
    password: "565385",
    color: "#f59e0b"
  }
];

function encodeBase64Url(str) {
  return Buffer.from(str, 'utf-8').toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

function decodeBase64Url(safeStr) {
  if (!safeStr) return '';
  const clean = safeStr.replace(/"/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - clean.length % 4) % 4);
  return Buffer.from(padded, 'base64').toString('utf-8');
}

function isMasterUser(u) {
  if (!u) return false;
  const id = String(u.id || '').toLowerCase().trim();
  const email = String(u.email || '').toLowerCase().trim();
  return (
    id === 'u_1787097965702' ||
    id === 'u_miguel_colaborador' ||
    id.includes('marcelo') ||
    id.includes('miguel') ||
    email === 'marcaiasolucoes@gmail.com' ||
    email === 'miguelmr.pessoal@gmail.com' ||
    email.includes('marcaiasolucoes') ||
    email.includes('marcalasolucoes') ||
    email.includes('miguelmr.pessoal') ||
    email.includes('miguelplaysn')
  );
}

function normalizeUserRecord(u) {
  if (!u || typeof u !== 'object') return null;
  const email = String(u.email || '').trim().toLowerCase();
  const id = String(u.id || (email ? `u_${Buffer.from(email).toString('hex').slice(0, 12)}` : `u_${Date.now()}`)).trim();
  const normalized = {
    ...u,
    id,
    name: String(u.name || email || 'Usuário').trim(),
    email,
    role: u.role || 'Colaborador',
    status: u.status || 'Ativo',
    password: String(u.password || '123456').trim()
  };
  if (isMasterUser(normalized)) {
    normalized.role = 'Administrador';
    normalized.status = 'Ativo';
  }
  return normalized;
}

const DISTINCT_USER_COLORS = [
  '#3b82f6', // Azul
  '#10b981', // Verde
  '#ec4899', // Rosa
  '#f97316', // Laranja
  '#8b5cf6', // Roxo
  '#f59e0b', // Âmbar
  '#06b6d4', // Ciano
  '#14b8a6'  // Turquesa
];

function ensureMasterUsers(usersList) {
  const map = new Map();
  (usersList || []).forEach((raw, idx) => {
    const u = normalizeUserRecord(raw);
    if (!u) return;
    const key = u.email || u.id;
    const existing = map.get(key) || {};
    const merged = { ...existing, ...u };
    if (!merged.color) {
      merged.color = DISTINCT_USER_COLORS[idx % DISTINCT_USER_COLORS.length];
    }
    map.set(key, merged);
  });

  defaultUsers.forEach(defUser => {
    const key = defUser.email.toLowerCase().trim();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...defUser });
    } else {
      map.set(key, { ...defUser, ...existing, role: 'Administrador', status: 'Ativo' });
    }
  });

  return Array.from(map.values());
}

async function fetchWithRetry(url, options = {}, retries = 3, timeoutMs = 6000) {
  let lastErr = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok || (res.status >= 400 && res.status < 500)) {
        return res;
      }
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
    }
    if (attempt < retries) {
      await new Promise(r => setTimeout(r, 250 * attempt));
    }
  }
  if (lastErr) throw lastErr;
  return null;
}

let memoryUsersCache = null;
let memoryUsersLoadedAt = 0;

export async function saveUsersToCloud(usersList) {
  const sanitized = ensureMasterUsers(usersList);
  const payload = {
    version: 3,
    updatedAt: new Date().toISOString(),
    users: sanitized
  };

  if (isSupabaseConfigured()) {
    await writeJsonToSupabase('users', payload);
    memoryUsersCache = sanitized;
    memoryUsersLoadedAt = Date.now();
    return sanitized;
  }

  const form = new URLSearchParams();
  form.set('content', JSON.stringify(payload));
  form.set('syntax', 'json');
  form.set('expiry_days', '365');

  const pasteRes = await fetchWithRetry('https://dpaste.org/api/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString()
  }, 3, 8000);

  if (!pasteRes || !pasteRes.ok) {
    throw new Error(`Falha ao gravar usuários no dpaste (${pasteRes?.status || 'sem resposta'})`);
  }

  const pasteUrl = (await pasteRes.text()).trim().replace(/^"|"$/g, '');
  if (!pasteUrl.startsWith('http')) {
    throw new Error(`URL inválida retornada pelo dpaste: ${pasteUrl.slice(0, 60)}`);
  }

  const pointer = encodeBase64Url(pasteUrl);
  const kvRes = await fetchWithRetry(
    `https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/${USERS_STORE_KEY}/${pointer}`,
    { method: 'POST' },
    3,
    6000
  );

  if (!kvRes || !kvRes.ok) {
    throw new Error(`Falha ao atualizar ponteiro de usuários na nuvem (${kvRes?.status || 'sem resposta'})`);
  }

  memoryUsersCache = sanitized;
  memoryUsersLoadedAt = Date.now();
  return sanitized;
}

export async function loadUsersFromCloud({ bypassCache = false } = {}) {
  if (!bypassCache && memoryUsersCache && (Date.now() - memoryUsersLoadedAt) < USERS_CACHE_TTL_MS) {
    return memoryUsersCache;
  }

  if (isSupabaseConfigured()) {
    try {
      const parsed = await readJsonFromSupabase('users');
      const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.users) ? parsed.users : []);
      if (list.length > 0) {
        const normalized = ensureMasterUsers(list);
        memoryUsersCache = normalized;
        memoryUsersLoadedAt = Date.now();
        return normalized;
      }
    } catch (sbErr) {
      console.warn("loadUsersFromCloud Supabase error:", sbErr.message);
      if (memoryUsersCache) return memoryUsersCache;
    }
  }

  try {
    const kvRes = await fetchWithRetry(
      `https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/${USERS_STORE_KEY}`,
      { cache: 'no-store' },
      3,
      6000
    );

    if (kvRes && kvRes.ok) {
      const raw = (await kvRes.text() || '').trim();
      if (raw && raw !== '""' && raw !== '"null"' && raw !== 'null') {
        const decoded = decodeBase64Url(raw).trim();
        let jsonText = '';

        if (decoded.startsWith('http://') || decoded.startsWith('https://')) {
          const pasteUrl = decoded.endsWith('/raw') ? decoded : `${decoded.replace(/\/$/, '')}/raw`;
          const pasteRes = await fetchWithRetry(pasteUrl, { cache: 'no-store' }, 3, 7000);
          if (pasteRes && pasteRes.ok) {
            jsonText = await pasteRes.text();
          }
        } else if (decoded.startsWith('{') || decoded.startsWith('[')) {
          jsonText = decoded;
        }

        if (jsonText) {
          const parsed = JSON.parse(jsonText);
          const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.users) ? parsed.users : []);
          if (list.length > 0) {
            const normalized = ensureMasterUsers(list);
            memoryUsersCache = normalized;
            memoryUsersLoadedAt = Date.now();
            return normalized;
          }
        }
      }
    }
  } catch (err) {
    console.warn("loadUsersFromCloud error:", err.message);
    if (memoryUsersCache) {
      return memoryUsersCache;
    }
  }

  // Primeira inicialização do novo formato v3: carrega mestres + clientes dos contratos e já persiste
  const initialUsers = ensureMasterUsers([...defaultUsers, ...SEED_CONTRACT_PORTAL_USERS]);
  try {
    await saveUsersToCloud(initialUsers);
  } catch (initErr) {
    console.warn("Initial v3 users seed error:", initErr.message);
  }
  memoryUsersCache = initialUsers;
  memoryUsersLoadedAt = Date.now();
  return initialUsers;
}

export default async function handler(req, res) {
  // CORS & No-Cache Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Sub-recurso consolidado: Termos de Retirada de Chaves Assinados (?type=key_terms)
  if (req.query?.type === 'key_terms' || req.body?.resource === 'key_terms') {
    try {
      const readTerms = async () => {
        if (isSupabaseConfigured()) {
          const parsed = await readJsonFromSupabase('key-terms');
          if (parsed) {
            return Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.terms) ? parsed.terms : []);
          }
        }
        return [];
      };

      if (req.method === 'GET') {
        const terms = await readTerms();
        return res.status(200).json({ success: true, terms });
      }

      if (req.method === 'POST') {
        const body = req.body || {};

        // Atualização de status de retirada/devolução da chave
        if (body.action === 'update_status' && body.id && body.status) {
          const targetId = String(body.id).trim();
          const nextStatus = String(body.status).trim();
          const nowIso = new Date().toISOString();
          const current = await readTerms();
          let updatedTerm = null;
          const updated = current.map(item => {
            if (item.id !== targetId) return item;
            updatedTerm = {
              ...item,
              status: nextStatus,
              updatedAt: nowIso,
              ...(nextStatus === 'Chave Retirada' ? { pickedUpAt: item.pickedUpAt || nowIso } : {}),
              ...(nextStatus === 'Chave Devolvida' ? { returnedAt: nowIso } : {})
            };
            return updatedTerm;
          });
          if (!updatedTerm) {
            return res.status(404).json({ error: 'Termo não encontrado.' });
          }
          if (isSupabaseConfigured()) {
            await writeJsonToSupabase('key-terms', { version: 1, updatedAt: nowIso, terms: updated });
          }
          return res.status(200).json({ success: true, term: updatedTerm, terms: updated });
        }

        const t = body.term;
        if (!t || !String(t.nome || '').trim() || !String(t.cpf || '').trim()) {
          return res.status(400).json({ error: 'Nome e CPF são obrigatórios.' });
        }
        const signedAt = new Date().toISOString();
        const record = {
          id: `tk_${Date.now()}`,
          protocolo: `CHV-${String(Date.now()).slice(-6)}`,
          nome: String(t.nome).trim(),
          cpf: String(t.cpf).trim(),
          rg: String(t.rg || '').trim(),
          telefone: String(t.telefone || '').trim(),
          codigoImovel: String(t.codigoImovel || '').trim().toUpperCase(),
          tituloImovel: String(t.tituloImovel || '').trim(),
          dataRetirada: String(t.dataRetirada || signedAt.split('T')[0]),
          signatureDataUrl: String(t.signatureDataUrl || ''),
          status: 'Aguardando Retirada',
          signedAt
        };

        const current = await readTerms();
        const updated = [record, ...current].slice(0, 200);
        if (isSupabaseConfigured()) {
          await writeJsonToSupabase('key-terms', { version: 1, updatedAt: signedAt, terms: updated });

          // Avisa automaticamente no Chat Interno que o cliente assinou o termo e vai buscar a chave
          try {
            const chatParsed = await readJsonFromSupabase('internal-chat').catch(() => null);
            const chatList = Array.isArray(chatParsed)
              ? chatParsed
              : (Array.isArray(chatParsed?.messages) ? chatParsed.messages : []);
            const propFullLabel = record.codigoImovel && record.tituloImovel
              ? `${record.codigoImovel} — ${record.tituloImovel}`
              : (record.codigoImovel || record.tituloImovel || 'Imóvel não informado');
            const chatMsg = {
              id: `ic_term_${Date.now()}`,
              channelId: 'geral',
              senderEmail: 'agente@araujoimoveiscaratinga.com.br',
              senderName: `Agente ARAÚJO • ${record.nome}`,
              senderColor: '#10b981',
              recipientEmail: '',
              text: [
                `✅ Termo de Chave ASSINADO (${record.protocolo})`,
                `👤 Cliente: ${record.nome}`,
                `📄 CPF: ${record.cpf}${record.telefone ? ` • 📱 ${record.telefone}` : ''}`,
                `🏠 Imóvel: ${propFullLabel}`,
                `🔑 Assinou o termo e vai buscar a chave na imobiliária.`
              ].join('\n'),
              createdAt: signedAt
            };
            await writeJsonToSupabase('internal-chat', {
              version: 1,
              updatedAt: signedAt,
              messages: [...chatList, chatMsg].slice(-300)
            });
          } catch (chatErr) {
            console.warn('Falha ao avisar chat interno sobre termo assinado:', chatErr.message);
          }
        }
        return res.status(200).json({ success: true, term: record });
      }

      if (req.method === 'DELETE') {
        const targetId = String(req.query?.id || req.body?.id || '').trim();
        if (!targetId) return res.status(400).json({ error: 'Missing term id' });
        const current = await readTerms();
        const updated = current.filter(item => item.id !== targetId);
        if (isSupabaseConfigured()) {
          await writeJsonToSupabase('key-terms', { version: 1, updatedAt: new Date().toISOString(), terms: updated });
        }
        return res.status(200).json({ success: true, terms: updated });
      }

      return res.status(405).json({ error: 'Method not allowed' });
    } catch (termErr) {
      console.error('Key terms API error:', termErr);
      return res.status(503).json({ error: termErr.message || 'Erro ao salvar termo assinado.' });
    }
  }

  // Sub-recurso consolidado: Chat Interno da Equipe (?type=internal_chat)
  if (req.query?.type === 'internal_chat' || req.body?.resource === 'internal_chat') {
    try {
      const readChat = async () => {
        if (isSupabaseConfigured()) {
          const parsed = await readJsonFromSupabase('internal-chat');
          if (parsed) {
            return Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.messages) ? parsed.messages : []);
          }
        }
        return [];
      };
      const writeChat = async (messages) => {
        const trimmed = (Array.isArray(messages) ? messages : []).slice(-300);
        const payload = { version: 1, updatedAt: new Date().toISOString(), messages: trimmed };
        if (isSupabaseConfigured()) {
          await writeJsonToSupabase('internal-chat', payload);
        }
        return trimmed;
      };

      if (req.method === 'GET') {
        const messages = await readChat();
        return res.status(200).json({ success: true, messages });
      }

      if (req.method === 'POST') {
        const body = req.body || {};
        const msg = body.message;
        if (!msg || !String(msg.text || '').trim()) {
          return res.status(400).json({ error: 'Mensagem vazia.' });
        }
        const newMsg = {
          id: msg.id || `ic_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          channelId: String(msg.channelId || 'geral').trim(),
          senderEmail: String(msg.senderEmail || '').trim().toLowerCase(),
          senderName: String(msg.senderName || 'Equipe').trim(),
          senderColor: String(msg.senderColor || '#3b82f6').trim(),
          recipientEmail: String(msg.recipientEmail || '').trim().toLowerCase(),
          text: String(msg.text).trim().slice(0, 2000),
          createdAt: new Date().toISOString()
        };
        const current = await readChat();
        const saved = await writeChat([...current, newMsg]);
        return res.status(200).json({ success: true, message: newMsg, messages: saved });
      }

      if (req.method === 'DELETE') {
        const targetId = String(req.query?.id || req.body?.id || '').trim();
        if (!targetId) return res.status(400).json({ error: 'Missing message id' });
        const current = await readChat();
        const saved = await writeChat(current.filter(m => m.id !== targetId));
        return res.status(200).json({ success: true, messages: saved });
      }

      return res.status(405).json({ error: 'Method not allowed' });
    } catch (chatErr) {
      console.error("Internal chat API error:", chatErr);
      return res.status(503).json({ error: chatErr.message || 'Erro ao sincronizar chat interno.' });
    }
  }

  // Sub-recurso consolidado: Contratos Criados (?type=contracts) — evita exceder o limite de 12 funções do plano Hobby da Vercel
  if (req.query?.type === 'contracts' || req.body?.resource === 'contracts') {
    try {
      const readContracts = async () => {
        if (isSupabaseConfigured()) {
          const parsed = await readJsonFromSupabase('contracts');
          if (parsed) {
            return Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.contracts) ? parsed.contracts : []);
          }
        }
        return [];
      };
      const writeContracts = async (list) => {
        const payload = { version: 1, updatedAt: new Date().toISOString(), contracts: Array.isArray(list) ? list : [] };
        if (isSupabaseConfigured()) {
          await writeJsonToSupabase('contracts', payload);
        }
        return payload.contracts;
      };

      if (req.method === 'GET') {
        const list = await readContracts();
        return res.status(200).json({ success: true, contracts: list });
      }

      if (req.method === 'POST') {
        const body = req.body || {};
        if (body.action === 'upsert' && body.contract) {
          const nowIso = new Date().toISOString();
          const incoming = {
            ...body.contract,
            id: body.contract.id || `ctr_${Date.now()}`,
            updatedAt: nowIso,
            createdAt: body.contract.createdAt || nowIso
          };
          const current = await readContracts();
          const idx = current.findIndex(item => item.id === incoming.id);
          const next = [...current];
          if (idx >= 0) next[idx] = { ...next[idx], ...incoming };
          else next.unshift(incoming);
          const saved = await writeContracts(next);
          return res.status(200).json({ success: true, contract: incoming, contracts: saved });
        }
        return res.status(400).json({ error: 'Ação inválida para contratos.' });
      }

      if (req.method === 'DELETE') {
        const targetId = String(req.query?.id || req.body?.id || '').trim();
        if (!targetId) return res.status(400).json({ error: 'Missing contract id' });
        const current = await readContracts();
        const saved = await writeContracts(current.filter(item => item.id !== targetId));
        return res.status(200).json({ success: true, contracts: saved });
      }

      return res.status(405).json({ error: 'Method not allowed' });
    } catch (ctrErr) {
      console.error("Contracts API error:", ctrErr);
      return res.status(503).json({ error: ctrErr.message || 'Erro ao sincronizar contratos.' });
    }
  }

  // Sub-recurso consolidado: Quadro de Investidores (?type=investors) — evita exceder o limite de 12 funções do plano Hobby da Vercel
  if (req.query?.type === 'investors' || req.body?.resource === 'investors') {
    try {
      const readInvestors = async () => {
        if (isSupabaseConfigured()) {
          const parsed = await readJsonFromSupabase('investors');
          if (parsed) {
            return Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.investors) ? parsed.investors : []);
          }
        }
        return [];
      };
      const writeInvestors = async (list) => {
        const payload = { version: 1, updatedAt: new Date().toISOString(), investors: Array.isArray(list) ? list : [] };
        if (isSupabaseConfigured()) {
          await writeJsonToSupabase('investors', payload);
        }
        return payload.investors;
      };

      if (req.method === 'GET') {
        const list = await readInvestors();
        return res.status(200).json(list);
      }

      if (req.method === 'POST') {
        const body = req.body || {};
        if (body.action === 'upsert' && body.investor) {
          const incoming = {
            ...body.investor,
            id: body.investor.id || `inv_${Date.now()}`,
            updatedAt: new Date().toISOString(),
            createdAt: body.investor.createdAt || new Date().toISOString()
          };
          const current = await readInvestors();
          const idx = current.findIndex(item => item.id === incoming.id);
          const next = [...current];
          if (idx >= 0) next[idx] = { ...next[idx], ...incoming };
          else next.unshift(incoming);
          const saved = await writeInvestors(next);
          return res.status(200).json({ success: true, investor: incoming, investors: saved });
        }
        return res.status(400).json({ error: 'Ação inválida para investidores.' });
      }

      if (req.method === 'DELETE') {
        const targetId = String(req.query?.id || req.body?.id || '').trim();
        if (!targetId) return res.status(400).json({ error: 'Missing investor id' });
        const current = await readInvestors();
        const saved = await writeInvestors(current.filter(item => item.id !== targetId));
        return res.status(200).json({ success: true, investors: saved });
      }

      return res.status(405).json({ error: 'Method not allowed' });
    } catch (invErr) {
      console.error("Investors API error:", invErr);
      return res.status(503).json({ error: invErr.message || 'Erro ao sincronizar investidores.' });
    }
  }

  try {
    if (req.method === 'GET') {
      const users = await loadUsersFromCloud({ bypassCache: req.query?.fresh === '1' });
      return res.status(200).json(users);
    }

    if (req.method === 'POST') {
      const body = req.body || {};

      // Ação atômica: criar ou atualizar um único usuário sem sobrescrever outros computadores
      if (body.action === 'upsert' && body.user) {
        const incoming = normalizeUserRecord(body.user);
        if (!incoming || !incoming.email) {
          return res.status(400).json({ error: 'Dados do usuário inválidos (e-mail obrigatório).' });
        }
        const current = await loadUsersFromCloud({ bypassCache: true });
        const idx = current.findIndex(u =>
          (u.id && u.id === incoming.id) ||
          (u.email && u.email.toLowerCase() === incoming.email.toLowerCase())
        );

        const next = [...current];
        if (idx >= 0) {
          next[idx] = { ...next[idx], ...incoming, id: next[idx].id || incoming.id };
        } else {
          next.push(incoming);
        }

        const saved = await saveUsersToCloud(next);
        return res.status(200).json({ success: true, count: saved.length, user: incoming, users: saved });
      }

      // Compatibilidade com envio de array completo (legado / outras abas abertas):
      // APENAS adiciona usuários que ainda NÃO existem na nuvem.
      // NUNCA sobrescreve cor/nome/senha/função de usuários já existentes (edições oficiais usam action: 'upsert').
      const rawUsers = Array.isArray(body) ? body : (Array.isArray(body.users) ? body.users : null);
      if (!rawUsers) {
        return res.status(400).json({ error: 'Body must be an array of users or { action: "upsert", user }' });
      }

      const currentCloud = await loadUsersFromCloud({ bypassCache: true });
      const mergedMap = new Map();
      currentCloud.forEach(u => {
        const key = (u.email || u.id || '').toString().toLowerCase().trim();
        if (key) mergedMap.set(key, u);
      });

      let addedNew = false;
      rawUsers.forEach(raw => {
        const u = normalizeUserRecord(raw);
        if (!u) return;
        const key = (u.email || u.id || '').toString().toLowerCase().trim();
        if (!key) return;
        if (!mergedMap.has(key)) {
          mergedMap.set(key, u);
          addedNew = true;
        }
      });

      if (!addedNew) {
        return res.status(200).json({ success: true, count: currentCloud.length, users: currentCloud, unchanged: true });
      }

      const saved = await saveUsersToCloud(Array.from(mergedMap.values()));
      return res.status(200).json({ success: true, count: saved.length, users: saved });
    }

    if (req.method === 'DELETE') {
      const targetId = String(req.query?.id || req.body?.id || '').trim().toLowerCase();
      const targetEmail = String(req.query?.email || req.body?.email || '').trim().toLowerCase();
      if (!targetId && !targetEmail) {
        return res.status(400).json({ error: 'Missing user id or email' });
      }

      if (isMasterUser({ id: targetId, email: targetEmail })) {
        return res.status(403).json({
          error: 'Usuários mestres (Marcelo e Miguel) possuem imunidade e não podem ser excluídos.'
        });
      }

      const current = await loadUsersFromCloud({ bypassCache: true });
      const filtered = current.filter(u => {
        if (isMasterUser(u)) return true;
        const uId = String(u.id || '').trim().toLowerCase();
        const uEmail = String(u.email || '').trim().toLowerCase();
        if (targetId && uId === targetId) return false;
        if (targetEmail && uEmail === targetEmail) return false;
        return true;
      });

      const saved = await saveUsersToCloud(filtered);
      return res.status(200).json({ success: true, count: saved.length, users: saved });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error("Users API error:", err);
    return res.status(503).json({ error: err.message || 'Falha ao sincronizar usuários na nuvem.' });
  }
}

// Serverless endpoint to manage real-estate investors (pessoas com potencial de compra) across all devices
import { isSupabaseConfigured, readJsonFromSupabase, writeJsonToSupabase } from './_lib/supabaseStore.js';

const BUCKET_ID = process.env.KV_BUCKET_ID || "araujo_imoveis_crm_users_v2";
const INVESTORS_KEY = "araujo_investors_v1";
const CACHE_TTL_MS = 4000;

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

async function fetchWithRetry(url, options = {}, retries = 5, timeoutMs = 6500) {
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
      await new Promise(r => setTimeout(r, 350 * attempt));
    }
  }
  if (lastErr) throw lastErr;
  return null;
}

let memoryCache = null;
let memoryLoadedAt = 0;

async function loadInvestors({ bypassCache = false } = {}) {
  if (!bypassCache && memoryCache && (Date.now() - memoryLoadedAt) < CACHE_TTL_MS) {
    return memoryCache;
  }

  if (isSupabaseConfigured()) {
    try {
      const parsed = await readJsonFromSupabase('investors');
      if (parsed) {
        const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.investors) ? parsed.investors : []);
        memoryCache = list;
        memoryLoadedAt = Date.now();
        return list;
      }
    } catch (sbErr) {
      console.warn("loadInvestors Supabase error:", sbErr.message);
      if (memoryCache) return memoryCache;
    }
  }

  try {
    const kvRes = await fetchWithRetry(
      `https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/${INVESTORS_KEY}`,
      { cache: 'no-store' },
      5,
      6000
    );
    if (kvRes && kvRes.ok) {
      const raw = (await kvRes.text() || '').trim();
      if (raw && raw !== '""' && raw !== '"null"' && raw !== 'null') {
        const decoded = decodeBase64Url(raw).trim();
        let jsonText = '';
        if (decoded.startsWith('http://') || decoded.startsWith('https://')) {
          const pasteUrl = decoded.endsWith('/raw') ? decoded : `${decoded.replace(/\/$/, '')}/raw`;
          const pasteRes = await fetchWithRetry(pasteUrl, { cache: 'no-store' }, 5, 7000);
          if (pasteRes && pasteRes.ok) {
            jsonText = await pasteRes.text();
          }
        } else if (decoded.startsWith('[') || decoded.startsWith('{')) {
          jsonText = decoded;
        }
        if (jsonText) {
          const parsed = JSON.parse(jsonText);
          const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.investors) ? parsed.investors : []);
          memoryCache = list;
          memoryLoadedAt = Date.now();
          return list;
        }
      }
    }
  } catch (err) {
    console.warn("loadInvestors error:", err.message);
    if (memoryCache) return memoryCache;
  }

  memoryCache = [];
  memoryLoadedAt = Date.now();
  return [];
}

async function saveInvestors(list) {
  const payload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    investors: Array.isArray(list) ? list : []
  };

  if (isSupabaseConfigured()) {
    await writeJsonToSupabase('investors', payload);
    memoryCache = payload.investors;
    memoryLoadedAt = Date.now();
    return payload.investors;
  }

  const form = new URLSearchParams();
  form.set('content', JSON.stringify(payload));
  form.set('syntax', 'json');
  form.set('expiry_days', '365');

  const pasteRes = await fetchWithRetry('https://dpaste.org/api/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString()
  }, 5, 8000);

  if (!pasteRes || !pasteRes.ok) {
    throw new Error(`Falha ao gravar investidores no dpaste (${pasteRes?.status || 'sem resposta'})`);
  }

  const pasteUrl = (await pasteRes.text()).trim().replace(/^"|"$/g, '');
  if (!pasteUrl.startsWith('http')) {
    throw new Error(`URL inválida do dpaste: ${pasteUrl.slice(0, 60)}`);
  }

  const pointer = encodeBase64Url(pasteUrl);
  const kvRes = await fetchWithRetry(
    `https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/${INVESTORS_KEY}/${pointer}`,
    { method: 'POST' },
    5,
    6500
  );

  if (!kvRes || !kvRes.ok) {
    throw new Error(`Falha ao atualizar ponteiro de investidores na nuvem (${kvRes?.status || 'sem resposta'})`);
  }

  memoryCache = payload.investors;
  memoryLoadedAt = Date.now();
  return payload.investors;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const list = await loadInvestors({ bypassCache: req.query?.fresh === '1' });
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
        const current = await loadInvestors({ bypassCache: true });
        const idx = current.findIndex(item => item.id === incoming.id);
        const next = [...current];
        if (idx >= 0) {
          next[idx] = { ...next[idx], ...incoming };
        } else {
          next.unshift(incoming);
        }
        const saved = await saveInvestors(next);
        return res.status(200).json({ success: true, investor: incoming, investors: saved });
      }

      return res.status(400).json({ error: 'Ação inválida. Use { action: "upsert", investor }.' });
    }

    if (req.method === 'DELETE') {
      const targetId = String(req.query?.id || req.body?.id || '').trim();
      if (!targetId) {
        return res.status(400).json({ error: 'Missing investor id' });
      }
      const current = await loadInvestors({ bypassCache: true });
      const filtered = current.filter(item => item.id !== targetId);
      const saved = await saveInvestors(filtered);
      return res.status(200).json({ success: true, investors: saved });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error("Investors API error:", err);
    return res.status(503).json({ error: err.message || 'Erro ao sincronizar investidores.' });
  }
}

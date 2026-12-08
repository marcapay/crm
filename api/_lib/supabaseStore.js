// Unified Supabase Storage + Media client for Araújo Imóveis CRM
// Uses private bucket "crm-data" for JSON collections and public bucket "imoveis-media" for property photos.
// Zero extra dependencies — pure native fetch with timeout & retries.

const DATA_BUCKET = process.env.SUPABASE_DATA_BUCKET || 'crm-data';
const MEDIA_BUCKET = process.env.SUPABASE_MEDIA_BUCKET || 'imoveis-media';

function getSupabaseConfig() {
  const rawUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  // Normalize in case the user pasted ".../rest/v1/"
  const baseUrl = rawUrl.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  return { baseUrl, serviceKey };
}

export function isSupabaseConfigured() {
  const { baseUrl, serviceKey } = getSupabaseConfig();
  return Boolean(baseUrl && serviceKey);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000, retries = 3) {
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
      lastErr = new Error(`Supabase HTTP ${res.status}`);
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
    }
    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 250 * attempt));
    }
  }
  if (lastErr) throw lastErr;
  return null;
}

export async function readJsonFromSupabase(key) {
  const { baseUrl, serviceKey } = getSupabaseConfig();
  if (!baseUrl || !serviceKey) return null;

  const cleanKey = String(key || '').replace(/[^a-zA-Z0-9._/-]/g, '_');
  const url = `${baseUrl}/storage/v1/object/${DATA_BUCKET}/${cleanKey}.json?_t=${Date.now()}`;
  const res = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      cache: 'no-store',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Cache-Control': 'no-cache'
      }
    },
    8000,
    3
  );

  if (!res) return null;
  if (res.status === 404 || res.status === 400) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Supabase read failed (${res.status})`);
  }
  const text = await res.text();
  if (!text) return null;
  return JSON.parse(text);
}

export async function writeJsonToSupabase(key, data) {
  const { baseUrl, serviceKey } = getSupabaseConfig();
  if (!baseUrl || !serviceKey) return false;

  const cleanKey = String(key || '').replace(/[^a-zA-Z0-9._/-]/g, '_');
  const url = `${baseUrl}/storage/v1/object/${DATA_BUCKET}/${cleanKey}.json`;
  const body = JSON.stringify(data);

  const res = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true',
        'cache-control': '0'
      },
      body
    },
    10000,
    3
  );

  if (!res || !res.ok) {
    const errTxt = res ? await res.text().catch(() => '') : 'sem resposta';
    throw new Error(`Supabase write failed (${res?.status || 'net'}): ${errTxt.slice(0, 140)}`);
  }
  return true;
}

export async function uploadMediaToSupabase(objectPath, buffer, contentType = 'image/jpeg') {
  const { baseUrl, serviceKey } = getSupabaseConfig();
  if (!baseUrl || !serviceKey) return null;

  const cleanPath = String(objectPath || `img_${Date.now()}.jpg`).replace(/^\/+/, '');
  const url = `${baseUrl}/storage/v1/object/${MEDIA_BUCKET}/${cleanPath}`;

  const res = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': contentType,
        'x-upsert': 'true',
        'cache-control': '31536000'
      },
      body: buffer
    },
    15000,
    3
  );

  if (!res || !res.ok) {
    const errTxt = res ? await res.text().catch(() => '') : 'sem resposta';
    throw new Error(`Supabase media upload failed (${res?.status || 'net'}): ${errTxt.slice(0, 140)}`);
  }

  return `${baseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${cleanPath}`;
}

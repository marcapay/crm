// Centralized server-side OpenAI configuration for Araújo Imóveis CRM
// Reads from private Supabase Storage bucket ("crm-data/ai-server-config.json") or process.env.OPENAI_API_KEY.
// Never exposes the API key to the browser.

import { isSupabaseConfigured, readJsonFromSupabase, writeJsonToSupabase } from './supabaseStore.js';

const AI_CONFIG_KEY = 'ai-server-config';
const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedConfig = null;
let cachedAt = 0;

export async function getServerAiConfig({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedConfig && now - cachedAt < CACHE_TTL_MS) {
    return cachedConfig;
  }

  let cloudCfg = null;
  if (isSupabaseConfigured()) {
    try {
      cloudCfg = await readJsonFromSupabase(AI_CONFIG_KEY);
    } catch (err) {
      console.warn('[AI CONFIG] Failed to read from Supabase:', err.message);
    }
  }

  const envKey = (process.env.OPENAI_API_KEY || '').trim();
  const cloudKey = (cloudCfg?.openaiApiKey || '').trim();

  // Prefer cloud-configured key if explicitly set, otherwise fall back to Vercel env var
  const openaiApiKey = cloudKey || envKey || '';
  const provider = (cloudCfg?.provider || 'openai').trim();
  const model = (cloudCfg?.model || process.env.OPENAI_MODEL || 'gpt-4o').trim();

  cachedConfig = {
    provider,
    model,
    openaiApiKey,
    source: cloudKey ? 'supabase' : envKey ? 'env' : 'none',
    updatedAt: cloudCfg?.updatedAt || null,
  };
  cachedAt = now;
  return cachedConfig;
}

export async function getServerOpenAiKey({ forceRefresh = false } = {}) {
  const cfg = await getServerAiConfig({ forceRefresh });
  return (cfg.openaiApiKey || '').trim();
}

export async function saveServerAiConfig({ openaiApiKey, provider = 'openai', model = 'gpt-4o' }) {
  if (!isSupabaseConfigured()) {
    return false;
  }
  const payload = {
    provider: String(provider || 'openai').trim(),
    model: String(model || 'gpt-4o').trim(),
    openaiApiKey: String(openaiApiKey || '').trim(),
    updatedAt: new Date().toISOString(),
  };
  await writeJsonToSupabase(AI_CONFIG_KEY, payload);
  cachedConfig = {
    ...payload,
    source: payload.openaiApiKey ? 'supabase' : 'none',
  };
  cachedAt = Date.now();
  return true;
}

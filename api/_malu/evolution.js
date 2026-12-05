// Cliente REST direto para Evolution API v2.3.8 (pronto para migração futura para Meta Cloud API)
import { normalizePhone } from './store.js';

const DEFAULT_EVO_URL = 'https://araujo-imoveis-evolution-api.bscmk6.easypanel.host';
const DEFAULT_EVO_INSTANCE = 'araujo-imoveis';

export function getEvolutionConfig() {
  const baseUrl = (process.env.EVO_BASE_URL || DEFAULT_EVO_URL).trim().replace(/\/+$/, '');
  const apiKey = (process.env.EVO_API_KEY || '').trim();
  const instance = (process.env.EVO_INSTANCE || DEFAULT_EVO_INSTANCE).trim();
  const webhookSecret = (process.env.EVO_WEBHOOK_SECRET || '').trim();
  return { baseUrl, apiKey, instance, webhookSecret };
}

export function verifyWebhookAuth(req) {
  const { webhookSecret } = getEvolutionConfig();
  if (!webhookSecret) {
    // Se ainda não foi definido segredo no ambiente, permite operação mas sinaliza alerta de segurança
    return { ok: true, warning: 'EVO_WEBHOOK_SECRET não configurado no ambiente.' };
  }

  const headerSecret =
    req.headers?.['x-webhook-secret'] ||
    req.headers?.['webhook-authorization'] ||
    req.headers?.['authorization'] ||
    req.headers?.['apikey'] ||
    '';

  const tokenHeader = String(headerSecret).replace(/^bearer\s+/i, '').trim();
  const tokenQuery = String(req.query?.token || req.query?.secret || '').trim();

  if (tokenHeader === webhookSecret || tokenQuery === webhookSecret) {
    return { ok: true };
  }
  return { ok: false, error: 'Unauthorized webhook token' };
}

export function parseEvolutionWebhook(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, reason: 'empty_payload' };
  }

  const rawEvent = String(payload.event || '');
  const normalizedEvent = rawEvent.toUpperCase().replace(/[.-]/g, '_');
  const instance = String(payload.instance || getEvolutionConfig().instance);

  if (normalizedEvent !== 'MESSAGES_UPSERT' && normalizedEvent !== 'MESSAGE_UPSERT') {
    return { valid: false, reason: 'ignored_event', event: rawEvent, instance };
  }

  const rawData = payload.data || {};
  const data = rawData.message?.key ? rawData.message : rawData;

  if (!data || !data.key) {
    return { valid: false, reason: 'missing_key', event: rawEvent, instance };
  }

  const remoteJid = String(data.key.remoteJid || '');
  const isGroup =
    remoteJid.endsWith('@g.us') ||
    remoteJid.includes('@broadcast') ||
    remoteJid.includes('status@broadcast');

  const fromMe = data.key.fromMe === true;
  const messageId = String(data.key.id || '');
  const senderRaw = String(data.sender || data.participant || remoteJid);
  const phone = normalizePhone(senderRaw.split('@')[0] || '');
  const pushName = String(data.pushName || '').replace(/^[^a-zA-ZÀ-ÿ0-9]+/, '').trim();

  const messageContent = data.message || {};
  const text = String(
    messageContent.conversation ||
      messageContent.extendedTextMessage?.text ||
      messageContent.imageMessage?.caption ||
      messageContent.videoMessage?.caption ||
      messageContent.documentMessage?.caption ||
      data.text ||
      ''
  ).trim();

  let mediaType = 'text';
  if (messageContent.locationMessage) mediaType = 'location';
  else if (messageContent.audioMessage) mediaType = 'audio';
  else if (messageContent.imageMessage) mediaType = 'image';
  else if (messageContent.videoMessage) mediaType = 'video';
  else if (messageContent.documentMessage) mediaType = 'document';

  return {
    valid: true,
    event: rawEvent,
    instance,
    messageId,
    remoteJid,
    isGroup,
    fromMe,
    phone,
    pushName,
    text,
    mediaType,
    timestamp: data.messageTimestamp || Math.floor(Date.now() / 1000),
  };
}

export async function sendWhatsAppText({ to, text, instanceOverride = null, provider = 'evolution', linkPreview = false }) {
  // Permite injeção de transporte mock em testes automatizados
  if (typeof globalThis.__MALU_TEST_SENDER__ === 'function') {
    return await globalThis.__MALU_TEST_SENDER__({ to, text, instanceOverride, provider, linkPreview });
  }

  if (provider === 'meta_cloud') {
    // Camada preparada para futura migração para API oficial da Meta
    const phoneNumberId = (process.env.META_WA_PHONE_NUMBER_ID || '').trim();
    const metaToken = (process.env.META_WA_ACCESS_TOKEN || '').trim();
    if (!phoneNumberId || !metaToken) {
      return { ok: false, error: 'Credenciais Meta Cloud API não configuradas.' };
    }
    const cleanPhone = normalizePhone(to);
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${metaToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: cleanPhone,
        type: 'text',
        text: { body: text },
      }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      status: res.status,
      messageId: data?.messages?.[0]?.id || '',
      raw: data,
      error: res.ok ? null : data?.error?.message || `Meta HTTP ${res.status}`,
    };
  }

  const { baseUrl, apiKey, instance } = getEvolutionConfig();
  const targetInstance = (instanceOverride || instance).trim();
  const number = to.includes('@') ? to : `${normalizePhone(to)}@s.whatsapp.net`;
  const payload = {
    number,
    text,
    delay: 1200,
    linkPreview: Boolean(linkPreview),
  };

  try {
    let res;
    if (apiKey) {
      res = await fetch(`${baseUrl}/message/sendText/${encodeURIComponent(targetInstance)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: apiKey,
        },
        body: JSON.stringify(payload),
      });
    } else {
      // Fallback seguro via proxy backend já autenticado do CRM (/api/whatsapp?action=proxy)
      const crmHost = (process.env.NEXT_PUBLIC_CRM_URL || 'https://crm.araujoimoveiscaratinga.com.br').replace(/\/+$/, '');
      res = await fetch(`${crmHost}/api/whatsapp?action=proxy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: `/message/sendText/${encodeURIComponent(targetInstance)}`,
          method: 'POST',
          body: payload,
        }),
      });
    }

    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      status: res.status,
      messageId: data?.key?.id || data?.message?.key?.id || '',
      raw: data,
      error: res.ok ? null : data?.message || data?.error || `Evolution HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err.message || 'Falha de rede ao conectar na Evolution API',
    };
  }
}

// POST genérico na Evolution (direto com apikey do backend ou via proxy autenticado do CRM)
async function evoPost(path, payload) {
  const { baseUrl, apiKey } = getEvolutionConfig();
  try {
    let res;
    if (apiKey) {
      res = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: apiKey },
        body: JSON.stringify(payload),
      });
    } else {
      const crmHost = (process.env.NEXT_PUBLIC_CRM_URL || 'https://crm.araujoimoveiscaratinga.com.br').replace(/\/+$/, '');
      res = await fetch(`${crmHost}/api/whatsapp?action=proxy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, method: 'POST', body: payload }),
      });
    }
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      status: res.status,
      messageId: data?.key?.id || data?.message?.key?.id || '',
      raw: data,
      error: res.ok ? null : data?.message || data?.error || `Evolution HTTP ${res.status}`,
    };
  } catch (err) {
    return { ok: false, status: 0, error: err.message || 'Falha de rede ao conectar na Evolution API' };
  }
}

export async function sendWhatsAppLocation({ to, latitude, longitude, name, address, instanceOverride = null }) {
  if (typeof globalThis.__MALU_TEST_SENDER__ === 'function') {
    return await globalThis.__MALU_TEST_SENDER__({ to, type: 'location', latitude, longitude, name, address });
  }
  const { instance } = getEvolutionConfig();
  const targetInstance = (instanceOverride || instance).trim();
  const number = to.includes('@') ? to : `${normalizePhone(to)}@s.whatsapp.net`;
  return evoPost(`/message/sendLocation/${encodeURIComponent(targetInstance)}`, {
    number,
    name,
    address,
    latitude: Number(latitude),
    longitude: Number(longitude),
  });
}

export async function sendWhatsAppImage({ to, mediaUrl, caption = '', instanceOverride = null }) {
  if (typeof globalThis.__MALU_TEST_SENDER__ === 'function') {
    return await globalThis.__MALU_TEST_SENDER__({ to, type: 'image', mediaUrl, text: caption });
  }
  const { instance } = getEvolutionConfig();
  const targetInstance = (instanceOverride || instance).trim();
  const number = to.includes('@') ? to : `${normalizePhone(to)}@s.whatsapp.net`;
  return evoPost(`/message/sendMedia/${encodeURIComponent(targetInstance)}`, {
    number,
    mediatype: 'image',
    mimetype: 'image/jpeg',
    caption,
    media: mediaUrl,
    fileName: 'escritorio-araujo-imoveis.jpg',
  });
}

export async function checkEvolutionConnection(instanceOverride = null) {
  if (typeof globalThis.__MALU_TEST_HEALTH__ === 'function') {
    return await globalThis.__MALU_TEST_HEALTH__();
  }

  const { baseUrl, apiKey, instance } = getEvolutionConfig();
  const targetInstance = (instanceOverride || instance).trim();

  try {
    let res;
    if (apiKey) {
      res = await fetch(`${baseUrl}/instance/connectionState/${encodeURIComponent(targetInstance)}`, {
        headers: { apikey: apiKey },
      });
    } else {
      const crmHost = (process.env.NEXT_PUBLIC_CRM_URL || 'https://crm.araujoimoveiscaratinga.com.br').replace(/\/+$/, '');
      res = await fetch(`${crmHost}/api/whatsapp?action=status&instance=${encodeURIComponent(targetInstance)}`);
    }
    const data = await res.json().catch(() => ({}));
    const state = data?.instance?.state || data?.state || (res.ok ? 'unknown' : 'error');
    return {
      connected: state === 'open' || state === 'connected',
      state,
      instance: targetInstance,
      baseUrl,
      httpStatus: res.status,
    };
  } catch (err) {
    return {
      connected: false,
      state: 'unreachable',
      instance: targetInstance,
      baseUrl,
      error: err.message,
    };
  }
}

// Serverless endpoint to manage properties/fichas globally for Araújo Imóveis
// Synchronizes CRM (crm.araujoimoveiscaratinga.com.br) with the official Site (www.araujoimoveiscaratinga.com.br)
import fs from 'node:fs';
import { resolvePropertyCover, stripCacheParam } from './_lib/propertyCover.js';
import { isSupabaseConfigured, readJsonFromSupabase, writeJsonToSupabase } from './_lib/supabaseStore.js';

const BUCKET_ID = process.env.KV_BUCKET_ID || "araujo_imoveis_crm_users_v2";
const POINTER_KEY = "araujo_properties_store_ptr";
const CLOUD_BACKUP_URL = "https://api.restful-api.dev/objects/ff808181a09d98f701a1f4330be964d4";
const MEMORY_CACHE_TTL_MS = 4000;

let bundledSnapshotCache = null;
function loadBundledPropertiesSnapshot() {
  if (bundledSnapshotCache) return bundledSnapshotCache;
  try {
    const raw = fs.readFileSync(new URL('./_data/propertiesSnapshot.json', import.meta.url), 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      bundledSnapshotCache = parsed;
      return parsed;
    }
  } catch (err) {
    console.warn("loadBundledPropertiesSnapshot warning:", err.message);
  }
  return [];
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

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

// In-memory cache for fast serverless responses (short TTL to prevent stale covers across instances)
let memoryCache = null;
let memoryFichasCache = null;
let memoryDemandasCache = null;
let memoryDeletedDemandaIdsCache = null;
let memoryDeletedFichaIdsCache = null;
let memoryCacheLoadedAt = 0;

const FAKE_DEMANDA_IDS = new Set(['demanda_1', 'demanda_2', 'demanda_3', 'DL-1040', 'DL-1041', 'DL-1042']);

const CRM_HOST = process.env.NEXT_PUBLIC_CRM_URL || "https://crm.araujoimoveiscaratinga.com.br";

const KNOWN_IMOVEIS_PHOTOS = {
  "IM-0001": [
    `${CRM_HOST}/imoveis-wm/im-0001/foto_1.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_2.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_3.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_4.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_5.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_6.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_7.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_8.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_9.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_10.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0001/foto_11.jpg`
  ],
  "IM-0002": [
    `${CRM_HOST}/imoveis-wm/im-0002/foto_1.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0002/foto_2.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0002/foto_3.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0002/foto_4.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0002/foto_5.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0002/foto_6.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0002/foto_7.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0002/foto_8.jpg`
  ],
  "IM-0003": [
    `${CRM_HOST}/imoveis-wm/im-0003/foto_1.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0003/foto_2.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0003/foto_3.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0003/foto_4.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0003/foto_5.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0003/foto_6.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0003/foto_7.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0003/foto_8.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0003/foto_9.jpg`
  ],
  "IM-0004": [
    `${CRM_HOST}/imoveis-wm/im-0004/foto_1.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0004/foto_2.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0004/foto_3.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0004/foto_4.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0004/foto_5.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0004/foto_6.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0004/foto_7.jpg`
  ],
  "IM-0005": [
    `${CRM_HOST}/imoveis-wm/im-0005/foto_1.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_2.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_3.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_4.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_5.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_6.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_7.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_8.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_9.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_10.jpg`,
    `${CRM_HOST}/imoveis-wm/im-0005/foto_11.jpg`
  ]
};

// Fallback high-resolution photos by property type
const FALLBACK_IMAGES_BY_TYPE = {
  casa: [
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1200&auto=format&fit=crop"
  ],
  apartamento: [
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=1200&auto=format&fit=crop"
  ],
  cobertura: [
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=1200&auto=format&fit=crop"
  ],
  comercial: [
    "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=1200&auto=format&fit=crop"
  ],
  terreno: [
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1628624747186-a941c476b7ef?q=80&w=1200&auto=format&fit=crop"
  ]
};

async function uploadBase64ToCdn(b64String) {
  try {
    const clean = b64String.includes('base64,') ? b64String.split('base64,')[1] : b64String;
    const form = new URLSearchParams();
    form.append('key', '6d207e02198a847aa98d0a2a901485a5');
    form.append('action', 'upload');
    form.append('source', clean);
    form.append('format', 'json');

    const res = await fetch('https://freeimage.host/api/1/upload', {
      method: 'POST',
      body: form
    });
    if (res.ok) {
      const data = await res.json();
      const url = data?.image?.url || data?.image?.display_url;
      if (url) return url;
    }
  } catch (err) {
    console.warn("uploadBase64ToCdn error:", err.message);
  }
  return null;
}

async function sanitizeImagesArray(rawImages, fallbackList = [], code = '') {
  const cleanCode = String(code || '').toUpperCase().replace(/^#+/, '').trim();
  const knownPhotos = KNOWN_IMOVEIS_PHOTOS[cleanCode];

  const arr = Array.isArray(rawImages) ? rawImages.filter(Boolean) : [];

  // Se não tiver fotos ou se tiver apenas a imagem genérica de fallback, usa as fotos reais do imóvel
  const isOnlyGeneric = arr.length === 0 || arr.every(img => typeof img === 'string' && (img.includes('photo-1522708323590') || img.includes('photo-1560518883') || img.includes('photo-1600596542815')));
  if (isOnlyGeneric && knownPhotos && knownPhotos.length > 0) {
    return knownPhotos;
  }

  const processed = await Promise.all(arr.map(async (img, idx) => {
    if (typeof img === 'string') {
      if (img.startsWith('http://') || img.startsWith('https://')) {
        // Se for a foto genérica do unsplash e tivermos a foto real deste código, substitui pela real
        if (img.includes('photo-1522708323590') && knownPhotos && knownPhotos.length > 0) {
          return knownPhotos[idx % knownPhotos.length];
        }
        return img;
      }
      if (img.startsWith('/imoveis/') || img.startsWith('imoveis/') || img.startsWith('/imoveis-wm/') || img.startsWith('imoveis-wm/')) {
        const cleanPath = img.startsWith('/') ? img : `/${img}`;
        return `${CRM_HOST}${cleanPath}`;
      }
      if (img.startsWith('data:image/')) {
        const cdnUrl = await uploadBase64ToCdn(img);
        if (cdnUrl) return cdnUrl;
        return img;
      }
    }
    if (knownPhotos && knownPhotos.length > 0) {
      return knownPhotos[idx % knownPhotos.length];
    }
    return fallbackList[idx % Math.max(1, fallbackList.length)] || null;
  }));

  const clean = processed.filter(Boolean);
  return clean.length > 0 ? clean : (knownPhotos || fallbackList);
}

async function sanitizeCoverMetadata(prop, rawImages, cleanImages) {
  const rawArr = Array.isArray(rawImages) ? rawImages.filter(Boolean) : [];
  const rawCoverCandidate =
    (typeof prop?.coverImage === 'string' && prop.coverImage.trim()) ||
    (typeof prop?.capaUrl === 'string' && prop.capaUrl.trim()) ||
    (typeof prop?.coverPhotoUrl === 'string' && prop.coverPhotoUrl.trim()) ||
    '';

  let coverPhotoIndex =
    Number.isInteger(prop?.coverPhotoIndex) && prop.coverPhotoIndex >= 0 && prop.coverPhotoIndex < cleanImages.length
      ? prop.coverPhotoIndex
      : null;

  let coverImage = '';

  if (rawCoverCandidate) {
    const cleanCandidate = stripCacheParam(rawCoverCandidate);
    const idxInRaw = rawArr.findIndex((img) => stripCacheParam(img) === cleanCandidate);
    if (idxInRaw >= 0 && cleanImages[idxInRaw]) {
      coverPhotoIndex = idxInRaw;
      coverImage = stripCacheParam(cleanImages[idxInRaw]);
    } else {
      const idxInClean = cleanImages.findIndex((img) => stripCacheParam(img) === cleanCandidate);
      if (idxInClean >= 0) {
        coverPhotoIndex = idxInClean;
        coverImage = stripCacheParam(cleanImages[idxInClean]);
      } else if (rawCoverCandidate.startsWith('data:image/')) {
        const uploaded = await uploadBase64ToCdn(rawCoverCandidate);
        coverImage = uploaded || rawCoverCandidate;
      } else if (rawCoverCandidate.startsWith('/imoveis/') || rawCoverCandidate.startsWith('imoveis/')) {
        const cleanPath = rawCoverCandidate.startsWith('/') ? rawCoverCandidate : `/${rawCoverCandidate}`;
        coverImage = `${CRM_HOST}${cleanPath}`;
      } else {
        coverImage = cleanCandidate;
      }
    }
  } else if (coverPhotoIndex !== null && cleanImages[coverPhotoIndex]) {
    coverImage = stripCacheParam(cleanImages[coverPhotoIndex]);
  } else if (cleanImages.length > 0) {
    coverImage = stripCacheParam(cleanImages[0]);
    coverPhotoIndex = 0;
  }

  const coverUpdatedAt = prop?.coverUpdatedAt || prop?.updatedAt || new Date().toISOString();
  return { coverImage, coverPhotoIndex, coverUpdatedAt };
}

function resolveTransactionFromProperty(prop) {
  const fin = String(prop?.finalidadeImovel || prop?.details?.finalidadeImovel || '').toLowerCase().trim();
  if (fin) {
    if (fin.includes('vend') && (fin.includes('loca') || fin.includes('alug'))) return 'venda-aluguel';
    if (fin.includes('vend') || fin.includes('compr')) return 'comprar';
    if (fin.includes('loca') || fin.includes('alug')) return 'alugar';
  }
  const rawTx = String(prop?.transaction || '').toLowerCase().trim();
  if (rawTx) return rawTx;
  const st = String(prop?.statusComercial || prop?.status || '').toLowerCase();
  if (st.includes('vend') && (st.includes('loca') || st.includes('alug'))) return 'venda-aluguel';
  if (st.includes('vend') || st.includes('compr')) return 'comprar';
  return 'alugar';
}

async function sanitizeProperty(prop) {
  if (!prop) return null;
  const tipoKey = (prop.type || 'casa').toLowerCase();
  const fallbackList = FALLBACK_IMAGES_BY_TYPE[tipoKey] || FALLBACK_IMAGES_BY_TYPE.casa;
  const cleanImages = await sanitizeImagesArray(prop.images, fallbackList, prop.code || prop.id);
  const { coverImage, coverPhotoIndex, coverUpdatedAt } = await sanitizeCoverMetadata(prop, prop.images, cleanImages);
  const resolvedTransaction = resolveTransactionFromProperty(prop);

  return {
    id: String(prop.id || `prop_${Date.now()}`),
    code: String(prop.code || 'AI-0001').replace(/^#+/, ''),
    title: String(prop.title || 'Imóvel em Caratinga'),
    type: prop.type || 'Casa',
    transaction: resolvedTransaction,
    price: Number(prop.price) || 1500,
    condoFee: Number(prop.condoFee || 0),
    iptu: Number(prop.iptu || 0),
    city: prop.city || 'Caratinga',
    neighborhood: prop.neighborhood || 'Centro',
    address: prop.address || 'Caratinga - MG',
    bedrooms: Number(prop.bedrooms) || 0,
    bathrooms: Number(prop.bathrooms) || 0,
    suites: Number(prop.suites) || 0,
    parkingSpots: Number(prop.parkingSpots) || 0,
    area: Number(prop.area) || 0,
    description: prop.description || '',
    features: Array.isArray(prop.features) ? prop.features : [],
    images: cleanImages,
    coverImage,
    cleanCoverImage:
      (typeof prop.cleanCoverImage === 'string' && prop.cleanCoverImage.trim()) ||
      (typeof prop.details?.cleanCoverImage === 'string' && prop.details.cleanCoverImage.trim()) ||
      (coverImage.includes('/imoveis-wm/') ? coverImage.replace('/imoveis-wm/', '/imoveis/') : ''),
    coverPhotoIndex,
    coverUpdatedAt,
    featured: prop.featured !== undefined ? Boolean(prop.featured) : true,
    status: prop.status || 'Disponível',
    fichaId: prop.fichaId || null,
    nomeProprietario: prop.nomeProprietario || '',
    telefoneProprietario: prop.telefoneProprietario || '',
    corretorResponsavel: prop.corretorResponsavel || '',
    linkWhatsappCorretor: prop.linkWhatsappCorretor || '',
    linkYoutube: prop.linkYoutube || '',
    linkTourVirtual: prop.linkTourVirtual || '',
    linkMaps: prop.linkMaps || '',
    publicarNoSite: Boolean(prop.arquivado) ? false : (prop.publicarNoSite !== undefined ? Boolean(prop.publicarNoSite) : true),
    arquivado: Boolean(prop.arquivado),
    chaveNaImobiliaria: Boolean(prop.chaveNaImobiliaria),
    statusComercial: prop.statusComercial || prop.status || 'Disponível para locação',
    finalidadeImovel: prop.finalidadeImovel || (String(prop.transaction || '').toLowerCase() === 'comprar' ? 'Para venda' : 'Para locação'),
    origemCadastroImovel: Boolean(prop.origemCadastroImovel),
    details: prop.details || null,
    createdAt: prop.createdAt || new Date().toISOString(),
    updatedAt: prop.updatedAt || new Date().toISOString()
  };
}

export async function fetchFullCloudData({ bypassCache = false } = {}) {
  const isCacheFresh =
    !bypassCache &&
    memoryCache &&
    memoryFichasCache &&
    memoryDemandasCache &&
    (Date.now() - memoryCacheLoadedAt) < MEMORY_CACHE_TTL_MS;

  if (isCacheFresh) {
    return {
      list: memoryCache,
      fichas: memoryFichasCache,
      demandas: memoryDemandasCache,
      deletedFichaIds: memoryDeletedFichaIdsCache || [],
      deletedDemandaIds: memoryDeletedDemandaIdsCache || []
    };
  }

  // 0. Primário oficial: Supabase (sem 503, sem limite de tamanho, 100% consistente entre todos os computadores)
  if (isSupabaseConfigured()) {
    try {
      const json = await readJsonFromSupabase('properties');
      if (json && typeof json === 'object') {
        const list = Array.isArray(json.list) ? json.list : [];
        const fichas = Array.isArray(json.fichas) ? json.fichas : [];
        const deleted = Array.isArray(json.deletedFichaIds) ? json.deletedFichaIds : [];
        const rawDemandas = Array.isArray(json.demandas) ? json.demandas : [];
        const cleanDemandas = rawDemandas.filter(d => d && !FAKE_DEMANDA_IDS.has(d.id) && !FAKE_DEMANDA_IDS.has(d.codigo));
        const deletedDemandas = Array.isArray(json.deletedDemandaIds) ? json.deletedDemandaIds : [];
        if (list.length > 0 || fichas.length > 0 || cleanDemandas.length > 0) {
          memoryCache = list;
          memoryFichasCache = fichas;
          memoryDemandasCache = cleanDemandas;
          memoryDeletedFichaIdsCache = deleted;
          memoryDeletedDemandaIdsCache = deletedDemandas;
          memoryCacheLoadedAt = Date.now();
          return { list, fichas, deletedFichaIds: deleted, demandas: cleanDemandas, deletedDemandaIds: deletedDemandas, _isTransientFallback: false };
        }
      }
    } catch (sbErr) {
      console.warn('fetchFullCloudData Supabase error:', sbErr.message);
    }
  }

  // 1. Primário: keyvalue.immanuel.co + dpaste.org com 3 tentativas e backoff contra 503 intermitentes
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const ptrRes = await fetchWithTimeout(
        `https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/${POINTER_KEY}`,
        { cache: 'no-store' },
        5000
      );
      if (ptrRes.ok) {
        const raw = (await ptrRes.text()).trim();
        if (raw && raw !== '""' && raw !== '"null"' && raw !== 'null') {
          const url = decodeBase64Url(raw);
          if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
            const dataRes = await fetchWithTimeout(url, { cache: 'no-store' }, 6000);
            if (dataRes.ok) {
              const json = await dataRes.json();
              const list = Array.isArray(json?.list) ? json.list : [];
              const fichas = Array.isArray(json?.fichas) ? json.fichas : [];
              const deleted = Array.isArray(json?.deletedFichaIds) ? json.deletedFichaIds : [];
              const rawDemandas = Array.isArray(json?.demandas) ? json.demandas : [];
              const cleanDemandas = rawDemandas.filter(d => d && !FAKE_DEMANDA_IDS.has(d.id) && !FAKE_DEMANDA_IDS.has(d.codigo));
              const deletedDemandas = Array.isArray(json?.deletedDemandaIds) ? json.deletedDemandaIds : [];
              memoryCache = list;
              memoryFichasCache = fichas;
              memoryDemandasCache = cleanDemandas;
              memoryDeletedFichaIdsCache = deleted;
              memoryDeletedDemandaIdsCache = deletedDemandas;
              memoryCacheLoadedAt = Date.now();
              return { list, fichas, deletedFichaIds: deleted, demandas: cleanDemandas, deletedDemandaIds: deletedDemandas, _isTransientFallback: false };
            }
          }
        }
      }
    } catch (err) {
      console.warn(`fetchFullCloudData attempt ${attempt} failed:`, err.message);
    }
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }

  // 2. Se o container serverless já tem cache quente em memória, usa-o imediatamente (zero queda!)
  if (Array.isArray(memoryCache) && memoryCache.length > 0) {
    return {
      list: memoryCache,
      fichas: memoryFichasCache || [],
      deletedFichaIds: memoryDeletedFichaIdsCache || [],
      demandas: memoryDemandasCache || [],
      deletedDemandaIds: memoryDeletedDemandaIdsCache || [],
      _isTransientFallback: true
    };
  }

  // 3. Espelho secundário independente na nuvem (restful-api.dev)
  try {
    const backupRes = await fetchWithTimeout(CLOUD_BACKUP_URL, { cache: 'no-store' }, 5000);
    if (backupRes.ok) {
      const backupJson = await backupRes.json();
      const backupList = Array.isArray(backupJson?.data?.list) ? backupJson.data.list : [];
      if (backupList.length > 0) {
        memoryCache = backupList;
        memoryCacheLoadedAt = Date.now();
        return {
          list: backupList,
          fichas: memoryFichasCache || [],
          deletedFichaIds: memoryDeletedFichaIdsCache || [],
          demandas: memoryDemandasCache || [],
          deletedDemandaIds: memoryDeletedDemandaIdsCache || [],
          _isTransientFallback: true
        };
      }
    }
  } catch (backupErr) {
    console.warn("fetchFullCloudData backup mirror failed:", backupErr.message);
  }

  // 4. Último recurso seguro (cold start + ambos provedores fora do ar): snapshot real dos imóveis publicados
  const snapshotList = loadBundledPropertiesSnapshot();
  return {
    list: snapshotList,
    fichas: memoryFichasCache || [],
    deletedFichaIds: memoryDeletedFichaIdsCache || [],
    demandas: memoryDemandasCache || [],
    deletedDemandaIds: memoryDeletedDemandaIdsCache || [],
    _isTransientFallback: true
  };
}

async function saveFullCloudData({ list, fichas, deletedFichaIds, demandas, deletedDemandaIds }) {
  try {
    const current = await fetchFullCloudData({ bypassCache: true });
    const nextList = list !== undefined ? list : current.list;
    const nextFichas = fichas !== undefined ? fichas : current.fichas;
    const nextDeleted = deletedFichaIds !== undefined ? deletedFichaIds : current.deletedFichaIds;
    const nextDemandas = demandas !== undefined ? demandas : (current.demandas || []);
    const nextDeletedDemandas = deletedDemandaIds !== undefined ? deletedDemandaIds : (current.deletedDemandaIds || []);

    memoryCache = nextList;
    memoryFichasCache = nextFichas;
    memoryDemandasCache = nextDemandas;
    memoryDeletedFichaIdsCache = nextDeleted;
    memoryDeletedDemandaIdsCache = nextDeletedDemandas;
    memoryCacheLoadedAt = Date.now();

    const payload = {
      updatedAt: new Date().toISOString(),
      list: nextList,
      fichas: nextFichas,
      deletedFichaIds: nextDeleted,
      demandas: nextDemandas,
      deletedDemandaIds: nextDeletedDemandas
    };

    // Primário oficial: Supabase Storage (crm-data/properties.json)
    if (isSupabaseConfigured()) {
      await writeJsonToSupabase('properties', payload);
      return true;
    }

    const dpRes = await fetchWithTimeout('https://dpaste.org/api/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        content: JSON.stringify(payload),
        expiry_days: '365',
        format: 'url'
      })
    }, 8000);

    if (dpRes.ok) {
      const dpUrl = (await dpRes.text()).trim();
      const rawUrl = `${dpUrl}/raw`;
      const encoded = encodeBase64Url(rawUrl);
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const kvRes = await fetchWithTimeout(
            `https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/${POINTER_KEY}/${encoded}`,
            { method: 'POST' },
            5000
          );
          if (kvRes.ok) break;
        } catch (kvErr) {
          console.warn(`saveFullCloudData KV pointer attempt ${attempt} failed:`, kvErr.message);
        }
        if (attempt < 3) await new Promise((r) => setTimeout(r, 300 * attempt));
      }
    }

    // Espelha também a lista de imóveis no backup secundário independente (restful-api.dev)
    if (Array.isArray(nextList) && nextList.length > 0) {
      try {
        await fetchWithTimeout(CLOUD_BACKUP_URL, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Araujo Imoveis Properties Store',
            data: {
              updatedAt: payload.updatedAt,
              list: nextList
            }
          })
        }, 5000);
      } catch (mirrorErr) {
        console.warn("saveFullCloudData backup mirror sync warning:", mirrorErr.message);
      }
    }
  } catch (err) {
    console.error("saveFullCloudData error:", err);
  }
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

  try {
    if (req.method === 'GET') {
      const queryType = req.query?.type;
      const cloudData = await fetchFullCloudData();

      if (queryType === 'fichas') {
        const deletedSet = new Set(cloudData.deletedFichaIds || []);
        const activeFichas = (cloudData.fichas || []).filter(f => f && f.id && !deletedSet.has(f.id));
        return res.status(200).json(activeFichas);
      }

      if (queryType === 'demandas') {
        const deletedSet = new Set([...(cloudData.deletedDemandaIds || []), ...FAKE_DEMANDA_IDS]);
        const activeDemandas = (cloudData.demandas || []).filter(d => d && d.id && !deletedSet.has(d.id) && !deletedSet.has(d.codigo));
        return res.status(200).json(activeDemandas);
      }

      const activeList = (cloudData.list || []).map(p => {
        const codeUpper = String(p.code || p.id || '').toUpperCase().replace(/^#+/, '').trim();
        const known = KNOWN_IMOVEIS_PHOTOS[codeUpper];
        const normalizedProp = {
          ...p,
          chaveNaImobiliaria: Boolean(p.chaveNaImobiliaria)
        };
        let hydrated = normalizedProp;
        if (known && known.length > 0) {
          const imgs = Array.isArray(p.images) ? p.images : [];
          const hasLegacyBlueOrGeneric =
            imgs.length === 0 ||
            imgs.every(url =>
              typeof url === 'string' && (
                url.includes('photo-1522708323590') ||
                url.includes('photo-1560518883') ||
                url.includes('photo-1600596542815') ||
                url.includes('/imoveis/im-')
              )
            );
          if (hasLegacyBlueOrGeneric) {
            hydrated = {
              ...normalizedProp,
              images: known
            };
          }
        }
        const cover = resolvePropertyCover(hydrated);
        return {
          ...hydrated,
          transaction: resolveTransactionFromProperty(hydrated),
          coverImage: cover.coverImage || hydrated.coverImage || '',
          coverPhotoIndex: cover.coverPhotoIndex,
          coverUpdatedAt: cover.coverUpdatedAt || hydrated.updatedAt || ''
        };
      });

      if (req.query?.includeAll === '1') {
        const deletedSet = new Set(cloudData.deletedFichaIds || []);
        const byCode = new Map();
        activeList.forEach(p => {
          const key = String(p.code || p.id || '').toUpperCase().replace(/^#+/, '').trim();
          if (key) byCode.set(key, p);
        });
        (cloudData.fichas || []).forEach(f => {
          if (!f || !f.id || deletedSet.has(f.id)) return;
          const code = String(f.codigoImovel || f.code || f.id || '').toUpperCase().replace(/^#+/, '').trim();
          if (!code) return;
          const existing = byCode.get(code);
          if (existing) {
            const updates = {};
            if (typeof f.chaveNaImobiliaria === 'boolean') updates.chaveNaImobiliaria = f.chaveNaImobiliaria;
            if (typeof f.arquivado === 'boolean') {
              updates.arquivado = f.arquivado;
              if (f.arquivado) updates.publicarNoSite = false;
            }
            if (Object.keys(updates).length > 0) {
              byCode.set(code, { ...existing, ...updates });
            }
          } else {
            const isVenda = String(f.finalidadeImovel || '').toLowerCase().includes('vend') || String(f.finalidadeImovel || '').toLowerCase().includes('compr');
            byCode.set(code, {
              id: f.id,
              code,
              title: f.tituloImovel || f.title || `${f.tipoImovel || 'Imóvel'} no ${f.bairroImovel || 'Centro'}`,
              type: f.tipoImovel || f.type || 'Casa',
              transaction: isVenda ? 'comprar' : 'alugar',
              price: Number(f.valorImovel || f.valorPretendidoAluguel || f.valorPretendidoVenda || 0),
              city: f.cidadeImovel || 'Caratinga',
              neighborhood: f.bairroImovel || 'Centro',
              address: f.enderecoImovel || '',
              bedrooms: Number(f.quartos || 0),
              bathrooms: Number(f.banheiros || 0),
              parkingSpots: Number(f.vagas || 0),
              area: Number(f.areaConstruida || f.areaTotal || f.area || 0),
              status: f.statusComercial || f.status || 'Disponível',
              publicarNoSite: Boolean(f.arquivado) ? false : Boolean(f.publicarNoSite),
              arquivado: Boolean(f.arquivado),
              chaveNaImobiliaria: Boolean(f.chaveNaImobiliaria),
              fichaId: f.id
            });
          }
        });
        return res.status(200).json(Array.from(byCode.values()));
      }

      const publicList = activeList.filter(p => !p.arquivado && p.publicarNoSite !== false);
      return res.status(200).json(publicList);
    }

    if (req.method === 'POST') {
      const rawBody = req.body || {};

      // 1. Adicionar ou atualizar Ficha Provisória vinda do Site (aba Anunciar Imóvel) ou do CRM
      if (rawBody.action === 'add_ficha' || rawBody.action === 'update_ficha') {
        const incomingFicha = rawBody.ficha;
        if (!incomingFicha) {
          return res.status(400).json({ error: 'Missing ficha object' });
        }

        const cloudData = await fetchFullCloudData({ bypassCache: true });
        const currentFichas = Array.isArray(cloudData.fichas) ? cloudData.fichas : [];
        const uploadedImages = await sanitizeImagesArray(incomingFicha.imagensImovel, [], incomingFicha.codigoImovel || incomingFicha.id);
        const fichaCoverMeta = await sanitizeCoverMetadata(incomingFicha, incomingFicha.imagensImovel, uploadedImages);

        const nowIso = new Date().toISOString();
        const defaultToday = nowIso.split('T')[0];
        const nextNum = currentFichas.length + 1;
        const autoCode = incomingFicha.codigoImovel || `AI-${String(nextNum).padStart(4, '0')}`;

        const fichaToSave = {
          id: incomingFicha.id || `ficha_site_${Date.now()}`,
          codigoImovel: autoCode,
          nomeFicha: incomingFicha.nomeFicha || `${autoCode} (Análise Site)`,
          nomeProprietario: incomingFicha.nomeProprietario || 'Proprietário (Site)',
          telefoneProprietario: incomingFicha.telefoneProprietario || '',
          emailProprietario: incomingFicha.emailProprietario || '',
          horarioContatoProprietario: incomingFicha.horarioContatoProprietario || 'Comercial (08:00 às 18:00)',
          linkWhatsapp: incomingFicha.linkWhatsapp || '',
          tipoImovel: incomingFicha.tipoImovel || 'Casa',
          enderecoImovel: incomingFicha.enderecoImovel || incomingFicha.bairroImovel || 'Caratinga - MG',
          bairroImovel: incomingFicha.bairroImovel || 'Centro',
          pontoReferenciaImovel: incomingFicha.pontoReferenciaImovel || '',
          linkLocalizacaoImovel: incomingFicha.linkLocalizacaoImovel || '',
          ocupacaoImovel: incomingFicha.ocupacaoImovel || 'Vazio',
          nomeAcesso: incomingFicha.nomeAcesso || incomingFicha.nomeProprietario || '',
          telefoneAcesso: incomingFicha.telefoneAcesso || incomingFicha.telefoneProprietario || '',
          dificuldadeAcesso: incomingFicha.dificuldadeAcesso || 'Não',
          observacoesAcesso: incomingFicha.observacoesAcesso || '',
          aguaLigada: incomingFicha.aguaLigada || 'Sim',
          energiaLigada: incomingFicha.energiaLigada || 'Sim',
          animaisImovel: incomingFicha.animaisImovel || 'Não',
          observacoesImovel: incomingFicha.observacoesImovel || '',
          imagensImovel: uploadedImages,
          coverImage: fichaCoverMeta.coverImage,
          coverPhotoIndex: fichaCoverMeta.coverPhotoIndex,
          coverUpdatedAt: fichaCoverMeta.coverUpdatedAt,
          finalidadeImovel: incomingFicha.finalidadeImovel || 'comprar',
          valorImovel: incomingFicha.valorImovel || '',
          precoPretendido: incomingFicha.precoPretendido || '',
          modalidadePretendida: incomingFicha.modalidadePretendida || '',
          quartos: incomingFicha.quartos || '',
          banheiros: incomingFicha.banheiros || '',
          vagas: incomingFicha.vagas || '',
          area: incomingFicha.area || '',
          publicarNoSite: Boolean(incomingFicha.arquivado) ? false : (incomingFicha.publicarNoSite !== undefined ? Boolean(incomingFicha.publicarNoSite) : false),
          arquivado: Boolean(incomingFicha.arquivado),
          chaveNaImobiliaria: Boolean(incomingFicha.chaveNaImobiliaria),
          provisoria: incomingFicha.provisoria !== undefined ? Boolean(incomingFicha.provisoria) : true,
          dataVisita: incomingFicha.dataVisita || defaultToday,
          horarioVisita: incomingFicha.horarioVisita || '09:00',
          profissionalResponsavel: incomingFicha.profissionalResponsavel || 'A definir pela Imobiliária',
          proprietarioAcompanhara: incomingFicha.proprietarioAcompanhara || 'Sim',
          autorizacaoFotosVideos: incomingFicha.autorizacaoFotosVideos || 'Sim',
          confirmadoWhatsapp: incomingFicha.confirmadoWhatsapp || 'Não',
          dataCaptacao: incomingFicha.dataCaptacao || defaultToday,
          corretorResponsavel: incomingFicha.corretorResponsavel || 'Análise Imobiliária (Site)',
          origemCaptacao: incomingFicha.origemCaptacao || 'Site Oficial (Anunciar Imóvel)',
          status: incomingFicha.status || 'Aguardando agendamento',
          createdAt: incomingFicha.createdAt || nowIso,
          updatedAt: nowIso,
          createdBy: incomingFicha.createdBy || 'Site Oficial (Anunciar Imóvel)',
          updatedBy: incomingFicha.updatedBy || 'Site Oficial (Anunciar Imóvel)'
        };

        const filteredFichas = currentFichas.filter(f => f && f.id !== fichaToSave.id);
        const updatedFichas = [fichaToSave, ...filteredFichas];

        // Mantém chaveNaImobiliaria e arquivado sincronizados também na lista principal de imóveis
        const cleanFichaCode = String(fichaToSave.codigoImovel || '').toUpperCase().replace(/^#+/, '').trim();
        const updatedList = (cloudData.list || []).map(p => {
          const pCode = String(p?.code || '').toUpperCase().replace(/^#+/, '').trim();
          if ((cleanFichaCode && pCode === cleanFichaCode) || (p?.fichaId && p.fichaId === fichaToSave.id)) {
            return {
              ...p,
              chaveNaImobiliaria: Boolean(fichaToSave.chaveNaImobiliaria),
              arquivado: Boolean(fichaToSave.arquivado),
              publicarNoSite: Boolean(fichaToSave.arquivado) ? false : (fichaToSave.publicarNoSite !== undefined ? Boolean(fichaToSave.publicarNoSite) : p.publicarNoSite)
            };
          }
          return p;
        });

        await saveFullCloudData({ fichas: updatedFichas, list: updatedList });
        return res.status(200).json({ success: true, ficha: fichaToSave, count: updatedFichas.length });
      }

      // 2. Registrar Demanda ou Busca realizada no Site (ferramenta de busca ou formulário de interesse)
      if (rawBody.action === 'add_demanda' || rawBody.action === 'log_site_search') {
        const incoming = rawBody.demanda || rawBody.search || rawBody;
        const cloudData = await fetchFullCloudData();
        const currentDemandas = Array.isArray(cloudData.demandas) ? cloudData.demandas : [];
        const deletedSet = new Set(cloudData.deletedDemandaIds || []);

        const nowIso = new Date().toISOString();
        const isSearchLog = rawBody.action === 'log_site_search';

        const tipo = incoming.tipo || incoming.type || 'Todos';
        const tiposArray = Array.isArray(incoming.tiposImovel)
          ? incoming.tiposImovel
          : (tipo && tipo !== 'Todos' ? [tipo] : []);

        const bairro = incoming.bairro || incoming.neighborhood || 'Todos';
        const bairrosArray = Array.isArray(incoming.bairros)
          ? incoming.bairros
          : (bairro && bairro !== 'Todos' ? [bairro] : []);

        const transacao = (incoming.transacao || incoming.transaction || 'alugar').toLowerCase();
        const valorMax = incoming.orcamentoValor || incoming.precoMax || incoming.maxPrice || '';
        const quartos = incoming.quartos || incoming.bedrooms || '';
        const vagas = incoming.vagas || incoming.parking || '';

        // If it's a completely blank search (all defaults: todos, todos, etc.) and it's anonymous, skip cluttering
        if (isSearchLog && (!tipo || tipo === 'Todos') && (!bairro || bairro === 'Todos') && !valorMax && !quartos && !vagas) {
          return res.status(200).json({ success: true, ignored: true, message: 'Pesquisa genérica sem filtros específicos ignorada' });
        }

        const nextNum = 1045 + currentDemandas.length;
        const autoCode = incoming.codigo || `DL-${nextNum}`;

        const demandaToSave = {
          id: incoming.id || `demanda_site_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          codigo: autoCode,
          createdAt: incoming.createdAt || nowIso,
          status: incoming.status || 'nova',
          nomeCliente: incoming.nomeCliente || (isSearchLog ? 'Busca no Site Oficial' : 'Lead do Site Oficial'),
          telefoneCliente: incoming.telefoneCliente || (isSearchLog ? '(Pesquisa Online)' : '(Aguardando Contato)'),
          emailCliente: incoming.emailCliente || '',
          melhorHorario: incoming.melhorHorario || 'Comercial',
          cidade: incoming.cidade || incoming.city || 'Caratinga',
          bairros: bairrosArray,
          semPreferenciaLocalizacao: bairrosArray.length === 0 || bairro === 'Todos',
          aceitaOutrosBairros: incoming.aceitaOutrosBairros !== undefined ? Boolean(incoming.aceitaOutrosBairros) : (isSearchLog ? false : true),
          tiposImovel: tiposArray,
          orcamentoFaixa: incoming.orcamentoFaixa || (valorMax ? `ate_${valorMax}` : 'aberto'),
          orcamentoValor: valorMax ? String(valorMax) : '',
          incluiCondominioIptu: true,
          quartos: quartos ? String(quartos) : '',
          quartosIndispensavel: Boolean(quartos),
          banheiros: incoming.banheiros || '',
          vagas: vagas ? String(vagas) : '',
          vagasIndispensavel: Boolean(vagas),
          caracteristicasIndispensaveis: incoming.caracteristicasIndispensaveis || [],
          caracteristicasDesejaveis: incoming.caracteristicasDesejaveis || [],
          urgencia: incoming.urgencia || (isSearchLog ? 'imediata' : '15_dias'),
          finalidade: transacao,
          observacoes: incoming.observacoes || (isSearchLog
            ? `Pesquisa no site www.araujoimoveiscaratinga.com.br: Finalidade: ${transacao.toUpperCase()} | Tipo: ${tipo} | Bairro: ${bairro} | Valor Máx: ${valorMax ? 'R$ ' + Number(valorMax).toLocaleString('pt-BR') : 'Sem teto'} | Quartos: ${quartos ? quartos + '+' : 'Indiferente'} | Vagas: ${vagas ? vagas + '+' : 'Indiferente'}`
            : 'Cliente solicitou contato e busca personalizada via site oficial www.araujoimoveiscaratinga.com.br'
          ),
          origem: isSearchLog ? 'site_busca' : 'site_oficial',
          historicoAtendimento: [
            {
              data: nowIso,
              tipo: 'criacao',
              descricao: isSearchLog
                ? `Busca registrada pela ferramenta do site: ${transacao.toUpperCase()} - ${tipo} em ${bairro}`
                : 'Demanda de locação enviada pelo formulário do site'
            }
          ]
        };

        const filteredDemandas = currentDemandas.filter(d => d && d.id !== demandaToSave.id && !deletedSet.has(d.id));
        const updatedDemandas = [demandaToSave, ...filteredDemandas];

        await saveFullCloudData({ demandas: updatedDemandas });
        return res.status(200).json({ success: true, demanda: demandaToSave, count: updatedDemandas.length });
      }

      // 3. Sincronização em lote de Demandas do CRM para a nuvem
      if (rawBody.action === 'sync_demandas') {
        const incomingDemandas = Array.isArray(rawBody.demandas) ? rawBody.demandas : [];
        const cloudData = await fetchFullCloudData();
        const currentDemandas = Array.isArray(cloudData.demandas) ? cloudData.demandas : [];
        const deletedSet = new Set(cloudData.deletedDemandaIds || []);

        const map = new Map();
        for (const d of currentDemandas) {
          if (d && d.id && !deletedSet.has(d.id)) map.set(d.id, d);
        }
        for (const inc of incomingDemandas) {
          if (inc && inc.id && !deletedSet.has(inc.id)) {
            const existing = map.get(inc.id);
            map.set(inc.id, { ...(existing || {}), ...inc });
          }
        }

        const mergedDemandas = Array.from(map.values());
        await saveFullCloudData({ demandas: mergedDemandas });
        return res.status(200).json({ success: true, count: mergedDemandas.length, demandas: mergedDemandas });
      }

      // 4. Fluxo padrão de sincronização de imóveis publicados no site
      const isFullBatch = Array.isArray(rawBody) && rawBody.length > 1;
      const rawList = Array.isArray(rawBody)
        ? rawBody
        : (rawBody?.properties && Array.isArray(rawBody.properties)
          ? rawBody.properties
          : (rawBody?.id ? [rawBody] : null));

      if (!rawList) {
        return res.status(400).json({ error: 'Body must be a property object or an array of properties' });
      }

      const sanitizedIncoming = (await Promise.all(rawList.map(sanitizeProperty))).filter(Boolean);
      const cloudData = await fetchFullCloudData({ bypassCache: true });
      let mergedList = [];
      const currentList = cloudData.list || [];
      const map = new Map();
      for (const p of currentList) {
        if (p && p.id) map.set(p.id, p);
        if (p && p.code) map.set(p.code, p);
      }
      for (const inc of sanitizedIncoming) {
        const existing = map.get(inc.id) || (inc.code ? map.get(inc.code) : null);
        let finalItem = inc;
        if (isFullBatch && existing?.coverImage && existing?.coverUpdatedAt) {
          const existingTs = Date.parse(existing.coverUpdatedAt) || 0;
          const incTs = Date.parse(inc.coverUpdatedAt || '') || 0;
          if (existingTs > incTs) {
            finalItem = {
              ...inc,
              coverImage: existing.coverImage,
              coverPhotoIndex: existing.coverPhotoIndex ?? inc.coverPhotoIndex,
              coverUpdatedAt: existing.coverUpdatedAt
            };
          }
        }
        map.set(finalItem.id, finalItem);
        if (finalItem.code) map.set(finalItem.code, finalItem);
      }

      const unique = [];
      const seenIds = new Set();
      for (const item of map.values()) {
        if (!seenIds.has(item.id)) {
          seenIds.add(item.id);
          unique.push(item);
        }
      }

      if (isFullBatch && sanitizedIncoming.length >= currentList.length) {
        mergedList = sanitizedIncoming;
      } else {
        const incomingIds = new Set(sanitizedIncoming.map(p => p.id));
        const head = unique.filter(p => incomingIds.has(p.id));
        const rest = unique.filter(p => !incomingIds.has(p.id));
        mergedList = [...head, ...rest];
      }

      await saveFullCloudData({ list: mergedList });

      return res.status(200).json({ success: true, count: mergedList.length, properties: mergedList });
    }

    if (req.method === 'DELETE') {
      const targetId = req.query?.id || req.body?.id;
      const targetType = req.query?.type || req.body?.type;
      if (!targetId) return res.status(400).json({ error: 'Missing id' });

      const cloudData = await fetchFullCloudData();

      if (targetType === 'ficha') {
        const updatedFichas = (cloudData.fichas || []).filter(f => f && f.id !== targetId && f.codigoImovel !== targetId);
        const updatedDeleted = Array.from(new Set([...(cloudData.deletedFichaIds || []), targetId]));
        await saveFullCloudData({ fichas: updatedFichas, deletedFichaIds: updatedDeleted });
        return res.status(200).json({ success: true, remaining: updatedFichas.length });
      }

      if (targetType === 'demanda') {
        const updatedDemandas = (cloudData.demandas || []).filter(d => d && d.id !== targetId && d.codigo !== targetId);
        const updatedDeleted = Array.from(new Set([...(cloudData.deletedDemandaIds || []), targetId]));
        await saveFullCloudData({ demandas: updatedDemandas, deletedDemandaIds: updatedDeleted });
        return res.status(200).json({ success: true, remaining: updatedDemandas.length });
      }

      const updatedList = (cloudData.list || []).filter(p => p.id !== targetId && p.code !== targetId && p.fichaId !== targetId);
      const updatedFichas = (cloudData.fichas || []).filter(f => f && f.id !== targetId && f.codigoImovel !== targetId);
      const updatedDeleted = Array.from(new Set([...(cloudData.deletedFichaIds || []), targetId]));

      await saveFullCloudData({ list: updatedList, fichas: updatedFichas, deletedFichaIds: updatedDeleted });

      return res.status(200).json({ success: true, remaining: updatedList.length });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error("API /api/properties error:", err);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
}

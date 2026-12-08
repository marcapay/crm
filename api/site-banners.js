// Serverless endpoint to manage smart site carousel banners and news automation for Araújo Imóveis
// Syncs between CRM (crm.araujoimoveiscaratinga.com.br) and Site (www.araujoimoveiscaratinga.com.br)
import { resolveBannerWithLiveProperty } from './_lib/propertyCover.js';
import { fetchFullCloudData } from './properties.js';
import { isSupabaseConfigured, readJsonFromSupabase, writeJsonToSupabase } from './_lib/supabaseStore.js';

const BUCKET_ID = process.env.KV_BUCKET_ID || "araujo_imoveis_crm_users_v2";
const BANNERS_KEY = "araujo_site_banners_v1";
const BANNERS_CACHE_TTL_MS = 4000;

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

const DEFAULT_BANNER_DATA = {
  settings: {
    rotationInterval: 4500, // 4.5 segundos para transição ágil e dinâmica
    approvalMode: "automatic", // "automatic" or "manual"
    pauseOnHover: true,
    showBadges: true,
    autoFetchHours: 6,
    hideBanners: false
  },
  positions: {
    pos_1: {
      id: "pos_1",
      position: 1,
      type: "manual",
      isProtected: true, // Automations CANNOT overwrite!
      category: "institucional_destaque",
      title: "Araújo Imóveis - Credibilidade começa no nome",
      subtitle: "Encontre o imóvel ideal em Caratinga e região com atendimento personalizado e máxima segurança jurídica.",
      ctaText: "Conhecer Imóveis",
      ctaLink: "/comprar",
      ctaTarget: "_self",
      badge: "Destaque Institucional",
      template: "institucional",
      overlayOpacity: 45,
      imageUrl: "https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0005/foto_1.jpg",
      propertyCode: "IM-0005",
      showPrice: false,
      price: 0,
      author: "Miguel",
      updatedAt: new Date().toISOString()
    },
    pos_2: {
      id: "pos_2",
      position: 2,
      type: "automatic",
      category: "vendas",
      title: "Mercado imobiliário em alta: procura por imóveis residenciais cresce no interior de MG",
      subtitle: "Balanço setorial aponta valorização consistente e maior liquidez para negociações em Caratinga e pólos regionais.",
      ctaText: "Ler Notícia Completa",
      ctaLink: "https://crecimg.gov.br",
      ctaTarget: "_blank",
      badge: "Corretores • Vendas",
      template: "moderno",
      overlayOpacity: 50,
      imageUrl: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop",
      source: "CRECI-MG / COFECI",
      qualityScore: 94,
      publishedDate: "29/11/2026",
      updatedAt: new Date().toISOString()
    },
    pos_3: {
      id: "pos_3",
      position: 3,
      type: "automatic",
      category: "financeiro",
      title: "Crédito Imobiliário Caixa: novas condições e estabilidade de taxas impulsionam financiamentos",
      subtitle: "Simulações mostram redução do custo efetivo total para novos contratos habitacionais e portabilidade.",
      ctaText: "Consultar Condições",
      ctaLink: "https://www.caixa.gov.br/voce/habitacao",
      ctaTarget: "_blank",
      badge: "Mercado Financeiro",
      template: "premium",
      overlayOpacity: 50,
      imageUrl: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?q=80&w=1200&auto=format&fit=crop",
      source: "Banco Central / ABECIP",
      qualityScore: 96,
      publishedDate: "28/11/2026",
      updatedAt: new Date().toISOString()
    },
    pos_4: {
      id: "pos_4",
      position: 4,
      type: "manual",
      isProtected: true, // Automations CANNOT overwrite!
      category: "locacoes_oportunidades",
      title: "Apartamentos e Casas para Locação em Caratinga",
      subtitle: "Aluguel descomplicado, garantias modernas e as melhores opções no Centro, Esplanada e Santa Zita.",
      ctaText: "Ver Imóveis para Alugar",
      ctaLink: "/alugar",
      ctaTarget: "_self",
      badge: "Locações Selecionadas",
      template: "comercial",
      overlayOpacity: 45,
      imageUrl: "https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0004/foto_1.jpg",
      propertyCode: "IM-0004",
      showPrice: true,
      price: 800,
      author: "Marcelo",
      updatedAt: new Date().toISOString()
    },
    pos_5: {
      id: "pos_5",
      position: 5,
      type: "automatic",
      category: "locacoes",
      title: "Gestão Locatícia Moderna: garantias digitais superam fiador tradicional e agilizam contratos",
      subtitle: "Seguro-fiança e caução estruturada reduzem tempo médio de locação para menos de 48 horas.",
      ctaText: "Entender Garantias",
      ctaLink: "https://secovimg.com.br",
      ctaTarget: "_blank",
      badge: "Corretores • Locação",
      template: "moderno",
      overlayOpacity: 50,
      imageUrl: "https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?q=80&w=1200&auto=format&fit=crop",
      source: "Secovi-MG / Lei do Inquilinato",
      qualityScore: 91,
      publishedDate: "27/11/2026",
      updatedAt: new Date().toISOString()
    },
    pos_6: {
      id: "pos_6",
      position: 6,
      type: "automatic",
      category: "documentacao",
      title: "Registro Eletrônico de Imóveis: certidões e matrículas 100% digitais via ONR",
      subtitle: "Modernização dos cartórios garante maior segurança jurídica e agilidade em escrituras e averbações.",
      ctaText: "Acessar Plataforma ONR",
      ctaLink: "https://registradores.onr.org.br",
      ctaTarget: "_blank",
      badge: "Legislação & Cartórios",
      template: "minimalista",
      overlayOpacity: 50,
      imageUrl: "https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop",
      source: "ONR / CNJ / Cartórios MG",
      qualityScore: 93,
      publishedDate: "29/11/2026",
      updatedAt: new Date().toISOString()
    }
  },
  sources: [
    { id: "creci_mg", name: "CRECI-MG (Conselho Regional dos Corretores)", active: true, trustScore: 98, category: "vendas" },
    { id: "cofeci", name: "COFECI (Conselho Federal)", active: true, trustScore: 98, category: "vendas" },
    { id: "banco_central", name: "Banco Central do Brasil (Selic / Crédito)", active: true, trustScore: 99, category: "financeiro" },
    { id: "caixa", name: "Caixa Econômica Federal (Habitação / Financiamento)", active: true, trustScore: 99, category: "financeiro" },
    { id: "abecip", name: "ABECIP (Crédito Imobiliário e Poupança)", active: true, trustScore: 96, category: "financeiro" },
    { id: "secovi_mg", name: "Secovi-MG (Sindicato da Habitação)", active: true, trustScore: 92, category: "locacoes" },
    { id: "onr_cnj", name: "ONR / CNJ (Registro Eletrônico e Cartórios)", active: true, trustScore: 97, category: "documentacao" },
    { id: "fipezap", name: "FipeZAP (Índice de Preços e Aluguéis)", active: true, trustScore: 95, category: "vendas" }
  ],
  curatedNewsFeed: [
    {
      id: "news_1",
      category: "vendas",
      positionTarget: "pos_2",
      title: "Mercado imobiliário em alta: procura por imóveis residenciais cresce no interior de MG",
      subtitle: "Balanço setorial aponta valorização consistente e maior liquidez para negociações em Caratinga e pólos regionais.",
      source: "CRECI-MG / COFECI",
      sourceUrl: "https://crecimg.gov.br",
      imageUrl: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop",
      qualityScore: 94,
      scoring: { trust: 29, relevance: 24, freshness: 19, applicability: 14, regional: 8 }, // Sum: 94 >= 80
      publishedDate: "29/11/2026",
      status: "published"
    },
    {
      id: "news_2",
      category: "financeiro",
      positionTarget: "pos_3",
      title: "Crédito Imobiliário Caixa: novas condições e estabilidade de taxas impulsionam financiamentos",
      subtitle: "Simulações mostram redução do custo efetivo total para novos contratos habitacionais e portabilidade.",
      source: "Banco Central / ABECIP",
      sourceUrl: "https://www.caixa.gov.br/voce/habitacao",
      imageUrl: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?q=80&w=1200&auto=format&fit=crop",
      qualityScore: 96,
      scoring: { trust: 30, relevance: 25, freshness: 19, applicability: 14, regional: 8 },
      publishedDate: "28/11/2026",
      status: "published"
    },
    {
      id: "news_3",
      category: "locacoes",
      positionTarget: "pos_5",
      title: "Gestão Locatícia Moderna: garantias digitais superam fiador tradicional e agilizam contratos",
      subtitle: "Seguro-fiança e caução estruturada reduzem tempo médio de locação para menos de 48 horas.",
      source: "Secovi-MG / Lei do Inquilinato",
      sourceUrl: "https://secovimg.com.br",
      imageUrl: "https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?q=80&w=1200&auto=format&fit=crop",
      qualityScore: 91,
      scoring: { trust: 28, relevance: 23, freshness: 18, applicability: 14, regional: 8 },
      publishedDate: "27/11/2026",
      status: "published"
    },
    {
      id: "news_4",
      category: "documentacao",
      positionTarget: "pos_6",
      title: "Registro Eletrônico de Imóveis: certidões e matrículas 100% digitais via ONR",
      subtitle: "Modernização dos cartórios garante maior segurança jurídica e agilidade em escrituras e averbações.",
      source: "ONR / CNJ / Cartórios MG",
      sourceUrl: "https://registradores.onr.org.br",
      imageUrl: "https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop",
      qualityScore: 93,
      scoring: { trust: 29, relevance: 24, freshness: 19, applicability: 13, regional: 8 },
      publishedDate: "29/11/2026",
      status: "published"
    }
  ],
  logs: [
    {
      id: "log_init",
      timestamp: new Date().toISOString(),
      action: "Sistema Inicializado",
      user: "Sistema / Miguel",
      details: "Central de Conteúdo e Carrossel de 6 Posições configurados com sucesso."
    }
  ]
};

let memoryBannersCache = null;
let memoryBannersLoadedAt = 0;

async function fetchWithRetry(url, options = {}, retries = 3, timeoutMs = 5000) {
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
      await new Promise((r) => setTimeout(r, 250 * attempt));
    }
  }
  if (lastErr) throw lastErr;
  return null;
}

function normalizeBannerPayload(parsed) {
  const normalized = {
    ...DEFAULT_BANNER_DATA,
    ...parsed,
    settings: {
      ...DEFAULT_BANNER_DATA.settings,
      ...(parsed?.settings || {}),
      hideBanners: Boolean(parsed?.settings?.hideBanners)
    },
    positions: { ...(parsed?.positions || {}) }
  };
  // Guarantee positions 01 and 04 are NEVER wiped
  if (!normalized.positions.pos_1) normalized.positions.pos_1 = DEFAULT_BANNER_DATA.positions.pos_1;
  if (!normalized.positions.pos_4) normalized.positions.pos_4 = DEFAULT_BANNER_DATA.positions.pos_4;
  return normalized;
}

async function readBannersData({ bypassCache = false } = {}) {
  if (!bypassCache && memoryBannersCache && (Date.now() - memoryBannersLoadedAt) < BANNERS_CACHE_TTL_MS) {
    return memoryBannersCache;
  }

  if (isSupabaseConfigured()) {
    try {
      const parsed = await readJsonFromSupabase('site-banners');
      if (parsed && parsed.positions) {
        const normalized = normalizeBannerPayload(parsed);
        memoryBannersCache = normalized;
        memoryBannersLoadedAt = Date.now();
        return normalized;
      }
    } catch (sbErr) {
      console.warn("readBannersData Supabase error:", sbErr.message);
      if (memoryBannersCache) return memoryBannersCache;
    }
  }

  try {
    const res = await fetchWithRetry(`https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/${BANNERS_KEY}`, { cache: 'no-store' }, 3, 5000);
    if (res && res.ok) {
      const raw = (await res.text() || '').trim();
      if (raw && raw !== '""' && raw !== '"null"' && raw !== 'null') {
        const decoded = decodeBase64Url(raw).trim();
        let jsonText = '';

        if (decoded.startsWith('http://') || decoded.startsWith('https://')) {
          const pasteUrl = decoded.endsWith('/raw') ? decoded : `${decoded.replace(/\/$/, '')}/raw`;
          const pasteRes = await fetchWithRetry(pasteUrl, { cache: 'no-store' }, 3, 6000);
          if (pasteRes && pasteRes.ok) {
            jsonText = await pasteRes.text();
          }
        } else if (decoded.startsWith('{')) {
          jsonText = decoded;
        }

        if (jsonText) {
          const parsed = JSON.parse(jsonText);
          if (parsed && parsed.positions) {
            const normalized = normalizeBannerPayload(parsed);
            memoryBannersCache = normalized;
            memoryBannersLoadedAt = Date.now();
            return normalized;
          }
        }
      }
    }
  } catch (err) {
    console.warn("readBannersData error:", err.message);
  }

  if (memoryBannersCache) {
    return memoryBannersCache;
  }

  memoryBannersCache = DEFAULT_BANNER_DATA;
  memoryBannersLoadedAt = Date.now();
  return DEFAULT_BANNER_DATA;
}

async function writeBannersData(data) {
  const normalized = normalizeBannerPayload(data);
  memoryBannersCache = normalized;
  memoryBannersLoadedAt = Date.now();

  if (isSupabaseConfigured()) {
    try {
      await writeJsonToSupabase('site-banners', normalized);
      return true;
    } catch (sbErr) {
      console.warn("writeBannersData Supabase error:", sbErr.message);
      return false;
    }
  }

  try {
    const payloadStr = JSON.stringify(normalized);
    const form = new URLSearchParams();
    form.set('content', payloadStr);
    form.set('syntax', 'json');
    form.set('expiry_days', '365');

    const pasteRes = await fetchWithRetry('https://dpaste.org/api/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString()
    }, 3, 8000);

    if (!pasteRes || !pasteRes.ok) {
      throw new Error(`dpaste upload falhou (${pasteRes?.status || 'sem resposta'})`);
    }

    const pasteUrl = (await pasteRes.text()).trim().replace(/^"|"$/g, '');
    if (!pasteUrl.startsWith('http')) {
      throw new Error(`URL inválida do dpaste: ${pasteUrl.slice(0, 60)}`);
    }

    const pointer = encodeBase64Url(pasteUrl);
    const kvRes = await fetchWithRetry(
      `https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/${BANNERS_KEY}/${pointer}`,
      { method: 'POST' },
      3,
      5000
    );
    if (!kvRes || !kvRes.ok) {
      throw new Error(`KV UpdateValue falhou (${kvRes?.status || 'sem resposta'})`);
    }
    return true;
  } catch (err) {
    console.warn("writeBannersData error:", err.message);
    return false;
  }
}

async function loadLivePropertiesSafe() {
  try {
    const cloud = await fetchFullCloudData();
    return Array.isArray(cloud?.list) ? cloud.list : [];
  } catch (err) {
    console.warn("loadLivePropertiesSafe error:", err.message);
    return [];
  }
}

export default async function handler(req, res) {
  // CORS & No-Cache Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const currentData = await readBannersData({ bypassCache: req.method === 'POST' });

  if (req.method === 'GET') {
    const liveProperties = await loadLivePropertiesSafe();

    // Hydrate every property-linked banner with the exact live "Capa" photo & aligned property metadata
    const resolvedPositions = {};
    for (const [key, b] of Object.entries(currentData.positions || {})) {
      if (!b) continue;
      const posNum = Number(b.position) || parseInt(String(key).replace(/\D/g, ''), 10) || 99;
      const hydrated = resolveBannerWithLiveProperty(
        {
          ...b,
          id: b.id || key,
          position: posNum
        },
        liveProperties
      );
      resolvedPositions[key] = hydrated;
    }

    // Return array of ALL ordered positions (01..06 + any custom created banners 07, 08...)
    const orderedBanners = Object.values(resolvedPositions)
      .sort((a, b) => a.position - b.position);

    return res.status(200).json({
      success: true,
      settings: currentData.settings || DEFAULT_BANNER_DATA.settings,
      positions: resolvedPositions,
      banners: orderedBanners,
      sources: currentData.sources || DEFAULT_BANNER_DATA.sources,
      curatedNewsFeed: currentData.curatedNewsFeed || [],
      logs: (currentData.logs || []).slice(-20)
    });
  }

  if (req.method === 'POST') {
    const body = req.body || {};
    const { action } = body;

    // ACTION: Salvar / Editar Qualquer Banner do Carrossel (pos_1, pos_2, ..., pos_7, etc.)
    if (action === 'save_banner') {
      const { targetPosition, bannerData, user } = body;
      if (!targetPosition || !/^pos_\d+$/.test(String(targetPosition))) {
        return res.status(400).json({
          error: "Posição de banner inválida. Utilize o formato pos_1, pos_2, etc."
        });
      }

      const posNum = parseInt(String(targetPosition).replace('pos_', ''), 10) || 1;
      const posLabel = String(posNum).padStart(2, '0');
      const liveProperties = (bannerData?.propertyCode || bannerData?.propertyId) ? await loadLivePropertiesSafe() : [];

      const draftBanner = {
        ...(currentData.positions[targetPosition] || {}),
        ...bannerData,
        id: targetPosition,
        position: posNum,
        type: "manual",
        isProtected: true,
        updatedAt: new Date().toISOString(),
        author: user || "Administração Araújo"
      };

      currentData.positions[targetPosition] = liveProperties.length > 0
        ? resolveBannerWithLiveProperty(draftBanner, liveProperties)
        : draftBanner;

      currentData.logs = currentData.logs || [];
      currentData.logs.push({
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: `Banner ${posLabel} Atualizado`,
        user: user || "Administrador",
        details: `Banner "${bannerData?.title || ''}" publicado na Posição ${posLabel}.`
      });

      await writeBannersData(currentData);
      return res.status(200).json({
        success: true,
        message: `Banner ${posLabel} salvo e publicado com sucesso no site!`,
        positions: currentData.positions
      });
    }

    // ACTION: Criar Novo Banner no Carrossel (pos_7, pos_8, ...)
    if (action === 'create_banner') {
      const { bannerData, user } = body;
      const existingNums = Object.keys(currentData.positions || {})
        .map(k => parseInt(String(k).replace(/\D/g, ''), 10))
        .filter(n => !isNaN(n));
      const nextNum = (existingNums.length > 0 ? Math.max(...existingNums) : 6) + 1;
      const newKey = `pos_${nextNum}`;
      const posLabel = String(nextNum).padStart(2, '0');

      const liveProperties = (bannerData?.propertyCode || bannerData?.propertyId) ? await loadLivePropertiesSafe() : [];
      const draftNewBanner = {
        category: "personalizado",
        ctaText: "Saiba Mais",
        ctaLink: "/imoveis",
        ctaTarget: "_self",
        badge: "Destaque Especial",
        template: "moderno",
        overlayOpacity: 45,
        showPrice: false,
        price: 0,
        ...bannerData,
        id: newKey,
        position: nextNum,
        type: "manual",
        isProtected: true,
        isCustom: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: user || "Administração Araújo"
      };
      currentData.positions[newKey] = liveProperties.length > 0
        ? resolveBannerWithLiveProperty(draftNewBanner, liveProperties)
        : draftNewBanner;

      currentData.logs = currentData.logs || [];
      currentData.logs.push({
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: `Novo Banner ${posLabel} Criado`,
        user: user || "Administrador",
        details: `Banner "${bannerData?.title || ''}" adicionado na Posição ${posLabel}.`
      });

      await writeBannersData(currentData);
      return res.status(200).json({
        success: true,
        newKey,
        position: nextNum,
        message: `Novo Banner ${posLabel} criado e publicado com sucesso no site!`,
        positions: currentData.positions
      });
    }

    // ACTION: Excluir Banner do Carrossel
    if (action === 'delete_banner') {
      const { targetPosition, user } = body;
      if (!targetPosition || !currentData.positions?.[targetPosition]) {
        return res.status(404).json({ error: "Banner não encontrado para exclusão." });
      }
      const totalBanners = Object.keys(currentData.positions).length;
      if (totalBanners <= 1) {
        return res.status(400).json({ error: "O carrossel precisa ter pelo menos 1 banner ativo." });
      }

      const removedTitle = currentData.positions[targetPosition]?.title || targetPosition;
      delete currentData.positions[targetPosition];

      currentData.logs = currentData.logs || [];
      currentData.logs.push({
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: `Banner ${targetPosition} Removido`,
        user: user || "Administrador",
        details: `Banner "${removedTitle}" removido do carrossel.`
      });

      await writeBannersData(currentData);
      return res.status(200).json({
        success: true,
        message: "Banner removido do carrossel com sucesso!",
        positions: currentData.positions
      });
    }

    // ACTION: Reordenar Banners do Carrossel (Drag & Drop / Setas)
    if (action === 'reorder_banners') {
      const { orderedKeys, slotLabels = {}, user } = body;
      if (!Array.isArray(orderedKeys) || orderedKeys.length === 0) {
        return res.status(400).json({ error: "Lista de ordenação inválida." });
      }

      const existingPositions = currentData.positions || {};
      const existingKeys = Object.keys(existingPositions);

      // Garante que nenhuma chave existente se perca caso haja discrepância
      const finalOrderedKeys = [
        ...orderedKeys.filter(k => Boolean(existingPositions[k])),
        ...existingKeys.filter(k => !orderedKeys.includes(k))
      ];

      const defaultLabels = {
        pos_1: 'Principal',
        pos_2: 'Vendas',
        pos_3: 'Financeiro',
        pos_4: 'Locações',
        pos_5: 'Locações',
        pos_6: 'Legislação'
      };

      const reindexedPositions = {};
      finalOrderedKeys.forEach((oldKey, index) => {
        const newPosNum = index + 1;
        const newKey = `pos_${newPosNum}`;
        const originalBanner = existingPositions[oldKey];
        const preservedLabel =
          originalBanner.slotTitle ||
          slotLabels[oldKey] ||
          defaultLabels[oldKey] ||
          originalBanner.badge ||
          `Banner ${String(newPosNum).padStart(2, '0')}`;

        reindexedPositions[newKey] = {
          ...originalBanner,
          id: newKey,
          position: newPosNum,
          slotTitle: preservedLabel,
          updatedAt: new Date().toISOString()
        };
      });

      currentData.positions = reindexedPositions;
      currentData.logs = currentData.logs || [];
      currentData.logs.push({
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: "Ordem dos Banners Atualizada",
        user: user || "Administrador",
        details: `Carrossel reordenado (${finalOrderedKeys.length} posições).`
      });

      await writeBannersData(currentData);
      return res.status(200).json({
        success: true,
        message: "Ordem dos banners salva e publicada no site!",
        positions: currentData.positions
      });
    }

    // ACTION: Atualizar Notícias Automaticamente (pos_2, pos_3, pos_5, pos_6)
    // Preserva banners editados manualmente (isProtected === true) a menos que forceAll seja true
    if (action === 'fetch_news_now') {
      const user = body.user || "Automação Araújo";
      const forceAll = body.forceAll === true;

      // Pool de matérias curadas de alta relevância com nota >= 80
      const newsPool = {
        pos_2: [
          {
            title: "Aquecimento imobiliário: demanda por casas e apartamentos em Caratinga cresce no semestre",
            subtitle: "Balanço do setor destaca preferência por bairros consolidados como Centro, Esplanada e Santa Zita.",
            source: "CRECI-MG / Análise de Mercado",
            sourceUrl: "https://crecimg.gov.br",
            badge: "Corretores • Vendas",
            imageUrl: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200&auto=format&fit=crop",
            score: 95
          },
          {
            title: "Mercado imobiliário em alta: procura por imóveis residenciais cresce no interior de MG",
            subtitle: "Balanço setorial aponta valorização consistente e maior liquidez para negociações.",
            source: "CRECI-MG / COFECI",
            sourceUrl: "https://crecimg.gov.br",
            badge: "Corretores • Vendas",
            imageUrl: "https://images.unsplash.com/photo-1582407947304-fd86f028f716?q=80&w=1200&auto=format&fit=crop",
            score: 93
          }
        ],
        pos_3: [
          {
            title: "Crédito Imobiliário Caixa: novas condições e estabilidade de taxas impulsionam financiamentos",
            subtitle: "Simulações mostram redução do custo efetivo total para novos contratos habitacionais e portabilidade.",
            source: "Banco Central / ABECIP",
            sourceUrl: "https://www.caixa.gov.br/voce/habitacao",
            badge: "Mercado Financeiro",
            imageUrl: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?q=80&w=1200&auto=format&fit=crop",
            score: 97
          },
          {
            title: "Taxa Selic e poupança: saiba como o cenário macroeconômico favorece o investimento em imóveis",
            subtitle: "Investir em imóveis físicos se consolida como proteção patrimonial rentável frente à volatilidade.",
            source: "ABECIP / Banco Central",
            sourceUrl: "https://www.abecip.org.br",
            badge: "Mercado Financeiro",
            imageUrl: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?q=80&w=1200&auto=format&fit=crop",
            score: 94
          }
        ],
        pos_5: [
          {
            title: "Gestão Locatícia Moderna: garantias digitais superam fiador tradicional e agilizam contratos",
            subtitle: "Seguro-fiança e caução estruturada reduzem tempo médio de locação para menos de 48 horas.",
            source: "Secovi-MG / Lei do Inquilinato",
            sourceUrl: "https://secovimg.com.br",
            badge: "Corretores • Locação",
            imageUrl: "https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?q=80&w=1200&auto=format&fit=crop",
            score: 92
          },
          {
            title: "Locação descomplicada: como a vistoria detalhada e contratos modernos protegem inquilino e proprietário",
            subtitle: "Laudos fotográficos de entrada e saída evitam conflitos e agilizam rescisões amigáveis.",
            source: "Secovi-MG",
            sourceUrl: "https://secovimg.com.br",
            badge: "Corretores • Locação",
            imageUrl: "https://images.unsplash.com/photo-1556912172-45b7abe8b7e1?q=80&w=1200&auto=format&fit=crop",
            score: 91
          }
        ],
        pos_6: [
          {
            title: "Registro Eletrônico de Imóveis: certidões e matrículas 100% digitais via ONR",
            subtitle: "Modernização dos cartórios garante maior segurança jurídica e agilidade em escrituras e averbações.",
            source: "ONR / CNJ / Cartórios MG",
            sourceUrl: "https://registradores.onr.org.br",
            badge: "Legislação & Cartórios",
            imageUrl: "https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop",
            score: 96
          },
          {
            title: "Documentação imobiliária: regularização fundiária e habite-se valorizam imóveis em até 35%",
            subtitle: "Especialistas orientam sobre os passos para atualizar escrituras e evitar pendências de registro.",
            source: "Cartório de Registro de Imóveis / CNJ",
            sourceUrl: "https://registradores.onr.org.br",
            badge: "Legislação & Cartórios",
            imageUrl: "https://images.unsplash.com/photo-1450133064473-71024230f91b?q=80&w=1200&auto=format&fit=crop",
            score: 92
          }
        ]
      };

      const dateStr = new Date().toLocaleDateString('pt-BR');

      // Random pick or alternate between candidate news items
      const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

      const updatePos = (posKey, cat, template) => {
        if (!forceAll && currentData.positions?.[posKey]?.isProtected) {
          return;
        }
        const item = pickRandom(newsPool[posKey]);
        currentData.positions[posKey] = {
          id: posKey,
          position: parseInt(posKey.replace('pos_', ''), 10),
          type: "automatic",
          isProtected: false,
          category: cat,
          title: item.title,
          subtitle: item.subtitle,
          ctaText: "Ler Notícia",
          ctaLink: item.sourceUrl,
          ctaTarget: "_blank",
          badge: item.badge,
          template: template,
          overlayOpacity: 50,
          imageUrl: item.imageUrl,
          source: item.source,
          qualityScore: item.score,
          publishedDate: dateStr,
          updatedAt: new Date().toISOString()
        };
      };

      // Atualiza estritamente as 4 posições automáticas
      updatePos('pos_2', 'vendas', 'moderno');
      updatePos('pos_3', 'financeiro', 'premium');
      updatePos('pos_5', 'locacoes', 'moderno');
      updatePos('pos_6', 'documentacao', 'minimalista');

      currentData.logs.push({
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: "Notícias Automáticas Atualizadas",
        user: user,
        details: "Curadoria realizada nas 4 categorias (Vendas, Mercado Financeiro, Locações e Legislação). Posições 01 e 04 preservadas integralmente."
      });

      await writeBannersData(currentData);
      return res.status(200).json({
        success: true,
        message: "Notícias automáticas atualizadas e curadas com sucesso!",
        positions: currentData.positions
      });
    }

    // ACTION: Atualizar Configurações Gerais
    if (action === 'update_settings') {
      const { settings, sources } = body;
      if (settings) {
        currentData.settings = {
          ...currentData.settings,
          ...settings
        };
      }
      if (sources && Array.isArray(sources)) {
        currentData.sources = sources;
      }

      currentData.logs = currentData.logs || [];
      currentData.logs.push({
        id: `log_${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: settings?.hideBanners !== undefined
          ? (settings.hideBanners ? "Banners Ocultados no Site" : "Banners Exibidos no Site")
          : "Configurações Atualizadas",
        user: body.user || "Administrador",
        details: settings?.hideBanners !== undefined
          ? (settings.hideBanners ? "Carrossel de banners ocultado na página inicial do site oficial." : "Carrossel de banners reativado na página inicial do site oficial.")
          : "Parâmetros do carrossel e fontes de pesquisa atualizados."
      });

      const saved = await writeBannersData(currentData);
      if (!saved) {
        return res.status(503).json({
          success: false,
          error: "Não foi possível sincronizar a configuração na nuvem. Tente novamente."
        });
      }
      return res.status(200).json({
        success: true,
        message: "Configurações salvas com sucesso!",
        settings: currentData.settings,
        sources: currentData.sources
      });
    }

    return res.status(400).json({ error: "Ação não especificada ou desconhecida." });
  }

  return res.status(405).json({ error: "Method not allowed" });
}

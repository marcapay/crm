// Shared cover-photo resolution & banner synchronization helpers for Araújo Imóveis CRM/Site

export function normalizePropertyCode(code) {
  return String(code || '')
    .toUpperCase()
    .replace(/^#+/, '')
    .trim();
}

export function stripCacheParam(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    parsed.searchParams.delete('v');
    return parsed.toString();
  } catch {
    return trimmed.replace(/([?&])v=[^&]*(&?)/g, (_, p1, p2) => (p1 === '?' && p2 ? '?' : p2 ? p1 : '')).replace(/[?&]$/, '');
  }
}

export function toVersionTimestamp(value) {
  if (!value) return '';
  if (typeof value === 'number' && Number.isFinite(value)) return String(Math.floor(value));
  const parsed = Date.parse(String(value));
  if (!Number.isNaN(parsed)) return String(parsed);
  return String(value).replace(/[^a-zA-Z0-9_-]/g, '');
}

export function withCacheVersion(url, versionTs) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:')) return trimmed;
  const v = toVersionTimestamp(versionTs);
  if (!v) return trimmed;
  try {
    const parsed = new URL(trimmed);
    parsed.searchParams.set('v', v);
    return parsed.toString();
  } catch {
    const base = stripCacheParam(trimmed);
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}v=${encodeURIComponent(v)}`;
  }
}

function getPropertyImagesList(prop) {
  if (!prop || typeof prop !== 'object') return [];
  const raw = Array.isArray(prop.images) && prop.images.length > 0
    ? prop.images
    : Array.isArray(prop.imagensImovel) && prop.imagensImovel.length > 0
      ? prop.imagensImovel
      : Array.isArray(prop.fotos) && prop.fotos.length > 0
        ? prop.fotos
        : [];
  return raw.filter((img) => typeof img === 'string' && img.trim().length > 0);
}

/**
 * Resolves the photo explicitly marked as "Capa" for a property.
 * - Never conflates "Foto principal" (index 0) with "Capa" when an explicit cover is set.
 * - Only falls back to images[0] if no cover was ever marked for this property.
 */
export function resolvePropertyCover(prop) {
  const images = getPropertyImagesList(prop);
  const explicitUrlCandidate =
    (typeof prop?.coverImage === 'string' && prop.coverImage.trim()) ||
    (typeof prop?.capaUrl === 'string' && prop.capaUrl.trim()) ||
    (typeof prop?.coverPhotoUrl === 'string' && prop.coverPhotoUrl.trim()) ||
    '';

  const explicitIndex =
    Number.isInteger(prop?.coverPhotoIndex) && prop.coverPhotoIndex >= 0 && prop.coverPhotoIndex < images.length
      ? prop.coverPhotoIndex
      : null;

  let coverImage = '';
  let coverPhotoIndex = null;
  let isExplicitCover = false;

  if (explicitUrlCandidate) {
    const normalizedCandidate = stripCacheParam(explicitUrlCandidate);
    const matchedIdx = images.findIndex((img) => stripCacheParam(img) === normalizedCandidate);
    if (matchedIdx >= 0) {
      coverImage = images[matchedIdx];
      coverPhotoIndex = matchedIdx;
      isExplicitCover = true;
    } else if (explicitIndex !== null) {
      // If coverImage was e.g. base64 before CDN upload, preserve the exact selected index
      coverImage = images[explicitIndex];
      coverPhotoIndex = explicitIndex;
      isExplicitCover = true;
    } else {
      coverImage = stripCacheParam(explicitUrlCandidate);
      coverPhotoIndex = null;
      isExplicitCover = true;
    }
  } else if (explicitIndex !== null) {
    coverImage = images[explicitIndex];
    coverPhotoIndex = explicitIndex;
    isExplicitCover = true;
  } else if (images.length > 0) {
    // Fallback ONLY when no explicit cover was ever marked
    coverImage = images[0];
    coverPhotoIndex = 0;
    isExplicitCover = false;
  }

  const coverUpdatedAt = prop?.coverUpdatedAt || prop?.updatedAt || '';
  const versionedCoverImage = coverImage ? withCacheVersion(coverImage, coverUpdatedAt) : '';

  return {
    coverImage: coverImage ? stripCacheParam(coverImage) : '',
    coverPhotoIndex,
    coverUpdatedAt,
    versionedCoverImage,
    isExplicitCover
  };
}

export function findPropertyForBanner(banner, properties = []) {
  if (!banner || !Array.isArray(properties) || properties.length === 0) return null;
  const targetId = String(banner.propertyId || '').trim().toLowerCase();
  const targetCode = normalizePropertyCode(banner.propertyCode);

  if (!targetId && !targetCode) return null;

  return (
    properties.find((p) => {
      if (!p) return false;
      const pId = String(p.id || '').trim().toLowerCase();
      const pCode = normalizePropertyCode(p.code || p.codigoImovel);
      if (targetId && pId && pId === targetId) return true;
      if (targetCode && pCode && pCode === targetCode) return true;
      if (targetCode && pId && pId === `imovel-${targetCode.toLowerCase()}`) return true;
      return false;
    }) || null
  );
}

/**
 * Synchronizes a banner with its linked property's live cover photo and core metadata.
 * Guarantees:
 * - Banner displays the exact photo marked as "Capa" (with cache-busting ?v=...)
 * - Title, price, category, and CTA link correspond to the exact same property
 * - Non-property banners (e.g. curated news) are returned untouched
 */
function stripWatermarkPath(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.includes('/imoveis-wm/')) {
    return trimmed.replace('/imoveis-wm/', '/imoveis/');
  }
  return trimmed;
}

export function resolveBannerWithLiveProperty(banner, properties = []) {
  if (!banner || typeof banner !== 'object') return banner;

  const matchedProp = findPropertyForBanner(banner, properties);
  if (!matchedProp) {
    return {
      ...banner,
      imageUrl: stripWatermarkPath(banner.imageUrl || '')
    };
  }

  const cover = resolvePropertyCover(matchedProp);
  const propTx = String(matchedProp.transaction || '').toLowerCase();
  const propId = String(matchedProp.id || `imovel-${normalizePropertyCode(matchedProp.code).toLowerCase()}`);
  const propCode = normalizePropertyCode(matchedProp.code || matchedProp.codigoImovel || banner.propertyCode);
  const propPrice = Number(matchedProp.price || 0);

  // Determine consistent CTA link pointing to this exact property
  const currentCtaLink = String(banner.ctaLink || '').trim();
  const isGenericOrWrongPropertyLink =
    !currentCtaLink ||
    currentCtaLink === '/comprar' ||
    currentCtaLink === '/alugar' ||
    currentCtaLink === '/imoveis' ||
    (currentCtaLink.startsWith('/imoveis/') && currentCtaLink.toLowerCase() !== `/imoveis/${propId.toLowerCase()}`);

  const resolvedCtaLink = isGenericOrWrongPropertyLink ? `/imoveis/${propId}` : currentCtaLink;

  // Keep category aligned with property's transaction when banner is a property slide
  let resolvedCategory = banner.category || (propTx === 'alugar' ? 'locacoes_oportunidades' : 'vendas');
  if (propTx === 'alugar' && resolvedCategory === 'vendas') {
    resolvedCategory = 'locacoes_oportunidades';
  } else if (propTx === 'comprar' && (resolvedCategory === 'locacoes_oportunidades' || resolvedCategory === 'locacoes')) {
    resolvedCategory = 'vendas';
  }

  // Para banners, sempre prioriza a foto LIMPA (sem marca d'água):
  // 1) Se o usuário subiu uma foto específica no Estúdio Araújo (customBannerImage), mantém ela
  // 2) Se o imóvel possui cleanCoverImage (salva sem marca d'água), usa ela
  // 3) Se a capa for de /imoveis-wm/, troca automaticamente para /imoveis/ (original limpa)
  const cleanPropCover =
    (typeof matchedProp.cleanCoverImage === 'string' && matchedProp.cleanCoverImage.trim()) ||
    (typeof matchedProp.details?.cleanCoverImage === 'string' && matchedProp.details.cleanCoverImage.trim()) ||
    '';

  const resolvedBannerImage = banner.customBannerImage && banner.imageUrl
    ? stripWatermarkPath(banner.imageUrl)
    : cleanPropCover
      ? withCacheVersion(stripCacheParam(cleanPropCover), cover.coverUpdatedAt || matchedProp.updatedAt || '')
      : stripWatermarkPath(cover.versionedCoverImage || banner.imageUrl || '');

  return {
    ...banner,
    propertyId: propId,
    propertyCode: propCode,
    imageUrl: resolvedBannerImage,
    coverImage: cover.coverImage || stripCacheParam(banner.imageUrl || ''),
    cleanCoverImage: cleanPropCover || '',
    coverPhotoIndex: cover.coverPhotoIndex,
    coverUpdatedAt: cover.coverUpdatedAt || banner.updatedAt || '',
    category: resolvedCategory,
    price: propPrice > 0 ? propPrice : Number(banner.price || 0),
    ctaLink: resolvedCtaLink,
    propertyTitle: matchedProp.title || banner.title || '',
    propertyTransaction: propTx || ''
  };
}

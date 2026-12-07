import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolvePropertyCover,
  resolveBannerWithLiveProperty,
  withCacheVersion,
  stripCacheParam
} from '../api/_lib/propertyCover.js';

const SAMPLE_PROP = {
  id: 'imovel-im-0005',
  code: 'IM-0005',
  title: 'Apartamento no Centro - Caratinga',
  transaction: 'alugar',
  price: 950,
  images: [
    'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0005/foto_1.jpg',
    'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0005/foto_2.jpg',
    'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0005/foto_3.jpg',
    'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0005/foto_4.jpg'
  ],
  coverImage: 'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0005/foto_3.jpg',
  coverPhotoIndex: 2,
  coverUpdatedAt: '2026-12-07T15:00:00.000Z'
};

test('resolvePropertyCover usa exatamente a foto marcada como Capa e nao confunde com images[0] (Foto principal)', () => {
  const cover = resolvePropertyCover(SAMPLE_PROP);
  assert.equal(cover.isExplicitCover, true);
  assert.equal(cover.coverPhotoIndex, 2);
  assert.equal(cover.coverImage, 'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0005/foto_3.jpg');
  assert.notEqual(cover.coverImage, SAMPLE_PROP.images[0]);
  assert.ok(cover.versionedCoverImage.includes('foto_3.jpg?v='), 'Deve incluir query de cache-busting ?v=');
});

test('resolvePropertyCover so usa images[0] quando nenhuma capa foi marcada explicitamente', () => {
  const propWithoutExplicitCover = {
    id: 'imovel-im-0001',
    code: 'IM-0001',
    images: [
      'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0001/foto_1.jpg',
      'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0001/foto_2.jpg'
    ]
  };
  const cover = resolvePropertyCover(propWithoutExplicitCover);
  assert.equal(cover.isExplicitCover, false);
  assert.equal(cover.coverPhotoIndex, 0);
  assert.equal(cover.coverImage, propWithoutExplicitCover.images[0]);
});

test('trocar Capa atualiza a URL versionada e invalida o cache da imagem anterior', () => {
  const firstCover = resolvePropertyCover(SAMPLE_PROP);
  const updatedProp = {
    ...SAMPLE_PROP,
    coverImage: SAMPLE_PROP.images[3],
    coverPhotoIndex: 3,
    coverUpdatedAt: '2026-12-07T15:05:00.000Z'
  };
  const secondCover = resolvePropertyCover(updatedProp);

  assert.equal(secondCover.coverImage, SAMPLE_PROP.images[3]);
  assert.equal(secondCover.coverPhotoIndex, 3);
  assert.notEqual(firstCover.versionedCoverImage, secondCover.versionedCoverImage);
  assert.equal(stripCacheParam(secondCover.versionedCoverImage), SAMPLE_PROP.images[3]);
});

test('resolveBannerWithLiveProperty substitui imagem hardcoded antiga pela Capa real do imovel e alinha preco, categoria e CTA', () => {
  const staleBanner = {
    id: 'pos_1',
    position: 1,
    propertyCode: 'IM-0005',
    category: 'vendas',
    title: 'Apartamento no Centro',
    price: 0,
    ctaLink: '/comprar',
    imageUrl: 'https://crm.araujoimoveiscaratinga.com.br/imoveis/im-0005/foto_1.jpg'
  };

  const resolved = resolveBannerWithLiveProperty(staleBanner, [SAMPLE_PROP]);
  assert.equal(stripCacheParam(resolved.imageUrl), SAMPLE_PROP.coverImage);
  assert.ok(resolved.imageUrl.includes('?v='), 'Banner deve receber versao ?v= para invalidar cache');
  assert.equal(resolved.propertyId, 'imovel-im-0005');
  assert.equal(resolved.propertyCode, 'IM-0005');
  assert.equal(resolved.price, 950);
  assert.equal(resolved.category, 'locacoes_oportunidades');
  assert.equal(resolved.ctaLink, '/imoveis/imovel-im-0005');
});

test('resolveBannerWithLiveProperty preserva banners de noticias sem imovel vinculado', () => {
  const newsBanner = {
    id: 'pos_2',
    position: 2,
    category: 'vendas',
    title: 'Mercado imobiliario em alta',
    ctaLink: 'https://crecimg.gov.br',
    imageUrl: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1200'
  };

  const resolved = resolveBannerWithLiveProperty(newsBanner, [SAMPLE_PROP]);
  assert.deepEqual(resolved, newsBanner);
});

test('withCacheVersion nao altera data URLs e substitui ?v= existente sem duplicar', () => {
  const dataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.equal(withCacheVersion(dataUrl, '2026-12-07T15:00:00.000Z'), dataUrl);

  const v1 = withCacheVersion('https://iili.io/oxPhF7s.jpg?v=111', '2026-12-07T15:00:00.000Z');
  const v2 = withCacheVersion(v1, '2026-12-07T15:10:00.000Z');
  assert.equal((v2.match(/v=/g) || []).length, 1);
  assert.notEqual(v1, v2);
});

// Testes em Simulador (dryRun) + Deduplicação — Foto Oficial da Fachada do Escritório
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';
process.env.EVO_WEBHOOK_SECRET = 'test_secret_foto';

import maluHandler from '../api/malu.js';
import webhookHandler from '../api/evolution-webhook.js';
import { resetMemoryStoreForTests } from '../api/_malu/store.js';

const OFFICIAL_PHOTO_URL = 'https://crm.araujoimoveiscaratinga.com.br/fachada-escritorio-araujo.jpg';
const OFFICIAL_CAPTION = 'Esta é a fachada do prédio onde fica nosso escritório, ao lado da Prefeitura de Caratinga.';
const OFFICIAL_MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Rua+Raul+Soares%2C+171%2C+Centro%2C+Caratinga%2C+MG';

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(d) { this.body = d; return this; },
    end() { return this; },
  };
}

async function sim(phone, text, { reset = false } = {}) {
  const res = mockRes();
  await maluHandler(
    {
      method: 'POST',
      body: { action: 'simulate', simPhone: phone, simName: 'Teste Fachada', text, reset },
    },
    res
  );
  assert.equal(res.statusCode, 200);
  return res.body;
}

async function run() {
  resetMemoryStoreForTests();

  // 1. Pedido de referência -> envia endereço + UMA foto com legenda exata (sem inventar andar/sala)
  const rRef = await sim('5533900000701', 'Qual é a referência?', { reset: true });
  const refImages = (rRef.replyActions || []).filter((a) => a.type === 'image');
  assert.equal(refImages.length, 1, 'Deve enviar exatamente 1 foto');
  assert.equal(refImages[0].mediaUrl, OFFICIAL_PHOTO_URL);
  assert.equal(refImages[0].caption, OFFICIAL_CAPTION);
  assert.match(rRef.replyText, /Rua Raul Soares, nº 171, Centro, Caratinga/);
  assert.doesNotMatch(rRef.replyText, /\b(andar|sala|porta|escada)\b/i, 'Não deve inventar andar, sala ou entrada');
  console.log('✅ 1. Pedido de referência ("Qual é a referência?"): envia endereço + 1 foto oficial com legenda exata');

  // 2. Pedido "Como chego?" / localização -> inclui link do Maps + pin + foto (1x)
  const rLoc = await sim('5533900000702', 'Como chego aí?', { reset: true });
  assert.ok(rLoc.replyText.includes(OFFICIAL_MAPS_URL), 'Deve incluir link do Maps validado');
  assert.equal((rLoc.replyActions || []).filter((a) => a.type === 'location').length, 1);
  assert.equal((rLoc.replyActions || []).filter((a) => a.type === 'image').length, 1);
  console.log('✅ 2. "Como chego aí?": inclui link do Maps + pin + 1 foto oficial');

  // 3. Pedido SÓ de endereço ("Qual o endereço?") -> fica SOMENTE em texto, sem foto
  const rAddr = await sim('5533900000703', 'Qual o endereço?', { reset: true });
  assert.match(rAddr.replyText, /Rua Raul Soares, nº 171, Centro, Caratinga/);
  assert.equal((rAddr.replyActions || []).filter((a) => a.type === 'image').length, 0, 'Pedido só de endereço não deve anexar foto');
  console.log('✅ 3. "Qual o endereço?": responde somente em texto, sem anexar foto');

  // 4. Evento duplicado no webhook NÃO repete a foto
  resetMemoryStoreForTests();
  await maluHandler({ method: 'POST', body: { action: 'save_config', config: { enabled: true } } }, mockRes());
  const sent = [];
  globalThis.__MALU_TEST_SENDER__ = async (p) => {
    sent.push(p);
    return { ok: true, status: 200, messageId: `m_photo_${sent.length}` };
  };
  const makeReq = (id, text) => ({
    method: 'POST',
    headers: { 'x-webhook-secret': 'test_secret_foto' },
    query: {},
    body: {
      event: 'MESSAGES_UPSERT',
      instance: 'araujo-imoveis',
      data: {
        key: { id, fromMe: false, remoteJid: '5533900000704@s.whatsapp.net' },
        pushName: 'Cliente Dup Foto',
        message: { conversation: text },
      },
    },
  });
  await webhookHandler(makeReq('dup_photo_1', 'Onde fica?'), mockRes());
  await webhookHandler(makeReq('dup_photo_1', 'Onde fica?'), mockRes()); // evento duplicado
  await webhookHandler(makeReq('dup_photo_2', 'Qual é a referência?'), mockRes()); // 2ª pergunta na mesma conversa
  const totalPhotosSent = sent.filter((s) => s.type === 'image').length;
  assert.equal(totalPhotosSent, 1, 'Evento duplicado e repetição na mesma conversa não devem reenviar a foto');
  console.log('✅ 4. Evento duplicado e nova pergunta na mesma conversa: foto enviada apenas 1 vez');

  // 5. Retirada de chaves -> NÃO confirma retirada sem verificar disponibilidade e autorização
  const rKey = await sim('5533900000705', 'Posso pegar a chave?', { reset: true });
  assert.doesNotMatch(rKey.replyText, /você pode pegar a chave sim/i, 'Não deve confirmar retirada sem verificar disponibilidade e autorização');
  assert.match(rKey.replyText, /confirmar a disponibilidade da chave e a autorização/i);
  console.log('✅ 5. Retirada de chaves: exige verificação de disponibilidade e autorização (não confirma automaticamente)');

  // 6. Imagem indisponível -> responde em texto com endereço/referência sem prometer envio de foto
  await maluHandler({ method: 'POST', body: { action: 'save_config', config: { officePhotoUrl: '' } } }, mockRes());
  const rNoImg = await sim('5533900000706', 'Qual é a referência?', { reset: true });
  assert.equal((rNoImg.replyActions || []).filter((a) => a.type === 'image').length, 0);
  assert.doesNotMatch(rNoImg.replyText, /vou te mandar.*foto/i, 'Não deve prometer foto quando indisponível');
  assert.match(rNoImg.replyText, /Rua Raul Soares, nº 171, Centro, Caratinga/);
  console.log('✅ 6. Imagem indisponível: responde em texto com endereço e referência sem prometer foto');

  console.log('\n✅ TODOS OS 6 TESTES DA FOTO DE REFERÊNCIA PASSARAM!');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  process.exit(1);
});

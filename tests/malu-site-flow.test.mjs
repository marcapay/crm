// Teste Obrigatório — Correção Pontual do Comportamento da Malu (Seção 6)
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';
process.env.EVO_WEBHOOK_SECRET = 'test_secret_flow';

import webhookHandler from '../api/evolution-webhook.js';
import maluHandler from '../api/malu.js';
import { resetMemoryStoreForTests, loadMaluStore } from '../api/_malu/store.js';

globalThis.__MALU_TEST_PROPERTIES__ = [
  {
    id: 'imovel-im-0005',
    code: 'IM-0005',
    title: 'Apartamento no Esplanada - Caratinga',
    type: 'Apartamento',
    transaction: 'alugar',
    price: 950,
    city: 'Caratinga',
    neighborhood: 'Esplanada',
    bedrooms: 2,
    bathrooms: 1,
    parkingSpots: 1,
    area: 85,
    status: 'Disponível',
  },
];

let sentMessages = [];
globalThis.__MALU_TEST_SENDER__ = async ({ to, text }) => {
  const msgId = `evo_flow_${Date.now()}_${sentMessages.length + 1}`;
  sentMessages.push({ to, text, messageId: msgId });
  return { ok: true, status: 200, messageId: msgId };
};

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

const HEADERS = { 'x-webhook-secret': 'test_secret_flow' };
function evoMsg(phone, text, id) {
  return {
    method: 'POST',
    headers: HEADERS,
    query: {},
    body: {
      event: 'MESSAGES_UPSERT',
      instance: 'araujo-imoveis',
      data: {
        key: { id, fromMe: false, remoteJid: `${phone}@s.whatsapp.net` },
        pushName: 'Cliente Fluxo',
        message: { conversation: text },
      },
    },
  };
}

async function run() {
  resetMemoryStoreForTests();
  sentMessages = [];
  await maluHandler(
    { method: 'POST', body: { action: 'save_config', config: { enabled: true } } },
    mockRes()
  );

  const phone = '5533900000201';

  // 1. Cliente: Olá.
  const r1 = mockRes();
  await webhookHandler(evoMsg(phone, 'Olá.', 'f1'), r1);
  assert.equal(r1.body.delivered, true);
  assert.match(sentMessages[0].text, /Meu nome é Malu/);

  // 2. Cliente: Quero uma casa ou apartamento para alugar (com erro de digitação real "pra a lugar")
  const r2 = mockRes();
  await webhookHandler(evoMsg(phone, 'quero uma casa ou apartamento pra a lugar', 'f2'), r2);
  assert.equal(r2.body.delivered, true);
  assert.match(sentMessages[1].text, /https:\/\/www\.araujoimoveiscaratinga\.com\.br\/alugar/);
  assert.doesNotMatch(sentMessages[1].text, /Como posso ajudar você hoje\?/);
  assert.equal(r2.body.kanbanUpdate.pipelineId, 'pipe_aluguel');

  // 3. Cliente retorna pelo botão de WhatsApp de um imóvel específico no site (#IM-0005)
  const r3 = mockRes();
  await webhookHandler(
    evoMsg(
      phone,
      'Olá Araújo Imóveis! Vi no site o imóvel tipo Apartamento (aluguel) — Apartamento no Esplanada - Caratinga, no bairro Esplanada - Caratinga, valor R$ 950 [Ref: #IM-0005]. Link: https://www.araujoimoveiscaratinga.com.br/imoveis/imovel-im-0005. Gostaria de mais informações!',
      'f3'
    ),
    r3
  );
  assert.equal(r3.body.delivered, true);
  assert.match(sentMessages[2].text, /IM-0005/);
  assert.match(sentMessages[2].text, /Esplanada/);
  assert.doesNotMatch(sentMessages[2].text, /Meu nome é Malu/, 'Não deve reiniciar apresentação da Malu');
  assert.doesNotMatch(sentMessages[2].text, /informar o código/i, 'Não deve perguntar qual imóvel interessa');

  // Validar continuidade no Kanban: mesma oportunidade atualizada com imóvel, sem duplicidade
  const store = await loadMaluStore();
  const conv = store.conversations[phone];
  assert.equal(conv.extractedProfile.codigoImovel, 'IM-0005');
  assert.equal(conv.pipelineId, 'pipe_aluguel');
  assert.equal(conv.demands.filter((d) => d.type === 'aluguel_inquilino').length, 1, 'Não deve duplicar card/demanda');

  // 4. Validar direcionamento para compra (/comprar) sem repetir link
  const phoneCompra = '5533900000202';
  await webhookHandler(evoMsg(phoneCompra, 'Olá', 'c1'), mockRes());
  await webhookHandler(evoMsg(phoneCompra, 'Quero comprar uma casa', 'c2'), mockRes());
  assert.match(sentMessages[4].text, /https:\/\/www\.araujoimoveiscaratinga\.com\.br\/comprar/);
  await webhookHandler(evoMsg(phoneCompra, 'Qual o valor médio no Centro?', 'c3'), mockRes());
  assert.doesNotMatch(sentMessages[5].text, /\/comprar/, 'Não deve repetir o link em pergunta específica');

  console.log('✅ PASS: Sequência obrigatória completa (Olá -> Alugar com link real -> Retorno pelo site #IM-0005 -> Kanban atualizado sem duplicidade + fluxo Compra sem repetição de link)');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  process.exit(1);
});

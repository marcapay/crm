// Validação exclusiva dos 8 cenários solicitados — Correções Pontuais Malu & Kanban
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';
process.env.EVO_WEBHOOK_SECRET = 'test_secret_correcoes';

import webhookHandler from '../api/evolution-webhook.js';
import maluHandler from '../api/malu.js';
import { resetMemoryStoreForTests, loadMaluStore } from '../api/_malu/store.js';

globalThis.__MALU_TEST_PROPERTIES__ = [
  {
    id: 'prop_casa_1',
    code: 'IM-0001',
    title: 'Casa 3 Quartos no Esplanada',
    type: 'Casa',
    transaction: 'alugar',
    price: 1600,
    city: 'Caratinga',
    neighborhood: 'Esplanada',
    bedrooms: 3,
    bathrooms: 2,
    parkingSpots: 2,
    area: 120,
    status: 'Disponível',
  },
  {
    id: 'prop_apto_2',
    code: 'IM-0002',
    title: 'Apartamento 2 Quartos no Centro',
    type: 'Apartamento',
    transaction: 'comprar',
    price: 320000,
    city: 'Caratinga',
    neighborhood: 'Centro',
    bedrooms: 2,
    bathrooms: 1,
    parkingSpots: 1,
    area: 72,
    status: 'Disponível',
  },
];

let sentMessages = [];
globalThis.__MALU_TEST_SENDER__ = async ({ to, text }) => {
  const msgId = `evo_msg_${Date.now()}_${sentMessages.length + 1}`;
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

const HEADERS = { 'x-webhook-secret': 'test_secret_correcoes' };

function evoMsg(phone, text, id, fromMe = false, pushName = 'Cliente Teste') {
  return {
    method: 'POST',
    headers: HEADERS,
    query: {},
    body: {
      event: 'MESSAGES_UPSERT',
      instance: 'araujo-imoveis',
      data: {
        key: { id, fromMe, remoteJid: `${phone}@s.whatsapp.net` },
        pushName,
        message: { conversation: text },
      },
    },
  };
}

async function enableMalu() {
  const r = mockRes();
  await maluHandler(
    { method: 'POST', body: { action: 'save_config', config: { enabled: true } } },
    r
  );
}

const results = [];
async function test(label, fn) {
  resetMemoryStoreForTests();
  sentMessages = [];
  await enableMalu();
  try {
    await fn();
    results.push({ label, ok: true });
    console.log(`✅ PASS: ${label}`);
  } catch (err) {
    results.push({ label, ok: false, error: err.message });
    console.error(`❌ FAIL: ${label} -> ${err.message}`);
  }
}

// Cenários 1, 4 e 8: WhatsApp direto + entrada imediata em NOVO LEAD + continuidade mesmo após eco fromMe da Evolution + erros de digitação
await test('Cenários 1, 4 e 8: WhatsApp direto, Novo Lead imediato e continuidade após eco fromMe + typos', async () => {
  const phone = '5533900000101';

  // Turno 1: saudação inicial
  const r1 = mockRes();
  await webhookHandler(evoMsg(phone, 'ola', 'm1'), r1);
  assert.equal(r1.body.delivered, true);
  assert.equal(r1.body.kanbanUpdate.columnId, 'col_novo_lead');
  const firstReply = sentMessages[0].text;
  assert.match(firstReply, /Malu/);

  // Simula ECO fromMe: true da Evolution com ID diferente (race condition que antes pausava a Malu!)
  const rEcho = mockRes();
  await webhookHandler(evoMsg(phone, firstReply, 'm_echo_race', true), rEcho);
  assert.equal(rEcho.body.reason, 'bot_echo_text_prevented');

  // Turno 2: cliente continua com erro de digitação
  const r2 = mockRes();
  await webhookHandler(evoMsg(phone, 'quero aluga uma caza no esplanda', 'm2'), r2);
  assert.equal(r2.body.delivered, true, 'Malu DEVE continuar respondendo após o eco');
  assert.equal(r2.body.kanbanUpdate.pipelineId, 'pipe_aluguel');
  assert.match(sentMessages[1].text, /imoveis\/im-0001/i);

  // Turno 3: mensagem complementar
  const r3 = mockRes();
  await webhookHandler(evoMsg(phone, 'tem 3 quartos e garagem? ate 1800 por mes', 'm3'), r3);
  assert.equal(r3.body.delivered, true);
  assert.equal(sentMessages.length, 3);
});

// Cenários 2 e 3: Cliente chega pelo botão do imóvel no site + cliente chega pelo WhatsApp dizendo que viu no site sem código
await test('Cenários 2 e 3: Botão do site com Ref #IM-0002 e WhatsApp sem código pedindo referência', async () => {
  // 2A: Chega pelo botão do site
  const pSite = '5533900000102';
  const rSite = mockRes();
  await webhookHandler(
    evoMsg(
      pSite,
      'Olá Araújo Imóveis! Vi no site o imóvel tipo Apartamento (compra) — Apartamento 2 Quartos no Centro, no bairro Centro - Caratinga, valor R$ 320.000 [Ref: #IM-0002]. Link: https://www.araujoimoveiscaratinga.com.br/imoveis/prop_apto_2. Gostaria de mais informações!',
      'ms1'
    ),
    rSite
  );
  assert.equal(rSite.body.kanbanUpdate.pipelineId, 'pipe_novo_lead');
  assert.equal(rSite.body.kanbanUpdate.columnId, 'col_novo_lead');
  assert.match(sentMessages[0].text, /IM-0002/);
  assert.match(sentMessages[0].text, /Centro/);

  // 2B: Chega pelo WhatsApp dizendo que viu casa de aluguel no site sem código
  const pDirect = '5533900000103';
  const rAsk = mockRes();
  await webhookHandler(
    evoMsg(pDirect, 'Quero saber sobre uma casa de aluguel que vi no site.', 'md1'),
    rAsk
  );
  assert.match(sentMessages[1].text, /informar o código/i);
  assert.match(sentMessages[1].text, /link ou informar o bairro/i);

  // Cliente responde informando apenas o código "IM-0001"
  const rId = mockRes();
  await webhookHandler(evoMsg(pDirect, 'IM-0001', 'md2'), rId);
  assert.match(sentMessages[2].text, /Localizei aqui/i);
  assert.match(sentMessages[2].text, /Esplanada/i);
});

// Cenários 5, 6 e 7: Direcionamento para pipelines, evolução progressiva sem regredir e sem duplicar cliente/oportunidade
await test('Cenários 5, 6 e 7: Pipelines, evolução progressiva sem regressão e sem duplicidade', async () => {
  const phone = '5533900000104';

  // 1. Contato inicial -> NOVO_LEAD
  const r1 = mockRes();
  await webhookHandler(evoMsg(phone, 'Oi, bom dia', 'e1'), r1);
  let store = await loadMaluStore();
  assert.equal(store.conversations[phone].stageKey, 'NOVO_LEAD');

  // 2. Identifica intenção -> EM_QUALIFICACAO no pipeline Compra
  const r2 = mockRes();
  await webhookHandler(evoMsg(phone, 'Quero comprar um apartamento', 'e2'), r2);
  store = await loadMaluStore();
  assert.equal(store.conversations[phone].pipelineId, 'pipe_compra');
  assert.equal(store.conversations[phone].stageKey, 'EM_QUALIFICACAO');

  // 3. Qualifica -> QUALIFICADO
  const r3 = mockRes();
  await webhookHandler(evoMsg(phone, 'No Centro, até 350 mil, por financiamento, prazo 60 dias', 'e3'), r3);
  store = await loadMaluStore();
  assert.equal(store.conversations[phone].stageKey, 'QUALIFICADO');

  // 4. Nova mensagem genérica NÃO regride para NOVO_LEAD e NÃO duplica oportunidade
  const r4 = mockRes();
  await webhookHandler(evoMsg(phone, 'ok obrigado', 'e4'), r4);
  store = await loadMaluStore();
  assert.equal(store.conversations[phone].stageKey, 'QUALIFICADO', 'Não deve regredir para Novo Lead');
  assert.equal(
    store.conversations[phone].demands.filter((d) => d.type === 'compra').length,
    1,
    'Não deve duplicar oportunidade para a mesma demanda'
  );
});

const failed = results.filter((r) => !r.ok);
console.log(`\nResumo validação: ${results.length - failed.length}/${results.length} blocos passaram.`);
if (failed.length > 0) process.exit(1);

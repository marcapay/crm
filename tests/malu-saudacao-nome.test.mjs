// Validação no Simulador + Webhook em memória:
// Nova saudação inicial da Malu (pedindo o nome), resposta personalizada com 4 opções,
// Aluguel / Compra / Avaliação / Investimento (sem criar pipeline nem presumir Compra),
// ausência de resposta, nome + intenção juntos, recusa de nome, contato do site, venda,
// pedido de corretor e retorno de cliente antigo (sem pedir nome de novo).
// Zero WhatsApp real.
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';
process.env.EVO_WEBHOOK_SECRET = 'test_secret_saudacao_nome';

import maluHandler from '../api/malu.js';
import webhookHandler from '../api/evolution-webhook.js';
import { resetMemoryStoreForTests, loadMaluStore } from '../api/_malu/store.js';
import { resolveFirstContactGreeting } from '../api/_malu/engine.js';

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

let sentPayloads = [];
globalThis.__MALU_TEST_SENDER__ = async (payload) => {
  const msgId = `mock_sn_${Date.now()}_${sentPayloads.length + 1}`;
  sentPayloads.push({ ...payload, messageId: msgId });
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

const HEADERS = { 'x-webhook-secret': 'test_secret_saudacao_nome' };
function evoMsg(phone, text, id, pushName = 'Cliente') {
  return {
    method: 'POST',
    headers: HEADERS,
    query: {},
    body: {
      event: 'MESSAGES_UPSERT',
      instance: 'araujo-imoveis',
      data: {
        key: { id, fromMe: false, remoteJid: `${phone}@s.whatsapp.net` },
        pushName,
        message: { conversation: text },
      },
    },
  };
}

async function sim(phone, text, { reset = false } = {}) {
  const res = mockRes();
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'simulate',
        simPhone: phone,
        simName: 'Cliente Simulador',
        text,
        reset,
      },
    },
    res
  );
  assert.equal(res.statusCode, 200);
  return res.body;
}

async function setup() {
  resetMemoryStoreForTests();
  sentPayloads = [];
  await maluHandler(
    { method: 'POST', body: { action: 'save_config', config: { enabled: true } } },
    mockRes()
  );
}

async function run() {
  // 1. Saudação conforme saudação do cliente ou horário de Caratinga
  assert.equal(resolveFirstContactGreeting('Bom dia', new Date('2026-12-05T22:00:00Z')), 'Bom dia!');
  assert.equal(resolveFirstContactGreeting('Boa tarde', new Date('2026-12-05T12:00:00Z')), 'Boa tarde!');
  assert.equal(resolveFirstContactGreeting('Boa noite', new Date('2026-12-05T12:00:00Z')), 'Boa noite!');
  assert.equal(resolveFirstContactGreeting('Olá', new Date('2026-12-05T12:00:00Z')), 'Bom dia!');   // 09h Caratinga
  assert.equal(resolveFirstContactGreeting('Oi', new Date('2026-12-05T18:00:00Z')), 'Boa tarde!');  // 15h Caratinga
  assert.equal(resolveFirstContactGreeting('Olá', new Date('2026-12-05T23:00:00Z')), 'Boa noite!'); // 20h Caratinga
  console.log('✅ PASS 1: Saudação respeita Bom dia/Boa tarde/Boa noite do cliente ou horário de Caratinga');

  // 2. Simulador — Fluxo completo com nome ("Antônio") + as 4 opções (Aluguel, Compra, Avaliação, Investimento)
  await setup();
  // 2A. Aluguel
  const s1 = await sim('5533900009001', 'Bom dia', { reset: true });
  assert.equal(s1.replyText, 'Bom dia! Meu nome é Malu. Qual é o seu nome, por favor?');
  const s2 = await sim('5533900009001', 'Antônio');
  assert.equal(
    s2.replyText,
    'Ei, Antônio! Tudo bem? Como posso te ajudar hoje? Você quer alugar ou comprar um imóvel, falar sobre uma avaliação ou está procurando uma oportunidade de investimento?'
  );
  const s3 = await sim('5533900009001', 'Quero alugar um apartamento');
  assert.equal(s3.kanbanUpdate.pipelineId, 'pipe_aluguel');

  // 2B. Compra
  await sim('5533900009002', 'Boa tarde', { reset: true });
  const cName = await sim('5533900009002', 'Meu nome é Maria');
  assert.match(cName.replyText, /^Ei, Maria! Tudo bem\?/);
  const cIntent = await sim('5533900009002', 'Quero comprar uma casa');
  assert.equal(cIntent.kanbanUpdate.pipelineId, 'pipe_compra');

  // 2C. Avaliação
  await sim('5533900009003', 'Boa noite', { reset: true });
  await sim('5533900009003', 'Carlos');
  const aIntent = await sim('5533900009003', 'Preciso falar sobre uma avaliação de imóvel');
  assert.equal(aIntent.kanbanUpdate.pipelineId, 'pipe_avaliacao');

  // 2D. Investimento — NÃO cria pipeline novo e NÃO presume Compra!
  await sim('5533900009004', 'Bom dia', { reset: true });
  await sim('5533900009004', 'Fernanda');
  const invIntent = await sim('5533900009004', 'Estou procurando uma oportunidade de investimento');
  assert.equal(invIntent.kanbanUpdate.pipelineId, 'pipe_novo_lead', 'Investimento NÃO presume Compra nem cria pipeline novo');
  assert.equal(invIntent.kanbanUpdate.columnId, 'col_em_qualificacao', 'Investimento esclarece objetivo em Em Qualificação');
  assert.match(invIntent.replyText, /investimento/i);
  assert.match(invIntent.replyText, /renda de aluguel|revenda|valoriza/i);
  console.log('✅ PASS 2: Simulador validou nome personalizado e as 4 opções (Aluguel, Compra, Avaliação e Investimento sem presumir Compra)');

  // 3. Webhook — Ausência de resposta mantém card em Novos Leads; nome salva no mesmo contato e avança p/ Em Qualificação; intenção roteia o MESMO card sem duplicar
  await setup();
  const pWh = '5533900009101';
  await webhookHandler(evoMsg(pWh, 'Bom dia', 'sn_1'), mockRes());
  let store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 1);
  const cardId = store.kanbanCards[0].id;
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_novo_lead');
  assert.equal(store.kanbanCards[0].column, 'col_novo_lead', 'Ausência de resposta mantém o card em Novos Leads');
  assert.equal(sentPayloads[sentPayloads.length - 1].text, 'Bom dia! Meu nome é Malu. Qual é o seu nome, por favor?');

  await webhookHandler(evoMsg(pWh, 'Antônio', 'sn_2'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.conversations[pWh].name, 'Antônio', 'Nome salvo no mesmo contato');
  assert.equal(store.kanbanCards.length, 1, 'Sem card duplicado');
  assert.equal(store.kanbanCards[0].id, cardId);
  assert.equal(store.kanbanCards[0].column, 'col_em_qualificacao', 'Após informar nome, avança mesmo card para Em Qualificação');

  await webhookHandler(evoMsg(pWh, 'Quero alugar um apartamento no Centro', 'sn_3'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 1, 'Sem card duplicado ao encaminhar');
  assert.equal(store.kanbanCards[0].id, cardId);
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_aluguel');
  console.log('✅ PASS 3: Card em Novos Leads (silêncio mantém ali) -> nome salvo no contato -> Em Qualificação -> destino sem duplicar');

  // 4. Nome e intenção juntos + recusa em dizer o nome
  await setup();
  const resBoth = await sim('5533900009201', 'Bom dia, sou o Antônio e quero alugar um apartamento no Esplanada', { reset: true });
  store = await loadMaluStore();
  assert.equal(store.conversations['5533900009201'].name, 'Antônio');
  assert.doesNotMatch(resBoth.replyText, /Qual é o seu nome/i, 'Não repete pergunta do nome quando já veio junto');
  assert.doesNotMatch(resBoth.replyText, /oportunidade de investimento/i, 'Não repete menu quando já veio intenção');

  await sim('5533900009202', 'Bom dia', { reset: true });
  const resDecline = await sim('5533900009202', 'Prefiro não informar');
  assert.doesNotMatch(resDecline.replyText, /Qual é o seu nome/i, 'Não repete pergunta do nome quando cliente prefere não informar');
  assert.match(resDecline.replyText, /Como posso te ajudar hoje\?/i);
  console.log('✅ PASS 4: Nome + intenção juntos e recusa de nome seguem sem repetir pergunta nem menu');

  // 5. Contato do site, Venda e Pedido de corretor preservados + Retorno de cliente antigo sem pedir nome de novo
  await setup();
  const resSite = await sim(
    '5533900009301',
    'Olá Araújo Imóveis! Vi no site o imóvel tipo Apartamento (aluguel) [Ref: #IM-0005]. Gostaria de mais informações!',
    { reset: true }
  );
  assert.match(resSite.replyText, /IM-0005/);
  assert.doesNotMatch(resSite.replyText, /Qual é o seu nome/i, 'Contato do site preserva referência e intenção');

  const resVenda = await sim('5533900009302', 'Quero vender meu apartamento no Centro', { reset: true });
  assert.equal(resVenda.kanbanUpdate.pipelineId, 'pipe_venda');
  assert.match(resVenda.replyText, /venda/i);

  const resCorretor = await sim('5533900009303', 'Quero falar com um corretor', { reset: true });
  assert.match(resCorretor.replyText, /Posso te ajudar a adiantar tudo por aqui/i);

  // Retorno de cliente antigo: pergunta retomada e NÃO pede o nome de novo
  await sim('5533900009304', 'Quero alugar um apartamento no Esplanada', { reset: true });
  const resReturn = await sim('5533900009304', 'Bom dia');
  assert.equal(resReturn.replyText, 'Bom dia! Você deseja continuar o mesmo atendimento ou falar de outro assunto?');
  assert.doesNotMatch(resReturn.replyText, /Qual é o seu nome/i, 'Cliente antigo não tem o nome pedido novamente');
  console.log('✅ PASS 5: Site, Venda, Pedido de corretor e Retorno de cliente antigo (sem pedir nome de novo) preservados');

  console.log('\n✅ TODOS OS 5 BLOCOS DA NOVA SAUDAÇÃO DA MALU PASSARAM!');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  console.error(err.stack);
  process.exit(1);
});

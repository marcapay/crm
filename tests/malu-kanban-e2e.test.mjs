// Testes E2E — Entrada, Persistência no Backend e Roteamento da Malu no Kanban (100% dados fictícios, sem WhatsApp real)
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';
process.env.EVO_WEBHOOK_SECRET = 'test_secret_kanban_e2e';

import webhookHandler from '../api/evolution-webhook.js';
import maluHandler from '../api/malu.js';
import { resetMemoryStoreForTests, loadMaluStore } from '../api/_malu/store.js';

let sentMessages = [];
globalThis.__MALU_TEST_SENDER__ = async (payload) => {
  const msgId = `mock_wa_${Date.now()}_${sentMessages.length + 1}`;
  sentMessages.push({ ...payload, messageId: msgId });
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

const HEADERS = { 'x-webhook-secret': 'test_secret_kanban_e2e' };
function evoMsg(phone, text, id, pushName = 'Lead Fictício') {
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

async function setup() {
  resetMemoryStoreForTests();
  sentMessages = [];
  await maluHandler(
    { method: 'POST', body: { action: 'save_config', config: { enabled: true } } },
    mockRes()
  );
}

async function run() {
  // Cenário 1: "Olá" gera 1 único card em "Novos Leads" (entrada geral) e intenção esclarecida depois move o MESMO card
  await setup();
  const p1 = '5533900000401';
  await webhookHandler(evoMsg(p1, 'Olá', 'kb1', 'João Teste'), mockRes());
  let store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 1);
  const initialCardId = store.kanbanCards[0].id;
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_novo_lead');
  assert.equal(store.kanbanCards[0].column, 'col_novo_lead');
  assert.equal(store.kanbanCards[0].stageKey, 'NOVO_LEAD');

  // Intenção esclarecida depois -> move o MESMO card para Compra
  await webhookHandler(evoMsg(p1, 'quero comprar uma casa no Centro', 'kb2', 'João Teste'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 1, 'Deve manter um único card');
  assert.equal(store.kanbanCards[0].id, initialCardId, 'Deve ser o MESMO card');
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_compra');
  assert.equal(store.kanbanCards[0].column, 'col_compra_qualificacao');
  assert.equal(store.kanbanCards[0].stageKey, 'EM_QUALIFICACAO');
  console.log('✅ PASS: 1. "Olá" entra em Novos Leads e intenção esclarecida move o MESMO card sem duplicar');

  // Cenário 2: Compra — 1ª msg entra em Novos Leads, 2ª msg encaminha o mesmo card para Compra e só vira Qualificado com todos os critérios
  await setup();
  const p2 = '5533900000402';
  await webhookHandler(evoMsg(p2, 'quero comprar', 'kb3', 'Maria Compra'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_novo_lead');
  assert.equal(store.kanbanCards[0].column, 'col_novo_lead');

  await webhookHandler(evoMsg(p2, 'apartamento no Centro até 400 mil', 'kb4', 'Maria Compra'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_compra');
  assert.equal(store.kanbanCards[0].column, 'col_compra_qualificacao', 'Sem pagamento e prazo não deve marcar como qualificado');
  assert.equal(store.kanbanCards[0].stageKey, 'EM_QUALIFICACAO');

  await webhookHandler(evoMsg(p2, 'por financiamento, prazo 60 dias', 'kb5', 'Maria Compra'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards[0].column, 'col_compra_oportunidade');
  assert.equal(store.kanbanCards[0].stageKey, 'QUALIFICADO');
  console.log('✅ PASS: 2. Compra entra em Novos Leads, encaminha ao pipeline Compra e qualifica progressivamente sem marcar visita');

  // Cenário 3: Venda -> 1ª msg em Novos Leads, 2ª msg vai para Venda (Captação)
  await setup();
  const p3 = '5533900000403';
  await webhookHandler(evoMsg(p3, 'quero vender meu imóvel', 'kb6', 'Pedro Venda'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_novo_lead');
  assert.equal(store.kanbanCards[0].column, 'col_novo_lead');
  await webhookHandler(evoMsg(p3, 'é uma casa no Centro', 'kb6b', 'Pedro Venda'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_venda');
  assert.equal(store.kanbanCards[0].column, 'col_venda_qualificacao');
  console.log('✅ PASS: 3. "quero vender meu imóvel" entra em Novos Leads e avança para Venda (Captação)');

  // Cenário 4: Aluguel para morar (inquilino) vs Colocar imóvel para alugar (proprietário)
  await setup();
  const p4 = '5533900000404';
  const p5 = '5533900000405';
  await webhookHandler(evoMsg(p4, 'quero alugar para morar', 'kb7', 'Ana Inquilina'), mockRes());
  await webhookHandler(evoMsg(p4, 'casa de 2 quartos', 'kb7b', 'Ana Inquilina'), mockRes());
  await webhookHandler(evoMsg(p5, 'quero colocar meu imóvel para alugar', 'kb8', 'Carlos Proprietário'), mockRes());
  await webhookHandler(evoMsg(p5, 'apartamento no Centro', 'kb8b', 'Carlos Proprietário'), mockRes());
  store = await loadMaluStore();
  const cardInq = store.kanbanCards.find((c) => c.maluPhone === p4);
  const cardProp = store.kanbanCards.find((c) => c.maluPhone === p5);
  assert.equal(cardInq.pipelineId, 'pipe_aluguel');
  assert.equal(cardInq.column, 'col_aluguel_qualificacao');
  assert.equal(cardProp.pipelineId, 'pipe_aluguel');
  assert.equal(cardProp.column, 'col_aluguel_proprietario', 'Proprietário deve ir para Captação (Proprietário), não inquilino nem venda');
  console.log('✅ PASS: 4. Aluguel inquilino vs proprietário separados corretamente');

  // Cenário 5: Pedido só de endereço ou retirada de chaves NÃO cria card comercial fictício
  await setup();
  const p6 = '5533900000406';
  await webhookHandler(evoMsg(p6, 'Onde pego as chaves?', 'kb9', 'Visitante Chave'), mockRes());
  await webhookHandler(evoMsg('5533900000407', 'Qual o endereço?', 'kb10', 'Visitante Endereço'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 0, 'Pedidos só de chave/endereço não devem criar oportunidade comercial');
  console.log('✅ PASS: 5. Pedidos só de chave/endereço não criam card comercial fictício');

  // Cenário 6: Evento repetido não duplica card + persistência após recarregar + respeito a movimentação manual
  await setup();
  const p7 = '5533900000408';
  await webhookHandler(evoMsg(p7, 'Olá', 'kb_dup_1', 'Lucas Reload'), mockRes());
  await webhookHandler(evoMsg(p7, 'Olá', 'kb_dup_1', 'Lucas Reload'), mockRes()); // evento repetido
  const getKanbanRes = mockRes();
  await maluHandler({ method: 'GET', query: { action: 'kanban' } }, getKanbanRes);
  assert.equal(getKanbanRes.body.kanbanCards.length, 1, 'Evento repetido não duplica e card persiste no endpoint /api/malu?action=kanban');

  // Movimentação manual pelo corretor não é desfeita pela Malu
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'manual_move_card',
        cardId: getKanbanRes.body.kanbanCards[0].id,
        phone: p7,
        targetColumn: 'col_em_negociacao',
        pipelineId: 'pipe_negociacao',
        pipelineName: 'Negociação / Fechamento',
      },
    },
    mockRes()
  );
  await webhookHandler(evoMsg(p7, 'quero alugar casa no Centro', 'kb_after_manual', 'Lucas Reload'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards[0].column, 'col_em_negociacao', 'Alteração manual do corretor preservada');
  console.log('✅ PASS: 6. Evento repetido não duplica, card persiste no backend após recarregar e alteração manual é preservada');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  process.exit(1);
});

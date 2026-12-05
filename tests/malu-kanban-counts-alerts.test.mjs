// Validação Unificada — Kanban da Malu:
// 1. Novos Leads (silêncio inicial fica ali) -> Em Qualificação -> Pipeline certo (inquilino vs proprietário)
// 2. Aguardando lead (3ª coluna existente, 24h configurável, servidor c/ CRM fechado, sem WhatsApp, retorno volta a Em Qualificação)
// 3. Lead já qualificado que volta: mesma etapa, alerta interno com link direto só p/ responsável
// 4. Contagens distintas no menu Pipelines + filtros + sem (0) em loading/erro + sem duplicidade
// 100% dados fictícios em memória — zero WhatsApp real, zero produção.
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';
process.env.EVO_WEBHOOK_SECRET = 'test_secret_unified_kanban';

import webhookHandler from '../api/evolution-webhook.js';
import maluHandler from '../api/malu.js';
import { resetMemoryStoreForTests, loadMaluStore, processWaitingLeadTimeouts } from '../api/_malu/store.js';
import {
  DEFAULT_CRM_PIPELINES,
  DEFAULT_CRM_COLUMNS,
  computePipelineCounts,
  formatPipelineOptionLabel,
  filterAlertsForUser,
  getCardAlertBadgeState,
} from '../src/utils/kanbanHelpers.js';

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

const HEADERS = { 'x-webhook-secret': 'test_secret_unified_kanban' };

function evoMsg(phone, text, id, pushName = 'Lead Teste', opts = {}) {
  return {
    method: 'POST',
    headers: HEADERS,
    query: {},
    body: {
      event: opts.event || 'MESSAGES_UPSERT',
      instance: opts.instance || 'araujo-imoveis',
      data: {
        key: { id, fromMe: Boolean(opts.fromMe), remoteJid: `${phone}@s.whatsapp.net` },
        pushName,
        message: { conversation: text },
      },
    },
  };
}

async function setup(extraConfig = {}) {
  resetMemoryStoreForTests();
  sentMessages = [];
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'save_config',
        config: {
          enabled: true,
          specialistNotifyPhone: '5533999998888',
          pipelineResponsibles: {},
          waitingLeadTimeoutHours: 24,
          ...extraConfig,
        },
      },
    },
    mockRes()
  );
}

async function run() {
  // =========================================================================
  // 1. ENTRADA EM "NOVOS LEADS" + SILÊNCIO INICIAL MANTÉM ALI (MESMO COM "QUERO ALUGAR")
  // =========================================================================
  await setup();
  const pSilencio = '5533900001001';
  await webhookHandler(evoMsg(pSilencio, 'Quero alugar um apartamento', 'u_alug_1', 'Carla Silêncio'), mockRes());
  let store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 1, 'Deve gravar 1 único card na primeira mensagem');
  const cardSilencio = store.kanbanCards[0];
  assert.equal(cardSilencio.pipelineId, 'pipe_novo_lead', '1ª mensagem fica em Novo Lead / Qualificação');
  assert.equal(cardSilencio.column, 'col_novo_lead', '1ª mensagem fica em Novos Leads mesmo mencionando aluguel');

  // Mesmo após 30h sem resposta à 1ª mensagem da Malu, quem nunca respondeu continua em "Novos Leads"
  const after30h = Date.now() + 30 * 3600 * 1000;
  const movedFromNovos = processWaitingLeadTimeouts(store, { nowMs: after30h });
  assert.equal(movedFromNovos.length, 0, 'Quem nunca respondeu à 1ª mensagem NÃO vai para Aguardando lead');
  assert.equal(store.kanbanCards[0].column, 'col_novo_lead', 'Continua em Novos Leads');

  // Cliente continua a conversa -> passa por Em Qualificação e encaminha o MESMO card para Aluguel
  await webhookHandler(evoMsg(pSilencio, 'no bairro Centro, até 1200 reais', 'u_alug_2', 'Carla Silêncio'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 1, 'Sem duplicidade');
  assert.equal(store.kanbanCards[0].id, cardSilencio.id, 'Mesmo card');
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_aluguel', 'Encaminhado para Aluguel após resposta');
  assert.equal(store.kanbanCards[0].stageHistory.some((h) => h.column === 'col_novo_lead'), true);
  assert.equal(store.kanbanCards[0].stageHistory.some((h) => h.column === 'col_em_qualificacao'), true);
  assert.equal(store.kanbanCards[0].stageHistory.some((h) => h.pipelineId === 'pipe_aluguel'), true);

  // Diferenciar proprietário colocando imóvel para alugar
  const pProp = '5533900001002';
  await webhookHandler(evoMsg(pProp, 'Olá, quero colocar meu imóvel para alugar', 'u_prop_1', 'Carlos Prop'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.find((c) => c.maluPhone === pProp).column, 'col_novo_lead', '1ª msg proprietário entra em Novos Leads');
  await webhookHandler(evoMsg(pProp, 'é uma casa de 3 quartos no Centro', 'u_prop_2', 'Carlos Prop'), mockRes());
  store = await loadMaluStore();
  const cardProp = store.kanbanCards.find((c) => c.maluPhone === pProp);
  assert.equal(cardProp.pipelineId, 'pipe_aluguel');
  assert.equal(cardProp.column, 'col_aluguel_proprietario', 'Proprietário vai para Captação (Proprietário)');

  // Pedido só de endereço / chaves NÃO cria card comercial
  await webhookHandler(evoMsg('5533900001099', 'Qual o endereço do escritório?', 'u_end_1', 'Visitante'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 2, 'Pedido só de endereço não cria card comercial');
  console.log('✅ PASS 1: Entrada em Novos Leads, silêncio inicial mantém ali, resposta encaminha mesmo card (inquilino vs proprietário) e não comerciais preservados');

  // =========================================================================
  // 2. RESPOSTA -> EM QUALIFICAÇÃO -> SILÊNCIO 24H -> AGUARDANDO LEAD -> RETORNO VOLTA A EM QUALIFICAÇÃO
  // =========================================================================
  await setup({ waitingLeadTimeoutHours: 24 });
  const pWait = '5533900002001';
  await webhookHandler(evoMsg(pWait, 'Olá', 'w_1', 'João Espera'), mockRes());
  store = await loadMaluStore();
  const cardWaitId = store.kanbanCards[0].id;
  assert.equal(store.kanbanCards[0].column, 'col_novo_lead', '1ª mensagem em Novos Leads');

  // Cliente responde sem definir ainda a intenção -> avança para "Em Qualificação"
  await webhookHandler(evoMsg(pWait, 'tudo bem, estou pesquisando opções', 'w_2', 'João Espera'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards[0].id, cardWaitId);
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_novo_lead');
  assert.equal(store.kanbanCards[0].column, 'col_em_qualificacao', 'Resposta leva para Em Qualificação');

  // Antes de 24h não move
  const sentBeforeTimeout = sentMessages.length;
  const checkEarly = mockRes();
  await maluHandler(
    { method: 'GET', query: { action: 'check_waiting_leads', nowMs: String(Date.now() + 12 * 3600 * 1000) } },
    checkEarly
  );
  assert.equal(checkEarly.body.movedCount, 0, 'Antes de 24h não move para Aguardando lead');

  // Após 24h sem resposta no servidor (CRM fechado) -> move para "Aguardando lead" (col_qualificado) SEM enviar WhatsApp
  const checkAfter24h = mockRes();
  await maluHandler(
    { method: 'GET', query: { action: 'check_waiting_leads', nowMs: String(Date.now() + 25 * 3600 * 1000) } },
    checkAfter24h
  );
  assert.equal(checkAfter24h.body.movedCount, 1, 'Após 24h em Em Qualificação sem resposta move para Aguardando lead');
  store = await loadMaluStore();
  assert.equal(store.kanbanCards[0].id, cardWaitId, 'Mesmo card');
  assert.equal(store.kanbanCards[0].column, 'col_qualificado', '3ª coluna existente (Aguardando lead)');
  assert.equal(store.kanbanCards[0].columnName, 'Aguardando lead');
  assert.equal(sentMessages.length, sentBeforeTimeout, 'Mudança de coluna NÃO envia WhatsApp');

  // Quando o cliente em "Aguardando lead" volta a responder (ainda sem definir pipeline) -> retoma o MESMO card em "Em Qualificação"
  await webhookHandler(evoMsg(pWait, 'Desculpa a demora, voltei agora!', 'w_3', 'João Espera'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 1);
  assert.equal(store.kanbanCards[0].id, cardWaitId);
  assert.equal(store.kanbanCards[0].column, 'col_em_qualificacao', 'Retorno de Aguardando lead volta para Em Qualificação');
  assert.ok(store.kanbanCards[0].stageHistory.length >= 4, 'Histórico preservado intacto');

  // Quando finalmente define intenção -> encaminha o MESMO card para Compra
  await webhookHandler(evoMsg(pWait, 'quero comprar uma casa no Centro', 'w_4', 'João Espera'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.length, 1);
  assert.equal(store.kanbanCards[0].id, cardWaitId);
  assert.equal(store.kanbanCards[0].pipelineId, 'pipe_compra');

  // Teste extra: atendente humano iniciando tratativa em "Novos Leads" move o MESMO card para "Em Qualificação"
  const pHuman = '5533900002002';
  await webhookHandler(evoMsg(pHuman, 'Oi', 'h_1', 'Paula Humana'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.find((c) => c.maluPhone === pHuman).column, 'col_novo_lead');
  await webhookHandler(evoMsg(pHuman, 'Oi Paula, aqui é o Marcelo, como posso ajudar?', 'h_2', 'Marcelo', { fromMe: true }), mockRes());
  store = await loadMaluStore();
  assert.equal(store.kanbanCards.find((c) => c.maluPhone === pHuman).column, 'col_em_qualificacao', 'Tratativa humana move de Novos Leads para Em Qualificação');
  console.log('✅ PASS 2: Em Qualificação -> 24h sem resposta -> Aguardando lead (sem WhatsApp) -> retorno volta a Em Qualificação + tratativa humana');

  // =========================================================================
  // 3. LEAD JÁ QUALIFICADO QUE VOLTA: MESMA ETAPA + ALERTA COM LINK DIRETO SÓ P/ RESPONSÁVEL
  // =========================================================================
  await setup();
  const pQual = '5533900003001';
  await webhookHandler(evoMsg(pQual, 'quero comprar', 'q_1', 'Fernanda Qualificada'), mockRes());
  await webhookHandler(evoMsg(pQual, 'apartamento no Centro até 400 mil', 'q_2', 'Fernanda Qualificada'), mockRes());
  await webhookHandler(evoMsg(pQual, 'por financiamento, prazo 60 dias', 'q_3', 'Fernanda Qualificada'), mockRes());
  store = await loadMaluStore();
  const qualCard = store.kanbanCards.find((c) => c.maluPhone === pQual);
  assert.equal(qualCard.pipelineId, 'pipe_compra');
  assert.equal(qualCard.column, 'col_compra_oportunidade');
  assert.equal(qualCard.stageKey, 'QUALIFICADO');

  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'assign_card_responsible',
        cardId: qualCard.id,
        phone: pQual,
        assignedBroker: 'Marcelo Marques',
        assignedUserId: 'usr_marcelo',
        assignedUserEmail: 'marcelo@araujoimoveis.com.br',
      },
    },
    mockRes()
  );

  const sentBeforeReturn = sentMessages.length;
  await webhookHandler(evoMsg(pQual, 'Oi, ainda está disponível?', 'q_ret_1', 'Fernanda Qualificada'), mockRes());
  store = await loadMaluStore();

  const cardAfter = store.kanbanCards.find((c) => c.maluPhone === pQual);
  assert.equal(store.kanbanCards.filter((c) => c.maluPhone === pQual).length, 1);
  assert.equal(cardAfter.pipelineId, 'pipe_compra');
  assert.equal(cardAfter.column, 'col_compra_oportunidade', 'Mantém etapa atual');
  assert.equal(cardAfter.assignedBroker, 'Marcelo Marques', 'Mantém responsável');
  assert.equal(cardAfter.hasNewMessage, true, 'Destaca Nova mensagem no card');

  // Não envia alerta via WhatsApp para specialistNotifyPhone
  const specialistWa = sentMessages.slice(sentBeforeReturn).filter((m) => String(m.to || '').includes('5533999998888'));
  assert.equal(specialistWa.length, 0, 'Não envia alerta por WhatsApp');

  const marceloUser = { id: 'usr_marcelo', name: 'Marcelo Marques', email: 'marcelo@araujoimoveis.com.br', role: 'Administrador' };
  const outroUser = { id: 'usr_joao', name: 'João Corretor', email: 'joao@araujoimoveis.com.br', role: 'Colaborador' };

  const convRes = mockRes();
  await maluHandler({ method: 'GET', query: { action: 'conversations' } }, convRes);
  const alerts = convRes.body.returnAlerts;
  assert.equal(alerts.length, 1);
  assert.ok(
    alerts[0].conversationUrl.includes('module=conversas') && alerts[0].conversationUrl.includes(pQual),
    'Alerta contém link direto que abre exatamente aquela conversa no CRM'
  );
  assert.equal(filterAlertsForUser(alerts, marceloUser).length, 1, 'Responsável vê o alerta');
  assert.equal(filterAlertsForUser(alerts, outroUser).length, 0, 'Outro usuário não recebe');
  assert.equal(getCardAlertBadgeState(cardAfter, alerts, marceloUser).showNewMessage, true);
  assert.equal(getCardAlertBadgeState(cardAfter, alerts, outroUser).showNewMessage, false);

  // Evento duplicado, mensagem de saída (fromMe) e confirmação de leitura (MESSAGES_UPDATE) NÃO geram nem incrementam alerta
  await webhookHandler(evoMsg(pQual, 'Oi, ainda está disponível?', 'q_ret_1', 'Fernanda Qualificada'), mockRes());
  await webhookHandler(evoMsg(pQual, 'Já vou verificar!', 'q_out_1', 'Marcelo', { fromMe: true }), mockRes());
  await webhookHandler(evoMsg(pQual, '', 'q_ack_1', 'Fernanda', { event: 'MESSAGES_UPDATE' }), mockRes());
  store = await loadMaluStore();
  assert.equal(store.returnAlerts.length, 1);
  assert.equal(store.returnAlerts[0].unreadCount, 1);

  // Nova mensagem real agrupa no mesmo alerta pendente
  await webhookHandler(evoMsg(pQual, 'Pode me responder hoje?', 'q_ret_2', 'Fernanda Qualificada'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.returnAlerts.length, 1, 'Agrupa num único alerta pendente');
  assert.equal(store.returnAlerts[0].unreadCount, 2);

  // Marcar como lido limpa pendência
  await maluHandler(
    { method: 'POST', body: { action: 'mark_alert_read', alertId: store.returnAlerts[0].id, cardId: qualCard.id, phone: pQual } },
    mockRes()
  );
  store = await loadMaluStore();
  assert.equal(filterAlertsForUser(store.returnAlerts, marceloUser).length, 0);

  // Caso sem responsável no card e sem responsável no pipeline: não dispara para todos
  await setup({ pipelineResponsibles: {} });
  const pSem = '5533900004001';
  await webhookHandler(evoMsg(pSem, 'quero comprar', 'sr_1', 'Lucas SemResp'), mockRes());
  await webhookHandler(evoMsg(pSem, 'casa no Centro até 350 mil', 'sr_2', 'Lucas SemResp'), mockRes());
  await webhookHandler(evoMsg(pSem, 'financiamento, prazo 60 dias', 'sr_3', 'Lucas SemResp'), mockRes());
  await webhookHandler(evoMsg(pSem, 'Ainda está à venda?', 'sr_4', 'Lucas SemResp'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.returnAlerts[0].unassigned, true);
  assert.equal(filterAlertsForUser(store.returnAlerts, marceloUser).length, 0);
  assert.equal(filterAlertsForUser(store.returnAlerts, outroUser).length, 0);
  console.log('✅ PASS 3: Retorno de lead qualificado mantém etapa, gera alerta com link direto só p/ responsável, agrupa e ignora duplicados/fromMe/ack');

  // =========================================================================
  // 4. CONTAGENS NO MENU PIPELINES (ORIGEM/DESTINO, FILTROS, LOADING/ERRO)
  // =========================================================================
  const sampleCards = [
    { id: 'k1', clientId: 'c1', maluPhone: '5533900005001', instanceName: 'araujo-imoveis', pipelineId: 'pipe_aluguel', column: 'col_aluguel_qualificacao', priority: 'Alta' },
    { id: 'k2', clientId: 'c2', maluPhone: '5533900005002', instanceName: 'araujo-imoveis', pipelineId: 'pipe_novo_lead', column: 'col_novo_lead', priority: 'Baixa' },
  ];
  const counts = computePipelineCounts({
    pipelines: DEFAULT_CRM_PIPELINES,
    columns: DEFAULT_CRM_COLUMNS,
    cards: sampleCards,
    selectedInstanceFilter: 'araujo-imoveis',
    priorityFilter: 'Todos',
    syncState: 'ready',
  });
  assert.equal(formatPipelineOptionLabel('Aluguel', counts.byPipeline.pipe_aluguel, 'ready'), 'Aluguel (1)');
  assert.equal(formatPipelineOptionLabel('Compra', counts.byPipeline.pipe_compra, 'ready'), 'Compra (0)');
  assert.equal(formatPipelineOptionLabel('Novo Lead / Qualificação', counts.byPipeline.pipe_novo_lead, 'ready'), 'Novo Lead / Qualificação (1)');
  assert.equal(formatPipelineOptionLabel('Aluguel', null, 'loading'), 'Aluguel (...)');
  assert.equal(formatPipelineOptionLabel('Aluguel', null, 'error'), 'Aluguel');

  // Filtro de prioridade
  const countsAlta = computePipelineCounts({
    pipelines: DEFAULT_CRM_PIPELINES,
    columns: DEFAULT_CRM_COLUMNS,
    cards: sampleCards,
    selectedInstanceFilter: 'araujo-imoveis',
    priorityFilter: 'Alta',
    syncState: 'ready',
  });
  assert.equal(countsAlta.byPipeline.pipe_aluguel, 1);
  assert.equal(countsAlta.byPipeline.pipe_novo_lead, 0);

  // Mover k2 de Novos Leads -> Compra atualiza origem (1 -> 0) e destino (0 -> 1)
  const movedSample = sampleCards.map((c) => (c.id === 'k2' ? { ...c, pipelineId: 'pipe_compra', column: 'col_compra_qualificacao' } : c));
  const countsMoved = computePipelineCounts({
    pipelines: DEFAULT_CRM_PIPELINES,
    columns: DEFAULT_CRM_COLUMNS,
    cards: movedSample,
    syncState: 'ready',
  });
  assert.equal(countsMoved.byPipeline.pipe_novo_lead, 0);
  assert.equal(countsMoved.byPipeline.pipe_compra, 1);

  // Garante que a 3ª coluna de pipe_novo_lead usa o ID existente col_qualificado com nome "Aguardando lead" (sem duplicar)
  const pipeNovoCols = DEFAULT_CRM_COLUMNS.filter((c) => c.pipelineId === 'pipe_novo_lead');
  assert.equal(pipeNovoCols.length, 3, 'Não cria colunas duplicadas em Novo Lead / Qualificação');
  assert.equal(pipeNovoCols[2].id, 'col_qualificado');
  assert.equal(pipeNovoCols[2].name, 'Aguardando lead');
  console.log('✅ PASS 4: Contagens no menu Pipelines, filtros, sem (0) em loading/erro, atualização origem/destino e zero colunas duplicadas');

  console.log('\n✅ TODOS OS 4 BLOCOS DA VALIDAÇÃO UNIFICADA PASSARAM!');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  console.error(err.stack);
  process.exit(1);
});

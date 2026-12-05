// Validação: Anti-loop ("ainda não sei" / mudança), Pedido de Corretor (4º pedido + duplicado + falha),
// Retomada (minutos/horas/dias/meses, continuar vs outro assunto, sem disparar em diálogo ativo) e Reset reversível por contato.
// 100% dados fictícios em memória — zero WhatsApp real.
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';
process.env.EVO_WEBHOOK_SECRET = 'test_secret_loop_retomada';

import webhookHandler from '../api/evolution-webhook.js';
import maluHandler from '../api/malu.js';
import { resetMemoryStoreForTests, loadMaluStore } from '../api/_malu/store.js';

let sentPayloads = [];
let failSpecialistSend = false;
globalThis.__MALU_TEST_SENDER__ = async (payload) => {
  if (failSpecialistSend && String(payload.to || '').includes('5533999997777')) {
    return { ok: false, status: 503, error: 'Falha simulada Evolution' };
  }
  const msgId = `mock_lr_${Date.now()}_${sentPayloads.length + 1}`;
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

const HEADERS = { 'x-webhook-secret': 'test_secret_loop_retomada' };
function evoMsg(phone, text, id, pushName = 'Cliente Teste') {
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
  sentPayloads = [];
  failSpecialistSend = false;
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'save_config',
        config: {
          enabled: true,
          specialistNotifyPhone: '5533999997777',
          specialistNotifyName: 'Marcelo',
        },
      },
    },
    mockRes()
  );
}

async function run() {
  // =========================================================================
  // 1. REPRODUÇÃO DO LOOP DA MUDANÇA + "AINDA NÃO SEI" + PEDIDO DE CORRETOR
  // =========================================================================
  await setup();
  const pLoop = '5533900006001';
  // Cliente informa aluguel com tipo, bairro e faixa (faltando quartos, garagem e mudança)
  await webhookHandler(evoMsg(pLoop, 'Quero alugar um apartamento no Centro até 1200 reais', 'lp_1'), mockRes());

  // 1º pedido de corretor -> pergunta útil #1 (quartos)
  await webhookHandler(evoMsg(pLoop, 'Quero falar com um corretor', 'lp_2'), mockRes());
  const reply1 = sentPayloads[sentPayloads.length - 1].text;
  assert.doesNotMatch(reply1, /wa\.me\/message/i, '1º pedido não deve mandar link ainda');

  // Cliente responde "ainda não sei" -> NÃO repete a pergunta anterior, faz pergunta diferente (garagem)
  await webhookHandler(evoMsg(pLoop, 'ainda não sei', 'lp_3'), mockRes());
  const reply2 = sentPayloads[sentPayloads.length - 1].text;
  assert.notEqual(reply2, reply1, 'Não deve repetir a mesma pergunta após "ainda não sei"');

  // Cliente responde "não defini ainda" -> pergunta diferente (mudança)
  await webhookHandler(evoMsg(pLoop, 'não defini ainda', 'lp_4'), mockRes());
  const reply3 = sentPayloads[sentPayloads.length - 1].text;
  assert.match(reply3, /mudan/i, 'Pergunta sobre mudança feita pela primeira vez');

  // Cliente responde "ainda não sei dizer" para a pergunta da mudança -> NUNCA repete a pergunta da mudança!
  await webhookHandler(evoMsg(pLoop, 'ainda não sei dizer', 'lp_5'), mockRes());
  const reply4 = sentPayloads[sentPayloads.length - 1].text;
  assert.doesNotMatch(reply4, /mudan/i, 'Pergunta da mudança NÃO pode se repetir!');
  assert.match(reply4, /https:\/\/wa\.me\/message\/I5HDZX465FLSG1/, 'Sem mais perguntas úteis, direciona ao destino comercial do Marcelo');
  assert.doesNotMatch(reply4, /já encaminhei/i, 'Não afirma que encaminhou quando apenas enviou o link');
  console.log('✅ PASS 1: Pergunta da mudança nunca se repete após "ainda não sei" e direciona ao Marcelo quando esgotam perguntas úteis');

  // =========================================================================
  // 2. 4º PEDIDO DISTINTO DE CORRETOR + DEDUPLICAÇÃO DE EVENTO REPETIDO
  // =========================================================================
  await setup();
  const p4 = '5533900006002';
  await webhookHandler(evoMsg(p4, 'Quero atendimento humano', 'h4_1'), mockRes());
  // Reenvio do mesmo webhook (messageId duplicado) -> NÃO conta duas vezes
  await webhookHandler(evoMsg(p4, 'Quero atendimento humano', 'h4_1'), mockRes());
  let store = await loadMaluStore();
  assert.equal(store.conversations[p4].humanRequestCount, 1, 'Evento duplicado não incrementa contagem');

  await webhookHandler(evoMsg(p4, 'Quero falar com um corretor', 'h4_2'), mockRes());
  await webhookHandler(evoMsg(p4, 'Preciso de um corretor', 'h4_3'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.conversations[p4].humanRequestCount, 3);
  assert.doesNotMatch(sentPayloads[sentPayloads.length - 1].text, /wa\.me\/message/i, 'Até o 3º pedido sem link');

  // 4º pedido distinto -> link do Marcelo sem mais perguntas
  await webhookHandler(evoMsg(p4, 'Chama um corretor por favor', 'h4_4'), mockRes());
  const reply4th = sentPayloads[sentPayloads.length - 1].text;
  assert.match(reply4th, /Marcelo Marques/);
  assert.match(reply4th, /https:\/\/wa\.me\/message\/I5HDZX465FLSG1/);
  assert.doesNotMatch(reply4th, /\?/, '4º pedido entrega o contato sem fazer mais perguntas');
  console.log('✅ PASS 2: 4º pedido distinto entrega contato comercial do Marcelo sem mais perguntas e ignora eventos duplicados');

  // =========================================================================
  // 3. FALHA DE ENCAMINHAMENTO: NÃO AFIRMA QUE ENCAMINHOU SE FALHOU
  // =========================================================================
  await setup();
  failSpecialistSend = true;
  const pFail = '5533900006003';
  await webhookHandler(evoMsg(pFail, 'Quero comprar casa no Centro até 400 mil, financiamento, prazo 60 dias, quero agendar visita', 'f_1'), mockRes());
  const clientReplyOnFail = sentPayloads.find((m) => String(m.to).includes(pFail))?.text || '';
  assert.doesNotMatch(clientReplyOnFail, /já encaminhei/i, 'Não afirma que encaminhou quando a entrega ao especialista falha');
  console.log('✅ PASS 3: Falha no envio ao especialista não afirma falsamente que encaminhou');

  // =========================================================================
  // 4. RETOMADA APÓS INTERVALOS DIFERENTES (MINUTOS, HORAS, DIAS, MESES) + 2 ESCOLHAS + NÃO DISPARA EM DIÁLOGO ATIVO
  // =========================================================================
  const intervalsMs = [
    { label: '5 minutos', ms: 5 * 60 * 1000 },
    { label: '6 horas', ms: 6 * 3600 * 1000 },
    { label: '4 dias', ms: 4 * 24 * 3600 * 1000 },
    { label: '2 meses', ms: 60 * 24 * 3600 * 1000 },
  ];

  for (let i = 0; i < intervalsMs.length; i++) {
    await setup();
    const pRet = `553390000700${i}`;
    await webhookHandler(evoMsg(pRet, 'Quero alugar apartamento no Centro até 1500 reais', `rt_${i}_1`), mockRes());
    // Simula passagem do tempo (minutos, horas, dias, meses)
    store = await loadMaluStore();
    store.conversations[pRet].updatedAt = new Date(Date.now() - intervalsMs[i].ms).toISOString();

    // Nova saudação -> responde à saudação e pergunta UMA única vez sem puxar assunto antigo nem listar imóveis
    await webhookHandler(evoMsg(pRet, 'Boa tarde', `rt_${i}_2`), mockRes());
    const retReply = sentPayloads[sentPayloads.length - 1].text;
    assert.equal(
      retReply,
      'Boa tarde! Você deseja continuar o mesmo atendimento ou falar de outro assunto?',
      `Retomada após ${intervalsMs[i].label} deve perguntar exatamente uma vez`
    );
    assert.doesNotMatch(retReply, /aluguel|Centro|1\.500|imóvel/i, 'Não puxa assunto antigo nem envia imóveis antes da escolha');
  }

  // Escolha A: CONTINUAR -> retoma sem repetir perguntas já respondidas (tipo, bairro, valor já informados!)
  await setup();
  const pCont = '5533900007101';
  await webhookHandler(evoMsg(pCont, 'Quero alugar apartamento no Centro até 1500 reais', 'rc_1'), mockRes());
  await webhookHandler(evoMsg(pCont, 'Olá', 'rc_2'), mockRes());
  await webhookHandler(evoMsg(pCont, 'continuar o mesmo atendimento', 'rc_3'), mockRes());
  const contReply = sentPayloads[sentPayloads.length - 1].text;
  assert.match(contReply, /continuar/i);
  assert.doesNotMatch(contReply, /casa ou apartamento|Qual bairro|faixa de valor/i, 'Não repete perguntas já respondidas');

  // Escolha B: OUTRO ASSUNTO -> nova triagem sem carregar a intenção anterior
  await setup();
  const pOther = '5533900007102';
  await webhookHandler(evoMsg(pOther, 'Quero alugar apartamento no Centro até 1500 reais', 'ro_1'), mockRes());
  await webhookHandler(evoMsg(pOther, 'Boa noite', 'ro_2'), mockRes());
  await webhookHandler(evoMsg(pOther, 'falar de outro assunto', 'ro_3'), mockRes());
  store = await loadMaluStore();
  assert.equal(store.conversations[pOther].intent, 'indefinido', 'Intenção anterior limpa ao escolher outro assunto');
  assert.equal(store.conversations[pOther].extractedProfile.bairro, '', 'Perfil anterior limpo ao escolher outro assunto');
  assert.match(sentPayloads[sentPayloads.length - 1].text, /comprar, alugar ou vender/i);

  // NÃO dispara retomada no meio de diálogo ativo só porque o cliente demorou para responder
  await setup();
  const pDelay = '5533900007103';
  await webhookHandler(evoMsg(pDelay, 'Quero alugar um imóvel', 'rd_1'), mockRes());
  store = await loadMaluStore();
  store.conversations[pDelay].updatedAt = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
  await webhookHandler(evoMsg(pDelay, 'apartamento no Centro até 1300', 'rd_2'), mockRes());
  const delayReply = sentPayloads[sentPayloads.length - 1].text;
  assert.doesNotMatch(delayReply, /continuar o mesmo atendimento/i, 'Não dispara retomada no meio de resposta ativa');

  // Primeiro contato NÃO pergunta se quer retomar
  await setup();
  const pFirst = '5533900007104';
  await webhookHandler(evoMsg(pFirst, 'Bom dia', 'rf_1'), mockRes());
  const firstReply = sentPayloads[sentPayloads.length - 1].text;
  assert.doesNotMatch(firstReply, /continuar o mesmo atendimento/i, 'Primeiro contato nunca pergunta se quer retomar');
  assert.match(firstReply, /Meu nome é Malu/i);
  console.log('✅ PASS 4: Retomada após minutos/horas/dias/meses, continuar vs outro assunto, sem disparo em diálogo ativo nem no 1º contato');

  // =========================================================================
  // 5. RESET REVERSÍVEL E RESTRITO A UM ÚNICO CONTATO
  // =========================================================================
  await setup();
  const pReset = '5533900008001';
  const pOutro = '5533900008002';
  await webhookHandler(evoMsg(pReset, 'Quero alugar apartamento no Centro até 1500', 'rs_1', 'Contato Reset'), mockRes());
  await webhookHandler(evoMsg(pReset, 'Quero falar com um corretor', 'rs_2', 'Contato Reset'), mockRes());
  await webhookHandler(evoMsg(pOutro, 'Quero comprar casa no Centro', 'rs_outro_1', 'Outro Contato'), mockRes());

  store = await loadMaluStore();
  const msgsBefore = store.conversations[pReset].messages.length;
  const cardsBefore = store.kanbanCards.length;

  // Bloqueia sem confirmação explícita
  const blockedRes = mockRes();
  await maluHandler({ method: 'POST', body: { action: 'reset_contact_state', phone: pReset } }, blockedRes);
  assert.equal(blockedRes.statusCode, 400, 'Exige confirmação explícita');

  // Executa reset seguro e reversível APENAS para pReset
  const resetRes = mockRes();
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'reset_contact_state',
        phone: pReset,
        instance: 'araujo-imoveis',
        confirmContactReset: true,
      },
    },
    resetRes
  );
  assert.equal(resetRes.statusCode, 200);
  assert.equal(resetRes.body.reversible, true);
  assert.equal(resetRes.body.preservedMessagesCount, msgsBefore, 'Preserva todas as mensagens do WhatsApp');
  assert.equal(resetRes.body.preservedKanbanCardsCount, cardsBefore, 'Preserva todos os cards do Kanban');

  // Outro contato permanece 100% intacto (não é reset global)
  store = await loadMaluStore();
  assert.equal(store.conversations[pOutro].intent, 'compra', 'Outro contato não é afetado');

  // Próxima mensagem de pReset é tratada como PRIMEIRO CONTATO (sem puxar histórico anterior)
  await webhookHandler(evoMsg(pReset, 'Boa noite', 'rs_after_1', 'Contato Reset'), mockRes());
  const replyAfterReset = sentPayloads[sentPayloads.length - 1].text;
  assert.match(replyAfterReset, /^Boa noite! Meu nome é Malu/i, 'Tratada como primeiro contato após reset');
  assert.doesNotMatch(replyAfterReset, /continuar o mesmo atendimento|aluguel|Centro/i, 'Não puxa histórico anterior');
  assert.ok(store.conversations[pReset].archivedMaluStates.length === 1, 'Estado anterior preservado de forma reversível');
  console.log('✅ PASS 5: Reset reversível restrito a 1 contato preserva mensagens/cards/histórico e trata próxima mensagem como 1º contato');

  console.log('\n✅ TODOS OS 5 BLOCOS DE LOOP, RETOMADA E RESET PASSARAM!');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  console.error(err.stack);
  process.exit(1);
});

// Validação em Simulador (dryRun, zero WhatsApp real) — Saudação, Retomada e Triagem da Malu
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';

import maluHandler from '../api/malu.js';
import webhookHandler from '../api/evolution-webhook.js';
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

async function sim(phone, text, { reset = false, siteContext = null } = {}) {
  const res = mockRes();
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'simulate',
        simPhone: phone,
        simName: 'Simulador Teste',
        text,
        reset,
        siteContext,
      },
    },
    res
  );
  assert.equal(res.statusCode, 200);
  return res.body;
}

async function run() {
  resetMemoryStoreForTests();

  // Preparar histórico de aluguel para casos (a), (b) e (e)
  const phoneHist = '5533900000501';
  await sim(phoneHist, 'Quero alugar um apartamento no Esplanada', { reset: true });

  // (a) Só "olá, boa noite" com histórico de aluguel
  const resA = await sim(phoneHist, 'olá, boa noite');
  assert.match(resA.replyText, /^Boa noite!/);
  assert.match(resA.replyText, /Você deseja continuar o mesmo atendimento ou falar de outro assunto\?/i);
  assert.doesNotMatch(resA.replyText, /IM-0005|opções disponíveis|\/alugar/i, 'Não deve listar imóveis nem mandar link');
  console.log(`\n(a) Só "olá, boa noite" c/ histórico de aluguel:\n  Resposta: ${resA.replyText}\n  Destino: ${resA.kanbanUpdate.pipelineName} -> ${resA.kanbanUpdate.columnName}`);

  // (b1) Cliente decide retomar
  const resB1 = await sim(phoneHist, 'quero retomar');
  assert.match(resB1.replyText, /continuar/i);
  assert.match(resB1.replyText, /aluguel|Esplanada/i);
  console.log(`\n(b1) Cliente decide retomar:\n  Resposta: ${resB1.replyText}\n  Destino: ${resB1.kanbanUpdate.pipelineName} -> ${resB1.kanbanUpdate.columnName}`);

  // (b2) Cliente manda "boa noite" e decide falar de outro assunto
  await sim(phoneHist, 'boa noite');
  const resB2 = await sim(phoneHist, 'outro assunto');
  assert.match(resB2.replyText, /comprar, alugar ou vender um imóvel, ou falar com alguém/i);
  console.log(`\n(b2) Cliente decide outro assunto:\n  Resposta: ${resB2.replyText}\n  Destino: ${resB2.kanbanUpdate.pipelineName} -> ${resB2.kanbanUpdate.columnName}`);

  // (c) Primeiro contato direto sem intenção
  const phoneDirect = '5533900000502';
  const resC = await sim(phoneDirect, 'Boa tarde', { reset: true });
  assert.match(resC.replyText, /^Boa tarde!/);
  assert.match(resC.replyText, /comprar, alugar ou vender um imóvel, ou falar com alguém da Araújo Imóveis/i);
  assert.equal(resC.kanbanUpdate.pipelineId, 'pipe_novo_lead');
  assert.equal(resC.kanbanUpdate.columnId, 'col_novo_lead');
  console.log(`\n(c) Primeiro contato direto ("Boa tarde"):\n  Resposta: ${resC.replyText}\n  Destino: ${resC.kanbanUpdate.pipelineName} -> ${resC.kanbanUpdate.columnName}`);

  // (d) Mensagem atual do site de aluguel com referência
  const phoneSite = '5533900000503';
  const resD = await sim(
    phoneSite,
    'Olá Araújo Imóveis! Vi no site o imóvel tipo Apartamento (aluguel) — Apartamento no Esplanada [Ref: #IM-0005]. Gostaria de mais informações!',
    { reset: true }
  );
  assert.match(resD.replyText, /IM-0005/);
  assert.match(resD.replyText, /Esplanada/);
  assert.doesNotMatch(resD.replyText, /comprar, alugar ou vender/i, 'Não deve fazer triagem genérica');
  assert.equal(resD.kanbanUpdate.pipelineId, 'pipe_aluguel');
  console.log(`\n(d) Mensagem atual do site de aluguel (#IM-0005):\n  Resposta: ${resD.replyText}\n  Destino: ${resD.kanbanUpdate.pipelineName} -> ${resD.kanbanUpdate.columnName}`);

  // (e) "Boa noite, quero vender meu apartamento" com histórico anterior de aluguel
  const phoneSwitch = '5533900000504';
  await sim(phoneSwitch, 'Quero alugar uma casa no Esplanada', { reset: true });
  const resE = await sim(phoneSwitch, 'Boa noite, quero vender meu apartamento');
  assert.match(resE.replyText, /^Boa noite!/);
  assert.match(resE.replyText, /venda/i);
  assert.doesNotMatch(resE.replyText, /aluguel|locação|Esplanada/i, 'Não deve falar do aluguel anterior');
  assert.equal(resE.kanbanUpdate.pipelineId, 'pipe_venda');
  console.log(`\n(e) "Boa noite, quero vender meu apartamento" c/ histórico de aluguel:\n  Resposta: ${resE.replyText}\n  Destino: ${resE.kanbanUpdate.pipelineName} -> ${resE.kanbanUpdate.columnName}`);

  // Configurar destino padrão para testar encaminhamento com destino existente
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'save_config',
        config: { specialistNotifyPhone: '5533999990001', specialistNotifyName: 'Marcelo' },
      },
    },
    mockRes()
  );

  // (f1) 1º pedido genérico ("Quero falar com uma pessoa") -> Malu oferece adiantar primeiro, sem link nem card
  const phoneHuman = '5533900000505';
  const resF1 = await sim(phoneHuman, 'Quero falar com uma pessoa', { reset: true });
  assert.match(resF1.replyText, /Posso te ajudar a adiantar tudo por aqui/i);
  assert.doesNotMatch(resF1.replyText, /wa\.me\/message/i, 'Não deve enviar link no 1º pedido');
  assert.equal(resF1.specialistNotificationPreview, null);

  // (f2) Insistência até o 4º pedido distinto -> libera link oficial do Marcelo sem dizer que transferiu
  await sim(phoneHuman, 'prefiro falar com um atendente');
  await sim(phoneHuman, 'quero falar com um humano mesmo');
  const resF2 = await sim(phoneHuman, 'quero falar com um especialista');
  assert.match(resF2.replyText, /Marcelo Marques/);
  assert.match(resF2.replyText, /https:\/\/wa\.me\/message\/I5HDZX465FLSG1/);
  assert.doesNotMatch(resF2.replyText, /transferi|encaminhei/i, 'Não deve dizer que transferiu ao enviar link');

  // (f3) Assunto contratual/jurídico -> link oficial do Reginaldo Oliveira imediato
  const phoneLegal = '5533900000506';
  const resF3 = await sim(phoneLegal, 'Preciso tirar uma dúvida sobre cláusula do contrato de locação', { reset: true });
  assert.match(resF3.replyText, /Reginaldo Oliveira/);
  assert.match(resF3.replyText, /https:\/\/wa\.me\/message\/6GA5CORIF3SGJ1/);

  // (f4) Outro corretor -> somente telefone fixo (33) 3040-0919, sem WhatsApp
  const phoneOther = '5533900000507';
  const resF4 = await sim(phoneOther, 'Quero falar com outro corretor', { reset: true });
  assert.match(resF4.replyText, /\(33\) 3040-0919/);
  assert.doesNotMatch(resF4.replyText, /wa\.me/i);

  // Confirmar que nenhum pedido de atendimento humano criou card comercial indevido
  const storeAfterDryRun = await loadMaluStore();
  assert.equal(storeAfterDryRun.kanbanCards.length, 0, 'Pedidos de atendimento humano não devem gerar card comercial indevido');

  console.log(`\n(f1) 1º pedido humano: ${resF1.replyText}`);
  console.log(`(f2) 4º pedido humano (Marcelo): ${resF2.replyText}`);
  console.log(`(f3) Contrato/Jurídico (Reginaldo): ${resF3.replyText}`);
  console.log(`(f4) Outro corretor (fixo): ${resF4.replyText}`);

  console.log('\n✅ TODOS OS CENÁRIOS DE SAUDAÇÃO, RETOMADA, TRIAGEM E DESTINOS OFICIAIS PASSARAM!');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  process.exit(1);
});

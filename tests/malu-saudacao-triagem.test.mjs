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
  assert.match(resA.replyText, /retomar o atendimento anterior ou falar de outro assunto/i);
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

  // (f1) Pedido genérico ("Quero falar com uma pessoa") -> pergunta antes, sem criar card
  const phoneHuman = '5533900000505';
  const resF1 = await sim(phoneHuman, 'Quero falar com uma pessoa', { reset: true });
  assert.match(resF1.replyText, /Com quem você gostaria de falar ou sobre qual setor/i);
  assert.equal(resF1.specialistNotificationPreview, null, 'Não deve transferir antes de perguntar nome/setor');

  // (f2) Responde "qualquer atendente" -> encaminha para equipe padrão configurada
  const resF2 = await sim(phoneHuman, 'qualquer atendente');
  assert.match(resF2.replyText, /encaminhei para nossa equipe/i);
  assert.ok(resF2.specialistNotificationPreview?.targetPhone, 'Deve acionar destino padrão configurado');

  // (f3) Indica setor ("Quero falar com o setor financeiro") SEM destino específico do Financeiro ->
  // encaminha para a equipe padrão e diz "encaminhei para nossa equipe", SEM afirmar que foi ao Financeiro!
  const phoneSector = '5533900000506';
  const resF3 = await sim(phoneSector, 'Quero falar com o setor financeiro', { reset: true });
  assert.match(resF3.replyText, /encaminhei para nossa equipe/i);
  assert.doesNotMatch(resF3.replyText, /financeiro/i, 'Não deve afirmar que foi ao Financeiro sem destino específico configurado');
  assert.ok(resF3.specialistNotificationPreview?.targetPhone, 'Deve acionar destino padrão da equipe');

  // (f4) SEM destino configurado -> NÃO afirma que encaminhou!
  await maluHandler(
    {
      method: 'POST',
      body: { action: 'save_config', config: { specialistNotifyPhone: '', specialistNotifyName: 'Marcelo' } },
    },
    mockRes()
  );
  const phoneNoDest = '5533900000507';
  await sim(phoneNoDest, 'Quero falar com uma pessoa', { reset: true });
  const resF4 = await sim(phoneNoDest, 'não sei o nome');
  assert.doesNotMatch(resF4.replyText, /já encaminhei/i, 'NUNCA afirmar que encaminhou sem destino configurado');
  assert.match(resF4.replyText, /não há um destino configurado/i);
  assert.equal(resF4.specialistNotificationPreview, null);

  // Confirmar que nenhum pedido de atendimento humano criou card comercial indevido
  const storeAfterDryRun = await loadMaluStore();
  assert.equal(storeAfterDryRun.kanbanCards.length, 0, 'Pedidos de atendimento humano não devem gerar card comercial indevido');

  // (f5) Falha no envio do encaminhamento no webhook -> NÃO afirma falsamente que encaminhou
  resetMemoryStoreForTests();
  process.env.EVO_WEBHOOK_SECRET = 'test_secret_fail_handoff';
  await maluHandler(
    {
      method: 'POST',
      body: { action: 'save_config', config: { enabled: true, specialistNotifyPhone: '5533999990001', specialistNotifyName: 'Marcelo' } },
    },
    mockRes()
  );
  const clientReplies = [];
  globalThis.__MALU_TEST_SENDER__ = async ({ to, text }) => {
    if (String(to).includes('5533999990001')) {
      return { ok: false, status: 503, error: 'Falha simulada ao notificar responsável' };
    }
    clientReplies.push(text);
    return { ok: true, status: 200, messageId: `mock_c_${Date.now()}` };
  };
  const rFailHandoff = mockRes();
  await webhookHandler(
    {
      method: 'POST',
      headers: { 'x-webhook-secret': 'test_secret_fail_handoff' },
      query: {},
      body: {
        event: 'MESSAGES_UPSERT',
        instance: 'araujo-imoveis',
        data: {
          key: { id: 'fh1', fromMe: false, remoteJid: '5533900000508@s.whatsapp.net' },
          pushName: 'Teste Falha',
          message: { conversation: 'Quero falar com o Marcelo' },
        },
      },
    },
    rFailHandoff
  );
  assert.equal(rFailHandoff.body.notificationDelivery?.ok, false);
  assert.doesNotMatch(clientReplies[0] || '', /já encaminhei/i, 'Não deve afirmar que encaminhou quando o envio falhou');
  assert.match(clientReplies[0] || '', /instabilidade ao notificar/i);
  const storeAfterWebhook = await loadMaluStore();
  assert.equal(storeAfterWebhook.kanbanCards.length, 0, 'Pedido de atendimento humano via webhook não gera card comercial');

  console.log(`\n(f1) "Quero falar com uma pessoa":\n  Resposta: ${resF1.replyText}\n  Encaminhou? ${Boolean(resF1.specialistNotificationPreview)}`);
  console.log(`(f2) "qualquer atendente" (c/ destino padrão Marcelo):\n  Resposta: ${resF2.replyText}\n  Destino: ${resF2.specialistNotificationPreview?.targetPhone}`);
  console.log(`(f3) "Quero falar com o setor financeiro":\n  Resposta: ${resF3.replyText}\n  Destino: ${resF3.specialistNotificationPreview?.targetPhone}`);
  console.log(`(f4) "não sei o nome" (SEM destino configurado):\n  Resposta: ${resF4.replyText}\n  Encaminhou? ${Boolean(resF4.specialistNotificationPreview)}`);
  console.log(`(f5) Falha no envio da notificação:\n  Resposta ao cliente: ${clientReplies[0]}\n  Notificação entregue? ${rFailHandoff.body.notificationDelivery?.ok}`);
  console.log(`  Cards comerciais criados indevidamente: ${storeAfterWebhook.kanbanCards.length}`);

  console.log('\n✅ TODOS OS CENÁRIOS DE SAUDAÇÃO, RETOMADA, TRIAGEM E ENCAMINHAMENTO HUMANO PASSARAM!');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  process.exit(1);
});

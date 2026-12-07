// Testes — Fluxo de Retirada de Chaves, Endereço, Localização e Foto do Escritório
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';
process.env.EVO_WEBHOOK_SECRET = 'test_secret_chaves';

import webhookHandler from '../api/evolution-webhook.js';
import maluHandler from '../api/malu.js';
import { resetMemoryStoreForTests } from '../api/_malu/store.js';

let sentPayloads = [];
globalThis.__MALU_TEST_SENDER__ = async (payload) => {
  const msgId = `evo_ch_${Date.now()}_${sentPayloads.length + 1}`;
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

const HEADERS = { 'x-webhook-secret': 'test_secret_chaves' };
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
        pushName: 'Cliente Teste Chaves',
        message: { conversation: text },
      },
    },
  };
}

async function setupMalu(withPhoto = true) {
  resetMemoryStoreForTests();
  sentPayloads = [];
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'save_config',
        config: {
          enabled: true,
          specialistNotifyPhone: '5533999990001',
          officePhotoUrl: withPhoto
            ? 'https://crm.araujoimoveiscaratinga.com.br/escritorio-predio-amarelo.jpg'
            : '',
        },
      },
    },
    mockRes()
  );
}

async function run() {
  // 1. "Posso pegar a chave?" -> 2 textos (verificação de disponibilidade/autorização + endereço/referência) + localização + foto (SEM transferir para especialista)
  await setupMalu(true);
  const r1 = mockRes();
  await webhookHandler(evoMsg('5533900000301', 'Posso pegar a chave?', 'k1'), r1);
  assert.equal(r1.body.delivered, true);
  assert.equal(r1.body.notificationDelivery, null, 'NÃO deve transferir para especialista');
  assert.equal(sentPayloads.length, 4, 'Deve enviar 2 textos + 1 localização + 1 imagem');
  assert.doesNotMatch(sentPayloads[0].text, /pode pegar a chave sim/i, 'Não deve confirmar retirada automaticamente');
  assert.match(sentPayloads[0].text, /disponibilidade|autoriza/i);
  assert.match(sentPayloads[0].text, /8h às 18h/i);
  assert.match(sentPayloads[1].text, /Rua Raul Soares, nº 171, Centro, Caratinga/i);
  assert.match(sentPayloads[1].text, /ao lado da Prefeitura de Caratinga/i);
  assert.equal(sentPayloads[2].type, 'location');
  assert.equal(sentPayloads[2].latitude, -19.7892);
  assert.equal(sentPayloads[2].longitude, -42.1434);
  assert.equal(sentPayloads[3].type, 'image');
  assert.match(sentPayloads[3].mediaUrl, /escritorio-predio-amarelo\.jpg/);
  console.log('✅ PASS: 1. Retirada de chaves (verificação + endereço + pin de localização + foto, sem transferência)');

  // 1B. "onde pego as chaves" (plural, sem acento/pontuação) -> mesmo fluxo completo
  await setupMalu(true);
  const r1b = mockRes();
  await webhookHandler(evoMsg('5533900000306', 'onde pego as chaves', 'k1b'), r1b);
  assert.equal(r1b.body.delivered, true);
  assert.equal(r1b.body.notificationDelivery, null);
  assert.equal(sentPayloads.length, 4);
  assert.match(sentPayloads[0].text, /8h às 18h/i);
  assert.equal(sentPayloads[2].type, 'location');
  console.log('✅ PASS: 1B. "onde pego as chaves" (plural) aciona fluxo completo de chaves + localização + foto');

  // 2. "Qual o endereço?" -> endereço direto (1 mensagem, sem flood e sem transferência)
  await setupMalu(true);
  const r2 = mockRes();
  await webhookHandler(evoMsg('5533900000302', 'Qual o endereço?', 'k2'), r2);
  assert.equal(sentPayloads.length, 1);
  assert.match(sentPayloads[0].text, /Rua Raul Soares, nº 171/i);
  assert.equal(r2.body.notificationDelivery, null);
  console.log('✅ PASS: 2. Pergunta de endereço respondida diretamente sem transferir');

  // 3. "Me manda a localização." -> envia localização (e foto se configurada)
  await setupMalu(true);
  const r3 = mockRes();
  await webhookHandler(evoMsg('5533900000303', 'Me manda a localização.', 'k3'), r3);
  assert.ok(sentPayloads.some((p) => p.type === 'location'), 'Deve enviar pin de localização');
  assert.equal(r3.body.notificationDelivery, null);
  console.log('✅ PASS: 3. Pedido de localização envia pin do escritório sem transferir');

  // 4. "Tem alguma referência?" -> envia referência visual + foto
  await setupMalu(true);
  const r4 = mockRes();
  await webhookHandler(evoMsg('5533900000304', 'Tem alguma referência?', 'k4'), r4);
  assert.match(sentPayloads[0].text, /ao lado da Prefeitura de Caratinga/i);
  assert.ok(sentPayloads.some((p) => p.type === 'image'), 'Deve enviar foto de referência');
  assert.equal(r4.body.notificationDelivery, null);
  console.log('✅ PASS: 4. Pedido de referência envia referência visual e foto');

  // 5. Problema / pedido de humano -> aí SIM transfere
  await setupMalu(true);
  const r5 = mockRes();
  await webhookHandler(evoMsg('5533900000305', 'A chave não está disponível, preciso falar com uma pessoa', 'k5'), r5);
  assert.ok(r5.body.notificationDelivery?.ok, 'Deve transferir quando há problema ou pedido de atendimento humano');
  console.log('✅ PASS: 5. Problema ou pedido explícito de pessoa aciona atendimento humano');

  // 6. Imóvel com chaveNaImobiliaria = false -> Malu identifica e avisa que a chave NÃO está na imobiliária
  globalThis.__MALU_TEST_PROPERTIES__ = [
    {
      id: 'imovel-im-0004',
      code: 'IM-0004',
      title: 'Apartamento no Centro - Caratinga',
      type: 'Apartamento',
      transaction: 'alugar',
      price: 800,
      city: 'Caratinga',
      neighborhood: 'Centro',
      status: 'Disponível para locação',
      chaveNaImobiliaria: false,
    },
    {
      id: 'imovel-im-0005',
      code: 'IM-0005',
      title: 'Apartamento no Esplanada - Caratinga',
      type: 'Apartamento',
      transaction: 'alugar',
      price: 1200,
      city: 'Caratinga',
      neighborhood: 'Esplanada',
      status: 'Disponível para locação',
      chaveNaImobiliaria: true,
    },
  ];

  await setupMalu(true);
  const r6 = mockRes();
  await webhookHandler(evoMsg('5533900000307', 'Posso pegar a chave do imóvel IM-0004?', 'k6'), r6);
  assert.equal(r6.body.delivered, true);
  assert.equal(sentPayloads.length, 1, 'Quando chave não está na imobiliária, envia aviso claro sem pin de retirada');
  assert.match(sentPayloads[0].text, /n[aã]o est[aá] na imobili[aá]ria/i);
  assert.match(sentPayloads[0].text, /IM-0004/i);
  console.log('✅ PASS: 6. Imóvel sem chave (IM-0004) -> Malu identifica e informa que a chave NÃO está na imobiliária');

  // 7. Pergunta por bairro ("A chave do apartamento no Centro está na imobiliária?") -> identifica IM-0004 sem chave
  await setupMalu(true);
  const r7 = mockRes();
  await webhookHandler(evoMsg('5533900000308', 'A chave do apartamento no Centro está na imobiliária?', 'k7'), r7);
  assert.equal(r7.body.delivered, true);
  assert.equal(sentPayloads.length, 1);
  assert.match(sentPayloads[0].text, /n[aã]o est[aá] na imobili[aá]ria/i);
  console.log('✅ PASS: 7. Consulta por bairro identifica imóvel sem chave e avisa que não está na imobiliária');

  // 8. Imóvel COM chave na imobiliária (IM-0005) -> confirma que está na imobiliária + envia endereço/pin/foto
  await setupMalu(true);
  const r8 = mockRes();
  await webhookHandler(evoMsg('5533900000309', 'Posso pegar a chave do IM-0005?', 'k8'), r8);
  assert.equal(r8.body.delivered, true);
  assert.equal(sentPayloads.length, 4);
  assert.match(sentPayloads[0].text, /est[aá] na imobili[aá]ria/i);
  assert.equal(sentPayloads[2].type, 'location');
  console.log('✅ PASS: 8. Imóvel COM chave na imobiliária (IM-0005) confirma presença da chave + envia endereço/pin/foto');

  // 9. Multi-turno: cliente se interessa pelo IM-0004 (sem chave) -> Malu já avisa, e se perguntar "posso pegar a chave?" depois, mantém o aviso
  await setupMalu(true);
  const r9a = mockRes();
  await webhookHandler(evoMsg('5533900000310', 'Oi, tenho interesse no imóvel IM-0004', 'k9a'), r9a);
  assert.equal(r9a.body.delivered, true);
  assert.match(sentPayloads[0].text, /n[aã]o est[aá] na imobili[aá]ria/i);
  sentPayloads = [];
  const r9b = mockRes();
  await webhookHandler(evoMsg('5533900000310', 'Posso pegar a chave?', 'k9b'), r9b);
  assert.equal(r9b.body.delivered, true);
  assert.equal(sentPayloads.length, 1);
  assert.match(sentPayloads[0].text, /n[aã]o est[aá] na imobili[aá]ria/i);
  console.log('✅ PASS: 9. Multi-turno com IM-0004 sem chave avisa no 1º contato e ao perguntar pela chave');

  delete globalThis.__MALU_TEST_PROPERTIES__;
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  process.exit(1);
});

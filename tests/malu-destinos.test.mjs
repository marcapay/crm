// Validação em Simulador (dryRun, zero WhatsApp real) — Destinos Oficiais da Malu
import assert from 'node:assert/strict';

process.env.MALU_STORE_MODE = 'memory';
process.env.MALU_DISABLE_LLM = 'true';

import maluHandler from '../api/malu.js';
import { resetMemoryStoreForTests } from '../api/_malu/store.js';

const MARCELO_LINK = 'https://wa.me/message/I5HDZX465FLSG1';
const REGINALDO_LINK = 'https://wa.me/message/6GA5CORIF3SGJ1';
const FIXED_PHONE = '(33) 3040-0919';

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

async function sim(phone, text, { reset = false, messageId = '' } = {}) {
  const res = mockRes();
  await maluHandler(
    {
      method: 'POST',
      body: {
        action: 'simulate',
        simPhone: phone,
        simName: 'Simulador Destinos',
        text,
        reset,
        messageId,
      },
    },
    res
  );
  assert.equal(res.statusCode, 200);
  return res.body;
}

async function run() {
  resetMemoryStoreForTests();

  // 1. Cliente comercial frio / pesquisando / perguntando preço -> SEM link do Marcelo
  const pFrio = '5533900000601';
  const rFrio1 = await sim(pFrio, 'Qual o preço de um apartamento para alugar no Centro?', { reset: true });
  assert.doesNotMatch(rFrio1.replyText, /wa\.me\/message/i, 'Cliente frio/pesquisando não deve receber link');
  console.log(`✅ 1. Cliente comercial frio (sem link):\n   ${rFrio1.replyText.replace(/\n/g, ' | ')}`);

  // 2. Cliente comercial qualificado querendo avançar (visita/proposta) -> COM link do Marcelo (nome + link em linha separada, linkPreview: true, sem "já encaminhei")
  const pQual = '5533900000602';
  await sim(pQual, 'Quero alugar um apartamento no Esplanada até R$ 1500 para o próximo mês', { reset: true });
  const rQual = await sim(pQual, 'Quero agendar visita e avançar na negociação');
  assert.ok(rQual.replyText.includes('Marcelo Marques\n' + MARCELO_LINK), 'Deve trazer Marcelo Marques e link exato em linha separada');
  assert.doesNotMatch(rQual.replyText, /já encaminhei/i, 'Não deve dizer "já encaminhei" quando só enviou o link');
  assert.equal(rQual.replyActions[0].linkPreview, true, 'Deve habilitar linkPreview para exibir foto/prévia');
  console.log(`✅ 2. Cliente comercial qualificado (com link do Marcelo):\n   ${rQual.replyText.replace(/\n/g, ' | ')}`);

  // 3 & 4. Pedidos 1 a 3 sem link (com 1 pergunta útil por vez), evento duplicado NÃO conta, e 4º pedido distinto COM link do Marcelo
  const pInsist = '5533900000603';
  await sim(pInsist, 'Quero alugar', { reset: true });
  const r1 = await sim(pInsist, 'quero falar com um humano', { messageId: 'h_req_1' });
  assert.doesNotMatch(r1.replyText, /wa\.me\/message/i);
  assert.equal(r1.humanRequestCount, 1);

  // Evento duplicado (mesmo messageId h_req_1) NÃO deve contar!
  const r1Dup = await sim(pInsist, 'quero falar com um humano', { messageId: 'h_req_1' });
  assert.doesNotMatch(r1Dup.replyText, /wa\.me\/message/i);
  assert.equal(r1Dup.humanRequestCount, 1, 'Evento duplicado não deve incrementar contador');

  // Pedido de outro corretor no meio NÃO deve contar na espera comercial!
  const rOutroMid = await sim(pInsist, 'quero ligar para outro corretor', { messageId: 'h_other' });
  assert.equal(rOutroMid.replyText, `Para falar com outro corretor da Araújo Imóveis, ligue para ${FIXED_PHONE}.`);
  assert.equal(rOutroMid.humanRequestCount, 1, 'Pedido de outro corretor não deve contar na espera comercial');

  const r2 = await sim(pInsist, 'me passa um atendente', { messageId: 'h_req_2' });
  assert.doesNotMatch(r2.replyText, /wa\.me\/message/i);
  assert.equal(r2.humanRequestCount, 2);

  const r3 = await sim(pInsist, 'prefiro falar com um corretor', { messageId: 'h_req_3' });
  assert.doesNotMatch(r3.replyText, /wa\.me\/message/i);
  assert.equal(r3.humanRequestCount, 3);

  const r4 = await sim(pInsist, 'quero falar com um humano agora', { messageId: 'h_req_4' });
  assert.equal(r4.humanRequestCount, 4);
  assert.ok(r4.replyText.includes('Marcelo Marques\n' + MARCELO_LINK), '4º pedido distinto deve enviar link do Marcelo');
  assert.doesNotMatch(r4.replyText, /já encaminhei/i);
  assert.equal(r4.replyActions[0].linkPreview, true);
  console.log(`✅ 3 & 4. Pedidos 1-3 sem link, duplicado ignorado, outro corretor não conta, 4º pedido COM link:\n   Pedido 1: ${r1.replyText}\n   Pedido 4: ${r4.replyText.replace(/\n/g, ' | ')}`);

  // 5. Contrato de locação / cláusulas / rescisão -> Reginaldo Oliveira imediatamente (sem qualificação, sem esperar 4 pedidos, sem parecer jurídico)
  const pLegal = '5533900000604';
  const rLegal = await sim(pLegal, 'Tenho uma dúvida sobre uma cláusula de rescisão do contrato de locação', { reset: true });
  assert.ok(rLegal.replyText.includes('Reginaldo Oliveira\n' + REGINALDO_LINK), 'Contrato de locação deve ir imediatamente ao Reginaldo Oliveira');
  assert.doesNotMatch(rLegal.replyText, /já encaminhei/i);
  assert.equal(rLegal.replyActions[0].linkPreview, true);
  console.log(`✅ 5. Contrato de locação (Reginaldo Oliveira imediato):\n   ${rLegal.replyText.replace(/\n/g, ' | ')}`);

  // 6. Pedido de outro corretor (contato novo, sem qualificação) -> recebe somente o telefone fixo
  const pOutro = '5533900000605';
  const rOutro = await sim(pOutro, 'Quero falar com outro corretor', { reset: true });
  assert.equal(rOutro.replyText, `Para falar com outro corretor da Araújo Imóveis, ligue para ${FIXED_PHONE}.`);
  assert.doesNotMatch(rOutro.replyText, /wa\.me/i, 'Telefone fixo não deve virar link de WhatsApp');
  console.log(`✅ 6. Outro corretor (somente ligação fixa):\n   ${rOutro.replyText}`);

  console.log('\n✅ TODOS OS 6 CENÁRIOS DE DESTINOS DA MALU PASSARAM!');
}

run().catch((err) => {
  console.error('❌ FAIL:', err.message);
  process.exit(1);
});

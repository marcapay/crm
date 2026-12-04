// Endpoint de Recepção Estruturada de Formulários do Site Araújo Imóveis -> CRM & MALU
// IMPORTANTE: Só deve ser acionado quando o cliente SUBMETER um formulário real no site.
// Nunca acionar em simples clique de botão de WhatsApp (para não presumir envio de mensagem).
import { classifyIntentAndRoute } from './_malu/engine.js';
import {
  getOrCreateConversation,
  loadMaluStore,
  normalizePhone,
  saveMaluStore,
} from './_malu/store.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    const store = await loadMaluStore({ forceRefresh: true });
    return res.status(200).json({
      success: true,
      count: Object.keys(store.siteLeads || {}).length,
      leads: Object.values(store.siteLeads || {}).slice(-50),
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const phone = normalizePhone(body.telefone || body.phone || '');
    const nome = String(body.nome || body.name || '').trim();

    if (!phone) {
      return res.status(400).json({ success: false, error: 'Telefone válido é obrigatório.' });
    }

    const store = await loadMaluStore({ forceRefresh: true });
    const siteContext = {
      nome: nome || 'Cliente Site',
      telefone: phone,
      origem: String(body.origem || 'site_oficial').trim(),
      codigoImovel: String(body.codigoImovel || '').toUpperCase().replace(/^#+/, '').trim(),
      linkImovel: String(body.linkImovel || '').trim(),
      tipoImovel: String(body.tipoImovel || '').trim(),
      valorAnunciado: String(body.valorAnunciado || '').trim(),
      cidade: String(body.cidade || 'Caratinga').trim(),
      bairro: String(body.bairro || '').trim(),
      finalidade: String(body.finalidade || '').toLowerCase().trim(),
      assunto: String(body.assunto || '').trim(),
      opcoesSelecionadas: body.opcoesSelecionadas || {},
      mensagem: String(body.mensagem || '').trim(),
      receivedAt: new Date().toISOString(),
    };

    store.siteLeads = store.siteLeads || {};
    store.siteLeads[phone] = siteContext;

    // Cria/atualiza a conversa com o contexto do site sem duplicar cliente e sem enviar WhatsApp automático
    const conv = getOrCreateConversation(store, phone, {
      name: siteContext.nome,
      origin: siteContext.origem,
    });

    if (conv) {
      conv.siteContext = siteContext;
      conv.extractedProfile = {
        ...conv.extractedProfile,
        tipoImovel: siteContext.tipoImovel || conv.extractedProfile.tipoImovel,
        cidade: siteContext.cidade || conv.extractedProfile.cidade,
        bairro: siteContext.bairro || conv.extractedProfile.bairro,
        faixaValor: siteContext.valorAnunciado || conv.extractedProfile.faixaValor,
        codigoImovel: siteContext.codigoImovel || conv.extractedProfile.codigoImovel,
        linkImovel: siteContext.linkImovel || conv.extractedProfile.linkImovel,
      };

      const intentInfo = classifyIntentAndRoute(
        `${siteContext.assunto} ${siteContext.mensagem} ${siteContext.finalidade}`,
        conv,
        null,
        store.config
      );

      // Não sobrescreve corretor já atribuído nem pausa humana existente
      if (intentInfo.intent !== 'indefinido') {
        conv.intent = intentInfo.intent;
        conv.pipelineId = intentInfo.pipelineId;
        conv.pipelineName = intentInfo.pipelineName;
        conv.columnId = intentInfo.columnId;
        conv.columnName = intentInfo.columnName;
      }
      conv.updatedAt = new Date().toISOString();
    }

    await saveMaluStore(store);

    return res.status(200).json({
      success: true,
      phone,
      pipelineId: conv?.pipelineId || 'pipe_novo_lead',
      pipelineName: conv?.pipelineName || 'Novo Lead / Qualificação',
      columnId: conv?.columnId || 'col_novo_lead',
      message: 'Contexto do site registrado no CRM com sucesso.',
    });
  } catch (err) {
    console.error('[API /api/site-lead] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Erro interno' });
  }
}

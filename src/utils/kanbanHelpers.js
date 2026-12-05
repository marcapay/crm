// Helpers puros para pipelines, contagens de conversas distintas e alertas internos do Kanban

export const DEFAULT_CRM_PIPELINES = [
  { id: 'pipe_novo_lead', name: 'Novo Lead / Qualificação' },
  { id: 'pipe_interesse', name: 'Interesse / Oportunidade' },
  { id: 'pipe_negociacao', name: 'Negociação / Fechamento' },
  { id: 'pipe_aluguel', name: 'Aluguel' },
  { id: 'pipe_compra', name: 'Compra' },
  { id: 'pipe_venda', name: 'Venda (Captação)' },
  { id: 'pipe_avaliacao', name: 'Avaliação de Imóveis' },
];

export const DEFAULT_CRM_COLUMNS = [
  { id: 'col_novo_lead', pipelineId: 'pipe_novo_lead', name: 'Novos Leads', color: '#38bdf8' },
  { id: 'col_em_qualificacao', pipelineId: 'pipe_novo_lead', name: 'Em Qualificação', color: '#f59e0b' },
  { id: 'col_qualificado', pipelineId: 'pipe_novo_lead', name: 'Aguardando lead', color: '#10b981' },

  { id: 'col_imoveis_selecionados', pipelineId: 'pipe_interesse', name: 'Imóveis Selecionados', color: '#a855f7' },
  { id: 'col_visita_agendada', pipelineId: 'pipe_interesse', name: 'Visita Agendada / Realizada', color: '#38bdf8' },
  { id: 'col_proposta_enviada', pipelineId: 'pipe_interesse', name: 'Proposta Enviada', color: '#f59e0b' },

  { id: 'col_em_negociacao', pipelineId: 'pipe_negociacao', name: 'Em Negociação', color: '#3b82f6' },
  { id: 'col_documentacao', pipelineId: 'pipe_negociacao', name: 'Documentação & Análise', color: '#8b5cf6' },
  { id: 'col_contrato_fechado', pipelineId: 'pipe_negociacao', name: 'Contrato Assinado / Fechado', color: '#10b981' },

  { id: 'col_aluguel_novo', pipelineId: 'pipe_aluguel', name: 'Novo Lead (Aluguel)', color: '#38bdf8' },
  { id: 'col_aluguel_qualificacao', pipelineId: 'pipe_aluguel', name: 'Qualificação (Inquilino)', color: '#f59e0b' },
  { id: 'col_aluguel_proprietario', pipelineId: 'pipe_aluguel', name: 'Captação (Proprietário)', color: '#a855f7' },
  { id: 'col_aluguel_visita', pipelineId: 'pipe_aluguel', name: 'Pronto p/ Visita / Especialista', color: '#10b981' },
  { id: 'col_aluguel_demanda', pipelineId: 'pipe_aluguel', name: 'Demanda Registrada', color: '#6366f1' },

  { id: 'col_compra_novo', pipelineId: 'pipe_compra', name: 'Novo Lead (Compra)', color: '#38bdf8' },
  { id: 'col_compra_qualificacao', pipelineId: 'pipe_compra', name: 'Em Qualificação', color: '#f59e0b' },
  { id: 'col_compra_oportunidade', pipelineId: 'pipe_compra', name: 'Qualificado / Seleção', color: '#a855f7' },
  { id: 'col_compra_prioritario', pipelineId: 'pipe_compra', name: 'Visita / Proposta / Especialista', color: '#10b981' },

  { id: 'col_venda_novo', pipelineId: 'pipe_venda', name: 'Novo Proprietário', color: '#38bdf8' },
  { id: 'col_venda_qualificacao', pipelineId: 'pipe_venda', name: 'Levantamento do Imóvel', color: '#f59e0b' },
  { id: 'col_venda_especialista', pipelineId: 'pipe_venda', name: 'Encaminhado p/ Captação', color: '#10b981' },

  { id: 'col_avaliacao_novo', pipelineId: 'pipe_avaliacao', name: 'Nova Solicitação', color: '#38bdf8' },
  { id: 'col_avaliacao_triagem', pipelineId: 'pipe_avaliacao', name: 'Triagem (Comercial/Técnica/Judicial)', color: '#f59e0b' },
  { id: 'col_avaliacao_especialista', pipelineId: 'pipe_avaliacao', name: 'Encaminhado ao Avaliador', color: '#10b981' },
];

export function mergePipelinesPreservingExisting(savedPipes) {
  const base = Array.isArray(savedPipes) ? [...savedPipes] : [];
  DEFAULT_CRM_PIPELINES.forEach((dp) => {
    if (!base.some((p) => p && p.id === dp.id)) {
      base.push(dp);
    }
  });
  return base;
}

export function mergeColumnsPreservingExisting(savedCols) {
  const base = Array.isArray(savedCols) ? [...savedCols] : [];
  DEFAULT_CRM_COLUMNS.forEach((dc) => {
    if (!base.some((c) => c && c.id === dc.id)) {
      base.push(dc);
    }
  });
  return base;
}

export function normalizeTextKey(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function normalizePhoneDigits(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }
  return digits;
}

export function getDistinctConversationKey(card) {
  if (!card) return '';
  const phone = normalizePhoneDigits(card.maluPhone || card.clientPhone || '');
  if (phone) return `phone:${phone.slice(-10)}`;
  if (card.clientId) return `client:${String(card.clientId)}`;
  return `card:${String(card.id || '')}`;
}

export function resolveCardPipelineId(card, columns = DEFAULT_CRM_COLUMNS) {
  if (!card) return null;
  if (card.column && Array.isArray(columns)) {
    const col = columns.find((c) => c && c.id === card.column);
    if (col && col.pipelineId) return col.pipelineId;
  }
  return card.pipelineId || null;
}

export function filterKanbanCards(
  cards = [],
  { clients = [], selectedInstanceFilter = 'all', priorityFilter = 'Todos' } = {}
) {
  return (Array.isArray(cards) ? cards : []).filter((card) => {
    if (!card) return false;
    if (card.clientId === 'client_teste_agente' || card.id === 'k_wa_teste_simulador') return false;

    const matchesPriority = priorityFilter === 'Todos' || card.priority === priorityFilter;
    if (!matchesPriority) return false;

    if (selectedInstanceFilter && selectedInstanceFilter !== 'all') {
      const cardClient = (clients || []).find((c) => c && c.id === card.clientId);
      const effectiveInstance = card.instanceName || cardClient?.instanceName || '';
      if (effectiveInstance && effectiveInstance !== selectedInstanceFilter) {
        return false;
      }
    }

    return true;
  });
}

export function computePipelineCounts({
  pipelines = DEFAULT_CRM_PIPELINES,
  columns = DEFAULT_CRM_COLUMNS,
  cards = [],
  clients = [],
  selectedInstanceFilter = 'all',
  priorityFilter = 'Todos',
  syncState = 'ready',
} = {}) {
  const isLoading = syncState === 'loading';
  const isError = syncState === 'error';
  const isReady = !isLoading && !isError;

  const byPipeline = {};
  (Array.isArray(pipelines) ? pipelines : []).forEach((p) => {
    if (p && p.id) {
      byPipeline[p.id] = isReady ? 0 : null;
    }
  });

  if (!isReady) {
    return {
      byPipeline,
      totalDistinct: null,
      isReady: false,
      isLoading,
      isError,
    };
  }

  const filtered = filterKanbanCards(cards, {
    clients,
    selectedInstanceFilter,
    priorityFilter,
  });

  const setsByPipeline = {};
  const allDistinct = new Set();

  filtered.forEach((card) => {
    const pipeId = resolveCardPipelineId(card, columns);
    const convKey = getDistinctConversationKey(card);
    if (!convKey) return;
    allDistinct.add(convKey);
    if (pipeId) {
      if (!setsByPipeline[pipeId]) setsByPipeline[pipeId] = new Set();
      setsByPipeline[pipeId].add(convKey);
    }
  });

  Object.keys(byPipeline).forEach((pipeId) => {
    byPipeline[pipeId] = setsByPipeline[pipeId] ? setsByPipeline[pipeId].size : 0;
  });

  return {
    byPipeline,
    totalDistinct: allDistinct.size,
    isReady: true,
    isLoading: false,
    isError: false,
  };
}

export function formatPipelineOptionLabel(pipelineName, count, syncState = 'ready') {
  const base = String(pipelineName || '');
  if (syncState === 'loading') return `${base} (...)`;
  if (syncState === 'error' || count === null || count === undefined) return base;
  return `${base} (${count})`;
}

export function isAlertVisibleToUser(alert, currentUser) {
  if (!alert || !currentUser) return false;
  if (alert.status !== 'pending') return false;
  // Falta de atribuição NUNCA dispara alerta pessoal para todo mundo
  if (alert.unassigned) return false;

  const role = normalizeTextKey(currentUser.role || '');
  if (role === 'proprietario' || role === 'inquilino') return false;

  const userId = currentUser.id ? String(currentUser.id).trim() : '';
  const userEmail = currentUser.email ? String(currentUser.email).trim().toLowerCase() : '';
  const userName = normalizeTextKey(currentUser.name || '');

  const targetId = alert.targetUserId ? String(alert.targetUserId).trim() : '';
  const targetEmail = alert.targetUserEmail ? String(alert.targetUserEmail).trim().toLowerCase() : '';
  const targetName = normalizeTextKey(alert.targetUserName || '');

  if (targetId && userId && targetId === userId) return true;
  if (targetEmail && userEmail && targetEmail === userEmail) return true;
  if (targetName && userName && targetName === userName) return true;

  return false;
}

export function filterAlertsForUser(alerts = [], currentUser = null) {
  return (Array.isArray(alerts) ? alerts : []).filter((a) => isAlertVisibleToUser(a, currentUser));
}

export function getCardAlertBadgeState(card, returnAlerts = [], currentUser = null) {
  if (!card) {
    return { showNewMessage: false, unreadCount: 0, showUnassigned: false, alert: null };
  }

  const cardPhone = normalizePhoneDigits(card.maluPhone || card.clientPhone || '');
  const matchingActiveAlert = (Array.isArray(returnAlerts) ? returnAlerts : []).find((a) => {
    if (!a || a.status === 'read') return false;
    return (
      (a.cardId && a.cardId === card.id) ||
      (cardPhone && a.phone && normalizePhoneDigits(a.phone).endsWith(cardPhone.slice(-8)))
    );
  });

  if (matchingActiveAlert) {
    if (matchingActiveAlert.unassigned || matchingActiveAlert.status === 'unassigned') {
      return {
        showNewMessage: false,
        unreadCount: 0,
        showUnassigned: true,
        alert: matchingActiveAlert,
      };
    }
    const visibleToMe = isAlertVisibleToUser(matchingActiveAlert, currentUser);
    return {
      showNewMessage: visibleToMe,
      unreadCount: visibleToMe ? Number(matchingActiveAlert.unreadCount || 1) : 0,
      showUnassigned: false,
      alert: visibleToMe ? matchingActiveAlert : null,
    };
  }

  if (card.unassignedReturn) {
    return { showNewMessage: false, unreadCount: 0, showUnassigned: true, alert: null };
  }

  return { showNewMessage: false, unreadCount: 0, showUnassigned: false, alert: null };
}

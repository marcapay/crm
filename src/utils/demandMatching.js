/**
 * Motor de Cruzamento Inteligente entre Demandas de Locação e Carteira de Imóveis
 * Araújo Imóveis - Caratinga/MG
 */

/**
 * Normaliza strings para comparação flexível (remove acentos, espaços extras e minúsculas)
 */
export function normalizeStr(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Extrai valor numérico de strings financeiras (ex: "R$ 1.800,00" -> 1800)
 */
export function parseCurrency(val) {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  const str = String(val).trim();
  const cleaned = str.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Converte faixas de preço textuais para valores mínimo e máximo
 */
export function parsePriceRange(rangeStr, customValue = null) {
  if (customValue && Number(customValue) > 0) {
    const val = Number(customValue);
    return { min: 0, max: val * 1.10, label: `Até R$ ${val.toLocaleString('pt-BR')}` };
  }

  const range = String(rangeStr || '').toLowerCase();

  const matchAte = range.match(/ate_?(\d+)/i);
  if (matchAte) {
    const maxVal = Number(matchAte[1]);
    if (maxVal > 0) {
      return { min: 0, max: maxVal * 1.10, label: `Até R$ ${maxVal.toLocaleString('pt-BR')}` };
    }
  }

  if (range.includes('500') && (range.includes('ate') || range.includes('menos'))) {
    return { min: 0, max: 600, label: 'Até R$ 500' };
  }
  if (range.includes('500') && range.includes('800')) {
    return { min: 450, max: 900, label: 'R$ 500 a R$ 800' };
  }
  if (range.includes('800') && range.includes('1000')) {
    return { min: 750, max: 1100, label: 'R$ 800 a R$ 1.000' };
  }
  if (range.includes('1000') && range.includes('1500')) {
    return { min: 950, max: 1650, label: 'R$ 1.000 a R$ 1.500' };
  }
  if (range.includes('1500') && range.includes('2000')) {
    return { min: 1400, max: 2200, label: 'R$ 1.500 a R$ 2.000' };
  }
  if (range.includes('2000') && range.includes('3000')) {
    return { min: 1900, max: 3300, label: 'R$ 2.000 a R$ 3.000' };
  }
  if (range.includes('3000') && range.includes('5000')) {
    return { min: 2800, max: 5500, label: 'R$ 3.000 a R$ 5.000' };
  }
  if (range.includes('5000') && (range.includes('acima') || range.includes('mais'))) {
    return { min: 4800, max: 9999999, label: 'Acima de R$ 5.000' };
  }

  // Padrão amplo
  return { min: 0, max: 9999999, label: 'Aberto a propostas' };
}

/**
 * Calcula a compatibilidade precisa e realista entre uma demanda de cliente e um imóvel da carteira
 * @param {object} demanda - Objeto da demanda do cliente
 * @param {object} imovel - Objeto do imóvel normalizado
 * @returns {object} - Objeto com score (0-100), nível de compatibilidade, justificativas e alertas
 */
export function calculateMatch(demanda, imovel) {
  if (!demanda || !imovel) {
    return { score: 0, level: 'baixa', reasons: [], warnings: [] };
  }

  // 1. FINALIDADE (Locação vs Venda)
  const finalidadeImovel = normalizeStr(imovel.finalidade || imovel.finalidadeImovel || imovel.modalidadePretendida || '');
  if (finalidadeImovel.includes('venda') && !finalidadeImovel.includes('loca') && !finalidadeImovel.includes('alug')) {
    return {
      score: 5,
      level: 'incompativel',
      reasons: [],
      warnings: ['Imóvel cadastrado exclusivamente para Venda (não disponível para Locação)']
    };
  }

  let totalScore = 0;
  const reasons = [];
  const warnings = [];

  // 2. TIPO DE IMÓVEL (Até 30 pontos)
  const rawTipos = Array.isArray(demanda.tiposImovel) 
    ? demanda.tiposImovel 
    : (demanda.tipoImovel ? [demanda.tipoImovel] : []);
  
  const tiposDesejados = rawTipos.map(normalizeStr).filter(Boolean);
  const tipoImovel = normalizeStr(imovel.tipo || imovel.tipoImovel || '');

  const semRestricaoTipo = tiposDesejados.length === 0 || 
    tiposDesejados.includes('todos') || 
    tiposDesejados.includes('ainda nao decidi') || 
    tiposDesejados.includes('qualquer') ||
    tiposDesejados.includes('sem preferencia');

  if (semRestricaoTipo) {
    totalScore += 25;
    reasons.push(`Tipo ${imovel.tipo || 'Imóvel'} (cliente sem restrição rígida de tipo)`);
  } else {
    const isImovelCasa = tipoImovel.includes('casa') || tipoImovel.includes('condominio');
    const isImovelApto = tipoImovel.includes('apart') || tipoImovel.includes('apto') || tipoImovel.includes('cobertura') || tipoImovel.includes('kitnet') || tipoImovel.includes('studio');
    const isImovelComercial = tipoImovel.includes('comercial') || tipoImovel.includes('sala') || tipoImovel.includes('loja') || tipoImovel.includes('galpao') || tipoImovel.includes('galpão');

    const matchesSpecific = tiposDesejados.some(t => {
      if (t.includes('casa') && isImovelCasa) return true;
      if ((t.includes('apart') || t.includes('apto') || t.includes('cobertura') || t.includes('kitnet')) && isImovelApto) return true;
      if ((t.includes('comercial') || t.includes('sala') || t.includes('loja') || t.includes('galpao')) && isImovelComercial) return true;
      return tipoImovel.includes(t) || t.includes(tipoImovel);
    });

    if (matchesSpecific) {
      totalScore += 30;
      reasons.push(`Tipo ${imovel.tipo} atende exatamente ao solicitado`);
    } else {
      warnings.push(`Tipo do imóvel é ${imovel.tipo || 'diferente'} (cliente procura ${rawTipos.join(', ')})`);
    }
  }

  // 3. LOCALIZAÇÃO / BAIRRO (Até 25 pontos)
  const rawBairros = Array.isArray(demanda.bairros) ? demanda.bairros : (demanda.bairro ? [demanda.bairro] : []);
  const bairrosDesejados = rawBairros.map(normalizeStr).filter(b => b && b !== 'todos');
  const bairroImovel = normalizeStr(imovel.bairro || '');

  const semRestricaoBairro = demanda.semPreferenciaLocalizacao || bairrosDesejados.length === 0;

  if (semRestricaoBairro) {
    totalScore += 25;
    reasons.push(`Localizado no bairro ${imovel.bairro || 'Centro'} (cliente sem restrição de bairro)`);
  } else {
    const matchBairro = bairrosDesejados.some(b => b && (bairroImovel.includes(b) || b.includes(bairroImovel)));
    if (matchBairro) {
      totalScore += 25;
      reasons.push(`Localizado no bairro ${imovel.bairro} (bairro desejado pelo cliente)`);
    } else if (demanda.aceitaOutrosBairros) {
      totalScore += 10;
      reasons.push(`Bairro ${imovel.bairro} (cliente avalia outras regiões)`);
      warnings.push(`Bairro ${imovel.bairro} não está na lista principal (${rawBairros.join(', ')})`);
    } else {
      warnings.push(`Bairro ${imovel.bairro} fora da lista de bairros desejados (${rawBairros.join(', ')})`);
    }
  }

  // 4. ORÇAMENTO / VALOR DO ALUGUEL (Até 25 pontos)
  const valorImovel = parseCurrency(imovel.valorImovel);
  const targetMax = demanda.orcamentoValor ? parseCurrency(demanda.orcamentoValor) : null;
  const priceRange = parsePriceRange(demanda.orcamentoFaixa, targetMax);

  if (valorImovel <= 0) {
    totalScore += 10;
    reasons.push('Valor de aluguel a consultar com o corretor');
  } else if (targetMax && targetMax > 0) {
    if (valorImovel <= targetMax) {
      totalScore += 25;
      reasons.push(`Aluguel de R$ ${valorImovel.toLocaleString('pt-BR')} dentro do orçamento`);
    } else if (valorImovel <= targetMax * 1.15) {
      totalScore += 12;
      reasons.push(`Aluguel de R$ ${valorImovel.toLocaleString('pt-BR')} próximo ao orçamento`);
      warnings.push(`Aluguel R$ ${valorImovel.toLocaleString('pt-BR')} ultrapassa levemente o teto (R$ ${targetMax.toLocaleString('pt-BR')})`);
    } else {
      warnings.push(`Aluguel R$ ${valorImovel.toLocaleString('pt-BR')} acima do orçamento solicitado (R$ ${targetMax.toLocaleString('pt-BR')})`);
    }
  } else if (priceRange.max < 999999) {
    if (valorImovel <= priceRange.max) {
      totalScore += 25;
      reasons.push(`Aluguel de R$ ${valorImovel.toLocaleString('pt-BR')} dentro da faixa (${priceRange.label})`);
    } else if (valorImovel <= priceRange.max * 1.15) {
      totalScore += 12;
      warnings.push(`Aluguel R$ ${valorImovel.toLocaleString('pt-BR')} ultrapassa levemente a faixa (${priceRange.label})`);
    } else {
      warnings.push(`Aluguel R$ ${valorImovel.toLocaleString('pt-BR')} acima da faixa (${priceRange.label})`);
    }
  } else {
    totalScore += 25;
    reasons.push(`Aluguel de R$ ${valorImovel.toLocaleString('pt-BR')} (cliente aberto a propostas)`);
  }

  // 5. CÔMODOS (QUARTOS & VAGAS) (Até 20 pontos)
  const minQuartos = parseInt(demanda.quartos || 0, 10);
  const quartosImovel = parseInt(imovel.quartos || 0, 10);

  if (minQuartos > 0) {
    if (quartosImovel >= minQuartos) {
      totalScore += 10;
      reasons.push(`Possui ${quartosImovel} quarto(s) (atende aos ${minQuartos} solicitados)`);
    } else if (quartosImovel > 0) {
      const propScore = Math.max(2, Math.round((quartosImovel / minQuartos) * 6));
      totalScore += propScore;
      warnings.push(`Possui ${quartosImovel} quarto(s) (cliente solicitou no mínimo ${minQuartos})`);
    } else {
      warnings.push(`Quantidade de quartos a confirmar (cliente solicitou ${minQuartos})`);
    }
  } else {
    totalScore += 10;
  }

  const minVagas = parseInt(demanda.vagas || 0, 10);
  const vagasImovel = parseInt(imovel.vagas || 0, 10);

  if (minVagas > 0) {
    if (vagasImovel >= minVagas) {
      totalScore += 10;
      reasons.push(`Possui ${vagasImovel} vaga(s) de garagem`);
    } else {
      warnings.push(`Possui ${vagasImovel} vaga(s) de garagem (cliente precisa de ${minVagas})`);
    }
  } else {
    totalScore += 10;
  }

  const finalScore = Math.min(Math.max(totalScore, 5), 100);

  let level = 'baixa';
  if (finalScore >= 80) level = 'excelente';
  else if (finalScore >= 60) level = 'alta';
  else if (finalScore >= 40) level = 'media';

  return {
    score: finalScore,
    level,
    reasons: [...new Set(reasons)],
    warnings: [...new Set(warnings)]
  };
}

/**
 * Encontra todos os imóveis compatíveis para uma determinada demanda
 * Ordena do maior para o menor score
 */
export function findMatchesForDemand(demanda, allProperties = []) {
  if (!demanda || !Array.isArray(allProperties) || allProperties.length === 0) {
    return [];
  }

  const matches = allProperties
    .map(imovel => {
      const matchResult = calculateMatch(demanda, imovel);
      return {
        imovel,
        ...matchResult
      };
    })
    .sort((a, b) => b.score - a.score);

  return matches;
}

/**
 * Encontra todas as demandas compatíveis para um determinado imóvel recém cadastrado
 */
export function findDemandsForProperty(imovel, allDemands = []) {
  if (!imovel || !Array.isArray(allDemands) || allDemands.length === 0) {
    return [];
  }

  const matches = allDemands
    .filter(d => !['locacao_concluida', 'demanda_encerrada', 'busca_suspensa'].includes(d.status))
    .map(demanda => {
      const matchResult = calculateMatch(demanda, imovel);
      return {
        demanda,
        ...matchResult
      };
    })
    .sort((a, b) => b.score - a.score);

  return matches;
}

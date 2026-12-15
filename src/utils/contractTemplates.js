// Modelos oficiais de contratos da Araújo Imóveis (Caratinga, MG)
// 1) Contrato de locação residencial (Proprietário e inquilino)
// 2) Contrato de administração de locação (Proprietário e Araújo Imóveis)

export const CONTRACT_TYPES = {
  LOCACAO_RESIDENCIAL: 'locacao_residencial',
  ADMINISTRACAO_LOCACAO: 'administracao_locacao'
};

export const CONTRACT_TYPE_META = {
  [CONTRACT_TYPES.LOCACAO_RESIDENCIAL]: {
    id: CONTRACT_TYPES.LOCACAO_RESIDENCIAL,
    title: 'Contrato de Locação Residencial',
    subtitle: 'Proprietário e Inquilino',
    shortLabel: 'Locação Residencial',
    accent: '#3b82f6'
  },
  [CONTRACT_TYPES.ADMINISTRACAO_LOCACAO]: {
    id: CONTRACT_TYPES.ADMINISTRACAO_LOCACAO,
    title: 'Contrato de Administração de Locação',
    subtitle: 'Proprietário e Araújo Imóveis',
    shortLabel: 'Administração de Locação',
    accent: '#10b981'
  }
};

export function getDefaultLocacaoData() {
  const today = new Date().toISOString().split('T')[0];
  return {
    incluirAvisoMinuta: false,
    // 1. Partes e imóvel
    locadorNome: '',
    locadorDocumento: '',
    locadorQualificacao: '',
    locadorEnderecoEmail: '',
    locatarioNome: '',
    locatarioDocumento: '',
    locatarioQualificacao: '',
    locatarioEnderecoEmail: '',
    representanteAdministradora: 'Luciano Araújo, sócio-administrador, conforme contrato social',
    imovelEndereco: '',
    imovelDetalhes: '',
    // 2. Quadro da locação
    dataInicio: today,
    dataFim: '',
    prazoMeses: '12',
    dataEntregaChaves: today,
    valorAluguel: '',
    vencimento: 'Dia 10 de cada mês (mês vencido)',
    primeiroAluguel: 'Proporcional aos dias de uso até o primeiro vencimento',
    canalPagamento: 'PIX CNPJ 21.477.727/0001-34 ou boleto emitido pela Administradora',
    reajusteAnual: 'IGP-M ou IPCA (menor índice vigente) na data-base anual',
    encargos: 'IPTU proporcional e seguro contra incêndio conforme previsão expressa',
    mora: 'Multa moratória de 10%, juros de 1% ao mês e correção monetária',
    multaDevolucaoAntecipada: '3 (três) aluguéis vigentes, proporcional ao tempo restante',
    // 4. Garantia locatícia
    modalidadeGarantia: 'Caução em dinheiro',
    valorCaucao: '',
    prazoDevolucaoCaucao: '30 dias após a entrega das chaves e quitação final',
    // 5. Água, energia, conservação e vistoria
    prazoTitularidade: '10 (dez) dias úteis',
    prazoDivergenciasLaudo: '5 (cinco) dias corridos',
    // 7. Comunicações
    contatoLocador: '',
    contatoLocatario: '',
    emailAdministradora: 'araujoimoveis.caratinga@gmail.com',
    // Assinaturas
    dataAssinatura: today,
    testemunha1: '',
    testemunha2: ''
  };
}

export function getDefaultAdministracaoData() {
  const today = new Date().toISOString().split('T')[0];
  return {
    incluirAvisoMinuta: false,
    // 1. Partes e imóvel
    contratanteNome: '',
    contratanteDocumento: '',
    contratanteQualificacao: '',
    contratanteEnderecoEmail: '',
    representanteAdministradora: 'Luciano Araújo, sócio-administrador, conforme contrato social',
    imovelEndereco: '',
    imovelDetalhes: '',
    // 2. Quadro de condições comerciais
    aluguelAutorizado: '',
    prazoLocacao: '12 meses (ou conforme proposta aprovada)',
    garantiaOferecer: 'Caução em dinheiro (até 3 aluguéis) ou Sem garantia, mediante autorização escrita',
    intermediacao: '100% do primeiro aluguel na assinatura do contrato de locação',
    administracao: '10% sobre o valor mensal recebido de aluguel a partir do 2º mês',
    repasseDiasUteis: '5',
    vigencia: 'A partir da assinatura, pelo prazo indeterminado enquanto durar a gestão',
    avisoEncerramento: '30 dias de antecedência por escrito',
    // 4. Recebimento, prestação de contas e repasse
    vistoriaEntrada: 'Incluída na taxa de intermediação',
    vistoriaSaida: 'Incluída na administração mensal',
    // 5. Manutenção, vistorias e chaves
    limiteUrgencia: '500,00',
    procedimentoUrgencia: 'execução imediata com envio de fotos e nota fiscal ao proprietário',
    // 6. Encerramento e transição
    multaAdministracao: 'Não aplicável, desde que respeitado o aviso prévio de 30 dias',
    // 7. Comunicações
    emailAdministradora: 'araujoimoveis.caratinga@gmail.com',
    canalProprietario: '',
    // Assinaturas
    dataAssinatura: today,
    testemunha1: '',
    testemunha2: ''
  };
}

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDate(iso) {
  if (!iso) return '[DATA]';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return iso;
}

function valOr(val, placeholder) {
  const s = String(val || '').trim();
  return s ? esc(s) : `<span class="placeholder">${esc(placeholder)}</span>`;
}

export function renderContractDocumentHtml(type, fields = {}) {
  const f = fields || {};
  const isMinuta = Boolean(f.incluirAvisoMinuta);

  if (type === CONTRACT_TYPES.ADMINISTRACAO_LOCACAO) {
    const contratanteFull = [
      f.contratanteNome,
      f.contratanteDocumento,
      f.contratanteQualificacao,
      f.contratanteEnderecoEmail
    ].filter(Boolean).join(', ');
    const imovelFull = [f.imovelEndereco, f.imovelDetalhes].filter(Boolean).join(' — ');

    return `
      <div class="doc-sheet">
        <div class="doc-kicker">ARAÚJO IMÓVEIS / CARATINGA, MG</div>
        <h1 class="doc-title">Contrato de administração de locação</h1>
        <p class="doc-subtitle">Proprietário e Araújo Imóveis</p>
        ${isMinuta ? `<p class="doc-warning"><strong>MINUTA PARA REVISÃO. NÃO ASSINAR.</strong> Confirmar endereço contratual e poderes do representante. Preencher condições comerciais e retirar este aviso somente após revisão jurídica.</p>` : ''}

        <h2>1. Partes e imóvel</h2>
        <p><strong>CONTRATANTE (PROPRIETÁRIO):</strong> ${valOr(contratanteFull, '[NOME OU RAZÃO SOCIAL, CPF OU CNPJ, QUALIFICAÇÃO, ENDEREÇO E E-MAIL]')}.</p>
        <p><strong>CONTRATADA (ADMINISTRADORA):</strong> LUCIANO.ARAUJO.IMOVEIS LTDA (Araújo Imóveis), CNPJ 21.477.727/0001-34, CRECI-MG nº 8.993-J, com endereço cadastral na Av. Olegário Maciel, nº 82, sala 104, Centro, Caratinga/MG, CEP 35300-365, neste ato por ${valOr(f.representanteAdministradora, '[NOME COMPLETO, QUALIFICAÇÃO E FUNDAMENTO DOS PODERES DO REPRESENTANTE]')}.</p>
        <p><strong>IMÓVEL:</strong> ${valOr(imovelFull, '[ENDEREÇO COMPLETO, MATRÍCULA E CARTÓRIO, UNIDADE, VAGAS E ACESSÓRIOS]')}. O CONTRATANTE declara ser titular ou estar habilitado a locar o imóvel e entregará os documentos que comprovem seus poderes e as informações necessárias para a locação.</p>

        <h2>2. Quadro de condições comerciais</h2>
        <p>Aluguel autorizado: ${valOr(f.aluguelAutorizado, '[VALOR OU FAIXA]')}. Prazo da locação: ${valOr(f.prazoLocacao, '[PRAZO]')}. Garantia a oferecer: ${valOr(f.garantiaOferecer, '[MODALIDADE ÚNICA OU SEM GARANTIA, MEDIANTE AUTORIZAÇÃO ESCRITA]')}.</p>
        <p>Intermediação: ${valOr(f.intermediacao, '[VALOR OU PERCENTUAL, BASE DE CÁLCULO, FATO GERADOR E VENCIMENTO]')}. Administração: ${valOr(f.administracao, '[VALOR OU PERCENTUAL, BASE DE CÁLCULO E INÍCIO]')}. Ambas são devidas pelo CONTRATANTE, conforme as condições preenchidas pelas partes.</p>
        <p>Repasse: ${valOr(f.repasseDiasUteis, '[NÚMERO]')} dias úteis após a confirmação do recebimento, na conta de titularidade indicada pelo CONTRATANTE por canal verificado. Vigência: ${valOr(f.vigencia, '[INÍCIO E PRAZO]')}. Aviso para encerramento da administração: ${valOr(f.avisoEncerramento, '[PRAZO]')}.</p>

        <h2>3. Serviços e limites da autorização</h2>
        <p>A ADMINISTRADORA poderá anunciar o imóvel, organizar visitas, coletar os dados necessários à análise cadastral, preparar as minutas, coordenar as vistorias, receber aluguéis, emitir recibos discriminados, prestar contas e fazer cobrança extrajudicial. O anúncio deve refletir as características e as condições aprovadas pelo PROPRIETÁRIO.</p>
        <p>A ADMINISTRADORA só assinará o contrato de locação ou aditivos em nome do PROPRIETÁRIO se houver poderes expressos e válidos para o ato. Exigem autorização escrita a alteração de aluguel, prazo ou garantia, a concessão de descontos, a celebração de acordos, a renúncia de créditos e a contratação de reparos fora do limite aprovado. O presente instrumento não autoriza venda nem representação judicial.</p>

        <h2>4. Recebimento, prestação de contas e repasse</h2>
        <p>A ADMINISTRADORA enviará demonstrativo mensal com valores recebidos, honorários, despesas autorizadas e saldo líquido. Deduzirá apenas os valores previstos neste contrato ou aprovados por escrito, com identificação no demonstrativo. Comunicará atrasos e medidas de cobrança. Não há adiantamento, garantia de rentabilidade ou obrigação de repassar aluguel não recebido.</p>
        <p>Despesas de análise cadastral e eventual custo adicional de vistoria ou outro serviço serão tratados com o PROPRIETÁRIO antes da cobrança, sem cobrança duplicada do que já estiver incluído. Vistoria de entrada: ${valOr(f.vistoriaEntrada, '[INCLUÍDA OU CONDIÇÕES]')}. Vistoria de saída: ${valOr(f.vistoriaSaida, '[INCLUÍDA OU CONDIÇÕES]')}. Serviços advocatícios ficam fora deste contrato.</p>

        <h2>5. Manutenção, vistorias e chaves</h2>
        <p>O PROPRIETÁRIO entregará o imóvel em condições de uso e responderá pelos reparos e encargos que lhe competirem. A ADMINISTRADORA encaminhará as ocorrências e solicitará autorização escrita antes de contratar despesas. Em urgência para evitar agravamento de dano ou risco a pessoas, aplicam-se o limite de R$ ${valOr(f.limiteUrgencia, '[VALOR]')} e o procedimento ${valOr(f.procedimentoUrgencia, '[PROCEDIMENTO]')}, com comunicação imediata e comprovação da despesa.</p>
        <p>A ADMINISTRADORA registrará a entrega e a devolução das chaves. Receber as chaves não dá quitação automática de débitos ou danos; a apuração será documentada à parte, sem condicionar o recebimento à aceitação de vistoria ou à realização prévia de reparos.</p>
        <p>Água e energia: a ADMINISTRADORA pode orientar e acompanhar protocolos. Para representar o PROPRIETÁRIO perante a Copasa ou a Cemig, usará procuração específica e só praticará os atos descritos nela. Este contrato não autoriza a representação do LOCATÁRIO nem a assunção, negociação ou confissão de débitos.</p>

        <h2>6. Encerramento e transição</h2>
        <p>O encerramento da administração não encerra a locação. Na transição, a ADMINISTRADORA entregará ao PROPRIETÁRIO o acerto de valores, os documentos de sua competência e o inventário de chaves e pendências. O locatário será orientado, por canal verificável, sobre a nova forma de contato e pagamento. Eventual multa da administração: ${valOr(f.multaAdministracao, '[NÃO APLICÁVEL OU HIPÓTESE, BASE E LIMITE A APROVAR]')}.</p>

        <h2>7. Comunicações e proteção de dados</h2>
        <p>Canais da Araújo: (33) 3040-0919 e ${valOr(f.emailAdministradora, '[E-MAIL OPERACIONAL CONFIRMADO]')}. Canal do PROPRIETÁRIO: ${valOr(f.canalProprietario, '[E-MAIL OU OUTRO CANAL]')}. Para atos que exigem prova de ciência, utilizar meio que permita demonstrar o recebimento. Os dados serão usados para cadastro, execução e obrigações ligadas à locação, com acesso limitado e compartilhamento apenas na medida necessária e legalmente autorizada.</p>
        <p>Aplica-se a legislação brasileira. Fica indicado o foro de Caratinga/MG, quando admitido pela legislação aplicável e sem afastar competência obrigatória.</p>

        <h2>Assinaturas</h2>
        <p>Caratinga/MG, ${esc(fmtDate(f.dataAssinatura))}.</p>

        <div class="sig-block">
          <div class="sig-line"></div>
          <div class="sig-label">${valOr(f.contratanteNome, '[NOME DO PROPRIETÁRIO OU REPRESENTANTE]')} / CONTRATANTE</div>
        </div>

        <div class="sig-block">
          <div class="sig-line"></div>
          <div class="sig-label">${valOr(f.representanteAdministradora, '[REPRESENTANTE COM PODERES]')} / ARAÚJO IMÓVEIS</div>
        </div>

        <div class="witness-block">
          <div>Testemunha 1: ${valOr(f.testemunha1, '[NOME, CPF E ASSINATURA]')}</div>
          <div>Testemunha 2: ${valOr(f.testemunha2, '[NOME, CPF E ASSINATURA]')}</div>
        </div>
      </div>
    `;
  }

  // Modelo 1: Contrato de Locação Residencial (Proprietário e Inquilino)
  const locadorFull = [f.locadorNome, f.locadorDocumento, f.locadorQualificacao, f.locadorEnderecoEmail].filter(Boolean).join(', ');
  const locatarioFull = [f.locatarioNome, f.locatarioDocumento, f.locatarioQualificacao, f.locatarioEnderecoEmail].filter(Boolean).join(', ');
  const imovelFull = [f.imovelEndereco, f.imovelDetalhes].filter(Boolean).join(' — ');
  const isSemGarantia = String(f.modalidadeGarantia || '').toLowerCase().includes('sem garantia');

  return `
    <div class="doc-sheet">
      <div class="doc-kicker">ARAÚJO IMÓVEIS / CARATINGA, MG</div>
      <h1 class="doc-title">Contrato de locação residencial</h1>
      <p class="doc-subtitle">Proprietário e inquilino</p>
      ${isMinuta ? `<p class="doc-warning"><strong>MINUTA PARA REVISÃO. NÃO ASSINAR.</strong> Conferir os dados do imóvel, o prazo, os encargos e a modalidade de garantia. Manter somente a opção de garantia efetivamente escolhida e completar os campos antes da revisão jurídica.</p>` : ''}

      <h2>1. Partes e imóvel</h2>
      <p><strong>LOCADOR (PROPRIETÁRIO):</strong> ${valOr(locadorFull, '[NOME OU RAZÃO SOCIAL, CPF OU CNPJ, QUALIFICAÇÃO, ENDEREÇO E E-MAIL]')}.</p>
      <p><strong>LOCATÁRIO (INQUILINO):</strong> ${valOr(locatarioFull, '[NOME OU RAZÃO SOCIAL, CPF OU CNPJ, QUALIFICAÇÃO, ENDEREÇO E E-MAIL]')}.</p>
      <p><strong>ADMINISTRADORA:</strong> LUCIANO.ARAUJO.IMOVEIS LTDA (Araújo Imóveis), CNPJ 21.477.727/0001-34, CRECI-MG nº 8.993-J, com endereço cadastral na Av. Olegário Maciel, nº 82, sala 104, Centro, Caratinga/MG, CEP 35300-365, neste ato por ${valOr(f.representanteAdministradora, '[NOME COMPLETO, QUALIFICAÇÃO E FUNDAMENTO DOS PODERES DO REPRESENTANTE]')}. A ADMINISTRADORA atua na gestão em nome do LOCADOR, conforme o mandato concedido. Só assina pelo LOCADOR se houver poderes expressos. Não assume a posição de locadora ou garantidora.</p>
      <p><strong>IMÓVEL:</strong> ${valOr(imovelFull, '[ENDEREÇO COMPLETO, UNIDADE, MATRÍCULA, CARTÓRIO, VAGAS E ACESSÓRIOS]')}. Destinação exclusivamente residencial. Integra este contrato o laudo de vistoria inicial, com registro das condições do imóvel e dos itens entregues.</p>

      <h2>2. Quadro da locação</h2>
      <p>Início: ${esc(fmtDate(f.dataInicio))}. Fim: ${esc(fmtDate(f.dataFim))}. Prazo: ${valOr(f.prazoMeses, '[MESES]')} meses. Data de entrega das chaves: ${esc(fmtDate(f.dataEntregaChaves))}. Aluguel mensal: R$ ${valOr(f.valorAluguel, '[VALOR]')}. Vencimento: ${valOr(f.vencimento, '[DIA E COMPETÊNCIA]')}. Primeiro aluguel: ${valOr(f.primeiroAluguel, '[PERÍODO E CRITÉRIO PROPORCIONAL, SE APLICÁVEL]')}.</p>
      <p>Pagamento por ${valOr(f.canalPagamento, '[CANAL OFICIAL]')}. Reajuste anual: ${valOr(f.reajusteAnual, '[ÍNDICE E DATA-BASE]')}. Encargos: ${valOr(f.encargos, '[DISCRIMINAR IPTU E SEGURO, SE HOUVER TRANSFERÊNCIA EXPRESSA]')}. Mora: ${valOr(f.mora, '[MULTA, JUROS E CRITÉRIO, SUJEITOS À REVISÃO]')}. Multa-base por devolução antecipada: ${valOr(f.multaDevolucaoAntecipada, '[VALOR OU NÚMERO DE ALUGUÉIS, PROPORCIONAL AO TEMPO RESTANTE]')}.</p>

      <h2>3. Aluguel, encargos e recibos</h2>
      <p>O LOCATÁRIO pagará o aluguel e os encargos a seu cargo nos vencimentos do quadro. O LOCADOR, por si ou pela ADMINISTRADORA, fornecerá recibo discriminado. A troca de dados de pagamento deverá ser confirmada em canal oficial. Não haverá cobrança antecipada de aluguel fora das hipóteses legais.</p>
      <p>O LOCATÁRIO pagará os consumos individuais e as despesas ordinárias de condomínio. O LOCADOR pagará as despesas extraordinárias de condomínio e as taxas de administração e intermediação, inclusive despesas necessárias à verificação de idoneidade. Impostos, taxas do imóvel e seguro complementar contra incêndio ficam com o LOCADOR, salvo transferência expressa indicada no quadro e admitida em lei.</p>

      <h2>4. Garantia locatícia</h2>
      <p>Modalidade escolhida: ${valOr(f.modalidadeGarantia, '[CAUÇÃO EM DINHEIRO OU SEM GARANTIA]')}. Não acumular modalidades.</p>
      ${!isSemGarantia ? `<p>Se houver caução em dinheiro: R$ ${valOr(f.valorCaucao, '[VALOR]')}, limitado ao equivalente a três aluguéis, com depósito em caderneta de poupança e comprovante ao LOCATÁRIO. Encerrada a locação, o saldo e os rendimentos pertencentes ao LOCATÁRIO serão devolvidos após o acerto documentado, no prazo de ${valOr(f.prazoDevolucaoCaucao, '[PRAZO A PREENCHER]')}. Compensações deverão ser discriminadas, comprovadas e tratadas conforme as condições aprovadas e a lei.</p>` : ''}

      <h2>5. Água, energia, conservação e vistoria</h2>
      <p>Havendo contas individualizadas, o LOCATÁRIO solicitará a titularidade em seu nome após a entrega das chaves, em até ${valOr(f.prazoTitularidade, '[PRAZO PARA PROTOCOLAR]')}, e enviará os protocolos à ADMINISTRADORA. Na saída, comunicará a devolução e solicitará o encerramento ou alteração cabível pelos canais da concessionária. Para pedido em seu nome feito por terceiro, assinará autorização específica na forma aceita pela concessionária. Registrar leituras de entrada e saída quando disponíveis. Contas coletivas seguem o rateio aplicável.</p>
      <p>O LOCADOR entregará o imóvel em condições de servir ao uso contratado e responderá por vícios anteriores à locação e pelos reparos de sua responsabilidade. O LOCATÁRIO conservará o imóvel, comunicará defeitos e responderá pelos danos que causar ou que forem causados por pessoas sob sua responsabilidade, ressalvado o desgaste normal.</p>
      <p>As partes receberão o laudo inicial e poderão registrar divergências em ${valOr(f.prazoDivergenciasLaudo, '[PRAZO]')}, pelo canal indicado, sem prejuízo da comunicação de vícios identificados posteriormente. Obras e alterações dependem de autorização escrita do LOCADOR, observada a lei. Cessão, sublocação ou empréstimo exigem consentimento escrito prévio.</p>

      <h2>6. Prazo, devolução e acerto final</h2>
      <p>Se o LOCATÁRIO devolver o imóvel antes de terminar o prazo determinado, a multa prevista no quadro será proporcional ao período restante, ressalvadas as dispensas legais. Na locação por prazo indeterminado, o LOCATÁRIO dará aviso escrito com pelo menos 30 dias de antecedência, conforme o art. 6º da Lei nº 8.245/1991. A prorrogação e a retomada pelo LOCADOR obedecem às regras aplicáveis ao prazo pactuado, inclusive aos arts. 46 e 47.</p>
      <p>A devolução será comprovada por recibo com data e indicação das chaves e controles. O recebimento não depende de assinar laudo de vistoria de saída nem de executar reparos previamente. A vistoria comparativa e o acerto discriminado de débitos e danos serão tratados à parte; o recibo de chaves não equivale a quitação geral.</p>

      <h2>7. Comunicações, dados e foro</h2>
      <p>Canais confirmados: LOCADOR ${valOr(f.contatoLocador, '[CONTATO]')}, LOCATÁRIO ${valOr(f.contatoLocatario, '[CONTATO]')}, ADMINISTRADORA (33) 3040-0919 e ${valOr(f.emailAdministradora, '[E-MAIL OPERACIONAL CONFIRMADO]')}. Notificações que exigem prova de ciência serão feitas por meio legalmente adequado e verificável. Dados pessoais serão tratados na medida necessária à locação e às obrigações legais, sem divulgação indevida.</p>
      <p>Fica indicado o foro de Caratinga/MG, quando admitido pela legislação aplicável. Anexos: laudo de vistoria inicial e fotos, termo de entrega de chaves e, se houver, comprovante de garantia e instrumento de representação.</p>

      <h2>Assinaturas</h2>
      <p>Caratinga/MG, ${esc(fmtDate(f.dataAssinatura))}.</p>

      <div class="sig-block">
        <div class="sig-line"></div>
        <div class="sig-label">${valOr(f.locadorNome, '[NOME DO LOCADOR OU REPRESENTANTE COM PODERES]')} / LOCADOR</div>
      </div>

      <div class="sig-block">
        <div class="sig-line"></div>
        <div class="sig-label">${valOr(f.locatarioNome, '[NOME DO LOCATÁRIO]')} / LOCATÁRIO</div>
      </div>

      <div class="witness-block">
        <div>Testemunha 1: ${valOr(f.testemunha1, '[NOME, CPF E ASSINATURA]')}</div>
        <div>Testemunha 2: ${valOr(f.testemunha2, '[NOME, CPF E ASSINATURA]')}</div>
      </div>
    </div>
  `;
}

export function openPrintableContract(title, bodyHtml, isMinuta = false) {
  const w = window.open('', '_blank', 'width=900,height=980');
  if (!w) return;
  w.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${esc(title)} — Araújo Imóveis</title>
  <style>
    @page { size: A4; margin: 18mm 20mm; }
    body { font-family: Georgia, "Times New Roman", serif; color: #0f172a; margin: 0; padding: 24px; background: #ffffff; line-height: 1.52; font-size: 13px; }
    .doc-sheet { max-width: 760px; margin: 0 auto; }
    .doc-kicker { font-family: Arial, Helvetica, sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; color: #1e3a5f; margin-bottom: 6px; }
    .doc-title { font-family: Arial, Helvetica, sans-serif; font-size: 23px; font-weight: 800; color: #0b2545; margin: 0 0 4px 0; }
    .doc-subtitle { font-style: italic; color: #334155; margin: 0 0 14px 0; font-size: 13.5px; }
    .doc-warning { background: #f8fafc; border-left: 3px solid #1e3a5f; padding: 8px 12px; margin: 0 0 14px 0; font-size: 12px; }
    h2 { font-family: Arial, Helvetica, sans-serif; font-size: 13.5px; font-weight: 800; color: #0b2545; margin: 16px 0 6px 0; }
    p { margin: 0 0 8px 0; text-align: justify; }
    .placeholder { color: #1d4ed8; font-weight: 600; }
    .sig-block { margin-top: 34px; max-width: 460px; }
    .sig-line { border-bottom: 1px solid #0f172a; height: 22px; margin-bottom: 4px; }
    .sig-label { font-size: 12px; color: #1e293b; }
    .witness-block { margin-top: 22px; font-size: 12px; line-height: 1.8; }
    .doc-footer { margin-top: 28px; text-align: right; font-family: Arial, Helvetica, sans-serif; font-size: 10.5px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 8px; }
  </style>
</head>
<body>
  ${bodyHtml}
  <div class="doc-footer">${isMinuta ? 'MINUTA PARA REVISÃO • ' : ''}ARAÚJO IMÓVEIS • CRECI-MG nº 8.993-J</div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
  w.document.close();
}

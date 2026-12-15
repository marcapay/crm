import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  CONTRACT_TYPES,
  CONTRACT_TYPE_META,
  getDefaultLocacaoData,
  getDefaultAdministracaoData,
  renderContractDocumentHtml,
  openPrintableContract
} from '../utils/contractTemplates';
import {
  FileSignature,
  FileText,
  Building2,
  Plus,
  Search,
  Eye,
  Edit3,
  Printer,
  Trash2,
  X,
  CheckCircle2,
  Save,
  RefreshCw,
  UserCheck,
  KeyRound,
  Briefcase,
  ExternalLink,
  Upload,
  Paperclip
} from 'lucide-react';

const STATUS_OPTIONS = [
  'Ativo',
  'Aguardando Assinatura',
  'Minuta / Revisão',
  'Encerrado'
];

function getStatusBadgeStyle(status) {
  const s = String(status || 'Ativo').toLowerCase();
  if (s.includes('ativo') || s.includes('vigente')) {
    return { bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.3)', color: '#34d399' };
  }
  if (s.includes('aguard') || s.includes('minuta') || s.includes('revis')) {
    return { bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.3)', color: '#fbbf24' };
  }
  return { bg: 'rgba(148, 163, 184, 0.12)', border: 'rgba(148, 163, 184, 0.3)', color: 'var(--text-secondary)' };
}

function formatBRL(val) {
  const num = typeof val === 'number'
    ? val
    : parseFloat(String(val || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return String(val || '—');
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);
}

function getRealContractAttachment(contract) {
  if (!contract) return null;
  if (contract.contractFile?.dataUrl) {
    return {
      name: contract.contractFile.name || 'Contrato Assinado.pdf',
      url: contract.contractFile.dataUrl,
      isDataUrl: String(contract.contractFile.dataUrl).startsWith('data:'),
      isPdf: String(contract.contractFile.type || '').includes('pdf') || String(contract.contractFile.dataUrl).startsWith('data:application/pdf'),
      isImage: String(contract.contractFile.type || '').startsWith('image/') || String(contract.contractFile.dataUrl).startsWith('data:image/')
    };
  }
  const docs = Array.isArray(contract.documents) ? contract.documents : [];
  for (const d of docs) {
    const rawUrl = d?.fileBase64 || d?.url || '';
    if (rawUrl && rawUrl !== '#') {
      const isDataUrl = String(rawUrl).startsWith('data:');
      const isPdf = String(rawUrl).startsWith('data:application/pdf') || /\.pdf(\?|$)/i.test(String(rawUrl));
      const isImage = String(rawUrl).startsWith('data:image/') || /\.(png|jpe?g|webp)(\?|$)/i.test(String(rawUrl));
      return {
        name: d.title || 'Contrato Assinado',
        type: d.type || 'Documento do Contrato',
        date: d.date || '',
        size: d.size || '',
        url: rawUrl,
        isDataUrl,
        isPdf,
        isImage
      };
    }
  }
  return null;
}

function mapLegacyContractToUnified(c, sourceLabel, usersList = []) {
  const isAdmin = String(c.tipo || c.type || '').toLowerCase().includes('admin');
  const type = isAdmin ? CONTRACT_TYPES.ADMINISTRACAO_LOCACAO : CONTRACT_TYPES.LOCACAO_RESIDENCIAL;
  const rentNum = Number(c.rentValue || c.valor || 0);
  const rentStr = rentNum > 0
    ? rentNum.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : String(c.rentValue || c.valor || '');
  const ownerName = c.ownerName || c.proprietario || '';
  const tenantName = c.tenantName || c.cliente || '';
  const propertyName = c.propertyName || c.imovelTitulo || c.imovelCodigo || '';

  // Busca dados completos (CPF, RG, telefone, endereço) do proprietário e inquilino na base de usuários
  const findUser = (id, email, name) => (usersList || []).find(u =>
    (id && u.id === id) ||
    (email && u.email && u.email.toLowerCase() === String(email).toLowerCase()) ||
    (name && u.name && u.name.toLowerCase() === String(name).toLowerCase())
  ) || {};

  const ownerUser = findUser(c.ownerId, c.ownerEmail, ownerName);
  const tenantUser = findUser(c.tenantId, c.tenantEmail, tenantName);

  const ownerDoc = [ownerUser.cpf ? `CPF ${ownerUser.cpf}` : '', ownerUser.rg ? `RG ${ownerUser.rg}` : ''].filter(Boolean).join(', ');
  const ownerAddrEmail = [ownerUser.address, c.ownerEmail || ownerUser.email].filter(Boolean).join(' • ');
  const tenantFullName = c.coTenantName ? `${tenantName} e ${c.coTenantName}` : tenantName;
  const tenantDoc = [tenantUser.cpf ? `CPF ${tenantUser.cpf}` : '', tenantUser.rg ? `RG ${tenantUser.rg}` : ''].filter(Boolean).join(', ');
  const tenantAddrEmail = [tenantUser.address, c.tenantEmail || tenantUser.email].filter(Boolean).join(' • ');

  const fields = isAdmin
    ? {
        ...getDefaultAdministracaoData(),
        contratanteNome: ownerName,
        contratanteDocumento: ownerDoc,
        contratanteEnderecoEmail: ownerAddrEmail,
        imovelEndereco: propertyName,
        aluguelAutorizado: rentStr ? `R$ ${rentStr}` : '',
        prazoLocacao: c.durationMonths ? `${c.durationMonths} meses` : '12 meses',
        administracao: c.admFeePercent ? `${c.admFeePercent}% sobre o valor mensal recebido de aluguel` : '10% sobre o valor mensal recebido de aluguel',
        canalProprietario: [ownerUser.phone, c.ownerEmail || ownerUser.email].filter(Boolean).join(' • '),
        dataAssinatura: c.startDate || c.dataInicio || new Date().toISOString().split('T')[0]
      }
    : {
        ...getDefaultLocacaoData(),
        locadorNome: ownerName,
        locadorDocumento: ownerDoc,
        locadorEnderecoEmail: ownerAddrEmail,
        locatarioNome: tenantFullName,
        locatarioDocumento: tenantDoc,
        locatarioEnderecoEmail: tenantAddrEmail,
        imovelEndereco: propertyName,
        valorAluguel: rentStr,
        prazoMeses: c.durationMonths ? String(c.durationMonths) : '12',
        vencimento: c.dueDateDay ? `Dia ${c.dueDateDay} de cada mês` : 'Dia 10 de cada mês',
        reajusteAnual: c.adjustmentIndex || 'IGP-M / IPCA (anual)',
        modalidadeGarantia: c.guarantee || 'Sem garantia',
        contatoLocador: [ownerUser.phone, c.ownerEmail || ownerUser.email].filter(Boolean).join(' • '),
        contatoLocatario: [tenantUser.phone, c.tenantEmail || tenantUser.email].filter(Boolean).join(' • '),
        dataInicio: c.startDate || c.dataInicio || '',
        dataFim: c.endDate || c.dataFim || '',
        dataEntregaChaves: c.startDate || c.dataInicio || '',
        dataAssinatura: c.startDate || c.dataInicio || new Date().toISOString().split('T')[0]
      };

  return {
    id: c.id,
    numeroContrato: c.contractNumber || c.numeroContrato || c.imovelCodigo || 'ATIVO',
    type,
    status: c.status === 'vigente' ? 'Ativo' : (c.status || 'Ativo'),
    imovelCodigo: c.imovelCodigo || '',
    imovelTitulo: propertyName,
    proprietario: ownerName,
    inquilino: tenantFullName,
    valor: c.rentValue || c.valor || '',
    dataInicio: c.startDate || c.dataInicio || '',
    dataFim: c.endDate || c.dataFim || '',
    documents: Array.isArray(c.documents) ? c.documents : [],
    contractFile: c.contractFile || null,
    fields,
    isLegacySeed: true,
    sourceLabel
  };
}

export default function Contratos() {
  const {
    contracts: portalContracts = [],
    imoveisContratos = [],
    properties = [],
    fichasVisita = [],
    systemUsers = [],
    profile
  } = useApp();

  const [cloudContracts, setCloudContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [notice, setNotice] = useState('');

  // Modal de criação/edição
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState('form'); // 'form' | 'preview'
  const [editingId, setEditingId] = useState('');
  const [editorType, setEditorType] = useState(CONTRACT_TYPES.LOCACAO_RESIDENCIAL);
  const [editorStatus, setEditorStatus] = useState('Ativo');
  const [editorNumber, setEditorNumber] = useState('');
  const [editorPropertyCode, setEditorPropertyCode] = useState('');
  const [formFields, setFormFields] = useState(getDefaultLocacaoData());
  const [isSaving, setIsSaving] = useState(false);

  // Modal de visualização rápida
  const [viewingContract, setViewingContract] = useState(null);

  const loadCloudContracts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users?type=contracts&_t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data?.contracts)) {
        setCloudContracts(data.contracts);
      }
    } catch (err) {
      console.error('Erro ao carregar contratos:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCloudContracts();
  }, [loadCloudContracts]);

  // Lista de imóveis disponíveis no CRM para preenchimento rápido
  const crmPropertiesList = useMemo(() => {
    const map = new Map();
    [...(properties || []), ...(fichasVisita || [])].forEach(p => {
      if (!p) return;
      const code = String(p.code || p.codigoImovel || '').trim().toUpperCase();
      const key = code || p.id;
      if (!key || map.has(key)) return;
      map.set(key, {
        id: p.id || key,
        code: code || '',
        title: p.title || p.tituloImovel || `${p.type || p.tipoImovel || 'Imóvel'} ${p.neighborhood || p.bairroImovel || ''}`.trim(),
        address: p.address || p.enderecoImovel || `${p.neighborhood || p.bairroImovel || ''}, ${p.city || p.cidadeImovel || 'Caratinga'} - MG`,
        ownerName: p.ownerName || p.nomeProprietario || '',
        ownerPhone: p.ownerPhone || p.telefoneProprietario || '',
        price: p.price || p.rentValue || p.valorImovel || p.valorPretendidoAluguel || ''
      });
    });
    return Array.from(map.values());
  }, [properties, fichasVisita]);

  // Unifica contratos da nuvem + contratos já ativos no CRM (sem duplicar por ID)
  const allContracts = useMemo(() => {
    const map = new Map();

    // 1. Contratos salvos na nuvem (têm prioridade caso um contrato ativo tenha sido editado)
    (cloudContracts || []).forEach(c => {
      if (!c || !c.id) return;
      map.set(c.id, { ...c, isLegacySeed: false });
    });

    // 2. Contratos já ativos do portal (Patricia/Felipe, Genadir/Elisabeth, etc.)
    (portalContracts || []).forEach(c => {
      if (!c || !c.id || map.has(c.id)) return;
      map.set(c.id, mapLegacyContractToUnified(c, 'Contrato Ativo', systemUsers));
    });

    // 3. Contratos do ciclo de vida de imóveis
    (imoveisContratos || []).forEach(c => {
      if (!c || !c.id || map.has(c.id)) return;
      map.set(c.id, mapLegacyContractToUnified(c, 'Contrato Ativo', systemUsers));
    });

    return Array.from(map.values());
  }, [cloudContracts, portalContracts, imoveisContratos, systemUsers]);

  const kpis = useMemo(() => {
    const total = allContracts.length;
    const ativos = allContracts.filter(c => String(c.status || '').toLowerCase().includes('ativo') || String(c.status || '').toLowerCase().includes('vigente')).length;
    const locacao = allContracts.filter(c => c.type === CONTRACT_TYPES.LOCACAO_RESIDENCIAL).length;
    const admin = allContracts.filter(c => c.type === CONTRACT_TYPES.ADMINISTRACAO_LOCACAO).length;
    return { total, ativos, locacao, admin };
  }, [allContracts]);

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allContracts.filter(c => {
      if (typeFilter !== 'todos' && c.type !== typeFilter) return false;
      if (statusFilter !== 'Todos' && String(c.status || 'Ativo') !== statusFilter) return false;
      if (!q) return true;
      return [
        c.numeroContrato,
        c.imovelCodigo,
        c.imovelTitulo,
        c.proprietario,
        c.inquilino,
        c.fields?.locadorNome,
        c.fields?.locatarioNome,
        c.fields?.contratanteNome,
        c.fields?.imovelEndereco
      ].some(v => String(v || '').toLowerCase().includes(q));
    });
  }, [allContracts, search, typeFilter, statusFilter]);

  const openNewContract = (type) => {
    const prefix = type === CONTRACT_TYPES.ADMINISTRACAO_LOCACAO ? 'ADM' : 'LOC';
    setEditingId('');
    setEditorType(type);
    setEditorStatus('Ativo');
    setEditorNumber(`${prefix}-${String(Date.now()).slice(-5)}`);
    setEditorPropertyCode('');
    setFormFields(
      type === CONTRACT_TYPES.ADMINISTRACAO_LOCACAO
        ? getDefaultAdministracaoData()
        : getDefaultLocacaoData()
    );
    setEditorTab('form');
    setEditorOpen(true);
  };

  const openEditContract = (contract) => {
    const type = contract.type || CONTRACT_TYPES.LOCACAO_RESIDENCIAL;
    const base = type === CONTRACT_TYPES.ADMINISTRACAO_LOCACAO
      ? getDefaultAdministracaoData()
      : getDefaultLocacaoData();
    setEditingId(contract.id);
    setEditorType(type);
    setEditorStatus(contract.status || 'Ativo');
    setEditorNumber(contract.numeroContrato || '');
    setEditorPropertyCode(contract.imovelCodigo || '');
    setFormFields({ ...base, ...(contract.fields || {}) });
    setEditorTab('form');
    setEditorOpen(true);
  };

  const handlePrefillFromProperty = (propCodeOrId) => {
    if (!propCodeOrId) return;
    const prop = crmPropertiesList.find(p => p.code === propCodeOrId || p.id === propCodeOrId);
    if (!prop) return;
    setEditorPropertyCode(prop.code || '');
    if (editorType === CONTRACT_TYPES.ADMINISTRACAO_LOCACAO) {
      setFormFields(prev => ({
        ...prev,
        contratanteNome: prop.ownerName || prev.contratanteNome,
        canalProprietario: prop.ownerPhone || prev.canalProprietario,
        imovelEndereco: prop.address || prop.title || prev.imovelEndereco,
        aluguelAutorizado: prop.price ? `R$ ${prop.price}` : prev.aluguelAutorizado
      }));
    } else {
      setFormFields(prev => ({
        ...prev,
        locadorNome: prop.ownerName || prev.locadorNome,
        contatoLocador: prop.ownerPhone || prev.contatoLocador,
        imovelEndereco: prop.address || prop.title || prev.imovelEndereco,
        valorAluguel: prop.price ? String(prop.price) : prev.valorAluguel
      }));
    }
  };

  const handleSaveContract = async (e) => {
    if (e) e.preventDefault();
    if (isSaving) return;

    const isAdmin = editorType === CONTRACT_TYPES.ADMINISTRACAO_LOCACAO;
    const proprietario = isAdmin ? formFields.contratanteNome : formFields.locadorNome;
    const inquilino = isAdmin ? '' : formFields.locatarioNome;
    const valor = isAdmin ? formFields.aluguelAutorizado : formFields.valorAluguel;

    const record = {
      id: editingId || `ctr_${Date.now()}`,
      numeroContrato: editorNumber.trim() || `${isAdmin ? 'ADM' : 'LOC'}-${String(Date.now()).slice(-5)}`,
      type: editorType,
      status: editorStatus,
      imovelCodigo: editorPropertyCode.trim().toUpperCase(),
      imovelTitulo: formFields.imovelEndereco || 'Imóvel não informado',
      proprietario: proprietario || 'A definir',
      inquilino: inquilino || '',
      valor: valor || '',
      dataInicio: formFields.dataInicio || formFields.dataAssinatura || '',
      dataFim: formFields.dataFim || '',
      fields: formFields,
      createdBy: profile?.name || 'Equipe Araújo Imóveis'
    };

    setIsSaving(true);
    try {
      const res = await fetch('/api/users?type=contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'contracts', action: 'upsert', contract: record })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        alert(`Erro ao salvar contrato na nuvem: ${data?.error || 'tente novamente.'}`);
        return;
      }
      if (Array.isArray(data.contracts)) {
        setCloudContracts(data.contracts);
      }
      setEditorOpen(false);
      setNotice(`Contrato ${record.numeroContrato} salvo com sucesso!`);
      setTimeout(() => setNotice(''), 4000);
    } catch (err) {
      alert(`Erro de conexão ao salvar contrato: ${err?.message || 'tente novamente.'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteContract = async (contract) => {
    if (contract.isLegacySeed) {
      alert('Este é um contrato ativo vinculado ao portal de clientes. Você pode editá-lo ou alterar o status dele.');
      return;
    }
    if (!window.confirm(`Deseja excluir o contrato ${contract.numeroContrato}?`)) return;
    try {
      const res = await fetch(`/api/users?type=contracts&id=${encodeURIComponent(contract.id)}`, {
        method: 'DELETE'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.contracts)) {
        setCloudContracts(data.contracts);
        setNotice(`Contrato ${contract.numeroContrato} excluído.`);
        setTimeout(() => setNotice(''), 3500);
      }
    } catch {
      alert('Erro ao excluir contrato.');
    }
  };

  const handleQuickStatusChange = async (contract, nextStatus) => {
    const updated = {
      ...contract,
      status: nextStatus,
      isLegacySeed: false
    };
    try {
      const res = await fetch('/api/users?type=contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'contracts', action: 'upsert', contract: updated })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.contracts)) {
        setCloudContracts(data.contracts);
      }
    } catch {
      alert('Erro ao atualizar status do contrato.');
    }
  };

  const handlePrint = (type, fields, title) => {
    const html = renderContractDocumentHtml(type, fields);
    openPrintableContract(title, html, Boolean(fields?.incluirAvisoMinuta));
  };

  const handleAttachRealPdf = async (contract, e) => {
    const file = e.target.files?.[0];
    if (!file || !contract) return;
    if (file.size > 3 * 1024 * 1024) {
      alert('O arquivo PDF/imagem deve ter no máximo 3 MB.');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const updated = {
        ...contract,
        isLegacySeed: false,
        contractFile: {
          name: file.name,
          size: `${(file.size / 1024).toFixed(0)} KB`,
          type: file.type || 'application/pdf',
          dataUrl
        }
      };
      const res = await fetch('/api/users?type=contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'contracts', action: 'upsert', contract: updated })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        if (Array.isArray(data.contracts)) setCloudContracts(data.contracts);
        setViewingContract(updated);
        setNotice(`Arquivo real "${file.name}" anexado ao contrato ${contract.numeroContrato}!`);
        setTimeout(() => setNotice(''), 4000);
      } else {
        alert(data?.error || 'Não foi possível salvar o anexo na nuvem.');
      }
    } catch {
      alert('Erro ao anexar arquivo do contrato.');
    } finally {
      e.target.value = '';
    }
  };

  const updateField = (key, value) => {
    setFormFields(prev => ({ ...prev, [key]: value }));
  };

  const inputStyle = {
    width: '100%',
    padding: '0.58rem 0.78rem',
    borderRadius: '8px',
    border: '1px solid var(--glass-border)',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
    fontSize: '0.84rem',
    boxSizing: 'border-box'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    marginBottom: '0.28rem'
  };

  return (
    <div className="module-container" style={{ padding: '1.5rem', maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Cabeçalho + Dois Botões de Criação de Contratos */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.55rem', margin: 0 }}>
            <FileSignature style={{ color: 'var(--accent-cyan)' }} size={25} />
            <span>Contratos</span>
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-tertiary)', marginTop: '0.25rem', marginBottom: 0 }}>
            Crie novos contratos a partir dos modelos oficiais da Araújo Imóveis e acompanhe todos os contratos ativos.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => openNewContract(CONTRACT_TYPES.LOCACAO_RESIDENCIAL)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.1rem',
              borderRadius: 'var(--border-radius-sm)',
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-primary)',
              border: '1px solid var(--text-primary)',
              fontWeight: '700',
              fontSize: '0.84rem',
              cursor: 'pointer'
            }}
          >
            <Plus size={16} />
            <KeyRound size={15} />
            <span>Novo Contrato de Locação Residencial</span>
          </button>

          <button
            type="button"
            onClick={() => openNewContract(CONTRACT_TYPES.ADMINISTRACAO_LOCACAO)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.1rem',
              borderRadius: 'var(--border-radius-sm)',
              backgroundColor: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--glass-border)',
              fontWeight: '700',
              fontSize: '0.84rem',
              cursor: 'pointer'
            }}
          >
            <Plus size={16} style={{ color: 'var(--accent-cyan)' }} />
            <Briefcase size={15} style={{ color: 'var(--accent-cyan)' }} />
            <span>Novo Contrato de Administração de Locação</span>
          </button>
        </div>
      </div>

      {notice && (
        <div style={{
          padding: '0.75rem 1.1rem',
          borderRadius: '10px',
          backgroundColor: 'rgba(16, 185, 129, 0.14)',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          color: '#34d399',
          fontSize: '0.86rem',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <CheckCircle2 size={17} />
          <span>{notice}</span>
        </div>
      )}

      {/* Métricas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'var(--bg-tertiary)', color: 'var(--accent-cyan)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block' }}>Total de Contratos</span>
            <strong style={{ fontSize: '1.35rem', color: 'var(--text-primary)' }}>{kpis.total}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'var(--bg-tertiary)', color: '#34d399', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block' }}>Contratos Ativos</span>
            <strong style={{ fontSize: '1.35rem', color: 'var(--text-primary)' }}>{kpis.ativos}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <KeyRound size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block' }}>Locação Residencial</span>
            <strong style={{ fontSize: '1.35rem', color: 'var(--text-primary)' }}>{kpis.locacao}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Briefcase size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block' }}>Administração de Locação</span>
            <strong style={{ fontSize: '1.35rem', color: 'var(--text-primary)' }}>{kpis.admin}</strong>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="glass-card" style={{ padding: '0.9rem 1.15rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'relative', flex: '1 1 280px', minWidth: '220px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input
            type="text"
            className="input-field"
            placeholder="Buscar por número, proprietário, inquilino ou imóvel..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', paddingLeft: '2.25rem' }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <select
            className="input-field"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{ width: 'auto', minWidth: '195px', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
          >
            <option value="todos">Todos os Modelos</option>
            <option value={CONTRACT_TYPES.LOCACAO_RESIDENCIAL}>Locação Residencial</option>
            <option value={CONTRACT_TYPES.ADMINISTRACAO_LOCACAO}>Administração de Locação</option>
          </select>

          <select
            className="input-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 'auto', minWidth: '165px', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
          >
            <option value="Todos">Todos os Status</option>
            {STATUS_OPTIONS.map(st => <option key={st} value={st}>{st}</option>)}
          </select>

          <button
            type="button"
            onClick={loadCloudContracts}
            className="btn btn-secondary"
            disabled={loading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem' }}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {/* Lista de Contratos Ativos e Criados */}
      {filteredContracts.length === 0 ? (
        <div className="glass-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
          <FileSignature size={40} style={{ color: 'var(--text-tertiary)', opacity: 0.55, marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', margin: '0 0 0.35rem' }}>
            Nenhum contrato encontrado
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', margin: 0 }}>
            Use um dos botões acima para gerar um Contrato de Locação Residencial ou Contrato de Administração de Locação.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {filteredContracts.map(contract => {
            const meta = CONTRACT_TYPE_META[contract.type] || CONTRACT_TYPE_META[CONTRACT_TYPES.LOCACAO_RESIDENCIAL];
            const stStyle = getStatusBadgeStyle(contract.status);
            const attachment = getRealContractAttachment(contract);
            return (
              <div
                key={contract.id}
                className="glass-card"
                style={{
                  padding: '1.1rem 1.25rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  border: '1px solid var(--glass-border)'
                }}
              >
                <div style={{ flex: '1 1 360px', minWidth: '250px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                    <span style={{
                      fontSize: '0.74rem',
                      fontWeight: '700',
                      padding: '0.2rem 0.55rem',
                      borderRadius: '6px',
                      backgroundColor: 'var(--bg-tertiary)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--glass-border)'
                    }}>
                      {contract.numeroContrato || 'CONTRATO'}
                    </span>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: '600',
                      padding: '0.2rem 0.55rem',
                      borderRadius: '6px',
                      backgroundColor: 'var(--bg-tertiary)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--glass-border)'
                    }}>
                      {meta.shortLabel}
                    </span>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: '700',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '999px',
                      backgroundColor: stStyle.bg,
                      border: `1px solid ${stStyle.border}`,
                      color: stStyle.color
                    }}>
                      {contract.status || 'Ativo'}
                    </span>
                    {attachment && (
                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: '600',
                        padding: '0.18rem 0.5rem',
                        borderRadius: '6px',
                        backgroundColor: 'rgba(18, 93, 210, 0.14)',
                        color: 'var(--accent-cyan)',
                        border: '1px solid rgba(18, 93, 210, 0.3)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        <Paperclip size={11} />
                        <span>Documento Real Anexado</span>
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.98rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Building2 size={15} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
                    <span>{contract.imovelTitulo || contract.fields?.imovelEndereco || 'Imóvel não informado'}</span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <UserCheck size={14} style={{ color: '#60a5fa' }} />
                      <strong>Proprietário:</strong> {contract.proprietario || '—'}
                    </span>
                    {contract.type === CONTRACT_TYPES.LOCACAO_RESIDENCIAL && (
                      <span>
                        <strong>Inquilino:</strong> {contract.inquilino || contract.fields?.locatarioNome || '—'}
                      </span>
                    )}
                    {contract.valor && (
                      <span style={{ color: '#10b981', fontWeight: '700' }}>
                        {formatBRL(contract.valor)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Ações */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <select
                    className="form-input"
                    value={contract.status || 'Ativo'}
                    onChange={(e) => handleQuickStatusChange(contract, e.target.value)}
                    style={{ fontSize: '0.78rem', padding: '0.42rem 0.65rem', minWidth: '155px' }}
                  >
                    {STATUS_OPTIONS.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>

                  <button
                    type="button"
                    onClick={() => setViewingContract(contract)}
                    className="btn btn-secondary"
                    style={{ padding: '0.48rem 0.75rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <Eye size={14} />
                    <span>Visualizar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePrint(contract.type, contract.fields, `${meta.title} - ${contract.numeroContrato}`)}
                    className="btn btn-secondary"
                    title="Imprimir / Salvar PDF"
                    style={{ padding: '0.48rem 0.65rem' }}
                  >
                    <Printer size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditContract(contract)}
                    className="btn btn-secondary"
                    title="Editar contrato"
                    style={{ padding: '0.48rem 0.65rem' }}
                  >
                    <Edit3 size={14} />
                  </button>

                  {!contract.isLegacySeed && (
                    <button
                      type="button"
                      onClick={() => handleDeleteContract(contract)}
                      title="Excluir contrato"
                      style={{
                        padding: '0.48rem 0.65rem',
                        borderRadius: 'var(--border-radius-sm)',
                        border: '1px solid rgba(239, 68, 68, 0.35)',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        color: '#f87171',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL DE CRIAÇÃO / EDIÇÃO DE CONTRATO */}
      {editorOpen && (
        <div
          onClick={() => setEditorOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(2, 6, 23, 0.78)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '940px',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: '16px',
              border: '1px solid var(--glass-border)',
              overflow: 'hidden'
            }}
          >
            {/* Header do Modal */}
            <div style={{
              padding: '1.15rem 1.4rem',
              borderBottom: '1px solid var(--glass-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {editingId ? 'Editar ' : 'Criar '}
                  {CONTRACT_TYPE_META[editorType]?.title}
                </h2>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                  Modelo Oficial Araújo Imóveis • {CONTRACT_TYPE_META[editorType]?.subtitle}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setEditorTab('form')}
                  className={editorTab === 'form' ? 'btn btn-primary' : 'btn btn-secondary'}
                  style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                >
                  Preencher Campos
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('preview')}
                  className={editorTab === 'preview' ? 'btn btn-primary' : 'btn btn-secondary'}
                  style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <Eye size={14} />
                  <span>Pré-visualizar Contrato</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Corpo do Modal */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.35rem 1.4rem' }}>
              {editorTab === 'preview' ? (
                <div style={{ backgroundColor: '#ffffff', color: '#0f172a', borderRadius: '12px', padding: '2rem', border: '1px solid #cbd5e1', maxHeight: '65vh', overflowY: 'auto' }}>
                  <style>{`
                    .doc-kicker { font-family: Arial, sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; color: #1e3a5f; margin-bottom: 4px; }
                    .doc-title { font-family: Arial, sans-serif; font-size: 22px; font-weight: 800; color: #0b2545; margin: 0 0 4px 0; }
                    .doc-subtitle { font-style: italic; color: #334155; margin: 0 0 12px 0; font-size: 13.5px; }
                    .doc-warning { background: #f8fafc; border-left: 3px solid #1e3a5f; padding: 8px 12px; margin: 0 0 12px 0; font-size: 12px; }
                    .doc-sheet h2 { font-family: Arial, sans-serif; font-size: 14px; font-weight: 800; color: #0b2545; margin: 16px 0 6px 0; }
                    .doc-sheet p { margin: 0 0 8px 0; line-height: 1.55; font-size: 13px; text-align: justify; }
                    .doc-sheet .placeholder { color: #2563eb; font-weight: 600; }
                    .doc-sheet .sig-block { margin-top: 28px; max-width: 440px; }
                    .doc-sheet .sig-line { border-bottom: 1px solid #0f172a; height: 22px; margin-bottom: 4px; }
                    .doc-sheet .sig-label { font-size: 12px; color: #1e293b; }
                    .doc-sheet .witness-block { margin-top: 18px; font-size: 12px; line-height: 1.8; }
                  `}</style>
                  <div dangerouslySetInnerHTML={{ __html: renderContractDocumentHtml(editorType, formFields) }} />
                </div>
              ) : (
                <form id="contract-editor-form" onSubmit={handleSaveContract} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                  {/* Barra de preenchimento rápido + controle */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', padding: '0.85rem', borderRadius: '10px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)' }}>
                    <div>
                      <label style={labelStyle}>Puxar dados de um Imóvel do CRM (opcional)</label>
                      <select
                        style={inputStyle}
                        value={editorPropertyCode}
                        onChange={(e) => handlePrefillFromProperty(e.target.value)}
                      >
                        <option value="">Selecionar imóvel da carteira...</option>
                        {crmPropertiesList.map(p => (
                          <option key={p.id} value={p.code || p.id}>
                            {p.code ? `${p.code} — ` : ''}{p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Nº do Contrato</label>
                      <input type="text" style={inputStyle} value={editorNumber} onChange={e => setEditorNumber(e.target.value)} />
                    </div>
                    <div>
                      <label style={labelStyle}>Status</label>
                      <select style={inputStyle} value={editorStatus} onChange={e => setEditorStatus(e.target.value)}>
                        {STATUS_OPTIONS.map(st => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </div>
                  </div>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(formFields.incluirAvisoMinuta)}
                      onChange={e => updateField('incluirAvisoMinuta', e.target.checked)}
                    />
                    <span>Incluir aviso de "MINUTA PARA REVISÃO. NÃO ASSINAR." no topo do documento</span>
                  </label>

                  {editorType === CONTRACT_TYPES.LOCACAO_RESIDENCIAL ? (
                    <>
                      {/* MODELO 1: LOCAÇÃO RESIDENCIAL */}
                      <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--accent-cyan)', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.3rem' }}>
                        1. Partes e Imóvel
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Locador (Proprietário) — Nome / Razão Social *</label>
                          <input type="text" required style={inputStyle} placeholder="Nome completo do proprietário" value={formFields.locadorNome} onChange={e => updateField('locadorNome', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Locador — CPF / CNPJ</label>
                          <input type="text" style={inputStyle} placeholder="000.000.000-00" value={formFields.locadorDocumento} onChange={e => updateField('locadorDocumento', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Locador — Qualificação (nacionalidade, estado civil, profissão)</label>
                          <input type="text" style={inputStyle} placeholder="Brasileiro, casado, empresário" value={formFields.locadorQualificacao} onChange={e => updateField('locadorQualificacao', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Locador — Endereço e E-mail</label>
                          <input type="text" style={inputStyle} placeholder="Rua..., nº..., e-mail" value={formFields.locadorEnderecoEmail} onChange={e => updateField('locadorEnderecoEmail', e.target.value)} />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Locatário (Inquilino) — Nome / Razão Social *</label>
                          <input type="text" required style={inputStyle} placeholder="Nome completo do inquilino" value={formFields.locatarioNome} onChange={e => updateField('locatarioNome', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Locatário — CPF / CNPJ</label>
                          <input type="text" style={inputStyle} placeholder="000.000.000-00" value={formFields.locatarioDocumento} onChange={e => updateField('locatarioDocumento', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Locatário — Qualificação</label>
                          <input type="text" style={inputStyle} placeholder="Brasileiro, solteiro, autônomo" value={formFields.locatarioQualificacao} onChange={e => updateField('locatarioQualificacao', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Locatário — Endereço e E-mail</label>
                          <input type="text" style={inputStyle} placeholder="Rua..., nº..., e-mail" value={formFields.locatarioEnderecoEmail} onChange={e => updateField('locatarioEnderecoEmail', e.target.value)} />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Endereço Completo do Imóvel *</label>
                          <input type="text" required style={inputStyle} placeholder="Rua, nº, unidade, bairro, Caratinga/MG" value={formFields.imovelEndereco} onChange={e => updateField('imovelEndereco', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Matrícula, Cartório, Vagas e Acessórios</label>
                          <input type="text" style={inputStyle} placeholder="Matrícula nº..., 1 vaga de garagem..." value={formFields.imovelDetalhes} onChange={e => updateField('imovelDetalhes', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Representante da Administradora</label>
                          <input type="text" style={inputStyle} value={formFields.representanteAdministradora} onChange={e => updateField('representanteAdministradora', e.target.value)} />
                        </div>
                      </div>

                      <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--accent-cyan)', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.3rem' }}>
                        2. Quadro da Locação &amp; Garantia
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Início</label>
                          <input type="date" style={inputStyle} value={formFields.dataInicio} onChange={e => updateField('dataInicio', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Fim</label>
                          <input type="date" style={inputStyle} value={formFields.dataFim} onChange={e => updateField('dataFim', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Prazo (meses)</label>
                          <input type="text" style={inputStyle} value={formFields.prazoMeses} onChange={e => updateField('prazoMeses', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Entrega das Chaves</label>
                          <input type="date" style={inputStyle} value={formFields.dataEntregaChaves} onChange={e => updateField('dataEntregaChaves', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Aluguel Mensal (R$)</label>
                          <input type="text" style={inputStyle} placeholder="Ex: 1.200,00" value={formFields.valorAluguel} onChange={e => updateField('valorAluguel', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Vencimento</label>
                          <input type="text" style={inputStyle} value={formFields.vencimento} onChange={e => updateField('vencimento', e.target.value)} />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Modalidade de Garantia</label>
                          <select style={inputStyle} value={formFields.modalidadeGarantia} onChange={e => updateField('modalidadeGarantia', e.target.value)}>
                            <option value="Caução em dinheiro">Caução em dinheiro</option>
                            <option value="Sem garantia">Sem garantia</option>
                          </select>
                        </div>
                        {!String(formFields.modalidadeGarantia || '').toLowerCase().includes('sem garantia') && (
                          <>
                            <div>
                              <label style={labelStyle}>Valor da Caução (R$)</label>
                              <input type="text" style={inputStyle} placeholder="Até 3 aluguéis" value={formFields.valorCaucao} onChange={e => updateField('valorCaucao', e.target.value)} />
                            </div>
                            <div>
                              <label style={labelStyle}>Prazo Devolução da Caução</label>
                              <input type="text" style={inputStyle} value={formFields.prazoDevolucaoCaucao} onChange={e => updateField('prazoDevolucaoCaucao', e.target.value)} />
                            </div>
                          </>
                        )}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Canal Oficial de Pagamento</label>
                          <input type="text" style={inputStyle} value={formFields.canalPagamento} onChange={e => updateField('canalPagamento', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Reajuste Anual</label>
                          <input type="text" style={inputStyle} value={formFields.reajusteAnual} onChange={e => updateField('reajusteAnual', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Encargos (IPTU / Seguro)</label>
                          <input type="text" style={inputStyle} value={formFields.encargos} onChange={e => updateField('encargos', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Multa por Devolução Antecipada</label>
                          <input type="text" style={inputStyle} value={formFields.multaDevolucaoAntecipada} onChange={e => updateField('multaDevolucaoAntecipada', e.target.value)} />
                        </div>
                      </div>

                      <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--accent-cyan)', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.3rem' }}>
                        3. Comunicações &amp; Assinaturas
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Contato do Locador (WhatsApp/E-mail)</label>
                          <input type="text" style={inputStyle} value={formFields.contatoLocador} onChange={e => updateField('contatoLocador', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Contato do Locatário (WhatsApp/E-mail)</label>
                          <input type="text" style={inputStyle} value={formFields.contatoLocatario} onChange={e => updateField('contatoLocatario', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Data da Assinatura</label>
                          <input type="date" style={inputStyle} value={formFields.dataAssinatura} onChange={e => updateField('dataAssinatura', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Testemunha 1 (Nome e CPF)</label>
                          <input type="text" style={inputStyle} value={formFields.testemunha1} onChange={e => updateField('testemunha1', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Testemunha 2 (Nome e CPF)</label>
                          <input type="text" style={inputStyle} value={formFields.testemunha2} onChange={e => updateField('testemunha2', e.target.value)} />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* MODELO 2: ADMINISTRAÇÃO DE LOCAÇÃO */}
                      <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#10b981', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.3rem' }}>
                        1. Partes e Imóvel
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Contratante (Proprietário) — Nome / Razão Social *</label>
                          <input type="text" required style={inputStyle} placeholder="Nome completo do proprietário" value={formFields.contratanteNome} onChange={e => updateField('contratanteNome', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>CPF / CNPJ</label>
                          <input type="text" style={inputStyle} placeholder="000.000.000-00" value={formFields.contratanteDocumento} onChange={e => updateField('contratanteDocumento', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Qualificação</label>
                          <input type="text" style={inputStyle} placeholder="Brasileiro, casado, empresário" value={formFields.contratanteQualificacao} onChange={e => updateField('contratanteQualificacao', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Endereço e E-mail do Proprietário</label>
                          <input type="text" style={inputStyle} placeholder="Rua..., nº..., e-mail" value={formFields.contratanteEnderecoEmail} onChange={e => updateField('contratanteEnderecoEmail', e.target.value)} />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Endereço Completo do Imóvel *</label>
                          <input type="text" required style={inputStyle} placeholder="Rua, nº, unidade, bairro, Caratinga/MG" value={formFields.imovelEndereco} onChange={e => updateField('imovelEndereco', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Matrícula, Cartório, Unidade, Vagas e Acessórios</label>
                          <input type="text" style={inputStyle} placeholder="Matrícula nº..., 1 vaga..." value={formFields.imovelDetalhes} onChange={e => updateField('imovelDetalhes', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Representante da Araújo Imóveis</label>
                          <input type="text" style={inputStyle} value={formFields.representanteAdministradora} onChange={e => updateField('representanteAdministradora', e.target.value)} />
                        </div>
                      </div>

                      <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#10b981', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.3rem' }}>
                        2. Quadro de Condições Comerciais &amp; Gestão
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Aluguel Autorizado (valor ou faixa)</label>
                          <input type="text" style={inputStyle} placeholder="Ex: R$ 1.200,00" value={formFields.aluguelAutorizado} onChange={e => updateField('aluguelAutorizado', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Prazo da Locação</label>
                          <input type="text" style={inputStyle} value={formFields.prazoLocacao} onChange={e => updateField('prazoLocacao', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Garantia a Oferecer</label>
                          <input type="text" style={inputStyle} value={formFields.garantiaOferecer} onChange={e => updateField('garantiaOferecer', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Taxa de Intermediação</label>
                          <input type="text" style={inputStyle} value={formFields.intermediacao} onChange={e => updateField('intermediacao', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Taxa de Administração</label>
                          <input type="text" style={inputStyle} value={formFields.administracao} onChange={e => updateField('administracao', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Repasse (dias úteis após recebimento)</label>
                          <input type="text" style={inputStyle} value={formFields.repasseDiasUteis} onChange={e => updateField('repasseDiasUteis', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Vistoria de Entrada</label>
                          <input type="text" style={inputStyle} value={formFields.vistoriaEntrada} onChange={e => updateField('vistoriaEntrada', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Vistoria de Saída</label>
                          <input type="text" style={inputStyle} value={formFields.vistoriaSaida} onChange={e => updateField('vistoriaSaida', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Limite de Urgência (R$)</label>
                          <input type="text" style={inputStyle} value={formFields.limiteUrgencia} onChange={e => updateField('limiteUrgencia', e.target.value)} />
                        </div>
                      </div>

                      <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#10b981', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.3rem' }}>
                        3. Comunicações &amp; Assinaturas
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <label style={labelStyle}>Canal do Proprietário (WhatsApp/E-mail)</label>
                          <input type="text" style={inputStyle} value={formFields.canalProprietario} onChange={e => updateField('canalProprietario', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Data da Assinatura</label>
                          <input type="date" style={inputStyle} value={formFields.dataAssinatura} onChange={e => updateField('dataAssinatura', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Testemunha 1 (Nome e CPF)</label>
                          <input type="text" style={inputStyle} value={formFields.testemunha1} onChange={e => updateField('testemunha1', e.target.value)} />
                        </div>
                        <div>
                          <label style={labelStyle}>Testemunha 2 (Nome e CPF)</label>
                          <input type="text" style={inputStyle} value={formFields.testemunha2} onChange={e => updateField('testemunha2', e.target.value)} />
                        </div>
                      </div>
                    </>
                  )}
                </form>
              )}
            </div>

            {/* Footer do Modal */}
            <div style={{
              padding: '1rem 1.4rem',
              borderTop: '1px solid var(--glass-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}>
              <button
                type="button"
                onClick={() => handlePrint(editorType, formFields, `${CONTRACT_TYPE_META[editorType]?.title} - ${editorNumber}`)}
                className="btn btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem' }}
              >
                <Printer size={15} />
                <span>Imprimir / Salvar PDF</span>
              </button>

              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button type="button" onClick={() => setEditorOpen(false)} className="btn btn-secondary">
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveContract}
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <Save size={15} />
                  <span>{isSaving ? 'Salvando...' : 'Salvar Contrato'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE VISUALIZAÇÃO DO CONTRATO REAL */}
      {viewingContract && (() => {
        const attachment = getRealContractAttachment(viewingContract);
        const meta = CONTRACT_TYPE_META[viewingContract.type] || CONTRACT_TYPE_META[CONTRACT_TYPES.LOCACAO_RESIDENCIAL];
        return (
          <div
            onClick={() => setViewingContract(null)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(2, 6, 23, 0.8)',
              backdropFilter: 'blur(4px)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '920px',
                maxHeight: '92vh',
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)'
              }}
            >
              <div style={{
                backgroundColor: '#0f172a',
                color: '#ffffff',
                padding: '1rem 1.4rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
                borderBottom: '1px solid rgba(255,255,255,0.1)'
              }}>
                <div>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: '700' }}>
                    {viewingContract.numeroContrato} • {viewingContract.status || 'Ativo'}
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800' }}>
                    {attachment ? attachment.name : (meta.title || 'Contrato')}
                  </h3>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {attachment?.url && !attachment.isDataUrl && (
                    <a
                      href={attachment.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.5rem 0.9rem',
                        borderRadius: '8px',
                        backgroundColor: '#ffffff',
                        color: '#0f172a',
                        fontWeight: '700',
                        fontSize: '0.8rem',
                        textDecoration: 'none'
                      }}
                    >
                      <ExternalLink size={14} />
                      <span>Abrir Contrato Assinado</span>
                    </a>
                  )}
                  {attachment?.isDataUrl && (
                    <a
                      href={attachment.url}
                      download={attachment.name || 'contrato.pdf'}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.5rem 0.9rem',
                        borderRadius: '8px',
                        backgroundColor: '#ffffff',
                        color: '#0f172a',
                        fontWeight: '700',
                        fontSize: '0.8rem',
                        textDecoration: 'none'
                      }}
                    >
                      <ExternalLink size={14} />
                      <span>Baixar Arquivo Real</span>
                    </a>
                  )}

                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.5rem 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      color: '#ffffff',
                      fontWeight: '600',
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    <Upload size={14} />
                    <span>{attachment ? 'Trocar PDF Real' : 'Anexar PDF Real'}</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => handleAttachRealPdf(viewingContract, e)}
                      style={{ display: 'none' }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => handlePrint(viewingContract.type, viewingContract.fields, `${meta.title} - ${viewingContract.numeroContrato}`)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.5rem 0.85rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      backgroundColor: 'rgba(255,255,255,0.12)',
                      color: '#ffffff',
                      fontWeight: '700',
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    <Printer size={14} />
                    <span>Imprimir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingContract(null)}
                    style={{
                      background: 'rgba(255,255,255,0.12)',
                      border: 'none',
                      color: '#ffffff',
                      borderRadius: '8px',
                      width: '34px',
                      height: '34px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: attachment?.isDataUrl ? '0' : '1.6rem 2rem' }}>
                {attachment?.isDataUrl && attachment.isPdf ? (
                  <iframe
                    src={attachment.url}
                    title={attachment.name}
                    style={{ width: '100%', height: '74vh', border: 'none', display: 'block' }}
                  />
                ) : attachment?.isDataUrl && attachment.isImage ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', backgroundColor: '#f8fafc' }}>
                    <img src={attachment.url} alt={attachment.name} style={{ maxWidth: '100%', borderRadius: '8px', boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }} />
                  </div>
                ) : (
                  <>
                    {attachment?.url && !attachment.isDataUrl && (
                      <div style={{
                        marginBottom: '1.25rem',
                        padding: '0.9rem 1.1rem',
                        borderRadius: '10px',
                        backgroundColor: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        fontSize: '0.84rem'
                      }}>
                        <div>
                          <strong style={{ display: 'block', color: '#0f172a' }}>Contrato Original Assinado Eletronicamente</strong>
                          <span style={{ color: '#475569' }}>{attachment.name}{attachment.date ? ` • Assinado em ${attachment.date}` : ''}</span>
                        </div>
                        <a
                          href={attachment.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            padding: '0.5rem 0.9rem',
                            borderRadius: '8px',
                            backgroundColor: '#0f172a',
                            color: '#ffffff',
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            textDecoration: 'none'
                          }}
                        >
                          <ExternalLink size={14} />
                          <span>Abrir Documento Original</span>
                        </a>
                      </div>
                    )}
                    <style>{`
                      .doc-kicker { font-family: Arial, sans-serif; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; color: #1e3a5f; margin-bottom: 4px; }
                      .doc-title { font-family: Arial, sans-serif; font-size: 22px; font-weight: 800; color: #0b2545; margin: 0 0 4px 0; }
                      .doc-subtitle { font-style: italic; color: #334155; margin: 0 0 12px 0; font-size: 13.5px; }
                      .doc-warning { background: #f8fafc; border-left: 3px solid #1e3a5f; padding: 8px 12px; margin: 0 0 12px 0; font-size: 12px; }
                      .doc-sheet h2 { font-family: Arial, sans-serif; font-size: 14px; font-weight: 800; color: #0b2545; margin: 16px 0 6px 0; }
                      .doc-sheet p { margin: 0 0 8px 0; line-height: 1.55; font-size: 13px; text-align: justify; }
                      .doc-sheet .placeholder { color: #2563eb; font-weight: 600; }
                      .doc-sheet .sig-block { margin-top: 28px; max-width: 440px; }
                      .doc-sheet .sig-line { border-bottom: 1px solid #0f172a; height: 22px; margin-bottom: 4px; }
                      .doc-sheet .sig-label { font-size: 12px; color: #1e293b; }
                      .doc-sheet .witness-block { margin-top: 18px; font-size: 12px; line-height: 1.8; }
                    `}</style>
                    <div dangerouslySetInnerHTML={{ __html: renderContractDocumentHtml(viewingContract.type, viewingContract.fields) }} />
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

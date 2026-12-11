import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  Plus,
  Search,
  MessageCircle,
  Edit,
  Trash2,
  X,
  DollarSign,
  Flame,
  Users,
  MapPin,
  Save
} from 'lucide-react';

const STORAGE_KEY = 'araujo_crm_investidores_v1';

const INTEREST_OPTIONS = [
  'Imóvel na Planta',
  'Loteamento',
  'Casa',
  'Apartamento',
  'Terreno',
  'Comercial / Galpão',
  'Leilão / Oportunidade',
  'Renda de Aluguel'
];

const PAYMENT_OPTIONS = [
  'À vista',
  'Financiamento',
  'Permuta',
  'Consórcio',
  'Misto (Entrada + Parcelado)'
];

const TEMPERATURE_META = {
  quente: { label: 'Quente (Pronto p/ comprar)', bg: 'rgba(239, 68, 68, 0.16)', color: '#f87171', border: 'rgba(239, 68, 68, 0.35)' },
  morno: { label: 'Morno (Analisando)', bg: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.35)' },
  frio: { label: 'Frio (Longo prazo)', bg: 'rgba(56, 189, 248, 0.16)', color: '#38bdf8', border: 'rgba(56, 189, 248, 0.35)' }
};

function parseCapitalValue(raw) {
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function formatBRL(val) {
  if (!val || val <= 0) return 'Não informado';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(val);
}

const UF_OPTIONS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

const EMPTY_FORM = {
  id: '',
  name: '',
  phone: '',
  email: '',
  city: '',
  state: '',
  capital: '',
  paymentMethod: 'À vista',
  temperature: 'quente',
  interests: [],
  neighborhoods: '',
  notes: ''
};

export default function QuadroInvestidores({ onActivityLog }) {
  const [investors, setInvestors] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [tempFilter, setTempFilter] = useState('todos');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const loadFromCloud = async () => {
    try {
      const res = await fetch(`/api/users?type=investors&fresh=1&_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setInvestors(data);
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
        }
      }
    } catch (err) {
      console.warn('Falha ao carregar investidores da nuvem:', err);
    }
  };

  useEffect(() => {
    loadFromCloud();
    const onFocus = () => loadFromCloud();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const filteredInvestors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return investors.filter(inv => {
      if (tempFilter !== 'todos' && (inv.temperature || 'morno') !== tempFilter) return false;
      if (!q) return true;
      const haystack = [
        inv.name,
        inv.phone,
        inv.email,
        inv.city,
        inv.state,
        inv.neighborhoods,
        inv.paymentMethod,
        inv.notes,
        ...(Array.isArray(inv.interests) ? inv.interests : [])
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [investors, searchTerm, tempFilter]);

  const kpis = useMemo(() => {
    const total = investors.length;
    const hot = investors.filter(i => (i.temperature || 'morno') === 'quente').length;
    const totalCapital = investors.reduce((acc, i) => acc + parseCapitalValue(i.capital), 0);
    return { total, hot, totalCapital };
  }, [investors]);

  const handleOpenNew = () => {
    setFormData(EMPTY_FORM);
    setShowModal(true);
  };

  const handleOpenEdit = (inv) => {
    setFormData({
      ...EMPTY_FORM,
      ...inv,
      interests: Array.isArray(inv.interests) ? inv.interests : []
    });
    setShowModal(true);
  };

  const handleToggleInterest = (interest) => {
    setFormData(prev => {
      const list = Array.isArray(prev.interests) ? prev.interests : [];
      const exists = list.includes(interest);
      return {
        ...prev,
        interests: exists ? list.filter(i => i !== interest) : [...list, interest]
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || isSaving) return;

    const payload = {
      ...formData,
      id: formData.id || `inv_${Date.now()}`,
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      email: (formData.email || '').trim().toLowerCase(),
      city: (formData.city || '').trim(),
      state: (formData.state || '').trim().toUpperCase(),
      neighborhoods: (formData.neighborhoods || '').trim(),
      notes: (formData.notes || '').trim(),
      interests: Array.isArray(formData.interests) ? formData.interests : []
    };

    setIsSaving(true);
    try {
      const res = await fetch('/api/users?type=investors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: 'investors', action: 'upsert', investor: payload })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        alert(`Erro ao salvar investidor na nuvem: ${data?.error || 'tente novamente.'}`);
        return;
      }

      if (Array.isArray(data.investors)) {
        setInvestors(data.investors);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data.investors)); } catch {}
      }
      if (typeof onActivityLog === 'function') {
        onActivityLog(formData.id ? `Editou investidor ${payload.name}` : `Cadastrou investidor ${payload.name}`);
      }
      setShowModal(false);
      setNotice(formData.id ? `Investidor "${payload.name}" atualizado!` : `Investidor "${payload.name}" cadastrado com sucesso!`);
      setTimeout(() => setNotice(''), 3500);
    } catch (err) {
      alert(`Erro de conexão ao salvar investidor: ${err?.message || 'tente novamente.'}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (inv) => {
    if (!confirm(`Deseja remover o investidor "${inv.name}" do quadro?`)) return;
    try {
      const res = await fetch(`/api/users?type=investors&id=${encodeURIComponent(inv.id)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.investors)) {
        setInvestors(data.investors);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data.investors)); } catch {}
        setNotice(`Investidor "${inv.name}" removido.`);
        setTimeout(() => setNotice(''), 3000);
      }
    } catch (err) {
      alert('Erro ao excluir investidor.');
    }
  };

  const openWhatsApp = (inv) => {
    const digits = String(inv.phone || '').replace(/\D/g, '');
    if (!digits) return;
    const phone = digits.startsWith('55') ? digits : `55${digits}`;
    const msg = encodeURIComponent(`Olá ${inv.name}, tudo bem? Aqui é da Araújo Imóveis! Surgiu uma excelente oportunidade de investimento em Caratinga no perfil que você procura.`);
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: '700', color: 'var(--text-primary)', margin: '0 0 0.2rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={20} style={{ color: '#f59e0b' }} />
            <span>Quadro de Investidores (Potencial de Compra)</span>
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0 }}>
            Cadastre e acompanhe clientes investidores e compradores qualificados para ofertas diretas de compra, lançamentos e oportunidades.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="btn btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.6rem 1rem', fontWeight: '600' }}
        >
          <Plus size={16} />
          <span>Novo Investidor</span>
        </button>
      </div>

      {notice && (
        <div style={{
          padding: '0.65rem 1rem',
          borderRadius: '8px',
          backgroundColor: 'rgba(16, 185, 129, 0.14)',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          color: '#34d399',
          fontSize: '0.82rem',
          fontWeight: '600'
        }}>
          {notice}
        </div>
      )}

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
        <div className="glass-panel" style={{ padding: '1rem 1.15rem', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.16)', color: '#60a5fa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Investidores na Base</div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: 'var(--text-primary)' }}>{kpis.total}</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1rem 1.15rem', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.16)', color: '#f87171', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Flame size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Prontos para Comprar (Quente)</div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#f87171' }}>{kpis.hot}</div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1rem 1.15rem', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.16)', color: '#34d399', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Potencial Total Estimado</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#34d399' }}>
              {kpis.totalCapital > 0 ? formatBRL(kpis.totalCapital) : 'R$ 0'}
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Busca e Filtro */}
      <div className="glass-panel" style={{ padding: '0.85rem 1rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input
            type="text"
            className="input-field"
            placeholder="Buscar investidor por nome, WhatsApp, bairro ou interesse..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.2rem', width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          {[
            { key: 'todos', label: `Todos (${investors.length})` },
            { key: 'quente', label: 'Quente' },
            { key: 'morno', label: 'Morno' },
            { key: 'frio', label: 'Frio' }
          ].map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTempFilter(tab.key)}
              className={tempFilter === tab.key ? 'btn btn-primary' : 'btn btn-secondary'}
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabela de Investidores */}
      <div className="glass-panel" style={{ overflowX: 'auto' }}>
        {filteredInvestors.length === 0 ? (
          <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <TrendingUp size={34} style={{ color: '#f59e0b', opacity: 0.65, marginBottom: '0.75rem' }} />
            <div style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Nenhum investidor cadastrado ainda
            </div>
            <div style={{ fontSize: '0.82rem', marginBottom: '1rem' }}>
              Clique em <strong>+ Novo Investidor</strong> para registrar compradores e investidores com potencial de compra.
            </div>
            <button type="button" onClick={handleOpenNew} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Plus size={15} />
              <span>Cadastrar Primeiro Investidor</span>
            </button>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '780px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)', textAlign: 'left' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.73rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Investidor</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.73rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>WhatsApp</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.73rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Capital / Pagamento</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.73rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Perfil de Investimento &amp; Regiões</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.73rem', color: 'var(--text-tertiary)', textTransform: 'uppercase' }}>Potencial</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.73rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredInvestors.map(inv => {
                const temp = TEMPERATURE_META[inv.temperature] || TEMPERATURE_META.morno;
                const initials = String(inv.name || 'IN').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
                const capitalNum = parseCapitalValue(inv.capital);
                return (
                  <tr key={inv.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                    <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                          color: '#0f172a',
                          fontWeight: '800',
                          fontSize: '0.78rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {initials}
                        </div>
                        <div>
                          <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.88rem' }}>{inv.name}</div>
                          {(inv.city || inv.state) && (
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                              {[inv.city, inv.state].filter(Boolean).join(' - ')}
                            </div>
                          )}
                          {inv.email && <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{inv.email}</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {inv.phone || 'Não informado'}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle' }}>
                      <div style={{ fontWeight: '700', color: '#34d399', fontSize: '0.86rem' }}>
                        {capitalNum > 0 ? formatBRL(capitalNum) : (inv.capital || 'A definir')}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)' }}>{inv.paymentMethod || 'À vista'}</div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle', maxWidth: '280px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {(Array.isArray(inv.interests) && inv.interests.length > 0 ? inv.interests : ['Oportunidades Gerais']).map(tag => (
                          <span key={tag} style={{
                            padding: '0.18rem 0.5rem',
                            borderRadius: '999px',
                            background: 'rgba(59, 130, 246, 0.14)',
                            border: '1px solid rgba(59, 130, 246, 0.3)',
                            color: '#93c5fd',
                            fontSize: '0.7rem',
                            fontWeight: '600'
                          }}>
                            {tag}
                          </span>
                        ))}
                      </div>
                      {inv.neighborhoods && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.3rem', fontSize: '0.73rem', color: 'var(--text-tertiary)' }}>
                          <MapPin size={11} />
                          <span>{inv.neighborhoods}</span>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        backgroundColor: temp.bg,
                        color: temp.color,
                        border: `1px solid ${temp.border}`
                      }}>
                        {temp.label}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', verticalAlign: 'middle' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() => openWhatsApp(inv)}
                          className="btn btn-secondary"
                          style={{ padding: '0.38rem 0.55rem', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.35)' }}
                          title="Chamar investidor no WhatsApp"
                        >
                          <MessageCircle size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(inv)}
                          className="btn btn-primary"
                          style={{ padding: '0.38rem 0.55rem' }}
                          title="Editar investidor"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(inv)}
                          className="btn btn-secondary"
                          style={{ padding: '0.38rem 0.55rem', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.35)' }}
                          title="Excluir investidor"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Cadastro / Edição de Investidor */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.72)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '620px',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: '14px',
              padding: '1.5rem',
              border: '1px solid var(--glass-border)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <TrendingUp size={18} style={{ color: '#f59e0b' }} />
                <span>{formData.id ? 'Editar Investidor' : 'Cadastrar Novo Investidor'}</span>
              </h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Nome Completo *</label>
                  <input
                    type="text"
                    className="input-field"
                    required
                    placeholder="Ex: João Silva"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>WhatsApp / Telefone *</label>
                  <input
                    type="text"
                    className="input-field"
                    required
                    placeholder="(33) 99999-9999"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Cidade</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Ex: Caratinga"
                    value={formData.city || ''}
                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Estado (UF)</label>
                  <select
                    className="input-field"
                    value={formData.state || ''}
                    onChange={e => setFormData({ ...formData, state: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                  >
                    <option value="">Selecione o estado...</option>
                    {UF_OPTIONS.map(uf => <option key={uf} value={uf}>{uf}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Capital / Potencial de Compra (R$)</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Ex: 450000"
                    value={formData.capital}
                    onChange={e => setFormData({ ...formData, capital: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>E-mail (Opcional)</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="investidor@email.com"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Forma de Pagamento</label>
                  <select
                    className="input-field"
                    value={formData.paymentMethod}
                    onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                  >
                    {PAYMENT_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Temperatura / Potencial</label>
                  <select
                    className="input-field"
                    value={formData.temperature}
                    onChange={e => setFormData({ ...formData, temperature: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                  >
                    <option value="quente">Quente (Pronto para comprar)</option>
                    <option value="morno">Morno (Analisando oportunidades)</option>
                    <option value="frio">Frio (Longo prazo)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                  Perfil de Investimento
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {INTEREST_OPTIONS.map(opt => {
                    const active = (formData.interests || []).includes(opt);
                    return (
                      <label
                        key={opt}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.35rem 0.65rem',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          border: active ? '1px solid #f59e0b' : '1px solid var(--glass-border)',
                          backgroundColor: active ? 'rgba(245, 158, 11, 0.16)' : 'var(--bg-tertiary)',
                          color: active ? '#fde68a' : 'var(--text-secondary)'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => handleToggleInterest(opt)}
                          style={{ accentColor: '#f59e0b', margin: 0 }}
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Bairros / Regiões de Interesse</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ex: Centro, Santa Zita, Esplanada, Belvedere..."
                  value={formData.neighborhoods}
                  onChange={e => setFormData({ ...formData, neighborhoods: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Observações Estratégicas</label>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Perfil do investidor, retorno desejado, condições especiais..."
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={isSaving} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Save size={15} />
                  <span>{isSaving ? 'Salvando...' : (formData.id ? 'Salvar Alterações' : 'Cadastrar Investidor')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

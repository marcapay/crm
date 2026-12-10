import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  KeyRound,
  Search,
  RefreshCw,
  Eye,
  Printer,
  Trash2,
  CheckCircle2,
  Clock,
  FileSignature,
  Copy,
  Check,
  X,
  Phone,
  Building2,
  Calendar,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';

const STATUS_OPTIONS = [
  'Aguardando Retirada',
  'Chave Retirada',
  'Chave Devolvida'
];

function getStatusStyle(status) {
  const s = status || 'Aguardando Retirada';
  if (s === 'Chave Devolvida') {
    return { bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.35)', color: '#10b981' };
  }
  if (s === 'Chave Retirada') {
    return { bg: 'rgba(59, 130, 246, 0.14)', border: 'rgba(59, 130, 246, 0.35)', color: '#60a5fa' };
  }
  return { bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.35)', color: '#f59e0b' };
}

function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

function formatDateOnly(str) {
  if (!str) return '—';
  const m = String(str).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return str;
}

export default function PainelVisitacaoChaves({ onCountChange }) {
  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [updatingId, setUpdatingId] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const loadTerms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users?type=key_terms&_t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data?.terms) ? data.terms : [];
      setTerms(list);
      if (typeof onCountChange === 'function') {
        onCountChange(list.length);
      }
    } catch (err) {
      console.error('Erro ao carregar termos de visitação:', err);
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    loadTerms();
  }, [loadTerms]);

  const handleUpdateStatus = async (termId, nextStatus) => {
    setUpdatingId(termId);
    try {
      const res = await fetch('/api/users?type=key_terms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource: 'key_terms',
          action: 'update_status',
          id: termId,
          status: nextStatus
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        const updatedList = Array.isArray(data.terms)
          ? data.terms
          : terms.map(t => (t.id === termId ? { ...t, status: nextStatus } : t));
        setTerms(updatedList);
        if (selectedTerm && selectedTerm.id === termId) {
          setSelectedTerm(data.term || { ...selectedTerm, status: nextStatus });
        }
      }
    } catch (err) {
      console.error('Erro ao atualizar status do termo:', err);
    } finally {
      setUpdatingId('');
    }
  };

  const handleDelete = async (term) => {
    if (!window.confirm(`Excluir o termo ${term.protocolo || term.id} de ${term.nome}?`)) return;
    setUpdatingId(term.id);
    try {
      const res = await fetch(`/api/users?type=key_terms&id=${encodeURIComponent(term.id)}`, {
        method: 'DELETE'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        const nextList = Array.isArray(data.terms) ? data.terms : terms.filter(t => t.id !== term.id);
        setTerms(nextList);
        if (typeof onCountChange === 'function') {
          onCountChange(nextList.length);
        }
        if (selectedTerm?.id === term.id) setSelectedTerm(null);
      }
    } catch (err) {
      console.error('Erro ao excluir termo:', err);
    } finally {
      setUpdatingId('');
    }
  };

  const handleCopyTermLink = () => {
    const link = 'https://crm.araujoimoveiscaratinga.com.br/?termo-chaves=1';
    navigator.clipboard?.writeText(link).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handlePrintTerm = (term) => {
    const propLabel = term.tituloImovel
      ? `${term.tituloImovel}${term.codigoImovel ? ` (Cód. ${term.codigoImovel})` : ''}`
      : (term.codigoImovel ? `Cód. ${term.codigoImovel}` : 'Imóvel não informado');

    const w = window.open('', '_blank', 'width=840,height=920');
    if (!w) return;
    w.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Termo de Retirada de Chaves — ${term.protocolo || ''}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 36px; line-height: 1.55; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .title { font-size: 20px; font-weight: 800; margin: 0; }
    .sub { font-size: 12px; color: #475569; margin: 4px 0 0; }
    .badge { font-size: 12px; font-weight: 700; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 6px; }
    .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin-bottom: 18px; font-size: 13.5px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; font-size: 13.5px; margin-bottom: 18px; }
    .label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; display: block; }
    .sig-box { border: 1px dashed #94a3b8; border-radius: 8px; padding: 14px; text-align: center; margin-top: 20px; }
    .sig-img { max-height: 120px; max-width: 100%; }
    .footer { margin-top: 24px; font-size: 11.5px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">TERMO DE RESPONSABILIDADE PARA RETIRADA DE CHAVES</h1>
      <p class="sub">Araújo Imóveis • CRECI-MG J 8.993 • Rua Raul Soares, nº 171, Centro, Caratinga-MG</p>
    </div>
    <div class="badge">Protocolo: ${term.protocolo || '—'}</div>
  </div>

  <div class="grid">
    <div><span class="label">Visitante / Responsável</span><strong>${term.nome || '—'}</strong></div>
    <div><span class="label">CPF</span><strong>${term.cpf || '—'}</strong></div>
    <div><span class="label">WhatsApp / Telefone</span><strong>${term.telefone || '—'}</strong></div>
    <div><span class="label">Data da Retirada</span><strong>${formatDateOnly(term.dataRetirada)}</strong></div>
    <div style="grid-column: span 2;"><span class="label">Imóvel Solicitado</span><strong>${propLabel}</strong></div>
  </div>

  <div class="box">
    <strong>DECLARAÇÃO DE RESPONSABILIDADE</strong>
    <p>Declaro que estou solicitando e retirando a(s) chave(s) referente(s) ao imóvel <strong>${propLabel}</strong> junto à <strong>Araújo Imóveis (CRECI-MG J 8.993)</strong> exclusivamente para fins de visitação, comprometendo-me a:</p>
    <ul>
      <li>Devolver a(s) chave(s) no mesmo dia da retirada, dentro do horário comercial da imobiliária (8h às 18h);</li>
      <li>Zelar pela integridade do imóvel visitado, mantendo portas, janelas, luzes e registros devidamente fechados ao sair;</li>
      <li>Não copiar, emprestar ou repassar a(s) chave(s) a terceiros sem autorização expressa da Araújo Imóveis;</li>
      <li>Arcar com eventuais custos de cópia ou troca de fechadura em caso de perda ou extravio da(s) chave(s).</li>
    </ul>
  </div>

  <div class="sig-box">
    <span class="label" style="margin-bottom: 8px;">Assinatura Digital do Visitante</span>
    ${term.signatureDataUrl ? `<img class="sig-img" src="${term.signatureDataUrl}" alt="Assinatura digital" />` : '<p style="color:#94a3b8;">Sem imagem de assinatura</p>'}
    <div style="margin-top: 8px; font-size: 12px; color: #334155;"><strong>${term.nome || ''}</strong> — CPF ${term.cpf || ''}</div>
  </div>

  <div class="footer">
    Registrado eletronicamente em ${formatDateTime(term.signedAt)} • Status atual: ${term.status || 'Aguardando Retirada'}
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
    w.document.close();
  };

  const counts = useMemo(() => {
    const total = terms.length;
    const aguardando = terms.filter(t => (t.status || 'Aguardando Retirada') === 'Aguardando Retirada').length;
    const retirada = terms.filter(t => t.status === 'Chave Retirada').length;
    const devolvida = terms.filter(t => t.status === 'Chave Devolvida').length;
    return { total, aguardando, retirada, devolvida };
  }, [terms]);

  const filteredTerms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return terms.filter(t => {
      const currentStatus = t.status || 'Aguardando Retirada';
      if (statusFilter !== 'Todos' && currentStatus !== statusFilter) return false;
      if (!q) return true;
      return [
        t.protocolo,
        t.nome,
        t.cpf,
        t.telefone,
        t.codigoImovel,
        t.tituloImovel
      ].some(v => String(v || '').toLowerCase().includes(q));
    });
  }, [terms, search, statusFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Métricas de Visitação */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(18, 93, 210, 0.14)', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileSignature size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block' }}>Termos Assinados</span>
            <strong style={{ fontSize: '1.35rem', color: 'var(--text-primary)' }}>{counts.total}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.14)', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block' }}>Aguardando Retirada</span>
            <strong style={{ fontSize: '1.35rem', color: '#f59e0b' }}>{counts.aguardando}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(59, 130, 246, 0.14)', color: '#60a5fa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <KeyRound size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block' }}>Chaves em Visita</span>
            <strong style={{ fontSize: '1.35rem', color: '#60a5fa' }}>{counts.retirada}</strong>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem' }}>
          <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.14)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block' }}>Chaves Devolvidas</span>
            <strong style={{ fontSize: '1.35rem', color: '#10b981' }}>{counts.devolvida}</strong>
          </div>
        </div>
      </div>

      {/* Barra de Busca e Ações */}
      <div className="glass-card" style={{ padding: '1rem 1.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', flex: 1, minWidth: '260px' }}>
          <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '400px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
            <input
              type="text"
              className="form-input"
              placeholder="Buscar por cliente, CPF, protocolo ou código do imóvel..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', paddingLeft: '2.25rem' }}
            />
          </div>

          <select
            className="form-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ minWidth: '190px' }}
          >
            <option value="Todos">Todos os Status</option>
            {STATUS_OPTIONS.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleCopyTermLink}
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem' }}
          >
            {copiedLink ? <Check size={15} style={{ color: '#10b981' }} /> : <Copy size={15} />}
            <span>{copiedLink ? 'Link Copiado!' : 'Copiar Link do Termo'}</span>
          </button>

          <a
            href="/?termo-chaves=1"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', textDecoration: 'none' }}
          >
            <ExternalLink size={15} />
            <span>Abrir Termo</span>
          </a>

          <button
            type="button"
            onClick={loadTerms}
            className="btn btn-secondary"
            disabled={loading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem' }}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {/* Lista de Termos Assinados */}
      {loading ? (
        <div className="glass-card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
          Carregando termos de visitação assinados...
        </div>
      ) : filteredTerms.length === 0 ? (
        <div className="glass-card" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
          <KeyRound size={40} style={{ color: 'var(--text-tertiary)', marginBottom: '0.75rem', opacity: 0.6 }} />
          <h3 style={{ fontSize: '1.05rem', color: 'var(--text-primary)', margin: '0 0 0.35rem' }}>
            {terms.length === 0 ? 'Nenhum termo de visitação assinado ainda' : 'Nenhum termo encontrado com este filtro'}
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', margin: 0 }}>
            Assim que um cliente assinar o Termo de Retirada de Chaves pelo link do agente ou da imobiliária, ele aparecerá automaticamente aqui.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {filteredTerms.map(term => {
            const st = term.status || 'Aguardando Retirada';
            const stStyle = getStatusStyle(st);
            const propLabel = term.tituloImovel
              ? `${term.tituloImovel}${term.codigoImovel ? ` (${term.codigoImovel})` : ''}`
              : (term.codigoImovel || 'Imóvel não informado');

            return (
              <div
                key={term.id}
                className="glass-card"
                style={{
                  padding: '1.1rem 1.25rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  borderLeft: `4px solid ${stStyle.color}`
                }}
              >
                {/* Info Principal */}
                <div style={{ flex: '1 1 320px', minWidth: '250px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      padding: '0.2rem 0.55rem',
                      borderRadius: '6px',
                      backgroundColor: 'var(--bg-tertiary)',
                      color: 'var(--accent-cyan)',
                      border: '1px solid var(--glass-border)'
                    }}>
                      {term.protocolo || 'CHV'}
                    </span>
                    <span style={{
                      fontSize: '0.74rem',
                      fontWeight: '700',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '999px',
                      backgroundColor: stStyle.bg,
                      border: `1px solid ${stStyle.border}`,
                      color: stStyle.color
                    }}>
                      {st}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-tertiary)' }}>
                      Assinado em {formatDateTime(term.signedAt)}
                    </span>
                  </div>

                  <div style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                    {term.nome} <span style={{ fontWeight: '500', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>• CPF {term.cpf}</span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Building2 size={14} style={{ color: 'var(--accent-cyan)' }} />
                      <strong style={{ color: 'var(--text-primary)' }}>{propLabel}</strong>
                    </span>
                    {term.telefone && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Phone size={14} style={{ color: '#10b981' }} />
                        {term.telefone}
                      </span>
                    )}
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Calendar size={14} style={{ color: 'var(--text-tertiary)' }} />
                      Retirada: {formatDateOnly(term.dataRetirada)}
                    </span>
                  </div>
                </div>

                {/* Miniatura da Assinatura */}
                {term.signatureDataUrl && (
                  <div
                    onClick={() => setSelectedTerm(term)}
                    title="Clique para visualizar o termo completo"
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '8px',
                      padding: '0.35rem 0.6rem',
                      border: '1px solid var(--glass-border)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      minWidth: '130px'
                    }}
                  >
                    <img
                      src={term.signatureDataUrl}
                      alt={`Assinatura de ${term.nome}`}
                      style={{ height: '42px', maxWidth: '130px', objectFit: 'contain' }}
                    />
                    <span style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '2px' }}>Assinatura Digital</span>
                  </div>
                )}

                {/* Controles de Status e Ações */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <select
                    className="form-input"
                    value={st}
                    disabled={updatingId === term.id}
                    onChange={(e) => handleUpdateStatus(term.id, e.target.value)}
                    style={{ fontSize: '0.8rem', padding: '0.45rem 0.65rem', minWidth: '165px' }}
                  >
                    {STATUS_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setSelectedTerm(term)}
                    className="btn btn-secondary"
                    title="Visualizar Termo Assinado"
                    style={{ padding: '0.5rem 0.7rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem' }}
                  >
                    <Eye size={15} />
                    <span>Ver Termo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePrintTerm(term)}
                    className="btn btn-secondary"
                    title="Imprimir / Salvar PDF"
                    style={{ padding: '0.5rem 0.65rem' }}
                  >
                    <Printer size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(term)}
                    disabled={updatingId === term.id}
                    title="Excluir termo"
                    style={{
                      padding: '0.5rem 0.65rem',
                      borderRadius: 'var(--border-radius-sm)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      color: '#f87171',
                      cursor: 'pointer'
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Visualização Completa do Termo */}
      {selectedTerm && (
        <div
          onClick={() => setSelectedTerm(null)}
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
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              borderRadius: '16px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)'
            }}
          >
            <div style={{
              background: 'linear-gradient(135deg, #0b132b 0%, #162447 100%)',
              color: '#ffffff',
              padding: '1.25rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.75rem', color: '#6ee7b7', fontWeight: '700', marginBottom: '0.2rem' }}>
                  <ShieldCheck size={15} />
                  <span>TERMO ASSINADO DIGITALMENTE • {selectedTerm.protocolo}</span>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800' }}>
                  Termo de Responsabilidade — Retirada de Chaves
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTerm(null)}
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

            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem', fontSize: '0.88rem' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700', display: 'block' }}>Visitante</span>
                  <strong>{selectedTerm.nome}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700', display: 'block' }}>CPF</span>
                  <strong>{selectedTerm.cpf}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700', display: 'block' }}>WhatsApp / Telefone</span>
                  <strong>{selectedTerm.telefone || '—'}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700', display: 'block' }}>Data da Retirada</span>
                  <strong>{formatDateOnly(selectedTerm.dataRetirada)}</strong>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700', display: 'block' }}>Imóvel Solicitado</span>
                  <strong>
                    {selectedTerm.tituloImovel
                      ? `${selectedTerm.tituloImovel}${selectedTerm.codigoImovel ? ` (Cód. ${selectedTerm.codigoImovel})` : ''}`
                      : (selectedTerm.codigoImovel || 'Não informado')}
                  </strong>
                </div>
              </div>

              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '1rem 1.15rem',
                fontSize: '0.84rem',
                lineHeight: '1.55',
                color: '#334155',
                marginBottom: '1.25rem'
              }}>
                <p style={{ margin: '0 0 0.5rem' }}>
                  Declaro que estou solicitando e retirando a(s) chave(s) referente(s) ao imóvel acima junto à <strong>Araújo Imóveis (CRECI-MG J 8.993)</strong> exclusivamente para fins de visitação, comprometendo-me a devolvê-la(s) no mesmo dia em horário comercial, zelar pelo imóvel, não copiar ou repassar a terceiros e arcar com custos em caso de perda ou extravio.
                </p>
                <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                  Assinado em: {formatDateTime(selectedTerm.signedAt)} • Status: <strong>{selectedTerm.status || 'Aguardando Retirada'}</strong>
                </div>
              </div>

              <div style={{
                border: '1px dashed #cbd5e1',
                borderRadius: '10px',
                padding: '1rem',
                textAlign: 'center',
                backgroundColor: '#ffffff',
                marginBottom: '1.25rem'
              }}>
                <span style={{ fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700', display: 'block', marginBottom: '0.5rem' }}>
                  Assinatura Digital Coletada
                </span>
                {selectedTerm.signatureDataUrl ? (
                  <img
                    src={selectedTerm.signatureDataUrl}
                    alt="Assinatura digital"
                    style={{ maxHeight: '130px', maxWidth: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: 0 }}>Sem imagem de assinatura registrada.</p>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <select
                  value={selectedTerm.status || 'Aguardando Retirada'}
                  disabled={updatingId === selectedTerm.id}
                  onChange={(e) => handleUpdateStatus(selectedTerm.id, e.target.value)}
                  style={{
                    padding: '0.55rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    color: '#0f172a',
                    backgroundColor: '#f8fafc'
                  }}
                >
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>

                <div style={{ display: 'flex', gap: '0.6rem' }}>
                  <button
                    type="button"
                    onClick={() => handlePrintTerm(selectedTerm)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      padding: '0.6rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#125dd2',
                      color: '#ffffff',
                      fontWeight: '700',
                      fontSize: '0.85rem',
                      cursor: 'pointer'
                    }}
                  >
                    <Printer size={15} />
                    <span>Imprimir / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedTerm(null)}
                    style={{
                      padding: '0.6rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      color: '#334155',
                      fontWeight: '600',
                      fontSize: '0.85rem',
                      cursor: 'pointer'
                    }}
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

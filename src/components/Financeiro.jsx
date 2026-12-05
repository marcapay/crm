import React, { useState, useEffect, useRef } from 'react';
import {
  Wallet,
  Plus,
  Paperclip,
  Mic,
  Search,
  FileText,
  Trash2,
  Edit,
  User,
  UploadCloud,
  Image as ImageIcon,
  X,
  Download,
  ExternalLink,
  CreditCard,
  Repeat
} from 'lucide-react';

const PAYMENT_METHODS = [
  'PIX',
  'Dinheiro',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Transferência Bancária (TED/DOC)',
  'Boleto Bancário',
  'Cheque',
  'Outro'
];

const RECURRENCE_OPTIONS = [
  { value: 'Único', label: 'Pagamento Único' },
  { value: 'Mensal', label: 'Recorrente — Mensal' },
  { value: 'Semanal', label: 'Recorrente — Semanal' },
  { value: 'Quinzenal', label: 'Recorrente — Quinzenal' },
  { value: 'Trimestral', label: 'Recorrente — Trimestral' },
  { value: 'Semestral', label: 'Recorrente — Semestral' },
  { value: 'Anual', label: 'Recorrente — Anual' }
];

export default function Financeiro() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('todos'); // 'todos', 'entradas', 'saidas', 'docs'
  const [quickInput, setQuickInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  // Persistência limpa em localStorage (sem dados fictícios)
  const [transactions, setTransactions] = useState(() => {
    try {
      const savedV2 = localStorage.getItem('araujo_financeiro_transactions_v2');
      if (savedV2) {
        const parsed = JSON.parse(savedV2);
        if (Array.isArray(parsed)) return parsed;
      }
      // Migra eventuais lançamentos reais da v1, removendo os 2 registros fictícios (tx_1 e tx_2)
      const savedV1 = localStorage.getItem('araujo_financeiro_transactions_v1');
      if (savedV1) {
        const parsedV1 = JSON.parse(savedV1);
        if (Array.isArray(parsedV1)) {
          const cleaned = parsedV1.filter(
            (t) => t && t.id !== 'tx_1' && t.id !== 'tx_2'
          );
          localStorage.setItem('araujo_financeiro_transactions_v2', JSON.stringify(cleaned));
          localStorage.removeItem('araujo_financeiro_transactions_v1');
          return cleaned;
        }
      }
    } catch (_) {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('araujo_financeiro_transactions_v2', JSON.stringify(transactions));
    } catch (_) {}
  }, [transactions]);

  const [showNewModal, setShowNewModal] = useState(false);
  const [editingTxId, setEditingTxId] = useState(null);
  const [newDesc, setNewDesc] = useState('');
  const [newPerson, setNewPerson] = useState('');
  const [newType, setNewType] = useState('saida');
  const [newValue, setNewValue] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newStatus, setNewStatus] = useState('Pago');
  const [newPaymentMethod, setNewPaymentMethod] = useState('PIX');
  const [newRecurrence, setNewRecurrence] = useState('Único');
  const [newAttachments, setNewAttachments] = useState([]);
  const [viewingDocsTx, setViewingDocsTx] = useState(null);
  const modalFileInputRef = useRef(null);

  const openNewModal = () => {
    setEditingTxId(null);
    setNewDesc('');
    setNewPerson('');
    setNewType('saida');
    setNewValue('');
    setNewDueDate('');
    setNewStatus('Pago');
    setNewPaymentMethod('PIX');
    setNewRecurrence('Único');
    setNewAttachments([]);
    setShowNewModal(true);
  };

  const openEditModal = (tx) => {
    setEditingTxId(tx.id);
    setNewDesc(tx.description || '');
    setNewPerson(tx.person || '');
    setNewType(tx.type || 'saida');
    setNewValue(tx.value !== undefined && tx.value !== null ? String(tx.value) : '');
    setNewDueDate(tx.dueDate || '');
    setNewStatus(tx.status || 'Pago');
    setNewPaymentMethod(tx.paymentMethod || 'PIX');
    setNewRecurrence(tx.recurrence || 'Único');
    setNewAttachments(Array.isArray(tx.attachments) ? tx.attachments : []);
    setShowNewModal(true);
  };

  const handleUploadAttachments = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const readFile = (file) =>
      new Promise((resolve) => {
        if (file.size > 10 * 1024 * 1024) {
          alert(`O arquivo "${file.name}" excede 10MB e foi ignorado.`);
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          const sizeStr =
            file.size / 1024 > 1024
              ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
              : `${Math.max(1, Math.round(file.size / 1024))} KB`;
          resolve({
            id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            type: file.type || 'application/octet-stream',
            isImage: file.type.startsWith('image/'),
            size: sizeStr,
            dataUrl: ev.target.result,
            uploadedAt: new Date().toLocaleDateString('pt-BR')
          });
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });

    const loaded = (await Promise.all(files.map(readFile))).filter(Boolean);
    if (loaded.length > 0) {
      setNewAttachments((prev) => [...prev, ...loaded]);
    }
    if (modalFileInputRef.current) modalFileInputRef.current.value = '';
  };

  const handleRemoveAttachment = (attId) => {
    setNewAttachments((prev) => prev.filter((a) => a.id !== attId));
  };

  // Calculations
  const totalEntradas = transactions
    .filter((t) => t.type === 'entrada' && t.status === 'Pago')
    .reduce((sum, t) => sum + (Number(t.value) || 0), 0);

  const totalEntradasPendentes = transactions
    .filter((t) => t.type === 'entrada' && t.status !== 'Pago')
    .reduce((sum, t) => sum + (Number(t.value) || 0), 0);

  const totalSaidas = transactions
    .filter((t) => t.type === 'saida' && t.status === 'Pago')
    .reduce((sum, t) => sum + (Number(t.value) || 0), 0);

  const totalSaidasPendentes = transactions
    .filter((t) => t.type === 'saida' && t.status !== 'Pago')
    .reduce((sum, t) => sum + (Number(t.value) || 0), 0);

  const saldoCaixa = totalEntradas - totalSaidas;
  const previsaoAcumulada = (totalEntradas + totalEntradasPendentes) - (totalSaidas + totalSaidasPendentes);

  // Quick prompt handler (Barra de Transação)
  const handleQuickSubmit = (e) => {
    e.preventDefault();
    if (!quickInput.trim()) return;

    const textNorm = quickInput.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const valueMatch = quickInput.match(/(?:r\$\s*)?(\d+(?:[.,]\d{1,2})?)/i);
    const parsedVal = valueMatch ? parseFloat(valueMatch[1].replace(',', '.')) : 0;
    const isEntrada = /\b(receb|entrada|aluguel recebido|comiss|venda|pix recebido)\b/i.test(textNorm);

    let detectedPayment = 'PIX';
    if (/\b(credito)\b/.test(textNorm)) detectedPayment = 'Cartão de Crédito';
    else if (/\b(debito)\b/.test(textNorm)) detectedPayment = 'Cartão de Débito';
    else if (/\b(boleto)\b/.test(textNorm)) detectedPayment = 'Boleto Bancário';
    else if (/\b(dinheiro|especie)\b/.test(textNorm)) detectedPayment = 'Dinheiro';
    else if (/\b(ted|doc|transferencia)\b/.test(textNorm)) detectedPayment = 'Transferência Bancária (TED/DOC)';
    else if (/\b(cheque)\b/.test(textNorm)) detectedPayment = 'Cheque';

    let detectedRecurrence = 'Único';
    if (/\b(mensal|todo mes|recorrente)\b/.test(textNorm)) detectedRecurrence = 'Mensal';
    else if (/\b(semanal|toda semana)\b/.test(textNorm)) detectedRecurrence = 'Semanal';
    else if (/\b(quinzenal)\b/.test(textNorm)) detectedRecurrence = 'Quinzenal';
    else if (/\b(trimestral)\b/.test(textNorm)) detectedRecurrence = 'Trimestral';
    else if (/\b(semestral)\b/.test(textNorm)) detectedRecurrence = 'Semestral';
    else if (/\b(anual|todo ano)\b/.test(textNorm)) detectedRecurrence = 'Anual';

    const newTx = {
      id: `tx_${Date.now()}`,
      description: quickInput.trim(),
      person: 'Não especificado',
      type: isEntrada ? 'entrada' : 'saida',
      dueDate: new Date().toLocaleDateString('pt-BR'),
      status: 'Pago',
      paymentMethod: detectedPayment,
      recurrence: detectedRecurrence,
      value: isNaN(parsedVal) ? 0 : parsedVal,
      hasDoc: false,
      attachments: []
    };

    setTransactions([newTx, ...transactions]);
    setQuickInput('');
  };

  const handleSaveTransaction = (e) => {
    e.preventDefault();
    if (!newDesc.trim() || !newValue) return;

    const parsedValue = parseFloat(String(newValue).replace(',', '.'));
    if (isNaN(parsedValue)) return;

    const payload = {
      description: newDesc.trim(),
      person: newPerson.trim() || 'Não especificado',
      type: newType,
      dueDate: newDueDate.trim() || new Date().toLocaleDateString('pt-BR'),
      status: newStatus,
      paymentMethod: newPaymentMethod || 'PIX',
      recurrence: newRecurrence || 'Único',
      value: parsedValue,
      hasDoc: newAttachments.length > 0,
      docName: newAttachments[0]?.name || '',
      attachments: newAttachments
    };

    if (editingTxId) {
      setTransactions((prev) =>
        prev.map((t) => (t.id === editingTxId ? { ...t, ...payload } : t))
      );
    } else {
      setTransactions((prev) => [{ id: `tx_${Date.now()}`, ...payload }, ...prev]);
    }

    setShowNewModal(false);
    setEditingTxId(null);
    setNewDesc('');
    setNewPerson('');
    setNewValue('');
    setNewDueDate('');
    setNewPaymentMethod('PIX');
    setNewRecurrence('Único');
    setNewAttachments([]);
  };

  const handleDelete = (id) => {
    if (!window.confirm('Deseja realmente excluir esta transação?')) return;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  // Filter transactions
  const filteredTransactions = transactions.filter((t) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (t.description || '').toLowerCase().includes(q) ||
      (t.person || '').toLowerCase().includes(q) ||
      (t.paymentMethod || '').toLowerCase().includes(q) ||
      (t.recurrence || '').toLowerCase().includes(q);

    const hasAttachments = Boolean(t.hasDoc || (Array.isArray(t.attachments) && t.attachments.length > 0));
    const isRecurring = Boolean(t.recurrence && t.recurrence !== 'Único');
    if (filterType === 'entradas') return matchesSearch && t.type === 'entrada';
    if (filterType === 'saidas') return matchesSearch && t.type === 'saida';
    if (filterType === 'recorrentes') return matchesSearch && isRecurring;
    if (filterType === 'docs') return matchesSearch && hasAttachments;
    return matchesSearch;
  });

  return (
    <div style={styles.container}>
      {/* 1. Header */}
      <header style={styles.header}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={styles.headerIconBadge}>
              <Wallet size={22} style={{ color: '#60a5fa' }} />
            </div>
            <h1 className="title-gradient" style={styles.title}>Financeiro</h1>
          </div>
          <p style={styles.subtitle}>Controle de receitas e despesas da imobiliária</p>
        </div>

        <div style={styles.topActions}>
          <button type="button" className="btn btn-primary" style={styles.btnPrimary} onClick={openNewModal}>
            <Plus size={16} />
            <span>Nova Transação</span>
          </button>
        </div>
      </header>

      {/* 2. Top Summary Metric Cards Grid */}
      <div style={styles.cardsGrid}>
        {/* Entradas Realizadas */}
        <div className="glass-panel" style={styles.card}>
          <span style={styles.cardLabel}>ENTRADAS REALIZADAS</span>
          <div style={{ ...styles.cardValue, color: '#34d399' }}>
            R$ {totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <span style={{ ...styles.cardSub, color: '#34d399' }}>
            + R$ {totalEntradasPendentes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} a receber
          </span>
        </div>

        {/* Saídas Pagas */}
        <div className="glass-panel" style={styles.card}>
          <span style={styles.cardLabel}>SAÍDAS PAGAS</span>
          <div style={{ ...styles.cardValue, color: '#f87171' }}>
            R$ {totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <span style={{ ...styles.cardSub, color: '#f87171' }}>
            + R$ {totalSaidasPendentes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} pendentes
          </span>
        </div>

        {/* Saldo em Caixa */}
        <div className="glass-panel" style={styles.card}>
          <span style={styles.cardLabel}>SALDO EM CAIXA</span>
          <div style={{ ...styles.cardValue, color: saldoCaixa >= 0 ? '#34d399' : '#f87171' }}>
            {saldoCaixa < 0 ? '-' : ''}R$ {Math.abs(saldoCaixa).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>

        {/* Previsão Acumulada */}
        <div className="glass-panel" style={styles.card}>
          <span style={styles.cardLabel}>PREVISÃO ACUMULADA</span>
          <div style={{ ...styles.cardValue, color: '#60a5fa' }}>
            {previsaoAcumulada < 0 ? '-' : ''}R$ {Math.abs(previsaoAcumulada).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* 3. BARRA DE TRANSAÇÃO / AI PROMPT (POSICIONADA ACIMA DA TABELA DO MEIO) */}
      <form onSubmit={handleQuickSubmit} className="glass-panel" style={styles.quickBarContainer}>
        <button type="button" style={styles.quickBarIconBtn} title="Anexar comprovante ou documento">
          <Paperclip size={18} color="var(--text-secondary)" />
        </button>

        <input
          type="text"
          style={styles.quickBarInput}
          placeholder="Descreva a transação ou anexe um comprovante..."
          value={quickInput}
          onChange={(e) => setQuickInput(e.target.value)}
        />

        <button
          type="button"
          onClick={() => setIsRecording(!isRecording)}
          style={{
            ...styles.quickBarMicBtn,
            backgroundColor: isRecording ? '#ef4444' : 'var(--accent-primary)',
            color: isRecording ? '#ffffff' : 'var(--bg-primary)'
          }}
          title={isRecording ? 'Parar gravação de áudio' : 'Gravar por voz'}
        >
          <Mic size={17} />
        </button>
      </form>

      {/* 4. Table Toolbar & Filters */}
      <div className="glass-panel" style={styles.tableSection}>
        <div style={styles.toolbar}>
          {/* Search Input */}
          <div style={styles.searchWrapper}>
            <Search size={16} color="var(--text-tertiary)" style={styles.searchIcon} />
            <input
              type="text"
              placeholder="Buscar nas transações..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
          </div>

          {/* Filter Pills */}
          <div style={styles.filterPills}>
            <button
              type="button"
              style={{
                ...styles.pillBtn,
                backgroundColor: filterType === 'todos' ? 'var(--accent-primary)' : 'var(--glass-highlight)',
                color: filterType === 'todos' ? 'var(--bg-primary)' : 'var(--text-secondary)',
                borderColor: filterType === 'todos' ? 'var(--accent-primary)' : 'var(--glass-border)'
              }}
              onClick={() => setFilterType('todos')}
            >
              Todos
            </button>

            <button
              type="button"
              style={{
                ...styles.pillBtn,
                backgroundColor: filterType === 'entradas' ? 'rgba(52, 211, 153, 0.18)' : 'var(--glass-highlight)',
                color: '#34d399',
                borderColor: filterType === 'entradas' ? 'rgba(52, 211, 153, 0.45)' : 'var(--glass-border)'
              }}
              onClick={() => setFilterType('entradas')}
            >
              Entradas
            </button>

            <button
              type="button"
              style={{
                ...styles.pillBtn,
                backgroundColor: filterType === 'saidas' ? 'rgba(248, 113, 113, 0.18)' : 'var(--glass-highlight)',
                color: '#f87171',
                borderColor: filterType === 'saidas' ? 'rgba(248, 113, 113, 0.45)' : 'var(--glass-border)'
              }}
              onClick={() => setFilterType('saidas')}
            >
              Saídas
            </button>

            <button
              type="button"
              style={{
                ...styles.pillBtn,
                backgroundColor: filterType === 'recorrentes' ? 'rgba(96, 165, 250, 0.18)' : 'var(--glass-highlight)',
                color: '#60a5fa',
                borderColor: filterType === 'recorrentes' ? 'rgba(96, 165, 250, 0.45)' : 'var(--glass-border)'
              }}
              onClick={() => setFilterType('recorrentes')}
            >
              <Repeat size={13} />
              <span>Recorrentes</span>
            </button>

            <button
              type="button"
              style={{
                ...styles.pillBtn,
                backgroundColor: filterType === 'docs' ? 'rgba(96, 165, 250, 0.18)' : 'var(--glass-highlight)',
                color: '#60a5fa',
                borderColor: filterType === 'docs' ? 'rgba(96, 165, 250, 0.45)' : 'var(--glass-border)'
              }}
              onClick={() => setFilterType('docs')}
            >
              <FileText size={14} />
              <span>Com Docs</span>
            </button>
          </div>
        </div>

        {/* 5. Middle Table (Tabela do Meio) */}
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeaderRow}>
                <th style={styles.th}>DESCRIÇÃO</th>
                <th style={styles.th}>PESSOA / EMPRESA</th>
                <th style={styles.th}>TIPO</th>
                <th style={styles.th}>PAGAMENTO / FREQUÊNCIA</th>
                <th style={styles.th}>VENCIMENTO</th>
                <th style={styles.th}>STATUS</th>
                <th style={styles.th}>VALOR</th>
                <th style={styles.th}>DOCS</th>
                <th style={{ ...styles.th, textAlign: 'right' }}>AÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ ...styles.td, textAlign: 'center', color: 'var(--text-tertiary)', padding: '2rem' }}>
                    Nenhuma transação encontrada.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isRec = Boolean(tx.recurrence && tx.recurrence !== 'Único');
                  return (
                  <tr key={tx.id} className="table-row-hover" style={styles.tableRow}>
                    <td style={{ ...styles.td, fontWeight: '600', color: 'var(--text-primary)' }}>
                      {tx.description}
                    </td>
                    <td style={styles.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: 'var(--text-secondary)' }}>
                        <User size={14} color="var(--text-tertiary)" />
                        <span>{tx.person}</span>
                      </div>
                    </td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.typeBadge,
                          backgroundColor: tx.type === 'entrada' ? 'rgba(52, 211, 153, 0.14)' : 'rgba(248, 113, 113, 0.14)',
                          color: tx.type === 'entrada' ? '#34d399' : '#f87171',
                          border: `1px solid ${tx.type === 'entrada' ? 'rgba(52, 211, 153, 0.28)' : 'rgba(248, 113, 113, 0.28)'}`
                        }}
                      >
                        {tx.type === 'entrada' ? '+' : '-'} {tx.type === 'entrada' ? 'Entrada' : 'Saída'}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.22rem', alignItems: 'flex-start' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--text-primary)', fontWeight: '500' }}>
                          <CreditCard size={13} style={{ color: 'var(--text-tertiary)' }} />
                          <span>{tx.paymentMethod || 'PIX'}</span>
                        </span>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: '0.1rem 0.45rem',
                          borderRadius: '6px',
                          fontSize: '0.68rem',
                          fontWeight: '600',
                          backgroundColor: isRec ? 'rgba(96, 165, 250, 0.14)' : 'var(--glass-highlight)',
                          color: isRec ? '#60a5fa' : 'var(--text-tertiary)',
                          border: `1px solid ${isRec ? 'rgba(96, 165, 250, 0.3)' : 'var(--glass-border)'}`
                        }}>
                          {isRec && <Repeat size={10} />}
                          <span>{isRec ? `Recorrente • ${tx.recurrence}` : 'Único'}</span>
                        </span>
                      </div>
                    </td>
                    <td style={{ ...styles.td, color: 'var(--text-secondary)' }}>
                      {tx.dueDate}
                    </td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.statusBadge,
                          backgroundColor: tx.status === 'Pago' ? 'rgba(16, 185, 129, 0.16)' : 'rgba(96, 165, 250, 0.16)',
                          color: tx.status === 'Pago' ? '#34d399' : '#60a5fa',
                          border: `1px solid ${tx.status === 'Pago' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(96, 165, 250, 0.3)'}`
                        }}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td
                      style={{
                        ...styles.td,
                        fontWeight: '700',
                        color: tx.type === 'entrada' ? '#34d399' : '#f87171'
                      }}
                    >
                      {tx.type === 'entrada' ? '+' : '-'} R$ {tx.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td style={styles.td}>
                      {Array.isArray(tx.attachments) && tx.attachments.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setViewingDocsTx(tx)}
                          style={{
                            ...styles.btnAttachDoc,
                            color: '#60a5fa',
                            borderColor: 'rgba(96, 165, 250, 0.35)',
                            backgroundColor: 'rgba(96, 165, 250, 0.12)'
                          }}
                          title="Visualizar documentos e fotos anexados"
                        >
                          <Paperclip size={13} />
                          <span>{tx.attachments.length} arquivo{tx.attachments.length > 1 ? 's' : ''}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditModal(tx)}
                          style={styles.btnAttachDoc}
                          title="Anexar documentos ou fotos a esta transação"
                        >
                          <Paperclip size={13} />
                          <span>Anexar</span>
                        </button>
                      )}
                    </td>
                    <td style={{ ...styles.td, textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                        <button
                          type="button"
                          style={styles.btnIconAction}
                          onClick={() => openEditModal(tx)}
                          title="Editar"
                        >
                          <Edit size={15} color="var(--text-secondary)" />
                        </button>
                        <button
                          type="button"
                          style={styles.btnIconAction}
                          onClick={() => handleDelete(tx.id)}
                          title="Excluir"
                        >
                          <Trash2 size={15} color="#f87171" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Nova / Editar Transação (com upload de documentos e fotos) */}
      {showNewModal && (
        <div style={styles.modalOverlay} onClick={() => setShowNewModal(false)}>
          <div
            className="glass-panel"
            style={{ ...styles.modalCard, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ color: 'var(--text-primary)', fontSize: '1.125rem', margin: 0 }}>
                {editingTxId ? 'Editar Transação' : 'Cadastrar Nova Transação'}
              </h3>
              <button
                type="button"
                style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', display: 'flex', padding: '4px' }}
                onClick={() => setShowNewModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTransaction} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              <div className="input-group">
                <label style={styles.label}>Descrição</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ex: Conta de energia, aluguel, manutenção..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label style={styles.label}>Pessoa / Empresa</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Nome do cliente, fornecedor ou empresa"
                  value={newPerson}
                  onChange={(e) => setNewPerson(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="input-group">
                  <label style={styles.label}>Tipo</label>
                  <select
                    className="input-field"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                  >
                    <option value="saida">Saída (-)</option>
                    <option value="entrada">Entrada (+)</option>
                  </select>
                </div>

                <div className="input-group">
                  <label style={styles.label}>Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-field"
                    placeholder="0.00"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="input-group">
                  <label style={styles.label}>Vencimento</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="DD/MM/AAAA"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                  />
                </div>

                <div className="input-group">
                  <label style={styles.label}>Status</label>
                  <select
                    className="input-field"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                  >
                    <option value="Pago">Pago</option>
                    <option value="Pendente">Pendente</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="input-group">
                  <label style={styles.label}>Forma de Pagamento</label>
                  <select
                    className="input-field"
                    value={newPaymentMethod}
                    onChange={(e) => setNewPaymentMethod(e.target.value)}
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>
                </div>

                <div className="input-group">
                  <label style={styles.label}>Frequência / Recorrência</label>
                  <select
                    className="input-field"
                    value={newRecurrence}
                    onChange={(e) => setNewRecurrence(e.target.value)}
                  >
                    {RECURRENCE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Upload de Documentos e Fotos */}
              <div className="input-group">
                <label style={styles.label}>Documentos e Fotos (Comprovantes, Notas, Recibos)</label>
                <input
                  ref={modalFileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.xml"
                  onChange={handleUploadAttachments}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => modalFileInputRef.current?.click()}
                  style={{
                    width: '100%',
                    padding: '0.9rem 1rem',
                    borderRadius: '10px',
                    border: '1.5px dashed var(--glass-border)',
                    backgroundColor: 'var(--bg-primary)',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.8rem'
                  }}
                >
                  <UploadCloud size={20} style={{ color: '#60a5fa' }} />
                  <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                    Clique para subir documentos ou fotos
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                    PDF, JPG, PNG, Word, Excel (até 10MB por arquivo)
                  </span>
                </button>

                {newAttachments.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.65rem' }}>
                    {newAttachments.map((att) => (
                      <div
                        key={att.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.6rem',
                          padding: '0.45rem 0.65rem',
                          borderRadius: '8px',
                          backgroundColor: 'var(--glass-highlight)',
                          border: '1px solid var(--glass-border)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0 }}>
                          {att.isImage && att.dataUrl ? (
                            <img
                              src={att.dataUrl}
                              alt={att.name}
                              style={{ width: '34px', height: '34px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }}
                            />
                          ) : (
                            <FileText size={18} style={{ color: '#60a5fa', flexShrink: 0 }} />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.78rem', fontWeight: '600', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {att.name}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)' }}>
                              {att.isImage ? 'Foto' : 'Documento'} • {att.size}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(att.id)}
                          style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', padding: '4px', display: 'flex' }}
                          title="Remover arquivo"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowNewModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingTxId ? 'Salvar Alterações' : 'Salvar Transação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Visualizar Documentos e Fotos da Transação */}
      {viewingDocsTx && (
        <div style={styles.modalOverlay} onClick={() => setViewingDocsTx(null)}>
          <div
            className="glass-panel"
            style={{ ...styles.modalCard, maxWidth: '580px', maxHeight: '88vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ color: 'var(--text-primary)', fontSize: '1.05rem', margin: 0 }}>
                  Documentos e Fotos — {viewingDocsTx.description}
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                  {viewingDocsTx.person} • {viewingDocsTx.dueDate}
                </span>
              </div>
              <button
                type="button"
                style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', display: 'flex', padding: '4px' }}
                onClick={() => setViewingDocsTx(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {(viewingDocsTx.attachments || []).map((att) => (
                <div
                  key={att.id}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: '1px solid var(--glass-border)',
                    backgroundColor: 'var(--bg-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem'
                  }}
                >
                  {att.isImage && att.dataUrl && (
                    <img
                      src={att.dataUrl}
                      alt={att.name}
                      style={{ width: '100%', maxHeight: '280px', objectFit: 'contain', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)' }}
                    />
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                      {att.isImage ? <ImageIcon size={16} color="#60a5fa" /> : <FileText size={16} color="#60a5fa" />}
                      <span style={{ fontSize: '0.82rem', fontWeight: '600', color: 'var(--text-primary)' }}>{att.name}</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>({att.size})</span>
                    </div>
                    {att.dataUrl && (
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <a
                          href={att.dataUrl}
                          download={att.name}
                          className="btn btn-primary"
                          style={{ padding: '0.32rem 0.65rem', fontSize: '0.73rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                        >
                          <Download size={13} /> Baixar
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
    width: '100%',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  headerIconBadge: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    backgroundColor: 'rgba(59, 130, 246, 0.14)',
    border: '1px solid rgba(59, 130, 246, 0.28)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    margin: 0,
  },
  subtitle: {
    fontSize: '0.875rem',
    color: 'var(--text-secondary)',
    marginTop: '0.25rem',
  },
  topActions: {
    display: 'flex',
    gap: '0.625rem',
    flexWrap: 'wrap',
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.575rem 1.15rem',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
  btnSecondary: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.45rem',
    padding: '0.575rem 1.05rem',
    fontSize: '0.85rem',
    fontWeight: '600',
  },
  btnSecondarySmall: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.375rem',
    padding: '0.4rem 0.85rem',
    fontSize: '0.8rem',
    fontWeight: '600',
  },
  cardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1rem',
    width: '100%',
  },
  card: {
    backgroundColor: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderRadius: '14px',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.45rem',
  },
  cardLabel: {
    fontSize: '0.72rem',
    fontWeight: '700',
    letterSpacing: '0.05em',
    color: 'var(--text-tertiary)',
  },
  cardValue: {
    fontSize: '1.65rem',
    fontWeight: '800',
    lineHeight: '1.2',
  },
  cardSub: {
    fontSize: '0.75rem',
    fontWeight: '600',
  },

  // AI TRANSACTION BAR (POSICIONADA ACIMA DA TABELA DO MEIO)
  quickBarContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    backgroundColor: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderRadius: '14px',
    padding: '0.5rem 0.875rem',
    margin: '0.25rem 0',
  },
  quickBarIconBtn: {
    background: 'none',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    padding: '0.375rem',
    borderRadius: '8px',
  },
  quickBarInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
  },
  quickBarMicBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '9px',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },

  tableSection: {
    backgroundColor: 'var(--glass-bg)',
    border: '1px solid var(--glass-border)',
    borderRadius: '14px',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  searchWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    minWidth: '280px',
    flex: 1,
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
  },
  searchInput: {
    width: '100%',
    padding: '0.6rem 0.875rem 0.6rem 2.25rem',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: '10px',
    color: 'var(--text-primary)',
    fontSize: '0.85rem',
    outline: 'none',
  },
  filterPills: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    flexWrap: 'wrap',
  },
  pillBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    padding: '0.4rem 0.875rem',
    borderRadius: '8px',
    border: '1px solid var(--glass-border)',
    fontSize: '0.8rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  tableWrapper: {
    width: '100%',
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
  },
  tableHeaderRow: {
    borderBottom: '1px solid var(--glass-border)',
  },
  th: {
    padding: '0.875rem 1rem',
    fontSize: '0.72rem',
    fontWeight: '700',
    color: 'var(--text-secondary)',
    letterSpacing: '0.05em',
  },
  tableRow: {
    borderBottom: '1px solid var(--glass-border)',
    transition: 'background-color 0.2s',
  },
  td: {
    padding: '0.875rem 1rem',
    fontSize: '0.85rem',
  },
  typeBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.2rem 0.625rem',
    borderRadius: '12px',
    fontSize: '0.73rem',
    fontWeight: '600',
  },
  statusBadge: {
    display: 'inline-block',
    padding: '0.2rem 0.625rem',
    borderRadius: '12px',
    fontSize: '0.73rem',
    fontWeight: '600',
  },
  btnAttachDoc: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.375rem',
    backgroundColor: 'var(--glass-highlight)',
    border: '1px solid var(--glass-border)',
    borderRadius: '6px',
    padding: '0.3rem 0.625rem',
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  btnIconAction: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0.375rem',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
  },
  modalCard: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: '16px',
    padding: '1.5rem',
    width: '100%',
    maxWidth: '460px',
  },
  label: {
    fontSize: '0.8125rem',
    color: 'var(--text-secondary)',
    marginBottom: '0.25rem',
    display: 'block',
  }
};

import React, { useState, useRef, useEffect } from 'react';
import ClientLogo from './ClientLogo';
import {
  FileSignature,
  CheckCircle2,
  RotateCcw,
  Printer,
  MapPin,
  Clock,
  ShieldCheck,
  KeyRound,
  AlertCircle
} from 'lucide-react';

const getTodayBrazilISO = () => {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  } catch {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
};

const formatDateBR = (isoDate) => {
  const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : isoDate;
};

export default function TermoRetiradaChavePublico() {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const initialCode = (params.get('imovel') || params.get('codigo') || '').trim();
  const initialTitle = (params.get('titulo') || '').trim();
  const initialName = (params.get('cliente') || params.get('nome') || '').trim();
  const initialPhone = (params.get('telefone') || params.get('phone') || '').trim();
  const isPropertyLocked = Boolean(initialCode || initialTitle);
  const fixedDateISO = getTodayBrazilISO();

  const [availableProperties, setAvailableProperties] = useState([]);
  const [formData, setFormData] = useState({
    nome: initialName,
    cpf: '',
    rg: '',
    telefone: initialPhone,
    codigoImovel: initialCode.toUpperCase(),
    tituloImovel: initialTitle,
    dataRetirada: fixedDateISO,
    aceito: false
  });

  useEffect(() => {
    fetch('/api/properties?includeAll=1&_t=' + Date.now(), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : []))
      .then(list => {
        if (!Array.isArray(list)) return;
        setAvailableProperties(list);
        if (initialCode) {
          const found = list.find(p => String(p.code || '').toUpperCase() === initialCode.toUpperCase());
          if (found) {
            setFormData(prev => ({
              ...prev,
              codigoImovel: found.code || prev.codigoImovel,
              tituloImovel: found.title || prev.tituloImovel
            }));
          }
        }
      })
      .catch(() => {});
  }, [initialCode]);

  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [signedRecord, setSignedRecord] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [signedRecord]);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e) => {
    if (e.cancelable) e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getPoint(e);
    isDrawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const draw = (e) => {
    if (!isDrawingRef.current) return;
    if (e.cancelable) e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    if (!hasSignature) setHasSignature(true);
  };

  const stopDrawing = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && hasSignature) {
      setSignatureDataUrl(canvas.toDataURL('image/png'));
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    setSignatureDataUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.nome.trim() || !formData.cpf.trim() || !formData.telefone.trim()) {
      setErrorMsg('Preencha Nome Completo, CPF e WhatsApp/Telefone.');
      return;
    }
    if (!formData.codigoImovel.trim() && !formData.tituloImovel.trim()) {
      setErrorMsg('Selecione ou informe o imóvel cuja chave você vai retirar.');
      return;
    }
    if (!hasSignature) {
      setErrorMsg('Por favor, faça sua assinatura digital no quadro abaixo antes de confirmar.');
      return;
    }
    if (!formData.aceito) {
      setErrorMsg('Marque a caixa de concordância com os termos para concluir.');
      return;
    }

    const sigImg = canvasRef.current ? canvasRef.current.toDataURL('image/png') : signatureDataUrl;
    setSignatureDataUrl(sigImg);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/users?type=key_terms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource: 'key_terms',
          term: {
            nome: formData.nome.trim(),
            cpf: formData.cpf.trim(),
            rg: formData.rg.trim(),
            telefone: formData.telefone.trim(),
            codigoImovel: formData.codigoImovel.trim().toUpperCase(),
            tituloImovel: formData.tituloImovel.trim(),
            dataRetirada: formData.dataRetirada,
            signatureDataUrl: sigImg
          }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'Não foi possível registrar o termo. Tente novamente.');
        return;
      }
      setSignedRecord(data.term);
    } catch (err) {
      setErrorMsg('Erro de conexão ao enviar o termo assinado. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const propDisplay = formData.tituloImovel
    ? `${formData.tituloImovel}${formData.codigoImovel ? ` (Cód. ${formData.codigoImovel})` : ''}`
    : formData.codigoImovel
      ? `Cód. ${formData.codigoImovel}`
      : 'selecionado abaixo';

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #0b132b 0%, #111c38 35%, #f1f5f9 35%, #f1f5f9 100%)',
      padding: '2rem 1rem 3rem',
      fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      color: '#0f172a'
    }}>
      <div style={{
        maxWidth: '760px',
        margin: '0 auto',
        backgroundColor: '#ffffff',
        borderRadius: '18px',
        boxShadow: '0 20px 50px rgba(15, 23, 42, 0.18)',
        overflow: 'hidden',
        border: '1px solid #e2e8f0'
      }}>
        {/* Cabeçalho Oficial */}
        <div style={{
          background: 'linear-gradient(135deg, #0b132b 0%, #172554 100%)',
          padding: '1.75rem 2rem',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <ClientLogo height={48} theme="dark" />
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#93c5fd', fontWeight: '700' }}>
                Documento Digital Oficial • CRECI-MG J 8.993
              </div>
              <h1 style={{ margin: '0.2rem 0 0 0', fontSize: '1.25rem', fontWeight: '800', color: '#ffffff' }}>
                Termo de Responsabilidade para Retirada de Chaves
              </h1>
            </div>
          </div>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.75rem',
            borderRadius: '999px',
            backgroundColor: 'rgba(16, 185, 129, 0.18)',
            border: '1px solid rgba(52, 211, 153, 0.4)',
            color: '#6ee7b7',
            fontSize: '0.75rem',
            fontWeight: '700'
          }}>
            <ShieldCheck size={14} />
            <span>Assinatura Digital Segura</span>
          </div>
        </div>

        {/* Corpo */}
        <div style={{ padding: '1.75rem 2rem' }}>
          {signedRecord ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{
                padding: '1.25rem',
                borderRadius: '12px',
                backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.85rem'
              }}>
                <CheckCircle2 size={26} style={{ color: '#059669', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#065f46' }}>
                    Termo Assinado com Sucesso!
                  </h2>
                  <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.88rem', color: '#047857', lineHeight: 1.5 }}>
                    Nossa equipe já foi notificada. Você já pode comparecer à <strong>Araújo Imóveis</strong> para retirar a chave apresentando um documento com foto.
                  </p>
                </div>
              </div>

              {/* Resumo do Comprovante */}
              <div style={{
                border: '1px solid #cbd5e1',
                borderRadius: '12px',
                padding: '1.25rem',
                backgroundColor: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
                fontSize: '0.88rem'
              }}>
                <div><strong>Protocolo:</strong> {signedRecord.protocolo || signedRecord.id}</div>
                <div><strong>Signatário:</strong> {signedRecord.nome} • <strong>CPF:</strong> {signedRecord.cpf}</div>
                <div><strong>Telefone:</strong> {signedRecord.telefone}</div>
                <div><strong>Imóvel:</strong> {propDisplay}</div>
                <div><strong>Assinado em:</strong> {new Date(signedRecord.signedAt).toLocaleString('pt-BR')}</div>
                {signatureDataUrl && (
                  <div style={{ marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px dashed #cbd5e1' }}>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.35rem' }}>Assinatura Digital Registrada:</div>
                    <img
                      src={signatureDataUrl}
                      alt="Assinatura digital"
                      style={{ maxHeight: '90px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.4rem' }}
                    />
                  </div>
                )}
              </div>

              {/* Endereço da Imobiliária */}
              <div style={{
                padding: '1rem 1.25rem',
                borderRadius: '12px',
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
                fontSize: '0.86rem',
                color: '#1e3a8a'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: '700' }}>
                  <MapPin size={16} />
                  <span>Local de Retirada: Rua Raul Soares, nº 171, Centro, Caratinga - MG (prédio amarelo ao lado da Prefeitura)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Clock size={15} />
                  <span>Atendimento: Segunda a Sexta de 08h às 18h • Sábado de 08h às 12h</span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.7rem 1.25rem',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#1d4ed8',
                    color: '#ffffff',
                    fontWeight: '700',
                    fontSize: '0.88rem',
                    cursor: 'pointer'
                  }}
                >
                  <Printer size={16} />
                  <span>Imprimir / Salvar Comprovante (PDF)</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Cláusulas do Termo */}
              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.15rem 1.25rem',
                fontSize: '0.87rem',
                lineHeight: 1.6,
                color: '#334155'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: '800', color: '#0f172a', marginBottom: '0.5rem' }}>
                  <KeyRound size={16} style={{ color: '#2563eb' }} />
                  <span>DECLARAÇÃO DE RESPONSABILIDADE</span>
                </div>
                <p style={{ margin: '0 0 0.55rem 0' }}>
                  Declaro que estou solicitando e retirando a(s) chave(s) referente(s) ao imóvel <strong>{propDisplay}</strong> junto à <strong>Araújo Imóveis (CRECI-MG J 8.993)</strong> exclusivamente para fins de visitação, comprometendo-me a:
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <li>Devolver a(s) chave(s) no mesmo dia da retirada, dentro do horário comercial da imobiliária;</li>
                  <li>Zelar pela integridade do imóvel visitado, mantendo portas, janelas, luzes e registros devidamente fechados ao sair;</li>
                  <li>Não copiar, emprestar ou repassar a(s) chave(s) a terceiros sem autorização expressa da Araújo Imóveis;</li>
                  <li>Arcar com eventuais custos de cópia ou troca de fechadura em caso de perda ou extravio da(s) chave(s).</li>
                </ul>
              </div>

              {/* Dados do Solicitante */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334155', marginBottom: '0.3rem' }}>
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Seu nome completo"
                    value={formData.nome}
                    onChange={e => setFormData({ ...formData, nome: e.target.value })}
                    style={{ width: '100%', padding: '0.68rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.9rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334155', marginBottom: '0.3rem' }}>
                    CPF *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="000.000.000-00"
                    value={formData.cpf}
                    onChange={e => setFormData({ ...formData, cpf: e.target.value })}
                    style={{ width: '100%', padding: '0.68rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.9rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334155', marginBottom: '0.3rem' }}>
                    WhatsApp / Telefone *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="(33) 99999-9999"
                    value={formData.telefone}
                    onChange={e => setFormData({ ...formData, telefone: e.target.value })}
                    style={{ width: '100%', padding: '0.68rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.9rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334155', marginBottom: '0.3rem' }}>
                    Imóvel Solicitado *
                  </label>
                  {isPropertyLocked ? (
                    <input
                      type="text"
                      readOnly
                      tabIndex={-1}
                      value={
                        formData.codigoImovel && formData.tituloImovel
                          ? `${formData.codigoImovel} — ${formData.tituloImovel}`
                          : (formData.tituloImovel || formData.codigoImovel)
                      }
                      style={{
                        width: '100%',
                        padding: '0.68rem 0.85rem',
                        borderRadius: '9px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.9rem',
                        boxSizing: 'border-box',
                        backgroundColor: '#f1f5f9',
                        color: '#334155',
                        fontWeight: '600',
                        cursor: 'not-allowed'
                      }}
                    />
                  ) : availableProperties.length > 0 ? (
                    <select
                      required
                      value={formData.codigoImovel}
                      onChange={e => {
                        const code = e.target.value;
                        const found = availableProperties.find(p => String(p.code || '').toUpperCase() === code.toUpperCase());
                        setFormData({
                          ...formData,
                          codigoImovel: code,
                          tituloImovel: found ? `${found.title}${found.neighborhood ? ` — ${found.neighborhood}` : ''}` : ''
                        });
                      }}
                      style={{ width: '100%', padding: '0.68rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.9rem', boxSizing: 'border-box', backgroundColor: '#ffffff', color: '#0f172a' }}
                    >
                      <option value="">Selecione o imóvel...</option>
                      {availableProperties.map(p => (
                        <option key={p.id || p.code} value={p.code}>
                          {p.code} — {p.title}{p.neighborhood ? ` (${p.neighborhood})` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="Ex: IM-0005"
                      value={formData.codigoImovel}
                      onChange={e => setFormData({ ...formData, codigoImovel: e.target.value })}
                      style={{ width: '100%', padding: '0.68rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.9rem', boxSizing: 'border-box' }}
                    />
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334155', marginBottom: '0.3rem' }}>
                    Data da Retirada
                  </label>
                  <input
                    type="text"
                    readOnly
                    tabIndex={-1}
                    value={formatDateBR(formData.dataRetirada)}
                    style={{
                      width: '100%',
                      padding: '0.68rem 0.85rem',
                      borderRadius: '9px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.9rem',
                      boxSizing: 'border-box',
                      backgroundColor: '#f1f5f9',
                      color: '#334155',
                      fontWeight: '600',
                      cursor: 'not-allowed'
                    }}
                  />
                </div>
              </div>

              {/* Área de Assinatura Digital */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <FileSignature size={16} style={{ color: '#2563eb' }} />
                    <span>Assinatura Digital (assinatura com o dedo ou mouse) *</span>
                  </label>
                  <button
                    type="button"
                    onClick={clearSignature}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.3rem 0.65rem',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#f8fafc',
                      color: '#475569',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    <RotateCcw size={13} />
                    <span>Limpar</span>
                  </button>
                </div>

                <div style={{
                  border: '2px dashed #94a3b8',
                  borderRadius: '12px',
                  backgroundColor: '#ffffff',
                  overflow: 'hidden',
                  position: 'relative',
                  touchAction: 'none'
                }}>
                  <canvas
                    ref={canvasRef}
                    width={680}
                    height={190}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    style={{ width: '100%', height: '185px', display: 'block', cursor: 'crosshair' }}
                  />
                  {!hasSignature && (
                    <div style={{
                      pointerEvents: 'none',
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#94a3b8',
                      fontSize: '0.88rem'
                    }}>
                      Assine aqui dentro
                    </div>
                  )}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', fontSize: '0.84rem', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={formData.aceito}
                  onChange={e => setFormData({ ...formData, aceito: e.target.checked })}
                  style={{ marginTop: '3px', width: '16px', height: '16px', accentColor: '#2563eb' }}
                />
                <span>Li e concordo com todos os termos acima e confirmo minha assinatura digital para retirada da chave na Araújo Imóveis.</span>
              </label>

              {errorMsg && (
                <div style={{
                  padding: '0.7rem 0.9rem',
                  borderRadius: '8px',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}>
                  <AlertCircle size={16} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '0.9rem 1.5rem',
                  borderRadius: '11px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                  color: '#ffffff',
                  fontWeight: '800',
                  fontSize: '0.95rem',
                  cursor: isSubmitting ? 'wait' : 'pointer',
                  boxShadow: '0 8px 20px rgba(37, 99, 235, 0.3)'
                }}
              >
                {isSubmitting ? 'Registrando Assinatura...' : 'Assinar Termo Digitalmente'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

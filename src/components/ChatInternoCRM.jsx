import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { X, Send, Users, MessageCircle, Hash, Trash2 } from 'lucide-react';

function makeDmChannelId(emailA, emailB) {
  const pair = [String(emailA || '').trim().toLowerCase(), String(emailB || '').trim().toLowerCase()].sort();
  return `dm:${pair[0]}__${pair[1]}`;
}

function formatTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function ChatInternoCRM({ isOpen, onClose, onUnreadCountChange }) {
  const { profile, systemUsers = [] } = useApp();
  const [messages, setMessages] = useState([]);
  const [activeChannel, setActiveChannel] = useState('geral'); // 'geral' or dm:<a__b>
  const [activeTargetUser, setActiveTargetUser] = useState(null);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);

  const myEmail = String(profile?.email || '').trim().toLowerCase();
  const myName = profile?.name || 'Equipe';
  const myUserRecord = systemUsers.find(u => String(u.email || '').trim().toLowerCase() === myEmail);
  const myColor = myUserRecord?.color || '#3b82f6';

  const lastSeenKey = `araujo_internal_chat_seen_${myEmail || 'default'}`;

  // Apenas equipe interna (Administradores e Colaboradores)
  const teamMembers = useMemo(() => {
    return (systemUsers || []).filter(u => {
      if (!u || !u.email) return false;
      const email = String(u.email).trim().toLowerCase();
      if (email === myEmail) return false;
      const role = String(u.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return role !== 'proprietario' && role !== 'inquilino';
    });
  }, [systemUsers, myEmail]);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/users?type=internal_chat&_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      }
    } catch {
      // silencioso
    }
  };

  // Polling: a cada 4s quando aberto, a cada 20s quando fechado (para badge de não lidas)
  useEffect(() => {
    fetchMessages();
    const intervalMs = isOpen ? 4000 : 20000;
    const timer = setInterval(fetchMessages, intervalMs);
    return () => clearInterval(timer);
  }, [isOpen]);

  // Marca como lido quando aberto e calcula não lidas quando fechado
  useEffect(() => {
    if (isOpen) {
      try {
        localStorage.setItem(lastSeenKey, new Date().toISOString());
      } catch {}
      onUnreadCountChange?.(0);
      return;
    }

    try {
      const lastSeen = localStorage.getItem(lastSeenKey);
      const lastSeenMs = lastSeen ? new Date(lastSeen).getTime() : 0;
      const unread = messages.filter(m => {
        if (!m || m.senderEmail === myEmail) return false;
        const isForMe = m.channelId === 'geral' || m.recipientEmail === myEmail || String(m.channelId || '').includes(myEmail);
        if (!isForMe) return false;
        const ts = m.createdAt ? new Date(m.createdAt).getTime() : 0;
        return ts > lastSeenMs;
      }).length;
      onUnreadCountChange?.(unread);
    } catch {
      onUnreadCountChange?.(0);
    }
  }, [isOpen, messages, myEmail, lastSeenKey, onUnreadCountChange]);

  const channelMessages = useMemo(() => {
    return messages.filter(m => m.channelId === activeChannel);
  }, [messages, activeChannel]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, channelMessages.length, activeChannel]);

  const handleSend = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;

    setIsSending(true);
    setDraft('');
    try {
      const res = await fetch('/api/users?type=internal_chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource: 'internal_chat',
          message: {
            channelId: activeChannel,
            senderEmail: myEmail,
            senderName: myName,
            senderColor: myColor,
            recipientEmail: activeTargetUser?.email || '',
            text
          }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.messages)) {
        setMessages(data.messages);
        try { localStorage.setItem(lastSeenKey, new Date().toISOString()); } catch {}
      }
    } catch {
      setDraft(text);
    } finally {
      setIsSending(false);
    }
  };

  const handleDeleteMsg = async (msgId) => {
    try {
      const res = await fetch(`/api/users?type=internal_chat&id=${encodeURIComponent(msgId)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } catch {}
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={e => e.stopPropagation()}
      style={{
        position: 'fixed',
        bottom: '16px',
        left: '256px',
        width: 'min(620px, calc(100vw - 28px))',
        height: 'min(520px, calc(100vh - 36px))',
        zIndex: 9998,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '14px',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: '0 18px 50px rgba(0, 0, 0, 0.55)'
      }}
    >
      {/* Header */}
      <div style={{
        padding: '0.8rem 1rem',
        background: 'linear-gradient(135deg, #0f172a, #172554)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        color: '#ffffff'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <MessageCircle size={18} style={{ color: '#38bdf8' }} />
          <div>
            <div style={{ fontWeight: '700', fontSize: '0.9rem', lineHeight: 1.15 }}>
              Chat Interno da Equipe
            </div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
              {activeChannel === 'geral'
                ? 'Canal Geral • Todos os membros internos'
                : `Conversa privada com ${activeTargetUser?.name || 'Membro'}`}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.14)',
            borderRadius: '8px',
            color: '#e2e8f0',
            width: '28px',
            height: '28px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
          title="Fechar Chat Interno"
        >
          <X size={15} />
        </button>
      </div>

      {/* Body: Canais + Mensagens */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Lista de Canais / Equipe */}
        <div style={{
          width: '175px',
          flexShrink: 0,
          borderRight: '1px solid var(--glass-border)',
          backgroundColor: 'var(--bg-tertiary)',
          padding: '0.55rem',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.25rem'
        }}>
          <div style={{ fontSize: '0.66rem', fontWeight: '700', color: 'var(--text-tertiary)', textTransform: 'uppercase', padding: '0.25rem 0.4rem' }}>
            Canais
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveChannel('geral');
              setActiveTargetUser(null);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.48rem 0.55rem',
              borderRadius: '8px',
              border: 'none',
              background: activeChannel === 'geral' ? 'rgba(59, 130, 246, 0.22)' : 'transparent',
              color: activeChannel === 'geral' ? '#60a5fa' : 'var(--text-primary)',
              fontWeight: activeChannel === 'geral' ? '700' : '500',
              fontSize: '0.78rem',
              cursor: 'pointer',
              textAlign: 'left'
            }}
          >
            <Hash size={14} />
            <span>Equipe Geral</span>
          </button>

          <div style={{ fontSize: '0.66rem', fontWeight: '700', color: 'var(--text-tertiary)', textTransform: 'uppercase', padding: '0.55rem 0.4rem 0.25rem' }}>
            Mensagens Diretas
          </div>
          {teamMembers.length === 0 ? (
            <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', padding: '0.25rem 0.4rem' }}>
              Nenhum outro membro
            </div>
          ) : (
            teamMembers.map(member => {
              const dmId = makeDmChannelId(myEmail, member.email);
              const isSelected = activeChannel === dmId;
              return (
                <button
                  key={member.id || member.email}
                  type="button"
                  onClick={() => {
                    setActiveChannel(dmId);
                    setActiveTargetUser(member);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.45rem 0.55rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: isSelected ? 'rgba(59, 130, 246, 0.22)' : 'transparent',
                    color: isSelected ? '#60a5fa' : 'var(--text-primary)',
                    fontWeight: isSelected ? '700' : '500',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                    overflow: 'hidden'
                  }}
                >
                  <span style={{
                    width: '9px',
                    height: '9px',
                    borderRadius: '50%',
                    backgroundColor: member.color || '#3b82f6',
                    flexShrink: 0
                  }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {member.name}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Área de Conversa */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '0.85rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem'
          }}>
            {channelMessages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.8rem', padding: '1rem' }}>
                <Users size={26} style={{ opacity: 0.5, marginBottom: '0.4rem' }} />
                <div>Nenhuma mensagem ainda neste canal.</div>
                <div style={{ fontSize: '0.72rem', marginTop: '0.2rem' }}>Envie uma mensagem para começar a conversa!</div>
              </div>
            ) : (
              channelMessages.map(msg => {
                const isMine = msg.senderEmail === myEmail;
                return (
                  <div
                    key={msg.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isMine ? 'flex-end' : 'flex-start'
                    }}
                  >
                    <div style={{
                      maxWidth: '82%',
                      padding: '0.55rem 0.8rem',
                      borderRadius: isMine ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                      backgroundColor: isMine ? '#1d4ed8' : 'var(--bg-tertiary)',
                      border: isMine ? '1px solid rgba(96, 165, 250, 0.35)' : '1px solid var(--glass-border)',
                      color: isMine ? '#ffffff' : 'var(--text-primary)'
                    }}>
                      {!isMine && (
                        <div style={{
                          fontSize: '0.7rem',
                          fontWeight: '700',
                          color: msg.senderColor || '#38bdf8',
                          marginBottom: '0.2rem'
                        }}>
                          {msg.senderName}
                        </div>
                      )}
                      <div style={{ fontSize: '0.82rem', lineHeight: 1.4, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {msg.text}
                      </div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '0.4rem',
                        marginTop: '0.25rem',
                        fontSize: '0.65rem',
                        opacity: 0.72
                      }}>
                        <span>{formatTime(msg.createdAt)}</span>
                        {isMine && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMsg(msg.id)}
                            style={{ background: 'none', border: 'none', color: 'inherit', padding: 0, cursor: 'pointer', display: 'inline-flex' }}
                            title="Apagar mensagem"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input de envio */}
          <form
            onSubmit={handleSend}
            style={{
              padding: '0.65rem',
              borderTop: '1px solid var(--glass-border)',
              display: 'flex',
              gap: '0.45rem',
              backgroundColor: 'var(--bg-tertiary)'
            }}
          >
            <input
              type="text"
              className="input-field"
              placeholder={activeChannel === 'geral' ? 'Mensagem para toda a equipe...' : `Mensagem para ${activeTargetUser?.name || ''}...`}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              style={{ flex: 1, fontSize: '0.82rem', height: '38px' }}
            />
            <button
              type="submit"
              disabled={!draft.trim() || isSending}
              className="btn btn-primary"
              style={{ padding: '0 0.9rem', height: '38px', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Send size={14} />
              <span>Enviar</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

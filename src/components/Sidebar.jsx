import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import ClientLogo from './ClientLogo';
import { filterAlertsForUser } from '../utils/kanbanHelpers';
import { 
  LayoutDashboard, 
  Columns, 
  MessageSquare, 
  Users, 
  UserPlus,
  Link2, 
  Settings, 
  LogOut, 
  Sun, 
  Moon,
  User,
  Bell,
  Building2,
  ClipboardList,
  SearchCheck,
  Sparkles,
  Globe,
  HardHat,
  Wallet,
  Eye,
  ShieldCheck,
  ChevronLeft
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose, isCollapsed = false, onToggleCollapse }) {
  const { 
    activeModule, 
    setActiveModule, 
    profile, 
    logout, 
    theme, 
    setTheme,
    unreadChats = [],
    returnAlerts = [],
    markReturnAlertRead,
    openConversationFromAlert,
    effectiveRole,
    impersonatedRole,
    isRealAdmin,
    startRoleImpersonation,
    stopRoleImpersonation,
  } = useApp();

  const currentProfile = profile || { name: 'Usuário', role: 'Administrador', email: '', avatar: '' };
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isImpersonateOpen, setIsImpersonateOpen] = useState(false);
  const menuRef = useRef(null);

  const myReturnAlerts = filterAlertsForUser(returnAlerts, profile);
  const hasUnreadMessages = (unreadChats && unreadChats.length > 0) || myReturnAlerts.length > 0;

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsProfileOpen(false);
        setIsAlertsOpen(false);
        setIsImpersonateOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuRef]);

  const userRole = (effectiveRole || profile?.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const allMenuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'kanban', name: 'Kanban', icon: Columns },
    { id: 'conversas', name: 'Conversas', icon: MessageSquare },
    { id: 'clientes', name: 'Prospectos', icon: UserPlus },
    { id: 'visita-tecnica', name: 'Imóveis', icon: ClipboardList },
    { id: 'demanda-locacao', name: 'Demanda de Locação', icon: SearchCheck },
    { id: 'gestao-portais', name: 'Clientes', icon: Users },
    { id: 'prestadores', name: 'Prestadores de Serviços', icon: HardHat },
    { id: 'estudio-site', name: 'Estúdio Araújo', icon: Sparkles },
    { id: 'financeiro', name: 'Financeiro', icon: Wallet },
    { id: 'configuracoes', name: 'Configurações', icon: Settings },
  ];

  const menuItems = allMenuItems.filter(item => {
    if (userRole === 'proprietario' || userRole === 'inquilino') {
      // Proprietário e Inquilino veem apenas o módulo de Portais
      return item.id === 'gestao-portais';
    }
    if (userRole === 'normal' || userRole === 'colaborador') {
      // Colaborador vê apenas: Dashboard, Prospectos, Imóveis, Demanda de Locação e Clientes
      const restrictedForCollaborator = new Set([
        'configuracoes',
        'prestadores',
        'kanban',
        'conversas',
        'estudio-site',
        'financeiro'
      ]);
      return !restrictedForCollaborator.has(item.id);
    }
    // Administrador vê tudo
    return true;
  });

  const isLightNavy = theme === 'light';

  return (
    <aside className={`glass-panel app-sidebar ${isOpen ? 'open' : ''} ${isCollapsed ? 'collapsed' : ''}`} style={styles.sidebar}>
      <div
        style={{
          ...styles.header,
          position: 'relative',
          ...(isLightNavy ? { borderBottom: '1px solid rgba(255, 255, 255, 0.1)', backgroundColor: '#122A50' } : {}),
        }}
      >
        <ClientLogo height={52} theme="dark" />
        {onToggleCollapse && (
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title="Esconder barra lateral"
            aria-label="Esconder barra lateral"
            style={{
              position: 'absolute',
              top: '12px',
              right: '10px',
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              color: isLightNavy ? '#E2ECFF' : 'var(--text-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <ChevronLeft size={16} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav-scroll" aria-label="Navegação principal" style={styles.nav}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveModule(item.id);
                if (onClose) onClose();
              }}
              style={{
                ...styles.navItem,
                borderRadius: '8px',
                color: isLightNavy
                  ? (isActive ? '#FFFFFF' : 'rgba(226, 236, 255, 0.82)')
                  : (isActive ? 'var(--text-primary)' : 'var(--text-secondary)'),
                backgroundColor: isLightNavy
                  ? (isActive ? '#125DD2' : 'transparent')
                  : (isActive ? 'var(--glass-highlight)' : 'transparent'),
                borderColor: isLightNavy
                  ? (isActive ? '#125DD2' : 'transparent')
                  : (isActive ? 'var(--accent-primary)' : 'transparent'),
              }}
            >
              <Icon
                size={18}
                style={{
                  color: isLightNavy
                    ? (isActive ? '#FFFFFF' : 'rgba(203, 219, 245, 0.85)')
                    : (isActive ? 'var(--accent-cyan)' : 'inherit'),
                }}
              />
              <span style={styles.navText}>{item.name}</span>
              {isActive && !isLightNavy && <div style={styles.activeIndicator} />}
            </button>
          );
        })}
      </nav>

      <div
        style={{
          ...styles.footer,
          ...(isLightNavy ? { borderTop: '1px solid rgba(255, 255, 255, 0.1)' } : {}),
        }}
        ref={menuRef}
      >
        <div style={styles.themeToggleArea}>
          <button 
            onClick={() => {
              setTheme(theme === 'dark' ? 'light' : 'dark');
              if (onClose) onClose();
            }}
            style={{
              ...styles.themeBtn,
              borderRadius: '8px',
              ...(isLightNavy
                ? {
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    color: '#E2ECFF',
                  }
                : {}),
            }}
            title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
          >
            {theme === 'dark' ? <Sun size={18} style={{color: '#f59e0b'}} /> : <Moon size={18} style={{color: '#93c5fd'}} />}
            <span style={styles.themeText}>{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>
          </button>
        </div>

        {/* Profile Card Click Toggle */}
        <div 
          style={{
            ...styles.profileCard,
            borderRadius: '8px',
            ...(isLightNavy
              ? {
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                }
              : {}),
          }} 
          onClick={() => setIsProfileOpen(!isProfileOpen)}
        >
          <img 
            src={currentProfile.avatar} 
            alt={currentProfile.name} 
            style={styles.avatar} 
          />
          <div style={styles.profileInfo}>
            <span style={{ ...styles.profileName, ...(isLightNavy ? { color: '#FFFFFF' } : {}) }}>{currentProfile.name}</span>
            <span style={{ ...styles.profileRole, ...(isLightNavy ? { color: 'rgba(203, 219, 245, 0.78)' } : {}) }}>
              {impersonatedRole ? `Vendo: ${impersonatedRole}` : (currentProfile.role === 'Normal' ? 'Colaborador' : currentProfile.role)}
            </span>
          </div>

          {/* Admin Role Impersonation Eye Button */}
          {isRealAdmin && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsProfileOpen(false);
                setIsAlertsOpen(false);
                setIsImpersonateOpen((prev) => !prev);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '5px',
                borderRadius: '6px',
                border: impersonatedRole ? '1px solid rgba(56, 189, 248, 0.6)' : '1px solid transparent',
                background: impersonatedRole ? 'rgba(14, 165, 233, 0.22)' : 'transparent',
                color: impersonatedRole ? '#38bdf8' : (isLightNavy ? '#cbd5e1' : 'var(--text-tertiary)'),
                cursor: 'pointer',
                marginLeft: 'auto',
                marginRight: '2px'
              }}
              title={impersonatedRole ? `Visualizando como ${impersonatedRole} (clique para trocar ou sair)` : 'Personificar um cargo para ver o que esse perfil visualiza'}
            >
              <Eye size={16} />
            </button>
          )}

          {/* Notification Bell Icon on Far Right */}
          {userRole !== 'proprietario' && userRole !== 'inquilino' && (
            <div 
              style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px', cursor: 'pointer', marginLeft: isRealAdmin ? '2px' : 'auto' }}
              onClick={(e) => {
                e.stopPropagation();
                setIsProfileOpen(false);
                setIsImpersonateOpen(false);
                if (myReturnAlerts.length > 0) {
                  setIsAlertsOpen((prev) => !prev);
                } else {
                  setActiveModule('conversas');
                  if (onClose) onClose();
                }
              }}
              title={
                myReturnAlerts.length > 0
                  ? `${myReturnAlerts.length} retorno(s) de lead qualificado`
                  : hasUnreadMessages
                    ? `${unreadChats.length} nova(s) mensagem(ns) não lida(s)`
                    : 'Sem novas mensagens'
              }
            >
              <Bell size={16} style={{ color: myReturnAlerts.length > 0 ? '#34d399' : 'var(--text-tertiary)' }} />
              {myReturnAlerts.length > 0 ? (
                <span
                  style={{
                    position: 'absolute',
                    top: '-3px',
                    right: '-4px',
                    minWidth: '15px',
                    height: '15px',
                    padding: '0 3px',
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    borderRadius: '999px',
                    fontSize: '0.62rem',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 6px rgba(16, 185, 129, 0.7)',
                  }}
                >
                  {myReturnAlerts.length}
                </span>
              ) : hasUnreadMessages ? (
                <span 
                  style={{
                    position: 'absolute',
                    top: '2px',
                    right: '2px',
                    width: '7px',
                    height: '7px',
                    backgroundColor: '#ef4444',
                    borderRadius: '50%',
                    boxShadow: '0 0 6px #ef4444'
                  }}
                />
              ) : null}
            </div>
          )}
        </div>

        {/* Central de Notificações — Retorno de Leads Qualificados (somente do responsável) */}
        {isAlertsOpen && myReturnAlerts.length > 0 && (
          <div
            className="glass-panel"
            style={{
              ...styles.profileDropdown,
              width: '280px',
              maxHeight: '320px',
              overflowY: 'auto',
              padding: '0.65rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.35rem', borderBottom: '1px solid var(--glass-border)' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                Retornos de Leads ({myReturnAlerts.length})
              </span>
              <button
                type="button"
                onClick={() => setIsAlertsOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: '0.75rem' }}
              >
                Fechar
              </button>
            </div>
            {myReturnAlerts.map((alert) => (
              <div
                key={alert.id}
                style={{
                  padding: '0.55rem',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem' }}>
                  <strong style={{ fontSize: '0.78rem', color: 'var(--text-primary)' }}>{alert.leadName}</strong>
                  <span style={{ fontSize: '0.65rem', fontWeight: '700', color: '#34d399' }}>
                    Nova mensagem{alert.unreadCount > 1 ? ` (${alert.unreadCount})` : ''}
                  </span>
                </div>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)' }}>
                  {alert.pipelineName} • {alert.columnName}
                </span>
                <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                  “{alert.lastMessageText}”
                </p>
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.2rem' }}>
                  <a
                    href={
                      alert.conversationUrl ||
                      `/?module=conversas&clientId=${encodeURIComponent(alert.clientId || '')}&phone=${encodeURIComponent(alert.phone || '')}`
                    }
                    onClick={(e) => {
                      e.preventDefault();
                      setIsAlertsOpen(false);
                      if (openConversationFromAlert) openConversationFromAlert(alert);
                      if (onClose) onClose();
                    }}
                    style={{
                      flex: 1,
                      padding: '0.3rem 0.5rem',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: '#10b981',
                      color: '#ffffff',
                      fontSize: '0.7rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      textAlign: 'center',
                    }}
                  >
                    Abrir conversa
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      if (markReturnAlertRead) markReturnAlertRead({ alertId: alert.id, cardId: alert.cardId, phone: alert.phone });
                    }}
                    style={{
                      padding: '0.3rem 0.5rem',
                      borderRadius: '6px',
                      border: '1px solid var(--glass-border)',
                      backgroundColor: 'transparent',
                      color: 'var(--text-secondary)',
                      fontSize: '0.7rem',
                      cursor: 'pointer',
                    }}
                  >
                    Lido
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Role Impersonation Popover (Admin Only) */}
        {isRealAdmin && isImpersonateOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              bottom: 'calc(100% + 8px)',
              left: '0.5rem',
              right: '0.5rem',
              background: 'var(--bg-secondary)',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              borderRadius: '10px',
              padding: '0.625rem',
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
              zIndex: 120
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem', fontWeight: '700', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.5rem', padding: '0 0.25rem' }}>
              <Eye size={13} />
              <span>Personificar Cargo</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {[
                { role: 'Administrador', desc: 'Visão completa do sistema' },
                { role: 'Colaborador', desc: 'Dashboard, Prospectos, Imóveis, Demanda e Clientes' },
                { role: 'Proprietário', desc: 'Portal do Proprietário' },
                { role: 'Inquilino', desc: 'Portal do Inquilino' }
              ].map((opt) => {
                const isActive = opt.role === 'Administrador' ? !impersonatedRole : impersonatedRole === opt.role;
                return (
                  <button
                    key={opt.role}
                    type="button"
                    onClick={() => {
                      if (opt.role === 'Administrador') {
                        stopRoleImpersonation();
                      } else {
                        startRoleImpersonation(opt.role);
                      }
                      setIsImpersonateOpen(false);
                      if (onClose) onClose();
                    }}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: '1px',
                      width: '100%',
                      padding: '0.45rem 0.6rem',
                      borderRadius: '7px',
                      border: isActive ? '1px solid rgba(56, 189, 248, 0.6)' : '1px solid transparent',
                      background: isActive ? 'rgba(14, 165, 233, 0.18)' : 'transparent',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ fontSize: '0.8rem', fontWeight: isActive ? '700' : '600', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      {opt.role === 'Administrador' && <ShieldCheck size={13} style={{ color: '#38bdf8' }} />}
                      <span>{opt.role}</span>
                      {isActive && <span style={{ fontSize: '0.65rem', color: '#38bdf8' }}>(Atual)</span>}
                    </span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)' }}>{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Context Menu (Dropdown) triggered by Profile Click */}
        {isProfileOpen && (
          <div className="glass-panel" style={styles.profileDropdown}>
            <div style={styles.dropdownHeader}>
              <div style={styles.dropdownName}>{(currentProfile.name || 'USUÁRIO').toUpperCase()}</div>
              <div style={styles.dropdownEmail}>{currentProfile.email}</div>
            </div>
            
            <div style={styles.dropdownDivider} />
            
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                setActiveModule('perfil'); 
                setIsProfileOpen(false); 
                if (onClose) onClose();
              }}
              style={styles.dropdownItem}
            >
              <User size={14} style={styles.dropdownIcon} />
              <span>Perfil</span>
            </button>

            {userRole !== 'normal' && userRole !== 'colaborador' && (
              <button 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  setActiveModule('configuracoes'); 
                  setIsProfileOpen(false); 
                  if (onClose) onClose();
                }}
                style={styles.dropdownItem}
              >
                <Settings size={14} style={styles.dropdownIcon} />
                <span>Configurações</span>
              </button>
            )}

            <div style={styles.dropdownDivider} />

            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                logout(); 
                if (onClose) onClose();
              }}
              style={{ ...styles.dropdownItem, color: 'var(--accent-danger)' }}
            >
              <LogOut size={14} style={styles.dropdownIcon} />
              <span>Sair</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

const styles = {
  sidebar: {
    width: '260px',
    height: '100vh',
    maxHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    borderRadius: '0',
    borderTop: '0',
    borderBottom: '0',
    borderLeft: '0',
    position: 'relative',
    zIndex: 100,
    flexShrink: 0,
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '1.75rem 1rem',
    borderBottom: '1px solid var(--glass-border)',
    textAlign: 'center',
    width: '100%',
    flexShrink: 0,
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    padding: '1.5rem 0.75rem 1.5rem 1rem',
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    overflowX: 'hidden',
    scrollbarWidth: 'thin',
    scrollbarColor: 'rgba(148, 163, 184, 0.45) transparent',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '0.75rem 1rem',
    paddingLeft: '1.25rem',
    fontSize: '0.875rem',
    fontWeight: '500',
    borderRadius: 'var(--border-radius-sm)',
    border: '1px solid transparent',
    background: 'none',
    cursor: 'pointer',
    textAlign: 'left',
    position: 'relative',
    transition: 'var(--transition-smooth)',
    zIndex: 2,
  },
  navText: {
    flex: 1,
  },
  activeIndicator: {
    width: '4px',
    height: '14px',
    borderRadius: '2px',
    backgroundColor: 'var(--accent-primary)',
    position: 'absolute',
    right: '8px',
  },
  footer: {
    padding: '1rem',
    borderTop: '1px solid var(--glass-border)',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    position: 'relative',
    flexShrink: 0,
  },
  themeToggleArea: {
    display: 'flex',
    justifyContent: 'center',
  },
  themeBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    width: '100%',
    padding: '0.5rem 1rem',
    borderRadius: 'var(--border-radius-sm)',
    border: '1px solid var(--glass-border)',
    background: 'var(--glass-highlight)',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: '500',
    transition: 'var(--transition-smooth)',
  },
  themeText: {
    flex: 1,
    textAlign: 'left',
  },
  profileCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem',
    borderRadius: 'var(--border-radius-sm)',
    background: 'var(--glass-highlight)',
    border: '1px solid var(--glass-border)',
    cursor: 'pointer',
    transition: 'var(--transition-smooth)',
    ':hover': {
      borderColor: 'rgba(31, 181, 228, 0.3)',
      backgroundColor: 'rgba(255, 255, 255, 0.04)'
    }
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '1.5px solid var(--accent-cyan)',
  },
  profileInfo: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflow: 'hidden',
  },
  profileName: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: 'var(--text-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  profileRole: {
    fontSize: '0.625rem',
    color: 'var(--text-tertiary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  profileDropdown: {
    position: 'absolute',
    bottom: '76px',
    left: '1rem',
    right: '1rem',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: '8px',
    padding: '0.75rem 0',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 -4px 24px rgba(0, 0, 0, 0.4)',
    zIndex: 150,
  },
  dropdownHeader: {
    padding: '0.5rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.125rem',
  },
  dropdownName: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    letterSpacing: '0.04em',
  },
  dropdownEmail: {
    fontSize: '0.6875rem',
    color: 'var(--text-secondary)',
  },
  dropdownDivider: {
    height: '1px',
    backgroundColor: 'var(--glass-border)',
    margin: '0.5rem 0',
  },
  dropdownItem: {
    background: 'none',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.5rem 1rem',
    fontSize: '0.75rem',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    width: '100%',
    textAlign: 'left',
    transition: 'background-color 0.2s',
    ':hover': {
      backgroundColor: 'var(--glass-highlight)',
    }
  },
  dropdownIcon: {
    color: 'var(--text-secondary)',
  }
};

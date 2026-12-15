import React, { useState } from 'react';
import { useApp } from './context/AppContext';
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Kanban from './components/Kanban';
import Conversas from './components/Conversas';
import Clientes from './components/Clientes';
import LinksRapidos from './components/LinksRapidos';
import Configuracoes from './components/Configuracoes';
import Perfil from './components/Perfil';
import AreaProprietario from './components/AreaProprietario';
import AreaInquilino from './components/AreaInquilino';
import PainelGestaoPortais from './components/PainelGestaoPortais';
import FichaVisitaTecnica from './components/FichaVisitaTecnica';
import FichaPublicaCliente from './components/FichaPublicaCliente';
import DemandaLocacao from './components/DemandaLocacao';
import PaginaPublicaDemandaLocacao from './components/PaginaPublicaDemandaLocacao';
import TermoRetiradaChavePublico from './components/TermoRetiradaChavePublico';
import ConfiguracoesSite from './components/ConfiguracoesSite';
import Financeiro from './components/Financeiro';
import Contratos from './components/Contratos';
import { Sparkles, Eye, X, ShieldCheck, ChevronRight } from 'lucide-react';

export default function App() {
  const {
    isAuthenticated,
    profile,
    activeModule,
    effectiveRole,
    impersonatedRole,
    isRealAdmin,
    startRoleImpersonation,
    stopRoleImpersonation
  } = useApp();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('crm_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleSidebarCollapsed = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('crm_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Check for public Key Pickup Term with digital signature (?termo-chaves=1)
  const isTermoChavesPublico = typeof window !== 'undefined' && (
    window.location.pathname.includes('/termo-chaves') ||
    window.location.search.includes('termo-chaves') ||
    window.location.hash.includes('termo-chaves')
  );

  if (isTermoChavesPublico) {
    return <TermoRetiradaChavePublico />;
  }

  // Check for public demand capture link (e.g. /demanda-de-locacao or ?demanda)
  const isDemandaPublica = typeof window !== 'undefined' && (
    window.location.pathname.includes('/demanda') ||
    window.location.search.includes('demanda') ||
    window.location.hash.includes('demanda')
  );

  if (isDemandaPublica) {
    return <PaginaPublicaDemandaLocacao />;
  }

  // Check for public client form link (e.g. ?form=ficha-visita)
  const isPublicForm = typeof window !== 'undefined' && (
    window.location.search.includes('form=ficha-visita') || 
    window.location.search.includes('ficha') ||
    window.location.hash.includes('ficha-visita')
  );

  if (isPublicForm) {
    return <FichaPublicaCliente />;
  }

  if (!isAuthenticated) {
    return <Auth />;
  }

  // 1. Role-based Portal Isolation
  const safeProfile = profile || {};
  const normalizedRole = (effectiveRole || safeProfile.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const impersonationBar = isRealAdmin && impersonatedRole ? (
    <div
      style={{
        position: 'fixed',
        top: '12px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        gap: '0.625rem',
        flexWrap: 'wrap',
        justifyContent: 'center',
        padding: '0.5rem 0.875rem',
        borderRadius: '999px',
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.96), rgba(30, 58, 138, 0.96))',
        border: '1px solid rgba(56, 189, 248, 0.55)',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.45)',
        color: '#f8fafc',
        fontSize: '0.78rem',
        backdropFilter: 'blur(10px)',
        maxWidth: '94vw'
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontWeight: '700', color: '#38bdf8' }}>
        <Eye size={15} />
        <span>Personificando:</span>
      </span>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
        {['Colaborador', 'Proprietário', 'Inquilino'].map((roleOpt) => {
          const active = impersonatedRole === roleOpt;
          return (
            <button
              key={roleOpt}
              type="button"
              onClick={() => startRoleImpersonation(roleOpt)}
              style={{
                padding: '0.22rem 0.6rem',
                borderRadius: '999px',
                border: active ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.18)',
                background: active ? '#0284c7' : 'rgba(255,255,255,0.08)',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: active ? '700' : '500',
                cursor: 'pointer'
              }}
            >
              {roleOpt}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={stopRoleImpersonation}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.3rem',
          padding: '0.25rem 0.7rem',
          borderRadius: '999px',
          border: 'none',
          background: '#f59e0b',
          color: '#0f172a',
          fontSize: '0.72rem',
          fontWeight: '800',
          cursor: 'pointer'
        }}
        title="Encerrar visualização e voltar ao seu perfil de Administrador"
      >
        <ShieldCheck size={13} />
        <span>Voltar para Admin</span>
        <X size={13} />
      </button>
    </div>
  ) : null;

  if (normalizedRole === 'proprietario') {
    return (
      <>
        {impersonationBar}
        <AreaProprietario />
      </>
    );
  }

  if (normalizedRole === 'inquilino') {
    return (
      <>
        {impersonationBar}
        <AreaInquilino />
      </>
    );
  }

  // 2. Admin / Imobiliária View
  const COLLABORATOR_RESTRICTED_MODULES = new Set([
    'configuracoes',
    'prestadores',
    'kanban',
    'conversas',
    'estudio-site',
    'estudio-araujo',
    'site-studio',
    'configuracoes-site',
    'financeiro'
  ]);

  const renderActiveModule = () => {
    // Usuário de cargo 'Colaborador' ou 'Normal' vê apenas Dashboard, Prospectos, Imóveis, Demanda de Locação e Clientes
    if ((normalizedRole === 'normal' || normalizedRole === 'colaborador') && COLLABORATOR_RESTRICTED_MODULES.has(activeModule)) {
      return <Dashboard />;
    }

    switch (activeModule) {
      case 'dashboard':
        return <Dashboard />;
      case 'kanban':
        return <Kanban />;
      case 'conversas':
        return <Conversas />;
      case 'clientes':
        return <Clientes />;
      case 'ficha':
      case 'imoveis':
      case 'visita-tecnica':
        return <FichaVisitaTecnica />;
      case 'demanda-locacao':
      case 'demanda':
        return <DemandaLocacao />;
      case 'locacao':
      case 'gestao-portais':
        return <PainelGestaoPortais />;
      case 'contratos':
        return <Contratos />;
      case 'prestadores':
        return <PainelGestaoPortais standaloneSection="prestadores" />;
      case 'estudio-site':
      case 'estudio-araujo':
      case 'site-studio':
      case 'configuracoes-site':
        return (
          <div className="module-container" style={{ padding: '1.5rem', width: '100%', maxWidth: '1400px', margin: '0 auto' }}>
            <div style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.375rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                <Sparkles size={22} style={{ color: '#125DD2' }} />
                <span>Estúdio Araújo &amp; Central de Conteúdo</span>
              </h2>
            </div>
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <ConfiguracoesSite />
            </div>
          </div>
        );
      case 'financeiro':
        return <Financeiro />;
      case 'links-rapidos':
        return <LinksRapidos />;
      case 'configuracoes':
        return <Configuracoes />;
      case 'perfil':
        return <Perfil />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app-container">
      {impersonationBar}


      {/* Mobile Top Header */}
      <div className="mobile-header">
        <button 
          className="hamburger-btn" 
          onClick={() => setIsSidebarOpen(true)}
          aria-label="Abrir Menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" y1="12" x2="20" y2="12"></line>
            <line x1="4" y1="6" x2="20" y2="6"></line>
            <line x1="4" y1="18" x2="20" y2="18"></line>
          </svg>
        </button>
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: '700', fontSize: '1.125rem', letterSpacing: '-0.02em', background: 'linear-gradient(135deg, #ffffff 40%, var(--accent-cyan) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          {import.meta.env.VITE_CLIENT_NAME || 'CRM Base'}
        </span>
        <div style={{ width: '44px' }}></div>
      </div>

      {/* Sidebar Backdrop Overlay */}
      <div 
        className={`sidebar-backdrop ${isSidebarOpen ? 'visible' : ''}`}
        onClick={() => setIsSidebarOpen(false)}
      />

      {/* Navigation Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
      />

      {/* Botão flutuante para reabrir a barra lateral quando escondida (desktop) */}
      {isSidebarCollapsed && (
        <button
          type="button"
          className="sidebar-expand-btn"
          onClick={toggleSidebarCollapsed}
          title="Mostrar barra lateral"
          aria-label="Mostrar barra lateral"
        >
          <ChevronRight size={18} />
        </button>
      )}

      {/* Main Workspace Frame */}
      <main className="main-content">
        {renderActiveModule()}
      </main>
    </div>
  );
}

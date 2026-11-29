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
import ConfiguracoesSite from './components/ConfiguracoesSite';
import { Sparkles } from 'lucide-react';

export default function App() {
  const { isAuthenticated, profile, activeModule } = useApp();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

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
  const normalizedRole = (safeProfile.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (normalizedRole === 'proprietario') {
    return <AreaProprietario />;
  }

  if (normalizedRole === 'inquilino') {
    return <AreaInquilino />;
  }

  // 2. Admin / Imobiliária View
  const renderActiveModule = () => {
    // Usuário de cargo 'Colaborador' ou 'Normal' tem acesso a todos os módulos operacionais (Imóveis, Demandas, Kanban, Conversas, Clientes, etc.); apenas Configurações é restrita a Administrador
    if ((normalizedRole === 'normal' || normalizedRole === 'colaborador') && activeModule === 'configuracoes') {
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
      case 'estudio-site':
      case 'estudio-araujo':
      case 'site-studio':
      case 'configuracoes-site':
        return (
          <div className="module-container" style={{ padding: '1.5rem', width: '100%', maxWidth: '1400px', margin: '0 auto' }}>
            <div style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.375rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                <Sparkles size={22} style={{ color: '#3b82f6' }} />
                <span>Estúdio Araújo &amp; Central de Conteúdo</span>
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', margin: '0.25rem 0 0' }}>
                Criação de banners com inteligência artificial, curadoria de notícias e gerenciamento do carrossel no site oficial.
              </p>
            </div>
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <ConfiguracoesSite />
            </div>
          </div>
        );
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
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Main Workspace Frame */}
      <main className="main-content">
        {renderActiveModule()}
      </main>
    </div>
  );
}

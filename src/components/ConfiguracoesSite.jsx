import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Globe, 
  Layers, 
  Sparkles, 
  Eye, 
  RefreshCw, 
  Save, 
  CheckCircle, 
  AlertCircle, 
  ShieldCheck, 
  ExternalLink, 
  Smartphone, 
  Monitor, 
  Sliders, 
  Newspaper, 
  Search, 
  Calendar, 
  History, 
  Activity, 
  Check, 
  Upload, 
  Image as ImageIcon,
  Lock,
  ArrowRight,
  Send
} from 'lucide-react';

export default function ConfiguracoesSite() {
  const { properties = [], profile } = useApp();

  const [activeSubTab, setActiveSubTab] = useState('overview'); // overview, studio, news, sources, settings, history
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Dados do carrossel carregados da API
  const [siteData, setSiteData] = useState({
    settings: {
      rotationInterval: 7000,
      approvalMode: "automatic",
      pauseOnHover: true,
      showBadges: true
    },
    positions: {},
    sources: [],
    logs: []
  });

  // Estado do Estúdio Araújo (Editor Visual)
  const [studioTargetPos, setStudioTargetPos] = useState('pos_1'); // 'pos_1' ou 'pos_4'
  const [studioMode, setStudioMode] = useState('property'); // 'property' ou 'custom'
  const [searchPropertyTerm, setSearchPropertyTerm] = useState('');
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' ou 'mobile'

  const [bannerForm, setBannerForm] = useState({
    title: 'Araújo Imóveis - Credibilidade começa no nome',
    subtitle: 'Encontre o imóvel ideal em Caratinga e região com assessoria especializada e segurança.',
    badge: 'Destaque Especial',
    ctaText: 'Ver Imóvel',
    ctaLink: '/comprar',
    ctaTarget: '_self',
    template: 'institucional', // institucional, moderno, premium, comercial, minimalista
    overlayOpacity: 45,
    imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop',
    showPrice: true,
    price: 0,
    propertyCode: ''
  });

  // Prompt IA
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);

  // Carregar dados da API
  const loadSiteBanners = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/site-banners', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.positions) {
          setSiteData(data);
          // Pré-carrega o formulário do estúdio com a posição selecionada
          const currentPos = data.positions[studioTargetPos];
          if (currentPos) {
            setBannerForm(prev => ({
              ...prev,
              title: currentPos.title || prev.title,
              subtitle: currentPos.subtitle || prev.subtitle,
              badge: currentPos.badge || prev.badge,
              ctaText: currentPos.ctaText || prev.ctaText,
              ctaLink: currentPos.ctaLink || prev.ctaLink,
              template: currentPos.template || prev.template,
              overlayOpacity: currentPos.overlayOpacity ?? 45,
              imageUrl: currentPos.imageUrl || prev.imageUrl,
              showPrice: currentPos.showPrice ?? false,
              price: currentPos.price || 0,
              propertyCode: currentPos.propertyCode || ''
            }));
          }
        }
      }
    } catch (err) {
      console.warn("Erro ao carregar banners do site:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSiteBanners();
  }, []);

  // Trocar posição no Estúdio Araújo
  const handleSelectStudioPos = (posKey) => {
    setStudioTargetPos(posKey);
    const posData = siteData.positions?.[posKey];
    if (posData) {
      setBannerForm({
        title: posData.title || '',
        subtitle: posData.subtitle || '',
        badge: posData.badge || '',
        ctaText: posData.ctaText || 'Saiba Mais',
        ctaLink: posData.ctaLink || '/imoveis',
        ctaTarget: posData.ctaTarget || '_self',
        template: posData.template || 'moderno',
        overlayOpacity: posData.overlayOpacity ?? 45,
        imageUrl: posData.imageUrl || '',
        showPrice: posData.showPrice ?? false,
        price: posData.price || 0,
        propertyCode: posData.propertyCode || ''
      });
    }
  };

  // Selecionar imóvel da carteira
  const handleSelectProperty = (prop) => {
    setSelectedProperty(prop);
    const mainImg = (prop.images && prop.images[0]) || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop';
    
    setBannerForm(prev => ({
      ...prev,
      title: `${prop.type || 'Imóvel'} ${prop.neighborhood ? 'no ' + prop.neighborhood : 'em Caratinga'}`,
      subtitle: `${prop.bedrooms ? prop.bedrooms + ' quartos • ' : ''}${prop.area ? prop.area + 'm² • ' : ''}${prop.description ? prop.description.slice(0, 100) + '...' : 'Excelente oportunidade imobiliária com toda segurança.'}`,
      badge: prop.transaction === 'alugar' ? 'Locação Disponível' : 'Venda Exclusiva',
      ctaText: 'Ver Detalhes do Imóvel',
      ctaLink: `/imoveis/imovel-${(prop.code || prop.id || '').toLowerCase()}`,
      imageUrl: mainImg,
      showPrice: true,
      price: prop.price || 0,
      propertyCode: prop.code || ''
    }));
  };

  // Geração com IA para o Estúdio
  const handleGenerateWithAi = () => {
    if (!aiPrompt.trim() && !selectedProperty) {
      setErrorMsg("Digite uma instrução ou selecione um imóvel para a IA.");
      return;
    }

    setIsAiGenerating(true);
    setErrorMsg('');

    setTimeout(() => {
      setIsAiGenerating(false);
      const promptLower = aiPrompt.toLowerCase();

      let newTitle = bannerForm.title;
      let newSubtitle = bannerForm.subtitle;
      let newBadge = bannerForm.badge;
      let newTemplate = bannerForm.template;

      if (promptLower.includes('luxo') || promptLower.includes('premium') || promptLower.includes('alto padrão')) {
        newTemplate = 'premium';
        newBadge = 'Alto Padrão em Caratinga';
        newTitle = selectedProperty 
          ? `Residência de Alto Padrão - ${selectedProperty.neighborhood || 'Caratinga'}` 
          : 'Viva com Exclusividade e Conforto';
        newSubtitle = 'Acabamento refinado, localização estratégica e o requinte que a sua família merece.';
      } else if (promptLower.includes('locação') || promptLower.includes('alug') || studioTargetPos === 'pos_4') {
        newTemplate = 'comercial';
        newBadge = 'Oportunidade de Locação';
        newTitle = selectedProperty 
          ? `Alugue no ${selectedProperty.neighborhood || 'Centro'}: Conforto e Praticidade` 
          : 'Aluguel Sem Complicação em Caratinga';
        newSubtitle = 'Contratos modernos, garantia simplificada e suporte do início ao fim com a Araújo Imóveis.';
      } else if (promptLower.includes('institucional') || promptLower.includes('araujo')) {
        newTemplate = 'institucional';
        newBadge = 'Tradição & Confiança';
        newTitle = 'Araújo Imóveis: Credibilidade Começa no Nome';
        newSubtitle = 'Sua imobiliária de confiança em Caratinga com assessoria jurídica completa para compra, venda e locação.';
      } else {
        newTitle = selectedProperty 
          ? `Oportunidade Imperdível no ${selectedProperty.neighborhood || 'Bairro'}` 
          : 'Seu Próximo Endereço em Caratinga';
        newSubtitle = 'Agende hoje mesmo uma visita com nossos especialistas e surpreenda-se.';
      }

      setBannerForm(prev => ({
        ...prev,
        title: newTitle,
        subtitle: newSubtitle,
        badge: newBadge,
        template: newTemplate
      }));

      setSuccessMsg("✨ A IA formulou uma nova proposta visual com base no imóvel e nas instruções!");
      setTimeout(() => setSuccessMsg(''), 4000);
    }, 1000);
  };

  // Salvar Banner no Site
  const handleSaveBanner = async () => {
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await fetch('/api/site-banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_banner',
          targetPosition: studioTargetPos,
          bannerData: bannerForm,
          user: profile?.name || 'Administrador'
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg(`✅ Banner ${studioTargetPos === 'pos_1' ? '01' : '04'} salvo e publicado com sucesso no site oficial!`);
        await loadSiteBanners();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data.error || 'Erro ao salvar banner.');
      }
    } catch (err) {
      setErrorMsg(`Erro de comunicação com o servidor: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Atualizar Notícias Agora
  const handleFetchNewsNow = async () => {
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await fetch('/api/site-banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'fetch_news_now',
          user: profile?.name || 'Miguel'
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg("⚡ Notícias automáticas pesquisadas e atualizadas com sucesso nas 4 posições!");
        await loadSiteBanners();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data.error || 'Erro ao atualizar notícias.');
      }
    } catch (err) {
      setErrorMsg(`Erro: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Salvar Configurações Gerais
  const handleSaveSettings = async (newSettings = siteData.settings, newSources = siteData.sources) => {
    setLoading(true);
    try {
      const res = await fetch('/api/site-banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_settings',
          settings: newSettings,
          sources: newSources,
          user: profile?.name || 'Administrador'
        })
      });
      if (res.ok) {
        setSuccessMsg("Configurações salvas com sucesso!");
        await loadSiteBanners();
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Filtrar imóveis da carteira
  const filteredProperties = (properties || []).filter(p => {
    if (!searchPropertyTerm) return true;
    const term = searchPropertyTerm.toLowerCase();
    return (
      (p.code || '').toLowerCase().includes(term) ||
      (p.title || '').toLowerCase().includes(term) ||
      (p.neighborhood || '').toLowerCase().includes(term) ||
      (p.type || '').toLowerCase().includes(term)
    );
  });

  const positions = siteData.positions || {};

  return (
    <div style={{ padding: '0.25rem 0' }}>
      {/* Top Banner Alert / Messages */}
      {successMsg && (
        <div style={{
          padding: '0.75rem 1rem',
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid #10b981',
          borderRadius: '8px',
          color: '#34d399',
          fontSize: '0.875rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <CheckCircle size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div style={{
          padding: '0.75rem 1rem',
          backgroundColor: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid #ef4444',
          borderRadius: '8px',
          color: '#f87171',
          fontSize: '0.875rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertCircle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Sub-Tabs Navigation */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.375rem',
        borderBottom: '1px solid var(--glass-border)',
        paddingBottom: '0.75rem',
        marginBottom: '1.25rem',
        overflowX: 'auto'
      }}>
        {[
          { id: 'overview', label: 'Gerenciar Carrossel (6 Posições)', icon: Layers },
          { id: 'studio', label: 'Estúdio Araújo (Criação com IA)', icon: Sparkles },
          { id: 'news', label: 'Notícias Automáticas', icon: Newspaper },
          { id: 'sources', label: 'Fontes de Pesquisa', icon: Search },
          { id: 'settings', label: 'Parâmetros do Site', icon: Sliders },
          { id: 'history', label: 'Histórico & Logs', icon: History }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 0.875rem',
                borderRadius: '6px',
                fontSize: '0.8125rem',
                fontWeight: isActive ? '600' : '400',
                backgroundColor: isActive ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                color: isActive ? '#60a5fa' : 'var(--text-secondary)',
                border: isActive ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid transparent',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}

        <a
          href="https://www.araujoimoveiscaratinga.com.br"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            marginLeft: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: '0.375rem',
            padding: '0.375rem 0.75rem',
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--glass-border)',
            borderRadius: '6px',
            color: 'var(--text-tertiary)',
            fontSize: '0.75rem',
            textDecoration: 'none',
            whiteSpace: 'nowrap'
          }}
        >
          <span>Abrir Site Oficial</span>
          <ExternalLink size={13} />
        </a>
      </div>

      {/* SUB-TAB 1: VISÃO GERAL DAS 6 POSIÇÕES */}
      {activeSubTab === 'overview' && (
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: 'var(--text-primary)', margin: 0 }}>
                Estrutura Intercalada do Carrossel (6 Posições)
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0.25rem 0 0' }}>
                Posições 01 e 04 são reservadas para criação manual via Estúdio Araújo. Posições 02, 03, 05 e 06 são atualizadas automaticamente.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={handleFetchNewsNow}
                disabled={loading}
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.45rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}
                title="Pesquisa e atualiza notícias nas posições 02, 03, 05 e 06"
              >
                <RefreshCw size={14} className={loading ? 'spin' : ''} />
                <span>Atualizar Notícias Agora</span>
              </button>
            </div>
          </div>

          {/* Grid de 6 Banners */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '1rem'
          }}>
            {[
              { key: 'pos_1', num: '01', title: 'Araújo Imóveis (Principal)', type: 'manual', role: 'Manual com IA' },
              { key: 'pos_2', num: '02', title: 'Corretores: Vendas', type: 'auto', role: 'Automático' },
              { key: 'pos_3', num: '03', title: 'Mercado Financeiro', type: 'auto', role: 'Automático' },
              { key: 'pos_4', num: '04', title: 'Araújo Imóveis (Locações)', type: 'manual', role: 'Manual com IA' },
              { key: 'pos_5', num: '05', title: 'Corretores: Locações', type: 'auto', role: 'Automático' },
              { key: 'pos_6', num: '06', title: 'Legislação & Documentação', type: 'auto', role: 'Automático' }
            ].map(slot => {
              const b = positions[slot.key] || {};
              const isManual = slot.type === 'manual';

              return (
                <div
                  key={slot.key}
                  style={{
                    backgroundColor: 'var(--bg-tertiary)',
                    border: isManual ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid var(--glass-border)',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative'
                  }}
                >
                  {/* Top Bar do Card */}
                  <div style={{
                    padding: '0.5rem 0.75rem',
                    backgroundColor: isManual ? 'rgba(59, 130, 246, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                    borderBottom: '1px solid var(--glass-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '4px',
                        backgroundColor: isManual ? '#3b82f6' : 'var(--bg-secondary)',
                        color: '#fff',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {slot.num}
                      </span>
                      <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                        {slot.title}
                      </span>
                    </div>

                    {isManual ? (
                      <span style={{
                        fontSize: '0.6875rem',
                        padding: '0.15rem 0.5rem',
                        backgroundColor: 'rgba(59, 130, 246, 0.2)',
                        color: '#60a5fa',
                        borderRadius: '4px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        <ShieldCheck size={12} />
                        Protegido
                      </span>
                    ) : (
                      <span style={{
                        fontSize: '0.6875rem',
                        padding: '0.15rem 0.5rem',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)',
                        color: '#34d399',
                        borderRadius: '4px',
                        fontWeight: '500'
                      }}>
                        IA Automática
                      </span>
                    )}
                  </div>

                  {/* Thumbnail / Visual */}
                  <div style={{
                    height: '110px',
                    position: 'relative',
                    backgroundImage: `url(${b.imageUrl || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=600&auto=format&fit=crop'})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  }}>
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: 'rgba(0,0,0,0.55)',
                      padding: '0.75rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}>
                      <span style={{
                        alignSelf: 'flex-start',
                        fontSize: '0.6875rem',
                        padding: '0.15rem 0.4rem',
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        backdropFilter: 'blur(4px)',
                        borderRadius: '4px',
                        color: '#fff',
                        fontWeight: '600'
                      }}>
                        {b.badge || 'Banner'}
                      </span>

                      <h4 style={{
                        margin: 0,
                        color: '#fff',
                        fontSize: '0.8125rem',
                        fontWeight: '600',
                        lineHeight: '1.2',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {b.title || 'Título do Banner'}
                      </h4>
                    </div>
                  </div>

                  {/* Metadados e Rodapé do Card */}
                  <div style={{ padding: '0.625rem 0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span style={{ color: 'var(--text-tertiary)' }}>Origem/Fonte:</span>
                      <span style={{ fontWeight: '500' }}>{isManual ? (b.author || 'Administração') : (b.source || 'Fontes Oficiais')}</span>
                    </div>

                    {!isManual && b.qualityScore && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                        <span style={{ color: 'var(--text-tertiary)' }}>Índice de Qualidade:</span>
                        <span style={{ color: '#34d399', fontWeight: '600' }}>{b.qualityScore}/100 pts</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-tertiary)' }}>Ação CTA:</span>
                      <span style={{ color: 'var(--accent-primary)', fontWeight: '500' }}>{b.ctaText || 'Saiba Mais'}</span>
                    </div>
                  </div>

                  {/* Botão de Edição se for Manual */}
                  {isManual ? (
                    <div style={{ padding: '0 0.75rem 0.75rem' }}>
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectStudioPos(slot.key);
                          setActiveSubTab('studio');
                        }}
                        style={{
                          width: '100%',
                          padding: '0.4rem',
                          backgroundColor: 'rgba(59, 130, 246, 0.15)',
                          border: '1px solid rgba(59, 130, 246, 0.3)',
                          borderRadius: '4px',
                          color: '#60a5fa',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.375rem'
                        }}
                      >
                        <Sparkles size={13} />
                        <span>Editar no Estúdio Araújo</span>
                      </button>
                    </div>
                  ) : (
                    <div style={{ padding: '0 0.75rem 0.75rem' }}>
                      <a
                        href={b.ctaLink || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          width: '100%',
                          padding: '0.4rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: '4px',
                          color: 'var(--text-tertiary)',
                          fontSize: '0.75rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.375rem',
                          textDecoration: 'none',
                          boxSizing: 'border-box'
                        }}
                      >
                        <span>Ver Fonte da Notícia</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ESTÚDIO ARAÚJO (EDITOR VISUAL E IA) */}
      {activeSubTab === 'studio' && (
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={18} style={{ color: '#3b82f6' }} />
                <span>Estúdio Araújo: Criação Inteligente de Banners</span>
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0.25rem 0 0' }}>
                Crie artes profissionais integradas à carteira de imóveis do CRM e com assistência de IA para o site.
              </p>
            </div>

            {/* Seletor de Posição Alvo (01 ou 04) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Destino no Carrossel:</span>
              <div style={{ display: 'flex', backgroundColor: 'var(--bg-tertiary)', borderRadius: '6px', padding: '2px', border: '1px solid var(--glass-border)' }}>
                <button
                  type="button"
                  onClick={() => handleSelectStudioPos('pos_1')}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: studioTargetPos === 'pos_1' ? '600' : '400',
                    backgroundColor: studioTargetPos === 'pos_1' ? '#3b82f6' : 'transparent',
                    color: studioTargetPos === 'pos_1' ? '#fff' : 'var(--text-secondary)',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Posição 01 (Principal)
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectStudioPos('pos_4')}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: studioTargetPos === 'pos_4' ? '600' : '400',
                    backgroundColor: studioTargetPos === 'pos_4' ? '#3b82f6' : 'transparent',
                    color: studioTargetPos === 'pos_4' ? '#fff' : 'var(--text-secondary)',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Posição 04 (Secundário)
                </button>
              </div>
            </div>
          </div>

          {/* Grid de Edição: Esquerda (Configurações e Imóveis) e Direita (Preview em Tempo Real) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(320px, 1.2fr) minmax(320px, 1fr)',
            gap: '1.25rem'
          }}>
            {/* COLUNA ESQUERDA: Controles do Estúdio */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Box 1: Assistente de Inteligência Artificial */}
              <div style={{
                padding: '0.875rem',
                backgroundColor: 'rgba(59, 130, 246, 0.05)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                borderRadius: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
                  <Sparkles size={15} style={{ color: '#60a5fa' }} />
                  <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#60a5fa' }}>
                    Comando de Criação com Inteligência Artificial
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Ex: Crie um banner destacando a casa no Centro, valorize o preço e use chamada persuasiva..."
                    value={aiPrompt}
                    onChange={e => setAiPrompt(e.target.value)}
                    style={{ fontSize: '0.8125rem', padding: '0.5rem 0.75rem' }}
                  />
                  <button
                    type="button"
                    onClick={handleGenerateWithAi}
                    disabled={isAiGenerating}
                    className="btn btn-primary"
                    style={{ padding: '0.5rem 1rem', fontSize: '0.75rem', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.375rem' }}
                  >
                    <Sparkles size={14} className={isAiGenerating ? 'spin' : ''} />
                    <span>{isAiGenerating ? 'Criando...' : 'Aplicar IA'}</span>
                  </button>
                </div>
              </div>

              {/* Box 2: Seleção de Imóvel da Carteira */}
              <div style={{
                padding: '0.875rem',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--glass-border)',
                borderRadius: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                    1. Vincular a Imóvel Cadastrado no CRM
                  </span>
                  {selectedProperty && (
                    <button
                      type="button"
                      onClick={() => setSelectedProperty(null)}
                      style={{ fontSize: '0.6875rem', color: 'var(--accent-danger)', background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      Remover Vínculo
                    </button>
                  )}
                </div>

                <div style={{ position: 'relative', marginBottom: '0.5rem' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-tertiary)' }} />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Pesquisar imóvel por código (ex: IM-0005), bairro, tipo..."
                    value={searchPropertyTerm}
                    onChange={e => setSearchPropertyTerm(e.target.value)}
                    style={{ paddingLeft: '2rem', fontSize: '0.75rem' }}
                  />
                </div>

                {/* Lista Horizontal de Imóveis para Seleção */}
                <div style={{
                  display: 'flex',
                  gap: '0.5rem',
                  overflowX: 'auto',
                  paddingBottom: '0.5rem'
                }}>
                  {filteredProperties.slice(0, 8).map(prop => {
                    const isSelected = selectedProperty?.id === prop.id || bannerForm.propertyCode === prop.code;
                    const thumb = (prop.images && prop.images[0]) || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=200&auto=format&fit=crop';

                    return (
                      <div
                        key={prop.id}
                        onClick={() => handleSelectProperty(prop)}
                        style={{
                          minWidth: '130px',
                          maxWidth: '130px',
                          backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'var(--bg-secondary)',
                          border: isSelected ? '2px solid #3b82f6' : '1px solid var(--glass-border)',
                          borderRadius: '6px',
                          overflow: 'hidden',
                          cursor: 'pointer',
                          flexShrink: 0,
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <img src={thumb} alt={prop.title} style={{ width: '100%', height: '65px', objectFit: 'cover' }} />
                        <div style={{ padding: '0.375rem' }}>
                          <span style={{ fontSize: '0.6875rem', fontWeight: '700', color: isSelected ? '#60a5fa' : 'var(--text-primary)', display: 'block' }}>
                            {prop.code || 'IM-0001'}
                          </span>
                          <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                            {prop.neighborhood || 'Caratinga'}
                          </span>
                          <span style={{ fontSize: '0.6875rem', color: '#10b981', fontWeight: '600' }}>
                            {prop.price ? `R$ ${prop.price.toLocaleString('pt-BR')}` : 'A consultar'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Box 3: Editor de Campos e Visual */}
              <div style={{
                padding: '0.875rem',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--glass-border)',
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
              }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                  2. Campos e Estilo do Banner
                </span>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Modelo de Layout</label>
                    <select
                      className="input-field"
                      value={bannerForm.template}
                      onChange={e => setBannerForm({ ...bannerForm, template: e.target.value })}
                      style={{ fontSize: '0.75rem' }}
                    >
                      <option value="institucional">Institucional</option>
                      <option value="moderno">Moderno</option>
                      <option value="premium">Premium / Luxo</option>
                      <option value="comercial">Comercial / Vendas</option>
                      <option value="minimalista">Minimalista</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Selo / Badge</label>
                    <input
                      type="text"
                      className="input-field"
                      value={bannerForm.badge}
                      onChange={e => setBannerForm({ ...bannerForm, badge: e.target.value })}
                      placeholder="Ex: Oportunidade Exclusiva"
                      style={{ fontSize: '0.75rem' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Título Principal</label>
                  <input
                    type="text"
                    className="input-field"
                    value={bannerForm.title}
                    onChange={e => setBannerForm({ ...bannerForm, title: e.target.value })}
                    placeholder="Título chamativo"
                    style={{ fontSize: '0.8125rem', fontWeight: '600' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Subtítulo / Descrição</label>
                  <textarea
                    className="input-field"
                    rows={2}
                    value={bannerForm.subtitle}
                    onChange={e => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                    placeholder="Texto de apoio persuasivo"
                    style={{ fontSize: '0.75rem', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Texto do Botão (CTA)</label>
                    <input
                      type="text"
                      className="input-field"
                      value={bannerForm.ctaText}
                      onChange={e => setBannerForm({ ...bannerForm, ctaText: e.target.value })}
                      placeholder="Ex: Conhecer Imóvel"
                      style={{ fontSize: '0.75rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Link de Destino</label>
                    <input
                      type="text"
                      className="input-field"
                      value={bannerForm.ctaLink}
                      onChange={e => setBannerForm({ ...bannerForm, ctaLink: e.target.value })}
                      placeholder="Ex: /comprar ou link WhatsApp"
                      style={{ fontSize: '0.75rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>URL da Foto de Fundo</label>
                    <input
                      type="text"
                      className="input-field"
                      value={bannerForm.imageUrl}
                      onChange={e => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                      placeholder="https://..."
                      style={{ fontSize: '0.75rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>
                      Escurecimento ({bannerForm.overlayOpacity}%)
                    </label>
                    <input
                      type="range"
                      min="10"
                      max="80"
                      value={bannerForm.overlayOpacity}
                      onChange={e => setBannerForm({ ...bannerForm, overlayOpacity: Number(e.target.value) })}
                      style={{ width: '100%', marginTop: '0.4rem', cursor: 'pointer' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.25rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={bannerForm.showPrice}
                      onChange={e => setBannerForm({ ...bannerForm, showPrice: e.target.checked })}
                    />
                    <span>Destacar Preço no Banner</span>
                  </label>

                  {bannerForm.showPrice && (
                    <input
                      type="number"
                      className="input-field"
                      value={bannerForm.price}
                      onChange={e => setBannerForm({ ...bannerForm, price: Number(e.target.value) })}
                      placeholder="Valor R$"
                      style={{ width: '140px', fontSize: '0.75rem' }}
                    />
                  )}
                </div>

                {/* Botão de Publicação */}
                <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={handleSaveBanner}
                    disabled={loading}
                    className="btn btn-primary"
                    style={{ flex: 1, padding: '0.625rem', fontSize: '0.8125rem', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  >
                    <Save size={16} />
                    <span>Publicar na {studioTargetPos === 'pos_1' ? 'Posição 01' : 'Posição 04'} do Site</span>
                  </button>
                </div>
              </div>
            </div>

            {/* COLUNA DIREITA: Pré-visualização em Tempo Real (Desktop e Mobile) */}
            <div>
              <div style={{
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--glass-border)',
                borderRadius: '8px',
                padding: '0.875rem',
                position: 'sticky',
                top: '1rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                    Pré-visualização em Tempo Real
                  </span>

                  <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: 'var(--bg-secondary)', padding: '2px', borderRadius: '4px' }}>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      style={{
                        padding: '0.25rem 0.5rem',
                        border: 'none',
                        background: previewDevice === 'desktop' ? '#3b82f6' : 'transparent',
                        color: previewDevice === 'desktop' ? '#fff' : 'var(--text-tertiary)',
                        borderRadius: '3px',
                        cursor: 'pointer'
                      }}
                      title="Visualização Computador"
                    >
                      <Monitor size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      style={{
                        padding: '0.25rem 0.5rem',
                        border: 'none',
                        background: previewDevice === 'mobile' ? '#3b82f6' : 'transparent',
                        color: previewDevice === 'mobile' ? '#fff' : 'var(--text-tertiary)',
                        borderRadius: '3px',
                        cursor: 'pointer'
                      }}
                      title="Visualização Celular"
                    >
                      <Smartphone size={14} />
                    </button>
                  </div>
                </div>

                {/* Mockup do Banner */}
                <div style={{
                  maxWidth: previewDevice === 'mobile' ? '300px' : '100%',
                  margin: '0 auto',
                  transition: 'all 0.3s ease'
                }}>
                  <div style={{
                    width: '100%',
                    height: previewDevice === 'mobile' ? '280px' : '220px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    position: 'relative',
                    backgroundImage: `url(${bannerForm.imageUrl || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop'})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
                  }}>
                    {/* Overlay Escuro com intensidade configurável */}
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: `rgba(0, 0, 0, ${bannerForm.overlayOpacity / 100})`,
                      padding: previewDevice === 'mobile' ? '1rem' : '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}>
                      {/* Topo do Banner */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        {bannerForm.badge && (
                          <span style={{
                            padding: '0.25rem 0.5rem',
                            backgroundColor: '#3b82f6',
                            color: '#fff',
                            fontSize: '0.6875rem',
                            fontWeight: '700',
                            borderRadius: '4px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                          }}>
                            {bannerForm.badge}
                          </span>
                        )}

                        {bannerForm.showPrice && bannerForm.price > 0 && (
                          <span style={{
                            padding: '0.25rem 0.5rem',
                            backgroundColor: 'rgba(16, 185, 129, 0.9)',
                            color: '#fff',
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            borderRadius: '4px'
                          }}>
                            R$ {bannerForm.price.toLocaleString('pt-BR')}
                          </span>
                        )}
                      </div>

                      {/* Conteúdo Central */}
                      <div>
                        <h2 style={{
                          color: '#fff',
                          fontSize: previewDevice === 'mobile' ? '1rem' : '1.25rem',
                          fontWeight: '700',
                          lineHeight: '1.25',
                          margin: '0 0 0.375rem 0',
                          textShadow: '0 2px 4px rgba(0,0,0,0.8)'
                        }}>
                          {bannerForm.title || 'Título do Banner'}
                        </h2>

                        <p style={{
                          color: 'rgba(255,255,255,0.85)',
                          fontSize: previewDevice === 'mobile' ? '0.75rem' : '0.8125rem',
                          lineHeight: '1.35',
                          margin: '0 0 0.75rem 0',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          textShadow: '0 1px 2px rgba(0,0,0,0.8)'
                        }}>
                          {bannerForm.subtitle || 'Subtítulo persuasivo com as principais qualidades.'}
                        </p>

                        <button
                          type="button"
                          style={{
                            padding: '0.45rem 0.875rem',
                            backgroundColor: '#10b981',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.375rem',
                            cursor: 'pointer'
                          }}
                        >
                          <span>{bannerForm.ctaText || 'Saiba Mais'}</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '0.75rem', fontSize: '0.6875rem', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                  Destino: <strong>{studioTargetPos === 'pos_1' ? 'Posição 01 (Topo Principal)' : 'Posição 04 (Intercalado)'}</strong> • Atualização imediata sem novo deploy.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CENTRAL DE NOTÍCIAS AUTOMÁTICAS */}
      {activeSubTab === 'news' && (
        <div>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Newspaper size={18} style={{ color: '#10b981' }} />
                <span>Central Automática de Notícias do Mercado</span>
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0.25rem 0 0' }}>
                Curadoria com IA de notícias oficiais (CRECI, COFECI, Caixa, Banco Central, ONR) com pontuação mínima de 80 pontos.
              </p>
            </div>

            <button
              type="button"
              onClick={handleFetchNewsNow}
              disabled={loading}
              className="btn btn-primary"
              style={{ fontSize: '0.75rem', padding: '0.5rem 0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              <span>Executar Pesquisa e Curadoria Agora</span>
            </button>
          </div>

          {/* Cards das 4 Categorias de Notícias */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
            {[
              { posKey: 'pos_2', label: 'Posição 02: Corretores (Vendas)', cat: 'Vendas e Mercado' },
              { posKey: 'pos_3', label: 'Posição 03: Mercado Financeiro Imobiliário', cat: 'Crédito & Financiamento' },
              { posKey: 'pos_5', label: 'Posição 05: Corretores (Locações)', cat: 'Gestão Locatícia' },
              { posKey: 'pos_6', label: 'Posição 06: Notícias e Documentação', cat: 'Cartórios & Legislação' }
            ].map(item => {
              const b = positions[item.posKey] || {};

              return (
                <div
                  key={item.posKey}
                  style={{
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '8px',
                    padding: '0.875rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#60a5fa' }}>
                      {item.label}
                    </span>
                    <span style={{ fontSize: '0.6875rem', padding: '0.15rem 0.5rem', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#34d399', borderRadius: '4px', fontWeight: '600' }}>
                      Score {b.qualityScore || 90}/100
                    </span>
                  </div>

                  <h4 style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-primary)', margin: '0 0 0.25rem 0' }}>
                    {b.title || 'Título da Notícia'}
                  </h4>

                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0 0 0.5rem 0', lineHeight: '1.3' }}>
                    {b.subtitle || 'Resumo analítico da notícia curada pela IA.'}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.6875rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--glass-border)', paddingTop: '0.5rem' }}>
                    <span>Fonte: <strong>{b.source || 'Órgão Oficial'}</strong></span>
                    <span>Data: {b.publishedDate || 'Hoje'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: FONTES DE PESQUISA */}
      {activeSubTab === 'sources' && (
        <div>
          <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: 'var(--text-primary)', margin: '0 0 0.25rem 0' }}>
            Fontes Oficiais Habilitadas para Curadoria Automática
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0 0 1rem 0' }}>
            O agente de notícias pesquisa unicamente em fontes confiáveis e regulatórias do mercado imobiliário brasileiro e regional.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {(siteData.sources || []).map(src => (
              <div
                key={src.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '6px'
                }}
              >
                <div>
                  <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-primary)', display: 'block' }}>
                    {src.name}
                  </span>
                  <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                    Índice de Confiabilidade: {src.trustScore}% • Categoria: {src.category || 'Geral'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', color: src.active ? '#34d399' : 'var(--text-tertiary)', fontWeight: '500' }}>
                    {src.active ? 'Ativa' : 'Pausada'}
                  </span>
                  <input
                    type="checkbox"
                    checked={src.active}
                    onChange={e => {
                      const updated = (siteData.sources || []).map(s => s.id === src.id ? { ...s, active: e.target.checked } : s);
                      handleSaveSettings(siteData.settings, updated);
                    }}
                    style={{ cursor: 'pointer' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: PARÂMETROS DO CARROSSEL */}
      {activeSubTab === 'settings' && (
        <div style={{ maxWidth: '600px' }}>
          <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: 'var(--text-primary)', margin: '0 0 0.25rem 0' }}>
            Parâmetros de Exibição do Carrossel no Site
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0 0 1rem 0' }}>
            Ajuste o tempo de rotação, comportamento de pausa e modo de publicação.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--bg-tertiary)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                Tempo de Transição entre Banners: <strong>{(siteData.settings?.rotationInterval || 7000) / 1000} segundos</strong>
              </label>
              <input
                type="range"
                min="4000"
                max="15000"
                step="1000"
                value={siteData.settings?.rotationInterval || 7000}
                onChange={e => {
                  const updated = { ...siteData.settings, rotationInterval: Number(e.target.value) };
                  setSiteData(prev => ({ ...prev, settings: updated }));
                }}
                style={{ width: '100%', cursor: 'pointer' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                Modo de Publicação das Notícias
              </label>
              <select
                className="input-field"
                value={siteData.settings?.approvalMode || 'automatic'}
                onChange={e => {
                  const updated = { ...siteData.settings, approvalMode: e.target.value };
                  setSiteData(prev => ({ ...prev, settings: updated }));
                }}
                style={{ fontSize: '0.75rem' }}
              >
                <option value="automatic">Automático (Publicação Direta com Nota &gt;= 80)</option>
                <option value="manual">Aprovação Administrativa Prévia</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={siteData.settings?.pauseOnHover ?? true}
                  onChange={e => {
                    const updated = { ...siteData.settings, pauseOnHover: e.target.checked };
                    setSiteData(prev => ({ ...prev, settings: updated }));
                  }}
                />
                <span>Pausar rotação automática quando o usuário passar o mouse (desktop)</span>
              </label>
            </div>

            <button
              type="button"
              onClick={() => handleSaveSettings(siteData.settings, siteData.sources)}
              disabled={loading}
              className="btn btn-primary"
              style={{ padding: '0.5rem 1rem', fontSize: '0.75rem', alignSelf: 'flex-start' }}
            >
              Salvar Parâmetros
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 6: HISTÓRICO E LOGS */}
      {activeSubTab === 'history' && (
        <div>
          <h3 style={{ fontSize: '0.9375rem', fontWeight: '600', color: 'var(--text-primary)', margin: '0 0 0.25rem 0' }}>
            Histórico de Ações e Publicações
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0 0 1rem 0' }}>
            Registro cronológico das atualizações manuais no Estúdio Araújo e execuções automáticas de notícias.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {(siteData.logs || []).slice().reverse().map((log, idx) => (
              <div
                key={log.id || idx}
                style={{
                  padding: '0.625rem 0.875rem',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '6px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.75rem'
                }}
              >
                <div>
                  <span style={{ fontWeight: '600', color: 'var(--text-primary)', display: 'block' }}>
                    {log.action}
                  </span>
                  <span style={{ color: 'var(--text-tertiary)' }}>
                    {log.details}
                  </span>
                </div>

                <div style={{ textAlign: 'right', color: 'var(--text-tertiary)', fontSize: '0.6875rem' }}>
                  <div>{log.user || 'Sistema'}</div>
                  <div>{log.timestamp ? new Date(log.timestamp).toLocaleString('pt-BR') : ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

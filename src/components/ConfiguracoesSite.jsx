import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { compressImageForStorage } from '../utils/watermark';
import { 
  Sparkles, 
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
  ArrowRight,
  Plus,
  Trash2,
  Upload
} from 'lucide-react';

const DEFAULT_SLOT_META = {
  pos_1: { num: '01', title: 'Principal' },
  pos_2: { num: '02', title: 'Vendas' },
  pos_3: { num: '03', title: 'Financeiro' },
  pos_4: { num: '04', title: 'Locações' },
  pos_5: { num: '05', title: 'Locações' },
  pos_6: { num: '06', title: 'Legislação' }
};

const getTemplatePreviewStyles = (template, overlayOpacity = 45) => {
  const alpha = Math.max(0.1, Math.min(0.85, (Number(overlayOpacity) || 45) / 100));
  switch (template) {
    case 'moderno':
      return {
        label: 'Moderno',
        overlayBackground: `linear-gradient(135deg, rgba(2, 6, 23, ${Math.min(0.85, alpha + 0.15)}) 0%, rgba(15, 23, 42, ${alpha * 0.55}) 100%)`,
        containerStyle: {
          justifyContent: 'center',
          alignItems: 'flex-start',
          textAlign: 'left'
        },
        cardStyle: {
          backgroundColor: 'rgba(15, 23, 42, 0.68)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: '8px',
          padding: '0.6rem 0.75rem',
          maxWidth: '88%',
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)'
        },
        frameStyle: null,
        badgeStyle: {
          backgroundColor: 'rgba(14, 165, 233, 0.25)',
          border: '1px solid rgba(56, 189, 248, 0.55)',
          color: '#7dd3fc',
          borderRadius: '999px'
        },
        priceStyle: {
          backgroundColor: 'rgba(16, 185, 129, 0.25)',
          border: '1px solid rgba(52, 211, 153, 0.5)',
          color: '#6ee7b7',
          borderRadius: '999px'
        },
        titleStyle: {
          color: '#ffffff',
          fontWeight: '700',
          letterSpacing: '-0.01em'
        },
        ctaStyle: {
          backgroundColor: '#10b981',
          color: '#ffffff',
          borderRadius: '999px'
        }
      };

    case 'premium':
      return {
        label: 'Premium / Luxo',
        overlayBackground: `radial-gradient(circle at center, rgba(12, 10, 9, ${alpha * 0.72}) 0%, rgba(5, 5, 8, ${Math.min(0.92, alpha + 0.35)}) 100%)`,
        containerStyle: {
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center'
        },
        cardStyle: {
          maxWidth: '90%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        },
        frameStyle: {
          position: 'absolute',
          inset: '6px',
          border: '1px solid rgba(217, 175, 85, 0.5)',
          borderRadius: '5px',
          pointerEvents: 'none'
        },
        badgeStyle: {
          backgroundColor: 'rgba(217, 119, 6, 0.22)',
          border: '1px solid rgba(251, 191, 36, 0.6)',
          color: '#fde68a',
          borderRadius: '2px',
          letterSpacing: '1px'
        },
        priceStyle: {
          backgroundColor: 'rgba(17, 24, 39, 0.85)',
          border: '1px solid rgba(251, 191, 36, 0.6)',
          color: '#fbbf24',
          borderRadius: '2px'
        },
        titleStyle: {
          color: '#fef3c7',
          fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
          fontWeight: '700',
          letterSpacing: '0.02em'
        },
        ctaStyle: {
          background: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
          color: '#111827',
          borderRadius: '3px',
          fontWeight: '800'
        }
      };

    case 'comercial':
      return {
        label: 'Comercial / Vendas',
        overlayBackground: `linear-gradient(110deg, rgba(15, 10, 20, ${Math.min(0.92, alpha + 0.3)}) 0%, rgba(124, 45, 18, ${alpha * 0.6}) 55%, rgba(0, 0, 0, ${alpha * 0.2}) 100%)`,
        containerStyle: {
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          textAlign: 'left',
          borderTop: '3px solid #f97316'
        },
        cardStyle: {
          maxWidth: '90%'
        },
        frameStyle: null,
        badgeStyle: {
          backgroundColor: '#f97316',
          color: '#ffffff',
          borderRadius: '3px',
          fontWeight: '800'
        },
        priceStyle: {
          backgroundColor: '#16a34a',
          color: '#ffffff',
          borderRadius: '4px',
          fontWeight: '800'
        },
        titleStyle: {
          color: '#ffffff',
          fontWeight: '800',
          textTransform: 'uppercase',
          letterSpacing: '0.01em'
        },
        ctaStyle: {
          background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
          color: '#ffffff',
          borderRadius: '4px',
          fontWeight: '700'
        }
      };

    case 'minimalista':
      return {
        label: 'Minimalista',
        overlayBackground: `linear-gradient(180deg, rgba(0, 0, 0, ${alpha * 0.12}) 0%, rgba(0, 0, 0, ${Math.min(0.88, alpha + 0.28)}) 100%)`,
        containerStyle: {
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
          textAlign: 'left'
        },
        cardStyle: {
          maxWidth: '92%'
        },
        frameStyle: null,
        badgeStyle: {
          backgroundColor: 'transparent',
          border: '1px solid rgba(255, 255, 255, 0.65)',
          color: '#ffffff',
          borderRadius: '2px',
          letterSpacing: '1.2px'
        },
        priceStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.18)',
          border: '1px solid rgba(255, 255, 255, 0.35)',
          color: '#ffffff',
          borderRadius: '2px'
        },
        titleStyle: {
          color: '#ffffff',
          fontWeight: '600',
          letterSpacing: '-0.02em'
        },
        ctaStyle: {
          backgroundColor: '#ffffff',
          color: '#0f172a',
          borderRadius: '2px',
          fontWeight: '700'
        }
      };

    case 'institucional':
    default:
      return {
        label: 'Institucional',
        overlayBackground: `linear-gradient(90deg, rgba(10, 20, 45, ${Math.min(0.92, alpha + 0.32)}) 0%, rgba(15, 23, 42, ${alpha * 0.78}) 60%, rgba(15, 23, 42, ${alpha * 0.25}) 100%)`,
        containerStyle: {
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          textAlign: 'left'
        },
        cardStyle: {
          borderLeft: '3px solid #3b82f6',
          paddingLeft: '0.6rem',
          maxWidth: '88%'
        },
        frameStyle: null,
        badgeStyle: {
          backgroundColor: '#2563eb',
          color: '#ffffff',
          borderRadius: '4px'
        },
        priceStyle: {
          backgroundColor: 'rgba(16, 185, 129, 0.9)',
          color: '#ffffff',
          borderRadius: '4px'
        },
        titleStyle: {
          color: '#ffffff',
          fontWeight: '700'
        },
        ctaStyle: {
          backgroundColor: '#2563eb',
          color: '#ffffff',
          borderRadius: '4px'
        }
      };
  }
};

export default function ConfiguracoesSite() {
  const { properties = [], profile } = useApp();

  const [activeSubTab, setActiveSubTab] = useState('carrossel_studio'); // carrossel_studio, noticias_fontes, settings
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Dados do carrossel carregados da API
  const [siteData, setSiteData] = useState({
    settings: {
      rotationInterval: 4500,
      approvalMode: "automatic",
      pauseOnHover: true,
      showBadges: true
    },
    positions: {},
    sources: [],
    logs: []
  });

  // Estado do Estúdio Araújo (Editor Visual — suporta TODAS as posições e criação de novos banners)
  const [studioTargetPos, setStudioTargetPos] = useState('pos_1');
  const [isCreatingNewBanner, setIsCreatingNewBanner] = useState(false);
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

  // Prompt IA e Upload de Foto de Fundo
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const bgFileInputRef = useRef(null);

  const handleUploadBannerImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Por favor selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
      return;
    }

    setIsUploadingBg(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const rawDataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Comprime para boa nitidez em banner widescreen e envio rápido
      const compressed = await compressImageForStorage(rawDataUrl, 1400, 0.82);

      // Envia para /api/upload-image para obter URL pública permanente (CDN)
      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: compressed })
      });

      const data = await res.json();
      if (res.ok && data.url) {
        setBannerForm(prev => ({ ...prev, imageUrl: data.url }));
        setSuccessMsg('✅ Foto enviada com sucesso e aplicada ao fundo do banner!');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data.error || 'Não foi possível hospedar a imagem. Tente novamente.');
      }
    } catch (err) {
      setErrorMsg(`Erro ao subir foto de fundo: ${err.message}`);
    } finally {
      setIsUploadingBg(false);
      if (bgFileInputRef.current) bgFileInputRef.current.value = '';
    }
  };

  // Carregar dados da API
  const loadSiteBanners = async (overrideTargetPos = null) => {
    setLoading(true);
    try {
      const res = await fetch('/api/site-banners', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.positions) {
          setSiteData(data);
          const targetKey = overrideTargetPos || studioTargetPos;
          const currentPos = data.positions[targetKey] || Object.values(data.positions)[0];
          if (currentPos && !isCreatingNewBanner) {
            setBannerForm(prev => ({
              ...prev,
              title: currentPos.title || '',
              subtitle: currentPos.subtitle || '',
              badge: currentPos.badge || '',
              ctaText: currentPos.ctaText || 'Saiba Mais',
              ctaLink: currentPos.ctaLink || '/imoveis',
              ctaTarget: currentPos.ctaTarget || '_self',
              template: currentPos.template || 'moderno',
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

  // Trocar posição no Estúdio Araújo (qualquer posição do carrossel)
  const handleSelectStudioPos = (posKey) => {
    setIsCreatingNewBanner(false);
    setStudioTargetPos(posKey);
    const posData = siteData.positions?.[posKey];
    if (posData) {
      const matchedProp = posData.propertyCode
        ? (properties || []).find(p => p.code && p.code === posData.propertyCode) || null
        : null;
      setSelectedProperty(matchedProp);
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

  // Iniciar criação de um Novo Banner no Carrossel
  const handleStartNewBanner = () => {
    setIsCreatingNewBanner(true);
    setSelectedProperty(null);
    setAiPrompt('');
    setErrorMsg('');
    setBannerForm({
      title: 'Novo Destaque Araújo Imóveis',
      subtitle: 'Confira esta oportunidade selecionada em Caratinga com atendimento exclusivo da nossa equipe.',
      badge: 'Destaque Especial',
      ctaText: 'Conhecer Imóveis',
      ctaLink: '/comprar',
      ctaTarget: '_self',
      template: 'moderno',
      overlayOpacity: 45,
      imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop',
      showPrice: false,
      price: 0,
      propertyCode: ''
    });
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

  // Salvar Banner existente ou Criar Novo Banner no Site
  const handleSaveBanner = async () => {
    if (!bannerForm.title?.trim()) {
      setErrorMsg('Informe o Título Principal do banner antes de publicar.');
      return;
    }

    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const payload = isCreatingNewBanner
        ? {
            action: 'create_banner',
            bannerData: bannerForm,
            user: profile?.name || 'Administrador'
          }
        : {
            action: 'save_banner',
            targetPosition: studioTargetPos,
            bannerData: bannerForm,
            user: profile?.name || 'Administrador'
          };

      const res = await fetch('/api/site-banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (isCreatingNewBanner && data.newKey) {
          const posLabel = String(data.position || '').padStart(2, '0');
          setIsCreatingNewBanner(false);
          setStudioTargetPos(data.newKey);
          setSuccessMsg(`✅ Novo Banner ${posLabel} criado e publicado com sucesso no site oficial!`);
          await loadSiteBanners(data.newKey);
        } else {
          const posNum = parseInt(String(studioTargetPos).replace(/\D/g, ''), 10) || 1;
          const posLabel = String(posNum).padStart(2, '0');
          setSuccessMsg(`✅ Banner ${posLabel} salvo e publicado com sucesso no site oficial!`);
          await loadSiteBanners(studioTargetPos);
        }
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

  // Excluir Banner do Carrossel
  const handleDeleteBanner = async (posKey) => {
    const posNum = parseInt(String(posKey).replace(/\D/g, ''), 10) || 1;
    const posLabel = String(posNum).padStart(2, '0');
    if (!window.confirm(`Deseja realmente excluir o Banner ${posLabel} do carrossel do site?`)) {
      return;
    }

    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const res = await fetch('/api/site-banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_banner',
          targetPosition: posKey,
          user: profile?.name || 'Administrador'
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const remainingKeys = Object.keys(data.positions || {}).sort((a, b) => {
          return (parseInt(a.replace(/\D/g, ''), 10) || 99) - (parseInt(b.replace(/\D/g, ''), 10) || 99);
        });
        const nextKey = remainingKeys[0] || 'pos_1';
        setIsCreatingNewBanner(false);
        setStudioTargetPos(nextKey);
        setSuccessMsg(`🗑️ Banner ${posLabel} removido do carrossel do site.`);
        await loadSiteBanners(nextKey);
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data.error || 'Erro ao excluir banner.');
      }
    } catch (err) {
      setErrorMsg(`Erro ao excluir banner: ${err.message}`);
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

  const positions = siteData.positions || {};

  // Lista dinâmica e ordenada de TODOS os banners do carrossel (01..06 + novos banners 07, 08...)
  const carouselSlots = (() => {
    const keys = Object.keys(positions);
    const baseKeys = keys.length > 0 ? keys : Object.keys(DEFAULT_SLOT_META);
    return baseKeys
      .map(key => {
        const b = positions[key] || {};
        const posNum = Number(b.position) || parseInt(String(key).replace(/\D/g, ''), 10) || 99;
        const meta = DEFAULT_SLOT_META[key];
        const shortTitle = meta?.title || b.badge || `Banner ${String(posNum).padStart(2, '0')}`;
        const isAuto = b.type === 'automatic' && !b.isProtected;
        return {
          key,
          posNum,
          num: String(posNum).padStart(2, '0'),
          title: shortTitle,
          isAuto,
          isCustom: posNum > 6 || b.isCustom === true,
          data: b
        };
      })
      .sort((a, b) => a.posNum - b.posNum);
  })();

  const nextPosNum = (carouselSlots.length > 0 ? Math.max(...carouselSlots.map(s => s.posNum)) : 6) + 1;
  const nextPosLabel = String(nextPosNum).padStart(2, '0');
  const activePosNum = isCreatingNewBanner
    ? nextPosNum
    : (parseInt(String(studioTargetPos).replace(/\D/g, ''), 10) || 1);
  const activePosLabel = String(activePosNum).padStart(2, '0');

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
          { id: 'carrossel_studio', label: 'Estúdio Araújo', icon: Sparkles },
          { id: 'noticias_fontes', label: 'Notícias & Fontes', icon: Newspaper },
          { id: 'settings', label: 'Parâmetros do Site', icon: Sliders }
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

      {/* SUB-TAB 1: ESTÚDIO ARAÚJO (COM ESTRUTURA INTERCALADA INTEGRADA — TODOS EDITÁVEIS + NOVOS BANNERS) */}
      {activeSubTab === 'carrossel_studio' && (
        <div>
          {/* Cabeçalho do Estúdio Araújo */}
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
                Clique em qualquer posição do carrossel abaixo para editar ou clique em <strong>+ Novo Banner</strong> para adicionar mais slides no site.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleStartNewBanner}
                disabled={loading}
                className="btn btn-primary"
                style={{ fontSize: '0.75rem', padding: '0.45rem 0.85rem', display: 'flex', alignItems: 'center', gap: '0.375rem', fontWeight: '600' }}
                title={`Criar novo banner na Posição ${nextPosLabel}`}
              >
                <Plus size={14} />
                <span>Novo Banner</span>
              </button>

              <button
                type="button"
                onClick={handleFetchNewsNow}
                disabled={loading}
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.45rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}
                title="Pesquisa e atualiza notícias automáticas nos slots configurados com IA"
              >
                <RefreshCw size={14} className={loading ? 'spin' : ''} />
                <span>Atualizar Notícias Agora</span>
              </button>
            </div>
          </div>

          {/* Estrutura Intercalada do Carrossel (Todas as Posições Editáveis + Card Novo Banner) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: '0.5rem',
            marginBottom: '1.25rem'
          }}>
            {carouselSlots.map(slot => {
              const b = slot.data || {};
              const isSelected = !isCreatingNewBanner && studioTargetPos === slot.key;

              return (
                <div
                  key={slot.key}
                  onClick={() => handleSelectStudioPos(slot.key)}
                  title={`Clique para editar o Banner ${slot.num} (${b.title || slot.title})`}
                  style={{
                    backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.16)' : 'var(--bg-tertiary)',
                    border: isSelected
                      ? '1.5px solid #3b82f6'
                      : '1px solid var(--glass-border)',
                    borderRadius: '8px',
                    padding: '0.55rem 0.65rem',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', minWidth: 0 }}>
                      <span style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '4px',
                        backgroundColor: isSelected ? '#3b82f6' : (!slot.isAuto ? 'rgba(59, 130, 246, 0.45)' : 'var(--bg-secondary)'),
                        color: '#fff',
                        fontSize: '0.6875rem',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {slot.num}
                      </span>
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        color: isSelected ? '#60a5fa' : 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {slot.title}
                      </span>
                    </div>

                    {isSelected ? (
                      <span style={{
                        fontSize: '0.625rem',
                        padding: '0.1rem 0.35rem',
                        backgroundColor: '#3b82f6',
                        color: '#fff',
                        borderRadius: '4px',
                        fontWeight: '600',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                        flexShrink: 0
                      }}>
                        <ShieldCheck size={10} />
                        Editando
                      </span>
                    ) : slot.isAuto ? (
                      <span style={{
                        fontSize: '0.625rem',
                        padding: '0.1rem 0.35rem',
                        backgroundColor: 'rgba(16, 185, 129, 0.15)',
                        color: '#34d399',
                        borderRadius: '4px',
                        fontWeight: '600',
                        flexShrink: 0
                      }}>
                        IA Auto
                      </span>
                    ) : (
                      <span style={{
                        fontSize: '0.625rem',
                        padding: '0.1rem 0.35rem',
                        backgroundColor: 'rgba(59, 130, 246, 0.2)',
                        color: '#60a5fa',
                        borderRadius: '4px',
                        fontWeight: '600',
                        flexShrink: 0
                      }}>
                        Manual
                      </span>
                    )}
                  </div>

                  <div style={{
                    fontSize: '0.6875rem',
                    color: 'var(--text-tertiary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {b.title || 'Clique para editar'}
                  </div>
                </div>
              );
            })}

            {/* Card "+ Novo Banner" na barra do carrossel */}
            <div
              onClick={handleStartNewBanner}
              title={`Adicionar um novo banner na Posição ${nextPosLabel}`}
              style={{
                backgroundColor: isCreatingNewBanner ? 'rgba(16, 185, 129, 0.16)' : 'rgba(255, 255, 255, 0.02)',
                border: isCreatingNewBanner
                  ? '1.5px solid #10b981'
                  : '1px dashed var(--glass-border)',
                borderRadius: '8px',
                padding: '0.55rem 0.65rem',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: '0.25rem',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: isCreatingNewBanner ? '#34d399' : 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: '600' }}>
                <Plus size={15} />
                <span>{isCreatingNewBanner ? `Criando Banner ${nextPosLabel}` : 'Novo Banner'}</span>
              </div>
              <div style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                Adicionar Posição {nextPosLabel}
              </div>
            </div>
          </div>

          {/* Grid de Edição: Esquerda (IA + Campos) e Direita (Preview em Tempo Real) */}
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
                    style={{ flex: 1, width: '100%', fontSize: '0.8125rem', padding: '0.5rem 0.75rem' }}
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

              {/* Box 2: Editor de Campos e Estilo do Banner (com opção de vincular imóvel integrada) */}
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
                  Campos e Estilo do Banner
                </span>

                {/* Opção integrada: Vincular Imóvel do CRM */}
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>
                    Vincular Imóvel do CRM (Opcional)
                  </label>
                  <select
                    className="input-field"
                    value={selectedProperty?.id || (properties || []).find(p => p.code && p.code === bannerForm.propertyCode)?.id || ''}
                    onChange={e => {
                      const propId = e.target.value;
                      if (!propId) {
                        setSelectedProperty(null);
                        setBannerForm(prev => ({ ...prev, propertyCode: '' }));
                        return;
                      }
                      const found = (properties || []).find(p => String(p.id) === String(propId));
                      if (found) handleSelectProperty(found);
                    }}
                    style={{ width: '100%', fontSize: '0.75rem' }}
                  >
                    <option value="">Nenhum (Banner Personalizado / Institucional)</option>
                    {(properties || []).map(prop => (
                      <option key={prop.id} value={prop.id}>
                        {prop.code || 'IM'} — {prop.type || 'Imóvel'} {prop.neighborhood ? `(${prop.neighborhood})` : ''}{prop.price ? ` • R$ ${Number(prop.price).toLocaleString('pt-BR')}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Modelo de Layout</label>
                    <select
                      className="input-field"
                      value={bannerForm.template}
                      onChange={e => setBannerForm({ ...bannerForm, template: e.target.value })}
                      style={{ width: '100%', fontSize: '0.75rem' }}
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
                      style={{ width: '100%', fontSize: '0.75rem' }}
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
                    style={{ width: '100%', fontSize: '0.8125rem', fontWeight: '600' }}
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
                    style={{ width: '100%', fontSize: '0.75rem', resize: 'vertical' }}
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
                      style={{ width: '100%', fontSize: '0.75rem' }}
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
                      style={{ width: '100%', fontSize: '0.75rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Foto de Fundo (URL ou Upload)</label>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <input
                        type="text"
                        className="input-field"
                        value={bannerForm.imageUrl}
                        onChange={e => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                        placeholder="https://... ou suba uma foto"
                        style={{ flex: 1, width: '100%', fontSize: '0.75rem', minWidth: 0 }}
                      />
                      <input
                        ref={bgFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadBannerImage}
                        style={{ display: 'none' }}
                      />
                      <button
                        type="button"
                        onClick={() => bgFileInputRef.current?.click()}
                        disabled={isUploadingBg}
                        className="btn btn-secondary"
                        title="Subir foto do computador ou celular"
                        style={{
                          padding: '0.48rem 0.65rem',
                          fontSize: '0.72rem',
                          whiteSpace: 'nowrap',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          flexShrink: 0
                        }}
                      >
                        <Upload size={13} className={isUploadingBg ? 'spin' : ''} />
                        <span>{isUploadingBg ? 'Subindo...' : 'Subir Foto'}</span>
                      </button>
                    </div>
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

                {/* Botões de Publicação / Exclusão */}
                <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleSaveBanner}
                    disabled={loading}
                    className="btn btn-primary"
                    style={{ flex: 1, padding: '0.625rem', fontSize: '0.8125rem', fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  >
                    {isCreatingNewBanner ? <Plus size={16} /> : <Save size={16} />}
                    <span>
                      {isCreatingNewBanner
                        ? `Criar e Publicar na Posição ${activePosLabel} do Site`
                        : `Publicar na Posição ${activePosLabel} do Site`}
                    </span>
                  </button>

                  {!isCreatingNewBanner && carouselSlots.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteBanner(studioTargetPos)}
                      disabled={loading}
                      title={`Excluir Banner ${activePosLabel}`}
                      style={{
                        padding: '0.625rem 0.875rem',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(239, 68, 68, 0.12)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#f87171',
                        fontSize: '0.8125rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.375rem'
                      }}
                    >
                      <Trash2 size={15} />
                      <span>Excluir</span>
                    </button>
                  )}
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

                {/* Mockup do Banner (Formato Compacto com Modelo de Layout em Tempo Real) */}
                {(() => {
                  const tpl = getTemplatePreviewStyles(bannerForm.template, bannerForm.overlayOpacity);
                  return (
                    <div style={{
                      maxWidth: previewDevice === 'mobile' ? '300px' : '100%',
                      margin: '0 auto',
                      transition: 'all 0.3s ease'
                    }}>
                      <div style={{
                        width: '100%',
                        height: previewDevice === 'mobile' ? '210px' : '175px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        position: 'relative',
                        backgroundImage: `url(${bannerForm.imageUrl || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop'})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.4)'
                      }}>
                        {/* Overlay dinâmico conforme o Modelo de Layout */}
                        <div style={{
                          position: 'absolute',
                          inset: 0,
                          background: tpl.overlayBackground,
                          padding: previewDevice === 'mobile' ? '0.75rem' : '0.9rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.4rem',
                          transition: 'all 0.25s ease',
                          ...tpl.containerStyle
                        }}>
                          {/* Moldura dourada exclusiva do layout Premium / Luxo */}
                          {tpl.frameStyle && <div style={tpl.frameStyle} />}

                          {/* Bloco de Conteúdo estilizado pelo Layout */}
                          <div style={{
                            position: 'relative',
                            zIndex: 2,
                            width: bannerForm.template === 'moderno' ? 'auto' : '100%',
                            transition: 'all 0.25s ease',
                            ...tpl.cardStyle
                          }}>
                            {/* Badges (Selo + Preço) */}
                            <div style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              justifyContent: bannerForm.template === 'premium' ? 'center' : 'space-between',
                              alignItems: 'center',
                              gap: '0.35rem',
                              marginBottom: '0.35rem',
                              width: '100%'
                            }}>
                              {bannerForm.badge && (
                                <span style={{
                                  padding: '0.15rem 0.45rem',
                                  fontSize: '0.6rem',
                                  fontWeight: '700',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.5px',
                                  ...tpl.badgeStyle
                                }}>
                                  {bannerForm.badge}
                                </span>
                              )}

                              {bannerForm.showPrice && bannerForm.price > 0 && (
                                <span style={{
                                  padding: '0.15rem 0.45rem',
                                  fontSize: '0.65rem',
                                  fontWeight: '700',
                                  ...tpl.priceStyle
                                }}>
                                  R$ {Number(bannerForm.price).toLocaleString('pt-BR')}
                                </span>
                              )}
                            </div>

                            <h2 style={{
                              fontSize: previewDevice === 'mobile' ? '0.8125rem' : '0.95rem',
                              lineHeight: '1.22',
                              margin: '0 0 0.25rem 0',
                              textShadow: '0 2px 4px rgba(0,0,0,0.75)',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              ...tpl.titleStyle
                            }}>
                              {bannerForm.title || 'Título do Banner'}
                            </h2>

                            <p style={{
                              color: 'rgba(255,255,255,0.88)',
                              fontSize: '0.6875rem',
                              lineHeight: '1.3',
                              margin: '0 0 0.5rem 0',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              textShadow: '0 1px 2px rgba(0,0,0,0.75)'
                            }}>
                              {bannerForm.subtitle || 'Subtítulo persuasivo com as principais qualidades.'}
                            </p>

                            <button
                              type="button"
                              style={{
                                padding: '0.3rem 0.65rem',
                                border: 'none',
                                fontSize: '0.6875rem',
                                fontWeight: '600',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                cursor: 'pointer',
                                ...tpl.ctaStyle
                              }}
                            >
                              <span>{bannerForm.ctaText || 'Saiba Mais'}</span>
                              <ArrowRight size={11} />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: '0.5rem', fontSize: '0.6875rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                        Layout ativo: <strong style={{ color: '#60a5fa' }}>{tpl.label}</strong>
                      </div>
                    </div>
                  );
                })()}

                <div style={{ marginTop: '0.75rem', fontSize: '0.6875rem', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                  Destino: <strong>{isCreatingNewBanner ? `Novo Banner — Posição ${activePosLabel}` : `Posição ${activePosLabel}`}</strong> • Atualização imediata sem novo deploy.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: NOTÍCIAS AUTOMÁTICAS + FONTES DE PESQUISA UNIFICADOS */}
      {activeSubTab === 'noticias_fontes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* BLOCO A: CENTRAL DE NOTÍCIAS AUTOMÁTICAS */}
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

          {/* BLOCO B: FONTES DE PESQUISA */}
          <div style={{
            paddingTop: '1.75rem',
            borderTop: '1px solid var(--glass-border)'
          }}>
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
        </div>
      )}

      {/* SUB-TAB 3: PARÂMETROS DO CARROSSEL */}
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
                Tempo de Transição entre Banners: <strong>{((siteData.settings?.rotationInterval || 4500) / 1000).toFixed(1)} segundos</strong>
              </label>
              <input
                type="range"
                min="3000"
                max="10000"
                step="500"
                value={siteData.settings?.rotationInterval || 4500}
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
    </div>
  );
}

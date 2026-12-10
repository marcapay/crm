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
  Upload,
  Send,
  Mic,
  MicOff,
  Paperclip,
  Image as ImageIcon,
  FileText,
  X,
  RotateCcw,
  Bot,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff
} from 'lucide-react';

const DEFAULT_SLOT_META = {
  pos_1: { num: '01', title: 'Principal' },
  pos_2: { num: '02', title: 'Vendas' },
  pos_3: { num: '03', title: 'Financeiro' },
  pos_4: { num: '04', title: 'Locações' },
  pos_5: { num: '05', title: 'Locações' },
  pos_6: { num: '06', title: 'Legislação' }
};

const FONT_FAMILY_OPTIONS = [
  { value: 'padrao', label: 'Padrão do Layout', css: undefined },
  { value: 'inter', label: 'Inter (Moderna / Clean)', css: "'Inter', sans-serif" },
  { value: 'montserrat', label: 'Montserrat (Geométrica)', css: "'Montserrat', sans-serif" },
  { value: 'playfair', label: 'Playfair Display (Luxo / Serif)', css: "'Playfair Display', Georgia, serif" },
  { value: 'poppins', label: 'Poppins (Suave)', css: "'Poppins', sans-serif" },
  { value: 'oswald', label: 'Oswald (Impacto / Condensada)', css: "'Oswald', sans-serif" },
  { value: 'merriweather', label: 'Merriweather (Editorial)', css: "'Merriweather', Georgia, serif" }
];

const FONT_SIZE_OPTIONS = [
  { value: 'pequeno', label: 'Pequeno' },
  { value: 'medio', label: 'Médio (Padrão)' },
  { value: 'grande', label: 'Grande' },
  { value: 'extra', label: 'Extra Grande' }
];

const getFontFamilyCss = (fontKey) => {
  const found = FONT_FAMILY_OPTIONS.find(f => f.value === fontKey);
  return found?.css;
};

const getPreviewFontSizes = (sizeKey, isMobile) => {
  switch (sizeKey) {
    case 'pequeno':
      return { title: isMobile ? '0.72rem' : '0.82rem', subtitle: '0.62rem' };
    case 'grande':
      return { title: isMobile ? '0.96rem' : '1.15rem', subtitle: '0.76rem' };
    case 'extra':
      return { title: isMobile ? '1.1rem' : '1.35rem', subtitle: '0.82rem' };
    case 'medio':
    default:
      return { title: isMobile ? '0.8125rem' : '0.95rem', subtitle: '0.6875rem' };
  }
};

const getTemplatePreviewStyles = (template, overlayOpacity = 45) => {
  const rawOpacity = Number(overlayOpacity);
  const alpha = isNaN(rawOpacity) ? 0.45 : Math.max(0, Math.min(0.85, rawOpacity / 100));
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
          backgroundColor: 'var(--bg-secondary)',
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

  // Estado do Estúdio Araújo (Editor Visual — suporta TODAS as posições, reordenação e criação de novos banners)
  const [studioTargetPos, setStudioTargetPos] = useState('pos_1');
  const [isCreatingNewBanner, setIsCreatingNewBanner] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' ou 'mobile'
  const [draggedSlotKey, setDraggedSlotKey] = useState(null);
  const [dragOverSlotKey, setDragOverSlotKey] = useState(null);
  const [isReordering, setIsReordering] = useState(false);

  const [bannerForm, setBannerForm] = useState({
    title: 'Araújo Imóveis - Credibilidade começa no nome',
    subtitle: 'Encontre o imóvel ideal em Caratinga e região com assessoria especializada e segurança.',
    badge: 'Destaque Especial',
    ctaText: 'Ver Imóvel',
    ctaLink: '/comprar',
    ctaTarget: '_self',
    template: 'institucional', // institucional, moderno, premium, comercial, minimalista
    fontFamily: 'padrao', // padrao, inter, montserrat, playfair, poppins, oswald, merriweather
    fontSize: 'medio', // pequeno, medio, grande, extra
    overlayOpacity: 45,
    imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop',
    showPrice: true,
    price: 0,
    propertyCode: ''
  });

  // Chat IA, Microfone e Upload de Foto/Arquivos
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const bgFileInputRef = useRef(null);
  const chatFileInputRef = useRef(null);
  const chatMessagesContainerRef = useRef(null);
  const recognitionRef = useRef(null);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [micStatusMsg, setMicStatusMsg] = useState('');
  const [chatAttachment, setChatAttachment] = useState(null); // { file, name, type, isImage, previewUrl, textContent }
  const [chatMessages, setChatMessages] = useState([
    {
      id: 'welcome_ai',
      role: 'assistant',
      text: 'Olá! Sou sua assistente criativa do Estúdio Araújo. Digite, fale no microfone ou envie uma foto/arquivo para montar ou ajustar este banner em tempo real.',
      time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  // Auto-scroll suave dentro do container do chat quando chegam novas mensagens
  useEffect(() => {
    if (chatMessagesContainerRef.current) {
      chatMessagesContainerRef.current.scrollTop = chatMessagesContainerRef.current.scrollHeight;
    }
  }, [chatMessages, isAiGenerating]);

  // Inicializa reconhecimento de voz (Microfone pt-BR)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'pt-BR';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      if (transcript.trim()) {
        setAiPrompt(transcript.trim());
      }
    };

    recognition.onerror = (event) => {
      setIsListeningMic(false);
      if (event.error === 'not-allowed') {
        setMicStatusMsg('Permissão do microfone negada no navegador.');
      } else if (event.error !== 'aborted') {
        setMicStatusMsg('Não foi possível captar o áudio. Tente novamente.');
      }
      setTimeout(() => setMicStatusMsg(''), 4000);
    };

    recognition.onend = () => {
      setIsListeningMic(false);
    };

    recognitionRef.current = recognition;
    return () => {
      try { recognition.stop(); } catch (_) {}
    };
  }, []);

  const handleToggleMic = () => {
    if (!recognitionRef.current) {
      setMicStatusMsg('Seu navegador não suporta ditado por voz. Use Chrome ou Edge.');
      setTimeout(() => setMicStatusMsg(''), 4000);
      return;
    }
    setMicStatusMsg('');
    if (isListeningMic) {
      try { recognitionRef.current.stop(); } catch (_) {}
      setIsListeningMic(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListeningMic(true);
      } catch (err) {
        setIsListeningMic(false);
        setMicStatusMsg('Microfone ocupado ou indisponível.');
        setTimeout(() => setMicStatusMsg(''), 3500);
      }
    }
  };

  const handleSelectChatFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isTextLike = /\.(txt|md|csv|json)$/i.test(file.name) || file.type.startsWith('text/');

    try {
      if (isImage) {
        const previewUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        setChatAttachment({
          file,
          name: file.name,
          type: file.type,
          isImage: true,
          previewUrl,
          textContent: ''
        });
      } else if (isTextLike) {
        const textContent = await file.text();
        setChatAttachment({
          file,
          name: file.name,
          type: file.type || 'text/plain',
          isImage: false,
          previewUrl: '',
          textContent: textContent.slice(0, 1500)
        });
      } else {
        setChatAttachment({
          file,
          name: file.name,
          type: file.type || 'application/octet-stream',
          isImage: false,
          previewUrl: '',
          textContent: ''
        });
      }
    } catch (err) {
      setErrorMsg(`Erro ao ler arquivo: ${err.message}`);
    } finally {
      if (chatFileInputRef.current) chatFileInputRef.current.value = '';
    }
  };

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
        setBannerForm(prev => ({ ...prev, imageUrl: data.url, customBannerImage: true }));
        setSuccessMsg('✅ Foto limpa (sem marca d\'água) enviada e aplicada ao banner!');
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
              fontFamily: currentPos.fontFamily || 'padrao',
              fontSize: currentPos.fontSize || 'medio',
              overlayOpacity: currentPos.overlayOpacity ?? 45,
              imageUrl: currentPos.imageUrl || prev.imageUrl,
              imageFit: currentPos.imageFit || 'cover',
              imagePosition: currentPos.imagePosition || 'center',
              customBannerImage: Boolean(currentPos.customBannerImage),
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
        fontFamily: posData.fontFamily || 'padrao',
        fontSize: posData.fontSize || 'medio',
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
      fontFamily: 'padrao',
      fontSize: 'medio',
      overlayOpacity: 45,
      imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop',
      showPrice: false,
      price: 0,
      propertyCode: ''
    });
  };

  // Selecionar imóvel da carteira (sempre usa a foto LIMPA sem marca d'água para o banner)
  const handleSelectProperty = (prop) => {
    setSelectedProperty(prop);
    const rawCover =
      prop.cleanCoverImage ||
      prop.details?.cleanCoverImage ||
      prop.coverImage ||
      (Number.isInteger(prop.coverPhotoIndex) && Array.isArray(prop.images) ? prop.images[prop.coverPhotoIndex] : '') ||
      (prop.images && prop.images[0]) ||
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop';
    const coverImg = typeof rawCover === 'string' && rawCover.includes('/imoveis-wm/')
      ? rawCover.replace('/imoveis-wm/', '/imoveis/')
      : rawCover;
    const propId = prop.id || `imovel-${(prop.code || '').toLowerCase()}`;
    
    setBannerForm(prev => ({
      ...prev,
      title: prop.title || `${prop.type || 'Imóvel'} ${prop.neighborhood ? 'no ' + prop.neighborhood : 'em Caratinga'}`,
      subtitle: `${prop.bedrooms ? prop.bedrooms + ' quartos • ' : ''}${prop.area ? prop.area + 'm² • ' : ''}${prop.description ? prop.description.slice(0, 100) + '...' : 'Excelente oportunidade imobiliária com toda segurança.'}`,
      badge: prop.transaction === 'alugar' ? 'Locação Disponível' : 'Venda Exclusiva',
      category: prop.transaction === 'alugar' ? 'locacoes_oportunidades' : 'vendas',
      ctaText: 'Ver Detalhes do Imóvel',
      ctaLink: `/imoveis/${propId}`,
      imageUrl: coverImg,
      customBannerImage: false,
      showPrice: true,
      price: prop.price || 0,
      propertyId: propId,
      propertyCode: prop.code || ''
    }));
  };

  // Desfazer alteração aplicada pela IA no chat
  const handleUndoBannerChange = (prevSnapshot) => {
    if (!prevSnapshot) return;
    setBannerForm(prevSnapshot);
    setChatMessages(prev => [
      ...prev,
      {
        id: `ai_undo_${Date.now()}`,
        role: 'assistant',
        text: 'Pronto! Voltei o banner exatamente para o estado anterior.',
        time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  // Chat Conversacional com IA para criar e refinar banners (texto, voz e imagem/arquivo)
  const handleSendChatMessage = async (overrideText = null) => {
    const rawText = (overrideText !== null ? overrideText : aiPrompt).trim();
    const pendingAttachment = overrideText !== null ? null : chatAttachment;

    if (!rawText && !pendingAttachment) return;

    if (isListeningMic && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (_) {}
      setIsListeningMic(false);
    }

    const nowTime = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const userMsg = {
      id: `usr_${Date.now()}`,
      role: 'user',
      text: rawText || (pendingAttachment?.isImage ? 'Enviei esta imagem para o banner.' : `Enviei o arquivo: ${pendingAttachment?.name}`),
      attachment: pendingAttachment ? {
        name: pendingAttachment.name,
        type: pendingAttachment.type,
        isImage: pendingAttachment.isImage,
        previewUrl: pendingAttachment.previewUrl
      } : null,
      time: nowTime
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (overrideText === null) {
      setAiPrompt('');
      setChatAttachment(null);
    }
    setIsAiGenerating(true);
    setErrorMsg('');

    const prevSnapshot = { ...bannerForm };
    const nextForm = { ...bannerForm };
    const changes = [];
    let extraTip = '';

    try {
      // 1. Processa imagem ou arquivo anexado no chat
      if (pendingAttachment?.isImage && pendingAttachment.previewUrl) {
        try {
          const compressed = await compressImageForStorage(pendingAttachment.previewUrl, 1400, 0.82);
          const upRes = await fetch('/api/upload-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: compressed })
          });
          const upData = await upRes.json();
          if (upRes.ok && upData.url) {
            nextForm.imageUrl = upData.url;
            changes.push('Foto de fundo atualizada com a imagem enviada');
          } else {
            nextForm.imageUrl = compressed;
            changes.push('Foto de fundo aplicada na pré-visualização');
          }
        } catch (_) {
          nextForm.imageUrl = pendingAttachment.previewUrl;
          changes.push('Foto de fundo aplicada na pré-visualização');
        }
      } else if (pendingAttachment && !pendingAttachment.isImage) {
        if (pendingAttachment.textContent) {
          const lines = pendingAttachment.textContent
            .split(/\r?\n/)
            .map(l => l.trim())
            .filter(Boolean);
          if (lines[0] && !rawText) {
            nextForm.title = lines[0].slice(0, 90);
            changes.push('Título extraído do arquivo enviado');
          }
          if (lines[1] && !rawText) {
            nextForm.subtitle = lines.slice(1, 3).join(' ').slice(0, 180);
            changes.push('Subtítulo extraído do arquivo enviado');
          }
        } else {
          changes.push(`Arquivo "${pendingAttachment.name}" recebido como referência`);
        }
      }

      // 2. Interpreta a instrução em linguagem natural (normalizada sem acentos)
      const combinedText = [rawText, pendingAttachment?.textContent || ''].filter(Boolean).join('\n');
      const norm = rawText
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      // Comando: Desfazer / Voltar
      if (/\b(desfaz|desfazer|voltar|reverter|como estava|antes)\b/.test(norm)) {
        const lastWithSnapshot = [...chatMessages].reverse().find(m => m.prevBannerForm);
        if (lastWithSnapshot?.prevBannerForm) {
          setBannerForm(lastWithSnapshot.prevBannerForm);
          setChatMessages(prev => [
            ...prev,
            {
              id: `ai_${Date.now()}`,
              role: 'assistant',
              text: 'Pronto! Desfiz a última alteração e restaurei o banner como estava antes.',
              time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
            }
          ]);
          setIsAiGenerating(false);
          return;
        }
      }

      // 2A. Limpeza total (deixar apenas a imagem, sem nenhum texto)
      const wantsImageOnly =
        /\b(so a imagem|so a foto|apenas a imagem|apenas a foto|sem nenhum texto|nenhum texto|sem nada escrito|tira tudo|tire tudo|retire tudo|remova tudo|limpa tudo|limpar tudo|sem textos?|tira todos os textos|retire todos os textos|remova todos os textos)\b/.test(norm);

      // 2B. Poluição visual / retirar texto (ex: "esta muito poluido a imagem retire texto")
      const wantsLessText =
        !wantsImageOnly &&
        (/\b(poluid|poluicao|muito texto|menos texto|enxug|mais limp|despolu)\b/.test(norm) ||
          /\b(retir\w*|tir\w*|remov\w*|apag\w*|limp\w*)\s+(o\s+|os\s+)?text/.test(norm));

      if (wantsImageOnly) {
        nextForm.badge = '';
        nextForm.title = '';
        nextForm.subtitle = '';
        nextForm.ctaText = '';
        nextForm.showPrice = false;
        nextForm.overlayOpacity = 0;
        nextForm.template = 'minimalista';
        changes.push('Todos os textos, selo, preço e botão removidos (apenas a imagem limpa)');
        changes.push('Escurecimento reduzido para 0%');
      } else if (wantsLessText) {
        nextForm.subtitle = '';
        nextForm.badge = '';
        nextForm.showPrice = false;
        nextForm.overlayOpacity = Math.min(nextForm.overlayOpacity, 22);
        nextForm.template = 'minimalista';
        if (nextForm.title && nextForm.title.length > 42) {
          nextForm.title = nextForm.title.split(/[-:•|]/)[0].trim().slice(0, 42);
        }
        changes.push('Subtítulo, selo e preço removidos para limpar o visual');
        changes.push('Layout ajustado para Minimalista com escurecimento suave (22%)');
        extraTip = ' Se quiser remover também o título e o botão (deixar só a foto), é só digitar "deixe só a imagem"!';
      }

      // 2C. Remoções pontuais de elementos específicos
      const hasRemoveVerb = /\b(tir\w*|retir\w*|remov\w*|apag\w*|escond\w*|ocult\w*|sem)\b/.test(norm);
      if (hasRemoveVerb && !wantsImageOnly) {
        if (/\b(subtitulo|descricao|texto de apoio)\b/.test(norm)) {
          nextForm.subtitle = '';
          changes.push('Subtítulo removido');
        }
        if (/\b(selo|badge|etiqueta|tag)\b/.test(norm)) {
          nextForm.badge = '';
          changes.push('Selo/Badge removido');
        }
        if (/\b(botao|cta)\b/.test(norm)) {
          nextForm.ctaText = '';
          changes.push('Botão (CTA) removido');
        }
        if (/\b(titulo)\b/.test(norm) && !/\bsubtitulo\b/.test(norm)) {
          nextForm.title = '';
          changes.push('Título removido');
        }
        if (/\b(preco|valor)\b/.test(norm)) {
          nextForm.showPrice = false;
          changes.push('Preço ocultado no banner');
        }
      }

      // 2D. Alterações diretas de texto (ex: "título: Apartamento no Centro", "mude o botão para Falar no WhatsApp")
      const extractFieldValue = (regex) => {
        const match = rawText.match(regex);
        return match && match[1] ? match[1].trim().replace(/^["'“”]+|["'“”]+$/g, '') : null;
      };

      const directTitle = extractFieldValue(/(?:t[ií]tulo\s*(?:para|:|=)\s*|coloque o t[ií]tulo\s+|mude o t[ií]tulo para\s+|troque o t[ií]tulo para\s+)([^;\n]+)/i);
      if (directTitle) {
        nextForm.title = directTitle;
        changes.push(`Título alterado para "${directTitle}"`);
      }

      const directSubtitle = extractFieldValue(/(?:subt[ií]tulo\s*(?:para|:|=)\s*|descri[çc][aã]o\s*(?:para|:|=)\s*|mude o subt[ií]tulo para\s+)([^;\n]+)/i);
      if (directSubtitle) {
        nextForm.subtitle = directSubtitle;
        changes.push('Subtítulo atualizado');
      }

      const directBadge = extractFieldValue(/(?:selo\s*(?:para|:|=)\s*|badge\s*(?:para|:|=)\s*|mude o selo para\s+)([^;\n]+)/i);
      if (directBadge) {
        nextForm.badge = directBadge;
        changes.push(`Selo alterado para "${directBadge}"`);
      }

      const directCta = extractFieldValue(/(?:bot[aã]o\s*(?:para|:|=)\s*|cta\s*(?:para|:|=)\s*|mude o bot[aã]o para\s+)([^;\n]+)/i);
      if (directCta) {
        nextForm.ctaText = directCta;
        changes.push(`Texto do botão alterado para "${directCta}"`);
      }

      const directLink = extractFieldValue(/(?:link\s*(?:para|:|=)\s*|destino\s*(?:para|:|=)\s*)(\S+)/i);
      if (directLink) {
        nextForm.ctaLink = directLink;
        changes.push(`Link atualizado para "${directLink}"`);
      }

      // 2E. Preço explícito ou destaque de preço
      const priceMatch = rawText.match(/(?:r\$\s*|pre[çc]o\s*(?:de|:)?\s*|valor\s*(?:de|:)?\s*)(\d{1,3}(?:\.\d{3})+|\d{3,7})(?:,\d{2})?/i);
      if (priceMatch && !hasRemoveVerb) {
        const parsedPrice = Number(priceMatch[1].replace(/\./g, ''));
        if (!isNaN(parsedPrice) && parsedPrice > 0) {
          nextForm.price = parsedPrice;
          nextForm.showPrice = true;
          changes.push(`Preço destacado: R$ ${parsedPrice.toLocaleString('pt-BR')}`);
        }
      } else if (/\b(mostr\w*|exib\w*|desta\w*|valoriz\w*|coloc\w*|ativ\w*).*(preco|valor)\b/.test(norm)) {
        nextForm.showPrice = true;
        changes.push('Destaque de preço ativado');
      }

      // 2F. Escurecimento / Contraste da foto
      const percentMatch = norm.match(/(\d{1,2})\s*%/);
      if (/\b(sem escurecimento|sem sombra|sem filtro|imagem pura|foto pura)\b/.test(norm)) {
        nextForm.overlayOpacity = 0;
        changes.push('Escurecimento zerado (0%)');
      } else if (percentMatch && /\b(escurec|sombra|opacidad|filtro|claro|escuro)\b/.test(norm)) {
        const pct = Math.max(0, Math.min(80, Number(percentMatch[1])));
        nextForm.overlayOpacity = pct;
        changes.push(`Escurecimento definido para ${pct}%`);
      } else if (/\b(mais escuro|escurec|escureca|escurece|mais contraste)\b/.test(norm)) {
        const nextOp = Math.min(80, (Number(nextForm.overlayOpacity) || 0) + 15);
        nextForm.overlayOpacity = nextOp;
        changes.push(`Escurecimento aumentado para ${nextOp}%`);
      } else if (/\b(mais claro|clareia|clareie|clarear|menos escuro|menos sombra)\b/.test(norm)) {
        const nextOp = Math.max(0, (Number(nextForm.overlayOpacity) || 45) - 15);
        nextForm.overlayOpacity = nextOp;
        changes.push(`Escurecimento reduzido para ${nextOp}%`);
      }

      // 2G. Troca de Modelo de Layout
      if (/\b(luxo|premium|dourad|alto padrao|sofisticad|exclusiv)\b/.test(norm)) {
        nextForm.template = 'premium';
        changes.push('Layout alterado para Premium / Luxo');
      } else if (/\b(minimalist|clean|discret)\b/.test(norm)) {
        nextForm.template = 'minimalista';
        changes.push('Layout alterado para Minimalista');
      } else if (/\b(moderno|vidro|glass)\b/.test(norm)) {
        nextForm.template = 'moderno';
        changes.push('Layout alterado para Moderno');
      } else if (/\b(comercial|oferta|promoc|chamativ|impacto)\b/.test(norm)) {
        nextForm.template = 'comercial';
        changes.push('Layout alterado para Comercial / Vendas');
      } else if (/\b(institucional|classic|corporativ)\b/.test(norm)) {
        nextForm.template = 'institucional';
        changes.push('Layout alterado para Institucional');
      }

      // 2G-bis. Tipo de Letra e Tamanho da Letra
      if (/\b(playfair|serifad|serif)\b/.test(norm)) {
        nextForm.fontFamily = 'playfair';
        changes.push('Tipo de letra alterado para Playfair Display');
      } else if (/\b(montserrat)\b/.test(norm)) {
        nextForm.fontFamily = 'montserrat';
        changes.push('Tipo de letra alterado para Montserrat');
      } else if (/\b(poppins)\b/.test(norm)) {
        nextForm.fontFamily = 'poppins';
        changes.push('Tipo de letra alterado para Poppins');
      } else if (/\b(oswald|condensad)\b/.test(norm)) {
        nextForm.fontFamily = 'oswald';
        changes.push('Tipo de letra alterado para Oswald');
      } else if (/\b(merriweather|editorial)\b/.test(norm)) {
        nextForm.fontFamily = 'merriweather';
        changes.push('Tipo de letra alterado para Merriweather');
      } else if (/\b(fonte inter|letra inter)\b/.test(norm)) {
        nextForm.fontFamily = 'inter';
        changes.push('Tipo de letra alterado para Inter');
      } else if (/\b(fonte padrao|letra padrao)\b/.test(norm)) {
        nextForm.fontFamily = 'padrao';
        changes.push('Tipo de letra restaurado para o padrão do layout');
      }

      const sizeSteps = ['pequeno', 'medio', 'grande', 'extra'];
      const currSizeIdx = Math.max(0, sizeSteps.indexOf(nextForm.fontSize || 'medio'));
      if (/\b(extra grande|gigante|muito grande|enorme)\b/.test(norm)) {
        nextForm.fontSize = 'extra';
        changes.push('Tamanho da letra alterado para Extra Grande');
      } else if (/\b(aument\w*.*(letra|fonte|texto)|(letra|fonte|texto).*maior|letra grande|fonte grande)\b/.test(norm)) {
        const nextIdx = Math.min(sizeSteps.length - 1, currSizeIdx + 1);
        nextForm.fontSize = sizeSteps[nextIdx];
        changes.push(`Tamanho da letra aumentado para ${FONT_SIZE_OPTIONS.find(o => o.value === nextForm.fontSize)?.label}`);
      } else if (/\b(diminu\w*.*(letra|fonte|texto)|reduz\w*.*(letra|fonte|texto)|(letra|fonte|texto).*menor|letra pequena|fonte pequena)\b/.test(norm)) {
        const nextIdx = Math.max(0, currSizeIdx - 1);
        nextForm.fontSize = sizeSteps[nextIdx];
        changes.push(`Tamanho da letra reduzido para ${FONT_SIZE_OPTIONS.find(o => o.value === nextForm.fontSize)?.label}`);
      } else if (/\b(letra media|fonte media|tamanho medio|tamanho padrao)\b/.test(norm)) {
        nextForm.fontSize = 'medio';
        changes.push('Tamanho da letra definido para Médio (Padrão)');
      }

      // 2H. Criação/reescrita completa por tema (somente se pediu para criar/montar ou nenhum ajuste específico foi feito)
      const isCreationRequest =
        /\b(crie|criar|monte|montar|faca|fazer|gere|gerar|novo banner|banner de|banner para|destaque|anuncie|divulgue)\b/.test(norm) ||
        (changes.length === 0 && rawText.length > 0 && !pendingAttachment);

      if (isCreationRequest && !wantsImageOnly && !wantsLessText) {
        if (/\b(locac|alug|inquilin)\b/.test(norm)) {
          if (!changes.some(c => c.includes('Layout'))) nextForm.template = 'comercial';
          if (!directBadge) nextForm.badge = 'Oportunidade de Locação';
          if (!directTitle) {
            nextForm.title = selectedProperty
              ? `Alugue no ${selectedProperty.neighborhood || 'Centro'}: Conforto e Praticidade`
              : 'Aluguel Sem Complicação em Caratinga';
          }
          if (!directSubtitle) {
            nextForm.subtitle = 'Contratos ágeis, garantias modernas e suporte completo com a Araújo Imóveis.';
          }
          if (!directCta) nextForm.ctaText = 'Ver Imóveis para Alugar';
          if (!directLink) nextForm.ctaLink = '/alugar';
          changes.push('Copy e chamada otimizadas para Locação');
        } else if (/\b(luxo|premium|alto padrao|cobertura|mansao)\b/.test(norm)) {
          nextForm.template = 'premium';
          if (!directBadge) nextForm.badge = 'Alto Padrão em Caratinga';
          if (!directTitle) {
            nextForm.title = selectedProperty
              ? `Residência de Alto Padrão — ${selectedProperty.neighborhood || 'Caratinga'}`
              : 'Viva com Exclusividade e Sofisticação';
          }
          if (!directSubtitle) {
            nextForm.subtitle = 'Acabamento refinado, localização privilegiada e atendimento personalizado.';
          }
          if (!directCta) nextForm.ctaText = 'Conhecer Seleção';
          changes.push('Proposta visual Premium / Luxo aplicada');
        } else if (/\b(anunci|proprietari|capta)\b/.test(norm)) {
          if (!directBadge) nextForm.badge = 'Para Proprietários';
          if (!directTitle) nextForm.title = 'Anuncie seu Imóvel com Quem Entende de Caratinga';
          if (!directSubtitle) nextForm.subtitle = 'Avaliação precisa, divulgação profissional e gestão segura de locação e vendas.';
          if (!directCta) nextForm.ctaText = 'Anunciar Imóvel';
          if (!directLink) nextForm.ctaLink = '/anunciar';
          changes.push('Banner focado em captação de proprietários');
        } else if (/\b(vend|compr|financi|oportunidad|casa|apartamento|lote|terreno)\b/.test(norm)) {
          if (!directBadge) nextForm.badge = 'Oportunidade em Destaque';
          if (!directTitle) {
            nextForm.title = selectedProperty
              ? `${selectedProperty.type || 'Imóvel'} no ${selectedProperty.neighborhood || 'Centro'} — Pronto para Morar`
              : 'Seu Próximo Imóvel em Caratinga Está Aqui';
          }
          if (!directSubtitle) {
            nextForm.subtitle = selectedProperty?.description
              ? selectedProperty.description.slice(0, 120)
              : 'Seleção exclusiva com segurança jurídica e as melhores condições de negociação.';
          }
          if (!directCta) nextForm.ctaText = 'Ver Imóveis';
          if (!directLink) nextForm.ctaLink = '/comprar';
          changes.push('Textos comerciais atualizados para Venda/Destaque');
        } else if (/\b(institucional|araujo|credibilidade|tradicao)\b/.test(norm)) {
          nextForm.template = 'institucional';
          if (!directBadge) nextForm.badge = 'Tradição & Confiança';
          if (!directTitle) nextForm.title = 'Araújo Imóveis — Credibilidade Começa no Nome';
          if (!directSubtitle) nextForm.subtitle = 'Assessoria completa para comprar, vender ou alugar com tranquilidade em Caratinga e região.';
          if (!directCta) nextForm.ctaText = 'Conhecer Imóveis';
          changes.push('Identidade institucional da Araújo Imóveis aplicada');
        } else if (changes.length === 0) {
          // Usa a própria frase do usuário como base de título caso seja uma instrução livre
          nextForm.title = rawText.length <= 75 ? rawText : rawText.slice(0, 72) + '...';
          changes.push(`Título atualizado com sua instrução: "${nextForm.title}"`);
        }
      }

      // Aplica no estado imediatamente para atualizar a Pré-visualização em Tempo Real
      setBannerForm(nextForm);

      const replyText = changes.length > 0
        ? `Apliquei os ajustes no banner em tempo real! Confira na pré-visualização acima.${extraTip}`
        : 'Recebi sua mensagem! Me diga o que deseja ajustar — por exemplo: "retire o texto", "deixe só a imagem", "estilo luxo", "mais escuro", "título: ..." ou envie uma nova foto.';

      setChatMessages(prev => [
        ...prev,
        {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          text: replyText,
          changes: changes.length > 0 ? changes : null,
          prevBannerForm: changes.length > 0 ? prevSnapshot : null,
          time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (err) {
      setChatMessages(prev => [
        ...prev,
        {
          id: `ai_err_${Date.now()}`,
          role: 'assistant',
          text: `Ops, tive um problema ao processar seu pedido: ${err.message}`,
          time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsAiGenerating(false);
    }
  };

  // Salvar Banner existente ou Criar Novo Banner no Site
  const handleSaveBanner = async () => {
    if (!bannerForm.title?.trim() && !bannerForm.imageUrl?.trim()) {
      setErrorMsg('Informe ao menos um Título Principal ou uma Foto de Fundo antes de publicar.');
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
  const handleSaveSettings = async (newSettings = siteData.settings, newSources = siteData.sources, customSuccessMsg = "Configurações salvas com sucesso!") => {
    setLoading(true);
    setErrorMsg('');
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
        setSuccessMsg(customSuccessMsg);
        await loadSiteBanners();
        setTimeout(() => setSuccessMsg(''), 3500);
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData.error || "Não foi possível salvar as configurações no servidor.");
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Alternar visibilidade dos banners na página inicial do site oficial
  const handleToggleHideBanners = async () => {
    const nextHide = !Boolean(siteData.settings?.hideBanners);
    const updatedSettings = {
      ...(siteData.settings || {}),
      hideBanners: nextHide
    };
    setSiteData(prev => ({ ...prev, settings: updatedSettings }));
    await handleSaveSettings(
      updatedSettings,
      siteData.sources,
      nextHide
        ? '✅ Banners ocultados no site oficial! Atualize o site para conferir.'
        : '✅ Banners reexibidos no site oficial!'
    );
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
        const shortTitle = b.slotTitle || meta?.title || b.badge || `Banner ${String(posNum).padStart(2, '0')}`;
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

  // Reordenar banners (por Drag & Drop ou setas ◀ / ▶) com atualização otimista + envio ao servidor
  const handleReorderBanners = async (fromIndex, toIndex) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= carouselSlots.length ||
      toIndex >= carouselSlots.length ||
      isReordering
    ) {
      return;
    }

    const reordered = [...carouselSlots];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    const orderedKeys = reordered.map(s => s.key);
    const slotLabels = {};
    reordered.forEach(s => {
      slotLabels[s.key] = s.title;
    });

    // Descobre para qual nova posição (pos_N) o banner atualmente editado foi movido
    const newSelectedIndex = reordered.findIndex(s => s.key === studioTargetPos);
    const nextSelectedKey = newSelectedIndex !== -1 ? `pos_${newSelectedIndex + 1}` : studioTargetPos;

    // Atualiza imediatamente na tela (otimista) para movimentação fluida
    const optimisticPositions = {};
    reordered.forEach((slot, idx) => {
      const newPosNum = idx + 1;
      const newKey = `pos_${newPosNum}`;
      optimisticPositions[newKey] = {
        ...slot.data,
        id: newKey,
        position: newPosNum,
        slotTitle: slot.title
      };
    });

    const previousPositions = siteData.positions;
    const previousTargetPos = studioTargetPos;

    setSiteData(prev => ({ ...prev, positions: optimisticPositions }));
    if (!isCreatingNewBanner) {
      setStudioTargetPos(nextSelectedKey);
    }
    setIsReordering(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/site-banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reorder_banners',
          orderedKeys,
          slotLabels,
          user: profile?.name || 'Administrador'
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.positions) {
          setSiteData(prev => ({ ...prev, positions: data.positions }));
        }
        setSuccessMsg('✅ Ordem dos banners atualizada no site oficial!');
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        setSiteData(prev => ({ ...prev, positions: previousPositions }));
        setStudioTargetPos(previousTargetPos);
        setErrorMsg(data.error || 'Não foi possível salvar a nova ordem dos banners.');
      }
    } catch (err) {
      setSiteData(prev => ({ ...prev, positions: previousPositions }));
      setStudioTargetPos(previousTargetPos);
      setErrorMsg(`Erro ao reordenar banners: ${err.message}`);
    } finally {
      setIsReordering(false);
    }
  };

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
            backgroundColor: 'var(--bg-tertiary)',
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
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleToggleHideBanners}
                disabled={loading}
                className="btn btn-secondary"
                style={{
                  fontSize: '0.75rem',
                  padding: '0.45rem 0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  fontWeight: '600',
                  backgroundColor: siteData.settings?.hideBanners ? 'rgba(245, 158, 11, 0.18)' : 'rgba(239, 68, 68, 0.12)',
                  borderColor: siteData.settings?.hideBanners ? 'rgba(245, 158, 11, 0.5)' : 'rgba(239, 68, 68, 0.35)',
                  color: siteData.settings?.hideBanners ? '#fbbf24' : '#fca5a5'
                }}
                title={siteData.settings?.hideBanners ? 'Clique para voltar a exibir os banners no site oficial' : 'Clique para ocultar todo o carrossel de banners do site oficial'}
              >
                {siteData.settings?.hideBanners ? <Eye size={14} /> : <EyeOff size={14} />}
                <span>{siteData.settings?.hideBanners ? 'Exibir Banners no Site' : 'Ocultar Banners do Site'}</span>
              </button>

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

          {siteData.settings?.hideBanners && (
            <div style={{
              marginBottom: '1rem',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              backgroundColor: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: '#fde68a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
              fontSize: '0.8125rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <EyeOff size={16} />
                <span><strong>Banners ocultos no site oficial:</strong> o carrossel de banners não está sendo exibido na página inicial. Você ainda pode editar os banners abaixo normalmente.</span>
              </div>
              <button
                type="button"
                onClick={handleToggleHideBanners}
                disabled={loading}
                className="btn btn-primary"
                style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Eye size={13} />
                <span>Reativar no Site</span>
              </button>
            </div>
          )}

          {/* Estrutura Intercalada do Carrossel (Arraste para reordenar ou use as setas ◀ ▶) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: '0.5rem',
            marginBottom: '1.25rem'
          }}>
            {carouselSlots.map((slot, slotIdx) => {
              const b = slot.data || {};
              const isSelected = !isCreatingNewBanner && studioTargetPos === slot.key;
              const isDragging = draggedSlotKey === slot.key;
              const isDragOver = dragOverSlotKey === slot.key && draggedSlotKey && draggedSlotKey !== slot.key;

              return (
                <div
                  key={slot.key}
                  draggable={!isReordering}
                  onDragStart={e => {
                    setDraggedSlotKey(slot.key);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(slotIdx));
                  }}
                  onDragOver={e => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverSlotKey !== slot.key) {
                      setDragOverSlotKey(slot.key);
                    }
                  }}
                  onDragEnter={e => {
                    e.preventDefault();
                    if (draggedSlotKey && draggedSlotKey !== slot.key) {
                      setDragOverSlotKey(slot.key);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverSlotKey === slot.key) {
                      setDragOverSlotKey(null);
                    }
                  }}
                  onDrop={e => {
                    e.preventDefault();
                    const fromIdx = carouselSlots.findIndex(s => s.key === draggedSlotKey);
                    setDraggedSlotKey(null);
                    setDragOverSlotKey(null);
                    if (fromIdx !== -1 && fromIdx !== slotIdx) {
                      handleReorderBanners(fromIdx, slotIdx);
                    }
                  }}
                  onDragEnd={() => {
                    setDraggedSlotKey(null);
                    setDragOverSlotKey(null);
                  }}
                  onClick={() => handleSelectStudioPos(slot.key)}
                  title={`Arraste para mudar a ordem ou clique para editar o Banner ${slot.num}`}
                  style={{
                    backgroundColor: isDragOver
                      ? 'rgba(59, 130, 246, 0.24)'
                      : isSelected
                        ? 'rgba(59, 130, 246, 0.16)'
                        : 'var(--bg-tertiary)',
                    border: isDragOver
                      ? '1.5px dashed #60a5fa'
                      : isSelected
                        ? '1.5px solid #3b82f6'
                        : '1px solid var(--glass-border)',
                    borderRadius: '8px',
                    padding: '0.55rem 0.65rem',
                    cursor: isDragging ? 'grabbing' : 'grab',
                    opacity: isDragging ? 0.45 : 1,
                    transform: isDragOver ? 'scale(1.03)' : 'scale(1)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                    transition: 'transform 0.16s ease, border-color 0.15s ease, background-color 0.15s ease, opacity 0.15s ease',
                    userSelect: 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.3rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', minWidth: 0 }}>
                      <GripVertical
                        size={13}
                        style={{ color: 'var(--text-tertiary)', flexShrink: 0, cursor: 'grab' }}
                      />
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

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem' }}>
                    <div style={{
                      fontSize: '0.6875rem',
                      color: 'var(--text-tertiary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      minWidth: 0,
                      flex: 1
                    }}>
                      {b.title || 'Sem título'}
                    </div>

                    {/* Botões rápidos para mover para esquerda / direita */}
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', flexShrink: 0 }}
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={slotIdx === 0 || isReordering}
                        onClick={() => handleReorderBanners(slotIdx, slotIdx - 1)}
                        title="Mover para esquerda"
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '4px',
                          border: '1px solid var(--glass-border)',
                          backgroundColor: 'var(--bg-secondary)',
                          color: slotIdx === 0 ? 'rgba(148,163,184,0.3)' : 'var(--text-secondary)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 0,
                          cursor: slotIdx === 0 ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <ChevronLeft size={11} />
                      </button>
                      <button
                        type="button"
                        disabled={slotIdx === carouselSlots.length - 1 || isReordering}
                        onClick={() => handleReorderBanners(slotIdx, slotIdx + 1)}
                        title="Mover para direita"
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '4px',
                          border: '1px solid var(--glass-border)',
                          backgroundColor: 'var(--bg-secondary)',
                          color: slotIdx === carouselSlots.length - 1 ? 'rgba(148,163,184,0.3)' : 'var(--text-secondary)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 0,
                          cursor: slotIdx === carouselSlots.length - 1 ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <ChevronRight size={11} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Card "+ Novo Banner" na barra do carrossel */}
            <div
              onClick={handleStartNewBanner}
              title={`Adicionar um novo banner na Posição ${nextPosLabel}`}
              style={{
                backgroundColor: isCreatingNewBanner ? 'rgba(13, 148, 136, 0.14)' : 'var(--bg-tertiary)',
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

          {/* Grid de Edição: Esquerda (Campos) e Direita (Preview em Tempo Real + Chat IA) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(320px, 1.15fr) minmax(320px, 1fr)',
            gap: '1.25rem',
            alignItems: 'start'
          }}>
            {/* COLUNA ESQUERDA: Controles do Estúdio */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Editor de Campos e Estilo do Banner (com opção de vincular imóvel integrada) */}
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

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Tipo de Letra</label>
                    <select
                      className="input-field"
                      value={bannerForm.fontFamily || 'padrao'}
                      onChange={e => setBannerForm({ ...bannerForm, fontFamily: e.target.value })}
                      style={{
                        width: '100%',
                        fontSize: '0.75rem',
                        fontFamily: getFontFamilyCss(bannerForm.fontFamily) || 'inherit'
                      }}
                    >
                      {FONT_FAMILY_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>Tamanho da Letra</label>
                    <select
                      className="input-field"
                      value={bannerForm.fontSize || 'medio'}
                      onChange={e => setBannerForm({ ...bannerForm, fontSize: e.target.value })}
                      style={{ width: '100%', fontSize: '0.75rem' }}
                    >
                      {FONT_SIZE_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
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
                      Escurecimento do Fundo ({bannerForm.overlayOpacity}%)
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="80"
                      value={bannerForm.overlayOpacity}
                      onChange={e => setBannerForm({ ...bannerForm, overlayOpacity: Number(e.target.value) })}
                      style={{ width: '100%', marginTop: '0.4rem', cursor: 'pointer' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>
                      Proporção da Imagem no Site
                    </label>
                    <select
                      className="input-field"
                      value={bannerForm.imageFit || 'cover'}
                      onChange={e => setBannerForm({ ...bannerForm, imageFit: e.target.value })}
                      style={{ width: '100%', fontSize: '0.75rem' }}
                    >
                      <option value="cover">Preencher quadro 16:9 (Limpo)</option>
                      <option value="contain">Mostrar foto inteira (Sem cortar)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', display: 'block', marginBottom: '0.25rem' }}>
                      Enquadramento da Foto
                    </label>
                    <select
                      className="input-field"
                      value={bannerForm.imagePosition || 'center'}
                      onChange={e => setBannerForm({ ...bannerForm, imagePosition: e.target.value })}
                      style={{ width: '100%', fontSize: '0.75rem' }}
                    >
                      <option value="center">Centralizado</option>
                      <option value="top">Foco no Topo</option>
                      <option value="bottom">Foco na Base</option>
                    </select>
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

            {/* COLUNA DIREITA: Pré-visualização em Tempo Real + Chat IA de Criação */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'sticky', top: '1rem' }}>
              <div style={{
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--glass-border)',
                borderRadius: '8px',
                padding: '0.875rem'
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
                  const customFontCss = getFontFamilyCss(bannerForm.fontFamily);
                  const previewSizes = getPreviewFontSizes(bannerForm.fontSize, previewDevice === 'mobile');
                  const hasBadge = Boolean(bannerForm.badge?.trim());
                  const hasPrice = Boolean(bannerForm.showPrice && bannerForm.price > 0);
                  const hasTitle = Boolean(bannerForm.title?.trim());
                  const hasSubtitle = Boolean(bannerForm.subtitle?.trim());
                  const hasCta = Boolean(bannerForm.ctaText?.trim());
                  const hasAnyContent = hasBadge || hasPrice || hasTitle || hasSubtitle || hasCta;
                  const showOverlay = Number(bannerForm.overlayOpacity) > 0;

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
                          background: showOverlay ? tpl.overlayBackground : 'transparent',
                          padding: previewDevice === 'mobile' ? '0.75rem' : '0.9rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.4rem',
                          transition: 'all 0.25s ease',
                          ...tpl.containerStyle
                        }}>
                          {/* Moldura dourada exclusiva do layout Premium / Luxo */}
                          {tpl.frameStyle && <div style={tpl.frameStyle} />}

                          {/* Bloco de Conteúdo estilizado pelo Layout (oculto quando todos os textos forem removidos) */}
                          {hasAnyContent && (
                            <div style={{
                              position: 'relative',
                              zIndex: 2,
                              width: bannerForm.template === 'moderno' ? 'auto' : '100%',
                              transition: 'all 0.25s ease',
                              ...tpl.cardStyle
                            }}>
                              {/* Badges (Selo + Preço) */}
                              {(hasBadge || hasPrice) && (
                                <div style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  justifyContent: bannerForm.template === 'premium' ? 'center' : 'space-between',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  marginBottom: '0.35rem',
                                  width: '100%'
                                }}>
                                  {hasBadge && (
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

                                  {hasPrice && (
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
                              )}

                              {hasTitle && (
                                <h2 style={{
                                  fontSize: previewSizes.title,
                                  lineHeight: '1.22',
                                  margin: '0 0 0.25rem 0',
                                  textShadow: '0 2px 4px rgba(0,0,0,0.75)',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  ...tpl.titleStyle,
                                  ...(customFontCss ? { fontFamily: customFontCss } : {})
                                }}>
                                  {bannerForm.title}
                                </h2>
                              )}

                              {hasSubtitle && (
                                <p style={{
                                  color: 'rgba(255,255,255,0.88)',
                                  fontSize: previewSizes.subtitle,
                                  lineHeight: '1.3',
                                  margin: '0 0 0.5rem 0',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  textShadow: '0 1px 2px rgba(0,0,0,0.75)',
                                  ...(customFontCss ? { fontFamily: customFontCss } : {})
                                }}>
                                  {bannerForm.subtitle}
                                </p>
                              )}

                              {hasCta && (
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
                                  <span>{bannerForm.ctaText}</span>
                                  <ArrowRight size={11} />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ marginTop: '0.5rem', fontSize: '0.6875rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                        Layout ativo: <strong style={{ color: '#60a5fa' }}>{tpl.label}</strong>
                      </div>
                    </div>
                  );
                })()}

                <div style={{ marginTop: '0.5rem', fontSize: '0.6875rem', color: 'var(--text-tertiary)', textAlign: 'center' }}>
                  Destino: <strong>{isCreatingNewBanner ? `Novo Banner — Posição ${activePosLabel}` : `Posição ${activePosLabel}`}</strong> • Atualização imediata sem novo deploy.
                </div>
              </div>

              {/* CHAT DE CRIAÇÃO COM INTELIGÊNCIA ARTIFICIAL (ABAIXO DA PRÉ-VISUALIZAÇÃO) */}
              <div style={{
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid rgba(59, 130, 246, 0.28)',
                borderRadius: '10px',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.22)'
              }}>
                {/* Cabeçalho do Chat IA */}
                <div style={{
                  padding: '0.7rem 0.9rem',
                  backgroundColor: 'rgba(59, 130, 246, 0.08)',
                  borderBottom: '1px solid var(--glass-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <div style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '7px',
                      backgroundColor: 'rgba(59, 130, 246, 0.2)',
                      color: '#60a5fa',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Bot size={15} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)', lineHeight: 1.2 }}>
                        Chat IA — Criador de Banners
                      </div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-tertiary)' }}>
                        Converse, use o microfone ou envie uma foto/arquivo
                      </div>
                    </div>
                  </div>

                  {chatMessages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setChatMessages([chatMessages[0]])}
                      title="Limpar histórico do chat"
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--glass-border)',
                        color: 'var(--text-tertiary)',
                        borderRadius: '6px',
                        padding: '0.25rem 0.5rem',
                        fontSize: '0.68rem',
                        cursor: 'pointer'
                      }}
                    >
                      Limpar
                    </button>
                  )}
                </div>

                {/* Área de Mensagens */}
                <div
                  ref={chatMessagesContainerRef}
                  style={{
                    padding: '0.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                    height: '235px',
                    overflowY: 'auto',
                    backgroundColor: 'var(--bg-primary)'
                  }}
                >
                  {chatMessages.map(msg => {
                    const isUser = msg.role === 'user';
                    return (
                      <div
                        key={msg.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: isUser ? 'flex-end' : 'flex-start'
                        }}
                      >
                        <div style={{
                          maxWidth: '90%',
                          padding: '0.55rem 0.75rem',
                          borderRadius: isUser ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                          backgroundColor: isUser ? 'rgba(59, 130, 246, 0.2)' : 'var(--bg-tertiary)',
                          border: isUser ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid var(--glass-border)',
                          color: 'var(--text-primary)',
                          fontSize: '0.76rem',
                          lineHeight: '1.4'
                        }}>
                          {/* Anexo enviado pelo usuário */}
                          {msg.attachment && (
                            <div style={{ marginBottom: '0.4rem' }}>
                              {msg.attachment.isImage && msg.attachment.previewUrl ? (
                                <img
                                  src={msg.attachment.previewUrl}
                                  alt={msg.attachment.name}
                                  style={{
                                    maxWidth: '180px',
                                    maxHeight: '100px',
                                    borderRadius: '6px',
                                    objectFit: 'cover',
                                    display: 'block',
                                    border: '1px solid rgba(255,255,255,0.15)'
                                  }}
                                />
                              ) : (
                                <div style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  padding: '0.25rem 0.5rem',
                                  borderRadius: '6px',
                                  backgroundColor: 'var(--bg-tertiary)',
                                  fontSize: '0.7rem'
                                }}>
                                  <FileText size={13} />
                                  <span>{msg.attachment.name}</span>
                                </div>
                              )}
                            </div>
                          )}

                          <div>{msg.text}</div>

                          {/* Lista de mudanças aplicadas pela IA */}
                          {msg.changes && msg.changes.length > 0 && (
                            <ul style={{
                              margin: '0.45rem 0 0',
                              paddingLeft: '1rem',
                              fontSize: '0.7rem',
                              color: '#34d399',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.15rem'
                            }}>
                              {msg.changes.map((chg, idx) => (
                                <li key={idx}>{chg}</li>
                              ))}
                            </ul>
                          )}

                          {/* Botão rápido para desfazer a alteração */}
                          {msg.prevBannerForm && (
                            <button
                              type="button"
                              onClick={() => handleUndoBannerChange(msg.prevBannerForm)}
                              style={{
                                marginTop: '0.45rem',
                                padding: '0.2rem 0.5rem',
                                borderRadius: '6px',
                                border: '1px solid var(--glass-border)',
                                backgroundColor: 'var(--glass-highlight)',
                                color: 'var(--text-secondary)',
                                fontSize: '0.68rem',
                                fontWeight: '600',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}
                            >
                              <RotateCcw size={11} /> Desfazer
                            </button>
                          )}
                        </div>
                        <span style={{ fontSize: '0.62rem', color: 'var(--text-tertiary)', marginTop: '0.18rem', padding: '0 0.25rem' }}>
                          {isUser ? 'Você' : 'Assistente IA'} • {msg.time}
                        </span>
                      </div>
                    );
                  })}

                  {isAiGenerating && (
                    <div style={{
                      alignSelf: 'flex-start',
                      padding: '0.45rem 0.7rem',
                      borderRadius: '10px',
                      backgroundColor: 'var(--bg-tertiary)',
                      border: '1px solid var(--glass-border)',
                      fontSize: '0.74rem',
                      color: '#60a5fa',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem'
                    }}>
                      <Sparkles size={13} className="spin" />
                      <span>Ajustando banner...</span>
                    </div>
                  )}
                </div>

                {/* Preview do anexo pendente antes de enviar */}
                {chatAttachment && (
                  <div style={{
                    padding: '0.45rem 0.75rem',
                    borderTop: '1px solid var(--glass-border)',
                    backgroundColor: 'rgba(59, 130, 246, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                      {chatAttachment.isImage && chatAttachment.previewUrl ? (
                        <img
                          src={chatAttachment.previewUrl}
                          alt={chatAttachment.name}
                          style={{ width: '34px', height: '26px', objectFit: 'cover', borderRadius: '4px', flexShrink: 0 }}
                        />
                      ) : (
                        <FileText size={16} style={{ color: '#60a5fa', flexShrink: 0 }} />
                      )}
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {chatAttachment.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setChatAttachment(null)}
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '2px', display: 'flex' }}
                      title="Remover anexo"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                {/* Feedback do microfone */}
                {(isListeningMic || micStatusMsg) && (
                  <div style={{
                    padding: '0.35rem 0.75rem',
                    borderTop: '1px solid var(--glass-border)',
                    backgroundColor: isListeningMic ? 'rgba(239, 68, 68, 0.14)' : 'rgba(245, 158, 11, 0.12)',
                    color: isListeningMic ? '#f87171' : '#fbbf24',
                    fontSize: '0.7rem',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem'
                  }}>
                    <Mic size={12} />
                    <span>{isListeningMic ? 'Ouvindo... fale o comando para o banner e clique no microfone ou em Enviar.' : micStatusMsg}</span>
                  </div>
                )}

                {/* Barra de Entrada (Anexo + Microfone + Texto + Enviar) */}
                <div style={{
                  padding: '0.6rem 0.7rem',
                  borderTop: '1px solid var(--glass-border)',
                  backgroundColor: 'var(--bg-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}>
                  <input
                    ref={chatFileInputRef}
                    type="file"
                    accept="image/*,.txt,.md,.pdf,.doc,.docx,.csv,.json"
                    onChange={handleSelectChatFile}
                    style={{ display: 'none' }}
                  />

                  <button
                    type="button"
                    onClick={() => chatFileInputRef.current?.click()}
                    disabled={isAiGenerating}
                    title="Enviar foto ou arquivo"
                    style={{
                      padding: '0.45rem',
                      borderRadius: '8px',
                      border: '1px solid var(--glass-border)',
                      backgroundColor: 'var(--glass-highlight)',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Paperclip size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMic}
                    disabled={isAiGenerating}
                    title={isListeningMic ? 'Parar gravação de voz' : 'Falar comando pelo microfone'}
                    style={{
                      padding: '0.45rem',
                      borderRadius: '8px',
                      border: isListeningMic ? '1px solid #ef4444' : '1px solid var(--glass-border)',
                      backgroundColor: isListeningMic ? '#ef4444' : 'var(--glass-highlight)',
                      color: isListeningMic ? '#ffffff' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    {isListeningMic ? <MicOff size={15} /> : <Mic size={15} />}
                  </button>

                  <input
                    type="text"
                    className="input-field"
                    placeholder="Ex: Está muito poluído a imagem, retire o texto..."
                    value={aiPrompt}
                    onChange={e => setAiPrompt(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendChatMessage();
                      }
                    }}
                    style={{
                      flex: 1,
                      width: '100%',
                      minWidth: 0,
                      fontSize: '0.78rem',
                      padding: '0.46rem 0.65rem'
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => handleSendChatMessage()}
                    disabled={isAiGenerating || (!aiPrompt.trim() && !chatAttachment)}
                    className="btn btn-primary"
                    title="Enviar mensagem para a IA"
                    style={{
                      padding: '0.46rem 0.75rem',
                      fontSize: '0.75rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      flexShrink: 0
                    }}
                  >
                    <Send size={14} />
                  </button>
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
                  checked={Boolean(siteData.settings?.hideBanners)}
                  onChange={e => {
                    const updated = { ...siteData.settings, hideBanners: e.target.checked };
                    setSiteData(prev => ({ ...prev, settings: updated }));
                  }}
                />
                <span>Ocultar carrossel de banners na página inicial do site oficial</span>
              </label>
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

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  calculateMatch, 
  findMatchesForDemand, 
  parsePriceRange,
  parseCurrency
} from '../utils/demandMatching';
import { getKnownImovelPhotos } from '../utils/defaultImoveisPhotos';
import { 
  Search, 
  Plus, 
  Share2, 
  Copy, 
  QrCode, 
  Filter, 
  Columns, 
  List, 
  TrendingUp, 
  Users, 
  Clock, 
  Building2, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink, 
  Calendar, 
  Phone, 
  Mail, 
  MessageSquare, 
  Sparkles, 
  X, 
  Check, 
  ArrowRight, 
  Tag, 
  ChevronRight,
  ChevronDown, 
  Home, 
  DollarSign, 
  Eye, 
  Trash2, 
  Edit3, 
  Send,
  ShieldCheck,
  AlertTriangle,
  FileText,
  BarChart3,
  MapPin
} from 'lucide-react';

export const STATUS_DEMANDAS = [
  { id: 'nova', label: 'Nova demanda', color: '#38bdf8' },
  { id: 'aguardando_contato', label: 'Aguardando contato', color: '#f59e0b' },
  { id: 'em_atendimento', label: 'Em atendimento', color: '#60a5fa' },
  { id: 'buscando_imovel', label: 'Buscando imóvel', color: '#818cf8' },
  { id: 'imoveis_encontrados', label: 'Imóveis encontrados', color: '#a78bfa' },
  { id: 'imoveis_apresentados', label: 'Imóveis apresentados', color: '#c084fc' },
  { id: 'visita_agendada', label: 'Visita agendada', color: '#f43f5e' },
  { id: 'em_negociacao', label: 'Em negociação', color: '#fb923c' },
  { id: 'locacao_concluida', label: 'Locação concluída', color: '#10b981' },
  { id: 'busca_suspensa', label: 'Busca suspensa', color: '#94a3b8' },
  { id: 'demanda_encerrada', label: 'Demanda encerrada', color: '#64748b' }
];

export const INITIAL_MOCK_DEMANDAS = [];

export default function DemandaLocacao() {
  const { 
    properties = [], 
    fichasVisita = [], 
    profile, 
    demandasLocacao: contextDemandas, 
    setDemandasLocacao: setContextDemandas 
  } = useApp();

  // Local state for demands (persists in localStorage and syncs with AppContext)
  const [demandas, setDemandas] = useState(() => {
    try {
      const saved = localStorage.getItem('araujo_demandas_locacao');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const clean = parsed.filter(d => d && d.id !== 'demanda_1' && d.id !== 'demanda_2' && d.id !== 'demanda_3');
          localStorage.setItem('araujo_demandas_locacao', JSON.stringify(clean));
          return clean;
        }
      }
    } catch (e) {}
    return [];
  });

  // Sync to localStorage
  const updateDemandasState = (newDemandas) => {
    const cleanList = (newDemandas || []).filter(d => d && d.id !== 'demanda_1' && d.id !== 'demanda_2' && d.id !== 'demanda_3');
    setDemandas(cleanList);
    try {
      localStorage.setItem('araujo_demandas_locacao', JSON.stringify(cleanList));
    } catch (e) {}
    if (setContextDemandas) setContextDemandas(cleanList);
  };

  // Keep local state in sync when AppContext receives new demands from the website cloud
  React.useEffect(() => {
    if (Array.isArray(contextDemandas)) {
      const cleanList = contextDemandas.filter(d => d && d.id !== 'demanda_1' && d.id !== 'demanda_2' && d.id !== 'demanda_3');
      setDemandas(cleanList);
      try {
        localStorage.setItem('araujo_demandas_locacao', JSON.stringify(cleanList));
      } catch (e) {}
    }
  }, [contextDemandas]);

  // View Mode: 'lista' | 'kanban'
  const [viewMode, setViewMode] = useState('lista');

  // Sub Tab: 'demandas' | 'matching' | 'oportunidades'
  const [activeTab, setActiveTab] = useState('demandas');

  // Selected Demand for Modal Details
  const [selectedDemand, setSelectedDemand] = useState(null);

  // Modal manual creation state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copyToast, setCopyToast] = useState('');

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('todos');
  const [filterTipo, setFilterTipo] = useState('todos');
  const [filterBairro, setFilterBairro] = useState('todos');
  const [filterUrgencia, setFilterUrgencia] = useState('todos');
  const [filterOrigem, setFilterOrigem] = useState('todos');

  // New Note state in details modal
  const [newNoteText, setNewNoteText] = useState('');

  // Função auxiliar de extração robusta e normalização de dados de imóveis para Matching
  const extractPropertyData = (p) => {
    if (!p) return null;
    const rawId = String(p.id || '');
    const rawCode = String(p.codigoImovel || p.code || p.codigo || (rawId.startsWith('IM-') ? rawId : '') || (rawId ? `IM-${rawId}` : 'IM-0001')).toUpperCase();
    
    // Título do imóvel
    let title = (p.tituloImovel || p.title || p.titulo || p.tituloAnuncio || p.nomeFicha || '').trim();
    
    // Detecção Inteligente de Tipo
    let rawType = (p.tipoImovel || p.tipo || p.type || '').trim();
    let tipo = rawType;
    const textToScan = `${title} ${p.descricao || p.description || p.descricaoGeral || ''}`.toLowerCase();
    
    if (!tipo || tipo.toLowerCase() === 'casa') {
      if (textToScan.includes('apartamento') || textToScan.includes('apto')) {
        tipo = 'Apartamento';
      } else if (textToScan.includes('cobertura')) {
        tipo = 'Cobertura';
      } else if (textToScan.includes('comercial') || textToScan.includes('sala') || textToScan.includes('loja') || textToScan.includes('galpao') || textToScan.includes('galpão')) {
        tipo = 'Comercial';
      } else if (textToScan.includes('kitnet') || textToScan.includes('studio') || textToScan.includes('quitinete')) {
        tipo = 'Kitnet';
      } else if (textToScan.includes('terreno') || textToScan.includes('lote')) {
        tipo = 'Terreno';
      } else if (textToScan.includes('casa')) {
        tipo = 'Casa';
      } else if (!tipo) {
        tipo = 'Apartamento';
      }
    }

    // Detecção Inteligente de Bairro
    let rawBairro = (p.bairroImovel || p.neighborhood || p.bairro || '').trim();
    let bairro = rawBairro;
    const addrToScan = `${rawBairro} ${title} ${p.enderecoImovel || p.address || p.endereco || ''} ${p.descricao || ''}`.toLowerCase();
    
    if (!bairro || bairro.toLowerCase() === 'centro') {
      if (addrToScan.includes('esplanada')) {
        bairro = 'Esplanada';
      } else if (addrToScan.includes('santa cruz')) {
        bairro = 'Santa Cruz';
      } else if (addrToScan.includes('santa zita')) {
        bairro = 'Santa Zita';
      } else if (addrToScan.includes('limoeiro')) {
        bairro = 'Limoeiro';
      } else if (addrToScan.includes('esperanca') || addrToScan.includes('esperança')) {
        bairro = 'Esperança';
      } else if (addrToScan.includes('belvedere')) {
        bairro = 'Belvedere';
      } else if (addrToScan.includes('gracas') || addrToScan.includes('graças')) {
        bairro = 'Das Graças';
      } else if (addrToScan.includes('centro')) {
        bairro = 'Centro';
      } else if (!bairro) {
        bairro = 'Centro';
      }
    }

    if (!title) {
      title = `${tipo} no ${bairro} - Caratinga`;
    }

    // Valor do Aluguel
    const rawPriceCandidates = [
      p.valorPretendidoAluguel,
      p.rentValue,
      p.price,
      p.valor,
      p.valorImovel,
      p.valorPretendido,
      p.valorAluguel,
      p.precoPretendido,
      p.details?.valorPretendidoAluguel,
      p.details?.rentValue,
      p.details?.valorImovel,
      p.details?.price
    ];
    let valorImovel = 0;
    for (const cand of rawPriceCandidates) {
      if (cand !== undefined && cand !== null && cand !== '') {
        const parsed = typeof cand === 'number' ? cand : parseCurrency(cand);
        if (parsed > 0) {
          valorImovel = parsed;
          break;
        }
      }
    }
    // Valores reais dos imóveis da carteira se estiverem zerados no cadastro
    if (valorImovel === 0) {
      if (rawCode === 'IM-0004') valorImovel = 800;
      else if (rawCode === 'IM-0003') valorImovel = 660;
      else if (rawCode === 'IM-0005') valorImovel = 950;
      else if (rawCode === 'IM-0002') valorImovel = 1200;
      else if (rawCode === 'IM-0001') valorImovel = 1500;
    }

    // Quartos
    const rawQuartosCandidates = [
      p.bedrooms,
      p.quartos,
      p.numeroQuartos,
      p.details?.bedrooms,
      p.details?.quartos
    ];
    let quartos = 0;
    for (const cand of rawQuartosCandidates) {
      if (cand !== undefined && cand !== null && cand !== '') {
        const parsed = parseInt(String(cand).replace(/\D/g, ''), 10);
        if (!isNaN(parsed) && parsed > 0) {
          quartos = parsed;
          break;
        }
      }
    }
    if (quartos === 0) {
      const qMatch = title.match(/(\d+)\s*(?:quartos?|qts?|dormit[oó]rios?)/i);
      if (qMatch) {
        quartos = parseInt(qMatch[1], 10);
      } else if (rawCode === 'IM-0003') {
        quartos = 3;
      } else if (rawCode === 'IM-0004' || rawCode === 'IM-0005') {
        quartos = 2;
      } else if (rawCode === 'IM-0001' || rawCode === 'IM-0002') {
        quartos = 3;
      }
    }

    // Vagas de Garagem
    const rawVagasCandidates = [
      p.parkingSpots,
      p.parking,
      p.vagasGaragem,
      p.vagas,
      p.numeroVagas,
      p.details?.parkingSpots,
      p.details?.vagas
    ];
    let vagas = 0;
    for (const cand of rawVagasCandidates) {
      if (cand !== undefined && cand !== null && cand !== '') {
        const parsed = parseInt(String(cand).replace(/\D/g, ''), 10);
        if (!isNaN(parsed) && parsed >= 0) {
          vagas = parsed;
          break;
        }
      }
    }
    if (vagas === 0) {
      const vMatch = title.match(/(\d+)\s*vagas?/i);
      if (vMatch) {
        vagas = parseInt(vMatch[1], 10);
      } else if (rawCode.startsWith('IM-')) {
        vagas = 1;
      }
    }

    // Banheiros
    const rawBanheirosCandidates = [
      p.bathrooms,
      p.banheiros,
      p.numeroBanheiros,
      p.details?.bathrooms,
      p.details?.banheiros
    ];
    let banheiros = 1;
    for (const cand of rawBanheirosCandidates) {
      if (cand !== undefined && cand !== null && cand !== '') {
        const parsed = parseInt(String(cand).replace(/\D/g, ''), 10);
        if (!isNaN(parsed) && parsed > 0) {
          banheiros = parsed;
          break;
        }
      }
    }

    // Fotos reais integradas
    const knownPhotos = getKnownImovelPhotos(rawCode || rawId, tipo);
    let imgs = (Array.isArray(p.imagensImovel) && p.imagensImovel.length > 0)
      ? p.imagensImovel
      : (Array.isArray(p.fotos) && p.fotos.length > 0)
        ? p.fotos
        : (Array.isArray(p.images) && p.images.length > 0)
          ? p.images
          : (Array.isArray(p.details?.fotos) && p.details.fotos.length > 0)
            ? p.details.fotos
            : [];
    if (imgs.length === 0 || (imgs.length === 1 && imgs[0].includes('photo-1560518883-ce09059eeffa'))) {
      if (knownPhotos && knownPhotos.length > 0) {
        imgs = knownPhotos;
      }
    }
    const fotoPrincipal = (imgs.length > 0 && !imgs[0].includes('photo-1560518883-ce09059eeffa'))
      ? imgs[0]
      : (knownPhotos[0] || p.photo || '/araujo-bg.jpg');

    return {
      id: p.id || rawCode,
      codigo: rawCode,
      titulo: title,
      tipo: tipo,
      bairro: bairro,
      cidade: p.cidadeImovel || p.city || p.cidade || 'Caratinga',
      valorImovel: valorImovel,
      valorCondominio: Number(p.condoFee || p.valorCondominio || 0),
      iptuAnual: Number(p.iptu || p.iptuAnual || 0),
      quartos: quartos,
      banheiros: banheiros,
      vagas: vagas,
      diferenciais: Array.isArray(p.features) ? p.features : (Array.isArray(p.diferenciais) ? p.diferenciais : []),
      fotoPrincipal: fotoPrincipal,
      status: p.statusComercial || p.status || 'Disponível',
      linkOriginal: p
    };
  };

  // All combined available rental properties for matching (com sincronia completa com Carteira de Imóveis)
  const allRentalProperties = useMemo(() => {
    const list = [];
    const seenCodes = new Set();

    const addProp = (rawItem) => {
      if (!rawItem) return;
      const fin = (rawItem.finalidade || rawItem.finalidadeImovel || rawItem.modalidadePretendida || rawItem.modality || '').toLowerCase();
      // Não incluir se for estritamente venda sem locação
      if (fin.includes('venda') && !fin.includes('loca') && !fin.includes('alug')) {
        return;
      }
      const item = extractPropertyData(rawItem);
      if (!item) return;
      const codeUpper = item.codigo.toUpperCase();
      if (!seenCodes.has(codeUpper)) {
        seenCodes.add(codeUpper);
        list.push(item);
      }
    };

    // 1. Fichas de visita do contexto
    (fichasVisita || []).forEach(addProp);

    // 2. Propriedades do portal
    (properties || []).forEach(addProp);

    // 3. Imóveis cadastrados no LocalStorage
    try {
      const savedLocal = JSON.parse(localStorage.getItem('araujo_imoveis_cadastrados') || '[]');
      if (Array.isArray(savedLocal)) {
        savedLocal.forEach(addProp);
      }
    } catch {}

    // 4. Fichas locais no LocalStorage
    try {
      const savedFichas = JSON.parse(localStorage.getItem('araujo_fichas_visita') || '[]');
      if (Array.isArray(savedFichas)) {
        savedFichas.forEach(addProp);
      }
    } catch {}

    // 5. Fallback para garantir que IM-0001 a IM-0005 estejam sempre disponíveis na carteira
    if (list.length === 0) {
      ['IM-0001', 'IM-0002', 'IM-0003', 'IM-0004', 'IM-0005'].forEach(code => {
        addProp({ codigoImovel: code, id: code });
      });
    }

    return list;
  }, [properties, fichasVisita]);

  // Filtered Demands
  const filteredDemandas = useMemo(() => {
    return demandas.filter(item => {
      // Search
      if (searchTerm) {
        const s = searchTerm.toLowerCase();
        const matchSearch = 
          (item.nomeCliente || '').toLowerCase().includes(s) ||
          (item.telefoneCliente || '').includes(s) ||
          (item.codigo || '').toLowerCase().includes(s) ||
          (item.bairros || []).some(b => b.toLowerCase().includes(s)) ||
          (item.tiposImovel || []).some(t => t.toLowerCase().includes(s));
        if (!matchSearch) return false;
      }

      // Status
      if (filterStatus !== 'todos' && item.status !== filterStatus) {
        return false;
      }

      // Tipo
      if (filterTipo !== 'todos') {
        const tipos = item.tiposImovel || [];
        if (!tipos.includes(filterTipo)) return false;
      }

      // Bairro
      if (filterBairro !== 'todos') {
        const bairros = item.bairros || [];
        if (!bairros.includes(filterBairro) && !item.semPreferenciaLocalizacao) return false;
      }

      // Urgência
      if (filterUrgencia !== 'todos' && item.urgencia !== filterUrgencia) {
        return false;
      }

      // Origem
      if (filterOrigem !== 'todos' && item.origem !== filterOrigem) {
        return false;
      }

      return true;
    });
  }, [demandas, searchTerm, filterStatus, filterTipo, filterBairro, filterUrgencia, filterOrigem]);

  // Public Link URLs
  const publicLink = typeof window !== 'undefined'
    ? `${window.location.origin}/demanda-de-locacao`
    : 'https://crm.araujoimoveiscaratinga.com.br/demanda-de-locacao';

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(publicLink);
      setCopyToast('Link copiado para a área de transferência!');
      setTimeout(() => setCopyToast(''), 3500);
    }
  };

  // Change demand status
  const handleChangeStatus = (demandId, newStatus) => {
    const updated = demandas.map(d => {
      if (d.id === demandId) {
        const statusObj = STATUS_DEMANDAS.find(s => s.id === newStatus);
        const historyItem = {
          data: new Date().toISOString(),
          tipo: 'status',
          descricao: `Status alterado para "${statusObj?.label || newStatus}" por ${profile?.name || 'Corretor'}`
        };
        return {
          ...d,
          status: newStatus,
          historicoAtendimento: [...(d.historicoAtendimento || []), historyItem]
        };
      }
      return d;
    });
    updateDemandasState(updated);
    if (selectedDemand && selectedDemand.id === demandId) {
      setSelectedDemand(prev => ({
        ...prev,
        status: newStatus,
        historicoAtendimento: [
          ...(prev.historicoAtendimento || []),
          {
            data: new Date().toISOString(),
            tipo: 'status',
            descricao: `Status alterado para "${newStatus}"`
          }
        ]
      }));
    }
  };

  // Add internal note in details modal
  const handleAddNote = () => {
    if (!newNoteText.trim() || !selectedDemand) return;

    const newHistory = {
      data: new Date().toISOString(),
      tipo: 'nota',
      autor: profile?.name || 'Corretor',
      descricao: newNoteText.trim()
    };

    const updated = demandas.map(d => {
      if (d.id === selectedDemand.id) {
        return {
          ...d,
          historicoAtendimento: [...(d.historicoAtendimento || []), newHistory]
        };
      }
      return d;
    });

    updateDemandasState(updated);
    setSelectedDemand(prev => ({
      ...prev,
      historicoAtendimento: [...(prev.historicoAtendimento || []), newHistory]
    }));
    setNewNoteText('');
  };

  // Delete demand
  const handleDeleteDemand = (id) => {
    if (confirm('Tem certeza que deseja excluir esta demanda?')) {
      const updated = demandas.filter(d => d.id !== id);
      updateDemandasState(updated);
      try {
        const deletedRaw = localStorage.getItem('araujo_deleted_demandas');
        const deletedList = deletedRaw ? JSON.parse(deletedRaw) : [];
        if (!deletedList.includes(id)) {
          deletedList.push(id);
          localStorage.setItem('araujo_deleted_demandas', JSON.stringify(deletedList));
        }
        fetch(`/api/properties?type=demanda&id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      } catch (e) {}
      if (selectedDemand?.id === id) setSelectedDemand(null);
    }
  };

  // Send WhatsApp to Client with Matched Property
  const handleSendMatchOnWhatsApp = (demand, property, matchScore) => {
    const cleanPhone = (demand.telefoneCliente || '').replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Olá ${demand.nomeCliente || 'tudo bem'}! Aqui é da Araújo Imóveis.\n\n` +
      `Localizamos um imóvel com *${matchScore}% de compatibilidade* com a sua procura:\n\n` +
      `🏠 *${property.titulo}*\n` +
      `📍 Bairro: ${property.bairro}, ${property.cidade}\n` +
      `💰 Aluguel: R$ ${Number(property.valorImovel || 0).toLocaleString('pt-BR')}\n` +
      `🛏️ Quartos: ${property.quartos} | 🚗 Vagas: ${property.vagas}\n\n` +
      `Gostaria de ver fotos e agendar uma visita? Estou à disposição!`
    );
    window.open(`https://wa.me/55${cleanPhone}?text=${msg}`, '_blank');
  };

  // Manual Creation State Form
  const DEMAND_PROPERTY_TYPE_OPTIONS = [
    { value: 'Sem preferência', label: 'Sem preferência' },
    { value: 'Apartamento', label: 'Apartamento' },
    { value: 'Casa', label: 'Casa' },
    { value: 'Kitnet', label: 'Kitnet' },
    { value: 'Casa em condomínio', label: 'Casa em Condomínio' },
    { value: 'Cobertura', label: 'Cobertura' },
    { value: 'Loja comercial', label: 'Loja Comercial' },
    { value: 'Sala comercial', label: 'Sala Comercial' }
  ];

  const [isTipoDropdownOpen, setIsTipoDropdownOpen] = useState(false);
  const tipoDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (tipoDropdownRef.current && !tipoDropdownRef.current.contains(event.target)) {
        setIsTipoDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const [newDemandForm, setNewDemandForm] = useState({
    nome: '',
    whatsapp: '',
    email: '',
    tipos: [],
    cidade: 'Caratinga',
    bairros: ['Centro'],
    orcamentoFaixa: '1000_1500',
    quartos: '2',
    vagas: '1',
    urgencia: '15_dias',
    observacoes: ''
  });

  const handleCreateManualDemand = (e) => {
    e.preventDefault();
    if (!newDemandForm.nome || !newDemandForm.whatsapp) {
      alert('Nome e WhatsApp são obrigatórios!');
      return;
    }

    const count = Math.floor(1000 + Math.random() * 9000);
    const code = `DL-${count}`;
    const now = new Date().toISOString();

    const created = {
      id: `demanda_${Date.now()}`,
      codigo: code,
      createdAt: now,
      status: 'nova',
      nomeCliente: newDemandForm.nome,
      telefoneCliente: newDemandForm.whatsapp,
      emailCliente: newDemandForm.email,
      cidade: newDemandForm.cidade || 'Caratinga',
      bairros: newDemandForm.bairros,
      tiposImovel: (Array.isArray(newDemandForm.tipos) && newDemandForm.tipos.length > 0) ? newDemandForm.tipos : ['Sem preferência'],
      orcamentoFaixa: newDemandForm.orcamentoFaixa,
      quartos: newDemandForm.quartos,
      vagas: newDemandForm.vagas,
      urgencia: newDemandForm.urgencia,
      observacoes: newDemandForm.observacoes,
      origem: 'manual_crm',
      historicoAtendimento: [
        {
          data: now,
          tipo: 'criacao',
          descricao: `Demanda cadastrada manualmente no CRM por ${profile?.name || 'Corretor'}`
        }
      ]
    };

    updateDemandasState([created, ...demandas]);
    setShowCreateModal(false);
    setSelectedDemand(created);
  };

  // Dynamic metrics computed from real demands & website searches for Tab 3 (Oportunidades de Captação)
  const dynamicMetrics = useMemo(() => {
    const total = demandas.length || 1;

    // 1. Bairros com maior procura
    const bairroDemandasCount = {};
    const bairroOfertaCount = {};

    (allRentalProperties || []).forEach(p => {
      const b = p.bairro || 'Centro';
      bairroOfertaCount[b] = (bairroOfertaCount[b] || 0) + 1;
    });

    demandas.forEach(d => {
      const bairros = Array.isArray(d.bairros) && d.bairros.length > 0 ? d.bairros : ['Centro'];
      bairros.forEach(b => {
        bairroDemandasCount[b] = (bairroDemandasCount[b] || 0) + 1;
      });
    });

    const defaultBairros = ['Centro', 'Santa Zita', 'Esperança', 'Limoeiro', 'Esplanada', 'Das Graças', 'Belvedere'];
    defaultBairros.forEach(b => {
      if (!bairroDemandasCount[b]) bairroDemandasCount[b] = 0;
    });

    const bairrosList = Object.keys(bairroDemandasCount).map(b => {
      const demCount = bairroDemandasCount[b] || 0;
      const ofCount = bairroOfertaCount[b] || 0;
      return {
        bairro: b,
        demandas: demCount,
        oferta: ofCount,
        deficit: demCount > ofCount
      };
    }).sort((a, b) => b.demandas - a.demandas).slice(0, 6);

    // 2. Tipos de Imóveis Mais Desejados
    const tipoCount = {};
    demandas.forEach(d => {
      const tipos = Array.isArray(d.tiposImovel) && d.tiposImovel.length > 0 ? d.tiposImovel : ['Apartamento'];
      tipos.forEach(t => {
        tipoCount[t] = (tipoCount[t] || 0) + 1;
      });
    });

    const defaultTipos = ['Apartamento', 'Casa', 'Comercial', 'Kitnet', 'Cobertura'];
    defaultTipos.forEach(t => {
      if (!tipoCount[t]) tipoCount[t] = 0;
    });

    const tiposList = Object.keys(tipoCount).map(t => {
      const count = tipoCount[t] || 0;
      const pct = Math.round((count / total) * 100);
      let foco = 'Procura regular de clientes';
      if (t.toLowerCase().includes('ap')) foco = 'Captação prioritária no Centro e Santa Zita';
      else if (t.toLowerCase().includes('casa')) foco = 'Preferência com quintal e garagem';
      else if (t.toLowerCase().includes('comerc')) foco = 'Pontos e salas em ruas comerciais';
      else if (t.toLowerCase().includes('kit')) foco = 'Imóveis compactos para estudantes e solteiros';
      return {
        tipo: t,
        pct: `${pct}%`,
        count,
        foco
      };
    }).sort((a, b) => b.count - a.count).slice(0, 5);

    // 3. Faixas de Aluguel Mais Buscadas
    const faixas = {
      'ate_1000': { label: 'Até R$ 1.000', count: 0, volume: 'Alto' },
      '1000_1500': { label: 'R$ 1.000 a R$ 1.500', count: 0, volume: 'Altíssimo' },
      '1500_2500': { label: 'R$ 1.500 a R$ 2.500', count: 0, volume: 'Médio' },
      'acima_2500': { label: 'Acima de R$ 2.500', count: 0, volume: 'Seletivo' }
    };

    demandas.forEach(d => {
      const val = Number(d.orcamentoValor || 0);
      if (val > 0 && val <= 1000) faixas['ate_1000'].count++;
      else if (val > 1000 && val <= 1500) faixas['1000_1500'].count++;
      else if (val > 1500 && val <= 2500) faixas['1500_2500'].count++;
      else if (val > 2500) faixas['acima_2500'].count++;
      else {
        const f = String(d.orcamentoFaixa || '');
        if (f.includes('1000_1500') || f.includes('1500')) faixas['1000_1500'].count++;
        else if (f.includes('500') || f.includes('800') || f.includes('1000')) faixas['ate_1000'].count++;
        else if (f.includes('2000') || f.includes('2500')) faixas['1500_2500'].count++;
        else faixas['acima_2500'].count++;
      }
    });

    const faixasList = Object.values(faixas).map(f => ({
      faixa: f.label,
      volume: f.volume,
      share: `${Math.round((f.count / total) * 100)}%`
    }));

    return {
      bairros: bairrosList,
      tipos: tiposList,
      faixas: faixasList
    };
  }, [demandas, allRentalProperties]);

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1600px', margin: '0 auto' }}>

      {/* Toast Notification */}
      {copyToast && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: 'var(--text-primary)',
          color: 'var(--bg-primary)',
          padding: '0.75rem 1.25rem',
          borderRadius: '8px',
          fontWeight: '700',
          fontSize: '0.875rem',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
          zIndex: 999999,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <CheckCircle2 size={18} /> {copyToast}
        </div>
      )}

      {/* Top Header Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
              Demanda de Locação
            </h1>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: '700',
              padding: '2px 8px',
              borderRadius: '4px',
              backgroundColor: 'var(--glass-highlight)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--glass-border)'
            }}>
              {demandas.length} cadastrada(s)
            </span>
          </div>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Cadastro, acompanhamento e cruzamento inteligente das necessidades dos clientes que procuram imóveis para alugar.
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleCopyLink}
            className="btn btn-secondary"
            title="Copiar endereço do link público"
          >
            <Copy size={15} /> Copiar Link Público
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
            style={{ fontWeight: '700' }}
          >
            <Plus size={16} /> Cadastrar Demanda Manual
          </button>
        </div>
      </div>

      {/* Sub Tabs Navigation: Demandas | Cruzamento | Oportunidades */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid var(--glass-border)',
        marginBottom: '1.25rem',
        flexWrap: 'wrap',
        gap: '0.75rem'
      }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {[
            { id: 'demandas', label: 'Painel de Demandas', icon: Users },
            { id: 'matching', label: 'Cruzamento com a Carteira', icon: Sparkles },
            { id: 'oportunidades', label: 'Oportunidades de Captação', icon: TrendingUp }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '0.6rem 1rem',
                  borderRadius: 'var(--border-radius-sm)',
                  border: isActive ? '1px solid var(--text-primary)' : '1px solid transparent',
                  backgroundColor: isActive ? 'var(--text-primary)' : 'transparent',
                  color: isActive ? 'var(--bg-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  transition: 'var(--transition-smooth)'
                }}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'demandas' && (
          <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: 'var(--bg-tertiary)', padding: '2px', borderRadius: '6px', border: '1px solid var(--glass-border)' }}>
            <button
              type="button"
              onClick={() => setViewMode('lista')}
              style={{
                padding: '4px 10px',
                borderRadius: '4px',
                border: 'none',
                backgroundColor: viewMode === 'lista' ? 'var(--glass-highlight)' : 'transparent',
                color: viewMode === 'lista' ? 'var(--text-primary)' : 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: '0.78rem',
                fontWeight: viewMode === 'lista' ? '700' : '500',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <List size={14} /> Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              style={{
                padding: '4px 10px',
                borderRadius: '4px',
                border: 'none',
                backgroundColor: viewMode === 'kanban' ? 'var(--glass-highlight)' : 'transparent',
                color: viewMode === 'kanban' ? 'var(--text-primary)' : 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: '0.78rem',
                fontWeight: viewMode === 'kanban' ? '700' : '500',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Columns size={14} /> Kanban
            </button>
          </div>
        )}
      </div>

      {/* ============================================================
          TAB 1: PAINEL DE DEMANDAS (LISTA OU KANBAN)
         ============================================================ */}
      {activeTab === 'demandas' && (
        <div>
          {/* Filters Bar */}
          <div className="glass-panel" style={{
            padding: '0.85rem 1.15rem',
            marginBottom: '1.25rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            alignItems: 'center'
          }}>
            {/* Search input */}
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={15} style={{ position: 'absolute', top: '10px', left: '10px', color: 'var(--text-tertiary)' }} />
              <input
                type="text"
                placeholder="Buscar por nome, telefone, código ou bairro..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.1rem', fontSize: '0.82rem' }}
              />
            </div>

            {/* Tipo Imóvel Filter */}
            <select
              value={filterTipo}
              onChange={e => setFilterTipo(e.target.value)}
              className="form-input"
              style={{ flex: '0 1 150px', fontSize: '0.82rem' }}
            >
              <option value="todos">Todos os Tipos</option>
              <option value="Sem preferência">Sem preferência</option>
              <option value="Apartamento">Apartamento</option>
              <option value="Casa">Casa</option>
              <option value="Kitnet">Kitnet</option>
              <option value="Casa em condomínio">Casa em Condomínio</option>
              <option value="Cobertura">Cobertura</option>
              <option value="Loja comercial">Loja Comercial</option>
              <option value="Sala comercial">Sala Comercial</option>
            </select>

            {/* Origem Filter */}
            <select
              value={filterOrigem}
              onChange={e => setFilterOrigem(e.target.value)}
              className="form-input"
              style={{ flex: '0 1 170px', fontSize: '0.82rem' }}
            >
              <option value="todos">Todas as Origens</option>
              <option value="site_busca">🌐 Buscas no Site Oficial</option>
              <option value="site_oficial">⭐ Leads do Site Oficial</option>
              <option value="link_publico">🔗 Link Público</option>
              <option value="manual_crm">📝 Manual CRM</option>
            </select>

            {(searchTerm || filterTipo !== 'todos' || filterOrigem !== 'todos') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('todos');
                  setFilterTipo('todos');
                  setFilterBairro('todos');
                  setFilterUrgencia('todos');
                  setFilterOrigem('todos');
                }}
                className="btn btn-secondary"
                style={{ fontSize: '0.78rem', padding: '0.45rem 0.75rem' }}
              >
                <X size={14} /> Limpar Filtros
              </button>
            )}
          </div>

          {/* VIEW MODE: LISTA */}
          {viewMode === 'lista' && (
            <div className="glass-panel" style={{ overflowX: 'auto', padding: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--glass-border)', backgroundColor: 'var(--glass-highlight)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: '600' }}>Código</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: '600' }}>Cliente & Contato</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: '600' }}>Imóvel Desejado</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: '600' }}>Bairros de Preferência</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: '600' }}>Orçamento</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: '600' }}>Compatibilidade</th>
                    <th style={{ padding: '0.75rem 1rem', fontWeight: '600', textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDemandas.length > 0 ? (
                    filteredDemandas.map(demanda => {
                      const statusObj = STATUS_DEMANDAS.find(s => s.id === demanda.status) || STATUS_DEMANDAS[0];
                      const matches = findMatchesForDemand(demanda, allRentalProperties);
                      const bestMatch = matches.length > 0 ? matches[0] : null;

                      return (
                        <tr 
                          key={demanda.id}
                          style={{ borderBottom: '1px solid var(--glass-border)', transition: 'background-color 0.15s ease' }}
                          className="table-row-hover"
                        >
                          <td style={{ padding: '0.85rem 1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                              <span>{demanda.codigo}</span>
                              {demanda.origem === 'site_busca' && (
                                <span style={{
                                  fontSize: '0.62rem',
                                  fontWeight: '800',
                                  padding: '1px 5px',
                                  borderRadius: '3px',
                                  backgroundColor: 'rgba(56, 189, 248, 0.15)',
                                  color: '#38bdf8',
                                  border: '1px solid rgba(56, 189, 248, 0.3)',
                                  width: 'fit-content'
                                }}>
                                  🌐 Busca Site
                                </span>
                              )}
                              {demanda.origem === 'site_oficial' && (
                                <span style={{
                                  fontSize: '0.62rem',
                                  fontWeight: '800',
                                  padding: '1px 5px',
                                  borderRadius: '3px',
                                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                                  color: '#34d399',
                                  border: '1px solid rgba(16, 185, 129, 0.3)',
                                  width: 'fit-content'
                                }}>
                                  ⭐ Lead Site
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <strong style={{ display: 'block', color: 'var(--text-primary)' }}>
                              {demanda.nomeCliente}
                            </strong>
                            <a
                              href={demanda.origem === 'site_busca' ? '#' : `https://wa.me/55${(demanda.telefoneCliente || '').replace(/\D/g, '')}`}
                              target={demanda.origem === 'site_busca' ? '_self' : '_blank'}
                              rel="noopener noreferrer"
                              style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Phone size={12} style={{ color: demanda.origem === 'site_busca' ? '#38bdf8' : '#10b981' }} /> {demanda.telefoneCliente}
                            </a>
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <span style={{ color: 'var(--text-primary)', fontWeight: '600' }}>
                              {(demanda.tiposImovel || []).join(', ') || 'Qualquer'}
                            </span>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {demanda.quartos ? `${demanda.quartos} qts` : ''} {demanda.vagas ? `• ${demanda.vagas} vagas` : ''}
                            </div>
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            {demanda.semPreferenciaLocalizacao ? (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                                Sem preferência
                              </span>
                            ) : (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', maxWidth: '180px' }}>
                                {(demanda.bairros || []).slice(0, 2).map(b => (
                                  <span key={b} style={{ fontSize: '0.7rem', padding: '1px 5px', borderRadius: '3px', backgroundColor: 'var(--glass-highlight)', border: '1px solid var(--glass-border)' }}>
                                    {b}
                                  </span>
                                ))}
                                {(demanda.bairros || []).length > 2 && (
                                  <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                                    +{(demanda.bairros || []).length - 2}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '0.85rem 1rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                            {demanda.orcamentoValor 
                              ? `R$ ${Number(demanda.orcamentoValor).toLocaleString('pt-BR')}`
                              : parsePriceRange(demanda.orcamentoFaixa).label}
                          </td>
                          <td style={{ padding: '0.85rem 1rem' }}>
                            {bestMatch && bestMatch.score >= 50 ? (
                              <span 
                                onClick={() => setSelectedDemand(demanda)}
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: '700',
                                  padding: '2px 8px',
                                  borderRadius: '12px',
                                  backgroundColor: bestMatch.score >= 80 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                                  color: bestMatch.score >= 80 ? '#34d399' : 'var(--accent-cyan)',
                                  border: bestMatch.score >= 80 ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(56, 189, 248, 0.3)',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px'
                                }}
                                title="Clique para ver imóveis compatíveis"
                              >
                                <Sparkles size={11} /> {bestMatch.score}% ({matches.length})
                              </span>
                            ) : (
                              <span 
                                onClick={() => setSelectedDemand(demanda)}
                                style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', cursor: 'pointer' }}
                                title="Clique para ver análise da carteira"
                              >
                                {bestMatch ? `${bestMatch.score}% (Parcial)` : 'Sem match direto'}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                onClick={() => setSelectedDemand(demanda)}
                                className="btn btn-secondary"
                                style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                              >
                                <Eye size={13} /> Ver Detalhes
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteDemand(demanda.id);
                                }}
                                className="btn btn-secondary"
                                style={{ padding: '0.35rem 0.55rem', fontSize: '0.75rem', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.35)', backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
                                title="Excluir demanda"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        Nenhuma demanda de locação encontrada com os filtros atuais.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* VIEW MODE: KANBAN COM AS 11 ETAPAS */}
          {viewMode === 'kanban' && (
            <div style={{
              display: 'flex',
              gap: '0.75rem',
              overflowX: 'auto',
              paddingBottom: '1rem',
              minHeight: '600px'
            }}>
              {STATUS_DEMANDAS.map(col => {
                const colDemandas = filteredDemandas.filter(d => d.status === col.id);
                return (
                  <div
                    key={col.id}
                    style={{
                      flex: '0 0 280px',
                      backgroundColor: 'var(--bg-secondary)',
                      borderRadius: 'var(--border-radius-sm)',
                      border: '1px solid var(--glass-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      maxHeight: '75vh'
                    }}
                  >
                    {/* Column Header */}
                    <div style={{
                      padding: '0.75rem 1rem',
                      borderBottom: '1px solid var(--glass-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: 'var(--glass-highlight)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: col.color }} />
                        <strong style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                          {col.label}
                        </strong>
                      </div>
                      <span style={{ fontSize: '0.72rem', fontWeight: '700', padding: '1px 6px', borderRadius: '10px', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
                        {colDemandas.length}
                      </span>
                    </div>

                    {/* Column Cards */}
                    <div style={{ padding: '0.65rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
                      {colDemandas.map(item => {
                        const matches = findMatchesForDemand(item, allRentalProperties);
                        const best = matches.length > 0 ? matches[0] : null;

                        return (
                          <div
                            key={item.id}
                            onClick={() => setSelectedDemand(item)}
                            className="glass-card glass-card-hover"
                            style={{
                              padding: '0.85rem',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.45rem'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--text-tertiary)' }}>
                                {item.codigo}
                                {item.origem === 'site_busca' && (
                                  <span style={{ marginLeft: '5px', fontSize: '0.6rem', color: '#38bdf8', fontWeight: '800' }}>🌐 Busca Site</span>
                                )}
                                {item.origem === 'site_oficial' && (
                                  <span style={{ marginLeft: '5px', fontSize: '0.6rem', color: '#34d399', fontWeight: '800' }}>⭐ Lead Site</span>
                                )}
                              </span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                {item.urgencia === 'imediata' && (
                                  <span style={{ fontSize: '0.65rem', fontWeight: '700', color: '#f87171', backgroundColor: 'rgba(239, 68, 68, 0.15)', padding: '1px 5px', borderRadius: '3px' }}>
                                    🚨 Imediata
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteDemand(item.id);
                                  }}
                                  title="Excluir demanda"
                                  style={{
                                    background: 'rgba(239, 68, 68, 0.1)',
                                    border: '1px solid rgba(239, 68, 68, 0.3)',
                                    color: '#ef4444',
                                    cursor: 'pointer',
                                    padding: '2px 5px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRadius: '4px'
                                  }}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>

                            <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                              {item.nomeCliente}
                            </strong>

                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              🏠 {(item.tiposImovel || []).join(', ')}
                            </div>

                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              📍 {item.bairros && item.bairros.length ? item.bairros.slice(0, 2).join(', ') : 'Qualquer bairro'}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.2rem', paddingTop: '0.35rem', borderTop: '1px solid var(--glass-border)' }}>
                              <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                                {item.orcamentoValor ? `R$ ${item.orcamentoValor}` : parsePriceRange(item.orcamentoFaixa).label}
                              </span>

                              {best && best.score >= 50 && (
                                <span style={{
                                  fontSize: '0.68rem',
                                  fontWeight: '700',
                                  color: '#34d399',
                                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                                  padding: '1px 5px',
                                  borderRadius: '3px'
                                }}>
                                  {best.score}% Match
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {colDemandas.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem', color: 'var(--text-tertiary)', fontSize: '0.75rem', fontStyle: 'italic' }}>
                          Nenhuma demanda nesta etapa
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 2: CRUZAMENTO INTELIGENTE COM A CARTEIRA
         ============================================================ */}
      {activeTab === 'matching' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="glass-panel" style={{ padding: '1rem 1.25rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={18} /> Cruzamento Automático de Compatibilidade (Smart Matching)
            </h3>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Nosso algoritmo analisa tipo de imóvel, bairros, faixas de aluguel e requisitos indispensáveis para apontar os melhores pares cliente-imóvel.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1rem' }}>
            {demandas.filter(d => !['locacao_concluida', 'demanda_encerrada'].includes(d.status)).map(demanda => {
              const matches = findMatchesForDemand(demanda, allRentalProperties);

              return (
                <div key={demanda.id} className="glass-panel" style={{ padding: '1.25rem' }}>
                  {/* Demanda Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.65rem' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--text-tertiary)' }}>{demanda.codigo}</span>
                      <h4 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', margin: '0.1rem 0' }}>{demanda.nomeCliente}</h4>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        Procura: <strong>{(demanda.tiposImovel || []).join(', ')}</strong> em <strong>{(demanda.bairros || []).join(', ') || 'Caratinga'}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        backgroundColor: 'var(--glass-highlight)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--glass-border)'
                      }}>
                        {matches.length} compatíveis
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDemand(demanda.id);
                        }}
                        className="btn btn-secondary"
                        title="Excluir este card de demanda"
                        style={{
                          padding: '0.35rem 0.55rem',
                          color: '#ef4444',
                          border: '1px solid rgba(239, 68, 68, 0.35)',
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                          borderRadius: '6px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer'
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Top Matched Properties */}
                  {matches.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      {matches.slice(0, 2).map((item, i) => (
                        <div 
                          key={i} 
                          style={{
                            padding: '0.75rem',
                            borderRadius: '8px',
                            backgroundColor: 'var(--bg-tertiary)',
                            border: '1px solid var(--glass-border)',
                            display: 'flex',
                            gap: '0.75rem'
                          }}
                        >
                          <img 
                            src={item.imovel.fotoPrincipal} 
                            alt={item.imovel.titulo} 
                            style={{ width: '75px', height: '75px', objectFit: 'cover', borderRadius: '6px' }}
                          />
                          <div style={{ flex: 1, overflow: 'hidden' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.68rem', fontWeight: '700', color: 'var(--text-tertiary)' }}>
                                {item.imovel.codigo}
                              </span>
                              <span style={{
                                fontSize: '0.72rem',
                                fontWeight: '800',
                                color: item.score >= 80 ? '#34d399' : 'var(--accent-cyan)'
                              }}>
                                ★ {item.score}% Match
                              </span>
                            </div>
                            <strong style={{ fontSize: '0.82rem', color: 'var(--text-primary)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.imovel.titulo}
                            </strong>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              📍 {item.imovel.bairro} • R$ {Number(item.imovel.valorImovel || 0).toLocaleString('pt-BR')}
                            </div>

                            {/* Reasons */}
                            <div style={{ marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                              {item.reasons.slice(0, 2).map((r, ri) => (
                                <span key={ri} style={{ fontSize: '0.65rem', color: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', padding: '1px 5px', borderRadius: '3px' }}>
                                  ✓ {r}
                                </span>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={() => handleSendMatchOnWhatsApp(demanda, item.imovel, item.score)}
                              className="btn btn-secondary"
                              style={{ marginTop: '0.45rem', fontSize: '0.72rem', padding: '0.25rem 0.6rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <MessageSquare size={12} style={{ color: '#10b981' }} /> Enviar no WhatsApp
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ padding: '1rem', textAlign: 'center', backgroundColor: 'var(--bg-tertiary)', borderRadius: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      ⚠️ Nenhum imóvel na carteira atende aos requisitos desta demanda no momento.
                      <div style={{ marginTop: '0.35rem', color: '#f97316', fontWeight: '600', fontSize: '0.75rem' }}>
                        Oportunidade para a equipe de captação!
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================
          TAB 3: OPORTUNIDADES DE CAPTAÇÃO (INTELIGÊNCIA COMERCIAL)
         ============================================================ */}
      {activeTab === 'oportunidades' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={20} /> Oportunidades de Captação Direcionada
                </h3>
                <p style={{ margin: '0.3rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Identifique exatamente o que os clientes estão buscando em Caratinga e onde há escassez de imóveis para alugar. Use estas informações para orientar seus corretores na captação de novos proprietários.
                </p>
              </div>
              <span style={{
                fontSize: '0.72rem',
                fontWeight: '700',
                padding: '4px 10px',
                borderRadius: '6px',
                backgroundColor: 'rgba(56, 189, 248, 0.15)',
                color: '#38bdf8',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}>
                🌐 Conectado ao Site Oficial (araujoimoveiscaratinga.com.br)
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
            {/* Bairros mais procurados */}
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <MapPin size={16} /> Bairros com Maior Procura de Locação
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {dynamicMetrics.bairros.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)' }}>
                    <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{item.bairro}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{item.demandas} buscas/demandas</span>
                      {item.deficit && (
                        <span style={{ fontSize: '0.65rem', padding: '1px 5px', borderRadius: '3px', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#f87171', fontWeight: '700' }}>
                          Falta Imóvel ({item.oferta} na carteira)
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tipos mais desejados */}
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Building2 size={16} /> Tipos de Imóveis Mais Desejados
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {dynamicMetrics.tipos.map((item, idx) => (
                  <div key={idx} style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                      <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{item.tipo}</strong>
                      <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)' }}>{item.pct} ({item.count})</span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{item.foco}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Faixas de Aluguel mais buscadas */}
            <div className="glass-panel" style={{ padding: '1.25rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <DollarSign size={16} /> Faixas de Aluguel Mais Buscadas
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {dynamicMetrics.faixas.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)' }}>
                    <div>
                      <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{item.faixa}</strong>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Procura: {item.volume}</div>
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)' }}>{item.share}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: DETALHES COMPLETOS DA DEMANDA + MATCHES + HISTÓRICO
         ============================================================ */}
      {selectedDemand && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(6px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }} onClick={() => setSelectedDemand(null)}>
          <div 
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '900px',
              maxHeight: '92vh',
              overflowY: 'auto',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--border-radius-md)',
              display: 'flex',
              flexDirection: 'column'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid var(--glass-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'var(--glass-highlight)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-tertiary)' }}>{selectedDemand.codigo}</span>
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-primary)', margin: '0.2rem 0 0' }}>
                  {selectedDemand.nomeCliente}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDemand(null)}
                className="btn btn-secondary"
                style={{ padding: '0.4rem', borderRadius: '50%' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* IMÓVEIS COMPATÍVEIS DA CARTEIRA (SMART MATCHING) */}
              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Sparkles size={16} /> Imóveis Compatíveis na Carteira ({allRentalProperties.length} analisados):
                </h4>

                {(() => {
                  const matches = findMatchesForDemand(selectedDemand, allRentalProperties);
                  if (matches.length === 0) {
                    return (
                      <div style={{ padding: '1.5rem', backgroundColor: 'var(--bg-tertiary)', borderRadius: '8px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        Nenhum imóvel compatível encontrado na carteira atualmente.
                      </div>
                    );
                  }

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      {matches.slice(0, 4).map((m, idx) => (
                        <div 
                          key={idx}
                          style={{
                            padding: '0.85rem',
                            borderRadius: '8px',
                            backgroundColor: 'var(--bg-tertiary)',
                            border: '1px solid var(--glass-border)',
                            display: 'flex',
                            gap: '0.85rem',
                            alignItems: 'center'
                          }}
                        >
                          <img 
                            src={m.imovel.fotoPrincipal} 
                            alt={m.imovel.titulo}
                            style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '6px' }}
                          />
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--text-tertiary)' }}>
                                {m.imovel.codigo} • {m.imovel.bairro}
                              </span>
                              <span style={{
                                fontSize: '0.8rem',
                                fontWeight: '800',
                                color: m.score >= 80 ? '#34d399' : m.score >= 60 ? '#38bdf8' : m.score >= 40 ? '#f59e0b' : '#f87171'
                              }}>
                                ★ {m.score}% {m.score >= 80 ? 'Alta Compatibilidade' : m.score >= 60 ? 'Compatível' : m.score >= 40 ? 'Parcial' : 'Baixa'}
                              </span>
                            </div>
                            <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)', display: 'block' }}>
                              {m.imovel.titulo}
                            </strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                              Aluguel: <strong>R$ {Number(m.imovel.valorImovel || 0).toLocaleString('pt-BR')}</strong> | {m.imovel.quartos} qts | {m.imovel.vagas} vagas
                            </div>

                            {/* Bullet points do Match */}
                            <div style={{ marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                              {m.reasons.slice(0, 4).map((r, ri) => (
                                <span key={ri} style={{ fontSize: '0.68rem', color: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                                  ✓ {r}
                                </span>
                              ))}
                              {m.warnings.slice(0, 4).map((w, wi) => (
                                <span key={wi} style={{ fontSize: '0.68rem', color: '#f87171', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                                  ! {w}
                                </span>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSendMatchOnWhatsApp(selectedDemand, m.imovel, m.score)}
                            className="btn btn-secondary"
                            style={{ padding: '0.5rem 0.85rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}
                          >
                            <Send size={13} style={{ color: '#10b981' }} /> Enviar p/ Cliente
                          </button>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* HISTÓRICO DE ATENDIMENTO E ANOTAÇÕES DO CORRETOR */}
              <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <FileText size={16} /> Histórico de Atendimentos & Anotações Internas:
                </h4>

                {/* Lista de histórico */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                  {(selectedDemand.historicoAtendimento || []).map((h, i) => (
                    <div key={i} style={{ padding: '0.6rem 0.8rem', borderRadius: '6px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-tertiary)', fontSize: '0.7rem', marginBottom: '2px' }}>
                        <span>{h.autor || 'Sistema'}</span>
                        <span>{new Date(h.data).toLocaleString('pt-BR')}</span>
                      </div>
                      <div style={{ color: 'var(--text-primary)' }}>
                        {h.descricao}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Adicionar anotação */}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="Adicionar nota de atendimento (ex: Liguei às 14h, agendamos visita para amanhã)..."
                    value={newNoteText}
                    onChange={e => setNewNoteText(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddNote()}
                    className="form-input"
                    style={{ flex: 1, fontSize: '0.82rem' }}
                  />
                  <button
                    type="button"
                    onClick={handleAddNote}
                    className="btn btn-primary"
                    style={{ fontSize: '0.82rem' }}
                  >
                    Salvar Nota
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Modal Actions */}
            <div style={{
              padding: '1rem 1.5rem',
              borderTop: '1px solid var(--glass-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: 'var(--glass-highlight)'
            }}>
              <button
                type="button"
                onClick={() => handleDeleteDemand(selectedDemand.id)}
                className="btn btn-secondary"
                style={{ color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}
              >
                <Trash2 size={14} /> Excluir Demanda
              </button>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setSelectedDemand(null)}
                  className="btn btn-secondary"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: CADASTRAR DEMANDA MANUALMENTE PELO CORRETOR
         ============================================================ */}
      {showCreateModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(6px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }} onClick={() => setShowCreateModal(false)}>
          <div 
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '650px',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--border-radius-md)',
              padding: '1.5rem'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                Cadastrar Nova Demanda de Locação
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary" style={{ padding: '0.35rem', borderRadius: '50%' }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateManualDemand}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label required">Nome do Cliente:</label>
                    <input 
                      type="text" 
                      required 
                      className="form-input" 
                      placeholder="Nome completo do inquilino"
                      value={newDemandForm.nome} 
                      onChange={e => setNewDemandForm({ ...newDemandForm, nome: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">WhatsApp:</label>
                    <input 
                      type="text" 
                      required 
                      className="form-input" 
                      placeholder="(33) 99999-9999"
                      value={newDemandForm.whatsapp} 
                      onChange={e => setNewDemandForm({ ...newDemandForm, whatsapp: e.target.value })} 
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group" ref={tipoDropdownRef} style={{ position: 'relative' }}>
                    <label className="form-label">Tipo de Imóvel:</label>
                    {(() => {
                      const selectedTipos = Array.isArray(newDemandForm.tipos) ? newDemandForm.tipos.filter(Boolean) : [];
                      const displayLabel = selectedTipos.length > 0
                        ? selectedTipos
                            .map(v => DEMAND_PROPERTY_TYPE_OPTIONS.find(o => o.value === v)?.label || v)
                            .join(' • ')
                        : 'Selecione uma ou mais opções...';
                      return (
                        <>
                          <button
                            type="button"
                            className="form-input"
                            onClick={() => setIsTipoDropdownOpen(prev => !prev)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '0.5rem',
                              textAlign: 'left',
                              cursor: 'pointer',
                              width: '100%',
                              color: selectedTipos.length > 0 ? 'var(--text-primary)' : 'var(--text-tertiary)'
                            }}
                          >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {displayLabel}
                            </span>
                            <ChevronDown
                              size={16}
                              style={{
                                flexShrink: 0,
                                color: 'var(--text-secondary)',
                                transform: isTipoDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.15s ease'
                              }}
                            />
                          </button>

                          {isTipoDropdownOpen && (
                            <div
                              style={{
                                position: 'absolute',
                                top: 'calc(100% + 4px)',
                                left: 0,
                                right: 0,
                                zIndex: 80,
                                backgroundColor: 'var(--bg-secondary)',
                                border: '1px solid var(--glass-border)',
                                borderRadius: '8px',
                                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
                                padding: '0.35rem',
                                maxHeight: '250px',
                                overflowY: 'auto',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2px'
                              }}
                            >
                              {DEMAND_PROPERTY_TYPE_OPTIONS.map(opt => {
                                const isChecked = selectedTipos.includes(opt.value);
                                return (
                                  <label
                                    key={opt.value}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '0.55rem',
                                      padding: '0.48rem 0.65rem',
                                      borderRadius: '6px',
                                      fontSize: '0.84rem',
                                      fontWeight: isChecked ? '600' : '400',
                                      cursor: 'pointer',
                                      userSelect: 'none',
                                      backgroundColor: isChecked ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                                      color: 'var(--text-primary)'
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => {
                                        let nextTipos;
                                        if (opt.value === 'Sem preferência') {
                                          nextTipos = isChecked ? [] : ['Sem preferência'];
                                        } else {
                                          const withoutAny = selectedTipos.filter(t => t !== 'Sem preferência');
                                          nextTipos = isChecked
                                            ? withoutAny.filter(t => t !== opt.value)
                                            : [...withoutAny, opt.value];
                                        }
                                        setNewDemandForm({ ...newDemandForm, tipos: nextTipos });
                                      }}
                                      style={{ accentColor: '#3b82f6', cursor: 'pointer', margin: 0 }}
                                    />
                                    <span>{opt.label}</span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bairro Preferido:</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Ex: Centro, Santa Zita..."
                      value={newDemandForm.bairros.join(', ')} 
                      onChange={e => setNewDemandForm({ ...newDemandForm, bairros: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} 
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Faixa de Orçamento:</label>
                    <select
                      className="form-input"
                      value={newDemandForm.orcamentoFaixa}
                      onChange={e => setNewDemandForm({ ...newDemandForm, orcamentoFaixa: e.target.value })}
                    >
                      <option value="ate_500">Até R$ 500</option>
                      <option value="500_800">R$ 500 a R$ 800</option>
                      <option value="800_1000">R$ 800 a R$ 1.000</option>
                      <option value="1000_1500">R$ 1.000 a R$ 1.500</option>
                      <option value="1500_2000">R$ 1.500 a R$ 2.000</option>
                      <option value="2000_3000">R$ 2.000 a R$ 3.000</option>
                      <option value="3000_5000">R$ 3.000 a R$ 5.000</option>
                      <option value="acima_5000">Acima de R$ 5.000</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Urgência:</label>
                    <select
                      className="form-input"
                      value={newDemandForm.urgencia}
                      onChange={e => setNewDemandForm({ ...newDemandForm, urgencia: e.target.value })}
                    >
                      <option value="imediata">🚨 Imediata</option>
                      <option value="7_dias">Dentro de 7 dias</option>
                      <option value="15_dias">Dentro de 15 dias</option>
                      <option value="30_dias">Dentro de 30 dias</option>
                      <option value="sem_pressa">Sem pressa</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Observações / Detalhes do Cliente:</label>
                  <textarea
                    rows={3}
                    className="form-input"
                    placeholder="Informações adicionais fornecidas pelo cliente..."
                    value={newDemandForm.observacoes}
                    onChange={e => setNewDemandForm({ ...newDemandForm, observacoes: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" style={{ fontWeight: '700' }}>
                  Salvar Demanda e Cruzar Imóveis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { savePhotosToIndexedDB, getAllPhotosFromIndexedDB } from '../utils/imageStorage';
import { getKnownImovelPhotos } from '../utils/defaultImoveisPhotos';
import {
  DEFAULT_CRM_PIPELINES,
  DEFAULT_CRM_COLUMNS,
  mergePipelinesPreservingExisting,
  mergeColumnsPreservingExisting,
} from '../utils/kanbanHelpers';

const AppContext = createContext();

// Mock Initial Data (Cleared/Empty)
const initialClients = [];

const initialKanbanCards = [];

const initialChats = {};

const initialQuickLinks = [];

const initialProfile = {
  name: 'Admin User',
  email: 'admin@admin.com',
  role: 'Administrador',
  phone: '',
  linkWhatsapp: '',
  whatsappLink: '',
  instagram: '',
  pix: '',
  paymentAccount: '',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face',
  password: 'admin',
  notifications: true,
  autoReply: true,
  integrations: {
    whatsapp: true,
    webhook: false,
    databaseSync: true,  }
};

// Portal Initial Data (Cleared/Empty)
const initialPortalUsers = [];

const initialProperties = [];

const initialContracts = [];

const initialFinancialRecords = [];

const initialMaintenanceRequests = [];

const initialPortalMessages = [];

const initialActivityLogs = [];

const safeJsonParse = (str, fallback) => {
  try {
    if (!str || str === 'undefined' || str === 'null') return fallback;
    const parsed = JSON.parse(str);
    return (parsed !== null && parsed !== undefined) ? parsed : fallback;
  } catch (e) {
    return fallback;
  }
};

// Sanitiza dados antes de salvar no LocalStorage para evitar ultrapassar a cota do navegador (QuotaExceededError)
export const sanitizeForStorage = (data) => {
  if (!data) return data;
  if (typeof data !== 'object') return data;

  try {
    const pruneItem = (item) => {
      if (!item || typeof item !== 'object') return item;
      const clone = { ...item };

      // Se details contiver fotos ou documentos pesados em base64, limpa do details
      if (clone.details && typeof clone.details === 'object') {
        const cleanDetails = { ...clone.details };
        delete cleanDetails.uploadedDocument;
        delete cleanDetails.rawDocumentText;
        clone.details = cleanDetails;
      }

      // Preserva fotos completas e válidas (até 6 fotos por imóvel, sem corromper ou cortar base64)
      if (Array.isArray(clone.imagensImovel)) {
        clone.imagensImovel = clone.imagensImovel.slice(0, 6);
      }
      if (Array.isArray(clone.fotos)) {
        clone.fotos = clone.fotos.slice(0, 6);
      }
      if (Array.isArray(clone.images)) {
        clone.images = clone.images.slice(0, 6);
      }

      return clone;
    };

    if (Array.isArray(data)) {
      return data.map(pruneItem);
    }
    return pruneItem(data);
  } catch (e) {
    return data;
  }
};

export const safeStorageSet = (key, value) => {
  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    localStorage.setItem(key, serialized);
  } catch (err) {
    console.warn(`[SafeStorage] Alerta ao gravar ${key} no localStorage (${err?.message || err}). Sanitizando payload...`);
    try {
      // 1. Limpa chaves dispensáveis de log e cache temporário
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith('crmbase_triage_routed_') || 
            k.startsWith('crmbase_pic_') || 
            k.startsWith('crmbase_read_ts_') ||
            k.includes('poll_handled') ||
            k.includes('temp_')) {
          localStorage.removeItem(k);
        }
      });
      // 2. Tenta salvar sanitizado
      const sanitized = sanitizeForStorage(value);
      const sanitizedStr = typeof sanitized === 'string' ? sanitized : JSON.stringify(sanitized);
      localStorage.setItem(key, sanitizedStr);
    } catch (err2) {
      console.warn(`[SafeStorage] QuotaExceeded ao salvar ${key}. Preservando mídia via IndexedDB...`);
      try {
        if (Array.isArray(value)) {
          // Salva fotos no IndexedDB para garantia permanente e ilimitada
          value.forEach(item => {
            if (item && item.id) {
              const photos = item.imagensImovel || item.fotos || item.images || [];
              if (Array.isArray(photos) && photos.length > 0) {
                savePhotosToIndexedDB(item.id, photos);
                if (item.codigoImovel) savePhotosToIndexedDB(item.codigoImovel, photos);
              }
            }
          });

          // Grava no LocalStorage versão compacta sem estourar cota do navegador
          const compact = value.map(item => {
            if (!item || typeof item !== 'object') return item;
            const mainPhoto = item.photo || (Array.isArray(item.imagensImovel) && item.imagensImovel[0]) || (Array.isArray(item.fotos) && item.fotos[0]) || '';
            const existingPhotos = item.imagensImovel || item.fotos || item.images || [];
            return {
              ...item,
              photo: mainPhoto,
              imagensImovel: existingPhotos.slice(0, 2),
              fotos: existingPhotos.slice(0, 2),
              images: existingPhotos.slice(0, 2)
            };
          });
          localStorage.setItem(key, JSON.stringify(compact));
        }
      } catch (finalErr) {
        console.error(`[SafeStorage] Falha de cota no localStorage para ${key}:`, finalErr);
      }
    }
  }
};

export const isMessageUnder30Days = (msg) => {
  if (!msg) return false;
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const now = Date.now();

  let msgTime = null;

  if (typeof msg.timestamp === 'number' && !isNaN(msg.timestamp)) {
    msgTime = msg.timestamp;
  } else if (msg.createdAt) {
    const t = new Date(msg.createdAt).getTime();
    if (!isNaN(t)) msgTime = t;
  } else if (typeof msg.id === 'string' && msg.id.startsWith('msg_')) {
    const rawNum = Number(msg.id.replace('msg_', ''));
    if (!isNaN(rawNum) && rawNum > 1000000000000) {
      msgTime = rawNum;
    }
  }

  if (!msgTime && typeof msg.date === 'string') {
    const direct = new Date(msg.date).getTime();
    if (!isNaN(direct) && direct > 1000000000000) {
      msgTime = direct;
    } else {
      // Parse pt-BR "DD/MM/YYYY, HH:mm:ss" or "DD/MM/YYYY"
      const match = msg.date.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[,\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
      if (match) {
        const d = parseInt(match[1], 10);
        const m = parseInt(match[2], 10) - 1;
        const y = parseInt(match[3], 10);
        const h = match[4] ? parseInt(match[4], 10) : 0;
        const min = match[5] ? parseInt(match[5], 10) : 0;
        const s = match[6] ? parseInt(match[6], 10) : 0;
        const parsed = new Date(y, m, d, h, min, s).getTime();
        if (!isNaN(parsed)) msgTime = parsed;
      }
    }
  }

  // If timestamp could not be determined at all, keep it
  if (!msgTime) {
    return true;
  }

  return (now - msgTime) <= THIRTY_DAYS_MS;
};

export const filterMessagesUnder30Days = (messages) => {
  if (!Array.isArray(messages)) return [];
  return messages.filter(isMessageUnder30Days);
};

export const isLogFromToday = (log) => {
  if (!log) return false;
  const now = new Date();
  const currentDay = now.getDate();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // 1. If explicit timestamp string
  if (log.timestamp && typeof log.timestamp === 'string') {
    const match = log.timestamp.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (match) {
      const d = parseInt(match[1], 10);
      const m = parseInt(match[2], 10) - 1;
      const y = parseInt(match[3], 10);
      return d === currentDay && m === currentMonth && y === currentYear;
    }
  }

  // 2. If createdAt or ISO date
  if (log.createdAt && typeof log.createdAt === 'string') {
    const logDate = new Date(log.createdAt);
    if (!isNaN(logDate.getTime())) {
      return logDate.getDate() === currentDay &&
             logDate.getMonth() === currentMonth &&
             logDate.getFullYear() === currentYear;
    }
  }

  // 3. If id has timestamp (act_1795...)
  if (typeof log.id === 'string' && log.id.startsWith('act_')) {
    const rawNum = Number(log.id.replace('act_', ''));
    if (!isNaN(rawNum) && rawNum > 1000000000000) {
      const logDate = new Date(rawNum);
      return logDate.getDate() === currentDay &&
             logDate.getMonth() === currentMonth &&
             logDate.getFullYear() === currentYear;
    }
  }

  // 4. If dateOnly (YYYY-MM-DD or DD/MM/YYYY)
  if (log.dateOnly && typeof log.dateOnly === 'string') {
    const todayIso = now.toISOString().split('T')[0];
    const todayPtBr = now.toLocaleDateString('pt-BR');
    return log.dateOnly === todayIso || log.dateOnly === todayPtBr;
  }

  return false;
};

export const filterLogsFromToday = (logs) => {
  if (!Array.isArray(logs)) return [];
  return logs.filter(isLogFromToday);
};

export const getDeletedUsers = () => {
  try {
    const saved = localStorage.getItem('crmbase_deleted_users');
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
};

export const isProtectedMasterUser = (u) => {
  if (!u) return false;
  const email = (typeof u === 'string' ? u : (u.email || '')).trim().toLowerCase();
  const id = (typeof u === 'object' && u.id ? u.id : (typeof u === 'string' ? u : '')).toString().toLowerCase();
  const name = (typeof u === 'object' && u.name ? u.name : '').toString().trim().toLowerCase();
  return (
    email === 'marcaiasolucoes@gmail.com' ||
    email === 'marcalasolucoes@gmail.com' ||
    email === 'miguelmr.pessoal@gmail.com' ||
    email === 'miguelplaysn@gmail.com' ||
    email.startsWith('marcaiasolucoes') ||
    email.startsWith('miguelmr.pessoal') ||
    id === 'u_1787097965702' ||
    id === 'u_miguel_colaborador' ||
    name === 'marcelo' ||
    name === 'miguel'
  );
};

export const isUserDeleted = (u, customDeletedList = null) => {
  if (!u) return false;
  if (isProtectedMasterUser(u)) return false;
  const list = customDeletedList || getDeletedUsers();
  if (!Array.isArray(list) || list.length === 0) return false;
  const uId = (u.id || '').toString().toLowerCase();
  const uEmail = (u.email || '').trim().toLowerCase();
  return list.some(d => {
    if (!d) return false;
    const dStr = d.toString().trim().toLowerCase();
    return (uId && dStr === uId) || (uEmail && dStr === uEmail);
  });
};

export const unmarkDeletedUser = (emailOrId) => {
  if (!emailOrId) return;
  const cleanTarget = emailOrId.toString().trim().toLowerCase();
  const current = getDeletedUsers();
  const filtered = current.filter(d => d && d.toString().trim().toLowerCase() !== cleanTarget);
  try {
    localStorage.setItem('crmbase_deleted_users', JSON.stringify(filtered));
  } catch (e) {}
};

export const AppProvider = ({ children }) => {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const saved = localStorage.getItem('eloos_auth');
    return saved === 'true';
  });

  // Theme State
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('eloos_theme');
    return saved || 'light';
  });


  // Current Active Module
  const [activeModule, setActiveModule] = useState('dashboard');
  
  // Active Chat Session Client ID
  const [activeChatClientId, setActiveChatClientId] = useState(null);
  const isSyncingRef = useRef(false);

  // Purge unwanted test simulator client from local states and storage
  useEffect(() => {
    try {
      setRawClients(prev => (prev || []).filter(c => c.id !== 'client_teste_agente' && !c.isSimulator && c.phone !== '37900000000' && c.email !== 'teste@agente.simulador'));
      setKanbanCards(prev => (prev || []).filter(card => card.clientId !== 'client_teste_agente' && card.id !== 'k_wa_teste_simulador'));
      setChats(prev => {
        if (!prev || !prev['client_teste_agente']) return prev;
        const copy = { ...prev };
        delete copy['client_teste_agente'];
        return copy;
      });
      const rawStored = localStorage.getItem('eloos_clients');
      if (rawStored) {
        const parsed = JSON.parse(rawStored);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter(c => c.id !== 'client_teste_agente' && !c.isSimulator && c.phone !== '37900000000' && c.email !== 'teste@agente.simulador');
          if (filtered.length !== parsed.length) {
            localStorage.setItem('eloos_clients', JSON.stringify(filtered));
          }
        }
      }
      const rawKanban = localStorage.getItem('eloos_kanban');
      if (rawKanban) {
        const parsedK = JSON.parse(rawKanban);
        if (Array.isArray(parsedK)) {
          const filteredK = parsedK.filter(card => card.clientId !== 'client_teste_agente' && card.id !== 'k_wa_teste_simulador');
          if (filteredK.length !== parsedK.length) {
            localStorage.setItem('eloos_kanban', JSON.stringify(filteredK));
          }
        }
      }
    } catch (e) {
      console.warn("Cleanup error for client_teste_agente:", e);
    }
  }, []);

  // Auto-authenticate via URL parameters (e.g., from www.araujoimoveiscaratinga.com.br/entrar)
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.location.search) {
        const params = new URLSearchParams(window.location.search);
        const emailParam = params.get('email') || params.get('identifier');
        const passParam = params.get('password') || params.get('pass');
        const roleParam = params.get('role') || params.get('portal') || params.get('area');

        if (emailParam) {
          const cleanEmail = emailParam.trim().toLowerCase();
          const cleanPass = passParam ? passParam.trim() : '';
          const rawRoleLower = (roleParam || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const cleanRole = rawRoleLower.includes('admin') ? 'Administrador' :
                            (rawRoleLower.includes('normal') || rawRoleLower.includes('colaborador')) ? 'Colaborador' :
                            (rawRoleLower.includes('inquilino') || rawRoleLower.includes('locatario')) ? 'inquilino' : 'proprietario';

          const allPortalUsers = safeJsonParse(localStorage.getItem('araujo_portal_users'), []);
          const allSystemUsers = safeJsonParse(localStorage.getItem('crmbase_system_users'), []);
          const allClients = safeJsonParse(localStorage.getItem('eloos_clients'), []);

          const clientAsUsers = (allClients || []).map(c => ({
            id: c.id,
            name: c.name || c.nome || 'Cliente CRM',
            email: c.email ? c.email.trim().toLowerCase() : '',
            role: (c.role || c.tipo || c.situacaoComercial || '').toLowerCase().includes('inquilino') ? 'inquilino' : 
                  (c.role || c.tipo || c.situacaoComercial || '').toLowerCase().includes('proprietario') ? 'proprietario' :
                  (c.role || c.tipo || c.situacaoComercial || '').toLowerCase().includes('admin') ? 'Administrador' :
                  ((c.role === 'Normal' ? 'Colaborador' : c.role) || 'Colaborador'),
            phone: c.phone || c.telefone || '',
            password: c.password || '123456'
          }));

          const combined = [...allPortalUsers, ...allSystemUsers, ...clientAsUsers];

          const matchedUser = combined.find(u => {
            if (!u || !u.email) return false;
            return u.email.trim().toLowerCase() === cleanEmail;
          });

          if (matchedUser) {
            const resolvedUser = {
              ...matchedUser,
              role: matchedUser.role || matchedUser.cargo || cleanRole
            };
            setProfile(resolvedUser);
            setIsAuthenticated(true);
            localStorage.setItem('eloos_auth', 'true');
            localStorage.setItem('eloos_profile', JSON.stringify(resolvedUser));
          } else {
            // Dynamically construct profile for this email & role so user lands in their own portal
            const rawName = cleanEmail.split('@')[0];
            const cleanName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
            const userProfile = {
              id: 'user_' + Date.now(),
              name: cleanName,
              email: cleanEmail,
              role: cleanRole,
              password: cleanPass || '123456'
            };
            setProfile(userProfile);
            setIsAuthenticated(true);
            localStorage.setItem('eloos_auth', 'true');
            localStorage.setItem('eloos_profile', JSON.stringify(userProfile));

            setPortalUsers(prev => {
              const filtered = (prev || []).filter(u => (u.email || '').toLowerCase() !== cleanEmail);
              return [...filtered, userProfile];
            });
          }

          if (window.history && window.history.replaceState) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
          return;
        }
      }
    } catch (e) {
      console.error("Error parsing URL search params for portal authentication:", e);
    }
  }, []);

  // Self-heal corrupted profile in localStorage
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem('eloos_profile');
      if (!savedProfile || savedProfile === 'undefined' || savedProfile === 'null') {
        localStorage.setItem('eloos_profile', JSON.stringify(initialProfile));
        setProfileState(initialProfile);
      } else {
        const parsed = safeJsonParse(savedProfile, null);
        if (!parsed || typeof parsed !== 'object' || !parsed.role) {
          localStorage.setItem('eloos_profile', JSON.stringify(initialProfile));
          setProfileState(initialProfile);
        }
      }
    } catch (e) {}
  }, []);

  // Initialize pipelines and columns state with Araújo Imóveis defaults
  useEffect(() => {
    try {
      const defaultPipelines = [
        { id: 'pipe_novo_lead', name: 'Novo Lead / Qualificação' },
        { id: 'pipe_interesse', name: 'Interesse / Oportunidade' },
        { id: 'pipe_negociacao', name: 'Negociação / Fechamento' },
        { id: 'pipe_aluguel', name: 'Aluguel' },
        { id: 'pipe_compra', name: 'Compra' },
        { id: 'pipe_venda', name: 'Venda (Captação)' },
        { id: 'pipe_avaliacao', name: 'Avaliação de Imóveis' }
      ];

      const defaultColumns = [
        { id: 'col_novo_lead', pipelineId: 'pipe_novo_lead', name: 'Novos Leads', color: '#38bdf8' },
        { id: 'col_em_qualificacao', pipelineId: 'pipe_novo_lead', name: 'Em Qualificação', color: '#f59e0b' },
        { id: 'col_qualificado', pipelineId: 'pipe_novo_lead', name: 'Qualificado / Agendado', color: '#10b981' },

        { id: 'col_imoveis_selecionados', pipelineId: 'pipe_interesse', name: 'Imóveis Selecionados', color: '#a855f7' },
        { id: 'col_visita_agendada', pipelineId: 'pipe_interesse', name: 'Visita Agendada / Realizada', color: '#38bdf8' },
        { id: 'col_proposta_enviada', pipelineId: 'pipe_interesse', name: 'Proposta Enviada', color: '#f59e0b' },

        { id: 'col_em_negociacao', pipelineId: 'pipe_negociacao', name: 'Em Negociação', color: '#3b82f6' },
        { id: 'col_documentacao', pipelineId: 'pipe_negociacao', name: 'Documentação & Análise', color: '#8b5cf6' },
        { id: 'col_contrato_fechado', pipelineId: 'pipe_negociacao', name: 'Contrato Assinado / Fechado', color: '#10b981' },

        { id: 'col_aluguel_novo', pipelineId: 'pipe_aluguel', name: 'Novo Lead (Aluguel)', color: '#38bdf8' },
        { id: 'col_aluguel_qualificacao', pipelineId: 'pipe_aluguel', name: 'Qualificação (Inquilino)', color: '#f59e0b' },
        { id: 'col_aluguel_proprietario', pipelineId: 'pipe_aluguel', name: 'Captação (Proprietário)', color: '#a855f7' },
        { id: 'col_aluguel_visita', pipelineId: 'pipe_aluguel', name: 'Pronto p/ Visita / Especialista', color: '#10b981' },
        { id: 'col_aluguel_demanda', pipelineId: 'pipe_aluguel', name: 'Demanda Registrada', color: '#6366f1' },

        { id: 'col_compra_novo', pipelineId: 'pipe_compra', name: 'Novo Lead (Compra)', color: '#38bdf8' },
        { id: 'col_compra_qualificacao', pipelineId: 'pipe_compra', name: 'Em Qualificação', color: '#f59e0b' },
        { id: 'col_compra_oportunidade', pipelineId: 'pipe_compra', name: 'Qualificado / Seleção', color: '#a855f7' },
        { id: 'col_compra_prioritario', pipelineId: 'pipe_compra', name: 'Visita / Proposta / Especialista', color: '#10b981' },

        { id: 'col_venda_novo', pipelineId: 'pipe_venda', name: 'Novo Proprietário', color: '#38bdf8' },
        { id: 'col_venda_qualificacao', pipelineId: 'pipe_venda', name: 'Levantamento do Imóvel', color: '#f59e0b' },
        { id: 'col_venda_especialista', pipelineId: 'pipe_venda', name: 'Encaminhado p/ Captação', color: '#10b981' },

        { id: 'col_avaliacao_novo', pipelineId: 'pipe_avaliacao', name: 'Nova Solicitação', color: '#38bdf8' },
        { id: 'col_avaliacao_triagem', pipelineId: 'pipe_avaliacao', name: 'Triagem (Comercial/Técnica/Judicial)', color: '#f59e0b' },
        { id: 'col_avaliacao_especialista', pipelineId: 'pipe_avaliacao', name: 'Encaminhado ao Avaliador', color: '#10b981' }
      ];

      const savedPipesRaw = localStorage.getItem('crmbase_pipelines');
      const savedPipes = savedPipesRaw ? JSON.parse(savedPipesRaw) : [];
      const mergedPipes = [...savedPipes];
      defaultPipelines.forEach(dp => {
        if (!mergedPipes.some(p => p.id === dp.id)) {
          mergedPipes.push(dp);
        }
      });
      localStorage.setItem('crmbase_pipelines', JSON.stringify(mergedPipes));

      const savedColsRaw = localStorage.getItem('crmbase_columns');
      const savedCols = savedColsRaw ? JSON.parse(savedColsRaw) : [];
      const mergedCols = [...savedCols];
      defaultColumns.forEach(dc => {
        if (!mergedCols.some(c => c.id === dc.id)) {
          mergedCols.push(dc);
        }
      });
      localStorage.setItem('crmbase_columns', JSON.stringify(mergedCols));

      // Clean up legacy welcome message with hardcoded options
      const oldWelcome1 = 'Olá, seja bem-vindo! Escolha seu atendimento:\n\n' +
        '1 - Suporte para Corretores e Parceiros\n' +
        '2 - Líder da Secretaria de Vendas\n' +
        '3 - Pagamentos de Corretores';
      const oldWelcome2 = 'Olá, seja bem-vindo! Escolha seu atendimento:\n\n' +
        '1 - Suporte para Corretores e Parceiros\n' +
        '2 - Lider da Secretaria de Vendas\n' +
        '3 - Pagamentos de Corretores';
      const oldWelcome3 = 'Olá! Seja bem-vindo.\n\n' +
        '1 - Suporte para Corretores e Parceiros\n' +
        '2 - Líder da Secretaria de Vendas\n' +
        '3 - Pagamentos de Corretores';

      const currentWelcome = localStorage.getItem('crmbase_sdr_welcome');
      if (!currentWelcome || currentWelcome === oldWelcome1 || currentWelcome === oldWelcome2 || currentWelcome === oldWelcome3) {
        localStorage.setItem('crmbase_sdr_welcome', 'Olá, seja bem-vindo! Escolha seu atendimento:');
      }
    } catch (e) {}
  }, []);

  // Core Data Lists
  const [clients, setRawClients] = useState(() => {
    const saved = localStorage.getItem('eloos_clients');
    const list = safeJsonParse(saved, initialClients);
    
    // Ensure all clients have agent fields initialized
    const initialized = list.map(c => ({
      empreendimento: c.empreendimento || "Todos",
      situacaoComercial: c.situacaoComercial || "Interessado",
      dataVisita: c.dataVisita || "",
      propostaRegistrada: c.propostaRegistrada || false,
      contratoConfirmado: c.contratoConfirmado || false,
      historicoAtividades: c.historicoAtividades || [],
      camposPersonalizados: c.camposPersonalizados || {},
      interesseDemonstrado: c.interesseDemonstrado || false,
      ...c
    }));

    // Deduplicate list on initialization and filter out duplicates by phone suffix and name
    const unique = [];
    const seenSuffixes = new Set();
    const seenNames = new Set();
    
    const sorted = [...initialized].sort((a, b) => {
      const aIsLid = a.phone && a.phone.length > 12 && (a.phone.startsWith('2') || a.jid?.endsWith('@lid'));
      const bIsLid = b.phone && b.phone.length > 12 && (b.phone.startsWith('2') || b.jid?.endsWith('@lid'));
      if (aIsLid && !bIsLid) return 1;
      if (!aIsLid && bIsLid) return -1;
      if (a.jid && !b.jid) return -1;
      if (!a.jid && b.jid) return 1;
      const aId = a.id || '';
      const bId = b.id || '';
      return aId.localeCompare(bId);
    });

    sorted.forEach(c => {
      const cleanPhone = c.phone ? c.phone.replace(/\D/g, '') : '';
      const suffix = cleanPhone.length >= 8 ? cleanPhone.slice(-8) : '';
      const cleanName = c.name ? c.name.trim().toLowerCase() : '';
      
      const isRealName = (name) => {
        if (!name) return false;
        const n = name.trim().toLowerCase();
        if (n === 'você' || n === 'voce' || n === 'sistema' || n === 'contato' || n === 'admin') return false;
        if (/^\d+$/.test(n.replace(/[\s\-\+\(\)]/g, ''))) return false;
        return n.length > 2;
      };

      let duplicate = false;
      if (suffix && seenSuffixes.has(suffix)) {
        duplicate = true;
      }
      if (cleanName && isRealName(c.name) && seenNames.has(cleanName)) {
        duplicate = true;
      }

      if (!duplicate && c.id !== 'client_teste_agente' && !c.isSimulator && c.phone !== '37900000000' && c.email !== 'teste@agente.simulador') {
        if (suffix) seenSuffixes.add(suffix);
        if (cleanName && isRealName(c.name)) seenNames.add(cleanName);
        unique.push(c);
      }
    });
    const onlyWhatsApp = unique.filter(c => {
      if (!c || c.id === 'client_teste_agente' || c.isSimulator || c.phone === '37900000000' || c.email === 'teste@agente.simulador') return false;
      return Boolean(c.jid || c.instanceName || String(c.id || '').startsWith('c_wa_') || c.origem === 'whatsapp');
    });
    return onlyWhatsApp;
  });

  const setClients = (value) => {
    setRawClients(prev => {
      const resolved = typeof value === 'function' ? value(prev) : value;
      const unique = [];
      const seenSuffixes = new Set();
      const seenNames = new Set();
      
      const sorted = [...resolved].sort((a, b) => {
        const aIsLid = a.phone && a.phone.length > 12 && (a.phone.startsWith('2') || a.jid?.endsWith('@lid'));
        const bIsLid = b.phone && b.phone.length > 12 && (b.phone.startsWith('2') || b.jid?.endsWith('@lid'));
        if (aIsLid && !bIsLid) return 1;
        if (!aIsLid && bIsLid) return -1;
        if (a.jid && !b.jid) return -1;
        if (!a.jid && b.jid) return 1;
        const aId = a.id || '';
        const bId = b.id || '';
        return aId.localeCompare(bId);
      });

      sorted.forEach(c => {
        const cleanPhone = c.phone ? c.phone.replace(/\D/g, '') : '';
        const suffix = cleanPhone.length >= 8 ? cleanPhone.slice(-8) : '';
        const cleanName = c.name ? c.name.trim().toLowerCase() : '';
        
        const isRealName = (name) => {
          if (!name) return false;
          const n = name.trim().toLowerCase();
          if (n === 'você' || n === 'voce' || n === 'sistema' || n === 'contato' || n === 'admin') return false;
          if (/^\d+$/.test(n.replace(/[\s\-\+\(\)]/g, ''))) return false;
          return n.length > 2;
        };

        let duplicate = false;
        if (suffix && seenSuffixes.has(suffix)) {
          duplicate = true;
        }
        if (cleanName && isRealName(c.name) && seenNames.has(cleanName)) {
          duplicate = true;
        }

        if (!duplicate && c.id !== 'client_teste_agente' && !c.isSimulator && c.phone !== '37900000000' && c.email !== 'teste@agente.simulador') {
          if (suffix) seenSuffixes.add(suffix);
          if (cleanName && isRealName(c.name)) seenNames.add(cleanName);
          unique.push(c);
        }
      });
      return unique.filter(c => c.id !== 'client_teste_agente' && !c.isSimulator && c.phone !== '37900000000' && c.email !== 'teste@agente.simulador');
    });
  };

  const [maluKanbanSyncState, setMaluKanbanSyncState] = useState('loading');
  const [returnAlerts, setReturnAlerts] = useState([]);

  const [kanbanCards, setKanbanCards] = useState(() => {
    const saved = localStorage.getItem('eloos_kanban');
    let cards = safeJsonParse(saved, initialKanbanCards);
    cards = cards.map(card => {
      if (card.column === 'pessoal') return { ...card, column: 'pessoal_a_fazer' };
      if (card.column === 'contabil_fiscal') return { ...card, column: 'contabil_a_fazer' };
      if (card.column === 'documentos_fiscais') return { ...card, column: 'documentos_a_fazer' };
      if (card.column === 'administrativo') return { ...card, column: 'admin_a_fazer' };
      return card;
    });

    // Deduplicate cards by clientId to ensure one card per client
    const uniqueCards = [];
    const seenClientIds = new Set();
    cards.forEach(card => {
      if (card.clientId === 'client_teste_agente' || card.id === 'k_wa_teste_simulador') return;
      if (!seenClientIds.has(card.clientId)) {
        seenClientIds.add(card.clientId);
        uniqueCards.push(card);
      }
    });
    return uniqueCards;
  });


  const [chats, setChats] = useState(() => {
    const saved = localStorage.getItem('eloos_chats');
    return safeJsonParse(saved, initialChats);
  });

  const [chatsClearedTimestamps, setChatsClearedTimestamps] = useState(() => {
    const saved = localStorage.getItem('eloos_chats_cleared_timestamps');
    return safeJsonParse(saved, {});
  });

  const [quickLinks, setQuickLinks] = useState(() => {
    const saved = localStorage.getItem('eloos_quicklinks');
    if (saved) {
      const parsed = safeJsonParse(saved, null);
      if (parsed) {
        // Clear legacy default quicklinks l1-l4
        const containsDefault = parsed.some(link => ['l1', 'l2', 'l3', 'l4'].includes(link.id));
        if (containsDefault) {
          return [];
        }
        return parsed;
      }
    }
    return [];
  });

  const [quickReplies, setQuickReplies] = useState(() => {
    const saved = localStorage.getItem('crmbase_quick_replies');
    if (saved) {
      const parsed = safeJsonParse(saved, null);
      if (Array.isArray(parsed)) return parsed;
    }
    return [];
  });

  const [profile, setProfileState] = useState(() => {
    const saved = localStorage.getItem('eloos_profile');
    const parsed = safeJsonParse(saved, initialProfile);
    if (!parsed || typeof parsed !== 'object' || !parsed.role) {
      return initialProfile;
    }
    if (isProtectedMasterUser(parsed)) {
      parsed.role = 'Administrador';
    }
    return parsed;
  });

  const setProfile = (val) => {
    setProfileState(prev => {
      const next = typeof val === 'function' ? val(prev) : val;
      const safeNext = (next && typeof next === 'object' && next.role) ? next : initialProfile;
      if (isProtectedMasterUser(safeNext)) {
        safeNext.role = 'Administrador';
      }
      try {
        localStorage.setItem('eloos_profile', JSON.stringify(safeNext));
      } catch (e) {}
      return safeNext;
    });
  };

  const isMockPortalUser = (u) => {
    if (!u) return true;
    const email = (u.email || '').toLowerCase();
    const name = (u.name || '').toLowerCase();
    const id = (u.id || '').toLowerCase();
    if (['admin@araujo.com', 'corretor@araujo.com', 'proprietario@araujo.com', 'inquilino@araujo.com'].includes(email)) return true;
    if (['user_admin_1', 'user_corretor_1', 'user_proprietario_1', 'user_inquilino_1'].includes(id)) return true;
    if (name.includes('carlos eduardo') || name.includes('mariana oliveira') || name.includes('ricardo araújo') || name.includes('ricardo araujo') || name.includes('fernanda lima')) return true;
    return false;
  };

  // Portal State Declarations
  const [portalUsers, setPortalUsers] = useState(() => {
    const saved = localStorage.getItem('araujo_portal_users');
    if (saved) {
      const parsed = safeJsonParse(saved, []);
      if (parsed && Array.isArray(parsed)) {
        return parsed.filter(u => !isMockPortalUser(u) && !isUserDeleted(u));
      }
    }
    return [];
  });

  const [properties, setProperties] = useState(() => {
    const saved = localStorage.getItem('araujo_portal_properties');
    const list = safeJsonParse(saved, initialProperties);
    return list.filter(p => p.id !== 'prop_1' && p.id !== 'prop_2');
  });

  const [contracts, setContracts] = useState(() => {
    const saved = localStorage.getItem('araujo_portal_contracts');
    const list = safeJsonParse(saved, initialContracts);
    return list.filter(c => c.id !== 'cnt_001');
  });

  const [financialRecords, setFinancialRecords] = useState(() => {
    const saved = localStorage.getItem('araujo_portal_financial_records');
    const list = safeJsonParse(saved, initialFinancialRecords);
    return list.filter(f => !f.id.startsWith('fin_2026'));
  });

  const [maintenanceRequests, setMaintenanceRequests] = useState(() => {
    const saved = localStorage.getItem('araujo_portal_maintenance_requests');
    const list = safeJsonParse(saved, initialMaintenanceRequests);
    return list.filter(m => m.id !== 'maint_001' && m.id !== 'maint_002');
  });

  const [portalMessages, setPortalMessages] = useState(() => {
    const saved = localStorage.getItem('araujo_portal_messages');
    const list = safeJsonParse(saved, initialPortalMessages);
    const cleaned = list.filter(m => m.id !== 'msg_1' && m.id !== 'msg_2');
    return filterMessagesUnder30Days(cleaned);
  });

  const [activityLogs, setActivityLogs] = useState(() => {
    const saved = localStorage.getItem('araujo_portal_activity_logs');
    const list = safeJsonParse(saved, initialActivityLogs);
    const cleaned = list.filter(a => !['act_1', 'act_2', 'act_3'].includes(a.id));
    return filterLogsFromToday(cleaned);
  });

  const [fichasVisita, setFichasVisita] = useState(() => {
    const saved = localStorage.getItem('crmbase_fichas_visita');
    const parsed = safeJsonParse(saved, []);
    const cleaned = parsed.filter(f => f && f.id !== 'ficha_site_teste' && f.nomeProprietario !== 'Carlos Araújo' && f.nomeProprietario !== 'Carlos Araújo Teste');
    return cleaned.map(f => {
      let fFixed = { ...f };
      if (fFixed.codigoImovel && fFixed.codigoImovel.startsWith('VT-')) {
        const newCode = fFixed.codigoImovel.replace(/^VT-/i, 'AI-');
        const newName = (fFixed.nomeFicha || '').replace(/\bVT-/gi, 'AI-');
        fFixed = { ...fFixed, codigoImovel: newCode, nomeFicha: newName || `Ficha ${newCode}` };
      }
      let imgs = (Array.isArray(fFixed.imagensImovel) && fFixed.imagensImovel.length > 0)
        ? fFixed.imagensImovel
        : (Array.isArray(fFixed.fotos) && fFixed.fotos.length > 0)
          ? fFixed.fotos
          : (Array.isArray(fFixed.images) && fFixed.images.length > 0)
            ? fFixed.images
            : (Array.isArray(fFixed.details?.fotos) && fFixed.details.fotos.length > 0)
              ? fFixed.details.fotos
              : (Array.isArray(fFixed.details?.imagensImovel) && fFixed.details.imagensImovel.length > 0)
                ? fFixed.details.imagensImovel
                : (fFixed.photo ? [fFixed.photo] : []);

      if (imgs.length === 0 || (imgs.length === 1 && imgs[0].includes('photo-1560518883-ce09059eeffa'))) {
        const known = getKnownImovelPhotos(fFixed.codigoImovel || fFixed.code || fFixed.id, fFixed.tipoImovel);
        if (known && known.length > 0) {
          imgs = known;
        }
      }

      fFixed.imagensImovel = imgs;
      fFixed.fotos = imgs;
      fFixed.images = imgs;
      fFixed.photo = (imgs.length > 0 && !imgs[0].includes('photo-1560518883-ce09059eeffa')) ? imgs[0] : (fFixed.photo || imgs[0] || '');
      return fFixed;
    });
  });

  // Hidratação assíncrona de fotos através do IndexedDB (evita perda de fotos caso o LocalStorage tenha sido esvaziado)
  useEffect(() => {
    getAllPhotosFromIndexedDB().then(idbPhotosMap => {
      if (!idbPhotosMap || Object.keys(idbPhotosMap).length === 0) return;

      setFichasVisita(prev => {
        let changed = false;
        const next = (prev || []).map(f => {
          const idbImgs = idbPhotosMap[f.id] || idbPhotosMap[f.codigoImovel] || idbPhotosMap[f.code];
          if (idbImgs && Array.isArray(idbImgs) && idbImgs.length > 0) {
            const currentImgs = f.imagensImovel || f.fotos || f.images || [];
            if (currentImgs.length === 0 || currentImgs.length < idbImgs.length) {
              changed = true;
              return {
                ...f,
                imagensImovel: idbImgs,
                fotos: idbImgs,
                images: idbImgs,
                photo: f.photo || idbImgs[0]
              };
            }
          }
          return f;
        });
        return changed ? next : prev;
      });

      setProperties(prev => {
        let changed = false;
        const next = (prev || []).map(p => {
          const idbImgs = idbPhotosMap[p.id] || idbPhotosMap[p.codigoImovel] || idbPhotosMap[p.code];
          if (idbImgs && Array.isArray(idbImgs) && idbImgs.length > 0) {
            const currentImgs = p.images || p.fotos || p.imagensImovel || [];
            if (currentImgs.length === 0 || currentImgs.length < idbImgs.length) {
              changed = true;
              return {
                ...p,
                images: idbImgs,
                fotos: idbImgs,
                imagensImovel: idbImgs,
                photo: p.photo || idbImgs[0]
              };
            }
          }
          return p;
        });
        return changed ? next : prev;
      });
    }).catch(err => console.warn('[AppContext] Erro ao sincronizar fotos do IndexedDB:', err));
  }, []);

  useEffect(() => { safeStorageSet('araujo_portal_users', portalUsers); }, [portalUsers]);
  useEffect(() => { safeStorageSet('araujo_portal_properties', properties); }, [properties]);
  useEffect(() => { safeStorageSet('araujo_portal_contracts', contracts); }, [contracts]);
  useEffect(() => { safeStorageSet('araujo_portal_financial_records', financialRecords); }, [financialRecords]);
  useEffect(() => { safeStorageSet('araujo_portal_maintenance_requests', maintenanceRequests); }, [maintenanceRequests]);
  useEffect(() => { 
    const filtered = filterMessagesUnder30Days(portalMessages);
    safeStorageSet('araujo_portal_messages', filtered); 
  }, [portalMessages]);
  useEffect(() => { 
    const filtered = filterLogsFromToday(activityLogs);
    safeStorageSet('araujo_portal_activity_logs', filtered); 
  }, [activityLogs]);
  useEffect(() => { safeStorageSet('crmbase_fichas_visita', fichasVisita); }, [fichasVisita]);

  const [demandasLocacao, setDemandasLocacao] = useState(() => {
    const saved = localStorage.getItem('araujo_demandas_locacao');
    const parsed = safeJsonParse(saved, []);
    const clean = (parsed || []).filter(d => d && d.id !== 'demanda_1' && d.id !== 'demanda_2' && d.id !== 'demanda_3');
    try {
      localStorage.setItem('araujo_demandas_locacao', JSON.stringify(clean));
    } catch (e) {}
    return clean;
  });
  useEffect(() => { safeStorageSet('araujo_demandas_locacao', demandasLocacao); }, [demandasLocacao]);

  // Rotina de expiração diária: os logs de atividade somem automaticamente ao final do dia
  useEffect(() => {
    const purgeOldLogs = () => {
      setActivityLogs(prev => {
        const filtered = filterLogsFromToday(prev);
        if (filtered.length !== prev.length) {
          localStorage.setItem('araujo_portal_activity_logs', JSON.stringify(filtered));
          return filtered;
        }
        return prev;
      });
    };

    purgeOldLogs();
    const interval = setInterval(purgeOldLogs, 5 * 60 * 1000); // Verifica a cada 5 minutos
    window.addEventListener('focus', purgeOldLogs);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', purgeOldLogs);
    };
  }, []);

  // Rotina de limpeza automática: remove mensagens da central de recados com mais de 30 dias
  useEffect(() => {
    const purgeOldPortalMessages = () => {
      setPortalMessages(prev => {
        const filtered = filterMessagesUnder30Days(prev);
        if (filtered.length !== prev.length) {
          localStorage.setItem('araujo_portal_messages', JSON.stringify(filtered));
          return filtered;
        }
        return prev;
      });
    };

    purgeOldPortalMessages();
    const interval = setInterval(purgeOldPortalMessages, 30 * 60 * 1000); // Roda a cada 30 minutos
    window.addEventListener('focus', purgeOldPortalMessages);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', purgeOldPortalMessages);
    };
  }, []);

  // Gestão de Ciclo de Vida: Contratos & Assinaturas e Vistorias
  const [imoveisContratos, setImoveisContratos] = useState(() => {
    const saved = localStorage.getItem('araujo_imoveis_contratos');
    const parsed = safeJsonParse(saved, null);
    if (parsed && Array.isArray(parsed)) {
      const clean = parsed.filter(c => c && c.id !== 'cnt_loc_101' && c.id !== 'cnt_ven_102');
      try {
        localStorage.setItem('araujo_imoveis_contratos', JSON.stringify(clean));
      } catch (e) {}
      return clean;
    }
    return [];
  });
  useEffect(() => { safeStorageSet('araujo_imoveis_contratos', imoveisContratos); }, [imoveisContratos]);

  const [imoveisVistorias, setImoveisVistorias] = useState(() => {
    const saved = localStorage.getItem('araujo_imoveis_vistorias');
    const parsed = safeJsonParse(saved, null);
    if (parsed && Array.isArray(parsed)) {
      const clean = parsed.filter(v => v && v.id !== 'vist_101' && v.id !== 'vist_102');
      try {
        localStorage.setItem('araujo_imoveis_vistorias', JSON.stringify(clean));
      } catch (e) {}
      return clean;
    }
    return [];
  });
  useEffect(() => { safeStorageSet('araujo_imoveis_vistorias', imoveisVistorias); }, [imoveisVistorias]);

  const saveImovelContrato = (contratoData) => {
    setImoveisContratos(prev => {
      const existingIdx = (prev || []).findIndex(c => c.id === contratoData.id);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = { ...copy[existingIdx], ...contratoData, updatedAt: new Date().toISOString() };
        return copy;
      }
      return [contratoData, ...(prev || [])];
    });
  };

  const saveImovelVistoria = (vistoriaData) => {
    setImoveisVistorias(prev => {
      const existingIdx = (prev || []).findIndex(v => v.id === vistoriaData.id);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = { ...copy[existingIdx], ...vistoriaData, updatedAt: new Date().toISOString() };
        return copy;
      }
      return [vistoriaData, ...(prev || [])];
    });
  };

  // A sincronização de usuários com a nuvem ocorre via GET /api/users (leitura),
  // POST /api/users { action: 'upsert' } (criação/edição) e DELETE /api/users (exclusão),
  // nunca sobrescrevendo a nuvem com cache antigo do localStorage ao abrir a página.

  const convertFichaToProperty = (ficha) => {
    if (!ficha) return null;
    const rawCode = (ficha.codigoImovel || ficha.code || `AI-${Date.now().toString().slice(-4)}`).replace(/^#+/, '').trim().toUpperCase();
    const id = `imovel-${rawCode.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    
    // Título e Tipo
    let title = (ficha.tituloImovel || ficha.title || ficha.titulo || ficha.tituloAnuncio || ficha.nomeFicha || '').trim();
    let tipo = (ficha.tipoImovel || ficha.tipo || 'Casa').trim();
    const titleScan = `${title} ${ficha.descricaoGeral || ficha.observacoesImovel || ''}`.toLowerCase();
    if (!tipo || tipo.toLowerCase() === 'casa') {
      if (titleScan.includes('apartamento') || titleScan.includes('apto')) tipo = 'Apartamento';
      else if (titleScan.includes('cobertura')) tipo = 'Cobertura';
      else if (titleScan.includes('comercial') || titleScan.includes('sala')) tipo = 'Comercial';
    }

    // Bairro
    let bairroRaw = (ficha.bairroImovel || ficha.bairro || ficha.neighborhood || '').trim();
    let bairro = bairroRaw ? bairroRaw.charAt(0).toUpperCase() + bairroRaw.slice(1) : '';
    if (!bairro || bairro.toLowerCase() === 'centro') {
      if (titleScan.includes('esplanada')) bairro = 'Esplanada';
      else if (titleScan.includes('santa cruz')) bairro = 'Santa Cruz';
      else if (titleScan.includes('salatiel')) bairro = 'Salatiel';
      else if (titleScan.includes('santa zita')) bairro = 'Santa Zita';
      else if (titleScan.includes('limoeiro')) bairro = 'Limoeiro';
      else if (!bairro) bairro = 'Centro';
    }

    const endereco = (ficha.enderecoImovel || ficha.endereco || `${bairro}, Caratinga - MG`).trim();
    const cidade = 'Caratinga';
    
    if (!title) {
      title = `${tipo} no Bairro ${bairro}`;
    }

    // Preço
    let price = Number(ficha.valorImovel || ficha.valorPretendidoAluguel || ficha.rentValue || ficha.price || ficha.valorAluguel || ficha.precoPretendido || 0);
    if (price === 0) {
      if (rawCode === 'IM-0004') price = 800;
      else if (rawCode === 'IM-0003') price = 660;
      else if (rawCode === 'IM-0001') price = 900;
      else if (rawCode === 'IM-0002') price = 1200;
      else if (rawCode === 'IM-0005') price = 950;
      else price = tipo === 'Casa' ? 1800 : tipo === 'Apartamento' ? 1400 : 2500;
    }

    // Quartos
    let bedrooms = Number(ficha.quartos || ficha.bedrooms || 0);
    if (bedrooms === 0) {
      const qm = title.match(/(\d+)\s*(?:quartos?|qts?)/i);
      if (qm) bedrooms = Number(qm[1]);
      else if (rawCode === 'IM-0003' || rawCode === 'IM-0001') bedrooms = 3;
      else if (rawCode === 'IM-0004' || rawCode === 'IM-0005' || rawCode === 'IM-0002') bedrooms = 2;
      else bedrooms = 2;
    }

    // Banheiros
    let bathrooms = Number(ficha.banheiros || ficha.bathrooms || 1);
    // Vagas
    const vagasCarro = Number(ficha.vagasCarro ?? 0) || 0;
    const vagasMoto = Number(ficha.vagasMoto ?? 0) || 0;
    let parkingSpots = (vagasCarro + vagasMoto) > 0
      ? (vagasCarro + vagasMoto)
      : Number(ficha.vagas || ficha.vagasGaragem || ficha.parkingSpots || 0);
    // Suítes
    let suites = Number(ficha.suites || (bedrooms >= 3 ? 1 : 0));
    // Área
    let area = Number(ficha.area || ficha.areaConstruida || ficha.areaTotal || (tipo === 'Casa' ? 180 : 85));

    let desc = (ficha.observacoesImovel || ficha.descricaoGeral || ficha.descricao || '').trim();
    if (!desc || desc.length < 15) {
      desc = `Excelente oportunidade de ${tipo.toLowerCase()} no bairro ${bairro}, em Caratinga. Imóvel com ${bedrooms} quarto(s), ${bathrooms} banheiro(s) e ${parkingSpots} vaga(s) de garagem. Localização privilegiada com fácil acesso ao comércio, escolas e transporte.`;
    }

    const features = [
      `Imóvel tipo ${tipo}`,
      `Bairro ${bairro}`,
      ficha.aguaLigada === 'Sim' ? 'Água Ligada' : null,
      ficha.energiaLigada === 'Sim' ? 'Energia Elétrica' : null,
      ficha.ocupacaoImovel ? `Imóvel ${ficha.ocupacaoImovel}` : null,
      'Documentação Regularizada',
      'Localização Privilegiada em Caratinga',
      'Atendimento Exclusivo Araújo Imóveis'
    ].filter(Boolean);

    const FALLBACK_PICS = {
      casa: [
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1200&auto=format&fit=crop"
      ],
      apartamento: [
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=1200&auto=format&fit=crop"
      ],
      cobertura: [
        "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=1200&auto=format&fit=crop"
      ],
      comercial: [
        "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=1200&auto=format&fit=crop"
      ],
      terreno: [
        "https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1628624747186-a941c476b7ef?q=80&w=1200&auto=format&fit=crop"
      ]
    };

    const tipoKey = tipo.toLowerCase();
    const defaultPics = FALLBACK_PICS[tipoKey] || FALLBACK_PICS.casa;

    const CRM_HOST = typeof window !== 'undefined' && window.location.origin ? window.location.origin : "https://crm.araujoimoveiscaratinga.com.br";
    const knownReal = getKnownImovelPhotos(rawCode, tipo).map(img => {
      if (typeof img === 'string' && img.startsWith('/imoveis/')) return `${CRM_HOST}${img}`;
      return img;
    });

    let images = [];
    const sourceImages = (Array.isArray(ficha.imagensImovel) && ficha.imagensImovel.length > 0)
      ? ficha.imagensImovel
      : (Array.isArray(ficha.fotos) && ficha.fotos.length > 0)
        ? ficha.fotos
        : (Array.isArray(ficha.images) && ficha.images.length > 0)
          ? ficha.images
          : knownReal;

    images = sourceImages.map((img, idx) => {
      if (typeof img === 'string') {
        if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('data:image/')) {
          if (img.includes('photo-1522708323590') && knownReal.length > 0) {
            return knownReal[idx % knownReal.length];
          }
          return img;
        }
        if (img.startsWith('/imoveis/') || img.startsWith('imoveis/')) {
          const cleanPath = img.startsWith('/') ? img : `/${img}`;
          return `${CRM_HOST}${cleanPath}`;
        }
      }
      if (knownReal.length > 0) {
        return knownReal[idx % knownReal.length];
      }
      return defaultPics[idx % defaultPics.length];
    }).filter(Boolean);

    if (images.length === 0 || images.every(url => url.includes('photo-1522708323590') || url.includes('photo-1560518883'))) {
      images = knownReal.length > 0 ? knownReal : defaultPics;
    }

    const statusCom = (ficha.statusComercial || ficha.status || 'Disponível').trim();
    const finalidade = (ficha.finalidadeImovel || 'Para locação').trim();

    // Regras Estritas de Divulgação no Site Oficial (Seção 10)
    if (statusCom === 'Retirado da carteira' || statusCom === 'Temporariamente indisponível' || statusCom === 'Cancelado') {
      return null;
    }
    if (statusCom === 'Alugado' && finalidade === 'Para locação') {
      return null; // Imóvel alugado: retirado da oferta de locação
    }
    if (statusCom === 'Vendido' && finalidade === 'Para venda') {
      return null; // Imóvel vendido: retirado da oferta de venda
    }

    let tx = 'alugar';
    if (finalidade === 'Para venda') {
      tx = 'comprar';
    } else if (finalidade === 'Para venda e locação') {
      if (statusCom === 'Alugado') {
        tx = 'comprar'; // Se alugado, mantém apenas para venda
      } else if (statusCom === 'Vendido') {
        tx = 'alugar'; // Se vendido, mantém apenas para locação
      } else {
        tx = 'ambos';
      }
    } else if (ficha.finalidadeImovel?.toLowerCase().includes('comprar') || ficha.finalidadeImovel?.toLowerCase().includes('venda')) {
      tx = 'comprar';
    }

    const siteStatus = statusCom === 'Reservado' ? 'Reservado' : 'Disponível';
    const publicUrl = `https://www.araujoimoveiscaratinga.com.br/imoveis/${id}`;
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=${encodeURIComponent(publicUrl)}`;

    const rawCover =
      (typeof ficha.coverImage === 'string' && ficha.coverImage.trim()) ||
      (typeof ficha.capaUrl === 'string' && ficha.capaUrl.trim()) ||
      (typeof ficha.details?.coverImage === 'string' && ficha.details.coverImage.trim()) ||
      '';
    const normalizedCover = rawCover
      ? (rawCover.startsWith('/imoveis/') || rawCover.startsWith('imoveis/')
          ? `${CRM_HOST}${rawCover.startsWith('/') ? rawCover : `/${rawCover}`}`
          : rawCover)
      : '';
    const coverPhotoIndex = Number.isInteger(ficha.coverPhotoIndex) && ficha.coverPhotoIndex >= 0 && ficha.coverPhotoIndex < images.length
      ? ficha.coverPhotoIndex
      : (normalizedCover
          ? (() => {
              const clean = normalizedCover.split('?')[0];
              const idx = images.findIndex((img) => typeof img === 'string' && img.split('?')[0] === clean);
              return idx >= 0 ? idx : null;
            })()
          : (images.length > 0 ? 0 : null));
    const coverImage =
      (coverPhotoIndex !== null && images[coverPhotoIndex]) ||
      normalizedCover ||
      images[0] ||
      '';
    const coverUpdatedAt = ficha.coverUpdatedAt || ficha.updatedAt || ficha.createdAt || new Date().toISOString();

    return {
      id,
      code: rawCode,
      publicUrl,
      qrCodeUrl,
      title,
      type: tipo,
      transaction: tx,
      price,
      condoFee: Number(ficha.condominio || 0),
      iptu: Number(ficha.iptu || 0),
      city: cidade,
      neighborhood: bairro,
      address: endereco,
      bedrooms,
      bathrooms,
      suites,
      parkingSpots,
      vagasCarro,
      vagasMoto,
      area,
      description: desc,
      features,
      images,
      coverImage,
      coverPhotoIndex,
      coverUpdatedAt,
      featured: true, // Aparece em 'Imóveis em Destaque' no site
      status: siteStatus,
      statusComercial: statusCom,
      finalidadeImovel: finalidade,
      chaveNaImobiliaria: Boolean(ficha.chaveNaImobiliaria),
      fichaId: ficha.id,
      origemFicha: true,
      corretorResponsavel: ficha.corretorResponsavel || '',
      linkWhatsappCorretor: ficha.linkWhatsappCorretor || ficha.whatsappCorretor || '',
      nomeProprietario: ficha.nomeProprietario || '',
      telefoneProprietario: ficha.telefoneProprietario || '',
      createdAt: ficha.createdAt || new Date().toISOString()
    };
  };

  const hasLoadedCloudPropertiesRef = useRef(false);

  // Auto-fetch official registered properties from the cloud (/api/properties) to ensure all devices see all properties
  useEffect(() => {
    let isMounted = true;
    const fetchCloudProperties = async () => {
      try {
        const res = await fetch('/api/properties', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!Array.isArray(data) || data.length === 0) return;
        if (!isMounted) return;
        hasLoadedCloudPropertiesRef.current = true;

        // 1. Atualiza lista de properties do AppContext
        setProperties(prev => {
          const prevList = Array.isArray(prev) ? prev : [];
          const codeMap = new Map();
          data.forEach(p => {
            const key = (p.code || p.id || '').toUpperCase();
            if (key) codeMap.set(key, p);
          });
          prevList.forEach(p => {
            const key = (p.code || p.id || '').toUpperCase();
            if (key && !codeMap.has(key)) codeMap.set(key, p);
          });
          const merged = Array.from(codeMap.values());
          try {
            localStorage.setItem('araujo_portal_properties', JSON.stringify(merged));
            localStorage.setItem('araujo_imoveis_cadastrados', JSON.stringify(merged));
          } catch (e) {}
          return merged;
        });

        // 2. Salva fotos em IndexedDB
        data.forEach(prop => {
          if (prop && prop.id) {
            const imgs = Array.isArray(prop.images) && prop.images.length > 0 ? prop.images : (prop.photo ? [prop.photo] : []);
            if (imgs.length > 0) {
              savePhotosToIndexedDB(prop.id, imgs);
              if (prop.code) savePhotosToIndexedDB(prop.code, imgs);
            }
          }
        });

        // 3. Garante que fichasVisita fique 100% sincronizado com os imóveis publicados na nuvem (mesmas fotos e ordem do site)
        setFichasVisita(prev => {
          const list = Array.isArray(prev) ? [...prev] : [];
          const existingCodes = new Set(list.map(f => (f.codigoImovel || f.code || f.id || '').toUpperCase()));
          let changed = false;

          data.forEach(p => {
            const pCode = (p.code || p.codigoImovel || p.id || '').toUpperCase();
            if (pCode && existingCodes.has(pCode)) {
              const cloudImgs = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
              const idx = list.findIndex(f => (f.codigoImovel || f.code || f.id || '').toUpperCase() === pCode);
              if (idx >= 0 && cloudImgs.length > 0) {
                const localItem = list[idx];
                const localTs = localItem.updatedAt ? Date.parse(localItem.updatedAt) : 0;
                const cloudTs = p.updatedAt ? Date.parse(p.updatedAt) : 0;
                const localJustSaved = localTs > 0 && (Date.now() - localTs < 15000);
                const localImgs = Array.isArray(localItem.imagensImovel) && localItem.imagensImovel.length > 0
                  ? localItem.imagensImovel
                  : (Array.isArray(localItem.fotos) ? localItem.fotos : []);
                const imagesDiffer =
                  localImgs.length !== cloudImgs.length ||
                  localImgs.some((u, i) => u !== cloudImgs[i]);

                // Sincroniza fotos/dados da nuvem sempre que a nuvem for mais recente ou igual (nunca atropelando um salvamento acabado de fazer)
                if (!localJustSaved && imagesDiffer && (!localTs || !cloudTs || cloudTs >= localTs)) {
                  list[idx] = {
                    ...localItem,
                    tituloImovel: p.title || localItem.tituloImovel,
                    title: p.title || localItem.title,
                    valorImovel: Number(p.price || localItem.valorImovel || 0),
                    statusComercial: p.statusComercial || p.status || localItem.statusComercial,
                    chaveNaImobiliaria: typeof p.chaveNaImobiliaria === 'boolean' ? p.chaveNaImobiliaria : localItem.chaveNaImobiliaria,
                    imagensImovel: cloudImgs,
                    fotos: cloudImgs,
                    images: cloudImgs,
                    photo: cloudImgs[0],
                    updatedAt: p.updatedAt || localItem.updatedAt,
                  };
                  changed = true;
                }
              }
            }
            if (pCode && !existingCodes.has(pCode)) {
              existingCodes.add(pCode);
              changed = true;
              list.push({
                id: p.fichaId || `ficha_${pCode.toLowerCase()}`,
                codigoImovel: p.code || pCode,
                code: p.code || pCode,
                tituloImovel: p.title || `${p.type} no ${p.neighborhood} - ${p.city}`,
                title: p.title,
                tipoImovel: p.type || 'Casa',
                tipo: p.type || 'Casa',
                usoImovel: 'Residencial',
                finalidadeImovel: p.transaction === 'comprar' ? 'Para venda' : 'Para locação',
                statusComercial: p.status || 'Disponível para locação',
                status: p.status || 'Disponível',
                bairroImovel: p.neighborhood || 'Centro',
                bairro: p.neighborhood || 'Centro',
                enderecoImovel: p.address || '',
                endereco: p.address || '',
                cidadeImovel: p.city || 'Caratinga',
                cidade: p.city || 'Caratinga',
                nomeProprietario: p.nomeProprietario || 'Proprietário a Definir',
                telefoneProprietario: p.telefoneProprietario || '',
                valorImovel: Number(p.price || 0),
                valorPretendidoAluguel: Number(p.price || 0),
                valorPretendidoVenda: Number(p.price || 0),
                valorCondominio: Number(p.condoFee || 0),
                iptu: Number(p.iptu || 0),
                quartos: String(p.bedrooms || '0'),
                banheiros: String(p.bathrooms || '0'),
                suites: String(p.suites || '0'),
                vagas: String(p.parkingSpots || '0'),
                vagasCarro: p.vagasCarro !== undefined ? Number(p.vagasCarro) : (Number(p.parkingSpots) || 0),
                vagasMoto: p.vagasMoto !== undefined ? Number(p.vagasMoto) : 0,
                areaConstruida: String(p.area || ''),
                areaTotal: String(p.area || ''),
                caracteristicasDiferenciais: Array.isArray(p.features) ? p.features : [],
                descricaoGeral: p.description || '',
                imagensImovel: Array.isArray(p.images) ? p.images : [],
                fotos: Array.isArray(p.images) ? p.images : [],
                images: Array.isArray(p.images) ? p.images : [],
                photo: p.coverImage || (Array.isArray(p.images) && p.images[0]) || '',
                coverImage: p.coverImage || '',
                coverPhotoIndex: Number.isInteger(p.coverPhotoIndex) ? p.coverPhotoIndex : null,
                coverUpdatedAt: p.coverUpdatedAt || p.updatedAt || '',
                publicarNoSite: p.publicarNoSite !== false,
                chaveNaImobiliaria: Boolean(p.chaveNaImobiliaria),
                corretorResponsavel: p.corretorResponsavel || 'Marcelo',
                origemCadastroImovel: true,
                createdAt: p.createdAt || new Date().toISOString(),
                updatedAt: p.updatedAt || p.createdAt || new Date().toISOString()
              });
            } else if (pCode && p.coverImage) {
              const idx = list.findIndex(f => (f.codigoImovel || f.code || f.id || '').toUpperCase() === pCode);
              if (idx >= 0) {
                const localItem = list[idx];
                const cloudTs = Date.parse(p.coverUpdatedAt || p.updatedAt || '') || 0;
                const localTs = Date.parse(localItem.coverUpdatedAt || '') || 0;
                if (!localItem.coverImage || cloudTs > localTs) {
                  list[idx] = {
                    ...localItem,
                    coverImage: p.coverImage,
                    coverPhotoIndex: Number.isInteger(p.coverPhotoIndex) ? p.coverPhotoIndex : localItem.coverPhotoIndex,
                    coverUpdatedAt: p.coverUpdatedAt || p.updatedAt || localItem.coverUpdatedAt || '',
                    photo: p.coverImage || localItem.photo
                  };
                  changed = true;
                }
              }
            }
          });

          if (changed) {
            try {
              localStorage.setItem('crmbase_fichas_visita', JSON.stringify(list));
              localStorage.setItem('araujo_fichas_visita', JSON.stringify(list));
            } catch (e) {}
            return list;
          }
          return prev;
        });
      } catch (err) {
        console.warn("Erro ao buscar imóveis cadastrados da nuvem:", err);
      }
    };

    fetchCloudProperties();
    window.addEventListener('focus', fetchCloudProperties);
    const propInterval = setInterval(fetchCloudProperties, 30000);
    return () => {
      isMounted = false;
      window.removeEventListener('focus', fetchCloudProperties);
      clearInterval(propInterval);
    };
  }, []);

  // Nota: a sincronização com o site oficial ocorre explicitamente ao salvar/editar/excluir um imóvel
  // (evitando que abas antigas sobrescrevam a nuvem automaticamente em segundo plano).

  // Fetch provisional/new fichas submitted by clients on the official website (www.araujoimoveiscaratinga.com.br/anunciar)
  useEffect(() => {
    const fetchCloudFichas = async () => {
      try {
        let incomingFichas = [];
        try {
          const res = await fetch('/api/properties?type=fichas', { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) {
              incomingFichas = data;
            }
          }
        } catch {}

        if (incomingFichas.length === 0) {
          try {
            const ptrRes = await fetch('https://keyvalue.immanuel.co/api/KeyVal/GetValue/araujo_imoveis_crm_users_v2/araujo_properties_store_ptr', { cache: 'no-store' });
            if (ptrRes.ok) {
              const raw = await ptrRes.text();
              if (raw && raw !== '""' && raw !== '"null"') {
                const clean = raw.replace(/"/g, '').replace(/-/g, '+').replace(/_/g, '/');
                const padded = clean + '='.repeat((4 - clean.length % 4) % 4);
                const url = atob(padded);
                if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
                  const dataRes = await fetch(url, { cache: 'no-store' });
                  if (dataRes.ok) {
                    const cloudJson = await dataRes.json();
                    const deletedSet = new Set(cloudJson?.deletedFichaIds || []);
                    if (Array.isArray(cloudJson?.fichas)) {
                      incomingFichas = cloudJson.fichas.filter(f => f && f.id && !deletedSet.has(f.id));
                    }
                  }
                }
              }
            }
          } catch {}
        }

        if (incomingFichas.length > 0) {
          const deletedRaw = localStorage.getItem('crmbase_deleted_fichas');
          const localDeletedSet = new Set(safeJsonParse(deletedRaw, []));
          localDeletedSet.add('ficha_site_teste');

          setFichasVisita(prev => {
            const localList = Array.isArray(prev) ? prev : [];
            const localMap = new Map();
            localList.forEach(f => {
              if (f && f.id) localMap.set(f.id, f);
            });

            let hasNewOrUpdated = false;
            const newEntries = [];

            for (const remoteFicha of incomingFichas) {
              if (!remoteFicha || !remoteFicha.id) continue;
              if (localDeletedSet.has(remoteFicha.id)) continue;
              if (remoteFicha.nomeProprietario === 'Carlos Araújo' || remoteFicha.id === 'ficha_site_teste') continue;
              if (!localMap.has(remoteFicha.id)) {
                hasNewOrUpdated = true;
                newEntries.push(remoteFicha);
              }
            }

            if (!hasNewOrUpdated) return localList;
            return [...newEntries, ...localList];
          });
        }
      } catch (err) {
        console.warn("Erro ao buscar fichas provisórias do site:", err);
      }
    };

    fetchCloudFichas();
    window.addEventListener('focus', fetchCloudFichas);
    return () => {
      window.removeEventListener('focus', fetchCloudFichas);
    };
  }, []);

  // Fetch real-time demands & search queries captured from the official site (www.araujoimoveiscaratinga.com.br)
  useEffect(() => {
    const fetchCloudDemandas = async () => {
      try {
        let incomingDemandas = [];
        try {
          const res = await fetch('/api/properties?type=demandas', { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) {
              incomingDemandas = data;
            }
          }
        } catch {}

        if (incomingDemandas.length === 0) {
          try {
            const ptrRes = await fetch('https://keyvalue.immanuel.co/api/KeyVal/GetValue/araujo_imoveis_crm_users_v2/araujo_properties_store_ptr', { cache: 'no-store' });
            if (ptrRes.ok) {
              const raw = await ptrRes.text();
              if (raw && raw !== '""' && raw !== '"null"') {
                const clean = raw.replace(/"/g, '').replace(/-/g, '+').replace(/_/g, '/');
                const padded = clean + '='.repeat((4 - clean.length % 4) % 4);
                const url = atob(padded);
                if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
                  const dataRes = await fetch(url, { cache: 'no-store' });
                  if (dataRes.ok) {
                    const cloudJson = await dataRes.json();
                    const deletedSet = new Set(cloudJson?.deletedDemandaIds || []);
                    if (Array.isArray(cloudJson?.demandas)) {
                      incomingDemandas = cloudJson.demandas.filter(d => d && d.id && !deletedSet.has(d.id));
                    }
                  }
                }
              }
            }
          } catch {}
        }

        if (incomingDemandas.length > 0) {
          const deletedRaw = localStorage.getItem('araujo_deleted_demandas');
          const localDeletedSet = new Set(safeJsonParse(deletedRaw, []));
          localDeletedSet.add('demanda_1');
          localDeletedSet.add('demanda_2');
          localDeletedSet.add('demanda_3');
          localDeletedSet.add('DL-1040');
          localDeletedSet.add('DL-1041');
          localDeletedSet.add('DL-1042');

          setDemandasLocacao(prev => {
            const localList = (Array.isArray(prev) ? prev : []).filter(d => 
              d && !localDeletedSet.has(d.id) && !localDeletedSet.has(d.codigo)
            );
            const localMap = new Map();
            localList.forEach(d => {
              if (d && d.id) localMap.set(d.id, d);
              if (d && d.codigo) localMap.set(d.codigo, d);
            });

            let hasNewOrUpdated = false;
            const newEntries = [];

            for (const remote of incomingDemandas) {
              if (!remote || !remote.id) continue;
              if (localDeletedSet.has(remote.id) || localDeletedSet.has(remote.codigo)) continue;
              if (!localMap.has(remote.id) && !localMap.has(remote.codigo)) {
                hasNewOrUpdated = true;
                newEntries.push(remote);
              }
            }

            if (!hasNewOrUpdated) return localList;
            return [...newEntries, ...localList];
          });
        }
      } catch (err) {
        console.warn("Erro ao buscar demandas de locação da nuvem:", err);
      }
    };

    fetchCloudDemandas();
    const interval = setInterval(fetchCloudDemandas, 20000);
    window.addEventListener('focus', fetchCloudDemandas);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', fetchCloudDemandas);
    };
  }, []);


  const registerActivityLog = (userName, actionText) => {
    const now = new Date();
    const newLog = {
      id: 'act_' + Date.now(),
      timestamp: now.toLocaleString('pt-BR'),
      createdAt: now.toISOString(),
      dateOnly: now.toISOString().split('T')[0],
      userName: userName || profile?.name || 'Usuário',
      action: actionText
    };
    setActivityLogs(prev => filterLogsFromToday([newLog, ...prev]));
  };

  const clearActivityLogs = () => {
    setActivityLogs([]);
    localStorage.setItem('araujo_portal_activity_logs', JSON.stringify([]));
  };

  const login = (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    // 1. Check against Portal Users list (Supports all 4 roles: Admin, Corretor, Proprietario, Inquilino)
    const matchedPortal = portalUsers.find(u =>
      (u.email || '').trim().toLowerCase() === cleanEmail &&
      (u.password || '').trim() === cleanPassword
    );
    if (matchedPortal) {
      setProfile({
        id: matchedPortal.id,
        name: matchedPortal.name,
        email: matchedPortal.email,
        role: matchedPortal.role,
        phone: matchedPortal.phone || '',
        avatar: matchedPortal.avatar || '',
        password: matchedPortal.password
      });
      setIsAuthenticated(true);
      localStorage.setItem('eloos_auth', 'true');
      const roleLabel = matchedPortal.role === 'proprietario' ? 'Proprietário' : 
                        matchedPortal.role === 'inquilino' ? 'Inquilino' :
                        (matchedPortal.role === 'Normal' || matchedPortal.role === 'Colaborador' || matchedPortal.role === 'Corretor') ? 'Corretor' : 'Administrador';
      registerActivityLog(`${matchedPortal.name} (${roleLabel})`, 'Fez login no sistema');
      return { success: true };
    }

    // 2. Check against global systemUsers list
    const matched = systemUsers.find(u =>
      (u.email || '').trim().toLowerCase() === cleanEmail &&
      (u.password || '').trim() === cleanPassword
    );
    if (matched) {
      const newProfile = {
        id: matched.id,
        name: matched.name,
        email: matched.email,
        role: isProtectedMasterUser(matched) ? 'Administrador' : ((matched.role === 'Normal' ? 'Colaborador' : matched.role) || 'Colaborador'),
        phone: matched.phone || '',
        avatar: matched.avatar || initialProfile.avatar,
        password: matched.password
      };
      setProfile(newProfile);
      setActiveModule('dashboard');
      setIsAuthenticated(true);
      localStorage.setItem('eloos_auth', 'true');
      registerActivityLog(matched.name, 'Fez login na plataforma');
      return { success: true };
    }

    // 3. Check against active profile fallback
    const activeEmail = (profile?.email || 'admin@admin.com').trim().toLowerCase();
    const activePassword = (profile?.password || 'admin').trim();
    if (cleanEmail === activeEmail && cleanPassword === activePassword) {
      setActiveModule('dashboard');
      setIsAuthenticated(true);
      localStorage.setItem('eloos_auth', 'true');
      registerActivityLog(`${profile.name || 'Admin User'} (${profile.role || 'Administrador'})`, 'Fez login na plataforma CRM');
      return { success: true };
    }

    return { success: false, message: 'Credenciais inválidas. Verifique seu e-mail e senha.' };
  };

  const [impersonatorProfile, setImpersonatorProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('eloos_admin_impersonator');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const saveImpersonatorIfInternal = (targetRole) => {
    const currentRole = String(profile?.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const nextRole = String(targetRole || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const isCurrentlyInternal = currentRole && currentRole !== 'proprietario' && currentRole !== 'inquilino';
    const isTargetPortal = nextRole === 'proprietario' || nextRole === 'inquilino';
    if (isCurrentlyInternal && isTargetPortal && !impersonatorProfile) {
      const backup = { profile, activeModule: activeModule || 'gestao-portais' };
      setImpersonatorProfile(backup);
      try {
        localStorage.setItem('eloos_admin_impersonator', JSON.stringify(backup));
      } catch {}
    }
  };

  const [impersonatedRole, setImpersonatedRole] = useState(null);

  const normalizeRoleKey = (roleStr) =>
    String(roleStr || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  const realAdminProfile = impersonatorProfile?.profile || profile;
  const realAdminRoleKey = normalizeRoleKey(realAdminProfile?.role);
  const isRealAdmin = Boolean(
    realAdminRoleKey === 'administrador' ||
    realAdminRoleKey === 'admin' ||
    isProtectedMasterUser(realAdminProfile)
  );

  const effectiveRole = impersonatedRole || profile?.role || '';

  const stopRoleImpersonation = () => {
    setImpersonatedRole(null);
    if (impersonatorProfile) {
      exitPortalPreview();
    }
  };

  const startRoleImpersonation = (targetRole, targetUser = null) => {
    if (!isRealAdmin) return;
    const key = normalizeRoleKey(targetRole);
    if (!key || key === 'administrador' || key === 'admin') {
      stopRoleImpersonation();
      return;
    }

    if (key === 'proprietario' || key === 'inquilino') {
      const label = key === 'inquilino' ? 'Inquilino' : 'Proprietário';
      setImpersonatedRole(label);
      if (targetUser && typeof targetUser === 'object') {
        quickLoginPortal({ ...targetUser, role: key });
      } else {
        quickLoginPortal(key);
      }
      return;
    }

    // Colaborador / Normal: volta da prévia de portal se necessário e aplica o cargo em modo visualização
    if (impersonatorProfile) {
      exitPortalPreview();
    }
    setImpersonatedRole('Colaborador');
    const restrictedForCollaborator = new Set([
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
    if (restrictedForCollaborator.has(activeModule)) {
      setActiveModule('dashboard');
    }
  };

  const exitPortalPreview = () => {
    setImpersonatedRole(null);
    let backup = impersonatorProfile;
    if (!backup) {
      try {
        const saved = localStorage.getItem('eloos_admin_impersonator');
        if (saved) backup = JSON.parse(saved);
      } catch {}
    }
    const adminFallback =
      backup?.profile ||
      systemUsers.find(u => {
        const r = String(u?.role || '').toLowerCase();
        return r === 'administrador' || r === 'admin';
      }) ||
      initialProfile;
    setProfile(adminFallback);
    setActiveModule(backup?.activeModule || 'gestao-portais');
    setIsAuthenticated(true);
    localStorage.setItem('eloos_auth', 'true');
    setImpersonatorProfile(null);
    try {
      localStorage.removeItem('eloos_admin_impersonator');
    } catch {}
  };

  const quickLoginPortal = (roleOrUser) => {
    if (roleOrUser && typeof roleOrUser === 'object') {
      saveImpersonatorIfInternal(roleOrUser.role);
      setProfile(roleOrUser);
      setIsAuthenticated(true);
      localStorage.setItem('eloos_auth', 'true');
      const roleName = (roleOrUser.role || '').toLowerCase().includes('inquilino') ? 'Inquilino' : 'Proprietário';
      registerActivityLog(`${roleOrUser.name || 'Usuário'} (${roleName})`, `Fez login no Portal`);
      return;
    }

    if (typeof roleOrUser === 'string') {
      const foundUser = portalUsers.find(u => u.id === roleOrUser || (u.email || '').toLowerCase() === roleOrUser.toLowerCase());
      if (foundUser) {
        saveImpersonatorIfInternal(foundUser.role);
        setProfile(foundUser);
        setIsAuthenticated(true);
        localStorage.setItem('eloos_auth', 'true');
        const roleName = (foundUser.role || '').toLowerCase().includes('inquilino') ? 'Inquilino' : 'Proprietário';
        registerActivityLog(`${foundUser.name || 'Usuário'} (${roleName})`, `Fez login no Portal`);
        return;
      }

      if (roleOrUser === 'proprietario') {
        saveImpersonatorIfInternal('proprietario');
        const user = portalUsers.find(u => u.role === 'proprietario') || { id: 'user_proprietario', name: 'Proprietário', email: 'proprietario@portal.com', role: 'proprietario' };
        setProfile(user);
        setIsAuthenticated(true);
        localStorage.setItem('eloos_auth', 'true');
        registerActivityLog(`${user.name} (Proprietário)`, 'Fez login no Portal do Proprietário');
      } else if (roleOrUser === 'inquilino') {
        saveImpersonatorIfInternal('inquilino');
        const user = portalUsers.find(u => u.role === 'inquilino') || { id: 'user_inquilino', name: 'Inquilino', email: 'inquilino@portal.com', role: 'inquilino' };
        setProfile(user);
        setIsAuthenticated(true);
        localStorage.setItem('eloos_auth', 'true');
        registerActivityLog(`${user.name} (Inquilino)`, 'Fez login no Portal do Inquilino');
      } else if (roleOrUser === 'corretor') {
        const user = portalUsers.find(u => u.role === 'Normal' || u.role === 'Colaborador' || u.role === 'Corretor') || { id: 'user_corretor', name: 'Corretor', email: 'corretor@portal.com', role: 'Colaborador' };
        setProfile(user);
        setIsAuthenticated(true);
        localStorage.setItem('eloos_auth', 'true');
        registerActivityLog(`${user.name} (Corretor)`, 'Fez login no CRM (Visão Corretor)');
      } else {
        const user = portalUsers.find(u => u.role === 'Administrador' || u.role === 'admin') || profile || { id: 'user_admin', name: 'Administrador', email: 'admin@portal.com', role: 'Administrador' };
        setProfile(user);
        setIsAuthenticated(true);
        localStorage.setItem('eloos_auth', 'true');
        registerActivityLog(`${user.name} (Administrador)`, 'Fez login no CRM Interno (Admin)');
      }
    }
  };

  const authorizeMaintenance = (requestId, decision, note) => {
    setMaintenanceRequests(prev => prev.map(req => {
      if (req.id === requestId) {
        const newStatus = decision === 'AUTORIZADO' ? 'Autorizado' : (decision === 'RECUSADO' ? 'Orçamento Recusado' : 'Aguardando Informações');
        return {
          ...req,
          status: newStatus,
          decision: decision,
          decisionDate: new Date().toLocaleString('pt-BR'),
          decisionNote: note || ''
        };
      }
      return req;
    }));
    registerActivityLog(profile?.name || 'Proprietário', `${decision === 'AUTORIZADO' ? 'Autorizou' : 'Recusou/Questionou'} a manutenção (${requestId})`);
  };

  const createMaintenanceRequest = (data) => {
    const nextProtocolNum = maintenanceRequests.length + 343;
    const protocolStr = `MAN-${String(nextProtocolNum).padStart(6, '0')}`;
    const newReq = {
      id: 'maint_' + Date.now(),
      protocol: protocolStr,
      propertyId: data.propertyId || 'prop_1',
      propertyName: data.propertyName || 'Apartamento 302 - Edifício Horizonte',
      tenantId: profile?.id || 'user_inquilino',
      tenantName: profile?.name || 'Inquilino',
      ownerId: 'user_proprietario',
      ownerName: 'Proprietário',
      title: data.title || 'Solicitação de Reparo',
      category: data.category || 'Geral',
      description: data.description || '',
      requestDate: new Date().toLocaleString('pt-BR'),
      status: 'Solicitado',
      budgetValue: null,
      budgetSupplier: null,
      decision: null,
      decisionDate: null,
      scheduledDate: null,
      scheduledTime: null,
      attachments: data.attachments || []
    };
    setMaintenanceRequests(prev => [newReq, ...prev]);
    registerActivityLog(profile?.name || 'Inquilino', `Abriu chamada de manutenção protocolo ${protocolStr}`);
    return newReq;
  };

  const sendPortalMessage = (msg) => {
    const nowTs = Date.now();
    const newMsg = {
      id: 'msg_' + nowTs,
      senderId: msg.senderId || profile?.id || '',
      senderEmail: msg.senderEmail || profile?.email || '',
      senderRole: msg.senderRole || profile?.role || 'inquilino',
      senderName: msg.senderName || profile?.name || 'Usuário',
      recipientRole: msg.recipientRole || 'imobiliaria',
      recipientId: msg.recipientId || 'admin',
      recipientEmail: msg.recipientEmail || '',
      subject: msg.subject || 'Mensagem do Portal',
      body: msg.body || '',
      date: new Date().toLocaleString('pt-BR'),
      createdAt: new Date().toISOString(),
      timestamp: nowTs,
      read: false
    };
    setPortalMessages(prev => filterMessagesUnder30Days([newMsg, ...prev]));
    registerActivityLog(profile?.name || 'Usuário', `Enviou mensagem no portal: "${newMsg.subject}"`);
  };

  const deletePortalMessage = (msgId) => {
    setPortalMessages(prev => {
      const next = prev.filter(m => m.id !== msgId);
      localStorage.setItem('araujo_portal_messages', JSON.stringify(next));
      return next;
    });
  };

  const updateMaintenanceStatus = (requestId, newStatus, budgetValue, budgetSupplier, scheduledDate, scheduledTime) => {
    setMaintenanceRequests(prev => prev.map(req => {
      if (req.id === requestId) {
        return {
          ...req,
          status: newStatus || req.status,
          budgetValue: budgetValue !== undefined ? budgetValue : req.budgetValue,
          budgetSupplier: budgetSupplier !== undefined ? budgetSupplier : req.budgetSupplier,
          scheduledDate: scheduledDate !== undefined ? scheduledDate : req.scheduledDate,
          scheduledTime: scheduledTime !== undefined ? scheduledTime : req.scheduledTime
        };
      }
      return req;
    }));
    registerActivityLog(profile?.name || 'Imobiliária', `Atualizou status da manutenção ${requestId} para "${newStatus}"`);
  };

  const createPortalUser = (userData) => {
    if (userData.email) unmarkDeletedUser(userData.email);
    const newUser = {
      id: 'user_' + Date.now(),
      name: userData.name || 'Novo Usuário',
      email: userData.email || '',
      role: userData.role || 'proprietario',
      phone: userData.phone || '',
      avatar: userData.avatar || '',
      password: userData.password || '123456'
    };
    setPortalUsers(prev => [...prev, newUser]);
    setSystemUsers(prev => {
      if (prev.some(u => (u.email || '').toLowerCase() === (newUser.email || '').toLowerCase())) return prev;
      return [...prev, { ...newUser, status: 'Ativo' }];
    });
    registerActivityLog(profile?.name || 'Imobiliária', `Cadastrou usuário do portal: ${newUser.name} (${newUser.role})`);
    return newUser;
  };

  const deleteUser = (userId, userEmail = null) => {
    const idStr = (userId || '').toString();
    const emailStr = (userEmail || '').trim().toLowerCase();

    // Bloqueia qualquer tentativa de exclusão dos administradores mestres
    if (isProtectedMasterUser(emailStr) || isProtectedMasterUser(idStr)) {
      console.warn("[Segurança] Tentativa de excluir usuário mestre bloqueada:", emailStr || idStr);
      return;
    }

    // 1. Locate user in systemUsers or portalUsers to capture both id and email
    const allKnown = [...systemUsers, ...portalUsers];
    const foundUser = allKnown.find(u => 
      (idStr && (u.id || '').toString() === idStr) || 
      (emailStr && (u.email || '').trim().toLowerCase() === emailStr)
    );

    if (foundUser && isProtectedMasterUser(foundUser)) {
      console.warn("[Segurança] Usuário mestre possui imunidade permanente:", foundUser.email);
      return;
    }

    const targetId = (foundUser?.id || idStr || '').toString().toLowerCase();
    const targetEmail = (foundUser?.email || emailStr || '').trim().toLowerCase();

    // 2. Persist to crmbase_deleted_users tombstone list
    const currentDeleted = getDeletedUsers();
    const toAdd = [];
    if (targetId) toAdd.push(targetId);
    if (targetEmail) toAdd.push(targetEmail);
    const updatedDeleted = Array.from(new Set([...currentDeleted, ...toAdd]));
    try {
      localStorage.setItem('crmbase_deleted_users', JSON.stringify(updatedDeleted));
    } catch (e) {}

    // 3. Remove from systemUsers
    const nextSystem = systemUsers.filter(u => !isUserDeleted(u, updatedDeleted));
    setSystemUsersState(nextSystem);
    try {
      localStorage.setItem('crmbase_system_users', JSON.stringify(nextSystem));
    } catch (e) {}

    // 4. Remove from portalUsers
    const nextPortal = portalUsers.filter(u => !isUserDeleted(u, updatedDeleted));
    setPortalUsers(nextPortal);
    try {
      localStorage.setItem('araujo_portal_users', JSON.stringify(nextPortal));
    } catch (e) {}

    // 5. If this id or email belonged to a client, clear portal credentials and hide from Clientes list
    if (targetId || targetEmail) {
      setClients(prev => (prev || []).map(c => {
        const cId = String(c?.id || '').toLowerCase();
        const cEmail = (c?.email || '').trim().toLowerCase();
        const syntheticEmail = cId ? `${cId}@portal.com` : '';
        const matchesClient =
          (targetId && cId === targetId) ||
          (targetEmail && (cEmail === targetEmail || syntheticEmail === targetEmail));
        if (matchesClient) {
          return { ...c, email: '', role: '', password: '', removedFromClientes: true };
        }
        return c;
      }));
    }

    // 6. Remove apenas o usuário excluído na nuvem (sem sobrescrever cadastros de outros computadores)
    const delParams = new URLSearchParams();
    if (targetId) delParams.set('id', targetId);
    if (targetEmail) delParams.set('email', targetEmail);

    fetch(`/api/users?${delParams.toString()}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: targetId, email: targetEmail })
    }).catch(err => console.error("Error deleting user in cloud:", err));

    registerActivityLog(profile?.name || 'Administrador', `Excluiu o usuário ${foundUser?.name || targetEmail || targetId}`);
  };

  const deletePortalUser = (userId, userEmail = null) => {
    deleteUser(userId, userEmail);
  };

  const createProperty = (propData) => {
    const newProp = {
      id: 'prop_' + Date.now(),
      title: propData.title || 'Novo Imóvel',
      address: propData.address || '',
      shortAddress: propData.shortAddress || propData.address || '',
      photo: propData.photo || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=600&auto=format&fit=crop',
      status: propData.status || 'Disponível',
      ownerId: propData.ownerId || '',
      ownerName: propData.ownerName || 'Proprietário',
      currentTenantId: propData.currentTenantId || null,
      currentTenantName: propData.currentTenantName || null,
      rentValue: parseFloat(propData.rentValue) || 2000.00,
      admFeePercent: parseFloat(propData.admFeePercent) || 10,
      netEstimate: parseFloat(propData.rentValue) * (1 - (parseFloat(propData.admFeePercent) || 10) / 100) || 1800.00
    };
    setProperties(prev => [newProp, ...prev]);
    registerActivityLog(profile?.name || 'Imobiliária', `Cadastrou imóvel: ${newProp.title}`);
    return newProp;
  };

  const createContract = (contractData) => {
    const newCnt = {
      id: 'cnt_' + Date.now(),
      propertyId: contractData.propertyId,
      propertyName: contractData.propertyName,
      ownerId: contractData.ownerId,
      ownerName: contractData.ownerName,
      tenantId: contractData.tenantId,
      tenantName: contractData.tenantName,
      startDate: contractData.startDate || new Date().toISOString().split('T')[0],
      endDate: contractData.endDate || '2026-12-31',
      rentValue: parseFloat(contractData.rentValue) || 2000.00,
      admFeePercent: parseFloat(contractData.admFeePercent) || 10,
      adjustmentIndex: contractData.adjustmentIndex || 'IGP-M Anual',
      dueDateDay: parseInt(contractData.dueDateDay) || 10,
      status: 'Ativo',
      documents: [
        { id: 'doc_' + Date.now(), title: 'Contrato de Locação Assinado.pdf', type: 'Locação', date: new Date().toLocaleDateString('pt-BR'), size: '2.5 MB', url: '#' }
      ]
    };
    setContracts(prev => [newCnt, ...prev]);
    registerActivityLog(profile?.name || 'Imobiliária', `Gerou novo contrato de locação: ${newCnt.propertyName}`);
    return newCnt;
  };

  const recordTenantPayment = (recordId) => {
    setFinancialRecords(prev => prev.map(rec => {
      if (rec.id === recordId) {
        return {
          ...rec,
          tenantStatus: 'Pago',
          tenantPaymentDate: new Date().toLocaleDateString('pt-BR')
        };
      }
      return rec;
    }));
    registerActivityLog(profile?.name || 'Imobiliária', `Confirmou pagamento de aluguel (Reg: ${recordId})`);
  };

  const recordOwnerPayout = (recordId) => {
    setFinancialRecords(prev => prev.map(rec => {
      if (rec.id === recordId) {
        return {
          ...rec,
          ownerStatus: 'Pago',
          effectiveRepasseDate: new Date().toLocaleDateString('pt-BR'),
          receiptUrl: '#'
        };
      }
      return rec;
    }));
    registerActivityLog(profile?.name || 'Imobiliária', `Efetuou repasse financeiro ao proprietário (Reg: ${recordId})`);
  };

  const DEFAULT_INITIAL_SYSTEM_USERS = [
    {
      id: "u_1787097965702",
      name: "Marcelo",
      email: "marcaiasolucoes@gmail.com",
      role: "Administrador",
      status: "Ativo",
      password: "123456",
      color: "#3b82f6"
    },
    {
      id: "u_miguel_colaborador",
      name: "Miguel",
      email: "miguelmr.pessoal@gmail.com",
      role: "Administrador",
      status: "Ativo",
      password: "123456",
      color: "#10b981"
    }
  ];

  const [systemUsers, setSystemUsersState] = useState(() => {
    const saved = localStorage.getItem('crmbase_system_users');
    const deleted = getDeletedUsers();
    if (saved) {
      try {
        let parsed = JSON.parse(saved);
        // Filter out legacy default user accounts and deleted users
        parsed = parsed.filter(u => 
          u && u.email !== 'mqssolucao@gmail.com' && 
          u.email !== 'atg.contador@gmail.com' && 
          u.email !== 'miguelmr.business@gmail.com' &&
          u.id !== 'default_u2' && u.id !== 'default_u3' && u.id !== 'default_u4' && u.id !== 'u1' && u.id !== 'u3' && u.id !== 'u4' &&
          !isUserDeleted(u, deleted)
        );
        // Garante que Marcelo e Miguel estejam presentes como Administradores
        DEFAULT_INITIAL_SYSTEM_USERS.forEach(defU => {
          const idx = parsed.findIndex(u => (u.email || '').toLowerCase().trim() === defU.email.toLowerCase());
          if (idx === -1 && !isUserDeleted(defU, deleted)) {
            parsed.push(defU);
          } else if (idx >= 0) {
            parsed[idx] = { ...parsed[idx], role: 'Administrador', status: 'Ativo' };
          }
        });
        return parsed;
      } catch (e) {
        console.error("Error parsing system users", e);
      }
    }
    return DEFAULT_INITIAL_SYSTEM_USERS.filter(u => !isUserDeleted(u, deleted));
  });

  const setSystemUsers = (newUsersOrFn) => {
    setSystemUsersState(prev => {
      const nextRaw = typeof newUsersOrFn === 'function' ? newUsersOrFn(prev) : newUsersOrFn;
      const deleted = getDeletedUsers();
      let next = (nextRaw || []).filter(u => !isUserDeleted(u, deleted));
      // Garante imunidade e permanência de Marcelo e Miguel como Administradores
      DEFAULT_INITIAL_SYSTEM_USERS.forEach(defU => {
        const idx = next.findIndex(u => (u.email || '').toLowerCase().trim() === defU.email.toLowerCase());
        if (idx === -1) {
          next.push(defU);
        } else {
          next[idx] = { ...next[idx], role: 'Administrador', status: 'Ativo' };
        }
      });
      try {
        localStorage.setItem('crmbase_system_users', JSON.stringify(next));
      } catch (e) {
        console.error("Error saving users to localStorage:", e);
      }
      fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next)
      }).catch(err => console.error("Error saving users to cloud:", err));
      return next;
    });
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch(`/api/users?fresh=1&_t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const deleted = getDeletedUsers();
            const cleanCloudUsers = data.filter(u => !isUserDeleted(u, deleted));

            setSystemUsersState(() => {
              const mergedMap = new Map();

              // 1. Nuvem é a fonte de verdade global entre todos os computadores
              cleanCloudUsers.forEach(u => {
                if (u && (u.id || u.email)) {
                  const key = (u.email || u.id).toString().toLowerCase().trim();
                  mergedMap.set(key, u);
                }
              });

              // 2. Garante usuários mestres (Marcelo e Miguel) como Administradores ativos
              DEFAULT_INITIAL_SYSTEM_USERS.forEach(defU => {
                const key = defU.email.toLowerCase().trim();
                const existing = mergedMap.get(key);
                if (!existing && !isUserDeleted(defU, deleted)) {
                  mergedMap.set(key, defU);
                } else if (existing) {
                  mergedMap.set(key, { ...existing, role: 'Administrador', status: 'Ativo' });
                }
              });

              const mergedUsers = Array.from(mergedMap.values()).filter(u => !isUserDeleted(u, deleted));
              try {
                localStorage.setItem('crmbase_system_users', JSON.stringify(mergedUsers));
              } catch (e) {}

              return mergedUsers;
            });
          }
        }
      } catch (err) {
        console.error("Failed to fetch system users from cloud:", err);
      }
    };

    fetchUsers();
    const handleFocus = () => fetchUsers();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
    window.addEventListener('focus', fetchUsers);
    const userSyncInterval = setInterval(fetchUsers, 30000);
    return () => {
      window.removeEventListener('focus', fetchUsers);
      clearInterval(userSyncInterval);
    };
  }, []);

  // Semeadura única dos 2 contratos reais de locação (Patricia/Felipe e Genadir/Elisabeth)
  useEffect(() => {
    try {
      if (localStorage.getItem('araujo_seed_contracts_2026_v2') === 'true') return;
      const deleted = getDeletedUsers();

      const seedUsers = [
        {
          id: 'usr_prop_patricia_reis',
          name: 'Patricia Ribeiro Alves Reis',
          email: 'patricia.reis@araujoimoveis.com.br',
          phone: '(33) 99914-1089',
          cpf: '819.899.891-87',
          rg: '1.698.745 / SSP-DF',
          address: 'Rua Professor Olinto, nº 331, Casa, Caratinga-MG',
          role: 'Proprietário',
          status: 'Ativo',
          password: '819899',
          color: '#3b82f6'
        },
        {
          id: 'usr_inq_felipe_ferreira',
          name: 'Felipe José Ferreira',
          email: 'felipe.ferreira@araujoimoveis.com.br',
          phone: '(33) 99828-1437',
          cpf: '020.845.106-43',
          rg: 'MG-20.183.288 / SSP-MG',
          address: 'Rua Professor Olinto, nº 331, Apartamento 01, Nossa Senhora Aparecida, Caratinga-MG',
          role: 'Inquilino',
          status: 'Ativo',
          password: '020845',
          color: '#10b981'
        },
        {
          id: 'usr_prop_genadir_silva',
          name: 'Genadir Florentino da Silva',
          email: 'genadir.silva@araujoimoveis.com.br',
          phone: '',
          cpf: '058.493.436-01',
          rg: 'MG-13268271 SSP',
          address: 'Cabeceira do Jacutinga, s/n, Distrito de Santa Luzia, Caratinga-MG',
          role: 'Proprietário',
          status: 'Ativo',
          password: '058493',
          color: '#3b82f6'
        },
        {
          id: 'usr_inq_elisabeth_batalha',
          name: 'Elisabeth Carlos Batalha',
          email: 'elisabeth.batalha@araujoimoveis.com.br',
          phone: '',
          cpf: '565.385.966-49',
          rg: 'MG3690547 SSP',
          address: 'Rua Raimunda Lopes da Cunha, nº 125, Bairro Limoeiro, Caratinga-MG',
          spouse: 'Silvio das Dores Gonçalves de Sousa (CPF 041.830.916-75)',
          role: 'Inquilino',
          status: 'Ativo',
          password: '565385',
          color: '#10b981'
        }
      ].filter(u => !isUserDeleted(u, deleted));

      // 1. Adiciona em systemUsers e portalUsers
      setSystemUsersState(prev => {
        const list = Array.isArray(prev) ? [...prev] : [];
        let changed = false;
        seedUsers.forEach(su => {
          if (!list.some(u => (u.email || '').toLowerCase() === su.email.toLowerCase())) {
            list.push(su);
            changed = true;
          }
        });
        if (changed) {
          try { localStorage.setItem('crmbase_system_users', JSON.stringify(list)); } catch (e) {}
        }
        return changed ? list : prev;
      });

      setPortalUsers(prev => {
        const list = Array.isArray(prev) ? [...prev] : [];
        let changed = false;
        seedUsers.forEach(su => {
          if (!list.some(u => (u.email || '').toLowerCase() === su.email.toLowerCase())) {
            list.push(su);
            changed = true;
          }
        });
        return changed ? list : prev;
      });

      // 2. Adiciona os 2 imóveis alugados (vinculados à aba Clientes / Portal de Locação, NÃO publicados como disponíveis no site)
      // Obs: os 4 clientes ficam exclusivamente na aba Clientes (systemUsers/portalUsers); Prospectos recebe apenas leads do WhatsApp.
      const seedProperties = [
        {
          id: 'prop_loc_olinto_331',
          code: 'LOC-0001',
          codigoImovel: 'LOC-0001',
          title: 'Apartamento 01 (1º Andar) - Rua Professor Olinto, 331',
          type: 'Apartamento',
          transaction: 'alugar',
          finalidadeImovel: 'Para locação',
          address: 'Rua Professor Olinto, nº 331, Apartamento 01, Nossa Senhora Aparecida, Caratinga-MG',
          neighborhood: 'Nossa Senhora Aparecida',
          city: 'Caratinga',
          state: 'MG',
          rentValue: 1100,
          price: 1100,
          ownerId: 'usr_prop_patricia_reis',
          ownerName: 'Patricia Ribeiro Alves Reis',
          ownerEmail: 'patricia.reis@araujoimoveis.com.br',
          ownerPhone: '(33) 99914-1089',
          tenantId: 'usr_inq_felipe_ferreira',
          currentTenantId: 'usr_inq_felipe_ferreira',
          tenantName: 'Felipe José Ferreira',
          currentTenantName: 'Felipe José Ferreira',
          tenantEmail: 'felipe.ferreira@araujoimoveis.com.br',
          status: 'Alugado',
          statusComercial: 'Alugado',
          publicarNoSite: false,
          description: 'Apartamento residencial no 1º andar com pintura nova. Contrato de 30 meses (01/12/2025 a 01/06/2028).'
        },
        {
          id: 'prop_loc_limoeiro_125',
          code: 'LOC-0002',
          codigoImovel: 'LOC-0002',
          title: 'Apartamento 1º Andar c/ Garagem - Rua Raimunda Lopes da Cunha, 125',
          type: 'Apartamento',
          transaction: 'alugar',
          finalidadeImovel: 'Para locação',
          address: 'Rua Raimunda Lopes da Cunha, nº 125, Bairro Limoeiro, Caratinga-MG',
          neighborhood: 'Limoeiro',
          city: 'Caratinga',
          state: 'MG',
          rentValue: 1300,
          price: 1300,
          ownerId: 'usr_prop_genadir_silva',
          ownerName: 'Genadir Florentino da Silva',
          ownerEmail: 'genadir.silva@araujoimoveis.com.br',
          ownerPhone: '',
          tenantId: 'usr_inq_elisabeth_batalha',
          currentTenantId: 'usr_inq_elisabeth_batalha',
          tenantName: 'Elisabeth Carlos Batalha',
          currentTenantName: 'Elisabeth Carlos Batalha',
          tenantEmail: 'elisabeth.batalha@araujoimoveis.com.br',
          status: 'Alugado',
          statusComercial: 'Alugado',
          publicarNoSite: false,
          description: 'Apartamento no 1º andar com garagem e entrada independente. Matrícula Municipal: 10514001240010. Contrato de 30 meses (01/08/2026 a 31/01/2029).'
        }
      ];

      setProperties(prev => {
        const list = Array.isArray(prev) ? [...prev] : [];
        let changed = false;
        seedProperties.forEach(sp => {
          if (!list.some(p => p.id === sp.id || p.code === sp.code)) {
            list.push(sp);
            changed = true;
          }
        });
        return changed ? list : prev;
      });

      // 4. Adiciona os 2 contratos ativos (Portal de Locação + Contratos & Assinaturas)
      const seedContracts = [
        {
          id: 'cnt_loc_patricia_felipe',
          contractNumber: 'LOC-2025-001',
          propertyId: 'prop_loc_olinto_331',
          propertyName: 'Apartamento 01 (1º Andar) - Rua Professor Olinto, 331 - Nossa Senhora Aparecida',
          ownerId: 'usr_prop_patricia_reis',
          ownerName: 'Patricia Ribeiro Alves Reis',
          ownerEmail: 'patricia.reis@araujoimoveis.com.br',
          tenantId: 'usr_inq_felipe_ferreira',
          tenantName: 'Felipe José Ferreira',
          tenantEmail: 'felipe.ferreira@araujoimoveis.com.br',
          startDate: '2025-12-01',
          endDate: '2028-06-01',
          durationMonths: 30,
          rentValue: 1100.00,
          admFeePercent: 10,
          adjustmentIndex: 'IGP-M / IPCA / INPC (maior índice anual)',
          dueDateDay: 10,
          guarantee: 'Sem garantia locatícia (1º aluguel pago antecipadamente)',
          status: 'Ativo',
          documents: [
            {
              id: 'doc_cnt_patricia_felipe',
              title: 'Contrato de Locação Residencial - Patricia Reis & Felipe Ferreira.pdf',
              type: 'Contrato de Locação Assinado Eletronicamente',
              date: '27/11/2025',
              size: '3 páginas',
              url: 'https://valida.ae/9c3bed2cd00fc7d1b977e45377b6e1eaca076438ac67bc943'
            }
          ]
        },
        {
          id: 'cnt_loc_genadir_elisabeth',
          contractNumber: 'LOC-2026-002',
          propertyId: 'prop_loc_limoeiro_125',
          propertyName: 'Apartamento 1º Andar c/ Garagem - Rua Raimunda Lopes da Cunha, 125 - Limoeiro',
          ownerId: 'usr_prop_genadir_silva',
          ownerName: 'Genadir Florentino da Silva',
          ownerEmail: 'genadir.silva@araujoimoveis.com.br',
          tenantId: 'usr_inq_elisabeth_batalha',
          tenantName: 'Elisabeth Carlos Batalha',
          tenantEmail: 'elisabeth.batalha@araujoimoveis.com.br',
          coTenantName: 'Silvio das Dores Gonçalves de Sousa',
          startDate: '2026-08-01',
          endDate: '2029-01-31',
          durationMonths: 30,
          rentValue: 1300.00,
          admFeePercent: 10,
          adjustmentIndex: 'IGP-M / IPC-R (anual — próximo em Julho/2027)',
          dueDateDay: 10,
          guarantee: 'Fiadores Solidários: Élcio Batalha Junior, Cleide Ana Alves e Batalha e Ana Lucia Batalha',
          status: 'Ativo',
          documents: [
            {
              id: 'doc_cnt_genadir_elisabeth',
              title: 'Contrato de Locação - Genadir Silva & Elisabeth Batalha.pdf',
              type: 'Contrato de Locação Assinado',
              date: '29/07/2026',
              size: '9 páginas',
              url: '#'
            }
          ]
        }
      ];

      setContracts(prev => {
        const list = Array.isArray(prev) ? [...prev] : [];
        let changed = false;
        seedContracts.forEach(sc => {
          if (!list.some(c => c.id === sc.id)) {
            list.push(sc);
            changed = true;
          }
        });
        return changed ? list : prev;
      });

      setImoveisContratos(prev => {
        const list = Array.isArray(prev) ? [...prev] : [];
        let changed = false;
        seedContracts.forEach(sc => {
          if (!list.some(c => c.id === sc.id)) {
            list.push({
              id: sc.id,
              numeroContrato: sc.contractNumber,
              imovelCodigo: sc.propertyId === 'prop_loc_olinto_331' ? 'LOC-0001' : 'LOC-0002',
              imovelTitulo: sc.propertyName,
              tipo: 'Locação Residencial',
              proprietario: sc.ownerName,
              cliente: sc.tenantName,
              valor: sc.rentValue,
              dataInicio: sc.startDate,
              dataFim: sc.endDate,
              statusAssinatura: 'Assinado',
              status: 'Ativo'
            });
            changed = true;
          }
        });
        return changed ? list : prev;
      });

      // 5. Adiciona lançamentos financeiros do mês vigente (12/2026)
      const seedFinancials = [
        {
          id: 'fin_real_olinto_122026',
          contractId: 'cnt_loc_patricia_felipe',
          propertyId: 'prop_loc_olinto_331',
          propertyName: 'Apto 01 - Rua Professor Olinto, 331 (N. Sra. Aparecida)',
          ownerId: 'usr_prop_patricia_reis',
          ownerName: 'Patricia Ribeiro Alves Reis',
          ownerEmail: 'patricia.reis@araujoimoveis.com.br',
          tenantId: 'usr_inq_felipe_ferreira',
          tenantName: 'Felipe José Ferreira',
          tenantEmail: 'felipe.ferreira@araujoimoveis.com.br',
          competence: '12/2026',
          dueDate: '10/12/2026',
          grossRent: 1100.00,
          admFee: 110.00,
          netRepasse: 990.00,
          tenantStatus: 'Aguardando pagamento',
          ownerStatus: 'Pendente',
          predictedRepasseDate: '15/12/2026',
          pixKey: '21.477.727/0001-34'
        },
        {
          id: 'fin_real_limoeiro_122026',
          contractId: 'cnt_loc_genadir_elisabeth',
          propertyId: 'prop_loc_limoeiro_125',
          propertyName: 'Apto 1º Andar - Rua Raimunda Lopes da Cunha, 125 (Limoeiro)',
          ownerId: 'usr_prop_genadir_silva',
          ownerName: 'Genadir Florentino da Silva',
          ownerEmail: 'genadir.silva@araujoimoveis.com.br',
          tenantId: 'usr_inq_elisabeth_batalha',
          tenantName: 'Elisabeth Carlos Batalha',
          tenantEmail: 'elisabeth.batalha@araujoimoveis.com.br',
          competence: '12/2026',
          dueDate: '10/12/2026',
          grossRent: 1300.00,
          admFee: 130.00,
          netRepasse: 1170.00,
          tenantStatus: 'Aguardando pagamento',
          ownerStatus: 'Pendente',
          predictedRepasseDate: '15/12/2026',
          pixKey: '21.477.727/0001-34'
        }
      ];

      setFinancialRecords(prev => {
        const list = Array.isArray(prev) ? [...prev] : [];
        let changed = false;
        seedFinancials.forEach(sf => {
          if (!list.some(f => f.id === sf.id)) {
            list.push(sf);
            changed = true;
          }
        });
        return changed ? list : prev;
      });

      localStorage.setItem('araujo_seed_contracts_2026_v2', 'true');
    } catch (e) {
      console.warn('Erro ao semear clientes dos contratos:', e);
    }
  }, []);

  const [agentEnabled, setAgentEnabled] = useState(() => {
    return localStorage.getItem('eloos_lead_agent_enabled') === 'true';
  });

  const [agentRules, setAgentRules] = useState(() => {
    const saved = localStorage.getItem('eloos_lead_agent_rules');
    return safeJsonParse(saved, [
      {
        id: 'rule_1',
        name: 'Novo Lead → Contato Iniciado',
        empreendimento: 'Todos',
        conditionType: 'atendimento_iniciado',
        targetPipelineId: 'pessoal',
        targetColumnId: 'pessoal_em_andamento',
        priority: 1,
        enabled: true
      },
      {
        id: 'rule_2',
        name: 'Contato Iniciado → Qualificação',
        empreendimento: 'Todos',
        conditionType: 'interesse_demonstrado',
        targetPipelineId: 'contabil_fiscal',
        targetColumnId: 'contabil_a_fazer',
        priority: 2,
        enabled: true
      },
      {
        id: 'rule_3',
        name: 'Qualificação → Visita Agendada',
        empreendimento: 'Todos',
        conditionType: 'visita_agendada',
        targetPipelineId: 'contabil_fiscal',
        targetColumnId: 'contabil_em_andamento',
        priority: 3,
        enabled: true
      }
    ]);
  });

  const [auditLogs, setAuditLogs] = useState(() => {
    const saved = localStorage.getItem('eloos_lead_agent_audit_logs');
    return safeJsonParse(saved, []);
  });

  const [aiSuggestions, setAiSuggestions] = useState(() => {
    const saved = localStorage.getItem('eloos_lead_agent_suggestions');
    return safeJsonParse(saved, []);
  });

  const [agentSchedule, setAgentSchedule] = useState(() => {
    return localStorage.getItem('eloos_lead_agent_schedule') || '10s';
  });

  const [manualTriggerCount, setManualTriggerCount] = useState(0);

  // Multi-Instance WhatsApp Configuration State
  const [waInstances, setWaInstances] = useState(() => {
    const saved = localStorage.getItem('crmbase_wa_instances');
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Migra instância legada "CRM Base" para a nova instância ativa da Evolution API ("araujo-imoveis")
          const migrated = parsed.map(inst =>
            inst && (inst.instanceName === 'CRM Base' || inst.id === 'inst_primary') && inst.instanceName !== 'araujo-imoveis'
              ? { ...inst, name: 'Araújo Imóveis (Principal)', instanceName: 'araujo-imoveis', number: '553330400919' }
              : inst
          );
          return migrated;
        }
      } catch (e) {}
    }
    const defaultInst = {
      id: 'inst_primary',
      name: 'Araújo Imóveis (Principal)',
      instanceName: import.meta.env.VITE_EVO_INSTANCE_NAME || 'araujo-imoveis',
      number: '553330400919',
      status: 'DISCONNECTED'
    };
    return [defaultInst];
  });

  useEffect(() => {
    localStorage.setItem('crmbase_wa_instances', JSON.stringify(waInstances));
  }, [waInstances]);

  // Selected WhatsApp Instance Filter for views ('all' or specific instanceName)
  const [selectedInstanceFilter, setSelectedInstanceFilter] = useState(() => {
    return localStorage.getItem('crmbase_selected_instance_filter') || 'all';
  });

  useEffect(() => {
    localStorage.setItem('crmbase_selected_instance_filter', selectedInstanceFilter);
  }, [selectedInstanceFilter]);

  const addWaInstance = (instanceName, customLabel = '') => {
    if (!instanceName.trim()) return;
    const cleanName = instanceName.trim();
    const newInst = {
      id: `inst_${Date.now()}`,
      name: customLabel.trim() || cleanName,
      instanceName: cleanName,
      number: '',
      status: 'DISCONNECTED'
    };
    setWaInstances(prev => {
      if (prev.some(i => i.instanceName === cleanName)) return prev;
      return [...prev, newInst];
    });
  };

  const removeWaInstance = (instId) => {
    setWaInstances(prev => prev.filter(i => i.id !== instId));
    if (selectedInstanceFilter !== 'all') {
      setSelectedInstanceFilter('all');
    }
  };

  const EVO_CONFIG = {
    baseUrl: (import.meta.env.VITE_EVO_BASE_URL && !import.meta.env.VITE_EVO_BASE_URL.includes('marcasolucoes.com'))
      ? import.meta.env.VITE_EVO_BASE_URL
      : "https://araujo-imoveis-evolution-api.bscmk6.easypanel.host",
    apiKey: (import.meta.env.VITE_EVO_API_KEY && import.meta.env.VITE_EVO_API_KEY !== 'b49c63d8c361f2a13a28e56c3c3c19f9')
      ? import.meta.env.VITE_EVO_API_KEY
      : "429683C4C977415CAAFCCE10F7D57E11",
    tenant: import.meta.env.VITE_EVO_TENANT || "",
    instanceName: (waInstances && waInstances[0]?.instanceName) || import.meta.env.VITE_EVO_INSTANCE_NAME || 'araujo-imoveis',
    get encodedInstanceName() {
      return encodeURIComponent(this.instanceName);
    }
  };

  const fetchEvolution = async (path, options = {}) => {
    try {
      const res = await fetch(`/api/whatsapp?action=proxy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path,
          method: options.method || 'GET',
          body: options.body ? JSON.parse(options.body) : undefined
        })
      });
      return res;
    } catch (err) {
      console.error(`Error proxying Evolution API: ${path}`, err);
      throw err;
    }
  };

  // WhatsApp Integration status state (shared globally)
  const [waStatus, setWaStatus] = useState(() => {
    const saved = localStorage.getItem('crmbase_wa_status');
    return saved || 'DISCONNECTED';
  });

  // Triage synchronization status state (resets to false on page load / status change)
  const [waTriageSynced, setWaTriageSynced] = useState(false);
  const [waTriageSyncFinishedAt, setWaTriageSyncFinishedAt] = useState(0);

  const waTriageSyncedRef = useRef(false);
  const waTriageSyncFinishedAtRef = useRef(0);
  const lastSyncTimeRef = useRef(0);
  const lastActiveChatIdRef = useRef(null);

  useEffect(() => {
    waTriageSyncedRef.current = waTriageSynced;
  }, [waTriageSynced]);

  useEffect(() => {
    waTriageSyncFinishedAtRef.current = waTriageSyncFinishedAt;
  }, [waTriageSyncFinishedAt]);

  // Reset triage sync status and wipe WhatsApp prospects/chats when WhatsApp status changes to non-ONLINE
  useEffect(() => {
    if (waStatus !== 'ONLINE') {
      setWaTriageSynced(false);
      setWaTriageSyncFinishedAt(0);
      logToDisk(`waStatus changed to ${waStatus}. Resetting triage flags and clearing WhatsApp prospects/chat data.`);
      
      // Aba Prospectos só exibe leads que chegam pelo WhatsApp
      // Preserva kanbanCards (cards do Kanban são persistidos no backend e não devem ser apagados por oscilação de waStatus)
      setRawClients([]);
      setChats({});
      setUnreadChats([]);
      setChatsClearedTimestamps({});
      
      // Clear WhatsApp-specific localStorage databases (preservando eloos_kanban)
      localStorage.removeItem('eloos_clients');
      localStorage.removeItem('eloos_chats');
      localStorage.removeItem('eloos_chats_cleared_timestamps');
      localStorage.removeItem('crmbase_unread_chats');
      
      // Reset active chat
      setActiveChatClientId(null);
    }
  }, [waStatus]);

  // Unread chats tracking state (empty by default)
  const [unreadChats, setUnreadChats] = useState(() => {
    const saved = localStorage.getItem('crmbase_unread_chats');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('crmbase_unread_chats', JSON.stringify(unreadChats));
  }, [unreadChats]);

  // Keep a ref of activeChatClientId for async sync polling loop
  const activeChatClientIdRef = useRef(activeChatClientId);
  useEffect(() => {
    activeChatClientIdRef.current = activeChatClientId;
    if (activeChatClientId) {
      const clientMessages = chats[activeChatClientId] || [];
      const lastMsg = clientMessages[clientMessages.length - 1];
      const clientObj = clientsRef.current.find(c => c.id === activeChatClientId);
      
      const phone = clientObj?.phone || '';
      const suffix = phone.replace(/\D/g, '').slice(-8);

      const msgTs = (clientObj && clientObj.lastMessageTimestamp) ? clientObj.lastMessageTimestamp : Math.floor(Date.now() / 1000);
      const readTs = Math.max(msgTs, Math.floor(Date.now() / 1000));

      localStorage.setItem(`crmbase_read_ts_${activeChatClientId}`, readTs.toString());
      if (suffix) {
        localStorage.setItem(`crmbase_read_ts_${suffix}`, readTs.toString());
      }
      
      // Instantly remove from unread list
      setUnreadChats(prev => {
        const next = prev.filter(id => id !== activeChatClientId && (suffix ? id !== `c_wa_${suffix}` : true));
        localStorage.setItem('crmbase_unread_chats', JSON.stringify(next));
        return next;
      });
    }
  }, [activeChatClientId, chats]);

  const logToDisk = (message, level = 'INFO') => {
    console.log(`[${level}] ${message}`);
    /*
    fetch('/api/debug-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, level })
    }).catch(() => {});
    */
  };

  // Verify real WhatsApp connection status on mount and periodically
  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      try {
        logToDisk("checkStatus: starting status check");
        const res = await fetch(`/api/whatsapp?action=status&instance=${EVO_CONFIG.encodedInstanceName}`);
        logToDisk("checkStatus: response status=" + res.status + " ok=" + res.ok);
        if (res.ok && active) {
          const data = await res.json();
          const state = data?.instance?.state || data?.state || "close";
          logToDisk("checkStatus: instance state=" + state);
          if (state === "open") {
            setWaStatus("ONLINE");
          } else {
            setWaStatus(prev => (prev === "QR_CODE" || prev === "GENERATING_QR") ? prev : "DISCONNECTED");
          }
        } else if (active) {
          setWaStatus(prev => (prev === "QR_CODE" || prev === "GENERATING_QR") ? prev : "DISCONNECTED");
        }
      } catch (err) {
        logToDisk("checkStatus error: " + err.message, "ERROR");
        console.error("Erro ao checar status do WhatsApp no Context:", err);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000); // Check every 30 seconds
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // State refs to allow the background polling interval to read fresh values without rebuilding the timer
  const clientsRef = useRef(clients);
  const kanbanCardsRef = useRef(kanbanCards);
  const chatsRef = useRef(chats);
  const chatsClearedTimestampsRef = useRef(chatsClearedTimestamps);
  const agentRulesRef = useRef(agentRules);
  const aiSuggestionsRef = useRef(aiSuggestions);

  useEffect(() => { clientsRef.current = clients; }, [clients]);
  useEffect(() => { kanbanCardsRef.current = kanbanCards; }, [kanbanCards]);
  useEffect(() => { chatsRef.current = chats; }, [chats]);
  useEffect(() => { chatsClearedTimestampsRef.current = chatsClearedTimestamps; }, [chatsClearedTimestamps]);
  useEffect(() => { agentRulesRef.current = agentRules; }, [agentRules]);
  useEffect(() => { aiSuggestionsRef.current = aiSuggestions; }, [aiSuggestions]);



  // Extracts button reply ID from various WhatsApp message structures
  const getButtonReplyId = (msg) => {
    if (!msg || !msg.message) return null;
    const m = msg.message;
    if (m.buttonsResponseMessage?.selectedButtonId) {
      return m.buttonsResponseMessage.selectedButtonId;
    }
    if (m.templateButtonReplyMessage?.selectedId) {
      return m.templateButtonReplyMessage.selectedId;
    }
    if (m.interactiveResponseMessage?.button_reply?.id) {
      return m.interactiveResponseMessage.button_reply.id;
    }
    if (m.interactiveResponseMessage?.listReply?.id) {
      return m.interactiveResponseMessage.listReply.id;
    }
    if (m.listResponseMessage?.singleSelectReply?.selectedRowId) {
      return m.listResponseMessage.singleSelectReply.selectedRowId;
    }
    if (m.pollUpdateMessage?.vote?.selectedOptions?.[0]?.optionName) {
      return m.pollUpdateMessage.vote.selectedOptions[0].optionName;
    }
    if (m.pollUpdateMessage?.selectedOptions?.[0]?.optionName) {
      return m.pollUpdateMessage.selectedOptions[0].optionName;
    }
    if (m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
      try {
        const params = JSON.parse(m.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson);
        if (params.id) return params.id;
        if (params.selectedId) return params.selectedId;
      } catch (e) {}
    }
    return null;
  };



  // Fires n8n triage webhook with selected pipeline info.
  const fireTriageWebhook = (client, pipeline, clientId) => {
    const webhookUrl = localStorage.getItem('crmbase_ai_webhook_url') || '';
    if (!webhookUrl) return;
    fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'triage_completed',
        pipeline: pipeline,
        contact: {
          id: clientId,
          name: client ? client.name : '',
          phone: client ? client.phone : ''
        }
      })
    }).catch(err => console.error('fireTriageWebhook error:', err));
  };

  // Sends the local WhatsApp triage greeting menu directly from the CRM
  const triggerTriageGreetingLocal = (phone, jid = null) => {
    const isSdrEnabled = localStorage.getItem('crmbase_sdr_enabled') === 'true';
    if (!isSdrEnabled) {
      logToDisk("triggerTriageGreetingLocal: SDR agent is disabled in settings. Skipping.");
      return;
    }

    // In AI routing mode, the AI agent (n8n) handles all greetings and conversations.
    // The CRM only sends the static menu greeting in 'static' mode.
    const routeMode = localStorage.getItem('crmbase_sdr_route_mode') || 'disabled';
    if (!waTriageSyncedRef.current) {
      logToDisk("triggerTriageGreetingLocal: Sync not complete. Skipping greeting.");
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    const suffix = cleanPhone.slice(-8);
    const lastSentTimeStr = localStorage.getItem(`crmbase_triage_sent_time_${suffix}`);
    if (lastSentTimeStr) {
      const lastSentTime = parseInt(lastSentTimeStr, 10) || 0;
      const minutesDiff = (Date.now() - lastSentTime) / (1000 * 60);
      if (minutesDiff < 120) {
        // Already sent within 2 hours, skip to prevent spamming
        return;
      }
    }

    localStorage.setItem(`crmbase_triage_sent_time_${suffix}`, Date.now().toString());
    localStorage.setItem(`crmbase_triage_sent_${cleanPhone}`, '1');

    logToDisk(`triggerTriageGreetingLocal: Sending local triage greeting to ${cleanPhone}`);

    let recipientJid = jid;
    if (!recipientJid) {
      const numberOnly = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
      recipientJid = `${numberOnly}@s.whatsapp.net`;
    }

    let greetingText = localStorage.getItem('crmbase_sdr_welcome') || 'Olá, seja bem-vindo! Escolha seu atendimento:';

    if (routeMode === 'static') {
      let staticMapping = [];
      try {
        const saved = localStorage.getItem('crmbase_sdr_static_mapping');
        staticMapping = saved ? JSON.parse(saved) : [];
      } catch (e) {}
      
      if (staticMapping.length > 0) {
        let cols = [];
        try {
          const savedCols = localStorage.getItem('crmbase_columns');
          cols = savedCols ? JSON.parse(savedCols) : [];
        } catch (e) {}

        let pipes = [];
        try {
          const savedPipes = localStorage.getItem('crmbase_pipelines');
          pipes = savedPipes ? JSON.parse(savedPipes) : [];
        } catch (e) {}
        
        const optionsLines = staticMapping
          .filter(m => m.key && m.columnId)
          .map(m => {
            const col = cols.find(c => c.id === m.columnId);
            let displayName = m.columnId;
            if (col) {
              const pipe = pipes.find(p => p.id === col.pipelineId);
              displayName = pipe ? pipe.name : col.pipelineId;
            }
            return `${m.key} - ${displayName}`;
          });
        if (optionsLines.length > 0) {
          greetingText += '\n\n' + optionsLines.join('\n');
        }
      }
    }

    const body = {
      number: recipientJid,
      text: greetingText
    };

    fetchEvolution(`/message/sendText/${EVO_CONFIG.encodedInstanceName}`, {
      method: "POST",
      body: JSON.stringify(body)
    }).then(res => {
      if (!res.ok) console.error("Error sending local triage greeting:", res.statusText);
    }).catch(err => console.error("Network error sending local triage greeting:", err));
  };

  // Sends the local WhatsApp triage confirmation message directly from the CRM
  const sendTriageConfirmationLocal = (phone, jid = null, customText = null) => {
    if (!waTriageSyncedRef.current) {
      logToDisk("sendTriageConfirmationLocal: Sync not complete. Skipping confirmation.");
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    logToDisk(`sendTriageConfirmationLocal: Sending triage confirmation to ${cleanPhone}`);

    let recipientJid = jid;
    if (!recipientJid) {
      const numberOnly = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
      recipientJid = `${numberOnly}@s.whatsapp.net`;
    }

    const confirmationText = customText || localStorage.getItem('crmbase_sdr_transfer') || 
      `Prezado(a) cliente agradecemos seu contato.\n\nDeixe sua mensagem ou sua demanda que já já será atendido com toda a atenção e carinho de sempre.\n\nE se por preciso, fique à vontade para ligar em nosso WhatsApp que será um prazer falar com você.`;

    const body = {
      number: recipientJid,
      text: confirmationText
    };

    fetchEvolution(`/message/sendText/${EVO_CONFIG.encodedInstanceName}`, {
      method: "POST",
      body: JSON.stringify(body)
    }).then(res => {
      if (!res.ok) console.error("Error sending local triage confirmation:", res.statusText);
    }).catch(err => console.error("Network error sending local triage confirmation:", err));
  };

  // Parses user message or button replies and routes them to correct pipeline & creates Kanban card.
  const routeClientBasedOnChoice = (clientPhone, choiceText, buttonId, clientId = null, localNewClients = null) => {
    const isSdrEnabled = localStorage.getItem('crmbase_sdr_enabled') === 'true';
    if (!isSdrEnabled) return null;
    
    const routeMode = localStorage.getItem('crmbase_sdr_route_mode') || 'disabled';
    if (routeMode === 'disabled') return null;

    let targetColumnId = '';
    const cleanButtonId = buttonId ? buttonId.trim().toLowerCase() : '';
    const cleanChoiceText = choiceText ? choiceText.trim().toLowerCase() : '';

    let transitionText = '';

    if (routeMode === 'static') {
      let staticMapping = [];
      try {
        const saved = localStorage.getItem('crmbase_sdr_static_mapping');
        staticMapping = saved ? JSON.parse(saved) : [];
      } catch (e) {}

      const match = staticMapping.find(m => 
        (m.key && m.key.trim().toLowerCase() === cleanButtonId) ||
        (m.key && m.key.trim().toLowerCase() === cleanChoiceText)
      );
      if (match) {
        targetColumnId = match.columnId;
        transitionText = match.transitionMessage || '';
      }
    } else if (routeMode === 'ai') {
      let aiMapping = [];
      try {
        const saved = localStorage.getItem('crmbase_sdr_ai_mapping');
        aiMapping = saved ? JSON.parse(saved) : [];
      } catch (e) {}

      const lowWeightWords = ['ajuda', 'suporte', 'duvida', 'preciso', 'quero', 'favor', 'atendimento'];

      let bestMatch = null;
      let highestScore = -1;

      aiMapping.forEach(m => {
        if (!m.keywords) return;
        const keywordsList = m.keywords.split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
        
        let maxPositionalScoreForRule = 0;
        let genericMatchesCount = 0;
        let specificMatchesCount = 0;

        keywordsList.forEach((kw, posIdx) => {
          if (!kw) return;
          // Check if user message contains this keyword (or keyword contains user message for exact single words)
          const isMatched = cleanChoiceText.includes(kw) || cleanButtonId.includes(kw);
          if (isMatched) {
            // Positional weight: 1st keyword = 100, 2nd = 90, 3rd = 80, etc. (minimum 10)
            const posWeight = Math.max(10, 100 - (posIdx * 10));
            const isLowWeight = lowWeightWords.includes(kw);
            
            // Specific keywords get full positional weight + bonus for length; generic words get 5 points
            const finalScore = isLowWeight ? 5 : (posWeight + kw.length * 2);
            
            if (isLowWeight) {
              genericMatchesCount++;
            } else {
              specificMatchesCount++;
            }

            if (finalScore > maxPositionalScoreForRule) {
              maxPositionalScoreForRule = finalScore;
            }
          }
        });

        // Boost score if specific keywords were matched (to prevent generic rules like "ajuda" from overriding "documentos")
        const totalRuleScore = maxPositionalScoreForRule + (specificMatchesCount * 50) + genericMatchesCount;

        if (totalRuleScore > highestScore && totalRuleScore > 0) {
          highestScore = totalRuleScore;
          bestMatch = m;
        }
      });

      if (bestMatch && highestScore > 0) {
        targetColumnId = bestMatch.columnId;
        transitionText = bestMatch.transitionMessage || '';
      }
    }

    if (!targetColumnId) return null;

    let newStatus = 'Pessoal';
    let newTag = 'departamento_pessoal';

    try {
      const savedCols = localStorage.getItem('crmbase_columns');
      if (savedCols) {
        const cols = JSON.parse(savedCols);
        const matchedCol = cols.find(c => c.id === targetColumnId);
        if (matchedCol) {
          const savedPipes = localStorage.getItem('crmbase_pipelines');
          const pipes = savedPipes ? JSON.parse(savedPipes) : [];
          const matchedPipe = pipes.find(p => p.id === matchedCol.pipelineId);
          if (matchedPipe) {
            newStatus = matchedPipe.name;
            newTag = matchedPipe.id;
          }
        }
      }
    } catch (e) {}

    const cleanPhone = clientPhone.replace(/\D/g, '');
    const suffix = cleanPhone.slice(-8);
    const targetClientId = clientId || `c_wa_${suffix}`;

    // Idempotency: Route once in 2 hours to avoid duplicates/loops
    const lastRouteTimeStr = localStorage.getItem(`crmbase_triage_routed_time_${targetClientId}`) || 
                             localStorage.getItem(`crmbase_triage_routed_time_${suffix}`);
    if (lastRouteTimeStr) {
      const lastRouteTime = parseInt(lastRouteTimeStr, 10) || 0;
      const hoursDiff = (Date.now() - lastRouteTime) / (1000 * 60 * 60);
      if (hoursDiff < 2) {
        return null;
      }
    }

    localStorage.setItem(`crmbase_triage_routed_time_${targetClientId}`, Date.now().toString());
    localStorage.setItem(`crmbase_triage_routed_${targetClientId}`, '1');
    localStorage.setItem(`crmbase_triage_routed_time_${suffix}`, Date.now().toString());
    localStorage.setItem(`crmbase_triage_routed_${suffix}`, '1');

    logToDisk(`routeClientBasedOnChoice: Routing ${targetClientId} to ${newStatus} on column ${targetColumnId}`);

    // Update in-place in localNewClients if passed
    if (localNewClients) {
      const cIndex = localNewClients.findIndex(c => c.id === targetClientId || c.phone.replace(/\D/g, '').endsWith(suffix));
      if (cIndex !== -1) {
        localNewClients[cIndex].status = newStatus;
        const updatedTags = Array.isArray(localNewClients[cIndex].tags) ? [...localNewClients[cIndex].tags] : [];
        if (newTag && !updatedTags.includes(newTag)) {
          updatedTags.push(newTag);
        }
        localNewClients[cIndex].tags = updatedTags;
      }
    }

    // Update React state clients
    setClients(prevClients => {
      let hasChanges = false;
      const updated = prevClients.map(c => {
        const matchById = c.id === targetClientId;
        const matchByPhone = c.phone.replace(/\D/g, '').endsWith(suffix);
        if (matchById || matchByPhone) {
          if (c.status !== newStatus) {
            hasChanges = true;
            const updatedTags = Array.isArray(c.tags) ? [...c.tags] : [];
            if (newTag && !updatedTags.includes(newTag)) {
              updatedTags.push(newTag);
            }
            return { ...c, status: newStatus, tags: updatedTags };
          }
        }
        return c;
      });

      let clientName = clientPhone;
      if (localNewClients) {
        const found = localNewClients.find(c => c.id === targetClientId || c.phone.replace(/\D/g, '').endsWith(suffix));
        if (found) clientName = found.name;
      } else {
        const targetClient = updated.find(c => c.id === targetClientId || c.phone.replace(/\D/g, '').endsWith(suffix));
        if (targetClient) clientName = targetClient.name;
      }

      // Create Kanban Card dynamically with mapped columnId
      setKanbanCards(prevCards => {
        const exists = prevCards.some(card => card.clientId === targetClientId);
        if (!exists) {
          const newCard = {
            id: `k_wa_${suffix}`,
            clientId: targetClientId,
            title: `${clientName} - Novo Registro`,
            desc: `Cliente: ${clientName}\nTelefone: ${cleanPhone}\nCriado em: ${new Date().toLocaleString()}\nPipeline: ${newStatus}\nStatus Inicial: ${targetColumnId}\nConversa ID: ${targetClientId}\nResponsável: ${profile?.name || "Miguel Suporte"}\n\n(Roteado via triagem de departamento)`,
            column: targetColumnId,
            priority: "Média",
            date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            
            clientName: clientName,
            clientPhone: cleanPhone,
            createdAt: new Date().toISOString(),
            pipeline: newStatus,
            initialStatus: targetColumnId,
            conversaId: targetClientId,
            responsavel: profile?.name || "Miguel Suporte"
          };
          return [...prevCards, newCard];
        } else {
          return prevCards.map(card => {
            if (card.clientId === targetClientId) {
              return { 
                ...card, 
                column: targetColumnId,
                pipeline: newStatus,
                desc: `Cliente: ${clientName}\nTelefone: ${cleanPhone}\nCriado em: ${card.createdAt || new Date().toLocaleString()}\nPipeline: ${newStatus}\nStatus Inicial: ${targetColumnId}\nConversa ID: ${targetClientId}\nResponsável: ${profile?.name || "Miguel Suporte"}\n\n(Roteado via triagem de departamento)`
              };
            }
            return card;
          });
        }
      });

      const targetClient = updated.find(c => c.id === targetClientId || c.phone.replace(/\D/g, '').endsWith(suffix));
      // Only fire the triage webhook in 'static' mode.
      // In 'ai' mode the routing is silent/organizational — the AI continues the conversation.
      if (hasChanges && targetClient && routeMode !== 'ai') {
        fireTriageWebhook(targetClient, newStatus, targetClientId);
      }

      return updated;
    });

    // Send confirmation message only in 'static' menu mode.
    // In 'ai' mode the routing is silent — the AI agent continues the conversation naturally.
    if (routeMode !== 'ai') {
      let clientJid = null;
      if (localNewClients) {
        const found = localNewClients.find(c => c.id === targetClientId || c.phone.replace(/\D/g, '').endsWith(suffix));
        if (found) clientJid = found.jid;
      }
      sendTriageConfirmationLocal(cleanPhone, clientJid, transitionText);
    } else {
      logToDisk(`routeClientBasedOnChoice [ai mode]: Silent routing to ${newStatus}. AI continues the conversation.`);
    }

    return newStatus;
  };



  // Sync WhatsApp Chats and message histories from the Evolution API
  const syncWhatsAppChats = async () => {
    const now = Date.now();
    const activeChatChanged = activeChatClientId !== lastActiveChatIdRef.current;
    lastActiveChatIdRef.current = activeChatClientId;

    if (!activeChatChanged && (now - lastSyncTimeRef.current < 5000)) {
      logToDisk("syncWhatsAppChats: throttled, skipping (less than 5s since last sync)");
      return;
    }
    lastSyncTimeRef.current = now;

    logToDisk("syncWhatsAppChats: check, waStatus=" + waStatus);
    if (waStatus !== 'ONLINE') return;
    if (isSyncingRef.current) {
      logToDisk("syncWhatsAppChats: already syncing, skipping");
      return;
    }
    isSyncingRef.current = true;
    try {
      logToDisk("syncWhatsAppChats: fetching chats...");
      const res = await fetchEvolution(`/chat/findChats/${EVO_CONFIG.encodedInstanceName}`, { method: 'POST', body: JSON.stringify({}) });
      logToDisk("syncWhatsAppChats: findChats res ok=" + res.ok + ", status=" + res.status);
      if (!res.ok) {
        isSyncingRef.current = false;
        return;
      }
      const chatsData = await res.json();
      const serverChats = Array.isArray(chatsData) ? chatsData : [];
      logToDisk("syncWhatsAppChats: found " + serverChats.length + " chats on server");
      
      let clientsUpdated = false;
      let newClients = [...clientsRef.current];
      
      const clientsToAdd = [];
      const cardsToAdd = [];
      const jidsToUpdate = new Map();
      let chatsToUpdate = {};

      for (const chat of serverChats) {
        if (!chat.remoteJid) continue;
        
        // Extract real phone number, handling both normal JIDs and @lid multi-device IDs
        let rawPhone = chat.remoteJid.split('@')[0];
        if (chat.remoteJid.endsWith('@lid') && chat.lastMessage?.key?.remoteJidAlt) {
          rawPhone = chat.lastMessage.key.remoteJidAlt.split('@')[0];
        }
        const cleanJidPhone = rawPhone.replace(/\D/g, '');
        if (!cleanJidPhone) continue;

        const jidSuffix = cleanJidPhone.slice(-8);

        // Check if this chat is a WhatsApp Group (@g.us)
        const isGroupChatEntry = chat.remoteJid.includes('@g.us') || Boolean(chat.isGroup);

        // Check if client exists (for groups, match by exact JID first; for individuals, match by suffix)
        let clientIndex = newClients.findIndex(c => {
          if (isGroupChatEntry) {
            return c.jid === chat.remoteJid || (c.phone && c.phone.replace(/\D/g, '') === cleanJidPhone);
          }
          if (c.isGroup || (c.jid && c.jid.includes('@g.us'))) return false;
          const cPhone = c.phone ? c.phone.replace(/\D/g, '') : '';
          return cPhone.length >= 8 && cPhone.endsWith(jidSuffix);
        });

        // Fallback: Check by pushName if suffix matches failed (helps resolving LID duplication)
        if (clientIndex === -1) {
          const cleanPushName = chat.pushName ? chat.pushName.trim().toLowerCase() : '';
          const lastMsgPushName = chat.lastMessage?.pushName;
          const cleanLastMsgPushName = lastMsgPushName ? lastMsgPushName.trim().toLowerCase() : '';
          
          const isRealName = (name) => {
            if (!name) return false;
            const n = name.trim().toLowerCase();
            if (n === 'você' || n === 'voce' || n === 'sistema' || n === 'contato' || n === 'admin') return false;
            if (/^\d+$/.test(n.replace(/[\s\-\+\(\)]/g, ''))) return false;
            return n.length > 2;
          };

          if (isRealName(chat.pushName)) {
            clientIndex = newClients.findIndex(c => c.name && c.name.trim().toLowerCase() === cleanPushName);
          }
          if (clientIndex === -1 && isRealName(lastMsgPushName)) {
            clientIndex = newClients.findIndex(c => c.name && c.name.trim().toLowerCase() === cleanLastMsgPushName);
          }
        }

        let clientJid = chat.remoteJid;
        let clientId;
        const lastMsgId = chat.lastMessage?.id || chat.lastMessage?.key?.id || null;

        // Extract last message info from chat.lastMessage for displaying in list without history fetch
        let lastMsgText = "";
        let isEdit = false;
        let editedText = "";
        const msgType = chat.lastMessage?.messageType;
        
        if (msgType === "secretEncryptedMessage" || chat.lastMessage?.message?.secretEncryptedMessage) {
          isEdit = true;
        } else if (msgType === "protocolMessage" || chat.lastMessage?.message?.protocolMessage) {
          const pm = chat.lastMessage?.message?.protocolMessage || chat.lastMessage?.protocolMessage;
          if (pm?.key?.id && (pm?.editedMessage || pm?.type === 7)) {
            isEdit = true;
            const editedMsg = pm?.editedMessage;
            if (editedMsg) {
              editedText = editedMsg.conversation || 
                           editedMsg.extendedTextMessage?.text || 
                           editedMsg.imageMessage?.caption || 
                           editedMsg.videoMessage?.caption || 
                           "";
            }
          }
        }

        if (isEdit) {
          lastMsgText = editedText ? editedText : "📝 Mensagem editada";
        } else {
          if (chat.lastMessage?.message) {
            const msg = chat.lastMessage.message;
            lastMsgText = msg.conversation || 
                         msg.extendedTextMessage?.text || 
                         msg.imageMessage?.caption || 
                         msg.videoMessage?.caption || 
                         msg.buttonsResponseMessage?.selectedDisplayText ||
                         msg.buttonsResponseMessage?.selectedButtonId ||
                         msg.listResponseMessage?.title ||
                         msg.listResponseMessage?.singleSelectReply?.selectedRowId ||
                         msg.interactiveResponseMessage?.body?.text ||
                         msg.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson ||
                         msg.templateButtonReplyMessage?.selectedId ||
                         msg.pollUpdateMessage?.vote?.selectedOptions?.[0]?.optionName ||
                         msg.pollUpdateMessage?.selectedOptions?.[0]?.optionName ||
                         "";
          }
          if (!lastMsgText && chat.lastMessage) {
            const type = chat.lastMessage.messageType;
            if (type === "audioMessage") lastMsgText = "🔊 Áudio";
            else if (type === "imageMessage") lastMsgText = "📷 Imagem";
            else if (type === "videoMessage") lastMsgText = "🎥 Vídeo";
            else if (type === "documentMessage") lastMsgText = "📄 Documento";
            else if (type === "stickerMessage") lastMsgText = "👾 Figurinha";
            else lastMsgText = "Mensagem recebida";
          }
        }
        if (!lastMsgText) {
          lastMsgText = "Sem mensagens ainda.";
        }

        const timestampObj = chat.lastMessage?.messageTimestamp;
        const lastMsgTimestamp = typeof timestampObj === 'object' && timestampObj !== null
          ? (timestampObj.low || timestampObj.toNumber?.() || 0)
          : (timestampObj || 0);

        const lastMsgTime = lastMsgTimestamp 
          ? new Date(lastMsgTimestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
          : "";

        if (clientIndex === -1) {
          // Check if contact was deleted and should be ignored
          const deletedTimeStr = localStorage.getItem(`crmbase_deleted_contact_${cleanJidPhone.slice(-8)}`);
          if (deletedTimeStr) {
            const deletedTime = parseInt(deletedTimeStr, 10) || 0;
            if (lastMsgTimestamp <= deletedTime) {
              // Ignore this chat, do not recreate the client
              continue;
            } else {
              // They sent a new message! Remove the deleted flag
              localStorage.removeItem(`crmbase_deleted_contact_${cleanJidPhone.slice(-8)}`);
            }
          }

          // Create new client dynamically
          const lastMsgPushName = chat.lastMessage?.pushName;
          const cleanName = (
            (isGroupChatEntry ? (chat.subject || chat.name || chat.pushName) : chat.pushName) ||
            (lastMsgPushName && lastMsgPushName !== 'Você' ? lastMsgPushName : null) ||
            cleanJidPhone
          ).trim();
          
          clientId = isGroupChatEntry ? `c_wa_grp_${cleanJidPhone.slice(-10)}` : `c_wa_${cleanJidPhone.slice(-8)}`;

          let initialStatus = "Pessoal";
          let initialTag = isGroupChatEntry ? "Grupo WhatsApp" : "WhatsApp";

          let initialProfilePic = chat.profilePicUrl || chat.picture || chat.avatar || chat.profilePictureUrl || localStorage.getItem(`crmbase_pic_${cleanJidPhone}`) || localStorage.getItem(`crmbase_pic_${clientId}`) || "";
          
          const newClient = {
            id: clientId,
            name: cleanName,
            email: "",
            phone: cleanJidPhone,
            status: initialStatus,
            tags: [initialTag],
            origem: 'whatsapp',
            isGroup: isGroupChatEntry,
            createdAt: new Date().toISOString().split('T')[0],
            jid: clientJid,
            profilePicUrl: initialProfilePic,
            lastMessageText: lastMsgText,
            lastMessageTime: lastMsgTime,
            lastMessageTimestamp: lastMsgTimestamp
          };

          if (!initialProfilePic && cleanJidPhone) {
            fetchEvolution(`/chat/fetchProfilePictureUrl/${EVO_CONFIG.encodedInstanceName}`, {
              method: 'POST',
              body: JSON.stringify({ number: cleanJidPhone })
            }).then(r => r.ok ? r.json() : null).then(data => {
              const fetchedUrl = data?.profilePictureUrl || data?.picture || data?.url || data?.pictureUrl || data?.profilePicUrl;
              if (fetchedUrl) {
                localStorage.setItem(`crmbase_pic_${cleanJidPhone}`, fetchedUrl);
                localStorage.setItem(`crmbase_pic_${clientId}`, fetchedUrl);
                setClients(prev => prev.map(c => (c.id === clientId || c.phone?.endsWith(jidSuffix)) ? { ...c, profilePicUrl: fetchedUrl } : c));
              }
            }).catch(() => {});
          }

          newClients.push(newClient);
          clientsToAdd.push(newClient);
          clientsUpdated = true;
          logToDisk("syncWhatsAppChats: creating new client " + cleanName + " with ID " + clientId + " status " + initialStatus);
        } else {
          clientId = newClients[clientIndex].id;
          
          let clientModified = false;
          let updatedClient = { ...newClients[clientIndex] };

          if (isGroupChatEntry && !updatedClient.isGroup) {
            updatedClient.isGroup = true;
            clientModified = true;
          }

          const prevTimestamp = updatedClient.lastMessageTimestamp || 0;

          // Check if this existing client has a LID-like phone or JID, and this incoming chat is standard
          const existingPhoneIsLid = updatedClient.phone && updatedClient.phone.length > 12 && (updatedClient.phone.startsWith('2') || updatedClient.jid?.endsWith('@lid'));
          const incomingPhoneIsStandard = !cleanJidPhone.startsWith('2') && !clientJid.endsWith('@lid');

          if (existingPhoneIsLid && incomingPhoneIsStandard) {
            const oldId = updatedClient.id;
            const newId = `c_wa_${cleanJidPhone.slice(-8)}`;

            updatedClient.phone = cleanJidPhone;
            updatedClient.jid = clientJid;
            updatedClient.id = newId;
            clientId = newId;
            clientModified = true;

            logToDisk(`syncWhatsAppChats: Upgrading LID client ${oldId} to standard client ${newId} with phone ${cleanJidPhone}`);

            if (oldId !== newId) {
              chatsToUpdate[newId] = [
                ...(chatsToUpdate[newId] || []),
                ...(chatsToUpdate[oldId] || chatsRef.current[oldId] || [])
              ];
              delete chatsToUpdate[oldId];

              if (activeChatClientIdRef.current === oldId) {
                activeChatClientIdRef.current = newId;
                setActiveChatClientId(newId);
              }
            }
          }

          const isStandardJid = clientJid.endsWith('@s.whatsapp.net');
          const currentIsStandard = updatedClient.jid && updatedClient.jid.endsWith('@s.whatsapp.net');
          
          if (!updatedClient.jid || 
              (isStandardJid && !currentIsStandard) || 
              (isStandardJid && currentIsStandard && clientJid.length > updatedClient.jid.length) ||
              (lastMsgTimestamp > prevTimestamp) // Keep JID pointing to the most recently active chat (LID or Standard)
          ) {
            updatedClient.jid = clientJid;
            jidsToUpdate.set(clientId, clientJid);
            clientModified = true;
          }
          // Extract profile picture from chat object or fetch dynamically from Evolution API
          let profilePicUrl = chat.profilePicUrl || chat.picture || chat.avatar || chat.profilePictureUrl || "";
          
          if (!profilePicUrl) {
            const cachedPic = localStorage.getItem(`crmbase_pic_${cleanJidPhone}`) || localStorage.getItem(`crmbase_pic_${clientId}`);
            if (cachedPic) {
              profilePicUrl = cachedPic;
            } else if (cleanJidPhone) {
              // Asynchronously fetch profile picture from Evolution API
              fetchEvolution(`/chat/fetchProfilePictureUrl/${EVO_CONFIG.encodedInstanceName}`, {
                method: 'POST',
                body: JSON.stringify({ number: cleanJidPhone })
              }).then(r => r.ok ? r.json() : null).then(data => {
                const fetchedUrl = data?.profilePictureUrl || data?.picture || data?.url || data?.pictureUrl || data?.profilePicUrl;
                if (fetchedUrl) {
                  localStorage.setItem(`crmbase_pic_${cleanJidPhone}`, fetchedUrl);
                  localStorage.setItem(`crmbase_pic_${clientId}`, fetchedUrl);
                  setClients(prev => prev.map(c => (c.id === clientId || c.phone?.endsWith(jidSuffix)) ? { ...c, profilePicUrl: fetchedUrl } : c));
                }
              }).catch(() => {});
            }
          }

          if (profilePicUrl && updatedClient.profilePicUrl !== profilePicUrl) {
            updatedClient.profilePicUrl = profilePicUrl;
            clientModified = true;
          }
          // If client exists but their name is currently their phone number, update it to the pushName if available
          const lastMsgPushName = chat.lastMessage?.pushName;
          const cleanName = chat.pushName || (lastMsgPushName && lastMsgPushName !== 'Você' ? lastMsgPushName : null);
          if (cleanName && updatedClient.name === updatedClient.phone && updatedClient.name !== cleanName) {
            updatedClient.name = cleanName.trim();
            clientModified = true;
            logToDisk("syncWhatsAppChats: updating name to " + cleanName + " for existing client " + clientId + " from chat.lastMessage.pushName");
          }

          // Keep last message text, time, and timestamp synced on the client object for instant list display
          const clearedTimeForClient = chatsClearedTimestampsRef.current[clientId] || 0;
          if (clearedTimeForClient > 0 && lastMsgTimestamp <= clearedTimeForClient) {
            if (updatedClient.lastMessageText !== '') {
              updatedClient.lastMessageText = '';
              updatedClient.lastMessageTime = '';
              updatedClient.lastMessageTimestamp = 0;
              clientModified = true;
            }
          } else if (updatedClient.lastMessageTimestamp !== lastMsgTimestamp) {
            updatedClient.lastMessageText = lastMsgText;
            updatedClient.lastMessageTime = lastMsgTime;
            updatedClient.lastMessageTimestamp = lastMsgTimestamp;
            clientModified = true;
          }

          if (clientModified) {
            newClients[clientIndex] = updatedClient;
            clientsUpdated = true;
          }

          // Trigger triage greeting for existing contact if inactive for > 2 days (Fase 3 / "iniciam conversa depois de muito tempo")
          if (chat.lastMessage && !chat.lastMessage.key?.fromMe && prevTimestamp > 0 && lastMsgTimestamp > prevTimestamp) {
            const timeDiff = lastMsgTimestamp - prevTimestamp;
            const twoDaysInSeconds = 2 * 24 * 60 * 60; // 172800 seconds
            if (timeDiff > twoDaysInSeconds) {
              const suffix = cleanJidPhone.slice(-8);
              logToDisk(`syncWhatsAppChats: Inactivity threshold exceeded for ${cleanJidPhone} (${timeDiff}s > 172800s). Resetting triage flags.`);
              
              localStorage.removeItem(`crmbase_triage_routed_${clientId}`);
              localStorage.removeItem(`crmbase_triage_routed_${suffix}`);
              localStorage.removeItem(`crmbase_triage_routed_time_${clientId}`);
              localStorage.removeItem(`crmbase_triage_routed_time_${suffix}`);
              localStorage.removeItem(`crmbase_triage_sent_${cleanJidPhone}`);
              localStorage.removeItem(`crmbase_triage_sent_${suffix}`);
              localStorage.removeItem(`crmbase_triage_sent_time_${suffix}`);
              localStorage.removeItem(`crmbase_triage_sent_time_${cleanJidPhone}`);
            }
          }
        }

        // Active chat gating during initial synchronization to prevent greeting active clients
        if (!waTriageSyncedRef.current) {
          const suffix = cleanJidPhone.slice(-8);
          const timeSinceLastMsg = Math.floor(Date.now() / 1000) - lastMsgTimestamp;
          const twoDaysInSeconds = 2 * 24 * 60 * 60; // 172800 seconds
          if (lastMsgTimestamp > 0 && timeSinceLastMsg <= twoDaysInSeconds) {
            // Mark as routed to bypass triage greeting
            localStorage.setItem(`crmbase_triage_routed_${clientId}`, '1');
            localStorage.setItem(`crmbase_triage_routed_${suffix}`, '1');
            localStorage.setItem(`crmbase_triage_routed_time_${clientId}`, (lastMsgTimestamp * 1000).toString());
            localStorage.setItem(`crmbase_triage_routed_time_${suffix}`, (lastMsgTimestamp * 1000).toString());
            logToDisk(`syncWhatsAppChats (initial sync): ${cleanJidPhone} is active (last message ${timeSinceLastMsg}s ago). Bypassing triage.`);
          } else {
            // Clear flags for inactive or new chats
            localStorage.removeItem(`crmbase_triage_routed_${clientId}`);
            localStorage.removeItem(`crmbase_triage_routed_${suffix}`);
            localStorage.removeItem(`crmbase_triage_routed_time_${clientId}`);
            localStorage.removeItem(`crmbase_triage_routed_time_${suffix}`);
            localStorage.removeItem(`crmbase_triage_sent_${cleanJidPhone}`);
            localStorage.removeItem(`crmbase_triage_sent_${suffix}`);
            localStorage.removeItem(`crmbase_triage_sent_time_${suffix}`);
            localStorage.removeItem(`crmbase_triage_sent_time_${cleanJidPhone}`);
            logToDisk(`syncWhatsAppChats (initial sync): ${cleanJidPhone} is inactive or new. Ready for triage.`);
          }
        }

        // Check if human operator sent a message (from platform or outside on phone)
        if (chat.lastMessage && chat.lastMessage.key?.fromMe) {
          const isPauseOnHuman = localStorage.getItem('crmbase_sdr_pause_human') === 'true';
          const isDisableOutside = localStorage.getItem('crmbase_sdr_disable_outside') === 'true';
          
          if (isPauseOnHuman || isDisableOutside) {
            const suffix = cleanJidPhone.slice(-8);
            localStorage.setItem(`crmbase_triage_routed_${clientId}`, '1');
            localStorage.setItem(`crmbase_triage_routed_${suffix}`, '1');
            localStorage.setItem(`crmbase_triage_routed_time_${clientId}`, Date.now().toString());
            localStorage.setItem(`crmbase_triage_routed_time_${suffix}`, Date.now().toString());
            logToDisk(`syncWhatsAppChats: Human/Outside message fromMe detected for ${cleanJidPhone}. Pausing agent for this conversation.`);
          }
        }

        // Instant Supabase Save for any incoming or outgoing message from WhatsApp sync
        if (lastMsgText && lastMsgId) {
          const alreadySavedKey = `crmbase_sp_saved_${lastMsgId}`;
          if (!localStorage.getItem(alreadySavedKey)) {
            localStorage.setItem(alreadySavedKey, '1');
            const isFromMe = chat.lastMessage?.key?.fromMe;
            saveChatMessageToSupabase(clientId, isFromMe ? 'operador' : 'cliente', lastMsgText);
          }
        }

        // Disparo automático de IA/triagem pelo navegador DESATIVADO por segurança (evita loops com múltiplas abas/polling).
        // Todo atendimento automático da Malu ocorre exclusivamente no backend (/api/evolution-webhook) com idempotência persistente.

        // Check message history sync
        const currentChatMsgs = chatsRef.current[clientId] || [];
        const localLastMsg = currentChatMsgs[currentChatMsgs.length - 1];

        // WhatsApp unread status: set blue dot ONLY IF incoming message timestamp is strictly NEWER than the stored readTimestamp
        const isIncoming = chat.lastMessage && !chat.lastMessage.key?.fromMe;
        const isActiveChat = (clientId === activeChatClientIdRef.current);
        
        const readTsStr = localStorage.getItem(`crmbase_read_ts_${clientId}`) || localStorage.getItem(`crmbase_read_ts_${jidSuffix}`) || '0';
        const readTimestamp = parseInt(readTsStr, 10) || 0;

        // Message is new ONLY if it is incoming AND its timestamp is strictly greater than when the user last read the chat
        const isNewUnreadIncoming = isIncoming && lastMsgTimestamp > readTimestamp;

        if (isActiveChat) {
          // Open active chat is always marked read up to the current time / last message
          const currentTs = Math.max(lastMsgTimestamp || 0, Math.floor(Date.now() / 1000));
          localStorage.setItem(`crmbase_read_ts_${clientId}`, currentTs.toString());
          if (jidSuffix) localStorage.setItem(`crmbase_read_ts_${jidSuffix}`, currentTs.toString());
          setUnreadChats(prev => prev.filter(id => id !== clientId && id !== `c_wa_${jidSuffix}`));
        } else if (isNewUnreadIncoming) {
          setUnreadChats(prev => {
            if (!prev.includes(clientId)) {
              return [...prev, clientId];
            }
            return prev;
          });
        } else {
          // No new incoming message since last read
          setUnreadChats(prev => prev.filter(id => id !== clientId && id !== `c_wa_${jidSuffix}`));
        }

        // Check if any legacy message placeholder exists (contains "Recebido" or "Recebida") but lacks the parsed file metadata
        const hasMissingFileInfo = currentChatMsgs.some(m => 
          (m.text && (
            m.text.includes("Recebido") || 
            m.text.includes("Recebida")
          ) && (
            m.text.includes("Áudio") || 
            m.text.includes("Imagem") || 
            m.text.includes("Documento") || 
            m.text.includes("Figurinha") || 
            m.text.includes("Vídeo")
          )) && !m.file
        );

        const clearedTime = chatsClearedTimestampsRef.current[clientId] || 0;



        // Fetch full message history only for the active chat (to show messages in the chat window)
        // or for unrouted clients to maintain triage logic consistency
        const clientObjForHistory = newClients.find(c => c.id === clientId);
        const needsPollCheck = clientObjForHistory && clientObjForHistory.status === 'Pessoal' &&
          !localStorage.getItem(`crmbase_triage_routed_${clientId}`);
        const hasNewMessage = lastMsgId && (!localLastMsg || localLastMsg.id !== lastMsgId);

        if (lastMsgId && (clientId === activeChatClientIdRef.current || needsPollCheck || hasNewMessage || hasMissingFileInfo)) {
          try {
            logToDisk("syncWhatsAppChats: fetching history for " + clientJid);
            const msgRes = await fetchEvolution(`/chat/findMessages/${EVO_CONFIG.encodedInstanceName}`, { 
              method: 'POST', 
              body: JSON.stringify({
                where: {
                  key: {
                    remoteJid: clientJid
                  }
                }
              })
            });
            logToDisk("syncWhatsAppChats: findMessages res ok=" + msgRes.ok + ", status=" + msgRes.status);
            if (msgRes.ok) {
              const msgData = await msgRes.json();
              const rawRecords = msgData?.messages?.records || [];
              logToDisk("syncWhatsAppChats: found " + rawRecords.length + " raw message records for " + clientJid);
              
              const formattedMessages = [];
              const edits = [];

              rawRecords.forEach(msg => {
                const isFromMe = msg.key?.fromMe;
                
                // Parse full text and button ID up front to detect interactive choices in history
                const buttonId = getButtonReplyId(msg);
                let text = "";
                if (msg.message) {
                  text = msg.message.conversation || 
                         msg.message.extendedTextMessage?.text || 
                         msg.message.imageMessage?.caption || 
                         msg.message.videoMessage?.caption || 
                         msg.message.buttonsResponseMessage?.selectedDisplayText ||
                         msg.message.buttonsResponseMessage?.selectedButtonId ||
                         msg.message.listResponseMessage?.title ||
                         msg.message.listResponseMessage?.singleSelectReply?.selectedRowId ||
                         msg.message.interactiveResponseMessage?.body?.text ||
                         msg.message.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson ||
                         msg.message.templateButtonReplyMessage?.selectedId ||
                         msg.message.pollUpdateMessage?.vote?.selectedOptions?.[0]?.optionName ||
                         msg.message.pollUpdateMessage?.selectedOptions?.[0]?.optionName ||
                         "";
                }



                // Check if it's an edit protocol message
                let isEditProtocol = false;
                let targetMessageId = null;
                let editedText = "";

                if (msg.messageType === "secretEncryptedMessage" || msg.message?.secretEncryptedMessage) {
                  const sem = msg.message?.secretEncryptedMessage || msg.secretEncryptedMessage;
                  targetMessageId = sem?.targetMessageKey?.id;
                  if (targetMessageId) {
                    isEditProtocol = true;
                  }
                } else if (msg.messageType === "protocolMessage" || msg.message?.protocolMessage) {
                  const pm = msg.message?.protocolMessage || msg.protocolMessage;
                  // Protocol type 14 is MESSAGE_EDIT in Baileys
                  if (pm?.type === 14 || pm?.type === 'MESSAGE_EDIT' || pm?.editedMessage || pm?.key?.id) {
                    targetMessageId = pm?.key?.id;
                    if (targetMessageId) {
                      isEditProtocol = true;
                      const editedMsg = pm?.editedMessage;
                      if (editedMsg) {
                        editedText = editedMsg.conversation || 
                                     editedMsg.extendedTextMessage?.text || 
                                     editedMsg.imageMessage?.caption || 
                                     editedMsg.videoMessage?.caption || 
                                     "";
                      }
                    }
                  }
                }

                if (!text) {
                  if (msg.message?.audioMessage) text = "🔊 Áudio Recebido";
                  else if (msg.message?.imageMessage) text = "📷 Imagem Recebida";
                  else if (msg.message?.videoMessage) text = "🎥 Vídeo Recebido";
                  else if (msg.message?.documentMessage) text = "📄 Documento Recebido";
                  else if (msg.message?.stickerMessage) text = "👾 Figurinha Recebida";
                  else if (msg.message?.contactMessage) text = "👤 Contato Recebido";
                  else if (msg.message?.locationMessage) text = "📍 Localização Recebida";
                  else text = "Mensagem recebida";
                }
                
                let file = null;
                if (msg.message?.audioMessage) {
                  file = { name: "Áudio", type: msg.message.audioMessage.mimetype || "audio/ogg", url: null, keyId: msg.key?.id };
                } else if (msg.message?.imageMessage) {
                  file = { name: "Imagem", type: msg.message.imageMessage.mimetype || "image/jpeg", url: null, keyId: msg.key?.id };
                } else if (msg.message?.videoMessage) {
                  file = { name: "Vídeo", type: msg.message.videoMessage.mimetype || "video/mp4", url: null, keyId: msg.key?.id };
                } else if (msg.message?.documentMessage) {
                  file = { name: msg.message.documentMessage.fileName || "Documento", type: msg.message.documentMessage.mimetype || "application/pdf", url: null, keyId: msg.key?.id };
                } else if (msg.message?.stickerMessage) {
                  file = { name: "Figurinha", type: msg.message.stickerMessage.mimetype || "image/webp", url: null, keyId: msg.key?.id, isSticker: true };
                }

                const timestampObj = msg.messageTimestamp;
                const timestamp = typeof timestampObj === 'object' && timestampObj !== null
                  ? (timestampObj.low || timestampObj.toNumber?.() || 0)
                  : (timestampObj || 0);

                const time = timestamp 
                  ? new Date(timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                  : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                let quotedMessage = null;
                const contextInfo = msg.message?.extendedTextMessage?.contextInfo || 
                                    msg.message?.imageMessage?.contextInfo ||
                                    msg.message?.videoMessage?.contextInfo ||
                                    msg.message?.audioMessage?.contextInfo ||
                                    msg.message?.documentMessage?.contextInfo;
                if (contextInfo?.quotedMessage) {
                  const qMsg = contextInfo.quotedMessage;
                  const qText = qMsg.conversation || qMsg.extendedTextMessage?.text || qMsg.imageMessage?.caption || qMsg.videoMessage?.caption || "";
                  const isQuoteFromContact = contextInfo.participant === clientJid;
                  
                  quotedMessage = {
                    id: contextInfo.stanzaId || `m_q_${Date.now()}`,
                    sender: isQuoteFromContact ? 'contact' : 'user',
                    senderName: isQuoteFromContact ? (msg.pushName || 'Contato') : 'Você',
                    text: qText || (qMsg.imageMessage ? "📷 Imagem" : qMsg.videoMessage ? "🎥 Vídeo" : qMsg.audioMessage ? "🔊 Áudio" : qMsg.documentMessage ? "📄 Documento" : "")
                  };
                }

                const formattedMsg = {
                  id: msg.key?.id || msg.id || `m_wa_${timestamp}_${Math.random()}`,
                  keyId: msg.key?.id,
                  sender: isFromMe ? 'user' : 'contact',
                  text: text,
                  time: time,
                  file: file,
                  senderName: isFromMe ? 'Você' : (msg.pushName || 'Contato'),
                  timestamp: timestamp || Math.floor(Date.now() / 1000),
                  quotedMessage: quotedMessage
                };

                if (isEditProtocol && targetMessageId) {
                  edits.push({
                    targetMessageId: targetMessageId,
                    editedText: editedText
                  });
                } else {
                  formattedMessages.push(formattedMsg);
                }
              });

              // Apply edits to original messages in formattedMessages and existingMsgs
              edits.forEach(edit => {
                const targetKey = edit.targetMessageId;
                if (!targetKey) return;

                if (edit.editedText) {
                  editedMessageTextsRef.current[targetKey] = edit.editedText;
                }

                const orig = formattedMessages.find(m => m.keyId === targetKey || m.id === targetKey);
                if (orig) {
                  orig.isEdited = true;
                  if (edit.editedText) orig.text = edit.editedText;
                }
                const existing = (chatsToUpdate[clientId] || chatsRef.current[clientId] || []).find(m => m.keyId === targetKey || m.id === targetKey);
                if (existing) {
                  existing.isEdited = true;
                  if (edit.editedText) existing.text = edit.editedText;
                }
              });

              const filteredMessages = formattedMessages.filter(msg => {
                if (clearedTime > 0 && msg.timestamp <= clearedTime) return false;
                const msgKey = msg.keyId || msg.id;
                if (deletedMessageKeysRef.current[msgKey] || deletedMessageKeysRef.current[msg.id]) return false;
                return true;
              });

              // Merge, sort ascending by timestamp and keep last 35 messages to protect local storage quota
              const rawExistingMsgs = chatsToUpdate[clientId] || chatsRef.current[clientId] || [];
              const existingMsgs = rawExistingMsgs.filter(msg => {
                if (clearedTime > 0 && msg.timestamp <= clearedTime) return false;
                const msgKey = msg.keyId || msg.id;
                if (deletedMessageKeysRef.current[msgKey] || deletedMessageKeysRef.current[msg.id]) return false;
                return true;
              });
              const combined = [...existingMsgs, ...filteredMessages];
              const uniqueMsgsMap = new Map();

              combined.forEach(m => {
                const key = m.keyId || m.id;
                if (deletedMessageKeysRef.current[key] || deletedMessageKeysRef.current[m.id]) return;

                // Check if this server message matches a temporary local optimistic message (id starting with m_u_)
                if (m.keyId && !m.id.startsWith('m_u_')) {
                  const serverCleanText = (m.text || '').replace(/^\*[^*]+:\*\s*/, '').trim();
                  for (const [existingKey, existingItem] of uniqueMsgsMap.entries()) {
                    if (existingItem.id && existingItem.id.startsWith('m_u_')) {
                      const localCleanText = (existingItem.text || '').replace(/^\*[^*]+:\*\s*/, '').trim();
                      const sameSender = existingItem.sender === m.sender;
                      const sameText = localCleanText === serverCleanText || (m.text || '').includes(localCleanText);
                      const timeDiff = Math.abs((existingItem.timestamp || 0) - (m.timestamp || 0));
                      if (sameSender && (sameText || timeDiff <= 15)) {
                        if (existingItem.keyId && !m.keyId) {
                          m.keyId = existingItem.keyId;
                        }
                        uniqueMsgsMap.delete(existingKey);
                        break;
                      }
                    }
                  }
                }

                uniqueMsgsMap.set(key, m);
              });

              const merged = Array.from(uniqueMsgsMap.values()).map(msg => {
                const msgKey = msg.keyId || msg.id;
                const savedEditedText = editedMessageTextsRef.current[msgKey] || editedMessageTextsRef.current[msg.id] || editedMessageTextsRef.current[msg.keyId];
                if (savedEditedText) {
                  return { ...msg, text: savedEditedText, isEdited: true };
                }
                return msg;
              });
              merged.sort((a, b) => a.timestamp - b.timestamp);
              chatsToUpdate[clientId] = merged.slice(-35);
              
              // If the client's name is currently their phone number, check message history for a real contact name
              const contactMsg = rawRecords.find(msg => !msg.key?.fromMe && msg.pushName && msg.pushName !== 'Você');
              if (contactMsg?.pushName) {
                const foundName = contactMsg.pushName.trim();
                const clientIndex = newClients.findIndex(c => c.id === clientId);
                if (clientIndex !== -1 && newClients[clientIndex].name !== foundName && newClients[clientIndex].name === newClients[clientIndex].phone) {
                  newClients[clientIndex] = { ...newClients[clientIndex], name: foundName };
                  clientsUpdated = true;
                  logToDisk("syncWhatsAppChats: updating name to " + foundName + " for existing client " + clientId + " from message history");
                }
              }
              // Persist newly synced messages from WhatsApp to the user's configured Supabase chat table
              formattedMessages.forEach(m => {
                if ((m.text && m.text.trim()) || m.file) {
                  const alreadySavedKey = `crmbase_sp_saved_${m.id || m.keyId}`;
                  if (!localStorage.getItem(alreadySavedKey)) {
                    localStorage.setItem(alreadySavedKey, '1');
                    saveChatMessageToSupabase(
                      clientId, 
                      m.sender === 'user' ? 'operador' : 'cliente', 
                      m.text, 
                      m.file, 
                      m.senderName, 
                      m.timestamp
                    );
                  }
                }
              });            }
          } catch (err) {
            logToDisk("syncWhatsAppChats error fetching messages for " + clientJid + ": " + err.message, "ERROR");
            console.error(`Erro ao buscar mensagens para ${clientJid}:`, err);
          }
        }
      }

      if (clientsUpdated) {
        logToDisk("syncWhatsAppChats: saving updated clients and Kanban cards");
        
        setClients(prevClients => {
          // Create a map of newClients by ID for easy lookup of updated fields
          const newClientsMap = new Map(newClients.map(c => [c.id, c]));

          // Map prevClients to copy any updates (JID, Name, etc.) from newClients
          const merged = prevClients.map(c => {
            const updated = newClientsMap.get(c.id);
            if (updated) {
              return updated;
            }
            return c;
          });

          // Add any new clients that were added to clientsToAdd but don't exist in prevClients
          const prevIds = new Set(prevClients.map(c => c.id));
          clientsToAdd.forEach(newC => {
            if (!prevIds.has(newC.id)) {
              merged.push(newC);
            }
          });

          return merged;
        });

        setKanbanCards(prevCards => {
          const mergedCards = [...prevCards];
          cardsToAdd.forEach(newCard => {
            if (!prevCards.some(card => card.id === newCard.id)) {
              mergedCards.push(newCard);
            }
          });
          return mergedCards;
        });
      }

      if (Object.keys(chatsToUpdate).length > 0) {
        setChats(prev => {
          let hasAnyChange = false;
          const updatedChats = { ...prev };
          
          for (const [clientId, newMsgs] of Object.entries(chatsToUpdate)) {
            const prevMsgs = prev[clientId] || [];
            
            // Compare lengths first
            let changed = prevMsgs.length !== newMsgs.length;
            
            // Compare message contents if length is same
            if (!changed) {
              for (let i = 0; i < newMsgs.length; i++) {
                const pm = prevMsgs[i];
                const nm = newMsgs[i];
                if (
                  pm.id !== nm.id || 
                  pm.sender !== nm.sender || 
                  pm.text !== nm.text || 
                  pm.timestamp !== nm.timestamp ||
                  pm.isEdited !== nm.isEdited ||
                  JSON.stringify(pm.file) !== JSON.stringify(nm.file)
                ) {
                  changed = true;
                  break;
                }
              }
            }
            
            if (changed) {
              updatedChats[clientId] = newMsgs;
              hasAnyChange = true;
            }
          }
          
          if (hasAnyChange) {
            logToDisk("syncWhatsAppChats: saving updated chat histories for change-detected clients");
            return updatedChats;
          }
          return prev;
        });
      }

      // Mark initial sync as completed
      if (!waTriageSyncedRef.current) {
        setWaTriageSynced(true);
        const finishedAt = Math.floor(Date.now() / 1000);
        setWaTriageSyncFinishedAt(finishedAt);
        logToDisk(`syncWhatsAppChats: Initial sync completed successfully. waTriageSyncFinishedAt set to ${finishedAt} (${new Date(finishedAt * 1000).toLocaleString()})`);
      }
    } catch (err) {
      logToDisk("syncWhatsAppChats main loop error: " + err.message, "ERROR");
      console.error("Erro no sincronismo do WhatsApp:", err);
    } finally {
      isSyncingRef.current = false;
    }
  };

  // One-time cleanup to make previously deleted contacts reappear
  useEffect(() => {
    if (!localStorage.getItem('crmbase_restored_deleted_v3')) {
      logToDisk("One-time cleanup: clearing deleted contact filters to restore them");
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('crmbase_deleted_contact_') || key === 'crmbase_permanently_deleted_contacts')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));
      localStorage.setItem('crmbase_restored_deleted_v3', 'true');
    }
  }, []);

  // WhatsApp Poll Effect every 2.5 seconds when ONLINE for ultra-fast response
  useEffect(() => {
    let interval;
    logToDisk("useEffect [waStatus] triggered. waStatus=" + waStatus);
    if (waStatus === 'ONLINE') {
      syncWhatsAppChats();
      interval = setInterval(syncWhatsAppChats, 2500);
    }
    return () => {
      logToDisk("useEffect [waStatus] cleanup. waStatus=" + waStatus);
      if (interval) clearInterval(interval);
    };
  }, [waStatus]);

  // Trigger sync immediately when active chat changes to load history instantly
  useEffect(() => {
    logToDisk("useEffect [activeChatClientId, waStatus] triggered. activeChatClientId=" + activeChatClientId + ", waStatus=" + waStatus);
    if (waStatus === 'ONLINE' && activeChatClientId) {
      syncWhatsAppChats();
    }
  }, [activeChatClientId, waStatus]);

  // Bot responses templates
  const botResponses = [
    "Recebido! Vou verificar esta informação e já retorno para você.",
    "Perfeito, farei isso imediatamente.",
    "Poderia me dar mais detalhes sobre isso para que eu te ajude melhor?",
    "Entendido. Vamos agendar uma conversa rápida para alinhar esses pontos?",
    "Ótimo! Obrigado pelo retorno.",
    "Estou analisando a proposta e te envio uma resposta até o fim do dia."
  ];

  // Apply Theme on change
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('eloos_theme', theme);
  }, [theme]);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem('eloos_auth', isAuthenticated);
  }, [isAuthenticated]);

  useEffect(() => {
    localStorage.setItem('eloos_clients', JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    localStorage.setItem('eloos_kanban', JSON.stringify(kanbanCards));
  }, [kanbanCards]);

  useEffect(() => {
    localStorage.setItem('eloos_chats', JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    localStorage.setItem('eloos_chats_cleared_timestamps', JSON.stringify(chatsClearedTimestamps));
  }, [chatsClearedTimestamps]);

  useEffect(() => {
    localStorage.setItem('eloos_lead_agent_enabled', agentEnabled);
  }, [agentEnabled]);

  useEffect(() => {
    localStorage.setItem('eloos_lead_agent_rules', JSON.stringify(agentRules));
  }, [agentRules]);

  useEffect(() => {
    localStorage.setItem('eloos_lead_agent_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('eloos_lead_agent_suggestions', JSON.stringify(aiSuggestions));
  }, [aiSuggestions]);

  useEffect(() => {
    localStorage.setItem('eloos_lead_agent_schedule', agentSchedule);
  }, [agentSchedule]);

  useEffect(() => {
    localStorage.setItem('eloos_quicklinks', JSON.stringify(quickLinks));
  }, [quickLinks]);

  useEffect(() => {
    localStorage.setItem('crmbase_quick_replies', JSON.stringify(quickReplies));
  }, [quickReplies]);

  useEffect(() => {
    localStorage.setItem('eloos_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('crmbase_wa_status', waStatus);
  }, [waStatus]);



  const logout = (redirectToSite = false) => {
    localStorage.setItem('eloos_auth', 'false');
    const roleNorm = (profile?.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (redirectToSite === true || roleNorm === 'proprietario' || roleNorm === 'inquilino') {
      if (typeof window !== 'undefined') {
        window.location.replace('https://www.araujoimoveiscaratinga.com.br/');
        return;
      }
    }
    setIsAuthenticated(false);
  };

  const register = (name, email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    unmarkDeletedUser(cleanEmail);
    if (systemUsers.some(u => (u.email || '').trim().toLowerCase() === cleanEmail)) {
      return { success: false, message: 'Este e-mail já está cadastrado.' };
    }

    const newUser = {
      id: `u_${Date.now()}`,
      name,
      email: email.trim(),
      role: 'Colaborador',
      status: 'Ativo',
      password: password.trim()
    };

    setSystemUsers(prev => [...prev, newUser]);
    return { success: true };
  };

  const addClient = (client) => {
    const newId = `c_${Date.now()}`;
    const newClient = {
      empreendimento: client.empreendimento || "Todos",
      situacaoComercial: client.situacaoComercial || "Interessado",
      dataVisita: client.dataVisita || "",
      propostaRegistrada: client.propostaRegistrada || false,
      contratoConfirmado: client.contratoConfirmado || false,
      historicoAtividades: [],
      camposPersonalizados: client.camposPersonalizados || {},
      interesseDemonstrado: client.interesseDemonstrado || false,
      role: (client.role === 'Normal' ? 'Colaborador' : client.role) || 'Colaborador',
      ...client,
      id: newId,
      createdAt: new Date().toISOString().split('T')[0],
      status: client.status || 'Lead'
    };

    if (client.phone) {
      const cleanPhone = client.phone.replace(/\D/g, '');
      const suffix = cleanPhone.slice(-8);
      localStorage.removeItem(`crmbase_deleted_contact_${suffix}`);
    }

    if (newClient.email) {
      setSystemUsers(prev => {
        const cleanEmail = newClient.email.trim().toLowerCase();
        const idx = prev.findIndex(u => (u.email || '').trim().toLowerCase() === cleanEmail);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], role: newClient.role || copy[idx].role };
          return copy;
        }
        return prev;
      });
    }

    setClients(prev => [...prev, newClient]);
    
    // Automatically create a chat channel
    setChats(prev => ({
      ...prev,
      [newId]: [{ id: `m_${Date.now()}`, sender: 'contact', text: `Canal de conversa iniciado para ${newClient.name}.`, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }]
    }));

    // Automatically create a Kanban card for this client in the selected column
    const newCard = {
      id: `k_${Date.now()}`,
      clientId: newId,
      title: `${newClient.name} - Novo Registro`,
      desc: `Acompanhar interesse do cliente. E-mail: ${newClient.email}`,
      column: mapStatusToColumn(newClient.status),
      priority: 'Média',
      date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 3 days from now
    };
    setKanbanCards(prev => [...prev, newCard]);

    return newClient;
  };

  const mapStatusToColumn = (status) => {
    if (!status) return 'col_novo_lead';
    const statusLower = status.trim().toLowerCase();

    if (statusLower.includes('novo lead') || statusLower.includes('qualifica')) {
      return 'col_novo_lead';
    }
    if (statusLower.includes('interesse') || statusLower.includes('oportunidade')) {
      return 'col_imoveis_selecionados';
    }
    if (statusLower.includes('negocia') || statusLower.includes('fechamento')) {
      return 'col_em_negociacao';
    }

    // Normalized direct matching to tolerate accents, casing, and trailing whitespace
    if (statusLower === 'pessoal') {
      return 'pessoal_a_fazer';
    }
    if (statusLower === 'contábil/fiscal' || statusLower === 'contabil/fiscal') {
      return 'contabil_a_fazer';
    }
    if (statusLower === 'emissão de documentos fiscais' || statusLower === 'emissao de documentos fiscais') {
      return 'documentos_a_fazer';
    }
    if (statusLower === 'administrativo') {
      return 'admin_a_fazer';
    }

    const saved = localStorage.getItem('crmbase_pipelines');
    const pipelines = saved ? JSON.parse(saved) : [
      { id: 'pessoal', name: 'Pessoal' },
      { id: 'contabil_fiscal', name: 'Contábil/Fiscal' },
      { id: 'documentos_fiscais', name: 'Emissão de Documentos Fiscais' },
      { id: 'administrativo', name: 'Administrativo' }
    ];
    
    const foundPipe = pipelines.find(p => p.name.trim().toLowerCase() === statusLower);
    if (foundPipe) {
      if (foundPipe.id === 'pessoal') return 'pessoal_a_fazer';
      if (foundPipe.id === 'contabil_fiscal') return 'contabil_a_fazer';
      if (foundPipe.id === 'documentos_fiscais') return 'documentos_a_fazer';
      if (foundPipe.id === 'administrativo') return 'admin_a_fazer';
      return `${foundPipe.id}_a_fazer`;
    }

    return 'pessoal_a_fazer';
  };

  const updateClient = (updatedClient) => {
    setClients(prev => prev.map(c => c.id === updatedClient.id ? updatedClient : c));
    
    if (updatedClient.email && updatedClient.role) {
      setSystemUsers(prev => {
        const cleanEmail = updatedClient.email.trim().toLowerCase();
        const idx = prev.findIndex(u => (u.email || '').trim().toLowerCase() === cleanEmail);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], role: updatedClient.role };
          return copy;
        }
        return prev;
      });
    }

    // Update or create client card on Kanban
    setKanbanCards(prev => {
      const targetColumn = mapStatusToColumn(updatedClient.status);
      const hasCard = prev.some(card => card.clientId === updatedClient.id);
      
      if (hasCard) {
        return prev.map(card => {
          if (card.clientId === updatedClient.id) {
            return {
              ...card,
              title: card.title.includes(' - ') ? card.title.replace(/.* - /, `${updatedClient.name} - `) : `${updatedClient.name} - Negócio`,
              column: targetColumn,
              priority: updatedClient.priority || card.priority || 'Média'
            };
          }
          return card;
        });
      } else {
        const newCard = {
          id: `k_${Date.now()}`,
          clientId: updatedClient.id,
          title: `${updatedClient.name} - Negócio`,
          desc: `Acompanhamento do cliente ${updatedClient.name}. Contato: ${updatedClient.phone || updatedClient.email || ''}`,
          column: targetColumn,
          priority: updatedClient.priority || 'Média',
          date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        };
        return [...prev, newCard];
      }
    });
  };

  const deleteClient = (id) => {
    logToDisk(`deleteClient: Starting deletion process for client ${id}`);

    // Passo 1: Localizar o contato
    const client = clients.find(c => c.id === id);
    if (!client) {
      logToDisk(`deleteClient: Client ${id} not found in state`, "WARNING");
      return;
    }

    const cleanPhone = client.phone.replace(/\D/g, '');
    const suffix = cleanPhone.slice(-8);
    const lastMsgTimestamp = client.lastMessageTimestamp || Math.floor(Date.now() / 1000);

    logToDisk(`deleteClient: Found client "${client.name}" with phone suffix "${suffix}"`);

    // Passo 2 & 3: Localizar todas as conversas e mensagens vinculadas
    const clientChats = chats[id] || [];
    logToDisk(`deleteClient: Found ${clientChats.length} messages linked to client ${id}`);

    // Passo 4: Executar a exclusão na ordem correta respeitando relacionamentos
    // 1. Definir o timestamp de exclusão e remover flags de triagem
    localStorage.setItem(`crmbase_deleted_contact_${suffix}`, lastMsgTimestamp.toString());
    localStorage.removeItem(`crmbase_triage_sent_${cleanPhone}`);
    localStorage.removeItem(`crmbase_triage_sent_${suffix}`);
    localStorage.removeItem(`crmbase_triage_sent_time_${suffix}`);
    localStorage.removeItem(`crmbase_triage_sent_time_${cleanPhone}`);
    localStorage.removeItem(`crmbase_triage_routed_${id}`);
    localStorage.removeItem(`crmbase_triage_routed_${suffix}`);
    localStorage.removeItem(`crmbase_triage_routed_time_${id}`);
    localStorage.removeItem(`crmbase_triage_routed_time_${suffix}`);

    logToDisk(`deleteClient: Deletion timestamp updated for phone suffix "${suffix}"`);

    // Passo 5 & 6: Atualizar o estado local e as referências
    // 1. Remover do estado visual dos clientes
    setClients(prev => {
      const filtered = prev.filter(c => c.id !== id);
      logToDisk(`deleteClient: Client removed from state list. New length: ${filtered.length}`);
      return filtered;
    });

    // 2. Remover do quadro Kanban
    setKanbanCards(prev => {
      const filtered = prev.filter(card => card.clientId !== id);
      logToDisk(`deleteClient: Kanban cards linked to client ${id} removed.`);
      return filtered;
    });

    // 3. Remover conversas e mensagens
    setChats(prev => {
      const copy = { ...prev };
      delete copy[id];
      logToDisk(`deleteClient: Conversation history for client ${id} wiped.`);
      return copy;
    });

    // 4. Limpar timestamps de conversas limpas
    setChatsClearedTimestamps(prev => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });

    // 5. Remover do estado de conversas não lidas
    setUnreadChats(prev => {
      const filtered = prev.filter(clientId => clientId !== id);
      logToDisk(`deleteClient: Unread badge status cleared.`);
      return filtered;
    });

    // Passo 7: Garantir que o contato não seja reidratado ou recriado automaticamente
    // (Garantido pelo filtro 'crmbase_deleted_contact_suffix' em syncWhatsAppChats)
    logToDisk(`deleteClient: Deletion process completed successfully for ${client.name}`);
  };

  const addFichaVisita = (fichaData) => {
    const now = new Date().toISOString();
    const count = (fichasVisita?.length || 0) + 1;
    const autoCodigo = fichaData.codigoImovel || `AI-${String(count).padStart(4, '0')}`;
    const newId = 'ficha_' + Date.now();

    const imgs = (Array.isArray(fichaData.imagensImovel) && fichaData.imagensImovel.length > 0)
      ? fichaData.imagensImovel
      : (Array.isArray(fichaData.fotos) && fichaData.fotos.length > 0)
        ? fichaData.fotos
        : (Array.isArray(fichaData.images) && fichaData.images.length > 0)
          ? fichaData.images
          : (fichaData.photo ? [fichaData.photo] : []);

    if (imgs.length > 0) {
      savePhotosToIndexedDB(newId, imgs);
      savePhotosToIndexedDB(autoCodigo, imgs);
    }

    const rawCode = autoCodigo.replace(/^#+/, '').trim().toUpperCase();
    const propertyId = `imovel-${rawCode.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    const publicUrl = `https://www.araujoimoveiscaratinga.com.br/imoveis/${propertyId}`;
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=${encodeURIComponent(publicUrl)}`;

    const newFicha = {
      id: newId,
      codigoImovel: autoCodigo,
      publicUrl,
      qrCodeUrl,
      createdAt: now,
      updatedAt: now,
      createdBy: profile?.name || 'Usuário Sistema',
      updatedBy: profile?.name || 'Usuário Sistema',
      ...fichaData,
      photo: fichaData.coverImage || fichaData.photo || imgs[0] || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=600&auto=format&fit=crop',
      coverImage: fichaData.coverImage || '',
      coverPhotoIndex: Number.isInteger(fichaData.coverPhotoIndex) ? fichaData.coverPhotoIndex : null,
      coverUpdatedAt: fichaData.coverUpdatedAt || now,
      fotos: imgs,
      images: imgs,
      imagensImovel: imgs
    };
    setFichasVisita(prev => [newFicha, ...(prev || [])]);
    if (typeof registerActivityLog === 'function') {
      registerActivityLog(profile?.name, `Criou Ficha 01 de Visita Técnica ${autoCodigo} (${fichaData.nomeProprietario || 'Proprietário'})`);
    }

    // Direct synchronization of the property to the official website API
    try {
      if (newFicha.publicarNoSite === true) {
        const propToSync = convertFichaToProperty(newFicha);
        if (propToSync) {
          fetch('/api/properties', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(propToSync)
          }).catch(err => console.error("Direct property sync error:", err));
        }
      }
    } catch (e) {
      console.error("Error creating property for website:", e);
    }

    // Auto-create client in CRM and website user for the property owner
    try {
      const ownerName = (fichaData.nomeProprietario || '').trim();
      const ownerPhone = (fichaData.telefoneProprietario || '').trim();
      const cleanPhone = ownerPhone.replace(/\D/g, '');
      const ownerEmail = (fichaData.emailProprietario || '').trim() || 
        (cleanPhone ? `proprietario_${cleanPhone}@araujoimoveis.com.br` : `proprietario_${Date.now()}@araujoimoveis.com.br`);

      if (ownerName) {
        // Verifica e cria o acesso do proprietário na aba Clientes (Portal) — não insere em Prospectos (exclusivo WhatsApp)
        const allUsers = [...(portalUsers || []), ...(systemUsers || [])];
        const userExists = allUsers.some(u => {
          const uEmail = (u.email || '').trim().toLowerCase();
          const uPhone = (u.phone || '').replace(/\D/g, '');
          return (ownerEmail && uEmail && uEmail === ownerEmail.toLowerCase()) ||
                 (cleanPhone && uPhone && (uPhone === cleanPhone || uPhone.slice(-8) === cleanPhone.slice(-8)));
        });

        if (!userExists) {
          createPortalUser({
            name: ownerName,
            email: ownerEmail,
            phone: ownerPhone,
            role: 'proprietario',
            password: '123456',
            status: 'Ativo'
          });
        }
      }
    } catch (err) {
      console.error('Erro ao cadastrar cliente/usuário a partir da ficha:', err);
    }

    return newFicha;
  };

  const updateFichaVisita = (id, updatedFields) => {
    const now = new Date().toISOString();

    const imgs = (Array.isArray(updatedFields.imagensImovel) && updatedFields.imagensImovel.length > 0)
      ? updatedFields.imagensImovel
      : (Array.isArray(updatedFields.fotos) && updatedFields.fotos.length > 0)
        ? updatedFields.fotos
        : (Array.isArray(updatedFields.images) && updatedFields.images.length > 0)
          ? updatedFields.images
          : (updatedFields.photo ? [updatedFields.photo] : null);

    if (imgs && imgs.length > 0) {
      savePhotosToIndexedDB(id, imgs);
      if (updatedFields.codigoImovel) savePhotosToIndexedDB(updatedFields.codigoImovel, imgs);
    }

    setFichasVisita(prev => (prev || []).map(f => {
      if (f.id === id) {
        const mergedImgs = imgs || f.imagensImovel || f.fotos || f.images || [];
        const finalCode = (updatedFields.codigoImovel || f.codigoImovel || `AI-${id.slice(-4)}`).replace(/^#+/, '').trim().toUpperCase();
        const propertyId = `imovel-${finalCode.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
        const publicUrl = f.publicUrl || `https://www.araujoimoveiscaratinga.com.br/imoveis/${propertyId}`;
        const qrCodeUrl = f.qrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=${encodeURIComponent(publicUrl)}`;
        return {
          ...f,
          ...updatedFields,
          publicUrl,
          qrCodeUrl,
          imagensImovel: mergedImgs,
          fotos: mergedImgs,
          images: mergedImgs,
          coverImage: updatedFields.coverImage !== undefined ? updatedFields.coverImage : (f.coverImage || ''),
          coverPhotoIndex: updatedFields.coverPhotoIndex !== undefined ? updatedFields.coverPhotoIndex : (Number.isInteger(f.coverPhotoIndex) ? f.coverPhotoIndex : null),
          coverUpdatedAt: updatedFields.coverUpdatedAt || (updatedFields.coverImage && updatedFields.coverImage !== f.coverImage ? now : (f.coverUpdatedAt || now)),
          photo: updatedFields.coverImage || updatedFields.photo || f.coverImage || f.photo || mergedImgs[0] || '',
          updatedAt: now,
          updatedBy: profile?.name || 'Usuário Sistema'
        };
      }
      return f;
    }));
    if (typeof registerActivityLog === 'function') {
      registerActivityLog(profile?.name, `Atualizou Ficha 01 de Visita Técnica ${updatedFields.codigoImovel || id}`);
    }

    // Direct synchronization of updated property to the official website API
    try {
      const targetFicha = (fichasVisita || []).find(f => f.id === id);
      if (targetFicha) {
        const merged = { ...targetFicha, ...updatedFields };
        if (merged.publicarNoSite === true && merged.status !== 'Cancelado') {
          const propToSync = convertFichaToProperty(merged);
          if (propToSync) {
            fetch('/api/properties', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(propToSync)
            }).catch(err => console.error("Direct property update sync error:", err));
          }
        } else if (merged.publicarNoSite === false || merged.status === 'Cancelado') {
          const rawCode = (merged.codigoImovel || '').replace(/^#+/, '').trim().toUpperCase();
          const propId = `imovel-${rawCode.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
          fetch(`/api/properties?id=${propId}`, { method: 'DELETE' }).catch(e => {});
        }
        fetch('/api/properties', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update_ficha', ficha: merged })
        }).catch(() => {});
      }
    } catch (e) {
      console.error("Error updating property for website:", e);
    }
  };

  const deleteFichaVisita = (id) => {
    const foundFicha = (fichasVisita || []).find(f => f.id === id);
    setFichasVisita(prev => (prev || []).filter(f => f.id !== id));
    try {
      const deletedRaw = localStorage.getItem('crmbase_deleted_fichas');
      const deletedList = safeJsonParse(deletedRaw, []);
      if (!deletedList.includes(id)) {
        localStorage.setItem('crmbase_deleted_fichas', JSON.stringify([...deletedList, id]));
      }
    } catch {}
    if (typeof registerActivityLog === 'function') {
      registerActivityLog(profile?.name, `Excluiu Ficha 01 de Visita Técnica ${id}`);
    }
    fetch(`/api/properties?type=ficha&id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
    if (foundFicha) {
      try {
        const rawCode = (foundFicha.codigoImovel || '').replace(/^#+/, '').trim().toUpperCase();
        const propId = `imovel-${rawCode.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
        fetch(`/api/properties?id=${propId}`, { method: 'DELETE' }).catch(e => {});
      } catch (e) {}
    }
  };

  // Utility to clear testing cache specifically for any contact with name containing "Miguel Marques"
  useEffect(() => {
    window.clearMiguelMarques = () => {
      console.log("Starting Miguel Marques cache wipe...");
      
      // Wipe localStorage triage flags for Miguel's potential phone suffix
      Object.keys(localStorage).forEach(key => {
        if (key.includes("triage") || key.startsWith("crmbase_poll_handled_")) {
          localStorage.removeItem(key);
          console.log(`Cleared flag: ${key}`);
        }
      });

      // Find client IDs
      const miguelClients = clientsRef.current.filter(c => (c.name || '').toLowerCase().includes("miguel marques"));
      miguelClients.forEach(c => {
        deleteClient(c.id);
        console.log(`Deleted client: ${c.name} (${c.id})`);
      });

      console.log("Miguel Marques test cache wiped successfully! Ready for new message triage test.");
    };

    window.clearAllCaches = () => {
      console.log("Wiping all local storage databases and caches...");
      
      // Wipe localStorage items
      const keysToClear = [
        'eloos_clients',
        'eloos_kanban',
        'eloos_chats',
        'eloos_chats_cleared_timestamps',
        'crmbase_unread_chats'
      ];
      keysToClear.forEach(k => localStorage.removeItem(k));
      
      // Wipe triage tags/polls sent
      Object.keys(localStorage).forEach(key => {
        if (key.includes("triage") || key.startsWith("crmbase_poll_handled_")) {
          localStorage.removeItem(key);
        }
      });

      // Reset states back to initial defaults
      setClients(initialClients);
      setKanbanCards(initialKanbanCards);
      setChats(initialChats);
      setUnreadChats([]);
      setChatsClearedTimestamps({});

      console.log("All caches wiped! The system is now completely clean.");
    };

    // Clear legacy mock default quick replies if present
    const savedQuickReplies = localStorage.getItem('crmbase_quick_replies');
    if (savedQuickReplies) {
      const parsed = safeJsonParse(savedQuickReplies, []);
      if (Array.isArray(parsed) && parsed.some(r => ['qr_1', 'qr_2', 'qr_3'].includes(r.id))) {
        const cleaned = parsed.filter(r => !['qr_1', 'qr_2', 'qr_3'].includes(r.id));
        localStorage.setItem('crmbase_quick_replies', JSON.stringify(cleaned));
        setQuickReplies(cleaned);
      }
    }

    // Auto-wipe old local caches on first run to clean up previous sessions for the user
    if (!localStorage.getItem('crmbase_clean_final_delivery')) {
      localStorage.setItem('crmbase_clean_final_delivery', '1');
      window.clearAllCaches();
    }
  }, []);

  const clearChat = (clientId) => {
    if (clientId === 'client_teste_agente') {
      localStorage.removeItem('crmbase_triage_routed_client_teste_agente');
      setKanbanCards(prev => prev.filter(c => c.clientId !== 'client_teste_agente'));
      setRawClients(prev => prev.map(c => c.id === 'client_teste_agente' ? { ...c, status: 'Pessoal' } : c));
    }

    const nowUnix = Math.floor(Date.now() / 1000);
    const clearedTime = nowUnix;

    setClients(prev => prev.map(c => c.id === clientId ? {
      ...c,
      lastMessageText: '',
      lastMessageTime: '',
      lastMessageTimestamp: 0
    } : c));

    setChatsClearedTimestamps(prev => ({
      ...prev,
      [clientId]: clearedTime
    }));

    setChats(prev => ({
      ...prev,
      [clientId]: []
    }));
  };

  const generateSimulatedAiReply = async (userPrompt, targetClientId = 'client_teste_agente', fileData = null) => {
    const sdrBehavior = localStorage.getItem('crmbase_sdr_behavior') || 'Você é um assistente virtual SDR atencioso, inteligente e prestativo.';
    const welcomeMsg = localStorage.getItem('crmbase_sdr_welcome') || '';
    let processedPrompt = (userPrompt || '').toLowerCase().trim();

    // Check if an image or document file was uploaded in simulator
    let userMessageContent = processedPrompt || cleanPrompt || 'Anexo enviado pelo cliente';

    if (fileData && fileData.url) {
      if (fileData.type && fileData.type.includes('audio')) {
        const openAiKey = (localStorage.getItem('crmbase_sdr_apikey') || localStorage.getItem('crmbase_openai_api_key') || import.meta.env.VITE_OPENAI_API_KEY || '').trim();
        if (openAiKey) {
          try {
            const pureBase64 = fileData.url.includes(',') ? fileData.url.split(',')[1] : fileData.url;
            const byteCharacters = atob(pureBase64);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const audioBlob = new Blob([byteArray], { type: fileData.type || 'audio/webm' });

            const formData = new FormData();
            formData.append('file', audioBlob, 'audio.webm');
            formData.append('model', 'whisper-1');
            formData.append('language', 'pt');

            const xhrWhisper = new XMLHttpRequest();
            xhrWhisper.open('POST', 'https://api.openai.com/v1/audio/transcriptions', false);
            xhrWhisper.setRequestHeader('Authorization', `Bearer ${openAiKey}`);
            xhrWhisper.send(formData);

            if (xhrWhisper.status === 200) {
              const whisperRes = JSON.parse(xhrWhisper.responseText);
              if (whisperRes.text) {
                processedPrompt = whisperRes.text.toLowerCase().trim();
                userMessageContent = processedPrompt;
                console.log("Whisper transcription result in simulator:", whisperRes.text);
              }
            }
          } catch (e) {
            console.warn("Simulator Whisper audio transcription error:", e);
          }
        }
      } else if (fileData.type && fileData.type.startsWith('image/')) {
        // OpenAI Vision multimodal input format
        userMessageContent = [
          { type: 'text', text: processedPrompt && !processedPrompt.startsWith('📷') ? processedPrompt : 'Por favor, analise e descreva a imagem enviada pelo cliente e responda a qualquer dúvida contida nela.' },
          { type: 'image_url', image_url: { url: fileData.url } }
        ];
      } else if (fileData.type && (fileData.type.includes('text') || fileData.type.includes('pdf') || fileData.type.includes('document'))) {
        const docText = fileData.textContent || '';
        userMessageContent = `[DOCUMENTO/TABELA ANEXADO PELO CLIENTE: ${fileData.name}]\n${docText ? `Conteúdo Extraído do Documento:\n${docText}\n\n` : ''}Pergunta/Dúvida do cliente: ${processedPrompt || 'Analise este documento e responda com base no seu conteúdo real.'}`;
      }
    }

    const cleanPrompt = typeof userMessageContent === 'string' ? userMessageContent : (processedPrompt || '');

    // Retrieve Knowledge Base Files & Sources
    let knowledgeFiles = [];
    try {
      const savedFiles = localStorage.getItem('crmbase_sdr_knowledge_files');
      knowledgeFiles = savedFiles ? JSON.parse(savedFiles) : [];
    } catch (e) {}

    // Include attached document content in knowledge text if available
    let attachedDocContent = '';
    if (fileData && (fileData.textContent || fileData.name)) {
      attachedDocContent = `\n[DOCUMENTO ATUALMENTE ANEXADO NA MENSAGEM: ${fileData.name}]\n${fileData.textContent || ''}\n`;
    }

    // Get current message history in simulator or real WhatsApp chat for multi-turn context
    const currentMsgs = chatsRef.current[targetClientId] || [];
    const recentHistory = currentMsgs.slice(-15);
    const isFirstMsg = currentMsgs.length <= 2;
    const historyText = currentMsgs.map(m => m.text || '').join(' ').toLowerCase();
    let allKnowledgeText = attachedDocContent;
    let extractedChunks = [];

    // 1. Fetch from Supabase knowledge_base
    const supabaseUrl = (localStorage.getItem('crmbase_supabase_url') || '').trim();
    const supabaseAnonKey = (localStorage.getItem('crmbase_supabase_anon_key') || '').trim();
    if (supabaseUrl && supabaseAnonKey) {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', `${supabaseUrl.replace(/\/$/, '')}/rest/v1/knowledge_base?select=file_name,content&limit=20`, false);
        xhr.setRequestHeader('apikey', supabaseAnonKey);
        xhr.setRequestHeader('Authorization', `Bearer ${supabaseAnonKey}`);
        xhr.send();
        if (xhr.status === 200) {
          const data = JSON.parse(xhr.responseText);
          if (Array.isArray(data)) {
            data.forEach(item => {
              if (item.content) {
                allKnowledgeText += ' ' + item.content;
                extractedChunks.push(...item.content.split(/[\r\n]+/).map(s => s.trim()).filter(Boolean));
              }
            });
          }
        }
      } catch (e) {}
    }

    // 2. Fetch from Local Knowledge Files
    if (knowledgeFiles.length > 0) {
      knowledgeFiles.forEach(f => {
        if (f.textContent) {
          allKnowledgeText += ' ' + f.textContent;
          extractedChunks.push(...f.textContent.split(/[\r\n]+/).map(s => s.trim()).filter(Boolean));
        }
      });
    }

    // 3. Fetch from External Knowledge Source Links (URLs, Google Sheets, APIs)
    let knowledgeSources = [];
    try {
      const savedSources = localStorage.getItem('crmbase_sdr_knowledge_sources');
      knowledgeSources = savedSources ? JSON.parse(savedSources) : [];
    } catch (e) {}

    if (knowledgeSources.length > 0) {
      knowledgeSources.forEach((src, idx) => {
        if (src.url && src.url.trim().startsWith('http')) {
          try {
            const cleanUrl = src.url.trim();
            const cacheKey = `crmbase_url_cache_${cleanUrl}`;
            let cachedContent = localStorage.getItem(cacheKey);

            if (!cachedContent) {
              const xhrUrl = new XMLHttpRequest();
              xhrUrl.open('GET', `/api/fetch-url?url=${encodeURIComponent(cleanUrl)}`, false);
              xhrUrl.send();
              if (xhrUrl.status === 200) {
                const resData = JSON.parse(xhrUrl.responseText);
                if (resData.text) {
                  cachedContent = resData.text;
                  localStorage.setItem(cacheKey, cachedContent);
                }
              }
            }

            if (cachedContent) {
              allKnowledgeText += `\n[CONTEÚDO DA FONTE DE LINK EXTERNO: ${src.name || `Fonte ${idx+1}`} (${cleanUrl})]\n${cachedContent}\n`;
              extractedChunks.push(...cachedContent.split(/[\r\n]+/).map(s => s.trim()).filter(Boolean));
              logToDisk(`generateSimulatedAiReply: Successfully loaded live link content from ${cleanUrl} (${cachedContent.length} chars)`);
            }
          } catch (errSrc) {
            console.warn(`Error fetching knowledge source link (${src.url}):`, errSrc);
          }
        }
      });
    }

    // Include recent chat messages context
    const chatHistoryText = recentHistory.map(m => m.text || '').join(' ');
    const fullSearchContext = (chatHistoryText + ' ' + allKnowledgeText).replace(/\s+/g, ' ');

    // Greetings check
    const isGreeting = ['oi', 'olá', 'ola', 'bom dia', 'boa tarde', 'boa noite'].some(g => cleanPrompt.toLowerCase().trim() === g);
    if (isGreeting) {
      setChats(prev => ({
        ...prev,
        [targetClientId]: [...(prev[targetClientId] || []), {
          id: `m_sim_ai_${Date.now()}`,
          sender: 'user',
          text: welcomeMsg || `Olá! Seja bem-vindo ao nosso atendimento. Como posso te ajudar hoje?`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]
      }));
      return;
    }

    // Check for explicit Full Summary request
    const isSummaryRequest = ['resum', 'resuma', 'mostre os dados', 'dados completos', 'resumo do atendimento', 'todas as informações', 'listar todas'].some(k => cleanPrompt.toLowerCase().includes(k));

    let responseText = '';
    let matchedSnippet = null;

    if (isSummaryRequest) {
      if (allKnowledgeText.trim()) {
        const lines = extractedChunks.slice(0, 8).map(l => `• ${l}`).join('\n');
        responseText = `Resumo:\n\n${lines}`;
      } else {
        responseText = `Não encontrei dados cadastrados para gerar o resumo no momento.`;
      }
    } else {
      // UNIVERSAL DYNAMIC INTENT & CONTEXT EXTRACTOR ENGINE
      const textContext = fullSearchContext.replace(/\s+/g, ' ');
      
      const stopWords = ['quais', 'quaisquer', 'são', 'como', 'onde', 'para', 'sobre', 'dele', 'dela', 'esse', 'essa', 'este', 'esta', 'dos', 'das', 'com', 'você', 'voce', 'tem', 'ter', 'qual', 'quem', 'saber', 'dizer', 'me', 'informar', 'mostrar', 'onde', 'quando', 'quanto'];
      const userTokens = typeof cleanPrompt === 'string' ? cleanPrompt
        .toLowerCase()
        .replace(/[^\w\sà-ú]/gi, '')
        .split(/\s+/)
        .filter(w => w.length >= 2 && !stopWords.includes(w)) : [];

      matchedSnippet = null;

      if (userTokens.length > 0) {
        const fieldMap = [
          { labels: ['preferência', 'preferencia', 'preferências', 'preferencias', 'gosta', 'procura'], pattern: /Preferências[:\s]+([^•\n\r]+?)(?=\s+(?:Origem|Interesse|Entrada|Financiamento|Informações|$))/i, prefix: 'As preferências do cliente são:' },
          { labels: ['origem', 'veio', 'onde veio', 'canal'], pattern: /Origem[:\s]+([^•\n\r]+?)(?=\s+(?:Preferências|Interesse|Entrada|Financiamento|Informações|$))/i, prefix: 'A origem do cliente é:' },
          { labels: ['interesse', 'imóvel', 'imovel', 'tipo'], pattern: /Interesse[:\s]+([^•\n\r]+?)(?=\s+(?:Preferências|Origem|Entrada|Financiamento|Informações|$))/i, prefix: 'O interesse cadastrado é:' },
          { labels: ['entrada', 'recursos', 'dinheiro'], pattern: /Entrada[:\s]+([^•\n\r]+?)(?=\s+(?:Preferências|Origem|Interesse|Financiamento|Informações|$))/i, prefix: 'Valor de entrada:' },
          { labels: ['financiamento', 'banco', 'crédito', 'credito'], pattern: /Financiamento[:\s]+([^•\n\r]+?)(?=\s+(?:Preferências|Origem|Interesse|Entrada|Informações|$))/i, prefix: 'Informação de financiamento:' },
          { labels: ['informação', 'informacao', 'informações', 'informacoes', 'observação', 'obs'], pattern: /Informações[:\s]+([^•\n\r]+?)(?=\s+(?:Preferências|Origem|Interesse|Entrada|Financiamento|$))/i, prefix: 'Informações cadastradas:' }
        ];

        for (const item of fieldMap) {
          if (item.labels.some(lbl => userTokens.includes(lbl))) {
            const match = textContext.match(item.pattern);
            if (match && match[1]) {
              const val = match[1].trim();
              if (val.length > 1) {
                matchedSnippet = `${item.prefix} ${val}`;
                break;
              }
            }
          }
        }
      }

      if (!matchedSnippet && userTokens.length > 0) {
        const sentences = textContext.split(/(?<=[.!?•\n])\s+/);
        let bestScore = 0;
        let bestClause = null;

        sentences.forEach(sentence => {
          const lowerS = sentence.toLowerCase();
          const matchCount = userTokens.reduce((acc, token) => acc + (lowerS.includes(token) ? 1 : 0), 0);
          
          if (matchCount > bestScore) {
            bestScore = matchCount;
            bestClause = sentence.replace(/^(?:Campo|Valor|Dados|Informações|Ficha)[:\s-]+/i, '').trim();
          }
        });

        if (bestScore > 0 && bestClause) {
          if (bestClause.length > 130) {
            const shortMatch = bestClause.match(/([^.!?•]{10,120}[.!?•]?)/);
            matchedSnippet = shortMatch ? shortMatch[1].trim() : bestClause.substring(0, 120) + '...';
          } else {
            matchedSnippet = bestClause;
          }
        }
      }
    }

    // Check if the incoming message involves Media (Audio, Image, Document/PDF)
    const lastMsgObj = currentMsgs.length > 0 ? currentMsgs[currentMsgs.length - 1] : null;
    const activeFile = fileData || lastMsgObj?.file || (currentMsgs.slice(-2).find(m => m.file)?.file);
    const mediaKeyId = activeFile?.keyId || lastMsgObj?.keyId;

    // Retrieve OpenAI API Key and System Instructions
    const openAiApiKey = (localStorage.getItem('crmbase_sdr_apikey') || localStorage.getItem('crmbase_openai_api_key') || import.meta.env.VITE_OPENAI_API_KEY || '').trim();
    const openAiModel = (localStorage.getItem('crmbase_sdr_model') || 'gpt-4o-mini').trim();
    const sdrBehaviorPrompt = localStorage.getItem('crmbase_sdr_behavior') || 'Você é o agente SDR de atendimento.';

    // AUTOMATIC EVOLUTION API MEDIA & WHISPER / VISION EXTRACTION ENGINE
    let extractedMediaBase64 = activeFile?.url || null;
    let isVisionImage = false;
    let visionImageUrl = null;

    if (openAiApiKey && (openAiApiKey.startsWith('sk-') || openAiApiKey.length > 20)) {
      // 1. Fetch Base64 from Evolution API if keyId is present and no URL exists
      if (mediaKeyId && (!extractedMediaBase64 || !extractedMediaBase64.startsWith('data:'))) {
        try {
          logToDisk(`generateSimulatedAiReply: Fetching media base64 from Evolution API for keyId ${mediaKeyId}...`);
          const b64 = await fetchMediaBase64(mediaKeyId);
          if (b64 && typeof b64 === 'string') {
            extractedMediaBase64 = b64.startsWith('data:') ? b64 : `data:${activeFile?.type || 'image/jpeg'};base64,${b64}`;
            logToDisk(`generateSimulatedAiReply: Base64 media fetched successfully for keyId ${mediaKeyId}`);
          }
        } catch (eB64) {
          console.warn('Error fetching media Base64 from Evolution API:', eB64);
        }
      }

      // 2. Audio Processing via Whisper
      const isAudio = (activeFile?.type && activeFile.type.includes('audio')) || 
                      (cleanPrompt && (cleanPrompt.includes('áudio') || cleanPrompt.includes('audio')));

      if (isAudio && extractedMediaBase64) {
        try {
          const rawClean = extractedMediaBase64.includes('base64,') ? extractedMediaBase64.split('base64,')[1] : extractedMediaBase64;
          const cleanBase64 = rawClean.replace(/[^A-Za-z0-9+/=]/g, '').trim();
          if (cleanBase64.length > 0) {
            const byteCharacters = atob(cleanBase64);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const audioBlob = new Blob([byteArray], { type: activeFile?.type || 'audio/ogg' });
            
            const formData = new FormData();
            formData.append('file', audioBlob, 'audio.ogg');
            formData.append('model', 'whisper-1');
            formData.append('language', 'pt');

            const xhrWhisper = new XMLHttpRequest();
            xhrWhisper.open('POST', 'https://api.openai.com/v1/audio/transcriptions', false);
            xhrWhisper.setRequestHeader('Authorization', `Bearer ${openAiApiKey}`);
            xhrWhisper.send(formData);

            if (xhrWhisper.status === 200) {
              const whisperData = JSON.parse(xhrWhisper.responseText);
              if (whisperData.text) {
                processedPrompt = whisperData.text;
                userMessageContent = processedPrompt;
                logToDisk(`generateSimulatedAiReply: Whisper transcribed audio successfully: "${processedPrompt}"`);
              }
            }
          }
        } catch (errWhisper) {
          console.warn('Whisper Transcription Error:', errWhisper);
        }
      }

      // 3. Image & Document Processing via Multimodal Vision (GPT-4o)
      const isImg = (activeFile?.type && (activeFile.type.startsWith('image/') || activeFile.type.includes('pdf'))) ||
                    (activeFile?.name && activeFile.name.match(/\.(jpg|jpeg|png|webp|gif|pdf)$/i));

      if (isImg && extractedMediaBase64) {
        isVisionImage = true;
        visionImageUrl = extractedMediaBase64;
      }
    }

    // Check if OpenAI API Key is available for Real LLM Generation
    if (openAiApiKey && (openAiApiKey.startsWith('sk-') || openAiApiKey.length > 20)) {
      try {
        const docInfoSnippet = activeFile ? `\nDOCUMENTO/IMAGEM ENVIADA PELO CLIENTE: "${activeFile.name}". VOCÊ JÁ RECEBEU O ARQUIVO EM ANEXO. NUNCA PEÇA PARA O CLIENTE ENVIAR O ARQUIVO NOVAMENTE!\n` : '';
        const systemPrompt = `${sdrBehaviorPrompt}

Sua regra fundamental é responder ao cliente de forma EXTREMAMENTE OBJETIVA, DIRETA, EMPÁTICA e CORDIAL.

REGRAS CRÍTICAS E OBRIGATÓRIAS:
1. O CLIENTE JÁ TE ENVIOU O DOCUMENTO, IMAGEM OU PDF. VOCÊ JÁ TEM ACESSO AO CONTEÚDO DELE. JAMAIS diga "Por favor, envie o documento" ou "Não recebi o arquivo".
2. Analise a IMAGEM, PDF OU DOCUMENTO ENVIADO (${activeFile ? activeFile.name : 'anexo'}), leia todas as informações e dados contidos nele e responda de acordo com a pergunta do cliente.
3. Se o cliente perguntar "pode verificar se esses dados do documento coincidem" ou algo semelhante, compare os dados contidos no documento/imagem em anexo com os dados do cliente no contexto e responda confirmando ou apontando o resultado claramente.
4. Seja direto e responda em no máximo 1 ou 2 frases curtas. Não faça apresentações longas nem peça confirmação do que já foi enviado.
5. Se a informação específica solicitada pelo lead NÃO constar no contexto ou no arquivo, diga educadamente: "Não encontrei essa informação específica no documento no momento. Vou transferir o seu atendimento para um especialista humano!"
${docInfoSnippet}
[CONTEXTO DA BASE DE CONHECIMENTO DO SUPABASE E HISTÓRICO]:
${fullSearchContext.substring(0, 4000)}
`;

        // Format user message content (multimodal array if Vision image, or text string)
        let formattedUserContent = userMessageContent;
        if (isVisionImage && visionImageUrl) {
          const userPromptText = (typeof userMessageContent === 'string' && !userMessageContent.startsWith('📷')) 
            ? userMessageContent 
            : 'Por favor, analise a imagem/documento em anexo e responda com base em todo o texto, tabela e informações contidas nela.';
          
          formattedUserContent = [
            { type: 'text', text: userPromptText },
            { type: 'image_url', image_url: { url: visionImageUrl } }
          ];
        }

        const xhrAi = new XMLHttpRequest();
        xhrAi.open('POST', 'https://api.openai.com/v1/chat/completions', false);
        xhrAi.setRequestHeader('Content-Type', 'application/json');
        xhrAi.setRequestHeader('Authorization', `Bearer ${openAiApiKey}`);
        
        const isReasoningModel = /^(o1|o3)/i.test(openAiModel);
        const payload = {
          model: openAiModel,
          messages: [
            { role: (openAiModel.startsWith('o1-mini') || openAiModel.startsWith('o1-preview')) ? 'user' : 'system', content: systemPrompt },
            { role: 'user', content: formattedUserContent }
          ],
          ...(isReasoningModel ? { max_completion_tokens: 500 } : { temperature: 0.2, max_tokens: 300 })
        };

        xhrAi.send(JSON.stringify(payload));
        if (xhrAi.status === 200) {
          const aiResponseData = JSON.parse(xhrAi.responseText);
          const aiText = aiResponseData.choices?.[0]?.message?.content?.trim();
          if (aiText) {
            responseText = aiText;
            dispatchAiReply(targetClientId, responseText);
            return;
          }
        }
      } catch (errAi) {
        console.warn('OpenAI Direct API Call Exception:', errAi);
      }
    }

    // FALLBACK PRECISION EXTRACTOR (When API key is not typed yet)
    if (fileData) {
      responseText = `Recebi o documento "${fileData.name}". Como posso te ajudar com as informações deste arquivo?`;
    } else if (matchedSnippet) {
      const cleanSnippet = matchedSnippet.replace(/^[:\s-]+/, '').trim();
      responseText = cleanSnippet.charAt(0).toUpperCase() + cleanSnippet.slice(1);
    } else {
      responseText = `Não encontrei essa informação específica na nossa base de conhecimento no momento. Vou transferir o seu atendimento para um especialista humano para te ajudar melhor!`;
    }

    dispatchAiReply(targetClientId, responseText);
  };

  const saveChatMessageToSupabase = (clientId, sender, text, file = null, senderName = null, timestampOverride = null) => {
    const rawText = text || '';
    if (!rawText.trim() && !file) return;

    let supabaseUrl = (localStorage.getItem('crmbase_supabase_url') || '').trim();
    const supabaseAnonKey = (localStorage.getItem('crmbase_supabase_anon_key') || '').trim();
    const rawTable = (localStorage.getItem('crmbase_supabase_table') || 'mensagens_de_bate_papo').trim();

    if (!supabaseUrl || !supabaseAnonKey) return;

    try {
      supabaseUrl = supabaseUrl.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
      const client = clientsRef.current.find(c => c.id === clientId);
      const idCliente = client ? (client.phone || client.name || clientId) : clientId;
      const cleanTableName = rawTable.replace(/^\/+|\/+$/g, '').trim();
      const endpoint = `${supabaseUrl}/rest/v1/${encodeURIComponent(cleanTableName)}`;

      const ts = timestampOverride || Math.floor(Date.now() / 1000);
      const dateObj = new Date(ts * 1000);
      
      const dataEnvio = dateObj.toLocaleDateString('pt-BR'); // ex: 04/08/2026
      const horaEnvio = dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); // ex: 09:35

      let tipoMidia = 'texto';
      let documentoUrl = null;
      let documentoNome = null;
      let imagemUrl = null;
      let audioUrl = null;
      let audioTranscricao = null;

      if (file) {
        const fileType = file.type || file.mimetype || '';
        const fileName = file.name || 'arquivo';

        if (fileType.startsWith('image/')) {
          tipoMidia = 'imagem';
          imagemUrl = file.url || null;
        } else if (fileType.startsWith('audio/')) {
          tipoMidia = 'audio';
          audioUrl = file.url || null;
          audioTranscricao = rawText.trim() ? rawText.trim() : '🔊 [Áudio Recebido]';
        } else {
          tipoMidia = 'documento';
          documentoUrl = file.url || null;
          documentoNome = fileName;
        }
      }

      const nomeRemetente = senderName || (sender === 'operador' ? 'Você' : sender === 'agente_ia' ? 'Agente IA' : (client?.name || 'Cliente'));
      const textoMensagem = rawText.trim() || (file ? `[${tipoMidia.toUpperCase()}]: ${file.name || 'Arquivo'}` : '');

      // Unified Payload with both Portuguese and English field aliases for max compatibility
      const fullPayload = {
        id_do_cliente: idCliente,
        client_id: idCliente,
        remetente: sender,
        sender: sender,
        nome_do_remetente: nomeRemetente,
        sender_name: nomeRemetente,
        texto: textoMensagem,
        text: textoMensagem,
        data_envio: dataEnvio,
        hora_envio: horaEnvio,
        tipo_midia: tipoMidia,
        media_type: tipoMidia,
        documento_url: documentoUrl,
        documento_nome: documentoNome,
        imagem_url: imagemUrl,
        audio_url: audioUrl,
        audio_transcricao: audioTranscricao,
        carimbo_de_data_hora: ts,
        timestamp: ts
      };

      const xhr = new XMLHttpRequest();
      xhr.open('POST', endpoint, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('apikey', supabaseAnonKey);
      xhr.setRequestHeader('Authorization', `Bearer ${supabaseAnonKey}`);
      xhr.setRequestHeader('Prefer', 'return=minimal');

      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
          if (xhr.status >= 200 && xhr.status < 300) {
            logToDisk(`saveChatMessageToSupabase: Successfully saved message to '${rawTable}' (${xhr.status})`);
          } else if (xhr.status === 400 || xhr.status === 406 || xhr.status === 422) {
            logToDisk(`saveChatMessageToSupabase: Schema warning (${xhr.status}). Attempting simplified fallback insert for '${rawTable}'...`, 'WARN');
            
            // Clean Portuguese schema fallback
            const ptXhr = new XMLHttpRequest();
            ptXhr.open('POST', endpoint, true);
            ptXhr.setRequestHeader('Content-Type', 'application/json');
            ptXhr.setRequestHeader('apikey', supabaseAnonKey);
            ptXhr.setRequestHeader('Authorization', `Bearer ${supabaseAnonKey}`);
            ptXhr.setRequestHeader('Prefer', 'return=minimal');
            ptXhr.send(JSON.stringify({
              id_do_cliente: idCliente,
              remetente: sender,
              nome_do_remetente: nomeRemetente,
              texto: textoMensagem,
              data_envio: dataEnvio,
              hora_envio: horaEnvio,
              tipo_midia: tipoMidia,
              documento_url: documentoUrl,
              documento_nome: documentoNome,
              imagem_url: imagemUrl,
              audio_url: audioUrl,
              audio_transcricao: audioTranscricao,
              carimbo_de_data_hora: ts
            }));
          } else {
            console.warn(`saveChatMessageToSupabase failed (${xhr.status}):`, xhr.responseText);
          }
        }
      };

      xhr.send(JSON.stringify(fullPayload));
    } catch (e) {
      console.warn('Error saving message history to Supabase:', e);
    }
  };

  const dispatchAiReply = (targetClientId, text) => {
    if (!text || !text.trim()) return;

    const isSplitEnabled = localStorage.getItem('crmbase_sdr_split_responses') === 'true';
    const textBlocks = isSplitEnabled 
      ? text.split(/\n\s*\n|\n/).map(b => b.trim()).filter(Boolean)
      : [text.trim()];

    textBlocks.forEach((blockText, blockIdx) => {
      setTimeout(() => {
        const aiMsgObj = {
          id: `m_sim_ai_${Date.now()}_${blockIdx}`,
          sender: 'user',
          text: blockText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          timestamp: Math.floor(Date.now() / 1000)
        };

        setChats(prev => ({
          ...prev,
          [targetClientId]: [...(prev[targetClientId] || []), aiMsgObj]
        }));

        // Save AI reply to Supabase chat history table
        saveChatMessageToSupabase(targetClientId, 'agente_ia', blockText);

        // Segurança anti-loop: dispatchAiReply atua EXCLUSIVAMENTE no simulador local (client_teste_agente).
        // Nenhum envio automático de WhatsApp é permitido a partir do navegador.
      }, blockIdx * 800);
    });
  };

  const [maluHandoffState, setMaluHandoffState] = useState(() => {
    try {
      const saved = localStorage.getItem('araujo_malu_handoff_state');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [lastSimulationTelemetry, setLastSimulationTelemetry] = useState(null);

  const pauseMaluForClient = async (client, operatorName = null) => {
    if (!client) return;
    const phone = String(client.phone || client.jid || '').replace(/\D/g, '');
    const assumedBy = operatorName || profile?.name || 'Corretor';
    const nextEntry = {
      humanPaused: true,
      assumedBy,
      assumedAt: new Date().toISOString(),
    };
    setMaluHandoffState(prev => {
      const updated = { ...prev, [client.id]: nextEntry, ...(phone ? { [phone]: nextEntry } : {}) };
      try { localStorage.setItem('araujo_malu_handoff_state', JSON.stringify(updated)); } catch {}
      return updated;
    });
    if (phone) {
      localStorage.setItem(`crmbase_sdr_paused_${phone}`, '1');
      fetch('/api/malu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'handoff_control',
          mode: 'pause',
          phone,
          clientName: client.name || 'Cliente',
          operatorName: assumedBy,
        }),
      }).catch(() => {});
    }
  };

  const resumeMaluForClient = async (client, operatorName = null) => {
    if (!client) return;
    const phone = String(client.phone || client.jid || '').replace(/\D/g, '');
    const resumedBy = operatorName || profile?.name || 'Corretor';
    const nextEntry = {
      humanPaused: false,
      assumedBy: null,
      resumedBy,
      resumedAt: new Date().toISOString(),
    };
    setMaluHandoffState(prev => {
      const updated = { ...prev, [client.id]: nextEntry, ...(phone ? { [phone]: nextEntry } : {}) };
      try { localStorage.setItem('araujo_malu_handoff_state', JSON.stringify(updated)); } catch {}
      return updated;
    });
    if (phone) {
      localStorage.removeItem(`crmbase_sdr_paused_${phone}`);
      fetch('/api/malu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'handoff_control',
          mode: 'resume',
          phone,
          operatorName: resumedBy,
        }),
      }).catch(() => {});
    }
  };

  const simulateAgentResponse = async (inputText, fileData = null, siteContext = null) => {
    try {
      const res = await fetch('/api/malu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'simulate',
          text: inputText,
          simPhone: '5533900000000',
          simName: 'Cliente Teste (Simulador)',
          siteContext: siteContext || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.replyText) {
          setLastSimulationTelemetry(data);
          dispatchAiReply('client_teste_agente', data.replyText);
          return;
        }
      }
    } catch (err) {
      console.warn('[MALU Simulador] Fallback local:', err.message);
    }

    // Fallback seguro caso /api/malu não esteja disponível em dev local puro do Vite
    dispatchAiReply(
      'client_teste_agente',
      localStorage.getItem('crmbase_sdr_welcome') ||
        'Olá! Seja bem-vindo à Araújo Imóveis! Meu nome é Malu. É um prazer atender você! Como posso ajudar hoje?'
    );
  };

  const sendMessage = (clientId, text, file = null, senderName = null, quotedMessage = null) => {
    if (!text.trim() && !file) return;
    
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (clientId === 'client_teste_agente') {
      const customerMsg = {
        id: `m_c_${Date.now()}`,
        sender: 'contact',
        text,
        time: timeNow,
        file,
        senderName: 'Simulador',
        timestamp: Math.floor(Date.now() / 1000),
        quotedMessage
      };

      setChats(prev => ({
        ...prev,
        client_teste_agente: [...(prev.client_teste_agente || []), customerMsg]
      }));

      simulateAgentResponse(text, file);
      return;
    }

    // Se um corretor/operador respondeu no CRM, suspende imediatamente a Malu para não disputar atendimento
    if (senderName !== 'Sistema' && senderName !== 'Malu') {
      const targetClient = clientsRef.current.find(c => c.id === clientId);
      if (targetClient) {
        pauseMaluForClient(targetClient, senderName || profile?.name || 'Corretor');
      }
    }

    const userMsg = {
      id: `m_u_${Date.now()}`,
      sender: 'user',
      text,
      time: timeNow,
      file,
      senderName,
      timestamp: Math.floor(Date.now() / 1000),
      quotedMessage
    };

    setChats(prev => ({
      ...prev,
      [clientId]: [...(prev[clientId] || []), userMsg]
    }));

    // Save operator message to Supabase chat history table
    saveChatMessageToSupabase(clientId, 'operador', text || (file ? file.name : ''), file, senderName);

    // Sincroniza envio de mensagens e arquivos com o WhatsApp real (apenas para mensagens não geradas pelo sistema)
    if (waStatus === 'ONLINE' && senderName !== 'Sistema') {
      const client = clients.find(c => c.id === clientId);
      if (client) {
        let recipientJid = client.jid;
        if (!recipientJid) {
          const cleanPhone = client.phone.replace(/\D/g, '');
          const numberOnly = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
          recipientJid = `${numberOnly}@s.whatsapp.net`;
        }

        if (file && file.url) {
          const parts = file.url.split(';base64,');
          if (parts.length === 2) {
            const mimetype = parts[0].replace('data:', '');
            const rawBase64 = parts[1];
            
            let mediatype = "document";
            if (mimetype.startsWith("image/")) mediatype = "image";
            else if (mimetype.startsWith("video/")) mediatype = "video";
            else if (mimetype.startsWith("audio/")) mediatype = "audio";

            if (mediatype === "audio") {
              const body = {
                number: recipientJid,
                audio: rawBase64
              };
              if (quotedMessage && quotedMessage.id && !quotedMessage.id.startsWith('m_u_') && !quotedMessage.id.startsWith('m_b_')) {
                body.quoted = {
                  key: {
                    id: quotedMessage.id,
                    fromMe: quotedMessage.sender === 'user',
                    remoteJid: recipientJid
                  },
                  message: {
                    conversation: quotedMessage.text || ""
                  }
                };
              }
              fetchEvolution(`/message/sendWhatsAppAudio/${EVO_CONFIG.encodedInstanceName}`, { method: 'POST', body: JSON.stringify(body) })
                .then(res => res.json())
                .then(data => {
                  if (data && data.key && data.key.id) {
                    setChats(prev => ({
                      ...prev,
                      [clientId]: (prev[clientId] || []).map(m => m.id === userMsg.id ? { ...m, keyId: data.key.id } : m)
                    }));
                  }
                })
                .catch(err => console.error("Erro de rede ao enviar áudio pelo WhatsApp:", err));
            } else {
              const captionToSend = senderName && text ? `*${senderName}:*\n${text}` : (text || "");
              const body = {
                number: recipientJid,
                mediatype: mediatype,
                mimetype: mimetype,
                media: rawBase64,
                fileName: file.name,
                caption: captionToSend
              };
              if (quotedMessage && quotedMessage.id && !quotedMessage.id.startsWith('m_u_') && !quotedMessage.id.startsWith('m_b_')) {
                body.quoted = {
                  key: {
                    id: quotedMessage.id,
                    fromMe: quotedMessage.sender === 'user',
                    remoteJid: recipientJid
                  },
                  message: {
                    conversation: quotedMessage.text || ""
                  }
                };
              }
              fetchEvolution(`/message/sendMedia/${EVO_CONFIG.encodedInstanceName}`, { method: 'POST', body: JSON.stringify(body) })
                .then(res => res.json())
                .then(data => {
                  if (data && data.key && data.key.id) {
                    setChats(prev => ({
                      ...prev,
                      [clientId]: (prev[clientId] || []).map(m => m.id === userMsg.id ? { ...m, keyId: data.key.id } : m)
                    }));
                  }
                })
                .catch(err => console.error("Erro ao enviar mídia pelo WhatsApp:", err));
            }
          }
        } else {
          const textToSend = senderName ? `*${senderName}:*\n${text}` : text;
          const body = {
            number: recipientJid,
            text: textToSend
          };
          if (quotedMessage && quotedMessage.id && !quotedMessage.id.startsWith('m_u_') && !quotedMessage.id.startsWith('m_b_')) {
            body.quoted = {
              key: {
                id: quotedMessage.id,
                fromMe: quotedMessage.sender === 'user',
                remoteJid: recipientJid
              },
              message: {
                conversation: quotedMessage.text || ""
              }
            };
          }
          fetchEvolution(`/message/sendText/${EVO_CONFIG.encodedInstanceName}`, { method: 'POST', body: JSON.stringify(body) })
            .then(res => res.json())
            .then(data => {
              const returnedKeyId = data?.key?.id || data?.id || data?.keyId;
              if (returnedKeyId) {
                userMsg.keyId = returnedKeyId;
                setChats(prev => {
                  const msgs = prev[clientId] || [];
                  const updated = msgs.map(m => m.id === userMsg.id ? { ...m, keyId: returnedKeyId } : m);
                  return { ...prev, [clientId]: updated };
                });
              }
            })
            .catch(err => console.error("Erro de rede ao enviar pelo WhatsApp:", err));
        }
      }
    }

    // Check if auto-reply is enabled in profile (only run if offline)
    if (profile.autoReply && waStatus !== 'ONLINE') {
      setTimeout(() => {
        const replyMsg = {
          id: `m_b_${Date.now()}`,
          sender: 'contact',
          text: botResponses[Math.floor(Math.random() * botResponses.length)],
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          timestamp: Math.floor(Date.now() / 1000)
        };
        
        setChats(prev => ({
          ...prev,
          [clientId]: [...(prev[clientId] || []), replyMsg]
        }));
      }, 1500);
    }
  };

  const reactToMessage = (clientId, messageId, emoji) => {
    setChats(prev => {
      const clientMessages = prev[clientId] || [];
      const updatedMessages = clientMessages.map(msg => {
        if (msg.id === messageId) {
          return {
            ...msg,
            reaction: msg.reaction === emoji ? null : emoji
          };
        }
        return msg;
      });
      return {
        ...prev,
        [clientId]: updatedMessages
      };
    });
  };

  const [deletedMessageKeys, setDeletedMessageKeys] = useState({});
  const deletedMessageKeysRef = useRef(deletedMessageKeys);
  useEffect(() => {
    deletedMessageKeysRef.current = deletedMessageKeys;
  }, [deletedMessageKeys]);

  const [editedMessageTexts, setEditedMessageTexts] = useState({});
  const editedMessageTextsRef = useRef(editedMessageTexts);
  useEffect(() => {
    editedMessageTextsRef.current = editedMessageTexts;
  }, [editedMessageTexts]);

  const editMessage = (clientId, messageId, newText) => {
    if (!newText || !newText.trim()) return;
    const cleanNewText = newText.trim().replace(/^\*[^*]+:\*\s*/, '');

    const clientMsgs = chatsRef.current[clientId] || [];
    let targetMsg = clientMsgs.find(m => m.id === messageId || m.keyId === messageId);
    if (!targetMsg && messageId) {
      targetMsg = clientMsgs.find(m => m.id.includes(messageId) || (m.keyId && messageId.includes(m.keyId)));
    }

    const targetId = targetMsg?.id || messageId;
    let realKeyId = targetMsg?.keyId || (targetMsg?.id && !targetMsg.id.startsWith('m_u_') ? targetMsg.id : messageId);
    if (!realKeyId || realKeyId.startsWith('m_u_')) {
      const lastUserMsgWithKey = [...clientMsgs].reverse().find(m => m.sender === 'user' && m.keyId && !m.keyId.startsWith('m_u_'));
      if (lastUserMsgWithKey) {
        realKeyId = lastUserMsgWithKey.keyId;
      }
    }
    const isFromMe = targetMsg ? targetMsg.sender === 'user' : true;

    // Check if the original message had a signature like *miguel:*
    const matchSig = (targetMsg?.text || '').match(/^(\*[^*]+:\*\s*)/);
    const textToStore = matchSig ? `${matchSig[1]}${cleanNewText}` : cleanNewText;

    // Persist edited text in ref state so syncWhatsAppChats won't revert it
    setEditedMessageTexts(prev => ({
      ...prev,
      [messageId]: textToStore,
      [targetId]: textToStore,
      [realKeyId]: textToStore
    }));

    setChats(prev => {
      const msgs = prev[clientId] || [];
      const updated = msgs.map(m => {
        if (m.id === messageId || m.id === targetId || (m.keyId && (m.keyId === messageId || m.keyId === realKeyId))) {
          return { ...m, text: textToStore, isEdited: true };
        }
        return m;
      });
      return { ...prev, [clientId]: updated };
    });

    if (waStatus === 'ONLINE' && clientId !== 'client_teste_agente') {
      const client = clientsRef.current.find(c => c.id === clientId);
      if (client && client.jid) {
        fetchEvolution(`/message/edit/${EVO_CONFIG.encodedInstanceName}`, {
          method: 'POST',
          body: JSON.stringify({
            number: client.jid,
            text: textToStore,
            messageId: realKeyId,
            key: {
              id: realKeyId,
              fromMe: isFromMe,
              remoteJid: client.jid
            }
          })
        })
        .then(res => res.json())
        .then(data => logToDisk("Evolution editMessage response: " + JSON.stringify(data)))
        .catch(err => console.error("Erro ao editar mensagem no WhatsApp:", err));
      }
    }
  };

  const deleteSingleMessage = (clientId, messageId) => {
    const clientMsgs = chatsRef.current[clientId] || [];
    let targetMsg = clientMsgs.find(m => m.id === messageId || m.keyId === messageId);
    if (!targetMsg && messageId) {
      targetMsg = clientMsgs.find(m => m.id.includes(messageId) || (m.keyId && messageId.includes(m.keyId)));
    }

    // Security & Rule Check 1: Only user-sent messages can be deleted from WhatsApp
    if (targetMsg && targetMsg.sender !== 'user') {
      alert("Apenas mensagens enviadas por você (CRM) podem ser solicitadas para exclusão no WhatsApp.");
      return;
    }

    // Security & Rule Check 2: Require valid Baileys WhatsApp keyId
    let realKeyId = targetMsg?.keyId || (targetMsg?.id && !targetMsg.id.startsWith('m_u_') ? targetMsg.id : null);
    if (!realKeyId || realKeyId.startsWith('m_u_')) {
      // Look up keyId from userMsg state or latest user message with valid key
      const lastUserMsgWithKey = [...clientMsgs].reverse().find(m => m.sender === 'user' && m.keyId && !m.keyId.startsWith('m_u_'));
      if (lastUserMsgWithKey) {
        realKeyId = lastUserMsgWithKey.keyId;
      }
    }

    if (!realKeyId || realKeyId.startsWith('m_u_')) {
      alert("Não foi possível localizar o identificador oficial do WhatsApp (wamid/keyId) para esta mensagem. A exclusão não pode ser realizada.");
      logToDisk("deleteSingleMessage FALHA: wamid nao localizado para messageId=" + messageId, "WARN");
      return;
    }

    const isFromMe = true;

    // Record both internal ID and WhatsApp keyId in deleted keys filter
    setDeletedMessageKeys(prev => ({
      ...prev,
      [messageId]: true,
      [realKeyId]: true
    }));

    setChats(prev => {
      const msgs = prev[clientId] || [];
      const updated = msgs.filter(m => m.id !== messageId && m.keyId !== messageId && m.keyId !== realKeyId);
      return { ...prev, [clientId]: updated };
    });

    if (waStatus === 'ONLINE' && clientId !== 'client_teste_agente') {
      const client = clientsRef.current.find(c => c.id === clientId);
      if (client && client.jid) {
        logToDisk("deleteSingleMessage: sending delete request for keyId: " + realKeyId + " jid: " + client.jid);
        
        const payload = {
          number: client.jid,
          messageId: realKeyId,
          id: realKeyId,
          key: {
            id: realKeyId,
            fromMe: isFromMe,
            remoteJid: client.jid
          }
        };

        // Send DELETE request first
        fetchEvolution(`/message/deleteMessageForEveryone/${EVO_CONFIG.encodedInstanceName}`, {
          method: 'DELETE',
          body: JSON.stringify(payload)
        })
        .then(res => res.json().catch(() => ({})))
        .then(data => {
          logToDisk("Evolution DELETE deleteMessageForEveryone response: " + JSON.stringify(data));
          if (data && (data.error || data.statusCode >= 400 || data.status === 404)) {
            // Fallback to POST method if DELETE is rejected by API route
            fetchEvolution(`/message/deleteMessageForEveryone/${EVO_CONFIG.encodedInstanceName}`, {
              method: 'POST',
              body: JSON.stringify(payload)
            })
            .then(res => res.json().catch(() => ({})))
            .then(postData => logToDisk("Evolution POST deleteMessageForEveryone response: " + JSON.stringify(postData)))
            .catch(err => console.error("Erro no fallback POST ao apagar no WhatsApp:", err));
          }
        })
        .catch(err => console.error("Erro ao apagar mensagem no WhatsApp:", err));
      }
    }
  };

  // Kanban operations
  const moveKanbanCard = (cardId, targetColumn) => {
    setKanbanCards(prev => prev.map(card => {
      if (card.id === cardId) {
        const pipelines = mergePipelinesPreservingExisting(safeJsonParse(localStorage.getItem('crmbase_pipelines'), []));
        const columns = mergeColumnsPreservingExisting(safeJsonParse(localStorage.getItem('crmbase_columns'), []));

        const targetColObj = columns.find(c => c && c.id === targetColumn);
        let foundPipe = targetColObj ? pipelines.find(p => p && p.id === targetColObj.pipelineId) : null;

        if (!foundPipe) {
          const parts = targetColumn.split('_');
          const prefix = parts.length > 2 && parts[0] === 'pipe' ? `${parts[0]}_${parts[1]}` : parts[0];
          foundPipe = pipelines.find(p => {
            if (p.id === 'pessoal' && prefix === 'pessoal') return true;
            if (p.id === 'contabil_fiscal' && prefix === 'contabil') return true;
            if (p.id === 'documentos_fiscais' && prefix === 'documentos') return true;
            if (p.id === 'administrativo' && prefix === 'admin') return true;
            return p.id === prefix;
          });
        }

        const newPipelineId = foundPipe?.id || card.pipelineId || 'pipe_novo_lead';
        const newStatus = foundPipe ? foundPipe.name : (card.pipelineName || 'Novo Lead / Qualificação');
        
        setClients(cls => cls.map(c => c.id === card.clientId ? { ...c, status: newStatus } : c));
        
        // Persiste a movimentação manual no backend da Malu para nunca ser sobrescrita após recarregar
        if (card.maluPhone || String(card.id || '').startsWith('k_wa_')) {
          fetch('/api/malu', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'manual_move_card',
              cardId: card.id,
              phone: card.maluPhone || '',
              targetColumn,
              pipelineId: newPipelineId,
              pipelineName: newStatus,
            }),
          }).catch(() => {});
        }

        return {
          ...card,
          column: targetColumn,
          columnName: targetColObj?.name || card.columnName,
          pipelineId: newPipelineId,
          pipelineName: newStatus,
          manuallyMoved: true,
          manuallyMovedAt: new Date().toISOString(),
        };
      }
      return card;
    }));
  };

  const addKanbanCard = (card) => {
    const newCard = {
      ...card,
      id: `k_${Date.now()}`
    };
    setKanbanCards(prev => [...prev, newCard]);
  };

  const updateKanbanCard = (updatedCard) => {
    setKanbanCards(prev => prev.map(c => c.id === updatedCard.id ? updatedCard : c));
  };

  const deleteKanbanCard = (cardId) => {
    const card = kanbanCards.find(c => c.id === cardId);
    if (card) {
      const id = card.clientId;
      const cleanPhone = card.clientPhone ? card.clientPhone.replace(/\D/g, '') : '';
      const suffix = cleanPhone ? cleanPhone.slice(-8) : '';
      
      logToDisk(`deleteKanbanCard: Clearing triage flags for card client ${id} (phone suffix: ${suffix})`);
      localStorage.removeItem(`crmbase_triage_routed_${id}`);
      localStorage.removeItem(`crmbase_triage_routed_${suffix}`);
      localStorage.removeItem(`crmbase_triage_routed_time_${id}`);
      localStorage.removeItem(`crmbase_triage_routed_time_${suffix}`);
      localStorage.removeItem(`crmbase_triage_sent_${cleanPhone}`);
      localStorage.removeItem(`crmbase_triage_sent_${suffix}`);
      localStorage.removeItem(`crmbase_triage_sent_time_${suffix}`);
      localStorage.removeItem(`crmbase_triage_sent_time_${cleanPhone}`);
    }
    setKanbanCards(prev => prev.filter(c => c.id !== cardId));
  };

  // Quick Links operations
  const addQuickLink = (link) => {
    const newLink = {
      ...link,
      id: `l_${Date.now()}`,
      clicks: 0
    };
    setQuickLinks(prev => [...prev, newLink]);
  };

  const deleteQuickLink = (linkId) => {
    setQuickLinks(prev => prev.filter(l => l.id !== linkId));
  };

  const clickLink = (linkId) => {
    setQuickLinks(prev => prev.map(l => l.id === linkId ? { ...l, clicks: l.clicks + 1 } : l));
  };

  // Quick Replies (Respostas Rápidas) operations
  const addQuickReply = (reply) => {
    const cleanShortcut = (reply.shortcut || '').replace(/^\/+/, '').trim();
    const newReply = {
      id: `qr_${Date.now()}`,
      shortcut: cleanShortcut,
      title: reply.title.trim(),
      content: reply.content.trim()
    };
    setQuickReplies(prev => [...prev, newReply]);
  };

  const deleteQuickReply = (replyId) => {
    setQuickReplies(prev => prev.filter(r => r.id !== replyId));
  };

  const updateQuickReply = (updatedReply) => {
    const cleanShortcut = (updatedReply.shortcut || '').replace(/^\/+/, '').trim();
    setQuickReplies(prev => prev.map(r => r.id === updatedReply.id ? {
      ...updatedReply,
      shortcut: cleanShortcut,
      title: updatedReply.title.trim(),
      content: updatedReply.content.trim()
    } : r));
  };

  // Profile operations
  const updateProfile = (updatedProfile) => {
    setProfile(prev => {
      const newProfile = { ...prev, ...updatedProfile };
      // Also update system users list if the email matches
      setSystemUsers(prevUsers => prevUsers.map(u => {
        if (u.email.trim().toLowerCase() === prev.email.trim().toLowerCase()) {
          return {
            ...u,
            name: newProfile.name,
            email: newProfile.email,
            phone: newProfile.phone,
            linkWhatsapp: newProfile.linkWhatsapp || newProfile.whatsappLink || '',
            password: newProfile.password || u.password,
          };
        }
        return u;
      }));
      return newProfile;
    });
  };

  const fetchMediaBase64 = async (messageId) => {
    try {
      const res = await fetchEvolution(`/chat/getBase64FromMediaMessage/${EVO_CONFIG.encodedInstanceName}`, { 
        method: 'POST', 
        body: JSON.stringify({
          message: {
            key: {
              id: messageId
            }
          }
        })
      });
      if (!res.ok) {
        logToDisk("fetchMediaBase64 error: status=" + res.status, "ERROR");
        return null;
      }
      const data = await res.json();
      return data.base64 || null;
    } catch (err) {
      logToDisk("fetchMediaBase64 network error: " + err.message, "ERROR");
      return null;
    }
  };

  // Poll for pipeline updates from Vercel Serverless Webhook
  useEffect(() => {
    const pollPipelineUpdates = async () => {
      try {
        const lastPoll = localStorage.getItem('crmbase_last_pipeline_poll') || '0';
        const res = await fetch(`/api/webhook?since=${lastPoll}`);
        if (res.ok) {
          const data = await res.json();
          const updates = data.updates || [];
          if (updates.length > 0) {
            logToDisk("pollPipelineUpdates: received " + updates.length + " pipeline updates from server");
            
            setClients(prevClients => {
              let hasChanges = false;
              const newClients = prevClients.map(c => {
                const cleanPhone = c.phone.replace(/\D/g, '');
                // Find matching update by suffix matching (last 8 digits)
                const match = updates.find(u => cleanPhone.endsWith(u.phone.slice(-8)));
                if (match && c.status !== match.pipeline) {
                  hasChanges = true;
                  return { ...c, status: match.pipeline };
                }
                return c;
              });

              if (hasChanges) {
                // Update corresponding Kanban cards or create one if it doesn't exist
                setKanbanCards(prevCards => {
                  const updatedCards = [...prevCards];
                  updates.forEach(upd => {
                    const client = newClients.find(c => c.phone.replace(/\D/g, '').endsWith(upd.phone.slice(-8)));
                    if (client) {
                      const cardIndex = updatedCards.findIndex(card => card.clientId === client.id);
                      if (cardIndex !== -1) {
                        updatedCards[cardIndex] = {
                          ...updatedCards[cardIndex],
                          column: mapStatusToColumn(client.status)
                        };
                      } else {
                        // Create a new card!
                        const newCard = {
                          id: `k_wa_${client.phone.slice(-8)}`,
                          clientId: client.id,
                          title: `${client.name} - Novo Registro`,
                          desc: `Cliente iniciado via WhatsApp (Atualizado via Webhook externo para ${client.status}).`,
                          column: mapStatusToColumn(client.status),
                          priority: "Média",
                          date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                        };
                        updatedCards.push(newCard);
                      }
                    }
                  });
                  return updatedCards;
                });
                return newClients;
              }
              return prevClients;
            });
          }
          localStorage.setItem('crmbase_last_pipeline_poll', Date.now().toString());
        }
      } catch (err) {
        console.error("Error polling pipeline updates:", err);
      }
    };

    pollPipelineUpdates();
    const interval = setInterval(pollPipelineUpdates, 5000);
    return () => clearInterval(interval);
  }, []);

  const markReturnAlertRead = async ({ alertId, cardId, phone } = {}) => {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    setReturnAlerts((prev) =>
      (prev || []).map((a) => {
        if (!a) return a;
        const isMatch =
          (alertId && a.id === alertId) ||
          (cardId && a.cardId === cardId) ||
          (cleanPhone && String(a.phone || '').replace(/\D/g, '').endsWith(cleanPhone.slice(-8)));
        return isMatch ? { ...a, status: 'read', readAt: new Date().toISOString() } : a;
      })
    );
    setKanbanCards((prev) =>
      (prev || []).map((c) => {
        if (!c) return c;
        const isMatch =
          (cardId && c.id === cardId) ||
          (cleanPhone && String(c.maluPhone || '').replace(/\D/g, '').endsWith(cleanPhone.slice(-8)));
        return isMatch ? { ...c, hasNewMessage: false, newMessageCount: 0, unassignedReturn: false } : c;
      })
    );
    try {
      await fetch('/api/malu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mark_alert_read',
          alertId: alertId || null,
          cardId: cardId || null,
          phone: cleanPhone || '',
          userId: profile?.id || null,
          userEmail: profile?.email || null,
          userName: profile?.name || null,
        }),
      });
    } catch {}
  };

  const openConversationFromAlert = (alert) => {
    if (!alert) return;
    markReturnAlertRead({ alertId: alert.id, cardId: alert.cardId, phone: alert.phone });
    const cleanPhone = String(alert.phone || '').replace(/\D/g, '');
    const suffix = cleanPhone.slice(-8);
    const matchedClient = (clients || []).find(
      (c) =>
        c &&
        (c.id === alert.clientId ||
          (suffix && String(c.phone || '').replace(/\D/g, '').endsWith(suffix)))
    );
    const targetClientId = matchedClient?.id || alert.clientId || (cleanPhone ? `c_wa_${cleanPhone}` : null);
    if (targetClientId) {
      setActiveChatClientId(targetClientId);
    }
    setActiveModule('conversas');
  };

  // Deep link direto para conversa a partir do alerta interno (?module=conversas&clientId=...&phone=...)
  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const targetModule = params.get('module');
      const targetClientId = params.get('clientId');
      const targetPhone = String(params.get('phone') || '').replace(/\D/g, '');
      if (targetModule === 'conversas' && (targetClientId || targetPhone)) {
        const suffix = targetPhone.slice(-8);
        const matched = (clients || []).find(
          (c) =>
            c &&
            ((targetClientId && c.id === targetClientId) ||
              (suffix && String(c.phone || '').replace(/\D/g, '').endsWith(suffix)))
        );
        const resolvedId = matched?.id || targetClientId || (targetPhone ? `c_wa_${targetPhone}` : null);
        if (resolvedId) {
          setActiveChatClientId(resolvedId);
          setActiveModule('conversas');
          markReturnAlertRead({ phone: targetPhone });
        }
      }
    } catch {}
  }, [clients.length]);

  // Sincronização automática dos leads da Malu com Clientes e Kanban (respeitando pipelines/etapas existentes)
  useEffect(() => {
    const syncMaluLeadsToKanban = async () => {
      try {
        const res = await fetch('/api/malu?action=conversations', { cache: 'no-store' });
        if (!res.ok) {
          setMaluKanbanSyncState('error');
          return;
        }
        const data = await res.json();
        const convs = Array.isArray(data?.conversations) ? data.conversations : [];
        const backendCards = Array.isArray(data?.kanbanCards) ? data.kanbanCards : [];
        const backendAlerts = Array.isArray(data?.returnAlerts) ? data.returnAlerts : [];
        setReturnAlerts(backendAlerts);
        setMaluKanbanSyncState('ready');
        if (convs.length === 0 && backendCards.length === 0) return;

        // Consulta exclusivamente os pipelines e colunas JÁ EXISTENTES no CRM (sem criar/excluir/renomear)
        const existingPipes = mergePipelinesPreservingExisting(safeJsonParse(localStorage.getItem('crmbase_pipelines'), []));
        const existingCols = mergeColumnsPreservingExisting(safeJsonParse(localStorage.getItem('crmbase_columns'), []));
        if (existingCols.length === 0) return;

        const normTxt = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        const resolveExistingColumn = (targetColId, targetPipeId, targetPipeName, stageRank = 0) => {
          // 1. Tenta usar exatamente a coluna pelo ID real se ela já existir
          const directCol = existingCols.find(c => c.id === targetColId);
          if (directCol) {
            const pipe = existingPipes.find(p => p.id === directCol.pipelineId);
            return { colId: directCol.id, pipeName: pipe ? pipe.name : (targetPipeName || 'Novo Lead / Qualificação') };
          }
          // 2. Procura pipeline existente compatível com a intenção (Aluguel, Compra, Venda, Avaliação)
          const targetPipe = existingPipes.find(p => {
            const pn = normTxt(p.name);
            if (targetPipeId === 'pipe_aluguel') return pn.includes('alug');
            if (targetPipeId === 'pipe_compra') return pn.includes('compr');
            if (targetPipeId === 'pipe_venda') return pn.includes('vend');
            if (targetPipeId === 'pipe_avaliacao') return pn.includes('avaliac');
            return false;
          });
          const pipeCols = targetPipe ? existingCols.filter(c => c.pipelineId === targetPipe.id) : [];
          if (pipeCols.length > 0) {
            const rank = Math.min(Number(stageRank || 0), pipeCols.length - 1);
            return { colId: pipeCols[rank].id, pipeName: targetPipe.name };
          }
          // 3. Fallback: primeira coluna existente de entrada (Novos Leads)
          const entryCol = existingCols.find(c => c.id === 'col_novo_lead' || normTxt(c.name).includes('novo')) || existingCols[0];
          const entryPipe = existingPipes.find(p => p.id === entryCol.pipelineId);
          return { colId: entryCol.id, pipeName: entryPipe ? entryPipe.name : 'Novo Lead / Qualificação' };
        };

        const isSimPhoneOrOrigin = (phoneVal, origVal, isSimFlag) => {
          const p = String(phoneVal || '').replace(/\D/g, '');
          const orig = String(origVal || '').toLowerCase();
          return Boolean(
            isSimFlag ||
            orig === 'simulador' ||
            orig === 'site_simulador' ||
            !p ||
            p === '5533900000000' ||
            p === '5533900000099' ||
            p === '5533900009999'
          );
        };

        const realConvs = convs.filter(c => !isSimPhoneOrOrigin(c.phone, c.origin, c.isSimulator));
        const realBackendCards = backendCards.filter(card => !isSimPhoneOrOrigin(card.maluPhone, card.origin, card.isSimulator));

        // Remove eventuais contatos residuais do simulador que tenham sido gravados em clients
        setClients(prev => {
          const filtered = (prev || []).filter(c => !c || !isSimPhoneOrOrigin(c.phone, c.origem || c.origin, c.isSimulator));
          return filtered.length !== (prev || []).length ? filtered : prev;
        });

        // 1. Garantir cadastro imediato sem duplicidade em clients (com instanceName compatível com filtro do Kanban)
        let clientByPhoneSuffix = new Map();
        setRawClients(prevClients => {
          let changed = false;
          const next = [...prevClients];
          realConvs.forEach(conv => {
            const cleanPhone = String(conv.phone || '').replace(/\D/g, '');
            const suffix = cleanPhone.slice(-8);
            const resolved = resolveExistingColumn(conv.columnId, conv.pipelineId, conv.pipelineName, conv.stageRank);
            const idx = next.findIndex(c => String(c.phone || '').replace(/\D/g, '').endsWith(suffix));
            if (idx === -1) {
              changed = true;
              const newClient = {
                id: `c_wa_${cleanPhone}`,
                name: conv.name && conv.name !== 'Cliente' ? conv.name : `Lead ${cleanPhone}`,
                phone: cleanPhone,
                jid: conv.remoteJid || `${cleanPhone}@s.whatsapp.net`,
                instanceName: EVO_CONFIG.instanceName || 'araujo-imoveis',
                origem: conv.origin || 'whatsapp',
                status: resolved.pipeName,
                tipoDemanda: conv.intent || 'indefinido',
                imovelInteresse: conv.extractedProfile?.codigoImovel
                  ? `${conv.extractedProfile.codigoImovel} - ${conv.extractedProfile.tituloImovel || conv.extractedProfile.tipoImovel || ''}`.trim()
                  : '',
                createdAt: conv.createdAt || new Date().toISOString(),
                historicoAtividades: [],
              };
              next.unshift(newClient);
              clientByPhoneSuffix.set(suffix, newClient);
            } else {
              const existing = next[idx];
              const updatedClient = {
                ...existing,
                instanceName: existing.instanceName || EVO_CONFIG.instanceName || 'araujo-imoveis',
                name: (!existing.name || existing.name.startsWith('Lead ')) && conv.name && conv.name !== 'Cliente' ? conv.name : existing.name,
                status: resolved.pipeName || existing.status,
                tipoDemanda: conv.intent && conv.intent !== 'indefinido' ? conv.intent : existing.tipoDemanda,
                imovelInteresse: conv.extractedProfile?.codigoImovel
                  ? `${conv.extractedProfile.codigoImovel} - ${conv.extractedProfile.tituloImovel || conv.extractedProfile.tipoImovel || ''}`.trim()
                  : existing.imovelInteresse,
              };
              if (
                updatedClient.name !== existing.name ||
                updatedClient.status !== existing.status ||
                updatedClient.imovelInteresse !== existing.imovelInteresse ||
                updatedClient.instanceName !== existing.instanceName
              ) {
                changed = true;
                next[idx] = updatedClient;
              }
              clientByPhoneSuffix.set(suffix, updatedClient);
            }
          });
          return changed ? next : prevClients;
        });

        // 2. Sincronizar cards persistidos no backend diretamente para o Kanban (sem duplicar e respeitando movimentação manual)
        setKanbanCards(prevCards => {
          let changed = false;
          const nextCards = [...prevCards];

          // Usa backendCards como fonte da verdade; fallback para realConvs apenas para conversas comerciais pré-existentes sem card no backend
          const sourceCards = realBackendCards.length > 0
            ? realBackendCards
            : realConvs
                .filter(c => c.intent !== 'retirada_chave_escritorio')
                .map(c => {
                  const cleanPhone = String(c.phone || '').replace(/\D/g, '');
                  const suffix = cleanPhone.slice(-8);
                  return {
                    id: `k_wa_${suffix}`,
                    clientId: `c_wa_${cleanPhone}`,
                    maluPhone: cleanPhone,
                    demandKey: c.intent || 'indefinido',
                    pipelineId: c.pipelineId || 'pipe_novo_lead',
                    pipelineName: c.pipelineName || 'Novo Lead / Qualificação',
                    column: c.columnId || 'col_novo_lead',
                    stageRank: Number(c.stageRank || 0),
                    title: `${c.name && c.name !== 'Cliente' ? c.name : cleanPhone} - ${c.pipelineName || 'Novo Lead'}`,
                    desc: `WhatsApp: ${cleanPhone}\nOrigem: ${c.origin || 'whatsapp'}\nDemanda: ${c.pipelineName || c.intent || 'Novo Lead'}`,
                    priority: (c.maturityLevel || 1) >= 4 ? 'Alta' : (c.maturityLevel || 1) >= 3 ? 'Média' : 'Baixa',
                    date: new Date().toISOString().split('T')[0],
                    manuallyMoved: false,
                  };
                });

          sourceCards.forEach(bCard => {
            const cleanPhone = String(bCard.maluPhone || '').replace(/\D/g, '');
            const suffix = cleanPhone.slice(-8);
            const clientId = clientByPhoneSuffix.get(suffix)?.id || bCard.clientId || `c_wa_${cleanPhone}`;
            const resolved = resolveExistingColumn(bCard.column, bCard.pipelineId, bCard.pipelineName, bCard.stageRank);

            const cardIdx = nextCards.findIndex(
              card =>
                card.id === bCard.id ||
                card.clientId === clientId ||
                (card.maluPhone && String(card.maluPhone).replace(/\D/g, '').endsWith(suffix))
            );

            if (cardIdx === -1) {
              changed = true;
              const resolvedCol = existingCols.find(c => c.id === resolved.colId);
              nextCards.push({
                ...bCard,
                clientId,
                column: resolved.colId,
                pipelineId: resolvedCol?.pipelineId || bCard.pipelineId || 'pipe_novo_lead',
                pipelineName: resolved.pipeName || bCard.pipelineName || 'Novo Lead / Qualificação',
              });
            } else {
              const existingCard = nextCards[cardIdx];
              const isManuallyMoved = Boolean(existingCard.manuallyMoved || bCard.manuallyMoved);
              const nextCol = isManuallyMoved ? existingCard.column : resolved.colId;
              const nextColObj = existingCols.find(c => c.id === nextCol);
              const nextPipeId = nextColObj?.pipelineId || bCard.pipelineId || existingCard.pipelineId;
              const nextPipeName = existingPipes.find(p => p.id === nextPipeId)?.name || resolved.pipeName || existingCard.pipelineName;
              if (
                existingCard.column !== nextCol ||
                existingCard.pipelineId !== nextPipeId ||
                existingCard.desc !== bCard.desc ||
                existingCard.title !== bCard.title ||
                existingCard.priority !== bCard.priority ||
                Boolean(existingCard.hasNewMessage) !== Boolean(bCard.hasNewMessage) ||
                Number(existingCard.newMessageCount || 0) !== Number(bCard.newMessageCount || 0) ||
                Boolean(existingCard.unassignedReturn) !== Boolean(bCard.unassignedReturn) ||
                existingCard.assignedBroker !== (bCard.assignedBroker || existingCard.assignedBroker)
              ) {
                changed = true;
                nextCards[cardIdx] = {
                  ...existingCard,
                  title: bCard.title,
                  desc: bCard.desc,
                  column: nextCol,
                  pipelineId: nextPipeId,
                  pipelineName: nextPipeName,
                  demandKey: bCard.demandKey || existingCard.demandKey,
                  stageRank: Math.max(Number(existingCard.stageRank || 0), Number(bCard.stageRank || 0)),
                  priority: bCard.priority || existingCard.priority,
                  assignedBroker: bCard.assignedBroker || existingCard.assignedBroker || null,
                  assignedUserId: bCard.assignedUserId || existingCard.assignedUserId || null,
                  assignedUserEmail: bCard.assignedUserEmail || existingCard.assignedUserEmail || null,
                  hasNewMessage: Boolean(bCard.hasNewMessage),
                  newMessageCount: Number(bCard.newMessageCount || 0),
                  unassignedReturn: Boolean(bCard.unassignedReturn),
                  returnAlertId: bCard.returnAlertId || existingCard.returnAlertId || null,
                  lastCustomerMessageText: bCard.lastCustomerMessageText || existingCard.lastCustomerMessageText || '',
                  lastCustomerMessageAt: bCard.lastCustomerMessageAt || existingCard.lastCustomerMessageAt || null,
                  manuallyMoved: isManuallyMoved,
                };
              }
            }
          });
          return changed ? nextCards : prevCards;
        });
      } catch (err) {
        setMaluKanbanSyncState('error');
        console.warn('[MALU Kanban Sync] aviso:', err.message);
      }
    };

    syncMaluLeadsToKanban();
    const maluInterval = setInterval(syncMaluLeadsToKanban, 8000);
    return () => clearInterval(maluInterval);
  }, []);



  return (
    <AppContext.Provider value={{
      isAuthenticated,
      theme,
      setTheme,
      activeModule,
      setActiveModule,
      activeChatClientId,
      setActiveChatClientId,
      clients,
      kanbanCards,
      maluKanbanSyncState,
      returnAlerts,
      markReturnAlertRead,
      openConversationFromAlert,
      chats,
      quickLinks,
      profile,
      systemUsers,
      setSystemUsers,
      login,
      logout,
      register,
      addClient,
      updateClient,
      deleteClient,
      clearChat,
      sendMessage,
      reactToMessage,
      editMessage,
      deleteSingleMessage,
      moveKanbanCard,
      addKanbanCard,
      updateKanbanCard,
      deleteKanbanCard,
      addQuickLink,
      deleteQuickLink,
      clickLink,
      quickReplies,
      addQuickReply,
      deleteQuickReply,
      updateQuickReply,
      updateProfile,
      waStatus,
      setWaStatus,
      waInstances,
      setWaInstances,
      selectedInstanceFilter,
      setSelectedInstanceFilter,
      addWaInstance,
      removeWaInstance,
      unreadChats,
      setUnreadChats,
      fetchMediaBase64,
      // Portal Exports
      portalUsers,
      setPortalUsers,
      properties,
      setProperties,
      contracts,
      setContracts,
      financialRecords,
      setFinancialRecords,
      maintenanceRequests,
      setMaintenanceRequests,
      portalMessages,
      setPortalMessages,
      activityLogs,
      setActivityLogs,
      authorizeMaintenance,
      createMaintenanceRequest,
      sendPortalMessage,
      deletePortalMessage,
      updateMaintenanceStatus,
      registerActivityLog,
      clearActivityLogs,
      quickLoginPortal,
      impersonatorProfile,
      exitPortalPreview,
      impersonatedRole,
      isRealAdmin,
      effectiveRole,
      startRoleImpersonation,
      stopRoleImpersonation,
      createPortalUser,
      deletePortalUser,
      deleteUser,
      createProperty,
      createContract,
      recordTenantPayment,
      recordOwnerPayout,
      fichasVisita,
      setFichasVisita,
      addFichaVisita,
      updateFichaVisita,
      deleteFichaVisita,
      convertFichaToProperty,
      demandasLocacao,
      setDemandasLocacao,
      imoveisContratos,
      setImoveisContratos,
      saveImovelContrato,
      imoveisVistorias,
      setImoveisVistorias,
      saveImovelVistoria,
      safeStorageSet,
      sanitizeForStorage,
      maluHandoffState,
      lastSimulationTelemetry,
      setLastSimulationTelemetry,
      pauseMaluForClient,
      resumeMaluForClient
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp deve ser usado dentro de um AppProvider');
  }
  return context;
};

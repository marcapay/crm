import React, { useState, useMemo, useRef } from 'react';
import { useApp, isMessageUnder30Days, isLogFromToday } from '../context/AppContext';
import {
  Users,
  Building,
  Building2,
  Wrench,
  DollarSign,
  MessageSquare,
  Activity,
  CheckCircle,
  Clock,
  AlertTriangle,
  Send,
  Eye,
  Edit,
  ShieldAlert,
  Calendar,
  Filter,
  Plus,
  Trash2,
  Search,
  User,
  Reply,
  FileText,
  UploadCloud,
  X,
  Paperclip,
  Star,
  ArrowUp,
  ArrowDown,
  Phone,
  MessageCircle,
  Award,
  Check,
  HardHat,
  Sparkles,
  MapPin,
  KeyRound,
  ExternalLink,
  Download,
  Mail,
  ShieldCheck,
  Save,
  Copy,
  TrendingUp
} from 'lucide-react';
import QuadroInvestidores from './QuadroInvestidores';

const ESPECIALIDADES_PRESTADORES = [
  'Pintor',
  'Eletricista',
  'Pedreiro / Alvenaria',
  'Carpinteiro / Marceneiro',
  'Bombeiro Hidráulico',
  'Gesseiro / Drywall',
  'Serralheiro',
  'Chaveiro',
  'Ar-Condicionado / Refrigeração',
  'Limpeza / Diarista / Pós-Obra',
  'Vidraceiro / Esquadrias',
  'Capina e Limpeza de Lotes',
  'Manutenção de Piscina',
  'Jardinagem',
  'Construção (Cercas, Quiosques e Telhados)',
  'Outro'
];

const DEFAULT_PRESTADORES = [
  // ================= PINTOR =================
  {
    id: 'prov_pintor_1',
    nome: 'Marcos - Pintor (Gamba)',
    especialidade: 'Pintor',
    telefone: '(33) 9905-9842',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 1,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_pintor_2',
    nome: 'Marco Aurélio - Pintor',
    especialidade: 'Pintor',
    telefone: '(33) 9982-0378',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 2,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_pintor_3',
    nome: 'Cássio - Pintor',
    especialidade: 'Pintor',
    telefone: '(33) 9970-3932',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 3,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= ELETRICISTA =================
  {
    id: 'prov_eletricista_1',
    nome: 'Horlando - Eletricista',
    especialidade: 'Eletricista',
    telefone: '(33) 9918-6707',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 4,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_eletricista_2',
    nome: 'Geovane Eletricista',
    especialidade: 'Eletricista',
    telefone: '(33) 8841-8593',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 5,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_eletricista_3',
    nome: 'Josué Eletricista',
    especialidade: 'Eletricista',
    telefone: '(33) 9907-3623',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 6,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_eletricista_4',
    nome: 'Marcos - Eletricista',
    especialidade: 'Eletricista',
    telefone: '(33) 9968-4449',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 7,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_eletricista_5',
    nome: 'Maxssuel - Faz Tudo (Eletricista / Pedreiro)',
    especialidade: 'Eletricista',
    telefone: '(33) 9996-5554',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 8,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= PEDREIRO =================
  {
    id: 'prov_pedreiro_1',
    nome: 'Elias - Pedreiro',
    especialidade: 'Pedreiro / Alvenaria',
    telefone: '(33) 9953-9315',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 9,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_pedreiro_2',
    nome: 'Carlinhos - Pedreiro',
    especialidade: 'Pedreiro / Alvenaria',
    telefone: '(33) 9972-7212',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 10,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_pedreiro_3',
    nome: 'Tião - Pedreiro e Eletricista',
    especialidade: 'Pedreiro / Alvenaria',
    telefone: '(31) 9700-2215',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 11,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= CARPINTEIRO / MARCENEIRO =================
  {
    id: 'prov_carpinteiro_1',
    nome: 'Cabeção - Carpinteiro',
    especialidade: 'Carpinteiro / Marceneiro',
    telefone: '(33) 9963-8020',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 12,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_carpinteiro_2',
    nome: 'Carlos - Marceneiro / Carpinteiro (Assentar Porta)',
    especialidade: 'Carpinteiro / Marceneiro',
    telefone: '(33) 9908-2552',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 13,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_carpinteiro_3',
    nome: 'Carlos Henrique - Carpinteiro (Instalar Porta)',
    especialidade: 'Carpinteiro / Marceneiro',
    telefone: '(33) 9910-7019',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 14,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_carpinteiro_4',
    nome: 'Edim - Marceneiro / Carpinteiro (Assentar Porta)',
    especialidade: 'Carpinteiro / Marceneiro',
    telefone: '(33) 9988-5212',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 15,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_carpinteiro_5',
    nome: 'Chiquinho - Carpinteiro / Marceneiro',
    especialidade: 'Carpinteiro / Marceneiro',
    telefone: '(33) 9951-3920',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 16,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= BOMBEIRO HIDRÁULICO =================
  {
    id: 'prov_hidraulico_1',
    nome: 'Welington - Bombeiro Hidráulico',
    especialidade: 'Bombeiro Hidráulico',
    telefone: '(33) 9917-2110',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 17,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_hidraulico_2',
    nome: 'Fabiano - Bombeiro Hidráulico (Churrasqueiro)',
    especialidade: 'Bombeiro Hidráulico',
    telefone: '(33) 9731-5955',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 18,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_hidraulico_3',
    nome: 'Jhon Wesley - Bombeiro Hidráulico (Filho)',
    especialidade: 'Bombeiro Hidráulico',
    telefone: '(33) 9997-0866',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 19,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_hidraulico_4',
    nome: 'Vinicius - Bombeiro Hidráulico / Eletricista',
    especialidade: 'Bombeiro Hidráulico',
    telefone: '(33) 9926-6829',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 20,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_hidraulico_5',
    nome: 'Wesley - Bombeiro / Eletricista / Gesseiro',
    especialidade: 'Bombeiro Hidráulico',
    telefone: '(33) 9979-5241',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 21,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= GESSEIRO =================
  {
    id: 'prov_gesseiro_1',
    nome: 'Fernando - Gesseiro (Marido da Bárbara)',
    especialidade: 'Gesseiro / Drywall',
    telefone: '(33) 9973-6252',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 22,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_gesseiro_2',
    nome: 'Romildo - Gesseiro',
    especialidade: 'Gesseiro / Drywall',
    telefone: '(33) 9931-7852',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 23,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_gesseiro_3',
    nome: 'Netinho Gesso',
    especialidade: 'Gesseiro / Drywall',
    telefone: '(33) 9982-9277',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 24,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_gesseiro_4',
    nome: 'Duda Gesso',
    especialidade: 'Gesseiro / Drywall',
    telefone: '(33) 9936-7233',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 25,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_gesseiro_5',
    nome: 'Dirceu - Gesso',
    especialidade: 'Gesseiro / Drywall',
    telefone: '(33) 9944-8245',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 26,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= SERRALHEIRO =================
  {
    id: 'prov_serralheiro_1',
    nome: 'Edmar Serralheiro',
    especialidade: 'Serralheiro',
    telefone: '(33) 9917-4911',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 27,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_serralheiro_2',
    nome: 'José Márcio - Serralheiro',
    especialidade: 'Serralheiro',
    telefone: '(33) 9973-1481',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 28,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_serralheiro_3',
    nome: 'Paulão - Serralheiro',
    especialidade: 'Serralheiro',
    telefone: '(33) 9968-5114',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 29,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_serralheiro_4',
    nome: 'Wander - Serralheiro (Gomes)',
    especialidade: 'Serralheiro',
    telefone: '(33) 8886-8260',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 30,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= CAPINA E LIMPEZA DE LOTES =================
  {
    id: 'prov_capina_1',
    nome: 'Alan - Limpeza de Lotes / Jardinagem',
    especialidade: 'Capina e Limpeza de Lotes',
    telefone: '(33) 9943-1677',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 31,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_capina_2',
    nome: 'Cosme - Limpeza e Capina de Lotes (Ubaporanga)',
    especialidade: 'Capina e Limpeza de Lotes',
    telefone: '(33) 8453-6438',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: 'Ubaporanga',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 32,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_capina_3',
    nome: 'Marcos Vinicius - Limpeza de Lotes',
    especialidade: 'Capina e Limpeza de Lotes',
    telefone: '(33) 9873-1507',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 33,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_capina_4',
    nome: 'Sinésio - Capina de Terreno',
    especialidade: 'Capina e Limpeza de Lotes',
    telefone: '(33) 9947-4214',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 34,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_capina_5',
    nome: 'Lucas - Limpeza de Lotes',
    especialidade: 'Capina e Limpeza de Lotes',
    telefone: '(33) 9900-7184',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 35,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_capina_6',
    nome: 'Wanderley - Limpeza de Lotes',
    especialidade: 'Capina e Limpeza de Lotes',
    telefone: '(33) 9960-8955',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 36,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_capina_7',
    nome: 'Ezequiel - Limpeza de Lotes e Gramados',
    especialidade: 'Capina e Limpeza de Lotes',
    telefone: '(33) 9924-1369',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 37,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= MANUTENÇÃO DE PISCINA =================
  {
    id: 'prov_piscina_1',
    nome: 'Ferreira - Limpeza de Piscina',
    especialidade: 'Manutenção de Piscina',
    telefone: '(33) 8428-9250',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 38,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= JARDINAGEM =================
  {
    id: 'prov_jardinagem_1',
    nome: 'Fláviano - Cerca / Paisagismo',
    especialidade: 'Jardinagem',
    telefone: '(27) 99715-1860',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 39,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_jardinagem_2',
    nome: 'Gilmar Rosa - Jardinagem',
    especialidade: 'Jardinagem',
    telefone: '(31) 99699-5228',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 40,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_jardinagem_3',
    nome: 'Milton - Jardinagem',
    especialidade: 'Jardinagem',
    telefone: '(33) 98861-4011',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 41,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_jardinagem_4',
    nome: 'Juarez - Jardinagem',
    especialidade: 'Jardinagem',
    telefone: '(33) 99961-7432',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 42,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_jardinagem_5',
    nome: 'Mateus Ferreira - Jardinagem',
    especialidade: 'Jardinagem',
    telefone: '(33) 99902-1447',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 43,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_jardinagem_6',
    nome: 'Carlos Souza - Jardinagem',
    especialidade: 'Jardinagem',
    telefone: '(33) 99846-8939',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 44,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },

  // ================= CONSTRUÇÃO (CERCAS, QUIOSQUES E TELHADOS) =================
  {
    id: 'prov_construcao_1',
    nome: 'Arinaldo (Gui)',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99929-2109',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 45,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_2',
    nome: 'Carlos Henrique (Kaka)',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99980-6250',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 46,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_3',
    nome: 'Gilmar Rosa',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(31) 99699-5228',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 47,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_4',
    nome: 'Juarez',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99879-4446',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 48,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_5',
    nome: 'Juarez Paulo',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99951-1998',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 49,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_6',
    nome: 'Luiz Eucalipto',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99951-2738',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 50,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_7',
    nome: 'Mateus Ferreira',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99902-1447',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 51,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_8',
    nome: 'Sérgio Teixeira (Goiaba)',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99936-0191',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 52,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_9',
    nome: 'Ulisses (Licim)',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99930-8429',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 53,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_10',
    nome: 'Vicente Lucas',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 98831-9385',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 54,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_11',
    nome: 'Felipe',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99862-7326',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 55,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  },
  {
    id: 'prov_construcao_12',
    nome: 'Baiano (Carpinteiro)',
    especialidade: 'Construção (Cercas, Quiosques e Telhados)',
    telefone: '(33) 99914-8050',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 56,
    status: 'Ativo',
    observacoes: '',
    historicoServicos: []
  }
];

export default function PainelGestaoPortais({ standaloneSection = null }) {
  const isStandaloneProviders = standaloneSection === 'prestadores';
  const {
    portalUsers = [],
    setPortalUsers,
    systemUsers = [],
    setSystemUsers,
    clients = [],
    updateClient,
    profile,
    properties = [],
    contracts = [],
    setContracts,
    financialRecords = [],
    maintenanceRequests = [],
    portalMessages = [],
    activityLogs = [],
    clearActivityLogs,
    updateMaintenanceStatus,
    sendPortalMessage,
    deletePortalMessage,
    quickLoginPortal,
    deletePortalUser,
    deleteUser,
    createProperty,
    createContract,
    recordTenantPayment,
    recordOwnerPayout
  } = useApp();

  const [deletedClientKeys, setDeletedClientKeys] = useState(() => {
    try {
      const raw = localStorage.getItem('crmbase_deleted_users');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.map(x => String(x || '').trim().toLowerCase()).filter(Boolean) : [];
    } catch {
      return [];
    }
  });

  const isClientEntryDeleted = (entry) => {
    if (!entry) return true;
    const idKey = String(entry.id || '').trim().toLowerCase();
    const emailKey = String(entry.email || '').trim().toLowerCase();
    const syntheticEmail = idKey ? `${idKey}@portal.com` : '';
    return deletedClientKeys.some(k =>
      (idKey && k === idKey) ||
      (emailKey && k === emailKey) ||
      (syntheticEmail && k === syntheticEmail)
    );
  };

  const isWhatsappGroupClient = (c) => {
    if (!c) return true;
    const jid = String(c.jid || c.remoteJid || '').toLowerCase();
    const phoneDigits = String(c.phone || c.telefone || '').replace(/\D/g, '');
    return Boolean(c.isGroup || jid.endsWith('@g.us') || (phoneDigits.startsWith('120363') && phoneDigits.length >= 15));
  };

  // Clientes exibe exclusivamente Proprietários e Inquilinos cadastrados no Portal/Sistema
  // (nunca importa automaticamente leads/contatos crus do WhatsApp ou testes do simulador)
  const allUsers = [
    ...(systemUsers || []),
    ...(portalUsers || [])
  ].filter(u => !isClientEntryDeleted(u));
  const uniqueUsers = [];
  const seenMap = new Map();
  allUsers.forEach(u => {
    if (!u) return;
    const key = (u.email || u.id || '').toLowerCase();
    if (!seenMap.has(key)) {
      const merged = { ...u };
      seenMap.set(key, merged);
      uniqueUsers.push(merged);
    } else {
      // Mescla campos complementares (cpf, rg, address, phone, spouse, notes, password) caso um dos registros esteja mais completo
      const existing = seenMap.get(key);
      ['phone', 'cpf', 'rg', 'address', 'spouse', 'notes', 'password', 'color', 'avatar'].forEach(field => {
        if (!existing[field] && u[field]) {
          existing[field] = u[field];
        }
      });
    }
  });

  const activePortalUsers = uniqueUsers.filter(u => {
    if (!u) return false;
    const role = (u.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return role.includes('proprietar') || role.includes('inquilino') || role.includes('locador') || role.includes('locatario');
  });

  const availableOwners = uniqueUsers.filter(u => {
    if (!u) return false;
    const roleNorm = (u.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return roleNorm.includes('proprietar') || roleNorm.includes('locador') || roleNorm.includes('dono') || !roleNorm;
  });

  const ownerOptions = availableOwners.length > 0 ? availableOwners : uniqueUsers;

  const availableTenants = uniqueUsers.filter(u => {
    if (!u) return false;
    const roleNorm = (u.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return roleNorm.includes('inquilino') || roleNorm.includes('locatario') || roleNorm.includes('morador') || !roleNorm;
  });

  const tenantOptions = availableTenants.length > 0 ? availableTenants : uniqueUsers;

  const isUserAdmin = (profile?.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes('admin') || 
                      (profile?.email || '').toLowerCase() === 'admin@araujo.com' || 
                      (profile?.name || '').toLowerCase().includes('miguel') || 
                      profile?.isAdmin || 
                      profile?.role === 'Administrador';

  const visiblePortalMessages = (portalMessages || []).filter(isMessageUnder30Days).filter(msg => {
    if (!msg) return false;
    if (isUserAdmin) return true;

    const currentId = (profile?.id || '').toString();
    const currentEmail = (profile?.email || '').toLowerCase();
    const currentName = (profile?.name || '').toLowerCase();

    const senderId = (msg.senderId || '').toString();
    const senderEmail = (msg.senderEmail || '').toLowerCase();
    const senderName = (msg.senderName || '').toLowerCase();

    const recipientId = (msg.recipientId || '').toString();
    const recipientEmail = (msg.recipientEmail || '').toLowerCase();

    const isSender = (currentId && senderId && currentId === senderId) ||
                     (currentEmail && senderEmail && currentEmail === senderEmail) ||
                     (currentName && senderName && currentName === senderName);

    const isRecipient = (currentId && recipientId && currentId === recipientId) ||
                        (currentEmail && recipientEmail && currentEmail === recipientEmail);

    return isSender || isRecipient;
  });

  const formatMoney = (val) => {
    const num = Number(val);
    return isNaN(num) ? '0,00' : num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const [activeSubTab, setActiveSubTab] = useState('usuarios'); // 'usuarios', 'manutencoes', 'repasses', 'mensagens', 'logs'
  const [selectedMaint, setSelectedMaint] = useState(null);
  const [budgetValueInput, setBudgetValueInput] = useState('');
  const [budgetSupplierInput, setBudgetSupplierInput] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  // Modals
  const [showPropModal, setShowPropModal] = useState(false);
  const [newPropTitle, setNewPropTitle] = useState('');
  const [newPropAddress, setNewPropAddress] = useState('');
  const [newPropRent, setNewPropRent] = useState('2500.00');
  const [newPropOwnerId, setNewPropOwnerId] = useState('');
  const [newPropTenantId, setNewPropTenantId] = useState('');

  // Contrato do Imóvel no Cadastro
  const [newContractFile, setNewContractFile] = useState(null);
  const [newContractNumber, setNewContractNumber] = useState('');
  const [newContractStartDate, setNewContractStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newContractEndDate, setNewContractEndDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().split('T')[0];
  });
  const [newContractDueDate, setNewContractDueDate] = useState('10');
  const [newContractAdjustmentIndex, setNewContractAdjustmentIndex] = useState('IGP-M Anual');
  const [newContractGuarantee, setNewContractGuarantee] = useState('Fiador Solidário');
  const contractFileInputRef = useRef(null);

  const handleContractFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      alert('O arquivo selecionado é maior que 15MB. Por favor selecione um arquivo menor.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setNewContractFile({
        name: file.name,
        size: (file.size / 1024 > 1024) 
          ? (file.size / (1024 * 1024)).toFixed(1) + ' MB' 
          : Math.round(file.size / 1024) + ' KB',
        type: file.type,
        dataUrl: event.target.result,
        uploadedAt: new Date().toISOString()
      });
    };
    reader.readAsDataURL(file);
  };

  const [showMessageModal, setShowMessageModal] = useState(false);
  const [msgTargetUser, setMsgTargetUser] = useState('');
  const [msgSubjectInput, setMsgSubjectInput] = useState('');
  const [msgBodyInput, setMsgBodyInput] = useState('');

  // Central de Recados - Estados e Separação por Inquilino e Proprietário
  const [msgRoleFilter, setMsgRoleFilter] = useState('todos'); // 'todos', 'inquilinos', 'proprietarios'
  const [selectedMsgContactId, setSelectedMsgContactId] = useState('all');
  const [msgSearchContact, setMsgSearchContact] = useState('');

  const isTenantRole = (role) => {
    const r = (role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return r.includes('inquilino') || r.includes('locatario') || r.includes('morador');
  };

  const isOwnerRole = (role) => {
    const r = (role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return r.includes('proprietar') || r.includes('locador') || r.includes('dono');
  };

  const doesMsgMatchUser = (msg, u) => {
    if (!msg || !u) return false;
    const uId = (u.id || '').toString();
    const uEmail = (u.email || '').toLowerCase().trim();
    const uName = (u.name || u.nome || '').toLowerCase().trim();

    const senderId = (msg.senderId || '').toString();
    const senderEmail = (msg.senderEmail || '').toLowerCase().trim();
    const senderName = (msg.senderName || '').toLowerCase().trim();

    const recipientId = (msg.recipientId || '').toString();
    const recipientEmail = (msg.recipientEmail || '').toLowerCase().trim();

    const isSender = (uId && senderId && uId === senderId) ||
                     (uEmail && senderEmail && uEmail === senderEmail) ||
                     (uName && senderName && uName === senderName);

    const isRecipient = (uId && recipientId && uId === recipientId) ||
                        (uEmail && recipientEmail && uEmail === recipientEmail);

    const isBroadcast = (msg.recipientId === 'all' || !msg.recipientId) &&
      ((msg.recipientRole === 'inquilino' && isTenantRole(u.role)) ||
       (msg.recipientRole === 'proprietario' && isOwnerRole(u.role)));

    return isSender || isRecipient || isBroadcast;
  };

  const portalContacts = useMemo(() => {
    const map = new Map();

    activePortalUsers.forEach(u => {
      if (!u) return;
      const key = (u.email || u.id || u.name || '').toLowerCase().trim();
      if (!key) return;
      const isTenant = isTenantRole(u.role);
      const isOwner = isOwnerRole(u.role);
      map.set(key, {
        id: u.id || key,
        name: u.name || u.nome || 'Contato',
        email: u.email || '',
        phone: u.phone || u.telefone || '',
        role: isTenant ? 'inquilino' : isOwner ? 'proprietario' : (u.role || 'inquilino'),
        roleLabel: isTenant ? 'Inquilino' : isOwner ? 'Proprietário' : (u.role || 'Inquilino'),
        messageCount: 0,
        lastMessageDate: ''
      });
    });

    visiblePortalMessages.forEach(msg => {
      if (!msg) return;
      const sRole = (msg.senderRole || '').toLowerCase();
      const isSenderClient = !sRole.includes('admin') && !sRole.includes('imobiliaria');
      const candidateKey = isSenderClient
        ? (msg.senderEmail || msg.senderId || msg.senderName || '').toLowerCase().trim()
        : (msg.recipientEmail || msg.recipientId || '').toLowerCase().trim();

      if (candidateKey && !map.has(candidateKey)) {
        const role = isTenantRole(msg.senderRole || msg.recipientRole) ? 'inquilino' : 'proprietario';
        map.set(candidateKey, {
          id: isSenderClient ? (msg.senderId || candidateKey) : (msg.recipientId || candidateKey),
          name: isSenderClient ? (msg.senderName || 'Contato') : 'Contato',
          email: isSenderClient ? (msg.senderEmail || '') : (msg.recipientEmail || ''),
          phone: '',
          role: role,
          roleLabel: role === 'inquilino' ? 'Inquilino' : 'Proprietário',
          messageCount: 0,
          lastMessageDate: ''
        });
      }
    });

    const list = Array.from(map.values());
    list.forEach(c => {
      const msgs = visiblePortalMessages.filter(m => doesMsgMatchUser(m, c));
      c.messageCount = msgs.length;
      if (msgs.length > 0) {
        c.lastMessageDate = msgs[0]?.date || '';
      }
    });

    return list.sort((a, b) => {
      if (a.messageCount > 0 && b.messageCount === 0) return -1;
      if (a.messageCount === 0 && b.messageCount > 0) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [activePortalUsers, visiblePortalMessages]);

  const filteredContacts = useMemo(() => {
    return portalContacts.filter(c => {
      if (msgRoleFilter === 'inquilinos' && c.role !== 'inquilino') return false;
      if (msgRoleFilter === 'proprietarios' && c.role !== 'proprietario') return false;
      if (msgSearchContact.trim()) {
        const q = msgSearchContact.toLowerCase().trim();
        const mName = c.name.toLowerCase().includes(q);
        const mEmail = c.email.toLowerCase().includes(q);
        const mPhone = (c.phone || '').includes(q);
        return mName || mEmail || mPhone;
      }
      return true;
    });
  }, [portalContacts, msgRoleFilter, msgSearchContact]);

  const selectedContact = useMemo(() => {
    if (selectedMsgContactId === 'all') return null;
    return portalContacts.find(c => c.id === selectedMsgContactId || (c.email && c.email.toLowerCase() === selectedMsgContactId.toLowerCase())) || null;
  }, [portalContacts, selectedMsgContactId]);

  const displayedPortalMessages = useMemo(() => {
    return visiblePortalMessages.filter(msg => {
      if (selectedContact) {
        return doesMsgMatchUser(msg, selectedContact);
      }
      if (msgRoleFilter === 'inquilinos') {
        const sRole = (msg.senderRole || '').toLowerCase();
        const rRole = (msg.recipientRole || '').toLowerCase();
        return isTenantRole(sRole) || isTenantRole(rRole);
      }
      if (msgRoleFilter === 'proprietarios') {
        const sRole = (msg.senderRole || '').toLowerCase();
        const rRole = (msg.recipientRole || '').toLowerCase();
        return isOwnerRole(sRole) || isOwnerRole(rRole);
      }
      return true;
    });
  }, [visiblePortalMessages, selectedContact, msgRoleFilter]);

  const handleCreatePropSubmit = (e) => {
    e.preventDefault();
    if (!newPropTitle.trim()) return;
    const owner = uniqueUsers.find(u => u.id === newPropOwnerId) ||
                  ownerOptions.find(u => u.id === newPropOwnerId) ||
                  ownerOptions[0] ||
                  { id: 'owner_gen', name: 'Proprietário' };

    const tenant = uniqueUsers.find(u => u.id === newPropTenantId) ||
                   tenantOptions.find(u => u.id === newPropTenantId) ||
                   null;

    const propId = 'prop_' + Date.now();
    const contractNum = newContractNumber?.trim() || `LOC-${new Date().getFullYear()}/${String((contracts?.length || 0) + 1).padStart(2, '0')}`;

    const createdProp = createProperty({
      id: propId,
      title: newPropTitle,
      address: newPropAddress,
      rentValue: newPropRent,
      ownerId: owner.id,
      ownerName: owner.name || owner.nome || 'Proprietário',
      currentTenantId: tenant ? tenant.id : null,
      currentTenantName: tenant ? (tenant.name || tenant.nome || 'Inquilino') : null,
      tenantId: tenant ? tenant.id : null,
      tenantName: tenant ? (tenant.name || tenant.nome || 'Inquilino') : null,
      status: tenant ? 'Alugado' : 'Disponível',
      contractNumber: contractNum,
      contractStartDate: newContractStartDate,
      contractEndDate: newContractEndDate,
      contractDueDate: newContractDueDate,
      contractAdjustmentIndex: newContractAdjustmentIndex,
      contractGuarantee: newContractGuarantee,
      contractFile: newContractFile ? {
        name: newContractFile.name,
        size: newContractFile.size,
        type: newContractFile.type,
        dataUrl: newContractFile.dataUrl,
        uploadedAt: new Date().toISOString()
      } : null
    });

    // Registra o contrato formalmente no sistema de contratos
    if (typeof createContract === 'function') {
      createContract({
        propertyId: propId,
        propertyName: newPropTitle,
        ownerId: owner.id,
        ownerName: owner.name || owner.nome || 'Proprietário',
        tenantId: tenant ? tenant.id : 'a_definir',
        tenantName: tenant ? (tenant.name || tenant.nome || 'Aguardando Inquilino') : 'Aguardando Inquilino',
        startDate: newContractStartDate || new Date().toISOString().split('T')[0],
        endDate: newContractEndDate || '2027-12-31',
        rentValue: parseFloat(newPropRent) || 2000.00,
        contractNumber: contractNum,
        dueDateDay: parseInt(newContractDueDate, 10) || 10,
        adjustmentIndex: newContractAdjustmentIndex || 'IGP-M Anual',
        guarantee: newContractGuarantee || 'Fiador Solidário',
        status: tenant ? 'Ativo' : 'Em Elaboração',
        documents: newContractFile ? [
          {
            id: 'doc_' + Date.now(),
            title: newContractFile.name,
            type: 'Contrato de Locação',
            date: new Date().toLocaleDateString('pt-BR'),
            size: newContractFile.size,
            url: newContractFile.dataUrl,
            fileBase64: newContractFile.dataUrl
          }
        ] : [
          {
            id: 'doc_' + Date.now(),
            title: `Contrato de Locação - ${newPropTitle}.pdf`,
            type: 'Locação',
            date: new Date().toLocaleDateString('pt-BR'),
            size: '1.2 MB',
            url: '#'
          }
        ]
      });
    }

    // Reset formulário
    setNewPropTitle('');
    setNewPropAddress('');
    setNewPropOwnerId('');
    setNewPropTenantId('');
    setNewContractFile(null);
    setNewContractNumber('');
    setNewContractStartDate(new Date().toISOString().split('T')[0]);
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    setNewContractEndDate(nextYear.toISOString().split('T')[0]);
    setNewContractDueDate('10');
    setNewContractAdjustmentIndex('IGP-M Anual');
    setNewContractGuarantee('Fiador Solidário');

    setShowPropModal(false);
    setActionNotice(`Imóvel "${newPropTitle}" e contrato cadastrados com sucesso!`);
    setTimeout(() => setActionNotice(''), 4000);
  };

  const handleSendAdminMessage = (e) => {
    e.preventDefault();
    if (!msgBodyInput.trim()) return;
    const recipient = activePortalUsers.find(u => u.id === msgTargetUser) || activePortalUsers[0];
    sendPortalMessage({
      senderId: profile?.id,
      senderEmail: profile?.email,
      senderRole: profile?.role || 'imobiliaria',
      senderName: profile?.name || 'Atendimento Araújo Imóveis',
      recipientRole: recipient?.role || 'cliente',
      recipientId: recipient?.id || 'all',
      recipientEmail: recipient?.email || '',
      subject: msgSubjectInput || 'Aviso do Portal Araújo Imóveis',
      body: msgBodyInput
    });
    setMsgBodyInput('');
    setMsgSubjectInput('');
    setShowMessageModal(false);
    setActionNotice(`Mensagem enviada para ${recipient?.name || 'cliente'}!`);
    setTimeout(() => setActionNotice(''), 4000);
  };

  const handleSaveBudgetAndForward = (e) => {
    e.preventDefault();
    if (!selectedMaint) return;
    const val = parseFloat(budgetValueInput);
    updateMaintenanceStatus(
      selectedMaint.id,
      'Aguardando proprietário',
      val,
      budgetSupplierInput,
      '21/08/2026',
      '14h às 16h'
    );
    setSelectedMaint(null);
    setActionNotice(`Orçamento de R$ ${val} cadastrado e encaminhado para o Proprietário!`);
    setTimeout(() => setActionNotice(''), 4000);
  };

  const handleSetSchedule = (maintId) => {
    updateMaintenanceStatus(
      maintId,
      'Prestador agendado',
      undefined,
      undefined,
      '22/08/2026',
      '09h às 11h'
    );
    setActionNotice(`Prestador agendado para o chamado ${maintId}!`);
    setTimeout(() => setActionNotice(''), 4000);
  };

  const handleMarkCompleted = (maintId) => {
    updateMaintenanceStatus(maintId, 'Concluído');
    setActionNotice(`Chamado ${maintId} marcado como CONCLUÍDO!`);
    setTimeout(() => setActionNotice(''), 4000);
  };

  // ================= PRESTADORES DE SERVIÇOS (ADMIN EXCLUSIVO) =================
  const [serviceProviders, setServiceProviders] = useState(() => {
    try {
      // Limpa dados de versões anteriores para garantir perfis zerados
      try {
        localStorage.removeItem('araujo_prestadores_servico');
        localStorage.removeItem('araujo_prestadores_servico_v2');
        localStorage.removeItem('araujo_prestadores_servico_v3');
        localStorage.removeItem('araujo_prestadores_servico_v4');
      } catch (_) {}

      const storedV6 = localStorage.getItem('araujo_prestadores_servico_v6');
      if (storedV6) {
        const parsedV6 = JSON.parse(storedV6);
        if (Array.isArray(parsedV6) && parsedV6.length > 0) return parsedV6;
      }

      // Migração única de v5 -> v6: preserva avaliações já feitas e garante inclusão dos 26 novos prestadores (total 56)
      const storedV5 = localStorage.getItem('araujo_prestadores_servico_v5');
      let merged = DEFAULT_PRESTADORES;
      if (storedV5) {
        const parsedV5 = JSON.parse(storedV5);
        if (Array.isArray(parsedV5) && parsedV5.length > 0) {
          const existingIds = new Set(parsedV5.map(p => p.id));
          const additions = DEFAULT_PRESTADORES.filter(dp => !existingIds.has(dp.id));
          merged = [...parsedV5, ...additions];
        }
      }
      try {
        localStorage.setItem('araujo_prestadores_servico_v6', JSON.stringify(merged));
      } catch (_) {}
      return merged;
    } catch (e) {
      console.warn('Erro ao carregar prestadores do localStorage', e);
    }
    return DEFAULT_PRESTADORES;
  });

  const saveProviders = (newProviders) => {
    setServiceProviders(newProviders);
    try {
      localStorage.setItem('araujo_prestadores_servico_v6', JSON.stringify(newProviders));
    } catch (e) {
      console.error('Erro ao salvar prestadores', e);
    }
  };

  // Filtros de Usuários & Acessos (Layout em Lista)
  const [portalUserSearch, setPortalUserSearch] = useState('');
  const [portalUserRoleFilter, setPortalUserRoleFilter] = useState('Todos'); // 'Todos', 'Proprietário', 'Inquilino'

  const filteredPortalUsers = useMemo(() => {
    return (activePortalUsers || []).filter(u => {
      if (!u) return false;
      if (portalUserRoleFilter === 'Proprietário' && !isOwnerRole(u.role)) return false;
      if (portalUserRoleFilter === 'Inquilino' && !isTenantRole(u.role)) return false;
      if (portalUserSearch.trim()) {
        const q = portalUserSearch.toLowerCase().trim();
        return (
          (u.name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.phone || '').toLowerCase().includes(q) ||
          (u.cpf || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activePortalUsers, portalUserSearch, portalUserRoleFilter]);

  // ================= FICHA COMPLETA DO CLIENTE (MODAL AO CLICAR NO CONTATO) =================
  const [selectedClientDetailKey, setSelectedClientDetailKey] = useState(null);
  const [clientDetailTab, setClientDetailTab] = useState('dados'); // 'dados', 'contratos', 'imoveis', 'financeiro', 'atividades'
  const [isEditingClientDetail, setIsEditingClientDetail] = useState(false);
  const [clientEditForm, setClientEditForm] = useState({
    name: '',
    phone: '',
    cpf: '',
    rg: '',
    address: '',
    spouse: '',
    password: '',
    notes: ''
  });

  const formatBrDate = (dateStr) => {
    if (!dateStr) return '—';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
    }
    return dateStr;
  };

  const selectedClientDetail = useMemo(() => {
    if (!selectedClientDetailKey) return null;
    const keyLower = selectedClientDetailKey.toLowerCase();
    return (activePortalUsers || []).find(
      u => u && ((u.email || '').toLowerCase() === keyLower || String(u.id || '').toLowerCase() === keyLower)
    ) || null;
  }, [activePortalUsers, selectedClientDetailKey]);

  const handleOpenClientDetail = (user, startEditing = false) => {
    if (!user) return;
    setSelectedClientDetailKey(user.email || user.id);
    setClientDetailTab('dados');
    setIsEditingClientDetail(Boolean(startEditing));
    setClientEditForm({
      name: user.name || '',
      phone: user.phone || '',
      cpf: user.cpf || '',
      rg: user.rg || '',
      address: user.address || '',
      spouse: user.spouse || '',
      password: user.password || '123456',
      notes: user.notes || ''
    });
  };

  const [copiedClientInviteId, setCopiedClientInviteId] = useState(null);
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [isSavingNewClient, setIsSavingNewClient] = useState(false);
  const [newClientForm, setNewClientForm] = useState({
    name: '',
    email: '',
    phone: '',
    cpf: '',
    city: '',
    state: 'MG',
    role: 'Proprietário',
    password: '',
    color: '#3b82f6'
  });

  const CLIENT_COLORS = ['#3b82f6', '#10b981', '#ec4899', '#f97316', '#8b5cf6', '#f59e0b', '#06b6d4', '#14b8a6'];

  const handleOpenNewClientModal = () => {
    const nextColor = CLIENT_COLORS[((filteredPortalUsers?.length || portalUsers?.length || 0)) % CLIENT_COLORS.length];
    setNewClientForm({
      name: '',
      email: '',
      phone: '',
      cpf: '',
      city: '',
      state: 'MG',
      role: 'Proprietário',
      password: '',
      color: nextColor
    });
    setShowNewClientModal(true);
  };

  const handleCreatePortalClient = async (e) => {
    e.preventDefault();
    if (!newClientForm.name.trim() || !newClientForm.email.trim() || isSavingNewClient) return;

    const cleanEmail = newClientForm.email.trim().toLowerCase();
    const roleLabel = newClientForm.role || 'Proprietário';
    const newUser = {
      id: `usr_${roleLabel.toLowerCase().includes('inquilino') ? 'inq' : 'prop'}_${Date.now()}`,
      name: newClientForm.name.trim(),
      email: cleanEmail,
      phone: newClientForm.phone.trim(),
      cpf: newClientForm.cpf.trim(),
      city: newClientForm.city.trim(),
      state: newClientForm.state.trim().toUpperCase(),
      cidade: newClientForm.city.trim(),
      estado: newClientForm.state.trim().toUpperCase(),
      address: [newClientForm.city.trim(), newClientForm.state.trim().toUpperCase()].filter(Boolean).join(' - '),
      role: roleLabel,
      status: 'Ativo',
      password: (newClientForm.password || '').trim() || '123456',
      color: newClientForm.color || '#3b82f6'
    };

    setIsSavingNewClient(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upsert', user: newUser })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        alert(`Erro ao salvar cliente na nuvem: ${data?.error || 'tente novamente.'}`);
        return;
      }

      if (typeof setSystemUsers === 'function') {
        if (Array.isArray(data.users)) {
          setSystemUsers(data.users, { skipCloudSync: true, restoreEmails: [newUser.email, newUser.id] });
        } else {
          setSystemUsers(prev => [...(prev || []), newUser], { skipCloudSync: true, restoreEmails: [newUser.email, newUser.id] });
        }
      }

      if (typeof setPortalUsers === 'function') {
        const portalRole = roleLabel.toLowerCase().includes('inquilino') ? 'inquilino' : 'proprietario';
        setPortalUsers(prev => {
          const list = Array.isArray(prev) ? prev : [];
          const exists = list.some(u => (u.email || '').toLowerCase() === cleanEmail);
          if (exists) return list.map(u => ((u.email || '').toLowerCase() === cleanEmail ? { ...u, ...newUser, role: portalRole } : u));
          return [...list, { ...newUser, role: portalRole }];
        });
      }

      registerActivityLog(profile?.name || 'Administrador', `Cadastrou o cliente ${newUser.name} (${roleLabel})`);
      setShowNewClientModal(false);
      setActionNotice(`Cliente "${newUser.name}" cadastrado e sincronizado na nuvem com sucesso!`);
      setTimeout(() => setActionNotice(''), 4000);
    } catch (err) {
      alert(`Erro de conexão ao salvar cliente: ${err?.message || 'tente novamente.'}`);
    } finally {
      setIsSavingNewClient(false);
    }
  };

  const handleCopyClientInviteMessage = (user) => {
    if (!user) return;
    const currentUrl = typeof window !== 'undefined'
      ? (window.location.origin + window.location.pathname)
      : 'https://crm.araujoimoveiscaratinga.com.br/';
    const nameText = user.name || 'Cliente';
    const emailText = user.email || '[e-mail de acesso]';
    const passText = user.password || '123456';
    const clientBrand = import.meta.env.VITE_CLIENT_NAME || 'Araújo Imóveis';

    const messageTemplate = `Olá, *${nameText}*! 👋

Seu cadastro foi realizado com sucesso e seu acesso ao sistema *${clientBrand}* está pronto!

🚀 *Credenciais de Acesso ao Painel:*
🌐 *Link:* ${currentUrl}
📧 *E-mail:* ${emailText}
🔑 *Senha:* ${passText}`;

    const key = user.id || user.email || nameText;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(messageTemplate).then(() => {
        setCopiedClientInviteId(key);
        setActionNotice(`Mensagem de acesso de "${nameText}" copiada para a área de transferência!`);
        setTimeout(() => setCopiedClientInviteId(prev => (prev === key ? null : prev)), 2500);
        setTimeout(() => setActionNotice(''), 3500);
      }).catch(() => {});
    }
  };

  const handleResetClientPassword = (user) => {
    if (!user) return;
    if (!confirm(`Deseja gerar uma nova senha de acesso para "${user.name}"?`)) return;
    const newPassword = String(Math.floor(100000 + Math.random() * 900000));
    const matchUser = (x) =>
      x &&
      ((user.id && x.id === user.id) ||
        (user.email && x.email && x.email.toLowerCase() === user.email.toLowerCase()));

    if (typeof setPortalUsers === 'function') {
      setPortalUsers((prev) => (prev || []).map((x) => (matchUser(x) ? { ...x, password: newPassword } : x)));
    }
    if (typeof setSystemUsers === 'function') {
      setSystemUsers((prev) => (prev || []).map((x) => (matchUser(x) ? { ...x, password: newPassword } : x)));
    }
    setActionNotice(`Nova senha gerada para ${user.name}: ${newPassword}`);
    setTimeout(() => setActionNotice(''), 6000);
  };

  const handleNotifyClientPassword = (user) => {
    if (!user) return;
    const pass = user.password || '123456';
    const msg = [
      `Olá, ${user.name}!`,
      `Seus dados de acesso ao Portal da Araújo Imóveis:`,
      `Link: https://crm.araujoimoveiscaratinga.com.br`,
      `Login: ${user.email}`,
      `Senha: ${pass}`,
    ].join('\n');

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }

    const rawDigits = String(user.phone || '').replace(/\D/g, '');
    const waPhone = rawDigits.length === 10 || rawDigits.length === 11 ? `55${rawDigits}` : rawDigits;
    if (waPhone.length >= 10) {
      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
      setActionNotice(`Mensagem com a senha de ${user.name} pronta no WhatsApp (e copiada).`);
    } else {
      setActionNotice(`Dados de acesso de ${user.name} copiados para a área de transferência.`);
    }
    setTimeout(() => setActionNotice(''), 5000);
  };

  const handleStartEditClient = () => {
    if (!selectedClientDetail) return;
    setClientEditForm({
      name: selectedClientDetail.name || '',
      phone: selectedClientDetail.phone || '',
      cpf: selectedClientDetail.cpf || '',
      rg: selectedClientDetail.rg || '',
      address: selectedClientDetail.address || '',
      spouse: selectedClientDetail.spouse || '',
      password: selectedClientDetail.password || '123456',
      notes: selectedClientDetail.notes || ''
    });
    setIsEditingClientDetail(true);
  };

  const handleSaveClientDetail = (e) => {
    e.preventDefault();
    if (!selectedClientDetail) return;
    const targetEmail = (selectedClientDetail.email || '').toLowerCase();
    const targetId = selectedClientDetail.id;
    const patch = {
      name: clientEditForm.name.trim() || selectedClientDetail.name,
      phone: clientEditForm.phone.trim(),
      cpf: clientEditForm.cpf.trim(),
      rg: clientEditForm.rg.trim(),
      address: clientEditForm.address.trim(),
      spouse: clientEditForm.spouse.trim(),
      password: clientEditForm.password.trim() || selectedClientDetail.password || '123456',
      notes: clientEditForm.notes.trim()
    };

    const matchesTarget = (u) =>
      u && ((targetEmail && (u.email || '').toLowerCase() === targetEmail) || (targetId && u.id === targetId));

    if (typeof setSystemUsers === 'function') {
      setSystemUsers(prev => {
        const next = (prev || []).map(u => matchesTarget(u) ? { ...u, ...patch } : u);
        try { localStorage.setItem('crmbase_system_users', JSON.stringify(next)); } catch (err) {}
        fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next)
        }).catch(() => {});
        return next;
      });
    }
    if (typeof setPortalUsers === 'function') {
      setPortalUsers(prev => {
        const next = (prev || []).map(u => matchesTarget(u) ? { ...u, ...patch } : u);
        try { localStorage.setItem('araujo_portal_users', JSON.stringify(next)); } catch (err) {}
        return next;
      });
    }
    if (typeof updateClient === 'function') {
      const matchedClient = (clients || []).find(c =>
        c && (
          (targetId && c.id === targetId) ||
          (targetEmail && ((c.email || '').toLowerCase() === targetEmail || `${String(c.id || '').toLowerCase()}@portal.com` === targetEmail))
        )
      );
      if (matchedClient) {
        updateClient({ ...matchedClient, ...patch });
      }
    }

    setIsEditingClientDetail(false);
    setActionNotice(`Dados de ${patch.name} atualizados com sucesso!`);
    setTimeout(() => setActionNotice(''), 3500);
  };

  const handleAttachContractDoc = (contractId, file) => {
    if (!file || typeof setContracts !== 'function') return;
    if (file.size > 15 * 1024 * 1024) {
      alert('O arquivo selecionado é maior que 15MB. Por favor selecione um arquivo menor.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const sizeStr = file.size / 1024 > 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
      const newDoc = {
        id: `doc_${Date.now()}`,
        title: file.name,
        type: file.type?.includes('pdf') ? 'Documento PDF Anexado' : 'Arquivo Anexado',
        date: new Date().toLocaleDateString('pt-BR'),
        size: sizeStr,
        url: ev.target.result,
        dataUrl: ev.target.result
      };
      setContracts(prev => (prev || []).map(c => {
        if (c.id !== contractId) return c;
        const docs = Array.isArray(c.documents) ? [...c.documents, newDoc] : [newDoc];
        return { ...c, documents: docs };
      }));
      setActionNotice(`Documento "${file.name}" anexado ao contrato!`);
      setTimeout(() => setActionNotice(''), 3500);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveContractDoc = (contractId, docId) => {
    if (typeof setContracts !== 'function') return;
    if (!confirm('Deseja remover este documento do contrato?')) return;
    setContracts(prev => (prev || []).map(c => {
      if (c.id !== contractId) return c;
      return { ...c, documents: (c.documents || []).filter(d => d.id !== docId) };
    }));
  };

  const clientDetailData = useMemo(() => {
    if (!selectedClientDetail) {
      return { contracts: [], properties: [], financials: [], maintenances: [], messages: [] };
    }
    const uId = String(selectedClientDetail.id || '').toLowerCase();
    const uEmail = (selectedClientDetail.email || '').toLowerCase().trim();
    const uName = (selectedClientDetail.name || '').toLowerCase().trim();

    const matchesPerson = (idVal, emailVal, nameVal) => {
      const idNorm = String(idVal || '').toLowerCase();
      const emailNorm = (emailVal || '').toLowerCase().trim();
      const nameNorm = (nameVal || '').toLowerCase().trim();
      return (uId && idNorm && idNorm === uId) ||
             (uEmail && emailNorm && emailNorm === uEmail) ||
             (uName && nameNorm && nameNorm === uName);
    };

    const linkedContracts = (contracts || []).filter(c =>
      c && (
        matchesPerson(c.ownerId, c.ownerEmail, c.ownerName) ||
        matchesPerson(c.tenantId, c.tenantEmail, c.tenantName)
      )
    );

    const linkedPropertyIds = new Set(linkedContracts.map(c => c.propertyId).filter(Boolean));

    const linkedProperties = (properties || []).filter(p =>
      p && (
        linkedPropertyIds.has(p.id) ||
        matchesPerson(p.ownerId, p.ownerEmail, p.ownerName) ||
        matchesPerson(p.tenantId || p.currentTenantId, p.tenantEmail, p.tenantName || p.currentTenantName)
      )
    );

    linkedProperties.forEach(p => { if (p?.id) linkedPropertyIds.add(p.id); });

    const linkedFinancials = (financialRecords || []).filter(f =>
      f && (
        matchesPerson(f.ownerId, f.ownerEmail, f.ownerName) ||
        matchesPerson(f.tenantId, f.tenantEmail, f.tenantName) ||
        (f.propertyId && linkedPropertyIds.has(f.propertyId))
      )
    );

    const linkedMaintenances = (maintenanceRequests || []).filter(m =>
      m && (
        matchesPerson(m.ownerId, m.ownerEmail, m.ownerName) ||
        matchesPerson(m.tenantId, m.tenantEmail, m.tenantName) ||
        (m.propertyId && linkedPropertyIds.has(m.propertyId))
      )
    );

    const linkedMessages = (visiblePortalMessages || []).filter(msg => doesMsgMatchUser(msg, selectedClientDetail));

    return {
      contracts: linkedContracts,
      properties: linkedProperties,
      financials: linkedFinancials,
      maintenances: linkedMaintenances,
      messages: linkedMessages
    };
  }, [selectedClientDetail, contracts, properties, financialRecords, maintenanceRequests, visiblePortalMessages]);

  const [providerSearch, setProviderSearch] = useState('');
  const [providerSpecialtyFilter, setProviderSpecialtyFilter] = useState('todas');
  const [providerStarsFilter, setProviderStarsFilter] = useState('todas');
  const [providerSortBy, setProviderSortBy] = useState('fila'); // 'fila', 'estrelas', 'nome'

  // Modals for Prestador
  const [showProviderModal, setShowProviderModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);
  const [providerFormData, setProviderFormData] = useState({
    nome: '',
    especialidade: 'Pintor',
    telefone: '',
    telefoneSecundario: '',
    chavePix: '',
    bairrosAtendidos: '',
    precoMedio: '',
    estrelas: 0,
    prioridadeFila: 1,
    status: 'Ativo',
    observacoes: ''
  });

  // Modal for Avaliar Trabalho / Adicionar Serviço
  const [showWorkLogModal, setShowWorkLogModal] = useState(false);
  const [providerForWorkLog, setProviderForWorkLog] = useState(null);
  const [workLogFormData, setWorkLogFormData] = useState({
    imovel: '',
    servico: '',
    nota: 5,
    valor: '',
    data: new Date().toISOString().split('T')[0]
  });

  const handleSetStars = (providerId, newStars) => {
    const updated = serviceProviders.map(p => {
      if (p.id === providerId) {
        return { ...p, estrelas: newStars };
      }
      return p;
    });
    saveProviders(updated);
    setActionNotice(`Avaliação atualizada para ${newStars} estrela(s)!`);
    setTimeout(() => setActionNotice(''), 3000);
  };

  const handleMovePriority = (providerId, direction) => {
    const list = [...serviceProviders].sort((a, b) => (a.prioridadeFila || 99) - (b.prioridadeFila || 99));
    const idx = list.findIndex(p => p.id === providerId);
    if (idx === -1) return;

    if (direction === 'up' && idx > 0) {
      const prev = list[idx - 1];
      const curr = list[idx];
      const tempPrio = curr.prioridadeFila || (idx + 1);
      curr.prioridadeFila = prev.prioridadeFila || idx;
      prev.prioridadeFila = tempPrio;
      if (curr.prioridadeFila === prev.prioridadeFila) {
        curr.prioridadeFila = Math.max(1, curr.prioridadeFila - 1);
      }
    } else if (direction === 'down' && idx < list.length - 1) {
      const next = list[idx + 1];
      const curr = list[idx];
      const tempPrio = curr.prioridadeFila || (idx + 1);
      curr.prioridadeFila = next.prioridadeFila || (idx + 2);
      next.prioridadeFila = tempPrio;
      if (curr.prioridadeFila === next.prioridadeFila) {
        curr.prioridadeFila = curr.prioridadeFila + 1;
      }
    }

    const reordered = list.sort((a, b) => (a.prioridadeFila || 99) - (b.prioridadeFila || 99)).map((item, index) => ({
      ...item,
      prioridadeFila: index + 1
    }));

    saveProviders(reordered);
    setActionNotice('Ordem de prioridade da fila de chamados atualizada!');
    setTimeout(() => setActionNotice(''), 3000);
  };

  const handleOpenAddProvider = () => {
    setEditingProvider(null);
    setProviderFormData({
      nome: '',
      especialidade: providerSpecialtyFilter !== 'todas' ? providerSpecialtyFilter : 'Pintor',
      telefone: '',
      telefoneSecundario: '',
      chavePix: '',
      bairrosAtendidos: '',
      precoMedio: '',
      estrelas: 0,
      prioridadeFila: serviceProviders.length + 1,
      status: 'Ativo',
      observacoes: ''
    });
    setShowProviderModal(true);
  };

  const handleOpenEditProvider = (p) => {
    setEditingProvider(p);
    setProviderFormData({
      nome: p.nome || '',
      especialidade: p.especialidade || 'Eletricista',
      telefone: p.telefone || '',
      telefoneSecundario: p.telefoneSecundario || '',
      chavePix: p.chavePix || '',
      bairrosAtendidos: p.bairrosAtendidos || 'Caratinga e região',
      precoMedio: p.precoMedio || '',
      estrelas: p.estrelas || 5,
      prioridadeFila: p.prioridadeFila || 1,
      status: p.status || 'Ativo',
      observacoes: p.observacoes || ''
    });
    setShowProviderModal(true);
  };

  const handleSaveProvider = (e) => {
    e.preventDefault();
    if (!providerFormData.nome.trim()) {
      alert('Por favor informe o nome do prestador.');
      return;
    }

    let updatedList;
    if (editingProvider) {
      updatedList = serviceProviders.map(p => {
        if (p.id === editingProvider.id) {
          return {
            ...p,
            ...providerFormData,
            estrelas: Number(providerFormData.estrelas) || 5,
            prioridadeFila: Number(providerFormData.prioridadeFila) || 1
          };
        }
        return p;
      });
      setActionNotice(`Prestador "${providerFormData.nome}" atualizado com sucesso!`);
    } else {
      const newProvider = {
        id: 'prov_' + Date.now(),
        ...providerFormData,
        estrelas: Number(providerFormData.estrelas) || 5,
        prioridadeFila: Number(providerFormData.prioridadeFila) || (serviceProviders.length + 1),
        historicoServicos: []
      };
      updatedList = [...serviceProviders, newProvider];
      setActionNotice(`Prestador "${providerFormData.nome}" cadastrado com sucesso!`);
    }

    // Normaliza fila
    const sorted = updatedList.sort((a, b) => (a.prioridadeFila || 99) - (b.prioridadeFila || 99)).map((item, index) => ({
      ...item,
      prioridadeFila: index + 1
    }));

    saveProviders(sorted);
    setShowProviderModal(false);
    setTimeout(() => setActionNotice(''), 4000);
  };

  const handleDeleteProvider = (id, nome) => {
    if (window.confirm(`Tem certeza que deseja remover o prestador "${nome}" da lista?`)) {
      const updated = serviceProviders.filter(p => p.id !== id).map((item, index) => ({
        ...item,
        prioridadeFila: index + 1
      }));
      saveProviders(updated);
      setActionNotice(`Prestador "${nome}" removido.`);
      setTimeout(() => setActionNotice(''), 3000);
    }
  };

  const handleOpenWorkLog = (p) => {
    setProviderForWorkLog(p);
    setWorkLogFormData({
      imovel: properties.length > 0 ? `${properties[0].code || 'IM'} - ${properties[0].title}` : '',
      servico: '',
      nota: 5,
      valor: '',
      data: new Date().toISOString().split('T')[0]
    });
    setShowWorkLogModal(true);
  };

  const handleSaveWorkLog = (e) => {
    e.preventDefault();
    if (!providerForWorkLog) return;
    if (!workLogFormData.servico.trim()) {
      alert('Informe o serviço executado.');
      return;
    }

    const newLog = {
      id: Date.now(),
      data: workLogFormData.data || new Date().toISOString().split('T')[0],
      imovel: workLogFormData.imovel || 'Imóvel sob gestão',
      servico: workLogFormData.servico,
      nota: Number(workLogFormData.nota) || 5,
      valor: workLogFormData.valor || '0,00'
    };

    const updated = serviceProviders.map(p => {
      if (p.id === providerForWorkLog.id) {
        const hist = [newLog, ...(p.historicoServicos || [])];
        const avg = Math.round(hist.reduce((acc, h) => acc + (Number(h.nota) || 5), 0) / hist.length);
        return {
          ...p,
          estrelas: Math.min(5, Math.max(1, avg)),
          historicoServicos: hist
        };
      }
      return p;
    });

    saveProviders(updated);
    setShowWorkLogModal(false);
    setProviderForWorkLog(null);
    setActionNotice(`Trabalho registrado com sucesso e avaliação de ${workLogFormData.nota} estrelas computada!`);
    setTimeout(() => setActionNotice(''), 4000);
  };

  const handleCallWhatsApp = (provider) => {
    const phoneClean = (provider.telefone || '').replace(/\D/g, '');
    if (!phoneClean) {
      alert('Telefone do prestador não informado.');
      return;
    }
    const fullPhone = phoneClean.length <= 11 ? `55${phoneClean}` : phoneClean;
    const text = encodeURIComponent(
      `Olá ${provider.nome}! Aqui é da equipe da Araújo Imóveis. Gostaríamos de consultar sua disponibilidade para um atendimento de ${provider.especialidade}. Podemos conversar?`
    );
    window.open(`https://wa.me/${fullPhone}?text=${text}`, '_blank');
  };

  // Filtragem e Ordenação dos Prestadores
  const filteredAndSortedProviders = useMemo(() => {
    return serviceProviders
      .filter(p => {
        if (providerSpecialtyFilter !== 'todas' && p.especialidade !== providerSpecialtyFilter) {
          return false;
        }
        if (providerStarsFilter !== 'todas') {
          if (providerStarsFilter === '0') {
            if ((p.estrelas || 0) !== 0) return false;
          } else {
            const minStars = Number(providerStarsFilter);
            if ((p.estrelas || 0) < minStars) return false;
          }
        }
        if (providerSearch.trim()) {
          const q = providerSearch.toLowerCase().trim();
          const matchNome = (p.nome || '').toLowerCase().includes(q);
          const matchEsp = (p.especialidade || '').toLowerCase().includes(q);
          const matchTel = (p.telefone || '').includes(q);
          const matchPix = (p.chavePix || '').toLowerCase().includes(q);
          const matchObs = (p.observacoes || '').toLowerCase().includes(q);
          const matchBairro = (p.bairrosAtendidos || '').toLowerCase().includes(q);
          return matchNome || matchEsp || matchTel || matchPix || matchObs || matchBairro;
        }
        return true;
      })
      .sort((a, b) => {
        if (providerSortBy === 'fila') {
          return (a.prioridadeFila || 99) - (b.prioridadeFila || 99);
        }
        if (providerSortBy === 'estrelas') {
          return (b.estrelas || 0) - (a.estrelas || 0);
        }
        if (providerSortBy === 'nome') {
          return (a.nome || '').localeCompare(b.nome || '');
        }
        return 0;
      });
  }, [serviceProviders, providerSpecialtyFilter, providerStarsFilter, providerSearch, providerSortBy]);

  const effectiveSubTab = isStandaloneProviders
    ? 'prestadores'
    : (activeSubTab === 'prestadores' ? 'usuarios' : activeSubTab);

  return (
    <div style={styles.container}>
      {/* Module Title */}
      {!isStandaloneProviders ? (
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Clientes</h1>
            <p style={styles.subtitle}>
              Gerenciamento centralizado de proprietários, inquilinos, acessos ao portal, manutenções, repasses e recados.
            </p>
          </div>
        </div>
      ) : (
        <div style={{ ...styles.header, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
              <h1 style={styles.title}>Prestadores de Serviços</h1>
              <span style={{
                fontSize: '0.6875rem',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--glass-border)',
                fontWeight: 700,
                letterSpacing: '0.5px'
              }}>
                ADMIN EXCLUSIVO
              </span>
            </div>
            <p style={styles.subtitle}>
              Cadastro de prestadores, avaliação com 5 estrelas e fila de prioridade de chamados.
            </p>
          </div>

          {isUserAdmin && (
            <button
              onClick={handleOpenAddProvider}
              style={{
                ...styles.btnActionPrimary,
                padding: '0.625rem 1.15rem',
                fontSize: '0.85rem'
              }}
            >
              <Plus size={16} />
              <span>Novo Prestador</span>
            </button>
          )}
        </div>
      )}

      {actionNotice && (
        <div style={styles.actionNotice}>
          <CheckCircle size={18} color="#34d399" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Internal Navigation Sub-Tabs (apenas no módulo Clientes) */}
      {!isStandaloneProviders && (
        <div style={styles.subNav}>
          <button 
            style={styles.subTabBtn(effectiveSubTab === 'usuarios')} 
            onClick={() => setActiveSubTab('usuarios')}
          >
            <Users size={18} />
            <span>Usuários & Acessos</span>
          </button>

          <button 
            style={styles.subTabBtn(effectiveSubTab === 'investidores')} 
            onClick={() => setActiveSubTab('investidores')}
          >
            <TrendingUp size={18} />
            <span>Investidores</span>
          </button>

          <button 
            style={styles.subTabBtn(effectiveSubTab === 'manutencoes')} 
            onClick={() => setActiveSubTab('manutencoes')}
          >
            <Wrench size={18} />
            <span>Manutenções ({maintenanceRequests.filter(m => m.status !== 'Concluído').length})</span>
          </button>

          <button 
            style={styles.subTabBtn(effectiveSubTab === 'repasses')} 
            onClick={() => setActiveSubTab('repasses')}
          >
            <DollarSign size={18} />
            <span>Aluguéis & Repasses</span>
          </button>

          <button 
            style={styles.subTabBtn(effectiveSubTab === 'mensagens')} 
            onClick={() => setActiveSubTab('mensagens')}
          >
            <MessageSquare size={18} />
            <span>Central de Recados</span>
          </button>

          <button 
            style={styles.subTabBtn(effectiveSubTab === 'logs')} 
            onClick={() => setActiveSubTab('logs')}
          >
            <Activity size={18} />
            <span>Log de Atividades</span>
          </button>
        </div>
      )}

      {/* ================= SUB-TAB: INVESTIDORES (POTENCIAL DE COMPRA) ================= */}
      {effectiveSubTab === 'investidores' && (
        <div style={styles.tabSection}>
          <QuadroInvestidores
            onActivityLog={(msg) => registerActivityLog(profile?.name || 'Administrador', msg)}
          />
        </div>
      )}

      {/* ================= SUB-TAB 1: USUÁRIOS & ACESSOS ================= */}
      {effectiveSubTab === 'usuarios' && (
        <div style={styles.tabSection}>
          <div style={styles.sectionTitleRow}>
            <div>
              <h3>Clientes do Portal (Proprietários e Inquilinos)</h3>
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>
                Gerencie credenciais ou simule o acesso direto ao portal do cliente.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                style={styles.btnActionPrimary}
                onClick={handleOpenNewClientModal}
              >
                <Plus size={16} />
                <span>Cadastrar Cliente</span>
              </button>

              <button style={styles.btnActionPrimary} onClick={() => {
                if (!newPropOwnerId && ownerOptions.length > 0) {
                  setNewPropOwnerId(ownerOptions[0].id);
                }
                setShowPropModal(true);
              }}>
                <Plus size={16} />
                <span>Cadastrar Imóvel</span>
              </button>
            </div>
          </div>

          {/* Modal Cadastrar Novo Cliente (mesma base de Usuários & Acessos no Supabase) */}
          {showNewClientModal && (
            <div
              onClick={() => setShowNewClientModal(false)}
              style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.72)',
                backdropFilter: 'blur(4px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9999,
                padding: '1rem'
              }}
            >
              <div
                onClick={e => e.stopPropagation()}
                className="glass-panel"
                style={{
                  width: '100%',
                  maxWidth: '500px',
                  backgroundColor: 'var(--bg-secondary)',
                  borderRadius: '14px',
                  padding: '1.5rem',
                  border: '1px solid var(--glass-border)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Users size={18} style={{ color: '#3b82f6' }} />
                    <span>Cadastrar Novo Cliente</span>
                  </h3>
                  <button type="button" onClick={() => setShowNewClientModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleCreatePortalClient} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }} autoComplete="off">
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Nome Completo *</label>
                    <input
                      type="text"
                      className="input-field"
                      required
                      placeholder="Ex: Maria Aparecida Silva"
                      value={newClientForm.name}
                      onChange={e => setNewClientForm({ ...newClientForm, name: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>E-mail de Acesso *</label>
                    <input
                      type="email"
                      className="input-field"
                      required
                      placeholder="cliente@email.com"
                      value={newClientForm.email}
                      onChange={e => setNewClientForm({ ...newClientForm, email: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Telefone / WhatsApp</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="(33) 99999-9999"
                        value={newClientForm.phone}
                        onChange={e => setNewClientForm({ ...newClientForm, phone: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>CPF (Opcional)</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="000.000.000-00"
                        value={newClientForm.cpf}
                        onChange={e => setNewClientForm({ ...newClientForm, cpf: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Cidade</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Ex: Caratinga"
                        value={newClientForm.city}
                        onChange={e => setNewClientForm({ ...newClientForm, city: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Estado (UF)</label>
                      <input
                        type="text"
                        maxLength={2}
                        className="input-field"
                        placeholder="MG"
                        value={newClientForm.state}
                        onChange={e => setNewClientForm({ ...newClientForm, state: e.target.value.toUpperCase() })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Perfil *</label>
                      <select
                        className="input-field"
                        value={newClientForm.role}
                        onChange={e => setNewClientForm({ ...newClientForm, role: e.target.value })}
                        style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                      >
                        <option value="Proprietário">Proprietário</option>
                        <option value="Inquilino">Inquilino</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Senha de Acesso *</label>
                      <input
                        type="text"
                        className="input-field"
                        required
                        placeholder="Ex: 123456"
                        value={newClientForm.password}
                        onChange={e => setNewClientForm({ ...newClientForm, password: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Cor de Identificação</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <input
                        type="color"
                        value={newClientForm.color}
                        onChange={e => setNewClientForm({ ...newClientForm, color: e.target.value })}
                        style={{ width: '36px', height: '32px', border: 'none', background: 'none', cursor: 'pointer' }}
                      />
                      {CLIENT_COLORS.map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setNewClientForm({ ...newClientForm, color: c })}
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            backgroundColor: c,
                            border: newClientForm.color === c ? '2px solid #ffffff' : 'none',
                            cursor: 'pointer'
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                    <button type="button" onClick={() => setShowNewClientModal(false)} className="btn btn-secondary">
                      Cancelar
                    </button>
                    <button type="submit" disabled={isSavingNewClient} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Save size={15} />
                      <span>{isSavingNewClient ? 'Salvando...' : 'Cadastrar Cliente'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Filtros no padrão da aba Clientes */}
          <div className="glass-panel" style={{
            padding: '1rem 1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap'
          }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: '1', minWidth: '240px' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.875rem', color: 'var(--text-tertiary)' }} />
              <input
                type="text"
                className="input-field"
                placeholder="Buscar por nome, e-mail, CPF ou telefone..."
                value={portalUserSearch}
                onChange={e => setPortalUserSearch(e.target.value)}
                style={{ width: '100%', paddingLeft: '2.5rem', height: '2.4rem', fontSize: '0.85rem' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Filter size={14} style={{ color: 'var(--text-secondary)' }} />
              <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-secondary)', marginRight: '0.25rem' }}>Perfil:</span>
              {['Todos', 'Proprietário', 'Inquilino'].map(roleOpt => {
                const isActive = portalUserRoleFilter === roleOpt;
                return (
                  <button
                    key={roleOpt}
                    type="button"
                    onClick={() => setPortalUserRoleFilter(roleOpt)}
                    style={{
                      padding: '0.375rem 0.75rem',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      borderRadius: 'var(--border-radius-sm)',
                      border: `1px solid ${isActive ? 'var(--accent-primary)' : 'var(--glass-border)'}`,
                      backgroundColor: isActive ? 'var(--accent-primary)' : 'var(--glass-highlight)',
                      color: isActive ? 'var(--bg-primary)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      transition: 'var(--transition-smooth)'
                    }}
                  >
                    {roleOpt === 'Todos' ? `Todos (${activePortalUsers.length})` : roleOpt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lista / Tabela de Usuários & Acessos (padrão aba Clientes) */}
          <div className="glass-panel" style={{ padding: '0.75rem 1rem', backgroundColor: 'var(--glass-bg)' }}>
            <div className="table-responsive" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Nome / E-mail</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Telefone</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Perfil</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Senha de Acesso</th>
                    <th style={{ padding: '0.875rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPortalUsers.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>
                        {activePortalUsers.length === 0 ? (
                          <>
                            <div style={{ fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>Nenhum proprietário ou inquilino cadastrado no sistema.</div>
                            <span>Para adicionar contas com acesso a esta aba, vá em <strong>Configurações &gt; Usuários</strong> e cadastre um membro com a função <strong>Proprietário</strong> ou <strong>Inquilino</strong>.</span>
                          </>
                        ) : (
                          'Nenhuma conta encontrada com os filtros atuais.'
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredPortalUsers.map(u => {
                      const isProp = isOwnerRole(u.role);
                      const initials = (u.name || 'U').split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
                      return (
                        <tr
                          key={u.id}
                          onClick={() => handleOpenClientDetail(u)}
                          title="Clique para abrir a ficha completa, contrato e informações deste cliente"
                          style={{ borderBottom: '1px solid var(--glass-border)', cursor: 'pointer' }}
                          className="table-row-hover"
                        >
                          <td style={{ padding: '0.875rem 1rem', verticalAlign: 'middle' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '50%',
                                backgroundColor: u.color || (isProp ? '#3b82f6' : '#10b981'),
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: '700',
                                color: '#ffffff',
                                fontSize: '0.75rem',
                                overflow: 'hidden',
                                flexShrink: 0
                              }}>
                                {u.avatar ? (
                                  <img src={u.avatar} alt={u.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : initials}
                              </div>
                              <div>
                                <div style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                  <span>{u.name}</span>
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{u.email}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '0.875rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                            {u.phone || 'Não informado'}
                          </td>
                          <td style={{ padding: '0.875rem 1rem', verticalAlign: 'middle' }}>
                            <span style={{
                              padding: '0.2rem 0.6rem',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              display: 'inline-block',
                              backgroundColor: isProp ? 'rgba(59, 130, 246, 0.16)' : 'rgba(16, 185, 129, 0.16)',
                              color: isProp ? '#60a5fa' : '#34d399',
                              border: `1px solid ${isProp ? 'rgba(59, 130, 246, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
                            }}>
                              {u.role}
                            </span>
                          </td>
                          <td style={{ padding: '0.875rem 1rem', verticalAlign: 'middle' }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'nowrap' }}>
                              <code style={{
                                padding: '0.2rem 0.55rem',
                                borderRadius: '6px',
                                backgroundColor: 'rgba(217, 119, 6, 0.12)',
                                border: '1px solid rgba(217, 119, 6, 0.28)',
                                color: '#b45309',
                                fontWeight: '700',
                                fontSize: '0.8rem'
                              }}>
                                {u.password || '123456'}
                              </code>
                              <button
                                type="button"
                                onClick={() => handleCopyClientInviteMessage(u)}
                                className="btn btn-secondary"
                                style={{
                                  padding: '0.3rem 0.45rem',
                                  fontSize: '0.72rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  ...(copiedClientInviteId === (u.id || u.email || u.name)
                                    ? { color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.5)' }
                                    : {})
                                }}
                                title="Copiar Mensagem de Acesso para este Cliente"
                              >
                                {copiedClientInviteId === (u.id || u.email || u.name) ? <Check size={13} /> : <Copy size={13} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleNotifyClientPassword(u)}
                                className="btn btn-secondary"
                                style={{ padding: '0.3rem 0.45rem', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#0D9488', borderColor: 'rgba(13, 148, 136, 0.35)' }}
                                title="Informar senha ao cliente (WhatsApp / Copiar)"
                              >
                                <MessageCircle size={13} />
                              </button>
                            </div>
                          </td>
                          <td style={{ padding: '0.875rem 1rem', verticalAlign: 'middle' }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.45rem' }}>
                              <button
                                type="button"
                                onClick={() => handleOpenClientDetail(u, false)}
                                className="btn btn-secondary"
                                style={{ padding: '0.4rem 0.65rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', whiteSpace: 'nowrap' }}
                                title="Abrir ficha completa e contrato do cliente"
                              >
                                <FileText size={14} />
                                <span>Ficha</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenClientDetail(u, true)}
                                className="btn btn-primary"
                                style={{ padding: '0.4rem 0.55rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                title="Editar dados do cliente"
                              >
                                <Edit size={14} />
                              </button>

                              <button
                                type="button"
                                className="btn btn-danger"
                                style={{ padding: '0.4rem 0.55rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (window.confirm(`Deseja remover "${u.name}" da lista de clientes?`)) {
                                    const keysToAdd = [
                                      String(u.id || '').trim().toLowerCase(),
                                      String(u.email || '').trim().toLowerCase(),
                                      u.id ? `${String(u.id).trim().toLowerCase()}@portal.com` : ''
                                    ].filter(Boolean);

                                    setDeletedClientKeys(prev => {
                                      const next = Array.from(new Set([...(prev || []), ...keysToAdd]));
                                      try {
                                        localStorage.setItem('crmbase_deleted_users', JSON.stringify(next));
                                      } catch (err) {}
                                      return next;
                                    });

                                    if (typeof deleteUser === 'function') {
                                      deleteUser(u.id, u.email);
                                    } else if (typeof deletePortalUser === 'function') {
                                      deletePortalUser(u.id, u.email);
                                    } else {
                                      if (typeof setSystemUsers === 'function') {
                                        setSystemUsers(prev => (prev || []).filter(x => x.id !== u.id && x.email !== u.email));
                                      }
                                      if (typeof setPortalUsers === 'function') {
                                        setPortalUsers(prev => (prev || []).filter(x => x.id !== u.id && x.email !== u.email));
                                      }
                                    }
                                    setActionNotice(`"${u.name}" removido com sucesso.`);
                                    setTimeout(() => setActionNotice(''), 3000);
                                  }
                                }}
                                title="Excluir cliente / remover acesso"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal Ficha Completa do Cliente (Dados, Contratos, Imóveis, Financeiro, Chamados & Recados) */}
          {selectedClientDetail && (() => {
            const cUser = selectedClientDetail;
            const isProp = isOwnerRole(cUser.role);
            const initials = (cUser.name || 'U').split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();
            const cleanWhatsApp = (cUser.phone || '').replace(/\D/g, '');
            const hasValidPhone = cleanWhatsApp.length >= 10;
            const totalMonthlyRent = clientDetailData.contracts.reduce((acc, c) => acc + (Number(c.rentValue) || 0), 0);
            const openMaints = clientDetailData.maintenances.filter(m => m.status !== 'Concluído').length;

            return (
              <div
                style={{ ...styles.modalOverlay, zIndex: 1200, padding: '1rem' }}
                onClick={() => { setSelectedClientDetailKey(null); setIsEditingClientDetail(false); }}
              >
                <div
                  className="glass-panel"
                  onClick={e => e.stopPropagation()}
                  style={{
                    width: '100%',
                    maxWidth: '940px',
                    maxHeight: '90vh',
                    display: 'flex',
                    flexDirection: 'column',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '16px',
                    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
                    overflow: 'hidden'
                  }}
                >
                  {/* Cabeçalho Fixo da Ficha */}
                  <div style={{
                    padding: '1.25rem 1.5rem',
                    borderBottom: '1px solid var(--glass-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    flexWrap: 'wrap',
                    backgroundColor: 'var(--bg-primary)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: 0 }}>
                      <div style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        backgroundColor: cUser.color || (isProp ? '#3b82f6' : '#10b981'),
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '700',
                        color: '#ffffff',
                        fontSize: '1rem',
                        flexShrink: 0,
                        overflow: 'hidden'
                      }}>
                        {cUser.avatar ? (
                          <img src={cUser.avatar} alt={cUser.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : initials}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                            {cUser.name}
                          </h3>
                          <span style={{
                            padding: '0.15rem 0.55rem',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: '600',
                            backgroundColor: isProp ? 'rgba(59, 130, 246, 0.16)' : 'rgba(16, 185, 129, 0.16)',
                            color: isProp ? '#60a5fa' : '#34d399',
                            border: `1px solid ${isProp ? 'rgba(59, 130, 246, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
                          }}>
                            {cUser.role}
                          </span>
                          <span style={{
                            padding: '0.15rem 0.55rem',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: '600',
                            backgroundColor: 'rgba(16, 185, 129, 0.12)',
                            color: '#34d399',
                            border: '1px solid rgba(16, 185, 129, 0.25)'
                          }}>
                            {cUser.status || 'Ativo'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Mail size={13} /> {cUser.email}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#fbbf24' }}>
                            <KeyRound size={13} /> Senha: <strong>{cUser.password || '123456'}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {hasValidPhone && (
                        <button
                          type="button"
                          onClick={() => {
                            const fullPhone = cleanWhatsApp.length <= 11 ? `55${cleanWhatsApp}` : cleanWhatsApp;
                            window.open(`https://wa.me/${fullPhone}`, '_blank');
                          }}
                          style={{
                            padding: '0.45rem 0.8rem',
                            borderRadius: '8px',
                            border: '1px solid rgba(16, 185, 129, 0.35)',
                            backgroundColor: 'rgba(16, 185, 129, 0.14)',
                            color: '#34d399',
                            fontSize: '0.78rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem'
                          }}
                        >
                          <MessageCircle size={14} /> WhatsApp
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => quickLoginPortal(cUser)}
                        className="btn btn-primary"
                        style={{ padding: '0.45rem 0.85rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <Eye size={14} /> Entrar no Portal
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSelectedClientDetailKey(null); setIsEditingClientDetail(false); }}
                        style={{
                          background: 'var(--glass-highlight)',
                          border: '1px solid var(--glass-border)',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          padding: '0.45rem',
                          borderRadius: '8px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Fechar ficha"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Abas Internas da Ficha */}
                  <div style={{
                    display: 'flex',
                    gap: '0.5rem',
                    padding: '0.75rem 1.5rem',
                    borderBottom: '1px solid var(--glass-border)',
                    overflowX: 'auto',
                    backgroundColor: 'var(--glass-bg)'
                  }}>
                    {[
                      { id: 'dados', label: 'Dados & Resumo', icon: User },
                      { id: 'contratos', label: `Contratos (${clientDetailData.contracts.length})`, icon: FileText },
                      { id: 'imoveis', label: `Imóveis (${clientDetailData.properties.length})`, icon: Building2 },
                      { id: 'financeiro', label: `Financeiro (${clientDetailData.financials.length})`, icon: DollarSign },
                      { id: 'atividades', label: `Chamados & Recados (${clientDetailData.maintenances.length + clientDetailData.messages.length})`, icon: MessageSquare }
                    ].map(tab => {
                      const TabIcon = tab.icon;
                      const isActive = clientDetailTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setClientDetailTab(tab.id)}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '8px',
                            border: `1px solid ${isActive ? 'var(--accent-primary)' : 'var(--glass-border)'}`,
                            backgroundColor: isActive ? 'var(--accent-primary)' : 'var(--glass-highlight)',
                            color: isActive ? 'var(--bg-primary)' : 'var(--text-secondary)',
                            fontSize: '0.78rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <TabIcon size={14} />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Corpo Rolável da Ficha */}
                  <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

                    {/* ===== ABA 1: DADOS & RESUMO ===== */}
                    {clientDetailTab === 'dados' && (
                      <>
                        {/* Cards de Resumo */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.75rem' }}>
                          <div style={{ padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--glass-highlight)' }}>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Contratos Ativos</div>
                            <div style={{ fontSize: '1.35rem', fontWeight: '700', color: 'var(--text-primary)', marginTop: '0.2rem' }}>{clientDetailData.contracts.length}</div>
                          </div>
                          <div style={{ padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--glass-highlight)' }}>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Imóveis Vinculados</div>
                            <div style={{ fontSize: '1.35rem', fontWeight: '700', color: 'var(--text-primary)', marginTop: '0.2rem' }}>{clientDetailData.properties.length}</div>
                          </div>
                          <div style={{ padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--glass-highlight)' }}>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Valor de Locação</div>
                            <div style={{ fontSize: '1.35rem', fontWeight: '700', color: '#34d399', marginTop: '0.2rem' }}>R$ {formatMoney(totalMonthlyRent)}</div>
                          </div>
                          <div style={{ padding: '0.9rem 1rem', borderRadius: '10px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--glass-highlight)' }}>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Chamados Abertos</div>
                            <div style={{ fontSize: '1.35rem', fontWeight: '700', color: openMaints > 0 ? '#fbbf24' : 'var(--text-primary)', marginTop: '0.2rem' }}>{openMaints}</div>
                          </div>
                        </div>

                        {/* Bloco de Informações Pessoais */}
                        <div style={{ padding: '1.15rem 1.25rem', borderRadius: '12px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-primary)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <User size={16} style={{ color: 'var(--accent-cyan)' }} />
                              <span>Informações Cadastrais & Contato</span>
                            </h4>
                            {!isEditingClientDetail && (
                              <button
                                type="button"
                                onClick={handleStartEditClient}
                                className="btn btn-secondary"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                              >
                                <Edit size={13} /> Editar Dados
                              </button>
                            )}
                          </div>

                          {!isEditingClientDetail ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.9rem' }}>
                              <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>Nome Completo</div>
                                <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: '600' }}>{cUser.name || '—'}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>E-mail de Acesso</div>
                                <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>{cUser.email || '—'}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>Telefone / WhatsApp</div>
                                <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>{cUser.phone || 'Não informado'}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>CPF</div>
                                <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontFamily: 'monospace' }}>{cUser.cpf || 'Não informado'}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>RG / Órgão Expedidor</div>
                                <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>{cUser.rg || 'Não informado'}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>Senha do Portal</div>
                                <div style={{ fontSize: '0.875rem', color: '#fbbf24', fontFamily: 'monospace', fontWeight: '700' }}>{cUser.password || '123456'}</div>
                              </div>
                              <div style={{ gridColumn: '1 / -1' }}>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>Endereço Completo</div>
                                <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                  <MapPin size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                                  <span>{cUser.address || 'Não informado'}</span>
                                </div>
                              </div>
                              {cUser.spouse && (
                                <div style={{ gridColumn: '1 / -1' }}>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>Cônjuge / Co-locatário</div>
                                  <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>{cUser.spouse}</div>
                                </div>
                              )}
                              {cUser.notes && (
                                <div style={{ gridColumn: '1 / -1' }}>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginBottom: '0.2rem' }}>Observações</div>
                                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{cUser.notes}</div>
                                </div>
                              )}
                            </div>
                          ) : (
                            <form onSubmit={handleSaveClientDetail} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                                <div>
                                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Nome Completo</label>
                                  <input className="input-field" value={clientEditForm.name} onChange={e => setClientEditForm({ ...clientEditForm, name: e.target.value })} required style={{ width: '100%' }} />
                                </div>
                                <div>
                                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Telefone / WhatsApp</label>
                                  <input className="input-field" value={clientEditForm.phone} onChange={e => setClientEditForm({ ...clientEditForm, phone: e.target.value })} placeholder="(33) 99999-9999" style={{ width: '100%' }} />
                                </div>
                                <div>
                                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>CPF</label>
                                  <input className="input-field" value={clientEditForm.cpf} onChange={e => setClientEditForm({ ...clientEditForm, cpf: e.target.value })} placeholder="000.000.000-00" style={{ width: '100%' }} />
                                </div>
                                <div>
                                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>RG</label>
                                  <input className="input-field" value={clientEditForm.rg} onChange={e => setClientEditForm({ ...clientEditForm, rg: e.target.value })} style={{ width: '100%' }} />
                                </div>
                                <div>
                                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Senha de Acesso ao Portal</label>
                                  <input className="input-field" value={clientEditForm.password} onChange={e => setClientEditForm({ ...clientEditForm, password: e.target.value })} style={{ width: '100%' }} />
                                </div>
                                <div>
                                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Cônjuge / Co-locatário</label>
                                  <input className="input-field" value={clientEditForm.spouse} onChange={e => setClientEditForm({ ...clientEditForm, spouse: e.target.value })} style={{ width: '100%' }} />
                                </div>
                              </div>
                              <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Endereço Completo</label>
                                <input className="input-field" value={clientEditForm.address} onChange={e => setClientEditForm({ ...clientEditForm, address: e.target.value })} style={{ width: '100%' }} />
                              </div>
                              <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Observações</label>
                                <textarea className="input-field" rows={3} value={clientEditForm.notes} onChange={e => setClientEditForm({ ...clientEditForm, notes: e.target.value })} style={{ width: '100%', resize: 'vertical' }} />
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => setIsEditingClientDetail(false)}>Cancelar</button>
                                <button type="submit" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                  <Save size={14} /> Salvar Alterações
                                </button>
                              </div>
                            </form>
                          )}
                        </div>

                        {/* Resumo Rápido do Contrato Vinculado */}
                        {clientDetailData.contracts.length > 0 && (
                          <div style={{ padding: '1.1rem 1.25rem', borderRadius: '12px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-primary)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                <FileText size={16} style={{ color: '#60a5fa' }} />
                                <span>Contrato Ativo Vinculado</span>
                              </h4>
                              <button
                                type="button"
                                onClick={() => setClientDetailTab('contratos')}
                                className="btn btn-secondary"
                                style={{ padding: '0.3rem 0.7rem', fontSize: '0.75rem' }}
                              >
                                Ver contrato completo →
                              </button>
                            </div>
                            {clientDetailData.contracts.slice(0, 1).map(cnt => (
                              <div key={cnt.id} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.84rem' }}>
                                <div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Contrato / Imóvel</div>
                                  <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{cnt.contractNumber || cnt.id}</div>
                                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{cnt.propertyName}</div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Vigência</div>
                                  <div style={{ color: 'var(--text-primary)' }}>
                                    {formatBrDate(cnt.startDate)} até {formatBrDate(cnt.endDate)}
                                    {cnt.durationMonths ? ` (${cnt.durationMonths} meses)` : ''}
                                  </div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Aluguel / Vencimento</div>
                                  <div style={{ fontWeight: '700', color: '#34d399' }}>
                                    R$ {formatMoney(cnt.rentValue)} <span style={{ fontWeight: '500', color: 'var(--text-secondary)' }}>• Dia {cnt.dueDateDay || 10}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {/* ===== ABA 2: CONTRATOS ===== */}
                    {clientDetailTab === 'contratos' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {clientDetailData.contracts.length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-tertiary)', border: '1px dashed var(--glass-border)', borderRadius: '12px' }}>
                            Nenhum contrato vinculado a este cliente até o momento.
                          </div>
                        ) : (
                          clientDetailData.contracts.map(cnt => (
                            <div key={cnt.id} style={{ padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.85rem' }}>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                                      Contrato {cnt.contractNumber || cnt.id}
                                    </span>
                                    <span style={{
                                      padding: '0.15rem 0.55rem',
                                      borderRadius: '12px',
                                      fontSize: '0.72rem',
                                      fontWeight: '600',
                                      backgroundColor: 'rgba(16, 185, 129, 0.14)',
                                      color: '#34d399',
                                      border: '1px solid rgba(16, 185, 129, 0.3)'
                                    }}>
                                      {cnt.status || 'Ativo'}
                                    </span>
                                  </div>
                                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                    <Building2 size={14} style={{ color: 'var(--accent-cyan)' }} />
                                    <span>{cnt.propertyName}</span>
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Aluguel Mensal</div>
                                  <div style={{ fontSize: '1.15rem', fontWeight: '700', color: '#34d399' }}>R$ {formatMoney(cnt.rentValue)}</div>
                                </div>
                              </div>

                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem', fontSize: '0.84rem' }}>
                                <div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Proprietário (Locador)</div>
                                  <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{cnt.ownerName || '—'}</div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Inquilino (Locatário)</div>
                                  <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{cnt.tenantName || '—'}</div>
                                  {cnt.coTenantName && (
                                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>Co-locatário: {cnt.coTenantName}</div>
                                  )}
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Vigência</div>
                                  <div style={{ color: 'var(--text-primary)' }}>
                                    {formatBrDate(cnt.startDate)} até {formatBrDate(cnt.endDate)}
                                    {cnt.durationMonths ? ` (${cnt.durationMonths} meses)` : ''}
                                  </div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Vencimento / Taxa Adm.</div>
                                  <div style={{ color: 'var(--text-primary)' }}>Dia {cnt.dueDateDay || 10} • Taxa Adm: {cnt.admFeePercent ?? 10}%</div>
                                </div>
                                <div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Índice de Reajuste</div>
                                  <div style={{ color: 'var(--text-primary)' }}>{cnt.adjustmentIndex || 'IGP-M Anual'}</div>
                                </div>
                                <div style={{ gridColumn: '1 / -1' }}>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Garantia Locatícia / Fiadores</div>
                                  <div style={{ color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.15rem' }}>
                                    <ShieldCheck size={14} style={{ color: '#60a5fa', flexShrink: 0 }} />
                                    <span>{cnt.guarantee || 'Não especificada'}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Documentos & Anexos do Contrato */}
                              <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '0.9rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                    <Paperclip size={14} style={{ color: 'var(--accent-cyan)' }} /> Documentos do Contrato ({(cnt.documents || []).length})
                                  </span>
                                  <label style={{
                                    padding: '0.35rem 0.7rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--glass-border)',
                                    backgroundColor: 'var(--glass-highlight)',
                                    color: 'var(--text-primary)',
                                    fontSize: '0.75rem',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem'
                                  }}>
                                    <UploadCloud size={14} /> Anexar PDF / Documento
                                    <input
                                      type="file"
                                      accept=".pdf,image/*"
                                      style={{ display: 'none' }}
                                      onChange={e => {
                                        const file = e.target.files?.[0];
                                        if (file) handleAttachContractDoc(cnt.id, file);
                                        e.target.value = '';
                                      }}
                                    />
                                  </label>
                                </div>

                                {(cnt.documents || []).length === 0 ? (
                                  <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Nenhum arquivo anexado a este contrato.</div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {(cnt.documents || []).map(doc => {
                                      const docLink = doc.dataUrl || doc.url;
                                      const hasValidLink = docLink && docLink !== '#';
                                      return (
                                        <div key={doc.id || doc.title} style={{
                                          display: 'flex',
                                          justifyContent: 'space-between',
                                          alignItems: 'center',
                                          gap: '0.75rem',
                                          flexWrap: 'wrap',
                                          padding: '0.65rem 0.85rem',
                                          borderRadius: '8px',
                                          border: '1px solid var(--glass-border)',
                                          backgroundColor: 'var(--glass-highlight)'
                                        }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                                            <FileText size={16} style={{ color: '#60a5fa', flexShrink: 0 }} />
                                            <div style={{ minWidth: 0 }}>
                                              <div style={{ fontSize: '0.82rem', fontWeight: '600', color: 'var(--text-primary)' }}>{doc.title}</div>
                                              <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>
                                                {[doc.type, doc.date, doc.size].filter(Boolean).join(' • ')}
                                              </div>
                                            </div>
                                          </div>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            {hasValidLink ? (
                                              <a
                                                href={docLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                download={doc.dataUrl ? doc.title : undefined}
                                                className="btn btn-primary"
                                                style={{ padding: '0.32rem 0.65rem', fontSize: '0.73rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                              >
                                                {doc.dataUrl ? <Download size={13} /> : <ExternalLink size={13} />}
                                                <span>{doc.dataUrl ? 'Baixar' : 'Abrir'}</span>
                                              </a>
                                            ) : (
                                              <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Anexe o PDF acima para abrir</span>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveContractDoc(cnt.id, doc.id)}
                                              className="btn btn-danger"
                                              style={{ padding: '0.32rem 0.45rem', display: 'inline-flex', alignItems: 'center' }}
                                              title="Remover documento"
                                            >
                                              <Trash2 size={13} />
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* ===== ABA 3: IMÓVEIS ===== */}
                    {clientDetailTab === 'imoveis' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        {clientDetailData.properties.length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-tertiary)', border: '1px dashed var(--glass-border)', borderRadius: '12px' }}>
                            Nenhum imóvel vinculado a este cliente.
                          </div>
                        ) : (
                          clientDetailData.properties.map(prop => (
                            <div key={prop.id} style={{ padding: '1.1rem 1.25rem', borderRadius: '12px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-primary)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                    <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.95rem' }}>{prop.title}</span>
                                    {(prop.code || prop.codigoImovel) && (
                                      <span style={{ fontSize: '0.72rem', padding: '0.15rem 0.45rem', borderRadius: '6px', backgroundColor: 'var(--glass-highlight)', color: 'var(--text-secondary)', border: '1px solid var(--glass-border)' }}>
                                        {prop.code || prop.codigoImovel}
                                      </span>
                                    )}
                                    <span style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem', borderRadius: '12px', backgroundColor: 'rgba(16, 185, 129, 0.14)', color: '#34d399', fontWeight: '600' }}>
                                      {prop.status || 'Alugado'}
                                    </span>
                                  </div>
                                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                    <MapPin size={13} /> {prop.address || `${prop.neighborhood || ''} - ${prop.city || 'Caratinga'}`}
                                  </div>
                                </div>
                                <div style={{ fontWeight: '700', color: '#34d399', fontSize: '1rem' }}>
                                  R$ {formatMoney(prop.rentValue || prop.price)}/mês
                                </div>
                              </div>
                              {prop.description && (
                                <p style={{ margin: '0.5rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{prop.description}</p>
                              )}
                              <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginTop: '0.65rem', fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                                <span>Proprietário: <strong style={{ color: 'var(--text-primary)' }}>{prop.ownerName || '—'}</strong></span>
                                <span>Inquilino: <strong style={{ color: 'var(--text-primary)' }}>{prop.tenantName || prop.currentTenantName || 'Disponível'}</strong></span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* ===== ABA 4: FINANCEIRO ===== */}
                    {clientDetailTab === 'financeiro' && (
                      <div>
                        {clientDetailData.financials.length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-tertiary)', border: '1px dashed var(--glass-border)', borderRadius: '12px' }}>
                            Nenhum lançamento financeiro registrado para este cliente.
                          </div>
                        ) : (
                          <div style={{ overflowX: 'auto', border: '1px solid var(--glass-border)', borderRadius: '12px', backgroundColor: 'var(--bg-primary)' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                              <thead>
                                <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                  <th style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Competência</th>
                                  <th style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Imóvel</th>
                                  <th style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Vencimento</th>
                                  <th style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Aluguel</th>
                                  <th style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Repasse Líq.</th>
                                  <th style={{ padding: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'uppercase' }}>Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                {clientDetailData.financials.map(fin => (
                                  <tr key={fin.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                    <td style={{ padding: '0.75rem', fontWeight: '600', color: 'var(--text-primary)' }}>{fin.competence}</td>
                                    <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>{fin.propertyName}</td>
                                    <td style={{ padding: '0.75rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{fin.dueDate}</td>
                                    <td style={{ padding: '0.75rem', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>R$ {formatMoney(fin.grossRent)}</td>
                                    <td style={{ padding: '0.75rem', fontWeight: '600', color: '#34d399', whiteSpace: 'nowrap' }}>R$ {formatMoney(fin.netRepasse)}</td>
                                    <td style={{ padding: '0.75rem' }}>
                                      <div style={{ fontSize: '0.74rem', color: fin.tenantStatus === 'Pago' ? '#34d399' : '#fbbf24' }}>
                                        Inquilino: {fin.tenantStatus}
                                      </div>
                                      <div style={{ fontSize: '0.74rem', color: fin.ownerStatus === 'Repassado' ? '#34d399' : 'var(--text-tertiary)' }}>
                                        Repasse: {fin.ownerStatus}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* ===== ABA 5: CHAMADOS & RECADOS ===== */}
                    {clientDetailTab === 'atividades' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        {/* Manutenções */}
                        <div style={{ padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-primary)' }}>
                          <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Wrench size={15} style={{ color: '#fbbf24' }} /> Chamados de Manutenção ({clientDetailData.maintenances.length})
                          </h4>
                          {clientDetailData.maintenances.length === 0 ? (
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)' }}>Nenhum chamado de manutenção aberto ou registrado para este cliente.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {clientDetailData.maintenances.map(m => (
                                <div key={m.id} style={{ padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--glass-highlight)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                                  <div>
                                    <div style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.84rem' }}>{m.title || m.category || 'Manutenção'}</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{m.propertyName} • {m.date || m.createdAt || ''}</div>
                                  </div>
                                  <span style={{ fontSize: '0.72rem', fontWeight: '600', padding: '0.2rem 0.55rem', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.14)', color: '#fbbf24' }}>
                                    {m.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Recados */}
                        <div style={{ padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-primary)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                              <MessageSquare size={15} style={{ color: '#60a5fa' }} /> Recados no Portal ({clientDetailData.messages.length})
                            </h4>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                              onClick={() => {
                                setMsgTargetUser(cUser.id || cUser.email);
                                setSelectedClientDetailKey(null);
                                setActiveSubTab('mensagens');
                                setShowMessageModal(true);
                              }}
                            >
                              <Send size={13} /> Enviar Recado
                            </button>
                          </div>
                          {clientDetailData.messages.length === 0 ? (
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)' }}>Nenhum recado trocado nos últimos 30 dias.</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {clientDetailData.messages.map(msg => (
                                <div key={msg.id} style={{ padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1px solid var(--glass-border)', backgroundColor: 'var(--glass-highlight)' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem' }}>
                                    <strong style={{ color: 'var(--text-primary)' }}>{msg.subject || 'Recado'}</strong>
                                    <span>{msg.date || ''}</span>
                                  </div>
                                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{msg.body || msg.text}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Modal Novo Imóvel */}
          {showPropModal && (
            <div style={styles.modalOverlay}>
              <div style={{ ...styles.modalCard, maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Building size={20} style={{ color: 'var(--accent-cyan)' }} />
                    <h3 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '1.15rem' }}>Cadastrar Novo Imóvel de Locação</h3>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setShowPropModal(false)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '0.25rem', borderRadius: '4px' }}
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleCreatePropSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="input-group">
                    <label>Título do Imóvel</label>
                    <input type="text" className="input-field" value={newPropTitle} onChange={e => setNewPropTitle(e.target.value)} placeholder="Ex: Apt 401 - Edifício Solar" required />
                  </div>
                  <div className="input-group">
                    <label>Endereço Completo</label>
                    <input type="text" className="input-field" value={newPropAddress} onChange={e => setNewPropAddress(e.target.value)} placeholder="Rua, Número, Bairro, Cidade/MG" required />
                  </div>
                  <div className="input-group">
                    <label>Valor Mensal do Aluguel R$</label>
                    <input type="number" step="0.01" className="input-field" value={newPropRent} onChange={e => setNewPropRent(e.target.value)} required />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                    <div className="input-group">
                      <label style={{ color: 'var(--text-primary)', marginBottom: '0.375rem', display: 'block', fontSize: '0.875rem' }}>Proprietário Responsável</label>
                      <select 
                        className="input-field" 
                        value={newPropOwnerId} 
                        onChange={e => setNewPropOwnerId(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: '0.5rem',
                          fontSize: '0.875rem',
                          outline: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <option value="" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-tertiary)' }}>Selecione o proprietário...</option>
                        {ownerOptions.map(p => (
                          <option key={p.id || p.email} value={p.id} style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                            {p.name || p.nome || 'Proprietário'} ({p.email || p.phone || 'Sem e-mail'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="input-group">
                      <label style={{ color: 'var(--text-primary)', marginBottom: '0.375rem', display: 'block', fontSize: '0.875rem' }}>Inquilino / Locatário (Opcional)</label>
                      <select 
                        className="input-field" 
                        value={newPropTenantId} 
                        onChange={e => setNewPropTenantId(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: '0.5rem',
                          fontSize: '0.875rem',
                          outline: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <option value="" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-tertiary)' }}>Selecione o inquilino (se alugado)...</option>
                        {tenantOptions.map(t => (
                          <option key={t.id || t.email} value={t.id} style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                            {t.name || t.nome || 'Inquilino'} ({t.email || t.phone || 'Sem e-mail'})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* SEÇÃO DE CONTRATO DO IMÓVEL */}
                  <div style={{
                    marginTop: '0.5rem',
                    padding: '1rem',
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <FileText size={18} style={{ color: 'var(--accent-cyan)' }} />
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.925rem' }}>Contrato do Imóvel</strong>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', backgroundColor: 'rgba(56, 189, 248, 0.1)', padding: '0.2rem 0.55rem', borderRadius: '4px', border: '1px solid rgba(56, 189, 248, 0.25)', fontWeight: '600' }}>
                        Documento & Regras
                      </span>
                    </div>

                    {/* Upload / Anexo de Arquivo de Contrato */}
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.4rem', display: 'block' }}>
                        Arquivo do Contrato de Locação:
                      </label>

                      {!newContractFile ? (
                        <div 
                          style={{
                            border: '2px dashed var(--glass-border)',
                            borderRadius: '8px',
                            padding: '1.25rem 1rem',
                            textAlign: 'center',
                            backgroundColor: 'var(--bg-tertiary)',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                          }}
                          onClick={() => contractFileInputRef.current?.click()}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = 'var(--accent-cyan)';
                            e.currentTarget.style.backgroundColor = 'rgba(56, 189, 248, 0.05)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = 'var(--glass-border)';
                            e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                          }}
                        >
                          <UploadCloud size={26} style={{ color: 'var(--accent-cyan)', margin: '0 auto 0.35rem auto' }} />
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: '600' }}>
                            Clique para anexar o Contrato do Imóvel
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '0.25rem' }}>
                            PDF, DOCX, DOC ou Imagem assinada (Até 15MB)
                          </div>
                          <input 
                            ref={contractFileInputRef}
                            type="file" 
                            accept=".pdf,.docx,.doc,.jpg,.jpeg,.png" 
                            style={{ display: 'none' }}
                            onChange={handleContractFileUpload}
                          />
                        </div>
                      ) : (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.75rem 1rem',
                          backgroundColor: 'rgba(16, 185, 129, 0.08)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          borderRadius: '8px'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                            <FileText size={22} style={{ color: '#10b981', flexShrink: 0 }} />
                            <div style={{ overflow: 'hidden' }}>
                              <div style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                {newContractFile.name}
                              </div>
                              <div style={{ fontSize: '0.725rem', color: 'var(--text-tertiary)' }}>
                                {newContractFile.size} • Anexo pronto para salvar
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                            {newContractFile.dataUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  const win = window.open();
                                  if (win) {
                                    win.document.write(`<iframe src="${newContractFile.dataUrl}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
                                  }
                                }}
                                className="btn btn-secondary"
                                style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                                title="Visualizar contrato anexado"
                              >
                                Visualizar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setNewContractFile(null)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#ef4444',
                                cursor: 'pointer',
                                padding: '0.35rem',
                                borderRadius: '4px'
                              }}
                              title="Remover anexo"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowPropModal(false)}>Cancelar</button>
                    <button type="submit" className="btn btn-primary">Cadastrar Imóvel</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= SUB-TAB 2: MANUTENÇÕES ================= */}
      {effectiveSubTab === 'manutencoes' && (
        <div style={styles.tabSection}>
          <div style={styles.sectionTitleRow}>
            <h3>Fluxo de Chamados de Manutenção</h3>
          </div>

          <div style={styles.maintTableWrapper}>
            {maintenanceRequests.length === 0 ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-tertiary)', background: 'var(--glass-highlight)', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
                Nenhum chamado de manutenção cadastrado até o momento.
              </div>
            ) : (
              maintenanceRequests.map(maint => (
                <div key={maint.id} style={styles.maintAdminCard}>
                  <div style={styles.maintAdminHeader}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontWeight: '700' }}>{maint.protocol}</span>
                      <h4 style={{ color: 'var(--text-primary)', fontSize: '1rem', marginTop: '0.125rem' }}>{maint.title}</h4>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                        Imóvel: {maint.propertyName} | Inquilino: {maint.tenantName} | Proprietário: {maint.ownerName}
                      </span>
                    </div>
                    <span style={styles.statusBadgeAdmin(maint.status)}>{maint.status}</span>
                  </div>

                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: '0.75rem 0' }}>
                    {maint.description}
                  </p>

                  {maint.budgetValue && (
                    <div style={styles.budgetBoxAdmin}>
                      <span>Orçamento Cadastrado: <strong>R$ {formatMoney(maint.budgetValue)}</strong> ({maint.budgetSupplier})</span>
                      {maint.decision && <span style={{ marginLeft: '1rem', color: maint.decision === 'AUTORIZADO' ? '#34d399' : '#ef4444', fontWeight: 'bold' }}>Decisão Proprietário: {maint.decision}</span>}
                    </div>
                  )}

                  {/* Admin Actions */}
                  <div style={styles.adminMaintActions}>
                    {maint.status === 'Solicitado' || maint.status === 'Em análise' ? (
                      <button style={styles.btnActionPrimary} onClick={() => {
                        setSelectedMaint(maint);
                        setBudgetValueInput(maint.budgetValue || '350.00');
                        setBudgetSupplierInput(maint.budgetSupplier || 'José Serviços Hidráulicos');
                      }}>
                        <Edit size={14} />
                        <span>Cadastrar Orçamento & Encaminhar</span>
                      </button>
                    ) : null}

                    {maint.status === 'Autorizado' && (
                      <button style={styles.btnActionWarning} onClick={() => handleSetSchedule(maint.id)}>
                        <Calendar size={14} />
                        <span>Agendar Prestador (22/08 - 09h)</span>
                      </button>
                    )}

                    {maint.status !== 'Concluído' && (
                      <button style={styles.btnActionSuccess} onClick={() => handleMarkCompleted(maint.id)}>
                        <CheckCircle size={14} />
                        <span>Marcar como Concluído</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Modal Cadastrar Orçamento */}
          {selectedMaint && (
            <div style={styles.modalOverlay}>
              <div style={styles.modalCard}>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Orçamento da Manutenção {selectedMaint.protocol}</h3>
                <form onSubmit={handleSaveBudgetAndForward} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="input-group">
                    <label>Valor Estimado R$</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      className="input-field" 
                      value={budgetValueInput} 
                      onChange={(e) => setBudgetValueInput(e.target.value)}
                      required 
                    />
                  </div>

                  <div className="input-group">
                    <label>Prestador / Fornecedor</label>
                    <input 
                      type="text" 
                      className="input-field" 
                      value={budgetSupplierInput} 
                      onChange={(e) => setBudgetSupplierInput(e.target.value)}
                      required 
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setSelectedMaint(null)}>Cancelar</button>
                    <button type="submit" className="btn btn-primary">Encaminhar ao Proprietário</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= SUB-TAB 3: ALUGUÉIS & REPASSES ================= */}
      {effectiveSubTab === 'repasses' && (
        <div style={styles.tabSection}>
          <div style={styles.sectionTitleRow}>
            <h3>Controle de Aluguéis e Repasses Financeiros</h3>
          </div>

          <div style={styles.finTableCard}>
            {financialRecords.length === 0 ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                Nenhum aluguel ou repasse financeiro registrado no momento.
              </div>
            ) : (
              financialRecords.map(rec => {
                const linkedContract = (contracts || []).find(
                  c =>
                    (rec.contractId && c.id === rec.contractId) ||
                    (rec.propertyId && c.propertyId === rec.propertyId) ||
                    (rec.tenantId && c.tenantId === rec.tenantId && rec.ownerId && c.ownerId === rec.ownerId)
                );
                const contractEndDate = linkedContract?.endDate || rec.contractEndDate || '';

                return (
                <div key={rec.id} style={styles.finRow}>
                  <div style={{ minWidth: '240px', flex: '1 1 260px' }}>
                    <strong style={{ color: 'var(--text-primary)', fontSize: '0.9375rem' }}>{rec.competence}</strong>
                    <div style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>{rec.propertyName}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                      Valor Aluguel: <strong>R$ {formatMoney(rec.grossRent)}</strong> | Repasse Líquido: <strong style={{ color: 'var(--accent-cyan)' }}>R$ {formatMoney(rec.netRepasse)}</strong>
                    </div>
                  </div>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.55rem',
                    padding: '0.45rem 0.9rem',
                    borderRadius: '10px',
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid var(--glass-border)',
                    flexShrink: 0
                  }}>
                    <Calendar size={15} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.4px', fontWeight: '600' }}>
                        Data Final do Contrato
                      </span>
                      <strong style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                        {contractEndDate ? formatBrDate(contractEndDate) : 'Não informada'}
                      </strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                        Inquilino: <strong style={{ color: rec.tenantStatus === 'Pago' ? '#34d399' : '#f59e0b' }}>{rec.tenantStatus}</strong>
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                        Proprietário: <strong style={{ color: rec.ownerStatus === 'Pago' ? '#34d399' : '#f59e0b' }}>{rec.ownerStatus}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      {rec.tenantStatus !== 'Pago' && (
                        <button style={styles.btnActionSuccess} onClick={() => {
                          recordTenantPayment(rec.id);
                          setActionNotice(`Pagamento do aluguel confirmado para ${rec.competence}!`);
                          setTimeout(() => setActionNotice(''), 3000);
                        }}>
                          <CheckCircle size={12} />
                          <span>Baixar Pagamento</span>
                        </button>
                      )}

                      {rec.tenantStatus === 'Pago' && rec.ownerStatus !== 'Pago' && (
                        <button style={styles.btnActionPrimary} onClick={() => {
                          recordOwnerPayout(rec.id);
                          setActionNotice(`Repasse de R$ ${rec.netRepasse} realizado ao proprietário!`);
                          setTimeout(() => setActionNotice(''), 3000);
                        }}>
                          <DollarSign size={12} />
                          <span>Efetuar Repasse</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 4: CENTRAL DE RECADOS ================= */}
      {effectiveSubTab === 'mensagens' && (
        <div style={styles.tabSection}>
          <div style={styles.sectionTitleRow}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>Central de Mensagens do Portal</h3>
              <span style={{
                fontSize: '0.6875rem',
                padding: '0.2rem 0.55rem',
                borderRadius: '12px',
                backgroundColor: 'rgba(56, 189, 248, 0.12)',
                color: 'var(--accent-cyan)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontWeight: '500'
              }}>
                <Clock size={11} />
                Limpeza automática a cada 30 dias ativa
              </span>
            </div>
            <button style={styles.btnActionPrimary} onClick={() => setShowMessageModal(true)}>
              <Send size={14} />
              <span>Nova Mensagem</span>
            </button>
          </div>

          <div className="portal-recados-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 330px) 1fr',
            gap: '1.25rem',
            alignItems: 'start'
          }}>
            {/* PAINEL LATERAL ESQUERDO: CONTATOS (INQUILINOS E PROPRIETÁRIOS) */}
            <div style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--border-radius-md)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: '700', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Users size={14} style={{ color: 'var(--accent-cyan)' }} />
                  Filtrar por Usuário
                </span>
                <span style={{ fontSize: '0.6875rem', color: 'var(--text-tertiary)' }}>
                  {filteredContacts.length} contato(s)
                </span>
              </div>

              {/* Botões de Filtro: Todos, Inquilinos, Proprietários */}
              <div style={{ display: 'flex', gap: '0.375rem', backgroundColor: 'var(--bg-tertiary)', padding: '3px', borderRadius: '8px' }}>
                <button
                  type="button"
                  onClick={() => { setMsgRoleFilter('todos'); setSelectedMsgContactId('all'); }}
                  style={{
                    flex: 1,
                    padding: '0.375rem 0.25rem',
                    fontSize: '0.6875rem',
                    fontWeight: '600',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: msgRoleFilter === 'todos' ? 'var(--accent-primary)' : 'transparent',
                    color: msgRoleFilter === 'todos' ? 'var(--bg-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: 'center'
                  }}
                >
                  Todos ({portalContacts.length})
                </button>
                <button
                  type="button"
                  onClick={() => { setMsgRoleFilter('inquilinos'); setSelectedMsgContactId('all'); }}
                  style={{
                    flex: 1,
                    padding: '0.375rem 0.25rem',
                    fontSize: '0.6875rem',
                    fontWeight: '600',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: msgRoleFilter === 'inquilinos' ? '#f472b6' : 'transparent',
                    color: msgRoleFilter === 'inquilinos' ? '#000000' : '#f472b6',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: 'center'
                  }}
                >
                  Inquilinos ({portalContacts.filter(c => c.role === 'inquilino').length})
                </button>
                <button
                  type="button"
                  onClick={() => { setMsgRoleFilter('proprietarios'); setSelectedMsgContactId('all'); }}
                  style={{
                    flex: 1,
                    padding: '0.375rem 0.25rem',
                    fontSize: '0.6875rem',
                    fontWeight: '600',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: msgRoleFilter === 'proprietarios' ? '#c084fc' : 'transparent',
                    color: msgRoleFilter === 'proprietarios' ? '#000000' : '#c084fc',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: 'center'
                  }}
                >
                  Proprietários ({portalContacts.filter(c => c.role === 'proprietario').length})
                </button>
              </div>

              {/* Busca de Contato */}
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                <input
                  type="text"
                  placeholder="Buscar por nome ou e-mail..."
                  value={msgSearchContact}
                  onChange={e => setMsgSearchContact(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid var(--glass-border)',
                    borderRadius: '6px',
                    padding: '0.4rem 0.625rem 0.4rem 1.85rem',
                    fontSize: '0.75rem',
                    color: 'var(--text-primary)',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Lista com Opção Todos + Contatos */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: '480px', overflowY: 'auto', paddingRight: '2px' }}>
                {/* Opção Todos os Recados */}
                <div
                  onClick={() => setSelectedMsgContactId('all')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.55rem 0.65rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    backgroundColor: selectedMsgContactId === 'all' ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                    border: selectedMsgContactId === 'all' ? '1px solid var(--accent-cyan)' : '1px solid transparent',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                    <div style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      backgroundColor: selectedMsgContactId === 'all' ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                      color: selectedMsgContactId === 'all' ? 'var(--bg-primary)' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <MessageSquare size={14} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.8125rem', fontWeight: '600', color: selectedMsgContactId === 'all' ? 'var(--bg-primary)' : 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        Todos os Recados
                      </div>
                      <div style={{ fontSize: '0.625rem', color: 'var(--text-tertiary)' }}>
                        {msgRoleFilter === 'inquilinos' ? 'Todos os Inquilinos' : msgRoleFilter === 'proprietarios' ? 'Todos os Proprietários' : 'Geral do Portal'}
                      </div>
                    </div>
                  </div>
                  <span style={{
                    fontSize: '0.6875rem',
                    fontWeight: '700',
                    padding: '0.15rem 0.45rem',
                    borderRadius: '10px',
                    backgroundColor: 'var(--bg-tertiary)',
                    color: 'var(--text-secondary)',
                    flexShrink: 0
                  }}>
                    {visiblePortalMessages.length}
                  </span>
                </div>

                {filteredContacts.length === 0 ? (
                  <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>
                    Nenhum contato encontrado.
                  </div>
                ) : (
                  filteredContacts.map(contact => {
                    const isSelected = selectedMsgContactId === contact.id;
                    const isTenant = contact.role === 'inquilino';
                    return (
                      <div
                        key={contact.id}
                        onClick={() => setSelectedMsgContactId(contact.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.55rem 0.65rem',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          backgroundColor: isSelected 
                            ? (isTenant ? 'rgba(244, 114, 182, 0.16)' : 'rgba(192, 132, 252, 0.16)') 
                            : 'transparent',
                          border: isSelected 
                            ? (isTenant ? '1px solid #f472b6' : '1px solid #c084fc') 
                            : '1px solid transparent',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                          <div style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '50%',
                            backgroundColor: isTenant ? 'rgba(244, 114, 182, 0.2)' : 'rgba(192, 132, 252, 0.2)',
                            color: isTenant ? '#f472b6' : '#c084fc',
                            border: isTenant ? '1px solid rgba(244, 114, 182, 0.35)' : '1px solid rgba(192, 132, 252, 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '700',
                            fontSize: '0.7rem',
                            flexShrink: 0
                          }}>
                            {(contact.name || 'C').substring(0, 2).toUpperCase()}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{
                              fontSize: '0.8125rem',
                              fontWeight: '600',
                              color: 'var(--text-primary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}>
                              {contact.name}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '1px' }}>
                              <span style={{
                                fontSize: '0.5625rem',
                                fontWeight: '700',
                                padding: '1px 5px',
                                borderRadius: '4px',
                                textTransform: 'uppercase',
                                backgroundColor: isTenant ? 'rgba(244, 114, 182, 0.2)' : 'rgba(192, 132, 252, 0.2)',
                                color: isTenant ? '#f472b6' : '#c084fc'
                              }}>
                                {contact.roleLabel}
                              </span>
                              {contact.lastMessageDate && (
                                <span style={{ fontSize: '0.625rem', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                                  {contact.lastMessageDate.split(',')[0]}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {contact.messageCount > 0 ? (
                          <span style={{
                            fontSize: '0.6875rem',
                            fontWeight: '700',
                            padding: '0.15rem 0.45rem',
                            borderRadius: '10px',
                            backgroundColor: isTenant ? 'rgba(244, 114, 182, 0.25)' : 'rgba(192, 132, 252, 0.25)',
                            color: isTenant ? '#f472b6' : '#c084fc',
                            flexShrink: 0
                          }}>
                            {contact.messageCount}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.625rem', color: 'var(--text-tertiary)', flexShrink: 0 }}>
                            0
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* PAINEL DIREITO: MENSAGENS DO USUÁRIO SELECIONADO OU GERAL */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: 0 }}>
              {/* Barra de Status do Contato Selecionado */}
              <div style={{
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--glass-border)',
                borderRadius: 'var(--border-radius-md)',
                padding: '0.75rem 1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem'
              }}>
                {selectedContact ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', minWidth: 0 }}>
                    <div style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      backgroundColor: selectedContact.role === 'inquilino' ? 'rgba(244, 114, 182, 0.2)' : 'rgba(192, 132, 252, 0.2)',
                      color: selectedContact.role === 'inquilino' ? '#f472b6' : '#c084fc',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '700',
                      fontSize: '0.75rem',
                      flexShrink: 0
                    }}>
                      {(selectedContact.name || 'C').substring(0, 2).toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.9375rem' }}>{selectedContact.name}</strong>
                        <span style={{
                          fontSize: '0.625rem',
                          fontWeight: '700',
                          padding: '2px 7px',
                          borderRadius: '6px',
                          textTransform: 'uppercase',
                          backgroundColor: selectedContact.role === 'inquilino' ? 'rgba(244, 114, 182, 0.2)' : 'rgba(192, 132, 252, 0.2)',
                          color: selectedContact.role === 'inquilino' ? '#f472b6' : '#c084fc'
                        }}>
                          {selectedContact.roleLabel}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                        {selectedContact.email || selectedContact.phone || 'Sem contato adicional'} • {displayedPortalMessages.length} recado(s) encontrado(s)
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {msgRoleFilter === 'inquilinos' ? 'Recados de Todos os Inquilinos' : msgRoleFilter === 'proprietarios' ? 'Recados de Todos os Proprietários' : 'Todos os Recados do Portal'}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                      Exibindo {displayedPortalMessages.length} mensagem(ns) nos últimos 30 dias
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {selectedContact && (
                    <button
                      type="button"
                      onClick={() => setSelectedMsgContactId('all')}
                      className="btn btn-secondary"
                      style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem' }}
                    >
                      Ver Todos
                    </button>
                  )}
                  <button
                    type="button"
                    style={styles.btnActionPrimary}
                    onClick={() => {
                      if (selectedContact) {
                        setMsgTargetUser(selectedContact.id);
                      }
                      setShowMessageModal(true);
                    }}
                  >
                    <Send size={13} />
                    <span>{selectedContact ? `Recado para ${selectedContact.name.split(' ')[0]}` : 'Nova Mensagem'}</span>
                  </button>
                </div>
              </div>

              {/* Lista de Mensagens */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {displayedPortalMessages.length === 0 ? (
                  <div style={{
                    padding: '3rem 1.5rem',
                    textAlign: 'center',
                    color: 'var(--text-tertiary)',
                    background: 'var(--glass-highlight)',
                    borderRadius: '10px',
                    border: '1px solid var(--glass-border)'
                  }}>
                    <MessageSquare size={30} style={{ margin: '0 auto 0.75rem auto', opacity: 0.35 }} />
                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                      {selectedContact 
                        ? `Nenhum recado encontrado para ${selectedContact.name} nos últimos 30 dias.`
                        : 'Nenhuma mensagem na central de recados nos últimos 30 dias.'}
                    </div>
                    {selectedContact && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ marginTop: '1rem', fontSize: '0.8125rem' }}
                        onClick={() => {
                          setMsgTargetUser(selectedContact.id);
                          setShowMessageModal(true);
                        }}
                      >
                        <Send size={13} style={{ marginRight: '0.35rem' }} />
                        Enviar Recado para {selectedContact.name.split(' ')[0]}
                      </button>
                    )}
                  </div>
                ) : (
                  displayedPortalMessages.map(msg => {
                    const isMsgTenant = isTenantRole(msg.senderRole);
                    return (
                      <div key={msg.id} style={styles.msgAdminCard}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '0.875rem' }}>{msg.senderName}</strong>
                            <span style={{
                              fontSize: '0.625rem',
                              fontWeight: '700',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              textTransform: 'uppercase',
                              backgroundColor: isMsgTenant ? 'rgba(244, 114, 182, 0.2)' : 'rgba(192, 132, 252, 0.2)',
                              color: isMsgTenant ? '#f472b6' : '#c084fc'
                            }}>
                              {isMsgTenant ? 'Inquilino' : 'Proprietário'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{msg.date}</span>
                            {deletePortalMessage && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm('Deseja apagar esta mensagem da central de recados?')) {
                                    deletePortalMessage(msg.id);
                                  }
                                }}
                                title="Apagar mensagem"
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: 'var(--text-tertiary)',
                                  cursor: 'pointer',
                                  padding: '2px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  transition: 'opacity 0.2s'
                                }}
                              >
                                <Trash2 size={13} style={{ color: 'var(--accent-danger)' }} />
                              </button>
                            )}
                          </div>
                        </div>
                        <h4 style={{ color: 'var(--accent-cyan)', margin: '0.375rem 0 0.25rem 0', fontSize: '0.875rem' }}>{msg.subject}</h4>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', lineHeight: '1.45', margin: 0 }}>{msg.body}</p>
                        <div style={{ marginTop: '0.625rem', display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => {
                              const target = portalContacts.find(c => doesMsgMatchUser(msg, c));
                              if (target) setMsgTargetUser(target.id);
                              setMsgSubjectInput(msg.subject?.startsWith('Re:') ? msg.subject : `Re: ${msg.subject || 'Recado'}`);
                              setShowMessageModal(true);
                            }}
                            style={{
                              background: 'transparent',
                              border: '1px solid var(--glass-border)',
                              color: 'var(--text-secondary)',
                              borderRadius: '6px',
                              padding: '3px 8px',
                              fontSize: '0.6875rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              cursor: 'pointer'
                            }}
                          >
                            <Reply size={11} />
                            Responder
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Modal Nova Mensagem */}
          {showMessageModal && (
            <div style={styles.modalOverlay}>
              <div style={styles.modalCard}>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem' }}>Enviar Mensagem pelo Portal</h3>
                <form onSubmit={handleSendAdminMessage} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="input-group">
                    <label>Destinatário</label>
                    <select className="input-field" value={msgTargetUser} onChange={e => setMsgTargetUser(e.target.value)}>
                      {activePortalUsers.map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label>Assunto</label>
                    <input type="text" className="input-field" value={msgSubjectInput} onChange={e => setMsgSubjectInput(e.target.value)} placeholder="Ex: Atualização do Contrato" required />
                  </div>
                  <div className="input-group">
                    <label>Mensagem</label>
                    <textarea className="input-field" rows="4" value={msgBodyInput} onChange={e => setMsgBodyInput(e.target.value)} required />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowMessageModal(false)}>Cancelar</button>
                    <button type="submit" className="btn btn-primary">Enviar Recado</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= SUB-TAB 5: LOG DE ATIVIDADES ================= */}
      {effectiveSubTab === 'logs' && (() => {
        const todayLogs = (activityLogs || []).filter(isLogFromToday);
        return (
          <div style={styles.tabSection}>
            <div style={styles.sectionTitleRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>Log de Auditoria e Atividades do Portal</h3>
                <span style={{
                  fontSize: '0.6875rem',
                  padding: '0.2rem 0.55rem',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(56, 189, 248, 0.12)',
                  color: 'var(--accent-cyan)',
                  border: '1px solid rgba(56, 189, 248, 0.25)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontWeight: '500'
                }}>
                  <Clock size={11} />
                  Limpeza diária ativa • Logs expiram ao fim do dia (23:59)
                </span>
              </div>
              {todayLogs.length > 0 && clearActivityLogs && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Deseja limpar todos os registros de log de hoje?')) {
                      clearActivityLogs();
                    }
                  }}
                  className="btn btn-secondary"
                  style={{ fontSize: '0.75rem', padding: '0.35rem 0.65rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <Trash2 size={13} style={{ color: 'var(--accent-danger)' }} />
                  <span>Limpar Logs de Hoje</span>
                </button>
              )}
            </div>

            <div style={styles.logsList}>
              {todayLogs.length === 0 ? (
                <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--glass-border)', boxShadow: 'var(--card-shadow)' }}>
                  Nenhuma atividade registrada no log hoje (os registros são zerados automaticamente ao final de cada dia).
                </div>
              ) : (
                todayLogs.map(log => (
                  <div key={log.id} style={styles.logRow}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <Clock size={16} color="var(--accent-cyan)" />
                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>{log.timestamp}</span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                      <strong>{log.userName}</strong>: {log.action}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })()}

      {/* ================= SUB-TAB 6: PRESTADORES DE SERVIÇOS (ADMIN EXCLUSIVO) ================= */}
      {effectiveSubTab === 'prestadores' && isUserAdmin && (
        <div style={styles.tabSection}>
          {/* Section Header (exibido apenas se não estiver em modo standalone, pois standalone já exibe o cabeçalho principal) */}
          {!isStandaloneProviders && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid var(--glass-border)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                  <HardHat size={20} style={{ color: 'var(--accent-cyan)' }} />
                  <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                    Cadastro de Prestadores de Serviços & Fila de Chamada
                  </h3>
                </div>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>
                  Avalie o prestador com 5 estrelas e defina a ordem de prioridade de chamados (1º a ser chamado e reservas subsequentes).
                </span>
              </div>

              <button
                onClick={handleOpenAddProvider}
                style={{
                  ...styles.btnActionPrimary,
                  padding: '0.625rem 1.15rem',
                  fontSize: '0.85rem'
                }}
              >
                <Plus size={16} />
                <span>Novo Prestador</span>
              </button>
            </div>
          )}

          {/* Filters & Search Toolbar */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            alignItems: 'center',
            padding: '1rem',
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            border: '1px solid var(--glass-border)'
          }}>
            {/* Search Input */}
            <div style={{ flex: '1 1 260px', position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
              <input
                type="text"
                placeholder="Buscar por nome, especialidade, telefone, chave pix ou bairro..."
                value={providerSearch}
                onChange={e => setProviderSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 0.85rem 0.625rem 2.35rem',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none'
                }}
              />
            </div>

            {/* Specialty Filter */}
            <div style={{ minWidth: '180px' }}>
              <select
                value={providerSpecialtyFilter}
                onChange={e => setProviderSpecialtyFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 0.75rem',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="todas">Todas as Especialidades</option>
                {ESPECIALIDADES_PRESTADORES.map(esp => (
                  <option key={esp} value={esp}>{esp}</option>
                ))}
              </select>
            </div>

            {/* Stars Filter */}
            <div style={{ minWidth: '160px' }}>
              <select
                value={providerStarsFilter}
                onChange={e => setProviderStarsFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 0.75rem',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="todas">Todas as Avaliações</option>
                <option value="0">Aguardando Avaliação (Zerados)</option>
                <option value="5">⭐⭐⭐⭐⭐ (5 Estrelas)</option>
                <option value="4">⭐⭐⭐⭐ (4+ Estrelas)</option>
                <option value="3">⭐⭐⭐ (3+ Estrelas)</option>
              </select>
            </div>

            {/* Sort by */}
            <div style={{ minWidth: '170px' }}>
              <select
                value={providerSortBy}
                onChange={e => setProviderSortBy(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 0.75rem',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="fila">Ordem de Chamada (Fila)</option>
                <option value="estrelas">Melhor Avaliados (Estrelas)</option>
                <option value="nome">Nome (A - Z)</option>
              </select>
            </div>

            <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', marginLeft: 'auto', fontWeight: 500 }}>
              {filteredAndSortedProviders.length} prestador(es)
            </span>
          </div>

          {/* Lista / Tabela de Prestadores de Serviços (padrão aba Clientes) */}
          <div className="glass-panel" style={{ padding: '0.75rem 1rem', backgroundColor: 'var(--glass-bg)' }}>
            <div className="table-responsive" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                    <th style={{ padding: '0.875rem 0.75rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>Fila / Ordem</th>
                    <th style={{ padding: '0.875rem 0.75rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Prestador</th>
                    <th style={{ padding: '0.875rem 0.75rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Especialidade</th>
                    <th style={{ padding: '0.875rem 0.75rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Telefone / PIX</th>
                    <th style={{ padding: '0.875rem 0.75rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Qualificação (5 Estrelas)</th>
                    <th style={{ padding: '0.875rem 0.75rem', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedProviders.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-tertiary)', fontSize: '0.875rem' }}>
                        Nenhum prestador encontrado com os filtros atuais.
                      </td>
                    </tr>
                  ) : (
                    filteredAndSortedProviders.map((provider) => {
                      const isFirstToCall = provider.prioridadeFila === 1;
                      const isSecondToCall = provider.prioridadeFila === 2;
                      const histCount = (provider.historicoServicos || []).length;
                      const initials = (provider.nome || 'P').split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase();

                      return (
                        <tr
                          key={provider.id}
                          style={{
                            borderBottom: '1px solid var(--glass-border)',
                            backgroundColor: isFirstToCall ? 'rgba(255, 255, 255, 0.025)' : 'transparent'
                          }}
                          className="table-row-hover"
                        >
                          {/* Coluna 1: Fila de Prioridade + Botões Subir/Descer */}
                          <td style={{ padding: '0.85rem 0.75rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <span style={{
                                padding: '0.2rem 0.5rem',
                                borderRadius: '6px',
                                fontSize: '0.72rem',
                                fontWeight: '700',
                                backgroundColor: isFirstToCall
                                  ? 'rgba(251, 191, 36, 0.16)'
                                  : isSecondToCall
                                    ? 'rgba(56, 189, 248, 0.14)'
                                    : 'rgba(255, 255, 255, 0.06)',
                                color: isFirstToCall ? '#fbbf24' : isSecondToCall ? '#38bdf8' : 'var(--text-secondary)',
                                border: `1px solid ${isFirstToCall ? 'rgba(251, 191, 36, 0.35)' : 'var(--glass-border)'}`
                              }}>
                                {isFirstToCall ? '★ 1º Prioridade' : isSecondToCall ? '2º Reserva' : `#${provider.prioridadeFila}º`}
                              </span>

                              <div style={{ display: 'inline-flex', gap: '2px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleMovePriority(provider.id, 'up')}
                                  disabled={provider.prioridadeFila <= 1}
                                  title="Subir na fila de chamada"
                                  style={{
                                    padding: '0.22rem',
                                    borderRadius: '4px',
                                    background: provider.prioridadeFila <= 1 ? 'transparent' : 'rgba(255, 255, 255, 0.06)',
                                    border: '1px solid var(--glass-border)',
                                    color: provider.prioridadeFila <= 1 ? 'rgba(255,255,255,0.2)' : 'var(--text-primary)',
                                    cursor: provider.prioridadeFila <= 1 ? 'not-allowed' : 'pointer',
                                    display: 'inline-flex'
                                  }}
                                >
                                  <ArrowUp size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMovePriority(provider.id, 'down')}
                                  disabled={provider.prioridadeFila >= serviceProviders.length}
                                  title="Descer na fila de chamada"
                                  style={{
                                    padding: '0.22rem',
                                    borderRadius: '4px',
                                    background: provider.prioridadeFila >= serviceProviders.length ? 'transparent' : 'rgba(255, 255, 255, 0.06)',
                                    border: '1px solid var(--glass-border)',
                                    color: provider.prioridadeFila >= serviceProviders.length ? 'rgba(255,255,255,0.2)' : 'var(--text-primary)',
                                    cursor: provider.prioridadeFila >= serviceProviders.length ? 'not-allowed' : 'pointer',
                                    display: 'inline-flex'
                                  }}
                                >
                                  <ArrowDown size={12} />
                                </button>
                              </div>
                            </div>
                          </td>

                          {/* Coluna 2: Nome / Status / Observação */}
                          <td style={{ padding: '0.85rem 0.75rem', verticalAlign: 'middle' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                              <div style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                background: 'var(--bg-tertiary)',
                                border: '1px solid var(--glass-border)',
                                color: 'var(--text-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.72rem',
                                fontWeight: '700',
                                flexShrink: 0
                              }}>
                                {initials}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                  <span style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.875rem' }}>
                                    {provider.nome}
                                  </span>
                                  <span style={{
                                    fontSize: '0.65rem',
                                    padding: '0.1rem 0.4rem',
                                    borderRadius: '999px',
                                    background: provider.status === 'Ativo' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                    color: provider.status === 'Ativo' ? '#34d399' : '#f87171',
                                    fontWeight: '600'
                                  }}>
                                    {provider.status}
                                  </span>
                                </div>
                                {(provider.observacoes || provider.bairrosAtendidos || provider.precoMedio) && (
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginTop: '0.15rem', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={provider.observacoes || provider.bairrosAtendidos || provider.precoMedio}>
                                    {[provider.bairrosAtendidos, provider.precoMedio, provider.observacoes].filter(Boolean).join(' • ')}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Coluna 3: Especialidade */}
                          <td style={{ padding: '0.85rem 0.75rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                            <span style={{
                              padding: '0.2rem 0.6rem',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backgroundColor: 'var(--bg-tertiary)',
                              color: 'var(--text-primary)',
                              border: '1px solid var(--glass-border)'
                            }}>
                              {provider.especialidade}
                            </span>
                          </td>

                          {/* Coluna 4: Telefone / PIX */}
                          <td style={{ padding: '0.85rem 0.75rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
                              {provider.telefone}
                            </div>
                            {provider.chavePix && (
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginTop: '0.1rem' }}>
                                PIX: <code style={{ color: '#fbbf24' }}>{provider.chavePix}</code>
                              </div>
                            )}
                          </td>

                          {/* Coluna 5: Qualificação Interativa por 5 Estrelas */}
                          <td style={{ padding: '0.85rem 0.75rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
                              {[1, 2, 3, 4, 5].map((starIndex) => {
                                const isFilled = starIndex <= (provider.estrelas || 0);
                                return (
                                  <button
                                    key={starIndex}
                                    type="button"
                                    onClick={() => handleSetStars(provider.id, starIndex)}
                                    title={`Marcar ${starIndex} estrela(s)`}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      cursor: 'pointer',
                                      padding: '1px',
                                      display: 'inline-flex',
                                      transition: 'transform 0.15s ease'
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.2)'}
                                    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                                  >
                                    <Star
                                      size={16}
                                      fill={isFilled ? '#fbbf24' : 'transparent'}
                                      color={isFilled ? '#fbbf24' : 'rgba(255, 255, 255, 0.25)'}
                                    />
                                  </button>
                                );
                              })}
                              <span style={{ fontSize: '0.72rem', color: (provider.estrelas || 0) > 0 ? '#fbbf24' : 'var(--text-tertiary)', marginLeft: '0.4rem', fontWeight: '600' }}>
                                {(provider.estrelas || 0) > 0 ? `${provider.estrelas}/5` : 'Zerado'}
                                {histCount > 0 ? ` (${histCount})` : ''}
                              </span>
                            </div>
                          </td>

                          {/* Coluna 6: Ações */}
                          <td style={{ padding: '0.85rem 0.75rem', verticalAlign: 'middle' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.4rem' }}>
                              <button
                                type="button"
                                onClick={() => handleCallWhatsApp(provider)}
                                title="Chamar no WhatsApp"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  padding: '0.375rem 0.65rem',
                                  borderRadius: '6px',
                                  backgroundColor: 'var(--accent-success)',
                                  color: '#ffffff',
                                  border: 'none',
                                  fontSize: '0.75rem',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                <MessageCircle size={13} />
                                <span>WhatsApp</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenWorkLog(provider)}
                                className="btn btn-secondary"
                                title="Registrar trabalho realizado e avaliar"
                                style={{ padding: '0.375rem 0.55rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', whiteSpace: 'nowrap' }}
                              >
                                <Star size={13} style={{ color: '#fbbf24' }} />
                                <span>Avaliar</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenEditProvider(provider)}
                                className="btn btn-secondary"
                                title="Editar cadastro"
                                style={{ padding: '0.375rem 0.5rem', display: 'inline-flex', alignItems: 'center' }}
                              >
                                <Edit size={13} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteProvider(provider.id, provider.nome)}
                                className="btn btn-danger"
                                title="Excluir prestador"
                                style={{ padding: '0.375rem 0.5rem', display: 'inline-flex', alignItems: 'center' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* MODAL 1: Cadastrar / Editar Prestador */}
          {showProviderModal && (
            <div style={styles.modalOverlay}>
              <div style={{ ...styles.modalCard, maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <HardHat size={20} style={{ color: 'var(--accent-cyan)' }} />
                    <h3 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '1.15rem' }}>
                      {editingProvider ? 'Editar Prestador de Serviços' : 'Cadastrar Novo Prestador de Serviços'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowProviderModal(false)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '0.25rem' }}
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleSaveProvider} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="input-group">
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                      Nome Completo ou Nome Fantasia *
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={providerFormData.nome}
                      onChange={e => setProviderFormData({ ...providerFormData, nome: e.target.value })}
                      placeholder="Ex: Carlos Henrique Eletricista"
                      required
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Especialidade *
                      </label>
                      <select
                        className="input-field"
                        value={providerFormData.especialidade}
                        onChange={e => setProviderFormData({ ...providerFormData, especialidade: e.target.value })}
                        required
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: '0.5rem',
                          fontSize: '0.875rem'
                        }}
                      >
                        {ESPECIALIDADES_PRESTADORES.map(esp => (
                          <option key={esp} value={esp}>{esp}</option>
                        ))}
                      </select>
                    </div>

                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Posição na Fila de Chamada (Prioridade) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="99"
                        className="input-field"
                        value={providerFormData.prioridadeFila}
                        onChange={e => setProviderFormData({ ...providerFormData, prioridadeFila: e.target.value })}
                        required
                      />
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                        1 = Primeiro a ser chamado; 2 = Reserva imediata; 3 = Terceiro da fila...
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Telefone / WhatsApp Principal *
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        value={providerFormData.telefone}
                        onChange={e => setProviderFormData({ ...providerFormData, telefone: e.target.value })}
                        placeholder="(33) 99999-0000"
                        required
                      />
                    </div>

                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Telefone Secundário (Opcional)
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        value={providerFormData.telefoneSecundario}
                        onChange={e => setProviderFormData({ ...providerFormData, telefoneSecundario: e.target.value })}
                        placeholder="(33) 3321-0000"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Chave PIX (para pagamentos)
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        value={providerFormData.chavePix}
                        onChange={e => setProviderFormData({ ...providerFormData, chavePix: e.target.value })}
                        placeholder="CPF, celular, e-mail ou chave aleatória"
                      />
                    </div>

                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Preço Médio / Visita Técnica
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        value={providerFormData.precoMedio}
                        onChange={e => setProviderFormData({ ...providerFormData, precoMedio: e.target.value })}
                        placeholder="Ex: R$ 80,00 (visita técnica) ou Sob orçamento"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Avaliação Inicial (1 a 5 estrelas)
                      </label>
                      <select
                        className="input-field"
                        value={providerFormData.estrelas}
                        onChange={e => setProviderFormData({ ...providerFormData, estrelas: Number(e.target.value) })}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: '0.5rem',
                          fontSize: '0.875rem'
                        }}
                      >
                        <option value="5">⭐⭐⭐⭐⭐ 5 Estrelas (Excelente)</option>
                        <option value="4">⭐⭐⭐⭐ 4 Estrelas (Muito Bom)</option>
                        <option value="3">⭐⭐⭐ 3 Estrelas (Bom / Regular)</option>
                        <option value="2">⭐⭐ 2 Estrelas (Razoável)</option>
                        <option value="1">⭐ 1 Estrela (Fraco)</option>
                      </select>
                    </div>

                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Status do Prestador
                      </label>
                      <select
                        className="input-field"
                        value={providerFormData.status}
                        onChange={e => setProviderFormData({ ...providerFormData, status: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: '0.5rem',
                          fontSize: '0.875rem'
                        }}
                      >
                        <option value="Ativo">Ativo (Disponível para chamados)</option>
                        <option value="Inativo">Inativo (Pausado temporariamente)</option>
                      </select>
                    </div>
                  </div>

                  <div className="input-group">
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                      Bairros / Regiões Atendidas
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={providerFormData.bairrosAtendidos}
                      onChange={e => setProviderFormData({ ...providerFormData, bairrosAtendidos: e.target.value })}
                      placeholder="Ex: Todos os bairros de Caratinga, Santa Cruz, Limoeiro..."
                    />
                  </div>

                  <div className="input-group">
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                      Observações Internas da Imobiliária
                    </label>
                    <textarea
                      className="input-field"
                      rows="3"
                      value={providerFormData.observacoes}
                      onChange={e => setProviderFormData({ ...providerFormData, observacoes: e.target.value })}
                      placeholder="Pontualidade, qualidade dos acabamentos, rapidez em emergências, recomendações..."
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setShowProviderModal(false)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                    >
                      {editingProvider ? 'Salvar Alterações' : 'Cadastrar Prestador'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* MODAL 2: Registrar & Avaliar Trabalho Feito */}
          {showWorkLogModal && providerForWorkLog && (
            <div style={styles.modalOverlay}>
              <div style={{ ...styles.modalCard, maxWidth: '540px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Award size={20} style={{ color: 'var(--accent-cyan)' }} />
                    <h3 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '1.15rem' }}>
                      Avaliar Trabalho Realizado
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWorkLogModal(false)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '0.25rem' }}
                  >
                    <X size={18} />
                  </button>
                </div>

                <div style={{
                  padding: '0.75rem',
                  background: 'var(--bg-tertiary)',
                  borderRadius: '8px',
                  border: '1px solid var(--glass-border)',
                  marginBottom: '1rem',
                  fontSize: '0.875rem'
                }}>
                  <strong style={{ color: 'var(--text-primary)' }}>Prestador:</strong> {providerForWorkLog.nome} ({providerForWorkLog.especialidade})
                </div>

                <form onSubmit={handleSaveWorkLog} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="input-group">
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                      Imóvel Atendido *
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={workLogFormData.imovel}
                      onChange={e => setWorkLogFormData({ ...workLogFormData, imovel: e.target.value })}
                      placeholder="Ex: IM-0005 - Apto 302 Edifício Esplanada"
                      required
                    />
                  </div>

                  <div className="input-group">
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                      Descrição do Serviço Executado *
                    </label>
                    <textarea
                      className="input-field"
                      rows="3"
                      value={workLogFormData.servico}
                      onChange={e => setWorkLogFormData({ ...workLogFormData, servico: e.target.value })}
                      placeholder="Ex: Troca de disjuntor geral queimado e reparo de curto-circuito na cozinha..."
                      required
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Data da Conclusão
                      </label>
                      <input
                        type="date"
                        className="input-field"
                        value={workLogFormData.data}
                        onChange={e => setWorkLogFormData({ ...workLogFormData, data: e.target.value })}
                        required
                      />
                    </div>

                    <div className="input-group">
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                        Valor Pago R$ (Opcional)
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        value={workLogFormData.valor}
                        onChange={e => setWorkLogFormData({ ...workLogFormData, valor: e.target.value })}
                        placeholder="Ex: 180,00"
                      />
                    </div>
                  </div>

                  {/* Rating Selector */}
                  <div className="input-group">
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem', display: 'block' }}>
                      Nota do Trabalho Executado (1 a 5 estrelas) *
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0' }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setWorkLogFormData({ ...workLogFormData, nota: s })}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '4px',
                            display: 'inline-flex',
                            transition: 'transform 0.15s ease'
                          }}
                          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.2)'}
                          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          <Star
                            size={28}
                            fill={s <= workLogFormData.nota ? '#fbbf24' : 'transparent'}
                            color={s <= workLogFormData.nota ? '#fbbf24' : 'rgba(255, 255, 255, 0.25)'}
                          />
                        </button>
                      ))}
                      <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#fbbf24', marginLeft: '0.5rem' }}>
                        {workLogFormData.nota} de 5 Estrelas
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setShowWorkLogModal(false)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                    >
                      Salvar Avaliação
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  subtitle: {
    fontSize: '0.875rem',
    color: 'var(--text-secondary)',
    marginTop: '0.25rem',
  },
  actionNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.875rem 1.25rem',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    borderRadius: 'var(--border-radius-sm)',
    color: '#34d399',
    fontSize: '0.875rem',
    fontWeight: '600',
  },
  subNav: {
    display: 'flex',
    gap: '0.5rem',
    borderBottom: '1px solid var(--glass-border)',
    paddingBottom: '0.75rem',
    overflowX: 'auto',
  },
  subTabBtn: (active) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.625rem 1.25rem',
    borderRadius: '10px',
    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-secondary)',
    color: active ? 'var(--bg-primary)' : 'var(--text-secondary)',
    border: '1px solid var(--glass-border)',
    fontSize: '0.875rem',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: active ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
    transition: 'all 0.2s ease',
  }),
  tabSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  sectionTitleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '1rem',
  },
  userCard: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: 'var(--border-radius-md)',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  userAvatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid var(--glass-border)',
  },
  roleTag: (role) => ({
    display: 'inline-block',
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.15rem 0.5rem',
    borderRadius: '8px',
    backgroundColor: role === 'proprietario' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(56, 189, 248, 0.15)',
    color: role === 'proprietario' ? 'var(--accent-cyan)' : '#38bdf8',
    marginTop: '0.25rem',
  }),
  userDivider: {
    height: '1px',
    backgroundColor: 'var(--glass-border)',
  },
  userInfoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8125rem',
    color: 'var(--text-secondary)',
  },
  btnSimulateLogin: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    backgroundColor: 'var(--accent-primary)',
    color: 'var(--bg-primary)',
    border: 'none',
    borderRadius: '8px',
    padding: '0.625rem',
    fontSize: '0.8125rem',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '0.5rem',
  },
  maintTableWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  maintAdminCard: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: 'var(--border-radius-md)',
    padding: '1.25rem',
  },
  maintAdminHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  statusBadgeAdmin: (status) => ({
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.25rem 0.625rem',
    borderRadius: '12px',
    backgroundColor: status === 'Concluído' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
    color: status === 'Concluído' ? '#34d399' : '#f59e0b',
  }),
  budgetBoxAdmin: {
    padding: '0.75rem',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: '8px',
    fontSize: '0.8125rem',
    color: 'var(--text-secondary)',
    marginBottom: '1rem',
  },
  adminMaintActions: {
    display: 'flex',
    gap: '0.5rem',
  },
  btnActionPrimary: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    backgroundColor: 'var(--accent-primary)',
    color: 'var(--bg-primary)',
    border: 'none',
    borderRadius: '8px',
    padding: '0.5rem 0.875rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  btnActionWarning: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    backgroundColor: '#f59e0b',
    color: '#000000',
    border: 'none',
    borderRadius: '8px',
    padding: '0.5rem 0.875rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  btnActionSuccess: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.375rem',
    backgroundColor: '#10b981',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '0.5rem 0.875rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
  },
  modalCard: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: 'var(--border-radius-md)',
    padding: '1.5rem',
    width: '100%',
    maxWidth: '440px',
  },
  finTableCard: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: 'var(--border-radius-md)',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  finRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
    padding: '0.75rem 0',
    borderBottom: '1px solid var(--glass-border)',
  },
  msgAdminCard: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: 'var(--border-radius-md)',
    padding: '1rem',
  },
  logsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  logRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.75rem 1rem',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--glass-border)',
    borderRadius: '8px',
  }
};

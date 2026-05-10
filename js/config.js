/**
 * ============================================
 * CONFIG.JS
 * Constantes e configurações da plataforma
 * ============================================
 * 
 * Responsabilidades:
 * - Definir constantes globais
 * - Configurações de áudio
 * - Mapeamento de níveis
 * - URLs base para carregamento de dados
 */

// ========== CONFIGURAÇÕES GERAIS ==========
const CONFIG = {
    // Versão da plataforma
    VERSAO: '1.0.0',
    
    // Nome da chave no localStorage
    STORAGE_KEY: 'codworks_english_state',
    
    // Caminhos
    DATA_PATH: 'data',
    LEVELS_PATH: 'data/levels',
    
    // Níveis disponíveis
    NIVEIS: [
        'pre-a1', 'pre-a0', 'a0',
        'a1', 'a2', 'b1', 'b2',
        'c1', 'c2'
    ],
    
    // Nomes amigáveis dos níveis
    NIVEIS_NOME: {
        'pre-a1': 'Pré-Consciência',
        'pre-a0': 'Sons e Palavras',
        'a0': 'Micro-Frases',
        'a1': 'Starter',
        'a2': 'Elementary',
        'b1': 'Intermediate',
        'b2': 'Upper-Intermediate',
        'c1': 'Advanced',
        'c2': 'Mastery'
    },
    
    // Cores dos níveis
    NIVEIS_COR: {
        'pre-a1': '#f59e0b',
        'pre-a0': '#f97316',
        'a0': '#ef4444',
        'a1': '#00a884',
        'a2': '#0ea5e9',
        'b1': '#8b5cf6',
        'b2': '#ec4899',
        'c1': '#14b8a6',
        'c2': '#6366f1'
    }
};

// ========== CONFIGURAÇÕES DE ÁUDIO ==========
const AUDIO_CONFIG = {
    // Idioma para Web Speech API
    LANG: 'en-US',
    
    // Velocidade de fala (0.1 a 2.0)
    RATE: 0.85,
    
    // Tom da voz (0 a 2)
    PITCH: 1,
    
    // Volume (0 a 1)
    VOLUME: 1,
    
    // Texto alternativo quando áudio falha
    FALLBACK_MESSAGE: 'Áudio não disponível. Tenta usar o Chrome ou Edge.'
};

// ========== CONFIGURAÇÕES DE EXERCÍCIO ==========
const EXERCISE_CONFIG = {
    // Máximo de exercícios por tipo
    MAX_TRADUZIR: 5,
    MAX_DITADO: 3,
    MAX_COMPLETAR: 3,
    
    // Tolerância para correção (ignora maiúsculas e pontuação)
    IGNORAR_MAIUSCULAS: true,
    IGNORAR_PONTUACAO: true
};

// ========== ESTADO INICIAL DO LOCALSTORAGE ==========
const STORAGE_INITIAL_STATE = {
    versao: CONFIG.VERSAO,
    
    // Identificação do aluno
    aluno: {
        nome: '',
        nivelInicial: 'pre-a1',
        dataInicio: null,
        ultimoAcesso: null
    },
    
    // Progresso por nível e tema
    progresso: {
        nivelAtual: 'pre-a1',
        temaAtual: 'pre-a1-01',
        niveis: {},        // { 'pre-a1': 0, 'a1': 45, ... }
        temasConcluidos: [], // ['pre-a1-01', 'pre-a1-02', ...]
        frasesEstudadas: 0
    },
    
    // Estatísticas de estudo
    estatisticas: {
        diasEstudados: 0,
        ultimoAcesso: null,
        streakAtual: 0,
        melhorStreak: 0,
        tempoTotalEstudo: 0,  // em minutos
        exerciciosCorretos: 0,
        exerciciosTotal: 0,
        precisaoMedia: 0
    },
    
    // Sistema de revisão (futuro SRS)
    revisao: {
        frasesDificeis: [],   // IDs das frases com mais erros
        proximaRevisao: []    // { id: 'a1-01-001', data: '2026-05-11' }
    },
    
    // Preferências do aluno
    preferencias: {
        modo: 'pt-en',        // 'pt-en' ou 'en-pt'
        audioVelocidade: AUDIO_CONFIG.RATE,
        tamanhoFonte: 'medio', // 'pequeno', 'medio', 'grande'
        humor: null           // '😊', '😐', '😰'
    }
};

// ========== EXPORTAÇÃO (se usar módulos no futuro) ==========
// export { CONFIG, AUDIO_CONFIG, EXERCISE_CONFIG, STORAGE_INITIAL_STATE };
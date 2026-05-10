/**
 * ============================================
 * STORAGE.JS
 * Gerenciamento de localStorage
 * Preparado para futura migração para IndexedDB ou API
 * ============================================
 * 
 * Responsabilidades:
 * - Salvar e carregar estado do aluno
 * - Atualizar progresso
 * - Manter streak de dias
 * - Preparar estrutura para migração futura
 * 
 * Futuro: Substituir localStorage por IndexedDB
 * Futuro: Sincronizar com API REST
 */

// ========== FUNÇÕES PRINCIPAIS ==========

/**
 * Carrega o estado completo do localStorage
 * Se não existir, cria com estado inicial
 * @returns {Object} Estado completo do aluno
 */
function carregarEstado() {
    try {
        const dados = localStorage.getItem(CONFIG.STORAGE_KEY);
        
        if (!dados) {
            // Primeiro acesso - criar estado inicial
            const estadoInicial = JSON.parse(JSON.stringify(STORAGE_INITIAL_STATE));
            estadoInicial.aluno.dataInicio = new Date().toISOString();
            estadoInicial.aluno.ultimoAcesso = new Date().toISOString();
            estadoInicial.estatisticas.ultimoAcesso = new Date().toISOString();
            
            salvarEstado(estadoInicial);
            return estadoInicial;
        }
        
        const estado = JSON.parse(dados);
        
        // Verifica se houve mudança de versão
        if (estado.versao !== CONFIG.VERSAO) {
            return migrarEstado(estado);
        }
        
        return estado;
        
    } catch (erro) {
        console.error('Erro ao carregar estado:', erro);
        // Se corrompeu, recomeça
        return JSON.parse(JSON.stringify(STORAGE_INITIAL_STATE));
    }
}

/**
 * Salva o estado completo no localStorage
 * @param {Object} estado - Estado a ser salvo
 */
function salvarEstado(estado) {
    try {
        estado.versao = CONFIG.VERSAO;
        estado.aluno.ultimoAcesso = new Date().toISOString();
        estado.estatisticas.ultimoAcesso = new Date().toISOString();
        
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(estado));
        
    } catch (erro) {
        console.error('Erro ao salvar estado:', erro);
        
        // Se localStorage estiver cheio, tenta limpar dados antigos
        if (erro.name === 'QuotaExceededError') {
            console.warn('localStorage cheio. Tentando libertar espaço...');
            // Futuro: limpar cache de temas antigos
        }
    }
}

/**
 * Atualiza apenas uma parte do estado (merge)
 * @param {Object} parcial - Objeto com as alterações
 */
function atualizarEstado(parcial) {
    const estado = carregarEstado();
    const novoEstado = deepMerge(estado, parcial);
    salvarEstado(novoEstado);
    return novoEstado;
}

/**
 * Marca um tema como concluído
 * @param {string} temaId - ID do tema (ex: 'a1-01')
 * @param {string} nivelId - ID do nível (ex: 'a1')
 */
function concluirTema(temaId, nivelId) {
    const estado = carregarEstado();
    
    // Adiciona aos temas concluídos se não estiver
    if (!estado.progresso.temasConcluidos.includes(temaId)) {
        estado.progresso.temasConcluidos.push(temaId);
    }
    
    // Atualiza progresso do nível
    if (!estado.progresso.niveis[nivelId]) {
        estado.progresso.niveis[nivelId] = 0;
    }
    
    // Recalcula percentual do nível
    const totalTemasNivel = obterTotalTemasNivel(nivelId);
    const temasConcluidosNivel = estado.progresso.temasConcluidos.filter(
        id => id.startsWith(nivelId)
    ).length;
    
    estado.progresso.niveis[nivelId] = Math.round(
        (temasConcluidosNivel / totalTemasNivel) * 100
    );
    
    // Atualiza total de frases
    estado.progresso.frasesEstudadas += obterTotalFrasesTema(temaId);
    
    salvarEstado(estado);
    return estado;
}

/**
 * Atualiza o streak diário
 * Deve ser chamado quando o aluno abre a plataforma
 */
function atualizarStreak() {
    const estado = carregarEstado();
    const hoje = new Date().toISOString().split('T')[0];
    const ultimo = estado.estatisticas.ultimoAcesso 
        ? estado.estatisticas.ultimoAcesso.split('T')[0] 
        : null;
    
    if (!ultimo) {
        // Primeiro acesso
        estado.estatisticas.streakAtual = 1;
        estado.estatisticas.diasEstudados = 1;
    } else if (ultimo === hoje) {
        // Já acedeu hoje - não muda nada
    } else {
        // Verifica se é dia consecutivo
        const dataUltimo = new Date(ultimo);
        const dataHoje = new Date(hoje);
        const diffDias = Math.round((dataHoje - dataUltimo) / (1000 * 60 * 60 * 24));
        
        if (diffDias === 1) {
            // Dia consecutivo - aumenta streak
            estado.estatisticas.streakAtual += 1;
        } else {
            // Quebrou streak
            estado.estatisticas.streakAtual = 1;
        }
        
        estado.estatisticas.diasEstudados += 1;
    }
    
    // Atualiza melhor streak
    if (estado.estatisticas.streakAtual > estado.estatisticas.melhorStreak) {
        estado.estatisticas.melhorStreak = estado.estatisticas.streakAtual;
    }
    
    estado.estatisticas.ultimoAcesso = new Date().toISOString();
    salvarEstado(estado);
    return estado;
}

/**
 * Regista resultado de exercício
 * @param {boolean} correto - Se o aluno acertou
 */
function registarExercicio(correto) {
    const estado = carregarEstado();
    
    estado.estatisticas.exerciciosTotal += 1;
    if (correto) {
        estado.estatisticas.exerciciosCorretos += 1;
    }
    
    // Recalcula precisão
    estado.estatisticas.precisaoMedia = Math.round(
        (estado.estatisticas.exerciciosCorretos / estado.estatisticas.exerciciosTotal) * 100
    );
    
    salvarEstado(estado);
    return estado;
}

/**
 * Adiciona tempo de estudo
 * @param {number} minutos - Minutos a adicionar
 */
function adicionarTempoEstudo(minutos) {
    const estado = carregarEstado();
    estado.estatisticas.tempoTotalEstudo += minutos;
    salvarEstado(estado);
    return estado;
}

/**
 * Marca frase como difícil para revisão futura
 * @param {string} fraseId - ID da frase
 */
function marcarFraseDificil(fraseId) {
    const estado = carregarEstado();
    
    if (!estado.revisao.frasesDificeis.includes(fraseId)) {
        estado.revisao.frasesDificeis.push(fraseId);
    }
    
    // Agenda revisão para amanhã
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    
    estado.revisao.proximaRevisao.push({
        id: fraseId,
        data: amanha.toISOString().split('T')[0]
    });
    
    salvarEstado(estado);
    return estado;
}

// ========== FUNÇÕES AUXILIARES ==========

/**
 * Deep merge de objetos
 * Usado para atualizar parcialmente o estado
 */
function deepMerge(alvo, fonte) {
    const resultado = { ...alvo };
    
    for (const chave in fonte) {
        if (fonte[chave] && typeof fonte[chave] === 'object' && !Array.isArray(fonte[chave])) {
            resultado[chave] = deepMerge(alvo[chave] || {}, fonte[chave]);
        } else {
            resultado[chave] = fonte[chave];
        }
    }
    
    return resultado;
}

/**
 * Obtém total de temas de um nível (hardcoded para performance)
 * Futuro: buscar do JSON de metadados
 */
function obterTotalTemasNivel(nivelId) {
    const totais = {
        'pre-a1': 12, 'pre-a0': 12, 'a0': 12,
        'a1': 12, 'a2': 12, 'b1': 12,
        'b2': 12, 'c1': 12, 'c2': 10
    };
    return totais[nivelId] || 12;
}

/**
 * Obtém total de frases de um tema
 * Futuro: buscar do JSON do tema
 */
function obterTotalFrasesTema(temaId) {
    // Média de frases por tema
    return 8;
}

/**
 * Migra estado de versões antigas
 */
function migrarEstado(estadoAntigo) {
    console.log('Migrando estado da versão', estadoAntigo.versao, 'para', CONFIG.VERSAO);
    
    // Por enquanto, mantém o estado antigo e atualiza versão
    const novoEstado = JSON.parse(JSON.stringify(STORAGE_INITIAL_STATE));
    
    // Preserva dados do aluno
    if (estadoAntigo.aluno) {
        novoEstado.aluno = estadoAntigo.aluno;
    }
    
    // Preserva progresso
    if (estadoAntigo.progresso) {
        novoEstado.progresso = estadoAntigo.progresso;
    }
    
    // Preserva estatísticas
    if (estadoAntigo.estatisticas) {
        novoEstado.estatisticas = estadoAntigo.estatisticas;
    }
    
    novoEstado.versao = CONFIG.VERSAO;
    salvarEstado(novoEstado);
    
    return novoEstado;
}

/**
 * Limpa todo o estado (reset)
 * Útil para testes
 */
function resetarEstado() {
    localStorage.removeItem(CONFIG.STORAGE_KEY);
    return carregarEstado();
}

/**
 * Exporta estado como JSON (futuro: backup)
 */
function exportarEstado() {
    const estado = carregarEstado();
    return JSON.stringify(estado, null, 2);
}

/**
 * Importa estado de JSON (futuro: restore)
 */
function importarEstado(jsonString) {
    try {
        const estado = JSON.parse(jsonString);
        salvarEstado(estado);
        return true;
    } catch (erro) {
        console.error('Erro ao importar estado:', erro);
        return false;
    }
}

// ========== PREPARAÇÃO PARA MIGRAÇÃO FUTURA ==========

/**
 * Interface de armazenamento (Storage Interface)
 * 
 * Futuro: Implementar StorageAPI que abstrai:
 * - localStorage (atual)
 * - IndexedDB (para grandes quantidades de dados)
 * - API REST (para sincronização cloud)
 * 
 * interface StorageAPI {
 *   getItem(key: string): Promise<any>;
 *   setItem(key: string, value: any): Promise<void>;
 *   removeItem(key: string): Promise<void>;
 *   clear(): Promise<void>;
 * }
 */

// ========== INICIALIZAÇÃO ==========
// Carrega estado ao iniciar a plataforma
const estadoInicial = carregarEstado();
console.log('✅ Storage inicializado. Versão:', estadoInicial.versao);
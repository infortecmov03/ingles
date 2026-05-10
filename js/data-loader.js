/**
 * ============================================
 * DATA-LOADER.JS
 * Carregamento dinâmico de JSONs do currículo
 * ============================================
 * 
 * Responsabilidades:
 * - Carregar lista de níveis (levels.json)
 * - Carregar metadados de um nível (meta.json)
 * - Carregar um tema específico (tema-XX.json)
 * - Cache em memória para evitar múltiplos fetchs
 * - Preparado para cache offline (Service Worker)
 */

// ========== CACHE EM MEMÓRIA ==========
const cacheMemoria = {
    niveis: null,           // Cache de levels.json
    metas: {},              // Cache de meta.json por nível
    temas: {}               // Cache de tema-XX.json
};

// ========== CARREGAR LISTA DE NÍVEIS ==========
/**
 * Carrega a lista completa de níveis disponíveis
 * @returns {Promise<Object>} Dados de levels.json
 */
async function carregarNiveis() {
    // Verifica cache
    if (cacheMemoria.niveis) {
        return cacheMemoria.niveis;
    }
    
    try {
        const resposta = await fetch('data/levels.json');
        
        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }
        
        const dados = await resposta.json();
        cacheMemoria.niveis = dados;
        
        console.log('✅ Níveis carregados:', dados.niveis.length, 'níveis');
        return dados;
        
    } catch (erro) {
        console.error('❌ Erro ao carregar níveis:', erro);
        throw erro;
    }
}

// ========== CARREGAR METADADOS DE UM NÍVEL ==========
/**
 * Carrega os metadados de um nível específico
 * @param {string} nivelId - ID do nível (ex: 'a1')
 * @returns {Promise<Object>} Dados de meta.json do nível
 */
async function carregarMetaNivel(nivelId) {
    // Verifica cache
    if (cacheMemoria.metas[nivelId]) {
        return cacheMemoria.metas[nivelId];
    }
    
    try {
        const resposta = await fetch(`data/levels/${nivelId}/meta.json`);
        
        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }
        
        const dados = await resposta.json();
        cacheMemoria.metas[nivelId] = dados;
        
        console.log(`✅ Meta do nível ${nivelId} carregada:`, dados.temas.length, 'temas');
        return dados;
        
    } catch (erro) {
        console.error(`❌ Erro ao carregar meta do nível ${nivelId}:`, erro);
        throw erro;
    }
}

// ========== CARREGAR UM TEMA ESPECÍFICO ==========
/**
 * Carrega os dados completos de um tema
 * @param {string} nivelId - ID do nível (ex: 'a1')
 * @param {string} temaId - ID do tema (ex: 'a1-01')
 * @returns {Promise<Object>} Dados completos do tema
 */
async function carregarTema(nivelId, temaId) {
    // Verifica cache
    const cacheKey = `${nivelId}/${temaId}`;
    if (cacheMemoria.temas[cacheKey]) {
        console.log(`📦 Tema ${temaId} carregado do cache`);
        return cacheMemoria.temas[cacheKey];
    }
    
    try {
        // Extrai o número do tema (ex: 'a1-01' → '01')
        const numeroTema = temaId.split('-').pop();
        const resposta = await fetch(`data/levels/${nivelId}/tema-${numeroTema}.json`);
        
        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }
        
        const dados = await resposta.json();
        cacheMemoria.temas[cacheKey] = dados;
        
        console.log(`✅ Tema ${temaId} carregado:`, dados.frases.length, 'frases');
        return dados;
        
    } catch (erro) {
        console.error(`❌ Erro ao carregar tema ${temaId}:`, erro);
        throw erro;
    }
}

// ========== CARREGAR PRÓXIMO TEMA ==========
/**
 * Descobre qual é o próximo tema a partir do atual
 * @param {string} nivelId - ID do nível atual
 * @param {string} temaId - ID do tema atual
 * @returns {Promise<Object|null>} Dados do próximo tema ou null
 */
async function carregarProximoTema(nivelId, temaId) {
    try {
        const meta = await carregarMetaNivel(nivelId);
        const numeroAtual = parseInt(temaId.split('-').pop());
        
        // Verifica se há próximo tema no mesmo nível
        if (numeroAtual < meta.temas.length) {
            const proximoNumero = String(numeroAtual + 1).padStart(2, '0');
            const proximoId = `${nivelId}-${proximoNumero}`;
            return await carregarTema(nivelId, proximoId);
        }
        
        // Se for o último tema, procura próximo nível
        const niveis = await carregarNiveis();
        const nivelAtual = niveis.niveis.find(n => n.id === nivelId);
        const indexAtual = niveis.niveis.indexOf(nivelAtual);
        
        if (indexAtual < niveis.niveis.length - 1) {
            const proximoNivel = niveis.niveis[indexAtual + 1];
            const primeiroTema = `${proximoNivel.id}-01`;
            return await carregarTema(proximoNivel.id, primeiroTema);
        }
        
        // Não há mais temas
        return null;
        
    } catch (erro) {
        console.error('Erro ao carregar próximo tema:', erro);
        return null;
    }
}

// ========== BUSCAR TEMA ANTERIOR ==========
/**
 * Descobre qual é o tema anterior ao atual
 * @param {string} nivelId - ID do nível atual
 * @param {string} temaId - ID do tema atual
 * @returns {Promise<Object|null>} Dados do tema anterior ou null
 */
async function carregarTemaAnterior(nivelId, temaId) {
    try {
        const numeroAtual = parseInt(temaId.split('-').pop());
        
        // Verifica se há tema anterior no mesmo nível
        if (numeroAtual > 1) {
            const anteriorNumero = String(numeroAtual - 1).padStart(2, '0');
            const anteriorId = `${nivelId}-${anteriorNumero}`;
            return await carregarTema(nivelId, anteriorId);
        }
        
        // Se for o primeiro tema, procura nível anterior
        const niveis = await carregarNiveis();
        const nivelAtual = niveis.niveis.find(n => n.id === nivelId);
        const indexAtual = niveis.niveis.indexOf(nivelAtual);
        
        if (indexAtual > 0) {
            const nivelAnterior = niveis.niveis[indexAtual - 1];
            const metaAnterior = await carregarMetaNivel(nivelAnterior.id);
            const ultimoNumero = String(metaAnterior.temas.length).padStart(2, '0');
            const ultimoTema = `${nivelAnterior.id}-${ultimoNumero}`;
            return await carregarTema(nivelAnterior.id, ultimoTema);
        }
        
        // Não há tema anterior
        return null;
        
    } catch (erro) {
        console.error('Erro ao carregar tema anterior:', erro);
        return null;
    }
}

// ========== LIMPAR CACHE ==========
/**
 * Limpa o cache de memória
 * Útil quando há atualizações de conteúdo
 */
function limparCache() {
    cacheMemoria.niveis = null;
    cacheMemoria.metas = {};
    cacheMemoria.temas = {};
    console.log('🧹 Cache de dados limpo');
}

// ========== PRÉ-CARREGAR NÍVEIS (para o index) ==========
/**
 * Inicializa o carregamento dos níveis ao abrir a plataforma
 * @returns {Promise<Object>} Dados dos níveis
 */
async function inicializarDados() {
    try {
        const niveis = await carregarNiveis();
        console.log('🚀 Dados iniciais carregados com sucesso');
        return niveis;
    } catch (erro) {
        console.error('❌ Falha ao inicializar dados:', erro);
        throw erro;
    }
}
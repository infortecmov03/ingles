/**
 * ============================================
 * APP.JS
 * Inicializador principal + Router
 * ============================================
 * 
 * Responsabilidades:
 * - Inicializar todos os módulos
 * - Gerir navegação entre páginas
 * - Carregar tema atual
 * - Coordenar renderização
 */

// ========== ESTADO GLOBAL DA APLICAÇÃO ==========
let appState = {
    inicializado: false,
    paginaAtual: 'index',    // 'index' | 'lesson'
    nivelAtual: null,
    temaAtual: null
};

// ========== INICIALIZAR APLICAÇÃO ==========
/**
 * Função principal de inicialização
 * Chamada quando o DOM está pronto
 */
async function inicializarApp() {
    if (appState.inicializado) return;
    
    console.log('🚀 Inicializando CodWorks English...');
    
    try {
        // 1. Inicializar vozes (áudio)
        await inicializarVozes();
        console.log('✅ Vozes carregadas');
        
        // 2. Carregar estado do aluno
        const estado = carregarEstado();
        atualizarStreak();
        console.log('✅ Estado carregado');
        
        // 3. Verificar rota atual
        const rota = parseRota();
        
        // 4. Renderizar página correta
        if (rota.pagina === 'lesson' && rota.nivel && rota.tema) {
            await carregarPaginaLicao(rota.nivel, rota.tema);
        } else {
            await carregarPaginaIndex();
        }
        
        // 5. Inicializar navegação
        inicializarNavegacao();
        
        // 6. Atualizar barra de progresso
        atualizarBarraProgresso();
        
        appState.inicializado = true;
        console.log('✅ Aplicação inicializada com sucesso');
        
    } catch (erro) {
        console.error('❌ Erro ao inicializar aplicação:', erro);
        mostrarErroFatal('Não foi possível carregar a plataforma. Verifica a tua conexão e tenta novamente.');
    }
}

// ========== PARSE DE ROTA ==========
/**
 * Interpreta a URL atual para determinar a página
 * Formatos: 
 *   index.html
 *   index.html#/a1/a1-02
 *   lesson.html#/a1/a1-02
 */
function parseRota() {
    const hash = window.location.hash;
    
    if (hash.startsWith('#/')) {
        const partes = hash.replace('#/', '').split('/');
        
        if (partes.length >= 2) {
            return {
                pagina: 'lesson',
                nivel: partes[0],
                tema: partes[1]
            };
        }
    }
    
    return { pagina: 'index' };
}

// ========== CARREGAR PÁGINA INDEX (WELCOME DRINK) ==========
async function carregarPaginaIndex() {
    appState.paginaAtual = 'index';
    
    const main = document.getElementById('main-content');
    if (!main) return;
    
    try {
        const data = await carregarNiveis();
        const estado = carregarEstado();
        
        let html = `
            <!-- Cabeçalho -->
            <header class="header">
                <h1 class="header-logo">Cod<span>Works</span> English</h1>
                <p class="header-subtitulo">Do zero ao inglês · Para moçambicanos 🇲🇿</p>
            </header>
            
            <!-- Humor -->
            <div class="secao text-center">
                <p class="secao-descricao">Como te sentes hoje?</p>
                <div class="humor-selector flex-center gap-md">
                    <button class="humor-btn ${estado.preferencias.humor === '😊' ? 'selecionado' : ''}" 
                            onclick="selecionarHumor(this, '😊')">😊</button>
                    <button class="humor-btn ${estado.preferencias.humor === '😐' ? 'selecionado' : ''}" 
                            onclick="selecionarHumor(this, '😐')">😐</button>
                    <button class="humor-btn ${estado.preferencias.humor === '😰' ? 'selecionado' : ''}" 
                            onclick="selecionarHumor(this, '😰')">😰</button>
                </div>
            </div>
            
            <!-- Barra de Progresso -->
            <div class="progresso">
                <div class="progresso-nivel">${(estado.progresso.nivelAtual || 'pre-a1').toUpperCase()}</div>
                <div class="progresso-track">
                    <div class="progresso-fill" style="width:${calcularProgressoTotal()}%"></div>
                </div>
                <div class="progresso-pct">${calcularProgressoTotal()}%</div>
            </div>
            <p class="secao-descricao" id="progresso-stats" style="font-size:11px;margin-top:-8px;padding-left:8px;">
                🔥 ${estado.estatisticas.streakAtual} dias · ⏱️ ${estado.estatisticas.tempoTotalEstudo} min · ✅ ${estado.estatisticas.precisaoMedia}% precisão
            </p>
            
            <!-- Continua onde parou -->
            <div class="secao">
                <h2 class="secao-titulo">📌 Continuar</h2>
                <div class="card card-clickable" onclick="navegarParaTema('${estado.progresso.nivelAtual || 'pre-a1'}', '${estado.progresso.temaAtual || 'pre-a1-01'}')">
                    <div style="display:flex;align-items:center;gap:12px;">
                        <span style="font-size:32px;">${data.niveis.find(n => n.id === estado.progresso.nivelAtual)?.icone || '📚'}</span>
                        <div>
                            <strong>${CONFIG.NIVEIS_NOME[estado.progresso.nivelAtual] || 'Começar'}</strong>
                            <p style="font-size:12px;color:#64748b;">Tema ${estado.progresso.temaAtual ? estado.progresso.temaAtual.split('-').pop() : '1'} · Continuar de onde paraste</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Todos os níveis -->
            <div class="secao">
                <h2 class="secao-titulo">🗺️ Currículo Completo</h2>
                <div class="grade-niveis">
        `;
        
        data.niveis.forEach(nivel => {
            const percentual = estado.progresso.niveis[nivel.id] || 0;
            const concluido = percentual >= 100;
            const atual = estado.progresso.nivelAtual === nivel.id;
            
            html += `
                <div class="card card-nivel card-clickable ${atual ? 'atual' : ''}" 
                     onclick="navegarParaTema('${nivel.id}', '${nivel.id}-01')"
                     style="${concluido ? 'opacity:0.7;' : ''}">
                    <div class="card-nivel-icone" style="background:${nivel.cor}">
                        ${nivel.icone}
                    </div>
                    <div class="card-nivel-info">
                        <div class="card-nivel-nome">${nivel.nome}</div>
                        <div class="card-nivel-desc">${nivel.descricao}</div>
                        <div class="card-nivel-meta">${nivel.totalTemas} temas · ${percentual}% concluído</div>
                    </div>
                    <div class="card-nivel-seta">
                        ${concluido ? '✅' : atual ? '●' : '▸'}
                    </div>
                </div>
            `;
        });
        
        html += `
                </div>
            </div>
            
            <!-- Footer -->
            <footer class="footer">
                <div class="marca">Cod<span>Works</span> English</div>
                <p>Do zero ao inglês · Feito em Moçambique 🇲🇿</p>
                <div class="footer-links">
                    <a href="#">Sobre</a>
                    <a href="#">Currículo</a>
                    <a href="#">Ajuda</a>
                </div>
                <div class="footer-copy">© 2026 CodWorks English</div>
            </footer>
        `;
        
        main.innerHTML = html;
        
    } catch (erro) {
        main.innerHTML = `<div style="text-align:center;padding:40px;color:#ef4444;">
            <p>Erro ao carregar. Verifica a tua conexão.</p>
            <button class="btn btn-primario mt-lg" onclick="location.reload()">Tentar novamente</button>
        </div>`;
    }
}

// ========== CARREGAR PÁGINA DE LIÇÃO ==========
async function carregarPaginaLicao(nivelId, temaId) {
    appState.paginaAtual = 'lesson';
    appState.nivelAtual = nivelId;
    appState.temaAtual = temaId;
    
    const main = document.getElementById('main-content');
    if (!main) return;
    
    try {
        await carregarERenderizarTema(nivelId, temaId, main);
    } catch (erro) {
        main.innerHTML = `<div style="text-align:center;padding:40px;color:#ef4444;">
            <p>Erro ao carregar a lição.</p>
            <button class="btn btn-primario mt-lg" onclick="carregarPaginaIndex()">Voltar ao início</button>
        </div>`;
    }
}

// ========== CARREGAR E RENDERIZAR TEMA ==========
async function carregarERenderizarTema(nivelId, temaId, containerParam = null) {
    const container = containerParam || document.getElementById('main-content');
    if (!container) return;
    
    // Mostrar loading
    container.innerHTML = '<div style="text-align:center;padding:40px;"><p>A carregar lição...</p></div>';
    
    try {
        const tema = await carregarTema(nivelId, temaId);
        window.temaAtual = tema;
        
        // Atualiza estado
        atualizarEstado({
            progresso: {
                nivelAtual: nivelId,
                temaAtual: temaId
            }
        });
        
        menuState.nivelAtual = nivelId;
        menuState.temaAtual = temaId;
        
        // Renderiza cabeçalho
        const headerHtml = `
            <div class="topbar">
                <button class="btn-hamburguer" id="btn-hamburguer" aria-label="Menu">
                    <span class="linha"></span>
                    <span class="linha"></span>
                    <span class="linha"></span>
                </button>
                <span class="topbar-titulo">${tema.titulo}</span>
                <div></div>
            </div>
            <div class="container" id="conteudo-licao"></div>
        `;
        
        container.innerHTML = headerHtml;
        
        // Container do conteúdo
        const conteudo = document.getElementById('conteudo-licao');
        
        // 1. Cabeçalho do tema
        const headerSection = document.createElement('div');
        renderizarCabecalhoTema(tema, headerSection);
        conteudo.appendChild(headerSection);
        
        // 2. Vídeo (se disponível)
        const videoSection = document.createElement('div');
        videoSection.id = 'container-video';
        renderizarVideo(tema, videoSection);
        conteudo.appendChild(videoSection);
        
        // 3. Vocabulário
        if (tema.vocabulario && tema.vocabulario.length > 0) {
            const vocabSection = document.createElement('div');
            vocabSection.className = 'secao';
            vocabSection.innerHTML = '<h3 class="secao-titulo">📔 Vocabulário</h3>';
            const vocabContainer = document.createElement('div');
            renderizarVocabulario(tema, vocabContainer);
            vocabSection.appendChild(vocabContainer);
            conteudo.appendChild(vocabSection);
        }
        
        // 4. Frases clicáveis
        const frasesSection = document.createElement('div');
        frasesSection.className = 'secao';
        frasesSection.innerHTML = `
            <h3 class="secao-titulo">🔤 Frases da Lição 
                <span style="font-weight:400;font-size:13px;color:#94a3b8;">— clica para revelar</span>
            </h3>
        `;
        const frasesContainer = document.createElement('div');
        renderizarFrases(tema, frasesContainer);
        frasesSection.appendChild(frasesContainer);
        conteudo.appendChild(frasesSection);
        
        // 5. Exercícios
        if (tema.exercicios) {
            // Traduzir
            if (tema.exercicios.traduzir && tema.exercicios.traduzir.length > 0) {
                const tradSection = document.createElement('div');
                tradSection.className = 'secao';
                tradSection.id = 'container-traduzir';
                renderizarExercicioTraduzir(tema, tradSection);
                conteudo.appendChild(tradSection);
            }
            
            // Ditado
            if (tema.exercicios.ditado && tema.exercicios.ditado.length > 0) {
                const ditadoSection = document.createElement('div');
                ditadoSection.className = 'secao';
                ditadoSection.id = 'container-ditado';
                renderizarExercicioDitado(tema, ditadoSection);
                conteudo.appendChild(ditadoSection);
            }
            
            // Completar
            if (tema.exercicios.completar && tema.exercicios.completar.length > 0) {
                const completarSection = document.createElement('div');
                completarSection.className = 'secao';
                completarSection.id = 'container-completar';
                renderizarExercicioCompletar(tema, completarSection);
                conteudo.appendChild(completarSection);
            }
        }
        
        // 6. Tech Touch
        if (tema.techTouch && tema.techTouch.length > 0) {
            const techSection = document.createElement('div');
            renderizarTechTouch(tema, techSection);
            conteudo.appendChild(techSection);
        }
        
        // 7. Botão concluir
        const estado = carregarEstado();
        const jaConcluido = estado.progresso.temasConcluidos.includes(temaId);
        
        const btnSection = document.createElement('div');
        btnSection.className = 'secao text-center';
        btnSection.innerHTML = `
            <button class="btn btn-primario btn-bloco" 
                    onclick="concluirTemaAtual(); proximaLicao();"
                    ${jaConcluido ? 'disabled' : ''}>
                ${jaConcluido ? '✅ Já Concluído' : '✅ Marcar como Concluído e Avançar'}
            </button>
        `;
        conteudo.appendChild(btnSection);
        
        // 8. Navegação rodapé
        const navSection = document.createElement('div');
        navSection.className = 'nav-rodape';
        navSection.innerHTML = `
            <button class="btn btn-secundario" id="btn-anterior">← Anterior</button>
            <button class="btn btn-secundario" id="btn-proximo">Próximo →</button>
        `;
        conteudo.appendChild(navSection);
        
        // Atualiza barra
        atualizarBarraProgresso();
        
        // Reinicializa navegação
        inicializarNavegacao();
        
        // Atualiza hash
        window.location.hash = `#/${nivelId}/${temaId}`;
        
    } catch (erro) {
        container.innerHTML = `
            <div style="text-align:center;padding:40px;">
                <p style="color:#ef4444;">Erro ao carregar a lição: ${erro.message}</p>
                <button class="btn btn-primario mt-lg" onclick="carregarPaginaIndex()">Voltar ao início</button>
            </div>
        `;
    }
}

// ========== ERRO FATAL ==========
function mostrarErroFatal(mensagem) {
    const main = document.getElementById('main-content');
    if (main) {
        main.innerHTML = `
            <div style="text-align:center;padding:60px 20px;">
                <p style="font-size:48px;">😔</p>
                <h2 style="margin:16px 0;">Algo correu mal</h2>
                <p style="color:#64748b;">${mensagem}</p>
                <button class="btn btn-primario mt-lg" onclick="location.reload()">Tentar novamente</button>
            </div>
        `;
    }
}

// ========== INICIAR QUANDO DOM ESTIVER PRONTO ==========
document.addEventListener('DOMContentLoaded', () => {
    // Verifica se é a página index ou lesson
    const isIndexPage = !window.location.hash || 
                        !window.location.hash.startsWith('#/');
    
    inicializarApp();
});

// ========== LISTENER PARA MUDANÇAS DE HASH ==========
window.addEventListener('hashchange', () => {
    const rota = parseRota();
    
    if (rota.pagina === 'lesson' && rota.nivel && rota.tema) {
        carregarPaginaLicao(rota.nivel, rota.tema);
    } else {
        carregarPaginaIndex();
    }
});
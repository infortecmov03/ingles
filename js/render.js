/**
 * ============================================
 * RENDER.JS
 * Renderização dinâmica de frases e conteúdo
 * ============================================
 * 
 * Responsabilidades:
 * - Renderizar frases clicáveis
 * - Renderizar exercícios
 * - Renderizar vocabulário
 * - Renderizar Tech Touch
 */

// ========== RENDERIZAR FRASES ==========
/**
 * Renderiza a lista de frases clicáveis de um tema
 * @param {Object} tema - Dados do tema carregado
 * @param {HTMLElement} container - Elemento onde renderizar
 */
function renderizarFrases(tema, container) {
    if (!tema || !tema.frases || !container) {
        console.error('Dados inválidos para renderizar frases');
        return;
    }
    
    const estado = carregarEstado();
    const modo = estado.preferencias.modo || 'pt-en';
    
    let html = '';
    
    tema.frases.forEach((frase, index) => {
        const textoPrincipal = modo === 'pt-en' ? frase.pt : frase.en;
        const textoTraduzido = modo === 'pt-en' ? frase.en : frase.pt;
        const dica = modo === 'pt-en' ? 'Clica para ver a tradução' : 'Click to see translation';
        
        html += `
            <div class="frase-card" id="frase-${frase.id}" onclick="toggleFrase('frase-${frase.id}')">
                <div class="frase-pt">${textoPrincipal}</div>
                <div class="frase-dica">${dica}</div>
                <div class="frase-revelar">
                    <div class="frase-en">${textoTraduzido}</div>
                    <div class="frase-ipa">${frase.ipa || ''}</div>
                    <button class="btn btn-audio" onclick="event.stopPropagation(); falar('${frase.audioText || frase.en.replace(/'/g, "\\'")}')">
                        🔊 Ouvir
                    </button>
                    ${frase.exemplo ? `
                        <div class="frase-exemplo">
                            <strong>Ex:</strong> ${modo === 'pt-en' ? frase.exemplo.en : frase.exemplo.pt}
                        </div>
                    ` : ''}
                    ${frase.nota ? `
                        <div class="frase-nota">
                            💡 ${frase.nota}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// ========== RENDERIZAR VOCABULÁRIO ==========
/**
 * Renderiza a lista de vocabulário do tema
 * @param {Object} tema - Dados do tema
 * @param {HTMLElement} container - Elemento onde renderizar
 */
function renderizarVocabulario(tema, container) {
    if (!tema || !tema.vocabulario || !container) return;
    
    let html = '<div class="vocabulario-grid">';
    
    tema.vocabulario.forEach(palavra => {
        html += `
            <div class="vocabulario-item" onclick="falar('${palavra.en.replace(/'/g, "\\'")}')">
                <span class="vocabulario-en">${palavra.en}</span>
                <span class="vocabulario-pt">${palavra.pt}</span>
                <span class="vocabulario-tipo">${palavra.tipo}</span>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

// ========== RENDERIZAR EXERCÍCIO DE TRADUZIR ==========
/**
 * Renderiza o exercício de tradução
 * @param {Object} tema - Dados do tema
 * @param {HTMLElement} container - Elemento onde renderizar
 */
function renderizarExercicioTraduzir(tema, container) {
    if (!tema || !tema.exercicios || !tema.exercicios.traduzir || !container) return;
    
    const exercicios = tema.exercicios.traduzir;
    const atual = exercicios[Math.floor(Math.random() * exercicios.length)];
    
    // Guarda referência para correção
    window.exercicioAtual = atual;
    
    container.innerHTML = `
        <div class="exercicio-box">
            <div class="exercicio-titulo">✍️ Traduzir para Inglês</div>
            <p class="secao-descricao">Traduz a frase abaixo para inglês:</p>
            <div class="frase-destaque">${atual.pt}</div>
            <input 
                type="text" 
                class="input mt-md" 
                id="input-traduzir" 
                placeholder="Escreve a tradução aqui..."
                autocomplete="off"
                autocorrect="off"
            >
            <button class="btn btn-primario btn-bloco mt-md" onclick="corrigirTraducao()">
                Verificar Tradução
            </button>
            <div id="feedback-container"></div>
        </div>
    `;
}

// ========== RENDERIZAR EXERCÍCIO DE DITADO ==========
/**
 * Renderiza o exercício de ditado
 * @param {Object} tema - Dados do tema
 * @param {HTMLElement} container - Elemento onde renderizar
 */
function renderizarExercicioDitado(tema, container) {
    if (!tema || !tema.exercicios || !tema.exercicios.ditado || !container) return;
    
    const exercicios = tema.exercicios.ditado;
    const atual = exercicios[Math.floor(Math.random() * exercicios.length)];
    
    window.ditadoAtual = atual;
    
    container.innerHTML = `
        <div class="exercicio-box">
            <div class="exercicio-titulo">👂 Ditado (Ouve e Escreve)</div>
            <p class="secao-descricao">Ouve o áudio e escreve o que ouviste:</p>
            <button class="btn btn-audio btn-bloco" id="btn-ouvir-ditado" onclick="reproduzirDitado('${atual.audio || atual.en.replace(/'/g, "\\'")}')">
                🔊 Ouvir (2x)
            </button>
            <input 
                type="text" 
                class="input mt-md" 
                id="input-ditado" 
                placeholder="Escreve o que ouviste..."
                autocomplete="off"
                autocorrect="off"
            >
            <button class="btn btn-primario btn-bloco mt-md" onclick="corrigirDitado()">
                Verificar Ditado
            </button>
            <div id="feedback-container-ditado"></div>
        </div>
    `;
}

// ========== RENDERIZAR EXERCÍCIO DE COMPLETAR ==========
/**
 * Renderiza o exercício de completar lacunas
 * @param {Object} tema - Dados do tema
 * @param {HTMLElement} container - Elemento onde renderizar
 */
function renderizarExercicioCompletar(tema, container) {
    if (!tema || !tema.exercicios || !tema.exercicios.completar || !container) return;
    
    const exercicios = tema.exercicios.completar;
    const atual = exercicios[Math.floor(Math.random() * exercicios.length)];
    
    window.completarAtual = atual;
    
    let opcoesHtml = '';
    atual.opcoes.forEach(opcao => {
        opcoesHtml += `
            <button class="btn btn-secundario" onclick="selecionarOpcaoCompletar('${opcao}')">
                ${opcao}
            </button>
        `;
    });
    
    container.innerHTML = `
        <div class="exercicio-box">
            <div class="exercicio-titulo">📝 Completar a Frase</div>
            <p class="secao-descricao">Escolhe a palavra correta para completar:</p>
            <div class="frase-destaque">${atual.frase.replace('___', '<span class="lacuna">______</span>')}</div>
            <div class="flex-row gap-md mt-md" id="opcoes-completar">
                ${opcoesHtml}
            </div>
            <div id="feedback-container-completar"></div>
        </div>
    `;
}

// ========== RENDERIZAR TECH TOUCH ==========
/**
 * Renderiza a seção Tech Touch
 * @param {Object} tema - Dados do tema
 * @param {HTMLElement} container - Elemento onde renderizar
 */
function renderizarTechTouch(tema, container) {
    if (!tema || !tema.techTouch || !container) return;
    
    let html = '<div class="secao"><h3 class="secao-titulo">💻 Tech Touch</h3>';
    
    tema.techTouch.forEach(item => {
        html += `
            <div class="frase-card" id="tt-${item.id}" onclick="toggleFrase('tt-${item.id}')">
                <div class="frase-pt">${item.pt}</div>
                <div class="frase-dica">Vocabulário de programação</div>
                <div class="frase-revelar">
                    <div class="frase-en">${item.en}</div>
                    <div class="frase-ipa">${item.ipa || ''}</div>
                    <button class="btn btn-audio" onclick="event.stopPropagation(); falar('${item.audioText || item.en.replace(/'/g, "\\'")}')">
                        🔊 Ouvir
                    </button>
                    ${item.exemplo ? `
                        <div class="frase-exemplo">
                            <strong>Ex:</strong> ${item.exemplo.en}
                        </div>
                    ` : ''}
                    ${item.nota ? `
                        <div class="frase-nota">💡 ${item.nota}</div>
                    ` : ''}
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

// ========== RENDERIZAR VÍDEO YOUTUBE ==========
/**
 * Renderiza o player de YouTube (se disponível)
 * @param {Object} tema - Dados do tema
 * @param {HTMLElement} container - Elemento onde renderizar
 */
function renderizarVideo(tema, container) {
    if (!tema || !tema.video || !tema.video.youtubeId || !container) {
        container.style.display = 'none';
        return;
    }
    
    container.style.display = 'block';
    container.innerHTML = `
        <div class="secao">
            <h3 class="secao-titulo">📺 Vídeo da Lição</h3>
            <div class="video-wrapper">
                <iframe 
                    width="100%" 
                    height="200" 
                    src="https://www.youtube.com/embed/${tema.video.youtubeId}" 
                    title="${tema.video.titulo || 'Vídeo da lição'}"
                    frameborder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowfullscreen
                    style="border-radius:12px;">
                </iframe>
            </div>
            ${tema.video.titulo ? `<p class="secao-descricao mt-sm">${tema.video.titulo} · ${tema.video.duracao || ''}</p>` : ''}
        </div>
    `;
}

// ========== RENDERIZAR CABEÇALHO DO TEMA ==========
/**
 * Renderiza o cabeçalho com informações do tema
 * @param {Object} tema - Dados do tema
 * @param {HTMLElement} container - Elemento onde renderizar
 */
function renderizarCabecalhoTema(tema, container) {
    if (!tema || !container) return;
    
    const nivelNome = CONFIG.NIVEIS_NOME[tema.nivel] || tema.nivel;
    const nivelCor = CONFIG.NIVEIS_COR[tema.nivel] || '#00a884';
    
    container.innerHTML = `
        <div class="card-licao mb-lg">
            <div class="card-licao-tema" style="color:${nivelCor}">${nivelNome} · Tema ${tema.ordem}</div>
            <div class="card-licao-titulo">${tema.titulo}</div>
            <div class="card-licao-desc">${tema.descricao}</div>
            <div class="card-licao-stats">
                <span>📝 ${tema.frases.length} frases</span>
                <span>⏱️ ~${tema.duracao} min</span>
                ${tema.video && tema.video.youtubeId ? '<span>📺 Vídeo</span>' : ''}
            </div>
        </div>
        ${tema.objetivo ? `
            <div class="objetivo-box mb-lg">
                <strong>🎯 Objetivo:</strong> ${tema.objetivo}
            </div>
        ` : ''}
    `;
}
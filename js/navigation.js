/**
 * ============================================
 * NAVIGATION.JS
 * Menu Hambúrguer + Navegação entre lições
 * ============================================
 * 
 * Responsabilidades:
 * - Abrir/fechar menu hambúrguer
 * - Listar níveis e temas no menu
 * - Navegar para próxima/anterior lição
 * - Botões de navegação no rodapé
 */

// ========== ESTADO DO MENU ==========
let menuState = {
    aberto: false,
    nivelAtual: null,
    temaAtual: null
};

// ========== ABRIR MENU ==========
function abrirMenu() {
    menuState.aberto = true;
    
    const menu = document.getElementById('menu-painel');
    const overlay = document.getElementById('menu-overlay');
    const btnHamburguer = document.getElementById('btn-hamburguer');
    
    menu.classList.add('aberto');
    overlay.classList.add('visivel');
    btnHamburguer.classList.add('ativo');
    
    // Bloqueia scroll do body
    document.body.style.overflow = 'hidden';
    
    // Carrega menu se ainda não foi carregado
    if (!menuState.carregado) {
        renderizarMenuNiveis();
        menuState.carregado = true;
    }
}

// ========== FECHAR MENU ==========
function fecharMenu() {
    menuState.aberto = false;
    
    const menu = document.getElementById('menu-painel');
    const overlay = document.getElementById('menu-overlay');
    const btnHamburguer = document.getElementById('btn-hamburguer');
    
    menu.classList.remove('aberto');
    overlay.classList.remove('visivel');
    btnHamburguer.classList.remove('ativo');
    
    // Liberta scroll
    document.body.style.overflow = '';
}

// ========== RENDERIZAR MENU DE NÍVEIS ==========
async function renderizarMenuNiveis() {
    const container = document.getElementById('menu-conteudo');
    container.innerHTML = '<p style="padding:16px;color:#64748b;text-align:center;">A carregar...</p>';
    
    try {
        const data = await carregarNiveis();
        const estado = carregarEstado();
        
        let html = '';
        
        data.niveis.forEach(nivel => {
            const percentual = estado.progresso.niveis[nivel.id] || 0;
            const concluido = percentual >= 100;
            const atual = estado.progresso.nivelAtual === nivel.id;
            
            html += `
                <div class="menu-nivel">
                    <div class="menu-nivel-header" onclick="toggleMenuNivel('${nivel.id}')">
                        <div class="menu-nivel-info">
                            <span class="menu-nivel-cor" style="background:${nivel.cor}"></span>
                            <div>
                                <strong>${nivel.icone} ${nivel.nome}</strong>
                                <span class="menu-nivel-stats">${nivel.totalTemas} temas · ${percentual}%</span>
                            </div>
                        </div>
                        <span class="menu-nivel-seta ${atual ? 'aberto' : ''}" id="seta-${nivel.id}">
                            ${concluido ? '✅' : '▸'}
                        </span>
                    </div>
                    <div class="menu-temas" id="menu-temas-${nivel.id}" style="display:${atual ? 'block' : 'none'};">
                        <p style="padding:12px 16px;color:#64748b;font-size:12px;">A carregar temas...</p>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
        
        // Se houver nível atual, expande-o
        if (estado.progresso.nivelAtual) {
            carregarTemasMenu(estado.progresso.nivelAtual);
        }
        
    } catch (erro) {
        container.innerHTML = '<p style="padding:16px;color:#ef4444;text-align:center;">Erro ao carregar níveis. Tenta novamente.</p>';
    }
}

// ========== EXPANDIR NÍVEL NO MENU ==========
async function toggleMenuNivel(nivelId) {
    const container = document.getElementById(`menu-temas-${nivelId}`);
    const seta = document.getElementById(`seta-${nivelId}`);
    
    if (container.style.display === 'block') {
        container.style.display = 'none';
        if (seta) seta.classList.remove('aberto');
        return;
    }
    
    // Fecha outros
    document.querySelectorAll('.menu-temas').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.menu-nivel-seta').forEach(el => el.classList.remove('aberto'));
    
    container.style.display = 'block';
    if (seta) seta.classList.add('aberto');
    
    // Carrega temas do nível
    await carregarTemasMenu(nivelId);
}

// ========== CARREGAR TEMAS DO MENU ==========
async function carregarTemasMenu(nivelId) {
    const container = document.getElementById(`menu-temas-${nivelId}`);
    if (!container) return;
    
    try {
        const meta = await carregarMetaNivel(nivelId);
        const estado = carregarEstado();
        
        let html = '';
        meta.temas.forEach(tema => {
            const concluido = estado.progresso.temasConcluidos.includes(tema.id);
            const atual = estado.progresso.temaAtual === tema.id;
            
            html += `
                <div class="menu-tema ${concluido ? 'concluido' : ''} ${atual ? 'atual' : ''}" 
                     onclick="navegarParaTema('${nivelId}', '${tema.id}')">
                    <span>${tema.titulo}</span>
                    <span class="menu-tema-duracao">${tema.duracao} min</span>
                    ${concluido ? '<span style="color:#22c55e;">✓</span>' : ''}
                    ${atual ? '<span style="color:' + (CONFIG.NIVEIS_COR[nivelId] || '#00a884') + ';">●</span>' : ''}
                </div>
            `;
        });
        
        container.innerHTML = html;
        
    } catch (erro) {
        container.innerHTML = '<p style="padding:12px 16px;color:#ef4444;">Erro ao carregar temas.</p>';
    }
}

// ========== NAVEGAR PARA TEMA ==========
async function navegarParaTema(nivelId, temaId) {
    fecharMenu();
    
    // Atualiza estado
    atualizarEstado({
        progresso: {
            nivelAtual: nivelId,
            temaAtual: temaId
        }
    });
    
    // Atualiza menu state
    menuState.nivelAtual = nivelId;
    menuState.temaAtual = temaId;
    
    // Carrega e renderiza tema
    await carregarERenderizarTema(nivelId, temaId);
    
    // Scroll para topo
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ========== PRÓXIMA LIÇÃO ==========
async function proximaLicao() {
    const estado = carregarEstado();
    const { nivelAtual, temaAtual } = estado.progresso;
    
    if (!nivelAtual || !temaAtual) return;
    
    try {
        const meta = await carregarMetaNivel(nivelAtual);
        const numeroAtual = parseInt(temaAtual.split('-').pop());
        
        if (numeroAtual < meta.temas.length) {
            // Próximo tema no mesmo nível
            const proximoNumero = String(numeroAtual + 1).padStart(2, '0');
            const proximoId = `${nivelAtual}-${proximoNumero}`;
            await navegarParaTema(nivelAtual, proximoId);
        } else {
            // Próximo nível
            const niveis = await carregarNiveis();
            const nivelAtualObj = niveis.niveis.find(n => n.id === nivelAtual);
            const indexAtual = niveis.niveis.indexOf(nivelAtualObj);
            
            if (indexAtual < niveis.niveis.length - 1) {
                const proximoNivel = niveis.niveis[indexAtual + 1];
                await navegarParaTema(proximoNivel.id, `${proximoNivel.id}-01`);
            } else {
                mostrarToast('🎉 Completaste todos os níveis! Parabéns!', 'sucesso');
            }
        }
    } catch (erro) {
        console.error('Erro ao navegar para próxima lição:', erro);
        mostrarToast('Erro ao carregar próxima lição', 'erro');
    }
}

// ========== LIÇÃO ANTERIOR ==========
async function licaoAnterior() {
    const estado = carregarEstado();
    const { nivelAtual, temaAtual } = estado.progresso;
    
    if (!nivelAtual || !temaAtual) return;
    
    try {
        const numeroAtual = parseInt(temaAtual.split('-').pop());
        
        if (numeroAtual > 1) {
            // Tema anterior no mesmo nível
            const anteriorNumero = String(numeroAtual - 1).padStart(2, '0');
            const anteriorId = `${nivelAtual}-${anteriorNumero}`;
            await navegarParaTema(nivelAtual, anteriorId);
        } else {
            // Nível anterior
            const niveis = await carregarNiveis();
            const nivelAtualObj = niveis.niveis.find(n => n.id === nivelAtual);
            const indexAtual = niveis.niveis.indexOf(nivelAtualObj);
            
            if (indexAtual > 0) {
                const nivelAnterior = niveis.niveis[indexAtual - 1];
                const metaAnterior = await carregarMetaNivel(nivelAnterior.id);
                const ultimoNumero = String(metaAnterior.temas.length).padStart(2, '0');
                await navegarParaTema(nivelAnterior.id, `${nivelAnterior.id}-${ultimoNumero}`);
            }
        }
    } catch (erro) {
        console.error('Erro ao navegar para lição anterior:', erro);
        mostrarToast('Erro ao carregar lição anterior', 'erro');
    }
}

// ========== INICIALIZAR NAVEGAÇÃO ==========
function inicializarNavegacao() {
    // Botão hambúrguer
    const btnHamburguer = document.getElementById('btn-hamburguer');
    if (btnHamburguer) {
        btnHamburguer.addEventListener('click', () => {
            if (menuState.aberto) {
                fecharMenu();
            } else {
                abrirMenu();
            }
        });
    }
    
    // Overlay
    const overlay = document.getElementById('menu-overlay');
    if (overlay) {
        overlay.addEventListener('click', fecharMenu);
    }
    
    // Botão fechar
    const btnFechar = document.getElementById('btn-fechar-menu');
    if (btnFechar) {
        btnFechar.addEventListener('click', fecharMenu);
    }
    
    // Navegação rodapé
    const btnProximo = document.getElementById('btn-proximo');
    const btnAnterior = document.getElementById('btn-anterior');
    
    if (btnProximo) btnProximo.addEventListener('click', proximaLicao);
    if (btnAnterior) btnAnterior.addEventListener('click', licaoAnterior);
    
    // Tecla ESC
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menuState.aberto) {
            fecharMenu();
        }
    });
}
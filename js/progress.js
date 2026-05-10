/**
 * ============================================
 * PROGRESS.JS
 * Tracking e exibição de progresso
 * ============================================
 * 
 * Responsabilidades:
 * - Atualizar barra de progresso
 * - Calcular percentuais
 * - Exibir estatísticas
 * - Marcar temas concluídos
 */

// ========== ATUALIZAR BARRA DE PROGRESSO ==========
/**
 * Atualiza a barra de progresso na interface
 */
function atualizarBarraProgresso() {
    const estado = carregarEstado();
    const { nivelAtual, niveis } = estado.progresso;
    const percentual = niveis[nivelAtual] || 0;
    
    // Barra de progresso
    const fill = document.querySelector('.progresso-fill');
    const pct = document.querySelector('.progresso-pct');
    const label = document.querySelector('.progresso-nivel');
    
    if (fill) fill.style.width = percentual + '%';
    if (pct) pct.textContent = percentual + '%';
    
    // Nome do nível
    if (label) {
        const nomeNivel = CONFIG.NIVEIS_NOME[nivelAtual] || nivelAtual;
        label.textContent = nivelAtual.toUpperCase();
    }
    
    // Estatísticas adicionais
    const statsContainer = document.getElementById('progresso-stats');
    if (statsContainer) {
        statsContainer.innerHTML = `
            🔥 ${estado.estatisticas.streakAtual || 0} dias seguidos · 
            ⏱️ ${estado.estatisticas.tempoTotalEstudo || 0} min esta semana · 
            ✅ ${estado.estatisticas.precisaoMedia || 0}% precisão
        `;
    }
}

// ========== MARCAR TEMA COMO CONCLUÍDO ==========
/**
 * Marca o tema atual como concluído e atualiza UI
 */
function concluirTemaAtual() {
    const estado = carregarEstado();
    const { nivelAtual, temaAtual } = estado.progresso;
    
    // Verifica se já foi concluído
    if (estado.progresso.temasConcluidos.includes(temaAtual)) {
        mostrarToast('Este tema já foi concluído!', 'info');
        return;
    }
    
    // Atualiza estado
    const novoEstado = concluirTema(temaAtual, nivelAtual);
    
    // Atualiza UI
    atualizarBarraProgresso();
    
    // Feedback
    const percentualNivel = novoEstado.progresso.niveis[nivelAtual];
    const totalTemas = obterTotalTemasNivel(nivelAtual);
    const concluidos = novoEstado.progresso.temasConcluidos.filter(id => id.startsWith(nivelAtual)).length;
    
    mostrarToast(
        `Tema concluído! (${concluidos}/${totalTemas} temas deste nível)`, 
        'sucesso'
    );
    
    // Confete se completou o nível
    if (percentualNivel >= 100) {
        setTimeout(() => {
            animarConfete();
            mostrarToast('🎉 Nível completo! Parabéns!', 'sucesso');
        }, 500);
    }
}

// ========== CALCULAR PROGRESSO TOTAL ==========
/**
 * Calcula o progresso total em todos os níveis
 * @returns {number} Percentual total (0-100)
 */
function calcularProgressoTotal() {
    const estado = carregarEstado();
    const totalTemas = 106; // Total de temas no currículo
    const concluidos = estado.progresso.temasConcluidos.length;
    
    return Math.round((concluidos / totalTemas) * 100);
}

// ========== EXIBIR ESTATÍSTICAS ==========
/**
 * Renderiza painel de estatísticas
 * @param {HTMLElement} container - Onde renderizar
 */
function renderizarEstatisticas(container) {
    if (!container) return;
    
    const estado = carregarEstado();
    const progressoTotal = calcularProgressoTotal();
    
    container.innerHTML = `
        <div class="estatisticas-grid">
            <div class="stat-card">
                <div class="stat-valor">${progressoTotal}%</div>
                <div class="stat-label">Progresso Total</div>
            </div>
            <div class="stat-card">
                <div class="stat-valor">🔥 ${estado.estatisticas.streakAtual}</div>
                <div class="stat-label">Streak Atual</div>
            </div>
            <div class="stat-card">
                <div class="stat-valor">${estado.estatisticas.tempoTotalEstudo}</div>
                <div class="stat-label">Minutos Estudados</div>
            </div>
            <div class="stat-card">
                <div class="stat-valor">${estado.estatisticas.precisaoMedia}%</div>
                <div class="stat-label">Precisão</div>
            </div>
        </div>
    `;
}
/**
 * ============================================
 * UI.JS
 * Toggles, modais, animações, feedback visual
 * ============================================
 * 
 * Responsabilidades:
 * - Toggle PT ↔ EN
 * - Mostrar/esconder elementos
 * - Feedback visual de exercícios
 * - Animações de confete
 * - Seletor de humor
 */

// ========== TOGGLE PT ↔ EN ==========
/**
 * Alterna o modo de exibição entre PT→EN e EN→PT
 */
function toggleModo() {
    const estado = carregarEstado();
    const novoModo = estado.preferencias.modo === 'pt-en' ? 'en-pt' : 'pt-en';
    
    // Atualiza estado
    atualizarEstado({
        preferencias: { modo: novoModo }
    });
    
    // Atualiza UI
    const btnPT = document.getElementById('btn-modo-pt');
    const btnEN = document.getElementById('btn-modo-en');
    
    if (novoModo === 'pt-en') {
        btnPT.classList.add('ativo');
        btnEN.classList.remove('ativo');
    } else {
        btnEN.classList.add('ativo');
        btnPT.classList.remove('ativo');
    }
    
    // Recarrega frases na nova ordem
    if (window.temaAtual) {
        renderizarFrases(window.temaAtual);
    }
}

// ========== TOGGLE FRASE (CLICK-TO-REVEAL) ==========
/**
 * Mostra/esconde a tradução de uma frase
 * @param {string} id - ID do elemento da frase
 */
function toggleFrase(id) {
    const elemento = document.getElementById(id);
    
    if (!elemento) return;
    
    elemento.classList.toggle('ativa');
    
    // Scroll suave para revelar conteúdo
    if (elemento.classList.contains('ativa')) {
        const revelar = elemento.querySelector('.frase-revelar');
        if (revelar) {
            setTimeout(() => {
                revelar.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 100);
        }
    }
}

// ========== SELETOR DE HUMOR ==========
/**
 * Atualiza o humor do aluno no estado
 * @param {HTMLElement} botao - Botão clicado
 * @param {string} emocao - Emoji da emoção
 */
function selecionarHumor(botao, emocao) {
    // Remove seleção anterior
    document.querySelectorAll('.humor-btn').forEach(btn => {
        btn.classList.remove('selecionado');
    });
    
    // Seleciona o atual
    botao.classList.add('selecionado');
    
    // Guarda no estado
    atualizarEstado({
        preferencias: { humor: emocao }
    });
    
    // Mensagem adaptada
    const mensagens = {
        '😊': 'Que bom! Vamos aprender com energia hoje. 🚀',
        '😐': 'Um dia de cada vez. Vamos no teu ritmo. 🐢',
        '😰': 'Sem stress. Aqui ninguém te julga. Respira e vamos. 🌿'
    };
    
    console.log('Humor:', emocao, '-', mensagens[emocao]);
}

// ========== FEEDBACK VISUAL ==========
/**
 * Mostra feedback de exercício (correto/incorreto)
 * @param {boolean} correto - Se o aluno acertou
 * @param {string} mensagem - Texto do feedback
 * @param {string} correcao - (Opcional) Correção detalhada
 */
function mostrarFeedback(correto, mensagem, correcao = '') {
    const container = document.getElementById('feedback-container');
    
    if (!container) return;
    
    container.innerHTML = `
        <div class="exercicio-feedback ${correto ? 'correto' : 'incorreto'}">
            <p>${correto ? '✅' : '❌'} ${mensagem}</p>
            ${correcao ? `<p class="mt-sm">${correcao}</p>` : ''}
        </div>
    `;
    
    // Scroll para o feedback
    container.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Confete se acertou
    if (correto) {
        animarConfete();
    }
}

// ========== ANIMAÇÃO DE CONFETES ==========
/**
 * Pequena animação de confetes para celebrar acertos
 */
function animarConfete() {
    const confetes = ['🎉', '✨', '🌟', '💚', '🎯'];
    
    confetes.forEach((emoji, index) => {
        setTimeout(() => {
            const confete = document.createElement('span');
            confete.textContent = emoji;
            confete.style.cssText = `
                position: fixed;
                font-size: 24px;
                z-index: 9999;
                pointer-events: none;
                animation: confete 1s ease-out forwards;
                left: ${20 + (index * 15)}%;
                top: 80%;
            `;
            document.body.appendChild(confete);
            
            // Remove após animação
            setTimeout(() => confete.remove(), 1000);
        }, index * 100);
    });
}

// ========== TOAST ==========
/**
 * Mostra uma mensagem temporária no ecrã
 * @param {string} mensagem - Texto a mostrar
 * @param {string} tipo - 'sucesso', 'erro', 'info'
 */
function mostrarToast(mensagem, tipo = 'info') {
    const cores = {
        sucesso: '#22c55e',
        erro: '#ef4444',
        info: '#0ea5e9'
    };
    
    const toast = document.createElement('div');
    toast.textContent = mensagem;
    toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        background: ${cores[tipo] || cores.info};
        color: #ffffff;
        padding: 12px 20px;
        border-radius: 10px;
        font-weight: 600;
        font-size: 14px;
        z-index: 10000;
        animation: fadeIn 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    
    document.body.appendChild(toast);
    
    // Remove após 3 segundos
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ========== CONFIRMAÇÃO ==========
/**
 * Exibe diálogo de confirmação personalizado
 * @param {string} titulo - Título da confirmação
 * @param {string} mensagem - Texto descritivo
 * @returns {Promise<boolean>} True se confirmado
 */
function confirmarAcao(titulo, mensagem) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'menu-overlay visivel';
        overlay.style.zIndex = '10001';
        
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #ffffff;
            padding: 24px;
            border-radius: 14px;
            z-index: 10002;
            text-align: center;
            box-shadow: 0 8px 32px rgba(0,0,0,0.12);
            width: 90%;
            max-width: 320px;
        `;
        
        modal.innerHTML = `
            <h3 style="margin-bottom:8px;">${titulo}</h3>
            <p style="color:#64748b;margin-bottom:16px;">${mensagem}</p>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-secundario btn-bloco" id="btn-cancelar">Cancelar</button>
                <button class="btn btn-primario btn-bloco" id="btn-confirmar">Confirmar</button>
            </div>
        `;
        
        document.body.appendChild(overlay);
        document.body.appendChild(modal);
        
        document.getElementById('btn-confirmar').onclick = () => {
            overlay.remove();
            modal.remove();
            resolve(true);
        };
        
        document.getElementById('btn-cancelar').onclick = () => {
            overlay.remove();
            modal.remove();
            resolve(false);
        };
        
        overlay.onclick = () => {
            overlay.remove();
            modal.remove();
            resolve(false);
        };
    });
}
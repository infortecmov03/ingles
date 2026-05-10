/**
 * ============================================
 * AUDIO.JS
 * Web Speech API - Áudio em inglês americano
 * ============================================
 * 
 * Responsabilidades:
 * - Falar texto em inglês (US)
 * - Controlar velocidade, tom, volume
 * - Gerir fila de áudio
 * - Fallback quando API não suportada
 */

// ========== ESTADO DO ÁUDIO ==========
let audioState = {
    falando: false,
    vozesCarregadas: false,
    vozPadrao: null
};

// ========== INICIALIZAR VOZES ==========
/**
 * Carrega vozes disponíveis no dispositivo
 * Necessário porque mobile carrega vozes de forma assíncrona
 */
function inicializarVozes() {
    return new Promise((resolve) => {
        if ('speechSynthesis' in window) {
            const vozes = window.speechSynthesis.getVoices();
            
            if (vozes.length > 0) {
                audioState.vozesCarregadas = true;
                audioState.vozPadrao = vozes.find(v => v.lang === 'en-US') || vozes[0];
                resolve();
            } else {
                // Aguarda carregamento (importante em mobile)
                window.speechSynthesis.onvoiceschanged = () => {
                    const vozesAtualizadas = window.speechSynthesis.getVoices();
                    audioState.vozesCarregadas = true;
                    audioState.vozPadrao = vozesAtualizadas.find(v => v.lang === 'en-US') || vozesAtualizadas[0];
                    resolve();
                };
            }
        } else {
            console.warn('⚠️ Web Speech API não suportada neste navegador');
            resolve();
        }
    });
}

// ========== FALAR ==========
/**
 * Fala um texto em inglês americano
 * @param {string} texto - Texto para falar
 * @param {Object} opcoes - Opções de áudio (opcional)
 * @returns {Promise} Resolve quando terminar de falar
 */
function falar(texto, opcoes = {}) {
    return new Promise((resolve, reject) => {
        // Verifica suporte
        if (!('speechSynthesis' in window)) {
            console.warn('⚠️ Web Speech API não suportada');
            mostrarToast('Áudio não disponível neste navegador', 'erro');
            reject(new Error('API não suportada'));
            return;
        }
        
        // Cancela qualquer fala anterior
        window.speechSynthesis.cancel();
        
        // Configura utterance
        const utterance = new SpeechSynthesisUtterance(texto);
        utterance.lang = opcoes.lang || AUDIO_CONFIG.LANG;
        utterance.rate = opcoes.rate || carregarEstado().preferencias.audioVelocidade || AUDIO_CONFIG.RATE;
        utterance.pitch = opcoes.pitch || AUDIO_CONFIG.PITCH;
        utterance.volume = opcoes.volume || AUDIO_CONFIG.VOLUME;
        
        // Usa voz americana se disponível
        if (audioState.vozPadrao) {
            utterance.voice = audioState.vozPadrao;
        }
        
        // Eventos
        utterance.onstart = () => {
            audioState.falando = true;
        };
        
        utterance.onend = () => {
            audioState.falando = false;
            resolve();
        };
        
        utterance.onerror = (evento) => {
            audioState.falando = false;
            console.error('Erro no áudio:', evento);
            reject(evento);
        };
        
        // Fala
        window.speechSynthesis.speak(utterance);
    });
}

// ========== FALAR FRASE POR ID ==========
/**
 * Fala uma frase específica de um tema
 * @param {string} fraseId - ID da frase (ex: 'a1-01-001')
 */
async function falarFrase(fraseId) {
    // Procura a frase nos dados carregados
    const tema = window.temaAtual;
    if (!tema || !tema.frases) {
        mostrarToast('Frase não encontrada', 'erro');
        return;
    }
    
    const frase = tema.frases.find(f => f.id === fraseId);
    if (!frase) {
        mostrarToast('Frase não encontrada', 'erro');
        return;
    }
    
    try {
        await falar(frase.audioText || frase.en);
    } catch (erro) {
        // Erro já tratado na função falar()
    }
}

// ========== PARAR ÁUDIO ==========
/**
 * Interrompe qualquer áudio em reprodução
 */
function pararAudio() {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        audioState.falando = false;
    }
}

// ========== VERIFICAR SUPORTE ==========
/**
 * Verifica se o navegador suporta áudio
 * @returns {boolean}
 */
function temSuporteAudio() {
    return 'speechSynthesis' in window;
}

// ========== ALTERAR VELOCIDADE ==========
/**
 * Altera a velocidade do áudio e guarda preferência
 * @param {number} velocidade - Nova velocidade (0.5 a 1.5)
 */
function alterarVelocidadeAudio(velocidade) {
    const novaVelocidade = Math.max(0.5, Math.min(1.5, velocidade));
    
    atualizarEstado({
        preferencias: { audioVelocidade: novaVelocidade }
    });
    
    mostrarToast(`Velocidade: ${novaVelocidade}x`, 'info');
}

// ========== REPRODUZIR DITADO ==========
/**
 * Reproduz áudio para exercício de ditado
 * Repete até 2 vezes com pausa entre repetições
 * @param {string} texto - Texto para ditar
 */
async function reproduzirDitado(texto) {
    // Primeira reprodução (velocidade normal)
    await falar(texto, { rate: 0.85 });
    
    // Pausa
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Segunda reprodução (ligeiramente mais lento)
    await falar(texto, { rate: 0.75 });
}
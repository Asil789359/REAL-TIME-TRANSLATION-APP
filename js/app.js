// Real-Time Translation App - Main Application
// Integrates translator and speech modules

class TranslationApp {
    constructor() {
        // Initialize modules
        this.translator = new Translator();
        this.speech = new SpeechHandler();
        
        // App state
        this.currentMode = 'text'; // 'text' or 'speech'
        this.sourceLang = 'auto';
        this.targetLang = 'es';
        this.translationHistory = [];
        
        // DOM Elements
        this.elements = {
            // Mode tabs
            textTab: document.querySelector('[data-mode="text"]'),
            speechTab: document.querySelector('[data-mode="speech"]'),
            
            // Language selectors
            sourceLangSelect: document.getElementById('source-lang'),
            targetLangSelect: document.getElementById('target-lang'),
            swapBtn: document.getElementById('swap-langs'),
            
            // Text mode
            sourceText: document.getElementById('source-text'),
            translateBtn: document.getElementById('translate-btn'),
            translationOutput: document.getElementById('translation-output'),
            detectedLang: document.getElementById('detected-lang'),
            outputLang: document.getElementById('output-lang'),
            charCount: document.getElementById('char-count'),
            clearText: document.getElementById('clear-text'),
            copyBtn: document.getElementById('copy-btn'),
            speakOutputBtn: document.getElementById('speak-output-btn'),
            
            // Speech mode
            micBtn: document.getElementById('mic-btn'),
            statusText: document.getElementById('status-text'),
            recognizedText: document.getElementById('recognized-text'),
            speechTranslation: document.getElementById('speech-translation'),
            speakTranslationBtn: document.getElementById('speak-translation-btn'),
            
            // Sections
            textMode: document.getElementById('text-mode'),
            speechMode: document.getElementById('speech-mode'),
            historySection: document.getElementById('history-section'),
            historyList: document.getElementById('history-list'),
            clearHistory: document.getElementById('clear-history'),
            
            // Overlays
            loadingOverlay: document.getElementById('loading-overlay'),
            toast: document.getElementById('toast'),
            toastMessage: document.getElementById('toast-message')
        };
        
        // Initialize
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateOutputLangLabel();
        this.checkSpeechSupport();
    }

    bindEvents() {
        // Mode tabs
        this.elements.textTab?.addEventListener('click', () => this.setMode('text'));
        this.elements.speechTab?.addEventListener('click', () => this.setMode('speech'));
        
        // Language selectors
        this.elements.sourceLangSelect?.addEventListener('change', (e) => {
            this.sourceLang = e.target.value;
            if (this.sourceLang !== 'auto') {
                this.detectedLang.textContent = this.translator.getLanguageName(this.sourceLang);
            }
        });
        
        this.elements.targetLangSelect?.addEventListener('change', (e) => {
            this.targetLang = e.target.value;
            this.updateOutputLangLabel();
        });
        
        // Swap button
        this.elements.swapBtn?.addEventListener('click', () => this.swapLanguages());
        
        // Text mode events
        this.elements.sourceText?.addEventListener('input', (e) => {
            this.elements.charCount.textContent = e.target.value.length;
        });
        
        this.elements.translateBtn?.addEventListener('click', () => this.translateText());
        
        this.elements.clearText?.addEventListener('click', () => this.clearText());
        
        this.elements.copyBtn?.addEventListener('click', () => this.copyTranslation());
        
        this.elements.speakOutputBtn?.addEventListener('click', () => this.speakTranslation());
        
        // Speech mode events
        this.elements.micBtn?.addEventListener('click', () => this.toggleSpeechRecognition());
        
        this.elements.speakTranslationBtn?.addEventListener('click', () => this.speakSpeechTranslation());
        
        // History
        this.elements.clearHistory?.addEventListener('click', () => this.clearHistory());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+Enter to translate
            if (e.ctrlKey && e.key === 'Enter' && this.currentMode === 'text') {
                this.translateText();
            }
        });
    }

    // Mode switching
    setMode(mode) {
        this.currentMode = mode;
        
        // Update tab buttons
        this.elements.textTab?.classList.toggle('active', mode === 'text');
        this.elements.speechTab?.classList.toggle('active', mode === 'speech');
        
        // Show/hide content
        this.elements.textMode?.classList.toggle('hidden', mode !== 'text');
        this.elements.speechMode?.classList.toggle('hidden', mode !== 'speech');
        
        // Update language selector for speech mode
        if (mode === 'speech') {
            this.updateSpeechRecognitionLang();
        }
    }

    // Language functions
    swapLanguages() {
        if (this.sourceLang === 'auto') {
            this.showToast('Cannot swap when source is Auto Detect');
            return;
        }
        
        // Swap language codes
        const temp = this.sourceLang;
        this.sourceLang = this.targetLang;
        this.targetLang = temp;
        
        // Update select elements
        this.elements.sourceLangSelect.value = this.sourceLang;
        this.elements.targetLangSelect.value = this.targetLang;
        
        // Swap text content
        const sourceText = this.elements.sourceText.value;
        const translatedText = this.elements.translationOutput.textContent;
        
        if (translatedText && translatedText !== 'Translation will appear here...') {
            this.elements.sourceText.value = translatedText;
            this.elements.charCount.textContent = translatedText.length;
        }
        
        this.updateOutputLangLabel();
        this.updateDetectedLangLabel();
    }

    updateOutputLangLabel() {
        if (this.elements.outputLang) {
            this.elements.outputLang.textContent = this.translator.getLanguageName(this.targetLang);
        }
    }

    updateDetectedLangLabel() {
        if (this.elements.detectedLang) {
            if (this.sourceLang === 'auto') {
                this.elements.detectedLang.textContent = 'Auto Detect';
            } else {
                this.elements.detectedLang.textContent = this.translator.getLanguageName(this.sourceLang);
            }
        }
    }

    // Translation functions
    async translateText() {
        const text = this.elements.sourceText.value.trim();
        
        if (!text) {
            this.showToast('Please enter text to translate');
            return;
        }
        
        // Show loading
        this.showLoading(true);
        
        try {
            const result = await this.translator.translate(text, this.sourceLang, this.targetLang);
            
            // Display result
            this.elements.translationOutput.textContent = result.translatedText;
            this.elements.translationOutput.classList.remove('empty');
            
            // Update detected language if auto-detect
            if (this.sourceLang === 'auto' && result.detectedLanguage) {
                this.elements.detectedLang.textContent = this.translator.getLanguageName(result.detectedLanguage);
            }
            
            // Add to history
            this.addToHistory(text, result.translatedText, this.sourceLang, this.targetLang);
            
        } catch (error) {
            console.error('Translation error:', error);
            this.showToast(error.message || 'Translation failed. Please try again.');
            this.elements.translationOutput.textContent = 'Translation failed. Please try again.';
        } finally {
            this.showLoading(false);
        }
    }

    clearText() {
        this.elements.sourceText.value = '';
        this.elements.charCount.textContent = '0';
        this.elements.translationOutput.textContent = 'Translation will appear here...';
        this.elements.translationOutput.classList.add('empty');
    }

    copyTranslation() {
        const text = this.elements.translationOutput.textContent;
        
        if (!text || text === 'Translation will appear here...') {
            this.showToast('Nothing to copy');
            return;
        }
        
        navigator.clipboard.writeText(text).then(() => {
            this.showToast('Copied to clipboard!');
        }).catch(() => {
            this.showToast('Failed to copy');
        });
    }

    async speakTranslation() {
        const text = this.elements.translationOutput.textContent;
        
        if (!text || text === 'Translation will appear here...') {
            this.showToast('Nothing to speak');
            return;
        }
        
        try {
            await this.speech.speak(text, this.targetLang);
        } catch (error) {
            console.error('TTS error:', error);
            this.showToast('Failed to speak translation');
        }
    }

    // Speech recognition functions
    checkSpeechSupport() {
        if (!this.speech.isSupported()) {
            this.elements.micBtn.disabled = true;
            this.elements.statusText.textContent = 'Speech recognition not supported in this browser';
            this.showToast('Speech recognition not supported. Try Chrome or Edge.');
        }
    }

    updateSpeechRecognitionLang() {
        // Speech recognition language is handled internally based on source language
    }

    toggleSpeechRecognition() {
        if (!this.speech.isSupported()) {
            this.showToast('Speech recognition not supported');
            return;
        }
        
        if (this.speech.isListening) {
            this.stopSpeechRecognition();
        } else {
            this.startSpeechRecognition();
        }
    }

    startSpeechRecognition() {
        // Set up callbacks
        this.speech.onResult = (result) => this.handleSpeechResult(result);
        this.speech.onStart = () => this.handleSpeechStart();
        this.speech.onEnd = () => this.handleSpeechEnd();
        this.speech.onError = (error) => this.handleSpeechError(error);
        
        // Map language code to speech locale
        const speechLang = this.sourceLang === 'auto' 
            ? 'en-US' 
            : this.speech.mapToSpeechLang(this.sourceLang);
        
        // Start listening
        const started = this.speech.startListening(speechLang);
        
        if (!started) {
            this.showToast('Failed to start speech recognition');
        }
    }

    stopSpeechRecognition() {
        this.speech.stopListening();
    }

    handleSpeechStart() {
        this.elements.micBtn.classList.add('listening');
        this.elements.statusText.textContent = 'Listening... Speak now';
    }

    handleSpeechEnd() {
        this.elements.micBtn.classList.remove('listening');
        this.elements.statusText.textContent = 'Click to start speaking';
    }

    handleSpeechError(error) {
        console.error('Speech error:', error);
        this.elements.statusText.textContent = 'Error: ' + error;
        this.showToast('Speech recognition error: ' + error);
    }

    async handleSpeechResult(result) {
        // Update recognized text display
        const fullText = result.final || result.interim;
        this.elements.recognizedText.textContent = fullText || '-';
        
        // If we have final result, translate it
        if (result.isFinal && result.final.trim()) {
            this.showLoading(true);
            
            try {
                const translateResult = await this.translator.translate(
                    result.final.trim(),
                    this.sourceLang,
                    this.targetLang
                );
                
                // Display translation
                this.elements.speechTranslation.textContent = translateResult.translatedText;
                
                // Add to history
                this.addToHistory(
                    result.final.trim(),
                    translateResult.translatedText,
                    this.sourceLang,
                    this.targetLang
                );
                
            } catch (error) {
                console.error('Speech translation error:', error);
                this.elements.speechTranslation.textContent = 'Translation failed';
                this.showToast('Translation failed');
            } finally {
                this.showLoading(false);
            }
        }
    }

    async speakSpeechTranslation() {
        const text = this.elements.speechTranslation.textContent;
        
        if (!text || text === '-' || text === 'Translation failed') {
            this.showToast('No translation to speak');
            return;
        }
        
        try {
            await this.speech.speak(text, this.targetLang);
        } catch (error) {
            console.error('TTS error:', error);
            this.showToast('Failed to speak translation');
        }
    }

    // History functions
    addToHistory(original, translated, sourceLang, targetLang) {
        const item = {
            id: Date.now(),
            original,
            translated,
            sourceLang,
            targetLang,
            timestamp: new Date()
        };
        
        this.translationHistory.unshift(item);
        
        // Limit history to 20 items
        if (this.translationHistory.length > 20) {
            this.translationHistory.pop();
        }
        
        this.renderHistory();
    }

    renderHistory() {
        if (this.translationHistory.length === 0) {
            this.elements.historySection.classList.add('hidden');
            return;
        }
        
        this.elements.historySection.classList.remove('hidden');
        
        const html = this.translationHistory.map(item => `
            <div class="history-item" data-id="${item.id}">
                <div class="history-item-text">
                    <div class="original">${this.escapeHtml(item.original)}</div>
                    <div class="translated">${this.escapeHtml(item.translated)}</div>
                </div>
                <div class="history-item-lang">
                    ${this.translator.getLanguageName(item.sourceLang)} → ${this.translator.getLanguageName(item.targetLang)}
                </div>
            </div>
        `).join('');
        
        this.elements.historyList.innerHTML = html;
    }

    clearHistory() {
        this.translationHistory = [];
        this.elements.historySection.classList.add('hidden');
        this.showToast('History cleared');
    }

    // UI helper functions
    showLoading(show) {
        this.elements.loadingOverlay?.classList.toggle('hidden', !show);
    }

    showToast(message, duration = 3000) {
        this.elements.toastMessage.textContent = message;
        this.elements.toast.classList.remove('hidden');
        
        setTimeout(() => {
            this.elements.toast.classList.add('hidden');
        }, duration);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new TranslationApp();
});


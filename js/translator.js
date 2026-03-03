// Real-Time Translation App - Translator Module
// Handles translation API integration

class Translator {
    constructor() {
        // Available translation APIs
        this.apis = [
            {
                name: 'MyMemory',
                translate: this.translateWithMyMemory.bind(this)
            },
            {
                name: 'LibreTranslate',
                translate: this.translateWithLibreTranslate.bind(this)
            }
        ];
        
        this.currentApiIndex = 0;
        this.isTranslating = false;
    }

    // Get supported languages
    getSupportedLanguages() {
        return [
            { code: 'auto', name: 'Auto Detect', native: 'Auto Detect' },
            { code: 'en', name: 'English', native: 'English' },
            { code: 'es', name: 'Spanish', native: 'Español' },
            { code: 'fr', name: 'French', native: 'Français' },
            { code: 'de', name: 'German', native: 'Deutsch' },
            { code: 'it', name: 'Italian', native: 'Italiano' },
            { code: 'pt', name: 'Portuguese', native: 'Português' },
            { code: 'zh', name: 'Chinese', native: '中文' },
            { code: 'ja', name: 'Japanese', native: '日本語' },
            { code: 'ko', name: 'Korean', native: '한국어' },
            { code: 'ar', name: 'Arabic', native: 'العربية' },
            { code: 'ru', name: 'Russian', native: 'Русский' },
            { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
            { code: 'nl', name: 'Dutch', native: 'Nederlands' },
            { code: 'pl', name: 'Polish', native: 'Polski' },
            { code: 'tr', name: 'Turkish', native: 'Türkçe' },
            { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt' },
            { code: 'th', name: 'Thai', native: 'ไทย' },
            { code: 'sv', name: 'Swedish', native: 'Svenska' },
            { code: 'da', name: 'Danish', native: 'Dansk' }
        ];
    }

    // Get language name from code
    getLanguageName(code) {
        const lang = this.getSupportedLanguages().find(l => l.code === code);
        return lang ? lang.name : code;
    }

    // Main translate function
    async translate(text, sourceLang, targetLang) {
        if (!text.trim()) {
            throw new Error('Please enter text to translate');
        }

        if (sourceLang === targetLang) {
            return text;
        }

        this.isTranslating = true;
        let lastError = null;

        // Try each API in sequence
        for (let i = 0; i < this.apis.length; i++) {
            try {
                const result = await this.apis[i].translate(text, sourceLang, targetLang);
                this.isTranslating = false;
                return result;
            } catch (error) {
                console.warn(`API ${this.apis[i].name} failed:`, error);
                lastError = error;
                continue;
            }
        }

        this.isTranslating = false;
        throw lastError || new Error('All translation APIs failed');
    }

    // MyMemory API (Free, no API key required)
    async translateWithMyMemory(text, sourceLang, targetLang) {
        const langPair = sourceLang === 'auto' ? 'en' : sourceLang;
        const target = targetLang;
        
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langPair}|${target}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`MyMemory API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.responseStatus !== 200) {
            throw new Error(data.responseDetails || 'Translation failed');
        }
        
        return {
            translatedText: data.responseData.translatedText,
            detectedLanguage: data.responseData.detectedLanguage || sourceLang
        };
    }

    // LibreTranslate API
    async translateWithLibreTranslate(text, sourceLang, targetLang) {
        const url = 'https://libretranslate.com/translate';
        
        const body = {
            q: text,
            source: sourceLang === 'auto' ? 'auto' : sourceLang,
            target: targetLang,
            format: 'text'
        };
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        
        if (!response.ok) {
            throw new Error(`LibreTranslate API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        return {
            translatedText: data.translatedText,
            detectedLanguage: data.detectedLanguage?.language || sourceLang
        };
    }

    // Detect language (using MyMemory)
    async detectLanguage(text) {
        try {
            const result = await this.translateWithMyMemory(text, 'auto', 'en');
            return result.detectedLanguage;
        } catch (error) {
            console.warn('Language detection failed:', error);
            return 'en';
        }
    }

    // Cancel translation
    cancel() {
        this.isTranslating = false;
    }

    // Check if currently translating
    isBusy() {
        return this.isTranslating;
    }
}

// Export for use in other modules
window.Translator = Translator;


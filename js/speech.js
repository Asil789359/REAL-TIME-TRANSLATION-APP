// Real-Time Translation App - Speech Module
// Handles speech recognition and text-to-speech

class SpeechHandler {
    constructor() {
        // Speech Recognition
        this.recognition = null;
        this.isListening = false;
        this.interimTranscript = '';
        this.finalTranscript = '';
        
        // Text-to-Speech
        this.synth = window.speechSynthesis;
        this.voices = [];
        
        // Callbacks
        this.onResult = null;
        this.onStart = null;
        this.onEnd = null;
        this.onError = null;
        
        // Initialize
        this.initSpeechRecognition();
        this.loadVoices();
        
        // Load voices when they become available
        if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = this.loadVoices.bind(this);
        }
    }

    // Initialize Speech Recognition
    initSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            console.warn('Speech Recognition not supported in this browser');
            this.recognition = null;
            return;
        }
        
        this.recognition = new SpeechRecognition();
        
        // Configure recognition
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
        this.recognition.maxAlternatives = 1;
        
        // Event handlers
        this.recognition.onresult = (event) => {
            let interimTranscript = '';
            let finalTranscript = '';
            
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                
                if (event.results[i].isFinal) {
                    finalTranscript += transcript + ' ';
                } else {
                    interimTranscript += transcript;
                }
            }
            
            this.interimTranscript = interimTranscript;
            this.finalTranscript = finalTranscript;
            
            // Callback with results
            if (this.onResult) {
                this.onResult({
                    final: finalTranscript.trim(),
                    interim: interimTranscript,
                    isFinal: event.results[event.resultsIndex].isFinal
                });
            }
        };
        
        this.recognition.onstart = () => {
            this.isListening = true;
            console.log('Speech recognition started');
            if (this.onStart) {
                this.onStart();
            }
        };
        
        this.recognition.onend = () => {
            this.isListening = false;
            console.log('Speech recognition ended');
            
            // Auto-restart if still in listening mode
            if (this.shouldRestart) {
                this.shouldRestart = false;
                setTimeout(() => {
                    try {
                        this.recognition.start();
                    } catch (e) {
                        console.error('Failed to restart recognition:', e);
                    }
                }, 100);
            }
            
            if (this.onEnd) {
                this.onEnd();
            }
        };
        
        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            
            // Handle specific errors
            if (event.error === 'no-speech') {
                // Ignore no-speech errors, just continue
                return;
            }
            
            if (this.onError) {
                this.onError(event.error);
            }
        };
    }

    // Load available voices
    loadVoices() {
        this.voices = this.synth.getVoices();
        
        // Sort voices by language
        this.voices.sort((a, b) => {
            const langA = a.lang.toLowerCase();
            const langB = b.lang.toLowerCase();
            return langA.localeCompare(langB);
        });
    }

    // Start speech recognition
    startListening(lang = 'en-US') {
        if (!this.recognition) {
            if (this.onError) {
                this.onError('Speech recognition not supported');
            }
            return false;
        }
        
        if (this.isListening) {
            this.stopListening();
            return false;
        }
        
        try {
            this.recognition.lang = lang;
            this.finalTranscript = '';
            this.interimTranscript = '';
            this.shouldRestart = true;
            this.recognition.start();
            return true;
        } catch (e) {
            console.error('Failed to start speech recognition:', e);
            if (this.onError) {
                this.onError('Failed to start speech recognition');
            }
            return false;
        }
    }

    // Stop speech recognition
    stopListening() {
        if (!this.recognition) {
            return;
        }
        
        this.shouldRestart = false;
        
        if (this.isListening) {
            try {
                this.recognition.stop();
            } catch (e) {
                console.error('Error stopping recognition:', e);
            }
        }
    }

    // Check if speech recognition is available
    isSupported() {
        return this.recognition !== null;
    }

    // Get available languages for speech recognition
    getAvailableLanguages() {
        if (!this.recognition) {
            return [];
        }
        
        // Return common languages
        return [
            { code: 'en-US', name: 'English (US)' },
            { code: 'en-GB', name: 'English (UK)' },
            { code: 'es-ES', name: 'Spanish (Spain)' },
            { code: 'es-MX', name: 'Spanish (Mexico)' },
            { code: 'fr-FR', name: 'French' },
            { code: 'de-DE', name: 'German' },
            { code: 'it-IT', name: 'Italian' },
            { code: 'pt-BR', name: 'Portuguese (Brazil)' },
            { code: 'pt-PT', name: 'Portuguese (Portugal)' },
            { code: 'zh-CN', name: 'Chinese (Simplified)' },
            { code: 'zh-TW', name: 'Chinese (Traditional)' },
            { code: 'ja-JP', name: 'Japanese' },
            { code: 'ko-KR', name: 'Korean' },
            { code: 'ru-RU', name: 'Russian' },
            { code: 'hi-IN', name: 'Hindi' },
            { code: 'ar-SA', name: 'Arabic' }
        ];
    }

    // Map language code to speech recognition locale
    mapToSpeechLang(langCode) {
        const mapping = {
            'en': 'en-US',
            'es': 'es-ES',
            'fr': 'fr-FR',
            'de': 'de-DE',
            'it': 'it-IT',
            'pt': 'pt-BR',
            'zh': 'zh-CN',
            'ja': 'ja-JP',
            'ko': 'ko-KR',
            'ru': 'ru-RU',
            'hi': 'hi-IN',
            'ar': 'ar-SA',
            'nl': 'nl-NL',
            'pl': 'pl-PL',
            'tr': 'tr-TR',
            'vi': 'vi-VN',
            'th': 'th-TH',
            'sv': 'sv-SE',
            'da': 'da-DK'
        };
        
        return mapping[langCode] || 'en-US';
    }

    // Text-to-Speech: Speak text
    speak(text, lang = 'en') {
        // Cancel any ongoing speech
        this.synth.cancel();
        
        // Create utterance
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Set language
        utterance.lang = this.mapToSpeechLang(lang);
        
        // Find best matching voice
        const voice = this.findBestVoice(utterance.lang);
        if (voice) {
            utterance.voice = voice;
        }
        
        // Configure utterance
        utterance.rate = 1.0;  // 0.1 to 10
        utterance.pitch = 1.0; // 0 to 2
        utterance.volume = 1.0; // 0 to 1
        
        // Speak
        return new Promise((resolve, reject) => {
            utterance.onend = () => resolve();
            utterance.onerror = (e) => reject(e);
            
            this.synth.speak(utterance);
        });
    }

    // Stop speaking
    stopSpeaking() {
        this.synth.cancel();
    }

    // Find best matching voice for language
    findBestVoice(lang) {
        if (this.voices.length === 0) {
            return null;
        }
        
        // Try exact match first
        let voice = this.voices.find(v => v.lang === lang);
        if (voice) {
            return voice;
        }
        
        // Try partial match (e.g., 'en-US' matches 'en')
        const langCode = lang.split('-')[0];
        voice = this.voices.find(v => v.lang.startsWith(langCode));
        if (voice) {
            return voice;
        }
        
        // Return first available voice
        return this.voices[0];
    }

    // Check if text-to-speech is supported
    isTtsSupported() {
        return 'speechSynthesis' in window;
    }

    // Get available TTS voices
    getVoices() {
        return this.voices;
    }

    // Check if currently speaking
    isSpeaking() {
        return this.synth.speaking;
    }
}

// Export for use in other modules
window.SpeechHandler = SpeechHandler;


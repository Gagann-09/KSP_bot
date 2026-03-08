/**
 * app.js
 * Chat logic — sends messages to the KSP AI backend,
 * renders Markdown responses, and triggers 3D pulse effects.
 */

(function () {
    const API_URL = 'http://127.0.0.1:8000/chat';

    // ── DOM Elements ──
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');
    const typingIndicator = document.getElementById('typing-indicator');
    const welcomeTime = document.getElementById('welcome-time');
    const langSelect = document.getElementById('lang-select');
    const micBtn = document.getElementById('mic-btn');

    let voiceEnabled = true;
    let currentController = null;
    let currentAudio = null;

    const stopBtn = document.getElementById('stopBtn');

    function stopAnalysis() {
        if (currentController) currentController.abort();
        if (currentAudio) {
            currentAudio.pause();
            currentAudio.currentTime = 0;
            currentAudio = null;
        }
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        document.dispatchEvent(new Event('api_idle'));
        if (stopBtn) stopBtn.style.display = 'none';
        hideTyping();
    }

    if (stopBtn) stopBtn.addEventListener('click', stopAnalysis);

    // ── Set welcome timestamp ──
    if (welcomeTime) {
        welcomeTime.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    // ── Configure marked.js ──
    if (typeof marked !== 'undefined') {
        marked.setOptions({
            breaks: true,
            gfm: true,
        });
    }

    // ── Utilities ──
    function speakResponse(text, isKannada, audioBase64) {
        if (!voiceEnabled) return;

        // Strip markdown
        const cleanText = text.replace(/[*#_`~>\[\]]/g, '');

        if (audioBase64) {
            // Play ElevenLabs audio via Base64 string
            currentAudio = new Audio("data:audio/mp3;base64," + audioBase64);
            currentAudio.onended = () => {
                document.dispatchEvent(new Event('api_idle'));
            };
            currentAudio.play().catch(e => {
                console.warn("ElevenLabs Audio playback failed, retrying with fallback...", e);
                playFallbackTTS(cleanText, isKannada);
            });
        } else {
            // Fallback to browser TTS
            playFallbackTTS(cleanText, isKannada);
        }
    }

    function playFallbackTTS(text, isKannada) {
        if (!('speechSynthesis' in window)) {
            console.warn("Speech Synthesis API is not supported in this browser.");
            document.dispatchEvent(new Event('api_idle'));
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = isKannada ? 'kn-IN' : 'en-IN';

        const genderToggle = document.getElementById('genderToggle');
        const gender = genderToggle ? genderToggle.value : 'female';
        if (gender === 'male') {
            utterance.pitch = 0.5; // Lower pitch for male
            utterance.rate = 0.95; // Slightly slower
        } else {
            utterance.pitch = 1.1; // Higher pitch for female
            utterance.rate = 1.0;
        }

        utterance.onend = () => {
            document.dispatchEvent(new Event('api_idle'));
        };
        window.speechSynthesis.speak(utterance);
    }

    function getCurrentTime() {
        return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function scrollToBottom() {
        chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' });
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ── Append a message bubble ──
    function appendMessage(role, content) {
        const wrapper = document.createElement('div');
        const isUser = role === 'user';

        wrapper.className = `${isUser ? 'msg-user' : 'msg-ai'} rounded-xl px-4 py-3 animate-fade-in`;

        // Header
        const header = document.createElement('div');
        header.className = 'flex items-center gap-2 mb-2';
        header.innerHTML = `
      <span class="text-[10px] font-semibold tracking-wider uppercase ${isUser ? 'text-cyan/70' : 'text-gold/70'}">${isUser ? 'YOU' : 'KSP AI'}</span>
      <span class="text-[10px] text-gray-500">•</span>
      <span class="text-[10px] text-gray-500">${getCurrentTime()}</span>
    `;

        // Body
        const body = document.createElement('div');
        body.className = 'msg-content text-sm text-gray-300 leading-relaxed';

        if (isUser) {
            body.textContent = content;
        } else {
            // Render Markdown
            try {
                body.innerHTML = typeof marked !== 'undefined' ? marked.parse(content) : content;
            } catch {
                body.textContent = content;
            }
        }

        wrapper.appendChild(header);
        wrapper.appendChild(body);
        chatMessages.appendChild(wrapper);
        scrollToBottom();
    }

    // ── Show / Hide typing indicator ──
    function showTyping() {
        typingIndicator.classList.remove('hidden');
        scrollToBottom();
    }

    function hideTyping() {
        typingIndicator.classList.add('hidden');
    }

    // ── Send message to backend ──
    async function sendMessage(message) {
        stopAnalysis();
        appendMessage('user', message);
        showTyping();

        if (stopBtn) stopBtn.style.display = 'flex';

        // Trigger 3D cinematic alert
        window.dispatchEvent(new Event('api_loading'));

        try {
            const genderToggle = document.getElementById('genderToggle');
            const voiceGender = genderToggle ? genderToggle.value : 'female';

            currentController = new AbortController();

            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message, voice_gender: voiceGender }),
                signal: currentController.signal
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `Server responded with ${response.status}`);
            }

            const data = await response.json();
            hideTyping();
            appendMessage('ai', data.response || 'No response received from the AI system.');

            if (voiceEnabled && data.response) {
                speakResponse(data.response, data.is_kannada, data.audio_base64);
            } else {
                window.dispatchEvent(new Event('api_idle'));
            }

        } catch (error) {
            hideTyping();
            if (error.name === 'AbortError') {
                console.log('Analysis stopped by user');
                return;
            }
            console.error('Chat error:', error);
            window.dispatchEvent(new Event('api_idle'));

            const errorMsg = error.message.includes('Failed to fetch')
                ? '⚠️ **Connection Error**: Unable to reach the backend server.\n\nMake sure the backend is running:\n```\nuvicorn backend.main:app --reload\n```'
                : `⚠️ **Error**: ${error.message}`;

            appendMessage('ai', errorMsg);
        } finally {
            if (stopBtn) stopBtn.style.display = 'none';
        }
    }

    // ── Speech Recognition Setup ──
    let recognition = null;
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        // Return results only when the user stops speaking
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            micBtn.classList.add('mic-listening', 'bg-cyan/10', 'border-cyan/40', 'text-cyan');
            micBtn.classList.remove('text-gray-400', 'bg-white/5');
            chatInput.placeholder = "Listening...";
        };

        recognition.onend = () => {
            micBtn.classList.remove('mic-listening', 'bg-cyan/10', 'border-cyan/40', 'text-cyan');
            micBtn.classList.add('text-gray-400', 'bg-white/5');
            chatInput.placeholder = "Enter query — e.g. 'Show FIR details for case 2024-001'";
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            chatInput.value = transcript;
            // Trigger submission automatically
            chatForm.dispatchEvent(new Event('submit'));
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            micBtn.classList.remove('mic-listening', 'bg-cyan/10', 'border-cyan/40', 'text-cyan');
            micBtn.classList.add('text-gray-400', 'bg-white/5');
            chatInput.placeholder = "Enter query — e.g. 'Show FIR details for case 2024-001'";
        };

        micBtn.addEventListener('click', () => {
            if (micBtn.classList.contains('mic-listening')) {
                recognition.stop();
            } else {
                recognition.lang = langSelect.value;
                recognition.start();
            }
        });
    } else {
        // Hide mic button if speech recognition is not supported
        if (micBtn) micBtn.style.display = 'none';
        console.warn("Speech Recognition API is not supported in this browser.");
    }

    // ── Form handler ──
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const message = chatInput.value.trim();
        if (!message) return;
        chatInput.value = '';
        sendMessage(message);
    });

    // ── Allow Enter to send (Shift+Enter for newline in future) ──
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            chatForm.dispatchEvent(new Event('submit'));
        }
    });

    // ── Focus input on load ──
    chatInput.focus();
})();

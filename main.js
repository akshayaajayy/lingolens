document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Elements ---
    const appContainer = document.querySelector('.app-container');
    const videoContainer = document.querySelector('.video-container');
    const canvas = document.getElementById('ar-canvas');
    const ctx = canvas.getContext('2d');
    const startBtn = document.getElementById('startBtn');
    const switchBtn = document.getElementById('switchBtn');
    const dictionaryBtn = document.getElementById('dictionaryBtn');
    const closeDictBtn = document.getElementById('closeDictBtn');
    const dictionaryCard = document.getElementById('dictionary-card');
    const dictionaryContent = document.querySelector('.dictionary-content');
    const srcLangSel = document.getElementById('srcLang');
    const tgtLangSel = document.getElementById('tgtLang');
    const chatWindow = document.querySelector('.chat-window');
    const chatInput = document.querySelector('.chat-input');
    const sendBtn = document.querySelector('.send-btn');
    const confSlider = document.getElementById('conf');
    const confVal = document.getElementById('confVal');
    const fpsEl = document.getElementById('fps');
    const statusEl = document.getElementById('status');


    const video = document.createElement('video');
    video.style.display = 'none';
    videoContainer.appendChild(video);
    
    const arLayer = document.createElement('div');
    arLayer.id = 'ar-layer';
    arLayer.style.position = 'absolute';
    arLayer.style.top = '0';
    arLayer.style.left = '0';
    arLayer.style.width = '100%';
    arLayer.style.height = '100%';
    arLayer.style.pointerEvents = 'none'; 
    videoContainer.appendChild(arLayer);

    
    let net = null; 
    let running = false; 
    let stream = null; 
    let facingMode = "environment"; // 
    
    const translationCache = {}; 
    const definitionCache = {};

   

    let chatHistory = [];

    const MISTRAL_API_KEY = "YOUR_API_KEY"; 

    const systemPrompt = `
You are a multilingual tutor who explains things in a simple, friendly manner.
Help the learner understand translations and context of words detected by the AR camera.
Explain primarily in English but introduce and practice target language naturally.
Provide short, bite-sized answers so the learner doesn't get overwhelmed. Use contextual emojis also while answering to make it less overwhelming. While giving examples and explaining use both practice target language and english for translation
`;


    function fitCanvas() {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
    }
    window.addEventListener('resize', fitCanvas);

    async function startCamera() {
        try {
            if (stream) stream.getTracks().forEach(t => t.stop());
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false });
            video.srcObject = stream;
            

            video.onloadedmetadata = () => {
                video.play().then(() => {
                    fitCanvas();
                    statusEl.textContent = 'Camera ready';
                    run(); 
                }).catch(err => {
                    console.error("Video play error:", err);
                    statusEl.textContent = 'Camera error';
                });
            };
        } catch (err) {
            console.error("Camera error:", err);
            statusEl.textContent = 'Camera error';
        }
    }

 
    async function loadModel() {
        if (!net) {
            statusEl.textContent = 'Loading model…';
            net = await cocoSsd.load();
            statusEl.textContent = 'Model ready';
        }
    }

    /**
     * Translates a word using the MyMemory API.
     * @param {string} word - The English word to translate.
     * @param {string} src - The source language code (e.g., 'en').
     * @param {string} tgt - The target language code (e.g., 'es').
     * @returns {Promise<string>} - The translated word.
     */
    async function translate(word, src, tgt) {
        const key = `${word}_${src}_${tgt}`;
        if (translationCache[key]) return translationCache[key];
        try {
            const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${src}|${tgt}`;
            const res = await fetch(url);
            const data = await res.json();
            const translated = data.responseData.translatedText || word;
            translationCache[key] = translated;
            return translated;
        } catch (err) {
            console.error(err);
            return word;
        }
    }

    /**
     * Fetches the definition of an English word.
     * @param {string} word - The English word.
     * @returns {Promise<string>} - The definition of the word.
     */
    async function fetchDefinition(word) {
        const key = word;
        if (definitionCache[key]) return definitionCache[key];
        try {
            const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
            const res = await fetch(url);
            const data = await res.json();
            if (data && data.length > 0 && data[0].meanings && data[0].meanings.length > 0) {
                const definition = data[0].meanings[0].definitions[0].definition;
                definitionCache[key] = definition;
                return definition;
            }
            return "Definition not found.";
        } catch (err) {
            console.error(err);
            return "Definition not found.";
        }
    }

    /**
     * Speaks the given text using the Web Speech API.
     * @param {string} text - The text to speak.
     * @param {string} lang - The language code for the voice.
     */
    function speakText(text, lang = 'en') {
        if (!text) return;
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang;
        speechSynthesis.cancel();
        speechSynthesis.speak(utter);
    }


    canvas.addEventListener('click', () => {
        const tgt = tgtLangSel.value;
        const langDict = languageDictionary.get(tgt);
        if (langDict && langDict.size > 0) {
            // Get the last added word and speak it
            const lastWord = Array.from(langDict.keys()).pop();
            const translatedWord = langDict.get(lastWord).translated;
            if (translatedWord) {
                speakText(translatedWord, tgt);
            }
        }
    });


    async function run() {
        if (!running) {
            await loadModel();
            running = true;
        }
        

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        arLayer.innerHTML = "";
        
        const predictions = await net.detect(video);
        const conf = parseFloat(confSlider.value || 0.5);
        const maxK = 3;
        const src = srcLangSel.value;
        const tgt = tgtLangSel.value;

        const top = predictions.filter(p => p.score >= conf).slice(0, maxK);

        const translationPromises = top.map(p => translate(p.class, src, tgt));
        const definitionPromises = top.map(p => fetchDefinition(p.class));
        
        const [translatedWords, definitions] = await Promise.all([
            Promise.all(translationPromises),
            Promise.all(definitionPromises)
        ]);


        if (!languageDictionary.has(tgt)) {
            languageDictionary.set(tgt, new Map());
        }
        const currentLangDict = languageDictionary.get(tgt);

        top.forEach((p, index) => {
            const [x, y, w, h] = p.bbox;
            const englishWord = p.class;
            const translated = translatedWords[index];
            const definition = definitions[index];

            ctx.strokeStyle = 'lime';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, w, h);

            const div = document.createElement('div');
            div.className = 'ar-label';
            div.style.left = (x + w / 2) + "px";
            div.style.top = y + "px";
            div.textContent = `${englishWord} → ${translated}`;
            arLayer.appendChild(div);

            if (!currentLangDict.has(englishWord)) {
                currentLangDict.set(englishWord, { translated, definition });
                // Speak the new word
                speakText(translated, tgt);
                // Add message to chat history
                addMessage("bot", `I detected a ${englishWord}! In ${tgt.toUpperCase()}, it's "${translated}".`);
            }
        });


        requestAnimationFrame(run);
    }

    /**
     * Appends a message to the chat window.
     * @param {string} sender - 'user' or 'bot'.
     * @param {string} text - The message text.
     */
    function addMessage(sender, text) {
        const msg = document.createElement("div");
        msg.className = `msg ${sender}`;
        msg.textContent = text;
        chatWindow.appendChild(msg);
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    /**
     * Sends a message to the Mistral AI API for a chat response.
     * @param {string} input - The user's message.
     */
    async function sendToMistral(input) {
        if (!input) return;

        addMessage("user", input);

        const detectedWords = Array.from(languageDictionary.get(tgtLangSel.value)?.values() || []).map(item => item.translated);

        let context = "";
        if (detectedWords.length > 0) {
            context = `\n\nDetected objects (translations in target language): ${detectedWords.join(', ')}`;
        }

        const messages = [
            { role: "system", content: systemPrompt + context },
            ...chatHistory.map(m => ({ role: m.role === "user" ? "user" : "assistant", content: m.text })),
            { role: "user", content: input }
        ];

        try {
            const res = await fetch(
                "https://api.mistral.ai/v1/chat/completions",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                        "Authorization": `Bearer ${MISTRAL_API_KEY}`
                    },
                    body: JSON.stringify({
                        model: "mistral-tiny",
                        messages: messages,
                        temperature: 0.7,
                    })
                });

            if (!res.ok) {
                throw new Error(`Mistral API error: ${res.statusText}`);
            }

            const data = await res.json();
            const reply = data.choices[0]?.message?.content || "⚠️ Sorry, I couldn’t answer.";
            addMessage("bot", reply);
            chatHistory.push({ role: "user", text: input });
            chatHistory.push({ role: "model", text: reply });
        } catch (e) {
            console.error(e);
            addMessage("bot", "⚠️ Error connecting to the AI. Please try again.");
        }
    }


    startBtn.addEventListener('click', async () => {
        if (running) {
            running = false;
            if (stream) stream.getTracks().forEach(t => t.stop());
            video.srcObject = null;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            arLayer.innerHTML = "";
            statusEl.textContent = 'IDLE';
            startBtn.textContent = 'Start Camera';
        } else {
            startBtn.textContent = 'Stop Camera';
            await startCamera();
        }
    });


    switchBtn.addEventListener('click', async () => {
        facingMode = (facingMode === "environment") ? "user" : "environment";
        // Stop the loop and camera before restarting with new facing mode
        running = false;
        if (stream) stream.getTracks().forEach(t => t.stop());
        await startCamera();
    });


    dictionaryBtn.addEventListener('click', () => {
        let content = '';
        if (languageDictionary.size === 0) {
            content = '<p>No words have been detected yet. Point the camera at some objects!</p>';
        } else {
            // Generate content for each language
            languageDictionary.forEach((wordsMap, lang) => {
                content += `<h3>${lang.toUpperCase()}</h3><ul>`;
                wordsMap.forEach((wordData, englishWord) => {
                    content += `<li><strong>${englishWord}</strong>: ${wordData.translated}<br><small>${wordData.definition}</small></li>`;
                });
                content += '</ul>';
            });
        }
        dictionaryContent.innerHTML = content;
        dictionaryCard.style.display = 'flex';
    });
    

    closeDictBtn.addEventListener('click', () => {
        dictionaryCard.style.display = 'none';
    });


    sendBtn.addEventListener('click', () => {
        const val = chatInput.value.trim();
        if (val) {
            sendToMistral(val);
            chatInput.value = "";
        }
    });

    chatInput.addEventListener('keypress', (e) => {
        if (e.key === "Enter") {
            const val = chatInput.value.trim();
            if (val) {
                sendToMistral(val);
                chatInput.value = "";
            }
        }
    });


    confSlider.addEventListener('input', e => {
        confVal.textContent = (+e.target.value).toFixed(2);
    });


    loadModel();
});

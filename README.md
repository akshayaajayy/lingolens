# LingoLens

**LingoLens** is an interactive AR-based multilingual learning tool that combines real-time object detection with a chatbot assistant for language practice. Users can point their camera at objects to detect them, get translations in a target language, fetch definitions, and interact with a multilingual AI tutor for contextual explanations.

---

## Features

- Real-time object detection using TensorFlow.js and COCO-SSD.
- Instant translation of detected objects using MyMemory API.
- Fetch definitions of English words using Dictionary API.
- AR labels overlaying detected objects with translations.
- Multilingual chatbot powered by Mistral AI API for contextual practice.
- Confidence slider to filter detected objects.
- Camera switch (front/rear) functionality.
- Book of Mastery to review detected words and definitions.
- Mobile-responsive design with retro pixelated UI.
- Text-to-speech support for pronunciation.

---

## Technologies Used

- **Frontend:** HTML5, CSS3, JavaScript
- **AR & AI:** TensorFlow.js, COCO-SSD model
- **APIs:** MyMemory Translation API, Dictionary API, Mistral AI Chat API
- **Fonts:** Press Start 2P

---

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/LingoLens.git
   cd LingoLens
   ```

2. Open `index.html` in your browser (Chrome recommended).

3. Add your **Mistral API key** in `main.js`:
   ```javascript
   const MISTRAL_API_KEY = "YOUR_API_KEY";
   ```

4. Make sure you have an internet connection for the APIs and model loading.

---

## Usage

1. Click **Start Camera** to activate AR detection.
2. Point the camera at objects to detect them.
3. Use the **confidence slider** to adjust detection threshold.
4. Click **Switch** to toggle between front and rear cameras.
5. Click **Book of Mastery** to review translations and definitions.
6. Interact with the chatbot in the chat window to practice languages.
7. Click on AR labels to hear pronunciation.

---

## File Structure

```
LingoLens/
│
├─ index.html          # Main HTML file
├─ main.js             # JavaScript logic for AR, AI, and chat
├─ style.css           # Styling and responsive layout
└─ README.md           # Project documentation
```

---

## Notes

- Best used in modern browsers that support WebRTC and WebGL.
- API keys are required for Mistral AI chatbot.
- Internet connection is needed for translation and dictionary APIs.
- Designed to be mobile-friendly but works on desktop as well.

---

## License

MIT License


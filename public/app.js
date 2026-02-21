const imageInput = document.getElementById('imageInput');
const ocrButton = document.getElementById('ocrButton');
const analyzeButton = document.getElementById('analyzeButton');
const questionsButton = document.getElementById('questionsButton');
const textArea = document.getElementById('ocrText');
const statusText = document.getElementById('status');
const cardsGrid = document.getElementById('cardsGrid');
const questionsList = document.getElementById('questionsList');
const tabButtons = document.querySelectorAll('.tab');
const tabContents = document.querySelectorAll('.tab-content');

const COMMON_WORDS = new Set([
  'the','and','for','with','that','this','from','have','were','there','which','into','about','would','could',
  'para','como','pero','porque','cuando','donde','quien','esta','este','estas','estos','entre','desde','hasta',
  'avec','pour','dans','plus','moins','entre','comme','cela','ceci','nous','vous','leur','leurs',
  'der','die','das','und','mit','von','ist','sind','nicht','eine','einer','eines','einen'
]);

const LANGUAGE_HINTS = {
  es: ['á', 'é', 'í', 'ó', 'ú', 'ñ'],
  fr: ['à', 'â', 'ç', 'é', 'è', 'ê', 'î', 'ô', 'û', 'œ'],
  de: ['ä', 'ö', 'ü', 'ß'],
  pt: ['ã', 'õ', 'ç']
};

function detectLanguage(text) {
  const lower = text.toLowerCase();
  for (const [lang, chars] of Object.entries(LANGUAGE_HINTS)) {
    if (chars.some((char) => lower.includes(char))) {
      return lang;
    }
  }

  const spanishSignals = [' el ', ' la ', ' los ', ' las ', ' que ', ' de '];
  if (spanishSignals.some((s) => lower.includes(s))) return 'es';

  const frenchSignals = [' le ', ' la ', ' les ', ' des ', ' est ', ' dans '];
  if (frenchSignals.some((s) => lower.includes(s))) return 'fr';

  const germanSignals = [' der ', ' die ', ' das ', ' und ', ' ist ', ' nicht '];
  if (germanSignals.some((s) => lower.includes(s))) return 'de';

  return 'en';
}

async function translateToSpanish(text) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=${encodeURIComponent(text)}`;
  const response = await fetch(url);
  const data = await response.json();
  return data?.[0]?.map((chunk) => chunk[0]).join('') ?? 'Sin traducción disponible';
}

function extractComplexWords(text) {
  const words = text
    .toLowerCase()
    .match(/[\p{L}][\p{L}'’-]{3,}/gu) || [];

  const frequencies = new Map();
  words.forEach((word) => {
    if (COMMON_WORDS.has(word)) return;
    if (word.length < 7) return;
    frequencies.set(word, (frequencies.get(word) || 0) + 1);
  });

  return [...frequencies.entries()]
    .sort((a, b) => b[0].length - a[0].length || b[1] - a[1])
    .slice(0, 12)
    .map(([word]) => word);
}

function setActiveTab(tabId) {
  tabButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tabId));
  tabContents.forEach((content) => content.classList.toggle('active', content.id === tabId));
}

function speakWord(word, lang) {
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = lang;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function renderQuestions(questions) {
  questionsList.innerHTML = '';
  if (!questions.length) {
    questionsList.innerHTML = '<p>No se pudieron generar preguntas. Ingresa más texto.</p>';
    return;
  }

  questions.forEach((question, index) => {
    const item = document.createElement('article');
    item.className = 'question-item';
    item.textContent = `${index + 1}. ${question}`;
    questionsList.appendChild(item);
  });
}

function generateComprehensionQuestions(text, lang) {
  const clean = text.replace(/\s+/g, ' ').trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.length > 30);
  const questions = [];

  sentences.slice(0, 5).forEach((sentence) => {
    const truncated = sentence.replace(/[.!?]$/, '');
    questions.push(`¿Cuál es la idea principal de: "${truncated}"?`);
  });

  if (sentences.length >= 2) {
    questions.push('¿Cómo se relacionan las dos primeras ideas del texto?');
  }

  const introByLang = {
    en: 'What argument or perspective does the author defend in the text?',
    es: '¿Qué argumento o postura defiende el autor en el texto?',
    fr: "Quel argument ou point de vue l'auteur défend-il dans le texte ?",
    de: 'Welches Argument oder welche Position vertritt der Autor im Text?'
  };
  questions.push(introByLang[lang] || introByLang.es);

  return questions.slice(0, 8);
}

async function buildVocabularyCards() {
  const text = textArea.value.trim();
  if (!text) {
    statusText.textContent = 'Primero debes tener texto para analizar.';
    return;
  }

  cardsGrid.innerHTML = '';
  statusText.textContent = 'Analizando texto y creando tarjetas...';
  const lang = detectLanguage(text);
  const words = extractComplexWords(text);

  if (!words.length) {
    statusText.textContent = 'No encontré suficientes palabras complejas. Intenta con más contenido.';
    return;
  }

  for (const word of words) {
    const card = document.createElement('article');
    card.className = 'flashcard';

    const meaning = await translateToSpanish(word).catch(() => 'Traducción no disponible (sin conexión/API).');

    card.innerHTML = `
      <div class="flashcard-inner">
        <section class="flashcard-face flashcard-front">
          <div class="card-word">${word}</div>
          <p class="card-meta">Idioma detectado: <strong>${lang}</strong></p>
          <button class="small-btn pron-btn" type="button">🔊 Pronunciar</button>
          <button class="small-btn flip-btn" type="button">Ver significado</button>
        </section>
        <section class="flashcard-face flashcard-back">
          <div class="card-word">Significado en español</div>
          <p>${meaning}</p>
          <button class="small-btn flip-btn" type="button">Volver</button>
        </section>
      </div>
    `;

    card.querySelectorAll('.flip-btn').forEach((btn) => {
      btn.addEventListener('click', () => card.classList.toggle('flipped'));
    });

    card.querySelector('.pron-btn').addEventListener('click', () => speakWord(word, lang));

    cardsGrid.appendChild(card);
  }

  setActiveTab('cards');
  statusText.textContent = `Listo: se crearon ${words.length} tarjetas.`;
}

async function runOCR() {
  const file = imageInput.files?.[0];
  if (!file) {
    statusText.textContent = 'Selecciona una imagen primero.';
    return;
  }

  if (!window.Tesseract) {
    statusText.textContent = 'No cargó Tesseract. Revisa tu conexión a internet.';
    return;
  }

  statusText.textContent = 'Ejecutando OCR, esto puede tardar unos segundos...';

  try {
    const result = await window.Tesseract.recognize(file, 'eng+spa+fra+deu+por+ita', {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          statusText.textContent = `OCR en progreso: ${Math.round(m.progress * 100)}%`;
        }
      }
    });

    textArea.value = result.data.text.trim();
    statusText.textContent = 'OCR completado. Ya puedes analizar el texto.';
  } catch (error) {
    statusText.textContent = 'Ocurrió un error al transcribir la imagen.';
    console.error(error);
  }
}

ocrButton.addEventListener('click', runOCR);
analyzeButton.addEventListener('click', buildVocabularyCards);
questionsButton.addEventListener('click', () => {
  const text = textArea.value.trim();
  if (!text) {
    statusText.textContent = 'No hay texto para generar preguntas.';
    return;
  }
  const lang = detectLanguage(text);
  const questions = generateComprehensionQuestions(text, lang);
  renderQuestions(questions);
  setActiveTab('questions');
  statusText.textContent = `Se generaron ${questions.length} preguntas de comprensión.`;
});

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
});

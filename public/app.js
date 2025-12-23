const defaultVideo = {
  title: 'Frases cotidianas en alemán',
  url: 'https://www.youtube.com/embed/_6M7lAzT2qM',
};

const subtitles = [
  {
    time: '00:04',
    de: 'Guten Morgen! Wie hast du geschlafen?',
    es: '¡Buenos días! ¿Cómo dormiste?',
  },
  {
    time: '00:12',
    de: 'Ich hätte gern einen Kaffee ohne Zucker, bitte.',
    es: 'Quisiera un café sin azúcar, por favor.',
  },
  {
    time: '00:21',
    de: 'Können wir uns heute Abend treffen?',
    es: '¿Podemos vernos esta noche?',
  },
  {
    time: '00:33',
    de: 'Das ist eine gute Idee, lass es uns machen!',
    es: '¡Es una buena idea, hagámoslo!',
  },
];

let vocabulario = [
  { de: 'der Alltag', es: 'la rutina diaria' },
  { de: 'abholen', es: 'recoger / ir por alguien' },
  { de: 'üben', es: 'practicar' },
  { de: 'der Untertitel', es: 'el subtítulo' },
  { de: 'die Aussprache', es: 'la pronunciación' },
];

const videoForm = document.querySelector('#video-form');
const videoInput = document.querySelector('#video-url');
const videoFrame = document.querySelector('#video-frame');
const videoTitle = document.querySelector('#video-title');
const subtitleList = document.querySelector('#subtitle-list');
const vocabList = document.querySelector('#vocab-list');
const vocabForm = document.querySelector('#vocab-form');
const wordDeInput = document.querySelector('#word-de');
const wordEsInput = document.querySelector('#word-es');
const shuffleBtn = document.querySelector('#shuffle-btn');
const quizArea = document.querySelector('#quiz-area');
const newQuestionBtn = document.querySelector('#new-question');
const speakAllBtn = document.querySelector('#speak-all');
const notesArea = document.querySelector('#notes');
const downloadNotesBtn = document.querySelector('#download-notes');
const saveStatus = document.querySelector('#save-status');
const bookmarkBtn = document.querySelector('#bookmark-btn');
const resetBtn = document.querySelector('#reset-btn');

function speak(text) {
  if (!('speechSynthesis' in window)) {
    alert('La síntesis de voz no está soportada en este navegador.');
    return;
  }
  const msg = new SpeechSynthesisUtterance(text);
  msg.lang = 'de-DE';
  speechSynthesis.speak(msg);
}

function getEmbedUrl(url) {
  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes('youtube.com') || parsed.hostname.includes('youtu.be')) {
      let videoId = parsed.searchParams.get('v');
      if (!videoId && parsed.hostname.includes('youtu.be')) {
        videoId = parsed.pathname.replace('/', '');
      }
      if (!videoId && parsed.pathname.includes('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1];
      }
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }
    // Fallback: assume it is an embeddable URL already
    return url;
  } catch (error) {
    console.warn('URL inválida', error);
    return defaultVideo.url;
  }
}

function renderSubtitles() {
  subtitleList.innerHTML = '';
  subtitles.forEach((line) => {
    const item = document.createElement('div');
    item.className = 'subtitle-item';
    item.innerHTML = `
      <small>${line.time}</small>
      <div class="subtitle-text">${line.de}</div>
      <div class="subtitle-actions">
        <button class="ghost" data-say="${line.de}">🔊 Pronunciar</button>
        <span>${line.es}</span>
      </div>
    `;
    item.querySelector('button').addEventListener('click', () => speak(line.de));
    subtitleList.appendChild(item);
  });
}

function renderVocab() {
  vocabList.innerHTML = '';
  vocabulario.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'vocab-card';
    card.innerHTML = `
      <strong>${item.de}</strong>
      <span>${item.es}</span>
      <div class="subtitle-actions">
        <button class="ghost" data-say="${item.de}">🔊</button>
        <button class="ghost" data-copy="${item.de} - ${item.es}">📋</button>
      </div>
    `;
    card.querySelector('[data-say]').addEventListener('click', () => speak(item.de));
    card.querySelector('[data-copy]').addEventListener('click', () => {
      navigator.clipboard.writeText(`${item.de} - ${item.es}`);
    });
    vocabList.appendChild(card);
  });
}

function renderQuiz() {
  quizArea.innerHTML = '';
  const prompt = document.createElement('div');
  prompt.className = 'prompt';

  const feedback = document.createElement('div');
  feedback.className = 'feedback';

  const choicesWrap = document.createElement('div');
  choicesWrap.className = 'choices';

  const options = shuffle([...vocabulario]).slice(0, 3);
  const answer = options[Math.floor(Math.random() * options.length)];

  prompt.textContent = `¿Qué significa "${answer.de}"?`;

  options
    .map((option) => option.es)
    .forEach((translation) => {
      const btn = document.createElement('button');
      btn.className = 'option ghost';
      btn.textContent = translation;
      btn.addEventListener('click', () => {
        const correct = translation === answer.es;
        feedback.textContent = correct
          ? '✅ ¡Correcto! Sigue practicando.'
          : `❌ Respuesta correcta: ${answer.es}`;
      });
      choicesWrap.appendChild(btn);
    });

  quizArea.append(prompt, choicesWrap, feedback);
}

function shuffle(array) {
  const clone = [...array];
  for (let i = clone.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [clone[i], clone[j]] = [clone[j], clone[i]];
  }
  return clone;
}

function persistNotes() {
  localStorage.setItem('df-notes', notesArea.value);
  saveStatus.textContent = 'Notas guardadas localmente';
  setTimeout(() => (saveStatus.textContent = ''), 1500);
}

function restoreNotes() {
  const stored = localStorage.getItem('df-notes');
  if (stored) {
    notesArea.value = stored;
  }
}

function downloadNotes() {
  const blob = new Blob([notesArea.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'notas-deutsch-flow.txt';
  link.click();
  URL.revokeObjectURL(url);
}

videoForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const rawUrl = videoInput.value.trim();
  if (!rawUrl) return;
  const embedUrl = getEmbedUrl(rawUrl);
  videoFrame.src = embedUrl;
  videoTitle.textContent = 'Video personalizado';
});

speakAllBtn.addEventListener('click', () => {
  subtitles.forEach((line) => speak(line.de));
});

shuffleBtn.addEventListener('click', () => {
  vocabulario = shuffle(vocabulario);
  renderVocab();
});

vocabForm.addEventListener('submit', (event) => {
  event.preventDefault();
  vocabulario.unshift({ de: wordDeInput.value.trim(), es: wordEsInput.value.trim() });
  wordDeInput.value = '';
  wordEsInput.value = '';
  renderVocab();
});

newQuestionBtn.addEventListener('click', renderQuiz);

downloadNotesBtn.addEventListener('click', downloadNotes);
notesArea.addEventListener('input', persistNotes);
restoreNotes();

bookmarkBtn.addEventListener('click', () => {
  saveStatus.textContent = 'Marcado para continuar más tarde';
  setTimeout(() => (saveStatus.textContent = ''), 1500);
});

resetBtn.addEventListener('click', () => {
  videoFrame.src = defaultVideo.url;
  videoTitle.textContent = defaultVideo.title;
  videoInput.value = '';
});

renderSubtitles();
renderVocab();
renderQuiz();

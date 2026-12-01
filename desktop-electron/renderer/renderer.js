const canvas = document.getElementById('sprite');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const bubble = document.getElementById('bubble');
const msg = document.getElementById('msg');
const link = document.getElementById('link');
const form = document.getElementById('form');
const q = document.getElementById('q');

const TIPS = [
  "Salut ! Je suis Baby Globe, la mascotte des 25 ans de Wikipédia. Clique sur moi pour poser une question.",
  "Wikipédia a été lancée le 15 janvier 2001.",
  "Wikimedia Commons héberge des images, sons et vidéos libres. Tu peux y téléverser tes propres photos.",
  "Wikidata est une base de connaissances libre, lisible par les humains et par les machines.",
  "Les textes de Wikipédia sont sous licence CC BY-SA : on peut les réutiliser en citant la source.",
  "Le Wiktionnaire est le dictionnaire libre et multilingue de Wikimédia.",
  "Wikisource rassemble des textes du domaine public ou publiés sous licence libre.",
  "Wikivoyage est un guide de voyage libre que tout le monde peut améliorer.",
  "Chaque information sur Wikipédia doit pouvoir être vérifiée grâce à une source fiable.",
  "Le bouton « Prévisualiser » évite bien des erreurs avant de publier une modification."
];

const META = {"frameWidth": 64, "frameHeight": 64, "animations": {"idle": {"row": 0, "frames": 8, "frameDurationMs": 160}, "wave": {"row": 1, "frames": 4, "frameDurationMs": 140}, "walk": {"row": 2, "frames": 4, "frameDurationMs": 130}, "talk": {"row": 3, "frames": 6, "frameDurationMs": 120}, "happy": {"row": 4, "frames": 5, "frameDurationMs": 110}, "point": {"row": 5, "frames": 4, "frameDurationMs": 220}, "surprised": {"row": 6, "frames": 2, "frameDurationMs": 260}, "think": {"row": 7, "frames": 6, "frameDurationMs": 320}, "sleep": {"row": 8, "frames": 4, "frameDurationMs": 420}, "phone": {"row": 9, "frames": 6, "frameDurationMs": 260}, "book": {"row": 10, "frames": 6, "frameDurationMs": 380}, "photo": {"row": 11, "frames": 5, "frameDurationMs": 260}}};
let sheet = null, meta = META, anim = 'idle', frame = 0, timer = null, mode = null, tipTimer = null;

async function init() {
  sheet = new Image();
  sheet.src = '../assets/babyglobe_spritesheet.png';
  await sheet.decode();
  play('idle');
  setTimeout(() => showTip(TIPS[0]), 1200);
  sendRects();
}

function play(name) {
  if (!meta || !meta.animations[name]) return;
  if (name === anim && timer) return;
  anim = name; frame = 0; clearTimeout(timer); tick();
}
function tick() {
  const a = meta.animations[anim];
  ctx.clearRect(0, 0, 64, 64);
  ctx.drawImage(sheet, frame * meta.frameWidth, a.row * meta.frameHeight, meta.frameWidth, meta.frameHeight, 0, 0, 64, 64);
  frame = (frame + 1) % a.frames;
  timer = setTimeout(tick, a.frameDurationMs);
}

// zones cliquables envoyées au processus principal (le reste de la fenêtre laisse passer les clics)
function sendRects() {
  const rects = [{ x: 74 + 24, y: 420 - 192 + 12, w: 192 - 48, h: 192 - 12 }];
  if (!bubble.classList.contains('hidden')) {
    const r = bubble.getBoundingClientRect();
    rects.push({ x: r.left, y: r.top, w: r.width, h: r.height + 12 });
  }
  window.bg.rects(rects);
}

function showBubble(kind) {
  mode = kind;
  bubble.classList.remove('hidden');
  form.classList.toggle('hidden', kind !== 'chat');
  sendRects();
}
function hideBubble() {
  if (mode === 'chat') window.bg.chatOpen(false);
  mode = null; bubble.classList.add('hidden'); link.classList.add('hidden');
  sendRects();
}
function setLink(l) {
  if (l && l.link) { link.textContent = `📖 Lire « ${l.linkTitle} »`; link.dataset.url = l.link; link.classList.remove('hidden'); }
  else link.classList.add('hidden');
}

function showTip(text) {
  if (mode === 'chat') return;
  clearTimeout(tipTimer);
  msg.textContent = text; setLink(null); showBubble('tip');
  tipTimer = setTimeout(() => { if (mode === 'tip') hideBubble(); }, 8000);
}
function openChat() {
  clearTimeout(tipTimer);
  if (mode !== 'chat') {
    msg.innerHTML = '';
    const s = document.createElement('span'); s.className = 'who'; s.textContent = 'Baby Globe : ';
    msg.append(s, 'Que veux-tu savoir sur Wikipédia ou les projets Wikimedia ?');
    setLink(null);
  }
  showBubble('chat'); window.bg.chatOpen(true);
  setTimeout(() => q.focus(), 50);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const question = q.value.trim(); if (!question) return;
  q.value = ''; q.disabled = true;
  msg.innerHTML = '';
  const you = document.createElement('div'); you.textContent = '« ' + question + ' »';
  const th = document.createElement('div'); th.className = 'thinking'; th.textContent = 'Je cherche dans Wikipédia…';
  msg.append(you, th); setLink(null); sendRects();
  const offStep = window.bg.onStep(step => { th.textContent = step; sendRects(); });
  const res = await window.bg.ask(question);
  offStep();
  th.className = ''; th.textContent = res.text;
  setLink(res); playSoundLogo(res); q.disabled = false; q.focus(); document.getElementById('inner').scrollTop = 0; sendRects();
});
q.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideBubble(); });
document.getElementById('close').addEventListener('click', hideBubble);
link.addEventListener('click', (e) => { e.preventDefault(); if (link.dataset.url) window.bg.openLink(link.dataset.url); });

// Logo sonore Wikimedia (1 s) : seul, après la réponse, 250 ms de silence avant, sans modification.
const soundLogo = new Audio('../assets/soundlogo.wav');
let soundEnabled = true;
window.bg.on('settings', (st) => { soundEnabled = st.sound !== false; });
function playSoundLogo(res) {
  if (!soundEnabled || !res || !res.link) return;
  setTimeout(() => { soundLogo.currentTime = 0; soundLogo.volume = 1; soundLogo.play().catch(() => {}); }, 300);
}

// clic = ouvrir la bulle ; glisser = déplacer Baby Globe
let down = null, dragging = false, woke = false;
canvas.addEventListener('mousedown', async (e) => {
  down = { x: e.clientX, y: e.clientY }; dragging = false; woke = false;
  woke = await window.bg.activity();      // s'il dormait, ce clic le réveille
});
window.addEventListener('mousemove', (e) => {
  if (!down || dragging) return;
  if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 5) {
    dragging = true; canvas.style.cursor = 'grabbing'; window.bg.dragStart({ x: down.x, y: down.y });
  }
});
window.addEventListener('mouseup', () => {
  if (!down) return;
  if (dragging) { window.bg.dragEnd(); canvas.style.cursor = 'grab'; }
  else if (woke) { showTip('Hein ? Je ne dormais pas, je réfléchissais !'); }
  else { mode === 'chat' ? hideBubble() : openChat(); }
  down = null; dragging = false;
});

window.bg.on('anim', play);
window.bg.on('facing', (d) => canvas.classList.toggle('flip', d < 0));
window.bg.on('open-chat', openChat);
window.bg.on('tip', () => showTip(TIPS[1 + Math.floor(Math.random() * (TIPS.length - 1))]));

init();

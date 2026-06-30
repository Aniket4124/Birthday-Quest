'use strict';

// ========== GAME STATE ==========
const STATE = {
  currentScreen: 'intro',
  vaultDigits: [],
  easterEggsFound: [],
  level1Complete: false,
  level2Complete: false,
  level3Complete: false,
  level4Complete: false,
  level5Complete: false,
  candlesOut: 0,
  totalCandles: 5,
};

const VAULT_CODE = '7259';
const VAULT_DIGITS_ARR = ['7', '2', '5', '9'];

function saveProgress() {
  try { localStorage.setItem('bdayquest_aviii', JSON.stringify(STATE)); } catch(e) {}
}
function loadProgress() {
  try {
    const s = localStorage.getItem('bdayquest_aviii');
    if (s) Object.assign(STATE, JSON.parse(s));
  } catch(e) {}
}

// ========== SCREEN TRANSITIONS ==========
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => {
    s.classList.remove('active');
    s.style.pointerEvents = 'none';
  });
  const screen = document.getElementById('screen-' + id);
  if (screen) {
    screen.classList.add('active');
    screen.style.pointerEvents = 'all';
    screen.scrollTop = 0;
    STATE.currentScreen = id;
    saveProgress();
  }
}

// ========== PARTICLE BACKGROUND ==========
(function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];
  let W, H;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function makeParticle() {
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 2 + 0.5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -Math.random() * 0.4 - 0.1,
      alpha: Math.random() * 0.5 + 0.1,
      color: Math.random() > 0.5 ? '#ffd700' : '#ffffff',
    };
  }
  for (let i = 0; i < 100; i++) particles.push(makeParticle());

  function tick() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach((p, i) => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      p.x += p.vx; p.y += p.vy;
      if (p.y < -10 || p.x < -10 || p.x > W + 10) particles[i] = makeParticle();
    });
    requestAnimationFrame(tick);
  }
  tick();
})();

// ========== AUDIO ==========
let audioCtx = null;
let musicInterval = null;
let musicOn = false;

function getAudioCtx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
  }
  return audioCtx;
}

function playTone(freq, duration, when, type = 'sine', vol = 0.06) {
  try {
    const ctx = getAudioCtx(); if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.value = freq; osc.type = type;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.05);
    gain.gain.linearRampToValueAtTime(0, when + duration - 0.05);
    osc.start(when); osc.stop(when + duration);
  } catch(e) {}
}

function playChime(freqs, delay = 0) {
  try {
    const ctx = getAudioCtx(); if (!ctx) return;
    const now = ctx.currentTime + delay;
    freqs.forEach((f, i) => playTone(f, 0.4, now + i * 0.15));
  } catch(e) {}
}

const MELODY = [523, 587, 659, 698, 784, 659, 587, 523, 587, 659, 784, 880, 784, 698, 659, 523];
let melodyIdx = 0;

function toggleMusic() {
  musicOn = !musicOn;
  const btn = document.getElementById('musicToggle');
  if (btn) { btn.classList.toggle('muted', !musicOn); btn.textContent = musicOn ? '♪' : '♩'; }
  if (musicOn) {
    if (!musicInterval) musicInterval = setInterval(() => {
      if (!musicOn) return;
      try {
        const ctx = getAudioCtx(); if (!ctx) return;
        playTone(MELODY[melodyIdx % MELODY.length], 0.35, ctx.currentTime, 'sine', 0.04);
        melodyIdx++;
      } catch(e) {}
    }, 500);
  } else {
    if (musicInterval) { clearInterval(musicInterval); musicInterval = null; }
  }
}

function playSFX(type) {
  try {
    const ctx = getAudioCtx(); if (!ctx) return;
    const now = ctx.currentTime;
    if (type === 'flip')    playTone(440, 0.1, now, 'sine', 0.07);
    else if (type === 'match')   playChime([523, 659, 784]);
    else if (type === 'error')   playTone(200, 0.3, now, 'sawtooth', 0.05);
    else if (type === 'success') playChime([523, 659, 784, 1047]);
    else if (type === 'star')    playChime([880, 1047, 1319]);
    else if (type === 'key')     playTone(600, 0.08, now, 'sine', 0.06);
    else if (type === 'unlock')  [523,659,784,1047,1319].forEach((f,i) => playTone(f, 0.3, now + i*0.1, 'sine', 0.09));
    else if (type === 'candle')  playTone(300, 0.2, now, 'triangle', 0.07);
  } catch(e) {}
}

// ========== TYPEWRITER ==========
function animateTypewriter(el, text, speed, cb) {
  el.textContent = '';
  let i = 0;
  const timer = setInterval(() => {
    if (i < text.length) { el.textContent += text[i++]; }
    else { clearInterval(timer); if (cb) setTimeout(cb, 300); }
  }, speed);
}

// ========== TOAST ==========
function showToast(msg) {
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:rgba(255,215,0,0.15);border:1px solid rgba(255,215,0,0.4);color:#ffd700;padding:10px 24px;border-radius:30px;font-size:14px;font-weight:600;z-index:9999;backdrop-filter:blur(10px);text-align:center;max-width:90vw;';
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ========== EASTER EGGS ==========
function setupEasterStars() {
  document.querySelectorAll('.easter-star').forEach(star => {
    const level = parseInt(star.dataset.level);
    if (STATE.easterEggsFound.includes(level)) star.classList.add('found');
    star.addEventListener('click', () => {
      if (STATE.easterEggsFound.includes(level)) return;
      STATE.easterEggsFound.push(level);
      star.classList.add('found');
      playSFX('star');
      saveProgress();
      showToast('⭐ Hidden star found! ' + STATE.easterEggsFound.length + '/5 collected!');
      if (STATE.easterEggsFound.length === 5) setTimeout(showSecretEnding, 800);
    });
  });
}

function showSecretEnding() {
  const el = document.getElementById('secretEnding');
  if (el) { el.style.display = 'block'; el.scrollIntoView({ behavior: 'smooth' }); playSFX('unlock'); }
}

// ========== SUCCESS MODAL ==========
function showSuccessModal(badge, title, msg, digit, nextFn) {
  const modal = document.getElementById('successModal');
  document.getElementById('modalBadge').textContent = badge;
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalMsg').textContent = msg;
  const dr = document.getElementById('digitReveal');
  if (digit !== null) {
    dr.style.display = 'block';
    document.getElementById('bigDigit').textContent = digit;
  } else { dr.style.display = 'none'; }
  modal.style.display = 'flex';
  playSFX('success');
  const old = document.getElementById('modalContinueBtn');
  const nb = old.cloneNode(true);
  old.parentNode.replaceChild(nb, old);
  nb.addEventListener('click', () => { modal.style.display = 'none'; if (nextFn) nextFn(); });
}

// ========== INTRO ==========
const INTRO_TITLE = 'A very special birthday message\nhas been encrypted.';
const INTRO_SUBS = ['Only the birthday person can unlock it.', 'Complete 5 levels to reveal the secret.'];

function initIntro() {
  const title = document.getElementById('introTitle');
  const sub1 = document.getElementById('introSub1');
  const sub2 = document.getElementById('introSub2');
  sub1.style.opacity = '0'; sub2.style.opacity = '0';
  sub1.style.transition = 'opacity 0.8s'; sub2.style.transition = 'opacity 0.8s';
  setTimeout(() => {
    animateTypewriter(title, INTRO_TITLE, 40, () => {
      sub1.textContent = INTRO_SUBS[0];
      requestAnimationFrame(() => requestAnimationFrame(() => { sub1.style.opacity = '1'; }));
      setTimeout(() => {
        sub2.textContent = INTRO_SUBS[1];
        requestAnimationFrame(() => requestAnimationFrame(() => { sub2.style.opacity = '1'; }));
      }, 800);
    });
  }, 400);
}

document.getElementById('startBtn').addEventListener('click', () => {
  playSFX('success');
  startLoading();
});
document.getElementById('musicToggle').addEventListener('click', toggleMusic);

// ========== LOADING ==========
const LOADING_MSGS = [
  'Initializing Birthday Quest...',
  'Verifying birthday person...',
  'Decrypting secret message...',
  'Loading Aviii\'s memories...',
  'All systems ready! 🎉'
];

function startLoading() {
  showScreen('loading');
  const text = document.getElementById('loadingText');
  const bar = document.getElementById('loadingBar');
  let step = 0;
  const advance = () => {
    if (step < LOADING_MSGS.length) {
      text.textContent = LOADING_MSGS[step];
      bar.style.width = ((step + 1) / LOADING_MSGS.length * 100) + '%';
      step++;
      setTimeout(advance, 550 + Math.random() * 350);
    } else { setTimeout(() => { initLevel1(); showScreen('level1'); }, 400); }
  };
  setTimeout(advance, 200);
}

// ========== LEVEL 1: MEMORY MATCH ==========
// Aviii's personalized pairs: tree, birds, ice cream, laptop
const MEMORY_PAIRS = [
  { emoji: '🌳', label: 'Tree' },
  { emoji: '🐦', label: 'Birds' },
  { emoji: '🍦', label: 'Ice Cream' },
  { emoji: '💻', label: 'Laptop' },
];

let memState = { cards: [], flipped: [], matched: 0, locked: false };

function initLevel1() {
  memState = { cards: [], flipped: [], matched: 0, locked: false };
  document.getElementById('pairsFound').textContent = '0';
  const pairs = [...MEMORY_PAIRS, ...MEMORY_PAIRS];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  const grid = document.getElementById('memoryGrid');
  grid.innerHTML = '';
  pairs.forEach((pair) => {
    const card = document.createElement('div');
    card.className = 'memory-card';
    card.innerHTML = `
      <div class="card-face card-back"></div>
      <div class="card-face card-front">
        <div class="card-emoji">${pair.emoji}</div>
        <div class="card-label">${pair.label}</div>
      </div>`;
    card.dataset.emoji = pair.emoji;
    card.addEventListener('click', () => onMemoryClick(card));
    grid.appendChild(card);
    memState.cards.push(card);
  });
}

function onMemoryClick(card) {
  if (memState.locked || card.classList.contains('flipped') || card.classList.contains('matched')) return;
  if (memState.flipped.length >= 2) return;
  playSFX('flip');
  card.classList.add('flipped');
  memState.flipped.push(card);
  if (memState.flipped.length === 2) { memState.locked = true; setTimeout(checkMatch, 900); }
}

function checkMatch() {
  const [a, b] = memState.flipped;
  if (a.dataset.emoji === b.dataset.emoji) {
    a.classList.add('matched'); b.classList.add('matched');
    memState.matched++;
    document.getElementById('pairsFound').textContent = memState.matched;
    playSFX('match');
    if (memState.matched === 4) {
      STATE.level1Complete = true; saveProgress();
      setTimeout(() => showSuccessModal('🏆', 'MEMORY KEEPER BADGE UNLOCKED!',
        'You remember everything perfectly! First vault digit revealed. 🌟',
        7, () => { initLevel2(); showScreen('level2'); }), 500);
    }
  } else {
    setTimeout(() => { a.classList.remove('flipped'); b.classList.remove('flipped'); }, 100);
    playSFX('error');
  }
  memState.flipped = []; memState.locked = false;
}

// ========== LEVEL 2: TAP-TO-PLACE PUZZLE ==========
// Tap-based for mobile + desktop compatibility
const PUZZLE_PIECES = [
  { id: 0, emoji: '🌟', label: 'Wish' },
  { id: 1, emoji: '💛', label: 'Joy' },
  { id: 2, emoji: '🎉', label: 'Party' },
  { id: 3, emoji: '🌸', label: 'Beauty' },
  { id: 4, emoji: '💫', label: 'Magic' },
  { id: 5, emoji: '🎂', label: 'Birthday' },
  { id: 6, emoji: '🎵', label: 'Music' },
  { id: 7, emoji: '💝', label: 'Love' },
  { id: 8, emoji: '✨', label: 'Sparkle' },
];

let puzzleState = { board: Array(9).fill(null), placed: 0, selectedPiece: null };

function initLevel2() {
  puzzleState = { board: Array(9).fill(null), placed: 0, selectedPiece: null };
  renderPuzzleBoard();
  renderPuzzleTray([...PUZZLE_PIECES].sort(() => Math.random() - 0.5));
}

function renderPuzzleBoard() {
  const board = document.getElementById('puzzleBoard');
  board.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.className = 'puzzle-cell' + (puzzleState.board[i] !== null ? ' filled' : '');
    cell.dataset.cellIdx = i;
    if (puzzleState.board[i] !== null) {
      const p = PUZZLE_PIECES[puzzleState.board[i]];
      cell.innerHTML = `<span style="font-size:30px">${p.emoji}</span>`;
    } else {
      cell.innerHTML = `<span class="cell-number">${i+1}</span>`;
    }
    cell.addEventListener('click', () => onCellClick(i));
    // Drag/drop desktop
    cell.addEventListener('dragover', e => { e.preventDefault(); cell.classList.add('drop-target'); });
    cell.addEventListener('dragleave', () => cell.classList.remove('drop-target'));
    cell.addEventListener('drop', e => {
      e.preventDefault(); cell.classList.remove('drop-target');
      const pid = parseInt(e.dataTransfer.getData('text/plain'));
      if (!isNaN(pid) && puzzleState.board[i] === null) placePiece(pid, i);
    });
    board.appendChild(cell);
  }
}

function onCellClick(cellIdx) {
  if (puzzleState.selectedPiece === null) return;
  if (puzzleState.board[cellIdx] !== null) return;
  placePiece(puzzleState.selectedPiece, cellIdx);
  puzzleState.selectedPiece = null;
  document.querySelectorAll('.puzzle-piece').forEach(p => p.classList.remove('selected'));
}

function renderPuzzleTray(pieces) {
  const tray = document.getElementById('puzzleTray');
  tray.innerHTML = '';
  pieces.forEach(p => {
    if (puzzleState.board.includes(p.id)) return;
    const el = document.createElement('div');
    el.className = 'puzzle-piece';
    el.draggable = true;
    el.dataset.pieceId = p.id;
    el.innerHTML = `<span style="font-size:28px">${p.emoji}</span><div class="piece-label">${p.label}</div>`;
    // Tap to select
    el.addEventListener('click', () => {
      document.querySelectorAll('.puzzle-piece').forEach(x => x.classList.remove('selected'));
      if (puzzleState.selectedPiece === p.id) {
        puzzleState.selectedPiece = null;
      } else {
        puzzleState.selectedPiece = p.id;
        el.classList.add('selected');
      }
    });
    // Desktop drag
    el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', String(p.id)); el.classList.add('dragging'); });
    el.addEventListener('dragend', () => el.classList.remove('dragging'));
    tray.appendChild(el);
  });
}

function placePiece(pieceId, cellIdx) {
  puzzleState.board[cellIdx] = pieceId;
  puzzleState.placed++;
  playSFX('flip');
  renderPuzzleBoard();
  renderPuzzleTray(PUZZLE_PIECES);
  if (puzzleState.placed === 9) {
    STATE.level2Complete = true; saveProgress(); playSFX('match');
    setTimeout(() => showSuccessModal('📸', 'Puzzle Complete!',
      '"Every picture tells a story — this one happens to be one of my favourites." 💛',
      2, () => { initLevel3(); showScreen('level3'); }), 400);
  }
}

document.getElementById('shuffleBtn').addEventListener('click', () => {
  puzzleState.selectedPiece = null;
  renderPuzzleTray([...PUZZLE_PIECES].sort(() => Math.random() - 0.5));
  playSFX('flip');
});

// ========== LEVEL 3: CATCH STARS ==========
let G = {
  running: false, stars: 0, lives: 3, dodged: 0,
  basketX: 200, objects: [], lastSpawn: 0,
  spawnRate: 1400, speed: 1.8,
  keys: { left: false, right: false },
  leftHeld: false, rightHeld: false,
  animFrame: null,
};

const CW = 400, CH = 400;

function initLevel3() {
  G = { running: false, stars: 0, lives: 3, dodged: 0,
    basketX: CW/2 - 35, objects: [], lastSpawn: 0,
    spawnRate: 1400, speed: 1.8,
    keys: { left: false, right: false },
    leftHeld: false, rightHeld: false, animFrame: null };
  updateHUD3();
  const ov = document.getElementById('gameOverlay');
  ov.innerHTML = '<p>Use buttons below or arrow keys to move</p><button class="btn-gold" id="startGameBtn">▶ Start Game</button>';
  ov.classList.remove('hidden');
  document.getElementById('startGameBtn').addEventListener('click', () => {
    ov.classList.add('hidden');
    startGame3();
  });
}

function updateHUD3() {
  document.getElementById('starCount').textContent = G.stars;
  document.getElementById('livesCount').textContent = G.lives;
  document.getElementById('cloudDodged').textContent = G.dodged;
}

function startGame3() {
  G.running = true;
  const canvas = document.getElementById('gameCanvas');
  canvas.width = CW; canvas.height = CH;
  gameLoop3(canvas.getContext('2d'), Date.now());
}

function gameLoop3(ctx, lastTime) {
  if (!G.running) return;
  const now = Date.now();

  // Move basket
  const speed = 5;
  if (G.keys.left || G.leftHeld) G.basketX = Math.max(0, G.basketX - speed);
  if (G.keys.right || G.rightHeld) G.basketX = Math.min(CW - 70, G.basketX + speed);

  // Spawn
  if (now - G.lastSpawn > G.spawnRate) {
    const isStar = Math.random() > 0.3;
    G.objects.push({ x: Math.random() * (CW - 30) + 15, y: -30,
      type: isStar ? 'star' : 'cloud', speed: G.speed + Math.random() * 1.2, size: isStar ? 20 : 36 });
    G.lastSpawn = now;
    G.spawnRate = Math.max(600, G.spawnRate - 10);
    G.speed = Math.min(4.5, G.speed + 0.02);
  }

  // Update
  G.objects = G.objects.filter(obj => {
    obj.y += obj.speed;
    const bx = G.basketX, by = CH - 55;
    if (obj.y + obj.size/2 > by && obj.y < by + 40 && obj.x > bx - 10 && obj.x < bx + 80) {
      if (obj.type === 'star') {
        G.stars++; playSFX('flip'); updateHUD3();
        if (G.stars >= 20) {
          G.running = false; STATE.level3Complete = true; saveProgress();
          showSuccessModal('⭐', 'Star Collector!',
            '"You\'ve collected enough birthday magic, Aviii! ✨"',
            5, () => { initLevel4(); showScreen('level4'); });
          return false;
        }
      } else {
        G.lives--; playSFX('error'); updateHUD3();
        if (G.lives <= 0) { G.running = false; showGameOver3(); }
      }
      return false;
    }
    if (obj.y > CH + 30) { if (obj.type === 'cloud') { G.dodged++; updateHUD3(); } return false; }
    return true;
  });

  // Draw
  ctx.clearRect(0, 0, CW, CH);
  // Starfield
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 30; i++) {
    ctx.beginPath();
    ctx.arc((i * 137 + 50) % CW, (i * 89 + now * 0.005) % CH, 1, 0, Math.PI*2);
    ctx.fill();
  }
  // Objects
  G.objects.forEach(obj => {
    ctx.font = obj.size + 'px serif';
    ctx.textAlign = 'center';
    ctx.fillText(obj.type === 'star' ? '⭐' : '☁️', obj.x, obj.y);
  });
  // Basket
  const bx = G.basketX;
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(bx + 35, CH - 63, 26, Math.PI, 0); ctx.stroke();
  const grad = ctx.createLinearGradient(bx, CH-55, bx, CH-20);
  grad.addColorStop(0, '#8B4513'); grad.addColorStop(1, '#5C2A00');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(bx + 5, CH - 55); ctx.lineTo(bx, CH - 20);
  ctx.lineTo(bx + 70, CH - 20); ctx.lineTo(bx + 65, CH - 55);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,0,0.3)'; ctx.lineWidth = 1;
  for (let wi = 0; wi < 4; wi++) {
    ctx.beginPath(); ctx.moveTo(bx, CH - 49 + wi * 8);
    ctx.lineTo(bx + 70, CH - 49 + wi * 8); ctx.stroke();
  }

  G.animFrame = requestAnimationFrame(() => gameLoop3(ctx, now));
}

function showGameOver3() {
  const ov = document.getElementById('gameOverlay');
  ov.classList.remove('hidden');
  ov.innerHTML = `<p style="color:#ff8080;font-size:20px;font-weight:800">Game Over!</p>
    <p style="color:rgba(255,255,255,0.6)">Collected ${G.stars}/20 stars. Try again!</p>
    <button class="btn-gold" id="retryBtn">↺ Try Again</button>`;
  document.getElementById('retryBtn').addEventListener('click', () => { initLevel3(); setTimeout(() => { document.getElementById('gameOverlay').classList.add('hidden'); startGame3(); }, 100); });
}

// Keyboard controls
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') G.keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd') G.keys.right = true;
});
document.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') G.keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd') G.keys.right = false;
});

// Mobile button controls — hold down
function setupMobileControls() {
  const lBtn = document.getElementById('ctrlLeft');
  const rBtn = document.getElementById('ctrlRight');
  if (!lBtn || !rBtn) return;

  // Touch hold
  ['touchstart', 'mousedown'].forEach(ev => {
    lBtn.addEventListener(ev, e => { e.preventDefault(); G.leftHeld = true; }, { passive: false });
    rBtn.addEventListener(ev, e => { e.preventDefault(); G.rightHeld = true; }, { passive: false });
  });
  ['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(ev => {
    lBtn.addEventListener(ev, () => { G.leftHeld = false; });
    rBtn.addEventListener(ev, () => { G.rightHeld = false; });
  });
}
setupMobileControls();

// Touch swipe on game area
const gameArea = document.getElementById('gameArea');
let touchStartX = null;
gameArea.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
gameArea.addEventListener('touchmove', e => {
  if (touchStartX === null) return;
  const dx = e.touches[0].clientX - touchStartX;
  G.basketX = Math.max(0, Math.min(CW - 70, G.basketX + dx * 0.6));
  touchStartX = e.touches[0].clientX;
}, { passive: true });
gameArea.addEventListener('touchend', () => { touchStartX = null; }, { passive: true });

// ========== LEVEL 4: QUIZ — PERSONALIZED FOR AVIII ==========
const QUESTIONS = [
  {
    q: '🍖 What is your favourite dish?',
    options: ['Paneer Butter Masala 🧀', 'Mutton 🍖', 'Biryani 🍚', 'Pasta 🍝'],
    correct: 1,
  },
  {
    q: '📍 Your favourite place to visit in Pune?',
    options: ['Shaniwar Wada 🏰', 'Arai 🌿', 'MG Road 🛍️', 'Sinhagad Fort ⛰️'],
    correct: 1,
  },
  {
    q: '😏 What does your bestie call you instead of "cutie"?',
    options: ['Sunshine ☀️', 'Cupcake 🧁', 'Babe 💅', 'Mutton Biryani 🍖'],
    correct: 3,
  },
  {
    q: '🥺 Be honest — how much are you missing your bestie right now?',
    options: ['A little 🤏', "I'll hug you! 🤗", "I'll kiss you! 😘", 'Something special 🌟'],
    correct: 3,
  },
  {
    q: '🙈 Okay final question — do you wanna meet?',
    options: ['Maybe later 😴', 'Not really 🙃', 'Let me think... 🤔', 'YESSSSSSSSSSSS!!! 🎉'],
    correct: 3,
  },
];

let quizState = { currentQ: 0, answered: false };

function initLevel4() {
  quizState = { currentQ: 0, answered: false };
  renderQuestion();
}

function renderQuestion() {
  const q = QUESTIONS[quizState.currentQ];
  document.getElementById('questionText').textContent = q.q;
  document.getElementById('qNum').textContent = quizState.currentQ + 1;
  document.getElementById('quizProgress').style.width = ((quizState.currentQ + 1) / QUESTIONS.length * 100) + '%';
  quizState.answered = false;
  const grid = document.getElementById('optionsGrid');
  grid.innerHTML = '';
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => onAnswer(btn, i, q.correct));
    grid.appendChild(btn);
  });
}

function onAnswer(btn, idx, correct) {
  if (quizState.answered) return;
  quizState.answered = true;
  playSFX('match');
  btn.classList.add('selected');
  if (idx === correct) {
    btn.classList.add('correct');
    showToast('✅ Correct! 😄');
  } else {
    btn.classList.add('wrong');
    const correctBtn = document.querySelectorAll('.option-btn')[correct];
    if (correctBtn) correctBtn.classList.add('correct');
    showToast('Haha, that\'s okay! 😂');
  }
  setTimeout(() => {
    quizState.currentQ++;
    if (quizState.currentQ >= QUESTIONS.length) {
      STATE.level4Complete = true; saveProgress();
      showSuccessModal('🧠', 'Quiz Complete!',
        '"You know yourself pretty well, Aviii 😉\nAnd honestly... you\'re absolutely adorable." 💛',
        9, () => { initLevel5(); showScreen('level5'); });
    } else { renderQuestion(); }
  }, 900);
}

// ========== LEVEL 5: VAULT ==========
let vaultInput = '';

function initLevel5() {
  vaultInput = '';
  updateVaultDisplay();
  const hint = document.getElementById('vaultHint');
  hint.textContent = ''; hint.className = 'vault-hint';
  document.getElementById('vaultDoor').classList.remove('open', 'shake');
  // Reveal all collected digits
  VAULT_DIGITS_ARR.forEach((d, i) => {
    const el = document.querySelector(`.clue-digit[data-digit="${i}"]`);
    if (el) { el.textContent = d; el.classList.add('revealed'); }
  });
}

function updateVaultDisplay() {
  const d = document.getElementById('keypadDisplay');
  let str = '';
  for (let i = 0; i < 4; i++) { str += (vaultInput[i] ? '●' : '_'); if (i < 3) str += ' '; }
  d.textContent = str;
}

document.querySelectorAll('.key-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const val = btn.dataset.val;
    playSFX('key');
    if (val === 'clear') { vaultInput = vaultInput.slice(0, -1); }
    else if (val === 'enter') { checkVault(); return; }
    else if (vaultInput.length < 4) {
      vaultInput += val;
      if (vaultInput.length === 4) setTimeout(checkVault, 200);
    }
    updateVaultDisplay();
  });
});

function checkVault() {
  const hint = document.getElementById('vaultHint');
  if (vaultInput === VAULT_CODE) {
    playSFX('unlock');
    document.getElementById('vaultDoor').classList.add('open');
    hint.textContent = '✅ ACCESS GRANTED! Welcome, Aviii! 🎉';
    hint.className = 'vault-hint success';
    const burst = document.createElement('div');
    burst.className = 'golden-burst';
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 1500);
    STATE.level5Complete = true; saveProgress();
    setTimeout(() => { initFinal(); showScreen('final'); }, 1800);
  } else {
    playSFX('error');
    hint.textContent = '❌ Wrong code! Check your digits above.';
    hint.className = 'vault-hint error';
    const door = document.getElementById('vaultDoor');
    door.classList.add('shake');
    setTimeout(() => door.classList.remove('shake'), 500);
    vaultInput = ''; updateVaultDisplay();
    setTimeout(() => { hint.textContent = ''; hint.className = 'vault-hint'; }, 2500);
  }
}

// ========== FINAL SCREEN ==========
const FINAL_MSG = `Happy Birthday, Aviii ❤️

This wasn't just a game.

Every puzzle,
every clue,
every memory,

was a reminder of how truly special you are.

Thank you for being part of my life.

I love you, bestie. 💛`;

function initFinal() {
  const el = document.getElementById('finalMessage');
  el.textContent = '';
  startConfetti();
  initSlideshow();
  initEnvelope();
  initCake();
  setupAudio();
  if (STATE.easterEggsFound.length === 5) setTimeout(showSecretEnding, 2000);
  setTimeout(() => animateTypewriter(el, FINAL_MSG, 38, () => playSFX('success')), 700);
}

// ========== CONFETTI ==========
function startConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  window.addEventListener('resize', resize); resize();
  const colors = ['#ffd700','#ff6eb4','#b14fff','#00e676','#40c4ff','#ff5252','#ff9de2'];
  const pieces = Array.from({ length: 100 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height - canvas.height,
    w: Math.random() * 10 + 5, h: Math.random() * 6 + 3,
    color: colors[Math.floor(Math.random() * colors.length)],
    vx: (Math.random() - 0.5) * 2.5, vy: Math.random() * 3 + 1,
    angle: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 0.15, alpha: 1,
  }));
  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
      ctx.globalAlpha = p.alpha; ctx.fillStyle = p.color;
      ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h); ctx.restore();
      p.x += p.vx; p.y += p.vy; p.angle += p.spin;
      if (p.y > canvas.height) { p.y = -20; p.x = Math.random() * canvas.width; p.alpha = 1; }
      if (frame > 250) p.alpha = Math.max(0, p.alpha - 0.004);
    });
    frame++; requestAnimationFrame(draw);
  }
  draw();
}

// ========== SLIDESHOW ==========
let slideIdx = 0;
function initSlideshow() {
  const slides = document.querySelectorAll('.slide');
  const dots = document.getElementById('slideDots');
  if (!dots) return;
  dots.innerHTML = '';
  slides.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.className = 'dot' + (i === 0 ? ' active' : '');
    dot.addEventListener('click', () => goToSlide(i));
    dots.appendChild(dot);
  });
  document.getElementById('prevSlide').addEventListener('click', () => goToSlide((slideIdx - 1 + slides.length) % slides.length));
  document.getElementById('nextSlide').addEventListener('click', () => goToSlide((slideIdx + 1) % slides.length));
  setInterval(() => goToSlide((slideIdx + 1) % slides.length), 4500);
}
function goToSlide(idx) {
  const slides = document.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.dot');
  if (!slides[slideIdx]) return;
  slides[slideIdx].classList.remove('active'); dots[slideIdx].classList.remove('active');
  slideIdx = idx;
  slides[slideIdx].classList.add('active'); dots[slideIdx].classList.add('active');
}

// ========== AUDIO PLAYER ==========
function setupAudio() {
  const audio = document.getElementById('birthdayAudio');
  const btn = document.getElementById('audioPlayBtn');
  const waveform = document.getElementById('waveform');
  let playing = false;
  btn.addEventListener('click', () => {
    if (!playing) {
      audio.play().catch(() => showToast('🎙️ Add audio/voice.mp3 to play voice note!'));
      btn.textContent = '⏸'; waveform.classList.add('playing'); playing = true;
    } else {
      audio.pause(); btn.textContent = '▶'; waveform.classList.remove('playing'); playing = false;
    }
  });
  audio.addEventListener('ended', () => { btn.textContent = '▶'; waveform.classList.remove('playing'); playing = false; });
}

// ========== ENVELOPE ==========
function initEnvelope() {
  const env = document.getElementById('envelope');
  const letter = document.getElementById('letter');
  let opened = false;
  env.addEventListener('click', () => {
    if (opened) return;
    opened = true;
    env.classList.add('open');
    playSFX('match');
    setTimeout(() => { env.style.display = 'none'; letter.style.display = 'block'; }, 500);
  });
}

// ========== CAKE ==========
function initCake() {
  STATE.candlesOut = 0;
  document.querySelectorAll('.candle').forEach(candle => {
    candle.classList.remove('out');
    candle.addEventListener('click', () => {
      if (candle.classList.contains('out')) return;
      candle.classList.add('out');
      playSFX('candle');
      STATE.candlesOut++;
      if (STATE.candlesOut >= STATE.totalCandles) setTimeout(showWish, 500);
    });
  });
}

function showWish() {
  const wishDisplay = document.getElementById('wishDisplay');
  const cakeHint = document.getElementById('cakeHint');
  if (cakeHint) cakeHint.style.display = 'none';
  wishDisplay.style.display = 'block';
  wishDisplay.innerHTML = '<h3 style="color:#ffd700;font-size:28px;text-shadow:0 0 20px rgba(255,215,0,0.6)">✨ Make a Wish, Aviii! ✨</h3><p style="color:rgba(255,255,255,0.6);margin-top:10px">Close your eyes and wish for something wonderful... 🌟</p>';
  playSFX('unlock'); startConfetti();
  setTimeout(() => {
    wishDisplay.innerHTML += '<h3 style="color:#ffd700;font-size:26px;margin-top:24px;text-shadow:0 0 20px rgba(255,215,0,0.6)">🎂 Happy Birthday Aviii 🎂</h3>';
    const qc = document.getElementById('questComplete');
    if (qc) { qc.style.display = 'block'; setTimeout(() => qc.scrollIntoView({ behavior: 'smooth' }), 300); }
  }, 3000);
}

// ========== RESTART ==========
function restartGame() {
  try { localStorage.removeItem('bdayquest_aviii'); } catch(e) {}
  location.reload();
}
window.restartGame = restartGame;

// ========== INIT ==========
(function init() {
  loadProgress();
  setupEasterStars();
  initIntro();
  showScreen('intro');
})();

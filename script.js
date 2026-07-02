/* ==========================================================================
   BIRTHDAY SURPRISE — SCENE ORCHESTRATION
   Five scenes, driven by a tiny state machine. Each scene's entrance
   animation is triggered by goToScene(); interactive moments (envelope,
   gift) are wired independently below.
   ========================================================================== */
'use strict';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --------------------------------------------------------------------------
   Scene manager
   -------------------------------------------------------------------------- */
const SCENES = ['scene-loading', 'scene-envelope', 'scene-letter', 'scene-stadium', 'scene-finale'];
const threadFill = document.querySelector('.thread-indicator__fill');

function goToScene(id){
  SCENES.forEach(sceneId => {
    const el = document.getElementById(sceneId);
    if (!el) return;
    if (sceneId === id){
      el.classList.add('scene--active');
    } else {
      el.classList.remove('scene--active');
    }
  });

  const index = SCENES.indexOf(id);
  const progress = 100 - (index / (SCENES.length - 1)) * 100;
  if (threadFill) threadFill.style.strokeDashoffset = String(progress);

  onSceneEnter(id);
}

function onSceneEnter(id){
  if (id === 'scene-envelope') document.title = 'A Little Something Waits…';
  if (id === 'scene-letter') document.title = 'Read Me';
  if (id === 'scene-stadium') document.title = 'One More Gift…';
  if (id === 'scene-finale'){
    document.title = 'Happy Birthday 🎂';
    startFinale();
  }
}

/* ==========================================================================
   SCENE 1 — CINEMATIC LOADING
   ========================================================================== */
const TERMINAL_LINES = [
  'Preparing birthday.exe...',
  'Loading memories...',
  'Loading friendship archive...',
  'Checking friendship level...',
  'Finding the perfect surprise...',
  'Decrypting emotions...',
  'Finalizing...'
];

function typeLine(li, text, speed){
  return new Promise(resolve => {
    li.classList.add('cursor');
    let i = 0;
    if (prefersReducedMotion){
      li.textContent = text;
      li.classList.remove('cursor');
      li.classList.add('line--done');
      resolve();
      return;
    }
    const interval = setInterval(() => {
      li.textContent = text.slice(0, i + 1);
      i++;
      if (i >= text.length){
        clearInterval(interval);
        li.classList.remove('cursor');
        li.classList.add('line--done');
        resolve();
      }
    }, speed);
  });
}

async function runLoadingSequence(){
  const list = document.getElementById('terminal-lines');
  const progressFill = document.getElementById('terminal-progress-fill');
  const percentLabel = document.getElementById('terminal-percent');
  const glitch = document.getElementById('glitch-overlay');

  document.title = 'Loading…';

  for (let i = 0; i < TERMINAL_LINES.length; i++){
    const li = document.createElement('li');
    list.appendChild(li);

    const targetPercent = Math.round(((i + 1) / TERMINAL_LINES.length) * 100);
    progressFill.style.width = targetPercent + '%';
    percentLabel.textContent = targetPercent + '%';

    if (i === 2) document.title = 'Preparing Surprise…';

    await typeLine(li, TERMINAL_LINES[i], prefersReducedMotion ? 0 : 32);
    await wait(prefersReducedMotion ? 0 : 220);
  }

  // glitch flash just before ACCESS GRANTED
  if (!prefersReducedMotion){
    glitch.classList.add('is-active');
    await wait(500);
    glitch.classList.remove('is-active');
  }

  const finalLi = document.createElement('li');
  finalLi.textContent = 'ACCESS GRANTED ✅';
  finalLi.style.color = '#ffe9b8';
  list.appendChild(finalLi);
  document.title = 'Access Granted';

  await wait(700);
  goToScene('scene-envelope');
}

function wait(ms){ return new Promise(resolve => setTimeout(resolve, ms)); }

/* ==========================================================================
   SCENE 2 — ENVELOPE
   ========================================================================== */
const envelopeBtn = document.getElementById('envelope');

envelopeBtn.addEventListener('click', openEnvelope);
envelopeBtn.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' '){
    e.preventDefault();
    openEnvelope();
  }
});

let envelopeOpened = false;
function openEnvelope(){
  if (envelopeOpened) return;
  envelopeOpened = true;

  envelopeBtn.classList.add('is-open');
  envelopeBtn.setAttribute('aria-label', 'Envelope opened');

  setTimeout(() => {
    goToScene('scene-letter');
    const letterScene = document.querySelector('#scene-letter .desk-scene');
    letterScene.classList.add('zooming');
  }, prefersReducedMotion ? 200 : 1400);
}

/* ==========================================================================
   SCENE 3 — LETTER
   ========================================================================== */
document.getElementById('letter-continue').addEventListener('click', () => {
  goToScene('scene-stadium');
  runStadiumIntro();
});

/* ==========================================================================
   SCENE 4 — STADIUM
   ========================================================================== */
const giftWrap = document.getElementById('gift-wrap');
const giftBox = document.getElementById('gift-box');
const batReveal = document.getElementById('bat-reveal');
const stadiumMessage = document.getElementById('stadium-message');
const stadiumScene = document.querySelector('.stadium-scene');

let stadiumIntroPlayed = false;
function runStadiumIntro(){
  if (stadiumIntroPlayed) return;
  stadiumIntroPlayed = true;

  const giftHint = document.getElementById('gift-hint');

  if (prefersReducedMotion){
    // skip the fall animation entirely, drop straight into the resting pose
    giftBox.classList.add('is-dropped');
    giftHint.classList.add('is-visible');
    return;
  }

  // small beat before the drop starts, so the scene reads as "about to happen"
  setTimeout(() => {
    giftBox.classList.add('is-dropping');
  }, 250);

  giftBox.addEventListener('animationend', function onDropEnd(e){
    if (e.animationName !== 'gift-fall') return;
    giftBox.removeEventListener('animationend', onDropEnd);

    giftBox.classList.add('is-landed');
    stadiumScene.classList.add('is-shaking');
    setTimeout(() => stadiumScene.classList.remove('is-shaking'), 500);

    giftHint.classList.add('is-visible');
  });
}

let giftOpened = false;
giftBox.addEventListener('click', openGift);
giftBox.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' '){
    e.preventDefault();
    openGift();
  }
});

function openGift(){
  if (giftOpened) return;
  giftOpened = true;

  giftWrap.classList.add('is-open');
  giftBox.setAttribute('aria-label', 'Gift opened');

  spawnGoldParticles(giftWrap);
  flashStage();

  setTimeout(() => {
    batReveal.classList.add('is-visible');
  }, 350);

  setTimeout(() => {
    stadiumMessage.classList.add('is-visible');
  }, 900);
}

function spawnGoldParticles(container){
  const count = prefersReducedMotion ? 0 : 26;
  for (let i = 0; i < count; i++){
    const p = document.createElement('span');
    p.className = 'particle';
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
    const distance = 60 + Math.random() * 90;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 40;
    p.style.setProperty('--dx', dx + 'px');
    p.style.setProperty('--dy', dy + 'px');
    p.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.2)`, opacity: 0 }
      ],
      { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.22,1,.36,1)' }
    );
    container.appendChild(p);
    setTimeout(() => p.remove(), 1400);
  }
}

function flashStage(){
  let flashEl = document.querySelector('.stage-flash');
  if (!flashEl){
    flashEl = document.createElement('div');
    flashEl.className = 'stage-flash';
    document.body.appendChild(flashEl);
  }
  if (prefersReducedMotion) return;
  flashEl.classList.remove('is-flashing');
  // force reflow so the animation can restart
  void flashEl.offsetWidth;
  flashEl.classList.add('is-flashing');
}

document.getElementById('stadium-continue').addEventListener('click', () => {
  goToScene('scene-finale');
});

/* ==========================================================================
   SCENE 5 — FINALE (confetti + balloons already animate via CSS)
   ========================================================================== */
let finaleStarted = false;
const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');
let confettiParticles = [];
let confettiRunning = false;

function resizeCanvas(){
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);

const CONFETTI_COLORS = ['#c9a227', '#5c2a3e', '#d97757', '#f2cdb8', '#ffffff'];

function makeConfettiPiece(burst){
  return {
    x: Math.random() * canvas.width,
    y: burst ? canvas.height / 2 + (Math.random() - 0.5) * 60 : -20,
    vx: burst ? (Math.random() - 0.5) * 12 : (Math.random() - 0.5) * 1.5,
    vy: burst ? -Math.random() * 12 - 4 : Math.random() * 1.5 + 0.6,
    size: Math.random() * 6 + 4,
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    rotation: Math.random() * 360,
    spin: (Math.random() - 0.5) * 10,
    life: 0
  };
}

function stepConfetti(){
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  confettiParticles.forEach(p => {
    p.vy += 0.18; // gravity
    p.x += p.vx;
    p.y += p.vy;
    p.rotation += p.spin;
    p.life++;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  });

  confettiParticles = confettiParticles.filter(p => p.y < canvas.height + 40);

  // keep a gentle, continuous drift of confetti falling
  if (confettiRunning && confettiParticles.length < 60 && Math.random() < 0.5){
    confettiParticles.push(makeConfettiPiece(false));
  }

  requestAnimationFrame(stepConfetti);
}

function startFinale(){
  if (finaleStarted) return;
  finaleStarted = true;

  resizeCanvas();
  startBackgroundMusic();

  if (prefersReducedMotion){
    return; // skip particle simulation, static scene is already in place
  }

  // one-time burst
  for (let i = 0; i < 140; i++){
    confettiParticles.push(makeConfettiPiece(true));
  }
  confettiRunning = true;
  requestAnimationFrame(stepConfetti);
}

/* ---- background music ---- */
const bgMusic = document.getElementById('bg-music');
const musicToggle = document.getElementById('music-toggle');
const musicIcon = musicToggle ? musicToggle.querySelector('span') : null;
let musicMuted = false;

function startBackgroundMusic(){
  if (!bgMusic) return;
  bgMusic.volume = 0.55;
  // Called from the same click-driven chain as "Continue" on the stadium page,
  // so this still counts as a user gesture in most browsers' autoplay policy.
  bgMusic.play().catch(() => {
    // Autoplay was blocked — leave it paused; the toggle button still works
    // as a manual "play" the first time the person taps it.
  });
  updateMusicIcon();
}

if (musicToggle){
  musicToggle.addEventListener('click', () => {
    musicMuted = !musicMuted;
    bgMusic.muted = musicMuted;
    if (!musicMuted && bgMusic.paused){
      bgMusic.play().catch(() => {});
    }
    updateMusicIcon();
  });
}

function updateMusicIcon(){
  if (!musicToggle) return;
  const label = musicMuted ? 'Play background music' : 'Mute background music';
  musicToggle.setAttribute('aria-label', label);
  musicToggle.classList.toggle('is-muted', musicMuted);
  if (musicIcon) musicIcon.textContent = musicMuted ? '🔇' : '🔊';
}

/* ==========================================================================
   BOOT
   ========================================================================== */
runLoadingSequence();
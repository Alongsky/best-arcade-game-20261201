// Ember Drift — boot, game loop, state machine, collisions, and scoring.
// Pilot a skiff through a drifting ember field: collect ember orbs for points,
// dodge asteroids, ride escalating waves, and get paid for risk — near misses
// and combos multiply the score. Arrows/WASD steer, Space dashes, P pauses.

import { createSoundBank } from './audio.js';
import {
  createSkiff,
  updateSkiff,
  drawSkiff,
  tryDash,
  skiffIsInvulnerable,
  skiffDashFraction,
  SKIFF_RADIUS,
} from './player.js';
import {
  createAsteroidField,
  spawnAsteroid,
  spawnAsteroidAt,
  updateAsteroids,
  drawAsteroids,
  findAsteroidHit,
  removeRock,
  nearestRockGap,
} from './asteroids.js';
import {
  createOrbField,
  spawnOrb,
  spawnOrbAt,
  updateOrbs,
  drawOrbs,
  collectOrbAt,
} from './orbs.js';
import {
  createWaveDirector,
  waveOrbGoal,
  waveAsteroidInterval,
  waveAsteroidSpeed,
  waveClearBonus,
  startWave,
  bannerIsVisible,
} from './waves.js';
import {
  drawHud,
  drawBanner,
  drawFloatingTexts,
  drawTitleScreen,
  drawPauseOverlay,
  drawGameOverScreen,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const BEST_KEY = 'ember-drift-best';
const COMBO_WINDOW_SECONDS = 3;
const COMBO_MAX = 5;
const NEAR_MISS_PIXELS = 55;
const ORB_POINTS = 100;
const NEAR_MISS_POINTS = 25;

let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}

const sound = createSoundBank();
const input = { left: false, right: false, up: false, down: false };

const G = {
  mode: 'title', // title | playing | paused | gameover
  time: 0,
  score: 0,
  combo: 1,
  comboUntil: 0,
  finalScore: 0,
  isNewBest: false,
  shakeUntil: 0,
  shakeMag: 0,
  skiff: createSkiff(WIDTH, HEIGHT),
  rocks: createAsteroidField(),
  orbs: createOrbField(),
  waves: createWaveDirector(),
  floats: [],
  particles: [],
  stars: makeStars(),
  motes: makeMotes(),
};

function makeStars() {
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      r: 0.6 + Math.random() * 1.7,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.8,
      drift: 2 + Math.random() * 8,
    });
  }
  return stars;
}

function makeMotes() {
  const motes = [];
  for (let i = 0; i < 26; i++) {
    motes.push({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      r: 1 + Math.random() * 2.2,
      vy: -(8 + Math.random() * 18),
      sway: Math.random() * Math.PI * 2,
    });
  }
  return motes;
}

function seedBackdrop() {
  G.rocks = createAsteroidField();
  G.orbs = createOrbField();
  for (let i = 0; i < 3; i++) {
    spawnAsteroidAt(G.rocks, 180 + i * 420, 200 + (i % 2) * 320, -12 - i * 6, 8, 26 + i * 8);
  }
  for (let i = 0; i < 5; i++) {
    spawnOrbAt(G.orbs, 240 + i * 200, 300 + (i % 2) * 140);
  }
}

function startGame() {
  G.score = 0;
  G.combo = 1;
  G.comboUntil = 0;
  G.finalScore = 0;
  G.isNewBest = false;
  G.floats = [];
  G.particles = [];
  G.skiff = createSkiff(WIDTH, HEIGHT);
  G.rocks = createAsteroidField();
  G.orbs = createOrbField();
  G.waves = createWaveDirector();
  startWave(G.waves, 1, G.time);
  for (let i = 0; i < 4; i++) spawnOrb(G.orbs, WIDTH, HEIGHT);
  for (let i = 0; i < 2; i++) spawnAsteroid(G.rocks, WIDTH, HEIGHT, 1);
  G.mode = 'playing';
}

function endGame() {
  G.mode = 'gameover';
  G.finalScore = G.score;
  G.isNewBest = G.score > best && G.score > 0;
  if (G.isNewBest) {
    best = G.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Best score is a nicety; the game plays on without it.
    }
  }
  sound.gameOver();
}

function addFloat(x, y, text, color, size) {
  G.floats.push({ x, y, text, color, size: size || 20, until: G.time + 1.1, life: 1.1 });
}

function spawnBurst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    G.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

function updateParticles(dt) {
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2.5 * dt);
    p.vy *= Math.exp(-2.5 * dt);
    p.life -= dt;
    if (p.life <= 0) G.particles.splice(i, 1);
  }
  for (let i = G.floats.length - 1; i >= 0; i--) {
    if (G.floats[i].until <= G.time) G.floats.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBackground(now, dt) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#0a0e1e');
  sky.addColorStop(0.55, '#160a18');
  sky.addColorStop(1, '#05070d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const nebulae = [
    { x: WIDTH * 0.2, y: HEIGHT * 0.2, r: 420, color: 'rgba(255, 120, 30, 0.10)' },
    { x: WIDTH * 0.85, y: HEIGHT * 0.3, r: 380, color: 'rgba(90, 60, 200, 0.12)' },
    { x: WIDTH * 0.6, y: HEIGHT * 0.9, r: 460, color: 'rgba(20, 140, 140, 0.08)' },
  ];
  for (const n of nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of G.stars) {
    s.x -= s.drift * dt;
    if (s.x < 0) s.x = WIDTH;
    const tw = 0.45 + 0.55 * Math.sin(now * s.speed + s.phase);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const m of G.motes) {
    m.y += m.vy * dt;
    m.sway += dt * 1.4;
    if (m.y < -10) {
      m.y = HEIGHT + 10;
      m.x = Math.random() * WIDTH;
    }
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(m.sway);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(m.x + Math.sin(m.sway) * 8, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function updatePlaying(dt, now) {
  const skiff = G.skiff;
  updateSkiff(skiff, input, dt, now, WIDTH, HEIGHT);
  if (skiff.thrusting) {
    const backX = skiff.x - Math.cos(skiff.angle) * 16;
    const backY = skiff.y - Math.sin(skiff.angle) * 16;
    G.particles.push({
      x: backX, y: backY,
      vx: -Math.cos(skiff.angle) * 60 + (Math.random() - 0.5) * 30,
      vy: -Math.sin(skiff.angle) * 60 + (Math.random() - 0.5) * 30,
      life: 0.35, maxLife: 0.35, size: 2.5, color: '#ffb347',
    });
  }
  // Spawning, paced by the wave director.
  G.waves.asteroidTimer -= dt;
  if (G.waves.asteroidTimer <= 0) {
    spawnAsteroid(G.rocks, WIDTH, HEIGHT, waveAsteroidSpeed(G.waves.wave));
    G.waves.asteroidTimer = waveAsteroidInterval(G.waves.wave);
  }
  G.waves.orbTimer -= dt;
  if (G.waves.orbTimer <= 0 && G.orbs.orbs.length < 7) {
    spawnOrb(G.orbs, WIDTH, HEIGHT);
    G.waves.orbTimer = 1.1;
  }
  updateAsteroids(G.rocks, dt, WIDTH, HEIGHT);
  updateOrbs(G.orbs, dt, now, WIDTH, HEIGHT);
  // Combo decays when the window lapses.
  if (G.combo > 1 && now > G.comboUntil) G.combo = 1;
  // Collecting an orb: points times the combo, then the combo grows.
  const orb = collectOrbAt(G.orbs, skiff.x, skiff.y, SKIFF_RADIUS);
  if (orb) {
    const points = ORB_POINTS * G.combo;
    G.score += points;
    addFloat(orb.x, orb.y - 14, '+' + points, '#ffd166', 22);
    spawnBurst(orb.x, orb.y, '#ffd166', 12, 160);
    sound.pickup(G.combo);
    if (G.combo < COMBO_MAX) G.combo += 1;
    G.comboUntil = now + COMBO_WINDOW_SECONDS;
    G.waves.orbsCollectedThisWave += 1;
    if (G.waves.orbsCollectedThisWave >= waveOrbGoal(G.waves.wave)) {
      const bonus = waveClearBonus(G.waves.wave);
      G.score += bonus;
      addFloat(WIDTH / 2, HEIGHT * 0.45, 'WAVE CLEAR  +' + bonus, '#7df9ff', 26);
      sound.waveClear();
      startWave(G.waves, G.waves.wave + 1, now);
    }
  }
  // Near miss: a rock that flashed past without touching pays for the risk.
  const near = nearestRockGap(G.rocks, skiff.x, skiff.y, SKIFF_RADIUS);
  if (near.rock && !near.rock.grazed && near.gap > 0 && near.gap < NEAR_MISS_PIXELS) {
    near.rock.grazed = true;
    const points = NEAR_MISS_POINTS * G.combo;
    G.score += points;
    addFloat(skiff.x, skiff.y - 30, 'NEAR MISS +' + points, '#7df9ff', 19);
    sound.nearMiss();
  }
  // A hit costs a life and the combo; the rock shatters so the death is readable.
  if (!skiffIsInvulnerable(skiff, now)) {
    const hit = findAsteroidHit(G.rocks, skiff.x, skiff.y, SKIFF_RADIUS);
    if (hit >= 0) {
      const rock = G.rocks.rocks[hit];
      removeRock(G.rocks, hit);
      spawnBurst(rock.x, rock.y, '#ff8c5a', 22, 260);
      spawnBurst(skiff.x, skiff.y, '#ffd166', 14, 200);
      G.shakeUntil = now + 0.35;
      G.shakeMag = 9;
      G.combo = 1;
      skiff.lives -= 1;
      skiff.invulnerableUntil = now + 2;
      sound.hit();
      if (skiff.lives <= 0) endGame();
    }
  }
}

function render(now, dt) {
  ctx.save();
  if (now < G.shakeUntil) {
    ctx.translate((Math.random() - 0.5) * G.shakeMag, (Math.random() - 0.5) * G.shakeMag);
  }
  drawBackground(now, dt);
  if (G.mode === 'title') {
    updateAsteroids(G.rocks, dt, WIDTH, HEIGHT);
    updateOrbs(G.orbs, dt, now, WIDTH, HEIGHT);
    if (G.rocks.rocks.length < 3) spawnAsteroid(G.rocks, WIDTH, HEIGHT, 0.7);
    drawAsteroids(ctx, G.rocks);
    drawOrbs(ctx, G.orbs, now);
    drawTitleScreen(ctx, WIDTH, HEIGHT, best);
  } else if (G.mode === 'playing' || G.mode === 'paused') {
    drawOrbs(ctx, G.orbs, now);
    drawAsteroids(ctx, G.rocks);
    drawParticles();
    drawSkiff(ctx, G.skiff, now);
    drawHud(ctx, WIDTH, {
      score: G.score,
      lives: Math.max(0, G.skiff.lives),
      maxLives: G.skiff.maxLives,
      wave: G.waves.wave,
      combo: G.combo,
      dashFrac: skiffDashFraction(G.skiff, now),
      muted: sound.muted,
      orbsCollected: G.waves.orbsCollectedThisWave,
      orbGoal: waveOrbGoal(G.waves.wave),
    });
    if (bannerIsVisible(G.waves, now)) {
      const left = G.waves.bannerUntil - now;
      drawBanner(ctx, WIDTH, HEIGHT, G.waves.bannerText, 'Dodge the rocks — grab the embers', Math.min(1, left / 0.6));
    }
    drawFloatingTexts(ctx, G.floats, now);
    if (G.mode === 'paused') drawPauseOverlay(ctx, WIDTH, HEIGHT);
  } else if (G.mode === 'gameover') {
    drawOrbs(ctx, G.orbs, now);
    drawAsteroids(ctx, G.rocks);
    drawParticles();
    drawGameOverScreen(ctx, WIDTH, HEIGHT, G.finalScore, best, G.isNewBest);
  }
  ctx.restore();
}

let lastTs = 0;
function frame(ts) {
  const now = ts / 1000;
  const dt = Math.min(0.05, lastTs === 0 ? 0.016 : (ts - lastTs) / 1000);
  lastTs = ts;
  G.time = now;
  if (G.mode === 'playing') updatePlaying(dt, now);
  updateParticles(dt);
  render(now, dt);
  window.requestAnimationFrame(frame);
}

// Screenshot presets: only active with ?shot= in the URL, so normal play
// (no query string) never sees them. Each one drives the real game state
// through the same functions play uses, so the shot is a real render.
function applyShotPreset(shot) {
  const now = performance.now() / 1000;
  G.time = now;
  if (shot === 'action') {
    startGame();
    G.score = 1250;
    G.combo = 2;
    G.comboUntil = now + 3;
    G.waves.wave = 2;
    G.waves.bannerText = 'WAVE 2';
    G.waves.bannerUntil = now + 2.4;
    G.waves.orbsCollectedThisWave = 3;
    G.skiff.x = WIDTH * 0.42;
    G.skiff.y = HEIGHT * 0.58;
    G.skiff.angle = -Math.PI / 3;
    G.rocks = createAsteroidField();
    G.orbs = createOrbField();
    spawnAsteroidAt(G.rocks, 880, 240, -40, 30, 34);
    spawnAsteroidAt(G.rocks, 1040, 470, -55, -10, 44);
    spawnAsteroidAt(G.rocks, 320, 180, 30, 45, 26);
    spawnAsteroidAt(G.rocks, 1150, 120, -30, 40, 22);
    spawnAsteroidAt(G.rocks, 180, 620, 45, -25, 38);
    spawnOrbAt(G.orbs, 640, 330);
    spawnOrbAt(G.orbs, 760, 430);
    spawnOrbAt(G.orbs, 560, 250);
    spawnOrbAt(G.orbs, 900, 580);
    spawnOrbAt(G.orbs, 420, 480);
  } else if (shot === 'wave') {
    startGame();
    G.score = 4830;
    G.combo = 3;
    G.comboUntil = now + 3;
    startWave(G.waves, 5, now);
    G.waves.orbsCollectedThisWave = 7;
    G.skiff.x = WIDTH * 0.5;
    G.skiff.y = HEIGHT * 0.66;
    G.skiff.angle = -Math.PI / 2;
    G.rocks = createAsteroidField();
    G.orbs = createOrbField();
    const spots = [
      [240, 200, 40], [520, 150, 30], [820, 190, 46], [1080, 260, 28],
      [180, 420, 36], [420, 560, 26], [700, 300, 24], [980, 520, 40],
      [1160, 640, 32], [340, 700, 30], [860, 680, 26], [620, 110, 22],
    ];
    for (const [x, y, r] of spots) spawnAsteroidAt(G.rocks, x, y, -20 + Math.random() * 40, 15, r);
    spawnOrbAt(G.orbs, 640, 420);
    spawnOrbAt(G.orbs, 480, 300);
    spawnOrbAt(G.orbs, 820, 380);
    spawnOrbAt(G.orbs, 300, 300);
    spawnOrbAt(G.orbs, 1020, 420);
  } else if (shot === 'gameover') {
    startGame();
    G.score = 5210;
    G.skiff.lives = 0;
    spawnBurst(WIDTH / 2, HEIGHT * 0.55, '#ff8c5a', 24, 260);
    endGame();
  }
  // 'title' and anything else: leave the title screen as it is.
}

function keyName(e) {
  return e.code;
}

window.addEventListener('keydown', (e) => {
  const code = keyName(e);
  if (code === 'ArrowLeft' || code === 'KeyA') input.left = true;
  if (code === 'ArrowRight' || code === 'KeyD') input.right = true;
  if (code === 'ArrowUp' || code === 'KeyW') input.up = true;
  if (code === 'ArrowDown' || code === 'KeyS') input.down = true;
  if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space') {
    e.preventDefault();
  }
  if (e.repeat) return;
  if (code === 'Space') {
    sound.ensureContext();
    if (G.mode === 'playing') {
      if (tryDash(G.skiff, G.time)) sound.dash();
    } else if (G.mode === 'title' || G.mode === 'gameover') {
      sound.click();
      startGame();
    }
  }
  if (code === 'Enter') {
    if (G.mode === 'title' || G.mode === 'gameover') {
      sound.ensureContext();
      sound.click();
      startGame();
    }
  }
  if (code === 'KeyP') {
    if (G.mode === 'playing') G.mode = 'paused';
    else if (G.mode === 'paused') G.mode = 'playing';
  }
  if (code === 'KeyR') {
    if (G.mode === 'gameover' || G.mode === 'playing') startGame();
  }
  if (code === 'KeyM') {
    sound.muted = !sound.muted;
  }
});

window.addEventListener('keyup', (e) => {
  const code = keyName(e);
  if (code === 'ArrowLeft' || code === 'KeyA') input.left = false;
  if (code === 'ArrowRight' || code === 'KeyD') input.right = false;
  if (code === 'ArrowUp' || code === 'KeyW') input.up = false;
  if (code === 'ArrowDown' || code === 'KeyS') input.down = false;
});

canvas.addEventListener('click', () => {
  sound.ensureContext();
  if (G.mode === 'title' || G.mode === 'gameover') {
    sound.click();
    startGame();
  }
});

// Debug handle for play-testing: read-only state, no cheats.
window.__emberDrift = {
  get mode() { return G.mode; },
  get score() { return G.score; },
  get wave() { return G.waves.wave; },
  get lives() { return G.skiff.lives; },
  get combo() { return G.combo; },
  get rocks() { return G.rocks.rocks.length; },
  get orbs() { return G.orbs.orbs.length; },
};

seedBackdrop();
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) applyShotPreset(shot);
window.requestAnimationFrame(frame);

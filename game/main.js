// main.js — NOVA HARVEST: boot, the frame loop, collisions and scoring.
// One rule: catch the falling star shards, blast the rocks, dodge the pink
// orbs. Shards in a row build a combo; letting one drop breaks it; grazing a
// rock pays a near-miss bonus. Three lives, escalating waves, instant restart.

import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { createPlayer, resetPlayer, updatePlayer, drawPlayer } from './player.js';
import {
  spawnMeteor,
  updateMeteors,
  updateShooters,
  updateEnemyBullets,
  drawMeteor,
  drawShooter,
  drawEnemyBullet,
} from './enemies.js';
import {
  spawnShard,
  spawnPowerup,
  updateShards,
  updatePowerups,
  drawShard,
  drawPowerup,
  POWERUP_TYPES,
} from './pickups.js';
import { createWaveState, startWave, updateWaves } from './waves.js';
import {
  drawTopBar,
  drawWaveBanner,
  drawTitleScreen,
  drawPausedScreen,
  drawGameOverScreen,
  drawFloaters,
  addFloater,
} from './hud.js';
import { makeRng, distanceSquared } from './util.js';
import { stageShot } from './shots.js';

export const WIDTH = 960;
export const HEIGHT = 720;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const sounds = new SoundBank();
const input = new Input(canvas);

function loadHiScore() {
  try {
    return Number(window.localStorage.getItem('nova-harvest-hi') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveHiScore(value) {
  try {
    window.localStorage.setItem('nova-harvest-hi', String(value));
  } catch {
    // Private mode or a host that blocks storage: the score just lives in memory.
  }
}

function createState() {
  return {
    mode: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
    time: 0,
    score: 0,
    hiScore: loadHiScore(),
    newBest: false,
    combo: 0,
    comboTimer: 0,
    lives: 3,
    waves: createWaveState(),
    player: createPlayer(),
    bullets: [],
    enemyBullets: [],
    meteors: [],
    shooters: [],
    shards: [],
    powerups: [],
    particles: [],
    floaters: [],
    stats: { wavesCleared: 0, shards: 0, kills: 0, nearMisses: 0, bestCombo: 0 },
    shake: 0,
    flash: 0,
    frozen: false,
    rng: makeRng((Math.random() * 0xffffffff) >>> 0),
    stars: makeStarfield(),
  };
}

function makeStarfield() {
  const rng = makeRng(1234);
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: rng() * WIDTH,
      y: rng() * HEIGHT,
      size: 0.6 + rng() * 1.8,
      speed: 6 + rng() * 26,
      phase: rng() * Math.PI * 2,
    });
  }
  return stars;
}

const state = createState();

/** Pre-rendered nebula backdrop so the frame loop stays cheap. */
const nebula = document.createElement('canvas');
nebula.width = WIDTH;
nebula.height = HEIGHT;
{
  const nctx = nebula.getContext('2d');
  nctx.fillStyle = '#070b1a';
  nctx.fillRect(0, 0, WIDTH, HEIGHT);
  const blobs = [
    { x: 200, y: 180, r: 260, c: 'rgba(34, 211, 238, 0.10)' },
    { x: 780, y: 420, r: 300, c: 'rgba(217, 70, 239, 0.08)' },
    { x: 480, y: 620, r: 240, c: 'rgba(255, 210, 63, 0.05)' },
  ];
  for (const b of blobs) {
    const g = nctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    nctx.fillStyle = g;
    nctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

function spawnExplosion(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 220;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      color,
      size: 2 + Math.random() * 4,
    });
  }
}

function startGame() {
  state.mode = 'playing';
  state.score = 0;
  state.newBest = false;
  state.combo = 0;
  state.comboTimer = 0;
  state.lives = 3;
  state.bullets = [];
  state.enemyBullets = [];
  state.meteors = [];
  state.shooters = [];
  state.shards = [];
  state.powerups = [];
  state.particles = [];
  state.floaters = [];
  state.stats = { wavesCleared: 0, shards: 0, kills: 0, nearMisses: 0, bestCombo: 0 };
  state.shake = 0;
  state.flash = 0;
  resetPlayer(state.player);
  startWave(state.waves, 1);
  announce('Game started. Wave 1. Collect shards, blast rocks.');
}

function endGame() {
  state.mode = 'gameover';
  state.newBest = state.score > state.hiScore;
  if (state.newBest) {
    state.hiScore = state.score;
    saveHiScore(state.score);
  }
  sounds.gameOver();
  announce(`Game over. Final score ${state.score}.`);
}

function hitPlayer() {
  const p = state.player;
  if (p.invuln > 0) return;
  state.lives--;
  state.combo = 0;
  state.comboTimer = 0;
  state.shake = 16;
  state.flash = 0.55;
  spawnExplosion(p.x, p.y, '#f87171', 26);
  sounds.playerHit();
  // Clear nearby enemy bullets so the respawn is not an instant second death.
  state.enemyBullets = state.enemyBullets.filter(
    (b) => distanceSquared(b.x, b.y, p.x, p.y) > 130 * 130,
  );
  if (state.lives <= 0) {
    endGame();
  } else {
    p.invuln = 2.5;
    announce(`Hit! ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left.`);
  }
}

function destroyMeteor(m, index) {
  state.meteors.splice(index, 1);
  state.stats.kills++;
  state.score += 25;
  spawnExplosion(m.x, m.y, '#fb923c', 14);
  sounds.explosion();
  const roll = state.rng();
  if (roll < 0.12) spawnPowerup(state.powerups, state.rng, m.x, m.y);
  else if (roll < 0.42) spawnShard(state.shards, state.rng, m.x, m.y);
}

function collectShard(s, index) {
  state.shards.splice(index, 1);
  state.stats.shards++;
  state.combo = state.comboTimer > 0 ? Math.min(state.combo + 1, 5) : 1;
  state.comboTimer = 2.5;
  state.stats.bestCombo = Math.max(state.stats.bestCombo, state.combo);
  const gained = 10 * state.combo;
  state.score += gained;
  addFloater(state.floaters, s.x, s.y - 12, `+${gained}`, '#ffd23f', state.combo > 2 ? 22 : 18);
  sounds.collect(state.combo);
}

function applyPowerup(p, index) {
  state.powerups.splice(index, 1);
  const def = POWERUP_TYPES[p.type];
  if (p.type === 'shield') state.player.shield = 8;
  if (p.type === 'double') state.player.doubleShot = 10;
  if (p.type === 'slow') state.player.slowTime = 5;
  addFloater(state.floaters, p.x, p.y - 18, `${def.name}!`, def.color, 20);
  sounds.powerup();
  announce(`${def.name} power-up collected.`);
}

function updateCollisions() {
  const p = state.player;

  // Player bullets vs meteors and shooters.
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    let consumed = false;
    for (let j = state.meteors.length - 1; j >= 0; j--) {
      const m = state.meteors[j];
      if (distanceSquared(b.x, b.y, m.x, m.y) < (b.r + m.r) * (b.r + m.r)) {
        m.hp--;
        spawnExplosion(b.x, b.y, '#fde68a', 4);
        if (m.hp <= 0) destroyMeteor(m, j);
        consumed = true;
        break;
      }
    }
    if (!consumed) {
      for (let j = state.shooters.length - 1; j >= 0; j--) {
        const s = state.shooters[j];
        if (distanceSquared(b.x, b.y, s.x, s.y) < (b.r + s.r) * (b.r + s.r)) {
          s.hp--;
          spawnExplosion(b.x, b.y, '#f0abfc', 5);
          if (s.hp <= 0) {
            state.shooters.splice(j, 1);
            state.stats.kills++;
            state.score += 50;
            addFloater(state.floaters, s.x, s.y - 16, '+50', '#f0abfc', 18);
            spawnExplosion(s.x, s.y, '#d946ef', 18);
            sounds.explosion();
          }
          consumed = true;
          break;
        }
      }
    }
    if (consumed) state.bullets.splice(i, 1);
  }

  // Shards and power-ups vs the player.
  for (let i = state.shards.length - 1; i >= 0; i--) {
    const s = state.shards[i];
    if (distanceSquared(s.x, s.y, p.x, p.y) < (s.r + p.r + 4) * (s.r + p.r + 4)) {
      collectShard(s, i);
    }
  }
  for (let i = state.powerups.length - 1; i >= 0; i--) {
    const pu = state.powerups[i];
    if (distanceSquared(pu.x, pu.y, p.x, p.y) < (pu.r + p.r + 4) * (pu.r + p.r + 4)) {
      applyPowerup(pu, i);
    }
  }

  // Meteors vs the player: a shield blasts the rock, otherwise a hit costs a life.
  for (let i = state.meteors.length - 1; i >= 0; i--) {
    const m = state.meteors[i];
    const rr = m.r + p.r;
    const d2 = distanceSquared(m.x, m.y, p.x, p.y);
    if (d2 < rr * rr) {
      if (p.shield > 0) {
        destroyMeteor(m, i);
        addFloater(state.floaters, m.x, m.y - 16, 'SHIELD BLOCK', '#67e8f9', 16);
      } else if (p.invuln <= 0) {
        state.meteors.splice(i, 1);
        spawnExplosion(m.x, m.y, '#fb923c', 12);
        hitPlayer();
        if (state.mode !== 'playing') return;
      }
      continue;
    }
    // Near miss: the rock slipped past the ship, close enough to count.
    if (!m.nearMissed && m.y > p.y + 8 && d2 < (rr + 34) * (rr + 34)) {
      m.nearMissed = true;
      state.stats.nearMisses++;
      state.score += 15;
      addFloater(state.floaters, p.x, p.y - 30, 'NEAR MISS +15', '#67e8f9', 16);
      sounds.nearMiss();
    }
  }

  // Enemy bullets vs the player: same shield / hit rules, and the bright
  // magenta orb is always the visible reason for the death.
  for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
    const b = state.enemyBullets[i];
    const rr = b.r + p.r;
    if (distanceSquared(b.x, b.y, p.x, p.y) < rr * rr) {
      state.enemyBullets.splice(i, 1);
      if (p.shield > 0) {
        addFloater(state.floaters, b.x, b.y - 14, 'SHIELD BLOCK', '#67e8f9', 16);
      } else if (p.invuln <= 0) {
        hitPlayer();
        if (state.mode !== 'playing') return;
      }
    }
  }
}

function update(dt) {
  state.time += dt;
  const p = state.player;

  if (state.mode === 'title' || state.mode === 'gameover') {
    // Ambient drift behind the screens: a few rocks and shards float by.
    updateMeteors(state.meteors, dt, state.time, 0.5);
    updateShards(state.shards, dt, state.time);
    if (state.meteors.length < 3 && Math.random() < dt * 0.4) {
      spawnMeteor(state.meteors, state.rng, 1);
    }
    if (state.shards.length < 4 && Math.random() < dt * 0.6) {
      spawnShard(state.shards, state.rng);
    }
    updateParticles(dt);
    updateFloaters(dt);
    return;
  }

  if (state.mode === 'paused') return;

  // Combo decays; a dropped shard breaks it.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  updatePlayer(p, input, dt, state.bullets, () => sounds.shoot());
  updateWaves(state.waves, state, state.rng, dt, () => {
    const bonus = 50 * state.waves.wave;
    state.score += bonus;
    sounds.waveClear();
    announce(`Wave ${state.waves.wave} clear. Bonus ${bonus}.`);
  });

  const slow = p.slowTime > 0 ? 0.45 : 1;
  updateMeteors(state.meteors, dt, state.time, slow);
  updateShooters(state.shooters, dt, state.time, slow, p, state.enemyBullets, state.rng);
  updateEnemyBullets(state.enemyBullets, dt, slow);
  const shardsBefore = state.shards.length;
  updateShards(state.shards, dt, state.time);
  updatePowerups(state.powerups, dt, state.time);

  // A shard that falls off the bottom breaks the combo.
  if (state.shards.length < shardsBefore && state.combo > 0) {
    state.combo = 0;
    state.comboTimer = 0;
  }

  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.x < -20 || b.x > 980) state.bullets.splice(i, 1);
  }

  updateCollisions();
  updateParticles(dt);
  updateFloaters(dt);
  state.shake = Math.max(0, state.shake - dt * 34);
  state.flash = Math.max(0, state.flash - dt * 1.4);
}

function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
}

function updateFloaters(dt) {
  for (let i = state.floaters.length - 1; i >= 0; i--) {
    const f = state.floaters[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) state.floaters.splice(i, 1);
  }
}

function render() {
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  ctx.drawImage(nebula, 0, 0);

  // Parallax starfield.
  for (const s of state.stars) {
    const y = (s.y + state.time * s.speed) % HEIGHT;
    const tw = 0.5 + 0.5 * Math.sin(state.time * 2 + s.phase);
    ctx.fillStyle = `rgba(226, 232, 240, ${(0.35 + 0.55 * tw).toFixed(2)})`;
    ctx.fillRect(s.x, y, s.size, s.size);
  }

  for (const s of state.shards) drawShard(ctx, s, state.time);
  for (const pu of state.powerups) drawPowerup(ctx, pu, state.time);
  for (const m of state.meteors) drawMeteor(ctx, m);
  for (const s of state.shooters) drawShooter(ctx, s, state.time);
  for (const b of state.enemyBullets) drawEnemyBullet(ctx, b, state.time);

  // Player bullets: bright cyan bolts.
  ctx.fillStyle = '#a5f3fc';
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - 9);
    ctx.lineTo(b.x, b.y + 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x, b.y - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.mode === 'playing' || state.mode === 'paused') {
    drawPlayer(ctx, state.player, state.time);
  }

  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawFloaters(ctx, state.floaters);

  if (state.mode === 'playing' || state.mode === 'paused') {
    drawTopBar(ctx, state);
    drawWaveBanner(ctx, state);
  }
  if (state.mode === 'title') drawTitleScreen(ctx, state, state.time);
  if (state.mode === 'paused') drawPausedScreen(ctx);
  if (state.mode === 'gameover') drawGameOverScreen(ctx, state);

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(248, 113, 113, ${(state.flash * 0.4).toFixed(2)})`;
    ctx.fillRect(-20, -20, WIDTH + 40, HEIGHT + 40);
  }
  ctx.restore();
}

function announce(text) {
  statusEl.textContent = text;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!state.frozen) update(dt);
  render();
  requestAnimationFrame(frame);
}

// One-shot keys: start, restart, pause, mute.
input.onKey((code) => {
  sounds.unlock();
  if (code === 'Space' || code === 'Enter') {
    if (state.mode === 'title' || state.mode === 'gameover') startGame();
  } else if (code === 'KeyR') {
    if (state.mode !== 'title') startGame();
  } else if (code === 'KeyP') {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      announce('Paused.');
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      announce('Resumed.');
    }
  } else if (code === 'KeyM') {
    const muted = sounds.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }
});

canvas.addEventListener('pointerdown', () => {
  sounds.unlock();
  if (state.mode === 'title' || state.mode === 'gameover') startGame();
});

// Screenshot staging: ?shot=start|play|danger|end (see shots.js).
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  try {
    stageShot(state, shot);
    render();
    window.__shotReady = true;
  } catch (err) {
    window.__shotError = String(err && err.message ? err.message : err);
  }
}

requestAnimationFrame(frame);

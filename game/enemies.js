// enemies.js — meteors and void orbs: spawning, movement, firing, drawing.
// Meteors tumble down in readable patterns; void orbs hover and fire slow,
// bright magenta bullets so every threat is visible before it can kill you.

import { drawRockShape } from './util.js';

export function spawnMeteor(list, rng, wave, x, y) {
  const radius = 14 + rng() * 20;
  const vertices = [];
  const count = 9 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) vertices.push(radius * (0.78 + rng() * 0.4));
  list.push({
    kind: 'meteor',
    x: x ?? 30 + rng() * 900,
    y: y ?? -40,
    vx: (rng() - 0.5) * 40,
    vy: 55 + rng() * 85 + wave * 6,
    r: radius,
    hp: Math.max(1, Math.ceil(radius / 16)),
    maxHp: Math.max(1, Math.ceil(radius / 16)),
    rot: rng() * Math.PI * 2,
    rotSpeed: (rng() - 0.5) * 1.6,
    vertices,
    swayPhase: rng() * Math.PI * 2,
    swayAmp: 12 + rng() * 26,
    nearMissed: false,
    hue: 18 + rng() * 22,
  });
}

export function spawnShooter(list, rng, wave) {
  list.push({
    kind: 'shooter',
    x: 80 + rng() * 800,
    y: 90 + rng() * 90,
    vx: (rng() < 0.5 ? -1 : 1) * (30 + wave * 4),
    vy: 0,
    r: 18,
    hp: 2,
    maxHp: 2,
    fireTimer: 1.2 + rng() * 1.2,
    bobPhase: rng() * Math.PI * 2,
    baseY: 0,
  });
  const s = list[list.length - 1];
  s.baseY = s.y;
}

export function updateMeteors(list, dt, time, slowFactor) {
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    m.rot += m.rotSpeed * dt * slowFactor;
    m.x += (m.vx + Math.sin(time * 1.4 + m.swayPhase) * m.swayAmp) * dt * slowFactor;
    m.y += m.vy * dt * slowFactor;
    if (m.y > 780 || m.x < -60 || m.x > 1020) list.splice(i, 1);
  }
}

export function updateShooters(list, dt, time, slowFactor, player, enemyBullets, rng) {
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i];
    s.x += s.vx * dt * slowFactor;
    if (s.x < 50) { s.x = 50; s.vx = Math.abs(s.vx); }
    if (s.x > 910) { s.x = 910; s.vx = -Math.abs(s.vx); }
    s.y = s.baseY + Math.sin(time * 1.8 + s.bobPhase) * 14;
    s.fireTimer -= dt * slowFactor;
    if (s.fireTimer <= 0 && player) {
      s.fireTimer = 1.5 + rng() * 0.9;
      const dx = player.x - s.x;
      const dy = player.y - s.y;
      const len = Math.hypot(dx, dy) || 1;
      enemyBullets.push({
        x: s.x,
        y: s.y + 16,
        vx: (dx / len) * 235,
        vy: (dy / len) * 235,
        r: 6,
        life: 6,
      });
    }
  }
}

export function updateEnemyBullets(list, dt, slowFactor) {
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i];
    b.x += b.vx * dt * slowFactor;
    b.y += b.vy * dt * slowFactor;
    b.life -= dt;
    if (b.life <= 0 || b.y > 740 || b.x < -20 || b.x > 980) list.splice(i, 1);
  }
}

export function drawMeteor(ctx, m) {
  ctx.save();
  ctx.fillStyle = `hsl(${m.hue}, 72%, 52%)`;
  ctx.strokeStyle = `hsl(${m.hue}, 85%, 70%)`;
  ctx.lineWidth = 2;
  drawRockShape(ctx, m.x, m.y, m.vertices, m.rot, 1);
  ctx.fill();
  ctx.stroke();
  // Cracked look on damaged big rocks: a darker core when hurt.
  if (m.hp < m.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    drawRockShape(ctx, m.x, m.y, m.vertices, m.rot, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

export function drawShooter(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  const pulse = 0.7 + 0.3 * Math.sin(time * 5 + s.bobPhase);
  ctx.fillStyle = '#d946ef';
  ctx.strokeStyle = '#f0abfc';
  ctx.lineWidth = 2;
  // Spiked orb: a circle ringed with 8 spikes.
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 24 : 13;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 255, 255, ${pulse.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawEnemyBullet(ctx, b, time) {
  ctx.save();
  ctx.fillStyle = '#f0abfc';
  ctx.strokeStyle = '#e879f9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r + 2.5 * (0.6 + 0.4 * Math.sin(time * 10)), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdf4ff';
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

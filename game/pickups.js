// pickups.js — star shards (the score) and power-ups (the risk/reward).
// Shards drift down and sway; letting one fall off the bottom breaks the combo,
// so the player must choose between chasing shards and dodging meteors.

import { drawStarShape } from './util.js';

export const POWERUP_TYPES = {
  shield: { label: 'S', color: '#67e8f9', name: 'SHIELD' },
  double: { label: '2×', color: '#f0abfc', name: 'DOUBLE SHOT' },
  slow: { label: '◷', color: '#86efac', name: 'SLOW TIME' },
};

export function spawnShard(list, rng, x, y) {
  list.push({
    x: x ?? 40 + rng() * 880,
    y: y ?? -20,
    vy: 65 + rng() * 35,
    swayPhase: rng() * Math.PI * 2,
    swayAmp: 18 + rng() * 22,
    rot: rng() * Math.PI * 2,
    rotSpeed: (rng() - 0.5) * 2,
    r: 10,
    value: 10,
  });
}

export function spawnPowerup(list, rng, x, y) {
  const types = Object.keys(POWERUP_TYPES);
  const type = types[Math.floor(rng() * types.length)];
  list.push({
    type,
    x,
    y,
    vy: 55,
    swayPhase: rng() * Math.PI * 2,
    r: 14,
  });
}

export function updateShards(list, dt, time) {
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i];
    s.rot += s.rotSpeed * dt;
    s.x += Math.sin(time * 1.6 + s.swayPhase) * s.swayAmp * dt;
    s.y += s.vy * dt;
    if (s.y > 745) list.splice(i, 1);
  }
}

export function updatePowerups(list, dt, time) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += Math.sin(time * 2 + p.swayPhase) * 20 * dt;
    p.y += p.vy * dt;
    if (p.y > 745) list.splice(i, 1);
  }
}

export function drawShard(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  const twinkle = 0.75 + 0.25 * Math.sin(time * 6 + s.swayPhase);
  ctx.fillStyle = `rgba(255, 210, 63, ${twinkle.toFixed(2)})`;
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.5;
  drawStarShape(ctx, 0, 0, 11, s.rot);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawPowerup(ctx, p, time) {
  const def = POWERUP_TYPES[p.type];
  ctx.save();
  ctx.translate(p.x, p.y);
  const bob = Math.sin(time * 4 + p.swayPhase) * 2;
  ctx.translate(0, bob);
  ctx.fillStyle = 'rgba(7, 11, 26, 0.9)';
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = def.color;
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.label, 0, 1);
  ctx.restore();
}

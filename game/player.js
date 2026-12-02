// player.js — the harvester ship: movement, firing, shield and drawing.
// The ship answers in the same frame: velocity is set directly from input,
// and the mouse steers it toward the pointer with a fast exponential ease.

import { clamp } from './util.js';

export const PLAYER_SPEED = 460;
export const PLAYER_RADIUS = 15;
export const FIRE_INTERVAL = 0.16;
export const BULLET_SPEED = 640;

export function createPlayer() {
  return {
    x: 480,
    y: 600,
    vx: 0,
    vy: 0,
    r: PLAYER_RADIUS,
    fireCooldown: 0,
    invuln: 0,
    shield: 0,
    doubleShot: 0,
    slowTime: 0,
    trail: [],
  };
}

export function resetPlayer(player) {
  const fresh = createPlayer();
  Object.assign(player, fresh);
}

/** Move the ship and, when firing, spawn bullets into `bullets`. */
export function updatePlayer(player, input, dt, bullets, playShoot) {
  const now = performance.now() / 1000;
  let mx = 0;
  let my = 0;
  if (input.down('ArrowLeft') || input.down('KeyA')) mx -= 1;
  if (input.down('ArrowRight') || input.down('KeyD')) mx += 1;
  if (input.down('ArrowUp') || input.down('KeyW')) my -= 1;
  if (input.down('ArrowDown') || input.down('KeyS')) my += 1;

  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    player.vx = (mx / len) * PLAYER_SPEED;
    player.vy = (my / len) * PLAYER_SPEED;
  } else if (input.mouseFresh(now)) {
    // Mouse steering: ease toward the pointer, fast enough to feel instant.
    const k = 1 - Math.exp(-14 * dt);
    player.vx = ((input.mouse.x - player.x) / Math.max(dt, 0.001)) * k * 0.35;
    player.vy = ((input.mouse.y - player.y) / Math.max(dt, 0.001)) * k * 0.35;
    player.vx = clamp(player.vx, -PLAYER_SPEED, PLAYER_SPEED);
    player.vy = clamp(player.vy, -PLAYER_SPEED, PLAYER_SPEED);
  } else {
    player.vx = 0;
    player.vy = 0;
  }

  player.x = clamp(player.x + player.vx * dt, 24, 936);
  player.y = clamp(player.y + player.vy * dt, 90, 696);

  player.fireCooldown -= dt;
  player.invuln = Math.max(0, player.invuln - dt);
  player.shield = Math.max(0, player.shield - dt);
  player.doubleShot = Math.max(0, player.doubleShot - dt);
  player.slowTime = Math.max(0, player.slowTime - dt);

  player.trail.unshift({ x: player.x, y: player.y + 14 });
  if (player.trail.length > 10) player.trail.pop();

  if (input.firing && player.fireCooldown <= 0) {
    player.fireCooldown = FIRE_INTERVAL;
    if (player.doubleShot > 0) {
      bullets.push({ x: player.x - 10, y: player.y - 14, vx: -70, vy: -BULLET_SPEED, r: 4 });
      bullets.push({ x: player.x + 10, y: player.y - 14, vx: 70, vy: -BULLET_SPEED, r: 4 });
    } else {
      bullets.push({ x: player.x, y: player.y - 16, vx: 0, vy: -BULLET_SPEED, r: 4 });
    }
    playShoot();
  }
}

export function drawPlayer(ctx, player, time) {
  // Engine trail.
  for (let i = 0; i < player.trail.length; i++) {
    const t = player.trail[i];
    const alpha = 0.35 * (1 - i / player.trail.length);
    ctx.fillStyle = `rgba(34, 211, 238, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5 * (1 - i / player.trail.length) + 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blink while invulnerable so the player sees the grace period.
  if (player.invuln > 0 && Math.floor(time * 14) % 2 === 0) return;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Shield ring.
  if (player.shield > 0) {
    ctx.strokeStyle = `rgba(103, 232, 249, ${0.55 + 0.3 * Math.sin(time * 6)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hull: a neon dart with cyan cockpit and gold trim.
  ctx.fillStyle = '#e0f2fe';
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 14);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

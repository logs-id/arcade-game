// util.js — small shared helpers: a seedable RNG and math/drawing aids.
// Nothing here knows about the game; every module imports what it needs.

/** mulberry32: a tiny deterministic PRNG so screenshot staging is repeatable. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distanceSquared(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

/** Draw a 4-point star (a shard) centred at x,y with outer radius r. */
export function drawStarShape(ctx, x, y, r, rotation) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = rotation + (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(angle) * rad;
    const py = y + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Draw a jagged rock polygon from precomputed vertex radii. */
export function drawRockShape(ctx, x, y, vertices, rotation, scale) {
  ctx.beginPath();
  for (let i = 0; i < vertices.length; i++) {
    const angle = rotation + (i / vertices.length) * Math.PI * 2;
    const px = x + Math.cos(angle) * vertices[i] * scale;
    const py = y + Math.sin(angle) * vertices[i] * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

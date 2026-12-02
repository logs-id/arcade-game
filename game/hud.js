// hud.js — everything the player reads: score, lives, wave, combo, and the
// title / pause / game-over screens. All of it is drawn on the canvas so the
// screenshots show exactly what the player sees.

export function drawTopBar(ctx, state) {
  const { score, hiScore, lives, combo, comboTimer } = state;
  const waves = state.waves;

  // Translucent strip so the bar stays readable over the starfield.
  ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
  ctx.fillRect(0, 0, 960, 64);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.fillRect(0, 64, 960, 2);

  // Left: wave number.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, waves.wave)}`, 18, 34);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('NOVA HARVEST', 18, 54);

  // Centre: score, big; high score beneath it.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(score).padStart(6, '0'), 480, 38);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`HI-SCORE ${Math.max(hiScore, score)}`, 480, 56);

  // Right: lives as hearts, counted in the corner.
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  let hearts = '';
  for (let i = 0; i < 3; i++) hearts += i < lives ? '♥' : '♡';
  ctx.fillStyle = lives === 1 ? '#f87171' : '#fb7185';
  ctx.fillText(hearts, 942, 34);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', 942, 54);

  // Combo meter under the score while it is alive.
  if (combo > 1) {
    const width = 120 * Math.max(0, comboTimer / 2.5);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO ×${combo}`, 480, 78);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(480 - width / 2, 84, width, 4);
  }
}

export function drawWaveBanner(ctx, state) {
  const waves = state.waves;
  if (waves.phase === 'banner') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, waves.phaseTimer * 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`WAVE ${waves.wave}`, 480, 330);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Collect shards — blast the rocks — dodge the pink orbs', 480, 372);
    ctx.restore();
  } else if (waves.phase === 'clear') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, waves.phaseTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`WAVE ${waves.wave} CLEAR!  +${50 * waves.wave}`, 480, 330);
    ctx.restore();
  }
}

export function drawTitleScreen(ctx, state, time) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
  ctx.fillRect(0, 0, 960, 720);
  ctx.textAlign = 'center';

  const glow = 0.75 + 0.25 * Math.sin(time * 2.2);
  ctx.fillStyle = `rgba(34, 211, 238, ${glow.toFixed(2)})`;
  ctx.font = 'bold 76px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('NOVA', 480, 240);
  ctx.fillStyle = `rgba(255, 210, 63, ${glow.toFixed(2)})`;
  ctx.fillText('HARVEST', 480, 318);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Catch the falling star shards. Blast the rocks. Dodge the pink orbs.', 480, 372);
  ctx.fillText('Shards in a row build your combo — let one drop and it breaks.', 480, 402);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('MOVE  ← → ↑ ↓  or mouse      FIRE  SPACE or click', 480, 462);
  ctx.fillText('P pause      M mute      R restart', 480, 490);

  if (Math.floor(time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('— PRESS SPACE OR CLICK TO START —', 480, 556);
  }

  if (state.hiScore > 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`HI-SCORE ${state.hiScore}`, 480, 600);
  }
}

export function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.6)';
  ctx.fillRect(0, 0, 960, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', 480, 350);
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press P to resume', 480, 392);
}

export function drawGameOverScreen(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.78)';
  ctx.fillRect(0, 0, 960, 720);
  ctx.textAlign = 'center';

  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 68px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', 480, 240);

  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${state.score}`, 480, 316);

  if (state.newBest) {
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE! ★', 480, 356);
  }

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  const s = state.stats;
  ctx.fillText(`Waves cleared: ${s.wavesCleared}    Shards: ${s.shards}    Rocks blasted: ${s.kills}`, 480, 414);
  ctx.fillText(`Near misses: ${s.nearMisses}    Best combo: ×${s.bestCombo}`, 480, 444);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`HI-SCORE ${state.hiScore}`, 480, 492);

  if (Math.floor(state.time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('— PRESS R OR CLICK TO PLAY AGAIN —', 480, 560);
  }
}

/** Floating score popups: "+30", "NEAR MISS +15", "SHIELD!" and the like. */
export function drawFloaters(ctx, floaters) {
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = `bold ${f.size}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export function addFloater(floaters, x, y, text, color, size = 18) {
  floaters.push({ x, y, text, color, size, life: 1.1, maxLife: 1.1 });
}

// shots.js — deterministic staging for the entry's screenshots.
// `?shot=start|play|danger|end` places the game in a fixed, readable scene
// (score, lives, wave, combo, bullets and pickups) so each screenshot shows
// the game at its best. Staged scenes are frozen: the loop renders but never
// advances them, so the shot is the same every run.

import { resetPlayer } from './player.js';
import { spawnMeteor, spawnShooter } from './enemies.js';
import { spawnShard, spawnPowerup } from './pickups.js';
import { addFloater } from './hud.js';
import { makeRng } from './util.js';

function baseScene(state, rng) {
  state.mode = 'playing';
  state.frozen = true;
  state.bullets = [];
  state.enemyBullets = [];
  state.meteors = [];
  state.shooters = [];
  state.shards = [];
  state.powerups = [];
  state.particles = [];
  state.floaters = [];
  resetPlayer(state.player);
  state.player.x = 480;
  state.player.y = 590;
}

function stageStart(state) {
  state.mode = 'title';
  state.frozen = true;
  state.score = 0;
  state.hiScore = 1250;
  state.lives = 3;
  state.combo = 0;
  state.waves.wave = 1;
  state.waves.phase = 'idle';
  const rng = makeRng(7);
  for (let i = 0; i < 4; i++) spawnMeteor(state.meteors, rng, 1, 120 + i * 220, 180 + i * 90);
  for (let i = 0; i < 5; i++) spawnShard(state.shards, rng, 150 + i * 160, 240 + (i % 2) * 120);
}

function stagePlay(state) {
  const rng = makeRng(21);
  baseScene(state, rng);
  state.score = 1250;
  state.hiScore = 1250;
  state.lives = 3;
  state.combo = 3;
  state.comboTimer = 1.8;
  state.waves.wave = 2;
  state.waves.phase = 'active';
  state.waves.meteorsToSpawn = 0;
  state.player.fireCooldown = 0;

  spawnMeteor(state.meteors, rng, 2, 180, 180);
  spawnMeteor(state.meteors, rng, 2, 330, 130);
  spawnMeteor(state.meteors, rng, 2, 620, 210);
  spawnMeteor(state.meteors, rng, 2, 780, 150);
  spawnMeteor(state.meteors, rng, 2, 480, 260);
  spawnShooter(state.shooters, rng, 2);
  state.shooters[0].x = 700;
  state.shooters[0].y = 130;

  spawnShard(state.shards, rng, 300, 330);
  spawnShard(state.shards, rng, 420, 300);
  spawnShard(state.shards, rng, 560, 360);
  spawnShard(state.shards, rng, 660, 300);

  state.bullets.push(
    { x: 480, y: 520, vx: 0, vy: -640, r: 4 },
    { x: 470, y: 460, vx: -70, vy: -640, r: 4 },
    { x: 490, y: 460, vx: 70, vy: -640, r: 4 },
    { x: 480, y: 400, vx: 0, vy: -640, r: 4 },
  );
  addFloater(state.floaters, 480, 480, '+30  COMBO ×3', '#ffd23f', 20);
}

function stageDanger(state) {
  const rng = makeRng(33);
  baseScene(state, rng);
  state.score = 3420;
  state.hiScore = 3420;
  state.lives = 1;
  state.combo = 4;
  state.comboTimer = 2.1;
  state.waves.wave = 4;
  state.waves.phase = 'active';
  state.waves.meteorsToSpawn = 0;
  state.player.shield = 6;
  state.player.x = 480;
  state.player.y = 590;

  spawnMeteor(state.meteors, rng, 4, 200, 200);
  spawnMeteor(state.meteors, rng, 4, 380, 140);
  spawnMeteor(state.meteors, rng, 4, 620, 180);
  spawnMeteor(state.meteors, rng, 4, 800, 240);
  spawnShooter(state.shooters, rng, 4);
  state.shooters[0].x = 300;
  state.shooters[0].y = 120;

  // A magenta orb bullet closing in on the ship: the visible reason a death
  // could come next, with the shield up to survive it.
  state.enemyBullets.push({ x: 520, y: 520, vx: -30, vy: 235, r: 6, life: 6 });
  state.enemyBullets.push({ x: 340, y: 420, vx: 40, vy: 235, r: 6, life: 6 });

  spawnShard(state.shards, rng, 420, 420);
  spawnShard(state.shards, rng, 580, 380);
  spawnPowerup(state.powerups, rng, 640, 470);
  addFloater(state.floaters, 640, 440, 'DOUBLE SHOT!', '#f0abfc', 18);
  addFloater(state.floaters, 480, 500, 'NEAR MISS +15', '#67e8f9', 18);
}

function stageEnd(state) {
  const rng = makeRng(55);
  baseScene(state, rng);
  state.mode = 'gameover';
  state.score = 4870;
  state.hiScore = 4870;
  state.newBest = true;
  state.lives = 0;
  state.combo = 0;
  state.waves.wave = 5;
  state.waves.phase = 'active';
  state.stats = { wavesCleared: 4, shards: 96, kills: 41, nearMisses: 12, bestCombo: 5 };
  for (let i = 0; i < 3; i++) spawnMeteor(state.meteors, rng, 5, 180 + i * 280, 200 + (i % 2) * 110);
  for (let i = 0; i < 3; i++) spawnShard(state.shards, rng, 220 + i * 240, 300 + (i % 2) * 100);
}

export function stageShot(state, name) {
  const stages = { start: stageStart, play: stagePlay, danger: stageDanger, end: stageEnd };
  const fn = stages[name];
  if (!fn) {
    window.__shotError = `unknown shot: ${name}`;
    return;
  }
  // Fresh entity lists, then the staged scene.
  state.meteors = [];
  state.shooters = [];
  state.shards = [];
  state.powerups = [];
  fn(state);
}

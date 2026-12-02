// waves.js — wave patterns and pacing: how each round escalates.
// A wave spawns its meteors in readable patterns (stream, arc, rain) and its
// void orbs up front; the wave clears only when every enemy is gone, so the
// player always knows what is left to do.

import { spawnMeteor, spawnShooter } from './enemies.js';
import { spawnShard } from './pickups.js';

export function createWaveState() {
  return {
    wave: 0,
    phase: 'idle', // 'banner' | 'active' | 'clear'
    phaseTimer: 0,
    meteorsToSpawn: 0,
    spawnTimer: 0,
    patternIndex: 0,
    patterns: ['stream', 'arc', 'rain'],
  };
}

export function startWave(waves, n) {
  waves.wave = n;
  waves.phase = 'banner';
  waves.phaseTimer = 1.6;
  waves.meteorsToSpawn = 5 + n * 2;
  waves.spawnTimer = 0;
}

/** Begin the active spawn once the banner has shown. */
export function beginWaveSpawning(waves, state, rng) {
  waves.phase = 'active';
  const shooters = Math.min(1 + Math.floor(waves.wave / 2), 5);
  for (let i = 0; i < shooters; i++) spawnShooter(state.shooters, rng, waves.wave);
  // A few shards at the start so the first seconds already pay.
  for (let i = 0; i < 3; i++) spawnShard(state.shards, rng);
}

function spawnPattern(waves, state, rng) {
  const pattern = waves.patterns[waves.patternIndex % waves.patterns.length];
  waves.patternIndex++;
  const n = waves.wave;
  if (pattern === 'stream') {
    const count = Math.min(3 + Math.floor(n / 2), 6);
    const startX = 90 + rng() * 500;
    for (let i = 0; i < count && waves.meteorsToSpawn > 0; i++) {
      spawnMeteor(state.meteors, rng, n, startX + i * 90, -40 - i * 26);
      waves.meteorsToSpawn--;
    }
  } else if (pattern === 'arc') {
    const count = Math.min(3 + Math.floor(n / 2), 5);
    for (let i = 0; i < count && waves.meteorsToSpawn > 0; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      spawnMeteor(state.meteors, rng, n, 120 + t * 720, -40 - Math.sin(t * Math.PI) * 90);
      waves.meteorsToSpawn--;
    }
  } else {
    // rain: two or three at random x positions.
    const count = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < count && waves.meteorsToSpawn > 0; i++) {
      spawnMeteor(state.meteors, rng, n);
      waves.meteorsToSpawn--;
    }
  }
}

export function updateWaves(waves, state, rng, dt, onWaveClear) {
  if (waves.phase === 'banner') {
    waves.phaseTimer -= dt;
    if (waves.phaseTimer <= 0) beginWaveSpawning(waves, state, rng);
    return;
  }
  if (waves.phase === 'clear') {
    waves.phaseTimer -= dt;
    if (waves.phaseTimer <= 0) startWave(waves, waves.wave + 1);
    return;
  }
  if (waves.phase !== 'active') return;

  // Trickle in the remaining meteors, one pattern at a time.
  if (waves.meteorsToSpawn > 0) {
    waves.spawnTimer -= dt;
    if (waves.spawnTimer <= 0) {
      waves.spawnTimer = Math.max(0.55, 1.15 - waves.wave * 0.05);
      spawnPattern(waves, state, rng);
    }
  }

  // A shard drifts in every few seconds so the field never goes dry.
  waves.shardTimer = (waves.shardTimer ?? 0) - dt;
  if (waves.shardTimer <= 0) {
    waves.shardTimer = 2.4 + rng() * 1.6;
    spawnShard(state.shards, rng);
  }

  // Wave cleared: nothing left to spawn and nothing left alive.
  if (
    waves.meteorsToSpawn <= 0 &&
    state.meteors.length === 0 &&
    state.shooters.length === 0
  ) {
    waves.phase = 'clear';
    waves.phaseTimer = 2.4;
    state.stats.wavesCleared++;
    onWaveClear();
  }
}

// audio.js — every sound is synthesized live with WebAudio oscillators.
// No audio files, no network: the context is created on the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Call from any user gesture (click / key) so the browser allows audio. */
  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freqStart, freqEnd, duration, type, volume) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBurst(duration, volume) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + duration);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  shoot() {
    this.blip(920, 320, 0.09, 'square', 0.05);
  }

  collect(combo) {
    const base = 620 + Math.min(combo, 5) * 90;
    this.blip(base, base * 1.6, 0.12, 'sine', 0.12);
  }

  nearMiss() {
    this.blip(1400, 1900, 0.08, 'triangle', 0.09);
  }

  explosion() {
    this.noiseBurst(0.35, 0.22);
    this.blip(220, 40, 0.3, 'sawtooth', 0.1);
  }

  playerHit() {
    this.noiseBurst(0.5, 0.3);
    this.blip(320, 50, 0.45, 'sawtooth', 0.14);
  }

  powerup() {
    this.blip(520, 520, 0.07, 'sine', 0.1);
    setTimeout(() => this.blip(780, 780, 0.07, 'sine', 0.1), 70);
    setTimeout(() => this.blip(1040, 1040, 0.12, 'sine', 0.1), 140);
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => this.blip(f, f, 0.14, 'triangle', 0.1), i * 80),
    );
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) =>
      setTimeout(() => this.blip(f, f * 0.94, 0.22, 'triangle', 0.12), i * 160),
    );
  }
}

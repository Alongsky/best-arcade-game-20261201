// WebAudio bleeps for Ember Drift: every sound is a synthesized oscillator,
// so the game ships no audio files and makes no network request.

export function createSoundBank() {
  const bank = {
    context: null,
    muted: false,

    ensureContext() {
      if (this.context) {
        if (this.context.state === 'suspended') void this.context.resume();
        return this.context;
      }
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        this.context = new Ctor();
      } catch {
        this.context = null;
      }
      return this.context;
    },

    tone(startFreq, endFreq, durationSec, type, volume) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        osc.type = type;
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + durationSec);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + durationSec + 0.02);
      } catch {
        // Sound is decoration; it must never break the game.
      }
    },

    pickup(combo) {
      const base = 520 + Math.min(combo, 5) * 60;
      this.tone(base, base * 1.5, 0.12, 'sine', 0.16);
      window.setTimeout(() => this.tone(base * 1.5, base * 2, 0.1, 'sine', 0.12), 55);
    },

    nearMiss() {
      this.tone(880, 1320, 0.09, 'triangle', 0.1);
    },

    dash() {
      this.tone(300, 90, 0.18, 'sawtooth', 0.08);
    },

    hit() {
      this.tone(160, 40, 0.35, 'square', 0.2);
    },

    waveClear() {
      [523, 659, 784].forEach((freq, i) => {
        window.setTimeout(() => this.tone(freq, freq, 0.14, 'triangle', 0.12), i * 70);
      });
    },

    gameOver() {
      [392, 311, 233, 175].forEach((freq, i) => {
        window.setTimeout(() => this.tone(freq, freq * 0.94, 0.22, 'sawtooth', 0.1), i * 130);
      });
    },

    click() {
      this.tone(700, 900, 0.06, 'sine', 0.1);
    },
  };
  return bank;
}

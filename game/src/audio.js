// Ember Clash — synthesised sound effects through WebAudio, no audio files.
// Every sound is a short oscillator burst with an envelope, so the game
// stays fully offline and self-contained. The context is created lazily on
// the first user gesture; if the browser has no audio, every call is a
// harmless no-op.
export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.context.destination);
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One oscillator burst: `type` waveform, `from`/`to` frequencies, `seconds` long. */
  tone(type, from, to, seconds, volume = 1, delay = 0) {
    if (!this.context || !this.master || this.muted) return;
    try {
      const now = this.context.currentTime + delay;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // A failed blip never stops the fight.
    }
  }

  /** Filtered noise burst, for impacts and whooshes. */
  noise(seconds, volume = 1, frequency = 1200, delay = 0) {
    if (!this.context || !this.master || this.muted) return;
    try {
      const now = this.context.currentTime + delay;
      const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      const filter = this.context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(now);
    } catch {
      // A failed blip never stops the fight.
    }
  }

  jab() { this.tone('square', 220, 90, 0.07, 0.5); this.noise(0.05, 0.35, 2600); }
  kick() { this.tone('square', 170, 60, 0.11, 0.7); this.noise(0.08, 0.5, 1800); }
  heavy() { this.tone('sawtooth', 120, 40, 0.18, 0.8); this.noise(0.14, 0.6, 900); }
  block() { this.tone('triangle', 520, 380, 0.06, 0.45); }
  whiff() { this.noise(0.09, 0.22, 3200); }
  jump() { this.tone('sine', 280, 520, 0.12, 0.3); }
  fireball() { this.tone('sawtooth', 700, 180, 0.28, 0.45); this.noise(0.2, 0.3, 2400); }
  ko() {
    this.tone('sawtooth', 220, 30, 0.7, 0.9);
    this.noise(0.5, 0.7, 500);
    this.tone('sine', 880, 880, 0.12, 0.4, 0.05);
  }
  round() { this.tone('triangle', 440, 660, 0.14, 0.5); this.tone('triangle', 660, 880, 0.18, 0.5, 0.14); }
  win() {
    [523, 659, 784, 1047].forEach((freq, i) => this.tone('triangle', freq, freq, 0.22, 0.5, i * 0.13));
  }
}

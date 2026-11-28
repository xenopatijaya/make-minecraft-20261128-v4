// All sound is synthesised here, no files: short tones for digging, placing and flipping,
// a soft two-note pad underneath the run. The audio context starts on the first gesture.

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.pad = null;
    this.timer = null;
    try {
      this.muted = localStorage.getItem('flipstead.muted.v1') === '1';
    } catch {
      this.muted = false;
    }
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    try {
      localStorage.setItem('flipstead.muted.v1', muted ? '1' : '0');
    } catch {
      /* storage may be unavailable; muting still works */
    }
    if (this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.linearRampToValueAtTime(muted ? 0 : 0.55, t + 0.08);
    }
  }

  tone(freq, dur, { type = 'sine', gain = 0.16, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  noise(dur, { gain = 0.14, freq = 900, q = 0.8, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const rate = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * dur));
    const buf = this.ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.master);
    src.start(this.ctx.currentTime + delay);
  }

  mine(kind = 2) {
    const base = kind === 1 ? 300 : kind === 2 ? 210 : 520;
    this.noise(0.11, { gain: 0.16, freq: 700 + Math.random() * 250 });
    this.tone(base, 0.07, { type: 'triangle', gain: 0.07, slide: -60 });
  }

  place() {
    this.tone(180, 0.07, { type: 'square', gain: 0.08, slide: 40 });
    this.noise(0.06, { gain: 0.08, freq: 1200 });
  }

  jump() {
    this.tone(360, 0.1, { type: 'triangle', gain: 0.07, slide: 190 });
  }

  land() {
    this.noise(0.08, { gain: 0.09, freq: 420 });
  }

  flip(up) {
    this.tone(up < 0 ? 180 : 520, 0.34, { type: 'sawtooth', gain: 0.07, slide: up < 0 ? 520 : -300 });
    this.tone(up < 0 ? 360 : 260, 0.28, { type: 'sine', gain: 0.12, slide: up < 0 ? 420 : -160 });
  }

  shard(index = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66];
    const f = scale[index % scale.length];
    this.tone(f, 0.22, { type: 'triangle', gain: 0.12 });
    this.tone(f * 1.5, 0.3, { type: 'sine', gain: 0.08, delay: 0.06 });
  }

  gate() {
    [392, 493.88, 587.33, 783.99].forEach((f, i) => this.tone(f, 1.2, { type: 'sine', gain: 0.1, delay: i * 0.1 }));
  }

  hurt() {
    this.tone(220, 0.4, { type: 'sawtooth', gain: 0.12, slide: -150 });
    this.noise(0.3, { gain: 0.14, freq: 500 });
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      this.tone(f, 0.55, { type: 'triangle', gain: 0.1, delay: i * 0.12 }),
    );
  }

  lose() {
    [392, 329.63, 261.63, 196].forEach((f, i) => this.tone(f, 0.5, { type: 'sawtooth', gain: 0.08, delay: i * 0.14 }));
  }

  ui() {
    this.tone(660, 0.06, { type: 'square', gain: 0.05 });
  }

  startAmbient() {
    if (!this.ctx || this.pad) return;
    const t = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    const a = this.ctx.createOscillator();
    const b = this.ctx.createOscillator();
    a.type = 'sine';
    b.type = 'triangle';
    a.frequency.value = 55;
    b.frequency.value = 82.5;
    a.connect(filter);
    b.connect(filter);
    filter.connect(gain).connect(this.master);
    a.start(t);
    b.start(t);
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start(t);
    this.pad = { a, b, filter, gain, lfo };
    this.timer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const notes = [880, 987.77, 1174.66, 1318.5];
      this.tone(notes[Math.floor(Math.random() * notes.length)], 1.4, { type: 'sine', gain: 0.018 });
    }, 5200);
  }
}

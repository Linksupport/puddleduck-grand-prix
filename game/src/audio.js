// Puddleduck Grand Prix — WebAudio sound + engine. Default export `audio`.
// All sounds synthesized; no files. Init lazily on first user gesture.

const audio = {
  ctx: null,
  master: null,
  engineOsc: null,
  engineGain: null,
  muted: false,

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth'; osc.frequency.value = 70;
    const g = this.ctx.createGain(); g.gain.value = 0;
    osc.connect(g); g.connect(this.master); osc.start();
    this.engineOsc = osc; this.engineGain = g;
  },

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.5; },

  engine(speed01) {
    if (!this.ctx || !this.engineOsc) return;
    this.engineOsc.frequency.value = 55 + speed01 * 130;
    this.engineGain.gain.value = 0.03 + speed01 * 0.09;
  },

  _env(freq, type, dur, vol, slideTo) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur);
  },

  _noise(dur, vol, freq) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, n = this.ctx.sampleRate * dur;
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  },

  beep(n) { this._env(n === 0 ? 880 : 440, 'square', 0.18, 0.2); },
  pickup() { this._env(660, 'sine', 0.12, 0.2, 990); },
  boost() { this._noise(0.4, 0.3, 900); this._env(220, 'sawtooth', 0.35, 0.15, 440); },
  splat() { this._noise(0.2, 0.35, 300); this._env(180, 'square', 0.15, 0.15, 90); },
  spin() { this._env(300, 'sawtooth', 0.3, 0.15, 90); },
  lap() { this._env(523, 'triangle', 0.12, 0.2); setTimeout(() => this._env(659, 'triangle', 0.12, 0.2), 120); setTimeout(() => this._env(784, 'triangle', 0.2, 0.2), 240); },
  finish() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this._env(f, 'triangle', 0.3, 0.22), i * 160)); },
  click() { this._env(400, 'square', 0.06, 0.12); },
};

export default audio;

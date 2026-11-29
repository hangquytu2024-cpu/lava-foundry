// Every sound is made in code with WebAudio: filtered noise for thuds, sizzles and the
// pour, ringing partials for steel clangs, a sharp crack for a snapping beam, and short
// tone runs for the win and loss stings. Starts on the first key or click.

export class Synth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noise = null;
    this.lastAt = {};
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  /** Limits how often one kind of sound plays, so a pile-up does not roar. */
  ready(kind, gap) {
    if (!this.ctx || this.muted) return false;
    const now = this.ctx.currentTime;
    if ((this.lastAt[kind] ?? -1) + gap > now) return false;
    this.lastAt[kind] = now;
    return true;
  }

  noiseBurst(duration, freq, q, gain, type = 'bandpass') {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const env = c.createGain();
    const t = c.currentTime;
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + duration + 0.05);
  }

  tone(freq, duration, gain, type = 'sine', when = 0, slide = 0) {
    const c = this.ctx;
    const osc = c.createOscillator();
    osc.type = type;
    const t = c.currentTime + when;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + duration);
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(env);
    env.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  impact(speed, surface) {
    if (!this.ready('impact', 0.035)) return;
    const k = Math.min(1, speed / 700);
    if (surface === 'girder' || surface === 'billet') {
      const base = surface === 'billet' ? 520 : 310;
      this.tone(base, 0.35 + k * 0.3, 0.12 * k + 0.02, 'triangle');
      this.tone(base * 2.76, 0.2, 0.05 * k, 'sine');
      this.noiseBurst(0.06, 2400, 1.2, 0.18 * k);
    } else if (surface === 'plank') {
      this.noiseBurst(0.12, 380, 1.6, 0.35 * k + 0.05);
      this.tone(140, 0.1, 0.12 * k, 'sine');
    } else {
      this.noiseBurst(0.16, 220, 0.9, 0.4 * k + 0.05, 'lowpass');
    }
  }

  snap(key) {
    if (!this.ready('snap', 0.05)) return;
    if (key === 'plank') {
      this.noiseBurst(0.22, 1600, 0.7, 0.7);
      this.tone(90, 0.25, 0.25, 'sawtooth', 0, -40);
    } else {
      this.noiseBurst(0.12, 3200, 1, 0.5);
      this.tone(880, 0.6, 0.18, 'triangle', 0, -500);
      this.tone(1310, 0.4, 0.08, 'sine');
    }
  }

  sizzle() {
    if (!this.ready('sizzle', 0.12)) return;
    this.noiseBurst(0.35, 5200, 0.6, 0.08, 'highpass');
  }

  burn() {
    if (!this.ready('burn', 0.1)) return;
    this.noiseBurst(0.6, 700, 0.5, 0.35, 'lowpass');
  }

  lava() {
    if (!this.ready('lava', 0.08)) return;
    this.noiseBurst(0.5, 300, 0.8, 0.45, 'lowpass');
    this.tone(70, 0.4, 0.2, 'sine', 0, -30);
  }

  pour() {
    if (!this.ready('pour', 0.2)) return;
    this.noiseBurst(0.4, 900, 0.7, 0.12);
  }

  deliver(count) {
    if (!this.ready('deliver', 0.05)) return;
    this.tone(440 * Math.pow(2, Math.min(count, 8) / 12), 0.3, 0.12, 'triangle');
  }

  place() {
    if (!this.ready('place', 0.03)) return;
    this.tone(220, 0.08, 0.12, 'square', 0, -60);
    this.noiseBurst(0.05, 1800, 2, 0.12);
  }

  click() {
    if (!this.ready('click', 0.03)) return;
    this.tone(660, 0.05, 0.07, 'square');
  }

  deny() {
    if (!this.ready('deny', 0.12)) return;
    this.tone(140, 0.14, 0.12, 'square', 0, -40);
  }

  win() {
    if (!this.ctx || this.muted) return;
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.4, 0.13, 'triangle', i * 0.11));
  }

  lose() {
    if (!this.ctx || this.muted) return;
    [330, 262, 196].forEach((f, i) => this.tone(f, 0.45, 0.12, 'sawtooth', i * 0.16));
  }

  /** Plays the sounds for one frame's world events. */
  consume(events) {
    for (const e of events) {
      if (e.type === 'impact') this.impact(e.speed, e.surface);
      else if (e.type === 'break') this.snap(e.key);
      else if (e.type === 'burn') this.burn();
      else if (e.type === 'sizzle') this.sizzle();
      else if (e.type === 'lava') this.lava();
      else if (e.type === 'pour') this.pour();
      else if (e.type === 'deliver') this.deliver(e.count);
    }
  }
}

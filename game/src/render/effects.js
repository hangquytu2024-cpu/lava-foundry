// Visual effects that show force: sparks on hard hits, splinters and flame when a beam
// snaps or chars, lava splashes, smoke, floating labels and a camera shake scaled to
// the blow. Seeded randomness, so a screenshot scene renders the same every time.

import { createRng } from '../core/rng.js';

export class Effects {
  constructor(seed = 5) {
    this.rng = createRng(seed);
    this.particles = [];
    this.labels = [];
    this.shake = 0;
  }

  reset() {
    this.particles.length = 0;
    this.labels.length = 0;
    this.shake = 0;
  }

  emit(kind, x, y, count, speed, spread = Math.PI * 2, dir = -Math.PI / 2) {
    const r = this.rng;
    for (let i = 0; i < count; i++) {
      const a = dir + (r() - 0.5) * spread;
      const v = speed * (0.3 + r() * 0.9);
      this.particles.push({
        kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0, max: kind === 'smoke' ? 1.6 + r() : 0.35 + r() * 0.6,
        size: kind === 'smoke' ? 8 + r() * 10 : kind === 'splinter' ? 5 + r() * 6 : 1.5 + r() * 2,
        spin: (r() - 0.5) * 14, angle: r() * 6.28,
      });
    }
    if (this.particles.length > 900) this.particles.splice(0, this.particles.length - 900);
  }

  label(text, x, y, color) {
    this.labels.push({ text, x, y, color, life: 0, max: 1.4 });
  }

  /** Turns world events into effects; returns nothing, the audio side reads the same events. */
  consume(events) {
    for (const e of events) {
      if (e.type === 'impact') {
        const n = Math.min(26, Math.floor(e.speed / 40));
        this.emit('spark', e.x, e.y, n, e.speed * 0.5, Math.PI * 1.1);
        if (e.speed > 380) this.shake = Math.max(this.shake, Math.min(7, e.speed / 120));
      } else if (e.type === 'break') {
        this.emit(e.key === 'plank' ? 'splinter' : 'spark', e.x, e.y, 18, 260);
        this.emit('spark', e.x, e.y, 22, 340);
        this.label(`SNAP ${e.pct}%`, e.x, e.y - 18, '#ff5a3c');
        this.shake = Math.max(this.shake, 9);
      } else if (e.type === 'burn') {
        this.emit('flame', e.x, e.y, 26, 120, Math.PI * 0.8);
        this.emit('smoke', e.x, e.y, 6, 40, Math.PI * 0.6);
        this.label('CHARRED', e.x, e.y - 18, '#ffb347');
      } else if (e.type === 'bubble') {
        this.emit('flame', e.x, e.y, 4, 70, Math.PI * 0.4);
        this.emit('smoke', e.x, e.y - 6, 1, 25, Math.PI * 0.3);
      } else if (e.type === 'sizzle') {
        this.emit('smoke', e.x, e.y, 1, 30, Math.PI * 0.5);
      } else if (e.type === 'lava') {
        this.emit('flame', e.x, e.y, 30, 260, Math.PI * 0.7);
        this.emit('smoke', e.x, e.y, 4, 50, Math.PI * 0.5);
        this.label('LOST', e.x, e.y - 30, '#ff7a45');
      } else if (e.type === 'deliver') {
        this.emit('spark', e.x, e.y, 20, 200, Math.PI * 0.9);
        this.label(`+100  ${e.count}`, e.x, e.y - 30, '#ffe08a');
      } else if (e.type === 'pour') {
        this.emit('flame', e.x, e.y, 8, 90, Math.PI * 0.6, 0);
      }
    }
  }

  update(dt) {
    for (const p of this.particles) {
      p.life += dt;
      const drag = p.kind === 'smoke' ? 0.96 : 0.99;
      p.vx *= drag;
      p.vy = p.vy * drag + (p.kind === 'smoke' ? -20 : p.kind === 'flame' ? 160 : 700) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.max);
    for (const l of this.labels) {
      l.life += dt;
      l.y -= 26 * dt;
    }
    this.labels = this.labels.filter((l) => l.life < l.max);
    this.shake *= Math.pow(0.02, dt);
    if (this.shake < 0.05) this.shake = 0;
  }

  shakeOffset() {
    if (!this.shake) return [0, 0];
    return [(this.rng() - 0.5) * this.shake * 2, (this.rng() - 0.5) * this.shake * 2];
  }

  draw(g) {
    g.save();
    for (const p of this.particles) {
      const k = 1 - p.life / p.max;
      if (p.kind === 'spark') {
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = `rgba(255,${180 + 60 * k},${90 * k},${k})`;
        g.lineWidth = p.size;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        g.stroke();
      } else if (p.kind === 'flame') {
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = `rgba(255,${100 + 120 * k},30,${0.8 * k})`;
        g.beginPath();
        g.arc(p.x, p.y, p.size * (1 + k), 0, Math.PI * 2);
        g.fill();
      } else if (p.kind === 'smoke') {
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = `rgba(40,34,36,${0.35 * k})`;
        g.beginPath();
        g.arc(p.x, p.y, p.size * (2 - k), 0, Math.PI * 2);
        g.fill();
      } else if (p.kind === 'splinter') {
        g.globalCompositeOperation = 'source-over';
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.angle);
        g.fillStyle = `rgba(150,96,48,${k})`;
        g.fillRect(-p.size / 2, -1.5, p.size, 3);
        g.restore();
      }
    }
    g.globalCompositeOperation = 'source-over';
    g.textAlign = 'center';
    g.font = 'bold 18px "Trebuchet MS", system-ui, sans-serif';
    for (const l of this.labels) {
      const k = 1 - l.life / l.max;
      g.globalAlpha = Math.min(1, k * 2);
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(0,0,0,0.8)';
      g.strokeText(l.text, l.x, l.y);
      g.fillStyle = l.color;
      g.fillText(l.text, l.x, l.y);
    }
    g.restore();
  }
}

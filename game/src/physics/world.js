// The foundry world: joints (nodes), the beams between them, hot billets and fixed rock.
// It advances in fixed steps of 1/120 s with position-based dynamics: integrate, then
// satisfy beams and contacts over a fixed number of passes. Each beam sums the force it
// carried in a step; past its material's strength it snaps, and a plank that soaks up
// enough heat from the billets rolling on it chars through.

import { beamLimit } from './materials.js';
import { collideBilletBeam, collideBillets, makeSegment, pushCircleFromSegment } from './contacts.js';

export const STEP = 1 / 120;
export const GRAVITY = 900;
const ITERATIONS = 12;
const AIR_DAMPING = 0.9995;
const LAVA_DAMPING = 0.86;
const MAX_STEP_MOVE = 16;
const NODE_RADIUS = 4;
const IMPACT_EVENT_SPEED = 120;
const BOUNDS = { minX: -300, maxX: 1580, minY: -400 };

export class World {
  constructor(lavaY) {
    this.lavaY = lavaY;
    this.nodes = [];
    this.beams = [];
    this.billets = [];
    this.statics = [];
    this.events = [];
    this.time = 0;
    this.firstBreak = null;
    this.breaks = 0;
  }

  addStaticPolygon(points) {
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      this.statics.push(makeSegment(x1, y1, x2, y2));
    }
  }

  addStaticSegment(x1, y1, x2, y2) {
    this.statics.push(makeSegment(x1, y1, x2, y2));
  }

  addNode(x, y, fixed = false) {
    const node = { x, y, px: x, py: y, sx: x, sy: y, mass: 0, inv: 0, fixed };
    this.nodes.push(node);
    return node;
  }

  addBeam(a, b, mat, source = -1) {
    const rest = Math.hypot(b.x - a.x, b.y - a.y);
    const beam = {
      a, b, mat, rest, source,
      acc: 0, force: 0, load: 0, heat: 0, broken: false, burnt: false, cause: '',
    };
    const half = mat.density * rest * 0.5;
    a.mass += half;
    b.mass += half;
    this.beams.push(beam);
    return beam;
  }

  /** Call once the structure is built: turns each joint's gathered mass into an inverse mass. */
  finalize() {
    for (const n of this.nodes) n.inv = n.fixed ? 0 : 1 / Math.max(0.05, n.mass);
  }

  addBillet(x, y, r, vx, vy, heat = 1) {
    const mass = 0.02 * r * r;
    const billet = {
      x, y, px: x - vx * STEP, py: y - vy * STEP, sx: x, sy: y,
      r, mass, inv: 1 / mass, heat, angle: 0, cool: 0,
      state: 'live', still: 0, age: 0, id: this.billets.length,
    };
    this.billets.push(billet);
    return billet;
  }

  step() {
    this.time += STEP;
    const g = GRAVITY * STEP * STEP;
    for (const n of this.nodes) {
      if (n.inv === 0) continue;
      integrate(n, g, n.y > this.lavaY ? LAVA_DAMPING : AIR_DAMPING);
    }
    for (const b of this.billets) {
      if (b.state === 'lost') continue;
      integrate(b, g, AIR_DAMPING);
      b.age += STEP;
      if (b.cool > 0) b.cool -= STEP;
    }
    for (const beam of this.beams) beam.acc = 0;
    for (let it = 0; it < ITERATIONS; it++) {
      this.solveBeams();
      this.solveContacts(it === 0);
    }
    this.measureLoads();
    this.updateHeat();
    this.guard();
  }

  solveBeams() {
    for (const beam of this.beams) {
      const a = beam.a;
      const b = beam.b;
      const w = a.inv + b.inv;
      if (w === 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 1e-6) continue;
      if (beam.mat.tensionOnly && d <= beam.rest) continue;
      const k = beam.mat.stiffness;
      const stretch = (d - beam.rest) * k;
      beam.acc += stretch / w;
      const s = stretch / (d * w);
      a.x += dx * s * a.inv;
      a.y += dy * s * a.inv;
      b.x -= dx * s * b.inv;
      b.y -= dy * s * b.inv;
    }
  }

  solveContacts(first) {
    const billets = this.billets;
    for (let i = 0; i < billets.length; i++) {
      const bil = billets[i];
      if (bil.state === 'lost') continue;
      for (const seg of this.statics) {
        const vn = pushCircleFromSegment(bil, bil.r, seg, first ? 0.012 : 0, 0.18);
        if (first && vn > 0) this.reportImpact(bil, vn, 'rock', null);
      }
      for (const beam of this.beams) {
        if (!beam.mat.collides) continue;
        const vn = collideBilletBeam(bil, beam, first ? 0.012 : 0);
        if (first && vn > -1) {
          if (vn > 0) this.reportImpact(bil, vn, beam.mat.key, beam);
          beam.heat = Math.min(1.25, beam.heat + bil.heat * beam.mat.heatGain * STEP);
        }
      }
      for (let j = i + 1; j < billets.length; j++) {
        if (billets[j].state === 'lost') continue;
        const vn = collideBillets(bil, billets[j]);
        if (first && vn > 0) this.reportImpact(bil, vn, 'billet', null);
      }
    }
    for (const n of this.nodes) {
      if (n.inv === 0) continue;
      for (const seg of this.statics) pushCircleFromSegment(n, NODE_RADIUS, seg, 0.3, 0.1);
    }
  }

  reportImpact(billet, vnStep, surface, beam) {
    const speed = vnStep / STEP;
    if (speed < IMPACT_EVENT_SPEED || billet.cool > 0) return;
    billet.cool = 0.09;
    this.events.push({ type: 'impact', x: billet.x, y: billet.y + billet.r * 0.6, speed, surface, heat: billet.heat });
    if (beam && beam.mat.burns && billet.heat > 0.4) this.events.push({ type: 'sizzle', x: billet.x, y: billet.y + billet.r });
  }

  measureLoads() {
    const inv = 1 / (STEP * STEP);
    for (const beam of this.beams) {
      beam.force = beam.acc * inv;
      beam.load = beam.load * 0.9 + Math.abs(beam.force) * 0.1;
      if (beam.broken) continue;
      const limit = beamLimit(beam);
      if (beam.load > limit) this.breakBeam(beam, 'overload', beam.load / limit);
    }
  }

  updateHeat() {
    for (const beam of this.beams) {
      beam.heat = Math.max(0, beam.heat - 0.05 * STEP);
      // A piece that falls into the lava heats through, chars if it is oak, and bubbles.
      const sunk = (beam.a.y > this.lavaY ? 1 : 0) + (beam.b.y > this.lavaY ? 1 : 0);
      if (sunk) {
        beam.heat = Math.min(1.25, beam.heat + 0.6 * sunk * STEP);
        if (Math.floor(this.time * 6) !== Math.floor((this.time - STEP) * 6)) {
          const end = beam.a.y > this.lavaY ? beam.a : beam.b;
          this.events.push({ type: 'bubble', x: end.x, y: this.lavaY });
        }
      }
      if (beam.mat.burns && !beam.burnt && beam.heat >= 1) {
        beam.burnt = true;
        if (!beam.broken) this.breakBeam(beam, 'charred', 1);
        else this.events.push({ type: 'burn', x: (beam.a.x + beam.b.x) / 2, y: (beam.a.y + beam.b.y) / 2 });
      }
    }
    for (const b of this.billets) {
      if (b.state === 'lost') continue;
      b.heat = Math.max(0.22, b.heat - 0.01 * STEP);
      b.angle += (b.x - b.px) / b.r;
      if (b.y - b.r * 0.3 > this.lavaY) {
        b.state = 'lost';
        this.events.push({ type: 'lava', x: b.x, y: this.lavaY, billet: b });
      }
    }
  }

  /** Snaps a beam: one end tears free (both, for a charred plank) and the piece falls on. */
  breakBeam(beam, cause, ratio) {
    beam.broken = true;
    beam.cause = cause;
    this.breaks++;
    const ends = cause === 'charred' ? ['a', 'b'] : [beam.a.fixed ? 'b' : 'a'];
    if (cause !== 'charred' && beam.a.fixed && beam.b.fixed) ends[0] = 'b';
    const half = beam.mat.density * beam.rest * 0.5;
    for (const end of ends) {
      const old = beam[end];
      if (!old.fixed) {
        old.mass = Math.max(0.05, old.mass - half);
        old.inv = 1 / old.mass;
      }
      const piece = this.addNode(old.x, old.y, false);
      piece.px = old.px;
      piece.py = old.py;
      piece.mass = Math.max(0.05, half);
      piece.inv = 1 / piece.mass;
      beam[end] = piece;
    }
    const x = (beam.a.x + beam.b.x) / 2;
    const y = (beam.a.y + beam.b.y) / 2;
    const pct = Math.round(ratio * 100);
    if (!this.firstBreak) this.firstBreak = { source: beam.source, key: beam.mat.key, cause, pct, x, y, time: this.time };
    this.events.push({ type: cause === 'charred' ? 'burn' : 'break', x, y, key: beam.mat.key, pct });
  }

  /** Keeps every body finite and inside the world, so chaos never turns into NaN. */
  guard() {
    const floor = this.lavaY + 70;
    const fix = (p) => {
      if (!Number.isFinite(p.x + p.y + p.px + p.py)) {
        p.x = p.px = p.sx;
        p.y = p.py = p.sy;
      }
      if (p.x < BOUNDS.minX) p.x = p.px = BOUNDS.minX;
      if (p.x > BOUNDS.maxX) p.x = p.px = BOUNDS.maxX;
      if (p.y < BOUNDS.minY) p.y = p.py = BOUNDS.minY;
      if (p.y > floor) p.y = p.py = floor;
    };
    for (const n of this.nodes) if (n.inv > 0) fix(n);
    for (const b of this.billets) if (b.state !== 'lost') fix(b);
  }
}

function integrate(p, g, damping) {
  let vx = (p.x - p.px) * damping;
  let vy = (p.y - p.py) * damping + g;
  const s = Math.sqrt(vx * vx + vy * vy);
  if (s > MAX_STEP_MOVE) {
    vx *= MAX_STEP_MOVE / s;
    vy *= MAX_STEP_MOVE / s;
  }
  p.px = p.x;
  p.py = p.y;
  p.x += vx;
  p.y += vy;
}

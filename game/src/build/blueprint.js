// A blueprint is the player's build on paper: joints (the level's fixed bolts first, then
// free joints) and beams between them. It checks a placement before it is made, prices
// it, keeps snapshots for undo, and turns itself into a live World for the pour.

import { MATERIALS, beamCost } from '../physics/materials.js';
import { insideRock } from '../levels/levels.js';

export const GRID = 20;
export const SNAP_RADIUS = 16;
const MIN_LENGTH = 24;
const MAX_BEAMS = 140;

export class Blueprint {
  constructor(level) {
    this.level = level;
    this.points = level.anchors.map(([x, y]) => ({ x, y, anchor: true }));
    this.beams = [];
  }

  get spent() {
    let total = 0;
    for (const b of this.beams) total += beamCost(b.mat, this.beamLength(b));
    return total;
  }

  beamLength(b) {
    const p = this.points[b.p];
    const q = this.points[b.q];
    return Math.hypot(q.x - p.x, q.y - p.y);
  }

  snapshot() {
    return JSON.stringify({ points: this.points, beams: this.beams });
  }

  restore(text) {
    const data = JSON.parse(text);
    this.points = data.points;
    this.beams = data.beams;
  }

  nearestPoint(x, y, radius = SNAP_RADIUS, skip = -1) {
    let best = -1;
    let bestD = radius;
    this.points.forEach((p, i) => {
      if (i === skip) return;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  nearestBeam(x, y, radius = 10) {
    let best = -1;
    let bestD = radius;
    this.beams.forEach((b, i) => {
      const p = this.points[b.p];
      const q = this.points[b.q];
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / len2));
      const d = Math.hypot(p.x + dx * t - x, p.y + dy * t - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  /** Where a beam dragged from point `from` toward (x, y) would end: a joint, a grid cross, or its full length. */
  snapEnd(from, x, y, matKey) {
    const start = this.points[from];
    const hit = this.nearestPoint(x, y, SNAP_RADIUS, from);
    if (hit >= 0) return { x: this.points[hit].x, y: this.points[hit].y, point: hit };
    let ex = Math.round(x / GRID) * GRID;
    let ey = Math.round(y / GRID) * GRID;
    const maxLen = MATERIALS[matKey].maxLen;
    const len = Math.hypot(ex - start.x, ey - start.y);
    if (len > maxLen) {
      const dx = x - start.x;
      const dy = y - start.y;
      const raw = Math.hypot(dx, dy) || 1;
      ex = start.x + (dx / raw) * maxLen;
      ey = start.y + (dy / raw) * maxLen;
    }
    return { x: ex, y: ey, point: -1 };
  }

  /** Whether a beam from `from` to `end` may be placed, and why not. */
  check(from, end, matKey) {
    const start = this.points[from];
    const mat = MATERIALS[matKey];
    const len = Math.hypot(end.x - start.x, end.y - start.y);
    const cost = beamCost(matKey, len);
    const out = { ok: false, reason: '', len, cost };
    if (!this.level.materials.includes(matKey)) out.reason = 'Not stocked on this floor';
    else if (len < MIN_LENGTH) out.reason = 'Too short';
    else if (len > mat.maxLen + 0.5) out.reason = 'Too long';
    else if (end.point < 0 && insideRock(this.level, end.x, end.y)) out.reason = 'Inside rock';
    else if (end.point >= 0 && this.beams.some((b) => (b.p === from && b.q === end.point) || (b.q === from && b.p === end.point))) out.reason = 'Already joined';
    else if (this.beams.length >= MAX_BEAMS) out.reason = 'Part limit reached';
    else if (this.spent + cost > this.level.budget) out.reason = 'Over budget';
    else out.ok = true;
    return out;
  }

  addBeam(from, end, matKey) {
    let q = end.point;
    if (q < 0) {
      this.points.push({ x: Math.round(end.x * 10) / 10, y: Math.round(end.y * 10) / 10, anchor: false });
      q = this.points.length - 1;
    }
    this.beams.push({ p: from, q, mat: matKey });
    return this.beams.length - 1;
  }

  removeBeam(index) {
    this.beams.splice(index, 1);
    this.pruneJoints();
  }

  clear() {
    this.beams = [];
    this.pruneJoints();
  }

  /** Drops free joints no beam uses any more, renumbering the beams that remain. */
  pruneJoints() {
    const used = new Set();
    for (const b of this.beams) {
      used.add(b.p);
      used.add(b.q);
    }
    const remap = [];
    const kept = [];
    this.points.forEach((p, i) => {
      if (p.anchor || used.has(i)) {
        remap[i] = kept.length;
        kept.push(p);
      }
    });
    this.points = kept;
    for (const b of this.beams) {
      b.p = remap[b.p];
      b.q = remap[b.q];
    }
  }

  /** Builds the structure into `world`: bolts become fixed nodes, beams carry their blueprint index. */
  buildInto(world) {
    const nodes = this.points.map((p) => world.addNode(p.x, p.y, p.anchor));
    this.beams.forEach((b, i) => world.addBeam(nodes[b.p], nodes[b.q], MATERIALS[b.mat], i));
    world.finalize();
    return nodes;
  }
}

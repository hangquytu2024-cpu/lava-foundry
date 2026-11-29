// One pour: the level's rock and the player's blueprint built into a World, the ladles
// tipping billets on schedule, and the bookkeeping of where every billet ended up
// (in the mould, in the lava, or stuck on the build). It advances in fixed steps only.

import { STEP, World } from '../physics/world.js';
import { LAVA_Y } from '../levels/levels.js';
import { createRng } from '../core/rng.js';

const STUCK_SPEED = 10;
const STUCK_TIME = 1.6;
const OVERTIME = 14;

export class PourRun {
  constructor(level, blueprint) {
    this.level = level;
    this.world = new World(LAVA_Y);
    for (const poly of level.solids) this.world.addStaticPolygon(poly);
    this.addMouldWalls();
    blueprint.buildInto(this.world);
    this.rng = createRng(level.seed);
    this.ladles = level.pours.map((p) => ({ ...p, poured: 0, next: p.delay, tilt: 0 }));
    this.total = this.ladles.reduce((n, l) => n + l.count, 0);
    this.delivered = 0;
    this.lost = 0;
    this.stuck = 0;
    this.time = 0;
    this.lastPourAt = 0;
    this.done = false;
    this.notes = [];
  }

  addMouldWalls() {
    const m = this.level.mould;
    // The mould is a notch in the rock; its far rim gets a steel lip that stops a billet rolling past.
    this.world.addStaticSegment(m.x2, m.y1 - 24, m.x2, m.y1);
  }

  /** Adds a billet by hand (Free Foundry's B key). */
  dropBillet(x, y) {
    const b = this.world.addBillet(x, y, 13, 0, 0, 1);
    this.total++;
    return b;
  }

  step() {
    if (this.done) return;
    this.time += STEP;
    this.pour();
    this.world.step();
    this.track();
  }

  pour() {
    for (const ladle of this.ladles) {
      const pouring = ladle.poured < ladle.count && this.time >= ladle.next - 0.5;
      ladle.tilt += ((pouring ? 1 : 0) - ladle.tilt) * 0.04;
      if (ladle.poured >= ladle.count || this.time < ladle.next) continue;
      const jitter = (this.rng() - 0.5) * 30;
      this.world.addBillet(ladle.x, ladle.y, ladle.r, ladle.vx + jitter, ladle.vy, 1);
      this.world.events.push({ type: 'pour', x: ladle.x, y: ladle.y });
      ladle.poured++;
      ladle.next = this.time + ladle.interval;
      this.lastPourAt = this.time;
    }
  }

  /**
   * Updates each billet's state, then recounts the totals from those states, so a billet
   * that bounces back out of the mould or rolls free after sticking is never counted twice.
   */
  track() {
    const m = this.level.mould;
    for (const b of this.world.billets) {
      if (b.state === 'lost') continue;
      const inMould = b.x > m.x1 && b.x < m.x2 && b.y > m.y1 - 4 && b.y < m.y2;
      if (inMould) {
        if (b.state !== 'delivered') {
          b.state = 'delivered';
          if (!b.announced) {
            b.announced = true;
            this.world.events.push({ type: 'deliver', x: b.x, y: b.y, count: this.countDelivered() });
          }
        }
        continue;
      }
      if (b.state === 'delivered') b.state = 'live';
      const speed = Math.hypot(b.x - b.px, b.y - b.py) / STEP;
      b.still = speed < STUCK_SPEED ? b.still + STEP : 0;
      if (b.state === 'live' && b.still > STUCK_TIME) b.state = 'stuck';
      else if (b.state === 'stuck' && b.still === 0) b.state = 'live';
    }
    this.delivered = this.countDelivered();
    this.lost = this.world.billets.filter((b) => b.state === 'lost').length;
    this.stuck = this.world.billets.filter((b) => b.state === 'stuck').length;
    const poured = this.ladles.every((l) => l.poured >= l.count);
    const settled = this.world.billets.every((b) => b.state !== 'live');
    if (poured && this.time > this.lastPourAt + 1 && (settled || this.time > this.lastPourAt + OVERTIME)) this.done = true;
  }

  countDelivered() {
    return this.world.billets.filter((b) => b.state === 'delivered').length;
  }
}

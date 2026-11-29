// Contact resolution for the foundry world: billets against rock, beams and each other,
// and loose joints against rock. Every function moves positions (Verlet style), so
// velocity follows from position and the step stays stable when a structure collapses.

export function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 1e-9 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return { t, x: ax + dx * t, y: ay + dy * t };
}

/**
 * Pushes a circle out of a fixed segment and rewrites its velocity: the normal part
 * bounces by `bounce`, the tangent part loses `friction`. Returns the approach speed
 * in px per step, or -1 when the two do not touch.
 */
export function pushCircleFromSegment(body, radius, seg, friction, bounce) {
  if (body.x + radius < seg.minX || body.x - radius > seg.maxX) return -1;
  if (body.y + radius < seg.minY || body.y - radius > seg.maxY) return -1;
  const q = closestOnSegment(body.x, body.y, seg.x1, seg.y1, seg.x2, seg.y2);
  let nx = body.x - q.x;
  let ny = body.y - q.y;
  const d2 = nx * nx + ny * ny;
  if (d2 >= radius * radius) return -1;
  const d = Math.sqrt(d2);
  if (d < 1e-6) {
    nx = seg.nx;
    ny = seg.ny;
  } else {
    nx /= d;
    ny /= d;
  }
  const vx = body.x - body.px;
  const vy = body.y - body.py;
  const vn = vx * nx + vy * ny;
  const vt = vx * -ny + vy * nx;
  const pen = radius - d;
  body.x += nx * pen;
  body.y += ny * pen;
  const vnAfter = vn < 0 ? -vn * bounce : vn;
  const vtAfter = vt * (1 - friction);
  body.px = body.x - (nx * vnAfter - ny * vtAfter);
  body.py = body.y - (ny * vnAfter + nx * vtAfter);
  return -vn;
}

/**
 * A billet against a built beam. Both move, shared by inverse mass, the beam's share
 * split between its two joints by where the billet touches it. Returns the approach
 * speed in px per step, or -1 when they do not touch.
 */
export function collideBilletBeam(billet, beam, friction) {
  const a = beam.a;
  const b = beam.b;
  const r = billet.r + beam.mat.thick * 0.5;
  if (billet.x + r < Math.min(a.x, b.x) || billet.x - r > Math.max(a.x, b.x)) return -1;
  if (billet.y + r < Math.min(a.y, b.y) || billet.y - r > Math.max(a.y, b.y)) return -1;
  const q = closestOnSegment(billet.x, billet.y, a.x, a.y, b.x, b.y);
  let nx = billet.x - q.x;
  let ny = billet.y - q.y;
  const d2 = nx * nx + ny * ny;
  if (d2 >= r * r) return -1;
  const d = Math.sqrt(d2);
  if (d < 1e-6) {
    const lx = b.x - a.x;
    const ly = b.y - a.y;
    const l = Math.hypot(lx, ly) || 1;
    nx = -ly / l;
    ny = lx / l;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
  } else {
    nx /= d;
    ny /= d;
  }
  const t = q.t;
  const wa = a.inv * (1 - t);
  const wb = b.inv * t;
  const w = billet.inv + wa * (1 - t) + wb * t;
  if (w <= 0) return -1;
  const beamVx = (a.x - a.px) * (1 - t) + (b.x - b.px) * t;
  const beamVy = (a.y - a.py) * (1 - t) + (b.y - b.py) * t;
  const rvx = billet.x - billet.px - beamVx;
  const rvy = billet.y - billet.py - beamVy;
  const vn = rvx * nx + rvy * ny;
  const lambda = (r - d) / w;
  billet.x += nx * lambda * billet.inv;
  billet.y += ny * lambda * billet.inv;
  a.x -= nx * lambda * wa;
  a.y -= ny * lambda * wa;
  b.x -= nx * lambda * wb;
  b.y -= ny * lambda * wb;
  const vt = rvx * -ny + rvy * nx;
  billet.px += -ny * vt * friction;
  billet.py += nx * vt * friction;
  if (vn < 0) {
    // Soak up most of the bounce so billets settle onto a chute instead of skipping off it.
    billet.px += nx * vn * 0.6;
    billet.py += ny * vn * 0.6;
  }
  return -vn;
}

/** Two billets pushed apart by inverse mass. Returns the approach speed in px per step, or -1. */
export function collideBillets(p, q) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const r = p.r + q.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r || d2 < 1e-9) return -1;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  const w = p.inv + q.inv;
  const pen = (r - d) / w;
  const vn = (q.x - q.px - (p.x - p.px)) * nx + (q.y - q.py - (p.y - p.py)) * ny;
  p.x -= nx * pen * p.inv;
  p.y -= ny * pen * p.inv;
  q.x += nx * pen * q.inv;
  q.y += ny * pen * q.inv;
  return -vn;
}

/** A fixed segment with its bounding box and a fallback normal, ready for contact tests. */
export function makeSegment(x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  return {
    x1, y1, x2, y2,
    minX: Math.min(x1, x2), maxX: Math.max(x1, x2),
    minY: Math.min(y1, y2), maxY: Math.max(y1, y2),
    nx: (y2 - y1) / len, ny: -(x2 - x1) / len,
  };
}

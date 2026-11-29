// Draws the play scene in world space: lava, rock, the mould, crane rail and ladles,
// the player's beams by material (riveted steel, oak grain, chain links, coiled
// springs) with heat and stress colouring, and the glowing billets.

import { MATERIALS, beamLimit } from '../physics/materials.js';
import { LAVA_Y, WORLD_W } from '../levels/levels.js';

export function stressColor(ratio) {
  const r = Math.max(0, Math.min(1, ratio));
  if (r < 0.5) return `rgb(${Math.round(80 + 350 * r)},220,90)`;
  return `rgb(255,${Math.round(220 - 360 * (r - 0.5))},${Math.round(90 - 120 * (r - 0.5))})`;
}

export function drawLava(g, time) {
  const glow = g.createLinearGradient(0, LAVA_Y - 160, 0, LAVA_Y);
  glow.addColorStop(0, 'rgba(255,90,20,0)');
  glow.addColorStop(1, 'rgba(255,110,30,0.35)');
  g.fillStyle = glow;
  g.fillRect(0, LAVA_Y - 160, WORLD_W, 160);
  const body = g.createLinearGradient(0, LAVA_Y, 0, 720);
  body.addColorStop(0, '#ffcf5a');
  body.addColorStop(0.15, '#ff7a1c');
  body.addColorStop(1, '#7a1505');
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(0, 720);
  for (let x = 0; x <= WORLD_W; x += 16) {
    g.lineTo(x, LAVA_Y + Math.sin(x * 0.03 + time * 1.7) * 3 + Math.sin(x * 0.011 - time) * 2);
  }
  g.lineTo(WORLD_W, 720);
  g.fill();
  // Cooling crust plates drifting on the surface.
  g.fillStyle = 'rgba(70,16,6,0.55)';
  for (let i = 0; i < 14; i++) {
    const x = ((i * 97 + time * 14) % (WORLD_W + 80)) - 40;
    const y = LAVA_Y + 14 + ((i * 37) % 50);
    g.beginPath();
    g.ellipse(x, y, 22 + (i % 4) * 8, 5, 0, 0, Math.PI * 2);
    g.fill();
  }
}

export function drawSolids(g, level, textures) {
  for (const poly of level.solids) {
    g.beginPath();
    poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = textures.rock;
    g.fill();
    g.save();
    g.clip();
    const heat = g.createLinearGradient(0, LAVA_Y - 120, 0, LAVA_Y + 40);
    heat.addColorStop(0, 'rgba(255,90,20,0)');
    heat.addColorStop(1, 'rgba(255,110,30,0.45)');
    g.fillStyle = heat;
    g.fillRect(0, LAVA_Y - 120, WORLD_W, 200);
    g.restore();
    g.strokeStyle = '#5a463e';
    g.lineWidth = 3;
    g.stroke();
  }
}

export function drawMould(g, mould, filled, needed, time) {
  const { x1, y1, x2, y2 } = mould;
  const glow = filled > 0 ? 0.25 + 0.1 * Math.sin(time * 4) : 0;
  g.fillStyle = '#17130f';
  g.fillRect(x1, y1, x2 - x1, y2 - y1);
  if (glow) {
    g.fillStyle = `rgba(255,140,40,${glow})`;
    g.fillRect(x1, y1, x2 - x1, y2 - y1);
  }
  g.strokeStyle = '#8fa3b5';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x1, y2);
  g.lineTo(x2, y2);
  g.lineTo(x2, y1 - 24);
  g.stroke();
  g.fillStyle = '#c9d6e0';
  for (let x = x1 + 10; x < x2; x += 22) {
    g.beginPath();
    g.arc(x, y2 - 3, 2, 0, Math.PI * 2);
    g.fill();
  }
  const cx = (x1 + x2) / 2;
  g.font = 'bold 15px "Trebuchet MS", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = '#ffe08a';
  g.fillText(needed > 0 ? `MOULD  ${filled}   need ${needed}` : `MOULD  ${filled}`, cx, y2 + 22);
}

export function drawRail(g, rail) {
  if (!rail) return;
  g.fillStyle = '#3d4753';
  g.fillRect(rail.x1, rail.y - 14, rail.x2 - rail.x1, 10);
  g.fillStyle = '#6f8496';
  g.fillRect(rail.x1, rail.y - 14, rail.x2 - rail.x1, 3);
  g.strokeStyle = '#2b323b';
  g.lineWidth = 6;
  for (const x of [rail.x1 + 10, rail.x2 - 10]) {
    g.beginPath();
    g.moveTo(x, rail.y - 14);
    g.lineTo(x, 100);
    g.stroke();
  }
}

export function drawLadle(g, ladle, time) {
  const tilt = ladle.tilt ?? 0;
  g.save();
  if (ladle.overhead) {
    g.translate(ladle.x, ladle.y - 34);
    g.strokeStyle = '#2b323b';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-24, -26);
    g.lineTo(0, -70);
    g.lineTo(24, -26);
    g.stroke();
    g.rotate(Math.PI + tilt * 0.9);
  } else {
    g.translate(ladle.x - 34, ladle.y - 18);
    g.strokeStyle = '#2b323b';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -30);
    g.lineTo(0, -200);
    g.stroke();
    g.rotate(-0.15 + tilt * 0.75);
  }
  // Bucket body.
  g.fillStyle = '#39424d';
  g.beginPath();
  g.moveTo(-30, -26);
  g.lineTo(34, -26);
  g.lineTo(26, 28);
  g.lineTo(-24, 28);
  g.closePath();
  g.fill();
  g.strokeStyle = '#8fa3b5';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#ffb347';
  g.beginPath();
  g.ellipse(2, -26, 32, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#5c6874';
  g.fillRect(-34, -8, 6, 14);
  g.fillRect(34, -8, 6, 14);
  g.restore();
  if (tilt > 0.4) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgba(255,170,60,${0.5 * tilt + 0.1 * Math.sin(time * 20)})`;
    g.beginPath();
    g.arc(ladle.x, ladle.y, 10 + 4 * tilt, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
}

/** A bolt head: a dark washer with a hex nut, brighter as `k` (0..1) pulses. */
export function drawBoltHead(g, x, y, scale, k) {
  g.fillStyle = '#4b3a1e';
  g.beginPath();
  g.arc(x, y, 9 * scale, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = `rgb(${220 + 35 * k},${170 + 40 * k},60)`;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.lineTo(x + Math.cos(a) * 6 * scale, y + Math.sin(a) * 6 * scale);
  }
  g.fill();
}

/** The level's bolts and any rock bolts the player drilled in (`extra`, points with x and y). */
export function drawAnchors(g, level, time, pulse, extra = []) {
  const all = [...level.anchors, ...extra.map((p) => [p.x, p.y])];
  for (const [x, y] of all) {
    const k = pulse ? 0.5 + 0.5 * Math.sin(time * 4 + x) : 0;
    drawBoltHead(g, x, y, 1, k);
    if (pulse) {
      g.strokeStyle = `rgba(255,210,90,${0.35 * k})`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, 13 + 3 * k, 0, Math.PI * 2);
      g.stroke();
    }
  }
}

/** Draws one beam from a to b by material; `stress` (0..1+) tints its spine when shown. */
export function drawBeam(g, textures, ax, ay, bx, by, mat, heat, stress, options = {}) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return;
  g.save();
  g.translate(ax, ay);
  g.rotate(Math.atan2(dy, dx));
  // Drawn a little thicker than the collision width, so the material reads in a small picture.
  const t = mat.thick + (mat.key === 'chain' ? 0 : 4);
  if (options.ghost) g.globalAlpha = 0.55;
  if (mat.key === 'girder') {
    g.fillStyle = textures.steel;
    g.fillRect(0, -t / 2, len, t);
    // I-beam: bright top flange, dark bottom flange, a shadowed web and rivet pairs.
    g.fillStyle = '#c4d4e0';
    g.fillRect(0, -t / 2, len, 2.5);
    g.fillStyle = '#2c3640';
    g.fillRect(0, t / 2 - 3, len, 3);
    g.fillStyle = 'rgba(20,28,36,0.35)';
    g.fillRect(0, -t / 2 + 4, len, t - 8);
    for (let x = 11; x < len - 6; x += 20) {
      for (const y of [-t / 2 + 3.6, t / 2 - 4.6]) {
        g.fillStyle = '#e6eef4';
        g.beginPath();
        g.arc(x, y, 1.3, 0, Math.PI * 2);
        g.fill();
      }
    }
  } else if (mat.key === 'plank') {
    g.fillStyle = textures.oak;
    g.fillRect(0, -t / 2, len, t);
    if (heat > 0.05) {
      g.fillStyle = `rgba(20,8,4,${Math.min(0.85, heat * 0.85)})`;
      g.fillRect(0, -t / 2, len, t);
      if (heat > 0.45) {
        g.fillStyle = `rgba(255,120,30,${(heat - 0.45) * 0.9})`;
        for (let x = 6; x < len; x += 14) g.fillRect(x, -1, 4, 2);
      }
    }
    g.strokeStyle = 'rgba(40,20,8,0.8)';
    g.lineWidth = 1.5;
    g.strokeRect(0, -t / 2, len, t);
    // Iron straps with a nail at each end of the plank.
    for (const x of [5, len - 11]) {
      g.fillStyle = '#4a4038';
      g.fillRect(x, -t / 2 - 0.5, 6, t + 1);
      g.fillStyle = '#d9c7a8';
      g.fillRect(x + 2, -1, 2, 2);
    }
  } else if (mat.key === 'chain') {
    g.strokeStyle = '#b4c0cb';
    g.lineWidth = 2.6;
    for (let x = 0; x < len; x += 8) {
      g.beginPath();
      if ((x / 8) % 2 === 0) g.ellipse(x + 4, 0, 5, 2.6, 0, 0, Math.PI * 2);
      else g.moveTo(x, 0), g.lineTo(x + 8, 0);
      g.stroke();
    }
  } else if (mat.key === 'spring') {
    g.strokeStyle = '#d98c3a';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, 0);
    const coils = Math.max(4, Math.floor(len / 9));
    for (let i = 1; i < coils; i++) g.lineTo((i / coils) * len, i % 2 ? -t * 0.8 : t * 0.8);
    g.lineTo(len, 0);
    g.stroke();
    g.fillStyle = '#5c6874';
    g.fillRect(0, -t * 0.9, 4, t * 1.8);
    g.fillRect(len - 4, -t * 0.9, 4, t * 1.8);
  }
  if (heat > 0.05 && mat.key === 'girder') {
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgba(255,90,20,${Math.min(0.7, heat * 0.6)})`;
    g.fillRect(0, -t / 2, len, t);
    g.globalCompositeOperation = 'source-over';
  }
  if (stress !== null && stress !== undefined) {
    g.strokeStyle = stressColor(stress);
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(3, 0);
    g.lineTo(len - 3, 0);
    g.stroke();
  }
  if (options.highlight) {
    g.strokeStyle = options.highlight;
    g.lineWidth = 3;
    g.strokeRect(-3, -t / 2 - 4, len + 6, t + 8);
  }
  g.restore();
}

function drawJoint(g, x, y, torn) {
  if (torn) {
    g.fillStyle = '#ffb347';
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = i % 2 ? 2 : 5;
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.fill();
    return;
  }
  // A riveted gusset plate joining the beams.
  g.fillStyle = '#20262d';
  g.beginPath();
  g.arc(x, y, 8.5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#8fa3b5';
  g.lineWidth = 1.5;
  g.stroke();
  g.fillStyle = '#dbe5ec';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.arc(x + Math.cos(a) * 5.4, y + Math.sin(a) * 5.4, 1.1, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.arc(x, y, 2.8, 0, Math.PI * 2);
  g.fill();
}

/** The blueprint as drawn while building: beams by material, joints as bolts. */
export function drawBlueprint(g, textures, blueprint, highlightIndex, time) {
  blueprint.beams.forEach((b, i) => {
    const p = blueprint.points[b.p];
    const q = blueprint.points[b.q];
    const flash = i === highlightIndex ? (Math.sin(time * 8) > 0 ? '#ff3b2f' : '#ffd166') : null;
    drawBeam(g, textures, p.x, p.y, q.x, q.y, MATERIALS[b.mat], 0, null, { highlight: flash });
  });
  for (const p of blueprint.points) if (!p.anchor) drawJoint(g, p.x, p.y, false);
}

/** The live structure during a pour, with stress on each spine when `stressView` is on. */
export function drawWorldBeams(g, textures, world, stressView) {
  const joints = new Map();
  world.beams.forEach((beam, i) => {
    const ratio = beam.mat.strength === Infinity ? beam.load / 20000 : beam.load / beamLimit(beam);
    const showStress = stressView && !beam.broken ? ratio : null;
    // A beam past 75% of its limit shudders across its length, harder as it nears the snap.
    const strain = beam.broken || beam.mat.strength === Infinity ? 0 : Math.max(0, Math.min(1, (ratio - 0.75) / 0.25));
    let ox = 0;
    let oy = 0;
    if (strain > 0) {
      const len = Math.hypot(beam.b.x - beam.a.x, beam.b.y - beam.a.y) || 1;
      const wobble = Math.sin(world.time * 70 + i * 1.7) * strain * 3;
      ox = (-(beam.b.y - beam.a.y) / len) * wobble;
      oy = ((beam.b.x - beam.a.x) / len) * wobble;
    }
    drawBeam(g, textures, beam.a.x + ox, beam.a.y + oy, beam.b.x + ox, beam.b.y + oy, beam.mat, beam.heat, showStress);
    for (const n of [beam.a, beam.b]) joints.set(n, (joints.get(n) ?? 0) + 1);
  });
  for (const [n, count] of joints) {
    if (n.fixed) continue;
    drawJoint(g, n.x, n.y, count === 1 && world.beams.some((b) => b.broken && (b.a === n || b.b === n)));
  }
}

export function drawBillets(g, world) {
  for (const b of world.billets) {
    if (b.state === 'lost') continue;
    const vx = b.x - b.px;
    const vy = b.y - b.py;
    const speed = Math.hypot(vx, vy);
    g.save();
    g.globalCompositeOperation = 'lighter';
    if (speed > 1.2) {
      const trail = g.createLinearGradient(b.x, b.y, b.x - vx * 9, b.y - vy * 9);
      trail.addColorStop(0, `rgba(255,150,50,${0.45 * b.heat})`);
      trail.addColorStop(1, 'rgba(255,80,20,0)');
      g.strokeStyle = trail;
      g.lineWidth = b.r * 1.6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(b.x, b.y);
      g.lineTo(b.x - vx * 9, b.y - vy * 9);
      g.stroke();
    }
    const halo = g.createRadialGradient(b.x, b.y, b.r * 0.5, b.x, b.y, b.r * 2.6);
    halo.addColorStop(0, `rgba(255,140,40,${0.45 * b.heat})`);
    halo.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(b.x, b.y, b.r * 2.6, 0, Math.PI * 2);
    g.fill();
    g.restore();
    const h = b.heat;
    const core = g.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 1, b.x, b.y, b.r);
    core.addColorStop(0, `rgb(255,${Math.round(200 + 55 * h)},${Math.round(120 + 100 * h)})`);
    core.addColorStop(0.55, `rgb(255,${Math.round(90 + 80 * h)},${Math.round(20 + 20 * h)})`);
    core.addColorStop(1, `rgb(${Math.round(120 + 80 * h)},${Math.round(30 + 20 * h)},10)`);
    g.fillStyle = core;
    g.beginPath();
    g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    g.fill();
    // A dark crust seam shows the billet rolling.
    g.strokeStyle = 'rgba(90,20,6,0.7)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(b.x, b.y, b.r * 0.62, b.angle, b.angle + 1.6);
    g.stroke();
    if (b.state === 'stuck') {
      g.strokeStyle = 'rgba(160,200,255,0.8)';
      g.setLineDash([3, 3]);
      g.beginPath();
      g.arc(b.x, b.y, b.r + 4, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
    }
  }
}

// Procedural material textures, painted once into small canvases and used as fill
// patterns: volcanic rock, firebrick, oak grain and brushed steel. Seeded, so every
// run paints the same grain.

import { createRng } from '../core/rng.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function paintRock(rng) {
  const c = makeCanvas(160, 160);
  const g = c.getContext('2d');
  g.fillStyle = '#2b2422';
  g.fillRect(0, 0, 160, 160);
  for (let i = 0; i < 70; i++) {
    const x = rng() * 160;
    const y = rng() * 160;
    const r = 6 + rng() * 22;
    const shade = 30 + Math.floor(rng() * 22);
    g.fillStyle = `rgb(${shade + 8},${shade},${shade - 4})`;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.5 + rng() * 0.4), rng() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(10,6,6,0.7)';
  g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    let x = rng() * 160;
    let y = rng() * 160;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (rng() - 0.5) * 30;
      y += rng() * 18;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 400; i++) {
    g.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.18)';
    g.fillRect(rng() * 160, rng() * 160, 1.5, 1.5);
  }
  return c;
}

function paintBrick(rng) {
  const c = makeCanvas(128, 64);
  const g = c.getContext('2d');
  g.fillStyle = '#1b1210';
  g.fillRect(0, 0, 128, 64);
  for (let row = 0; row < 4; row++) {
    const off = row % 2 ? 16 : 0;
    for (let col = -1; col < 4; col++) {
      const x = col * 32 + off;
      const shade = 52 + Math.floor(rng() * 26);
      g.fillStyle = `rgb(${shade + 14},${Math.floor(shade * 0.55)},${Math.floor(shade * 0.42)})`;
      g.fillRect(x + 1, row * 16 + 1, 30, 14);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x + 1, row * 16 + 11, 30, 4);
    }
  }
  return c;
}

function paintOak(rng) {
  const c = makeCanvas(96, 16);
  const g = c.getContext('2d');
  g.fillStyle = '#a46b38';
  g.fillRect(0, 0, 96, 16);
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = `rgba(${70 + rng() * 30},${38 + rng() * 15},16,0.55)`;
    g.lineWidth = 0.8 + rng();
    g.beginPath();
    const y = rng() * 16;
    g.moveTo(0, y);
    for (let x = 0; x <= 96; x += 12) g.lineTo(x, y + Math.sin(x * 0.08 + i) * 1.6);
    g.stroke();
  }
  g.fillStyle = 'rgba(60,30,10,0.6)';
  g.beginPath();
  g.ellipse(30 + rng() * 40, 8, 4, 2, 0, 0, Math.PI * 2);
  g.fill();
  return c;
}

function paintSteel(rng) {
  const c = makeCanvas(64, 16);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 16);
  grad.addColorStop(0, '#a9bccb');
  grad.addColorStop(0.45, '#6f8496');
  grad.addColorStop(1, '#3c4a57');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 16);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(255,255,255,${0.04 + rng() * 0.08})`;
    g.fillRect(rng() * 64, rng() * 16, 6 + rng() * 14, 0.6);
  }
  return c;
}

export function createTextures(ctx) {
  const rng = createRng(1234);
  return {
    rock: ctx.createPattern(paintRock(rng), 'repeat'),
    brick: ctx.createPattern(paintBrick(rng), 'repeat'),
    oak: ctx.createPattern(paintOak(rng), 'repeat'),
    steel: ctx.createPattern(paintSteel(rng), 'repeat'),
  };
}

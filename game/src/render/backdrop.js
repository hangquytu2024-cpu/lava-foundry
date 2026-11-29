// The foundry hall behind the play: a firebrick wall, furnace mouths glowing through the
// gloom, pipes, a gantry and hanging hooks. Painted once into an offscreen canvas.

import { createRng } from '../core/rng.js';
import { WORLD_H, WORLD_W } from '../levels/levels.js';

export function paintBackdrop(textures) {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const g = c.getContext('2d');
  const rng = createRng(77);

  g.fillStyle = textures.brick;
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  const shade = g.createLinearGradient(0, 0, 0, WORLD_H);
  shade.addColorStop(0, 'rgba(6,5,8,0.95)');
  shade.addColorStop(0.55, 'rgba(14,8,8,0.8)');
  shade.addColorStop(1, 'rgba(60,18,6,0.68)');
  g.fillStyle = shade;
  g.fillRect(0, 0, WORLD_W, WORLD_H);

  // Furnace mouths along the back wall.
  for (const fx of [250, 640, 1030]) {
    const glow = g.createRadialGradient(fx, 470, 10, fx, 470, 230);
    glow.addColorStop(0, 'rgba(255,140,40,0.55)');
    glow.addColorStop(1, 'rgba(255,90,20,0)');
    g.fillStyle = glow;
    g.fillRect(fx - 240, 230, 480, 480);
    g.fillStyle = '#120a08';
    g.beginPath();
    g.moveTo(fx - 70, 560);
    g.lineTo(fx - 70, 430);
    g.arc(fx, 430, 70, Math.PI, 0);
    g.lineTo(fx + 70, 560);
    g.fill();
    const mouth = g.createLinearGradient(0, 380, 0, 560);
    mouth.addColorStop(0, '#ffb347');
    mouth.addColorStop(1, '#c43b0c');
    g.fillStyle = mouth;
    g.beginPath();
    g.moveTo(fx - 48, 560);
    g.lineTo(fx - 48, 446);
    g.arc(fx, 446, 48, Math.PI, 0);
    g.lineTo(fx + 48, 560);
    g.fill();
    g.strokeStyle = 'rgba(40,20,14,0.9)';
    g.lineWidth = 6;
    for (let k = -2; k <= 2; k++) {
      g.beginPath();
      g.moveTo(fx + k * 20, 410);
      g.lineTo(fx + k * 20, 560);
      g.stroke();
    }
  }

  // Pipes and a gantry beam high up.
  g.fillStyle = '#1c1f26';
  g.fillRect(0, 96, WORLD_W, 18);
  g.fillStyle = 'rgba(150,170,190,0.18)';
  g.fillRect(0, 98, WORLD_W, 3);
  for (let x = 20; x < WORLD_W; x += 64) {
    g.fillStyle = '#2a2f38';
    g.fillRect(x, 92, 6, 26);
  }
  g.strokeStyle = '#231a18';
  g.lineWidth = 14;
  g.beginPath();
  g.moveTo(1240, 0);
  g.lineTo(1240, 260);
  g.quadraticCurveTo(1240, 300, 1200, 300);
  g.lineTo(1120, 300);
  g.stroke();

  // Dangling chains in the distance.
  g.strokeStyle = 'rgba(60,60,70,0.55)';
  g.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = 120 + rng() * 1050;
    const len = 60 + rng() * 140;
    g.beginPath();
    for (let y = 114; y < 114 + len; y += 6) {
      g.moveTo(x - 2, y);
      g.lineTo(x + 2, y + 4);
    }
    g.stroke();
  }

  // Drifting soot.
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(255,${120 + rng() * 80},60,${rng() * 0.12})`;
    g.fillRect(rng() * WORLD_W, rng() * WORLD_H, 2, 2);
  }
  return c;
}

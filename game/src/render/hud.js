// The heads-up display, drawn in world space so it scales with the scene: the top bar
// (floor, budget, pour button), the parts toolbar on the left, the floor card, the
// result panel and the title menu. Each draw call returns the buttons it placed, as
// rectangles with an action, for the input layer to hit-test.

import { MATERIALS, MATERIAL_ORDER } from '../physics/materials.js';
import { WORLD_H, WORLD_W } from '../levels/levels.js';
import { drawBeam, drawBoltHead } from './scene.js';

const FONT = '"Trebuchet MS", system-ui, sans-serif';

function panel(g, x, y, w, h, alpha = 0.88) {
  g.fillStyle = `rgba(22,20,24,${alpha})`;
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(143,163,181,0.55)';
  g.lineWidth = 1.5;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.fillStyle = 'rgba(200,214,224,0.5)';
  for (const [px, py] of [[x + 5, y + 5], [x + w - 5, y + 5], [x + 5, y + h - 5], [x + w - 5, y + h - 5]]) {
    g.beginPath();
    g.arc(px, py, 1.6, 0, Math.PI * 2);
    g.fill();
  }
}

function text(g, s, x, y, size, color, align = 'left', weight = 'bold') {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(s, x, y);
}

function button(g, buttons, x, y, w, h, label, action, opts = {}) {
  const hot = opts.hover === action;
  g.fillStyle = opts.fill ?? (hot ? '#4a3a2c' : '#2c2a30');
  g.fillRect(x, y, w, h);
  g.strokeStyle = opts.stroke ?? (hot ? '#ffb347' : 'rgba(143,163,181,0.6)');
  g.lineWidth = opts.selected ? 3 : 1.5;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  text(g, label, x + w / 2, y + h / 2 + 5, opts.size ?? 14, opts.color ?? '#f2e6d8', 'center');
  buttons.push({ x, y, w, h, action });
}

/** Draws word-wrapped text; returns the baseline of its last line. */
function wrap(g, s, x, y, width, lineHeight, size, color) {
  g.font = `normal ${size}px ${FONT}`;
  let line = '';
  let ly = y;
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > width) {
      text(g, line, x, ly, size, color, 'left', 'normal');
      line = word;
      ly += lineHeight;
    } else line = next;
  }
  text(g, line, x, ly, size, color, 'left', 'normal');
  return ly;
}

function stars(g, count, x, y, size) {
  for (let i = 0; i < 3; i++) text(g, i < count ? '★' : '☆', x + i * size * 1.1, y, size, i < count ? '#ffd166' : '#6b6470', 'left', 'normal');
}

export function drawLogo(g, x, y, size, time) {
  g.save();
  g.font = `900 ${size}px ${FONT}`;
  g.textAlign = 'left';
  g.shadowColor = 'rgba(255,120,30,0.9)';
  g.shadowBlur = size * 0.5 + Math.sin(time * 3) * 3;
  const grad = g.createLinearGradient(0, y - size, 0, y);
  grad.addColorStop(0, '#fff2b0');
  grad.addColorStop(0.5, '#ffb347');
  grad.addColorStop(1, '#e2451c');
  g.fillStyle = grad;
  g.fillText('LAVA FOUNDRY', x, y);
  g.restore();
}

export function drawTopBar(g, s, buttons) {
  panel(g, 0, 0, WORLD_W, 46, 0.92);
  drawLogo(g, 14, 32, 24, s.time);
  text(g, `${s.levelIndex + 1}. ${s.level.name}`, 240, 30, 17, '#f2e6d8');
  const free = s.level.free;
  // Budget meter.
  const bx = 520;
  text(g, 'BUDGET', bx, 20, 11, '#9aa7b3');
  if (free) text(g, 'unlimited', bx, 38, 15, '#ffe08a');
  else {
    const frac = Math.min(1, s.spent / s.level.budget);
    g.fillStyle = '#121014';
    g.fillRect(bx + 60, 12, 200, 20);
    g.fillStyle = frac > 0.9 ? '#e2451c' : '#ffb347';
    g.fillRect(bx + 60, 12, 200 * frac, 20);
    const parX = bx + 60 + 200 * Math.min(1, s.level.par / s.level.budget);
    g.fillStyle = '#ffd166';
    g.fillRect(parX - 1, 8, 2, 28);
    g.strokeStyle = 'rgba(143,163,181,0.6)';
    g.lineWidth = 1;
    g.strokeRect(bx + 60.5, 12.5, 199, 19);
    text(g, `$${s.spent} / $${s.level.budget}`, bx + 270, 28, 14, '#fff');
    text(g, 'par', parX, 44, 9, '#ffd166', 'center');
  }
  const running = s.mode === 'run';
  button(g, buttons, 880, 7, 150, 32, running ? '■  STOP  [Space]' : '▶  POUR  [Space]', running ? 'stop' : 'pour', {
    fill: running ? '#5a2a20' : '#7a3412', stroke: '#ffb347', hover: s.hover,
  });
  button(g, buttons, 1040, 7, 110, 32, 'UNDO  [Z]', 'undo', { hover: s.hover });
  button(g, buttons, 1160, 7, 110, 32, 'MENU  [Esc]', 'menu', { hover: s.hover });
}

export function drawToolbar(g, s, buttons, textures) {
  const tools = [...MATERIAL_ORDER.filter((k) => s.level.materials.includes(k)), 'bolt', 'erase'];
  if (s.level.free) tools.push('billet');
  const step = 74;
  panel(g, 6, 54, 86, tools.length * step + 98, 0.9);
  text(g, 'PARTS', 49, 70, 11, '#9aa7b3', 'center');
  tools.forEach((tool, i) => {
    const x = 12;
    const y = 78 + i * step;
    const selected = s.tool === tool;
    g.fillStyle = selected ? '#4a2a14' : '#1c1b20';
    g.fillRect(x, y, 74, 68);
    g.strokeStyle = selected ? '#ffb347' : 'rgba(143,163,181,0.4)';
    g.lineWidth = selected ? 3 : 1;
    g.strokeRect(x + 0.5, y + 0.5, 73, 67);
    const mat = MATERIALS[tool];
    if (mat) {
      drawBeam(g, textures, x + 12, y + 30, x + 62, y + 18, mat, 0, null);
      text(g, mat.short, x + 37, y + 47, 12, '#f2e6d8', 'center');
      text(g, `$${Math.round(mat.costPerPx * 100)}/m`, x + 37, y + 62, 11, '#ffd166', 'center');
      text(g, mat.hotkey, x + 6, y + 14, 11, '#9aa7b3');
    } else if (tool === 'bolt') {
      drawBoltHead(g, x + 37, y + 24, 1.3, 0);
      text(g, 'Rock Bolt', x + 37, y + 47, 12, '#f2e6d8', 'center');
      text(g, '$30 each', x + 37, y + 62, 11, '#ffd166', 'center');
      text(g, '5', x + 6, y + 14, 11, '#9aa7b3');
    } else if (tool === 'erase') {
      g.strokeStyle = '#ff6a4a';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x + 27, y + 12);
      g.lineTo(x + 47, y + 32);
      g.moveTo(x + 47, y + 12);
      g.lineTo(x + 27, y + 32);
      g.stroke();
      text(g, 'Erase', x + 37, y + 49, 12, '#f2e6d8', 'center');
      text(g, 'X / right', x + 37, y + 62, 10, '#9aa7b3', 'center');
    } else {
      const glow = g.createRadialGradient(x + 37, y + 22, 2, x + 37, y + 22, 14);
      glow.addColorStop(0, '#fff2b0');
      glow.addColorStop(1, '#e2451c');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(x + 37, y + 22, 12, 0, Math.PI * 2);
      g.fill();
      text(g, 'Billet', x + 37, y + 49, 12, '#f2e6d8', 'center');
      text(g, 'B', x + 37, y + 62, 10, '#9aa7b3', 'center');
    }
    buttons.push({ x, y, w: 74, h: 68, action: `tool:${tool}` });
  });
  const y = 78 + tools.length * step;
  button(g, buttons, 12, y, 74, 30, s.stressView ? 'Stress on' : 'Stress off', 'stress', { size: 11, hover: s.hover, selected: s.stressView });
  button(g, buttons, 12, y + 36, 74, 30, s.muted ? 'Sound off' : 'Sound on', 'mute', { size: 11, hover: s.hover });
}

export function drawFloorCard(g, s) {
  const x = 952;
  const y = 54;
  const w = 320;
  if (s.mode === 'build') {
    panel(g, x, y, w, 150);
    let ty = wrap(g, s.level.brief, x + 12, y + 22, w - 24, 17, 13, '#f2e6d8');
    ty = wrap(g, s.level.twist, x + 12, ty + 19, w - 24, 16, 12, '#ffb347');
    if (!s.level.free) {
      text(g, `★ ${s.level.quota} in the mould`, x + 12, ty + 22, 13, '#ffd166');
      text(g, `★ all ${s.total} billets`, x + 12, ty + 40, 13, '#ffd166');
      text(g, `★ spend at most $${s.level.par}`, x + 12, ty + 58, 13, '#ffd166');
      stars(g, s.best, x + 232, ty + 44, 22);
    }
  } else if (s.run) {
    panel(g, x, y, w, 96);
    const r = s.run;
    text(g, `In mould  ${r.delivered}${s.level.free ? '' : ` / ${s.level.quota} needed`}`, x + 12, y + 24, 15, '#ffe08a');
    text(g, `Lost to lava  ${r.lost}     Stuck  ${r.stuck}`, x + 12, y + 46, 13, '#ff9a6a');
    text(g, `Poured  ${r.world.billets.length} / ${r.total}     t ${r.time.toFixed(1)}s`, x + 12, y + 66, 13, '#c9d6e0', 'left', 'normal');
    const fb = r.world.firstBreak;
    text(g, fb ? `First failure: ${MATERIALS[fb.key].short} ${fb.cause === 'charred' ? 'charred' : `snapped at ${fb.pct}%`}` : 'No failures yet', x + 12, y + 86, 12, fb ? '#ff6a4a' : '#8fd18f', 'left', 'normal');
  }
}

export function drawStressLegend(g) {
  const x = 952;
  const y = 158;
  panel(g, x, y, 320, 30, 0.8);
  text(g, 'LOAD', x + 10, y + 20, 11, '#9aa7b3');
  const grad = g.createLinearGradient(x + 52, 0, x + 300, 0);
  grad.addColorStop(0, '#50dc5a');
  grad.addColorStop(0.5, '#ffdc5a');
  grad.addColorStop(1, '#ff3b2f');
  g.fillStyle = grad;
  g.fillRect(x + 52, y + 10, 248, 10);
  text(g, 'snap', x + 300, y + 18, 10, '#fff', 'right');
}

export function drawBottomBar(g, s) {
  panel(g, 0, WORLD_H - 24, WORLD_W, 24, 0.85);
  let hint;
  if (s.mode === 'build') hint = 'Drag from a gold bolt or a joint to place a part. Grid snap 20 px. 1-4 parts, 5 rock bolt, X erase, Z undo, C clear, Space pour, Tab stress, M sound';
  else if (s.mode === 'run') hint = s.level.free ? 'Pouring. B drops a billet at the cursor. S slow motion, Space back to the build, R pour again' : 'Pouring. S slow motion, P pause, Space back to the build, R pour again, Tab stress colours';
  else hint = 'Enter rebuild at the failure, P replay the failure in slow motion, R pour again, N next floor, Esc menu';
  text(g, hint, 12, WORLD_H - 7, 12, '#c9d6e0', 'left', 'normal');
  if (s.message) text(g, s.message, WORLD_W - 12, WORLD_H - 7, 13, '#ffb347', 'right');
}

export function drawResultPanel(g, s, buttons) {
  const w = 470;
  const h = 268;
  const x = (WORLD_W - w) / 2;
  const y = 170;
  panel(g, x, y, w, h, 0.94);
  const res = s.result;
  const title = res.free ? 'POUR COMPLETE' : res.win ? 'CAST COMPLETE' : 'POUR FAILED';
  text(g, title, x + w / 2, y + 46, 32, res.win ? '#ffd166' : '#ff6a4a', 'center');
  if (!res.free) stars(g, res.stars, x + w / 2 - 54, y + 92, 34);
  text(g, `In mould ${s.run.delivered} / ${s.run.total}    Lost ${s.run.lost}    Stuck ${s.run.stuck}`, x + w / 2, y + 126, 15, '#f2e6d8', 'center', 'normal');
  text(g, `Spent $${s.spent}${res.free ? '' : `    Score ${res.score}`}`, x + w / 2, y + 150, 15, '#ffe08a', 'center');
  const fb = s.run.world.firstBreak;
  text(g, fb ? `Weakest link: ${MATERIALS[fb.key].label}, ${fb.cause === 'charred' ? 'charred through' : `snapped at ${fb.pct}% load`}` : 'No part failed.', x + w / 2, y + 176, 13, fb ? '#ff9a6a' : '#8fd18f', 'center', 'normal');
  button(g, buttons, x + 14, y + 200, 104, 44, 'REBUILD [Enter]', 'rebuild', { hover: s.hover, size: 11 });
  button(g, buttons, x + 126, y + 200, 104, 44, 'REPLAY [P]', 'replay', { hover: s.hover, size: 11 });
  button(g, buttons, x + 238, y + 200, 104, 44, 'POUR AGAIN [R]', 'retry', { hover: s.hover, size: 11 });
  const canNext = res.win && s.levelIndex < s.levelCount - 1;
  button(g, buttons, x + 350, y + 200, 106, 44, canNext ? 'NEXT FLOOR [N]' : 'MENU [Esc]', canNext ? 'next' : 'menu', { hover: s.hover, size: 11, fill: canNext ? '#7a3412' : undefined });
}

export function drawMenu(g, s, buttons, levels) {
  g.fillStyle = 'rgba(10,8,10,0.55)';
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  drawLogo(g, 120, 150, 84, s.time);
  text(g, 'Build the gantry. Pour the steel. Watch it hold, or watch it fall.', 124, 192, 20, '#f2e6d8', 'left', 'normal');
  levels.forEach((lv, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 120 + col * 262;
    const y = 240 + row * 150;
    const locked = i > 0 && !lv.free && s.progress.stars[i - 1] === 0 && !s.unlockAll;
    const hot = s.hover === `level:${i}`;
    panel(g, x, y, 246, 132, 0.92);
    if (hot && !locked) {
      g.strokeStyle = '#ffb347';
      g.lineWidth = 3;
      g.strokeRect(x, y, 246, 132);
    }
    text(g, lv.free ? 'SANDBOX' : `FLOOR ${i + 1}`, x + 14, y + 24, 12, '#9aa7b3');
    text(g, lv.name, x + 14, y + 52, 22, locked ? '#6b6470' : '#ffe08a');
    text(g, locked ? 'Earn a star on the floor before' : shortBrief(lv.brief, 38), x + 14, y + 76, 12, '#c9d6e0', 'left', 'normal');
    if (!lv.free) stars(g, s.progress.stars[i], x + 14, y + 112, 22);
    else text(g, 'No budget, no rules', x + 14, y + 110, 13, '#ffb347');
    text(g, `${i + 1}`, x + 228, y + 24, 14, '#ffb347', 'right');
    if (!locked) buttons.push({ x, y, w: 246, h: 132, action: `level:${i}` });
  });
  text(g, 'Mouse: drag parts from gold bolts. Keys: 1-8 pick a floor, Space pour, Z undo, Tab load colours, M sound.', 124, 568, 14, '#c9d6e0', 'left', 'normal');
}

/** A floor's brief cut to `max` characters at a word boundary, with "..." when cut. */
function shortBrief(brief, max) {
  if (brief.length <= max) return brief;
  const cut = brief.slice(0, max);
  const words = cut.slice(0, cut.lastIndexOf(' '));
  return `${/[,.;:]$/.test(words) ? words.slice(0, -1) : words}...`;
}

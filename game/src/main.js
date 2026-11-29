// Boot: sizes the canvas to the window with a letterboxed 1280x720 world view, wires the
// session, renderer, effects, sound and input together, and runs the frame loop.
// ?shot=<name> sets up a screenshot scene and holds its frame; ?debug exposes the session.

import { Session } from './game/session.js';
import { Renderer } from './render/renderer.js';
import { Effects } from './render/effects.js';
import { Synth } from './audio/synth.js';
import { bindInput } from './input/input.js';
import { setupShot } from './shots.js';
import { WORLD_H, WORLD_W } from './levels/levels.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { scale: 1, offsetX: 0, offsetY: 0 };
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  view.scale = Math.min(canvas.width / WORLD_W, canvas.height / WORLD_H);
  view.offsetX = (canvas.width - WORLD_W * view.scale) / 2;
  view.offsetY = (canvas.height - WORLD_H * view.scale) / 2;
}
resize();
window.addEventListener('resize', resize);

const audio = new Synth();
const effects = new Effects(5);
const session = new Session(audio, effects);
const renderer = new Renderer(ctx);
let buttons = [];
bindInput(canvas, view, session, () => buttons);

const frozen = shot ? setupShot(session, shot, Number(params.get('t'))) : false;
if (params.has('debug')) window.foundry = session;

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b090a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);
  buttons = renderer.frame(session);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) session.update(dt);
  draw();
  if (frozen) document.title = 'shot-ready';
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

const status = document.getElementById('status');
setInterval(() => {
  const line = session.mode === 'run' && session.run ? `In mould ${session.run.delivered}, lost ${session.run.lost}` : `Lava Foundry, ${session.mode}`;
  if (status.textContent !== line) status.textContent = line;
}, 1000);

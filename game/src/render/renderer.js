// Composes a frame: backdrop, rock and lava, the structure (blueprint while building, live
// beams while pouring), billets, effects, build guides, then the HUD for the current mode.
// Returns the HUD buttons so the input layer can hit-test them.

import { createTextures } from './textures.js';
import { paintBackdrop } from './backdrop.js';
import { MATERIALS } from '../physics/materials.js';
import { BOLT_COST, GRID } from '../build/blueprint.js';
import { WORLD_H, WORLD_W } from '../levels/levels.js';
import {
  drawAnchors, drawBeam, drawBillets, drawBoltHead, drawBlueprint, drawLadle, drawLava, drawMould, drawRail,
  drawSolids, drawWorldBeams,
} from './scene.js';
import {
  drawBottomBar, drawFloorCard, drawMenu, drawResultPanel, drawStressLegend, drawToolbar, drawTopBar,
} from './hud.js';

export class Renderer {
  constructor(ctx) {
    this.g = ctx;
    this.textures = createTextures(ctx);
    this.backdrop = paintBackdrop(this.textures);
  }

  frame(s) {
    const g = this.g;
    const buttons = [];
    const level = s.mode === 'menu' ? s.levels[0] : s.level;
    const run = s.run;
    g.save();
    const [sx, sy] = s.effects.shakeOffset();
    g.translate(sx, sy);
    g.drawImage(this.backdrop, 0, 0);
    drawRail(g, level.rail);
    for (const ladle of run ? run.ladles : level.pours) drawLadle(g, ladle, s.time);
    drawSolids(g, level, this.textures);
    drawMould(g, level.mould, run ? run.delivered : 0, level.quota, s.time);
    if (s.mode === 'build') {
      this.drawGrid(g);
      drawBlueprint(g, this.textures, s.blueprint, s.highlight, s.time);
    } else if (run) {
      if (run.world.breaks > 0 && s.mode !== 'menu') this.drawGhostBuild(g, s.blueprint);
      drawWorldBeams(g, this.textures, run.world, s.stressView && s.mode !== 'menu');
    }
    const drilled = s.mode === 'menu' ? [] : s.blueprint.points.filter((p) => p.bolt);
    drawAnchors(g, level, s.time, s.mode === 'build', drilled);
    if (run) drawBillets(g, run.world);
    drawLava(g, s.time);
    s.effects.draw(g);
    if (s.mode === 'build') this.drawBuildGuides(g, s);
    g.restore();

    const hud = {
      mode: s.mode, level, levelIndex: s.levelIndex, levelCount: s.levels.length, tool: s.tool,
      spent: s.blueprint.spent, stressView: s.stressView, muted: s.audio.muted, time: s.time,
      message: s.message, hover: s.hover, run, result: s.result, progress: s.progress,
      unlockAll: s.unlockAll, best: s.progress.stars[s.levelIndex],
      total: level.pours.reduce((n, p) => n + p.count, 0),
    };
    if (s.mode === 'menu') {
      drawMenu(g, hud, buttons, s.levels);
      return buttons;
    }
    drawTopBar(g, hud, buttons);
    drawToolbar(g, hud, buttons, this.textures);
    drawFloorCard(g, hud);
    if (s.mode !== 'build' && s.stressView) drawStressLegend(g);
    drawBottomBar(g, hud);
    if (s.mode === 'result') drawResultPanel(g, hud, buttons);
    return buttons;
  }

  /** The build as it stood before the pour, dashed, so a collapse reads against its plan. */
  drawGhostBuild(g, blueprint) {
    g.save();
    g.strokeStyle = 'rgba(150,220,255,0.45)';
    g.lineWidth = 2;
    g.setLineDash([7, 5]);
    for (const b of blueprint.beams) {
      const p = blueprint.points[b.p];
      const q = blueprint.points[b.q];
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(q.x, q.y);
      g.stroke();
    }
    g.setLineDash([]);
    // Label the plan under its lowest joint, away from the billets rolling over the top.
    let low = null;
    for (const b of blueprint.beams) {
      for (const p of [blueprint.points[b.p], blueprint.points[b.q]]) if (!low || p.y > low.y) low = p;
    }
    if (low) {
      g.font = 'bold 12px "Trebuchet MS", system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillStyle = 'rgba(150,220,255,0.9)';
      g.fillText('dashed: your build as placed', low.x, Math.min(low.y + 22, 640));
    }
    g.restore();
  }

  drawGrid(g) {
    g.fillStyle = 'rgba(255,210,150,0.13)';
    for (let x = 100; x < WORLD_W; x += GRID) {
      for (let y = 60; y < WORLD_H - 30; y += GRID) g.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  /** On an empty first floor, points at the first bolt and shows the drag to make. */
  drawStartHint(g, s) {
    if (s.levelIndex !== 0 || s.blueprint.beams.length || s.builder.from >= 0) return;
    const [x, y] = s.level.anchors[0];
    const k = (s.time * 0.6) % 1;
    const tx = x + 130 * k;
    const ty = y + 50 * k;
    g.save();
    g.strokeStyle = '#ffe08a';
    g.lineWidth = 3;
    g.setLineDash([8, 7]);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 130, y + 50);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#ffe08a';
    g.beginPath();
    g.arc(tx, ty, 6, 0, Math.PI * 2);
    g.fill();
    g.restore();
    this.drawTag(g, x + 20, y - 24, 'Press here, drag along the dashes, release', true);
  }

  drawBuildGuides(g, s) {
    this.drawStartHint(g, s);
    const b = s.builder;
    const hover = b.hoverPoint();
    if (hover >= 0) {
      const p = s.blueprint.points[hover];
      g.strokeStyle = '#ffe08a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(p.x, p.y, 12, 0, Math.PI * 2);
      g.stroke();
    }
    if (s.tool === 'bolt') {
      const spot = s.blueprint.checkBolt(b.pointer.x, b.pointer.y);
      g.globalAlpha = 0.6;
      drawBoltHead(g, spot.x, spot.y, 1, 1);
      g.globalAlpha = 1;
      this.drawCursor(g, spot, spot.ok ? '#8fd18f' : '#ff5a3c');
      this.drawTag(g, spot.x, spot.y, spot.ok ? `Rock bolt  $${BOLT_COST}` : spot.reason, spot.ok);
      return;
    }
    const pv = b.preview(s.tool);
    if (!pv) {
      if (MATERIALS[s.tool]) this.drawCursor(g, b.pointer, '#ffe08a');
      return;
    }
    const mat = MATERIALS[s.tool];
    drawBeam(g, this.textures, pv.from.x, pv.from.y, pv.end.x, pv.end.y, mat, 0, null, { ghost: true });
    // Reach circle: how far this part can go from its start.
    g.strokeStyle = 'rgba(255,224,138,0.25)';
    g.setLineDash([6, 6]);
    g.beginPath();
    g.arc(pv.from.x, pv.from.y, mat.maxLen, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    const ok = pv.check.ok;
    g.strokeStyle = ok ? '#8fd18f' : '#ff5a3c';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(pv.from.x, pv.from.y);
    g.lineTo(pv.end.x, pv.end.y);
    g.stroke();
    this.drawCursor(g, pv.end, ok ? '#8fd18f' : '#ff5a3c');
    this.drawTag(g, pv.end.x, pv.end.y, ok ? `${Math.round(pv.check.len)} px   $${pv.check.cost}` : pv.check.reason, ok);
  }

  /** A small label beside the cursor: price when a placement is allowed, the reason when not. */
  drawTag(g, x, y, label, ok) {
    g.font = 'bold 14px "Trebuchet MS", system-ui, sans-serif';
    g.textAlign = 'left';
    const tx = x + 14;
    const ty = y - 12;
    const w = g.measureText(label).width + 12;
    g.fillStyle = 'rgba(16,14,18,0.85)';
    g.fillRect(tx - 6, ty - 15, w, 22);
    g.fillStyle = ok ? '#f2e6d8' : '#ff8a6a';
    g.fillText(label, tx, ty);
  }

  drawCursor(g, p, color) {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(p.x - 8, p.y);
    g.lineTo(p.x + 8, p.y);
    g.moveTo(p.x, p.y - 8);
    g.lineTo(p.x, p.y + 8);
    g.stroke();
  }
}

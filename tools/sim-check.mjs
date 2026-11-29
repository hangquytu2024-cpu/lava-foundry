// Headless check of the physics: pours each sample build to the end and prints where the
// billets went, the worst load ratio per material, the breaks, and whether anything went
// non-finite. Run: node tools/sim-check.mjs
import { LEVELS } from '../game/src/levels/levels.js';
import { Blueprint } from '../game/src/build/blueprint.js';
import { SAMPLE_BUILDS, applySampleBuild } from '../game/src/levels/sample-builds.js';
import { PourRun } from '../game/src/game/pour-run.js';
import { beamLimit } from '../game/src/physics/materials.js';

// Builds that only this check uses: one proof per floor that it can be won.
const PROOFS = {
  heavySteelDeck: [
    [334, 346, 470, 400, 'girder'], [470, 400, 600, 452, 'girder'], [600, 452, 730, 494, 'girder'], [730, 494, 860, 520, 'girder'],
    [346, 470, 470, 400, 'plank'], [566, 560, 600, 452, 'plank'], [634, 560, 730, 494, 'plank'], [852, 612, 730, 494, 'plank'],
  ],
  hoodDeck: [
    [334, 346, 470, 400, 'girder'], [470, 400, 600, 452, 'girder'], [600, 452, 730, 494, 'girder'], [730, 494, 860, 520, 'girder'],
    [346, 470, 470, 400, 'girder'], [660, 310, 600, 452, 'chain'], [760, 360, 730, 494, 'chain'], [852, 612, 730, 494, 'plank'],
  ],
  shelfDeck: [
    [334, 346, 470, 378, 'girder'], [470, 378, 610, 410, 'girder'], [610, 410, 750, 436, 'girder'], [750, 436, 880, 456, 'girder'], [880, 456, 1010, 470, 'girder'],
    [346, 470, 470, 378, 'girder'], [566, 560, 610, 410, 'girder'], [634, 560, 750, 436, 'girder'], [860, 560, 880, 456, 'girder'], [750, 436, 880, 456, 'plank'],
  ],
  twinFunnel: [
    [334, 346, 470, 400, 'girder'], [470, 400, 600, 452, 'girder'], [600, 452, 730, 494, 'girder'], [730, 494, 860, 520, 'girder'],
    [346, 470, 470, 400, 'girder'], [566, 560, 600, 452, 'girder'], [634, 560, 600, 452, 'girder'],
    [634, 560, 730, 494, 'girder'], [852, 612, 730, 494, 'girder'], [520, 200, 560, 300, 'chain'], [700, 200, 680, 300, 'chain'],
  ],
};
const BUILDS = { ...SAMPLE_BUILDS, ...PROOFS };

const cases = [
  ['first-pour', 'steelTruss'],
  ['first-pour', 'oakChute'],
  ['hanging-chute', 'hungDeck'],
  ['heavy-ingots', 'mixedDeck'],
  ['heavy-ingots', 'heavySteelDeck'],
  ['low-hood', 'hoodDeck'],
  ['shelf-mould', 'shelfDeck'],
  ['twin-ladles', 'steelTruss'],
  ['heavy-ingots', 'steelTruss'],
  ['bare-rock', 'drilledTruss'],
  ['free-foundry', 'steelTruss'],
];

for (const [levelId, buildName] of cases) {
  const level = LEVELS.find((l) => l.id === levelId);
  const bp = applySampleBuild(new Blueprint(level), BUILDS[buildName]);
  const run = new PourRun(level, bp);
  const worst = {};
  let steps = 0;
  let nan = false;
  const breaks = [];
  while (!run.done && steps < 120 * 40) {
    run.step();
    steps++;
    for (const e of run.world.events) if (e.type === 'break' || e.type === 'burn') breaks.push(`${e.type}:${e.key ?? ''}@${run.time.toFixed(1)}s`);
    run.world.events.length = 0;
    for (const b of run.world.beams) {
      if (b.broken) continue;
      const r = b.load / beamLimit(b);
      worst[b.mat.key] = Math.max(worst[b.mat.key] ?? 0, r);
    }
    for (const n of run.world.nodes) if (!Number.isFinite(n.x + n.y)) nan = true;
  }
  const ratios = Object.entries(worst).map(([k, v]) => `${k} ${(v * 100).toFixed(0)}%`).join(', ');
  console.log(`${levelId}/${buildName}: spent $${bp.spent} delivered ${run.delivered}/${run.total} lost ${run.lost} stuck ${run.stuck} t=${run.time.toFixed(1)}s nan=${nan}`);
  console.log(`  peak load: ${ratios}`);
  console.log(`  breaks: ${breaks.slice(0, 8).join(' ') || 'none'}`);
}

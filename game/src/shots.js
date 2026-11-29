// Screenshot scenes, reached with ?shot=<name>: each one sets up the session from a sample
// build and plays it forward in fixed steps, so the frame is the game's own render and
// the same every time. The loop then holds that frame still.

import { LEVELS } from './levels/levels.js';
import { SAMPLE_BUILDS, applySampleBuild } from './levels/sample-builds.js';

const SCENES = {
  // Cover: two ladles pouring onto a cheap oak-and-steel deck as it gives way.
  collapse: { level: 'twin-ladles', build: 'mixedDeck', mode: 'run', seconds: 5.0 },
  // The steel truss filling the mould while the oak funnel under the overhead ladle tears.
  funnel: { level: 'twin-ladles', build: 'trussAndFunnel', mode: 'run', seconds: 6.2 },
  // Heavy ingots breaking the same deck.
  'collapse-heavy': { level: 'heavy-ingots', build: 'mixedDeck', mode: 'run', seconds: 4.1 },
  // An all-oak chute giving way on the first floor.
  'collapse-oak': { level: 'first-pour', build: 'oakChute', mode: 'run', seconds: 6.9 },
  // A sound deck hung on chains carrying the stream into the mould, load colours on.
  pour: { level: 'hanging-chute', build: 'hungDeck', mode: 'run', seconds: 6.2 },
  // Building: part of a deck placed, a girder being dragged with its ghost and price.
  build: { level: 'first-pour', build: 'steelTruss', mode: 'build', drop: 3, drag: [[600, 452], [700, 420]] },
  // The result card after a clean three-star cast.
  result: { level: 'first-pour', build: 'steelTruss', mode: 'result' },
  menu: { mode: 'menu', seconds: 6 },
};

export function setupShot(session, name, seconds) {
  const base = SCENES[name];
  if (!base) return false;
  const scene = seconds > 0 ? { ...base, seconds } : base;
  session.unlockAll = true;
  session.progress.stars = [3, 2, 1, 0, 0, 0, 0];
  if (scene.mode === 'menu') {
    session.openMenu();
    playFor(session, scene.seconds);
    return true;
  }
  const index = LEVELS.findIndex((l) => l.id === scene.level);
  session.selectLevel(index);
  const bp = session.blueprint;
  bp.clear();
  applySampleBuild(bp, SAMPLE_BUILDS[scene.build]);
  session.message = '';
  if (scene.mode === 'build') {
    for (let i = 0; i < (scene.drop ?? 0); i++) bp.removeBeam(bp.beams.length - 1);
    session.tool = 'girder';
    const [[x1, y1], [x2, y2]] = scene.drag;
    session.builder.down(x1, y1, 0, 'girder');
    session.builder.move(x2, y2);
    session.hover = 'tool:girder';
    return true;
  }
  session.pour();
  if (scene.mode === 'result') {
    playFor(session, 40);
    return true;
  }
  playFor(session, scene.seconds);
  session.slowMotion = false;
  return true;
}

/** Plays the session forward `seconds` of game time in 60 Hz frames, without sound. */
function playFor(session, seconds) {
  const audio = session.audio;
  const muted = audio.muted;
  audio.muted = true;
  const frames = Math.round(seconds * 60);
  for (let i = 0; i < frames; i++) {
    session.update(1 / 60);
    if (session.mode === 'result') break;
  }
  audio.muted = muted;
}

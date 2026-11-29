// Worked builds, each a list of beams [x1, y1, x2, y2, material] or drilled rock bolts ['bolt', x, y]. The title screen pours
// through one as a live demo, and the screenshot scenes start from them.

export const SAMPLE_BUILDS = {
  // First Pour, a sound steel truss: holds every billet.
  steelTruss: [
    [334, 346, 470, 400, 'girder'], [470, 400, 600, 452, 'girder'], [600, 452, 730, 494, 'girder'], [730, 494, 860, 520, 'girder'],
    [346, 470, 470, 400, 'girder'], [566, 560, 600, 452, 'girder'], [634, 560, 600, 452, 'girder'],
    [634, 560, 730, 494, 'girder'], [852, 612, 730, 494, 'girder'],
  ],
  // First Pour, a cheap oak chute with thin props: the one that collapses mid-pour.
  oakChute: [
    [334, 346, 470, 400, 'plank'], [470, 400, 600, 452, 'plank'], [600, 452, 730, 494, 'plank'], [730, 494, 860, 520, 'plank'],
    [346, 470, 470, 400, 'plank'], [566, 560, 600, 452, 'plank'], [852, 612, 730, 494, 'plank'],
  ],
  // Heavy Ingots, steel deck on oak props with a spring under the middle.
  mixedDeck: [
    [334, 346, 470, 400, 'girder'], [470, 400, 600, 452, 'plank'], [600, 452, 730, 494, 'plank'], [730, 494, 860, 520, 'girder'],
    [346, 470, 470, 400, 'plank'], [566, 560, 600, 452, 'spring'], [634, 560, 600, 452, 'plank'], [852, 612, 730, 494, 'plank'],
  ],
  // Twin Ladles, a steel truss for the main stream and an oak funnel on chains under the
  // overhead ladle: the truss fills the mould while the funnel gives way.
  trussAndFunnel: [
    [334, 346, 470, 400, 'girder'], [470, 400, 600, 452, 'girder'], [600, 452, 730, 494, 'girder'], [730, 494, 860, 520, 'girder'],
    [346, 470, 470, 400, 'girder'], [566, 560, 600, 452, 'girder'], [634, 560, 600, 452, 'girder'],
    [634, 560, 730, 494, 'girder'], [852, 612, 730, 494, 'girder'],
    [520, 200, 540, 300, 'chain'], [700, 200, 680, 300, 'chain'], [540, 300, 610, 340, 'plank'], [680, 300, 610, 340, 'plank'],
  ],
  // Bare Rock, a steel deck propped from three drilled rock bolts.
  drilledTruss: [
    ['bolt', 320, 460], ['bolt', 600, 600], ['bolt', 860, 580],
    [334, 346, 470, 400, 'girder'], [470, 400, 600, 452, 'girder'], [600, 452, 730, 494, 'girder'], [730, 494, 860, 520, 'girder'],
    [320, 460, 470, 400, 'girder'], [600, 600, 600, 452, 'girder'], [600, 600, 730, 494, 'girder'], [860, 580, 730, 494, 'girder'],
  ],
  // Hanging Chute, a deck hung from the crane rail on chains.
  hungDeck: [
    [334, 346, 470, 400, 'girder'], [470, 400, 600, 452, 'girder'], [600, 452, 730, 494, 'girder'], [730, 494, 860, 520, 'girder'],
    [460, 150, 470, 400, 'chain'], [600, 150, 600, 452, 'chain'], [740, 150, 730, 494, 'chain'], [346, 470, 470, 400, 'plank'],
  ],
};

/** Lays a sample build onto a blueprint, joining ends that meet at a bolt or an earlier joint. */
export function applySampleBuild(blueprint, beams) {
  for (const entry of beams) {
    if (entry[0] === 'bolt') {
      blueprint.addBolt({ x: entry[1], y: entry[2] });
      continue;
    }
    const [x1, y1, x2, y2, mat] = entry;
    let from = blueprint.nearestPoint(x1, y1, 3);
    if (from < 0) {
      blueprint.points.push({ x: x1, y: y1, anchor: false });
      from = blueprint.points.length - 1;
    }
    const to = blueprint.nearestPoint(x2, y2, 3);
    blueprint.addBeam(from, { x: x2, y: y2, point: to }, mat);
  }
  return blueprint;
}

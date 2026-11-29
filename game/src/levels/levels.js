// The foundry floors. Every level shares a slag pit of lava at LAVA_Y; each one sets the
// rock, the bolts a build may start from, the ladles that pour, the mould to fill, the
// budget, the par (spend at most this for the third star) and its one new twist.

export const LAVA_Y = 650;
export const WORLD_W = 1280;
export const WORLD_H = 720;

const LEFT_LEDGE = [[40, 262], [330, 344], [350, 720], [40, 720]];
const RIGHT_LEDGE_MOULD = [[860, 520], [1040, 548], [1040, 612], [1190, 612], [1190, 498], [1320, 498], [1320, 720], [840, 720]];
const PILLAR = [[560, 560], [640, 560], [658, 720], [542, 720]];
const STANDARD_MOULD = { x1: 1040, y1: 548, x2: 1190, y2: 612 };
const STANDARD_POUR = { x: 170, y: 200, vx: 120, vy: -20, count: 5, interval: 1.1, r: 13, delay: 0.6 };

export const LEVELS = [
  {
    id: 'first-pour',
    name: 'First Pour',
    brief: 'Bridge the slag pit. Roll every billet into the mould.',
    twist: 'Gold bolts are where a beam may start. Drag from one.',
    budget: 900, par: 620, quota: 4, seed: 11,
    solids: [LEFT_LEDGE, RIGHT_LEDGE_MOULD, PILLAR],
    anchors: [[334, 346], [346, 470], [566, 560], [634, 560], [860, 520], [852, 612]],
    pours: [STANDARD_POUR],
    mould: STANDARD_MOULD,
    materials: ['girder', 'plank', 'chain', 'spring'],
  },
  {
    id: 'hanging-chute',
    name: 'Hanging Chute',
    brief: 'No pillar this time. Hang the chute from the crane rail.',
    twist: 'Chains pull but never push: hang weight from them.',
    budget: 980, par: 700, quota: 4, seed: 23,
    solids: [LEFT_LEDGE, RIGHT_LEDGE_MOULD],
    anchors: [[334, 346], [346, 470], [860, 520], [852, 612], [460, 150], [600, 150], [740, 150]],
    rail: { x1: 380, x2: 820, y: 150 },
    pours: [STANDARD_POUR],
    mould: STANDARD_MOULD,
    materials: ['girder', 'plank', 'chain', 'spring'],
  },
  {
    id: 'heavy-ingots',
    name: 'Heavy Ingots',
    brief: 'Fat ingots, thin wallet. Steel where it counts.',
    twist: 'Hot steel chars oak. A plank under a long roll burns through.',
    budget: 700, par: 620, quota: 3, seed: 37,
    solids: [LEFT_LEDGE, RIGHT_LEDGE_MOULD, PILLAR],
    anchors: [[334, 346], [346, 470], [566, 560], [634, 560], [860, 520], [852, 612]],
    pours: [{ ...STANDARD_POUR, count: 4, r: 19, interval: 1.5 }],
    mould: STANDARD_MOULD,
    materials: ['girder', 'plank', 'chain', 'spring'],
  },
  {
    id: 'low-hood',
    name: 'Low Hood',
    brief: 'A rock hood hangs over the pit. Thread the chute beneath it.',
    twist: 'Bolts under the hood take chains from above.',
    budget: 1000, par: 720, quota: 4, seed: 41,
    solids: [LEFT_LEDGE, RIGHT_LEDGE_MOULD, [[600, 48], [900, 48], [880, 300], [760, 360], [640, 300]]],
    anchors: [[334, 346], [346, 470], [860, 520], [852, 612], [660, 310], [760, 360], [860, 312]],
    pours: [STANDARD_POUR],
    mould: STANDARD_MOULD,
    materials: ['girder', 'plank', 'chain', 'spring'],
  },
  {
    id: 'shelf-mould',
    name: 'Shelf Mould',
    brief: 'The mould sits up on a shelf past a rock step.',
    twist: 'Lose height early and the billets never clear the step.',
    budget: 1100, par: 820, quota: 3, seed: 53,
    solids: [LEFT_LEDGE, [[860, 560], [1010, 560], [1010, 470], [1040, 470], [1040, 540], [1190, 540], [1190, 440], [1320, 440], [1320, 720], [840, 720]], PILLAR],
    anchors: [[334, 346], [346, 470], [566, 560], [634, 560], [860, 560], [852, 640], [1010, 470]],
    pours: [STANDARD_POUR],
    mould: { x1: 1040, y1: 470, x2: 1190, y2: 540 },
    materials: ['girder', 'plank', 'chain', 'spring'],
  },
  {
    id: 'twin-ladles',
    name: 'Twin Ladles',
    brief: 'Two ladles pour at once. Catch both streams.',
    twist: 'The overhead ladle drops straight down: build a funnel.',
    budget: 1250, par: 900, quota: 6, seed: 67,
    solids: [LEFT_LEDGE, RIGHT_LEDGE_MOULD, PILLAR],
    anchors: [[334, 346], [346, 470], [566, 560], [634, 560], [860, 520], [852, 612], [520, 200], [700, 200]],
    rail: { x1: 470, x2: 760, y: 200 },
    pours: [STANDARD_POUR, { x: 610, y: 120, vx: 0, vy: 40, count: 4, interval: 1.4, r: 12, delay: 2.2, overhead: true }],
    mould: STANDARD_MOULD,
    materials: ['girder', 'plank', 'chain', 'spring'],
  },
  {
    id: 'bare-rock',
    name: 'Bare Rock',
    brief: 'Only two bolts on this floor. Drill your own into the rock.',
    twist: 'Key 5 drills a rock bolt anywhere in rock, $30 each.',
    budget: 800, par: 640, quota: 4, seed: 71,
    solids: [LEFT_LEDGE, RIGHT_LEDGE_MOULD, PILLAR],
    anchors: [[334, 346], [860, 520]],
    pours: [STANDARD_POUR],
    mould: STANDARD_MOULD,
    materials: ['girder', 'plank', 'chain', 'spring'],
  },
  {
    id: 'free-foundry',
    name: 'Free Foundry',
    brief: 'No budget, no quota. Build anything, pour, and break it.',
    twist: 'B drops a billet at the cursor while the pour runs.',
    budget: Infinity, par: Infinity, quota: 0, seed: 99, free: true,
    solids: [LEFT_LEDGE, RIGHT_LEDGE_MOULD, PILLAR],
    anchors: [[334, 346], [346, 470], [566, 560], [634, 560], [860, 520], [852, 612], [460, 150], [600, 150], [740, 150]],
    rail: { x1: 380, x2: 820, y: 150 },
    pours: [{ ...STANDARD_POUR, count: 10, interval: 0.8 }],
    mould: STANDARD_MOULD,
    materials: ['girder', 'plank', 'chain', 'spring'],
  },
];

export function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function insideRock(level, x, y) {
  return level.solids.some((poly) => pointInPolygon(x, y, poly));
}

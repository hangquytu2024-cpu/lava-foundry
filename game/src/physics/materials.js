// Material table: what each buildable part weighs, costs and withstands.
// strength is the force (mass * px/s^2) a part carries before it snaps; one billet
// of radius 13 weighs about 3.4 * 900 = 3000 of those units.

export const MATERIALS = {
  girder: {
    key: 'girder', label: 'Steel Girder', short: 'Girder', hotkey: '1',
    density: 0.024, maxLen: 170, costPerPx: 0.5, stiffness: 1, strength: 26000,
    thick: 8, collides: true, tensionOnly: false, burns: false, heatGain: 0.12,
    note: 'Strong, heavy, costly',
  },
  plank: {
    key: 'plank', label: 'Oak Plank', short: 'Plank', hotkey: '2',
    density: 0.010, maxLen: 150, costPerPx: 0.16, stiffness: 1, strength: 9500,
    thick: 7, collides: true, tensionOnly: false, burns: true, heatGain: 0.45,
    note: 'Cheap, chars under hot steel',
  },
  chain: {
    key: 'chain', label: 'Hoist Chain', short: 'Chain', hotkey: '3',
    density: 0.006, maxLen: 260, costPerPx: 0.22, stiffness: 1, strength: 30000,
    thick: 3, collides: false, tensionOnly: true, burns: false, heatGain: 0,
    note: 'Pulls only, never pushes',
  },
  spring: {
    key: 'spring', label: 'Spring Strut', short: 'Spring', hotkey: '4',
    density: 0.012, maxLen: 120, costPerPx: 0.7, stiffness: 0.06, strength: Infinity,
    thick: 7, collides: true, tensionOnly: false, burns: false, heatGain: 0.1,
    note: 'Gives, absorbs, springs back',
  },
};

export const MATERIAL_ORDER = ['girder', 'plank', 'chain', 'spring'];

export function beamCost(key, length) {
  return Math.round(MATERIALS[key].costPerPx * length);
}

/** The force a beam takes before it snaps, lowered as an oak plank chars. */
export function beamLimit(beam) {
  const mat = beam.mat;
  return mat.burns ? mat.strength * (1 - 0.6 * Math.min(1, beam.heat)) : mat.strength;
}

// Scoring for a finished pour: 100 a billet in the mould, plus half the unspent budget on
// a win. Stars: one for meeting the quota, one for every billet, one for spending at
// most the floor's par.

export function scoreRun(level, spent, run) {
  if (level.free) return { win: true, stars: 0, score: run.delivered * 100, free: true };
  const win = run.delivered >= level.quota;
  let stars = 0;
  if (win) {
    stars = 1;
    if (run.delivered >= run.total) stars++;
    if (spent <= level.par) stars++;
  }
  const bonus = win ? Math.max(0, Math.round((level.budget - spent) / 2)) : 0;
  return { win, stars, score: run.delivered * 100 + bonus, bonus, free: false };
}

const KEY = 'lava-foundry-progress-v1';

export function loadProgress(count) {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '{}');
    const stars = Array.isArray(data.stars) ? data.stars : [];
    return { stars: Array.from({ length: count }, (_, i) => stars[i] | 0) };
  } catch {
    return { stars: new Array(count).fill(0) };
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Private windows may refuse storage; progress then lasts the session.
  }
}

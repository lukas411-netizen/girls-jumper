// How high each climb on this device got, so the plan can follow where people really get to. Kept only here and sent nowhere.
// Never rename the save.
const KEY = 'climbs.v1', MOST = 500;
export interface Climb { ft: number; at: number; /** how it ended */ end: 'fall' | 'quit' | 'top' }
export function all(): Climb[] { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter((c) => c && Number.isFinite(c.ft)) : []; } catch { return []; } }
export function add(ft: number, end: Climb['end']) {
  if (!(ft > 0)) return;
  try { localStorage.setItem(KEY, JSON.stringify([...all(), { ft: Math.floor(ft), at: Date.now(), end }].slice(-MOST))); } catch { /* storage blocked */ }
}
/** how many, the height half of them passed, and the highest */
export function sum() { const l = all().map((c) => c.ft).sort((a, b) => a - b); return { n: l.length, half: l[(l.length - 1) >> 1] ?? 0, top: l[l.length - 1] ?? 0 }; }

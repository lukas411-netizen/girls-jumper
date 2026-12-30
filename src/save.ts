import './store';
import { FT, feet } from './feet';
// Player progress, kept on the device. (Cloud save comes with the store release.)
export interface Save { /** the house money, in cents */ bolts: number; /** pennies on their way home from the couch: the house turns them into money (house save.ts cashCouch) and takes this away */ couch?: number; /** best climb in metres. On the device it is kept as whole metres, as it always was, with the exact feet beside it (bestFt) */ best: number; bestFt?: number; owned: string[]; skin: string; muted: boolean }
// A staging build (VITE_STAGE=1, the couch-next test link) lives on the same site as the real game, so it keeps
// its own copy of everything it saves, made from the real ones the first time it runs. The staged house
// (house-next) uses the same two names for the wallet and the house save, so the two test copies share them.
export const STAGE = !!(import.meta as any).env?.VITE_STAGE;
const STAGED: Record<string, string> = { 'keiramila.save.v1': 'keiramila.save.next', 'kmhouse.v1': 'kmhouse.next.v1' };
/** the name a save is really kept under (its own copy on a staging build) */
export function K(name: string) { return STAGE ? STAGED[name] ?? name + '.next' : name; }
if (STAGE) try {
  for (const from of ['keiramila.save.v1', 'kmhouse.v1', 'ung_book', 'ung_book_seen', 'ung_hero', 'ung_runs', 'ung_daily']) {
    if (localStorage.getItem(K(from)) === null && localStorage.getItem(from) !== null) localStorage.setItem(K(from), localStorage.getItem(from)!);
  }
} catch { /* private mode */ }
const KEY = document.body?.dataset.edition === 'bday' ? K('keiramila.save.v1') : 'boostbob.save.v1';
const DEFAULT: Save = { bolts: 0, best: 0, owned: ['emerald'], skin: 'emerald', muted: false };

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') return { ...DEFAULT, ...s, best: Math.max(s.best || 0, (s.bestFt || 0) / FT), owned: Array.isArray(s.owned) && s.owned.length ? s.owned : ['emerald'] };
  } catch { /* storage blocked: play without saving */ }
  return { ...DEFAULT, owned: [...DEFAULT.owned] };
}
export function store(s: Save) {
  // the money and the pennies on their way home belong to the house: whatever is on the device now stays, never this page's older copy
  if (document.body?.dataset.edition === 'bday') try {
    const cur = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (cur && typeof cur === 'object') { if (typeof cur.bolts === 'number') s.bolts = cur.bolts; if (cur.couch > 0) s.couch = cur.couch; else delete s.couch; }
  } catch { /* storage blocked */ }
  try { localStorage.setItem(KEY, JSON.stringify({ ...s, best: Math.floor(s.best + 1e-6), bestFt: feet(s.best) })); } catch { /* ignore */ }
}
/** pennies from a climb that started at the house couch: left beside the money for the house to count */
export function sendPennies(n: number) {
  if (!(n > 0)) return;
  try { const cur = JSON.parse(localStorage.getItem(KEY) || 'null') || { ...DEFAULT }; cur.couch = (cur.couch > 0 ? cur.couch : 0) + Math.floor(n); localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* storage blocked */ }
}

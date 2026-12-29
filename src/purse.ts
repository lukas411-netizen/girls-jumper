// What the girls have saved up: coins for the store, buttons and thread for new clothes (Luke 2026-12-29).
// Kept the moment it is picked up, so leaving in the middle of a climb loses nothing. The page's save script puts
// "jumper." in front of the name, like every other save here. Never rename it.
const KEY = 'purse.v1';
export type Kind = 'coins' | 'button' | 'thread';
export const KINDS: Kind[] = ['coins', 'button', 'thread'];
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
function read(): Record<Kind, number> {
  let s: any = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage blocked */ }
  return { coins: num(s?.coins), button: num(s?.button), thread: num(s?.thread) };
}
let now = read(), kept: Record<Kind, number> | null = null;
/** a test climb: what is picked up counts on the screen and is forgotten afterwards */
export function pretend(on: boolean) { if (on) kept ??= { ...now }; else if (kept) { now = kept; kept = null; } }
export const have = () => now;
export function add(k: Kind, n: number) {
  now[k] += num(n); if (kept) return;
  try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* storage blocked: it still counts until the page closes */ }
}

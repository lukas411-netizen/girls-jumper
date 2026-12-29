// The climb by height (plan: "Couch World: plan for the endless climb", which Luke liked on 2026-12-29). Seats stay by chance all
// the way up; what is set by height is the weather (PLAN in weather.ts), which creatures she meets, and one surprise per stretch.
// All heights here are in feet.
import { FT } from './feet';
import type { HazardKind } from './world';

/** where each creature first turns up. One is always put on the next seat that has room for it, and always in calm air,
 *  so she can learn it before the weather joins in. (The Angler and the Ghost Moth come with the snow, which pushes nobody.) */
export const MEET: Partial<Record<HazardKind, number>> = { crumb: 300, sock: 330, ball: 500, brick: 570, lolly: 640, moth: 1900, crayon: 1960, peeper: 2030, snapper: 3210, teeth: 3300, lantern: 3600, static: 4810 };
export const GHOST = 3700;
/** one surprise per stretch */
export const SPOTS = { tv: 400, sit: 1200, eye: 2100, lights: 3500, night: 4700, shape: 6100 } as const;
export type Spot = keyof typeof SPOTS;
/** where the climb gets as hard as it gets. Was 1,640 ft; slower now, so more people see the good parts */
export const HARDEST = 3600;

/** feet to world units (one unit is two metres) */
export const up = (ft: number) => ft / FT / 2;
const STRETCH = [0, 500, 1300, 2300, 3600, 4800];
const stretch = (ft: number) => { let i = 0; while (i < STRETCH.length - 1 && ft >= STRETCH[i + 1]) i++; return i; };
/** creatures from lower down keep turning up, only less often */
export const fade = (met: number, ft: number) => Math.max(0.25, 0.5 ** (stretch(ft) - stretch(met)));

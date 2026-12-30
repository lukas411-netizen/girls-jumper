// Heights are shown in feet (Luke, 2026-12-29: the number climbs faster). Everything inside the game, and in the saves,
// still counts in metres; this is the only place they are turned into feet.
export const FT = 3.28084;
/** a height or a gap in whole feet */
export const feet = (m: number) => Math.round(m * FT);
/** 1097.28 -> "3,600 ft" */
export const ftText = (m: number) => comma(feet(m)) + ' ft';
export const comma = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
/** "from about here up", as a tidy number: 40 -> "130", 350 -> "1,150" */
export const ftFrom = (m: number) => { const f = m * FT, step = f < 290 ? 10 : 50; return comma(Math.round(f / step) * step); };

// Picking something up, borrowed from Dad's version (couch-world src/pickups.ts): it jumps up, spins like a tossed coin and
// shoots into its counter. All of it is HTML over the game, so it stays sharp on a phone and costs the graphics nothing.
// Look: keira.html, "coins, buttons and thread".
const at = (layer: HTMLElement, cls: string, x: number, y: number, life: number) => {
  const el = document.createElement('i'); el.className = cls; el.style.left = x + 'px'; el.style.top = y + 'px';
  layer.appendChild(el); setTimeout(() => el.remove(), life); return el;
};
/** a thin ring and a few glints where a button or a spool was */
export function burst(layer: HTMLElement, x: number, y: number, kind: string) {
  at(layer, 'pk-ring', x, y, 600);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.random() * 0.5, d = 75 * (0.7 + Math.random() * 0.5), el = at(layer, 'pk-spark' + (i % 2 ? ' ' + kind : ''), x, y, 650);
    el.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px'); el.style.setProperty('--dy', (Math.sin(a) * d * 0.85).toFixed(0) + 'px');
  }
}
let flying = 0;
/** big = the full show (a button, a spool); a coin is quicker, because coins come in handfuls. land() runs once, when it gets there */
export function flyTo(layer: HTMLElement, from: { x: number; y: number }, target: HTMLElement, pic: string, big: boolean, land: () => void) {
  const r = target.getBoundingClientRect(), o = layer.getBoundingClientRect();
  if (!r.width || (!big && flying >= 8)) { land(); return; }
  const ms = big ? 950 : 480, el = at(layer, 'pk-fly', from.x, from.y, ms + 600); el.style.backgroundImage = `url(${pic})`; flying++;
  const to = `translate(${r.left - o.left + 15 - from.x}px, ${r.top - o.top + r.height / 2 - from.y}px)`, P = 'translate(-50%,-50%) ', S = 'perspective(240px) ';
  const a = el.animate(big ? [
    { transform: `${P}${S}scale(.4) rotateY(0deg)`, offset: 0, easing: 'cubic-bezier(.2,1.4,.5,1)' },
    { transform: `${P}translateY(-40px) ${S}scale(1.9) rotateY(180deg)`, offset: 0.22 },
    { transform: `${P}translateY(-44px) ${S}scale(1.8) rotateY(720deg)`, offset: 0.55, easing: 'cubic-bezier(.6,0,.9,.6)' },
    { transform: `${P}${to} ${S}scale(.9) rotateY(1080deg)`, offset: 1 },
  ] : [
    { transform: `${P}${S}scale(.7) rotateY(0deg)`, offset: 0, easing: 'cubic-bezier(.2,1.2,.5,1)' },
    { transform: `${P}translateY(-20px) ${S}scale(1.15) rotateY(180deg)`, offset: 0.3, easing: 'cubic-bezier(.5,0,.8,.6)' },
    { transform: `${P}${to} ${S}scale(.8) rotateY(720deg)`, offset: 1 },
  ], { duration: ms, fill: 'forwards' });
  let done = false; const fin = () => { if (done) return; done = true; flying--; el.remove(); land(); };
  a.onfinish = fin; setTimeout(fin, ms + 400);   // in case the page is hidden and the animation never ends
}
/** the counter gives a little jump as something lands in it */
export function bump(chip: HTMLElement) { chip.animate([{ scale: '1' }, { scale: '1.28', offset: 0.35 }, { scale: '1' }], { duration: 260, easing: 'ease-out' }); }

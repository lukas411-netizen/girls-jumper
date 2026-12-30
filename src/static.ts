// Static, in The Stuffing (from 4,800 ft). Two tufts of stuffing crackle, then a spark jumps between them. Wait for it, then go.
// It only stings while the spark is there: quiet, then a warning anybody can see and hear, then the snap.
import * as THREE from 'three';
import { softDisc } from './glow';
import type { Hazard } from './world';

export const QUIET = 1.5, WARN = 1.0, SNAP = 0.5, CYCLE = QUIET + WARN + SNAP;
const fluff = new THREE.MeshStandardMaterial({ color: 0xe9e4ee, roughness: 1, emissive: 0x4a4658, emissiveIntensity: 0.5 });
const LUMP = new THREE.IcosahedronGeometry(1, 2), PLANE = new THREE.PlaneGeometry(1, 1);
let arts: THREE.Texture[] | undefined;
/** a jagged spark from side to side, drawn afresh (nothing from Dad's version) */
export function sparkArt() {
  return arts ??= [0, 1, 2].map(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round';
    const line = (amp: number) => { const p: [number, number][] = [[0, 64]]; for (let x = 40; x < 1000; x += 26 + Math.random() * 38) p.push([x, 64 + (Math.random() * 2 - 1) * amp * Math.min(1, x / 160, (1024 - x) / 160)]); p.push([1024, 64]); return p; };
    const draw = (p: [number, number][], w: number, a: number) => { for (const [m, s, b] of [[3.4, `rgba(140,130,255,${a * 0.35})`, 18], [1.7, `rgba(190,200,255,${a * 0.8})`, 8], [0.8, `rgba(255,255,255,${a})`, 2]] as const) { g.lineWidth = w * m; g.strokeStyle = s; g.shadowColor = 'rgba(150,150,255,.9)'; g.shadowBlur = b; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } };
    draw(line(44), 2.4, 0.55); draw(line(30), 6, 1);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
const lit = (map: THREE.Texture, color: number) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending });
export function makeStatic(x: number, y: number, half: number): Hazard {
  const m = new THREE.Group(), parts: Record<string, THREE.Object3D> = {};
  for (const [n, s] of [['a', -1], ['b', 1]] as const) {
    const t = new THREE.Group(); t.position.x = s * half;
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 2, r = i ? 0.24 : 0, l = new THREE.Mesh(LUMP, fluff); l.position.set(Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.85, (i % 3 - 1) * 0.1); l.scale.setScalar(i ? 0.15 + Math.random() * 0.07 : 0.27); t.add(l); }
    const g = new THREE.Mesh(PLANE, lit(softDisc(), 0xa9a4ff)); g.scale.setScalar(1.9); g.position.z = 0.4; t.add(g);
    m.add(t); parts[n] = t; parts['glow' + n] = g;
  }
  const bolt = new THREE.Mesh(PLANE, lit(sparkArt()[0], 0xffffff)); bolt.scale.set(half * 2 - 0.3, 0.95, 1); bolt.position.z = 0.45; m.add(bolt); parts.bolt = bolt;
  // small sparks that crawl over the tufts while they charge
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(PLANE, lit(softDisc(), 0xffffff)); s.position.z = 0.5; m.add(s); parts['s' + i] = s; }
  m.position.set(x, y, 0);
  return { kind: 'static', x, y, vx: 0, m, alive: true, t: Math.random() * CYCLE, range: [x - half, x + half], open: false, parts };
}
/** where it is in its round: 0 quiet, 1 crackling, 2 the spark is there */
export const phaseOf = (h: Hazard) => { const c = h.t % CYCLE; return c < QUIET ? 0 : c < QUIET + WARN ? 1 : 2; };
const op = (o: THREE.Object3D, v: number) => { ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = v; o.visible = v > 0.01; };
export function updateStatic(h: Hazard) {
  const P = h.parts!, c = h.t % CYCLE, ph = phaseOf(h), half = (h.range[1] - h.range[0]) / 2, u = ph === 1 ? (c - QUIET) / WARN : 0, s = ph === 2 ? (c - QUIET - WARN) / SNAP : 0;
  h.open = ph === 2; h.m.position.set(h.x, h.y, 0);
  for (const [n, sd] of [['a', -1], ['b', 1]] as const) {
    const j = u * 0.05 + (ph === 2 ? 0.03 : 0), t = P[n];
    t.position.set(sd * half + Math.sin(h.t * 61 + sd) * j, Math.sin(h.t * 1.3 + sd) * 0.05 + Math.sin(h.t * 73) * j, 0); t.rotation.z = Math.sin(h.t * 0.8 + sd) * 0.15; t.scale.setScalar(1 + u * 0.16 + (ph === 2 ? 0.16 * (1 - s) : 0));
    op(P['glow' + n], ph === 1 ? 0.15 + u * 0.55 : ph === 2 ? 0.9 * (1 - s * s) : 0);
  }
  const b = P.bolt as THREE.Mesh; (b.material as THREE.MeshBasicMaterial).map = sparkArt()[Math.floor(h.t / 0.17) % 3];
  op(b, ph === 1 ? u * 0.16 : ph === 2 ? 1 - s ** 4 : 0);   // a faint trace first: this is where it will be
  for (let i = 0; i < 6; i++) { const k = P['s' + i], w = (h.t * 5 + i * 0.37) % 1, a = Math.floor(h.t * 5 + i * 0.37) * 2.4 + i * 1.9; k.position.x = (i % 2 ? 1 : -1) * (half - Math.cos(a) * 0.45); k.position.y = Math.sin(a) * 0.4; k.scale.setScalar(0.3 * (1 - w)); op(k, ph === 1 ? (0.4 + 0.6 * u) * (1 - w) : 0); }
}

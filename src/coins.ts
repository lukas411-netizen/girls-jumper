// Lost change. Everybody checks a couch for pennies, so pennies float back first; the silver
// ones (a dime, a quarter) sank deeper and are rarer the more they are worth.
import * as THREE from 'three';

export type CoinValue = 1 | 10 | 25;
interface Look { r: number; hi: string; mid: string; lo: string; ink: string; lite: string; edge: number; glow: number; label: string; font: number }
const LOOKS: Record<CoinValue, Look> = {
  1: { r: 0.25, hi: '#f0b383', mid: '#c8763f', lo: '#8f4a22', ink: '#74381a', lite: '#f8cfa8', edge: 0xb5683a, glow: 0x5a2a10, label: '1', font: 74 },
  10: { r: 0.215, hi: '#ffffff', mid: '#cfd6de', lo: '#8892a0', ink: '#5a6472', lite: '#ffffff', edge: 0xc4ccd6, glow: 0x4a5564, label: '10', font: 58 },
  25: { r: 0.36, hi: '#ffffff', mid: '#d6dce4', lo: '#8a94a2', ink: '#56606e', lite: '#ffffff', edge: 0xccd3dc, glow: 0x566274, label: '25', font: 62 },
};

function face(L: Look, silver: boolean) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const rg = g.createRadialGradient(50, 44, 6, 64, 64, 66);
  rg.addColorStop(0, L.hi); rg.addColorStop(0.55, L.mid); rg.addColorStop(1, L.lo);
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  g.lineWidth = 5; g.strokeStyle = L.ink; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke();
  g.lineWidth = 2; g.strokeStyle = L.lite; g.beginPath(); g.arc(64, 64, 59, 0, 7); g.stroke();
  if (silver) {   // a milled edge: fine ticks all the way round
    g.strokeStyle = L.ink; g.lineWidth = 2;
    for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2; g.beginPath(); g.moveTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); g.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64); g.stroke(); }
  } else for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillStyle = '#eeb98f'; g.beginPath(); g.arc(64 + Math.cos(a) * 49, 64 + Math.sin(a) * 49, 1.8, 0, 7); g.fill(); }
  g.font = `400 ${L.font}px 'Alfa Slab One', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = L.ink; g.fillText(L.label, 66, 70); g.fillStyle = L.lite; g.fillText(L.label, 62, 66); g.fillStyle = silver ? '#7c8694' : '#d48a55'; g.fillText(L.label, 64, 68);
  return c;
}
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

const cache = new Map<CoinValue, { geo: THREE.BufferGeometry; mats: THREE.Material[] }>();
function kit(v: CoinValue) {
  if (!cache.has(v)) {
    const L = LOOKS[v], silver = v !== 1;
    // turned so the number stands upright on the face toward the camera; the other face gets its picture turned to match
    const geo = new THREE.CylinderGeometry(L.r, L.r, v === 25 ? 0.06 : 0.045, 32); geo.rotateY(Math.PI / 2); geo.rotateX(Math.PI / 2);
    const front = tex(face(L, silver)), back = front.clone(); back.center.set(0.5, 0.5); back.rotation = Math.PI; back.needsUpdate = true;
    const look = { metalness: silver ? 0.5 : 0.35, roughness: silver ? 0.3 : 0.4, emissive: L.glow, emissiveIntensity: silver ? 0.9 : 0.55 };
    const edgeM = new THREE.MeshStandardMaterial({ color: L.edge, metalness: 0.4, roughness: 0.4, emissive: L.glow, emissiveIntensity: 0.5 });
    cache.set(v, { geo, mats: [edgeM, new THREE.MeshStandardMaterial({ map: front, ...look }), new THREE.MeshStandardMaterial({ map: back, ...look })] });
  }
  return cache.get(v)!;
}
/** a flat struck coin, face to the camera */
export function coinMesh(v: CoinValue = 1) {
  const k = kit(v), g = new THREE.Group();
  g.add(new THREE.Mesh(k.geo, k.mats));
  return g;
}
export const coinR = (v: CoinValue) => LOOKS[v].r;

// ---------- buttons and thread: what new clothes are made of (Luke 2026-12-29) ----------
export type Good = 'button' | 'thread';
/** the red four-hole shirt button out of Dad's version, the same picture in the climb and on the counter */
function buttonCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const rg = g.createRadialGradient(48, 40, 6, 64, 64, 68);
  rg.addColorStop(0, '#ff8f7c'); rg.addColorStop(0.6, '#d63c2c'); rg.addColorStop(1, '#8a1a12');
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  g.lineWidth = 9; g.strokeStyle = '#ec5a45'; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke();
  g.lineWidth = 3; g.strokeStyle = '#6a120c'; for (const r of [49, 61]) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); }
  const dg = g.createRadialGradient(64, 70, 4, 64, 64, 46); dg.addColorStop(0, '#d84432'); dg.addColorStop(1, '#a82a1c');
  g.fillStyle = dg; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill();
  for (const [x, y] of [[49, 49], [79, 49], [49, 79], [79, 79]]) {
    g.fillStyle = '#4a0e08'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
    g.fillStyle = '#1e0604'; g.beginPath(); g.arc(x - 1, y - 1, 6.5, 0, 7); g.fill();
    g.strokeStyle = '#ff9a86'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 10, 0.6, 2.4); g.stroke();
  }
  g.save(); g.beginPath(); g.arc(64, 64, 58, 0, 7); g.clip(); g.globalAlpha = 0.45; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(40, 30, 30, 10, -0.7, 0, 7); g.fill(); g.restore();
  return c;
}
let buttonKit: { geo: THREE.BufferGeometry; mats: THREE.Material[] } | undefined;
export function buttonMesh() {
  if (!buttonKit) {
    const geo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 32); geo.rotateY(Math.PI / 2); geo.rotateX(Math.PI / 2);
    const t = tex(buttonCanvas()), f = new THREE.MeshStandardMaterial({ map: t, roughness: 0.2, metalness: 0.05, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3 });
    buttonKit = { geo, mats: [new THREE.MeshStandardMaterial({ color: 0xc8382a, roughness: 0.3, emissive: 0x5a120c, emissiveIntensity: 0.5 }), f, f] };
  }
  const g = new THREE.Group(); g.add(new THREE.Mesh(buttonKit.geo, buttonKit.mats)); return g;
}
let spoolKit: { wood: THREE.BufferGeometry; wound: THREE.BufferGeometry; tail: THREE.BufferGeometry; woodM: THREE.Material; threadM: THREE.Material } | undefined;
/** a wooden spool wound with blue thread, one loose end trailing */
export function spoolMesh() {
  if (!spoolKit) {
    const V = (x: number, y: number) => new THREE.Vector2(x, y);
    const wood = new THREE.LatheGeometry([V(0.045, -0.29), V(0.2, -0.29), V(0.225, -0.27), V(0.225, -0.235), V(0.13, -0.18), V(0.13, 0.18), V(0.225, 0.235), V(0.225, 0.27), V(0.2, 0.29), V(0.045, 0.29), V(0.045, -0.29)], 28);
    const pts: THREE.Vector2[] = [V(0.13, -0.2)], turns = 9;
    for (let i = 0; i <= turns * 4; i++) { const u = i / (turns * 4); pts.push(V(0.185 + 0.016 * Math.abs(Math.sin(u * turns * Math.PI)), -0.2 + u * 0.4)); }
    pts.push(V(0.13, 0.2));
    const tail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.17, -0.12, 0.09], [0.25, -0.16, 0.1], [0.3, -0.27, 0.06], [0.24, -0.37, 0.05], [0.31, -0.46, 0.04]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 20, 0.014, 6);
    spoolKit = { wood, wound: new THREE.LatheGeometry(pts, 28), tail,
      woodM: new THREE.MeshStandardMaterial({ color: 0xd9a566, roughness: 0.6, emissive: 0x5a3a18, emissiveIntensity: 0.45, side: THREE.DoubleSide }),
      threadM: new THREE.MeshStandardMaterial({ color: 0x2f7fc4, roughness: 0.55, emissive: 0x0e3a66, emissiveIntensity: 0.7 }) };
  }
  const K = spoolKit, g = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.z = -0.3; tilt.rotation.x = 0.28; g.add(tilt);
  tilt.add(new THREE.Mesh(K.wood, K.woodM), new THREE.Mesh(K.wound, K.threadM), new THREE.Mesh(K.tail, K.threadM));
  return g;
}
function spoolCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.translate(64, 64); g.rotate(0.24); g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = '#1d5488'; g.lineWidth = 8; g.beginPath(); g.moveTo(30, 18); g.bezierCurveTo(62, 14, 40, 44, 56, 52); g.stroke();
  g.strokeStyle = '#4a9ade'; g.lineWidth = 4; g.stroke();
  const tg = g.createLinearGradient(-36, 0, 36, 0); tg.addColorStop(0, '#1f5f9c'); tg.addColorStop(0.35, '#5aaaf0'); tg.addColorStop(1, '#174a7c');
  g.fillStyle = tg; g.fillRect(-35, -34, 70, 68);
  g.strokeStyle = 'rgba(10,40,75,.6)'; g.lineWidth = 2.5; for (let y = -26; y <= 28; y += 9) { g.beginPath(); g.moveTo(-35, y - 2); g.lineTo(35, y + 2); g.stroke(); }
  const wg = g.createLinearGradient(-44, 0, 44, 0); wg.addColorStop(0, '#b87f42'); wg.addColorStop(0.35, '#f0c88e'); wg.addColorStop(1, '#9a6630');
  g.strokeStyle = '#4a2a0e'; g.lineWidth = 3.5;
  for (const s of [-1, 1]) { g.fillStyle = wg; g.beginPath(); g.moveTo(-34, s * 32); g.lineTo(34, s * 32); g.lineTo(44, s * 42); g.lineTo(44, s * 53); g.lineTo(-44, s * 53); g.lineTo(-44, s * 42); g.closePath(); g.fill(); g.stroke(); }
  return c;
}
/** the flat pictures of the same things, for the counters and for the one that flies there */
export type Pic = Good | 'p1' | 'p10' | 'p25';
const pics: Partial<Record<Pic, string>> = {};
export function goodPic(k: Pic) {
  if (pics[k]) return pics[k]!;
  if (k === 'thread') return (pics[k] = spoolCanvas().toDataURL());
  const src = k === 'button' ? buttonCanvas() : face(LOOKS[Number(k.slice(1)) as CoinValue], k !== 'p1');
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.beginPath(); g.arc(64, 64, 63, 0, 7); g.clip(); g.drawImage(src, 0, 0);
  return (pics[k] = c.toDataURL());
}

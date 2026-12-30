// Creatures made from the things that get lost down a couch: a little plastic toy
// man, a crumb with legs, a crayon that has learned to walk.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Hazard, Platform } from './world';

const mat = (c: number, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2, ...extra });
const flat = (c: number) => new THREE.MeshBasicMaterial({ color: c });
const WHITE = flat(0xffffff), BLACK = flat(0x14101a);
/** two cartoon eyes with angry little brows, facing the camera */
function face(g: THREE.Object3D, y: number, z: number, gap: number, r: number, brows = true) {
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), WHITE); w.position.set(s * gap, y, z); w.scale.z = 0.5; g.add(w);
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 10, 8), BLACK); p.position.set(s * gap * 0.92, y - r * 0.1, z + r * 0.42); p.scale.z = 0.5; g.add(p);
    if (brows) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 2.1, r * 0.42, 0.02), BLACK); b.position.set(s * gap, y + r * 1.05, z + r * 0.3); b.rotation.z = -s * 0.42; g.add(b); }
  }
}
function limb(len: number, r: number, m: THREE.Material, name: string) {
  const pivot = new THREE.Group(); pivot.name = name;
  const l = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), m); l.position.y = -len / 2 - r * 0.5; pivot.add(l);
  return pivot;
}

// ---------- Brick Man: a little plastic toy man, marches up and down the seat he lives on ----------
// Luke 2026-12-29: the classic toy figure: a round head like a drum with a peg on top for clipping things on, and a
// painted-on face. (He was a stack of bricks before.) No toy maker's name or logo goes on him anywhere.
const PLASTIC = new Map<number, THREE.Material>();
const plastic = (c: number) => { let m = PLASTIC.get(c); if (!m) { m = mat(c, { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }); PLASTIC.set(c, m); } return m; };
const SKIN = 0xf7c92b;
const OUTFITS: [number, number][] = [[0xe23b35, 0x2f6fd0], [0x2f7fe0, 0x3a3f4a], [0x35b06a, 0x8a5a34], [0xf4f0e6, 0xe23b35]];   // shirt, trousers
const HIP_Y = -0.21, HEAD_R = 0.17, HEAD_H = 0.25;
let toyKit: ReturnType<typeof makeToyKit> | undefined;
function makeToyKit() {
  // the head: a drum with softly rounded edges
  const r = 0.045, pts = [new THREE.Vector2(0, -HEAD_H / 2)];
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(HEAD_R - r + Math.cos(a) * r, -HEAD_H / 2 + r + Math.sin(a) * r)); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(HEAD_R - r + Math.cos(a) * r, HEAD_H / 2 - r + Math.sin(a) * r)); }
  pts.push(new THREE.Vector2(0, HEAD_H / 2));
  // the chest: wide at the belt, narrow at the shoulders
  const sh = new THREE.Shape(); sh.moveTo(-0.2, 0); sh.lineTo(0.2, 0); sh.lineTo(0.145, 0.29); sh.lineTo(-0.145, 0.29); sh.closePath();
  const chest = new THREE.ExtrudeGeometry(sh, { depth: 0.17, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }); chest.translate(0, 0, -0.085);
  // the face is paint: a clear sheet wrapped round the front of the head, with two dots and a smile on it
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d')!;
  g.fillStyle = g.strokeStyle = '#17110f'; g.lineCap = 'round';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 40, 60, 14, 16, 0, 0, 7); g.fill(); }
  g.lineWidth = 9; g.beginPath(); g.arc(128, 66, 52, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
  g.fillStyle = '#ffffff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 40 + 4, 54, 4.5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const arc = 2.3;
  return {
    head: new THREE.LatheGeometry(pts, 32), peg: new THREE.CylinderGeometry(0.075, 0.075, 0.06, 24), neck: new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16), chest,
    face: new THREE.CylinderGeometry(HEAD_R + 0.002, HEAD_R + 0.002, HEAD_H - 0.06, 28, 1, true, -arc / 2, arc),
    paint: new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
    hips: new RoundedBoxGeometry(0.42, 0.08, 0.2, 2, 0.015), leg: new RoundedBoxGeometry(0.195, 0.25, 0.19, 2, 0.018), foot: new RoundedBoxGeometry(0.195, 0.085, 0.29, 2, 0.018),
    upper: new THREE.CapsuleGeometry(0.052, 0.1, 4, 12), fore: new THREE.CapsuleGeometry(0.048, 0.08, 4, 12), cuff: new THREE.CylinderGeometry(0.028, 0.028, 0.06, 10),
    hand: new THREE.TorusGeometry(0.045, 0.02, 8, 16, Math.PI * 1.5),   // the C-shaped grip
  };
}
export function makeBrickMan(p: Platform): Hazard {
  const K = (toyKit ??= makeToyKit());
  const m = new THREE.Group(), body = new THREE.Group(); m.add(body);
  const [shirt, trousers] = OUTFITS[Math.floor(Math.random() * OUTFITS.length)], S = plastic(shirt), T = plastic(trousers), Y = plastic(SKIN);
  const put = (to: THREE.Object3D, geo: THREE.BufferGeometry, mt: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); to.add(o); return o; };
  const legs: THREE.Group[] = [], arms: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * 0.105, HIP_Y, 0); body.add(l); legs.push(l);   // they swing from the hip, stiff as the toy's
    put(l, K.leg, T, 0, -0.125); put(l, K.foot, T, 0, -0.2075, 0.05);
  }
  put(body, K.hips, T, 0, -0.18); put(body, K.chest, S, 0, -0.14);
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.195, 0.09, 0); a.rotation.z = s * 0.26; body.add(a); arms.push(a);
    put(a, K.upper, S, 0, -0.045);
    const f = new THREE.Group(); f.position.set(0, -0.11, 0); f.rotation.x = -0.75; a.add(f);
    put(f, K.fore, S, 0, -0.035); put(f, K.cuff, Y, 0, -0.105); put(f, K.hand, Y, 0, -0.165).rotation.z = -Math.PI * 0.25;
  }
  put(body, K.neck, Y, 0, 0.175);
  const head = new THREE.Group(); head.position.y = 0.195 + HEAD_H / 2; body.add(head);
  put(head, K.head, Y); put(head, K.peg, Y, 0, HEAD_H / 2 + 0.028); put(head, K.face, K.paint);
  const x = p.x, y = p.y + 0.17 + 0.46;
  m.position.set(x, y, 0.15);
  return { kind: 'brick', x, y, vx: (Math.random() < 0.5 ? -1 : 1) * 0.7, m, alive: true, t: Math.random() * 5, range: [-1, 1], plat: p, parts: { body, legL: legs[0], legR: legs[1], armL: arms[0], armR: arms[1], head } };
}

// ---------- Crumb: a lump of old toast with skinny legs, running through the air ----------
const CRUMB_GEO = (() => {
  const g = new THREE.IcosahedronGeometry(0.34, 2);
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 13.1 + v.y * 7.3) * Math.sin(v.y * 11.7 + v.z * 5.9) * 0.16 + Math.sin(v.z * 23 + v.x * 17) * 0.05;
    v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y * 0.86, v.z * 0.8);
  }
  g.computeVertexNormals();
  return g;
})();
export function makeCrumb(x: number, y: number, range: [number, number]): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const toast = new THREE.MeshPhysicalMaterial({ color: 0xe0a04c, roughness: 0.95, flatShading: true });
  body.add(new THREE.Mesh(CRUMB_GEO, toast));
  const crust = new THREE.MeshPhysicalMaterial({ color: 0x9a5a22, roughness: 1 });
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 3) * 0.015, 6, 5), crust); const a = i * 2.4; s.position.set(Math.cos(a) * 0.27, Math.sin(a * 1.3) * 0.22, 0.2 + Math.sin(a) * 0.08); s.scale.z = 0.5; body.add(s); }
  face(body, 0.07, 0.27, 0.11, 0.075);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 12, Math.PI), BLACK); mouth.position.set(0, -0.1, 0.29); body.add(mouth);
  const stick = new THREE.MeshPhysicalMaterial({ color: 0x5a3414, roughness: 0.8 });
  const parts: Record<string, THREE.Object3D> = { body };
  for (const s of [-1, 1]) {
    const leg = limb(0.2, 0.03, stick, s < 0 ? 'legL' : 'legR'); leg.position.set(s * 0.13, -0.24, 0); m.add(leg); parts[leg.name] = leg;
    const arm = limb(0.16, 0.026, stick, s < 0 ? 'armL' : 'armR'); arm.position.set(s * 0.3, 0.02, 0); arm.rotation.z = s * 1.9; m.add(arm); parts[arm.name] = arm;
  }
  // a few loose crumbs trailing behind
  const bits: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 - i * 0.01, 0), toast); m.add(b); bits.push(b); parts['bit' + i] = b; }
  m.position.set(x, y, 0);
  return { kind: 'crumb', x, y, vx: 1.5 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, parts };
}

// ---------- Crayon Guy: a stubby crayon with a pointy hat for a head, zigzags as he goes ----------
const WAX = [0xf0483e, 0x3b8cf0, 0x39b86a, 0xf7a928, 0x9a5be0, 0xf06aa8];
export function makeCrayon(x: number, y: number, range: [number, number]): Hazard {
  const m = new THREE.Group(); const body = new THREE.Group(); m.add(body);
  const c = WAX[Math.floor(Math.random() * WAX.length)];
  const wax = mat(c, { roughness: 0.5, clearcoat: 0.25 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 18), wax); body.add(barrel);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 18), wax); tip.position.y = 0.48; body.add(tip);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.04, 18), wax); shoulder.position.y = 0.33; body.add(shoulder);
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.4, 18), mat(0xfbf3df, { roughness: 0.9, clearcoat: 0 })); paper.position.y = -0.02; body.add(paper);
  for (const yy of [0.15, -0.19]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.035, 18), wax); band.position.y = yy; body.add(band); }
  face(body, 0.02, 0.165, 0.07, 0.055);
  const grin = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI), BLACK); grin.rotation.z = Math.PI; grin.position.set(0, -0.09, 0.178); body.add(grin);
  const parts: Record<string, THREE.Object3D> = { body };
  const ink = new THREE.MeshPhysicalMaterial({ color: 0x241a2c, roughness: 0.7 });
  for (const s of [-1, 1]) {
    const leg = limb(0.16, 0.03, ink, s < 0 ? 'legL' : 'legR'); leg.position.set(s * 0.08, -0.3, 0); m.add(leg); parts[leg.name] = leg;
    const arm = limb(0.18, 0.026, ink, s < 0 ? 'armL' : 'armR'); arm.position.set(s * 0.18, 0.06, 0); arm.rotation.z = s * 2.2; m.add(arm); parts[arm.name] = arm;
  }
  m.position.set(x, y, 0);
  return { kind: 'crayon', x, y, vx: 2.0 * (Math.random() < 0.5 ? -1 : 1), m, alive: true, t: Math.random() * 5, range, parts };
}

/** per-frame motion for the three of them; returns true if it handled this hazard */
export function updateLost(h: Hazard, dt: number): boolean {
  const P = h.parts; if (!P) return false;
  if (h.kind === 'brick') {
    const pl = h.plat;
    if (pl) {
      if (pl.broken || !pl.alive) { h.alive = false; return true; }
      // marches from one end of his seat to the other, stiff-legged
      const half = Math.max(0.05, pl.w / 2 - 0.3);
      let off = h.x - pl.x + h.vx * dt;
      if (off > half) { off = half; h.vx = -Math.abs(h.vx); }
      if (off < -half) { off = -half; h.vx = Math.abs(h.vx); }
      h.x = pl.x + off; h.y = pl.y + 0.17 + 0.46;
    }
    const s = Math.sin(h.t * 9);
    P.legL.rotation.x = s * 0.6; P.legR.rotation.x = -s * 0.6;
    P.armL.rotation.x = -s * 0.7; P.armR.rotation.x = s * 0.7;
    P.body.rotation.z = s * 0.07; P.body.rotation.y += ((h.vx > 0 ? 0.55 : -0.55) - P.body.rotation.y) * Math.min(1, dt * 8);
    h.m.position.set(h.x, h.y + Math.abs(s) * 0.03, 0.15);
    return true;
  }
  if (h.kind === 'crumb' || h.kind === 'crayon') {
    h.x += h.vx * dt;
    if (h.x > h.range[1]) { h.x = h.range[1]; h.vx = -Math.abs(h.vx); }
    if (h.x < h.range[0]) { h.x = h.range[0]; h.vx = Math.abs(h.vx); }
    const dir = Math.sign(h.vx) || 1, run = Math.sin(h.t * (h.kind === 'crumb' ? 14 : 11));
    P.legL.rotation.z = run * 0.9; P.legR.rotation.z = -run * 0.9;
    if (h.kind === 'crumb') {
      h.m.position.set(h.x, h.y + Math.abs(Math.sin(h.t * 7)) * 0.14, 0);
      P.body.rotation.z = -dir * 0.18 + Math.sin(h.t * 7) * 0.08;
      P.armL.rotation.z = -1.9 + run * 0.5; P.armR.rotation.z = 1.9 + run * 0.5;
      for (let i = 0; i < 3; i++) { const b = P['bit' + i], u = (h.t * 1.6 + i / 3) % 1; b.position.set(-dir * (0.3 + u * 0.5), -0.1 - u * u * 0.5 + Math.sin(i * 2.1) * 0.08, 0); b.scale.setScalar(1 - u); }
    } else {
      // the crayon scribbles a zigzag through the air, leaning into each stroke
      const zig = Math.asin(Math.sin(h.t * 3.2)) * (2 / Math.PI);
      h.m.position.set(h.x, h.y + zig * 0.32, 0);
      P.body.rotation.z = -dir * 0.3 - Math.cos(h.t * 3.2) * 0.2 * dir;
      P.armL.rotation.z = -2.2 + Math.sin(h.t * 6) * 0.4; P.armR.rotation.z = 2.2 - Math.sin(h.t * 6 + 1) * 0.4;
    }
    return true;
  }
  return false;
}

// The top of the couch (chapter two, round 3). Couch World goes up 1,100 m and then there is a low way out in the
// bottom of the lake, by the pier. It is here once the girls have found the little door from the lake side (house flag
// topDoor). It is the same sill and the same low, padded door the house draws in src/deep.ts (doorLeaf and buildChute).
import * as THREE from 'three';
import { FT } from './feet';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** how high the climb goes: 3,600 ft, kept in metres */
export const TOP_M = 3600 / FT;
/** y of the sill, in world units (two metres each) */
export const TOP_Y = 554;

export function makeTopDoor() {
  const g = new THREE.Group(); g.position.set(0, TOP_Y, -0.4);
  const std = (color: number, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
  const box = (w: number, h: number, d: number, m: THREE.Material, r: number) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m);
  const put = (o: THREE.Object3D, x: number, y: number, z: number) => { o.position.set(x, y, z); g.add(o); return o; };
  const wood = std(0x7a5c40, 0.8), red = std(0x8c2f3c, 0.95), brass = std(0xd6a552, 0.4);
  put(box(5.4, 0.42, 2.0, wood, 0.12), 0, -0.24, 0); put(box(5.6, 0.32, 0.5, red, 0.15), 0, -0.05, 0.95);
  // the lake, seen through the doorway
  const water = new THREE.MeshBasicMaterial({ color: 0x9fe0e6, fog: false });
  // the house's own door, in this world's units (a girl is 1.6 here and 1.314 there)
  const K = 1.6 / 1.314, arch = (w: number, h: number, d: number, m: THREE.Material, bev: number) => { const s = new THREE.Shape(); w *= K; h *= K; s.moveTo(-w, 0); s.lineTo(-w, h - w); s.absarc(0, h - w, w, Math.PI, 0, true); s.lineTo(w, 0); s.closePath(); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d * K, bevelEnabled: bev > 0, bevelSize: bev * K, bevelThickness: bev * K, bevelSegments: 3, curveSegments: 24 }), m); };
  put(arch(0.5, 1.22, 0.06, wood, 0.03), 0, 0, -0.92); put(arch(0.415, 1.08, 0.02, water, 0), 0, 0.05 * K, -0.79);
  // the leaf, padded and buttoned. From in here the hinge is on the right and it swings away into the lake: squashed flat, so it never cuts through the water
  const flat = new THREE.Group(), hinge = new THREE.Group(); flat.scale.z = 0.12; put(flat, 0.4 * K, 0.06 * K, -0.75); flat.add(hinge);
  const pad = arch(0.385, 1.03, 0.05, red, 0.025); pad.position.x = -0.4 * K; hinge.add(pad);
  for (const [x, y] of [[0.22, 0.25], [0.58, 0.25], [0.4, 0.45], [0.22, 0.65], [0.58, 0.65], [0.4, 0.84]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.028 * K, 14, 10), brass); b.position.set(-x * K, y * K, 0.082 * K); hinge.add(b); }
  { const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05 * K, 16, 12), brass); knob.position.set(-0.68 * K, 0.45 * K, 0.13 * K); hinge.add(knob); }
  // light round the edge of it
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, r = x.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.45, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c), halo = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshBasicMaterial({ map: tex, color: 0xaeeaf0, transparent: true, opacity: 0.55, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  put(halo, 0, 0.9, -1.1);
  return { group: g, /** 0 shut .. 1 open */ open(k: number) { hinge.rotation.y = 1.3 * k; }, update(t: number) { (halo.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 1.6) * 0.08; } };
}

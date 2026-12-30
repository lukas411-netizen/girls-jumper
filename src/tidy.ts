// Keeping a long climb light on a phone.
// Every seat, coin and creature brings its own shapes to the graphics chip, and until 2026-12-29 none were ever handed back
// (about 1,400 after 3,600 ft, and still climbing on the next go). Shapes that have left the climb wait here in case the
// same one comes round again; past KEEP of them, the ones that left longest ago are let go.
// Only shapes: the materials stay, because letting the last one of a kind go would mean building its shader again mid-climb.
import * as THREE from 'three';

const KEEP = 260, SPARE = 60;
const idle = new Set<THREE.BufferGeometry>();   // oldest first
const shapes = (o: THREE.Object3D, f: (g: THREE.BufferGeometry) => void) => o.traverse((c) => { const g = (c as THREE.Mesh).geometry; if (g) f(g); });

/** take a thing out of the climb for good */
export function drop(scene: THREE.Object3D, o: THREE.Object3D) {
  scene.remove(o);
  shapes(o, (g) => { idle.delete(g); idle.add(g); });
  if (idle.size < KEEP + SPARE) return;
  const live = new Set<THREE.BufferGeometry>(); shapes(scene, (g) => live.add(g));
  for (const g of idle) {
    if (idle.size <= KEEP) break;
    idle.delete(g);
    if (!live.has(g)) g.dispose();   // one that is wanted again later is simply sent over again
  }
}

// Snow lying on the seats (Luke, 2026-12-29: "it falls and builds up on the platforms. makes everything slippery").
// Each seat is felt from above once, along three rows front to back, and a soft lump is laid at every spot that was found,
// so the snow sits on the arms, the back and the cushion of whatever it is, and never in the air.
import * as THREE from 'three';
import type { Platform } from './world';

const LUMP = new THREE.SphereGeometry(1, 12, 7), COLS = 9, ROWS = [0.12, 0.5, 0.86];
const WHITE = new THREE.MeshStandardMaterial({ color: 0xf2f7ff, roughness: 1, emissive: 0x5a6880, emissiveIntensity: 0.45 });
/** one lump, for building its shader before the climb (main.ts warm) */
export const snowSample = () => new THREE.InstancedMesh(LUMP, WHITE, 1);
interface Drift { mesh: THREE.InstancedMesh; spots: { x: number; y: number; z: number; r: number; k: number }[]; /** 0 bare .. 1 deep */ n: number; drawn: number }

export class SnowSeats {
  private on = new Map<Platform, Drift>();
  private ray = new THREE.Raycaster(); private o = new THREE.Object3D();

  clear() { for (const [p, d] of this.on) this.drop(p, d); }
  private drop(p: Platform, d: Drift) { p.group.remove(d.mesh); d.mesh.dispose(); this.on.delete(p); }

  /** how deep the snow is on a seat, 0 to 1 */
  depth(p: Platform) { return this.on.get(p)?.n ?? 0; }

  /** she lands: some is knocked off, all of it from a thing that bends or flings */
  tread(p: Platform) {
    const d = this.on.get(p); if (!d) return 0;
    const was = d.n; d.n = p.look || p.type === 'crumble' ? 0 : d.n * 0.45;
    return was;
  }

  /** falling: snow is coming down. deep(p): how much a seat has gathered before it comes into view */
  update(dt: number, seats: Platform[], top: number, falling: boolean, deep: (p: Platform) => number) {
    for (const [p, d] of this.on) if (p.broken || !p.group.parent) this.drop(p, d);
    let felt = false;
    for (const p of seats) {
      let d = this.on.get(p);
      if (!d) {
        // one new seat a step at most, and only once it has finished popping in
        if (felt || !falling || p.broken || p.type === 'star' || p.look === 'breath' || (p as any).born !== undefined || p.y > top) continue;
        felt = true; d = this.feel(p); d.n = deep(p); this.on.set(p, d);
      }
      d.n = Math.max(0, Math.min(1, d.n + (falling ? dt / 8 : -dt / 2)));
      if (Math.abs(d.n - d.drawn) > 0.02 || (d.n === 0 && d.drawn !== 0)) this.lay(d);
      if (!falling && d.n === 0) this.drop(p, d);
    }
  }

  private feel(p: Platform): Drift {
    const g = p.group; g.updateWorldMatrix(true, true);
    const box = new THREE.Box3(), solid: THREE.Mesh[] = [];
    g.traverseVisible((c) => { const m = c as THREE.Mesh, mat = m.material as THREE.Material; if (m.isMesh && !Array.isArray(mat) && !mat.transparent) { solid.push(m); box.expandByObject(m); } });
    const spots: Drift['spots'] = [], w = box.max.x - box.min.x, dz = box.max.z - box.min.z, step = w / COLS, wave = Math.random() * 6, at = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
    if (solid.length) for (const r of ROWS) for (let i = 0; i < COLS; i++) {
      this.ray.set(at.set(box.min.x + step * (i + 0.5), box.max.y + 1, box.min.z + dz * r), down);
      const hit = this.ray.intersectObjects(solid, false)[0]; if (!hit) continue;
      const q = g.worldToLocal(hit.point.clone()); if (q.y < -0.15) continue;   // past the edge: a leg or the underside
      spots.push({ x: q.x, y: q.y, z: q.z, r: step * 1.3, k: 0.85 + 0.35 * Math.sin(i * 1.1 + wave + r * 2) });
    }
    const mesh = new THREE.InstancedMesh(LUMP, WHITE, Math.max(1, spots.length)); mesh.frustumCulled = false; mesh.visible = false; g.add(mesh);
    return { mesh, spots, n: 0, drawn: 0 };
  }

  private lay(d: Drift) {
    d.drawn = d.n; d.mesh.visible = d.n > 0.02 && d.spots.length > 0; if (!d.mesh.visible) return;
    d.spots.forEach((s, i) => { this.o.position.set(s.x, s.y - 0.02, s.z); this.o.scale.set(s.r, 0.03 + 0.15 * d.n * s.k, 0.24); this.o.updateMatrix(); d.mesh.setMatrixAt(i, this.o.matrix); });
    d.mesh.instanceMatrix.needsUpdate = true;
  }
}

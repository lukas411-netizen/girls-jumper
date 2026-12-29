// Wind and rain, borrowed from Dad's version (couch-world src/main.ts: twistStep and stormStep), without its lightning.
// Nothing here can end a climb: a gust only leans on her, and she steers three times harder than the strongest one.
import * as THREE from 'three';
import { ZONES } from './couch';

/** light wind through The Lining, strong gusts from The Back of the Couch up. It rains only in The Back of the Couch */
const WIND_M = ZONES[2].m, RAIN_M = ZONES[3].m, RAIN_END = ZONES[4].m;
const LIGHT = 2.3, STRONG = 3.3;         // sideways push at the height of a gust, world units a second (steering is 10)
const GUST = 2.4, LEAD = 0.5;            // a gust's length, and how long it is seen and heard before it pushes
const DROPS = 80, FLUFF = 18;

export interface Sky { m: number; camY: number; halfH: number; halfW: number; /** she is climbing */ on: boolean; /** something is carrying her: no push */ held: boolean }

export class Weather {
  /** how hard it is raining, 0 to 1 */
  rain = 0;
  /** the gust blowing now: which way, and how hard it pushes, 0 to 1 */
  dir = 1; env = 0;
  private left = 0; private lead = 0; private next = 2; private show = 0; private patter = 0;
  private drops: THREE.InstancedMesh; private fluff: THREE.InstancedMesh;
  // each one's place across (-1 to 1), height on the screen (-1 to 1), length and depth
  private d = Array.from({ length: DROPS }, () => ({ u: Math.random() * 2 - 1, v: Math.random() * 2 - 1, len: 0.5 + Math.random() * 0.4, z: 0.4 + Math.random() * 1.2 }));
  private f = Array.from({ length: FLUFF }, (_, i) => ({ u: Math.random() * 2 - 1, v: Math.random() * 2 - 1, len: 0.9 + Math.random() * 1.1, z: 0.6 + Math.random(), sp: 13 + i % 5 }));
  private o = new THREE.Object3D();

  constructor(scene: THREE.Scene, private sound: { gust(): void; rainfall(k: number): void }) {
    const make = (color: number, w: number, n: number) => {
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false }), n);
      im.frustumCulled = false; im.visible = false; scene.add(im); return im;
    };
    this.drops = make(0xb4d4e4, 0.03, DROPS);   // lake water: the lake is right above the couch
    this.fluff = make(0xffe0c0, 0.03, FLUFF);
  }

  reset() { this.rain = this.env = this.left = this.lead = this.show = this.patter = 0; this.next = 2; this.drops.visible = this.fluff.visible = false; }

  /** one step. Returns how far to push her sideways */
  update(dt: number, s: Sky) {
    const power = !s.on || s.m < WIND_M ? 0 : s.m < RAIN_M ? LIGHT : STRONG, raining = s.on && s.m >= RAIN_M && s.m < RAIN_END;
    let push = 0;
    if (power > 0) {
      if (this.left <= 0) {
        this.next -= dt;
        if (this.next <= 0) { this.left = GUST; this.lead = LEAD; this.dir = Math.random() < 0.5 ? -1 : 1; this.sound.gust(); }
      } else if (this.lead > 0) { this.lead -= dt; this.show = Math.min(1, 1 - this.lead / LEAD) * 0.7; }
      else {
        this.left -= dt;
        const u = 1 - this.left / GUST;
        this.env = Math.max(0, Math.min(1, Math.sin(Math.PI * u) * 1.5)); this.show = Math.max(this.env, u < 0.5 ? 0.7 : 0);
        if (!s.held) push = this.dir * power * this.env * dt;
        if (this.left <= 0) { this.env = this.show = 0; this.next = (power === LIGHT ? 3.4 : 2.4) + Math.random() * 3; }
      }
    } else { this.left = this.lead = 0; this.env = Math.max(0, this.env - dt * 2); this.show = Math.max(0, this.show - dt * 2); }
    this.rain = THREE.MathUtils.clamp(this.rain + (raining ? dt / 2.5 : -dt / 1.5), 0, 1);
    if (raining) { this.patter -= dt; if (this.patter <= 0) { this.patter = 1; this.sound.rainfall(this.rain); } }
    this.draw(dt, s);
    return push;
  }

  private draw(dt: number, s: Sky) {
    const W = s.halfW + 1, H = s.halfH + 1, wrap = (v: number) => (v > 1 ? v - 2 : v < -1 ? v + 2 : v), o = this.o;
    const each = (im: THREE.InstancedMesh, k: number, list: { u: number; v: number; len: number; z: number; sp?: number }[], vx: (p: { sp?: number }) => number, vy: number) => {
      im.visible = k > 0.02; if (!im.visible) return;
      (im.material as THREE.MeshBasicMaterial).opacity = k * 0.55;
      list.forEach((p, i) => {
        const x = vx(p); p.u = wrap(p.u + (x * dt) / W); p.v = wrap(p.v + (vy * dt) / H);
        o.position.set(p.u * W, s.camY + p.v * H, p.z); o.rotation.z = Math.atan2(x, -vy); o.scale.set(1, p.len, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    };
    each(this.drops, this.rain, this.d, () => this.dir * this.env * 12, -24);   // the gust slants it, so in the rain the fluff can be fainter
    each(this.fluff, this.show * (1 - 0.6 * this.rain), this.f, (p) => this.dir * p.sp!, 0);
  }
}

// Wind and rain, borrowed from Dad's version (couch-world src/main.ts: twistStep and stormStep), without its lightning.
// Then snow (snow.ts) and a thunderstorm (storm.ts), which are this game's own. Nothing here can end a climb: a gust only leans on her, and she steers three times harder than the strongest one.
import * as THREE from 'three';
import { FT } from './feet';
import { SnowSeats } from './snow';
import { Storm } from './storm';
import { WarmAir } from './warm';
import type { Platform } from './world';

export type Kind = 'calm' | 'warm' | 'wind' | 'rain' | 'snow' | 'storm';
/** the weather by height, in feet. Between any two there is a calm stretch to get her breath back (Luke, 2026-12-29).
 *  Past the last one it all comes round again, but not the warm air: that is only down low */
const FIRST = 1300, LAP = 5100;
export const PLAN: [Kind, number, number][] = [['warm', 700, 1100], ['wind', 1300, 1900], ['rain', 2300, 3200], ['snow', 3600, 4600], ['storm', 5000, 6000]];
/** and never less than this many seconds of calm, however fast something carried her through it */
const REST = 8;
export function kindAt(ft: number): Kind { const f = ft < FIRST ? ft : FIRST + ((ft - FIRST) % LAP); return PLAN.find(([, a, b]) => f >= a && f < b)?.[0] ?? 'calm'; }
const LIGHT = 2.3, STRONG = 3.3;         // sideways push at the height of a gust, world units a second (steering is 10)
const GUST = 2.4, LEAD = 0.5;            // a gust's length, and how long it is seen and heard before it pushes
const DROPS = 80, FLUFF = 18, FLAKES = 90;

export interface Sky { m: number; camY: number; halfH: number; halfW: number; /** she is climbing */ on: boolean; /** something is carrying her: no push */ held: boolean; /** where she is, and how far out the seats go */ x: number; reach: number; /** how much of the top the tape and counters cover */ inset: number; seats: Platform[]; /** how high she is */ y?: number }

export class Weather {
  /** how hard it is raining, 0 to 1 */
  rain = 0;
  /** how hard it is snowing, 0 to 1 */
  snow = 0;
  /** what it is doing now */
  now: Kind = 'calm';
  readonly seats = new SnowSeats();
  readonly storm: Storm;
  readonly warm: WarmAir;
  private rest = 0; private snowFrom = 0; private lastCam = 0;
  private flakes: THREE.InstancedMesh;
  private s = Array.from({ length: FLAKES }, () => ({ u: Math.random() * 2 - 1, v: Math.random() * 2 - 1, r: 0.035 + Math.random() * 0.055, z: Math.random() * 1.6, sp: 1.6 + Math.random() * 1.6, t: Math.random() * 6 }));
  /** the gust blowing now: which way, and how hard it pushes, 0 to 1 */
  dir = 1; env = 0;
  private left = 0; private lead = 0; private next = 2; private show = 0; private patter = 0;
  private drops: THREE.InstancedMesh; private fluff: THREE.InstancedMesh;
  // each one's place across (-1 to 1), height on the screen (-1 to 1), length and depth
  private d = Array.from({ length: DROPS }, () => ({ u: Math.random() * 2 - 1, v: Math.random() * 2 - 1, len: 0.5 + Math.random() * 0.4, z: 0.4 + Math.random() * 1.2 }));
  private f = Array.from({ length: FLUFF }, (_, i) => ({ u: Math.random() * 2 - 1, v: Math.random() * 2 - 1, len: 0.9 + Math.random() * 1.1, z: 0.6 + Math.random(), sp: 13 + i % 5 }));
  private o = new THREE.Object3D();

  constructor(scene: THREE.Scene, private sound: { gust(): void; rainfall(k: number): void; thunder(near: boolean): void; brew(): void; warm(): void }, private strike: (x: number, half: number) => void) {
    this.storm = new Storm(scene, sound); this.warm = new WarmAir(scene, sound);
    const make = (color: number, w: number, n: number) => {
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false }), n);
      im.frustumCulled = false; im.visible = false; scene.add(im); return im;
    };
    this.drops = make(0xb4d4e4, 0.03, DROPS);   // lake water: the lake is right above the couch
    this.fluff = make(0xffe0c0, 0.03, FLUFF);
    this.flakes = make(0xffffff, 0.03, FLAKES); this.flakes.geometry = new THREE.CircleGeometry(1, 8);
  }

  reset() { this.rain = this.env = this.left = this.lead = this.show = this.patter = 0; this.next = 2; this.snow = this.rest = 0; this.now = 'calm'; this.seats.clear(); this.storm.reset(); this.warm.reset(); this.drops.visible = this.fluff.visible = this.flakes.visible = false; }

  /** one step. Returns how far to push her sideways */
  update(dt: number, s: Sky) {
    const ft = s.m * FT, want = s.on ? kindAt(ft) : 'calm';
    if (this.now === 'calm') this.rest -= dt;
    if (want !== this.now) {
      if (this.now !== 'calm') { this.now = 'calm'; this.rest = REST; }
      else if (this.rest <= 0) { this.now = want; this.next = 2; this.snowFrom = s.m; }
    }
    const stormy = this.now === 'storm', raining = this.now === 'rain' || stormy, snowing = this.now === 'snow', power = raining ? STRONG : this.now === 'wind' ? (ft < FIRST + LAP ? LIGHT : STRONG) : 0;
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
    this.snow = THREE.MathUtils.clamp(this.snow + (snowing ? dt / 3 : -dt / 2), 0, 1);
    // the seats higher up have been gathering snow for longer
    this.seats.update(dt, s.seats, s.camY + s.halfH + 1, snowing, (p) => THREE.MathUtils.clamp((p.y * 2 - this.snowFrom) * FT / 700, 0, 0.6));
    this.storm.update(dt, stormy, s, this.strike); this.warm.update(dt, this.now === 'warm', s);
    this.draw(dt, s);
    return push;
  }
  /** she lands on a seat. Returns how slippery it is, 0 to 1 */
  land(p: Platform) { return Math.min(1, this.seats.tread(p) * 1.8); }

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
    // flakes hang in the couch's own air, not on the screen: climbing passes them by
    const up = s.camY - this.lastCam; this.lastCam = s.camY;
    this.flakes.visible = this.snow > 0.02; if (!this.flakes.visible) return;
    (this.flakes.material as THREE.MeshBasicMaterial).opacity = this.snow * 0.85;
    this.s.forEach((p, i) => {
      p.t += dt; p.u = wrap(p.u + Math.sin(p.t * 1.3) * 0.5 * dt / W); p.v -= (p.sp * dt + up) / H; if (Math.abs(p.v) > 1) p.v = ((p.v + 1) % 2 + 2) % 2 - 1;
      o.position.set(p.u * W, s.camY + p.v * H, p.z); o.rotation.z = 0; o.scale.set(p.r, p.r, 1); o.updateMatrix(); this.flakes.setMatrixAt(i, o.matrix);
    });
    this.flakes.instanceMatrix.needsUpdate = true;
  }
}

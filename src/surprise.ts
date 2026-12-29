// One surprise per stretch, each at its own height (SPOTS in climb.ts), once a climb. None of them can hurt her.
//   tv      a TV comes on somewhere outside, and its light flickers through the whole couch
//   sit     somebody sits down on the couch: a bulge comes down from above, everything shakes, dust falls
//   eye     the Eye in the Seam opens and looks for her (eye.ts does it; this only says when)
//   lights  the lights flicker twice and go out, then her eyes get used to it
import * as THREE from 'three';
import { SPOTS, Spot } from './climb';

const TV_ON = 13, SIT_ON = 6, DARK_ON = 12;
/** seconds from the first shadow to somebody landing on the cushion */
export const SIT_DROP = 0.8;
// what is on the telly: a cold blue mostly, a warm shot now and then
const SHOTS = [0x9fc4ff, 0x6f97ee, 0xdce8ff, 0xffd6a2, 0x7fb6cc, 0xb2a0ea, 0x8fd0ff];
const ease = (x: number) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/** the light level through the power cut: two dips, then out, then she gets used to the dark */
export function dark(t: number) {
  const dip = (at: number) => 1 - 0.62 * ease((t - at) / 0.07) * (1 - ease((t - at - 0.16) / 0.14));
  if (t < 1.7) return Math.min(dip(0), dip(0.8));
  const out = 1 - 0.85 * ease((t - 1.7) / 0.12);   // 0.15, for under a second
  return out + 0.35 * ease((t - 2.5) / 1.6) + 0.5 * ease((t - 5.5) / 6);
}

interface Lamps { hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; rim: THREE.DirectionalLight }
interface Ears { tvOn(): void; tvTalk(): void; creak(): void; whump(): void; flick(): void; lightsOut(): void }
export interface View { ft: number; camY: number; halfH: number; halfW: number; inset: number; on: boolean }

export class Surprises {
  /** how brightly the couch is drawn, and the girl (she stays easier to see) */
  world = 1; hero = 1;
  /** dust comes down while this is above 0 */
  dust = 0;
  /** how hard everything is shaking, 0 to 1 */
  quake = 0;
  /** what is going on, and for how long */
  now: Spot | '' = ''; t = 0;
  private done = new Set<Spot>();
  private tvK = 0; private cut = 0; private talk = 0; private want = new THREE.Color(); private col = new THREE.Color(0x9fc4ff); private bright = 1; private wantB = 1;
  private shafts: THREE.Mesh; private bulge: THREE.Mesh; private shade: THREE.Mesh; private side = 1; private sag = 0;
  private base: { hemi: THREE.Color; hemiI: number; rim: THREE.Color; rimI: number; sunI: number };
  constructor(scene: THREE.Scene, private lamps: Lamps, private wall: { mat: THREE.MeshBasicMaterial; tex: THREE.Texture } | null, private ears: Ears, private tell: { whump(): void; eye(): void }) {
    this.base = { hemi: lamps.hemi.color.clone(), hemiI: lamps.hemi.intensity, rim: lamps.rim.color.clone(), rimI: lamps.rim.intensity, sunI: lamps.sun.intensity };
    this.shafts = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shaftArt(), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    const sh = document.createElement('canvas'); sh.width = 4; sh.height = 64; const sg = sh.getContext('2d')!, gr = sg.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 4, 64);
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, opacity: 0, depthWrite: false, fog: false })); this.shade.position.z = -12.5; this.shade.renderOrder = -1; this.shade.visible = false; this.shade.frustumCulled = false;
    this.shafts.position.z = -6; this.shafts.visible = false; this.shafts.frustumCulled = false;
    const map = wall ? wall.tex.clone() : null; if (map) { map.repeat.set(4, 2.6); map.offset.set(0, 0); map.needsUpdate = true; }
    this.bulge = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 28), new THREE.MeshStandardMaterial({ map, color: 0x8a8090, roughness: 0.95, fog: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.0 }));
    this.bulge.position.z = -11; this.bulge.rotation.z = Math.PI / 2; this.bulge.visible = false; this.bulge.frustumCulled = false;
    scene.add(this.shafts, this.bulge, this.shade);
  }
  /** a new climb, starting at this height: what is below it has been and gone */
  reset(ft = 0) {
    this.done = new Set((Object.keys(SPOTS) as Spot[]).filter((s) => SPOTS[s] < ft)); this.now = ''; this.t = this.tvK = this.sag = this.dust = this.quake = 0; this.world = this.hero = 1; this.paint(null);
  }
  private begin(s: Spot) {
    this.done.add(s); if (s === 'eye') { this.tell.eye(); return; }
    this.now = s; this.t = 0; this.side = Math.random() < 0.5 ? -1 : 1;
    if (s === 'tv') { this.cut = this.talk = 0; this.ears.tvOn(); } else if (s === 'sit') this.ears.creak(); else this.ears.flick();
  }
  update(dt: number, v: View) {
    if (v.on) for (const s of Object.keys(SPOTS) as Spot[]) if (!this.done.has(s) && v.ft >= SPOTS[s]) this.begin(s);
    if (!this.now && !this.tvK && !this.sag && this.world === 1) return;
    const t0 = this.t; this.t += dt; const at = (t: number) => t0 < t && this.t >= t;
    if (!v.on) this.now = '';   // the climb is over: it all settles down
    // ---- the telly
    const tv = this.now === 'tv' && this.t < TV_ON; this.tvK = Math.max(0, Math.min(1, this.tvK + (tv ? dt / 0.25 : -dt / 1.2)));
    if (tv) {
      if ((this.cut -= dt) <= 0) { this.cut = 0.45 + Math.random() * 1.3; this.want.set(SHOTS[Math.floor(Math.random() * SHOTS.length)]); this.wantB = 0.55 + Math.random() * 0.45; }   // never faster than about two a second
      if (this.t > 0.9 && this.t < TV_ON - 2 && (this.talk -= dt) <= 0) { this.talk = 1.5 + Math.random() * 1.2; this.ears.tvTalk(); }
    }
    this.col.lerp(this.want, Math.min(1, dt * 11)); this.bright += (this.wantB - this.bright) * Math.min(1, dt * 11);
    // ---- somebody sits down
    if (this.now === 'sit') {
      if (at(SIT_DROP)) { this.quake = 1; this.dust = 2.8; this.ears.whump(); this.tell.whump(); }
      const down = this.t < SIT_DROP ? ease(this.t / SIT_DROP) ** 3 : 1 + 0.14 * Math.exp(-(this.t - SIT_DROP) * 3) * Math.sin((this.t - SIT_DROP) * 13);
      this.sag = down * (1 - ease((this.t - 4.4) / 1.5)); if (at(4.4)) this.ears.creak();
    } else this.sag = Math.max(0, this.sag - dt * 2);
    this.quake = Math.max(0, this.quake - dt / 1.6); this.dust = Math.max(0, this.dust - dt);
    // ---- the lights
    if (this.now === 'lights') { if (at(0.8)) this.ears.flick(); if (at(1.7)) this.ears.lightsOut(); this.world = this.t >= DARK_ON ? 1 : dark(this.t); }
    else this.world = Math.min(1, this.world + dt / 1.2);
    this.world *= 1; this.hero = 1 - (1 - this.world) * 0.45;
    if ((this.now === 'tv' && this.t >= TV_ON) || (this.now === 'sit' && this.t >= SIT_ON) || (this.now === 'lights' && this.t >= DARK_ON)) this.now = '';
    this.paint(v);
  }
  /** the lamps, the light through the seams and the bulge. null: as if nothing had happened */
  private paint(v: View | null) {
    const { hemi, sun, rim } = this.lamps, b = this.base, k = this.tvK * (0.6 + 0.4 * this.bright);
    hemi.color.copy(b.hemi).lerp(this.col, this.tvK * 0.75); hemi.intensity = b.hemiI * (1 + this.tvK * (this.bright * 1.1 - 0.55));
    rim.color.copy(b.rim).lerp(this.col, this.tvK); rim.intensity = b.rimI * (1 + 2.6 * k); sun.intensity = b.sunI * (1 - 0.5 * this.tvK);
    this.shafts.visible = !!v && this.tvK > 0.01; this.bulge.visible = this.shade.visible = !!v && this.sag > 0.01; if (!v) return;
    if (this.shafts.visible) {
      const m = this.shafts.material as THREE.MeshBasicMaterial; m.color.copy(this.col); m.opacity = this.tvK * this.bright * 0.5;
      this.shafts.position.y = v.camY; this.shafts.scale.set(this.side * v.halfW * 2.9, v.halfH * 2.8, 1);
    }
    if (this.bulge.visible) {
      const deep = (23.5 + 11) / 23.5, W = v.halfW * deep, top = v.camY + (v.halfH - v.inset) * deep, r = 6;
      this.bulge.scale.set(r, Math.max(8, W * 1.75), 4); const low = top + 1.5 - this.sag * 6.2; this.bulge.position.y = low + r;
      this.shade.scale.set(W * 2.6, 9, 1); this.shade.position.y = low - 2; (this.shade.material as THREE.MeshBasicMaterial).opacity = Math.min(1, this.sag);
      if (this.wall) { const m = this.bulge.material as THREE.MeshStandardMaterial; m.color.copy(this.wall.mat.color).multiplyScalar(2.6); m.emissive.copy(this.wall.mat.color); m.emissiveIntensity = 0.9; }
    }
  }
  /** the far wall catches the telly too (its own colour is set afresh every frame) */
  tint(c: THREE.Color) { if (this.tvK > 0) c.lerp(this.col, this.tvK * this.bright * 0.22); }
}

/** light falling in through the seams on one side: a few soft slanting blades */
function shaftArt() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'lighter';
  for (const [y, w, a] of [[-6, 20, 0.8], [46, 9, 0.5], [84, 30, 1], [150, 14, 0.65], [196, 24, 0.75]]) for (let i = 0; i < 10; i++) {
    const s = w * (1 - i / 10), l = g.createLinearGradient(0, 0, 256, 0); l.addColorStop(0, `rgba(255,255,255,${a * 0.13})`); l.addColorStop(0.55, `rgba(255,255,255,${a * 0.05})`); l.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = l; g.beginPath(); g.moveTo(0, y - s * 0.4); g.lineTo(256, y + 74 - s * 1.5); g.lineTo(256, y + 74 + s * 1.5); g.lineTo(0, y + s * 0.4); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

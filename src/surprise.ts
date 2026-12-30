// One surprise per stretch, each at its own height (SPOTS in climb.ts), once a climb. None of them can hurt her.
//   tv      a TV comes on somewhere outside, and its light flickers through the whole couch
//   sit     somebody sits down on the couch: a bulge comes down from above, everything shakes, dust falls
//   eye     the Eye in the Seam opens and looks for her (eye.ts does it; this only says when)
//   lights  the lights flicker twice and go out, and it stays dark: she sees best close by
//   night   a lost night light clicks on and the dark backs away
//   shape   it goes quiet, and the huge shape behind the fabric drifts past, very close
import * as THREE from 'three';
import { SPOTS, Spot, up } from './climb';
import { haloMat, setGlow } from './glow';

const TV_ON = 13, SIT_ON = 6, DARK_ON = 5, NIGHT_ON = 3, SHAPE_ON = 11;
/** how bright the couch is in the dark stretch, how far she sees clearly, and how black it gets beyond that */
const GLOOM = 0.5, SEE = 4.6, BLACK = 0.62;
/** seconds from the first shadow to somebody landing on the cushion */
export const SIT_DROP = 0.8;
// what is on the telly: a cold blue mostly, a warm shot now and then
const SHOTS = [0x9fc4ff, 0x6f97ee, 0xdce8ff, 0xffd6a2, 0x7fb6cc, 0xb2a0ea, 0x8fd0ff];
const ease = (x: number) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/** the light level through the power cut: two dips, then out, then she gets a little used to the dark */
export function dark(t: number) {
  const dip = (at: number) => 1 - 0.62 * ease((t - at) / 0.07) * (1 - ease((t - at - 0.16) / 0.14));
  if (t < 1.7) return Math.min(dip(0), dip(0.8));
  const out = 1 - 0.85 * ease((t - 1.7) / 0.12);   // 0.15, for under a second
  return out + 0.35 * ease((t - 2.5) / 1.6);   // GLOOM
}

interface Lamps { hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; rim: THREE.DirectionalLight }
interface Ears { tvOn(): void; tvTalk(): void; creak(): void; whump(): void; flick(): void; lightsOut(): void; nightOn(): void; shape(): void }
export interface View { ft: number; camY: number; halfH: number; halfW: number; inset: number; on: boolean; /** where she is */ x: number; y: number }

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
  /** the lights are out, and how dark it looks, 0 to 1 */
  gloom = false; private gloomK = 0;
  private shade2: THREE.Mesh; private sh; private lamp = nightLight(); private far = beast();
  private tvK = 0; private cut = 0; private talk = 0; private want = new THREE.Color(); private col = new THREE.Color(0x9fc4ff); private bright = 1; private wantB = 1;
  private shafts: THREE.Mesh; private bulge: THREE.Mesh; private shade: THREE.Mesh; private side = 1; private sag = 0;
  private base: { hemi: THREE.Color; hemiI: number; rim: THREE.Color; rimI: number; sunI: number };
  constructor(scene: THREE.Scene, private lamps: Lamps, private wall: { mat: THREE.MeshBasicMaterial; tex: THREE.Texture } | null, private ears: Ears, private tell: { whump(): void; eye(): void; hush(on: boolean): void }) {
    this.base = { hemi: lamps.hemi.color.clone(), hemiI: lamps.hemi.intensity, rim: lamps.rim.color.clone(), rimI: lamps.rim.intensity, sunI: lamps.sun.intensity };
    this.shafts = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shaftArt(), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    const sh = document.createElement('canvas'); sh.width = 4; sh.height = 64; const sg = sh.getContext('2d')!, gr = sg.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 4, 64);
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, opacity: 0, depthWrite: false, fog: false })); this.shade.position.z = -12.5; this.shade.renderOrder = -1; this.shade.visible = false; this.shade.frustumCulled = false;
    this.shafts.position.z = -6; this.shafts.visible = false; this.shafts.frustumCulled = false;
    const map = wall ? wall.tex.clone() : null; if (map) { map.repeat.set(4, 2.6); map.offset.set(0, 0); map.needsUpdate = true; }
    this.bulge = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 28), new THREE.MeshStandardMaterial({ map, color: 0x8a8090, roughness: 0.95, fog: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.0 }));
    this.bulge.position.z = -11; this.bulge.rotation.z = Math.PI / 2; this.bulge.visible = false; this.bulge.frustumCulled = false;
    this.sh = { uC: { value: new THREE.Vector2() }, uR: { value: SEE }, uA: { value: 0 } };
    this.shade2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: this.sh,
      vertexShader: 'varying vec2 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying vec2 vP; uniform vec2 uC; uniform float uR; uniform float uA; void main() { gl_FragColor = vec4(0.008, 0.006, 0.02, uA * smoothstep(uR * 0.7, uR * 2.0, distance(vP, uC))); }' }));
    this.shade2.position.z = 2; this.shade2.renderOrder = 20; this.shade2.frustumCulled = false; this.shade2.visible = false; this.lamp.g.visible = this.far.m.visible = false;
    scene.add(this.shafts, this.bulge, this.shade, this.shade2, this.lamp.g, this.far.m);
  }
  /** a new climb, starting at this height: what is below it has been and gone */
  reset(ft = 0) {
    this.done = new Set((Object.keys(SPOTS) as Spot[]).filter((s) => SPOTS[s] < ft)); this.now = ''; this.t = this.tvK = this.sag = this.dust = this.quake = 0; this.gloom = ft > SPOTS.lights && ft < SPOTS.night; this.gloomK = this.gloom ? 1 : 0; this.world = this.gloom ? GLOOM : 1; this.hero = 1 - (1 - this.world) * 0.45;
    this.lamp.lit = 0; this.lamp.side = Math.random() < 0.5 ? -1 : 1; this.paint(null);
  }
  private begin(s: Spot) {
    this.done.add(s); if (s === 'eye') { this.tell.eye(); return; }
    this.now = s; this.t = 0; this.side = Math.random() < 0.5 ? -1 : 1;
    if (s === 'tv') { this.cut = this.talk = 0; this.ears.tvOn(); } else if (s === 'sit') this.ears.creak(); else if (s === 'lights') { this.gloom = true; this.ears.flick(); }
    else if (s === 'night') { this.gloom = false; this.ears.nightOn(); } else { this.ears.shape(); this.tell.hush(true); }
  }
  update(dt: number, v: View) {
    if (v.on) for (const s of Object.keys(SPOTS) as Spot[]) if (!this.done.has(s) && v.ft >= SPOTS[s]) this.begin(s);
    this.lamp.g.visible = v.on && Math.abs(v.ft - SPOTS.night) < 260;
    if (!this.now && !this.tvK && !this.sag && this.world === 1 && !this.gloomK && !this.lamp.g.visible) return;
    const t0 = this.t; this.t += dt; const at = (t: number) => t0 < t && this.t >= t;
    if (!v.on) { if (this.now === 'shape') this.tell.hush(false); this.now = ''; this.gloom = false; }   // the climb is over: it all settles down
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
    if (this.now === 'lights') { if (at(0.8)) this.ears.flick(); if (at(1.7)) this.ears.lightsOut(); this.world = dark(this.t); this.gloomK = ease((this.t - 1.7) / 0.8); }
    else if (this.gloom) this.world = GLOOM;
    else if (this.now === 'night') { const k = ease(this.t / 2.4); this.world = GLOOM + (1 - GLOOM) * k; this.gloomK = 1 - k ** 3; this.lamp.lit = Math.min(1, this.t / 0.18); }
    else { this.world = Math.min(1, this.world + dt / 1.2); this.gloomK = Math.max(0, this.gloomK - dt); }
    if (this.now === 'shape' && at(SHAPE_ON)) this.tell.hush(false);
    this.hero = 1 - (1 - this.world) * 0.45;
    if ((this.now === 'tv' && this.t >= TV_ON) || (this.now === 'sit' && this.t >= SIT_ON) || (this.now === 'lights' && this.t >= DARK_ON) || (this.now === 'night' && this.t >= NIGHT_ON) || (this.now === 'shape' && this.t >= SHAPE_ON)) this.now = '';
    this.paint(v);
  }
  /** the lamps, the light through the seams and the bulge. null: as if nothing had happened */
  private paint(v: View | null) {
    const { hemi, sun, rim } = this.lamps, b = this.base, k = this.tvK * (0.6 + 0.4 * this.bright);
    hemi.color.copy(b.hemi).lerp(this.col, this.tvK * 0.75); hemi.intensity = b.hemiI * (1 + this.tvK * (this.bright * 1.1 - 0.55));
    rim.color.copy(b.rim).lerp(this.col, this.tvK); rim.intensity = b.rimI * (1 + 2.6 * k); sun.intensity = b.sunI * (1 - 0.5 * this.tvK);
    this.shafts.visible = !!v && this.tvK > 0.01; this.bulge.visible = this.shade.visible = !!v && this.sag > 0.01; setGlow(this.gloomK); this.shade2.visible = !!v && this.gloomK > 0.01; this.far.m.visible = !!v && this.now === 'shape'; if (!v) { this.lamp.g.visible = false; return; }
    // the lamp hangs in the wall a little way above her; when it comes on, the clear patch leaves her and spreads out from it
    const L = this.lamp, open = this.now === 'night' ? ease(this.t / 2.4) : 0; L.g.position.set(L.side * Math.max(1.2, Math.min(v.halfW - 1.3, 2.6)), up(SPOTS.night) + 11, -2.2); L.paint();
    if (this.shade2.visible) {
      const c = this.sh.uC.value; if (this.now === 'night') c.lerp(new THREE.Vector2(L.g.position.x, L.g.position.y), 0.08); else c.set(v.x, v.y + 0.7);
      this.sh.uR.value = SEE + open * 22; this.sh.uA.value = BLACK * this.gloomK; this.shade2.position.y = v.camY; this.shade2.scale.set(v.halfW * 2 + 4, v.halfH * 2 + 4, 1);
    }
    if (this.far.m.visible) this.far.swim(this.t, SHAPE_ON, this.side, v);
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

/** a night light somebody lost: a sleeping moon */
function nightLight() {
  const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, 0, 0.8, 0.94, Math.PI * 2 - 0.94, false); s.absarc(0.4, 0, 0.65, Math.PI * 2 - 1.46, 1.46, true);
  const shell = new THREE.MeshStandardMaterial({ color: 0xd9a850, roughness: 0.45, emissive: 0xffa02c, emissiveIntensity: 0 }), dark = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.8 });
  const moon = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 28 }), shell); moon.rotation.z = 0.35; g.add(moon);
  const lid = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 14, Math.PI), dark); lid.position.set(-0.44, 0.02, 0.24); lid.rotation.z = Math.PI + 0.2; g.add(lid);
  const hm = haloMat(0xffb550), ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hm); ring.scale.setScalar(13); ring.position.z = -0.1; ring.renderOrder = 21; g.add(ring);
  return { g, side: 1, lit: 0, paint() { shell.emissiveIntensity = this.lit * 1.1; hm.opacity = this.lit * 0.55; ring.visible = this.lit > 0; } };
}
/** the huge shape: a soft dark outline pressed against the other side of the fabric, with a row of small lights along it and one sleepy eye */
function beast() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 768; let g = c.getContext('2d')!;
  const body = () => { g.beginPath(); g.moveTo(1960, 400); g.bezierCurveTo(1930, 190, 1560, 110, 1160, 150); g.bezierCurveTo(820, 185, 520, 300, 250, 330); g.bezierCurveTo(190, 250, 110, 150, 30, 120); g.bezierCurveTo(70, 230, 100, 300, 130, 372); g.bezierCurveTo(100, 440, 60, 520, 20, 610); g.bezierCurveTo(120, 580, 210, 500, 270, 420); g.bezierCurveTo(560, 500, 800, 640, 1230, 640); g.bezierCurveTo(1640, 640, 1950, 560, 1960, 400); g.fill(); };
  // drawn small and blown up: that is what makes its edges soft (iPhones have no canvas blur)
  const tiny = document.createElement('canvas'); tiny.width = 128; tiny.height = 48; const big = g; g = tiny.getContext('2d')!; g.scale(1 / 16, 1 / 16);
  g.fillStyle = 'rgba(10,8,18,.92)'; body(); g.beginPath(); g.moveTo(1330, 560); g.bezierCurveTo(1260, 660, 1130, 740, 1010, 752); g.bezierCurveTo(1040, 660, 1060, 600, 1130, 540); g.fill();
  g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 9; i++) { const x = 800 + i * 125, y = 235 - Math.sin(i / 8 * Math.PI) * 45, l = g.createRadialGradient(x, y, 0, x, y, 170); l.addColorStop(0, 'rgba(128,120,160,.22)'); l.addColorStop(1, 'rgba(128,120,160,0)'); g.fillStyle = l; g.fillRect(x - 170, y - 170, 340, 340); }   // the fabric catching light along its back
  g = big; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(tiny, 0, 0, 2048, 768);
  for (let i = 0; i < 17; i++) { const x = 480 + i * 74, y = 470 + Math.sin(i * 0.36) * 46 + 20, r = 9 + (i % 3) * 3, l = g.createRadialGradient(x, y, 0, x, y, r * 2.6); l.addColorStop(0, 'rgba(255,222,160,.95)'); l.addColorStop(0.35, 'rgba(255,200,120,.45)'); l.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = l; g.fillRect(x - 40, y - 40, 80, 80); }
  g.strokeStyle = 'rgba(255,226,170,.85)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(1770, 352, 34, 0.25, Math.PI - 0.25); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(40, 15, 40, 1), rest = (geo.attributes.position.array as Float32Array).slice();
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, fog: false }), m = new THREE.Mesh(geo, mat); m.position.z = -30; m.renderOrder = -7; m.frustumCulled = false;
  return { m, swim(time: number, long: number, side: number, v: View) {
    const u = time / long, a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) { const x = rest[i * 3], back = (20 - x) / 40; a.setY(i, rest[i * 3 + 1] + Math.sin(time * 1.1 - back * 3) * back * back * 2.2); } a.needsUpdate = true;
    m.scale.x = side; m.position.x = side * THREE.MathUtils.lerp(-1, 1, u) * (20 + v.halfW * 2.3); m.position.y = v.camY + 2.5 + Math.sin(time * 0.5) * 0.8; mat.opacity = 0.95 * Math.min(1, u * 8, (1 - u) * 8);
  } };
}

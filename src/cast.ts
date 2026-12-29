// The Up to No Good cast (Keira, Mila, George) as rigged GLBs from the 3D art studio.
// Same interface the game drives for Bob and the code-built stand-ins.
//
// Model contract (from the studio): feet at origin, facing +Z, metres; top node carries
// extras.height_m (true height); bone Root = squash; Flame_* bones scale the jet cones
// (rest 1, ~0.001 off); Eye_L / Eye_R blink by scale-y; clips idle crouch jump boost fall
// land wave flip cheer, plus splits + cartwheel (Mila) and nap (George).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { unpackModel } from './unpack';
import type { Pose } from './bob';

// One shared scale for the whole cast, so Mila stays shorter than Keira and George
// stays pug-sized: Keira (1.314 m) becomes 1.6 game units, like the stand-ins.
export const CAST_SCALE = 1.6 / 1.314;
const ONCE = ['crouch', 'jump', 'land', 'flip', 'cartwheel', 'wave'];
const loader = new GLTFLoader();

export class CastHero {
  root = new THREE.Group();
  nodes: Record<string, THREE.Object3D> = {};
  mixer!: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction> = {};
  flames: THREE.Object3D[] = [];
  eyes: THREE.Object3D[] = [];
  flameLight = new THREE.PointLight(0xff9a3c, 0, 4, 2);
  name = '';
  height = 1;
  pose: Pose = 'idle';
  private clip = 'idle';     // the clip actually playing (idle may become splits or nap)

  squash = 0; squashV = 0;
  thrust = 0; lean = 0; spin = 0; twirl = 0; idle = true; showRockets = true; time = Math.random() * 5;
  cartwheel = 0;     // set to 1 by the game: plays the cartwheel clip once
  cartDir = 1;       // +1 wheels to the right (as animated), -1 mirrors it to wheel left
  model?: THREE.Object3D;
  private baseY = 0; private punched = false;   // where the model sits when nothing is moving it (Keira stands a little taller)
  splits = false;    // Mila on the title cloud
  napping = false;   // George on the title cloud
  // Air pose, layered over the clips while bouncing: the game feeds vertical speed and the
  // body answers like a real jump (reach up on take-off, tuck at the top, reach down and
  // float the arms on the way down, fold into the cushion on landing).
  airVy: number | null = null;
  private airW = 0; private landT = 9; private a = { arm: 1.2, armX: 0, elbow: 0, thigh: 0, knee: 0, splay: 0, spine: 0, head: 0 };
  private q = new THREE.Quaternion(); private e = new THREE.Euler();
  private hipY0: number | null = null; private hipWrote = NaN;
  landed() { this.landT = 0; }
  soft = false;                    // gentle bouncing on the title couch: small, loose versions of the air poses
  crouchOv: number | null = null;  // set by the title bounce: how deep in the cushion she is (0..1), instead of the landing timer
  /** 0..1: how folded into the cushion she is right now */
  get crouch() { return this.landT < 0.055 ? this.landT / 0.055 : Math.exp(-(this.landT - 0.055) * 10); }

  static async load(url: string): Promise<CastHero> {
    const bin = atob(url.slice(url.indexOf(',') + 1));
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    const gltf = await loader.parseAsync(buf.buffer, './');
    unpackModel(gltf.scene);
    const h = new CastHero();
    h.setup(gltf.scene, gltf.animations);
    return h;
  }

  private setup(scene: THREE.Object3D, anims: THREE.AnimationClip[]) {
    scene.traverse((o) => {
      if (o.name) this.nodes[o.name] = o;
      if (/^Flame_/.test(o.name) && (o as any).isBone) this.flames.push(o);
      if (/^Eye_[LR]$/.test(o.name)) this.eyes.push(o);
      if (o.userData?.height_m) { this.height = Number(o.userData.height_m); this.name = o.name; }
      if ((o as THREE.Mesh).isMesh) o.frustumCulled = false;
    });
    scene.scale.setScalar(CAST_SCALE); this.model = scene;
    this.root.add(scene);
    this.flameLight.position.set(0, 0.1, 0);
    this.root.add(this.flameLight);
    this.mixer = new THREE.AnimationMixer(scene);
    for (const c of anims) {
      const a = this.mixer.clipAction(c);
      if (ONCE.includes(c.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      this.actions[c.name] = a;
    }
    this.actions.idle?.play();
  }

  setPalette(_id: string) { /* the cast keeps their own outfits */ }

  // Mila's sunglasses, fixed to her head bone so they follow every animation.
  // (Until the art studio bakes them into her model.)
  addSunglasses() {
    const head = this.nodes.Head;
    if (!head || head.getObjectByName('shades')) return;
    const g = new THREE.Group(); g.name = 'shades';
    const W = 0.058, H = 0.042, r = 0.014;
    const shape = (w: number, h: number, rr: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2 + rr, -h / 2); sh.lineTo(w / 2 - rr, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr);
      sh.lineTo(w / 2, h / 2 - rr * 0.4); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2);
      sh.lineTo(-w / 2 + rr, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr * 0.4);
      sh.lineTo(-w / 2, -h / 2 + rr); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2);
      return sh;
    };
    const frameM = new THREE.MeshPhysicalMaterial({ color: 0xff5f9e, roughness: 0.35, clearcoat: 1 });
    const lensM = new THREE.MeshPhysicalMaterial({ color: 0x1a1030, roughness: 0.05, metalness: 0.2, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6, sheen: 0.5, sheenColor: new THREE.Color(0xb48cff) });
    const frameG = new THREE.ExtrudeGeometry(shape(W + 0.012, H + 0.012, r + 0.004), { depth: 0.006, bevelEnabled: false });
    const lensG = new THREE.ExtrudeGeometry(shape(W, H, r), { depth: 0.004, bevelEnabled: false });
    for (const sx of [-1, 1]) {
      const f = new THREE.Mesh(frameG, frameM); f.position.set(sx * 0.036, 0.052, 0.108); f.scale.x = sx;
      const l = new THREE.Mesh(lensG, lensM); l.position.set(sx * 0.036, 0.052, 0.112); l.scale.x = sx;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.007, 0.1), frameM); arm.position.set(sx * 0.071, 0.058, 0.062); arm.rotation.y = sx * 0.12;
      g.add(f, l, arm);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.005), frameM); bridge.position.set(0, 0.064, 0.112);
    g.add(bridge);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.frustumCulled = false; });
    head.add(g);
  }

  /** Their builds, set on the bones every frame: Keira thin with long legs, Mila a compact gymnast. */
  private build() {
    const n = this.nodes, set = (b: string, x: number, y: number, z: number) => { n[b]?.scale.set(x, y, z); };
    if (this.name === 'Keira') {
      for (const sd of ['L', 'R']) { set('UpperLeg_' + sd, 0.88, 1.12, 0.88); set('Foot_' + sd, 1 / 0.88, 1 / 1.12, 1 / 0.88); set('UpperArm_' + sd, 0.9, 1.05, 0.9); set('Hand_' + sd, 1 / 0.9, 1 / 1.05, 1 / 0.9); }
      set('Spine', 0.93, 1, 0.93); set('Neck', 1 / 0.93, 1, 1 / 0.93);
      this.baseY = 0.57 * 0.12 * CAST_SCALE;
      if (this.model && !this.punched) this.model.position.y = this.baseY;
    } else if (this.name === 'Mila') {
      for (const sd of ['L', 'R']) { set('UpperLeg_' + sd, 1.1, 1, 1.1); set('Foot_' + sd, 1 / 1.1, 1, 1 / 1.1); }
      set('Chest', 1.08, 1, 1.05); set('Neck', 1 / 1.08, 1, 1 / 1.05);
    }
  }

  private bend(name: string, x: number, y: number, z: number, w: number) {
    const b = this.nodes[name]; if (!b) return;
    b.quaternion.slerp(this.q.setFromEuler(this.e.set(x, y, z)), w);
  }

  private airLayer(dt: number) {
    this.landT += dt;
    const on = this.airVy !== null && (this.pose === 'jump' || this.pose === 'fall' || this.pose === 'land') && this.clip !== 'cartwheel';
    this.airW += ((on ? 1 : 0) - this.airW) * Math.min(1, dt * 12);
    const hips = this.nodes.Hips;
    if (hips) {
      if (this.hipY0 === null) this.hipY0 = hips.position.y;
      if (hips.position.y === this.hipWrote) hips.position.y = this.hipY0;   // no clip moved it: undo last frame's drop
      this.hipWrote = NaN;
    }
    if (this.airW < 0.01 || this.airVy === null) return;
    const u = THREE.MathUtils.clamp(this.airVy / 15.5, -1.3, 1.4);
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const r = ss((u - 0.15) / 0.55), f = ss((-u - 0.15) / 0.6), top = ss(1 - Math.abs(u) / 0.6);
    const c = this.crouchOv ?? this.crouch;
    // The camera looks straight at her, so the pose has to read as a silhouette:
    // going up = one long line, arms overhead; top = knees tucked up and out, arms wide;
    // coming down = arms floating up in a V, legs reaching; landing = folded, arms down.
    // Keira is exact: a pencil going up, a small neat tuck with level arms, feet together.
    // Mila is a gymnast: a snappy high tuck at the top, arms flung up, loose and springy coming down.
    const neat = this.name === 'Keira';
    const flap = neat ? 0 : Math.sin(this.time * 13) * 0.12 * f;
    const T = neat ? {
      arm: (2.95 * r + 2.55 * top + 0.7 * f) * (1 - c) + 0.3 * c,
      armX: 0.3 * c,
      elbow: 0.05 * top + 0.3 * c,
      thigh: (0.95 * top + 0.08 * f) * (1 - c) + 1.1 * c,
      knee: (1.7 * top + 0.12 * f) * (1 - c) + 1.95 * c,
      splay: 0.04 * top + 0.12 * c,
      spine: 0.08 * top + 0.3 * c,
      head: -0.22 * r + 0.2 * f - 0.1 * c,
    } : {
      arm: (2.6 * r + 2.25 * top + (2.3 + flap) * f) * (1 - c) + 0.5 * c,
      armX: (-0.25 * top - 0.15 * f) * (1 - c) + 0.55 * c,
      elbow: 0.2 * r + 0.25 * top + 0.4 * f + 0.45 * c,
      thigh: (1.15 * top + 0.3 * f) * (1 - c) + 1.3 * c,
      knee: (1.9 * top + 0.45 * f) * (1 - c) + 2.2 * c,
      splay: (0.16 * top + 0.12 * f) * (1 - c) + 0.3 * c,   // a tight gymnast's tuck at the top (no more splits)
      spine: 0.15 * top + 0.45 * c,
      head: -0.35 * r + 0.3 * f - 0.18 * c,
    };
    if (this.soft) {
      // just bouncing on the sofa: arms swing up as she rises and float down after her, knees
      // soft in the air and giving into the cushion, head following the bounce
      // (arm 0 = hanging straight down, 1.57 = level)
      const k = neat ? 1 : 1.35, sway = Math.sin(this.time * (neat ? 1.3 : 2.1)) * (neat ? 0.03 : 0.07);
      T.arm = 0.22 + ((0.2 * r + 0.55 * top + 0.3 * f) * k) * (1 - c) + 0.12 * c + sway;
      T.armX = (0.25 * r - 0.3 * f) * (1 - c) + 0.35 * c;        // arms swing forward going up, drift back coming down
      T.elbow = 0.35 + 0.25 * top + 0.35 * c;
      T.thigh = k * (0.4 * top + 0.12 * f) * (1 - c) + 0.85 * c;
      T.knee = k * (0.8 * top + 0.22 * f) * (1 - c) + 1.5 * c;
      T.splay = 0.05 + (neat ? 0 : 0.06 * top) + 0.24 * c;   // knees out as she sinks in, so the bend reads from the front
      T.spine = 0.03 * top + 0.14 * c;
      T.head = -0.12 * r + 0.1 * f + 0.06 * c;
    }
    const A = this.a, fast = Math.min(1, dt * (this.soft ? 14 : c > 0.3 ? 45 : 20)), slow = Math.min(1, dt * (this.soft ? 8 : c > 0.3 ? 35 : 13));   // arms trail the body
    A.thigh += (T.thigh - A.thigh) * fast; A.knee += (T.knee - A.knee) * fast; A.spine += (T.spine - A.spine) * fast; A.splay += (T.splay - A.splay) * fast;
    A.arm += (T.arm - A.arm) * slow; A.armX += (T.armX - A.armX) * slow; A.elbow += (T.elbow - A.elbow) * slow; A.head += (T.head - A.head) * slow;
    const w = this.airW;
    for (const [sd, s, tuck] of [['L', 1, 1], ['R', -1, neat ? 1 : 0.8]] as const) {
      const th = A.thigh * (c > 0.3 || this.soft ? 1 : tuck), kn = A.knee * (c > 0.3 || this.soft ? 1 : tuck);
      this.bend('UpperArm_' + sd, A.armX, 0, s * A.arm, w);
      this.bend('LowerArm_' + sd, -A.elbow * 0.5, 0, s * A.elbow * 0.8, w);
      this.bend('Hand_' + sd, 0, 0, 0, w);
      this.bend('UpperLeg_' + sd, -th, s * A.splay * 1.2, s * A.splay, w);
      this.bend('LowerLeg_' + sd, kn, 0, 0, w);
      this.bend('Foot_' + sd, 0.55 * r * (1 - c) - (kn - th) * c, 0, 0, w);
    }
    this.bend('Spine', A.spine, 0, 0, w); this.bend('Chest', A.spine * 0.5, 0, 0, w);
    this.bend('Neck', 0, 0, 0, w); this.bend('Head', A.head, 0, 0, w);
    // folded on the cushion: drop the hips so the feet stay planted
    if (hips && c > 0.01) { hips.position.y -= w * c * (0.29 * (1 - Math.cos(A.thigh)) + 0.28 * (1 - Math.cos(A.knee - A.thigh))); this.hipWrote = hips.position.y; }
  }

  // ---- the spin kick: one leg whips out level while the whole body turns on the spot ----
  kickT = 9; kickDur = 0.42; kickDir = 1; kickTurns = 1; private kickYaw = 0;
  spinKick(dir: number, turns = 1, dur = 0.42) { this.kickT = 0; this.kickDir = dir < 0 ? -1 : 1; this.kickTurns = turns; this.kickDur = dur; }
  private kickLayer(dt: number) {
    this.kickT += dt;
    const u = this.kickT / this.kickDur;
    if (u > 1.3) { this.kickYaw = 0; return; }
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const w = ss(u / 0.07) * (1 - ss((u - 0.85) / 0.45));   // the pose is on in a couple of frames
    const e = 1 - Math.pow(1 - cl(u, 0, 1), 2.2);   // the turn starts fast and eases out
    this.kickYaw = this.kickDir * this.kickTurns * Math.PI * 2 * (u >= 1 ? 0 : e);
    const snap = ss(u / 0.1);   // the leg is out almost at once, then holds through the turn
    // kicking leg (left) straight out to the side, the other knee tucked up tight
    this.bend('UpperLeg_L', -0.1, 0, 1.5 * snap, w); this.bend('LowerLeg_L', 0.05, 0, 0, w); this.bend('Foot_L', -0.5, 0, 0, w);
    this.bend('UpperLeg_R', -1.25, 0, -0.1, w); this.bend('LowerLeg_R', 2.0, 0, 0, w); this.bend('Foot_R', 0.4, 0, 0, w);
    // arms: one flung out for balance, one tucked in as a guard
    this.bend('UpperArm_L', 0.2, 0, 1.0, w); this.bend('LowerArm_L', -0.6, 0, 0.9, w);
    this.bend('UpperArm_R', 0, 0, -1.75, w); this.bend('LowerArm_R', 0, 0, -0.1, w);
    this.bend('Spine', 0.05, 0, -0.28, w); this.bend('Chest', 0, 0, -0.12, w); this.bend('Head', 0, 0, 0.2, w);
  }

  // ---- hanging on: both hands up on something that is pulling her along (a lost thing going home) ----
  hang = 0;          // the game holds this at 1 while she is being carried
  private hangW = 0;
  private hangLayer(dt: number) {
    this.hangW += (this.hang - this.hangW) * Math.min(1, dt * 14);
    const w = this.hangW; if (w < 0.01) return;
    const sw = Math.sin(this.time * 5.2) * 0.16, sw2 = Math.sin(this.time * 5.2 + 1.1) * 0.12, tr = -this.lean * 0.35;
    for (const [sd, s] of [['L', 1], ['R', -1]] as const) {
      this.bend('UpperArm_' + sd, 0.08, 0, s * 2.92, w); this.bend('LowerArm_' + sd, 0, 0, s * 0.14, w); this.bend('Hand_' + sd, 0, 0, 0, w);
      // legs trail behind and kick a little, like a kid on a rope swing
      this.bend('UpperLeg_' + sd, -0.12 + (s > 0 ? sw : sw2), 0, s * 0.05 + tr, w); this.bend('LowerLeg_' + sd, 0.35 + (s > 0 ? sw2 : sw) * 0.8, 0, 0, w); this.bend('Foot_' + sd, 0.5, 0, 0, w);
    }
    this.bend('Spine', -0.06, 0, tr * 0.4, w); this.bend('Chest', -0.05, 0, 0, w); this.bend('Head', -0.42, 0, 0, w);
  }

  // ---- Mila's power move. Playthrough round 4 (Luke: "Mila's punch becomes a sideways somersault kick"): she rolls once
  // sideways through the air, knees tucked, and comes out of it with one leg kicked straight out the way she is going.
  // (Still called flyPunch: the game calls it by that name.)
  punchT = 9; punchDur = 0.32; punchDir = 1; private punchW = 0; private punchRoll = 0;
  flyPunch(dir: number, dur = 0.32) { this.punchT = 0; this.punchDir = dir < 0 ? -1 : 1; this.punchDur = dur; }
  private punchLayer(dt: number) {
    this.punchT += dt;
    const u = this.punchT / this.punchDur;
    if (u > 1.5) { this.punchW = 0; this.punchRoll = 0; return; }
    const cl = THREE.MathUtils.clamp, ss = (x: number) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const w = this.punchW = ss(u / 0.08) * (1 - ss((u - 1.0) / 0.45));
    const r = ss(u / 0.78); this.punchRoll = r * Math.PI * 2;            // one whole turn, fast in the middle
    const tuck = Math.sin(Math.PI * cl(u / 0.72, 0, 1)), out = ss((u - 0.5) / 0.28);   // knees in for the roll, then the kick
    const lead = this.punchDir > 0 ? 'L' : 'R', back = this.punchDir > 0 ? 'R' : 'L', s = this.punchDir > 0 ? 1 : -1;
    this.bend('UpperLeg_' + lead, -1.1 * tuck * (1 - out), 0, s * 1.5 * out, w); this.bend('LowerLeg_' + lead, 1.7 * tuck * (1 - out), 0, 0, w); this.bend('Foot_' + lead, -0.5 * out, 0, 0, w);
    this.bend('UpperLeg_' + back, -1.2 * tuck - 0.5 * out, 0, -s * 0.1, w); this.bend('LowerLeg_' + back, 1.9 * tuck + 1.2 * out, 0, 0, w); this.bend('Foot_' + back, 0.4, 0, 0, w);
    this.bend('UpperArm_' + lead, 0.3 * tuck, 0, s * (0.5 + 0.6 * out), w); this.bend('LowerArm_' + lead, -0.9 * tuck, 0, s * 0.4, w);
    this.bend('UpperArm_' + back, 0.3 * tuck, 0, -s * (0.6 + 1.0 * out), w); this.bend('LowerArm_' + back, -0.9 * tuck, 0, -s * 0.2, w);
    this.bend('Spine', 0.25 * tuck, 0, -s * 0.25 * out, w); this.bend('Chest', 0.12 * tuck, 0, -s * 0.1 * out, w); this.bend('Head', 0.2 * tuck, 0, s * 0.15 * out, w);
  }

  private crossTo(name: string, fade = 0.15) {
    const next = this.actions[name];
    if (!next || this.clip === name) return;
    const prev = this.actions[this.clip];
    next.reset().setEffectiveWeight(1).play();
    if (prev && prev !== next) prev.crossFadeTo(next, fade, false);
    this.clip = name;
  }

  private idleClip() {
    if (this.splits && this.actions.splits) return 'splits';
    if (this.napping && this.actions.nap) return 'nap';
    return 'idle';
  }

  play(name: Pose, fade = 0.15) {
    if (this.pose === name && name !== 'idle') return;
    this.pose = name;
    this.crossTo(name === 'idle' ? this.idleClip() : name, fade);
  }

  busy(name: Pose) { const a = this.actions[name]; return this.pose === name && !!a && a.isRunning(); }
  kick(amount: number) { this.squashV -= amount; }

  update(dt: number) {
    this.time += dt;
    if (this.pose === 'idle') this.crossTo(this.idleClip(), 0.3);
    if (this.cartwheel > 0 && this.actions.cartwheel) { this.cartwheel = 0; this.clip = ''; this.crossTo('cartwheel', 0.08); if (this.model) this.model.scale.x = CAST_SCALE * (this.cartDir < 0 ? -1 : 1); }
    else if (this.clip === 'cartwheel' && !this.actions.cartwheel.isRunning()) { this.crossTo(this.pose === 'idle' ? this.idleClip() : this.pose, 0.15); if (this.model) this.model.scale.x = CAST_SCALE; }
    this.mixer.update(dt);
    this.airLayer(dt);
    this.kickLayer(dt);
    this.hangLayer(dt);
    this.punchLayer(dt);
    this.build();

    const k = 260, damp = 14;
    this.squashV += (-k * this.squash - damp * this.squashV) * dt;
    this.squash += this.squashV * dt;
    const sq = THREE.MathUtils.clamp(this.squash, -0.4, 0.55);
    this.nodes.Root?.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4);
    const pw = this.punchW;
    if (pw > 0.001 && this.model) {
      // the sideways roll turns about her middle, not her feet, so the model is shifted to keep her where she was
      const a = -this.punchDir * this.punchRoll + -this.lean * 0.3 * (1 - pw), b = this.twirl * (1 - pw);
      this.root.rotation.order = 'ZYX'; this.root.rotation.set(0, b, a);
      const hc = 0.5 * this.height * CAST_SCALE, sa = Math.sin(a), ca = Math.cos(a);
      this.model.position.x = hc * sa; this.model.position.y = this.baseY + hc * (ca - 1); this.model.position.z = 0;
      this.punched = true;
    } else {
      if (this.punched && this.model) { this.model.position.x = 0; this.model.position.z = 0; this.model.position.y = this.baseY; this.punched = false; }
      this.root.rotation.order = 'XYZ';
      this.root.rotation.set(this.spin, this.twirl + this.kickYaw, -this.lean * 0.3);
    }

    // blink every few seconds (George, napping, keeps them shut)
    if (this.clip !== 'nap') { const shut = (this.time % 3.9) < 0.12; for (const e of this.eyes) e.scale.y = shut ? 0.1 : 1; }

    const on = this.showRockets && this.thrust > 0.03;
    const f = THREE.MathUtils.clamp(this.thrust, 0, 1.3);
    for (const fl of this.flames) {
      const s = on ? Math.max(0.001, f * 1.4 * (0.8 + Math.random() * 0.45)) : 0.001;
      fl.scale.set(on ? 0.7 + f * 0.4 : 0.001, s, on ? 0.7 + f * 0.4 : 0.001);
    }
    this.flameLight.intensity = on ? f * 5 : 0;
    this.thrust = Math.max(0, this.thrust - dt * 2.2);
  }
}

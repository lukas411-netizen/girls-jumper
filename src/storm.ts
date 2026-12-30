// The thunderstorm (Luke, 2026-12-29: "maybe dark clouds, whatever you figure"; he did not like the lightning in Dad's
// version, so all of this is drawn fresh). Heavy clouds roll in under the tape, soft as pulled stuffing. Before a strike the
// cloud above the spot lights up from inside and a pale shaft shows where; then one long forked bolt comes down it.
import * as THREE from 'three';

const WARN = 1.4, HALF = 0.62, LIFE = 0.55;   // seconds of warning, how far either side it reaches, how long it hangs in the air

function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
function tex(c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
/** a bank of cloud: one soft dark mass, with big billows on it that catch a little light along the top and sink into shadow below */
function cloudArt() {
  const [c, g] = canvas(512, 256);
  const blob = (x: number, y: number, r: number, rgb: string, a: number, hard = 0.25) => {
    const s = g.createRadialGradient(x, y, r * hard, x, y, r); s.addColorStop(0, `rgba(${rgb},${a})`); s.addColorStop(0.6, `rgba(${rgb},${a * 0.55})`); s.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  const N = 8, bill = Array.from({ length: N }, (_, i) => { const u = (i + 0.5) / N, arch = Math.sin(u * Math.PI) ** 0.7; return { x: 62 + u * 388 + (Math.random() - 0.5) * 24, y: 150 - arch * 42 + (Math.random() - 0.5) * 22, r: (40 + Math.random() * 24) * (0.55 + 0.5 * arch) }; });
  for (const b of bill) { blob(b.x, b.y + 22, b.r * 1.35, '38,42,56', 1, 0.45); blob(b.x + 14, b.y + 34, b.r * 1.2, '30,33,46', 1, 0.4); }
  for (const b of [...bill].sort((a, z) => a.y - z.y)) {
    blob(b.x, b.y, b.r, '66,72,92', 0.95, 0.5);
    for (let k = 0; k < 4; k++) { const a = -Math.PI * (0.15 + 0.7 * (k + Math.random()) / 4); blob(b.x + Math.cos(a) * b.r * 0.55, b.y + Math.sin(a) * b.r * 0.5, b.r * (0.42 + Math.random() * 0.2), '118,126,150', 0.5, 0.1); }
    blob(b.x + 4, b.y + b.r * 0.62, b.r * 0.95, '30,33,47', 0.8, 0.1);
  }
  return tex(c);
}
/** a forked bolt, top to bottom, ending in the middle */
function boltArt() {
  const W = 256, H = 1024, [c, g] = canvas(W, H); g.lineCap = g.lineJoin = 'round';
  type P = [number, number];
  const jag = (a: P, b: P, sway: number): P[] => {
    let l: P[] = [a, b];
    for (let k = sway; k > 1.5; k *= 0.54) l = l.flatMap((p, i) => { const q = l[i + 1]; if (!q) return [p]; const t = 0.4 + Math.random() * 0.2; return [p, [p[0] + (q[0] - p[0]) * t + (Math.random() * 2 - 1) * k, p[1] + (q[1] - p[1]) * t] as P]; });
    return l;
  };
  const draw = (l: P[], w0: number, w1: number) => {
    for (const [mul, blur, style] of [[2.6, 26, 'rgba(126,120,255,.5)'], [1.5, 12, 'rgba(178,190,255,.75)'], [0.8, 3, '#ffffff']] as const) {
      g.shadowColor = 'rgba(150,150,255,.9)'; g.shadowBlur = blur; g.strokeStyle = style;
      for (let i = 0; i < l.length - 1; i++) { g.lineWidth = Math.max(0.6, (w0 + (w1 - w0) * (i / l.length)) * mul); g.beginPath(); g.moveTo(...l[i]); g.lineTo(...l[i + 1]); g.stroke(); }
    }
  };
  const main = jag([W / 2 + (Math.random() * 2 - 1) * 30, 0], [W / 2, H], 40);
  for (let n = 0; n < 5; n++) {
    const at = main[Math.floor(main.length * (0.12 + n * 0.15 + Math.random() * 0.06))], side = n % 2 ? 1 : -1, len = 70 + Math.random() * 110;
    draw(jag(at, [Math.max(16, Math.min(W - 16, at[0] + side * len * 0.55)), at[1] + len], 16), 2.2, 0.4);
  }
  draw(main, 5.5, 3); return tex(c);
}
function softArt(shaft: boolean) {
  const [c, g] = canvas(64, 64), s = shaft ? g.createLinearGradient(0, 0, 64, 0) : g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [t, a] of shaft ? [[0, 0], [0.3, 0.7], [0.5, 1], [0.7, 0.7], [1, 0]] : [[0, 1], [0.4, 0.5], [1, 0]]) s.addColorStop(t, `rgba(255,255,255,${a})`);
  g.fillStyle = s; g.fillRect(0, 0, 64, 64); return tex(c);
}

export class Storm {
  /** 0 clear .. 1 overhead */
  k = 0;
  /** where the next one lands, and the seconds until it does (0: none on its way) */
  x = 0; warn = 0;
  private next = 0; private life = 0; private roll = 0; private t = 0; private pick = 0;
  private g = new THREE.Group();
  private clouds: { m: THREE.Mesh; lit: THREE.Mesh; u: number; dy: number; sp: number }[] = [];
  readonly bolts: THREE.Texture[]; private bolt: THREE.Mesh; private shaft: THREE.Mesh; private flash: THREE.Mesh;
  constructor(scene: THREE.Scene, private sound: { thunder(near: boolean): void; brew(): void }) {
    const plane = new THREE.PlaneGeometry(1, 1);
    const mesh = (map: THREE.Texture, color: number, add: boolean, z: number, order: number) => {
      const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
      m.position.z = z; m.renderOrder = order; this.g.add(m); return m;
    };
    this.flash = mesh(softArt(false), 0x8d95d8, true, -2.2, -9);
    const art = [cloudArt(), cloudArt(), cloudArt()];
    for (let i = 0; i < 9; i++) {
      const back = i < 4, z = back ? -1.9 : -1.4, map = art[i % 3], m = mesh(map, back ? 0xa8adbf : 0xffffff, false, z, back ? -8 : -6);
      m.scale.set(back ? 5.4 : 4.6, back ? 2.9 : 2.3, 1);
      const lit = mesh(map, 0xb4baff, true, z + 0.01, back ? -7 : -5); lit.scale.copy(m.scale);
      this.clouds.push({ m, lit, u: back ? i / 4 : (i - 4) / 5, dy: (back ? 0.7 : -0.15) - Math.random() * 0.45, sp: (back ? 0.1 : 0.22) * (i % 2 ? 1 : 0.8) });
    }
    this.shaft = mesh(softArt(true), 0xa8b0ff, true, -0.9, -4);
    this.bolts = [boltArt(), boltArt(), boltArt()]; this.bolt = mesh(this.bolts[0], 0xffffff, true, 1.2, 5);
    this.g.visible = false; scene.add(this.g);
  }
  reset() { this.k = this.warn = this.life = 0; this.next = 4.5; this.roll = 1; this.g.visible = false; }

  /** one step. strike(x): it has just come down at x */
  update(dt: number, on: boolean, s: { camY: number; halfH: number; halfW: number; /** how much of the top the tape and counters cover */ inset: number; x: number; reach: number }, strike: (x: number, half: number) => void) {
    this.k = THREE.MathUtils.clamp(this.k + (on ? dt / 3 : -dt / 2.5), 0, 1);
    if (this.k <= 0) { if (this.g.visible) this.reset(); return; }
    this.g.visible = true; this.t += dt; this.life = Math.max(0, this.life - dt);
    if (on) { this.roll -= dt; if (this.roll <= 0) { this.roll = 7 + Math.random() * 5; this.sound.thunder(false); } }
    if (!on) this.warn = 0;
    else if (this.warn > 0) {
      this.warn -= dt;
      if (this.warn <= 0) {
        this.warn = 0; this.life = LIFE; this.next = 4 + Math.random() * 3; this.pick = (this.pick + 1) % 3;
        (this.bolt.material as THREE.MeshBasicMaterial).map = this.bolts[this.pick]; this.bolt.scale.x = (Math.random() < 0.5 ? -1 : 1) * 3.2;
        this.sound.thunder(true); this.roll = 6; strike(this.x, HALF);
      }
    } else if ((this.next -= dt) <= 0) { this.warn = WARN; this.x = THREE.MathUtils.clamp(s.x + (Math.random() * 2 - 1) * 0.5, -s.reach + 0.4, s.reach - 0.4); this.sound.brew(); }
    // ---- drawing
    const top = s.camY + s.halfH - s.inset, W = s.halfW + 2.6, u = this.warn > 0 ? 1 - this.warn / WARN : 0, after = this.life / LIFE, op = (m: THREE.Mesh, v: number) => { (m.material as THREE.MeshBasicMaterial).opacity = v; m.visible = v > 0.004; };
    const ease = this.k * this.k * (3 - 2 * this.k), glow = u * (0.65 + 0.35 * Math.sin(this.t * (9 + u * 14)));
    for (const c of this.clouds) {
      c.u = (c.u + (c.sp * dt) / W) % 1;
      const x = (c.u * 2 - 1) * W, y = top - 1.75 + c.dy + (1 - ease) * 3.4 + Math.sin(this.t * 0.5 + c.dy * 9) * 0.06;
      c.m.position.x = c.lit.position.x = x; c.m.position.y = c.lit.position.y = y; op(c.m, ease);
      const near = Math.exp(-(((x - this.x) / 2.1) ** 2));   // only the cloud over the spot lights up; all of them catch the bolt itself
      op(c.lit, ease * Math.min(1, near * glow * 0.9 + after * after * (0.35 + 0.65 * near)));
    }
    const from = top - 1.9, to = s.camY - s.halfH - 1, len = from - to;
    this.shaft.position.set(this.x, (from + to) / 2, -0.9); this.shaft.scale.set(HALF * 2.5, len, 1); op(this.shaft, u * 0.3 * (0.8 + 0.2 * Math.sin(this.t * 12)));
    this.bolt.position.set(this.x, (from + to) / 2, 1.2); this.bolt.scale.y = len; op(this.bolt, Math.min(1, after * 1.6));
    this.flash.position.set(this.x, top - 2.5, -2.2); this.flash.scale.set(20, 24, 1); op(this.flash, after * after * 0.42);   // one soft swell of light, never a strobe
  }
}

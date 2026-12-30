// Puffs of warm air (700 to 1,100 ft): somebody upstairs has the heating on. A faint glow gathers at the bottom of the screen, then a
// soft column of warm air rises past. Steer into it and it carries her up a little way. It can only ever help.
import * as THREE from 'three';

const HALF = 1.15, LEAD = 0.8, RISE = 0.45, STAY = 1.15, MOTES = 34;
export class WarmAir {
  /** she is in it: how hard it lifts, 0 to 1 */
  lift = 0;
  /** it has just let go of her */
  letGo = false;
  x = 0; t = -1;
  private next = 1;
  private col: THREE.Mesh; private u; private motes: THREE.InstancedMesh; private o = new THREE.Object3D();
  private m = Array.from({ length: MOTES }, () => ({ u: Math.random() * 2 - 1, v: Math.random(), r: 0.03 + Math.random() * 0.05, sp: 9 + Math.random() * 7, w: Math.random() * 6 }));
  constructor(scene: THREE.Scene, private sound: { warm(): void }) {
    this.u = { uT: { value: 0 }, uLo: { value: 0 }, uHi: { value: 0 }, uA: { value: 0 } };
    this.col = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 vUv; uniform float uT; uniform float uLo; uniform float uHi; uniform float uA;
        void main() {
          float y = vUv.y * 7.0 - uT * 5.0;
          float x = vUv.x + 0.035 * sin(y * 1.3) + 0.02 * sin(y * 2.9 + 1.0);      // the column wavers like air over a radiator
          float side = pow(max(0.0, 1.0 - abs(x - 0.5) * 2.0), 1.3);
          float streak = 0.62 + 0.38 * sin(x * 34.0 + sin(y * 0.8) * 1.6) * sin(y * 1.1 + x * 5.0);
          float ends = smoothstep(uLo, uLo + 0.16, vUv.y) * (1.0 - smoothstep(uHi - 0.16, uHi, vUv.y));
          gl_FragColor = vec4(vec3(1.0, 0.66, 0.34) * side * streak * ends * uA, 1.0);
        }` }));
    this.col.frustumCulled = false; this.col.visible = false; this.col.position.z = -0.75;
    this.motes = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8), new THREE.MeshBasicMaterial({ color: 0xffdca6, transparent: true, opacity: 0.8, depthWrite: false, fog: false }), MOTES);
    this.motes.frustumCulled = false; this.motes.visible = false;
    scene.add(this.col, this.motes);
  }
  reset() { this.t = -1; this.next = 1; this.lift = 0; this.letGo = false; this.col.visible = this.motes.visible = false; }

  update(dt: number, on: boolean, s: { camY: number; halfH: number; x: number; y?: number; reach: number; held: boolean }) {
    const was = this.lift; this.lift = 0; this.letGo = false;
    if (this.t < 0) {
      if (!on) { this.next = 1; return; }
      if ((this.next -= dt) > 0) return;
      const lim = Math.max(0, s.reach - 0.9), side = Math.random() < 0.5 ? -1 : 1, far = 0.7 + Math.random() * 1.3;
      this.x = [s.x + side * far, s.x - side * far].find((v) => Math.abs(v) <= lim) ?? THREE.MathUtils.clamp(s.x, -lim, lim);   // an easy lean away
      this.t = 0; this.sound.warm();
    }
    this.t += dt;
    const H = s.halfH + 1.5, lo = s.camY - H, run = this.t - LEAD, hi = THREE.MathUtils.clamp(run / RISE, 0, 1), tail = THREE.MathUtils.clamp((run - STAY) / RISE, 0, 1);
    if (tail >= 1) { this.t = -1; this.next = 2.2 + Math.random() * 1.6; this.col.visible = this.motes.visible = false; this.letGo = was > 0; return; }
    const y = s.y ?? -1e9, inside = run > 0 && !s.held && Math.abs(s.x - this.x) < HALF && y < lo + hi * 2 * H && y > lo + tail * 2 * H;
    this.lift = inside ? 1 : 0; this.letGo = was > 0 && tail > 0 && !inside;
    // ---- drawing
    const gather = Math.min(1, this.t / LEAD);
    this.u.uT.value += dt; this.u.uLo.value = run < 0 ? -0.2 : tail * 1.2 - 0.18; this.u.uHi.value = run < 0 ? 0.1 + 0.16 * gather : 0.26 + hi * 0.95; this.u.uA.value = run < 0 ? 0.5 * gather : 0.62;
    this.col.visible = true; this.col.position.x = this.x; this.col.position.y = s.camY; this.col.scale.set(HALF * 2.9, H * 2, 1);
    this.motes.visible = true;
    this.m.forEach((p, i) => {
      p.v += (p.sp * (run < 0 ? 0.25 : 1) * dt) / (2 * H); if (p.v > 1) p.v -= 1;
      const at = run < 0 ? p.v * 0.16 : p.v, shown = at < this.u.uHi.value && at > tail; p.w += dt * 3;
      this.o.position.set(this.x + p.u * HALF * 0.85 + Math.sin(p.w) * 0.12, lo + at * 2 * H, 0.6); this.o.scale.setScalar(shown ? p.r * gather : 0); this.o.updateMatrix(); this.motes.setMatrixAt(i, this.o.matrix);
    });
    this.motes.instanceMatrix.needsUpdate = true;
  }
}

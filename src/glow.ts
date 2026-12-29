// Things that glow in the dark stretch (3,500 to 4,700 ft). One soft halo each, drawn over the gloom; in the light it is not there at all.
import * as THREE from 'three';
let art: THREE.Texture | undefined;
export function softDisc() {
  if (art) return art;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.5)'); r.addColorStop(0.6, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); art = new THREE.CanvasTexture(c); return art;
}
export const haloMat = (color: number) => new THREE.MeshBasicMaterial({ map: softDisc(), color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending });
const lure = haloMat(0xffc46a), ghost = haloMat(0x7fd8ff), DISC = new THREE.PlaneGeometry(1, 1);
/** how dark it is, 0 to 1: the darker, the more they glow */
export function setGlow(k: number) { lure.opacity = k * 0.85; ghost.opacity = k * 0.6; lure.visible = ghost.visible = k > 0.01; }
export function halo(kind: 'lure' | 'ghost') { const m = new THREE.Mesh(DISC, kind === 'lure' ? lure : ghost); m.scale.setScalar(kind === 'lure' ? 4.2 : 3); m.position.z = 0.3; m.renderOrder = 21; return m; }

// What becomes of a plane that is shot down (docs/iron-tide-combat.md, section 9): a wing or the tail breaks off, and the
// rest comes down, turning and burning, until it meets the ground and lies there. Physics on THREE vectors, for Node tests.
import * as THREE from 'three';
import { G } from './ballistics';

export type Piece = 'left' | 'right' | 'tail';
export class Fall {
  w = new THREE.Vector3(); t = 0; down = false; private want: THREE.Vector3;
  /** `lost` is what broke off; a `bit` is the broken piece itself: light, so it flutters */
  constructor(public pos: THREE.Vector3, public vel: THREE.Vector3, public q: THREE.Quaternion, public lost: Piece, public bit = false, k = 0.5) {
    const s = lost === 'left' ? -1 : 1; this.want = bit ? new THREE.Vector3(3 + k * 4, 2 * s, 5 * s) : lost === 'tail' ? new THREE.Vector3(2.4 + k, 0.5, 0.8 * (k < 0.5 ? -1 : 1)) : new THREE.Vector3(0.35, 0.3 * s, (3.4 + k * 2) * s);
  }
  /** true on the step it meets the ground */
  step(dt: number, ground: number) {
    if (this.down) return false; this.t += dt; const V = Math.max(1, this.vel.length()), vd = this.vel.clone().divideScalar(V);
    this.w.lerp(this.want, 1 - Math.exp(-dt / 0.5)); const f = new THREE.Vector3(0, 0, 1).applyQuaternion(this.q), up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.q);
    this.vel.addScaledVector(vd, -(this.bit ? 0.02 : 0.0022) * V * V * dt); this.vel.y -= G * dt; if (!this.bit) this.vel.addScaledVector(up, Math.min(6, 0.0009 * V * V) * dt); // the wing it has left still pulls, so it comes down in a corkscrew
    const a = this.w.length(); this.q.multiply(new THREE.Quaternion().setFromAxisAngle(this.w.clone().divideScalar(a || 1), a * dt));
    if (!this.bit && this.lost !== 'tail') { const n = f.clone().cross(vd), s = n.length(); if (s > 1e-3) this.q.premultiply(new THREE.Quaternion().setFromAxisAngle(n.divideScalar(s), Math.min(s, 1) * 1.4 * dt)); } // nose down, after its fall
    this.q.normalize(); this.pos.addScaledVector(this.vel, dt); if (this.pos.y > ground + (this.bit ? 0.2 : 0.7)) return false;
    this.pos.y = ground + (this.bit ? 0.2 : 0.7); this.down = true; return true;
  }
}

const OFF: Record<Piece, (x: number, z: number) => boolean> = { left: (x) => x > 1.1, right: (x) => x < -1.1, tail: (_x, z) => z < -1.9 };
/** break a piece off a model: every triangle past the break goes to the piece. (+x is the pilot's left.) */
export function snap(model: THREE.Object3D, piece: Piece): THREE.Group {
  const out = new THREE.Group(), gone = OFF[piece], M = new THREE.Matrix4(), p = new THREE.Vector3(); model.updateMatrixWorld(true); const inv = model.matrixWorld.clone().invert(), all: THREE.Mesh[] = [];
  model.traverse((o) => { if ((o as THREE.Mesh).isMesh) all.push(o as THREE.Mesh); });
  for (const m of all) {
    M.multiplyMatrices(inv, m.matrixWorld); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = g.getAttribute('position'), keep: number[] = [], off: number[] = [];
    for (let i = 0; i < P.count; i += 3) { p.set(0, 0, 0); for (let k = 0; k < 3; k++) { p.x += P.getX(i + k) / 3; p.y += P.getY(i + k) / 3; p.z += P.getZ(i + k) / 3; } p.applyMatrix4(M); (gone(p.x, p.z) ? off : keep).push(i, i + 1, i + 2); }
    if (!off.length) continue;
    const take = (L: number[]) => { const n = new THREE.BufferGeometry(); for (const name of Object.keys(g.attributes)) { const A = g.getAttribute(name), s = A.itemSize, a = new Float32Array(L.length * s); L.forEach((v, i) => { for (let c = 0; c < s; c++) a[i * s + c] = A.getComponent(v, c); }); n.setAttribute(name, new THREE.BufferAttribute(a, s)); } return n; };
    const bit = new THREE.Mesh(take(off).applyMatrix4(M), m.material); bit.castShadow = true; out.add(bit); m.geometry = take(keep); m.visible = keep.length > 0;
  }
  // turn about its own middle, not the plane's
  const c = new THREE.Box3().setFromObject(out).getCenter(new THREE.Vector3()); for (const o of out.children) (o as THREE.Mesh).geometry.translate(-c.x, -c.y, -c.z); out.userData.at = c; return out;
}
/** burnt black */
export function char(model: THREE.Object3D, mat: THREE.Material) { model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { if ((m.material as THREE.Material).transparent) m.visible = false; else m.material = mat; } }); }

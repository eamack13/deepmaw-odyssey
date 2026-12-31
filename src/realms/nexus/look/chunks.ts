// What people are made of, in pieces. One pool for each sort of piece, so that a hundred and fifty of them cost ten things to draw. They
// fly, bounce once, leave a mark wherever they land, and some of them hit a wall and take their time coming down it.
import * as THREE from 'three';
import { GROUND } from '../places';
import { Kit, mat4 } from './build';
import { painted, Q, WATER } from './draw';
import type { Floor, Gore } from './gore';
import { C, RAINBOW } from './palette';

export const SORTS = { meat: 170, bone: 40, rib: 60, shard: 40, brain: 60, eye: 12, tooth: 70, gut: 60, rag: 50, heart: 4, jaw: 6 } as const;
export type Sort = keyof typeof SORTS;
/** life size, and then a bit, so that you can tell what it was */ const BIG = 1.45, LIFE = 80, H = { gold: (c: number) => Q('gold', c), skin: (c: number) => Q('skin', c) };
/** a ball that has been through something */
const lump = (r: number, seed: number, s: [number, number, number] = [1, 1, 1], fine = 1) => { const g = new THREE.SphereGeometry(1, 8 + fine * 3, 6 + fine * 2), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = r * (0.55 + 0.45 * Math.abs(Math.sin(x * 3.1 + y * 2.3 + seed) * Math.cos(z * 2.7 + seed * 1.7)) + 0.38 * Math.abs(Math.sin(x * 7.3 - z * 5.9 + seed * 3) * Math.cos(y * 8.1 + seed))); p.setXYZ(i, x * w * s[0], y * w * s[1], z * w * s[2]); } g.computeVertexNormals(); return g; };
const curve = (p: [number, number, number][], r: number, n = 8, m = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), n, r, m);
function make(s: Sort, rainbow: boolean): THREE.BufferGeometry {
  const K = new Kit(), red = H.gold(rainbow ? C.plain : C.blood), dark = H.gold(rainbow ? C.plain : C.bloodDark), meat = H.skin(rainbow ? C.plain : C.meat), bone = H.gold(rainbow ? C.plain : C.bone), fat = Q('paint', rainbow ? C.plain : C.fat), gut = H.gold(rainbow ? C.plain : C.gut), brain = H.gold(rainbow ? C.plain : C.brain), skin = H.skin(rainbow ? C.plain : C.skin);
  if (s === 'meat') K.put(lump(1, 1, [1.5, 0.75, 1], 2), meat).put(lump(0.5, 4, [1.6, 0.6, 1]), dark, mat4(0.6, 0.2, 0.25)).put(lump(0.4, 9, [0.8, 0.7, 1.5]), red, mat4(-0.1, 0.35, -0.45)).put(new THREE.ConeGeometry(0.16, 0.9, 5), H.skin(rainbow ? C.plain : C.blood), mat4(1.2, -0.1, -0.2, 0.2, 0, -1.7)).put(lump(0.42, 7, [1.4, 0.5, 1], 0), fat, mat4(-0.5, 0.42, 0.1)).put(new THREE.ConeGeometry(0.22, 1.1, 5), dark, mat4(-0.9, -0.2, 0.3, 0.4, 0, 1.3));
  else if (s === 'bone') { K.put(new THREE.CylinderGeometry(0.2, 0.24, 2.6, 7), bone); for (const [x, y] of [[-0.2, -1.35], [0.2, -1.35]]) K.put(new THREE.SphereGeometry(0.3, 7, 5), bone, mat4(x, y, 0)); K.put(new THREE.ConeGeometry(0.22, 0.7, 5), bone, mat4(0.03, 1.5, 0, 0, 0, -0.15)).put(lump(0.42, 3, [1, 1.5, 1]), meat, mat4(0, 0.5, 0.05)).put(lump(0.34, 5, [1, 1.2, 1], 0), red, mat4(0.05, -0.8, 0)); }
  else if (s === 'rib') K.put(curve([[-1.3, 0, 0], [-0.9, 0.75, 0], [0, 1.15, 0.1], [0.95, 0.8, 0.2], [1.35, 0.1, 0.25]], 0.13, 10, 5), bone).put(lump(0.36, 2, [1.6, 0.8, 0.8], 0), meat, mat4(-0.75, 0.8, 0)).put(lump(0.28, 6, [1.5, 1, 1], 0), red, mat4(0.6, 1.0, 0.12));
  else if (s === 'shard') K.put(new THREE.SphereGeometry(1, 7, 5, 0, 1.6, 0.5, 1.0), skin, mat4(-0.6, -0.4, -0.6)).put(new THREE.SphereGeometry(0.93, 7, 5, 0, 1.6, 0.5, 1.0), bone, mat4(-0.6, -0.4, -0.6)).put(new THREE.SphereGeometry(0.87, 7, 5, 0.05, 1.5, 0.55, 0.9), red, mat4(-0.6, -0.4, -0.6));
  else if (s === 'brain') { K.put(lump(0.95, 2, [0.9, 0.75, 1.2], 2), brain); for (let i = 0; i < 4; i++) K.put(new THREE.TorusGeometry(0.42 + i * 0.09, 0.13, 5, 10, 4.2), brain, mat4((i - 1.5) * 0.28, 0.12, 0, 0, 1.5 + i * 0.3, i)); K.put(lump(0.4, 8, [1, 0.6, 1], 0), red, mat4(0.2, -0.55, 0.3)); }
  else if (s === 'eye') K.put(new THREE.SphereGeometry(1, 10, 8), bone).put(new THREE.SphereGeometry(0.52, 9, 6), H.gold(rainbow ? C.plain : C.green), mat4(0, 0, 0.62, 0, 0, 0, [1, 1, 0.8])).put(new THREE.SphereGeometry(0.28, 8, 6), H.gold(C.ink), mat4(0, 0, 0.88, 0, 0, 0, [1, 1, 0.6])).put(curve([[0, 0, -0.9], [0.3, -0.2, -1.7], [-0.2, 0.1, -2.6], [0.3, -0.1, -3.4]], 0.16, 8, 5), red);
  else if (s === 'tooth') K.put(new THREE.BoxGeometry(0.9, 1, 0.7), bone).put(new THREE.ConeGeometry(0.4, 1.3, 5), bone, mat4(0, -1, 0, Math.PI)).put(lump(0.4, 1, [1, 0.6, 1], 0), red, mat4(0, -0.6, 0));
  else if (s === 'gut') K.put(curve([[-1.6, 0.1, 0.4], [-0.9, 0, -0.5], [-0.1, 0.2, 0.4], [0.6, 0, -0.45], [1.2, 0.15, 0.3], [1.9, 0, 0]], 0.33, 20, 7), gut).put(lump(0.36, 3, [1, 1, 1], 0), red, mat4(-1.6, 0.1, 0.4)).put(lump(0.36, 6, [1, 1, 1], 0), dark, mat4(1.9, 0, 0));
  else if (s === 'rag') { const g = new THREE.PlaneGeometry(2, 1.5, 4, 3), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + 0.3 * Math.sin(i * 7)), p.getY(i) * (1 + 0.35 * Math.cos(i * 5)), 0.28 * Math.sin(i * 2.3)); g.computeVertexNormals(); K.put(g, Q('skin', C.plain)); }
  else if (s === 'heart') { K.put(lump(0.9, 1.4, [0.95, 1.2, 0.85], 2), red); for (const [x, z, r] of [[0.1, 0, 0.26], [-0.3, 0.1, 0.18], [0.42, -0.1, 0.16]]) K.put(new THREE.CylinderGeometry(r, r * 1.1, 0.7, 7, 1, true), meat, mat4(x, 1.05, z, 0, 0, -x)); K.put(curve([[-0.5, 0.5, 0.6], [0, 0, 0.8], [0.3, -0.6, 0.6]], 0.06, 6, 4), fat); }
  else { K.put(new THREE.TorusGeometry(0.85, 0.22, 6, 12, Math.PI), skin, mat4(0, 0, 0, Math.PI / 2)); for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; K.put(new THREE.BoxGeometry(0.17, 0.26, 0.13), bone, mat4(Math.cos(a) * 0.82, 0.26, Math.sin(a) * 0.82, 0, -a + Math.PI / 2, 0)); } for (const q of [-1, 1]) K.put(lump(0.34, q + 3, [1, 1.3, 1], 0), meat, mat4(q * 0.85, 0.1, -0.1)); K.put(lump(0.45, 5, [0.8, 0.45, 1.5]), red, mat4(0, 0.2, 0.3)); }
  return K.done();
}
interface Bit { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; r: number; t: number; on: boolean; rest: boolean; /** on a wall: how much longer */ stuck: number; c: THREE.Color; land: boolean }
export class Chunks {
  private sets = new Map<Sort, { m: THREE.InstancedMesh; b: Bit[]; at: number }>(); private mode = false; private quiet = 0; /** how many are about */ count = 0;
  /** told when something lands, not more than about twenty times a second */ heard: (p: THREE.Vector3, k: number) => void = () => undefined;
  constructor(private scene: THREE.Scene, private gore: Gore) {}
  private set(s: Sort) { let q = this.sets.get(s); if (!q) { const n = SORTS[s], m = new THREE.InstancedMesh(make(s, this.mode), painted(), n); m.name = 'bits ' + s; m.frustumCulled = false; m.count = 0; m.setColorAt(0, new THREE.Color()); this.scene.add(m); this.sets.set(s, (q = { m, at: 0, b: Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), r: 1, t: 0, on: false, rest: false, stuck: 0, c: new THREE.Color(), land: false })) })); } return q; }
  /** `n` of them, out from p in every direction at up to `v`, and off with (dx,dz) as well */
  throw(s: Sort, n: number, p: THREE.Vector3, v: number, dx: number, dz: number, r: number, c: number = C.plain, wide = 0.12) {
    if (this.mode !== this.gore.rainbow) { for (const [k, q] of this.sets) { q.m.geometry.dispose(); q.m.geometry = make(k, !this.mode); } this.mode = !this.mode; }
    const S = this.set(s); for (let i = 0; i < n; i++) { const b = S.b[(S.at = (S.at + 1) % S.b.length)], a = Math.random() * 6.283, k = 0.25 + Math.random() * 0.75, f = Math.random() * v * 0.55; b.p.set(p.x + (Math.random() - 0.5) * wide * 2, p.y + (Math.random() - 0.5) * wide * 2, p.z + (Math.random() - 0.5) * wide * 2); b.v.set(Math.cos(a) * v * k * 0.7 + dx * f, v * (0.25 + Math.random() * 0.85), Math.sin(a) * v * k * 0.7 + dz * f); b.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(26); b.q.setFromAxisAngle(b.v.clone().normalize(), a); b.r = r * (s === 'tooth' || s === 'eye' ? 1 : BIG) * (0.6 + Math.random() ** 2 * 1.1); b.t = 0; b.on = true; b.rest = b.land = false; b.stuck = 0; b.c.set(this.mode ? RAINBOW[Math.floor(Math.random() * RAINBOW.length)] : c); if (!this.mode && c !== C.plain && Math.random() < 0.4) b.c.set(C.blood); }
  }
  update(dt: number, floor: Floor, me: { x: number; y: number; z: number; moving: boolean; pace: number }) {
    this.count = 0; this.quiet -= dt; const M = new THREE.Matrix4(), S = new THREE.Vector3(), turn = new THREE.Quaternion(), ax = new THREE.Vector3(), G = this.gore, hue = () => (this.mode ? RAINBOW[Math.floor(Math.random() * RAINBOW.length)] : Math.random() < 0.5 ? C.blood : C.bloodDark);
    for (const [s, set] of this.sets) { let n = 0; for (const b of set.b) { if (!b.on) continue; b.t += dt; if (b.t > LIFE) { b.on = false; continue; }
      const spin = (k: number) => { const a = b.w.length() * k; if (a > 1e-4) b.q.premultiply(turn.setFromAxisAngle(ax.copy(b.w).normalize(), a)); };
      if (b.stuck > 0) { b.stuck -= dt; b.p.y -= dt * (0.10 + 0.12 * (Math.sin(b.t * 3) + 1)); const f = floor(b.p.x, b.p.z, b.p.y + 0.3); if (f !== null && b.p.y - b.r * 0.6 < f) { b.stuck = 0; b.rest = true; b.p.y = f + b.r * 0.5; } else if (b.stuck <= 0) b.v.set(b.v.x, 0, b.v.z); }
      else if (!b.rest) {
        b.v.y -= 11.5 * dt; const ox = b.p.x, oz = b.p.z; b.p.addScaledVector(b.v, dt); spin(dt); if (!b.land && Math.random() < dt * 34) G.burst(b.p, 1, 0.5, undefined, 0.8);
        if (b.p.y > GROUND + 0.2 && G.wall(b.p.x, b.p.y, b.p.z)) { const fast = Math.hypot(b.v.x, b.v.z) > 1.6; b.p.x = ox; b.p.z = oz; if (fast && s !== 'tooth' && s !== 'bone' && Math.random() < 0.55) { G.splash(ox, b.p.y, oz, b.v.x, b.v.z, 0.22 + b.r * 3); b.stuck = 1.5 + Math.random() * 5; b.v.set(-b.v.x * 0.05, 0, -b.v.z * 0.05); this.say(b.p, 0.6); } else { b.v.x *= -0.3; b.v.z *= -0.3; } }
        const f = floor(b.p.x, b.p.z, b.p.y + 0.5), low = b.r * (s === 'rag' ? 0.12 : 0.55);
        if (f !== null && b.p.y - low < f) { b.p.y = f + low; if (!b.land) { b.land = true; if (Math.random() < 0.75) G.stain(b.p.x, f, b.p.z, 0.1 + b.r * (2 + Math.random() * 3), false, hue()); this.say(b.p, Math.min(1, b.r * 9)); } const v = -b.v.y; if (v > 1.6) { b.v.y = v * (s === 'tooth' || s === 'bone' ? 0.42 : 0.2); b.v.x *= 0.55; b.v.z *= 0.55; b.w.multiplyScalar(0.6); } else { b.v.y = 0; const k = Math.exp(-dt * 5); b.v.x *= k; b.v.z *= k; b.w.multiplyScalar(k); if (b.v.lengthSq() < 0.01) b.rest = true; } }
        else if (f === null && b.p.y < WATER) { G.stain(b.p.x, WATER, b.p.z, 0.3 + b.r * 5, true, hue()); G.wet(b.p.x, b.p.z, 3, 1.4); b.on = false; continue; } }
      else if (me.moving) { const dx = b.p.x - me.x, dz = b.p.z - me.z, d = Math.hypot(dx, dz); if (d < 0.3 + b.r && Math.abs(b.p.y - me.y) < 0.5) { b.v.set((dx / (d || 1)) * me.pace * 0.7, 0.8 + Math.random(), (dz / (d || 1)) * me.pace * 0.7); b.w.set(dz * 20, 0, -dx * 20); b.rest = false; this.say(b.p, 0.3); } }
      // a heart takes a while to be told
      const k = b.r * Math.min(1, (LIFE - b.t) / 4) * (s === 'heart' && b.t < 14 ? 1 + 0.2 * Math.max(0, Math.sin(b.t * (9 - b.t * 0.4))) ** 3 : 1); set.m.setMatrixAt(n, M.compose(b.p, b.q, S.setScalar(k))); set.m.setColorAt(n, b.c); n++; }
      set.m.count = n; this.count += n; if (n) set.m.instanceMatrix.needsUpdate = set.m.instanceColor!.needsUpdate = true; }
  }
  private say(p: THREE.Vector3, k: number) { if (this.quiet > 0) return; this.quiet = 0.05; this.heard(p, k); }
}

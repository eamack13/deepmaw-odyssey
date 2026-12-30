// The river's edge: stones washed into bars and lines at the waterline, and beds of reeds standing in the shallows. Laid in
// stretches of 150 m so the graphics card only draws the ones in view. Nothing here stops a tank: the stones are small, and
// the reeds lie down when something heavy goes through them.
import * as THREE from 'three';
import { HALF, distToPolyline, heightAt, mulberry, normalAt, type Terrain } from './terrain';

/** a clump of reeds: bent leaves, and a few stalks with brown heads */
function clump(seed: number) {
  const R = mulberry(seed), p: number[] = [], c: number[] = [], idx: number[] = []; let v = 0;
  const leaf = (x: number, z: number, a: number, h: number, w: number, lean: number, lo: THREE.Color, hi: THREE.Color) => {
    const dx = Math.sin(a), dz = Math.cos(a);
    for (const t of [0, 0.5, 1]) for (const s of t === 1 ? [0] : [-1, 1]) { const q = lo.clone().lerp(hi, t), k = w * (1 - t * 0.35) * s; p.push(x + dz * k + dx * lean * t * t * h, h * t * (1 - lean * 0.25 * t), z - dx * k + dz * lean * t * t * h); c.push(q.r, q.g, q.b); }
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4); v += 5;
  };
  const lo = new THREE.Color(0x3a3a1a), hi = new THREE.Color(0x8a9048), dry = new THREE.Color(0xb09a5c), head = new THREE.Color(0x3a2a1c);
  for (let i = 0; i < 30; i++) { const r = Math.sqrt(R()) * 0.85, b = R() * 6.283; leaf(Math.sin(b) * r, Math.cos(b) * r, R() * 6.283, 1.5 + R() * 1.1, 0.026 + R() * 0.02, 0.1 + R() * 0.45, lo, R() < 0.3 ? dry : hi); }
  for (let i = 0; i < 5; i++) { // a head: two crossed slivers on a thin stalk
    const r = R() * 0.55, b = R() * 6.283, x = Math.sin(b) * r, z = Math.cos(b) * r, h = 2.0 + R() * 0.6; leaf(x, z, 0, h + 0.1, 0.017, 0, lo, dry);
    for (const a of [0, 1.571]) { const dx = Math.sin(a) * 0.026, dz = Math.cos(a) * 0.026; for (const [s, y] of [[-1, h - 0.34], [1, h - 0.34], [-1, h - 0.08], [1, h - 0.08]]) { p.push(x + dx * s, y, z + dz * s); c.push(head.r, head.g, head.b); } idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 4; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
}
/** where the bank's things lie, for the drawing and for the tests: x, z, size, kind (0 stone, 1 reeds) */
export function bankPlan(T: Terrain): [number, number, number, number][] {
  const R = mulberry(T.seed * 97 + 11), out: [number, number, number, number][] = [], pts = T.river, dry = (x: number, z: number) => heightAt(T, x, z) - T.waterY;
  const free = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) < HALF * 0.97 && distToPolyline(x, z, T.road).d > 9 && !T.bridges.some((b) => Math.hypot(b.x - x, b.z - z) < b.len * 0.5 + 6 && Math.abs((x - b.x) * Math.cos(b.rot) - (z - b.z) * Math.sin(b.rot)) < 12);
  let bed = 0, bar = 0;
  for (let i = 1; i < pts.length; i++) for (const side of [-1, 1]) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L * side, nz = (bx - ax) / L * side;
    for (let d = 0; d < L; d += 3) {
      const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L; let e = 6; while (e < 70 && dry(x + nx * e, z + nz * e) < 0) e += 1.2; if (e >= 70) continue; // e: where the water ends
      bed = Math.max(0, bed + (R() - 0.52) * 0.5 + (R() < 0.02 ? 1.4 : 0)); bar = Math.max(0, bar + (R() - 0.52) * 0.5 + (R() < 0.025 ? 1.6 : 0));
      const at = (o: number, s: number, kind: number) => { const u = (R() - 0.5) * 3, px = x + nx * (e + o) + (bx - ax) / L * u, pz = z + nz * (e + o) + (bz - az) / L * u; if (free(px, pz) && (!kind || dry(px, pz) < 0.6)) out.push([px, pz, s, kind]); };
      if (bed > 0.5) for (let k = 0; k < 3; k++) at(-3 + R() * 3, 0.75 + R() * 0.5, 1);
      const many = bar > 0.5 ? 4 : R() < 0.5 ? 1 : 0; for (let k = 0; k < many; k++) { const o = -1.5 + R() * R() * 7; at(o, (0.2 + R() * R() * R() * 1.7) * (bar > 0.5 ? 1.2 : 0.8), 0); }
    }
  }
  return out;
}
export class Bank {
  readonly group = new THREE.Group(); private T0 = { value: 0 }; private parts: { m: THREE.InstancedMesh; c: THREE.Vector3; far: number; n: number }[] = [];
  constructor(T: Terrain, rock: THREE.BufferGeometry, rockMat: THREE.Material, quality: 'low' | 'medium' | 'high', calm: boolean) {
    this.group.name = 'bank'; const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), wind = this.T0;
    mat.onBeforeCompile = (sh) => { sh.uniforms.uT = wind; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat w = instanceMatrix[3].x * 0.09 - uT * 0.9, k = position.y * position.y * 0.05 * ${calm ? '0.25' : '1.0'}; transformed.x += (sin(w) * 0.5 + 0.5 + 0.25 * sin(uT * 2.7 + instanceMatrix[3].z * 3.0)) * k; transformed.z += sin(w * 1.7) * 0.4 * k;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; // both sides of a leaf are lit like the bank
    mat.customProgramCacheKey = () => 'iron-reeds';
    const cells = new Map<string, THREE.Matrix4[]>(), R = mulberry(T.seed + 5), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion(), q = new THREE.Quaternion();
    bankPlan(T).forEach(([x, z, s, kind], i) => {
      if (quality === 'low' && i % 2) return; const key = `${kind}:${Math.floor(x / 150)}:${Math.floor(z / 150)}`; if (!cells.has(key)) cells.set(key, []); turn.setFromAxisAngle(up, R() * 6.283);
      if (!kind) q.setFromUnitVectors(up, new THREE.Vector3(...normalAt(T, x, z))).multiply(turn); else q.copy(turn);
      cells.get(key)!.push(new THREE.Matrix4().compose(new THREE.Vector3(x, heightAt(T, x, z) - (kind ? 0.05 : s * 0.12), z), q, kind ? new THREE.Vector3(s, s * (0.8 + R() * 0.35), s) : new THREE.Vector3(s, s * (0.45 + R() * 0.35), s * (0.7 + R() * 0.5))));
    });
    const reeds = clump(3);
    for (const [key, L] of cells) { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } /* in no order, so that drawing fewer thins them out evenly */ const kind = key[0] === '1', m = new THREE.InstancedMesh(kind ? reeds : rock, kind ? mat : rockMat, L.length); L.forEach((o, i) => m.setMatrixAt(i, o)); m.receiveShadow = true; m.castShadow = false; m.name = kind ? 'reeds' : 'river stones'; m.computeBoundingSphere(); this.group.add(m); this.parts.push({ m, c: m.boundingSphere!.center, far: (kind ? 420 : 260) * (quality === 'high' ? 1.2 : 1), n: L.length }); }
  }
  update(dt: number, eye: THREE.Vector3, ease = 1) { this.T0.value += dt; for (const p of this.parts) { const d = p.c.distanceTo(eye) / (p.far * ease); p.m.visible = d < 1; p.m.count = Math.ceil(p.n * Math.max(0.16, Math.min(1, 1.35 - d * 1.35))); } }
}

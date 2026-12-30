// The landing strip behind your lines: a long, level piece of open field, mown and marked, where a hurt or empty plane comes
// down to be mended and rearmed.
import * as THREE from 'three';
import { heightAt, HALF, type Terrain } from './terrain';

export interface Strip { x: number; z: number; rot: number; len: number; wid: number }
export const onStrip = (S: Strip, p: { x: number; z: number }) => { const dx = p.x - S.x, dz = p.z - S.z, s = Math.sin(S.rot), c = Math.cos(S.rot); return Math.abs(dx * s + dz * c) < S.len / 2 + 15 && Math.abs(dx * c - dz * s) < S.wid / 2 + 7; };
/** the levellest open line near a place: no trees or houses on it, no bank, and a clear way in at both ends */
export function findStrip(T: Terrain, near: { x: number; z: number }, open: (x: number, z: number) => boolean): Strip | null {
  for (const len of [240, 190]) {
    let best: Strip | null = null, bs = 1e9;
    for (let r = 60; r <= 420; r += 30) for (let a = 0; a < 16; a++) {
      const x = near.x + Math.cos(a * 0.3927) * r, z = near.z + Math.sin(a * 0.3927) * r; if (Math.max(Math.abs(x), Math.abs(z)) > HALF * 0.8 || !open(x, z)) continue;
      turn: for (let k = 0; k < 12; k++) {
        const rot = (k * Math.PI) / 12, s = Math.sin(rot), c = Math.cos(rot); let rough = 0, last = NaN, grade = NaN;
        for (let d = -len / 2; d <= len / 2; d += 10) { const px = x + s * d, pz = z + c * d; if (!open(px + c * 5, pz - s * 5) || !open(px - c * 5, pz + s * 5)) continue turn; const y = heightAt(T, px, pz); if (!Number.isNaN(last)) { const g = (y - last) / 10; if (Math.abs(g) > 0.09) continue turn; if (!Number.isNaN(grade)) rough += Math.abs(g - grade) * 60 + Math.abs(g) * 12; grade = g; } last = y; }
        let rise = 0; for (const e of [-1, 1]) for (const d of [80, 160, 260]) rise = Math.max(rise, (heightAt(T, x + s * e * (len / 2 + d), z + c * e * (len / 2 + d)) - last) / d); // (a hill at the end of it is no use)
        const score = rough + r * 0.03 + Math.max(0, rise - 0.12) * 120; if (score < bs) { bs = score; best = { x, z, rot, len, wid: 13 }; }
      }
    }
    if (best) return best;
  }
  return null;
}
/** cloth panels along both edges, a bar at each end, a windsock and some drums */
export function makeStrip(S: Strip, y: (x: number, z: number) => number): THREE.Group {
  const g = new THREE.Group(), s = Math.sin(S.rot), c = Math.cos(S.rot), white = new THREE.MeshStandardMaterial({ color: 0xe6dfcc, roughness: 0.95 }), red = new THREE.MeshStandardMaterial({ color: 0xb4482e, roughness: 0.9, side: THREE.DoubleSide }), pole = new THREE.MeshStandardMaterial({ color: 0x6a5238, roughness: 0.8 }), drum = new THREE.MeshStandardMaterial({ color: 0x5c6650, roughness: 0.6, metalness: 0.4 }), at = (on: number, off: number) => new THREE.Vector3(S.x + s * on + c * off, 0, S.z + c * on - s * off);
  const spots: [number, number, number][] = []; for (let d = -S.len / 2; d <= S.len / 2 + 1; d += 20) for (const e of [-1, 1]) spots.push([d, e * (S.wid / 2 + 1), 0]); for (const e of [-1, 1]) for (let k = -2; k <= 2; k++) spots.push([e * (S.len / 2 + 3), k * 2.4, 1]);
  const flat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.08, 2.4), white, spots.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), t = new THREE.Quaternion();
  spots.forEach(([on, off, bar], i) => { const p = at(on, off); p.y = y(p.x, p.z) + 0.07; n.set(y(p.x - 1, p.z) - y(p.x + 1, p.z), 2, y(p.x, p.z - 1) - y(p.x, p.z + 1)).normalize(); q.setFromAxisAngle(up, S.rot + (bar ? Math.PI / 2 : 0)); t.setFromUnitVectors(up, n); M.compose(p, t.multiply(q), new THREE.Vector3(1, 1, 1)); flat.setMatrixAt(i, M); }); flat.receiveShadow = true; flat.computeBoundingSphere(); g.add(flat);
  const w = at(S.len / 2 - 30, S.wid / 2 + 12); w.y = y(w.x, w.z); const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 7, 6), pole); mast.position.set(w.x, w.y + 3.5, w.z); mast.castShadow = true; g.add(mast);
  for (let i = 0; i < 4; i++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.42 - i * 0.07, 0.35 - i * 0.07, 0.8, 10, 1, true).rotateZ(Math.PI / 2 - 0.12 * i), i % 2 ? white : red); seg.position.set(w.x + 0.5 + i * 0.78, w.y + 6.7 - i * i * 0.07, w.z); seg.castShadow = true; g.add(seg); }
  const dr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12), drum, 7); [[0, 0], [0.7, 0], [1.4, 0.1], [0.35, 0.62], [1.05, 0.65], [3, 1], [3.4, 1.6]].forEach(([a, b], i) => { const p = at(S.len / 2 - 38 + a, S.wid / 2 + 11 + b); p.y = y(p.x, p.z) + 0.44; dr.setMatrixAt(i, M.makeTranslation(p.x, p.y, p.z)); }); dr.castShadow = true; dr.computeBoundingSphere(); g.add(dr); return g;
}

// The landing strip behind your lines: a long, level piece of open field, mown and marked, where a hurt or empty plane comes
// down to be mended and rearmed.
import * as THREE from 'three';
import { flyTo, type Aircraft, type Ctrl } from './plane';
import { heightAt, HALF, N, type Terrain } from './terrain';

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
/** nothing grows on it: no bush or tree within a wing's length of the line */
export function mow(T: Terrain, S: Strip) { const s = Math.sin(S.rot), c = Math.cos(S.rot), step = (HALF * 2) / (N - 1); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = -HALF + i * step - S.x, dz = -HALF + j * step - S.z; if (Math.abs(dx * s + dz * c) < S.len / 2 + 20 && Math.abs(dx * c - dz * s) < S.wid / 2 + 9) T.forest[j * N + i] = 0; } }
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

/** Brings the plane in by itself: out to a point in line with the strip, down a gentle slope, a flare, and on to the wheels. */
export class Approach {
  private leg: 'out' | 'in' = 'out'; private end = 1; t = 0;
  constructor(private S: Strip, private ground: (x: number, z: number) => number, a: Aircraft) { const o = this.along(a.pos).on; this.end = o >= 0 ? 1 : -1; const v = a.vel.x * Math.sin(S.rot) + a.vel.z * Math.cos(S.rot); if (Math.abs(o) < 300) this.end = v > 0 ? -1 : 1; if (this.clear(-this.end) < this.clear(this.end) - 0.02) this.end = -this.end; }
  private at(on: number, off = 0) { const s = Math.sin(this.S.rot), c = Math.cos(this.S.rot); return new THREE.Vector3(this.S.x + s * on + c * off, 0, this.S.z + c * on - s * off); }
  private along(p: { x: number; z: number }) { const dx = p.x - this.S.x, dz = p.z - this.S.z, s = Math.sin(this.S.rot), c = Math.cos(this.S.rot); return { on: dx * s + dz * c, off: dx * c - dz * s }; }
  /** the steepest line of sight from an end of the strip out to 900 m: how high the way in has to be */
  private clear(e: number) { const y0 = this.touch(e); let m = 0; for (let d = 60; d <= 900; d += 40) { const p = this.at(e * (this.S.len / 2 + d)); m = Math.max(m, (this.ground(p.x, p.z) + 14 - y0) / d); } return m; }
  /** which side to go round on: the one with the lower ground */
  private side() { if (!this.round) { const top = (o: number) => { let m = -1e9; for (let d = -500; d <= 700; d += 60) for (const w of [150, 330]) { const p = this.at(this.end * d, o * w); m = Math.max(m, this.ground(p.x, p.z)); } return m; }; this.round = top(1) < top(-1) ? 1 : -1; } return this.round; }
  private round = 0;
  private touch(e: number) { const p = this.at(e * this.S.len * 0.42); return this.ground(p.x, p.z); }
  /** turn toward a bearing no faster than the wing can hold the plane up while it does it, climbing or sinking at vy */
  private turn(a: Aircraft, to: THREE.Vector3, vy: number, thr: number, most: number) {
    const V = Math.max(20, a.speed), h = Math.atan2(a.vel.x, a.vel.z); let e = Math.atan2(to.x, to.z) - h; e -= Math.round(e / (Math.PI * 2)) * Math.PI * 2; const m = (Math.sqrt(most * most * 0.7 - 1) * 9.82) / (V * 1.3); e = Math.max(-m, Math.min(m, e)); const s = Math.max(-0.5, Math.min(0.35, vy / V)), c = Math.sqrt(1 - s * s);
    return flyTo(a, new THREE.Vector3(Math.sin(h + e) * c, s, Math.cos(h + e) * c), thr, most, 1.3);
  }
  step(a: Aircraft, dt: number): Ctrl {
    this.t += dt; const S = this.S, e = this.end, p = this.along(a.pos), d = p.on * e - S.len * 0.42, y0 = this.touch(e), slope = Math.max(0.1, Math.min(0.2, this.clear(e) + 0.02)), hgt = a.pos.y - this.ground(a.pos.x, a.pos.z), V = a.speed;
    const hold = (v: number) => Math.max(0, Math.min(1, 0.32 + (v - V) * 0.06)); if (a.landed) return { g: 1, roll: 0, yaw: 0, throttle: 0 };
    a.flaps = this.leg === 'in' ? 1 : 0; let floor = -9; for (const k of [80, 200, 350, 550]) floor = Math.max(floor, (this.ground(a.pos.x + (a.vel.x / V) * k, a.pos.z + (a.vel.z / V) * k) + 45 - a.pos.y) / k); // over whatever is in front of it
    if (this.leg === 'out') { // to a point 850 m out in line with it, well above the ground
      const w = this.at(e * (S.len / 2 + 650), d < 550 ? (Math.abs(p.off) > 100 ? Math.sign(p.off) : this.side()) * 330 : 0); // (to one side, so the turn back brings it into line)
      w.y = Math.max(this.ground(w.x, w.z) + 60, y0 + 650 * slope); const to = w.clone().sub(a.pos), r = Math.hypot(to.x, to.z); if (r < 230 || (d > 330 && d < 1100 && Math.abs(p.off) < d * 0.12 && (a.vel.x * Math.sin(S.rot) + a.vel.z * Math.cos(S.rot)) * -e > V * 0.7)) this.leg = 'in';
      return this.turn(a, to, V * Math.max(-0.3, Math.min(0.35, Math.max(to.y / Math.max(r, 1), floor))), hold(70), 3.2);
    }
    if (d < -S.len * 0.45 || (d < 200 && Math.abs(p.off) > 45) || (d < 330 && d > 60 && a.pos.y - y0 > 14 + d * (slope + 0.12))) { this.leg = 'out'; return this.turn(a, a.vel, V * 0.2, 1, 2.5); } // missed it: round again
    // down the slope, aiming at a point a little way along the line; the last few metres are flown flat
    const look = Math.max(60, Math.min(220, d * 0.5)), k = d - look, aim = this.at(e * (S.len * 0.42 + k)), want = aim.sub(a.pos).setY(0).normalize(); const line = y0 + 2 + Math.max(0, d) * slope; let vy = -slope * V + (line - a.pos.y) * 0.45; const rise = ((this.ground(a.pos.x + (a.vel.x / V) * 25, a.pos.z + (a.vel.z / V) * 25) - this.ground(a.pos.x, a.pos.z)) / 25) * V; if (hgt < 28) vy = Math.max(vy, rise - 0.6 - hgt * 0.26); if (hgt < 60) vy = Math.max(vy, rise - 3 - hgt * 0.22); if (d < 60) vy = Math.min(vy, rise - 1.6 - hgt * 0.2); if (d > 260 && Math.abs(p.off) > 60) vy = Math.max(vy, floor * V); vy = Math.max(-0.42 * V, Math.min(0.3 * V, vy));
    return this.turn(a, want, vy, hgt < 9 && d < 90 ? 0 : hold(d > 500 ? 62 : 50), 2.6);
  }
}

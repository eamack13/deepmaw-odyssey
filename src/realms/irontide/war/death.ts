// How a tank dies. The cause is what was hit, never a throw of the dice: its ammunition throws the turret, a fire burns it out
// and the crew run for it, a lost crew lets it roll to a stop, and one that was simply worn down goes in a blast.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Battle3D as Battle, Unit } from './battle';
import type { ModuleId } from './armour';
import { heightAt, normalAt } from './terrain';
import { rnd, type Fx } from './fx';

export type How = 'ammo' | 'fire' | 'crew' | 'blast';
/** the last blow a tank took */
export interface Blow { plate: string; inside: ModuleId[]; through: boolean; kind: 'shell' | 'burst' | 'fire' | 'ram' | 'mine'; from: THREE.Vector3 | null; far: number }
export interface End { how: How; t: number; blow: Blow | null; by: string; toss: Toss | null; fired: boolean }
export interface Toss { v: THREE.Vector3; w: THREE.Vector3; rest: number }

/** what killed it, from the last blow */
export function causeOf(b: Blow | null): How {
  if (!b) return 'blast'; if (b.kind === 'fire') return 'fire'; if (!b.through) return 'blast';
  if (b.inside.includes('ammo')) return 'ammo'; if (b.inside.includes('fuel') || b.inside.includes('engine')) return 'fire';
  return b.inside.length ? 'crew' : 'blast';
}
/** one thing worth knowing next time, about the plate that let it in */
export function tipFor(b: Blow | null, flanked: boolean): string {
  if (!b) return 'Keep your front to them and your back to a wall.';
  if (b.kind === 'fire') return 'R puts a fire out. Do it before anything else.';
  if (b.kind === 'mine') return 'Mines lie on the road. The grass beside it is slower, and safer.';
  if (b.kind === 'burst') return 'Bursts come down on thin roofs. Keep moving, or keep a house between you.';
  if (/rear/.test(b.plate)) return 'The back is the thinnest plate you have. Back out of a fight; don’t turn and drive.';
  if (/side|tracks/.test(b.plate)) return flanked ? 'They came round the side while others held your eye. Watch the map, and fall back a street.' : 'Your sides are thinner than your front. Point the nose at them, a little off straight.';
  if (/roof|deck|belly/.test(b.plate)) return 'Don’t climb a crest nose-up: it shows them your belly and your roof.';
  if (/turret/.test(b.plate)) return 'Hide the hull behind a rise and let them have the turret front. It is the thickest plate.';
  return b.far < 150 ? 'At this range they go through your front. Fight from further off.' : 'Turn the nose a little to one side: a slanted plate is a thicker plate.';
}
/** where from, in words: beside which way you were facing */
export function fromSide(me: THREE.Vector3, face: THREE.Vector3, at: THREE.Vector3): string {
  const dx = at.x - me.x, dz = at.z - me.z, a = (Math.atan2(face.x * dz - face.z * dx, face.x * dx + face.z * dz) * 180) / Math.PI;
  return Math.abs(a) < 35 ? 'in front' : Math.abs(a) > 145 ? 'behind you' : a > 0 ? 'your right' : 'your left';
}
/** a thrown turret for one step: true on the step it lands hard */
export function tossStep(g: { position: THREE.Vector3; quaternion: THREE.Quaternion }, s: Toss, dt: number, ground: number, up: THREE.Vector3, half = 0.75): boolean {
  if (s.rest > 0.4) return false; s.v.y -= 9.81 * dt; g.position.addScaledVector(s.v, dt); const a = s.w.length();
  if (a > 1e-4) g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(s.w.clone().divideScalar(a), a * dt)).normalize();
  if (g.position.y > ground + half) return false; const hard = s.v.y < -4; g.position.y = ground + half;
  s.v.y = hard ? -s.v.y * 0.18 : 0; s.v.x *= hard ? 0.55 : 0.9; s.v.z *= hard ? 0.55 : 0.9; s.w.multiplyScalar(hard ? 0.4 : 0.8);
  // it settles on its roof or on its ring, whichever is nearer
  const y = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion), to = up.clone().multiplyScalar(y.dot(up) >= 0 ? 1 : -1); g.quaternion.premultiply(new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(y, to), 0.16)).normalize();
  if (!hard && Math.hypot(s.v.x, s.v.z) < 0.4) s.rest += dt; return hard;
}

/** the crews that get out: they jump down, run for it, and lie flat */
interface Runner { p: THREE.Vector3; v: THREE.Vector3; t: number; run: number; h: number; phase: number }
export class Crews {
  private body: THREE.InstancedMesh; private legs: THREE.InstancedMesh; readonly all: Runner[] = [];
  constructor(private b: Battle, private max = 24) {
    const tint = (g: THREE.BufferGeometry, c: number) => { const k = new THREE.Color(c), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const parts = [tint(new THREE.CapsuleGeometry(0.21, 0.42, 3, 8).scale(1, 1, 0.75).translate(0, 1.05, 0), 0x4d4a3a), tint(new THREE.SphereGeometry(0.14, 9, 7).translate(0, 1.56, 0.02), 0x9a6a50), tint(new THREE.SphereGeometry(0.175, 9, 6, 0, 6.283, 0, 1.7).translate(0, 1.6, -0.01), 0x33291f), tint(new THREE.CapsuleGeometry(0.06, 0.42, 2, 6).rotateX(-0.9).translate(0.28, 1.12, 0.14), 0x45422f), tint(new THREE.CapsuleGeometry(0.06, 0.42, 2, 6).rotateX(0.7).translate(-0.28, 1.1, -0.1), 0x45422f)];
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    this.body = new THREE.InstancedMesh(mergeGeometries(parts)!, m, max); this.legs = new THREE.InstancedMesh(tint(new THREE.CapsuleGeometry(0.085, 0.62, 2, 6).translate(0, -0.36, 0), 0x33302a), m, max * 2);
    for (const k of [this.body, this.legs]) { k.castShadow = true; k.frustumCulled = false; k.count = 0; k.visible = false; k.name = 'crews'; b.scene.add(k); }
  }
  bail(u: Unit, n: number, away: THREE.Vector3 | null) {
    const p = this.b.unitPos(u), a0 = away ? Math.atan2(p.x - away.x, p.z - away.z) : Math.random() * 6.283;
    for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.55 + rnd(-0.25, 0.25), s = rnd(4.4, 5.8); if (this.all.length >= this.max) this.all.shift(); this.all.push({ p: p.clone().add(new THREE.Vector3(Math.sin(a) * 0.7, u.st.spec.hgt * 0.8, Math.cos(a) * 0.7)), v: new THREE.Vector3(Math.sin(a) * s, 3.2, Math.cos(a) * s), t: -i * 0.45, run: rnd(3.4, 5.2), h: a, phase: rnd(0, 6) }); }
  }
  step(dt: number) {
    const T = this.b.T, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), o = new THREE.Vector3(); let n = 0, l = 0;
    for (let i = this.all.length - 1; i >= 0; i--) { const r = this.all[i]; r.t += dt; if (r.t > 45 && r.p.distanceTo(this.b.eye) > 60) this.all.splice(i, 1); }
    for (const r of this.all) {
      if (r.t < 0) continue; const air = r.p.y > heightAt(T, r.p.x, r.p.z) + 0.05 && r.t < 1.4, running = r.t < r.run; let lie = 0;
      if (air) { r.v.y -= 9.81 * dt; r.p.addScaledVector(r.v, dt); } else if (running) { r.p.x += r.v.x * dt; r.p.z += r.v.z * dt; } else lie = Math.min(1, (r.t - r.run) / 0.35);
      const g = heightAt(T, r.p.x, r.p.z); if (!air || r.p.y < g) r.p.y = g; const s = r.t * 11 + r.phase, bob = running && !air ? Math.abs(Math.sin(s)) * 0.09 : 0;
      e.set((running ? 0.28 : 0.1) + lie * 1.25, r.h, 0); q.setFromEuler(e); this.body.setMatrixAt(n++, M.compose(o.set(r.p.x, r.p.y + bob - lie * 0.06 + lie * 0.22, r.p.z), q, one));
      for (const k of [-1, 1]) { const at = new THREE.Vector3(k * 0.11, 0.76, 0).applyQuaternion(q).add(o); e.set((running ? Math.sin(s) * k * 0.9 : 0.1 * k) + lie * 1.45, r.h, 0); this.legs.setMatrixAt(l++, M.compose(at, new THREE.Quaternion().setFromEuler(e), one)); }
    }
    this.body.visible = this.legs.visible = n > 0; this.body.count = n; this.legs.count = l; this.body.instanceMatrix.needsUpdate = this.legs.instanceMatrix.needsUpdate = true;
  }
}

const p0 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** the moment of it */
export function strike(b: Battle, u: Unit, E: End, crews: Crews) {
  const at = b.unitPos(u), fx: Fx = b.fx, from = E.blow?.from ?? null;
  if (E.how === 'ammo') { fx.explosion(at.clone().setY(at.y + 1.2), 1.4, false); }
  else if (E.how === 'fire') { fx.explosion(at.clone().setY(at.y + 1), 1, false); crews.bail(u, u.kind === 'maus' ? 4 : 3, from); }
  else if (E.how === 'crew') { for (let i = 0; i < 4; i++) fx.smoke(at.clone().setY(at.y + u.st.spec.hgt * 0.8), false, 0.7); if (E.blow && E.blow.inside.length < 3) crews.bail(u, 1, from); }
  else { fx.explosion(at.clone().setY(at.y + 1.4), 2.3, false); for (let i = 0; i < 2; i++) fx.shards(at.clone().setY(at.y + u.st.spec.hgt), 2); if (u.kind === 'maus') crews.bail(u, 4, from); }
}
/** every step afterwards */
export function linger(b: Battle, u: Unit, E: End, dt: number) {
  E.t += dt; const t = E.t, fx = b.fx, M = u.model, L = u.st.spec.len, at = b.unitPos(u), top = p0.set(0, u.st.spec.hgt * 0.78, 0).applyQuaternion(M.group.quaternion).add(at).clone(), near = at.distanceTo(b.eye) < 260;
  // the paint goes: at once in a blast, slowly in a fire, hardly at all if only the crew is lost
  M.burn(E.how === 'crew' ? Math.min(0.35, t * 0.1) : E.how === 'fire' ? Math.min(1, 0.15 + t / 14) : Math.min(1, 0.45 + t * 0.5));
  if (E.how === 'ammo') {
    if (t < 0.75) { for (const k of [-0.18, 0.2]) if (Math.random() < dt * 55) fx.jet(top.clone().addScaledVector(p0.set(0, 0, 1).applyQuaternion(M.group.quaternion), k * L), 1 + (u.kind === 'maus' ? 0.6 : 0)); }
    else if (!E.fired) { // and then the whole roof goes
      E.fired = true; fx.explosion(top.clone(), u.kind === 'maus' ? 4.2 : 3, false); fx.shards(top.clone(), 3); b.sound?.('boom', at, 3); b.shake(at, 2.6);
      const g = M.turret, a = Math.random() * 6.283, out = rnd(3.2, 5.6), up = u.kind === 'maus' ? rnd(7.5, 9) : rnd(9, 12.5); b.scene.attach(g); M.apart(); E.toss = { v: new THREE.Vector3(Math.sin(a) * out, up, Math.cos(a) * out), w: new THREE.Vector3(rnd(-3.4, 3.4), rnd(-1.6, 1.6), rnd(-3.4, 3.4)), rest: 0 };
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(u.st.spec.wid * 0.3, u.st.spec.wid * 0.3, 0.08, 22), HOLE); lid.position.y = u.st.spec.hgt * 0.62; M.hull.add(lid);
    }
    if (E.toss) { const g = M.turret, h = heightAt(b.T, g.position.x, g.position.z), n = new THREE.Vector3(...normalAt(b.T, g.position.x, g.position.z)); if (tossStep(g, E.toss, dt, h, n, u.st.spec.hgt * 0.2)) { fx.smoke(g.position.clone(), false, 1.6); b.W.dressing.crush(g.position.x, g.position.z, 2); b.sound?.('clank', g.position.clone(), 1.4); b.sound?.('thud', g.position.clone(), 0.8); } if (E.toss.rest <= 0.4 && Math.random() < dt * 26) fx.smoke(g.position.clone(), true, 0.7); }
  }
  // the gun drops when nobody holds it
  if (E.how !== 'ammo') { const low = E.how === 'blast' ? 0.02 : u.st.elev[0] * 0.95; u.pitch += (low - u.pitch) * Math.min(1, dt * 1.7); }
  const hot = E.how === 'fire' ? 20 : E.how === 'crew' ? 0 : 9;
  if (t < hot && near) { const k = E.how === 'fire' ? Math.min(1, 0.3 + t / 3) * Math.min(1, (hot - t) / 5) : (hot - t) / hot; if (Math.random() < dt * 22 * k) fx.fire(top.clone().add(new THREE.Vector3(rnd(-0.5, 0.5), rnd(-0.4, 0.2), 0)).addScaledVector(p0.set(0, 0, 1).applyQuaternion(M.group.quaternion), rnd(-0.38, 0.3) * L)); }
  // a column that can be seen from the far side of the valley, thinning over a few minutes
  if (E.how === 'crew') { if (t < 40 && Math.random() < dt * 1.6) fx.smoke(top, false, 0.6); }
  else { const rate = t < 45 ? 2.6 : t < 200 ? 1.1 : 0; if (Math.random() < dt * rate) fx.column(top.clone().addScaledVector(UP, 0.8), t < 45 ? 1 : 0.7); }
}
const HOLE = new THREE.MeshStandardMaterial({ color: 0x070605, roughness: 1 });

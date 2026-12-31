// The queue. Identical men, waiting at a window that is shut. They never speak. When you come near they all turn their heads, and when
// one of them loses his, the rest take one step forward.
import * as THREE from 'three';
import { GROUND } from '../places';
import { painted } from './draw';
import { Figure, type Shape } from './figure';
import type { Around } from './strangers';
import { Loose } from './gore';
import { C } from './palette';

const CLERK: Shape = { leg: 0.94, body: 0.66, top: 0.175, belly: 0.16, hem: 0.2, skirt: 0.62, arm: 0.72, head: 0.122, coat: C.ink, legs: C.ink, trim: C.linen, hair: C.ink, hat: 'bowl', hatC: C.ink, nose: 0.2 };
const GAP = 0.86, G = GROUND, turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** one of them. He has a number and it isn't his */
export class Clerk {
  x = 0; y = G; z = 0; h = 0; look = 0; tilt = 0; t = 0; mood: 'wait' | 'headless' | 'down' = 'wait'; step = 0; place = 0; crooked = 0; readonly round = true; private lost: Loose[] = [];
  constructor(private Q: Queue, readonly nod: number) {}
  get safe() { return this.mood !== 'wait'; }
  up(out = new THREE.Vector3()) { return out.set(-Math.sin(this.h) * Math.sin(this.tilt * 1.5), Math.cos(this.tilt * 1.5), -Math.cos(this.h) * Math.sin(this.tilt * 1.5)); }
  neck(out = new THREE.Vector3()) { return this.up(out).multiplyScalar(this.Q.neck).add(new THREE.Vector3(this.x, this.y + this.tilt * 0.17, this.z)); }
  hit(dx: number, dz: number) { const A = this.Q.A, n = this.neck(), big = CLERK.head, fly = (g: THREE.BufferGeometry, up: number, r: number, v: [number, number, number], w: number, name: string) => { const m = new THREE.Mesh(g.clone().translate(0, -up, 0), painted()); m.name = name; m.position.set(n.x, n.y + up, n.z); m.rotation.y = this.h + this.look; A.scene.add(m); const l = new Loose(m, r, v, [dz * w, 2, -dx * w], (e, k) => A.bounce(e, k, m.position), name === 'head'); A.loose.push(l); this.lost.push(l); }; fly(this.Q.headG, big, big, [dx * 4.4, 6, dz * 4.4], 14, 'head'); fly(this.Q.hatG, big * 2, 0.07, [dx * 1.6 - dz, 5, dz * 1.6 + dx], 5, 'hat'); this.mood = 'headless'; this.t = 0; this.Q.gone(this); A.bleed(() => this.neck(), () => this.up()); }
  tidy() { for (const l of this.lost) { l.o.parent?.remove(l.o); const i = this.Q.A.loose.indexOf(l); if (i >= 0) this.Q.A.loose.splice(i, 1); } this.lost = []; }
}
export class Queue {
  readonly men: Clerk[] = []; private line: Clerk[] = []; readonly neck: number; readonly headG: THREE.BufferGeometry; readonly hatG: THREE.BufferGeometry; private bodies: THREE.InstancedMesh; private heads: THREE.InstancedMesh; private hats: THREE.InstancedMesh; private T = 0;
  /** from (x,z), standing back along (dx,dz) */
  constructor(readonly A: Around, private x: number, private z: number, private dx: number, private dz: number, n: number) {
    const f = new Figure(CLERK, { cad: 1, swing: 0, bounce: 0, lean: 0, arms: 0, sway: 0 }); this.neck = f.neck; const b = f.mesh.geometry.clone(); b.deleteAttribute('skinIndex'); b.deleteAttribute('skinWeight'); this.headG = f.head.geometry; this.hatG = f.hat!.geometry;
    const mk = (g: THREE.BufferGeometry, name: string) => { const m = new THREE.InstancedMesh(g, painted(), n); m.frustumCulled = false; m.name = name; A.scene.add(m); return m; }; this.bodies = mk(b, 'queue'); this.heads = mk(this.headG, 'queue heads'); this.hats = mk(this.hatG, 'queue hats');
    for (let i = 0; i < n; i++) { const c = new Clerk(this, (i * 0.37) % 1); c.place = i; [c.x, c.z] = this.spot(i); c.h = Math.atan2(-dx, -dz); c.y = A.floor(c.x, c.z, G + 2) ?? G; this.men.push(c); this.line.push(c); }
  }
  private spot(i: number): [number, number] { return [this.x + this.dx * GAP * i + Math.sin(i * 5.1) * 0.05, this.z + this.dz * GAP * i]; }
  gone(c: Clerk) { this.line = this.line.filter((q) => q !== c); }
  update(dt: number, me: { x: number; z: number }) {
    this.T += dt; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0), hm = new THREE.Matrix4();
    this.men.forEach((c, i) => { c.t += dt;
      if (c.mood === 'headless') { c.tilt = c.t > 2.1 ? Math.min(1, ((c.t - 2.1) / 0.5) ** 2) : Math.sin(c.t * 11) * 0.015; if (c.tilt >= 1) { c.mood = 'down'; c.t = 0; this.A.bounce('bounce', 0.8, p.set(c.x, c.y, c.z)); } }
      else if (c.mood === 'down') { if (c.t > 45) { c.tidy(); c.mood = 'wait'; c.tilt = 0; c.crooked = 0.28; this.line.push(c); [c.x, c.z] = this.spot(this.line.length + 1); } }
      else { const [tx, tz] = this.spot(this.line.indexOf(c)), d = Math.hypot(tx - c.x, tz - c.z), late = 0.5 + this.line.indexOf(c) * 0.13; if (d > 0.03) { if ((c.step += dt) > late) { const s = Math.min(d, 0.8 * dt); c.x += ((tx - c.x) / d) * s; c.z += ((tz - c.z) / d) * s; } } else c.step = 0;
        const dm = Math.hypot(me.x - c.x, me.z - c.z), want = dm < 8.5 ? Math.max(-1.45, Math.min(1.45, turn(Math.atan2(me.x - c.x, me.z - c.z) - c.h))) : 0; c.look += (want - c.look) * (1 - Math.exp(-dt * (0.7 + c.nod * 0.9))); }
      const bob = c.mood === 'wait' && c.step > 0.5 ? Math.abs(Math.sin(this.T * 7 + c.nod * 6)) * 0.02 : 0; e.set(-c.tilt * 1.5, c.h, 0); this.bodies.setMatrixAt(i, m.compose(p.set(c.x, c.y + bob + c.tilt * 0.17, c.z), q.setFromEuler(e), one));
      if (c.mood !== 'wait') { this.heads.setMatrixAt(i, zero); this.hats.setMatrixAt(i, zero); } else { e.set(0.05, c.h + c.look, c.crooked); hm.compose(p.set(c.x, c.y + bob + this.neck - 0.01, c.z), q.setFromEuler(e), one); this.heads.setMatrixAt(i, hm); this.hats.setMatrixAt(i, hm); } });
    this.bodies.instanceMatrix.needsUpdate = this.heads.instanceMatrix.needsUpdate = this.hats.instanceMatrix.needsUpdate = true;
  }
}
/** what the horns say. Nobody has ever been called */
export const CALLS = ['Number four thousand, one hundred and seventeen.', 'The number just called was called in error.', 'Would the owner of the body please return to it.', 'Window nine is closed. Please continue to queue at window nine.', 'Your hearing has been held. You did well.', 'It is now thirteen o’clock. It will remain so.', 'Anyone who cannot hear this announcement should report at once.', 'The person behind you has a complaint.', 'There is no cause for alarm. The cause has been filed.', 'Do not run. It is noted when you run.'];
export const AFTER = ['An incident has been scheduled.', 'Please step around the incident.', 'Would the gentleman responsible kindly complete Form 9, in his own hand.', 'A place has become available in the queue.', 'Cleaning has been applied for.'];

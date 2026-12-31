// The way up to the Rush (docs/worlds/rush.md): a striped arch on the Market's east quay, a plank stair out over the
// water to a tent door, and behind it, over the roofs, the big wheel. Dark until Lamp V; then every bulb in it is lit.
import * as THREE from 'three';
import { HERE } from './places';
import { awning, type BulbAt, Bulbs, bunting, dye, fairArch, fuse, M4, sag, signBoard, Wheel } from './own/rush-fair';

export const RUSH_DOOR = HERE.rush;
export class RushDoor {
  readonly group = new THREE.Group(); readonly hit: THREE.Mesh; private bulbs: Bulbs; private wheel = new Wheel(13); private uT = { value: 0 }; private glow = new THREE.PointLight(0xffb060, 0, 13, 1.6); private shut: THREE.Mesh; private sign: THREE.Mesh; private was: boolean | null = null; private wt = 0;
  constructor(scene: THREE.Scene, Y: number, quality: string) {
    const G = this.group, B: BulbAt[] = [], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z); void Y; G.position.set(RUSH_DOOR.x, RUSH_DOOR.y, RUSH_DOOR.z); G.rotation.y = RUSH_DOOR.ry; scene.add(G);
    this.hit = fairArch(B, 0, 0); G.add(this.hit);
    this.sign = signBoard(3.7, 0.95, 'THE RUSH', 'up the stairs', '#7a2c34'); this.shut = signBoard(3.7, 0.95, 'CLOSED', 'for fun', '#3a3448', '#b8b0a8'); for (const s of [this.sign, this.shut]) { s.position.set(0, 4.2, 0.25); s.castShadow = false; G.add(s); }
    // the stair: planks on piles, a rope rail with bulbs on it, and a striped door at the top
    const P: THREE.BufferGeometry[] = [], wood = ['#8a6248', '#7c563e', '#946a4c'], N = 12, up = (i: number) => 0.2 * (i + 1), at = (i: number) => -0.75 - i * 0.52;
    for (let i = 0; i < N; i++) { P.push(dye(new THREE.BoxGeometry(2.7, 0.09, 0.5), wood[i % 3], M4(0, up(i) - 0.05, at(i)))); if (i % 3 === 1) for (const s of [-1, 1]) P.push(dye(new THREE.CylinderGeometry(0.1, 0.13, up(i) + 3, 8), '#4c3630', M4(s * 1.2, (up(i) - 3) / 2, at(i))), dye(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), '#e8d8b0', M4(s * 1.3, up(i) + 0.5, at(i)))); }
    for (const s of [-1, 1]) { const L = Math.hypot(N * 0.52, N * 0.2); P.push(dye(new THREE.BoxGeometry(0.1, 0.24, L), '#5a3e30', M4(s * 1.3, 1.1, at(5.5), Math.atan2(0.2, 0.52)))); const r = sag(V(s * 1.3, up(1) + 1.05, at(1)), V(s * 1.3, up(10) + 1.05, at(10)), 0.08, 10); for (let i = 0; i < 10; i++) { const d = r[i + 1].clone().sub(r[i]); P.push(dye(new THREE.BoxGeometry(0.04, 0.04, d.length()), '#b8483c', M4(r[i].x, (r[i].y + r[i + 1].y) / 2, (r[i].z + r[i + 1].z) / 2, Math.atan2(d.y, -d.z)))); B.push({ p: r[i].clone().setY(r[i].y + 0.08), s: 0.4, ph: i / 10 }); } }
    const tz = at(N) - 1.9, ty = up(N - 1); P.push(dye(new THREE.BoxGeometry(5.2, 0.2, 4.6), '#7c563e', M4(0, ty - 0.1, tz))); for (const x of [-2.2, 2.2]) for (const z of [-1.9, 1.9]) P.push(dye(new THREE.CylinderGeometry(0.16, 0.2, ty + 3, 8), '#4c3630', M4(x, (ty - 3) / 2, tz + z)), dye(new THREE.CylinderGeometry(0.08, 0.1, 2.9, 10), '#e8d8b0', M4(x, ty + 1.45, tz + z)));
    for (let i = 0; i < 14; i++) { const c = i % 2 ? '#e8d8b8' : '#b8483c', w = 4.4 / 14, x = -2.2 + (i + 0.5) * w; if (i < 5 || i > 8) P.push(dye(new THREE.BoxGeometry(w, 2.8, 0.05), c, M4(x, ty + 1.4, tz + 1.75))); P.push(dye(new THREE.BoxGeometry(w, 2.8, 0.05), c, M4(x, ty + 1.4, tz - 1.75)), dye(new THREE.BoxGeometry(0.05, 2.8, 3.5 / 14), c, M4(2.1, ty + 1.4, tz - 1.75 + ((i + 0.5) * 3.5) / 14)), dye(new THREE.BoxGeometry(0.05, 2.8, 3.5 / 14), c, M4(-2.1, ty + 1.4, tz - 1.75 + ((i + 0.5) * 3.5) / 14))); }
    G.add(fuse(P)); const roof = awning(5, 4.4, 1.5, '#b8483c'); roof.position.set(0, ty + 2.85, tz); G.add(roof); for (let i = 0; i <= 8; i++) B.push({ p: V(-2.4 + i * 0.6, ty + 2.7, tz + 2.25), s: 0.45, ph: (i % 3) / 3 });
    // bunting from the arch to the tent and out along the quay
    const L = [sag(V(-2.1, 3.9, 0), V(-2.4, ty + 3, tz + 2.1), 0.5, 8), sag(V(2.1, 3.9, 0), V(2.4, ty + 3, tz + 2.1), 0.5, 8), sag(V(-2.1, 3.9, 0), V(-7.2, 3.3, 0.3), 0.6, 8), sag(V(2.1, 3.9, 0), V(6.4, 3.3, 0.3), 0.5, 8)]; G.add(bunting(L, 0.3, this.uT)); for (const x of [-7.2, 6.4]) P.length = 0; G.add(fuse([-7.2, 6.4].map((x) => dye(new THREE.CylinderGeometry(0.06, 0.09, 3.4, 10), '#e8d8b0', M4(x, 1.7, 0.3))))); for (const q of L.slice(2)) for (let i = 1; i < q.length - 1; i += 2) B.push({ p: q[i].clone().setY(q[i].y + 0.05), s: 0.45 });
    this.bulbs = new Bulbs(B); G.add(this.bulbs.points); this.glow.position.set(0, 3.4, 1.6); if (quality !== 'low') G.add(this.glow);
    // over the roofs, where you can see it from half the city
    const w = this.wheel; w.group.position.set(6, 13.4, -46); w.group.rotation.y = 0.35; G.add(w.group); w.group.traverse((o) => { o.castShadow = o.receiveShadow = false; }); const f = fuse([dye(new THREE.CylinderGeometry(11, 12, 3, 8), '#3a3448', M4(6, -2.2, -46))]); f.castShadow = false; G.add(f);
  }
  update(t: number, dt: number, open: boolean, h: number, still: boolean) {
    if (open !== this.was) { this.was = open; this.sign.visible = open; this.shut.visible = !open; this.bulbs.points.visible = open; this.wheel.bulbs.points.visible = open; this.glow.intensity = open ? 26 : 0; this.wheel.update(0, h); }
    if (!open) return; this.uT.value = t; this.bulbs.update(still ? 0 : t, h); this.wt += still ? 0 : dt; this.wheel.update(this.wt, h);
  }
}

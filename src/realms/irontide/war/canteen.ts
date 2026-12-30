// The canteen at Kelpford: only there if somebody lost a soup contest, sixty years ago, on purpose or otherwise. Both sides stop at it.
import * as THREE from 'three';
import { M4, awning, dye, fuse, signBoard } from '../../rush/fair';
import { heightAt } from './terrain';
import type { Battle3D } from './battle';

export class Canteen {
  readonly at = new THREE.Vector3(); readonly r = 15; private steam: THREE.Mesh[] = []; private told = false; private t = 0; private flame: THREE.Mesh;
  constructor(private b: Battle3D) {
    // beside the road, a little way in from where you start, on the nearest flat ground
    let at = b.roadAt(0.86), rot = 0; find: for (const k of [0.86, 0.84, 0.88, 0.82, 0.8, 0.9]) { const p = b.roadAt(k), q = b.roadAt(k + 0.015), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1; for (const off of [13, -13, 17, -17]) { const x = p.x + (dz / l) * off, z = p.z - (dx / l) * off; if (b.open(x, z, 6)) { at = new THREE.Vector3(x, 0, z); rot = Math.atan2(p.x - x, p.z - z); break find; } } }
    at.y = heightAt(b.T, at.x, at.z); this.at.copy(at); const G = new THREE.Group(), P: THREE.BufferGeometry[] = [];
    const roof = awning(6.4, 4.2, 1.5, '#a83226', '#e8dcc0', 12); roof.position.y = 3.1; G.add(roof); for (const x of [-3, 3]) for (const z of [-1.9, 1.9]) P.push(dye(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 8), '#6a5138', M4(x, 1.4, z)));
    P.push(dye(new THREE.BoxGeometry(5.6, 1.15, 0.9), '#7a6044', M4(0, 0.5, 1.2)), dye(new THREE.BoxGeometry(5.9, 0.1, 1.2), '#a08560', M4(0, 1.12, 1.25)), dye(new THREE.SphereGeometry(0.85, 22, 12, 0, 6.3, 1.2, 1.94), '#2e2a28', M4(-1.4, 1.35, -0.5)), dye(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 22), '#c07a34', M4(-1.4, 1.62, -0.5)), dye(new THREE.TorusGeometry(0.8, 0.07, 8, 24).rotateX(Math.PI / 2), '#3e3a36', M4(-1.4, 1.64, -0.5)), dye(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), '#a08560', M4(-1.2, 2.1, -0.5, 0, 0, -0.35)));
    for (let i = 0; i < 9; i++) P.push(dye(new THREE.CylinderGeometry(0.17, 0.12, 0.14, 12), ['#d8d0c0', '#8a98a0'][i % 2], M4(-2.3 + (i % 5) * 0.62, 1.24 + (i > 4 ? 0.14 : 0), 1.3))); for (const [x, z] of [[-4.6, 2.6], [4.4, 2.9]]) { P.push(dye(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16), '#a08560', M4(x, 0.9, z)), dye(new THREE.CylinderGeometry(0.08, 0.12, 0.9, 8), '#5a4632', M4(x, 0.45, z))); for (const a of [0.4, 2.4, 4.5]) P.push(dye(new THREE.CylinderGeometry(0.3, 0.3, 0.55, 10), '#6a5138', M4(x + Math.cos(a) * 1.3, 0.27, z + Math.sin(a) * 1.3))); }
    for (let i = 0; i < 10; i++) P.push(dye(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 12).rotateZ(Math.PI / 2), i % 2 ? '#4e5a42' : '#5c4a36', M4(3.6 + (i % 2) * 0.86 - 0.3, 0.3 + Math.floor(i / 4) * 0.55, -1.6 + (i % 4) * 0.62)));
    G.add(fuse(P, { roughness: 0.9 })); const sg = signBoard(3.6, 0.85, 'CANTEEN', 'both sides. wipe your feet', '#8a2a20'); sg.position.set(0, 3.25, 2.35); G.add(sg);
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.35) })); this.flame.position.set(-1.4, 0.4, -0.5); G.add(this.flame);
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: '#e8e2d8', transparent: true, opacity: 0.16, depthWrite: false })); G.add(m); this.steam.push(m); }
    G.position.copy(at); G.rotation.y = rot; G.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !this.steam.includes(m) && m !== this.flame) m.castShadow = m.receiveShadow = true; }); b.scene.add(G); b.P.box(at.x, at.y + 1.6, at.z, 6.6, 3.2, 4.4, rot, 'rock'); b.W.marks.floor(at.x, at.z, 8, 6, rot);
  }
  update(dt: number) {
    this.t += dt; this.steam.forEach((m, i) => { const u = (this.t * 0.18 + i / 5) % 1; m.position.set(-1.4 + Math.sin(this.t * 0.7 + i) * 0.2 + u * 0.8, 1.9 + u * 3.4, -0.5); m.scale.setScalar(0.6 + u * 1.5); (m.material as THREE.MeshBasicMaterial).opacity = 0.18 * Math.sin(u * Math.PI); }); this.flame.scale.y = 1 + Math.sin(this.t * 13) * 0.16;
    for (const u of this.b.units) {
      if (!u.alive || this.b.unitPos(u).distanceTo(this.at) > this.r) continue; const me = u === this.b.player, was = u.hp;
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.055 * dt); if (me && u.hp > u.maxHp * 0.6) u.tracks = u.jam = u.engine = u.breech = u.fire = u.loader = u.gunner = u.driver = 0;
      if (me && !this.told) { this.told = true; this.b.say('Pocket', was < u.maxHp * 0.98 ? 'Canteen! Stop here. It mends you, don’t ask me how.' : 'Canteen! Come back when we’re hurt. It mends you.'); }
    }
  }
}
/** what an old sergeant can't leave alone, on an open channel */
export const SOUP_TALK = ['I had a stock going FOUR HOURS. Four.', 'You put the pepper in LATE. Everybody saw.', 'Is that rosette in there with you? Is it?', 'It was a good soup. It was a VERY good soup. Load.', 'My mother liked mine.'];

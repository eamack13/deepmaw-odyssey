// The street under the sea (src/story/darkHour.ts): the Salt Steps go on down past the eighth, forty feet, to a lane with a blue
// door at the end of it. It's only ever there while the light's out. The lights come on in it one by one.
import * as THREE from 'three';
import * as K from './kit3d';
import { A } from './assets3d';
import { mulberry32 } from '../../engine/rng';
import { PersonModel, LOOKS } from './personModel';

export const DEEP = -12;
const Z0 = 18.35, STEPS = 27, RISE = 0.445, RUN = 0.85, LANE0 = Z0 + STEPS * RUN, DOOR_Z = 69;
const ease = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** where the bottom of the sea is */
export const seabed = (x: number, z: number) => { const s = (1 - ease(13, 34, Math.abs(x))) * (1 - ease(78, 118, z)) ; return THREE.MathUtils.lerp(-0.9, DEEP - 0.12, s); };
/** the floor of the street, for standing on */
export const laneFloor = (z: number) => z < Z0 ? -0.6 : z < LANE0 ? -0.95 - Math.floor((z - Z0) / RUN + 1) * RISE + 0.25 : DEEP;

/** wet sand, ribbed by the sea, with weed and shells in it */
function sandTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d')!, R = mulberry32(5); c.fillStyle = '#4a4a44'; c.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) for (const [o, col, w] of [[0, 'rgba(20,24,28,0.55)', 6], [6, 'rgba(120,122,112,0.4)', 3]] as [number, string, number][]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let x = -8; x <= 520; x += 8) { const q = y + o + Math.sin((x / 512) * Math.PI * 4 + y * 0.35) * 4 + Math.sin((x / 512) * Math.PI * 10 + y) * 1.6; if (x < 0) c.moveTo(x, q); else c.lineTo(x, q); } c.stroke(); }
  for (let i = 0; i < 700; i++) { c.fillStyle = ['rgba(28,58,44,0.5)', 'rgba(16,18,22,0.5)', 'rgba(170,165,150,0.35)'][i % 3]; c.beginPath(); c.ellipse(R() * 512, R() * 512, 1 + R() * 5, 1 + R() * 2, R() * 3, 0, 7); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 21); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class DrownedStreet {
  group = new THREE.Group(); private panes: { m: THREE.Object3D; at: number }[] = []; gran: PersonModel; mara: PersonModel; private lamp = new THREE.Vector3(0, DEEP + 3.2, DOOR_Z - 5);
  constructor(stone: (kind: string, tint: number) => THREE.Material) {
    const g = this.group, R = mulberry32(77); g.visible = false;
    // the bottom of the sea, and a street laid on it
    const bed = new THREE.PlaneGeometry(150, 120, 60, 48).rotateX(-Math.PI / 2); bed.translate(0, 0, 76); const p = bed.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), flat = Math.abs(x) < 4.2 ? 0 : 1; p.setY(i, seabed(x, z) + flat * (Math.sin(x * 1.3 + z * 0.7) * 0.16 + Math.sin(z * 1.9 - x * 0.6) * 0.12)); } bed.computeVertexNormals();
    const mud = new THREE.Mesh(bed, new THREE.MeshStandardMaterial({ map: sandTex(), color: 0x5a5a58, roughness: 0.93, metalness: 0 })); g.add(mud);
    const lane = new THREE.PlaneGeometry(7.4, DOOR_Z - LANE0 + 2, 1, 1).rotateX(-Math.PI / 2), uv = lane.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.9, uv.getY(i) * 6.4); const road = new THREE.Mesh(lane, A.alleyCobble()); road.position.set(0, DEEP + 0.02, (LANE0 + DOOR_Z) / 2); g.add(road);
    // the steps, going on
    const tread = new THREE.InstancedMesh(new THREE.BoxGeometry(7.2, 0.6, 0.95), stone('RockTrim', 0x9aa0b4), STEPS), m = new THREE.Matrix4(); for (let k = 0; k < STEPS; k++) { m.makeTranslation(0, -0.95 - (k + 1) * RISE, Z0 + (k + 0.5) * RUN); tread.setMatrixAt(k, m); } g.add(tread);
    for (const x of [-4, 4]) { const len = Math.hypot(STEPS * RUN, STEPS * RISE), w = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, len + 1), stone('Brick', 0x8f94a8)); w.position.set(x, -0.8 - (STEPS * RISE) / 2, Z0 + (STEPS * RUN) / 2); w.rotation.x = Math.atan2(STEPS * RISE, STEPS * RUN); g.add(w); }
    // what the Tide Gate was standing on all this time
    for (const x of [-2.55, 2.55]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.3, 12, 2.5), stone('Brick', 0x7a8094)); b.position.set(x, -6.4, 21.6); g.add(b); }
    // the houses: shut up tidy, with the weed on them
    const hs: [number, number, number, number][] = [[-1, 45.5, 2, 3.7], [1, 46.5, 1, 4.6], [-1, 50.6, 1, 4.8], [1, 52, 2, 3.7], [-1, 56, 2, 3.7], [1, 57.2, 1, 4.6], [-1, 61.4, 1, 4.6], [1, 62.6, 2, 3.7], [-1, 67, 2, 3.7], [1, 68, 1, 4.4]];
    hs.forEach(([side, z, storeys, w], i) => { const d = 4.4, h = K.facadeHouse({ w, d, storeys, roof: 'gable', seed: 40 + i * 3, lit: -3, door: i % 2 }); h.position.set(side * (3.75 + d / 2), DEEP, z); h.rotation.y = -side * Math.PI / 2; g.add(h); const cols = Math.max(1, Math.round(w / 2.2));
      for (let s = 0; s < storeys; s++) for (let c = 0; c < cols; c++) { if ((s === 0 && c === i % 2) || R() < 0.25) continue; this.pane(h, -w / 2 + (c + 0.5) * (w / cols), 1.1 + s * 3.4, d / 2 + 0.05, 0.8, 1.7, 0.12 + 0.6 * R() + (z - 45) * 0.004, i + s * 3 + c); } });
    // and hers, across the end
    const home = K.facadeHouse({ w: 5.2, d: 4.6, storeys: 1, roof: 'gable', seed: 9, lit: -3 }); home.position.set(0, DEEP, DOOR_Z + 2.3); home.rotation.y = Math.PI; g.add(home); this.pane(home, -1.55, 1.1, 2.36, 0.85, 1.7, 0.86, 4); this.pane(home, 1.55, 1.1, 2.36, 0.85, 1.7, 0.92, 7);
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.8), stone('RockTrim', 0xb0b4c4)); step.position.set(0, DEEP + 0.11, DOOR_Z - 0.35); g.add(step);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.75, 0.2), stone('RockTrim', 0xc0c4d4)); frame.position.set(0, DEEP + 1.5, DOOR_Z - 0.08); g.add(frame);
    const hall = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.3), new THREE.MeshBasicMaterial({ color: 0xffb860, fog: false })); hall.position.set(0, DEEP + 1.4, DOOR_Z - 0.2); hall.rotation.y = Math.PI; g.add(hall); this.panes.push({ m: hall, at: 0.8 });
    const leaf = new THREE.Group(), blue = new THREE.MeshStandardMaterial({ color: 0x3f78b8, roughness: 0.5 }), bd = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.3, 0.08), blue); bd.position.x = 0.62; leaf.add(bd); for (const y of [-0.55, 0.45]) { const pn = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.03), new THREE.MeshStandardMaterial({ color: 0x5a92cc, roughness: 0.5 })); pn.position.set(0.62, y, 0.05); leaf.add(pn); const pb = pn.clone(); pb.position.z = -0.05; leaf.add(pb); } const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd8a94a, metalness: 0.7, roughness: 0.3 })); knob.position.set(1.1, 0, -0.1); leaf.add(knob); leaf.position.set(0.64, DEEP + 1.4, DOOR_Z - 0.22); leaf.rotation.y = 0.5; g.add(leaf);
    // what the sea keeps in the road: weed, a boat, some barrels, somebody's bicycle shape of a rope
    for (let i = 0; i < 16; i++) { const w = K.seaweed(5, i + 3), s = R() < 0.5 ? -1 : 1, x = s * (10 + R() * 16), z = 42 + R() * 36; w.position.set(x, seabed(x, z), z); w.scale.setScalar(1.4 + R()); g.add(w); }
    for (const [x, z, r] of [[-2.9, 48.4, 0.2], [2.8, 55, 1.3], [-2.8, 63.9, 2.2]]) { const b = K.barrel(); b.position.set(x, DEEP, z); b.rotation.y = r; g.add(b); }
    // the people
    this.gran = new PersonModel({ ...LOOKS.brine, crab: false, hairColor: '#e4e0da', coat: '#5a5264', skirt: { length: 0.94, flare: 0.24, color: '#6a4a52' }, shawls: ['#8a9ab0', '#6a7a94'], scale: 0.88 } as typeof LOOKS.brine, 'brine'); this.mara = new PersonModel(LOOKS.mara, 'mara');
    for (const [q, x, z, h] of [[this.gran, 0.08, DOOR_Z - 0.75, Math.PI], [this.mara, -0.75, DOOR_Z - 2.15, 0.6]] as [PersonModel, number, number, number][]) { q.group.position.set(x, DEEP + (q === this.gran ? 0.22 : 0.02), z); q.group.rotation.y = h; g.add(q.group); q.loaded.catch(() => { /* nobody home */ }); }
  }
  private pane(h: THREE.Object3D, x: number, y: number, z: number, w: number, t: number, at: number, seed: number) { const o = K.lancetWindow(w, t, true, (seed % 9) + 1); o.position.set(x, y, z); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex('glow'), color: 0xffb050, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(3.4, 3.4, 1); gl.position.set(0, t / 2, 0.35); o.add(gl); h.add(o); this.panes.push({ m: o, at }); }
  /** k: how far the sea's gone; since: seconds since it had */
  update(k: number, since: number, dt: number, talking: string, light: THREE.PointLight, home: THREE.Vector3) {
    this.group.visible = k > 0.01; if (!this.group.visible) { return; } const on = since / 9; let n = 0; for (const p of this.panes) { p.m.visible = on > p.at; if (p.m.visible) n++; }
    // the great lamp's own light, borrowed while it's out: adding another would cost a hitch
    light.position.copy(this.lamp).add(this.group.position).sub(home); light.position.y -= 1.5; light.intensity = (n / this.panes.length) * 80; for (const [q, id] of [[this.gran, 'gran'], [this.mara, 'mara']] as [PersonModel, string][]) if (q.ready) q.update(dt, talking === id);
  }
}

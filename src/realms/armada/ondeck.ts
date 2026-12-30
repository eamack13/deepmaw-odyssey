// On foot aboard the Second Bell: the landing deck at sea, with the Captain at her rail, the lantern man on his box, somebody
// in the pickles, the chart table and a wall with six places for names. The ship really sails; the world goes by.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { Body, OrbitCam, World } from '../../engine/thirdPerson';
import { DiverModel, canvasTex, diverLook } from '../nexus/diverModel';
import { LOOKS, PersonModel } from '../nexus/personModel';
import { Battle, idle, type MissionDef } from '../../systems/armada/sim';
import { NAMES } from '../../systems/armada/state';
import { DECK_Y } from '../../systems/armada/deck';
import { SeaView } from './view';

const Y = DECK_Y + 0.03, X = 4.6, Z0 = -30, Z1 = -7.9;
export interface Spot { id: string; label: string; verb: string; x: number; z: number; r: number; top: number }
/** the sea between battles: nothing to win, now and then something floats by */
export const CRUISE: MissionDef = { id: 'cruise', n: 40, name: '', kind: '', blurb: '', mark: '', fog: 0.34, swell: 0.55, news: ['gulls', 'sail', 'bellbuoy', 'whale', 'boat', 'piano'], land: [{ kind: 'light', x: 640, z: 380, h: 0, t: 0 }, { kind: 'rock', x: -560, z: 220, h: 1, t: 0 }, { kind: 'arch', x: 60, z: 860, h: 0.4, t: 0 }], setup(b) { b.me.order = 1; b.me.v = 11; b.me.x = 180; b.me.z = -420; b.me.h = 0.35; for (let i = 0; i < 2; i++) b.add('ally', 0, 130 - i * 62, -560 - i * 122, 0.35, { name: '' }); }, tick() { /* nothing to win here */ }, marked: () => false };

const dye = (g: THREE.BufferGeometry, c: string) => { const q = g.index ? g.toNonIndexed() : g, n = q.getAttribute('position').count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; };
const box = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, ry = 0) => dye(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), c), cyl = (r0: number, r1: number, h: number, c: string, x: number, y: number, z: number, n = 14, rx = 0, rz = 0) => dye(new THREE.CylinderGeometry(r0, r1, h, n).rotateX(rx).rotateZ(rz).translate(x, y, z), c);

export class OnDeck {
  readonly b: Battle; readonly v: SeaView; readonly world = new World((x, z) => (Math.abs(x) < X && z > Z0 && z < Z1 ? Y : null)); readonly body = new Body(this.world); readonly cam = new OrbitCam(); spots: Spot[] = []; near: Spot | null = null;
  private root = new THREE.Group(); private diver: DiverModel; private folk: { id: string; m: PersonModel; face: number }[] = []; private acc = 0; private aim = new THREE.Vector3(); private eye = new THREE.Vector3(); private first = true; private lastStep = 0; private lantern: THREE.PointLight; private onStep?: () => void; said: { text: string; t: number } | null = null; private drag = false; private evDown; private evMove; private evUp;
  constructor(private D: DeepAPI, s: GameState, o: { reduced: boolean; onStep?: () => void }) {
    this.onStep = o.onStep; const done = !!s.odyssey.flags.lettingGo; this.b = new Battle({ ...CRUISE, fog: done ? 0.1 : 0.34 }, 'calm', s.armada.up, 1 + s.armada.patrols + Object.keys(s.armada.won).length);
    this.v = new SeaView(this.b, s.settings.quality, { reduced: o.reduced, sky: done ? 'grey' : 'mist' }); this.v.shot = 'free'; this.v.stand.set(0, 6.6, -26.2); this.v.parked = true; this.v.onFree = (c, dt) => this.look(c, dt);
    this.furnish(s); this.v.me.m.group.add(this.root);
    this.diver = new DiverModel(diverLook(s)); this.root.add(this.diver.group);
    const put = (id: string, look: keyof typeof LOOKS, x: number, z: number, face: number, y = Y) => { const m = new PersonModel(LOOKS[look], 'deck_' + id); m.group.position.set(x, y, z); m.group.rotation.y = face; this.root.add(m.group); this.folk.push({ id, m, face }); };
    put('ilse', 'harrow', -3.85, -15.6, -Math.PI / 2); this.spot('ilse', 'Captain Harrow', 'talk', -3.85, -15.6, 1.9); this.solid(-3.85, -15.6, 0.5, 0.5);
    put('lamps', 'hand', 5.6, -24.5, -Math.PI / 2, DECK_Y - 0.02); this.spot('lamps', 'The lantern man', 'talk', 4.2, -23.6, 1.7, 2.6);
    if (s.odyssey.flags.cassAboard) { put('cassius', 'cass', 3.6, -17.4, -Math.PI / 2 - 0.4); this.spot('cassius', 'Cass', 'talk', 3.6, -17.4, 1.7); this.solid(3.6, -17.4, 0.5, 0.5); }
    this.lantern = new THREE.PointLight(0xffc27a, 14, 11, 2); this.lantern.position.set(2.5, Y + 2.1, -9.3); this.root.add(this.lantern);
    this.body.place(0.4, -20.5, Y); this.body.heading = Math.PI * 1.2; this.cam.yaw = 0.55; this.cam.pitch = 0.2; this.cam.dist = 6.4;
    this.evDown = (e: PointerEvent) => { if (e.button === 0) this.cam.down(e.clientX, e.clientY); }; this.evMove = (e: PointerEvent) => this.cam.move(e.clientX, e.clientY); this.evUp = () => { this.drag = this.cam.up() || this.drag; }; addEventListener('pointerdown', this.evDown); addEventListener('pointermove', this.evMove); addEventListener('pointerup', this.evUp);
  }
  private spot(id: string, label: string, verb: string, x: number, z: number, r: number, top = 2.2) { this.spots.push({ id, label, verb, x, z, r, top }); }
  private solid(x: number, z: number, w: number, d: number, h = 2) { this.world.box(x, z, w, d, Y - 0.1, Y + h); }
  private furnish(s: GameState) {
    const G: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], wood = '#6a5238', dark = '#3a2c20', brass = '#a8894a', iron = '#38424a';
    // a rope rail, rigged for the evening
    for (const q of [1, -1]) { const x = q * 4.62; let was: number | null = null; for (let z = Z0 + 0.4; z <= Z1; z += 2.45) { G.push(cyl(0.035, 0.045, 1.05, iron, x, Y + 0.52, z, 8), cyl(0.06, 0.06, 0.06, brass, x, Y + 1.06, z, 8)); if (was != null) for (const h of [0.98, 0.56]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, Y + h, was), new THREE.Vector3(x, Y + h - 0.2, (was + z) / 2), new THREE.Vector3(x, Y + h, z)); G.push(dye(new THREE.TubeGeometry(c, 8, 0.018, 5), '#a89a7c')); } was = z; } }
    // the chart table, its lamp, its charts and a cup nobody admits to
    const tx = 2.5, tz = -9.3; G.push(box(2.3, 0.09, 1.25, wood, tx, Y + 0.9, tz), box(2.1, 0.3, 1.05, dark, tx, Y + 0.72, tz)); for (const a of [1, -1]) for (const c of [1, -1]) G.push(box(0.1, 0.9, 0.1, dark, tx + a * 1.0, Y + 0.45, tz + c * 0.5)); G.push(cyl(0.05, 0.05, 0.9, wood, tx + 0.7, Y + 1.0, tz + 0.42, 10, 0, Math.PI / 2), cyl(0.05, 0.05, 0.7, '#c8b890', tx + 0.6, Y + 1.0, tz + 0.3, 10, 0, Math.PI / 2 + 0.2), cyl(0.05, 0.04, 0.1, '#e0dcd0', tx - 0.86, Y + 1.0, tz + 0.36, 12), cyl(0.03, 0.03, 1.5, iron, tx + 1.0, Y + 1.6, tz + 0.5, 8), cyl(0.02, 0.02, 1.0, iron, tx + 0.52, Y + 2.32, tz + 0.5, 6, 0, Math.PI / 2), cyl(0.05, 0.13, 0.13, brass, tx, Y + 2.22, tz + 0.42)); glow.push(dye(new THREE.SphereGeometry(0.075, 12, 8).translate(tx, Y + 2.14, tz + 0.42), '#ffd9a0')); this.solid(tx, tz, 2.4, 1.35);
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95), new THREE.MeshStandardMaterial({ map: canvasTex(512, 324, (g, R) => { g.fillStyle = '#d8cca8'; g.fillRect(0, 0, 512, 324); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(90,60,30,${R() * 0.05})`; g.fillRect(R() * 512, R() * 324, 6 + R() * 40, 1 + R() * 4); } g.strokeStyle = 'rgba(60,80,96,0.45)'; for (let i = 0; i < 9; i++) { g.beginPath(); for (let a = 0; a < 6.4; a += 0.2) g.lineTo(360 + Math.cos(a) * (20 + i * 17) * (1 + 0.16 * Math.sin(a * 3 + i * 0.3)), 120 + Math.sin(a) * (14 + i * 14)); g.stroke(); } g.strokeStyle = '#7a1f2a'; g.lineWidth = 2; g.setLineDash([8, 5]); g.beginPath(); g.moveTo(40, 280); g.bezierCurveTo(140, 260, 180, 120, 330, 130); g.stroke(); g.setLineDash([]); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(40,40,50,0.7)'; g.font = '11px serif'; g.fillText(String(Math.floor(4 + R() * 90)), R() * 500, R() * 315); } }, 5), roughness: 0.95 })); chart.rotation.set(-Math.PI / 2, 0, Math.PI + 0.06); chart.position.set(tx - 0.12, Y + 0.952, tz - 0.05); chart.receiveShadow = true; this.root.add(chart); this.spot('chart', 'The chart table', 'choose a course', tx, tz - 1.1, 1.8, 2.7);
    // the wall with six places
    const nx = -1.4, nz = -8.05; G.push(box(3.0, 1.7, 0.1, dark, nx, Y + 1.55, nz), box(3.2, 0.12, 0.16, wood, nx, Y + 2.44, nz), box(3.2, 0.12, 0.16, wood, nx, Y + 0.68, nz), box(0.12, 2.4, 0.14, wood, nx - 1.55, Y + 1.2, nz), box(0.12, 2.4, 0.14, wood, nx + 1.55, Y + 1.2, nz)); this.solid(nx, nz, 3.3, 0.4);
    NAMES.forEach((n, i) => { const got = s.armada.names.includes(n.id), x = nx + 0.72 - (i % 2) * 1.44, y = Y + 2.08 - Math.floor(i / 2) * 0.53, m = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.4), new THREE.MeshStandardMaterial(got ? { map: canvasTex(384, 124, (g) => { g.fillStyle = '#b8954e'; g.fillRect(0, 0, 384, 124); g.strokeStyle = '#6a4f22'; g.lineWidth = 5; g.strokeRect(9, 9, 366, 106); g.fillStyle = '#3a2810'; g.textAlign = 'center'; g.font = '700 38px Georgia, serif'; g.fillText(n.name.toUpperCase(), 192, 60, 340); g.font = '600 25px Georgia, serif'; g.fillText(n.post.toUpperCase(), 192, 96, 340); }), metalness: 0.7, roughness: 0.42 } : { color: '#2a2018', roughness: 1 })); m.position.set(x, y, nz - 0.055); m.rotation.y = Math.PI; this.root.add(m); if (!got) for (const q of [1, -1]) G.push(cyl(0.014, 0.014, 0.03, brass, x + q * 0.54, y, nz - 0.06, 8, Math.PI / 2)); }); this.spot('names', 'The wall', 'read', nx, nz - 1, 1.6, 3);
    // the stores: crates, a bench of tools, the pickles
    const cx = 3.7, cz = -13.4; G.push(box(1.3, 0.86, 1.9, '#5a4a34', cx, Y + 0.43, cz), box(1.36, 0.07, 1.96, dark, cx, Y + 0.89, cz), box(0.9, 0.62, 0.9, '#6a5a40', cx + 0.12, Y + 1.23, cz + 0.4, 0.2), box(0.1, 0.05, 0.6, iron, cx - 0.35, Y + 0.95, cz - 0.4, 0.5), cyl(0.09, 0.09, 0.34, '#8a3a2a', cx - 0.1, Y + 1.09, cz - 0.6, 12), cyl(0.2, 0.2, 0.1, '#7a6a4a', cx + 0.3, Y + 0.97, cz - 0.55, 14)); this.solid(cx, cz, 1.5, 2.1, 1.6); this.spot('stores', 'Stores and fittings', 'look', cx - 0.9, cz, 1.6, 2.2);
    for (const [x, z, r] of [[3.9, -16.2, 0.42], [4.05, -18.5, 0.4]]) { G.push(cyl(r, r * 0.86, 0.5, '#6a4c2c', x, Y + 0.72, z, 18), cyl(r * 0.86, r, 0.5, '#6a4c2c', x, Y + 0.25, z, 18)); for (const h of [0.14, 0.5, 0.84]) G.push(cyl(r * 1.02 - Math.abs(h - 0.5) * 0.1, r * 1.02 - Math.abs(h - 0.5) * 0.1, 0.06, iron, x, Y + h, z, 18)); this.solid(x, z, r * 1.9, r * 1.9, 1); }
    // the boat home: davits, a ladder, a lamp
    const bx = -4.3, bz = -22.6; G.push(cyl(0.06, 0.06, 2.2, iron, bx, Y + 1.1, bz - 0.9, 8), cyl(0.06, 0.06, 2.2, iron, bx, Y + 1.1, bz + 0.9, 8), cyl(0.05, 0.05, 1.3, iron, bx - 0.6, Y + 2.2, bz - 0.9, 8, 0, Math.PI / 2), cyl(0.05, 0.05, 1.3, iron, bx - 0.6, Y + 2.2, bz + 0.9, 8, 0, Math.PI / 2), box(0.95, 0.42, 3.4, '#5a4632', bx - 1.25, Y + 0.7, bz), box(0.75, 0.1, 3.1, '#8a7452', bx - 1.25, Y + 0.93, bz), cyl(0.015, 0.015, 1.4, '#a89a7c', bx - 1.2, Y + 1.5, bz - 0.9, 5), cyl(0.015, 0.015, 1.4, '#a89a7c', bx - 1.2, Y + 1.5, bz + 0.9, 5), cyl(0.09, 0.11, 0.2, brass, bx + 0.05, Y + 2.1, bz - 0.9, 10)); glow.push(dye(new THREE.SphereGeometry(0.07, 10, 8).translate(bx + 0.05, Y + 1.96, bz - 0.9), '#ffd9a0')); this.solid(bx + 0.1, bz - 0.9, 0.3, 0.3); this.solid(bx + 0.1, bz + 0.9, 0.3, 0.3); this.spot('home', 'The boat to the pier', 'go ashore', bx + 0.6, bz, 1.5, 2.6);
    // the paper plane's chocks and its place
    this.solid(0, -26.2, 1.3, 6.2, 3); this.solid(0, -26, 8.8, 1.5, 0.6); for (const q of [1, -1]) G.push(box(0.3, 0.16, 0.2, '#7a5230', q * 0.85, Y + 0.08, -24.9)); if (!s.odyssey.flags.armadaPaper) { this.v.parked = false; }
    const g = mergeGeometries(G)!; g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.05 })); m.castShadow = m.receiveShadow = true; this.root.add(m); this.root.add(new THREE.Mesh(mergeGeometries(glow)!, new THREE.MeshBasicMaterial({ vertexColors: true })));
  }
  ready() { return Promise.all([this.diver.loaded, ...this.folk.map((f) => f.m.loaded)]); }
  /** walk, look, find what is near; returns what you chose to use */
  update(dt: number, busy: string | null, free: boolean): string | null {
    const { D, b, v, body, cam } = this, I = D.Input, K = I.keys, P = I.pressed; this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; v.before(); const c = idle(); c.rud = 0.07; b.t < 1e9 && b.update(1 / 60, c); for (const e of b.ev) if (e.k === 'call' && !e.text.startsWith('Smoke')) this.said = { text: e.text, t: 0 }; b.ev.length = 0; } if (this.said && (this.said.t += dt) > 5) this.said = null;
    let use: string | null = null, mx = 0, mz = 0; if (free) {
      const f = (K['KeyW'] || (K['ArrowUp'] && K['ShiftLeft']) ? 1 : 0) - (K['KeyS'] ? 1 : 0), r = (K['KeyD'] ? 1 : 0) - (K['KeyA'] ? 1 : 0), steer = cam.keys(dt, K); if (I.wheel) { cam.zoom(I.wheel * 0.01); I.wheel = 0; } if (f || r) [mx, mz] = cam.moveDir(f, r); else void steer; if (!steer && !cam.dragging && (f || r)) { let d = body.heading + Math.PI - cam.yaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; if (Math.abs(d) < 2.4) cam.yaw += d * Math.min(1, dt * 0.8); }
      this.near = this.spots.map((s) => ({ s, d: Math.hypot(s.x - body.x, s.z - body.z) })).filter((q) => q.d < q.s.r + 0.35).sort((p, q) => p.d - q.d)[0]?.s ?? null; const clicks = I.clicks.splice(0); if (this.near && (P['KeyE'] || P['Enter'])) use = this.near.id; else if (clicks.length && !this.drag) for (const s of this.spots) { const q = this.screen(s); if (q && Math.abs(q.x - clicks[0].x) < 100 && Math.abs(q.y - clicks[0].y) < 70) { if (Math.hypot(s.x - body.x, s.z - body.z) < 5.5) use = s.id; } } if (!I.mdown) this.drag = false;
    } else this.near = null;
    const ev = body.step(dt, mx, mz, false, 3.4); void ev; if (body.moving && body.walk - this.lastStep > 3.1) { this.lastStep = body.walk; this.onStep?.(); }
    this.diver.group.position.set(body.x, body.y, body.z); this.diver.group.rotation.y = body.heading; this.diver.update(dt, { moving: body.moving, speed: body.moving ? 3.4 : 0, air: false, talking: false });
    for (const f of this.folk) { const talking = busy === f.id, d = Math.hypot(f.m.group.position.x - body.x, f.m.group.position.z - body.z); let want = f.face; if (talking || (d < 2.6 && f.id !== 'ilse')) want = Math.atan2(body.x - f.m.group.position.x, body.z - f.m.group.position.z); let q = want - f.m.group.rotation.y; while (q > Math.PI) q -= 6.2832; while (q < -Math.PI) q += 6.2832; f.m.group.rotation.y += q * Math.min(1, dt * 4); f.m.update(dt, talking); }
    return use;
  }
  /** turn to somebody and frame the two of you */
  face(id: string) { const s = this.spots.find((q) => q.id === id); if (s) { this.body.heading = Math.atan2(s.x - this.body.x, s.z - this.body.z); this.cam.yaw = this.body.heading + Math.PI + 0.75; this.cam.pitch = 0.12; this.cam.dist = 4.4; } }
  private look(c: THREE.PerspectiveCamera, dt: number) {
    const B = this.body, C = this.cam, m = this.v.me.m.group.matrixWorld; let [x, y, z] = C.position(B.x, B.y, B.z); const L = C.lookAt(B.x, B.y, B.z), zmax = -8.5; if (z > zmax) { const u = Math.max(0.15, Math.min(1, (zmax - B.z) / (z - B.z))); x = B.x + (x - B.x) * u; y = Math.max(B.y + 1.7, B.y + 1.5 + (y - B.y - 1.5) * u + (1 - u) * 0.7); z = B.z + (z - B.z) * u; }
    const e = new THREE.Vector3(x, y, z), l = new THREE.Vector3(...L), k = this.first ? 1 : 1 - Math.exp(-dt * 9); this.first = false; this.eye.lerp(e, k); this.aim.lerp(l, k); c.position.copy(this.eye).applyMatrix4(m); c.up.set(0, 1, 0); c.lookAt(this.aim.clone().applyMatrix4(m)); if (Math.abs(c.fov - 52) > 0.1) c.fov = 52; c.updateMatrixWorld();
  }
  screen(s: { x: number; z: number; top: number }) { const V = this.D.V, p = new THREE.Vector3(s.x, Y + s.top, s.z).applyMatrix4(this.v.me.m.group.matrixWorld), q = this.v.screen(p.x, p.y, p.z); return q.front ? { x: q.x * V.w, y: q.y * V.h } : null; }
  render(dt: number, aspect: number) { this.v.update(dt, this.acc * 60, aspect); this.v.render(dt); }
  dispose() { removeEventListener('pointerdown', this.evDown); removeEventListener('pointermove', this.evMove); removeEventListener('pointerup', this.evUp); this.v.dispose(); }
}

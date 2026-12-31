// A place you can walk round in: the Diver, the people in it, the things you can use, and a camera that stays out of the walls.
// The Lens Chamber and every Era are built on this (docs/worlds/refraction.md, 3 and 4).
import * as THREE from 'three';
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { Body, OrbitCam, World } from '../../engine/thirdPerson';
import { DiverModel, diverLook } from '../nexus/diverModel';
import { LOOKS, PersonModel, type PersonSpec } from '../nexus/personModel';

export interface Spot { id: string; label: string; verb: string; x: number; z: number; y?: number; r: number; top?: number; hide?: () => boolean }
export interface Folk { cast?: boolean; id: string; m: PersonModel; face: number; still?: boolean; walk?: [number, number][]; at?: number }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Place {
  readonly scene = new THREE.Scene(); readonly eye3 = new THREE.PerspectiveCamera(52, 1.6, 0.1, 900); readonly world: World; readonly body: Body; readonly cam = new OrbitCam(); readonly diver: DiverModel; readonly folk: Folk[] = []; spots: Spot[] = []; near: Spot | null = null;
  /** look over there instead of at the Diver (a crane shot, the rose window); null gives the camera back */
  shot: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; k?: number } | null = null;
  speed = 4.4; onStep: (() => void) | null = null; protected t = 0;
  private eye = new THREE.Vector3(); private aim = new THREE.Vector3(); private first = true; private lastStep = 0; private dragged = false;
  private down = (e: PointerEvent) => { if (e.button === 0) this.cam.down(e.clientX, e.clientY); }; private move = (e: PointerEvent) => this.cam.move(e.clientX, e.clientY); private up = () => { this.dragged = this.cam.up() || this.dragged; };
  constructor(protected D: DeepAPI, protected s: GameState, floor: (x: number, z: number) => number | null) {
    this.world = new World(floor); this.body = new Body(this.world); this.diver = new DiverModel(diverLook(s)); this.scene.add(this.diver.group); this.cam.dist = 6.6; this.cam.pitch = 0.26;
    addEventListener('pointerdown', this.down); addEventListener('pointermove', this.move); addEventListener('pointerup', this.up);
  }
  put(id: string, look: string | PersonSpec, x: number, z: number, face: number, y?: number, solid = true): Folk {
    const m = new PersonModel(typeof look === 'string' ? LOOKS[look] : look, 'ref_' + id), h = y ?? this.world.floorAt(x, z) ?? 0; m.group.position.set(x, h, z); m.group.rotation.y = face; this.scene.add(m.group); const f: Folk = { id, m, face }; this.folk.push(f); if (solid) this.world.box(x, z, 0.55, 0.55, h - 0.1, h + 2); return f;
  }
  spot(id: string, label: string, verb: string, x: number, z: number, r = 1.8, top = 2.3, hide?: () => boolean) { this.spots.push({ id, label, verb, x, z, y: this.world.floorAt(x, z) ?? 0, r, top, hide }); }
  start(x: number, z: number, heading: number) { this.body.place(x, z); this.body.heading = heading; this.cam.yaw = heading + Math.PI; this.first = true; }
  cut() { this.first = true; }
  ready(): Promise<unknown> { return Promise.all([this.diver.loaded, ...this.folk.map((f) => f.m.loaded)]); }
  /** walk, look, find what is near; gives back the id of what you chose to use */
  walk(dt: number, free: boolean, busy: string | null = null): string | null {
    const I = this.D.Input, K = I.keys, P = I.pressed, { body, cam } = this; this.t += dt; let use: string | null = null, mx = 0, mz = 0, jump = false;
    if (free) {
      const f = (K['KeyW'] ? 1 : 0) - (K['KeyS'] ? 1 : 0), r = (K['KeyD'] ? 1 : 0) - (K['KeyA'] ? 1 : 0), steer = cam.keys(dt, K); if (I.wheel) { cam.zoom(I.wheel * 0.01); I.wheel = 0; } if (f || r) [mx, mz] = cam.moveDir(f, r);
      if (!steer && !cam.dragging && (f || r)) { const d = wrap(body.heading + Math.PI - cam.yaw); if (f >= 0) cam.yaw += d * Math.min(1, dt * (f ? 1 : 0.6)); } jump = !!P['Space']; P['Space'] = false;
      this.near = this.spots.filter((q) => !q.hide?.()).map((q) => ({ q, d: Math.hypot(q.x - body.x, q.z - body.z) + Math.abs((q.y ?? 0) - body.y) * 0.6 })).filter((q) => q.d < q.q.r + 0.35).sort((a, b) => a.d - b.d)[0]?.q ?? null;
      const clicks = I.clicks.splice(0); if (this.near && (P['KeyE'] || P['Enter'])) use = this.near.id; else if (this.near && clicks.length && !this.dragged) { const p = this.screen(this.near); if (p && Math.hypot(p.x - clicks[0].x, p.y - clicks[0].y) < 100) use = this.near.id; } if (use) P['KeyE'] = P['Enter'] = false;
    } else this.near = null; this.dragged = false;
    const e = body.step(dt, mx, mz, jump, this.speed * (K['ShiftLeft'] && free ? 1.4 : 1)); if (body.moving && body.grounded && body.walk - this.lastStep > 3.1) { this.lastStep = body.walk; this.onStep?.(); } void e;
    this.diver.group.position.set(body.x, body.y, body.z); this.diver.group.rotation.y = body.heading; this.diver.update(dt, { moving: body.moving, speed: body.moving ? this.speed : 0, air: !body.grounded, talking: false });
    for (const f of this.folk) { const g = f.m.group, talking = busy === f.id, d = Math.hypot(g.position.x - body.x, g.position.z - body.z); let want = f.face; if (!f.still && (talking || d < 2.8)) want = Math.atan2(body.x - g.position.x, body.z - g.position.z); g.rotation.y += wrap(want - g.rotation.y) * Math.min(1, dt * 5); const cast = d < 15 || talking; if (f.cast !== cast) { f.cast = cast; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = cast; }); } if (g.visible) f.m.update(dt, talking); }
    return use;
  }
  /** turn to somebody and frame the two of you */
  face(id: string) { const q = this.spots.find((x) => x.id === id) ?? this.folk.filter((f) => f.id === id).map((f) => ({ x: f.m.group.position.x, z: f.m.group.position.z }))[0]; if (!q) return; const B = this.body; B.heading = Math.atan2(q.x - B.x, q.z - B.z); let best = 0.8, room = -1; for (const a of [0.8, -0.8, 1.2, -1.2, 0.45, -0.45]) { const r = this.clear(B.heading + Math.PI + a, 0.14, 4.6); if (r > room + 0.3) { room = r; best = a; } } this.cam.yaw = B.heading + Math.PI + best; this.cam.pitch = 0.14; this.cam.dist = 4.6; }
  /** how far back the camera can go before something is in the way */
  private clear(yaw: number, pitch: number, dist: number) {
    const B = this.body, y0 = B.y + 1.5, h = Math.cos(pitch), v = Math.sin(pitch); for (let d = 0.6; d <= dist; d += 0.25) { const x = B.x + Math.sin(yaw) * h * d, z = B.z + Math.cos(yaw) * h * d, y = y0 + v * d; for (const [ox, oz] of [[0, 0], [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]]) for (const b of this.world.near(x + ox, z + oz)) if (b.tag !== 'barrier' && b.tag !== 'thin' && x + ox > b.x0 && x + ox < b.x1 && z + oz > b.z0 && z + oz < b.z1 && y > b.y0 - 0.2 && y < b.y1 + 0.2) return Math.max(1.1, d - 0.35); } return dist;
  }
  /** a round room keeps the camera inside it */ protected round = 1e9;
  look(dt: number, aspect: number) {
    const B = this.body, C = this.cam, c = this.eye3; let e: THREE.Vector3, l: THREE.Vector3, fov = 52, k = 9;
    if (this.shot) { e = this.shot.pos; l = this.shot.look; fov = this.shot.fov; k = this.shot.k ?? 3; } else { const p = Math.max(0.06, C.pitch), room = this.clear(C.yaw, p, C.dist), was = C.dist; C.dist = room; e = new THREE.Vector3(...C.position(B.x, B.y, B.z)); l = new THREE.Vector3(...C.lookAt(B.x, B.y, B.z)); C.dist = was; if (room < was - 0.1) k = 16; const r = Math.hypot(e.x, e.z); if (r > this.round) { e.x *= this.round / r; e.z *= this.round / r; e.y += (r - this.round) * 0.25; } }
    const a = this.first ? 1 : 1 - Math.exp(-dt * k); this.first = false; this.eye.lerp(e, a); this.aim.lerp(l, a); c.position.copy(this.eye); c.lookAt(this.aim); c.fov += (fov - c.fov) * a; c.aspect = aspect; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.diver.group.visible = !this.shot ? c.position.distanceTo(new THREE.Vector3(B.x, B.y + 1.4, B.z)) > 0.9 : true;
  }
  screen(q: { x: number; z: number; y?: number; top?: number }) { const p = new THREE.Vector3(q.x, (q.y ?? 0) + (q.top ?? 2.2), q.z).project(this.eye3), V = this.D.V; return p.z < 1 && p.z > -1 ? { x: (p.x * 0.5 + 0.5) * V.w, y: (0.5 - p.y * 0.5) * V.h } : null; }
  dispose() {
    removeEventListener('pointerdown', this.down); removeEventListener('pointermove', this.move); removeEventListener('pointerup', this.up);
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); }); this.scene.clear();
  }
}

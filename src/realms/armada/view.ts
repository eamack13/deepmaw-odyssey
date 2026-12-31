// The Grey Armada, drawn: the sea and the sky, every ship riding the same waves the rules use, the guns that turn, shells you
// can follow with your eye, water going up where they land, smoke that lies along the wind, lamps and searchlights.
import * as THREE from 'three';
import { getGL } from '../../engine/gl';
import { mulberry32 } from '../../engine/rng';
import { ride, seaY } from '../../systems/armada/sea';
import { SHIPS, wrap, type ShipType } from '../../systems/armada/ships';
import { TURRET_AT } from '../../systems/armada/deck';
import type { Battle, Ev, Ship } from '../../systems/armada/sim';
import { Fx, rnd, V0 } from './own/irontide-war-fx';
import { N as TN, type Terrain } from './own/irontide-war-terrain';
import { Picture } from './own/irontide-war-picture';
import { makePlane, type PlaneModel } from './own/irontide-war-models';
import { CLOTH, buildShip, haloTex, type ShipModel } from './hulls';
import { buildProp, type PropModel } from './props';
import { HULLS, Lamps, Plumes, SKIES, Wakes, Water, type SkyId } from './water';

export type Shot = 'orbit' | 'plane' | 'walk' | 'free';
export interface Pose { x: number; y: number; z: number; h: number; pitch: number; roll: number }
interface Body { s: Ship; m: ShipModel; px: number; pz: number; ph: number; pose: Pose; smoke: number; burn: number; list: number; kick: number }
const AMBER = new THREE.Color(1, 0.66, 0.28), WHITE = new THREE.Color(0.9, 0.96, 1), GREENISH = new THREE.Color(0.5, 1, 0.8), RED = new THREE.Color(1, 0.22, 0.12);
const ease = (dt: number, k: number) => 1 - Math.exp(-dt * k), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const flatland = (): Terrain => ({ seed: 1, h: new Float32Array(TN * TN), river: [], waterY: 0, road: [], villages: [], bridges: [], forest: new Float32Array(TN * TN), splat: new Float32Array(TN * TN * 4), plots: [] } as unknown as Terrain);

export class SeaView {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(55, 1, 0.5, 6000); readonly water: Water; readonly fx: Fx; readonly wakes: Wakes; readonly plumes: Plumes; readonly lamps: Lamps; readonly pic: Picture | null;
  bodies = new Map<number, Body>(); private propsM = new Map<object, { m: PropModel; g: THREE.Group }>(); private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private env: THREE.Texture | null = null; private propI = 0;
  /** where the camera looks: round the ship, up and down, how far off; `yaw` is measured from the bow */
  yaw = 0; pitch = 0.2; dist = 74; shot: Shot = 'orbit'; private camP = new THREE.Vector3(); private look = new THREE.Vector3(); private shake = 0; private first = true; fov = 55; private night: boolean; readonly skyId: SkyId;
  private plane: PlaneModel; private planeP = new THREE.Vector3(); private planeQ = new THREE.Quaternion(); private shells = new Map<object, number>(); private beams: THREE.Mesh; private beamN = 0; private beamM: THREE.InstancedMesh; private gulls: PlaneModel[] = []; private flash = 0; private T = 0; private oldFog = 0; private rain: THREE.LineSegments | null = null; private smokeT = 0; private bombM: THREE.InstancedMesh; calm = false; torn = 0;
  /** a sound happened: what, how far off (metres), how big */
  onSound?: (what: string, x: number, z: number, size: number) => void;
  constructor(readonly b: Battle, readonly q: 'low' | 'medium' | 'high', o: { reduced?: boolean; sky?: SkyId } = {}) {
    this.calm = !!o.reduced; const id = (this.skyId = o.sky ?? (b.def.night ? 'night' : (b.def.fog ?? 0) > 0.45 ? 'mist' : 'grey')), w = SKIES[id], fog = b.def.fog ?? 0.2, S = this.scene, G = getGL().renderer; this.night = !!w.night;
    S.fog = new THREE.FogExp2(w.haze as number, 0.00042 + fog * 0.0021); this.oldFog = (S.fog as THREE.FogExp2).density;
    this.water = new Water(w, Math.min(1, fog * 1.15), q !== 'low', b.def.swell ?? 1, (dome) => this.lightFrom(dome)); S.add(this.water.mesh, this.water.dome);
    this.sun = new THREE.DirectionalLight(w.sunC, w.sunI * 1.5); this.sun.position.set(...w.sun).normalize().multiplyScalar(240); this.sun.castShadow = q !== 'low'; this.sun.shadow.mapSize.setScalar(q === 'high' ? 2048 : 1024); Object.assign(this.sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 20, far: 480 }); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.08; S.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(w.hemi[0], w.hemi[1], w.hemi[2]); S.add(this.hemi); S.environmentIntensity = w.env;
    this.fx = new Fx(S, flatland()); this.fx.columns = false; this.fx.light(this.sun.position.clone().normalize(), new THREE.Color(w.sunC).multiplyScalar(w.sunI * 0.32), new THREE.Color(w.hemi[0]).multiplyScalar(w.hemi[2] * (this.night ? 0.35 : 0.62)));
    this.wakes = new Wakes(this.water); this.plumes = new Plumes(this.water); this.lamps = new Lamps(haloTex()); S.add(this.wakes.mesh, this.plumes.mesh, this.lamps.mesh);
    this.pic = q === 'low' ? null : new Picture(q, 'agx'); if (this.pic) { this.pic.aoK = 0.65; }
    this.plane = makePlane(false); this.plane.group.visible = false; S.add(this.plane.group);
    // searchlight beams: one drawing for them all
    const bg = new THREE.ConeGeometry(1, 1, 28, 1, true); bg.translate(0, -0.5, 0); bg.rotateX(-Math.PI / 2); this.beamM = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: this.night ? 0.2 : 0.05 } }, vertexShader: 'varying float vA; varying vec3 vN; varying vec3 vE; void main(){ vA = position.z; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normalize(vec3(position.xy, 0.0))); vE = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float k; varying float vA; varying vec3 vN; varying vec3 vE; void main(){ float r = abs(dot(normalize(vN), vE)); float a = pow(clamp(1.0 - vA, 0.0, 1.0), 1.7) * pow(clamp(r, 0.0, 1.0), 1.6) * k * smoothstep(0.0, 0.01, vA); gl_FragColor = vec4(vec3(0.95, 0.96, 0.9) * a, a); }' }), 12); this.beamM.frustumCulled = false; this.beamM.count = 0; this.beamM.renderOrder = 5; S.add(this.beamM); this.beams = this.beamM;
    this.bombM = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.35, 1.3, 4, 10), new THREE.MeshStandardMaterial({ color: '#d8d0b8', roughness: 0.8 }), 8); this.bombM.count = 0; this.bombM.frustumCulled = false; S.add(this.bombM);
    if ((b.def.swell ?? 1) >= 0.9 && !this.calm) this.makeRain(); this.sync(0, 1); this.yaw = 0;
  }
  private makeRain() { const n = this.q === 'high' ? 1400 : 800, P = new Float32Array(n * 6), E = Float32Array.from({ length: n * 2 }, (_, i) => i % 2), R = mulberry32(3); for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 90, y = R() * 50, z = (R() - 0.5) * 90; P.set([x, y, z, x, y, z], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.BufferAttribute(E, 1)); this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uH: { value: new THREE.Color(SKIES[this.skyId].haze) } }, vertexShader: 'uniform float uT; uniform vec3 uC; attribute float aE; varying float vA; void main(){ vec3 p = position; p.y -= uT * 34.0; p.x -= uT * 4.0; vec3 o = p - uC; o.xz = mod(o.xz + 45.0, 90.0) - 45.0; o.y = mod(o.y + 25.0, 50.0) - 25.0; o += aE * vec3(0.12, 1.1, 0.05); vA = smoothstep(45.0, 20.0, length(o.xz)) * smoothstep(13.0, 24.0, length(o.xz)); gl_Position = projectionMatrix * viewMatrix * vec4(o + uC, 1.0); }', fragmentShader: 'uniform vec3 uH; varying float vA; void main(){ gl_FragColor = vec4(uH * 1.3 + 0.05, vA * 0.2); }' })); this.rain.frustumCulled = false; this.scene.add(this.rain); }
  /** the sky lights the steel */
  private lightFrom(dome: THREE.Mesh) { const m = (dome.material as THREE.ShaderMaterial).clone(); (m.uniforms.tSky as THREE.IUniform).value = (dome.material as THREE.ShaderMaterial).uniforms.tSky.value; m.uniforms.uEnv.value = 1; m.toneMapped = false; const s = new THREE.Scene(), o = new THREE.Mesh(dome.geometry, m); o.frustumCulled = false; s.add(o); const pm = new THREE.PMREMGenerator(getGL().renderer); this.env?.dispose(); this.env = pm.fromScene(s, 0, 1, 5000).texture; this.scene.environment = this.env; m.dispose(); pm.dispose(); }

  // ---------------------------------------------------------------- where everything stands
  get me() { return this.bodies.get(this.b.me.id)!; }
  /** before each step of the rules: remember where things were */
  before() { for (const o of this.bodies.values()) { o.px = o.s.x; o.pz = o.s.z; o.ph = o.s.h; } }
  private sync(dt: number, a: number) {
    const b = this.b, k = b.def.swell ?? 1, t = this.T; for (const s of b.ships) if (!this.bodies.has(s.id) && !(s.sinkT < 0)) { const m = buildShip(s.type, s.id * 3 + b.def.n); this.scene.add(m.group); this.bodies.set(s.id, { s, m, px: s.x, pz: s.z, ph: s.h, pose: { x: s.x, y: 0, z: s.z, h: s.h, pitch: 0, roll: 0 }, smoke: 0, burn: 0, list: 0, kick: 0 }); if (this.night && m.lights) m.lights.color.setScalar(s.type === 'ghost' ? 0 : 1.25); else m.lights?.color.setScalar(0.42); }
    for (const o of this.bodies.values()) {
      const { s, m, pose: p } = o, D = s.def; p.x = o.px + (s.x - o.px) * a; p.z = o.pz + (s.z - o.pz) * a; p.h = o.ph + wrap(s.h - o.ph) * a; const r = ride(p.x, p.z, p.h, D.len, D.beam, t, k), big = D.len > 100 ? 0.45 : 1, e = dt ? ease(dt, 3.2) : 1;
      p.y += (r.y * 0.85 * big - p.y) * e; p.pitch += (r.pitch * 0.9 * big - p.pitch) * e; const lean = -s.helm * Math.max(0, s.v / D.v) * 0.09 * (D.len > 100 ? 0.4 : 1); p.roll += ((r.roll * 0.8 * big + lean) - p.roll) * e; o.kick *= dt ? Math.exp(-dt * 3) : 1;
      let sink = 0, tip = 0, list = 0; if (!s.alive && s.sinkT >= 0) { const u = Math.min(1, s.sinkT / (D.len > 100 ? 26 : 15)); sink = u * u * (D.len * 0.36 + 9); tip = Math.sin(Math.min(1, u * 1.2) * 1.4) * (s.id % 2 ? 0.55 : -0.42); list = (s.id % 3 - 1) * u * 0.9; } if (s.depth > 0) sink += s.depth * 7.5; else if (s.type === 'diver') sink += 0;
      const g = m.group; g.position.set(p.x, p.y - sink, p.z); g.rotation.order = 'YXZ'; g.rotation.set(-(p.pitch + tip), p.h, p.roll + list + o.kick * 0.05); g.visible = !(s.sinkT > (D.len > 100 ? 27 : 16)) && !(s.type === 'diver' && s.depth > 0.97) && !(s.sinkT < 0 && !s.alive);
      const heat = Math.max(s.alive ? 0 : 1 - s.sinkT / 14, s.hull < s.max * 0.3 && s.alive && s !== b.me ? 0.35 : 0); m.mat.u.uHeat.value += (heat - m.mat.u.uHeat.value) * (dt ? ease(dt, 2) : 1);
      if (m.bell) m.bell.rotation.x = Math.sin(t * 0.9) * 0.22; const far = v3.set(p.x, 0, p.z).distanceTo(this.cam.position) > 130; m.body.castShadow = !far; for (const q of m.turrets) q.group.children.forEach((c) => (c.castShadow = !far)); if (m.cloth) m.cloth.castShadow = !far;
      this.aimGuns(o, dt);
    }
    for (const [id, o] of this.bodies) if (!o.m.group.visible && !o.s.alive && o.s !== b.me) { this.scene.remove(o.m.group); o.m.dispose(); this.bodies.delete(id); if (o.s.sinkT >= 0) o.s.sinkT = -9; }
    for (const p of b.props) { let q = this.propsM.get(p); if (p.t < 0) { if (q) { this.scene.remove(q.g); this.propsM.delete(p); } continue; } if (!q) { const m = buildProp(p, ++this.propI); q = { m, g: m.group }; this.scene.add(m.group); this.propsM.set(p, q); m.group.rotation.y = p.h; }
      const g = q.g; g.rotation.order = 'YXZ'; let y = 0; if (q.m.ride) { const r = ride(p.x, p.z, p.h, q.m.ride[0], q.m.ride[1], t, k); y = r.y; g.rotation.set(-r.pitch * 0.8, p.h, r.roll * 0.8); } else g.rotation.y = p.h; const near = v3.set(p.x, 0, p.z).distanceTo(this.cam.position); g.position.set(p.x, y - (p.t < 5 && b.t > 5 && !q.m.stone ? 4 * (1 - p.t / 5) : 0), p.z); g.visible = near < 2200; q.m.tick?.(t, dt, p); if (q.m.turn) q.m.turn.rotation.y = t * 0.5; }
  }
  private aimGuns(o: Body, dt: number) {
    const b = this.b, { s, m } = o; if (!m.turrets.length) return; let tx = 0, tz = 0, on = false; if (s === b.me) { const Z = b.zone; if (!b.deck.flying && Z.weapon === 1) { tx = Z.x; tz = Z.z; on = true; } } else if (s.alive && s.side === 1 && s.mode !== 'struck' && b.dist(s, b.me) < 1100) { tx = b.me.x; tz = b.me.z; on = true; } else if (s.type === 'ally') { const F = b.foes()[0]; if (F) { tx = F.x; tz = F.z; on = true; } }
    const rel = on ? wrap(Math.atan2(tx - s.x, tz - s.z) - s.h) : 0, d = Math.hypot(tx - s.x, tz - s.z); m.turrets.forEach((q, i) => { const dead = s.type === 'battleship' && i < s.turrets.length && s.turrets[i] <= 0; let w = q.rest; if (on && !dead) { const off = wrap(rel - q.rest); w = q.rest + Math.max(-2.3, Math.min(2.3, off)); } const c = q.group.rotation.y, sp = (s === b.me ? 1.7 : 0.7) * dt, step = Math.max(-sp, Math.min(sp, w - c)); q.group.rotation.y = c + (dt ? step : 0); const el = dead ? 0.14 : on ? -Math.min(0.42, 0.04 + d / 3400) : -0.03; q.barrels.rotation.x += (el - q.barrels.rotation.x) * (dt ? ease(dt, 2.5) : 1); q.kick = Math.max(0, q.kick - dt * 1.6); q.barrels.position.z = -q.kick * 0.9; });
  }
  /** a place on a ship, in the world */
  at(o: Body, p: THREE.Vector3, out = new THREE.Vector3()) { return out.copy(p).applyMatrix4(o.m.group.matrixWorld); }

  // ---------------------------------------------------------------- what the rules say happened
  private say(what: string, x: number, z: number, size = 1) { this.onSound?.(what, x, z, size); }
  events(list: Ev[]) {
    const b = this.b, F = this.fx, W = (x: number, z: number) => seaY(x, z, this.T, b.def.swell ?? 1), hurt = (k: number) => { this.shake = Math.max(this.shake, k); };
    for (const e of list) switch (e.k) {
      case 'salvo': { const o = this.bodies.get(e.ship); if (!o) break; const away = Math.atan2(e.x - o.s.x, e.z - o.s.z), G = o.m.turrets.filter((q, i) => Math.abs(wrap(q.rest + o.s.h - away)) < 2.4 && !(o.s.type === 'battleship' && i < o.s.turrets.length && o.s.turrets[i] <= 0)).slice(0, o.s.type === 'battleship' ? 2 : o.s.type === 'flagship' ? 3 : 3); const near = b.dist(o.s, b.me) < 300 || o.s === b.me;
        for (const q of G) { q.kick = 1; const a = away - o.pose.h; q.group.rotation.y = q.rest + Math.max(-2.3, Math.min(2.3, wrap(a - q.rest))); q.group.updateMatrixWorld(true); const p = v3.set(0, 0.9, q.reach * 1.05).applyMatrix4(q.group.matrixWorld).clone(), d = new THREE.Vector3(Math.sin(away), 0.22, Math.cos(away)), size = q.reach / 5.4; this.gunSmoke(p, d, size); this.wakes.mark('blast' + (this.torn++ % 24), p.x, p.z, away, this.T, 0.8, { w0: 3.4 * size, grow: 3.5, life: 1.8, gap: 1 }); this.wakes.mark('blast' + ((this.torn - 1) % 24), p.x + d.x * 15 * size, p.z + d.z * 15 * size, away, this.T, 0.3, { w0: 3.4 * size, grow: 3.5, life: 1.8, gap: 1 }); }
        o.kick = o.s === b.me ? Math.sign(wrap(away - o.pose.h)) * -1 : 0; if (o.s === b.me) hurt(0.35); this.say('guns', o.s.x, o.s.z, o.s.def.len / 60); void near; break; }
      case 'splash': { const h = e.big ? rnd(20, 27) : rnd(11, 16); this.plumes.add(e.x, W(e.x, e.z), e.z, h); F.impact('water', v3.set(e.x, W(e.x, e.z), e.z).clone(), UP, 1.4); if (b.dist(e, b.me) < 45) hurt(0.25); this.say('splash', e.x, e.z, h / 14); break; }
      case 'hit': { const o = this.bodies.get(e.ship), y = o ? 3 + o.s.def.beam * 0.35 : 4, p = new THREE.Vector3(e.x, y, e.z); F.explosion(p, Math.min(3.2, 1 + e.dmg / 45), false); F.spark(p, 10); if (o?.s === b.me) { hurt(Math.min(1, 0.4 + e.dmg / 120)); this.pic?.blast(0.6); } this.say('hit', e.x, e.z, Math.min(2, e.dmg / 50)); break; }
      case 'boom': { this.plumes.add(e.x, W(e.x, e.z), e.z, 20 + e.r, 1); F.explosion(new THREE.Vector3(e.x, W(e.x, e.z) + 1.5, e.z), 2.4 + e.r * 0.04, false); for (let i = 0; i < 12; i++) { const a = i * 0.524; F.spawn(F.puff(), v3.set(e.x, 1, e.z).clone(), new THREE.Vector3(Math.cos(a) * 9, rnd(1, 5), Math.sin(a) * 9), 2, 3, 3.4, 0xe4e8e8, 0xb8c0c2, -2, 0.55); } if (b.dist(e, b.me) < 90) hurt(0.7); this.say('boom', e.x, e.z, e.r / 14); break; }
      case 'sink': { const o = this.bodies.get(e.ship); if (!o) break; const L = o.s.def.len; for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.22 * L; F.explosion(new THREE.Vector3(o.s.x + Math.sin(o.s.h) * u, 5, o.s.z + Math.cos(o.s.h) * u), 2 + L / 40, false); } F.shards(new THREE.Vector3(o.s.x, 6, o.s.z), 6); if (b.dist(o.s, b.me) < 300) { hurt(0.5); this.pic?.blast(0.5); } this.say('sink', o.s.x, o.s.z, L / 50); break; }
      case 'torps': { const o = this.bodies.get(e.ship); if (o) this.say('torps', o.s.x, o.s.z, 1); break; }
      case 'bomb': { this.plumes.add(e.x, W(e.x, e.z), e.z, 24, 0.7); F.explosion(new THREE.Vector3(e.x, 3, e.z), 2.6, false); this.say('boom', e.x, e.z, 1); break; }
      case 'turret': { const o = this.bodies.get(e.ship); if (!o) break; const al = TURRET_AT[e.i] * o.s.def.len, p = new THREE.Vector3(o.s.x + Math.sin(o.s.h) * al, 10, o.s.z + Math.cos(o.s.h) * al); F.explosion(p, 4.5, false); F.column(p, 1.6); F.shards(p, 8); this.say('sink', p.x, p.z, 1.6); this.pic?.blast(0.5); break; }
      case 'flak': { const p = new THREE.Vector3(e.x, e.y, e.z); setTimeout(() => undefined, 0); this.flakAt.push({ p, t: 1 }); break; }
      case 'fire': case 'leak': hurt(0.3); break;
      case 'launch': { const o = this.me, p = this.at(o, v3.set(-3.3, 6.8, 26)).clone(); for (let i = 0; i < 14; i++) F.spawn(F.puff(), p, new THREE.Vector3(rnd(-3, 3), rnd(0, 3), rnd(-3, 3)), rnd(1, 2), 1.2, 2.4, 0xf0f0ec, 0xd0d4d4, 0, 0.6); this.say('launch', o.s.x, o.s.z, 1); break; }
      case 'smoke': this.say('hiss', b.me.x, b.me.z, 1); break;
      default: break;
    }
  }
  /** a naval gun: a hard flash, then a broad soft cloud that the wind takes */
  private gunSmoke(p: THREE.Vector3, d: THREE.Vector3, k: number) { const F = this.fx; F.flashLight(p, this.night ? 900 : 380); F.spawn(7, p, V0, 0.12, 7 * k, 8, 0xffe0a8, 0xff8830); for (let i = 0; i < 5; i++) F.spawn(4 + (i & 1), p, d.clone().multiplyScalar(rnd(8, 34)), rnd(0.12, 0.26), (0.9 + i * 0.35) * k, 5 * k, 0xffffff, 0xff7a28); for (let i = 0; i < 9; i++) { const v = d.clone().multiplyScalar(rnd(4, 26) * k); v.y += rnd(0.3, 2.2); v.x += rnd(-2, 2); v.z += rnd(-2, 2); F.spawn(F.puff(), p, v.multiplyScalar(0.7), rnd(2.4, 4.6), 2.6 * k, 3.4 * k, 0xb8b4aa, 0x8f9290, 0.3, 0.3, 0.35); } }
  private flakAt: { p: THREE.Vector3; t: number }[] = [];

  // ---------------------------------------------------------------- a frame
  /** `a`: how far between the last step of the rules and this one */
  update(dt: number, a: number, aspect: number) {
    const b = this.b, F = this.fx; this.T = b.t; CLOTH.uT.value += dt; this.sync(dt, a); this.scene.updateMatrixWorld(); const t = this.T, k = b.def.swell ?? 1;
    // smoke from every funnel, fires, wakes
    this.smokeT += dt; const puffs = this.smokeT > (this.q === 'low' ? 0.16 : 0.08); if (puffs) this.smokeT = 0; const eye = this.cam.position; let hi = 0; const near = [...this.bodies.values()].filter((o) => o.s.alive && o.s.depth < 0.6 || (!o.s.alive && o.s.sinkT < 9)).sort((p, q) => eye.distanceToSquared(p.m.group.position) - eye.distanceToSquared(q.m.group.position));
    for (const o of this.bodies.values()) {
      const { s, m, pose: p } = o, D = s.def, d = eye.distanceTo(m.group.position); if (!m.group.visible) { if (s.type === 'diver' && s.alive) this.wakes.mark('dv' + s.id, p.x, p.z, p.h, t, 0.35, { w0: 0.8, grow: 0.32, life: 9, gap: 5 }); continue; } const up = 1 - Math.min(1, s.depth * 1.3);
      if (s.alive || s.sinkT < 3) { if (s.type !== 'ghost' && s.type !== 'hulk') this.wakes.mark('w' + s.id, p.x - Math.sin(p.h) * D.len * 0.34, p.z - Math.cos(p.h) * D.len * 0.34, p.h, t, Math.min(1, Math.abs(s.v) / (D.v * 0.55)) * (0.5 + 0.5 * up), { w0: D.beam * 0.5, grow: 0.34 + D.beam * 0.045, life: s === b.me ? 19 : 12, arms: 0.7, gap: 6 }); }
      if (puffs && d < 1500 && s.alive && up > 0.6 && s.type !== 'ghost') for (const f of m.funnels) { if (Math.random() > (d < 500 ? 0.85 : 0.35)) continue; const w = this.at(o, f, v3).clone(), hard = s.order > 1 || s.v < D.v * 0.3 * s.order, big = Math.sqrt(D.len / 50); F.spawn(F.puff(), w, new THREE.Vector3(rnd(-0.4, 0.4) + 1.7, rnd(2.5, 4.4), rnd(-0.4, 0.4) + 0.7), rnd(4, 7), 1.1 * big, 2.1 * big, s === b.me ? 0x4e5254 : hard ? 0x26231f : 0x4a4640, 0x7c7e7e, 0.3, hard ? 0.42 : 0.24); }
      if (s.alive && s.v > 5 && puffs && d < 420 && up > 0.8) { const sp = s.v / D.v, w = this.at(o, v3.set(0, 1, D.len * 0.47)).clone(); if (w.y < 1.9 + k || Math.random() < 0.3) for (const q of [1, -1]) F.spawn(F.puff(), w.set(w.x, 0.8 + seaY(w.x, w.z, t, k), w.z), new THREE.Vector3(Math.cos(p.h) * q * 5 * sp + Math.sin(p.h) * 3, rnd(1.5, 4) * sp, -Math.sin(p.h) * q * 5 * sp + Math.cos(p.h) * 3), rnd(0.7, 1.3), 1.1, 3.4, 0xe8eeee, 0xc4ced0, -4, 0.22); }
      const wound = s === b.me ? 0 : s.hull < s.max * 0.45 && s.type !== 'hulk' ? 1 : 0; if (puffs && d < 1400 && (wound || (!s.alive && s.sinkT < 11))) { const w = this.at(o, v3.set(rnd(-1, 1), D.beam * 0.45, rnd(-0.18, 0.12) * D.len)).clone(); if (w.y > 0) { F.smoke(w, true, 0.8 + D.len / 60); if (Math.random() < 0.6) F.fire(w, 0.9 + D.len / 90); } }
      if (s === b.me && puffs) for (const q of b.troubles) if (q.kind === 'fire') { const w = this.at(o, v3.set(rnd(-1.4, 1.4), 5.6, q.at * D.len * 0.36)).clone(); F.fire(w, 1.1); if (Math.random() < 0.6) F.smoke(w, true, 0.8); }
    }
    for (let i = 0; i < HULLS; i++) { const h = this.water.hulls[i], o = near[i]; if (!o || i >= (this.q === 'low' ? 3 : HULLS)) { h.s.x = 0; continue; } const D = o.s.def, up = o.s.alive ? 1 - Math.min(1, o.s.depth * 1.4) : Math.max(0, 1 - o.s.sinkT / 9); h.p.set(o.pose.x, o.pose.z, o.pose.h, o.s.v); h.s.set(D.len / 2, D.beam / 2, D.len > 100 ? D.beam * 0.95 : D.beam * 0.85, up); hi++; } void hi;
    for (const [i, q] of b.torps.entries()) { void i; const id = 'tp' + ((q as { _i?: number })._i ??= this.torn++); this.wakes.mark(id, q.x, q.z, q.h, t, q.side === 1 ? 1.5 : 1.1, { w0: 0.7, grow: 0.22, life: 5.5, gap: 4 }); }
    this.wakes.update(t); this.plumes.update(dt);
    // shells: a warm point on a long curve
    F.streaks.length = 0; for (const s of b.shells) { const u = Math.max(0, Math.min(1, s.t / s.T)), H = 1.2 * s.T * s.T, vx = (s.x - s.x0) / s.T, vz = (s.z - s.z0) / s.T; if (s.t < 0.1) continue; const p = new THREE.Vector3(s.x0 + (s.x - s.x0) * u, 6 * (1 - u) + 4 * H * u * (1 - u), s.z0 + (s.z - s.z0) * u), d = new THREE.Vector3(vx, (4 * H * (1 - 2 * u) - 6) / s.T, vz).normalize(); F.streaks.push({ p, d, far: 30, kind: 'shell', col: s.side === 1 ? 0xff9a40 : 0xffe2a8 }); }
    for (const q of b.deck.tracers) F.streaks.push({ p: q.a.clone().lerp(q.b, 0.35 + (0.08 - q.t) * 6), d: q.b.clone().sub(q.a).normalize(), far: 40, kind: 'bullet', col: 0xffe8b0 });
    if (puffs) for (const q of b.smokes) if (q.t < 20) { const a2 = Math.random() * 6.28, r = Math.random() * 16; F.spawn(F.puff(), v3.set(q.x + Math.cos(a2) * r, rnd(1, 6), q.z + Math.sin(a2) * r).clone(), new THREE.Vector3(rnd(-1, 1), rnd(0.4, 1.4), rnd(-1, 1)), rnd(4, 6.5), 8, 2.4, 0xd4d6d4, 0xb4b8ba, 0, 0.62); }
    for (const q of this.flakAt) { q.t -= dt; if (q.t <= 0) { F.explosion(q.p, 1.5, false); for (let i = 0; i < 6; i++) F.spawn(F.puff(), q.p, new THREE.Vector3(rnd(-4, 4), rnd(-3, 3), rnd(-4, 4)), rnd(3, 5), 4, 2, 0x26241f, 0x5a5650, 0.1, 0.75); this.say('flak', q.p.x, q.p.z, 1); } else F.spawn(F.puff(), q.p, V0, 0.16, 2.5 + (1 - q.t) * 12, 0, 0xffb060, 0xff9040, 0, 0.10); } this.flakAt = this.flakAt.filter((q) => q.t > 0);
    this.flyers(dt); this.lights(dt); this.camera(dt, aspect);
    // the fog can close in (the last fight)
    const f = this.scene.fog as THREE.FogExp2; f.density += ((b.fogNow > 0.5 ? 0.0075 : this.oldFog) - f.density) * ease(dt, 0.6); if (this.rain) { const u = (this.rain.material as THREE.ShaderMaterial).uniforms; u.uT.value = t; u.uC.value.copy(this.cam.position); }
    this.water.update(t, this.cam.position); F.update(dt); F.pixel = (2 * Math.tan((this.cam.fov * Math.PI) / 360)) / Math.max(1, innerHeight); F.draw(this.cam.position);
    const m = this.me.m.group.position; this.sun.target.position.copy(this.shot === 'plane' ? m : m); this.sun.position.copy(v3.set(...SKIES[this.skyId].sun).normalize().multiplyScalar(240).add(m)); this.shake *= Math.exp(-dt * 3.2);
  }
  private flyers(dt: number) {
    const D = this.b.deck, a = D.plane, g = this.plane.group; g.visible = !!a || this.parked; if (a) { g.scale.setScalar(1.15); this.planeP.lerp(a.pos, this.first ? 1 : ease(dt, 30)); if (this.planeP.distanceTo(a.pos) > 20) this.planeP.copy(a.pos); this.planeQ.slerp(a.q, ease(dt, 30)); g.position.copy(this.planeP); g.quaternion.copy(this.planeQ); this.plane.prop.rotation.z += dt * 40; if (this.b.deck.ink < 12 && Math.random() < 0.5) this.fx.ink(a.pos, 0.8); }
    else if (this.parked) { const o = this.me; g.position.copy(this.at(o, v3.copy(this.stand))); g.quaternion.copy(o.m.group.quaternion); this.planeP.copy(g.position); this.planeQ.copy(g.quaternion); }
    while (this.gulls.length < D.gulls.length) { const p = makePlane(true); this.gulls.push(p); this.scene.add(p.group); } this.gulls.forEach((p, i) => { const q = D.gulls[i]; p.group.visible = !!q; if (!q) return; p.group.position.copy(q.p); if (q.v.lengthSq() > 1) p.group.lookAt(v3.copy(q.p).add(q.v)); p.prop.rotation.z += dt * 40; });
    this.bombM.count = Math.min(8, D.bombs.length); D.bombs.slice(0, 8).forEach((q, i) => { const m = new THREE.Matrix4().compose(q.p, new THREE.Quaternion().setFromUnitVectors(UP, v3.copy(q.v).normalize()), v4.set(1, 1, 1)); this.bombM.setMatrixAt(i, m); }); this.bombM.instanceMatrix.needsUpdate = true;
  }
  /** the plane stands on her deck when it isn't flying */
  parked = true; /** where she stands on it, in the ship's own metres */ stand = new THREE.Vector3(0, 6.6, -14);
  /** the camera is somebody else's: called once the ship has been put where she is this frame */ onFree?: (c: THREE.PerspectiveCamera, dt: number) => void;
  private lights(_dt: number) {
    const b = this.b, L = this.lamps, t = this.T, night = this.night, dim = night ? 1 : 0.34; L.begin(getGL().renderer.getDrawingBufferSize(new THREE.Vector2()).y); this.beamN = 0;
    for (const o of this.bodies.values()) { const { s, m } = o; if (!m.group.visible || (!s.alive && s.sinkT > 5)) continue; const c = s.side === 1 ? AMBER : s.type === 'ghost' ? GREENISH : WHITE; if (s.type === 'ghost') { this.at(o, v3.set(0, 12, 18)); L.put(v3.x, v3.y, v3.z, c, 2.4, 0.5); continue; } if (s.mode === 'struck') { this.at(o, v3.set(0, 8, 0)); L.put(v3.x, v3.y, v3.z, WHITE, 5, 0.5 + 0.5 * Math.sin(t * 5)); } for (const p of m.lamps) { this.at(o, p); L.put(v3.x, v3.y, v3.z, c, s.def.len > 100 ? 3 : 1.7, dim); }
      if (s.tell > 0) { for (const q of m.turrets.slice(0, 6)) { v3.set(0, 0.9, q.reach).applyMatrix4(q.group.matrixWorld); L.put(v3.x, v3.y, v3.z, AMBER, 3.4, 0.45 + 0.35 * Math.sin(t * 16)); } }
      if (night && s.alive && s.mode !== 'struck' && s.type !== 'flagship') m.beams.slice(0, 1).forEach((g) => { if (s === b.me) { const T = b.ship(b.zone.target), a = T ? Math.atan2(T.x - s.x, T.z - s.z) : o.pose.h + this.yaw; this.beam(g, a, T ? Math.min(520, b.dist(T, s)) : 380, 20); } else if (s.side === 1 && b.dist(s, b.me) < 900) this.beam(g, Math.atan2(b.me.x - s.x, b.me.z - s.z) + Math.sin(t * 0.6 + s.id) * 0.22, Math.min(460, b.dist(s, b.me) * 1.05), 18); });
      if (s.type === 'flagship') { const a = b.step === 'light' ? Math.atan2(b.stat.lx - s.x, b.stat.lz - s.z) : s.h + t * 0.24, d = b.step === 'light' ? Math.hypot(b.stat.lx - s.x, b.stat.lz - s.z) : 480; m.beams.forEach((g) => this.beam(g, a, d, b.step === 'light' ? 72 : 44, 1.6)); } }
    for (const { m, g } of this.propsM.values()) { if (!g.visible) continue; for (const l of m.lamps) { const k = l.blink ? (Math.sin((t * 6.283) / l.blink) > 0.4 ? 1 : 0.06) : 1; v3.copy(l.p).applyMatrix4(g.matrixWorld); L.put(v3.x, v3.y, v3.z, l.c, l.s, (night ? 0.95 : 0.5) * k); } if (m.turn) { const w = m.turn.getWorldPosition(v4); this.beamAt(w, t * 0.5, 700, 46, 30); this.beamAt(w, t * 0.5 + Math.PI, 700, 46, 30); } }
    L.end(); this.beamM.count = this.beamN; this.beamM.instanceMatrix.needsUpdate = true;
  }
  private beam(g: THREE.Object3D, a: number, d: number, w: number, k = 1) { this.beamAt(g.getWorldPosition(v4), a, d, w * k, 0); }
  private beamAt(p: THREE.Vector3, a: number, d: number, w: number, y: number) { if (this.beamN >= 12) return; const to = new THREE.Vector3(p.x + Math.sin(a) * d, y, p.z + Math.cos(a) * d), dir = to.sub(p), L = dir.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize()); this.beamM.setMatrixAt(this.beamN++, new THREE.Matrix4().compose(p, q, new THREE.Vector3(w, w, L))); }

  // ---------------------------------------------------------------- the camera
  private camera(dt: number, aspect: number) {
    const b = this.b, o = this.me, p = o.pose, c = this.cam, a = b.deck.plane; let want = v3, look = v4; let fov = this.fov;
    if (this.shot === 'free') { this.onFree?.(c, dt); c.aspect = aspect; c.updateProjectionMatrix(); return; }
    if (a && this.shot !== 'walk') { const f = a.forward(), v = a.vel.clone().normalize(), up = UP.clone().applyQuaternion(this.planeQ); want = this.planeP.clone().addScaledVector(f.lerp(v, 0.5).normalize(), -17).addScaledVector(UP, 3.8).addScaledVector(up, 1.6); if (want.y < 4) want.y = 4; look = this.planeP.clone().addScaledVector(a.forward(), 60).addScaledVector(UP, 3); fov = 62; const snap = this.first || this.camP.distanceTo(want) > 160; this.camP.lerp(want, snap ? 1 : ease(dt, 9)); if (!snap) this.camP.addScaledVector(a.vel, dt * 0.9 * 0.9); this.look.lerp(look, snap ? 1 : ease(dt, 14)); this.shot = 'plane'; }
    else { if (this.shot === 'plane') { this.shot = 'orbit'; this.first = true; } const h = p.h + this.yaw, D = this.dist, y = 9 + p.y * 0.5, cp = Math.cos(this.pitch); want = new THREE.Vector3(p.x - Math.sin(h) * cp * D, y + Math.sin(this.pitch) * D, p.z - Math.cos(h) * cp * D); want.y = Math.max(want.y, seaY(want.x, want.z, this.T, b.def.swell ?? 1) + 2.4); look = new THREE.Vector3(p.x + Math.sin(h) * 22, y + 3.5, p.z + Math.cos(h) * 22); const e = this.first ? 1 : ease(dt, 7); this.camP.lerp(want, e); this.look.lerp(look, this.first ? 1 : ease(dt, 9)); }
    this.first = false; c.position.copy(this.camP); c.up.set(0, 1, 0); c.lookAt(this.look); if (a) c.rotateZ(new THREE.Euler().setFromQuaternion(this.planeQ, 'YXZ').z * -0.22); else if (!this.calm) c.rotateZ(p.roll * 0.18); if (this.shake > 0.01 && !this.calm) { c.position.x += rnd(-1, 1) * this.shake * 0.7; c.position.y += rnd(-1, 1) * this.shake * 0.5; c.rotateZ(rnd(-1, 1) * this.shake * 0.006); }
    if (Math.abs(c.fov - fov) > 0.05 || c.aspect !== aspect) { c.fov += (fov - c.fov) * ease(dt, 4); c.aspect = aspect; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  snap() { this.first = true; }
  /** where a point on the screen (0..1) meets the water */
  water2(x: number, y: number) { const d = v3.set(x * 2 - 1, 1 - y * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(), at = d.y < -0.004 ? Math.min(1500, -this.cam.position.y / d.y) : 1500; return { x: this.cam.position.x + d.x * at, z: this.cam.position.z + d.z * at }; }
  /** where a place in the world is on the screen (0..1), and whether it is in front */
  screen(x: number, y: number, z: number) { const p = v3.set(x, y, z).project(this.cam); return { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5, on: p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1, front: p.z < 1 }; }
  render(dt: number) { const R = getGL().renderer; if (this.pic) this.pic.render(R, this.scene, this.cam, dt); else { R.setRenderTarget(null); R.render(this.scene, this.cam); } }
  get cost() { return this.pic ? this.pic.cost : { calls: getGL().renderer.info.render.calls, triangles: getGL().renderer.info.render.triangles }; }
  warm() { const R = getGL().renderer; return this.pic ? this.pic.prepare(R, this.scene, this.cam) : R.compileAsync(this.scene, this.cam).then(() => {}); }
  dispose() { for (const o of this.bodies.values()) o.m.dispose(); for (const { g } of this.propsM.values()) g.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); } }); this.water.dispose(); this.wakes.dispose(); this.plumes.dispose(); this.lamps.dispose(); this.fx.dispose(); this.pic?.dispose(); this.env?.dispose(); this.beamM.geometry.dispose(); this.sun.shadow.map?.dispose(); }
}
export type { ShipType }; export { SHIPS };

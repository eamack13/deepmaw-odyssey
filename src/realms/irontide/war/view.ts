// Iron Tide's camera, input and HUD (Owner Playtest Feedback #1, item 1).
// - The camera orbits freely (arrows or drag), zooms (scroll), and never clips through terrain or houses.
// - Aiming works everywhere, above the horizon too: the crosshair is the camera's ray; the gun solves the arc to it.
// - Out of the sight a light aim assist settles the gun on a tank near the crosshair (off in the pause panel).
// - Shift (or right-click, or the Scope button) is a sniper scope: zoom, a range finder, gravity-drop marks.
// - In the air: keys, or (if switched on) the plane follows the pointer; a chase camera with free look (drag), a CCIP bomb pipper, lead circles, a lock box.
import { makeBomb, makeMissile, makePlane } from './models';
import { cast } from '../../../story/cast';
import { HitCam } from './hitcam';
import { drawMinds } from './ai/minds';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { DeepAPI } from '../../deep/types';
import { remembered } from '../../../engine/pace';
import { getGL, gpu, sizeGL } from '../../../engine/gl';
import { RangeTools } from './range';
import { Picture } from './picture';
import { BATTLE_SIGHT, bearing, dropMarks, sightFov, sightPoint, ZOOMS } from './scope';
import { Ears, WEIGHT } from './feel';
import { fromSide, tipFor } from './death';
import { groundHit, groundOf, heightAt, N, HALF, SIZE } from './terrain';
import { Battle3D, type BattleInput, type Unit } from './battle';
import { leafClear } from './trees';
import { PilotAssist, flyTo, type Aircraft } from './plane';
import { Motor } from './motor';
import { Approach } from './strip';
import { CREW, type Skill } from '../../../systems/irontide';
import { CHARS } from '../../../story/characters';

const FONT = 'Rubik, system-ui, sans-serif';
export class BattleView3D {
  camera = new THREE.PerspectiveCamera(58, 1, 0.5, 9000);
  yaw = 0; pitch = 0.075; dist = 15.5; /** which of the sight's four steps, and how far the glass has got */ zoom = 0; private mag = ZOOMS[0]; private wheel = 0; private wheelAt = 0;
  /** the range the middle of the sight is set for */
  sight = BATTLE_SIGHT; private locked = false;
  /** the range finder: seconds left of a measurement, and the number it is holding */
  finder = { t: 0, held: 0 }; private recoil = 0; private wasReload = 0;
  look = { yaw: 0, pitch: 0 }; // free look while flying
  aim: THREE.Vector3 | null = null; range = 0;
  throttle = 0.85; private keyT = 0; private watching = false; private watch = 0; private motor: Motor; /** the map can be put away (N) */ private map = true; /** how much each corner is drawn: it fades while nothing in it changes */ private seen = { top: 9, tank: 9, was: ['', ''] }; private btnT = 6; private fingers = false; private bombT = 0; private land: Approach | null = null; private flying: object | null = null; private buffeting = 0; private assist = new PilotAssist(); private beepT = 0;
  private drag: { x: number; y: number; moved: boolean } | null = null; private lastDrag = false; private pending: { x: number; y: number }[] = [];
  private mm: HTMLCanvasElement;
  private camPos = new THREE.Vector3(); private shake = 0; private shakeT = 0; calm = false; /** the shake slider, 0..1 */ shakeAmt = 1;
  quality: 'low' | 'medium' | 'high' = 'medium'; /** draws the picture smaller while the machine cannot keep up (not in the browser tests, which draw in software) */ readonly pace = Object.assign(remembered(), { on: !navigator.webdriver }); private lastAt = 0;
  /** the arm the camera hangs on: it pulls in at once when something is in the way, and eases out again */
  private arm = 17; private fov = 58; private kick = 0; private lift = 0; /** which step of the reload has been heard, and when the gun last went off */ private stage = 9; private shotAt = -9;
  /** what the crosshair is on: the tank, and what a shell from here would do to it */
  read: { u: Unit; plate: string; eff: number; ang: number; why: string; what: 'penetrated' | 'maybe' | 'stopped' | 'bounced' | 'tracks' } | null = null; private snap: Unit | null = null;
  /** how the light becomes a picture */
  picture: Picture;
  /** the range's measuring tools, only on the range */
  tools: RangeTools | null = null;
  /** F3: numbers to read out: milliseconds spent on each part of a frame, over the last second */
  meter = { on: false, phys: 0, draw: 0, last: 0, n: 0, worst: 0, since: 0, p: 0, d: 0, line: ['measuring…'] };
  private onF3 = (e: KeyboardEvent) => { if (e.code === 'Tab') e.preventDefault(); if (e.code === 'F3') { e.preventDefault(); this.meter.on = !this.meter.on; } if (e.code === 'F4') { e.preventDefault(); this.minds = !this.minds; } };
  /** F4: every crew's thoughts drawn over the battle */
  minds = false;
  constructor(public D: DeepAPI, public b: Battle3D, public opts: { mouse: boolean; assist: boolean; xray?: boolean } = { mouse: false, assist: true }, quality: 'low' | 'medium' | 'high' = 'medium') {
    this.quality = quality; // (first of all: the picture is built from it)
    this.yaw = b.player.body.heading + Math.PI;
    this.mm = this.minimap(); this.motor = new Motor(D.audio);
    const cv = D.cv;
    this.onDown = (e: PointerEvent) => { this.fingers = e.pointerType === 'touch'; if (e.button === 0) { this.drag = { x: e.clientX, y: e.clientY, moved: false }; this.lastDrag = false; } if (e.button === 2) this.peep(); };
    this.onMove = (e: PointerEvent) => { const d = this.drag; if (!d || (this.b.plane && this.opts.mouse)) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 6) return; d.moved = true; d.x = e.clientX; d.y = e.clientY; this.rotate(-dx * 0.005, dy * 0.004); };
    this.onUp = () => { if (this.drag?.moved) this.lastDrag = true; this.drag = null; if (this.b.plane) { /* free look springs back */ } };
    this.onWheel = (e: WheelEvent) => { if (e.ctrlKey) e.preventDefault(); if (this.b.scope) this.notch(e); else this.dist = Math.max(7, Math.min(60, this.dist * (1 + e.deltaY * 0.0012))); };
    cv.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove); addEventListener('pointerup', this.onUp); cv.addEventListener('wheel', this.onWheel, { passive: false });
    this.picture = new Picture(this.quality); { const m = b.W.mood, low = 1 - Math.min(1, new THREE.Vector3(...m.sun).normalize().y * 1.25); if (m.glare > 0) { this.picture.shafts = { dir: new THREE.Vector3(...m.sun).normalize(), k: 0.1 * Math.min(1.2, m.glare) * (0.35 + low) * (m.fog > 0.003 ? 1.8 : 1) }; this.picture.look.sunC.value.set(m.sunC); } } const sm = getGL().renderer.shadowMap; sm.enabled = sm.autoUpdate = true; sm.type = THREE.PCFShadowMap; b.fx.onBlast = (at, size, shell) => { b.W.shake(at.x, at.z, this.calm ? size * 0.3 : size, shell && size > 1.6 ? size * 4 : 0); if (!this.calm) this.picture.blast(size * 26 / (12 + at.distanceTo(this.camera.position))); };
    b.sound = (k, at, size) => this.sound(k, at, size); b.onFire = () => { this.kick = this.calm ? 0 : WEIGHT.kick; this.lift = this.calm ? 0 : 1; this.stage = 0; this.shotAt = b.t; }; addEventListener('keydown', this.onF3);
    if (b.def.kind === 'range') { this.tools = new RangeTools(D, b); b.after = (dt) => this.tools!.step(dt); }
  }
  private onDown: (e: PointerEvent) => void; private onMove: (e: PointerEvent) => void; private onUp: () => void; private onWheel: (e: WheelEvent) => void;
  private comeIn() { const b = this.b, a = b.plane?.a; if (!a || !b.strip) return; if (this.land) { this.land = null; return; } if (a.landed) return; this.land = new Approach(b.strip, (x, z) => b.groundY(x, z), a); b.event('info', a.pos, 'Coming in to land', true); }
  /** the engine and the wind, of the plane or the tank */
  private hear() {
    const b = this.b, a = b.plane?.a, u = b.player; if (b.state !== 'play') return;
    if (a) { const v = a.speed, E = a.parts.engine, miss = E < 0.6 && Math.sin(b.t * 31) * Math.sin(b.t * 17) > 0.3 ? 0.5 : 1; this.motor.run((38 + a.throttle * 34 + v * 0.16) * (0.75 + 0.25 * E), (0.045 + a.throttle * 0.05) * miss, 420 + a.throttle * 700, Math.max(0, Math.min(1, (v - 45) / 100))); }
    // the reload, by ear: the case falls, then four steps, then "ready"
    if (u.alive && this.stage < 6) { const k = 1 - u.reload / Math.max(0.01, u.st.reload), P = b.unitPos(u); if (this.stage === 0) { if (b.t - this.shotAt > WEIGHT.shell || u.reload <= 0) { this.sound('case', P, 1); this.stage = 1; } } else if (this.stage < 5) { if (k >= WEIGHT.reload[this.stage - 1]) { this.sound(`load${this.stage - 1}`, P, 1); this.stage++; } } else if (u.reload <= 0) { this.sound('ready', P, 1); this.stage = 9; } }
    if (!a && u.alive && !b.lastFlight) { // the tracks: links slapping on a road, a dull tread on grass, a suck of mud, a wash of water
      const v = Math.abs(u.body.speed), p = u.body.chassis.position; this.trod += Math.min(3, Math.hypot(p.x - this.trodAt.x, p.z - this.trodAt.y)); this.trodAt.set(p.x, p.z);
      if (this.trod > 0.75 && v > 0.6) { this.trod = 0; const g = groundOf(b.T, p.x, p.z), k = 0.5 + 0.5 * Math.min(1, v / 7), q = 0.85 + Math.random() * 0.3, A = this.D.audio; if (g === 'road' || g === 'rock') { A.noise(0.03, 0.028 * k, 1900 * q, 2, 'bandpass'); A.tone(330 * q, 0.04, 'square', 0.008 * k, 0.7); } else if (g === 'grass') A.noise(0.06, 0.03 * k, 420 * q, 0.8, 'lowpass'); else if (g === 'mud') A.noise(0.12, 0.04 * k, 300 * q, 1.6, 'bandpass', 0, 1.7); else A.noise(0.22, 0.04 * k, 1300 * q, 0.6, 'bandpass', 0, 0.6); }
    }
    if (!a && u.alive && !b.lastFlight) { const v = Math.abs(u.body.speed), go = Math.min(1, v / u.st.spec.vmax); this.motor.run((21 + go * 17) * (u.engine > 0 ? 0.8 : 1), 0.03 + go * 0.035, 170 + go * 190, go * 0.12); }
  }
  /** every shader the battle needs, compiled before it opens */
  private kept: THREE.Object3D[] = []; private gone = false;
  warm() { this.kept = [makePlane(false).group, makePlane(true).group, makeMissile(), makeBomb()]; sizeGL(this.quality, this.pace.scale); return this.picture.prepare(getGL().renderer, this.b.scene, this.camera, this.kept, () => { if (!this.gone) this.render(0); }); }
  dispose() { this.gone = true; this.motor.dispose(); const cv = this.D.cv; removeEventListener('keydown', this.onF3); this.picture.dispose(); this.hitcam.dispose(); cv.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove); removeEventListener('pointerup', this.onUp); cv.removeEventListener('wheel', this.onWheel); }
  /** a trackpad sends a stream of small scrolls: gather them into one step of the glass at a time */
  private notch(e: WheelEvent) {
    const t = e.timeStamp; if (t - this.wheelAt > 250) this.wheel = 0; this.wheelAt = t; this.wheel += e.deltaY; if (Math.abs(this.wheel) < 40) return;
    this.zoom = Math.max(0, Math.min(ZOOMS.length - 1, this.zoom + (this.wheel < 0 ? 1 : -1))); this.wheel = this.wheel < 0 ? 260 : -260; // the rest of one swipe is spent before it steps again
  }
  /** a finger's width crosses the same part of the glass at every zoom */
  private get slow() { return this.b.scope ? 1 / this.mag : 1; }
  /** into the sight or out of it, still on the point you were aiming at */
  private peep() {
    const b = this.b, u = b.player, at = this.aim; b.scope = !b.scope; this.mag = ZOOMS[this.zoom]; this.sight = BATTLE_SIGHT; this.finder = { t: 0, held: 0 }; this.recoil = 0; if (!at || !u.alive) return;
    const turn = (from: THREE.Vector3, along: THREE.Vector3) => { const d = at.clone().sub(from).normalize(); let y = Math.atan2(-d.x, -d.z) - Math.atan2(-along.x, -along.z); y -= Math.round(y / 6.283185) * 6.283185; this.yaw += y; this.pitch = Math.max(-0.6, Math.min(1.25, this.pitch - Math.asin(d.y) + Math.asin(along.y))); };
    if (b.scope) { turn(b.sightEye(u), this.lookDir()); return; }
    for (let i = 0; i < 12; i++) { const c = this.chase(); turn(c.at, c.to.sub(c.at).normalize()); } this.camPos.copy(this.chase().at);
  }
  private rotate(dy: number, dp: number) {
    const k = this.slow;
    if (this.b.plane) { this.look.yaw += dy; this.look.pitch = Math.max(-1.2, Math.min(1.2, this.look.pitch + dp)); return; }
    this.yaw += dy * k; this.pitch = Math.max(-0.6, Math.min(1.25, this.pitch + dp * k));
  }

  // ---------------------------------------------------------------- input
  input(dt: number): BattleInput {
    const I = this.D.Input, K = I.keys as Record<string, boolean>, Pk = I.pressed as Record<string, boolean>, b = this.b;
    // one-shot keys are consumed when handled, so a press acts exactly once however the frames fall
    const P = new Proxy(Pk, { get: (o, k: string) => { const v = !!o[k]; if (v) o[k] = false; return v; } });
    const out: BattleInput = { throttle: 0, steer: 0, aim: null, fire: false, flight: null, guns: false, bomb: false, missile: false };
    if (b.lastFlight) { out.skip = !!(P['Space'] || P['KeyQ'] || P['Enter'] || I.clicks.splice(0).length); return out; }
    if (P['KeyN']) this.map = !this.map;
    if (b.plane) {
      if (K['KeyW']) this.throttle = Math.min(1, this.throttle + dt * 0.6); if (K['KeyS']) this.throttle = Math.max(0, this.throttle - dt * 0.6);
      const on = (a: string, z: string) => (K[a] ? 1 : 0) - (K[z] ? 1 : 0);
      const stick = { pitch: on('ArrowUp', 'ArrowDown'), roll: on('ArrowRight', 'ArrowLeft'), yaw: on('KeyD', 'KeyA') };
      if (P['KeyV']) { this.opts.mouse = !this.opts.mouse; b.event('info', b.plane.a.pos, this.opts.mouse ? 'The plane follows the pointer' : 'Flying by keys', true); }
      // flying by pointer: a held key wins at once, and pointing takes over again half a second after it is let go
      this.keyT = stick.pitch || stick.roll ? 0.5 : this.keyT - dt; out.flight = this.assist.step(dt, { ...stick, free: !!(K['ShiftLeft'] || K['ShiftRight']) }, b.plane.a, this.throttle);
      if (this.opts.mouse && this.keyT <= 0) out.flight = { ...this.pointer(), yaw: out.flight.yaw };
      if (P['KeyL']) this.comeIn(); // it lands itself; any hand on the stick or the throttle takes it back
      if (this.land && (stick.pitch || stick.roll || K['KeyW'] || K['KeyS'])) { this.land = null; b.event('info', b.plane.a.pos, 'You have the plane', true); }
      if (!this.land) b.plane.a.flaps = 0; else { out.flight = this.land.step(b.plane.a, dt); if (b.plane.a.landed && !b.plane.a.brake && b.plane.a.speed < 1) { this.land = null; this.throttle = 0; } else this.throttle = out.flight.throttle; }
      if (b.plane.a.landed && this.throttle > 0.7 && b.plane.a.speed > 46 && out.flight.g < 1.3) out.flight.g = 1.6; // fast enough: it lifts off without being asked
      if (this.opts.mouse && I.mdown && I.my < this.D.V.h - 140) out.guns = true; if (this.opts.mouse) I.clicks.length = Math.min(I.clicks.length, 1);
      out.guns ||= !!K['Space']; { const hit = !!P['KeyB']; this.bombT = K['KeyB'] ? this.bombT + dt : 0; out.bomb = hit || (this.bombT > 0.4 && b.plane.a.bombCd <= 0); } // a tap drops one; held, the rest follow a quarter of a second apart
      out.missile = !!P['KeyR'];
      if (P['KeyF']) b.planeFlares(b.plane.a);
      if (P['KeyQ']) b.land('back');
      this.watching = !!K['KeyC']; if (P['KeyC'] || (!this.drag && Math.abs(this.look.yaw) + Math.abs(this.look.pitch) > 0)) { this.look.yaw *= 1 - Math.min(1, dt * 3); this.look.pitch *= 1 - Math.min(1, dt * 3); }
      return out;
    }
    // the camera: arrows orbit (slower in the scope)
    const k = this.b.scope ? 0.6 * this.slow : 1;
    if (K['ArrowLeft']) this.yaw += 1.6 * dt * k; if (K['ArrowRight']) this.yaw -= 1.6 * dt * k;
    if (K['ArrowUp']) this.pitch = Math.max(-0.6, this.pitch - 0.9 * dt * k); if (K['ArrowDown']) this.pitch = Math.min(1.25, this.pitch + 0.9 * dt * k);
    out.throttle = (K['KeyW'] ? 1 : 0) - (K['KeyS'] ? 1 : 0); out.steer = (K['KeyD'] ? 1 : 0) - (K['KeyA'] ? 1 : 0);
    if (P['ShiftLeft'] || P['ShiftRight']) this.peep(); if (P['KeyZ'] && b.scope) this.zoom = (this.zoom + 1) % ZOOMS.length;
    if (this.finder.t > 0 && (this.finder.t -= dt) <= 0) { this.finder.held = Math.round(this.range); if (!this.finder.held) this.sight = BATTLE_SIGHT; else this.D.audio.tone(1200, 0.05, 'square', 0.03, 1); }
    if (P['Digit1']) b.ammo = 'ap'; if (P['Digit2']) b.ammo = 'he';
    if (P['KeyM']) b.layMine(b.player);
    if (P['KeyF']) b.popFlare(this.aim);
    if (P['KeyE']) { if (b.scope) this.measure(); else this.trick('special'); } CREW.forEach((c) => { if (P['Digit' + c.key]) this.trick(c.id); });
    if (P['KeyR']) this.repair();
    if (P['KeyQ'] && b.takeOff()) { this.look = { yaw: 0, pitch: 0 }; this.land = null; this.throttle = 0.85; this.assist = new PilotAssist(); }
    out.aim = this.laid(); out.fire = !!P['Space'] || (b.play.reload < 0.5 && (!!K['Space'] || (I.mdown && I.my < this.D.V.h - 140 && !this.drag?.moved)));
    // a click that isn't a drag (and wasn't used by a HUD button) fires
    this.pending.push(...I.clicks.splice(0));
    this.tools?.input(P as Record<string, boolean>);
    if (!I.mdown) { if (!this.lastDrag && this.pending.length) out.fire = true; this.pending = []; this.lastDrag = false; }
    this.tools?.guard(out); return out;
  }
  /** the plane flies to where the pointer is, measured from the gun cross, so resting it on the cross flies straight on */
  private pointer() {
    const a = this.b.plane!.a, V = this.D.V, I = this.D.Input, n = this.project(a.pos.clone().addScaledVector(a.forward(), 400)), cam = this.camera, k = Math.tan(cam.fov * Math.PI / 360) / (V.h / 2);
    let dx = (I.mx - n.x) * k, dy = (n.y - I.my) * k; if (Math.hypot(dx, dy) < 0.03 || !n.vis) dx = dy = 0;
    const want = a.forward().addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), dx).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), dy).normalize();
    want.addScaledVector(a.vel, 1 / Math.max(1, a.speed)).sub(a.forward()).normalize(); // (it is the nose that goes there: the path runs a little below it)
    return flyTo(a, want, this.throttle, undefined, 1.6);
  }
  trick(id: Skill | 'special') { if (!this.b.trick(id, this.aim) && (id === 'special' || this.b.crew[id])) this.D.audio.tone(170, 0.08, 'square', 0.03, 0.8); }
  /** which way the camera looks */
  private lookDir() { return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  /** the chase camera's place and what it looks at, for the way it points now */
  private chase() { const c = this.b.drawnPos(this.b.player), t = new THREE.Vector3(c.x, c.y + 2.9, c.z), d = this.lookDir(); return { at: t.clone().addScaledVector(d, -this.arm), to: t.addScaledVector(d, 20).add(new THREE.Vector3(0, 2.6, 0)) }; }
  /** E in the sight: measure (0.6 s), and once it holds a number, set the sight to it. Aimed at nothing, it goes back to the battle sight */
  private measure() {
    const F = this.finder; if (F.t > 0) return; if (F.held > 0 && F.held !== this.sight) { this.sight = F.held; this.D.audio.tone(900, 0.04, 'square', 0.03, 1.2); return; }
    F.held = 0; F.t = 0.6; this.D.audio.tone(620, 0.05, 'square', 0.02, 1);
  }
  /** what the gun is laid on: in the sight, the middle of the glass at the range it is set for; outside it, whatever the crosshair is on */
  private laid() { const b = this.b, u = b.player; return b.scope && u.alive && !u.st.lob ? sightPoint(b.sightEye(u), this.lookDir(), this.sight) : this.assisted(); }
  /** the light hand on the gun: near a tank the crosshair almost covers, it aims for the middle of it, and ahead of it if it moves */
  private assisted() {
    this.snap = null; const b = this.b, V = this.D.V; if (!this.opts.assist || b.scope || !this.aim) return this.aim;
    let best = 34; for (const u of b.units) if (u.alive && u.team === 1 && u.spotted && !u.quarter) { const p = b.unitPos(u); if (p.distanceTo(this.camera.position) > 900) continue; const q = this.project(p), d = Math.hypot(q.x - V.w / 2, q.y - V.h / 2); if (q.vis && d < best && !b.inked(this.camera.position, p)) { best = d; this.snap = u; } }
    if (!this.snap) return this.aim; const p = b.heart(this.snap); const v = this.snap.body.chassis.velocity; return b.player.st.lob ? p : b.leadPos(b.player, p, { x: v.x, y: 0, z: v.z });
  }
  repair() { const u = this.b.player; if (u.repairCd > 0 || !u.alive) return; u.repairCd = 30; u.tracks = u.jam = u.engine = u.breech = u.fire = u.loader = u.gunner = u.driver = 0; u.hp = Math.min(u.maxHp, u.hp + 300); this.b.event('info', this.b.unitPos(u), 'Bilge pump: repaired', true); }

  // ---------------------------------------------------------------- camera and render
  /** for photographs: put the camera here instead (tests and docs/shots only) */
  free: { at: [number, number, number]; to: [number, number, number]; fov?: number } | null = null;
  render(dt: number) {
    const now = performance.now(); this.pace.tick(this.lastAt ? now - this.lastAt : 0); this.lastAt = now; const b = this.b, aspect = sizeGL(this.quality, this.pace.scale), R = getGL().renderer; { const e = this.pace.ease; b.W.ease = [1, 0.72, 0.5][e]; this.picture.ease = e; b.W.sun.ease = e; b.fx.thick = (this.quality === 'low' ? 3 : this.quality === 'high' ? 10 : 5) * [1, 0.7, 0.45][e]; }
    if (this.camera.aspect !== aspect) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
    const cam = this.camera;
    this.hear();
    if (b.lastFlight) { // watch it go down
      const f = b.lastFlight.f, at = b.falls.find((w) => w.f === f)!.group.position, want = at.clone().addScaledVector(f.vel.clone().setY(0).normalize(), -24); want.y += 9; const gy = heightAt(b.T, want.x, want.z) + 3; if (want.y < gy) want.y = gy;
      if (this.camPos.distanceToSquared(want) > 1e4) this.camPos.copy(want); if (!f.down) this.camPos.addScaledVector(f.vel, dt * 0.8); this.camPos.lerp(want, 1 - Math.exp(-dt * 3)); cam.position.copy(this.camPos); cam.up.set(0, 1, 0); cam.lookAt(at); this.lens(dt, 60);
    } else if (b.plane) {
      b.player.model.group.visible = true;
      // follow the plane as it is drawn (between two physics steps), so the picture never judders
      const pg = b.plane.model.group, up = new THREE.Vector3(0, 1, 0).applyQuaternion(pg.quaternion);
      const q = pg.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.look.pitch, this.look.yaw, 0, 'YXZ')));
      const back = new THREE.Vector3(0, 0, -1).applyQuaternion(q), A = b.plane.a;
      const want = pg.position.clone().addScaledVector(back, 20).addScaledVector(up, 5);
      const gy = heightAt(b.T, want.x, want.z) + 3; if (want.y < gy) want.y = gy;
      if (this.camPos.distanceToSquared(want) > 2025 || this.flying !== A) this.camPos.copy(want); this.flying = A; this.camPos.addScaledVector(A.vel, dt * 0.85); /* it goes along with the plane, and only the turns lag */ this.camPos.lerp(want, 1 - Math.exp(-dt * 6)); cam.position.copy(this.camPos);
      // the horizon tips with the plane, but only by a third of the way
      const ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(pg.quaternion), roll = Math.atan2(-A.right().y, up.y); if (Math.abs(ahead.y) < 0.8 && Math.abs(roll) < 1.7) cam.up.set(0, 1, 0).applyAxisAngle(ahead, roll * 0.35); else cam.up.copy(up.lerp(new THREE.Vector3(0, 1, 0), 0.4));
      cam.lookAt(pg.position.clone().addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(q), 40));
      // C held: look past the plane at the nearest enemy
      const foe = b.planes.filter((p) => p.a.alive && p.a.team === 1).sort((x, y) => x.a.pos.distanceTo(A.pos) - y.a.pos.distanceTo(A.pos))[0]; this.watch += ((this.watching && foe ? 1 : 0) - this.watch) * (1 - Math.exp(-dt * 7));
      if (this.watch > 0.01 && foe) { const d = foe.a.pos.clone().sub(pg.position).normalize(), eye = pg.position.clone().addScaledVector(d, -20); eye.y += 6; const g2 = heightAt(b.T, eye.x, eye.z) + 3; if (eye.y < g2) eye.y = g2; const q0 = cam.quaternion.clone(); cam.position.lerp(eye, this.watch); cam.up.set(0, 1, 0); cam.lookAt(foe.a.pos); cam.quaternion.slerpQuaternions(q0, cam.quaternion.clone(), this.watch); }
      // it shakes before the wing lets go, and when it goes too fast
      const rough = Math.max(b.W.clouds.thick(A.pos) * 0.4, Math.min(1, A.buffet * 1.6), Math.min(1, Math.max(0, A.speed - 135) / 40)); if (rough > 0.05 && !this.calm) { const s = b.t * 47, k = rough * 0.007; cam.rotateX(Math.sin(s) * k); cam.rotateY(Math.sin(s * 1.37 + 1) * k); }
      if (rough > 0.12 && b.t > this.buffeting) { this.buffeting = b.t + 0.11; this.D.audio.noise(0.09, 0.05 + 0.08 * rough, 170, 0.8, 'lowpass', 0, 0.6); }
      this.lens(dt, 60 + (this.calm ? 0 : 12 * Math.max(0, Math.min(1, (A.speed - 60) / 80))));
    } else {
      if (this.flying) { this.flying = null; this.camPos.y += 1e4; } cam.up.set(0, 1, 0);
      const u = b.player; u.model.group.visible = !(b.scope && u.alive); // the sight looks past her own barrel
      if (u.reload > this.wasReload + 0.3 && b.scope) this.recoil = 1; this.wasReload = u.reload;
      const c = b.drawnPos(u), tgt = new THREE.Vector3(c.x, c.y + 2.9, c.z);
      const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)); // from target to camera
      if (b.scope && u.alive) {
        // the gunner's sight: from the turret, looking where the camera looks
        // the sight sits just above the gun mantlet, clear of the turret roof
const eye = b.sightEye(u); this.mag += (ZOOMS[this.zoom] - this.mag) * (1 - Math.exp(-dt / 0.04));
        cam.position.copy(eye); cam.fov = sightFov(this.mag); cam.updateProjectionMatrix(); this.recoil = Math.max(0, this.recoil - dt / 0.35); cam.lookAt(eye.clone().sub(dir)); if (!this.calm) cam.rotateX(0.0105 * this.recoil * this.recoil);
        this.camPos.copy(eye);
      } else {
        // never through houses or rocks, never inside a tree's crown: the arm shortens at once, and lengthens slowly
        const far = tgt.clone().addScaledVector(dir, this.dist); let free = this.dist;
        const r = b.P.ray(new CANNON.Vec3(tgt.x, tgt.y, tgt.z), new CANNON.Vec3(far.x, far.y, far.z), u.body.chassis);
        if (r.hasHit && r.body !== b.P.ground) free = Math.max(3, r.distance - 1);
        for (let d = 2.5; d <= free; d += 1.4) if (b.W.inCrown(tgt.x + dir.x * d, tgt.y + dir.y * d, tgt.z + dir.z * d)) { free = Math.max(2.5, d - 1.6); break; }
        this.arm = free < this.arm ? free : this.arm + (free - this.arm) * (1 - Math.exp(-dt * 2.4)); this.kick *= Math.exp(-dt * WEIGHT.kickBack); this.lift *= Math.exp(-dt * 9);
        const want = tgt.clone().addScaledVector(dir, this.arm + this.kick);
        // never under the ground, all along the line
        for (let s = 0.2; s <= 1; s += 0.2) { const p = tgt.clone().lerp(want, s), gy = heightAt(b.T, p.x, p.z) + 1.5; if (p.y < gy) { want.y += gy - p.y; } }
        if (this.camPos.distanceToSquared(want) > 40000) this.camPos.copy(want); this.camPos.lerp(want, 1 - Math.exp(-dt * 12)); cam.position.copy(this.camPos);
        this.lens(dt, 58 + (this.calm ? 0 : 7 * Math.min(1, Math.abs(u.body.speed) / 16)) - (this.D.Input.mdown && !this.drag?.moved ? 5 : 0)); cam.lookAt(tgt.clone().addScaledVector(dir, -20).add(new THREE.Vector3(0, 2.6, 0)));
        // lost: the camera goes back and up, holds on her, then turns to whoever did it
        if (!u.alive) { const D = this.lost ??= { at: cam.position.clone(), t: 0 }, foe = b.killer; D.t += dt; const up = Math.min(1, D.t / 2.2), e = up * up * (3 - 2 * up), eye = tgt.clone().addScaledVector(dir.clone().setY(0).normalize(), this.dist + 15 * e); eye.y = Math.max(tgt.y + 4 + 11 * e, heightAt(b.T, eye.x, eye.z) + 3); cam.position.lerpVectors(D.at, eye, e); this.camPos.copy(cam.position); cam.lookAt(tgt); if (foe) { const w = Math.max(0, Math.min(1, (D.t - 2) / 1.2)), z = w * w * (3 - 2 * w), q = cam.quaternion.clone(); cam.lookAt(b.unitPos(foe).add(new THREE.Vector3(0, 2, 0))); cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), z); this.lens(dt, 58 - 26 * z * Math.min(1, b.unitPos(foe).distanceTo(tgt) / 300)); } } else this.lost = null;
        if (this.lift > 0.01 && u.alive) cam.rotateX(WEIGHT.lift * this.lift);
        // the engine turning over: a slow drift, never quite still
        if (!this.calm && u.alive) { const t = b.t, k = 0.0011 * (1 - 0.6 * Math.min(1, Math.abs(u.body.speed) / 8)); cam.rotateX(Math.sin(t * 1.3) * Math.sin(t * 0.31) * k); cam.rotateY(Math.sin(t * 0.9 + 2) * Math.sin(t * 0.23) * k); }
      }
      // a knock: its square drives a smooth wobble that dies away; never in the sight, and off with reduced motion
      if (this.shake > 0) { this.shakeT += dt * 26; const a = b.scope || this.calm ? 0 : Math.min(1, this.shake) ** 2 * 0.045 * this.shakeAmt, t = this.shakeT; cam.rotateX(Math.sin(t) * Math.sin(t * 0.37 + 1) * a); cam.rotateY(Math.sin(t * 0.83 + 2) * Math.sin(t * 0.29) * a); cam.rotateZ(Math.sin(t * 0.61 + 4) * a * 0.7); this.shake = Math.max(0, this.shake - dt * 1.6); }
      // the aim point: whatever is under the crosshair (or far away along the ray, above the horizon)
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), from = cam.position.clone().addScaledVector(fwd, b.scope ? 4 : this.dist * 0.6), to = cam.position.clone().addScaledVector(fwd, 3000);
      const hit = b.lookAt(from, to.clone().sub(from).normalize(), from.distanceTo(to), u);
      if (hit) { this.aim = hit.at.clone(); this.range = this.aim.distanceTo(cam.position); }
      // the physics ray can slip past open ground at a shallow angle: walk the ray over the terrain itself as well
      const soil = groundHit(b.T, cam.position, fwd, b.scope ? 1 : this.dist * 0.6, hit ? this.range - 0.5 : 2800);
      if (soil) { this.aim = soil; this.range = soil.distanceTo(cam.position); }
      else if (!hit) { this.aim = to; this.range = 0; }
      // what a shell would do where the crosshair rests
      this.read = null; const on = hit && !soil ? hit.u : null;
      if (on && on.alive && on.team === 1 && !on.quarter && u.alive) { const J = b.judge(u, on, this.aim!); if (J) this.read = { u: on, plate: J.plate, eff: J.res.eff, ang: J.ang, why: J.res.why, what: J.res.what === 'broke' ? 'tracks' : J.res.near ? 'maybe' : J.res.what }; }
    }
    { const n = b.plane && !this.free ? 2 : b.scope || this.free ? 0.5 : 1; if (cam.near !== n) { cam.near = n; cam.updateProjectionMatrix(); } } // the further off the picture starts, the finer the depth
    if (this.free) { b.player.model.group.visible = true; cam.up.set(0, 1, 0); cam.position.set(...this.free.at); cam.fov = this.free.fov ?? 58; cam.updateProjectionMatrix(); cam.lookAt(...this.free.to); }
    this.missileBeep(dt); b.eye.copy(cam.position); b.fx.pixel = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, this.D.V.h); b.fx.draw(cam.position, cam.getWorldDirection(new THREE.Vector3()));
    leafClear.value = this.free ? 0 : b.plane ? 6 : b.scope ? 16 : cam.position.distanceTo(b.unitPos(b.player)) + 3;
    { const feet = b.units.filter((u) => u.model.group.visible).map((u) => ({ p: u.model.group.position, q: u.model.group.quaternion, len: u.st.spec.len, wid: u.st.spec.wid, ride: 0 })); b.W.contact.update(feet, cam.position); b.W.grass.tanks(feet, cam.position); }
    b.W.update(dt, cam, b.plane ? b.plane.a.pos : b.unitPos(b.player));
    this.picture.render(R, b.scene, cam, dt);
    this.hitcam.on = this.opts.xray !== false && !b.plane; this.hitcam.watch(b); const c = this.camBox(); this.hitcam.draw(R, c.x, c.y, c.w, c.h, this.D.V.w, this.D.V.h);
  }
  /** the hit camera's corner: under the map, or where the map was when the eye is at the sight */
  private camBox() { const w = 210, h = 140, V = this.D.V; return { x: V.w - w - 14, y: (this.b.scope ? 40 : 176) + (this.meter.on ? 96 : 0), w, h }; }
  readonly hitcam = new HitCam();
  /** the lens widens a little with speed, smoothly */
  private lens(dt: number, want: number) { this.fov += (want - this.fov) * (1 - Math.exp(-dt * 2)); this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
  /** the missile warning: beeps that quicken as it closes */
  private missileBeep(dt: number) {
    const m = this.b.incoming(); if (!m) { this.beepT = 0; return; }
    this.beepT -= dt; if (this.beepT > 0) return; this.beepT = Math.max(0.09, Math.min(0.7, m.eta * 0.14));
    this.D.audio.tone(m.eta < 2 ? 1500 : 1150, 0.06, 'square', 0.05, 1);
  }
  private hudAt = 0;
  private trod = 0; private trodAt = new THREE.Vector2();
  private missileHud() {
    const m = this.b.incoming(); if (!m) return;
    const ctx = this.D.ctx, V = this.D.V, cx = V.w / 2, cy = V.h / 2, v = m.pos.clone().applyMatrix4(this.camera.matrixWorldInverse), a = Math.atan2(-v.y, v.x || 1e-6);
    const near = Math.max(0, Math.min(1, 1 - m.eta / 6)), pulse = 0.65 + 0.35 * Math.sin(this.b.t * (8 + near * 22)), r = 150 - near * 30, pl = this.b.plane?.a, left = pl ? pl.flares : this.b.player.flares;
    // an arrow on a ring around the crosshair, on the side the missile comes from; it grows as it closes
    ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a); ctx.globalAlpha = pulse; ctx.fillStyle = '#ff4a3a'; ctx.strokeStyle = 'rgba(20,6,4,0.8)'; ctx.lineWidth = 2; const s = 13 + near * 9; ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, -s * 0.8); ctx.lineTo(-s * 0.3, 0); ctx.lineTo(-s * 0.7, s * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    const w = 330, y = V.h * 0.2; ctx.fillStyle = `rgba(90,14,8,${0.55 + 0.25 * pulse})`; this.D.ui.rr(cx - w / 2, y - 24, w, 48, 8); ctx.fill(); ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 1.5; ctx.stroke();
    this.D.ui.txt(`MISSILE  ${Math.round(m.dist / 10) * 10} m`, cx, y - 8, 16, '#ffe0d0', 'center', FONT, 800);
    // what will save you now: flares while it is still some way off, a hard turn across its path at the end
    const across = pl ? (pl.right().dot(m.pos.clone().sub(pl.pos)) > 0 ? 'RIGHT' : 'LEFT') : '';
    this.D.ui.txt(pl && m.eta < 2 ? `BREAK ${across}` : left > 0 ? (m.eta < 3.2 ? 'F: FLARES' : 'F: flares, but not yet') : pl ? 'no flares left: turn hard at the last moment' : 'no flares left', cx, y + 11, 12, '#ffc8b0', 'center', FONT, 700);
  }
  /** draw calls and triangles in the last frame (for the performance budget) */
  /** once a frame: gather the numbers, and write them up once a second */
  private measureFrame() {
    const M = this.meter, now = performance.now(); if (M.last) { const f = now - M.last; M.worst = Math.max(M.worst, f); M.n++; M.p += M.phys; M.d += M.draw; }
    M.last = now; if (!M.since) M.since = now; const T = now - M.since; if (T < 1000) return;
    const i = this.info(); M.line = [`${Math.round((M.n * 1000) / T)} fps   slowest ${M.worst.toFixed(1)} ms`, `${i.calls} draws   ${(i.triangles / 1e6).toFixed(2)} M triangles   size ${Math.round(this.pace.scale * 100)}%`, `graphics ${(M.d / M.n).toFixed(1)} ms   physics ${(M.p / M.n).toFixed(1)} ms`, `${this.quality}   ${Math.round(innerWidth)}×${Math.round(innerHeight)} at ×${devicePixelRatio}`, gpu().name.slice(0, 60)]; M.n = M.worst = M.p = M.d = 0; M.since = now;
  }
  private meterHud() { const { ctx, V, ui } = this.D, L = this.meter.line, w = 264, x = V.w - w - 14, y = this.b.scope && !this.b.plane ? 14 : 176; ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ui.rr(x, y, w, L.length * 18 + 14, 6); ctx.fill(); L.forEach((s, i) => ui.txt(s, x + 12, y + 17 + i * 18, 12.5, '#c8ffc0', 'left', FONT, 700)); }
  /** how bright the eye takes the scene to be */
  get eye() { return this.picture.exposure(getGL().renderer); }
  info() { return { ...this.picture.cost }; }
  project(p: THREE.Vector3) { const q = p.clone().project(this.camera), V = this.D.V; return { x: (q.x * 0.5 + 0.5) * V.w, y: (-q.y * 0.5 + 0.5) * V.h, vis: q.z < 1 && q.z > -1 }; }

  // ---------------------------------------------------------------- the HUD
  hud() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.b, u = b.player;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, D.cv.width, D.cv.height); ctx.restore(); D.setView();
    const txt = (s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = 'left', w = 700) => D.ui.txt(s, x, y, size, col, align, FONT, w);
    const panel = (x: number, y: number, w: number, h: number) => { ctx.fillStyle = 'rgba(14,12,9,0.62)'; D.ui.rr(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = 'rgba(216,208,192,0.18)'; ctx.lineWidth = 1; ctx.stroke(); };
    // what is not changing fades; the buttons come out for a finger, for Tab, or when the pointer goes to their corner
    const dt = Math.min(0.1, Math.max(0, performance.now() - this.hudAt) / 1000), I = D.Input; this.hudAt = performance.now(); const near = I.my > V.h - 150 && I.mx > V.w - 620; this.btnT = this.fingers || near || (I.keys as Record<string, boolean>)['Tab'] ? 2 : this.btnT - dt; const showB = !u.alive ? 0 : Math.max(0, Math.min(1, this.btnT * 2));
    const stTop = cast(b.script.status(b)).replace(/\d+ : \d+|\d+:\d+/g, ''), stTank = `${Math.round(u.hp / 40)} ${b.ammo} ${u.reload > 0} ${b.lives} ${u.tracks > 0} ${u.fire > 0} ${u.jam > 0}`; if (this.seen.was[0] !== stTop) { this.seen.was[0] = stTop; this.seen.top = 7; } if (this.seen.was[1] !== stTank) { this.seen.was[1] = stTank; this.seen.tank = 5; } this.seen.top -= dt; this.seen.tank -= dt;
    const fade = (t: number, low: number) => low + (1 - low) * Math.max(0, Math.min(1, t)), edge = (on: boolean) => { ctx.shadowColor = on ? 'rgba(0,0,0,0.9)' : 'transparent'; ctx.shadowBlur = on ? 4 : 0; };
    // everything drawn straight onto the world gets a dark edge, so it reads against bright cloud as well as dark hills
    this.cloudHud(); const sighting = b.scope && !b.plane && u.alive; // in the sight only the glass, the range, the shell and her health are drawn
    if (!b.scope || b.plane) { ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 5; }
    // markers over units: nearest first; a label that would sit on another is left out, so a column reads as a column
    const used: [number, number, number, number][] = [], room = (x: number, y: number, w: number, h: number) => { if (used.some((q) => x < q[0] + q[2] && q[0] < x + w && y < q[1] + q[3] && q[1] < y + h)) return false; used.push([x, y, w, h]); return true; };
    if (u.stop && u.alive && !b.plane) room(V.w / 2 - 95, V.h / 2 - 96, 190, 34); // kept for "gun can't go lower"
    const cam = this.camera.position, seen = b.units.filter((e) => e.alive && !e.player && (e.team === 0 || e.spotted)).map((e) => ({ e, p: b.unitPos(e), d: 0 })); for (const q of seen) q.d = q.p.distanceTo(cam); seen.sort((x, y) => x.d - y.d);
    const boxed = b.plane ? null : this.read?.u ?? this.snap;
    for (const { e, p, d } of seen) {
      if (d > 1500) continue; const pr = this.project(p.clone().add(new THREE.Vector3(0, e.st.spec.hgt + 3, 0))); if (!pr.vis) continue;
      const col = e.quarter ? '#f0ece0' : e.team === 0 ? (e.truck || e === b.sarge ? '#ffe08a' : '#7fd8ff') : '#ff6a4a', s = e.team === 0 && !e.truck ? 4 : 6;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pr.x, pr.y + s); ctx.lineTo(pr.x + s, pr.y); ctx.lineTo(pr.x, pr.y - s); ctx.lineTo(pr.x - s, pr.y); ctx.fill();
      if (e.team === 0 && !e.truck && e !== b.sarge) continue; const w = 44, k = e.hp / e.maxHp, tag = e.name ? 14 : 0;
      if (!room(pr.x - 27, pr.y - 30 - tag, 54, 26 + tag)) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(pr.x - w / 2, pr.y - 16, w, 4); ctx.fillStyle = col; ctx.fillRect(pr.x - w / 2, pr.y - 16, w * k, 4); txt(`${Math.round(d)} m`, pr.x, pr.y - 23, 10, 'rgba(255,240,220,0.8)', 'center', 600);
      if (b.plane && e.team === 1) { const what = e.quarter ? '' : e.ai.backUntil > b.t ? 'falling back' : e.ai.job === 'flank' ? 'going round' : ''; if (what) txt(what, pr.x, pr.y + 15, 11, '#ffd08a', 'center', 700); } // from up here you can see what they are about
      if (e.name) txt(e.name, pr.x, pr.y - 36, 12, col, 'center', 800);
      const st = [e.tracks > 0 ? 'tracks' : '', e.jam > 0 ? 'turret' : '', e.engine > 0 ? 'engine' : ''].filter(Boolean).join(' · '); if (st && e === boxed) txt(st, pr.x, pr.y + 16, 10, '#ffd08a', 'center', 700);
    }
    for (const q of b.props) { if (!q.alive || (q.car && (!q.car.on || q.car.kind === 'freight' && q.pos.distanceTo(cam) > 500)) || (q.kind === 'dump' && !b.objectives.some((o) => o.prop === q && o.kind === 'site'))) continue; const d = q.pos.distanceTo(cam), pr = this.project(q.pos.clone().setY(q.pos.y + (q.kind === 'lantern' ? 15 : 4))); if (!pr.vis || d > 1500 || !room(pr.x - 27, pr.y - 26, 54, 24)) continue; const w = 44, col = q.team === 0 ? '#ffe08a' : '#ff6a4a'; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(pr.x - w / 2, pr.y - 10, w, 4); ctx.fillStyle = col; ctx.fillRect(pr.x - w / 2, pr.y - 10, w * q.hp / q.maxHp, 4); txt(`${Math.round(d)} m`, pr.x, pr.y - 17, 10, 'rgba(255,240,220,0.8)', 'center', 600); }
    // objectives: a ring with a letter over each; the nearest one still to do is pointed at from the edge of the screen when it is out of view
    let next: { x: number; y: number; d: number } | null = null; const goals = b.objectives.filter((o) => o.kind !== 'ace' || o.owner === 0 || o.cap > 0);
    if (!sighting && u.alive) for (const o of goals) {
      const pr = this.project(o.pos.clone().setY(b.groundY(o.pos.x, o.pos.z) + 14)), d = o.pos.distanceTo(cam), mine = o.kind === 'bridge' || o.kind === 'destination' || (o.prop?.team === 0), todo = mine || o.owner !== 0;
      const inside = pr.vis && pr.x > 20 && pr.x < V.w - 20 && pr.y > 80 && pr.y < V.h - 130; if (todo && o.kind !== 'ace' && (!next || d < next.d)) { const v = o.pos.clone().applyMatrix4(this.camera.matrixWorldInverse); next = inside ? { x: 0, y: 0, d } : { x: v.x || 1, y: v.z < 0 ? -v.y : Math.abs(v.y) + Math.abs(v.z) * 0.3, d }; }
      if (!pr.vis || o.kind === 'ace') continue; const col = o.owner === 0 ? '#7fd8ff' : o.owner === 1 ? '#ff6a4a' : '#e8e0d0', L = o.kind === 'search' ? '?' : o.name.length < 3 ? o.name : (o.name.match(/\d+$/) ?? [o.name.replace(/^The /, '')[0]])[0]; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 13, 0, Math.PI * 2); ctx.stroke(); txt(L, pr.x, pr.y + 1, 12, col, 'center', 800); if (room(pr.x - 24, pr.y + 16, 48, 12)) txt(`${Math.round(d)} m`, pr.x, pr.y + 23, 10, 'rgba(255,240,220,0.75)', 'center', 600);
    }
    if (next && (next.x || next.y) && !b.scope && u.alive) { const a = Math.atan2(next.y, next.x), rx = V.w / 2 - 60, ry = V.h / 2 - 150, k = Math.min(rx / Math.max(1e-3, Math.abs(Math.cos(a))), ry / Math.max(1e-3, Math.abs(Math.sin(a)))), x = V.w / 2 + Math.cos(a) * k, y = V.h / 2 + Math.sin(a) * k; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#ffd08a'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.fill(); ctx.restore(); txt(`${Math.round(next.d)} m`, x - Math.cos(a) * 24, y - Math.sin(a) * 18, 11, '#ffd08a', 'center', 700); }
    // the tank the gun is being helped toward
    if (this.snap) { const p = this.project(b.unitPos(this.snap)), s = 17; ctx.strokeStyle = 'rgba(255,208,138,0.9)'; ctx.lineWidth = 1.5; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(p.x + x * s, p.y + y * (s - 6)); ctx.lineTo(p.x + x * s, p.y + y * s); ctx.lineTo(p.x + x * (s - 6), p.y + y * s); ctx.stroke(); } }
    // what just happened: over the place it happened, or (news) in a short stack under the mission panel
    b.events.filter((e) => e.mine && e.kind === 'info').slice(-3).reverse().forEach((e, i) => { ctx.globalAlpha = Math.min(1, (2.5 - e.t) * 2) * (i ? 0.6 : 1); txt(e.text, V.w / 2, 98 + i * 22, i ? 14 : 17, '#ffe8c0', 'center', 800); ctx.globalAlpha = 1; });
    for (const e of b.events) { if (!e.mine || e.kind === 'info') continue; const pr = this.project(e.pos.clone().add(new THREE.Vector3(0, 6 + e.t * 4, 0))); if (!pr.vis) continue; const col = e.kind === 'ricochet' ? '#fff0a0' : e.kind === 'kill' || e.kind === 'planedown' ? '#ffb070' : e.kind === 'nopen' ? '#c8c0b0' : e.kind === 'shout' ? '#ffffff' : e.kind === 'cap' ? '#9ff8e8' : '#ffd8a0', big = e.kind === 'kill', w = e.text.length * 8; let y = pr.y; for (let k = 0; k < 4 && !room(pr.x - w / 2, y - 9, w, 18); k++) y -= 19; txt(e.text, pr.x, y, big ? 20 : 15, col, 'center', 800); }
    if (b.lastFlight) { txt(b.lastFlight.why, V.w / 2, V.h * 0.3, 24, '#ffd8a0', 'center', 800); txt('The Maus is safe. Press Space to go back to it.', V.w / 2, V.h * 0.3 + 28, 14, '#e8dcc0', 'center', 600); } else if (b.plane) this.planeHud(); else if (b.scope && u.alive) this.scopeHud(); else if (u.alive) this.tankCrosshair();
    this.hurtHud(); this.missileHud(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
    // top: the mission and what it asks
    if (!sighting) { const st = cast(b.script.status(b)), rings = b.objectives.filter((o) => o.kind === 'point'); ctx.font = `600 12.5px ${FONT}`; const pw = ctx.measureText(st).width + rings.length * 30 + 20; ctx.globalAlpha = fade(this.seen.top, 0.55); edge(true);
    txt(b.def.name.toUpperCase() + (b.heroic ? '  ·  HEROIC' : ''), V.w / 2, 24, 13, b.heroic ? '#ffc070' : '#efe4c8', 'center', 700); ctx.strokeStyle = 'rgba(239,228,200,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(V.w / 2 - 70, 34.5); ctx.lineTo(V.w / 2 + 70, 34.5); ctx.stroke();
    txt(st, V.w / 2 - rings.length * 14, 48, 12.5, '#e8dcc0', 'center', 600);
    rings.forEach((o, i) => { const x = V.w / 2 + pw / 2 - rings.length * 28 + 12 + i * 28, col = o.owner === 0 ? '#7fd8ff' : o.owner === 1 ? '#ff6a4a' : '#d8d0c0'; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, 48, 9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#f4ecd8'; ctx.lineWidth = 2.5; if (Math.abs(o.cap) < 1) { ctx.beginPath(); ctx.arc(x, 48, 10.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.abs(o.cap)); ctx.stroke(); } edge(false); txt(o.name, x, 49, 10.5, '#141210', 'center', 800); edge(true); }); ctx.globalAlpha = 1; edge(false);
    }
    // the radio
    const say = b.radio[0]; if (say && u.alive && !(b.scope && !b.plane)) { const C = CHARS[say.who as keyof typeof CHARS], n = cast(C ? C.name : say.who), col = C ? C.color : ({ Squint: '#bfe08a', Pocket: '#ff9ac0', Dab: '#e0c080', Morse: '#8ad0e0' } as Record<string, string>)[say.who] ?? '#c8c8d8'; ctx.font = `600 15px ${FONT}`; const long = ctx.measureText(say.text).width, w = Math.min(640, V.w - 40, long + 44), lines = Math.ceil(long / (w - 40)), h = 30 + lines * 21, x = V.w / 2 - w / 2, y = V.h - (showB > 0 ? 130 : 26) - h, a = Math.min(1, say.t * 5); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(14,12,9,0.5)'; D.ui.rr(x, y, w, h, 8); ctx.fill(); ctx.fillStyle = col; ctx.fillRect(x, y + 6, 3, h - 12); txt(n, x + 18, y + 16, 12, col, 'left', 800); D.ui.wrap(say.text, x + 18, y + 38, w - 34, 15, '#f0e8d4', 1.4, 'left', 600); ctx.globalAlpha = 1; }
    // bottom left: the tank, drawn from above, broken parts in red
    { const x0 = 86, w = 176, y0 = V.h - 62; ctx.globalAlpha = Math.max(fade(this.seen.tank, 0.5), u.hp < u.maxHp * 0.35 ? 1 : 0); edge(true); this.silhouette(46, V.h - 52);
    const k = Math.max(0, u.hp / u.maxHp), col = k > 0.35 ? '#dfe8c8' : '#ff7a5a'; txt(String(Math.max(0, Math.round(u.hp))), x0, y0 - 4, 19, col, 'left', 700); txt(b.heroic ? 'one life' : b.plane ? 'safe' : `${Math.max(0, b.lives)} ${b.lives === 1 ? 'life' : 'lives'}`, x0 + w, y0 - 3, 11, '#d8ccb0', 'right', 600);
    edge(false); ctx.fillStyle = 'rgba(10,9,7,0.5)'; ctx.fillRect(x0, y0 + 9, w, 4); ctx.fillStyle = col; ctx.fillRect(x0, y0 + 9, w * k, 4); // health: a thin line
    const rl = u.reload / u.st.reload; ctx.fillStyle = 'rgba(10,9,7,0.5)'; ctx.fillRect(x0, y0 + 16, w, 3); ctx.fillStyle = rl > 0 ? '#ffb070' : '#dfe8c8'; ctx.fillRect(x0, y0 + 16, w * Math.max(0, Math.min(1, 1 - rl)), 3); edge(true); // the gun: another
    const bad = [u.tracks > 0 ? `tracks ${Math.ceil(u.tracks)} s` : '', u.jam > 0 ? `turret ${Math.ceil(u.jam)} s` : '', u.engine > 0 ? `engine ${Math.ceil(u.engine)} s` : '', u.breech > 0 ? `gun ${Math.ceil(u.breech)} s` : '', u.fire > 0 ? `FIRE ${Math.ceil(u.fire)} s (R)` : '', u.loader > 0 ? 'loader stunned' : '', u.gunner > 0 ? 'gunner stunned' : '', u.driver > 0 ? 'driver stunned' : ''].filter(Boolean);
    txt(b.ammo === 'ap' ? 'armour piercing' : 'high explosive', x0, y0 + 31, 11.5, '#d8ccb0', 'left', 600); txt(rl > 0 ? `${u.reload.toFixed(1)} s` : 'loaded', x0 + w, y0 + 31, 11.5, rl > 0 ? '#ffb070' : '#dfe8c8', 'right', 600); if (bad.length) { ctx.globalAlpha = 1; txt(bad.join('  ·  '), x0, y0 - 24, 13, '#ff8a6a', 'left', 700); }
    const N = b.now, on = [N.brace > 0 ? `braced ${Math.ceil(N.brace)}` : '', N.puff > 0 ? `inflated ${Math.ceil(N.puff)}` : '', N.boost > 0 ? `steam ${Math.ceil(N.boost)}` : '', N.steady > 0 ? `steady ${Math.ceil(N.steady)}` : '', N.rack > 0 ? `rack ${N.rack}` : '', N.charge ? 'charged shell' : ''].filter(Boolean).join('  ·  '); if (on) txt(on, x0, y0 - (bad.length ? 42 : 24), 12.5, '#9ff8e8', 'left', 700); ctx.globalAlpha = 1; edge(false); }
    this.deathCard();
    this.measureFrame(); if (this.hitcam.open) { const c = this.camBox(); ctx.clearRect(c.x, c.y, c.w, c.h); ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(216,208,192,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(c.x, c.y, c.w, c.h); txt(this.hitcam.words, c.x + 10, c.y + c.h - 13, 12, '#ffd8a0', 'left', 800); } if (this.minds) drawMinds(this.D, this.b, (p) => this.project(p)); if (this.meter.on) this.meterHud(); this.tools?.draw(); if (sighting) return;
    // bottom right: buttons for everything (trackpad-friendly)
    const btns: [string, string, boolean, () => void][] = b.plane ? [
      ['Guns', 'Space', true, () => b.planeGuns(b.plane!.a)], ['Bomb', `B · ${b.plane.a.bombs}`, b.plane.a.bombs > 0, () => b.planeBomb(b.plane!.a)], ['Missile', `R · ${b.plane.a.missiles}`, b.plane.a.missiles > 0, () => b.planeMissile(b.plane!.a, b.lockTarget())],
      ['Flares', `F · ${b.plane.a.flares}`, b.plane.a.flares > 0, () => b.planeFlares(b.plane!.a)], ...(b.strip ? [['Land', this.land ? 'coming in' : 'L', true, () => this.comeIn()] as [string, string, boolean, () => void]] : []), ['Back', 'Q', true, () => b.land('back')],
    ] : [
      ['Scope', 'Shift', true, () => this.peep()], ['Ammo', b.ammo === 'ap' ? '1 AP' : '2 HE', true, () => { b.ammo = b.ammo === 'ap' ? 'he' : 'ap'; }], ['Mine', `M · ${u.mines}`, u.mines > 0, () => b.layMine(u)],
      [b.def.kind === 'night' ? 'Starshell' : 'Flares', `F · ${u.flares}`, u.flares > 0 && u.flareCd <= 0, () => { b.popFlare(this.aim); }], ['Repair', u.repairCd > 0 ? `${Math.ceil(u.repairCd)} s` : 'R', u.repairCd <= 0, () => this.repair()],
      ['Plane', b.planeCd > 0 ? `${Math.ceil(b.planeCd)} s` : 'Q', b.planeCd <= 0 && u.alive, () => { if (b.takeOff()) { this.look = { yaw: 0, pitch: 0 }; this.throttle = 0.85; this.assist = new PilotAssist(); } }],
    ];
    if (showB <= 0) { if (b.t < 25) { edge(true); txt('Tab, or the pointer down here: buttons   ·   Esc: all the keys', V.w - 18, V.h - 20, 12, 'rgba(239,228,200,0.8)', 'right', 600); edge(false); } }
    else btns.forEach(([name, key, on, fn], i) => { const w = 86, x = V.w - btns.length * (w + 6) - 10 + i * (w + 6), y = V.h - 70; if (D.ui.button(x, y, w, 56, name, { size: 13, disabled: !on })) fn(); txt(key, x + w / 2, y + 46, 10, 'rgba(232,220,192,0.75)', 'center', 600); });
    // the crew's tricks, above: they fill up again as they come back
    if (!b.plane && showB <= 0) { // the tricks, only as words while they are worth knowing about: what is coming back, and when
      const L = [[b.play.key, 'E', b.cds.special ?? 0], ...CREW.filter((c) => b.crew[c.id]).map((c) => [c.ability, c.key, b.cds[c.id] ?? 0])] as [string, string, number][]; edge(true); L.forEach(([n, k, left], i) => { if (left > 0) txt(`${n}  ${Math.ceil(left)} s`, V.w - 18, V.h - 44 - i * 18, 12, 'rgba(239,228,200,0.6)', 'right', 600); else void k; }); edge(false); }
    if (!b.plane && showB > 0) {
      const T: { id: Skill | 'special'; name: string; key: string; cd: number; does: string }[] = [{ id: 'special', name: b.play.key, key: 'E', cd: b.play.cd, does: b.play.does }, ...CREW.filter((c) => b.crew[c.id]).map((c) => ({ id: c.id, name: c.ability, key: c.key, cd: c.cd, does: c.does }))];
      T.forEach((q, i) => { const w = 118, h = 40, x = V.w - (T.length - i) * (w + 6) - 10, y = V.h - 118, left = b.cds[q.id] ?? 0, hov = D.hover(x, y, w, h); ctx.fillStyle = 'rgba(14,12,9,0.66)'; D.ui.rr(x, y, w, h, 7); ctx.fill(); if (left > 0) { ctx.save(); D.ui.rr(x, y, w, h, 7); ctx.clip(); ctx.fillStyle = 'rgba(159,248,232,0.14)'; ctx.fillRect(x, y, w * (1 - left / q.cd), h); ctx.restore(); } D.ui.rr(x, y, w, h, 7); ctx.strokeStyle = left > 0 ? 'rgba(216,208,192,0.2)' : hov ? '#dffcf4' : '#9ff8e8'; ctx.lineWidth = 1.5; ctx.stroke();
        txt(q.name, x + w / 2, y + 15, 11.5, left > 0 ? 'rgba(232,220,192,0.5)' : '#eafcf4', 'center', 800); txt(left > 0 ? `${Math.ceil(left)} s` : q.key, x + w / 2, y + 30, 10, left > 0 ? '#ffb070' : 'rgba(159,248,232,0.85)', 'center', 700); if (hov) txt(q.does, V.w - 16, y - 14, 12.5, '#eafcf4', 'right', 700); if (D.clickIn(x, y, w, h)) this.trick(q.id); });
    }
    // the minimap
    if (!this.map) return; const ms = 150, mx = V.w - ms - 14, my = 14; ctx.globalAlpha = 0.86; ctx.drawImage(this.mm, mx, my, ms, ms); ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(216,208,192,0.4)'; ctx.strokeRect(mx, my, ms, ms);
    const toM = (p: { x: number; z: number }) => ({ x: mx + ((p.x + HALF) / SIZE) * ms, y: my + ((p.z + HALF) / SIZE) * ms });
    if (b.T.rail.length) { ctx.strokeStyle = 'rgba(30,24,20,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.beginPath(); b.T.rail.forEach(([x, z], i) => { const q = toM({ x, z }); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }); ctx.stroke(); ctx.setLineDash([]); for (const c of b.cars) if (c.alive && c.car!.on && Math.abs(c.pos.x) < HALF && Math.abs(c.pos.z) < HALF) { const q = toM(c.pos); ctx.fillStyle = c.car!.kind === 'engine' ? '#ffb070' : '#ff6a4a'; ctx.fillRect(q.x - 1.5, q.y - 1.5, 3, 3); } }
    for (const c of b.clouds) { const q = toM(c.pos); ctx.fillStyle = 'rgba(20,18,30,0.6)'; ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(2, c.r / SIZE * ms), 0, 6.3); ctx.fill(); }
    for (const o of b.objectives) { if (o.kind === 'ace' && o.owner && !o.cap) continue; const q = toM(o.pos); if (o.kind === 'search') { ctx.fillStyle = 'rgba(255,150,90,0.25)'; ctx.beginPath(); ctx.arc(q.x, q.y, o.r / SIZE * ms, 0, 6.3); ctx.fill(); } ctx.strokeStyle = o.owner === 0 ? '#7fd8ff' : o.owner === 1 ? '#ff6a4a' : '#e8e0d0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, Math.PI * 2); ctx.stroke(); }
    for (const e of b.units) { if (!e.alive || (e.team === 1 && !e.spotted)) continue; const q = toM(e.body.chassis.position); ctx.fillStyle = e.player ? '#ffffff' : e.truck ? '#ffe08a' : e.team === 0 ? '#7fd8ff' : '#ff6a4a'; const s = e.player ? 5 : 3; ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s); }
    for (const p of b.planes) if (p.a.alive && Math.max(Math.abs(p.a.pos.x), Math.abs(p.a.pos.z)) < HALF) { const q = toM(p.a.pos); ctx.fillStyle = '#ff9a7a'; ctx.beginPath(); ctx.arc(q.x, q.y, 2.5, 0, Math.PI * 2); ctx.fill(); }
    if (b.plane) { const e = (v: number) => Math.max(-HALF, Math.min(HALF, v)), q = toM({ x: e(b.plane.a.pos.x), z: e(b.plane.a.pos.z) }); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, Math.PI * 2); ctx.fill(); }
    const cq = this.camera.position, cp = toM({ x: Math.max(-HALF, Math.min(HALF, cq.x)), z: Math.max(-HALF, Math.min(HALF, cq.z)) }), fw = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(cp.x, cp.y); ctx.lineTo(cp.x + fw.x * 16, cp.y + fw.z * 16); ctx.stroke();
  }
  /** being hit: a red arc on the side the blow came from; it turns with the view, so turning toward it brings it to the top */
  /** inside a cloud everything goes white, and rags of it stream past */
  private cloudHud() {
    const { ctx, V } = this.D, b = this.b, a = b.plane?.a; if (!a) { this.white = 0; return; } const k = b.W.clouds.thick(this.camera.position); this.white += (k - this.white) * 0.12; if (this.white < 0.01) return;
    const m = b.W.mood, g = m.sunI < 1 && m.wet < 0.5 ? [40, 48, 62] : m.gain < 0.7 ? [150, 158, 164] : [226, 228, 228], col = (q: number) => `rgba(${g.join(',')},${q})`; ctx.fillStyle = col(0.78 * this.white); ctx.fillRect(0, 0, V.w, V.h); if (this.calm) return;
    for (let i = 0; i < 26; i++) { const h = Math.sin(i * 127.1) * 43758.5, an = (h - Math.floor(h)) * 6.283, t = (b.t * (1.1 + (i % 5) * 0.23) + i * 0.37) % 1, R = Math.hypot(V.w, V.h) * 0.55, r0 = R * t * t, r1 = r0 + 30 + 240 * t; ctx.strokeStyle = `rgba(255,255,255,${0.11 * this.white * t * (1 - t) * 4})`; ctx.lineWidth = 6 + 26 * t; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(V.w / 2 + Math.cos(an) * r0, V.h / 2 + Math.sin(an) * r0); ctx.lineTo(V.w / 2 + Math.cos(an) * r1, V.h / 2 + Math.sin(an) * r1); ctx.stroke(); }
  }
  private lost: { at: THREE.Vector3; t: number } | null = null; private rang = false;
  /** the card: who, from where, through what, and one thing to try */
  private deathCard() {
    const b = this.b, u = b.player, E = u.end; if (u.alive || !E) { this.rang = false; return; } if (!this.rang) { this.rang = true; const A = this.D.audio; A.duck?.(2.6); A.tone(2350, 2.2, 'sine', 0.035, 0.97, 0, 0, A.musBus); A.tone(68, 1.6, 'sine', 0.16, 0.5, 0, 0, A.musBus); }
    if (E.t < 0.9 || b.plane) return; const { ctx, V, ui } = this.D, F = FONT, B = E.blow, me = b.unitPos(u), f = u.body.forward(), k = b.killer, at = k ? b.unitPos(k) : B?.from ?? null, w = Math.min(560, V.w - 40), x = (V.w - w) / 2, y = V.h - 214, a = Math.min(1, (E.t - 0.9) / 0.5);
    const who = B?.kind === 'fire' ? (E.by ? `Burned out: ${E.by} set the fire` : 'Burned out') : B?.kind === 'mine' ? 'You ran over a mine' : B?.kind === 'ram' ? `${E.by} rammed you` : E.by ? `${E.by} got you` : 'You were hit';
    const where = [at && B?.kind !== 'mine' && B?.kind !== 'fire' ? `from ${fromSide(me, new THREE.Vector3(f.x, 0, f.z), at)}, ${Math.round(me.distanceTo(at) / 5) * 5} m` : '', B?.through && B.plate ? `through the ${B.plate}` : B?.kind === 'burst' ? 'a burst close by' : ''].filter(Boolean).join('  ·  ');
    ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(14,12,10,0.72)'; ctx.fillRect(x, y, w, 116); ctx.fillStyle = '#c8553a'; ctx.fillRect(x, y, 3, 116);
    ui.txt(who, x + 20, y + 26, 20, '#f4ecd8', 'left', F, 800); ui.txt(where, x + 20, y + 51, 14, '#d8ccb0', 'left', F, 600); ui.wrap(tipFor(B, !!k && fromSide(me, new THREE.Vector3(f.x, 0, f.z), at!) !== 'in front'), x + 20, y + 76, w - 40, 14, '#ffd8a0', 1.35, 'left', 600);
    ui.txt(b.lives > 0 ? `back in ${Math.max(1, Math.ceil(b.respawnT))}` : '', x + w - 18, y + 26, 14, '#ffb070', 'right', F, 700); ctx.restore();
  }
  private white = 0;
  /** being hit: the edges of the screen say how bad it is */
  private hurtHud() {
    const { ctx, V } = this.D, b = this.b, f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion), me = b.plane ? b.plane.a.pos : b.unitPos(b.player), r = Math.min(V.w, V.h) * (b.scope && !b.plane ? 0.37 : 0.235);
    // nearly done for: the edge of the picture goes red, and breathes (it holds still in calm mode)
    { const h = b.plane ? b.plane.a.hp / b.plane.a.maxHp : b.player.hp / b.player.maxHp; if (h > 0 && h < 0.25 && (b.plane || b.player.alive)) { const k = (0.34 + (0.25 - h) * 1.2) * (this.calm ? 0.8 : 0.8 + 0.2 * Math.sin(b.t * 5.2)), q = ctx.createRadialGradient(V.w / 2, V.h / 2, Math.min(V.w, V.h) * 0.42, V.w / 2, V.h / 2, Math.hypot(V.w, V.h) * 0.54); q.addColorStop(0, 'rgba(150,20,10,0)'); q.addColorStop(1, `rgba(150,20,10,${k})`); ctx.fillStyle = q; ctx.fillRect(0, 0, V.w, V.h); } }
    for (const g of b.glints) { const p = b.muzzlePos(g.u); p.y += 0.5; const q = this.project(p), k = (b.t - g.t) / 0.9, s = Math.sin(Math.PI * Math.min(1, k)) * (0.75 + 0.25 * Math.sin(k * 26)); if (!q.vis) continue; ctx.save(); ctx.translate(q.x, q.y); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 10; ctx.fillStyle = `rgba(255,252,236,${s})`; for (const [L, w, a] of [[30, 2.2, 0], [22, 2.2, Math.PI / 2], [9, 1.6, Math.PI / 4], [9, 1.6, -Math.PI / 4]]) { ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-L * s, 0); ctx.lineTo(0, -w); ctx.lineTo(L * s, 0); ctx.lineTo(0, w); ctx.fill(); ctx.restore(); } ctx.restore(); }
    for (const h of b.hurts) {
      if (!h.felt) { h.felt = true; this.shake = Math.min(1, this.shake + 0.25 + h.amt * 0.6); }
      const a = bearing(f, me, h.from) - Math.PI / 2, k = Math.min(1, (2.4 - h.t) / 1.2), half = 0.2 + h.amt * 0.22, w = 7 + h.amt * 9;
      ctx.save(); ctx.translate(V.w / 2, V.h / 2); ctx.rotate(a); ctx.globalAlpha = k; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6;
      // a crescent, thick in the middle, with a point on its outer edge: its shape alone says which way
      const o = r + w; ctx.fillStyle = '#ff5a3c'; ctx.beginPath(); ctx.moveTo(r * Math.cos(half), -r * Math.sin(half)); ctx.quadraticCurveTo(o * 1.02 + w, 0, r * Math.cos(half), r * Math.sin(half)); ctx.arc(0, 0, r, half, -half, true); ctx.fill();
      ctx.beginPath(); ctx.moveTo(o + w * 0.2, -8); ctx.lineTo(o + 14, 0); ctx.lineTo(o + w * 0.2, 8); ctx.fill(); ctx.restore();
    }
  }
  /** where the barrel is, in the sight and out of it: a ring that closes as the gun loads, and locks onto the middle when the gun has got there */
  private gunMark(at: THREE.Vector3, noteY: number) {
    const { ctx, V, ui, audio } = this.D, u = this.b.player, p = this.project(at), cx = V.w / 2, cy = V.h / 2, off = Math.hypot(p.x - cx, p.y - cy), on = p.vis && off < (this.locked ? 7 : 4), rl = Math.min(1, u.reload / u.st.reload);
    if (on && !this.locked && this.b.scope) audio.tone(1500, 0.025, 'square', 0.02, 0.9); this.locked = on;
    // off the edge of the view, an arrow on the rim says which way the turret still has to come
    const lim = Math.min(V.w, V.h) * (this.b.scope ? 0.4 : 0.3), out = !p.vis || off > lim, a = p.vis ? Math.atan2(p.y - cy, p.x - cx) : at.clone().sub(this.camera.position).dot(new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion)) > 0 ? 0 : Math.PI;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 3; ctx.strokeStyle = ctx.fillStyle = rl > 0 ? 'rgba(255,176,112,0.95)' : on ? '#c8ffc0' : 'rgba(159,232,160,0.95)'; ctx.lineWidth = on ? 3 : 2;
    if (out) { ctx.translate(cx + Math.cos(a) * lim, cy + Math.sin(a) * lim); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.fill(); }
    else {
      // the aiming circle: no shell can leave it, and it is drawn exactly as wide as that. Keep still and it closes
      const px = V.h / 2 / Math.tan((this.camera.fov * Math.PI) / 360), r = Math.tan(u.spread) * px, ring = Math.max(18, r + 7); if (r > 5) { ctx.save(); ctx.lineWidth = 1.5; ctx.globalAlpha = 0.9; ctx.strokeStyle = '#f4f0dc'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke(); ctx.restore(); }
      ctx.beginPath(); ctx.arc(p.x, p.y, ring, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - rl)); ctx.stroke();
      // will it go through? full, half or empty, as well as green, amber or red
      const W = this.read?.what, full = W === 'penetrated', half = W === 'maybe' || W === 'tracks'; if (!W) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 7); ctx.fill(); } else { ctx.strokeStyle = ctx.fillStyle = full ? '#7dff8a' : half ? '#ffd24a' : '#ff6a4a'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 7); ctx.stroke(); if (full || half) { ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, full ? 0 : Math.PI / 2, full ? 7 : Math.PI * 1.5); ctx.fill(); } }
    }
    ctx.restore(); if (u.stop) ui.txt(u.stop === 'low' ? 'GUN CAN’T GO LOWER' : 'GUN CAN’T GO HIGHER', cx, noteY, 13, '#ffb070', 'center', FONT, 800);
  }
  private tankCrosshair() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.b, u = b.player, cx = V.w / 2, cy = V.h / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx - 5, cy); ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + 14, cy); ctx.moveTo(cx, cy + 5); ctx.lineTo(cx, cy + 14); ctx.stroke();
    if (u.alive) this.gunMark(b.gunMark(u, this.aim ? this.aim.distanceTo(b.muzzlePos(u)) : 800), cy - 74);
    if (this.range > 0) D.ui.txt(`${Math.round(this.range)} m`, cx + 24, cy + 22, 11, 'rgba(255,255,255,0.7)', 'left', FONT, 600);
    this.verdict(cx, cy + 46);
  }
  /** the plate under the crosshair: what it is worth at this lean, and what the shell in the breech would make of it */
  private verdict(x: number, y: number) {
    const R = this.read; if (!R) return; const [w, col] = { penetrated: ['GOES THROUGH', '#9fe8a0'], maybe: ['MIGHT', '#ffd870'], stopped: ['TOO THICK', '#ff8a6a'], bounced: ['TOO STEEP', '#fff0a0'], tracks: ['BREAKS THE TRACK', '#ffd870'] }[R.what];
    this.D.ui.txt(w, x, y, 14, col, 'center', FONT, 800); this.D.ui.txt(`${R.plate}  ${R.eff > 900 ? '900+' : Math.round(R.eff)} mm at ${Math.round(R.ang * 57.3)}°`, x, y + 16, 11, 'rgba(255,248,230,0.85)', 'center', FONT, 700);
  }
  /** your tank from above, turning with the view; each part goes red while it is broken */
  private silhouette(x: number, y: number) {
    const { ctx } = this.D, u = this.b.player, [w, l] = [15, 25], ok = '#8f9a80', bad = '#ff5a3c', f = u.body.forward(), look = this.b.plane ? 0 : Math.atan2(f.x, f.z) - this.yaw - Math.PI; ctx.save(); ctx.translate(x, y); ctx.rotate(-look); ctx.globalAlpha = u.alive ? 1 : 0.35;
    ctx.fillStyle = u.tracks > 0 ? bad : '#5a604e'; for (const s of [-1, 1]) { this.D.ui.rr(s * (w + 1) - 4, -l, 8, l * 2, 3); ctx.fill(); } ctx.fillStyle = ok; ctx.beginPath(); ctx.moveTo(-w + 3, l - 2); ctx.lineTo(-w + 3, -l + 7); ctx.lineTo(-w + 8, -l); ctx.lineTo(w - 8, -l); ctx.lineTo(w - 3, -l + 7); ctx.lineTo(w - 3, l - 2); ctx.fill();
    ctx.fillStyle = u.engine > 0 ? bad : '#6e785f'; ctx.fillRect(-w + 6, l - 15, w * 2 - 12, 10); ctx.rotate(-u.yaw); ctx.fillStyle = u.breech > 0 ? bad : '#c8d0b0'; ctx.fillRect(-1.8, -l - 8, 3.6, l + 6); ctx.fillStyle = u.jam > 0 ? bad : '#b8c2a0'; ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, 6.3); ctx.fill(); ctx.restore();
  }
  private scopeHud() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.b, u = b.player, cx = V.w / 2, cy = V.h / 2, r = Math.min(V.w, V.h) * 0.47, F = this.finder;
    // the tube: black round the glass, a soft shadow ring that slides a little as the eye moves with the gun
    ctx.save(); ctx.fillStyle = '#060605'; ctx.beginPath(); ctx.rect(0, 0, V.w, V.h); ctx.arc(cx, cy, r, 0, Math.PI * 2, true); ctx.fill('evenodd'); ctx.restore();
    const sway = this.calm ? 0 : 1, ox = sway * (Math.sin(b.t * 0.9) * 2 + this.recoil * 5), oy = sway * (Math.cos(b.t * 1.3) * 2 + this.recoil * 16);
    const g = ctx.createRadialGradient(cx + ox, cy + oy, r * 0.84, cx, cy, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(4,5,3,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0.85)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    // the gun's own smoke blows across the glass and is gone in under 0.8 s
    const puffT = u.st.reload * (b.ammo === 'he' ? 0.8 : 1) - u.reload; if (u.reload > 0 && puffT < 0.75) { const k = puffT / 0.75; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip(); for (let i = 0; i < 6; i++) { const x = cx + r * (-0.5 + i * 0.22 + k * 1.5), y = cy + r * (0.35 - 0.3 * k + Math.sin(i * 2.3) * 0.28), q = r * (0.28 + 0.4 * k), s = ctx.createRadialGradient(x, y, 0, x, y, q), a = 0.38 * (1 - k) ** 1.4; s.addColorStop(0, `rgba(206,198,184,${a})`); s.addColorStop(1, 'rgba(206,198,184,0)'); ctx.fillStyle = s; ctx.fillRect(x - q, y - q, q * 2, q * 2); } ctx.restore(); }
    ctx.fillStyle = 'rgba(30,28,20,0.16)'; for (let i = 0; i < 16; i++) { const a = i * 2.4, q = r * (0.35 + 0.6 * ((i * 0.618) % 1)); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 0.8 + (i % 3) * 0.7, 0, 7); ctx.fill(); } // dust on the glass
    ctx.strokeStyle = 'rgba(12,12,12,1)'; ctx.lineWidth = 1.6; ctx.shadowColor = 'rgba(255,250,225,0.75)'; ctx.shadowBlur = 3; // a pale edge: black marks still read over dark hills
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx - 30, cy); ctx.moveTo(cx + 30, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 10, cy + 9); ctx.lineTo(cx, cy); ctx.lineTo(cx + 10, cy + 9); ctx.stroke();
    // drop marks: put the mark for a target's range on the target and fire. The one for the measured range lights up
    const v = b.shellSpeed(u), eye = b.sightEye(u), look = this.lookDir(), mz = b.muzzlePos(u), at = (M?: number[]) => dropMarks(eye, look, mz, v, b.shellDrag(u), this.sight, this.camera.fov, V.h, r - 10, M ? 0 : 14, M);
    if (!u.st.lob) {
      for (const m of at()) { const w = 8 + m.r / 100, y = cy + m.y; if (m.y > 0 && m.y < 24) continue; ctx.beginPath(); ctx.moveTo(cx - w, y); ctx.lineTo(cx + w, y); ctx.stroke(); D.ui.txt(String(m.r / 100), cx + w + 6, y + 1, 11, 'rgba(20,20,20,0.95)', 'left', FONT, 700); }
      if (F.held > 0 && F.held !== this.sight) for (const m of at([F.held])) { ctx.save(); ctx.strokeStyle = '#ffd24a'; ctx.shadowColor = '#000'; ctx.lineWidth = 2.5; const y = cy + m.y; ctx.beginPath(); ctx.moveTo(cx - 22, y); ctx.lineTo(cx - 5, y); ctx.moveTo(cx + 5, y); ctx.lineTo(cx + 22, y); ctx.stroke(); D.ui.txt(`${m.r}`, cx - 28, y + 1, 12, '#ffd24a', 'right', FONT, 800); ctx.restore(); }
    }
    this.gunMark(u.st.lob ? b.gunMark(u, this.aim?.distanceTo(mz) ?? 800) : b.gunMark(u, this.sight, eye), cy - r * 0.62); this.verdict(cx, cy + r * 0.46);
    ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
    const close = b.P.ray(new CANNON.Vec3(mz.x, mz.y, mz.z), new CANNON.Vec3(mz.x + look.x * 14, mz.y + look.y * 14, mz.z + look.z * 14), u.body.chassis); if (close.hasHit && this.range > 25) D.ui.txt('BLOCKED', cx, cy - 80, 14, '#ff8a6a', 'center', FONT, 800);
    D.ui.txt(F.t > 0 ? 'MEASURING' : F.held > 0 ? `${F.held} m` : 'RANGE —', cx, cy + r * 0.7, 16, F.held > 0 ? '#ffd24a' : '#e8f0d8', 'center', FONT, 800);
    D.ui.txt(this.sight !== BATTLE_SIGHT ? `SIGHT ${this.sight} m` : F.held > 0 ? 'E: set the sight to it' : 'E: measure the range', cx, cy + r * 0.7 + 20, 12, 'rgba(232,240,216,0.85)', 'center', FONT, 700);
    D.ui.txt(`×${ZOOMS[this.zoom]}  ·  Z`, cx, cy + r * 0.7 + 38, 11, 'rgba(232,240,216,0.7)', 'center', FONT, 600);
    const rl = u.reload; D.ui.txt(rl > 0 ? u.reload.toFixed(1) : 'READY', cx - r * 0.62, cy + r * 0.36, 14, rl > 0 ? '#ffb070' : '#9fe8a0', 'center', FONT, 800); D.ui.txt(b.ammo === 'ap' ? 'AP' : 'HE', cx + r * 0.62, cy + r * 0.36, 14, '#e8f0d8', 'center', FONT, 800);
    ctx.shadowColor = 'transparent';
  }
  /** would a burst fired now hit a fighter? */
  private wouldHit(a: Aircraft) { const f = a.forward(); return this.b.planes.some((p) => { if (!p.a.alive || p.a.team !== 1) return false; const d = p.a.pos.distanceTo(a.pos); if (d > 700) return false; const L = this.b.leadOn(a, p.a); return !!L && L.sub(a.pos).angleTo(f) < 4.5 / d; }); }
  private planeHud() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.b, a = b.plane!.a, cx = V.w / 2, cy = V.h / 2;
    const green = 'rgba(150,255,180,1)';
    // the gun cross, where the nose points
    const nose = this.project(a.pos.clone().addScaledVector(a.forward(), 400)); if (nose.vis) { ctx.strokeStyle = green; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(nose.x, nose.y, 10, 0, Math.PI * 2); if (this.wouldHit(a)) { ctx.fillStyle = 'rgba(255,120,80,0.75)'; ctx.fill(); } ctx.moveTo(nose.x - 22, nose.y); ctx.lineTo(nose.x - 10, nose.y); ctx.moveTo(nose.x + 10, nose.y); ctx.lineTo(nose.x + 22, nose.y); ctx.stroke(); }
    if (nose.vis && a.heat > 0.12) { ctx.strokeStyle = a.hot ? '#ff5a3a' : a.heat > 0.7 ? '#ffb060' : 'rgba(150,255,180,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(nose.x, nose.y, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * a.heat); ctx.stroke(); if (a.hot) D.ui.txt('GUNS HOT', nose.x, nose.y + 32, 11, '#ff7a5a', 'center', FONT, 800); ctx.lineWidth = 1.5; }
    // lead circles: where to put the gun cross to hit each enemy fighter
    for (const p of b.planes) if (p.a.alive && p.a.team === 1 && p.a.pos.distanceTo(a.pos) < 1500) {
      const L = p.a.pos.distanceTo(a.pos) < 700 ? b.leadOn(a, p.a) : null, lp = L ? this.project(L) : { x: 0, y: 0, vis: false }, tp = this.project(p.a.pos);
      if (tp.vis) { ctx.strokeStyle = '#ff8a6a'; ctx.strokeRect(tp.x - 12, tp.y - 12, 24, 24); D.ui.txt(`${Math.round(p.a.pos.distanceTo(a.pos))} m`, tp.x, tp.y - 18, 10, '#ff8a6a', 'center', FONT, 700); }
      if (lp.vis) { ctx.strokeStyle = '#ffd08a'; ctx.beginPath(); ctx.arc(lp.x, lp.y, 7, 0, Math.PI * 2); ctx.stroke(); if (tp.vis) { ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(tp.x, tp.y); ctx.lineTo(lp.x, lp.y); ctx.stroke(); ctx.setLineDash([]); } }
    }
    // the missile lock
    const lk = a.landed ? null : b.lockTarget(); if (lk) { const pr = this.project(lk.pos); if (pr.vis) { ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 22, 0, Math.PI * 2); ctx.stroke(); D.ui.txt('LOCK', pr.x, pr.y + 34, 11, '#ff4a3a', 'center', FONT, 800); } }
    // CCIP: where a bomb would land now
    const ip = b.ccip(); if (ip && a.bombs > 0 && !a.landed) { const pr = this.project(ip); if (pr.vis) { ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 9, 0, Math.PI * 2); ctx.moveTo(pr.x, pr.y - 14); ctx.lineTo(pr.x, pr.y + 14); ctx.stroke(); if (nose.vis) { ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.moveTo(nose.x, nose.y); ctx.lineTo(pr.x, pr.y); ctx.stroke(); ctx.setLineDash([]); } const T = b.fallT.t; D.ui.txt(T < 1.25 ? 'TOO LOW' : 'BOMB', pr.x + 14, pr.y > this.D.V.h - 150 ? this.D.V.h - 170 : pr.y + 4, 10, T < 1.25 ? '#ff7a5a' : green, 'left', FONT, 700); }
      else if (nose.vis) { // off the picture: a line from the nose toward it, and how long the bomb would fall
        const v = ip.clone().applyMatrix4(this.camera.matrixWorldInverse), n = Math.hypot(v.x, v.y) || 1, x1 = nose.x + (v.x / n) * 170, y1 = nose.y - (v.y / n) * 170, T = b.fallT.t; ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.moveTo(nose.x, nose.y); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(x1 - 7, y1 - 5); ctx.lineTo(x1, y1 + 5); ctx.lineTo(x1 + 7, y1 - 5); ctx.stroke(); D.ui.txt(T < 1.25 ? 'TOO LOW' : `${T.toFixed(1)} s`, x1 + 12, y1 + 4, 11, T < 1.25 ? '#ff7a5a' : green, 'left', FONT, 700);
      } }
    // the strip: where to mend and rearm, louder when there is need of it
    if (b.strip) { const S = b.strip, sp = new THREE.Vector3(S.x, heightAt(b.T, S.x, S.z) + 4, S.z), d = sp.distanceTo(a.pos), need = a.hp < a.maxHp * 0.6 || (!a.bombs && !a.missiles), pr = this.project(sp); if (pr.vis && (need || d < 900)) D.ui.txt(`STRIP ${Math.round(d)} m`, pr.x, pr.y, need ? 13 : 11, need ? '#9ff8e8' : 'rgba(159,248,232,0.7)', 'center', FONT, 800);
      if (!a.landed && (this.land || need)) D.ui.txt(this.land ? 'Coming in to land. Steer to take over.' : 'L: land on the strip to mend and rearm', cx, cy + 128, 14, '#9ff8e8', 'center', FONT, 700); if (a.landed && a.brake) D.ui.txt('The ground crew is at work', cx, cy + 128, 15, '#9ff8e8', 'center', FONT, 700);
      const hurt = (Object.entries(a.parts) as [string, number][]).filter(([, v]) => v < 0.6).map(([k]) => (k === 'left' || k === 'right' ? `${k} wing` : k)); if (hurt.length) D.ui.txt(`hit: ${hurt.join(', ')}`, cx, V.h - 114, 12, '#ff9a7a', 'center', FONT, 700); }
    // speed, altitude, throttle
    const gy = heightAt(b.T, a.pos.x, a.pos.z);
    D.ui.txt(`${Math.round(a.speed * 3.6)} km/h`, cx - 210, cy, 16, green, 'right', FONT, 800);
    D.ui.txt(`${Math.round(a.pos.y)} m`, cx + 210, cy, 16, green, 'left', FONT, 800);
    D.ui.txt(`${Math.round(a.pos.y - gy)} m above ground`, cx + 210, cy + 20, 11, green, 'left', FONT, 600);
    D.ui.txt(`throttle ${Math.round(this.throttle * 100)}%`, cx - 210, cy + 20, 11, a.buffet > 0.12 ? '#ff6a5a' : green, 'right', FONT, 700);
    D.ui.txt(`${a.g.toFixed(1)} g`, cx - 210, cy + 37, 11, Math.abs(a.g) > 4 ? '#ffd08a' : green, 'right', FONT, 700); if (a.buffet > 0.12) D.ui.txt(a.stall ? 'STALL · let go of the keys' : 'STALL', cx, cy + 104, 18, '#ff6a5a', 'center', FONT, 800);
    if (!this.calm && a.g > 4) { const e = Math.min(1, (a.g - 4) / 1.2) * 0.55, r = ctx.createRadialGradient(cx, cy, V.h * 0.38, cx, cy, V.w * 0.62); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, `rgba(0,0,0,${e})`); ctx.fillStyle = r; ctx.fillRect(0, 0, V.w, V.h); }
    if (this.opts.mouse) { const I = D.Input; ctx.strokeStyle = green; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(I.mx, I.my, 6, 0, 6.3); ctx.stroke(); if (nose.vis) { ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(nose.x, nose.y); ctx.lineTo(I.mx, I.my); ctx.stroke(); ctx.globalAlpha = 1; } }
    D.ui.txt(`plane ${Math.max(0, Math.round(a.hp))}%   ·   bombs ${a.bombs}   ·   missiles ${a.missiles}   ·   flares ${a.flares}   ·   V: ${this.opts.mouse ? 'fly by keys' : 'fly by pointer'}`, cx, V.h - 96, 12, green, 'center', FONT, 700);
    if (b.groundWarning() !== null && Math.sin(b.t * 16) > -0.4) D.ui.txt('PULL UP', cx, cy + 74, 22, '#ff6a4a', 'center', FONT, 800);
    // a bar level with the real horizon, whatever the camera does
    const Q = this.camera.quaternion, roll = Math.atan2(-new THREE.Vector3(1, 0, 0).applyQuaternion(Q).y, new THREE.Vector3(0, 1, 0).applyQuaternion(Q).y); ctx.save(); ctx.translate(cx, cy); ctx.rotate(-roll); ctx.strokeStyle = 'rgba(150,255,180,0.65)'; ctx.beginPath(); ctx.moveTo(-160, 0); ctx.lineTo(-60, 0); ctx.moveTo(60, 0); ctx.lineTo(160, 0); ctx.stroke(); ctx.restore();
  }
  private minimap() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, T = this.b.T, img = x.createImageData(256, 256);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
      const ix = Math.round(i / 255 * (N - 1)), iz = Math.round(j / 255 * (N - 1)), k = iz * N + ix, h = T.h[k], hx = T.h[Math.min(k + 1, T.h.length - 1)] - h;
      let r = 92, g = 110, bb = 70; if (T.splat[k * 4 + 1] > 0.5) { r = 120; g = 116; bb = 108; } if (T.forest[k] > 0.35) { r = 48; g = 70; bb = 42; } if (T.splat[k * 4 + 2] > 0.5) { r = 170; g = 160; bb = 140; } if (h < T.waterY) { r = 50; g = 80; bb = 100; }
      const sh = Math.max(0.5, Math.min(1.3, 1 - hx * 0.06)), o = (j * 256 + i) * 4; img.data[o] = r * sh; img.data[o + 1] = g * sh; img.data[o + 2] = bb * sh; img.data[o + 3] = 235;
    }
    x.putImageData(img, 0, 0); return c;
  }
  private ears!: Ears;
  sound(k: string, at: THREE.Vector3, size: number) { (this.ears ??= new Ears(this.D.audio)).play(k, at.distanceTo(this.camera.position), size, this.b.scope && !this.b.plane); }
}

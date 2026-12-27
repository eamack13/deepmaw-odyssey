// Iron Tide's camera, input and HUD (Owner Playtest Feedback #1, item 1).
// - The camera orbits freely (arrows or drag), zooms (scroll), and never clips through terrain or houses.
// - Aiming works everywhere, above the horizon too: the crosshair is the camera's ray; the gun solves the arc to it.
// - Shift (or right-click, or the Scope button) is a sniper scope: zoom, a range finder, gravity-drop marks.
// - In the air: a chase camera with free look (drag), a CCIP bomb pipper, lead circles, a lock box.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import type { DeepAPI } from '../../deep/types';
import { getGL, sizeGL } from '../../../engine/gl';
import { bearing, dropMarks, magnification, sightFov } from './scope';
import { heightAt, N, HALF, SIZE } from './terrain';
import { Battle3D, MAX_LIVES, PLANE_CD, type BattleInput } from './battle';
import { leadPoint, PilotAssist } from './plane';

const FONT = 'Rubik, system-ui, sans-serif';
export class BattleView3D {
  camera = new THREE.PerspectiveCamera(58, 1, 0.5, 9000);
  yaw = 0; pitch = 0.22; dist = 17; zoom = 0;
  look = { yaw: 0, pitch: 0 }; // free look while flying
  aim: THREE.Vector3 | null = null; range = 0;
  throttle = 0.85; private assist = new PilotAssist(); private beepT = 0;
  private drag: { x: number; y: number; moved: boolean } | null = null; private lastDrag = false; private pending: { x: number; y: number }[] = [];
  private mm: HTMLCanvasElement;
  private camPos = new THREE.Vector3(); private shake = 0; private shakeT = 0; calm = false;
  quality: 'low' | 'medium' | 'high' = 'medium';
  constructor(public D: DeepAPI, public b: Battle3D) {
    this.yaw = b.player.body.heading + Math.PI;
    this.mm = this.minimap();
    const cv = D.cv;
    this.onDown = (e: PointerEvent) => { if (e.button === 0) { this.drag = { x: e.clientX, y: e.clientY, moved: false }; this.lastDrag = false; } if (e.button === 2) this.b.scope = !this.b.scope; };
    this.onMove = (e: PointerEvent) => { const d = this.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 6) return; d.moved = true; d.x = e.clientX; d.y = e.clientY; this.rotate(-dx * 0.005, dy * 0.004); };
    this.onUp = () => { if (this.drag?.moved) this.lastDrag = true; this.drag = null; if (this.b.plane) { /* free look springs back */ } };
    this.onWheel = (e: WheelEvent) => { if (e.ctrlKey) e.preventDefault(); if (this.b.scope) this.zoom = Math.max(0, Math.min(2, this.zoom + (e.deltaY < 0 ? 1 : -1) * 0.34)); else this.dist = Math.max(7, Math.min(60, this.dist * (1 + e.deltaY * 0.0012))); };
    cv.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove); addEventListener('pointerup', this.onUp); cv.addEventListener('wheel', this.onWheel, { passive: false });
    b.sound = (k, at, size) => this.sound(k, at, size);
  }
  private onDown: (e: PointerEvent) => void; private onMove: (e: PointerEvent) => void; private onUp: () => void; private onWheel: (e: WheelEvent) => void;
  dispose() { const cv = this.D.cv; cv.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove); removeEventListener('pointerup', this.onUp); cv.removeEventListener('wheel', this.onWheel); }
  private rotate(dy: number, dp: number) {
    const k = this.b.scope ? 0.25 / (1 + this.zoom * 2) : 1;
    if (this.b.plane) { this.look.yaw += dy; this.look.pitch = Math.max(-1.2, Math.min(1.2, this.look.pitch + dp)); return; }
    this.yaw += dy * k; this.pitch = Math.max(-0.6, Math.min(1.25, this.pitch + dp * k));
  }

  // ---------------------------------------------------------------- input
  input(dt: number): BattleInput {
    const I = this.D.Input, K = I.keys as Record<string, boolean>, Pk = I.pressed as Record<string, boolean>, b = this.b;
    // one-shot keys are consumed when handled, so a press acts exactly once however the frames fall
    const P = new Proxy(Pk, { get: (o, k: string) => { const v = !!o[k]; if (v) o[k] = false; return v; } });
    const out: BattleInput = { throttle: 0, steer: 0, aim: null, fire: false, direct: false, flight: null, guns: false, bomb: false, missile: false };
    if (b.plane) {
      if (K['KeyW']) this.throttle = Math.min(1, this.throttle + dt * 0.6); if (K['KeyS']) this.throttle = Math.max(0, this.throttle - dt * 0.6);
      const on = (a: string, z: string) => (K[a] ? 1 : 0) - (K[z] ? 1 : 0);
      out.flight = this.assist.step(dt, { pitch: on('ArrowUp', 'ArrowDown'), roll: on('ArrowRight', 'ArrowLeft'), yaw: on('KeyD', 'KeyA'), free: !!(K['ShiftLeft'] || K['ShiftRight']) }, b.plane.a, this.throttle);
      out.guns = !!K['Space']; out.bomb = !!P['KeyB']; out.missile = !!P['KeyR'];
      if (P['KeyF']) b.planeFlares(b.plane.a);
      if (P['KeyQ']) b.land('back');
      if (P['KeyC'] || (!this.drag && Math.abs(this.look.yaw) + Math.abs(this.look.pitch) > 0)) { this.look.yaw *= 1 - Math.min(1, dt * 3); this.look.pitch *= 1 - Math.min(1, dt * 3); }
      return out;
    }
    // the camera: arrows orbit (slower in the scope)
    const k = this.b.scope ? 0.25 / (1 + this.zoom * 2) : 1;
    if (K['ArrowLeft']) this.yaw += 1.6 * dt * k; if (K['ArrowRight']) this.yaw -= 1.6 * dt * k;
    if (K['ArrowUp']) this.pitch = Math.max(-0.6, this.pitch - 0.9 * dt * k); if (K['ArrowDown']) this.pitch = Math.min(1.25, this.pitch + 0.9 * dt * k);
    out.throttle = (K['KeyW'] ? 1 : 0) - (K['KeyS'] ? 1 : 0); out.steer = (K['KeyD'] ? 1 : 0) - (K['KeyA'] ? 1 : 0);
    if (P['ShiftLeft'] || P['ShiftRight']) b.scope = !b.scope;
    if (P['Digit1']) b.ammo = 'ap'; if (P['Digit2']) b.ammo = 'he';
    if (P['KeyM']) b.layMine(b.player);
    if (P['KeyF'] && b.player.flares > 0 && b.player.flareCd <= 0) { b.player.flares--; b.player.flareCd = 6; b.launchFlares(0, b.unitPos(b.player)); }
    if (P['KeyR']) this.repair();
    if (P['KeyQ'] && b.takeOff()) { this.look = { yaw: 0, pitch: 0 }; this.throttle = 0.85; this.assist = new PilotAssist(); }
    out.aim = this.aim; out.direct = b.scope; out.fire = !!P['Space'];
    // a click that isn't a drag (and wasn't used by a HUD button) fires
    this.pending.push(...I.clicks.splice(0));
    if (!I.mdown) { if (!this.lastDrag && this.pending.length) out.fire = true; this.pending = []; this.lastDrag = false; }
    return out;
  }
  repair() { const u = this.b.player; if (u.repairCd > 0 || !u.alive) return; u.repairCd = 30; u.tracks = 0; u.jam = 0; u.hp = Math.min(u.st.hp * this.b.mods.armor, u.hp + 300); this.b.event('info', this.b.unitPos(u), 'Bilge pump: repaired', true); }

  // ---------------------------------------------------------------- camera and render
  render(dt: number) {
    const b = this.b, aspect = sizeGL(this.quality), R = getGL().renderer;
    if (this.camera.aspect !== aspect) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
    const cam = this.camera;
    if (b.plane) {
      // follow the plane as it is drawn (between two physics steps), so the picture never judders
      const pg = b.plane.model.group, up = new THREE.Vector3(0, 1, 0).applyQuaternion(pg.quaternion);
      const q = pg.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.look.pitch, this.look.yaw, 0, 'YXZ')));
      const back = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
      const want = pg.position.clone().addScaledVector(back, 20).addScaledVector(up, 5);
      const gy = heightAt(b.T, want.x, want.z) + 3; if (want.y < gy) want.y = gy;
      if (this.camPos.distanceToSquared(want) > 90000) this.camPos.copy(want); this.camPos.lerp(want, 1 - Math.exp(-dt * 6)); cam.position.copy(this.camPos);
      cam.up.copy(up.lerp(new THREE.Vector3(0, 1, 0), 0.4)); cam.lookAt(pg.position.clone().addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(q), 40));
      cam.fov = 64; cam.updateProjectionMatrix();
    } else {
      cam.up.set(0, 1, 0);
      const u = b.player, c = b.drawnPos(u), tgt = new THREE.Vector3(c.x, c.y + 2.4, c.z);
      const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)); // from target to camera
      if (b.scope && u.alive) {
        // the gunner's sight: from the turret, looking where the camera looks
        // the sight sits just above the gun mantlet, clear of the turret roof
        u.model.group.updateMatrixWorld(true); const eye = u.model.gun.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.9, 0)).addScaledVector(b.gunDir(u).setY(0).normalize(), 0.8);
        cam.position.copy(eye); cam.fov = sightFov(this.zoom); cam.updateProjectionMatrix(); cam.lookAt(eye.clone().sub(dir));
        this.camPos.copy(eye);
      } else {
        let want = tgt.clone().addScaledVector(dir, this.dist);
        // never through houses or rocks: pull in to whatever is between
        const r = b.P.ray(new CANNON.Vec3(tgt.x, tgt.y, tgt.z), new CANNON.Vec3(want.x, want.y, want.z), u.body.chassis);
        if (r.hasHit && r.body !== b.P.ground) want = tgt.clone().addScaledVector(dir, Math.max(3, r.distance - 1));
        // never inside a tree's crown
        for (let s2 = 0.15; s2 <= 1.001; s2 += 0.085) { const p = tgt.clone().lerp(want, s2); if (b.W.inCrown(p.x, p.y, p.z)) { want = tgt.clone().lerp(want, Math.max(0.12, s2 - 0.1)); break; } }
        // never under the ground, all along the line
        for (let s = 0.2; s <= 1; s += 0.2) { const p = tgt.clone().lerp(want, s), gy = heightAt(b.T, p.x, p.z) + 1.5; if (p.y < gy) { want.y += gy - p.y; } }
        this.camPos.lerp(want, 1 - Math.exp(-dt * 10)); cam.position.copy(this.camPos);
        cam.fov = 58; cam.updateProjectionMatrix(); cam.lookAt(tgt.clone().addScaledVector(dir, -20).add(new THREE.Vector3(0, 2, 0)));
      }
      // a knock: its square drives a smooth wobble that dies away; never in the sight, and off with reduced motion
      if (this.shake > 0) { this.shakeT += dt * 26; const a = b.scope || this.calm ? 0 : Math.min(1, this.shake) ** 2 * 0.045, t = this.shakeT; cam.rotateX(Math.sin(t) * Math.sin(t * 0.37 + 1) * a); cam.rotateY(Math.sin(t * 0.83 + 2) * Math.sin(t * 0.29) * a); cam.rotateZ(Math.sin(t * 0.61 + 4) * a * 0.7); this.shake = Math.max(0, this.shake - dt * 1.6); }
      // the aim point: whatever is under the crosshair (or far away along the ray, above the horizon)
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), from = cam.position.clone().addScaledVector(fwd, b.scope ? 4 : this.dist * 0.6), to = cam.position.clone().addScaledVector(fwd, 3000);
      const hit = b.P.ray(new CANNON.Vec3(from.x, from.y, from.z), new CANNON.Vec3(to.x, to.y, to.z), u.body.chassis);
      if (hit.hasHit) { this.aim = new THREE.Vector3(hit.hitPointWorld.x, hit.hitPointWorld.y, hit.hitPointWorld.z); this.range = this.aim.distanceTo(cam.position); }
      else { this.aim = to; this.range = 0; }
    }
    this.missileBeep(dt); b.eye.copy(cam.position); b.fx.draw(cam.position);
    b.W.update(dt, cam, b.plane ? b.plane.a.pos : b.unitPos(b.player));
    R.render(b.scene, cam);
  }
  /** the missile warning: beeps that quicken as it closes */
  private missileBeep(dt: number) {
    const m = this.b.incoming(); if (!m) { this.beepT = 0; return; }
    this.beepT -= dt; if (this.beepT > 0) return; this.beepT = Math.max(0.09, Math.min(0.7, m.eta * 0.14));
    this.D.audio.tone(m.eta < 2 ? 1500 : 1150, 0.06, 'square', 0.05, 1);
  }
  private missileHud() {
    const m = this.b.incoming(); if (!m) return;
    const ctx = this.D.ctx, V = this.D.V, cx = V.w / 2, cy = V.h / 2, v = m.pos.clone().applyMatrix4(this.camera.matrixWorldInverse), a = Math.atan2(-v.y, v.x || 1e-6);
    const near = Math.max(0, Math.min(1, 1 - m.eta / 6)), pulse = 0.65 + 0.35 * Math.sin(this.b.t * (8 + near * 22)), r = 150 - near * 30, pl = this.b.plane?.a, left = pl ? pl.flares : this.b.player.flares;
    // an arrow on a ring around the crosshair, on the side the missile comes from; it grows as it closes
    ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a); ctx.globalAlpha = pulse; ctx.fillStyle = '#ff4a3a'; ctx.strokeStyle = 'rgba(20,6,4,0.8)'; ctx.lineWidth = 2; const s = 13 + near * 9; ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, -s * 0.8); ctx.lineTo(-s * 0.3, 0); ctx.lineTo(-s * 0.7, s * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    const w = 330, y = V.h * 0.2; ctx.fillStyle = `rgba(90,14,8,${0.55 + 0.25 * pulse})`; this.D.ui.rr(cx - w / 2, y - 24, w, 48, 8); ctx.fill(); ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = 1.5; ctx.stroke();
    this.D.ui.txt(`MISSILE  ${Math.round(m.dist / 10) * 10} m`, cx, y - 8, 16, '#ffe0d0', 'center', FONT, 800);
    this.D.ui.txt(left > 0 ? 'F: drop flares' : pl ? 'no flares left: turn hard across it' : 'no flares left', cx, y + 11, 12, '#ffc8b0', 'center', FONT, 700);
  }
  /** draw calls and triangles in the last frame (for the performance budget) */
  info() { const r = getGL().renderer.info.render; return { calls: r.calls, triangles: r.triangles }; }
  project(p: THREE.Vector3) { const q = p.clone().project(this.camera), V = this.D.V; return { x: (q.x * 0.5 + 0.5) * V.w, y: (-q.y * 0.5 + 0.5) * V.h, vis: q.z < 1 && q.z > -1 }; }

  // ---------------------------------------------------------------- the HUD
  hud() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.b, u = b.player;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, D.cv.width, D.cv.height); ctx.restore(); D.setView();
    const txt = (s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = 'left', w = 700) => D.ui.txt(s, x, y, size, col, align, FONT, w);
    const panel = (x: number, y: number, w: number, h: number) => { ctx.fillStyle = 'rgba(14,12,9,0.62)'; D.ui.rr(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = 'rgba(216,208,192,0.18)'; ctx.lineWidth = 1; ctx.stroke(); };
    // everything drawn straight onto the world gets a dark edge, so it reads against bright cloud as well as dark hills
    if (!b.scope || b.plane) { ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 5; }
    // markers over units
    for (const e of b.units) {
      if (!e.alive || e.player) continue; const p = b.unitPos(e), d = p.distanceTo(this.camera.position); if (d > 1400) continue;
      const pr = this.project(p.clone().add(new THREE.Vector3(0, e.st.spec.hgt + 3, 0))); if (!pr.vis) continue;
      const col = e.team === 0 ? (e.truck ? '#ffe08a' : '#7fd8ff') : '#ff6a4a';
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pr.x, pr.y + 6); ctx.lineTo(pr.x + 6, pr.y); ctx.lineTo(pr.x, pr.y - 6); ctx.lineTo(pr.x - 6, pr.y); ctx.fill();
      if (e.team === 1 || e.truck) { const w = 44, k = e.hp / e.st.hp; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(pr.x - w / 2, pr.y - 16, w, 4); ctx.fillStyle = col; ctx.fillRect(pr.x - w / 2, pr.y - 16, w * k, 4); txt(`${Math.round(d)} m`, pr.x, pr.y - 22, 10, 'rgba(255,240,220,0.75)', 'center', 600); }
    }
    for (const o of b.objectives) { const pr = this.project(o.pos.clone().add(new THREE.Vector3(0, 14, 0))); if (!pr.vis) continue; const col = o.owner === 0 ? '#7fd8ff' : o.owner === 1 ? '#ff6a4a' : '#e8e0d0'; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 13, 0, Math.PI * 2); ctx.stroke(); txt(o.name.length < 3 ? o.name : o.name.split(' ').map((w) => w[0]).join(''), pr.x, pr.y + 1, 12, col, 'center', 800); }
    // floating event text
    for (const e of b.events) { if (!e.mine) continue; const pr = this.project(e.pos.clone().add(new THREE.Vector3(0, 6 + e.t * 4, 0))); const col = e.kind === 'ricochet' ? '#fff0a0' : e.kind === 'kill' || e.kind === 'planedown' ? '#ffb070' : e.kind === 'nopen' ? '#c8c0b0' : e.kind === 'cap' ? '#9ff8e8' : '#ffd8a0';
      if (e.kind === 'info') txt(e.text, V.w / 2, V.h * 0.3 - e.t * 6, 17, '#ffe8c0', 'center', 800); else if (pr.vis) txt(e.text, pr.x, pr.y, e.kind === 'kill' ? 20 : 15, col, 'center', 800); }
    if (b.plane) this.planeHud(); else if (b.scope && u.alive) this.scopeHud(); else this.tankCrosshair();
    this.hurtHud(); this.missileHud(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
    // top: the mission and objectives
    const K = b.def.kind; panel(V.w / 2 - 230, 10, 460, 64);
    txt(b.def.name.toUpperCase(), V.w / 2, 28, 15, '#e8dcc0', 'center', 800);
    let status = '';
    if (K === 'assault') { status = `reserves  ${Math.ceil(b.tickets[0])}  :  ${Math.ceil(b.tickets[1])}`; b.objectives.forEach((o, i) => { const x = V.w / 2 - 40 + i * 40, col = o.owner === 0 ? '#7fd8ff' : o.owner === 1 ? '#ff6a4a' : '#d8d0c0'; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, 56, 10, 0, Math.PI * 2); ctx.fill(); txt(o.name, x, 57, 11, '#141210', 'center', 800); }); }
    else if (K === 'breakthrough' || K === 'air') status = `${b.objectives.filter((o) => o.owner === 0).length} / ${b.objectives.length} destroyed${K === 'air' ? `  ·  fighters down ${b.planeKills} / 4` : ''}`;
    else if (K === 'bridge') status = `hold ${Math.max(0, Math.ceil(300 - b.holdT))} s${b.enemyHoldT > 0 ? `  ·  ENEMY ON THE BRIDGE ${Math.ceil(30 - b.enemyHoldT)}` : ''}`;
    else if (K === 'convoy') { const tr = b.units.filter((x) => x.truck); status = `carriers: ${tr.filter((x) => x.arrived).length} arrived · ${tr.filter((x) => x.alive && !x.arrived).length} on the road · ${tr.filter((x) => !x.alive).length} lost`; }
    if (K !== 'assault') txt(status, V.w / 2, 54, 12.5, '#e8dcc0', 'center', 600); else txt(status, V.w / 2 - 70, 57, 11, '#e8dcc0', 'right', 600);
    // bottom left: the Maus
    panel(14, V.h - 118, 330, 104);
    txt(b.plane ? 'THE MAUS (dug in, safe)' : 'THE MAUS', 30, V.h - 98, 12, '#e8dcc0', 'left', 800);
    const maxHp = u.st.hp * b.mods.armor; ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(30, V.h - 86, 298, 10); ctx.fillStyle = u.hp / maxHp > 0.35 ? '#9fe8a0' : '#ff6a5a'; ctx.fillRect(30, V.h - 86, 298 * Math.max(0, u.hp / maxHp), 10);
    txt(`lives ${b.lives}/${MAX_LIVES}   ·   ${b.ammo === 'ap' ? 'AP shell (1)' : 'HE shell (2)'}   ·   mines ${u.mines}   ·   flares ${u.flares}`, 30, V.h - 62, 11.5, '#e8dcc0', 'left', 600);
    const rl = u.reload / (u.st.reload * b.mods.reload); txt(rl > 0 ? `reloading ${u.reload.toFixed(1)} s` : 'READY', 30, V.h - 40, 12, rl > 0 ? '#ffb070' : '#9fe8a0', 'left', 800);
    if (u.tracks > 0) txt('TRACKS BROKEN', 170, V.h - 40, 12, '#ff8a6a', 'left', 800); else if (u.jam > 0) txt('TURRET JAMMED', 170, V.h - 40, 12, '#ff8a6a', 'left', 800);
    if (!u.alive && b.lives > 0) txt(`Bailing water… back in ${Math.ceil(b.respawnT)}`, V.w / 2, V.h / 2 + 60, 24, '#ffd8a0', 'center', 800);
    // bottom right: buttons for everything (trackpad-friendly)
    const btns: [string, string, boolean, () => void][] = b.plane ? [
      ['Guns', 'Space', true, () => b.planeGuns(b.plane!.a)], ['Bomb', `B · ${b.plane.a.bombs}`, b.plane.a.bombs > 0, () => b.planeBomb(b.plane!.a)], ['Missile', `R · ${b.plane.a.missiles}`, b.plane.a.missiles > 0, () => b.planeMissile(b.plane!.a, b.lockTarget())],
      ['Flares', `F · ${b.plane.a.flares}`, b.plane.a.flares > 0, () => b.planeFlares(b.plane!.a)], ['Back', 'Q', true, () => b.land('back')],
    ] : [
      ['Scope', 'Shift', true, () => { b.scope = !b.scope; }], ['Ammo', b.ammo === 'ap' ? '1 AP' : '2 HE', true, () => { b.ammo = b.ammo === 'ap' ? 'he' : 'ap'; }], ['Mine', `M · ${u.mines}`, u.mines > 0, () => b.layMine(u)],
      ['Flares', `F · ${u.flares}`, u.flares > 0 && u.flareCd <= 0, () => { if (u.flares > 0) { u.flares--; u.flareCd = 6; b.launchFlares(0, b.unitPos(u)); } }], ['Repair', u.repairCd > 0 ? `${Math.ceil(u.repairCd)} s` : 'R', u.repairCd <= 0, () => this.repair()],
      ['Plane', b.planeCd > 0 ? `${Math.ceil(b.planeCd)} s` : 'Q', b.planeCd <= 0 && u.alive, () => { if (b.takeOff()) { this.look = { yaw: 0, pitch: 0 }; this.throttle = 0.85; this.assist = new PilotAssist(); } }],
    ];
    btns.forEach(([name, key, on, fn], i) => { const w = 86, x = V.w - btns.length * (w + 6) - 10 + i * (w + 6), y = V.h - 70; if (D.ui.button(x, y, w, 56, name, { size: 13, disabled: !on })) fn(); txt(key, x + w / 2, y + 46, 10, 'rgba(232,220,192,0.75)', 'center', 600); });
    void PLANE_CD;
    // the minimap
    const ms = 170, mx = V.w - ms - 14, my = 84; ctx.drawImage(this.mm, mx, my, ms, ms); ctx.strokeStyle = 'rgba(216,208,192,0.4)'; ctx.strokeRect(mx, my, ms, ms);
    const toM = (p: { x: number; z: number }) => ({ x: mx + ((p.x + HALF) / SIZE) * ms, y: my + ((p.z + HALF) / SIZE) * ms });
    for (const o of b.objectives) { const q = toM(o.pos); ctx.strokeStyle = o.owner === 0 ? '#7fd8ff' : o.owner === 1 ? '#ff6a4a' : '#e8e0d0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, Math.PI * 2); ctx.stroke(); }
    for (const e of b.units) { if (!e.alive) continue; const q = toM(e.body.chassis.position); ctx.fillStyle = e.player ? '#ffffff' : e.truck ? '#ffe08a' : e.team === 0 ? '#7fd8ff' : '#ff6a4a'; const s = e.player ? 5 : 3; ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s); }
    for (const p of b.planes) if (p.a.alive) { const q = toM(p.a.pos); ctx.fillStyle = '#ff9a7a'; ctx.beginPath(); ctx.arc(q.x, q.y, 2.5, 0, Math.PI * 2); ctx.fill(); }
    if (b.plane) { const q = toM(b.plane.a.pos); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, Math.PI * 2); ctx.fill(); }
    const cp = toM(this.camera.position), fw = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(cp.x, cp.y); ctx.lineTo(cp.x + fw.x * 16, cp.y + fw.z * 16); ctx.stroke();
    if (!b.plane) txt('WASD drive · ← → ↑ ↓ / drag look · Space / click fire · Shift scope · M mine · F flares · Q plane', V.w / 2, V.h - 8, 11, 'rgba(232,220,192,0.5)', 'center', 500);
    else txt('W/S throttle · ↑↓ climb/dive · ← → turn · Shift free roll · A/D rudder · Space guns · B bomb · R missile · F flares · drag look · Q back', V.w / 2, V.h - 8, 11, 'rgba(232,220,192,0.5)', 'center', 500);
  }
  /** being hit: a red arc on the side the blow came from; it turns with the view, so turning toward it brings it to the top */
  private hurtHud() {
    const { ctx, V } = this.D, b = this.b, f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion), me = b.plane ? b.plane.a.pos : b.unitPos(b.player), r = Math.min(V.w, V.h) * (b.scope && !b.plane ? 0.37 : 0.235);
    for (const h of b.hurts) {
      if (!h.felt) { h.felt = true; this.shake = Math.min(1, this.shake + 0.25 + h.amt * 0.6); }
      const a = bearing(f, me, h.from) - Math.PI / 2, k = Math.min(1, (2.4 - h.t) / 1.2), half = 0.2 + h.amt * 0.22, w = 7 + h.amt * 9;
      ctx.save(); ctx.translate(V.w / 2, V.h / 2); ctx.rotate(a); ctx.globalAlpha = k; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6;
      // a crescent, thick in the middle, with a point on its outer edge: its shape alone says which way
      const o = r + w; ctx.fillStyle = '#ff5a3c'; ctx.beginPath(); ctx.moveTo(r * Math.cos(half), -r * Math.sin(half)); ctx.quadraticCurveTo(o * 1.02 + w, 0, r * Math.cos(half), r * Math.sin(half)); ctx.arc(0, 0, r, half, -half, true); ctx.fill();
      ctx.beginPath(); ctx.moveTo(o + w * 0.2, -8); ctx.lineTo(o + 14, 0); ctx.lineTo(o + w * 0.2, 8); ctx.fill(); ctx.restore();
    }
  }
  private tankCrosshair() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.b, u = b.player, cx = V.w / 2, cy = V.h / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx - 5, cy); ctx.moveTo(cx + 5, cy); ctx.lineTo(cx + 14, cy); ctx.moveTo(cx, cy + 5); ctx.lineTo(cx, cy + 14); ctx.stroke();
    // where the gun really points: a ring at its predicted impact (the turret is still turning, or out of arc)
    if (u.alive) {
      const mp = b.muzzlePos(u), dir = b.gunDir(u), v = u.st.shellV * (b.ammo === 'he' ? 0.85 : 1), p = mp.clone(), vel = dir.multiplyScalar(v);
      for (let i = 0; i < 400; i++) { vel.y -= 9.82 * 0.02; p.addScaledVector(vel, 0.02); if (p.y < heightAt(b.T, p.x, p.z) || (this.aim && p.distanceTo(mp) > this.aim.distanceTo(mp))) break; }
      const pr = this.project(p); if (pr.vis) { const rl = u.reload / (u.st.reload * b.mods.reload); ctx.strokeStyle = rl > 0 ? 'rgba(255,176,112,0.8)' : 'rgba(159,232,160,0.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - rl)); ctx.stroke(); }
    }
    if (this.range > 0) D.ui.txt(`${Math.round(this.range)} m`, cx + 24, cy + 22, 11, 'rgba(255,255,255,0.7)', 'left', FONT, 600);
  }
  private scopeHud() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.b, u = b.player, cx = V.w / 2, cy = V.h / 2, r = Math.min(V.w, V.h) * 0.46;
    ctx.save(); ctx.fillStyle = 'rgba(6,6,6,0.92)'; ctx.beginPath(); ctx.rect(0, 0, V.w, V.h); ctx.arc(cx, cy, r, 0, Math.PI * 2, true); ctx.fill('evenodd'); ctx.restore();
    const g = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.65)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(12,12,12,1)'; ctx.lineWidth = 1.6; ctx.shadowColor = 'rgba(255,250,225,0.75)'; ctx.shadowBlur = 3; // a pale edge: black marks still read over dark hills
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx - 30, cy); ctx.moveTo(cx + 30, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 10, cy); ctx.lineTo(cx, cy - 8); ctx.lineTo(cx + 10, cy); ctx.stroke();
    // gravity-drop marks: put the mark for a target's range on the target and fire
    const v = u.st.shellV * (b.ammo === 'he' ? 0.85 : 1);
    for (const m of dropMarks(-this.pitch, v, 9.82, this.camera.fov, V.h, r - 10)) { const w = 8 + m.r / 100, y = cy + m.y; ctx.beginPath(); ctx.moveTo(cx - w, y); ctx.lineTo(cx + w, y); ctx.stroke(); D.ui.txt(String(m.r / 100), cx + w + 6, y + 1, 11, 'rgba(20,20,20,0.95)', 'left', FONT, 700); }
    D.ui.txt(this.range > 0 ? `RANGE ${Math.round(this.range)} m` : 'RANGE —', cx, cy + r * 0.72, 15, '#e8f0d8', 'center', FONT, 800);
    D.ui.txt(`×${magnification(this.zoom)}   ·   marks in hundreds of metres   ·   scroll to zoom`, cx, cy + r * 0.72 + 20, 11, 'rgba(232,240,216,0.7)', 'center', FONT, 600);
    const rl = u.reload / (u.st.reload * b.mods.reload); D.ui.txt(rl > 0 ? `reloading ${u.reload.toFixed(1)}` : 'READY', cx - r * 0.5, cy + r * 0.5, 14, rl > 0 ? '#ffb070' : '#9fe8a0', 'center', FONT, 800);
  }
  private planeHud() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.b, a = b.plane!.a, cx = V.w / 2, cy = V.h / 2;
    const green = 'rgba(150,255,180,1)';
    // the gun cross, where the nose points
    const nose = this.project(a.pos.clone().addScaledVector(a.forward(), 400)); if (nose.vis) { ctx.strokeStyle = green; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(nose.x, nose.y, 10, 0, Math.PI * 2); ctx.moveTo(nose.x - 22, nose.y); ctx.lineTo(nose.x - 10, nose.y); ctx.moveTo(nose.x + 10, nose.y); ctx.lineTo(nose.x + 22, nose.y); ctx.stroke(); }
    // lead circles: where to put the gun cross to hit each enemy fighter
    for (const p of b.planes) if (p.a.alive && p.a.team === 1 && p.a.pos.distanceTo(a.pos) < 1500) {
      const lp = this.project(leadPoint(a.pos, p.a.pos, p.a.vel.clone().sub(a.vel), 820)), tp = this.project(p.a.pos);
      if (tp.vis) { ctx.strokeStyle = '#ff8a6a'; ctx.strokeRect(tp.x - 12, tp.y - 12, 24, 24); D.ui.txt(`${Math.round(p.a.pos.distanceTo(a.pos))} m`, tp.x, tp.y - 18, 10, '#ff8a6a', 'center', FONT, 700); }
      if (lp.vis) { ctx.strokeStyle = '#ffd08a'; ctx.beginPath(); ctx.arc(lp.x, lp.y, 7, 0, Math.PI * 2); ctx.stroke(); if (tp.vis) { ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(tp.x, tp.y); ctx.lineTo(lp.x, lp.y); ctx.stroke(); ctx.setLineDash([]); } }
    }
    // the missile lock
    const lk = b.lockTarget(); if (lk) { const pr = this.project(lk.pos); if (pr.vis) { ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 22, 0, Math.PI * 2); ctx.stroke(); D.ui.txt('LOCK', pr.x, pr.y + 34, 11, '#ff4a3a', 'center', FONT, 800); } }
    // CCIP: where a bomb would land now
    const ip = b.ccip(); if (ip && a.bombs > 0) { const pr = this.project(ip); if (pr.vis) { ctx.strokeStyle = green; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 9, 0, Math.PI * 2); ctx.moveTo(pr.x, pr.y - 14); ctx.lineTo(pr.x, pr.y + 14); ctx.stroke(); if (nose.vis) { ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.moveTo(nose.x, nose.y); ctx.lineTo(pr.x, pr.y); ctx.stroke(); ctx.setLineDash([]); } D.ui.txt('BOMB', pr.x + 14, pr.y + 4, 10, green, 'left', FONT, 700); } }
    // speed, altitude, throttle
    const gy = heightAt(b.T, a.pos.x, a.pos.z);
    D.ui.txt(`${Math.round(a.speed * 3.6)} km/h`, cx - 210, cy, 16, green, 'right', FONT, 800);
    D.ui.txt(`${Math.round(a.pos.y)} m`, cx + 210, cy, 16, green, 'left', FONT, 800);
    D.ui.txt(`${Math.round(a.pos.y - gy)} m above ground`, cx + 210, cy + 20, 11, green, 'left', FONT, 600);
    D.ui.txt(`throttle ${Math.round(this.throttle * 100)}%${a.stall ? '   STALL' : ''}`, cx - 210, cy + 20, 11, a.stall ? '#ff6a5a' : green, 'right', FONT, 700);
    D.ui.txt(`plane ${Math.max(0, Math.round(a.hp))}%   ·   bombs ${a.bombs}   ·   missiles ${a.missiles}   ·   flares ${a.flares}`, cx, V.h - 96, 12, green, 'center', FONT, 700);
    if (b.groundWarning() !== null && Math.sin(b.t * 16) > -0.4) D.ui.txt('PULL UP', cx, cy + 74, 22, '#ff6a4a', 'center', FONT, 800);
    // a horizon bar that rolls with you
    const roll = Math.atan2(-a.right().y, a.up().y); ctx.save(); ctx.translate(cx, cy); ctx.rotate(-roll); ctx.strokeStyle = 'rgba(150,255,180,0.65)'; ctx.beginPath(); ctx.moveTo(-160, 0); ctx.lineTo(-60, 0); ctx.moveTo(60, 0); ctx.lineTo(160, 0); ctx.stroke(); ctx.restore();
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
  sound(k: string, at: THREE.Vector3, size: number) {
    const A = this.D.audio, d = at.distanceTo(this.camera.position), v = Math.max(0, 1 - d / 1600) ** 2 * Math.min(1.4, size);
    if (v < 0.01) return;
    if (k === 'fire') { A.noise(0.45, 0.32 * v, 380, 0.6, 'lowpass', 0, 0.35); A.tone(55, 0.5, 'sine', 0.3 * v, 0.5); if (d < 30) this.shake = 0.5 * size; }
    else if (k === 'boom') { A.noise(0.9, 0.3 * v, 200, 0.5, 'lowpass', d / 340, 0.3); A.tone(40, 0.8, 'sine', 0.25 * v, 0.4, d / 340); }
    else if (k === 'ping') A.tone(2400, 0.25, 'triangle', 0.08 * v, 0.4);
    else if (k === 'mg') A.noise(0.05, 0.05, 1800, 1.2, 'bandpass');
    else if (k === 'crack') A.noise(0.2, 0.08 * v, 900, 0.8, 'bandpass');
    else if (k === 'flare') A.noise(0.6, 0.06, 2600, 0.5, 'highpass', 0, 0.5);
  }
}

// The Range (docs/iron-tide-combat.md, section 13): a flat field where the guns, the armour, the driving and the plane can be
// tried and measured. Boards at known ranges, ramps of 5, 10 and 15 degrees, one of each enemy tank, crossing targets,
// circling planes, bomb circles; every shot drawn as it was predicted and as it flew; sliders for the numbers behind it.
import * as THREE from 'three';
import type { DeepAPI } from '../../deep/types';
import type { Battle3D, BattleInput, Shell, Unit } from './battle';
import type { MissionDef, Script } from './missions';
import type { TankKind } from './tankModel';
import { PROJ, stepBallistic } from './ballistics';
import { CELL, HALF, N, type Terrain } from './terrain';

export const RANGE_I = 10;
export const RANGE: MissionDef = { i: RANGE_I, name: 'The Range', sub: 'try the guns', kind: 'range', seed: 3, mood: 'noon', map: [0.1, 0.72], brief: '', tip: '', heroic: '' };
/** where you start, looking north down the range */
const START = { x: 0, z: 855 }, W = 330, L = 900;
export const BOARDS: [number, number][] = [[200, -26], [400, -13], [800, 0], [1200, 16], [1500, 34]];
/** the ramps: four-sided mounds, each side a true slope */
export const MOUNDS = [{ deg: 5, x: -190, z: 640, r: 95 }, { deg: 10, x: -190, z: 440, r: 75 }, { deg: 15, x: -190, z: 260, r: 66 }];
const TOP = 14;
const mound = (x: number, z: number) => { let y = 0; for (const m of MOUNDS) y = Math.max(y, Math.min(Math.max(0, m.r - Math.max(Math.abs(x - m.x), Math.abs(z - m.z))), m.r - TOP) * Math.tan((m.deg * Math.PI) / 180)); return y; };

/** level the middle of a valley and build the ramps on it; what stood there is cleared away */
export function levelRange(T: Terrain) {
  const base = T.waterY + 14, sm = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const x = -HALF + ix * CELL, z = -HALF + iz * CELL, k = sm(150, 0, Math.max(Math.abs(x) - W, Math.abs(z) - L)), i = iz * N + ix; if (k <= 0) continue;
    T.h[i] = T.h[i] * (1 - k) + (base + mound(x, z)) * k; T.forest[i] *= 1 - k; for (let c = 0; c < 4; c++) T.splat[i * 4 + c] *= 1 - k; T.splat[i * 4] = Math.max(T.splat[i * 4], k * (mound(x, z) > 0.2 ? 0.55 : 0.12));
  }
  const clear = (p: { x: number; z: number }) => Math.abs(p.x) > W + 160 || Math.abs(p.z) > L + 150;
  for (const v of T.villages) v.houses = v.houses.filter(clear); T.plots = T.plots.filter(clear); T.bridges = []; T.rail = [];
  T.road = Array.from({ length: 41 }, (_, i) => [0, -L + (i / 40) * L * 2] as [number, number]);
}

const at = (b: Battle3D, x: number, z: number) => new THREE.Vector3(x, b.groundY(x, z), z);
function board(metres: number) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#e8dfc4'; x.fillRect(0, 0, 256, 256);
  for (const [r, col] of [[118, '#a2412a'], [92, '#e8dfc4'], [66, '#a2412a'], [40, '#e8dfc4'], [15, '#a2412a']] as [number, string][]) { x.fillStyle = col; x.beginPath(); x.arc(128, 128, r, 0, 7); x.fill(); }
  x.fillStyle = '#2a2018'; x.font = '800 34px sans-serif'; x.textAlign = 'center'; x.fillText(String(metres), 128, 250); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6a5238, roughness: 0.95 }), k = metres > 900 ? 1.7 : 1, face = new THREE.Mesh(new THREE.BoxGeometry(5 * k, 5 * k, 0.16), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map, roughness: 0.9 }), wood]); face.position.y = 1 + 2.5 * k; g.add(face);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.4 + 5 * k, 0.22), wood); p.position.set(s * 2 * k, 0.7 + 2.5 * k, -0.2); g.add(p); } g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  return { g, w: 5 * k, h: 1 + 5 * k };
}
const LINE: TankKind[] = ['minnow', 'crab', 'squid', 'eel', 'octopus', 'puffer', 'gallow'];
interface Spot { kind: TankKind; x: number; z: number; h: number; move?: [number, number]; u: Unit | null; gone: number }
const spots = new WeakMap<Battle3D, Spot[]>();

export const RANGE_SCRIPT: Script = {
  setup(b) {
    b.lives = 99; b.planeCd = 0;
    for (const [d, x] of BOARDS) { const z = START.z - d, T = board(d); b.addProp({ name: `${d} m`, kind: 'board', x, z, size: [T.w, T.h, 0.3], hp: 1e9, armor: 1, team: 1, obj: T.g, rot: 0 }); }
    const S: Spot[] = LINE.map((kind, i) => ({ kind, x: 62 + i * 24, z: START.z - 230, h: i * 0.5, u: null, gone: 0 }));
    for (const m of MOUNDS) S.push({ kind: 'crab', x: m.x + (m.r + TOP) / 2, z: m.z, h: 0.4, u: null, gone: 0 }, { kind: 'crab', x: m.x, z: m.z + (m.r + TOP) / 2, h: 0, u: null, gone: 0 });
    S.push({ kind: 'crab', x: 100, z: 300, h: 1.57, move: [70, 290], u: null, gone: 0 }, { kind: 'minnow', x: 200, z: 180, h: -1.57, move: [70, 290], u: null, gone: 0 });
    spots.set(b, S); for (const s of S) place(b, s);
    [[62, 130, 90], [95, 210, 130], [130, 320, 190]].forEach(([v, r, alt], i) => { b.spawnFighter(1); const p = b.planes[i]; p.ring = { x: 60, z: 250 - i * 160, r: r * 1.4, alt, v }; });
    for (const z of [-60, -420]) for (const r of [10, 25, 50]) { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.7, r, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0ead0, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.position.copy(at(b, 210, z)).y += 0.12; b.scene.add(m); }
  },
  step(b, dt) {
    for (const s of spots.get(b) ?? []) {
      const u = s.u!; if (!u.alive) { if ((s.gone += dt) > 4) { u.body.remove(); b.scene.remove(u.model.group); b.units.splice(b.units.indexOf(u), 1); place(b, s); } continue; }
      if (s.move && b.t > 0) { const p = b.unitPos(u), to = u.ai.move; if (!to || p.distanceTo(to) < 18) u.ai.move = at(b, to && to.x > 150 ? s.move[0] : s.move[1], s.z); }
    }
    for (const p of b.planes) if (!p.a.alive && p.ring) { p.respawn -= dt; if (p.respawn < -5) { p.a.alive = true; p.a.hp = p.a.maxHp; p.respawn = 0; } }
    for (const p of b.props) p.hp = p.maxHp;
  },
  goal: (_b, u) => u.ai.move,
  status: () => 'T: the numbers   ·   H: armour   ·   Esc: leave',
};
function place(b: Battle3D, s: Spot) { const u = b.spawn(s.kind, 1, at(b, s.x, s.z), s.h); u.tame = true; u.hulk = !s.move; if (s.move) u.ai.move = at(b, s.move[1], s.z); s.u = u; s.gone = 0; }

// ---------------------------------------------------------------- what is measured, and what can be changed
interface Dial { name: string; unit: string; lo: number; hi: number; get(): number; set(v: number): void }
const line = (col: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 2000), 3)); g.setDrawRange(0, 0); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, depthTest: false, transparent: true, opacity: 0.9, toneMapped: false })); l.frustumCulled = false; l.renderOrder = 50; return l; };
const put = (l: THREE.Line, i: number, p: THREE.Vector3) => { const a = l.geometry.getAttribute('position') as THREE.BufferAttribute; if (i >= 2000) return; a.setXYZ(i, p.x, p.y, p.z); a.needsUpdate = true; l.geometry.setDrawRange(0, i + 1); };

export class RangeTools {
  open = false; armour = false; /** the pointer is on the panel, so a press there is not a shot */ over = false;
  shot: { s: Shell; plan: THREE.Vector3[]; n: number; off: number; near: number; name: string; dist: number; done: boolean } | null = null;
  private plan = line(0xffc040); private real = line(0x50e8ff); private boxes = new Map<Unit, THREE.Group>(); private drag = -1; private vWas = new THREE.Vector3(); private g = 1; note = '';
  dials: Dial[];
  constructor(private D: DeepAPI, private b: Battle3D) {
    const u = b.player, st = u.st, sp = st.spec; b.scene.add(this.plan, this.real);
    const of = <T extends object>(name: string, unit: string, o: T, k: keyof T, lo: number, hi: number): Dial => ({ name, unit, lo, hi, get: () => o[k] as number, set: (v) => { (o as Record<keyof T, unknown>)[k] = v; } });
    this.dials = [of('Shell speed', 'm/s', st, 'shellV', 200, 900), of('Shell drag', '', PROJ.ap, 'drag', 0, 0.1), of('Reload', 's', st, 'reload', 0.5, 12), of('Turret turn', 'rad/s', st, 'traverse', 0.1, 2), of('Penetration', 'mm', st, 'pen', 50, 400), of('Damage', '', st, 'dmg', 50, 1000), of('Engine push', 'm/s²', sp, 'accel', 0.5, 6), of('Top speed', 'm/s', sp, 'vmax', 3, 25), of('Hull turn', 'rad/s', sp, 'turn', 0.1, 2), of('Bullet drag', '', PROJ.bullet, 'drag', 0, 1), of('Bomb drag', '', PROJ.bomb, 'drag', 0, 0.2)];
    b.onShot = (s) => { if (s.owner === b.player || s.kind === 'bomb') this.track(s); };
  }
  text() { return this.dials.map((d) => `${d.name}: ${+d.get().toFixed(3)}${d.unit ? ' ' + d.unit : ''}`).join('\n'); }
  /** a shot has left: draw where the sums say it will go */
  private track(s: Shell) {
    const p = s.pos.clone(), v = s.vel.clone(), plan = [p.clone()]; put(this.plan, 0, p); this.real.geometry.setDrawRange(0, 0);
    for (let i = 1; i < 6000 && p.y > this.b.groundY(p.x, p.z); i++) { stepBallistic(p, v, PROJ[s.kind].drag); plan.push(p.clone()); if (i % 3 === 0) put(this.plan, i / 3, p); }
    this.shot = { s, plan, n: 0, off: 0, near: 1e9, name: '', dist: 0, done: false };
  }
  /** after each step of the battle */
  step(dt: number) {
    const S = this.shot, b = this.b; if (S && !S.done) {
      const p = S.s.pos; put(this.real, S.n++, p); S.dist = p.distanceTo(S.plan[0]); if (b.shells.includes(S.s)) { let m = 1e9; const i0 = Math.max(0, S.n * 2 - 12); for (let i = i0; i < Math.min(S.plan.length - 1, i0 + 30); i++) m = Math.min(m, gap(p, S.plan[i], S.plan[i + 1])); if (m < 1e8) S.off = Math.max(S.off, m); } else S.done = true;
      const say = (d: number, n: string) => { if (d < S.near) { S.near = d; S.name = n; } }, a = S.n > 1 ? p.clone().addScaledVector(S.s.vel, -1 / 60) : p;
      for (const q of b.props) say(gap(q.pos.clone().setY(q.body.position.y + 0.5), a, p), q.name); for (const u of b.units) if (u !== b.player && u.alive) say(gap(b.unitPos(u), a, p), u.kind);
    }
    const f = b.plane?.a; if (f && dt > 0) { const acc = f.vel.clone().sub(this.vWas).divideScalar(dt); acc.y += 9.82; this.g += (acc.dot(f.up()) - this.g) * 0.15; this.vWas.copy(f.vel); }
  }
  input(P: Record<string, boolean>) { if (P['KeyT']) this.open = !this.open; if (P['KeyH']) this.armour = !this.armour; }
  /** the shapes shells are tested against, coloured by thickness */
  private paint() {
    for (const [u, g] of this.boxes) if (!this.armour || !u.alive || !this.b.units.includes(u)) { this.b.scene.remove(g); this.boxes.delete(u); }
    if (!this.armour) return;
    for (const u of this.b.units) { if (!u.alive || u === this.b.player) continue; let g = this.boxes.get(u); if (!g) { g = this.b.armourShape(u); this.b.scene.add(g); this.boxes.set(u, g); } const c = u.body.chassis; g.position.set(c.position.x, c.position.y, c.position.z); g.quaternion.set(c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w); }
  }
  draw() {
    this.paint(); const { ctx, V, ui, Input: I } = this.D, F = this.D.util.FONT_U, b = this.b, S = this.shot, x = 14, y = 14; this.over = false;
    if (b.scope && !b.plane) return; const say = (s: string, yy: number, col = '#f4ecd8') => ui.txt(s, x + 14, yy, 12.5, col, 'left', F, 700);
    const rows: [string, string][] = []; if (S) rows.push([`${S.done ? 'Landed' : 'In flight'} at ${S.dist.toFixed(0)} m`, '#f4ecd8'], [`Off the predicted line: ${S.off.toFixed(2)} m`, S.off < 0.5 ? '#9fe8a0' : '#ff8a6a'], [`Nearest: ${S.name}, ${S.near.toFixed(1)} m from its middle`, '#f4ecd8']); else rows.push(['Fire a shot to measure it', '#f4ecd8']);
    if (b.plane) { const a = b.plane.a, w = a.vel.clone().applyQuaternion(a.q.clone().invert()), al = Math.atan2(-w.y, w.z) * 57.3; rows.push([`${a.speed.toFixed(0)} m/s   wing ${al.toFixed(1)}°   ${this.g.toFixed(1)} g`, '#bfe0ff'], [`energy ${(a.pos.y + a.speed ** 2 / 19.64).toFixed(0)} m`, '#bfe0ff']); } else rows.push([`${Math.abs(b.player.body.speed).toFixed(1)} m/s   hull ${(Math.asin(b.player.body.forward().y) * 57.3).toFixed(1)}°`, '#bfe0ff']);
    const h = 20 + rows.length * 19 + (this.open ? this.dials.length * 27 + 50 : 0), w = 330; ctx.fillStyle = 'rgba(14,12,9,0.74)'; ui.rr(x, y, w, h, 8); ctx.fill(); rows.forEach(([s, c], i) => say(s, y + 20 + i * 19, c));
    ctx.strokeStyle = '#ffc040'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w - 96, y + 14); ctx.lineTo(x + w - 80, y + 14); ctx.stroke(); ui.txt('predicted', x + w - 74, y + 15, 10.5, '#ffc040', 'left', F, 700); ctx.strokeStyle = '#50e8ff'; ctx.beginPath(); ctx.moveTo(x + w - 96, y + 30); ctx.lineTo(x + w - 80, y + 30); ctx.stroke(); ui.txt('flown', x + w - 74, y + 31, 10.5, '#50e8ff', 'left', F, 700);
    if (!I.mdown) this.drag = -1; if (!this.open) return; this.over = I.mx < x + w && I.my < y + h; const y0 = y + 30 + rows.length * 19;
    this.dials.forEach((d, i) => {
      const yy = y0 + i * 27, bx = x + 128, bw = 104, k = Math.max(0, Math.min(1, (d.get() - d.lo) / (d.hi - d.lo))); say(d.name, yy); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ui.rr(bx, yy - 3, bw, 6, 3); ctx.fill(); ctx.fillStyle = '#d2a548'; ui.rr(bx, yy - 3, Math.max(6, bw * k), 6, 3); ctx.fill(); ctx.beginPath(); ctx.arc(bx + bw * k, yy, 7, 0, 7); ctx.fill();
      ui.txt(`${+d.get().toFixed(3)} ${d.unit}`, bx + bw + 14, yy, 12, '#f4ecd8', 'left', F, 700);
      if (I.mdown && this.drag < 0 && I.mx > bx - 10 && I.mx < bx + bw + 10 && Math.abs(I.my - yy) < 12) this.drag = i; if (this.drag === i) { this.over = true; d.set(d.lo + Math.max(0, Math.min(1, (I.mx - bx) / bw)) * (d.hi - d.lo)); }
    });
    const by = y0 + this.dials.length * 27; if (ui.button(x + 14, by, 150, 30, 'Copy the values', { size: 12 })) { const t = this.text(); this.note = 'Copied'; navigator.clipboard?.writeText(t).catch(() => { this.note = 'Could not copy: see the list above'; }); } if (this.note) ui.txt(this.note, x + 176, by + 15, 12, '#9fe8a0', 'left', F, 700);
  }
  guard(o: BattleInput) { if (this.over) o.fire = o.guns = false; }
}
/** how far p is from the line a–b */
function gap(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1))); return a.clone().addScaledVector(ab, t).distanceTo(p); }

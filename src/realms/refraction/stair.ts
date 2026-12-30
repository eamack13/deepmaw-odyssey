// The Lantern Stair: a spiral inside the Lighthouse's own lens. Fourteen landings; every step rings the next note of the hymn.
// You climb with W and S along the spiral itself, so there is nothing to fall off and nothing to get stuck on.
import * as THREE from 'three';
import { softTex } from '../nexus/kit3d';
import type { GameState } from '../../state/gamestate';
import { DiverModel, canvasTex, diverLook } from '../nexus/diverModel';
import { LOOKS, PersonModel } from '../nexus/personModel';
import { M4, dye, fuse } from '../rush/fair';
import { EMPTY, PANES, glass } from './panes';
import { mayEnd } from './credits';

const TAU = Math.PI * 2, TURN = Math.PI / 2, STEPS = 11, RISE = 0.2, FLAT = 0.42; // each landing: a flat part, then steps
export const LANDINGS = 14, R = 3.95, WALL = 5.55, IN = 2.75, OUT = 5.3, UP = STEPS * RISE; // metres
/** metres along the walking line for one landing */
export const SPAN = TURN * R, TOP = LANDINGS * SPAN;
/** where the spiral is, `m` metres along it */
export function at(m: number): { a: number; y: number; step: number } {
  const k = Math.max(0, m) / SPAN, i = Math.floor(k), f = k - i, st = f <= FLAT ? 0 : Math.min(STEPS, Math.ceil(((f - FLAT) / (1 - FLAT)) * STEPS)); return { a: k * TURN, y: i * UP + st * RISE, step: i * STEPS + st };
}
const wedge = (a0: number, a1: number, y: number, h: number, r0: number, r1: number, c: string, n = 3) => {
  const P: number[] = [], v = (a: number, r: number, Y: number) => [Math.cos(a) * r, Y, Math.sin(a) * r], q = (A: number[], B: number[], C: number[], D: number[]) => P.push(...A, ...B, ...C, ...A, ...C, ...D);
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n; q(v(a, r0, y), v(b, r0, y), v(b, r1, y), v(a, r1, y)); q(v(a, r1, y - h), v(b, r1, y - h), v(b, r0, y - h), v(a, r0, y - h)); q(v(b, r0, y), v(a, r0, y), v(a, r0, y - h), v(b, r0, y - h)); q(v(a, r1, y), v(b, r1, y), v(b, r1, y - h), v(a, r1, y - h)); }
  q(v(a0, r0, y), v(a0, r1, y), v(a0, r1, y - h), v(a0, r0, y - h)); q(v(a1, r1, y), v(a1, r0, y), v(a1, r0, y - h), v(a1, r1, y - h));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return dye(g, c);
};
const lancet = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * 0.62); s.quadraticCurveTo(w / 2, h * 0.88, 0, h); s.quadraticCurveTo(-w / 2, h * 0.88, -w / 2, h * 0.62); s.closePath(); const g = new THREE.ShapeGeometry(s, 8), p = g.getAttribute('position'), u = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); return g; };

export class Stair {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(50, 1.6, 0.1, 120); readonly diver: DiverModel; readonly wren: PersonModel; m = 0.6; look = 0; tilt = 0; moving = false; face = 1; readonly lit: number;
  private weight = new THREE.Group(); private lamp = new THREE.PointLight(0xffd9a0, 9, 9, 1.6); private paneL = [0, 1].map(() => new THREE.PointLight(0xffffff, 0, 8, 1.7)); private eye = new THREE.Vector3(); private aim = new THREE.Vector3(); private first = true; private tex: THREE.Texture[] = []; private motes: THREE.Points; private topGlow!: THREE.PointLight;
  constructor(s: GameState, private reduced = false) {
    this.lit = Math.min(12, s.odyssey.lampsLit); const S = this.scene; S.background = new THREE.Color('#07060c'); S.fog = new THREE.FogExp2('#0a0812', 0.028);
    S.add(new THREE.HemisphereLight('#8a90c0', '#3a2a28', 0.85)); const H = LANDINGS * UP + 6, G: THREE.BufferGeometry[] = [], iron = '#3a3d4a', iron2 = '#2c2e3a', brass = '#a8874a';
    // the treads: iron plates with a brass lip, the landings broader
    for (let i = 0; i < LANDINGS; i++) { const a = i * TURN, f = a + TURN * FLAT; G.push(wedge(a - 0.03, f, i * UP, 0.14, IN, OUT, iron, 6), wedge(a - 0.03, f, i * UP + 0.012, 0.03, IN, IN + 0.07, brass, 6)); for (let k = 1; k <= STEPS; k++) { const w = (TURN * (1 - FLAT)) / STEPS, b = f + (k - 1) * w, y = i * UP + k * RISE; G.push(wedge(b, b + w * 1.12, y, 0.07, IN, OUT, k % 2 ? iron : iron2, 1), wedge(b, b + 0.018, y + 0.008, 0.05, IN, OUT, brass, 1)); } }
    const end = LANDINGS * TURN; G.push(wedge(end - 0.03, end + 1.5, LANDINGS * UP, 0.14, IN, OUT, iron, 10)); G.push(wedge(0, TAU, -0.16, 0.2, 0, WALL, '#4a4656', 24));
    // the inner rail: a post on every other step and two rails that follow
    const rail = (dy: number, r: number, c: string) => { const pts: THREE.Vector3[] = []; for (let q = 0; q <= LANDINGS * 24 + 20; q++) { const m = (q / 24) * SPAN, p = at(m), sm = (p.y + at(m + 0.25).y + at(Math.max(0, m - 0.25)).y) / 3; pts.push(new THREE.Vector3(Math.cos(p.a) * (IN + 0.05), Math.min(sm, LANDINGS * UP) + dy, Math.sin(p.a) * (IN + 0.05))); } G.push(dye(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), LANDINGS * 26, r, 6), c)); }; rail(1.02, 0.04, brass); rail(0.55, 0.018, iron2);
    for (let q = 0; q < LANDINGS * 6; q++) { const p = at((q / 6 + 0.02) * SPAN); G.push(dye(new THREE.CylinderGeometry(0.02, 0.026, 1.04, 6), iron2, M4(Math.cos(p.a) * (IN + 0.05), p.y + 0.52, Math.sin(p.a) * (IN + 0.05)))); }
    // the wall: iron ribs, and between them the rings of the great lens, one prism above another
    const ribs = 16; for (let i = 0; i < ribs; i++) { const a = ((i + 0.5) / ribs) * TAU; G.push(dye(new THREE.BoxGeometry(0.16, H, 0.2), iron2, M4(Math.cos(a) * WALL, H / 2 - 0.3, Math.sin(a) * WALL, 0, -a, 0))); } for (let y = 1.1; y < H; y += 2.2) G.push(dye(new THREE.TorusGeometry(WALL, 0.07, 6, 48), brass, M4(0, y, 0, Math.PI / 2)));
    const m = fuse(G, { roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }); m.castShadow = false; S.add(m);
    const prism = canvasTex(64, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); for (let i = 0; i < 8; i++) { l.addColorStop(i / 8, '#10131f'); l.addColorStop(i / 8 + 0.05, '#36445e'); l.addColorStop(i / 8 + 0.085, '#1c2436'); l.addColorStop(i / 8 + 0.122, '#141828'); } g.fillStyle = l; g.fillRect(0, 0, 64, 256); }, 3); prism.wrapS = prism.wrapT = THREE.RepeatWrapping; prism.repeat.set(16, H / 2.2); this.tex.push(prism);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(WALL + 0.06, WALL + 0.06, H, 48, 1, true), new THREE.MeshStandardMaterial({ map: prism, emissive: '#ffffff', emissiveMap: prism, emissiveIntensity: 0.34, roughness: 0.25, metalness: 0.2, side: THREE.BackSide })); wall.position.y = H / 2 - 0.3; S.add(wall);
    // a window on every landing
    const frame: THREE.BufferGeometry[] = [], W = 1.5, HH = 2.05, geo = lancet(W, HH), rim = lancet(W + 0.24, HH + 0.2);
    for (let i = 0; i < 13; i++) {
      const a = i * TURN + TURN * FLAT * 0.5, y = i * UP + 0.42, on = i < this.lit, P = i < 12 ? PANES[i] : null, tx = P && on ? glass(P, i + 1) : glass(EMPTY, i + 31); this.tex.push(tx); const mat = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); mat.color.setScalar(on ? 1 : 0.34);
      const q = new THREE.Mesh(geo, mat); q.position.set(Math.cos(a) * (WALL - 0.1), y, Math.sin(a) * (WALL - 0.1)); q.rotation.y = -a - Math.PI / 2; S.add(q); frame.push(dye(rim, brass, M4(Math.cos(a) * (WALL - 0.05), y - 0.09, Math.sin(a) * (WALL - 0.05), 0, -a - Math.PI / 2, 0)), dye(new THREE.BoxGeometry(W + 0.4, 0.1, 0.24), '#4a4654', M4(Math.cos(a) * (WALL - 0.1), y - 0.09, Math.sin(a) * (WALL - 0.1), 0, -a - Math.PI / 2, 0)));
      if (on) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.9), new THREE.MeshBasicMaterial({ map: this.pool(P!.col), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.32 })); sp.rotation.set(-Math.PI / 2, 0, -a); sp.position.set(Math.cos(a) * (R + 0.2), i * UP + 0.02, Math.sin(a) * (R + 0.2)); S.add(sp); }
    } S.add(fuse(frame, { roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }));
    // the door at the top, with light round its edges
    const da = LANDINGS * TURN + 1.15, dg = new THREE.Group(); dg.position.set(Math.cos(da) * (WALL - 0.12), LANDINGS * UP, Math.sin(da) * (WALL - 0.12)); dg.rotation.y = -da - Math.PI / 2; const slot = new THREE.Mesh(lancet(1.52, 2.62), new THREE.MeshBasicMaterial({ color: '#fff2cc', toneMapped: false })); const leaf = new THREE.Mesh(lancet(1.36, 2.5), new THREE.MeshStandardMaterial({ color: '#3a4658', roughness: 0.4, metalness: 0.6 })); leaf.position.z = 0.03; dg.add(slot, leaf); S.add(dg); this.topGlow = new THREE.PointLight('#ffeec0', 14, 9, 1.6); this.topGlow.position.set(Math.cos(da) * 3.6, LANDINGS * UP + 1.8, Math.sin(da) * 3.6); S.add(this.topGlow);
    // the clockwork's weight on its chain: it comes down as you go up
    const wg: THREE.BufferGeometry[] = [dye(new THREE.CylinderGeometry(0.34, 0.34, 1.3, 20), '#8a6e3c'), dye(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 20), '#5a4a30', M4(0, 0.6, 0)), dye(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 20), '#5a4a30', M4(0, -0.6, 0)), dye(new THREE.ConeGeometry(0.34, 0.4, 20), '#8a6e3c', M4(0, 0.85, 0))]; for (let i = 0; i < 90; i++) wg.push(dye(new THREE.TorusGeometry(0.07, 0.018, 5, 8), iron, M4(0, 1.12 + i * 0.36 * 0.98, 0, 0, i % 2 ? Math.PI / 2 : 0, 0, [1, 1.9, 1]))); this.weight.add(fuse(wg, { roughness: 0.4, metalness: 0.6 })); S.add(this.weight);
    this.diver = new DiverModel(diverLook(s)); S.add(this.diver.group); this.wren = new PersonModel(LOOKS.wren, 'stair_wren'); this.wren.group.position.set(Math.cos(0.02) * 4.35, 0, Math.sin(0.02) * 4.35); this.wren.group.rotation.y = Math.PI; S.add(this.wren.group);
    this.helmet = mayEnd(s) || !!s.odyssey.flags.helmetDown; if (this.helmet) { const a = 12 * TURN + TURN * FLAT * 0.62, b = '#a87c3e', g = fuse([dye(new THREE.SphereGeometry(0.25, 26, 18), b, M4(0, 0.31, 0)), dye(new THREE.CylinderGeometry(0.2, 0.27, 0.12, 24), '#8a6432', M4(0, 0.06, 0)), ...[0, 1.15, -1.15].flatMap((q) => [dye(new THREE.TorusGeometry(0.115, 0.022, 8, 24), '#c89a50', M4(Math.sin(q) * 0.225, 0.33, Math.cos(q) * 0.225, 0, q, 0)), dye(new THREE.CircleGeometry(0.11, 20), '#141c26', M4(Math.sin(q) * 0.232, 0.33, Math.cos(q) * 0.232, 0, q, 0))]), dye(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 12), '#c89a50', M4(0, 0.57, 0))], { roughness: 0.42, metalness: 0.7 }); g.position.set(Math.cos(a) * 4.75, 12 * UP, Math.sin(a) * 4.75); g.rotation.set(0, s.odyssey.flags.helmetDown ? -a + Math.PI / 2 : -a - Math.PI / 2 - 0.5, 0.06); S.add(g); const l = new THREE.PointLight('#ffd9a0', 5, 3.4, 1.6); l.position.set(Math.cos(a) * 4.1, 12 * UP + 1.1, Math.sin(a) * 4.1); S.add(l); }
    S.add(this.lamp, ...this.paneL); const mp = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { const a = i * 2.4, r = 0.6 + ((i * 0.377) % 1) * 4.4; mp.set([Math.cos(a) * r, ((i * 0.731) % 1) * H, Math.sin(a) * r], i * 3); } const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: softTex('glow'), color: '#ffe9c0', size: 0.055, transparent: true, opacity: 0.55, depthWrite: false })); S.add(this.motes);
  }
  /** there's a helmet on the thirteenth landing */ helmet = false;
  private pools = new Map<string, THREE.Texture>();
  private pool(c: string) { let t = this.pools.get(c); if (!t) { t = canvasTex(128, 128, (g) => { const l = g.createRadialGradient(64, 64, 4, 64, 64, 62); l.addColorStop(0, c); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }, 1); this.pools.set(c, t); this.tex.push(t); } return t; }
  ready() { return Promise.all([this.diver.loaded, this.wren.loaded]); }
  /** which landing you are on (0..14), and whether you are standing on its flat part */
  get landing() { const k = this.m / SPAN, i = Math.floor(k + 1e-6); return { i, flat: k - i < FLAT + 0.08 }; }
  /** climb: `f` up or down the spiral. Gives back the steps passed, up (+) or down (-) */
  step(dt: number, f: number, run: boolean): number {
    const before = at(this.m).step; this.moving = f !== 0; if (f) { this.face = f; this.m = Math.max(0.5, Math.min(TOP + 1.05 * R, this.m + f * dt * (run ? 6.2 : 3.9))); if (this.m === 0.5 || this.m === TOP + 1.05 * R) this.moving = false; } return at(this.m).step - before;
  }
  /** the small wrong things: a lamp too many, or somebody one turn above you. Gives back true once it's been seen and gone */
  private odd: { kind: string; g: THREE.Object3D; d: DiverModel | null; at: number; t: number } | null = null;
  oddly(kind: string, s: GameState) { if (this.odd) return; if (kind === 'extralamp') { const at = 7.6 * SPAN, a = at / SPAN * TURN + 0.5, g = new THREE.Group(), y = 7.6 * UP + 1.9; const b = fuse([dye(new THREE.CylinderGeometry(0.1, 0.13, 0.05, 12), '#a8874a', M4(0, 0, 0)), dye(new THREE.ConeGeometry(0.13, 0.12, 12), '#a8874a', M4(0, 0.36, 0)), dye(new THREE.BoxGeometry(0.05, 0.05, 0.3), '#2c2e3a', M4(0, 0, 0.14))]), f = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.5, 0.8) })), l = new THREE.PointLight('#ffd08a', 9, 5, 1.6); f.position.y = 0.16; l.position.set(0, 0.2, -0.4); g.add(b, f, l); g.position.set(Math.cos(a) * (WALL - 0.32), y, Math.sin(a) * (WALL - 0.32)); g.rotation.y = -a + Math.PI / 2; this.scene.add(g); this.odd = { kind, g, d: null, at, t: 0 }; } else { const d = new DiverModel(diverLook(s)); this.scene.add(d.group); this.odd = { kind, g: d.group, d, at: 0, t: 0 }; } }
  oddStep(dt: number): boolean { const o = this.odd; if (!o) return false; if (o.d) { if (this.m < SPAN * 1.2) { o.g.visible = false; return false; } o.t += dt; const m = Math.min(TOP, this.m + SPAN * (3.55 + Math.min(1, o.t * 0.05))), p = at(m); o.g.visible = true; o.g.position.set(Math.cos(p.a) * R, p.y, Math.sin(p.a) * R); o.g.rotation.y = -p.a; o.d.update(dt, { moving: this.moving && this.face > 0, speed: this.moving ? 3.9 : 0, air: false }); if (o.t > 9 || m >= TOP - 0.1) { o.g.removeFromParent(); this.odd = null; return true; } return false; }
    if (Math.abs(this.m - o.at) < SPAN * 3) o.t = Math.max(o.t, 0.01); if (o.t > 0 && Math.abs(this.m - o.at) < SPAN * 0.45) { o.g.removeFromParent(); this.odd = null; return true; } return false; }
  cut() { this.first = true; }
  update(dt: number, t: number, o: { aspect: number; talk: boolean }) {
    const p = at(this.m), D = this.diver.group; let y = p.y; if (this.moving || Math.abs(D.position.y - y) < 0.5) y = D.position.y + (p.y - D.position.y) * Math.min(1, dt * 14); D.position.set(Math.cos(p.a) * R, this.first ? p.y : y, Math.sin(p.a) * R); const want = -p.a + (this.face > 0 ? 0 : Math.PI); let q = want - D.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); D.rotation.y += q * Math.min(1, dt * 10); this.diver.update(dt, { moving: this.moving, speed: this.moving ? 3.9 : 0, air: false, talking: o.talk });
    this.wren.group.visible = this.m < SPAN * 5; if (this.wren.group.visible) { this.wren.group.rotation.y = Math.atan2(D.position.x - this.wren.group.position.x, D.position.z - this.wren.group.position.z); this.wren.update(dt, o.talk); }
    const H = LANDINGS * UP; this.weight.position.y = H - 1.5 - (this.m / TOP) * (H - 3) + 2; if (!this.reduced) this.weight.rotation.y = Math.sin(t * 0.4) * 0.2; this.motes.position.y = this.reduced ? 0 : Math.sin(t * 0.13) * 0.5; this.motes.rotation.y = this.reduced ? 0 : t * 0.008;
    this.lamp.position.set(Math.cos(p.a) * (R - 0.9), D.position.y + 2.2, Math.sin(p.a) * (R - 0.9)); const near = Math.max(0, Math.min(12, Math.round((p.a - TURN * FLAT * 0.5) / TURN))); [near, near + ((p.a - TURN * FLAT * 0.5) / TURN > near ? 1 : -1)].forEach((i, k) => { const L = this.paneL[k], on = i >= 0 && i < this.lit, a = i * TURN + TURN * FLAT * 0.5; L.intensity = on ? 16 : 0; if (on) { L.color.set(PANES[i].col); L.position.set(Math.cos(a) * (WALL - 0.9), i * UP + 1.5, Math.sin(a) * (WALL - 0.9)); } });
    // the camera hangs in the shaft on the far side, a little behind, looking across at you and the windows
    const ca = p.a + Math.PI * 0.9 + this.look, r = 2.0, e = new THREE.Vector3(Math.cos(ca) * r, D.position.y + 2.5 + this.tilt * 2, Math.sin(ca) * r), l = new THREE.Vector3(Math.cos(p.a + 0.1) * (R + 0.2), D.position.y + 1.25 - this.tilt * 1.4, Math.sin(p.a + 0.1) * (R + 0.2)); const k = this.first ? 1 : 1 - Math.exp(-dt * 5); this.first = false; this.eye.lerp(e, k); this.aim.lerp(l, k); this.cam.position.copy(this.eye); this.cam.lookAt(this.aim); this.cam.aspect = o.aspect; this.cam.fov = o.aspect < 1.3 ? 62 : 52; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
  }
  dispose() { this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); }); this.tex.forEach((t) => t.dispose()); this.scene.clear(); }
}

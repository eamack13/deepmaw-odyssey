// Who's at the fair: the sculpted figures of tools/assets/rush_models.py (and Pip and Bramble from the Nest), moved by
// hand. One class for everybody, crabs included: legs, arms, a head that looks about, and whatever they're holding.
import * as THREE from 'three';
import { buildNest, loadNest, nestModel, NEST_MATS } from './own/skyward-nestModels';
import { colOf, pennantOf, type Pennant } from '../../systems/rush/bots';

const MODEL: Record<string, string> = { you: 'r_you', cassius: 'r_cass', gallow: 'r_gallow', painter: 'r_painter', brine: 'r_brine', mortimer: 'r_mortimer', pip: 'pip', bramble: 'bramble', fennimore: 'fennimore' };
/** metres to a sculptor's unit: a diver stands a metre and a half */
export const U = 0.027;
const SIZE: Record<string, number> = { gallow: 0.8, mortimer: 0.62, pip: 0.92, bramble: 0.92, fennimore: 0.95, painter: 0.95 };
/** where a hat sits: height, how far back, and how wide */
const CROWN: Record<string, [number, number, number]> = { you: [57.5, -1, 1.02] };
export const modelsFor = (ids: string[], more: string[] = []) => Promise.all([...ids.map((i) => MODEL[i]), ...more].map((n) => loadNest(n)));

export type Pose = 'stand' | 'cheer' | 'sad' | 'carry' | 'paint' | 'fence' | 'guard' | 'strike' | 'reel' | 'tumble' | 'point';
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

let yourHat = '';
/** what you're wearing tonight, in every booth and on the podium */
export function setHat(h: string) { yourHat = h; }

export class Figure {
  readonly group = new THREE.Group(); private body = new THREE.Group(); private p: Record<string, THREE.Object3D>; private rest = new Map<THREE.Object3D, THREE.Vector3>();
  pose: Pose = 'stand'; /** metres a second, for the legs */ speed = 0; /** 0..1 */ talk = 0; /** where the head turns, in radians */ look = 0;
  private t: number; private step = 0; private go = 0; private a = [0, 0, 0, 0]; private hop = 0; private blink = 0; private hd = 0; private lean = 0; private crab: boolean; readonly top: number;
  private hat: THREE.Object3D | null = null; brolly: Brolly | null = null;
  constructor(readonly id: string, size = 1) {
    const { obj, parts } = buildNest(nestOf(id)); this.p = parts; this.crab = id === 'gallow' || id === 'mortimer'; this.t = (id.charCodeAt(0) * 3.7) % 20; const s = U * (SIZE[id] ?? 1) * size; obj.scale.setScalar(s); this.top = nestOf(id).height * s;
    this.body.add(obj); this.group.add(this.body); for (const o of Object.values(parts)) this.rest.set(o, o.position.clone()); if (id === 'you' && yourHat) this.wear(yourHat);
  }
  /** something on their head (the Rush's hats fit the diver's helmet) */
  wear(name: string) { if (this.hat) { this.hat.removeFromParent(); this.hat = null; } const c = CROWN[this.id]; if (!name || !c) return; void loadNest('r_hat_' + name).then((m) => { const o = buildNest(m).obj; o.scale.setScalar(c[2]); const h = this.p.head, r = this.rest.get(h)!; o.position.set(0, c[0] - r.y, c[1] - r.z); this.hat?.removeFromParent(); this.hat = o; h.add(o); }); }
  hold(b: Brolly | null) { this.brolly?.group.removeFromParent(); this.brolly = b; if (!b) return; const f = this.p.flipR; b.group.scale.setScalar(1 / (U * (SIZE[this.id] ?? 1))); if (this.crab) b.group.position.set(9, 9, 11); else b.group.position.set(6, -13, 3); f.add(b.group); }
  update(dt: number) {
    const t = (this.t += dt), p = this.p, e = (k: number) => 1 - Math.exp(-dt * k), P = this.pose; this.go += (Math.min(1, this.speed / 2.4) - this.go) * e(10); this.step += dt * (4.5 + this.speed * 2.1) * (this.go > 0.02 ? 1 : 0);
    const S = Math.sin(this.step), C = Math.abs(Math.cos(this.step)), g = this.go, br = Math.sin(t * 2.1);
    // arms: [left out, left forward, right out, right forward]
    let w = [0.05 + br * 0.03, S * 0.75 * g, 0.05 + br * 0.03, -S * 0.75 * g], hd = 0, lean = g * 0.16, hop = 0;
    if (P === 'cheer') { const k = Math.sin(t * 9); w = [2.5 + k * 0.25, 0.2, 2.5 - k * 0.25, 0.2]; hop = Math.abs(Math.sin(t * 6.2)); hd = -0.18; }
    else if (P === 'sad') { w = [-0.05, -0.25, -0.05, -0.25]; hd = 0.42; lean = 0.12; }
    else if (P === 'carry') { w = [-0.25, -2.5, -0.25, -2.5]; }
    else if (P === 'paint') { w = [0.1, -0.7, 0.15 + Math.sin(t * 5.3) * 0.22, -1.45 + Math.sin(t * 3.1) * 0.3]; hd = -0.06; }
    else if (P === 'fence') { w = [1.5, 0.35, -0.05, -1.25 + br * 0.06]; lean = 0.05; }
    else if (P === 'guard') { w = [0.5, 0.3, -0.45, -1.5]; lean = -0.06; }
    else if (P === 'strike') { w = [1.9, 0.7, -0.2, -1.62]; lean = 0.42; }
    else if (P === 'reel') { w = [2.0 + Math.sin(t * 21) * 0.5, 0.2, 2.0 - Math.sin(t * 21) * 0.5, 0.2]; lean = -0.34; hd = -0.2; }
    else if (P === 'tumble') { w = [2.3 + Math.sin(t * 25) * 0.6, 0.2, 2.3 - Math.sin(t * 25) * 0.6, 0.2]; hd = -0.3; }
    else if (P === 'point') w = [0.1, 0, 0.35, -1.7];
    const fast = P === 'strike' ? 40 : 14; this.a = this.a.map((v, i) => v + (w[i] - v) * e(fast)); this.hd += (hd - this.hd) * e(9); this.lean += (lean - this.lean) * e(P === 'strike' ? 34 : 11); this.hop = P === 'cheer' ? hop : this.hop * (1 - e(12));
    const at = (n: string) => { const o = p[n]; if (o) o.position.copy(this.rest.get(o)!); return o; };
    const k = this.crab ? 0.42 : 1, L = at('flipL'), R = at('flipR'), H = at('head'), J = p['body/jaw'] ?? p['head/jaw'] ?? p.jaw, E = p.eyes, fl = at('footL'), fr = at('footR'), sc = at('scarf'), B = at('body'), key = p.key;
    if (L) L.rotation.set(this.a[1] * k, 0, -this.a[0] * k); if (R) R.rotation.set(this.a[3] * k, 0, this.a[2] * k);
    if (H) { H.rotation.set(this.hd + this.talk * Math.sin(t * 7) * 0.05, this.look + Math.sin(t * 0.6) * 0.1 * (1 - g), S * 0.05 * g); H.position.y += br * 0.2; } if (B) B.scale.set(1 + br * 0.006, 1 + br * 0.008, 1 + br * 0.01);
    if (J) J.rotation.x = this.talk * Math.max(0, Math.sin(t * 17 + Math.sin(t * 5) * 2)) * 0.4; if ((this.blink -= dt) < 0) this.blink = 1.6 + ((t * 7.7) % 1) * 3; if (E) E.scale.y = this.blink < 0.1 ? 0.12 : 1;
    if (this.crab) { if (fl) { fl.rotation.set(S * 0.3 * g, S * 0.3 * g, Math.max(0, S) * 0.2 * g); } if (fr) fr.rotation.set(-S * 0.3 * g, S * 0.3 * g, -Math.max(0, -S) * 0.2 * g); }
    else if (fl && fr) { fl.rotation.x = -S * 0.85 * g; fr.rotation.x = S * 0.85 * g; fl.position.y += Math.max(0, S) * 3.4 * g; fr.position.y += Math.max(0, -S) * 3.4 * g; }
    if (sc) sc.rotation.set(-0.1 - g * 0.5 + Math.sin(t * 6) * 0.08 * (0.4 + g), Math.sin(t * 2) * 0.1, 0); if (key) key.rotation.z = t;
    this.body.position.y = C * 0.07 * g + this.hop * 0.34; this.body.rotation.x = this.lean; const hw = this.hat?.getObjectByName('wheel'); if (hw) hw.rotation.z = t * (P === 'cheer' ? 4 : 0.7);
    this.brolly?.update(dt);
  }
}
/** a loaded model, by who it is */
function nestOf(id: string) { return cache[id] ?? (cache[id] = must(MODEL[id])); }
const cache: Record<string, ReturnType<typeof must>> = {};

function must(n: string) { return nestModel(n); }

/** an umbrella, held like a sword until it's needed as an umbrella. It lies along the arm. */
export class Brolly {
  readonly group = new THREE.Group(); private top: THREE.Mesh; private ribs = new THREE.Group(); private k = 0; open = false;
  constructor(col: string) {
    const N = 8, P: number[] = [], C: number[] = [], a = new THREE.Color(col), b = new THREE.Color('#fff4dc'), prof: [number, number][] = [[0, 0], [0.24, 0.04], [0.44, 0.15], [0.58, 0.32]];
    for (let i = 0; i < N * 2; i++) for (let j = 0; j < 3; j++) { const q = (u: number, v: number) => { const an = (u / (N * 2)) * 6.2832, sag = v === 3 && u % 2 ? 0.95 : 1; return [Math.cos(an) * prof[v][0] * sag, prof[v][1] * (v === 3 && u % 2 ? 0.86 : 1), Math.sin(an) * prof[v][0] * sag]; }; P.push(...q(i, j), ...q(i + 1, j), ...q(i + 1, j + 1), ...q(i, j), ...q(i + 1, j + 1), ...q(i, j + 1)); const c = Math.floor(i / 2) % 2 ? b : a; for (let k = 0; k < 6; k++) C.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    this.top = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, flatShading: true })); this.top.castShadow = true; this.top.position.y = -0.98;
    const metal = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, metalness: 0.7, roughness: 0.35 }), wood = new THREE.MeshStandardMaterial({ color: 0x8a5228, roughness: 0.6 });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 8), metal); rod.position.y = -0.52; const tip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.1, 8), metal); tip.position.y = -1.1; tip.rotation.x = Math.PI;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.026, 8, 14, Math.PI), wood); hook.position.set(0.075, 0.08, 0); const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), wood);
    rod.castShadow = true; this.group.add(rod, tip, hook, grip, this.top, this.ribs); this.update(1);
  }
  update(dt: number) { this.k = lerp(this.k, this.open ? 1 : 0, 1 - Math.exp(-dt * 26)); const k = this.k; this.top.scale.set(0.13 + k * 0.95, 1.9 - k * 0.8, 0.13 + k * 0.95); }
}

const flags: Record<string, THREE.Texture> = {};
/** the sign over someone's head: a colour and a shape, so it works without the colour */
export function shapePath(g: CanvasRenderingContext2D, k: Pennant, x: number, y: number, r: number) {
  g.beginPath();
  if (k === 'circle') g.arc(x, y, r * 0.9, 0, 7); else if (k === 'square') g.rect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6); else if (k === 'diamond') { g.moveTo(x, y - r * 1.1); g.lineTo(x + r * 0.95, y); g.lineTo(x, y + r * 1.1); g.lineTo(x - r * 0.95, y); g.closePath(); }
  else if (k === 'triangle') { g.moveTo(x, y - r); g.lineTo(x + r, y + r * 0.8); g.lineTo(x - r, y + r * 0.8); g.closePath(); } else { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r * 1.12; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
}
export function marker(id: string, size = 0.62): THREE.Sprite {
  const t = (flags[id] ??= (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d')!; g.lineJoin = 'round'; g.beginPath(); g.moveTo(10, 14); g.lineTo(118, 14); g.lineTo(118, 106); g.lineTo(64, 152); g.lineTo(10, 106); g.closePath(); g.lineWidth = 12; g.strokeStyle = '#1c1626'; g.stroke(); g.fillStyle = colOf(id); g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.stroke(); shapePath(g, pennantOf(id), 64, 62, 27); g.fillStyle = '#1c1626'; g.fill(); const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; return q; })());
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(size, size * 1.25, 1); s.center.set(0.5, 0); s.renderOrder = 20; return s;
}
/** the ring on the ground that says: this one is you */
export function youRing(r: number) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); m.renderOrder = 2; return m; }

/** a clockwork tank in its owner's colours */
export class TinTank {
  readonly group = new THREE.Group(); private parts: Record<string, THREE.Object3D>; private t = 0; private wob = 0; private wv = 0;
  constructor(id: string) { const { obj, parts } = buildNest(nestModel('r_tank_' + id)); obj.scale.setScalar(0.0565); this.parts = parts; this.group.add(obj); }
  kick(v: number) { this.wv = THREE.MathUtils.clamp(this.wv + v, -5, 5); }
  update(dt: number, sp: number, turn: number) { this.t += dt; const P = this.parts; if (P.key) P.key.rotation.z += dt * (1 + Math.abs(sp) * 1.6); for (let n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n, i = 0; i < n; i++) { this.wv += (-this.wob * 160 - this.wv * 9) * h; this.wob = THREE.MathUtils.clamp(this.wob + this.wv * h, -0.3, 0.3); } const j = Math.min(1, Math.abs(sp) / 7); this.group.children[0].position.y = Math.abs(Math.sin(this.t * 23)) * 0.035 * j; this.group.children[0].rotation.set(-sp * 0.006 + this.wob * 0.3, 0, this.wob); if (P.turret) P.turret.rotation.y += (THREE.MathUtils.clamp(turn, -1, 1) * 0.35 - P.turret.rotation.y) * Math.min(1, dt * 6); }
}
export { NEST_MATS };

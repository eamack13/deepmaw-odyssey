// The Nest in 3D: the home island's cliff top, with Pip, Bramble, Fennimore, the colony and you.
// The camera is level with its horizon at mid-screen, and everything is placed by casting the 2D layer's screen
// positions onto the ground, so the spots, buttons and dialogue of skyward.ts need no change at any window size.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { drawHalfShade, getGL, showGL, sizeGL } from '../../engine/gl';
import { instanceKit } from '../../engine/kit';
import { mulberry32 } from '../../engine/rng';
import { Clouds, makeSky, Sea, seaHeight, skyPuffs } from './air';
import { animateCraft, buildCraft, scarfT, type Craft, type Ups } from './craft';
import { hazeFog, lighthouse, beamCone, skyEnvironment } from './flight3d';
import { boulder, fbm3, grass, groundMat, placed, merged, rockMat, stack, woodMat } from './rock';
import { NEST_LOOK as L } from './zoneLooks';
import { makeProp, makeRig, tealTint, type Rig } from './skyModels';
import { Folk, makeFolk } from './nestFolk';

const FOV = 38, EYE = 2.6, SEA = -14, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const mat = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
const at = (o: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
/** a plank: the grain runs along its longest side and no two boards show the same piece of wood */
let board = 0; const timber = (w: number, h: number, d: number, m: THREE.Material) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv') as THREE.BufferAttribute, k = board++ * 0.377, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = dims[i >> 2], x = uv.getX(i) * a * 0.55, y = uv.getY(i) * b * 0.55; if (a >= b) uv.setXY(i, y + k, x + k * 0.6); else uv.setXY(i, x + k, y + k * 0.6); } return mesh(g, m); };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

export interface NestFrame { Vw: number; Vh: number; t: number; dt: number; tier: number; up: Ups; morph: number; goals: boolean[]; spots: { id: string; x: number; y: number }[]; speaker: string | null; talking: boolean; hover: string | null; quality: 'low' | 'medium' | 'high'; /** a photograph (p), a painting the wrong way round (w) */ keep?: string }
interface Actor { rig: Rig | Folk; yaw: number; bow: number }

/** who wears which sculpted body */
const MODEL: Record<string, string> = { pip: 'pip', bramble: 'bramble', fennimore: 'fennimore', hero: 'you', grey: 'grey' };
export class NestScene3D {
  readonly scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(FOV, 1.6, 0.1, 60000);
  private world = new THREE.Group(); private layout = ''; private actors = new Map<string, Actor>(); private crowd: (Rig | Folk)[] = [];
  private sky = makeSky(L); private sea: Sea; private clouds = new Clouds(L, skyPuffs({ ...L, cloud: { ...L.cloud, mid: 0 } }, 7)); private stair: Clouds | null = null; private env: THREE.WebGLRenderTarget; private beam: THREE.Mesh; private sun: THREE.DirectionalLight;
  private prop: THREE.Object3D | null = null; private craft: Craft | null = null; private craftKey = ''; private craftAt = new THREE.Vector3(); private buoys: THREE.Group[] = [];
  private close = 0; private focus = new THREE.Vector3(0, 1, -10); private heroFish: boolean | null = null; private token = 0;
  private puddle = new THREE.Mesh(new THREE.CircleGeometry(0.75, 36), new THREE.MeshStandardMaterial({ color: 0x7fd4ec, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.82 }));
  private keep = ''; private W = 1280; private H = 800;
  constructor(quality: 'low' | 'medium' | 'high') {
    const S = this.scene, dir = new THREE.Vector3(...L.sun).normalize(); this.sea = new Sea(L, quality, SEA); this.env = skyEnvironment(S, L, 0.4); S.fog = hazeFog(L);
    S.add(this.sky.mesh, this.sea.mesh, this.clouds.mesh);
    S.add(new THREE.HemisphereLight(0xdff2ff, 0x9ab070, 1.5));
    this.sun = new THREE.DirectionalLight(0xfff0d0, 2.6); this.sun.position.set(9, 13, 5); this.sun.target.position.set(0, 0, -11); this.sun.castShadow = true;
    const c = this.sun.shadow; c.mapSize.set(2048, 2048); c.camera.left = -15; c.camera.right = 15; c.camera.top = 12; c.camera.bottom = -12; c.camera.near = 1; c.camera.far = 50; c.normalBias = 0.03; c.bias = -0.0005; c.radius = 3; c.intensity = 0.75;
    const rim = new THREE.DirectionalLight(0xffe6b8, 1.1); rim.position.copy(dir).multiplyScalar(20); S.add(this.sun, this.sun.target, rim, this.world);
    { const q = this.puddle.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5); q.setXY(i, q.getX(i) * k, q.getY(i) * k * 0.8); } this.puddle.rotation.x = -Math.PI / 2; this.puddle.receiveShadow = true; S.add(this.puddle); }
    // home, far across the water: the Lighthouse, its lamp turning
    const lh = lighthouse(L); lh.position.set(-1010, SEA, -1900); S.add(lh); this.beam = beamCone(1500, 60, 0.13); this.beam.position.set(-1010, SEA + 133, -1900); S.add(this.beam);
    // other islands, half lost in the haze
    const far = rockMat(L, 60, { mossy: 1.3 }); for (const [x, z, h, q] of [[420, -1500, 90, 3], [560, -1620, 150, 4], [-240, -2600, 130, 5], [1500, -2700, 260, 6], [250, -1000, 34, 8]]) { const o = new THREE.Mesh(stack(q, [[h * 0.7, -8], [h * 0.56, h * 0.12], [h * 0.42, h * 0.55], [h * 0.3, h * 0.86], [h * 0.14, h]], { rough: 0.5 }), far); o.position.set(x, SEA, z); S.add(o); }
  }

  /** where a point on the screen touches the grass */
  private ground(sx: number, sy: number, y = 0): THREE.Vector3 { const f = this.H / 2 / TAN, d = ((EYE - y) * f) / Math.max(20, sy - this.H / 2); return new THREE.Vector3(((sx - this.W / 2) / f) * d, y, -d); }

  private build() {
    this.world.clear(); this.buoys = []; this.stair = null; const W = this.W, H = this.H, gy = H - 150, G = this.world, R = mulberry32(12), token = ++this.token;
    // the cliff top: an outline drawn in screen space, then the rock falling away to the sea
    const out: THREE.Vector3[] = []; const key: [number, number][] = [[-0.06, -60], [0.12, -74], [0.3, -82], [0.46, -70], [0.62, -52], [0.76, -36], [0.84, -18], [0.875, 14], [0.885, 60], [0.89, 120], [0.9, 260]];
    const curve = new THREE.CatmullRomCurve3(key.map(([x, y]) => new THREE.Vector3(x * W, gy + y, 0))); for (const p of curve.getPoints(70)) { const q = this.ground(p.x, p.y); q.x += (R() - 0.5) * 0.12; q.z += (R() - 0.5) * 0.18; out.push(q); }
    const shape = new THREE.Shape(out.map((p) => new THREE.Vector2(p.x, -p.z))); shape.lineTo(-9, 2); const top = new THREE.ShapeGeometry(shape); top.rotateX(-Math.PI / 2);
    const gm = groundMat('grass', 2.6, new THREE.Color(1.42, 1.6, 1.0));
    const lawn = mesh(top, gm); lawn.castShadow = false; G.add(lawn);
    const P: number[] = [], C: number[] = [], I: number[] = [], J = 26, n = out.length;
    for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const a = out[Math.max(0, i - 2)], b = out[Math.min(n - 1, i + 2)], nx = b.z - a.z, nz = -(b.x - a.x), l = Math.hypot(nx, nz) || 1, u = Math.pow(j / (J - 1), 1.7), y = -u * -SEA * 1.05, x0 = out[i].x, z0 = out[i].z, f = fbm3(x0 * 0.7, y * 0.35, z0 * 0.7), g2 = fbm3(x0 * 2.6, y * 2, z0 * 2.6), k = j ? -0.05 + u * 1.5 + (f - 0.5) * 1.5 * Math.min(1, j / 5) + (g2 - 0.5) * 0.3 : -0.02; P.push(x0 - (nx / l) * k, y - (j ? 0.04 : -0.01), z0 - (nz / l) * k); const c = 0.55 + f * 0.7; C.push(c, c, c); if (j && i) { const q = j * n + i, w = q - n; I.push(w - 1, q, w, w - 1, q - 1, q); } }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); cg.setIndex(I); cg.computeVertexNormals(); const rm = rockMat(L, 5, { wet: 0, mossy: 0.9 }); rm.side = THREE.DoubleSide; G.add(new THREE.Mesh(cg, rm));
    // stones along the lip, sunk in the turf
    { const ks = [1, 2, 3].map((q) => boulder(q, 4)), gs: THREE.BufferGeometry[] = []; for (let i = 3; i < n - 12; i += 4 + Math.floor(R() * 5)) { const q = out[i], v = 0.1 + R() * 0.2; gs.push(placed(ks[i % 3], q.x, 0.01, q.z + v * 0.6, [v * 1.4, v * 0.8, v], R() * 6)); } const o = mesh(merged(gs), rockMat(L, 1.6, { wet: 0, mossy: 0.7 })); G.add(o); }

    this.hangar(this.ground(W * 0.085, gy - 34)); this.stall(this.ground(W * 0.56, gy - 14)); this.ramp(this.ground(W * 0.785, gy + 2)); if (this.keep) this.keepsakes(this.ground(W * 0.335, gy - 30));
    // a sea stack out past the edge: where the grey one stands and waves
    { const p = this.ground(W * 0.93, gy - 30), o = mesh(stack(12, [[2.3, SEA - 1], [1.5, SEA + 3], [1.0, -5], [0.78, -2.2], [0.86, -0.7], [0.66, -0.06]], { rough: 0.4, seg: 44, rings: 50 }), rockMat(L, 4, { wet: 0, mossy: 0.5 })); o.position.copy(p); const cap = mesh(new THREE.CylinderGeometry(0.66, 0.78, 0.1, 26), gm); cap.position.copy(p).y -= 0.04; G.add(o, cap); }
    // buoys on the water, one for each launch site
    for (let i = 0; i < 6; i++) { const b = new THREE.Group(), prof = (p: [number, number][], c: number) => b.add(new THREE.Mesh(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 20), mat(c, { roughness: 0.4 }))); prof([[0, -1], [1.5, -0.6], [1.7, 0.1], [1.2, 0.9]], 0xd8584a); prof([[1.2, 0.9], [1.0, 1.6]], 0xfff4e4); prof([[1.0, 1.6], [0.7, 2.6], [0, 2.9]], 0xd8584a); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 9), new THREE.MeshBasicMaterial({ color: 0xffa890 })); lamp.position.y = 3.6; lamp.name = 'lamp'; b.add(lamp); b.position.set(-22 + i * 13, SEA, -74 - i * 11); this.buoys.push(b); G.add(b); }
    // the stair home: a spiral of small clouds at the left edge
    { const base = this.ground(W * 0.005, gy - 34); this.stair = new Clouds(L, Array.from({ length: 11 }, (_, i) => ({ x: base.x - 0.2 + Math.sin(i * 0.95) * 0.5, y: 0.1 + i * 0.36, z: base.z + Math.cos(i * 0.95) * 0.5, w: 1.0 - i * 0.03, cell: i % 4, flip: i % 2 > 0, a: 1, far: 0 })), true); G.add(this.stair.mesh); }
    // palms, rocks, barrels, grass and flowers, clear of the people and the paths between them
    const put = async (name: string, size: number, sx: number, sy: number, rot: number) => { const o = await makeProp(name, size); if (token !== this.token) return; o.position.copy(this.ground(sx * W, gy + sy)); o.rotation.y = rot; G.add(o); };
    void Promise.all([put('palm1', 5.2, -0.03, -62, 1), put('palm2', 4.6, 0.31, -66, 2.2), put('palm3', 5, 0.445, -58, 4), put('palm1', 4.4, 0.7, -34, 5.2), put('barrel', 0.75, 0.655, 2, 0), put('barrel', 0.75, 0.672, -8, 2), put('bucket', 0.42, 0.485, 0, 1), put('chest', 0.7, 0.7, 10, 0.7)]).catch((e) => console.warn(String(e)));
    const busy: [number, number, number][] = [[0.105, 0, 0.1], [0.2, 0, 0.03], [0.255, 4, 0.03], [0.56, -8, 0.07], [0.42, 40, 0.035], [0.78, -8, 0.09]];
    const tuft = (cnt: number, lo: number, hi: number) => { const ms: THREE.Matrix4[] = []; for (let i = 0; i < cnt; i++) { const x = R() * 0.84, y = -66 + x * 30 + R() * R() * 230; if (busy.some(([a, b, r]) => Math.abs(a - x) < r && y < b + 60 && y > b - 45 && R() < 0.85)) continue; const s = lo + R() * (hi - lo); ms.push(new THREE.Matrix4().compose(this.ground(x * W, gy + y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(s, s, s))); } return ms; };
    const kit = (name: string, ms: THREE.Matrix4[], hsl: [number, number, number] | null) => instanceKit('nature', name, 'iron', ms, { seed: 3 }).then((o) => { if (token !== this.token) return; o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { const mm = (m.material as THREE.MeshStandardMaterial).clone(); if (hsl) mm.color.setHSL(...hsl); else { const h = { h: 0, s: 0, l: 0 }; mm.color.getHSL(h); mm.color.setHSL(h.h, Math.min(0.8, h.s * 1.4), Math.min(0.55, h.l * 2 + 0.06)); } mm.side = THREE.DoubleSide; m.material = mm; m.castShadow = false; } }); G.add(o); });
    G.add(grass(tuft(520, 0.55, 1.15), 0x3f6f1c, 0xa9d24c, scarfT)); void Promise.all([kit('flower_redA', tuft(26, 0.6, 0.85), null), kit('flower_yellowA', tuft(30, 0.6, 0.85), null), kit('plant_bushDetailed', tuft(7, 0.8, 1.2), null)]).catch((e) => console.warn(String(e)));
  }

  /** Pip's Hangar: a striped canvas tent on poles, bunting, a door flap and a propeller turning on top */
  private hangar(p: THREE.Vector3) {
    const g = new THREE.Group(); g.position.copy(p); g.rotation.y = 0.25; const N = 16, stripe = [[], []] as THREE.BufferGeometry[][];
    const ring = (i: number, r: number, y: number) => { const a = (i / N) * 6.2832; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    for (let i = 0; i < N; i++) { const q = new THREE.BufferGeometry(), L = [[1.75, 0], [1.6, 0.95], [0.75, 2.0], [0.06, 3.0]], v: number[] = []; for (let k = 0; k < 3; k++) { const a = ring(i, L[k][0], L[k][1]), b = ring(i + 1, L[k][0], L[k][1]), c = ring(i + 1, L[k + 1][0], L[k + 1][1]), d = ring(i, L[k + 1][0], L[k + 1][1]); v.push(...a, ...c, ...b, ...a, ...d, ...c); } q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); stripe[i % 2].push(q); }
    g.add(mesh(mergeGeometries(stripe[0], false)!, mat(0xf08a3c, { side: THREE.DoubleSide })), mesh(mergeGeometries(stripe[1], false)!, mat(0xfff4e2, { side: THREE.DoubleSide })));
    const trim = mesh(new THREE.TorusGeometry(1.62, 0.05, 6, 32), mat(0xc8482c)); g.add(at(trim, 0, 0.95, 0, Math.PI / 2));
    const door = new THREE.Shape(); door.moveTo(-0.5, 0); door.quadraticCurveTo(-0.45, 1.0, 0, 1.25); door.quadraticCurveTo(0.45, 1.0, 0.5, 0); const dm = mesh(new THREE.ShapeGeometry(door, 10), mat(0x2e1c18, { side: THREE.DoubleSide })); g.add(at(dm, 0.25, 0, 1.76, -0.08, 0.1)); 
    for (const s of [-1, 1]) { const f = mesh(new THREE.ConeGeometry(0.22, 1.2, 8, 1, true), mat(0xffb066, { side: THREE.DoubleSide })); g.add(at(f, 0.25 + s * 0.52, 0.6, 1.78)); }
    g.add(at(mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.7, 8), mat(0x7a5232)), 0, 3.2, 0));
    const pr = new THREE.Group(); for (const s of [0, Math.PI]) { const b = mesh(new THREE.BoxGeometry(0.95, 0.17, 0.035), mat(0xd8483a)); b.position.x = 0.5; const h = new THREE.Group(); h.add(b); b.rotation.x = 0.4; h.rotation.z = s; pr.add(h); } pr.add(mesh(new THREE.SphereGeometry(0.1, 12, 8), mat(0xffcf4a))); at(pr, 0, 3.42, 0.14); g.add(pr); this.prop = pr;
    // a workbench of plane parts beside the door
    const wood = woodMat(0xd8a870); const bench = new THREE.Group(); bench.add(at(mesh(new THREE.BoxGeometry(1.0, 0.07, 0.45), wood), 0, 0.52, 0)); for (const x of [-0.42, 0.42]) for (const z of [-0.16, 0.16]) bench.add(at(mesh(new THREE.BoxGeometry(0.06, 0.52, 0.06), wood), x, 0.26, z)); bench.add(at(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 10), mat(0xc8783a, { metalness: 0.7, roughness: 0.35 })), -0.2, 0.63, 0, 0, 0.4, Math.PI / 2), at(mesh(new THREE.BoxGeometry(0.3, 0.02, 0.22), mat(0xfffaf0)), 0.22, 0.57, 0.03, 0, 0.3)); g.add(at(bench, 1.25, 0, 1.95, 0, 0.3));
    this.world.add(g); const sg = this.sign(p.x + 0.42, 1.72, p.z + 1.5, 'HANGAR', '#c8482c', 1.25); sg.rotation.set(-0.5, 0.25, 0);
  }
  /** a shelf out in the open, because she likes to see it from the nest: what's on it depends on one afternoon a long time ago */
  private keepsakes(p: THREE.Vector3) {
    const g = new THREE.Group(), wood = woodMat(0xb88458); g.position.copy(p); g.rotation.y = -0.1; for (const x of [-0.55, 0.55]) g.add(at(mesh(new THREE.BoxGeometry(0.08, 1.5, 0.1), wood), x, 0.75, 0)); for (const y of [0.55, 1.0]) g.add(at(mesh(new THREE.BoxGeometry(1.3, 0.05, 0.34), wood), 0, y, 0.06)); g.add(at(mesh(new THREE.BoxGeometry(1.45, 0.06, 0.42), mat(0xc8482c)), 0, 1.52, 0.05));
    const pic = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, frame: number) => { const cv = document.createElement('canvas'); cv.width = Math.round(w * 640); cv.height = Math.round(h * 640); draw(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const q = new THREE.Group(); q.add(mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.03), mat(frame))); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); m.position.z = 0.017; q.add(m); q.rotation.x = -0.12; return q; };
    if (this.keep.includes('p')) g.add(at(pic(0.46, 0.36, (c) => { const W = c.canvas.width, H = c.canvas.height; c.fillStyle = '#8a9cc0'; c.fillRect(0, 0, W, H); c.fillStyle = '#6a8a5a'; c.fillRect(0, H * 0.72, W, H); for (const [x, s, k] of [[0.4, '#b88ae0', -0.12], [0.62, '#d84a3a', 0.12]] as [number, string, number][]) { c.save(); c.translate(W * x, H * 0.62); c.rotate(k); c.fillStyle = '#28406a'; c.beginPath(); c.ellipse(0, 0, 40, 66, 0, 0, 7); c.fill(); c.fillStyle = '#f4ecdc'; c.beginPath(); c.ellipse(0, 14, 25, 44, 0, 0, 7); c.fill(); c.fillStyle = s; c.fillRect(-36, -24, 72, 13); c.fillStyle = '#f0a83a'; c.beginPath(); c.moveTo(-9, -36); c.lineTo(9, -36); c.lineTo(0, -24); c.fill(); c.strokeStyle = '#1a1420'; c.lineWidth = 3; for (const e of [-13, 13]) { c.beginPath(); c.arc(e, -42, 5, Math.PI, 0); c.stroke(); } c.restore(); } c.strokeStyle = 'rgba(235,245,255,0.7)'; c.lineWidth = 2; for (let i = 0; i < 46; i++) { const x = (i * 67) % W, y = (i * 43) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 15); c.stroke(); } }, 0xf4e8d0), -0.24, 1.23, 0.08));
    if (this.keep.includes('w')) g.add(at(pic(0.56, 0.4, (c) => { const W = c.canvas.width, H = c.canvas.height; c.fillStyle = '#d8c49a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#8a6a44'; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = '#4a2c1e'; c.textAlign = 'center'; c.font = 'italic 700 30px Georgia, serif'; ['Left at the split rock.', 'Follow the warm.', 'Don’t stop for the gulls.', 'Home.'].forEach((l, i) => c.fillText(l, W / 2, 62 + i * 48)); }, 0x9a7048), this.keep.includes('p') ? 0.3 : 0, this.keep.includes('p') ? 0.79 : 1.24, 0.1));
    // the island, from above, with every rock put in, and three people on it: it hangs on the end of the shelf
    if (this.keep.includes('i')) g.add(at(pic(0.62, 0.5, (c) => { const W = c.canvas.width, H = c.canvas.height, blob = (x: number, y: number, r: number, k: number, col: string) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283, q = r * (1 + 0.1 * Math.sin(a * 3 + k) + 0.05 * Math.sin(a * 7 + k)); c.lineTo(x + Math.cos(a) * q * 1.35, y + Math.sin(a) * q); } c.fill(); }; c.fillStyle = '#4f9fc0'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = (i * 83) % W, y = (i * 47) % H; c.beginPath(); c.arc(x, y, 12, 3.5, 5.9); c.stroke(); } blob(W * 0.5, H * 0.52, 100, 1, '#d8efe8'); blob(W * 0.5, H * 0.52, 88, 1, '#e8cf94'); blob(W * 0.5, H * 0.5, 66, 2, '#7ab054'); for (let i = 0; i < 17; i++) { const a = i * 2.4; c.fillStyle = i % 3 ? '#8a8078' : '#a89c8c'; c.beginPath(); c.ellipse(W * 0.5 + Math.cos(a) * 118, H * 0.52 + Math.sin(a) * 86, 6 + (i % 4) * 3, 5 + (i % 3) * 2, a, 0, 7); c.fill(); } for (const [x, y] of [[0.4, 0.42], [0.6, 0.4], [0.62, 0.58]]) for (let k = 0; k < 7; k++) { c.save(); c.translate(W * x, H * y); c.rotate(k * 0.9); c.fillStyle = k % 2 ? '#3f7a3a' : '#5a9a44'; c.beginPath(); c.ellipse(15, 0, 16, 5, 0, 0, 7); c.fill(); c.restore(); } for (const [x, col] of [[0.455, '#28406a'], [0.49, '#3a4568'], [0.54, '#c8963a']] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.arc(W * x, H * 0.55, 8, 0, 7); c.fill(); c.fillStyle = '#fff4dc'; c.beginPath(); c.arc(W * x + 2, H * 0.55 - 2, 3, 0, 7); c.fill(); } }, 0xd8b070), 1.12, 1.02, 0.1));
    for (let i = 0; i < 4; i++) g.add(at(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), mat([0xc84a38, 0xe8a040, 0x5a8ac0, 0xf4e6c8][i])), -0.45 + i * 0.13, 0.635, 0.08)); this.world.add(g);
  }
  private sign(x: number, y: number, z: number, text: string, bg: string, w: number, sub = '') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = sub ? 176 : 128; const c = cv.getContext('2d')!; c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, 504, cv.height - 8, 26); c.fill(); c.strokeStyle = 'rgba(255,248,230,0.9)'; c.lineWidth = 6; c.beginPath(); c.roundRect(16, 16, 480, cv.height - 32, 18); c.stroke();
    c.fillStyle = '#fff8e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 62px Rubik, sans-serif`; c.fillText(text, 256, 68); if (sub) { c.font = '600 30px Rubik, sans-serif'; c.fillText(sub, 256, 128); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * cv.height) / 512), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8 })); m.position.set(x, y, z); this.world.add(m); return m;
  }
  /** Fennimore's stall: plank counter, striped scalloped awning, a pan of fish */
  private stall(p: THREE.Vector3) {
    const g = new THREE.Group(); g.position.copy(p); const wood = woodMat(0xe8b880), dark = woodMat(0x9a7050), lite = woodMat(0xffd09a);
    for (const x of [-1.25, 1.25]) for (const z of [0.55, -0.75]) g.add(at(mesh(new THREE.CylinderGeometry(0.05, 0.06, z > 0 ? 2.1 : 2.4, 8), dark), x, z > 0 ? 1.05 : 1.2, z));
    for (let i = 0; i < 9; i++) g.add(at(timber(0.286, 0.66 + (i % 3) * 0.012, 0.05, i % 2 ? wood : lite), -1.16 + i * 0.29, 0.34, 0.5)); g.add(at(timber(2.6, 0.64, 0.03, dark), 0, 0.33, 0.45)); g.add(at(timber(2.8, 0.08, 0.5, dark), 0, 0.7, 0.42));
    for (let i = 0; i < 10; i++) { const m = mat(i % 2 ? 0xffffff : 0x4aa8e8, { side: THREE.DoubleSide }), x = -1.35 + i * 0.3; g.add(at(mesh(new THREE.BoxGeometry(0.3, 0.03, 1.7), m), x, 2.22, 0.0, 0.2)); const v = mesh(new THREE.CircleGeometry(0.15, 12, Math.PI, Math.PI), m); g.add(at(v, x, 2.05, 0.85)); }
    g.add(at(mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.08, 18), mat(0x3a3a44, { metalness: 0.6, roughness: 0.4 })), 0.72, 0.79, 0.45)); g.add(at(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), dark), 1.05, 0.81, 0.45, 0, 0, Math.PI / 2));
    for (let i = 0; i < 3; i++) { const f = mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(0xe8a05a, { roughness: 0.4 })); f.scale.set(1.5, 0.5, 0.7); g.add(at(f, 0.64 + (i % 2) * 0.14, 0.85, 0.38 + i * 0.07, 0, i)); }
    this.world.add(g); this.sign(p.x, 2.72, p.z + 0.3, 'FENNIMORE’S', '#2f78b0', 1.9, 'fine fish restaurant');
  }
  private ramp(p: THREE.Vector3) {
    const g = new THREE.Group(); g.position.copy(p); g.rotation.y = 0.12; const plank = [woodMat(0xe8b880), woodMat(0xffd09a)], leg = woodMat(0x9a7050), y = (u: number) => 1.55 * (1 - u) ** 1.8 + 0.42 + 0.35 * Math.max(0, u - 0.75);
    for (let i = 0; i < 16; i++) { const u = i / 15, sl = (y(Math.min(1, u + 0.03)) - y(Math.max(0, u - 0.03))) / (3.6 * 0.06); g.add(at(timber(0.245, 0.07, 1.1, plank[i % 2]), -1.8 + 3.6 * u, y(u), 0, 0, 0, Math.atan(sl))); }
    for (const z of [-0.48, 0.48]) for (let i = 0; i < 5; i++) { const u = i / 4.4; g.add(at(mesh(new THREE.CylinderGeometry(0.05, 0.06, y(u), 8), leg), -1.8 + 3.6 * u, y(u) / 2, z)); }
    g.updateMatrixWorld(true); this.craftAt.copy(new THREE.Vector3(-1.15, y(0.18) + 0.24, 0)); this.world.add(g); g.scale.setScalar(0.82); g.name = 'ramp';
  }

  private actor(id: string, size: number, fish = false) {
    if (this.actors.has(id)) return; const hold = { rig: null as unknown as Rig | Folk, yaw: 0, bow: 0 }; this.actors.set(id, hold);
    // sculpted, dressed and moved by hand (nestFolk.ts); before the feathers you are still the little fish
    void (fish ? makeRig('fish', 0.85, 'length', tealTint) : makeFolk(MODEL[id] ?? 'nestA', size)).then((r) => { if (this.actors.get(id) !== hold) return; hold.rig = r; this.scene.add(r.group); }).catch((e) => console.warn(String(e)));
  }

  render(o: NestFrame) {
    const { renderer } = getGL(); showGL(true); const aspect = sizeGL(o.quality); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; this.sun.castShadow = o.quality !== 'low';
    const key = `${Math.round(o.Vw)}x${Math.round(o.Vh)}${o.keep ?? ''}`; this.keep = o.keep ?? ''; if (key !== this.layout) { this.layout = key; this.W = o.Vw; this.H = o.Vh; this.build(); this.craftKey = ''; }
    const gy = o.Vh - 150; scarfT.value = o.t;
    // the people
    const place = (id: string, sx: number, sy: number, size: number, yaw: number, fish = false) => {
      this.actor(id, size, fish); const a = this.actors.get(id)!; if (!a.rig) return; const p = this.ground(sx, sy), g = a.rig.group; g.visible = true; g.position.copy(p); const talk = o.speaker === id && o.talking;
      const want = o.speaker ? 0.12 : yaw; a.yaw += (want - a.yaw) * Math.min(1, o.dt * 5); g.rotation.y = a.yaw; a.rig.play(fish ? 'swim' : 'idle', talk ? 2.2 : 1); if (a.rig instanceof Folk) a.rig.talk += ((talk ? 1 : 0) - a.rig.talk) * Math.min(1, o.dt * 10); a.rig.update(o.dt);
      a.bow += ((talk && fish ? Math.sin(o.t * 11) * 0.06 : 0) - a.bow) * Math.min(1, o.dt * 12); g.rotation.x = a.bow; if (fish) g.position.y = 0.32 + Math.sin(o.t * 2) * 0.05; if (id === 'hero') { this.puddle.visible = fish; this.puddle.position.set(p.x, 0.02, p.z); } const h = o.hover === id && !o.speaker ? 1.06 : 1; g.scale.setScalar(g.scale.x + (h - g.scale.x) * Math.min(1, o.dt * 12));
    };
    const seen = new Set(['hero']);
    for (const s of o.spots) { seen.add(s.id); place(s.id, s.x, s.id === 'fennimore' ? s.y - 22 : s.y, s.id === 'pip' ? 1.02 : s.id === 'grey' ? 0.95 : s.id === 'fennimore' ? 1.3 : 0.98, s.id === 'bramble' ? -0.35 : s.id === 'pip' ? 0.35 : s.id === 'grey' ? 0 : -0.15); }
    for (const [id, a] of this.actors) if (!seen.has(id) && a.rig) a.rig.group.visible = false;
    const fish = o.morph < 3; if (this.heroFish !== fish) { const old = this.actors.get('hero'); if (old?.rig) this.scene.remove(old.rig.group); this.actors.delete('hero'); this.heroFish = fish; }
    place('hero', o.Vw * 0.42, gy + 40, 0.92, 0.45, fish);
    // the colony, swaying in unison (a little too long)
    if (!this.crowd.length && !this.actors.has('crowd')) { this.actors.set('crowd', { rig: null as unknown as Rig | Folk, yaw: 0, bow: 0 }); void Promise.all(['nestA', 'nestB', 'nestC', 'nestA', 'chick'].map((n) => makeFolk(n, n === 'chick' ? 0.5 : 0.78))).then((q) => { q.forEach((r) => this.scene.add(r.group)); this.crowd = q; }); }
    this.crowd.forEach((r, i) => { r.group.position.copy(this.ground(o.Vw * 0.345 + i * 36, gy - 44 - (i % 2) * 9)); r.group.rotation.set(0, 0.1, Math.sin(o.t * 2.5) * 0.06); r.update(o.dt); });
    // the craft waiting on the ramp
    const ck = `${o.tier}:${JSON.stringify(o.up)}`; if (ck !== this.craftKey) { this.craftKey = ck; this.craft?.g.parent?.remove(this.craft.g); const q = (this.craft = buildCraft(o.tier, -1, { up: o.up })).g; q.scale.setScalar(1.7); q.position.copy(this.craftAt); q.rotation.set(0.42, -0.12, -0.42); q.traverse((m) => { m.castShadow = true; }); this.world.getObjectByName('ramp')?.add(q); }
    if (this.craft) animateCraft(this.craft, o.t, o.dt);
    if (this.prop) this.prop.rotation.z = o.t * 3;
    this.buoys.forEach((b, i) => { b.position.y = SEA + seaHeight(b.position.x, b.position.z, o.t, L.wave); b.rotation.z = Math.sin(o.t * 1.2 + i) * 0.09; ((b.getObjectByName('lamp') as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(o.goals[i] ? 0xffe27a : 0x8a5a58); });
    // the camera: level and still; in a conversation it moves in and frames whoever is speaking
    const sp = o.speaker && this.actors.get(o.speaker); if (sp && sp.rig) this.focus.lerp(sp.rig.group.position, this.close < 0.05 ? 1 : Math.min(1, o.dt * 4));
    this.close += ((sp && sp.rig ? 1 : 0) - this.close) * Math.min(1, o.dt * 3.2); const k = this.close * this.close * (3 - 2 * this.close), c = this.cam;
    c.position.set(this.focus.x * k + 0.35 * k, EYE + (0.98 - EYE) * k, (this.focus.z + 3.1) * k); c.rotation.set(-0.115 * k, 0.05 * k, 0); c.aspect = aspect; c.updateProjectionMatrix();
    c.updateMatrixWorld(true); this.sky.mesh.position.copy(c.position); this.sky.u.uT.value = o.t; this.clouds.update(o.t, c.position); this.stair?.update(o.t, c.position); this.sea.update({ t: o.t, cam: c.position }, c); this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(Math.cos(o.t * 0.3), -0.06, 0.35 + Math.sin(o.t * 0.3) * 0.5).normalize());
    drawHalfShade(this.scene, c, this.sun);
  }
  dispose() { showGL(false); this.sun.shadow.map?.dispose(); this.env.dispose(); }
}

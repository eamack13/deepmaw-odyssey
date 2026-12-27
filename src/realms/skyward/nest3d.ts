// The Nest in 3D: the home island's cliff top, with Pip, Bramble, Fennimore, the colony and you.
// The camera is level with its horizon at mid-screen, and everything is placed by casting the 2D layer's screen
// positions onto the ground, so the spots, buttons and dialogue of skyward.ts need no change at any window size.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getGL, showGL, sizeGL } from '../../engine/gl';
import { instanceKit } from '../../engine/kit';
import { mulberry32 } from '../../engine/rng';
import { buildCraft, cloudTexture, scarfT, skyAndSea } from './flight3d';
import { greyTint, makeProp, makeRig, tealTint, type Rig } from './skyModels';
import grassC from '../../assets/textures/sky/grass_color.jpg?url';

const FOV = 38, EYE = 2.6, SEA = -14, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const mat = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
const at = (o: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

export interface NestFrame { Vw: number; Vh: number; t: number; dt: number; tier: number; morph: number; goals: boolean[]; spots: { id: string; x: number; y: number }[]; speaker: string | null; talking: boolean; hover: string | null; quality: 'low' | 'medium' | 'high' }
interface Actor { rig: Rig; yaw: number; bow: number }

export class NestScene3D {
  readonly scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(FOV, 1.6, 0.1, 60000);
  private world = new THREE.Group(); private layout = ''; private actors = new Map<string, Actor>(); private crowd: Rig[] = [];
  private air: ReturnType<typeof skyAndSea>; private sun: THREE.DirectionalLight; private clouds: { s: THREE.Sprite; v: number }[] = [];
  private prop: THREE.Object3D | null = null; private craft: THREE.Group | null = null; private craftKey = ''; private craftAt = new THREE.Vector3(); private buoys: THREE.Mesh[] = []; private stair: THREE.Sprite[] = [];
  private close = 0; private focus = new THREE.Vector3(0, 1, -10); private heroFish: boolean | null = null; private token = 0;
  private puddle = new THREE.Mesh(new THREE.CircleGeometry(0.75, 36), new THREE.MeshStandardMaterial({ color: 0x7fd4ec, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.82 }));
  private W = 1280; private H = 800;
  constructor() {
    const S = this.scene, dir = new THREE.Vector3(0.36, 0.2, -1).normalize();
    this.air = skyAndSea(['#5fb4f0', '#bfe4fb', '#fff0d4'], ['#6fdce0', '#1f86b4'], dir, false); this.air.sea.position.y = SEA; S.add(this.air.sky, this.air.sea);
    S.add(new THREE.HemisphereLight(0xdff2ff, 0x9ab070, 1.5));
    this.sun = new THREE.DirectionalLight(0xfff0d0, 2.6); this.sun.position.set(9, 13, 5); this.sun.target.position.set(0, 0, -11); this.sun.castShadow = true;
    const c = this.sun.shadow; c.mapSize.set(2048, 2048); c.camera.left = -15; c.camera.right = 15; c.camera.top = 12; c.camera.bottom = -12; c.camera.near = 1; c.camera.far = 50; c.normalBias = 0.03; c.bias = -0.0005; c.radius = 3; c.intensity = 0.75;
    const rim = new THREE.DirectionalLight(0xffe6b8, 1.1); rim.position.copy(dir).multiplyScalar(20); S.add(this.sun, this.sun.target, rim, this.world);
    { const q = this.puddle.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5); q.setXY(i, q.getX(i) * k, q.getY(i) * k * 0.8); } this.puddle.rotation.x = -Math.PI / 2; this.puddle.receiveShadow = true; S.add(this.puddle); }
    const R = mulberry32(7), tex = [cloudTexture(11), cloudTexture(23), cloudTexture(37)];
    for (let i = 0; i < 26; i++) { const z = -500 - R() * 5000, w = 260 + R() * 420 * (1 - z / 3500), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[i % 3], transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(w, w * 0.5, 1); s.position.set((R() - 0.5) * -z * 1.6, 30 - z * (0.02 + R() * 0.2), z); this.clouds.push({ s, v: 1.5 + R() * 3 }); S.add(s); }
    // home, far across the water: the Lighthouse
    const lh = new THREE.Group(); lh.add(at(new THREE.Mesh(new THREE.CylinderGeometry(9, 15, 110, 12), mat(0x7a7f9c)), 0, 55, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 5, 12), mat(0x4a4c66)), 0, 111, 0), at(new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c8 })), 0, 119, 0), at(new THREE.Mesh(new THREE.ConeGeometry(10, 14, 12), mat(0x4a4c66)), 0, 131, 0));
    lh.position.set(-1010, SEA, -1900); S.add(lh);
  }

  /** where a point on the screen touches the grass */
  private ground(sx: number, sy: number, y = 0): THREE.Vector3 { const f = this.H / 2 / TAN, d = ((EYE - y) * f) / Math.max(20, sy - this.H / 2); return new THREE.Vector3(((sx - this.W / 2) / f) * d, y, -d); }

  private build() {
    this.world.clear(); this.buoys = []; this.stair = []; const W = this.W, H = this.H, gy = H - 150, G = this.world, R = mulberry32(12), token = ++this.token;
    // the cliff top: an outline drawn in screen space, then the rock falling away to the sea
    const out: THREE.Vector3[] = []; const key: [number, number][] = [[-0.06, -60], [0.12, -74], [0.3, -82], [0.46, -70], [0.62, -52], [0.76, -36], [0.84, -18], [0.875, 14], [0.885, 60], [0.89, 120], [0.9, 260]];
    const curve = new THREE.CatmullRomCurve3(key.map(([x, y]) => new THREE.Vector3(x * W, gy + y, 0))); for (const p of curve.getPoints(70)) { const q = this.ground(p.x, p.y); q.x += (R() - 0.5) * 0.12; q.z += (R() - 0.5) * 0.18; out.push(q); }
    const shape = new THREE.Shape(out.map((p) => new THREE.Vector2(p.x, -p.z))); shape.lineTo(-9, 2); const top = new THREE.ShapeGeometry(shape); top.rotateX(-Math.PI / 2);
    const uv = top.getAttribute('uv') as THREE.BufferAttribute, pos = top.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2.6, pos.getZ(i) / 2.6);
    const gt = new THREE.TextureLoader().load(grassC); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
    const gm = new THREE.MeshStandardMaterial({ map: gt, color: new THREE.Color(1.55, 1.75, 1.1), roughness: 1 });
    // light and dark drifts and worn sandy patches, so the lawn is not one flat tile
    gm.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;'); sh.fragmentShader = 'varying vec3 vP; float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float q = nn(vP.xz * 0.45) * 0.65 + nn(vP.xz * 1.7) * 0.35; diffuseColor.rgb *= mix(vec3(0.78, 0.86, 0.72), vec3(1.16, 1.12, 0.95), q); float worn = smoothstep(0.68, 0.84, nn(vP.xz * 0.33 + 7.0) * 0.8 + nn(vP.xz * 3.0) * 0.28); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.47, 0.28) * (0.8 + q * 0.4), worn * 0.7);'); };
    const lawn = mesh(top, gm); lawn.castShadow = false; G.add(lawn);
    const P: number[] = [], C: number[] = [], I: number[] = [], J = 9, rock = [0xd8bd92, 0xb8956e, 0xcaa77c].map((c) => new THREE.Color(c)), n = out.length;
    for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const a = out[Math.max(0, i - 1)], b = out[Math.min(n - 1, i + 1)], nx = b.z - a.z, nz = -(b.x - a.x), l = Math.hypot(nx, nz) || 1, u = j / (J - 1), k = j ? 0.15 + u * 1.7 + (R() - 0.5) * 0.4 : 0; const s = -1; P.push(out[i].x + (nx / l) * k * s, -u * -SEA * 1.05, out[i].z + (nz / l) * k * s); const c = rock[(j + (i >> 3)) % 3].clone().multiplyScalar(0.85 + R() * 0.25); if (!j) c.setHex(0x86a850); C.push(c.r, c.g, c.b); if (j && i) { const q = j * n + i, w = q - n; I.push(w - 1, q, w, w - 1, q - 1, q); } }
    let cg: THREE.BufferGeometry = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); cg.setIndex(I); cg = cg.toNonIndexed(); cg.computeVertexNormals(); G.add(new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })));

    this.hangar(this.ground(W * 0.085, gy - 34)); this.stall(this.ground(W * 0.56, gy - 14)); this.ramp(this.ground(W * 0.785, gy + 2));
    // a sea stack out past the edge: where the grey one stands and waves
    { const p = this.ground(W * 0.93, gy - 30), pr = [[0.02, 0], [0.62, -0.02], [0.72, -0.25], [0.6, -1.1], [0.85, -2.6], [0.8, -4.5], [1.15, -7], [1.3, -10], [1.9, -14.5]].map(([x, y]) => new THREE.Vector2(x, y)); let g2: THREE.BufferGeometry = new THREE.LatheGeometry(pr, 13); const q = g2.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = y < -0.1 ? 0.86 + 0.28 * Math.abs(Math.sin(i * 12.9898 + y)) : 1; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } g2 = g2.toNonIndexed(); g2.computeVertexNormals(); const o = mesh(g2, new THREE.MeshStandardMaterial({ color: 0xc4a27a, roughness: 1, flatShading: true, side: THREE.DoubleSide })); o.position.copy(p); const cap = mesh(new THREE.CylinderGeometry(0.64, 0.7, 0.07, 14), gm); cap.position.copy(p).y -= 0.03; G.add(o, cap); }
    // buoys on the water, one for each launch site
    for (let i = 0; i < 6; i++) { const b = mesh(new THREE.CylinderGeometry(0.7, 1.3, 2.6, 12), mat(0xd8584a)); b.position.set(-14 + i * 11, SEA + 0.8, -70 - i * 9); b.castShadow = false; this.buoys.push(b); G.add(b); }
    // the stair home: a spiral of small clouds at the left edge
    const tex = cloudTexture(61), base = this.ground(W * -0.004, gy + 60); for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); const w = 1.05 - i * 0.05; s.scale.set(w, w * 0.5, 1); s.position.set(base.x + Math.sin(i * 1.25) * 0.4, 0.2 + i * 0.27, base.z + Math.cos(i * 1.25) * 0.4); this.stair.push(s); G.add(s); }

    // palms, rocks, barrels, grass and flowers, clear of the people and the paths between them
    const put = async (name: string, size: number, sx: number, sy: number, rot: number) => { const o = await makeProp(name, size); if (token !== this.token) return; o.position.copy(this.ground(sx * W, gy + sy)); o.rotation.y = rot; G.add(o); };
    void Promise.all([put('palm1', 5.2, -0.03, -62, 1), put('palm2', 4.6, 0.31, -66, 2.2), put('palm3', 5, 0.445, -58, 4), put('palm1', 4.4, 0.7, -34, 5.2), put('rock1', 1.3, 0.38, -62, 0.4), put('rock2', 0.9, 0.655, -36, 2), put('rock3', 0.7, 0.86, 26, 1), put('barrel', 0.75, 0.655, 2, 0), put('barrel', 0.75, 0.672, -8, 2), put('bucket', 0.42, 0.485, 0, 1), put('chest', 0.7, 0.7, 10, 0.7)]).catch((e) => console.warn(String(e)));
    const busy: [number, number, number][] = [[0.105, 0, 0.1], [0.2, 0, 0.03], [0.255, 4, 0.03], [0.56, -8, 0.07], [0.42, 40, 0.035], [0.78, -8, 0.09]];
    const tuft = (cnt: number, lo: number, hi: number) => { const ms: THREE.Matrix4[] = []; for (let i = 0; i < cnt; i++) { const x = R() * 0.84, y = -66 + x * 30 + R() * R() * 230; if (busy.some(([a, b, r]) => Math.abs(a - x) < r && y < b + 60 && y > b - 45 && R() < 0.85)) continue; const s = lo + R() * (hi - lo); ms.push(new THREE.Matrix4().compose(this.ground(x * W, gy + y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(s, s, s))); } return ms; };
    const kit = (name: string, ms: THREE.Matrix4[], hsl: [number, number, number] | null) => instanceKit('nature', name, 'iron', ms, { seed: 3 }).then((o) => { if (token !== this.token) return; o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { const mm = (m.material as THREE.MeshStandardMaterial).clone(); if (hsl) mm.color.setHSL(...hsl); else { const h = { h: 0, s: 0, l: 0 }; mm.color.getHSL(h); mm.color.setHSL(h.h, Math.min(0.8, h.s * 1.4), Math.min(0.55, h.l * 2 + 0.06)); } mm.side = THREE.DoubleSide; m.material = mm; m.castShadow = false; } }); G.add(o); });
    void Promise.all([kit('grass_large', tuft(150, 0.55, 0.95), [0.26, 0.55, 0.38]), kit('flower_redA', tuft(26, 0.6, 0.85), null), kit('flower_yellowA', tuft(30, 0.6, 0.85), null), kit('plant_bushDetailed', tuft(7, 0.8, 1.2), null)]).catch((e) => console.warn(String(e)));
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
    const wood = mat(0xa8743e); const bench = new THREE.Group(); bench.add(at(mesh(new THREE.BoxGeometry(1.0, 0.07, 0.45), wood), 0, 0.52, 0)); for (const x of [-0.42, 0.42]) for (const z of [-0.16, 0.16]) bench.add(at(mesh(new THREE.BoxGeometry(0.06, 0.52, 0.06), wood), x, 0.26, z)); bench.add(at(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 10), mat(0xc8783a, { metalness: 0.7, roughness: 0.35 })), -0.2, 0.63, 0, 0, 0.4, Math.PI / 2), at(mesh(new THREE.BoxGeometry(0.3, 0.02, 0.22), mat(0xfffaf0)), 0.22, 0.57, 0.03, 0, 0.3)); g.add(at(bench, 1.25, 0, 1.95, 0, 0.3));
    this.world.add(g); const sg = this.sign(p.x + 0.42, 1.72, p.z + 1.5, 'HANGAR', '#c8482c', 1.25); sg.rotation.set(-0.5, 0.25, 0);
  }
  private sign(x: number, y: number, z: number, text: string, bg: string, w: number, sub = '') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = sub ? 176 : 128; const c = cv.getContext('2d')!; c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, 504, cv.height - 8, 26); c.fill(); c.strokeStyle = 'rgba(255,248,230,0.9)'; c.lineWidth = 6; c.beginPath(); c.roundRect(16, 16, 480, cv.height - 32, 18); c.stroke();
    c.fillStyle = '#fff8e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 62px Rubik, sans-serif`; c.fillText(text, 256, 68); if (sub) { c.font = '600 30px Rubik, sans-serif'; c.fillText(sub, 256, 128); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * cv.height) / 512), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8 })); m.position.set(x, y, z); this.world.add(m); return m;
  }
  /** Fennimore's stall: plank counter, striped scalloped awning, a pan of fish */
  private stall(p: THREE.Vector3) {
    const g = new THREE.Group(); g.position.copy(p); const wood = mat(0xb07a44), dark = mat(0x7a5232);
    for (const x of [-1.25, 1.25]) for (const z of [0.55, -0.75]) g.add(at(mesh(new THREE.CylinderGeometry(0.05, 0.06, z > 0 ? 2.1 : 2.4, 8), dark), x, z > 0 ? 1.05 : 1.2, z));
    for (let i = 0; i < 9; i++) g.add(at(mesh(new THREE.BoxGeometry(0.27, 0.66, 0.05), i % 2 ? wood : mat(0xbd884f)), -1.16 + i * 0.29, 0.34, 0.5)); g.add(at(mesh(new THREE.BoxGeometry(2.8, 0.08, 0.5), dark), 0, 0.7, 0.42));
    for (let i = 0; i < 10; i++) { const m = mat(i % 2 ? 0xffffff : 0x4aa8e8, { side: THREE.DoubleSide }), x = -1.35 + i * 0.3; g.add(at(mesh(new THREE.BoxGeometry(0.3, 0.03, 1.7), m), x, 2.22, 0.0, 0.2)); const v = mesh(new THREE.CircleGeometry(0.15, 12, Math.PI, Math.PI), m); g.add(at(v, x, 2.05, 0.85)); }
    g.add(at(mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.08, 18), mat(0x3a3a44, { metalness: 0.6, roughness: 0.4 })), 0.72, 0.79, 0.45)); g.add(at(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), dark), 1.05, 0.81, 0.45, 0, 0, Math.PI / 2));
    for (let i = 0; i < 3; i++) { const f = mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(0xe8a05a, { roughness: 0.4 })); f.scale.set(1.5, 0.5, 0.7); g.add(at(f, 0.64 + (i % 2) * 0.14, 0.85, 0.38 + i * 0.07, 0, i)); }
    this.world.add(g); this.sign(p.x, 2.72, p.z + 0.3, 'FENNIMORE’S', '#2f78b0', 1.9, 'fine fish restaurant');
  }
  private ramp(p: THREE.Vector3) {
    const g = new THREE.Group(); g.position.copy(p); g.rotation.y = 0.12; const plank = [mat(0xb07a44), mat(0xc08a52)], leg = mat(0x7a5232), y = (u: number) => 1.55 * (1 - u) ** 1.8 + 0.42 + 0.35 * Math.max(0, u - 0.75);
    for (let i = 0; i < 16; i++) { const u = i / 15, sl = (y(Math.min(1, u + 0.03)) - y(Math.max(0, u - 0.03))) / (3.6 * 0.06); g.add(at(mesh(new THREE.BoxGeometry(0.235, 0.06, 1.1), plank[i % 2]), -1.8 + 3.6 * u, y(u), 0, 0, 0, Math.atan(sl))); }
    for (const z of [-0.48, 0.48]) for (let i = 0; i < 5; i++) { const u = i / 4.4; g.add(at(mesh(new THREE.CylinderGeometry(0.05, 0.06, y(u), 8), leg), -1.8 + 3.6 * u, y(u) / 2, z)); }
    g.updateMatrixWorld(true); this.craftAt.copy(new THREE.Vector3(-1.15, y(0.18) + 0.24, 0)); this.world.add(g); g.scale.setScalar(0.82); g.name = 'ramp';
  }

  /** the wardrobe, fitted to the penguin rig (1 tall; radius 0.34 at the belly, 0.30 at the neck, 0.21 at the crown; the
   *  beak juts out at 0.6 and the eyes sit at 0.76) */
  private dress(id: string): THREE.Group {
    const g = new THREE.Group(), wool = (c: number) => mat(c, { roughness: 1 });
    const scarf = (c: number, stripe: number, side: number) => { g.add(at(mesh(new THREE.TorusGeometry(0.3, 0.052, 10, 28), wool(c)), 0, 0.49, 0, Math.PI / 2 + 0.08)); const t = new THREE.Group(); t.add(at(mesh(new THREE.BoxGeometry(0.11, 0.26, 0.035), wool(c)), 0, -0.13, 0)); for (const y of [-0.1, -0.2]) t.add(at(mesh(new THREE.BoxGeometry(0.113, 0.03, 0.039), wool(stripe)), 0, y, 0)); g.add(at(t, side * 0.13, 0.47, 0.32, -0.06, 0, side * 0.1)); };
    if (id === 'pip') { scarf(0xd8483a, 0xfff0e0, 1);
      const gold = mat(0xd8a540, { metalness: 0.7, roughness: 0.3 }); for (const x of [-1, 1]) g.add(at(mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 24), gold), x * 0.088, 0.765, 0.246, -0.12, x * 0.28)); g.add(at(mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 6), gold), 0, 0.775, 0.26, 0, 0, Math.PI / 2));
      const wood = mat(0x7a4e2a); g.add(at(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8), wood), -0.5, 0.26, 0.14), at(mesh(new THREE.TorusGeometry(0.055, 0.018, 8, 14, Math.PI), wood), -0.445, 0.52, 0.14)); }
    else if (id === 'bramble') { // a crocheted shawl, pinned with a flower, and a crown of flowers
      const pr = [[0.285, 0.55], [0.335, 0.5], [0.375, 0.42], [0.41, 0.33], [0.4, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)); g.add(mesh(new THREE.LatheGeometry(pr, 28), mat(0x9a78c8, { roughness: 1, side: THREE.DoubleSide })));
      for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; g.add(at(mesh(new THREE.SphereGeometry(0.02, 6, 5), wool(0xe4d4f4)), Math.cos(a) * 0.412, 0.315, Math.sin(a) * 0.412)); }
      const cs = [0xff9ac0, 0xffe27a, 0xffffff, 0xff7a9a, 0xbfe0ff]; const flower = (x: number, y: number, z: number, k: number, q: number) => { const f = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i * 1.2566, m = mesh(new THREE.SphereGeometry(0.026, 8, 6), mat(cs[k % 5])); m.scale.set(1, 1, 0.45); f.add(at(m, Math.cos(a) * 0.032, Math.sin(a) * 0.032, 0)); } f.add(at(mesh(new THREE.SphereGeometry(0.02, 8, 6), mat(0xffc23a)), 0, 0, 0.012)); f.scale.setScalar(q); f.position.set(x, y, z); f.lookAt(x * 3, y + 0.25, z * 3); g.add(f); };
      g.add(at(mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 26), mat(0x5a9a4a)), 0, 0.905, 0, Math.PI / 2)); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; flower(Math.cos(a) * 0.222, 0.915, Math.sin(a) * 0.222, i, 1.25); } flower(0.06, 0.47, 0.37, 0, 1.4); }
    else if (id === 'fennimore') { const w = mat(0xffffff); g.add(at(mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.13, 22), w), 0, 0.96, 0)); for (let i = 0; i < 7; i++) { const a = i * 0.8976; g.add(at(mesh(new THREE.SphereGeometry(0.12, 14, 10), w), Math.cos(a) * 0.125, 1.09, Math.sin(a) * 0.125)); } g.add(at(mesh(new THREE.SphereGeometry(0.16, 14, 10), w), 0, 1.14, 0), at(mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 28), wool(0x4aa8e8)), 0, 0.49, 0, Math.PI / 2 + 0.08)); }
    else if (id === 'hero') scarf(0x2fa89a, 0xbff0e4, -1);
    return g;
  }
  private actor(id: string, size: number, fish = false) {
    if (this.actors.has(id)) return; const hold = { rig: null as unknown as Rig, yaw: 0, bow: 0 }; this.actors.set(id, hold);
    // clothes hang on the body bone (the rig is 1.0735 tall), so they sway with it
    void (fish ? makeRig('fish', 0.85, 'length', tealTint) : makeRig('penguin', size, 'height', id === 'grey' ? greyTint : undefined)).then((r) => { if (this.actors.get(id) !== hold) return; if (!fish) { const w = this.dress(id); w.scale.setScalar(1.0735); (r.body.getObjectByName('body') ?? r.group).add(w); } hold.rig = r; this.scene.add(r.group); }).catch((e) => console.warn(String(e)));
  }

  render(o: NestFrame) {
    const { renderer } = getGL(); showGL(true); const aspect = sizeGL(o.quality); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; this.sun.castShadow = o.quality !== 'low';
    const key = `${Math.round(o.Vw)}x${Math.round(o.Vh)}`; if (key !== this.layout) { this.layout = key; this.W = o.Vw; this.H = o.Vh; this.build(); this.craftKey = ''; }
    const gy = o.Vh - 150; scarfT.value = o.t;
    // the people
    const place = (id: string, sx: number, sy: number, size: number, yaw: number, fish = false) => {
      this.actor(id, size, fish); const a = this.actors.get(id)!; if (!a.rig) return; const p = this.ground(sx, sy), g = a.rig.group; g.visible = true; g.position.copy(p); const talk = o.speaker === id && o.talking;
      const want = o.speaker ? 0.12 : yaw; a.yaw += (want - a.yaw) * Math.min(1, o.dt * 5); g.rotation.y = a.yaw; a.rig.play(fish ? 'swim' : 'idle', talk ? 2.2 : 1); a.rig.update(o.dt);
      a.bow += ((talk ? Math.sin(o.t * 11) * 0.06 : 0) - a.bow) * Math.min(1, o.dt * 12); g.rotation.x = a.bow; if (fish) g.position.y = 0.32 + Math.sin(o.t * 2) * 0.05; if (id === 'hero') { this.puddle.visible = fish; this.puddle.position.set(p.x, 0.02, p.z); } const h = o.hover === id && !o.speaker ? 1.06 : 1; g.scale.setScalar(g.scale.x + (h - g.scale.x) * Math.min(1, o.dt * 12));
    };
    const seen = new Set(['hero']);
    for (const s of o.spots) { seen.add(s.id); place(s.id, s.x, s.id === 'fennimore' ? s.y - 22 : s.y, s.id === 'pip' ? 1.02 : s.id === 'grey' ? 0.95 : s.id === 'fennimore' ? 1.3 : 0.98, s.id === 'bramble' ? -0.35 : s.id === 'pip' ? 0.35 : s.id === 'grey' ? 0 : -0.15); }
    for (const [id, a] of this.actors) if (!seen.has(id) && a.rig) a.rig.group.visible = false;
    const fish = o.morph < 3; if (this.heroFish !== fish) { const old = this.actors.get('hero'); if (old?.rig) this.scene.remove(old.rig.group); this.actors.delete('hero'); this.heroFish = fish; }
    place('hero', o.Vw * 0.42, gy + 40, 0.92, 0.45, fish);
    // the colony, swaying in unison (a little too long)
    if (!this.crowd.length && !this.actors.has('crowd')) { this.actors.set('crowd', { rig: null as unknown as Rig, yaw: 0, bow: 0 }); void Promise.all([0, 1, 2, 3, 4].map(() => makeRig('penguin', 0.8))).then((q) => { q.forEach((r) => this.scene.add(r.group)); this.crowd = q; }); }
    this.crowd.forEach((r, i) => { r.group.position.copy(this.ground(o.Vw * 0.345 + i * 36, gy - 44 - (i % 2) * 9)); r.group.rotation.set(0, 0.1, Math.sin(o.t * 2.5) * 0.09); r.play('idle'); });
    // the craft waiting on the ramp
    const ck = `${o.tier}`; if (ck !== this.craftKey) { this.craftKey = ck; if (this.craft) this.craft.parent?.remove(this.craft); this.craft = buildCraft(o.tier, -1).g; this.craft.scale.setScalar(1.5); this.craft.position.copy(this.craftAt); this.craft.rotation.set(0.25, 0, -0.5); this.craft.traverse((q) => { q.castShadow = true; }); this.world.getObjectByName('ramp')?.add(this.craft); }
    if (this.prop) this.prop.rotation.z = o.t * 3;
    this.buoys.forEach((b, i) => { b.position.y = SEA + 0.8 + Math.sin(o.t * 1.5 + i) * 0.25; b.rotation.z = Math.sin(o.t + i) * 0.1; (b.material as THREE.MeshStandardMaterial).color.setHex(o.goals[i] ? 0xffb02a : 0xd8584a); (b.material as THREE.MeshStandardMaterial).emissive.setHex(o.goals[i] ? 0x9a5a00 : 0); });
    this.stair.forEach((s, i) => { s.position.x += Math.sin(o.t * 0.6 + i) * 0.0004; });
    for (const c of this.clouds) { c.s.position.x += c.v * o.dt; if (c.s.position.x > -c.s.position.z) c.s.position.x -= -c.s.position.z * 2; }
    // the camera: level and still; in a conversation it moves in and frames whoever is speaking
    const sp = o.speaker && this.actors.get(o.speaker); if (sp && sp.rig) this.focus.lerp(sp.rig.group.position, this.close < 0.05 ? 1 : Math.min(1, o.dt * 4));
    this.close += ((sp && sp.rig ? 1 : 0) - this.close) * Math.min(1, o.dt * 3.2); const k = this.close * this.close * (3 - 2 * this.close), c = this.cam;
    c.position.set(this.focus.x * k + 0.35 * k, EYE + (0.98 - EYE) * k, (this.focus.z + 3.1) * k); c.rotation.set(-0.115 * k, 0.05 * k, 0); c.aspect = aspect; c.updateProjectionMatrix();
    this.air.sky.position.copy(c.position); this.air.seaU.t.value = o.t; (this.air.seaU.camPos.value as THREE.Vector3).copy(c.position);
    renderer.render(this.scene, c);
  }
  dispose() { showGL(false); this.sun.shadow.map?.dispose(); }
}

// The Nest Defense in 3D: a real beach with CC0 models (skyModels.ts), lit and shadowed.
// The camera is orthographic and tilted, and world depth is stretched by 1/sin(tilt), so the ground lands exactly on
// the 2D layer's layout coordinates: screen = (ox + x·k, oy + y·k). Clicks, menus, range rings and text need no change.
import * as THREE from 'three';
import { getGL, showGL, sizeGL } from '../../engine/gl';
import { instanceKit } from '../../engine/kit';
import { mulberry32 } from '../../engine/rng';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Defense, Enemy, Tower } from './defenseSim';
import { distToPath, type EnemyId } from './defenseData';
import { buildCraft, scarfT } from './flight3d';
import { Rig, makeRig, makeProp, greyTint, tealTint } from './skyModels';
import sandC from '../../assets/textures/sky/sand_color.jpg?url';
import sandN from '../../assets/textures/sky/sand_normal.jpg?url';
import grassC from '../../assets/textures/sky/grass_color.jpg?url';

const TILT = THREE.MathUtils.degToRad(52), SIN = Math.sin(TILT);
/** the ground runs past the board on every side, so there is never an edge on screen */
const X0 = -700, X1 = 1700, Y0 = -500, Y1 = 1140;
const SHORE = 62; // layout x of the waterline
const Z = (y: number) => y / SIN;
const noise = (x: number, y: number) => Math.sin(x * 0.021 + y * 0.013) * 0.5 + Math.sin(x * 0.047 - y * 0.039 + 1.7) * 0.3 + Math.sin(y * 0.083 + 0.6) * 0.2;
const shoreAt = (y: number) => SHORE + noise(0, y) * 16;
/** ground height: flat where the game happens, sloping down under the sea */
const groundY = (x: number, y: number) => { const d = shoreAt(y) - x; return d > 0 ? -Math.min(60, d * 0.42) : 0; };

const loader = new THREE.TextureLoader();
const tex = (url: string, srgb: boolean) => { const t = loader.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
/** sway in the wind or the current: vertices move more the higher they are (or the further back, for a swimmer) */
const uTime = { value: 0 };
function swaying(m: THREE.MeshStandardMaterial, code: string) {
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = uTime; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 org = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;\n' + code); };
  m.customProgramCacheKey = () => code; return m;
}
const mat = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const shade = (g: THREE.Object3D) => { g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; };

/** branching coral: tapered limbs, pale at the tips */
function coralGeo(seed: number, depth: number, base: THREE.Color, tip: THREE.Color) {
  const R = mulberry32(seed), parts: THREE.BufferGeometry[] = [];
  const limb = (p: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, d: number) => {
    const g = new THREE.CylinderGeometry(r * 0.72, r, len, 7, 1), end = p.clone().addScaledVector(dir, len);
    g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); g.translate(p.x, p.y, p.z);
    const cap = new THREE.SphereGeometry(r * 0.74, 7, 5); cap.translate(end.x, end.y, end.z);
    const c = base.clone().lerp(tip, 1 - d / depth);
    for (const q of [g, cap]) { const n = q.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(q); }
    if (d <= 1) return;
    const n = d === depth ? 4 : 2 + (R() < 0.4 ? 1 : 0), a0 = R() * 6.28;
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.28 + R() * 0.5; limb(end, dir.clone().multiplyScalar(1.1).add(new THREE.Vector3(Math.cos(a) * 0.75, 0.25, Math.sin(a) * 0.75)).normalize(), len * (0.68 + R() * 0.14), r * 0.7, d - 1); }
  };
  limb(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 15, 5.2, depth);
  return mergeGeometries(parts, false)!;
}
/** a jellyfish: a domed bell with a frilled rim and trailing arms */
const bellMat = (c: number) => mat(c, { roughness: 0.25, transparent: true, opacity: 0.8, emissive: c, emissiveIntensity: 0.28, side: THREE.DoubleSide });
function jelly(r: number, c: number) {
  const g = new THREE.Group(), prof = [[0, 0.9], [0.35, 0.86], [0.68, 0.66], [0.9, 0.34], [1, 0.05], [0.88, -0.06], [0.7, 0.06]].map(([x, y]) => new THREE.Vector2(x * r, y * r));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 22), bellMat(c)));
  const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 12, 8), mat(0xffffff, { emissive: c, emissiveIntensity: 0.6, transparent: true, opacity: 0.55 })); core.position.y = r * 0.3; g.add(core);
  const arms: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, L = r * (1.3 + (i % 3) * 0.35), q = new THREE.CylinderGeometry(r * 0.05, r * 0.02, L, 5, 6); q.translate(Math.cos(a) * r * 0.62, -L / 2, Math.sin(a) * r * 0.62); arms.push(q); }
  g.add(new THREE.Mesh(mergeGeometries(arms, false)!, swaying(bellMat(c), `transformed.x += sin(uT * 3.0 + position.y * 0.22 + org.x) * position.y * 0.12; transformed.z += cos(uT * 2.6 + position.y * 0.2) * position.y * 0.08;`)));
  return g;
}
function kelpGeo(n: number, h: number, spread: number) {
  const parts: THREE.BufferGeometry[] = [], R = mulberry32(n * 7 + 1);
  for (let i = 0; i < n; i++) {
    const H = h * (0.7 + R() * 0.45), g = new THREE.PlaneGeometry(7, H, 1, 7), p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let v = 0; v < p.count; v++) { const u = (p.getY(v) + H / 2) / H; p.setX(v, p.getX(v) * (0.55 + Math.sin(u * 9) * 0.18) * (1.15 - u * 0.8)); }
    g.translate(0, H / 2, 0); g.rotateY(R() * 6.28); const a = R() * 6.28, d = Math.sqrt(R()) * spread; g.translate(Math.cos(a) * d, 0, Math.sin(a) * d); parts.push(g);
  }
  const g = mergeGeometries(parts, false)!; g.computeVertexNormals(); return g;
}

interface Body { obj: THREE.Object3D; rig?: Rig; yaw: number; seen: number; pop: number; sideways?: boolean }

export class DefenseScene3D {
  readonly scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  private sun: THREE.DirectionalLight;
  private bodies = new Map<number, Body>(); private towers = new Map<number, { key: string; obj: THREE.Group; kick: number; cd: number }>();
  private pads: THREE.Mesh[] = []; private eggs: THREE.Mesh[] = []; private crowd: Rig[] = []; private hero: Rig | null = null; private heroYaw = 0; private frame = 0;
  private geoCache = new Map<string, THREE.BufferGeometry>();
  private padMat = mat(0xcfc6b4, { roughness: 0.9 }); private padHot = mat(0xfff0c0, { emissive: 0xffd070, emissiveIntensity: 0.35 });
  ready: Promise<unknown>;

  constructor(private g: Defense, morph: number) {
    const S = this.scene, m = g.map, grey = m.i === 3;
    S.add(new THREE.HemisphereLight(grey ? 0xd8e0f0 : 0xdff2ff, grey ? 0x9a96a8 : 0xd8b888, grey ? 1.5 : 1.55));
    this.sun = new THREE.DirectionalLight(grey ? 0xe8ecff : 0xfff0d0, grey ? 1.9 : 2.7);
    this.sun.position.set(500 + 620, 760, Z(320) - 420); this.sun.target.position.set(500, 0, Z(320)); this.sun.castShadow = true;
    const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); sc.camera.left = -680; sc.camera.right = 680; sc.camera.top = 620; sc.camera.bottom = -620; sc.camera.near = 50; sc.camera.far = 2400; sc.bias = -0.0008; sc.normalBias = 1.2; sc.radius = 3; sc.intensity = 0.72;
    S.add(this.sun, this.sun.target);
    this.buildGround(); this.buildSea();
    // build stones: a worn slab in a ring of pebbles
    const padG = new THREE.CylinderGeometry(25, 28, 7, 18), pebbles: THREE.Matrix4[] = [], R = mulberry32(40 + m.i);
    m.spots.forEach(([x, y], i) => {
      const p = new THREE.Mesh(padG, this.padMat); p.position.set(x, 2, Z(y)); p.receiveShadow = p.castShadow = true; S.add(p); this.pads[i] = p;
      for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28 + R() * 0.4, s = 3.2 + R() * 3; pebbles.push(new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * 32, s * 0.3, Z(y) + Math.sin(a) * 32), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 6, 0)), new THREE.Vector3(s, s * 0.7, s))); }
    });
    const pb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0xb8b0a4, { roughness: 0.95 }), pebbles.length); pebbles.forEach((q, i) => pb.setMatrixAt(i, q)); pb.castShadow = pb.receiveShadow = true; S.add(pb);
    this.buildNest();
    this.ready = Promise.all([this.dress(), this.people(morph)]).catch((e) => console.warn(String(e)));
  }

  /** sand, trampled path and grass, blended by a painted mask over tiled CC0 textures (ambientCG) */
  private buildGround() {
    const m = this.g.map, W = X1 - X0, H = Y1 - Y0, sc = 1024 / W, cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(H * sc);
    const c = cv.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.scale(sc, sc); c.translate(-X0, -Y0); c.lineCap = c.lineJoin = 'round';
    // red: the path (soft-edged). green: grass by the nest and in patches behind the beach
    c.globalCompositeOperation = 'lighter';
    c.filter = 'blur(3px)'; c.strokeStyle = '#f00'; c.lineWidth = 50; for (const p of m.paths) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(X1, p[p.length - 1][1]); c.stroke(); } c.filter = 'none';
    const R = mulberry32(900 + m.i), blob = (x: number, y: number, r: number, a: number) => { const q = c.createRadialGradient(x, y, r * 0.25, x, y, r); q.addColorStop(0, `rgba(0,255,0,${a})`); q.addColorStop(1, 'rgba(0,255,0,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); };
    blob(m.nest[0] + 40, m.nest[1], 230, 1); blob(1250, m.nest[1], 420, 1); blob(1500, 320, 700, 1);
    for (let i = 0; i < 26; i++) { const top = R() < 0.5; blob(260 + R() * 1100, top ? -20 - R() * 260 : 660 + R() * 260, 90 + R() * 130, 0.95); }
    for (let i = 0; i < 7; i++) blob(320 + R() * 640, R() * 640, 40 + R() * 45, 0.6);
    const mask = new THREE.CanvasTexture(cv); mask.flipY = false;
    const geo = new THREE.PlaneGeometry(W, Z(Y1) - Z(Y0), 120, 80); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Z(Y0) + Z(Y1)) / 2);
    const p = geo.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i) * SIN)); geo.computeVertexNormals();
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 260, p.getZ(i) / 260);
    const base = new THREE.Color(m.ground).multiply(new THREE.Color(1, 0.9, 0.74));
    const gm = new THREE.MeshStandardMaterial({ map: tex(sandC, true), normalMap: tex(sandN, false), normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.95 });
    gm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uMask: { value: mask }, uGrass: { value: tex(grassC, true) }, uSand: { value: base }, uBox: { value: new THREE.Vector4(X0, Z(Y0), W, Z(Y1) - Z(Y0)) } });
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position;');
      sh.fragmentShader = 'varying vec3 vW; uniform sampler2D uMask, uGrass; uniform vec3 uSand; uniform vec4 uBox;\nfloat hN(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float vN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hN(i), hN(i+vec2(1,0)), f.x), mix(hN(i+vec2(0,1)), hN(i+vec2(1,1)), f.x), f.y); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 mu = (vW.xz - uBox.xy) / uBox.zw; vec4 mk = texture2D(uMask, mu);
        vec3 sand = texture2D(map, vMapUv).rgb; float lum = dot(sand, vec3(0.33)); float big = vN(vW.xz * 0.009) * 0.6 + vN(vW.xz * 0.031) * 0.4;
        vec3 col = uSand * (0.72 + lum * 0.75) * mix(0.88, 1.08, big);
        float edge = vN(vW.xz * 0.12) * 0.35 + vN(vW.xz * 0.4) * 0.15;
        float path = smoothstep(0.25, 0.6, mk.r + edge - 0.22); col = mix(col, uSand * vec3(0.74, 0.62, 0.48) * (0.75 + lum * 0.7), path * 0.85);
        float gr = smoothstep(0.35, 0.62, mk.g + edge - 0.2) * (1.0 - path); vec3 gc = texture2D(uGrass, vMapUv * 1.3).rgb * vec3(1.5, 1.75, 1.05) + vec3(0.03, 0.07, 0.0); col = mix(col, gc * mix(0.85, 1.15, big), gr);
        float wet = smoothstep(-1.0, 2.0, -(vW.y) + (${SHORE.toFixed(1)} + 34.0 - vW.x) * 0.05); col *= mix(1.0, 0.68, wet);
        diffuseColor.rgb = col;`);
    };
    const mesh = new THREE.Mesh(geo, gm); mesh.receiveShadow = true; this.scene.add(mesh);
  }

  /** the sea: clear in the shallows, bluer with depth, foam breathing up the sand */
  private buildSea() {
    const geo = new THREE.PlaneGeometry(SHORE + 60 - X0, Z(Y1) - Z(Y0), 1, 1); geo.rotateX(-Math.PI / 2); geo.translate((X0 + SHORE + 60) / 2, 0, (Z(Y0) + Z(Y1)) / 2);
    const c = new THREE.Color(this.g.map.water);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uTime, shallow: { value: c }, deep: { value: c.clone().multiply(new THREE.Color(0.25, 0.5, 0.75)) } },
      vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.6, 0.0), 1.0); }',
      fragmentShader: `uniform float t; uniform vec3 shallow, deep; varying vec3 w;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float y = w.z * ${SIN.toFixed(4)};
          float sh = ${SHORE.toFixed(1)} + (sin(y * 0.013) * 0.5 + sin(1.7 - y * 0.039) * 0.3 + sin(y * 0.083 + 0.6) * 0.2) * 16.0;
          float d = sh - w.x + sin(t * 0.7) * 7.0 + (n(vec2(w.z * 0.05, t * 0.25)) - 0.5) * 14.0; if (d < 0.0) discard;
          vec3 c = mix(shallow, deep, smoothstep(20.0, 340.0, d));
          float r = n(w.xz * 0.045 + vec2(t * 0.35, t * 0.12)) + n(w.xz * 0.11 - vec2(t * 0.28, t * 0.2)); c += pow(smoothstep(0.75, 1.5, r), 3.0) * 0.35 * vec3(1.0, 1.0, 0.92);
          float f = 1.0 - smoothstep(2.0, 9.0 + n(w.xz * 0.12) * 8.0, d); float band = smoothstep(0.62, 0.95, sin(d * 0.11 - t * 1.1 + n(w.xz * 0.03) * 5.0)) * (1.0 - smoothstep(30.0, 150.0, d)) * step(0.45, n(w.xz * 0.09 + t * 0.1));
          float foam = clamp(f + band * 0.55, 0.0, 1.0); c = mix(c, vec3(1.0), foam * 0.9);
          gl_FragColor = vec4(c, max(foam * 0.9, mix(0.42, 0.96, smoothstep(0.0, 110.0, d))));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = 2; this.scene.add(mesh);
  }

  private buildNest() {
    const [nx, ny] = this.g.map.nest, N = new THREE.Group(); N.position.set(nx, 0, Z(ny)); const straw = [0xb88a48, 0xd0a45c, 0x9a7038], R = mulberry32(3);
    const parts: THREE.BufferGeometry[][] = [[], [], []];
    for (let i = 0; i < 120; i++) { const a = R() * 6.28, L = 16 + R() * 16, g = new THREE.CylinderGeometry(0.8, 0.8, L, 4); g.rotateZ(Math.PI / 2); g.rotateY(-a + Math.PI / 2 + (R() - 0.5) * 0.7); g.rotateX((R() - 0.5) * 0.4); const r = 34 + (R() - 0.5) * 9; g.translate(Math.cos(a) * r, 2 + R() * 11, Math.sin(a) * r); parts[i % 3].push(g); }
    parts.forEach((p, i) => N.add(new THREE.Mesh(mergeGeometries(p, false)!, mat(straw[i], { roughness: 1 }))));
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(33, 36, 6, 20), mat(0x8a6434, { roughness: 1 })); bowl.position.y = 2; N.add(bowl);
    const eg = new THREE.SphereGeometry(6.4, 14, 10); eg.scale(1, 1.3, 1);
    for (let i = 0; i < 10; i++) { const a = i < 7 ? (i / 7) * 6.28 : (i / 3) * 6.28, r = i < 7 ? 20 : 7, e = new THREE.Mesh(eg, mat([0xfff8ec, 0xf2fbff, 0xfff0e2][i % 3], { roughness: 0.35 })); e.position.set(Math.cos(a) * r, 11 + (i < 7 ? 0 : 3), Math.sin(a) * r); e.rotation.set(R() * 0.5 - 0.25, 0, R() * 0.5 - 0.25); N.add(e); this.eggs.push(e); }
    this.scene.add(shade(N));
  }

  /** palms, rocks, a dock, driftwood and grass: always clear of the path, the stones and the nest */
  private async dress() {
    const m = this.g.map, R = mulberry32(77 + m.i * 13), S = this.scene;
    const taken: [number, number, number][] = [];
    const clear = (x: number, y: number, r: number) => taken.every(([a, b, q]) => Math.hypot(a - x, b - y) > q + r + 4) && m.paths.every((p) => distToPath(p, x, y) > 32 + r) && m.spots.every(([a, b]) => Math.hypot(a - x, b - y) > 40 + r) && Math.hypot(m.nest[0] - x, m.nest[1] - y) > 70 + r;
    const spot = (r: number, inside: boolean, tries = 60): [number, number] | null => { for (let i = 0; i < tries; i++) { const x = inside ? 150 + R() * 820 : 170 + R() * 950, y = inside ? 20 + R() * 600 : R() < 0.55 ? -60 + R() * 70 : 668 + R() * 60; if (clear(x, y, r)) { if (r >= 6) taken.push([x, y, r]); return [x, y]; } } return null; };
    const put = async (name: string, size: number, x: number, y: number, rot: number, dy = 0) => { const o = await makeProp(name, size); o.position.set(x, groundY(x, y) + dy, Z(y)); o.rotation.y = rot; S.add(o); };
    const jobs: Promise<unknown>[] = [];
    for (let i = 0; i < 11; i++) { const p = spot(6, false); if (p) jobs.push(put(['palm1', 'palm2', 'palm3'][i % 3], 120 + R() * 45, p[0], p[1], R() * 6.28)); }
    for (let i = 0; i < 9; i++) { const p = spot(16, true); if (p) jobs.push(put(['rock1', 'rock2', 'rock3', 'rock5'][i % 4], 18 + R() * 22, p[0], p[1], R() * 6.28, -2)); }
    for (const [x, y] of [[-20, 330], [10, 640], [-60, 20]]) if (clear(x, y, 30)) jobs.push(put(R() < 0.5 ? 'cliff1' : 'cliff2', 80, x, y, R() * 6.28, -6));
    for (const [n, s] of [['barrel', 24], ['chest', 28], ['bucket', 18], ['anchor', 34]] as [string, number][]) { const p = spot(14, true); if (p) jobs.push(put(n, s, p[0], p[1], R() * 6.28)); }
    const sc = (n: number, r: number, lo: number, hi: number, inside: boolean) => { const out: THREE.Matrix4[] = []; for (let i = 0; i < n; i++) { const p = spot(r, inside, 12); if (!p) continue; const s = lo + R() * (hi - lo); out.push(new THREE.Matrix4().compose(new THREE.Vector3(p[0], 0, Z(p[1])), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(s, s, s))); } return out; };
    const near = (n: number, lo: number, hi: number) => { const out: THREE.Matrix4[] = []; for (let i = 0; i < n; i++) { const a = R() * 6.28, d = 62 + R() * 120, x = m.nest[0] + 40 + Math.cos(a) * d, y = m.nest[1] + Math.sin(a) * d * 0.9; if (m.paths.some((p) => distToPath(p, x, y) < 34) || m.spots.some(([p, q]) => Math.hypot(p - x, q - y) < 40)) continue; const s = lo + R() * (hi - lo); out.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, Z(y)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(s, s, s))); } return out; };
    const inst = (name: string, ms: THREE.Matrix4[], seed: number) => jobs.push(instanceKit('nature', name, 'iron', ms, { seed }).then((o) => { // the kit's battlefield greens, brightened for a sunny beach
      o.traverse((q) => { const im = q as THREE.Mesh; if (im.isMesh) { const mm = (im.material as THREE.MeshStandardMaterial).clone(); if (!name.startsWith('log')) { const h = { h: 0, s: 0, l: 0 }; mm.color.getHSL(h); mm.color.setHSL(h.h, Math.min(0.75, h.s * 1.35), Math.min(0.5, h.l * 2.1 + 0.05)); } mm.side = THREE.DoubleSide; im.material = mm; } });
      S.add(o);
    }));
    inst('grass_large', [...near(60, 40, 62), ...sc(34, 4, 34, 58, false), ...sc(12, 6, 30, 44, true)], 1);
    inst('grass_leafs', [...near(24, 40, 60), ...sc(10, 6, 34, 48, true)], 2);
    inst('plant_bushDetailed', [...near(8, 46, 66), ...sc(12, 10, 60, 95, false)], 3);
    inst('flower_redA', near(18, 34, 46), 4); inst('flower_yellowA', near(18, 34, 46), 5);
    inst('log', sc(4, 22, 34, 46, true), 6);
    await Promise.all(jobs);
  }
  private async people(morph: number) {
    this.hero = morph < 3 ? await makeRig('fish', 40, 'length', tealTint) : await makeRig('penguin', 44);
    this.scene.add(this.hero.group);
    const [nx, ny] = this.g.map.nest;
    for (let i = 0; i < 6; i++) { const r = await makeRig('penguin', 26 + (i % 3) * 4); const a = 0.5 + (i / 6) * Math.PI * 1.15 - 1.4; r.group.position.set(nx + 28 + Math.cos(a) * 56, 0, Z(ny + Math.sin(a) * 50)); r.group.rotation.y = -Math.PI / 2 + (i - 3) * 0.2; this.scene.add(r.group); this.crowd.push(r); }
  }

  private geo(k: string, f: () => THREE.BufferGeometry) { let g = this.geoCache.get(k); if (!g) { g = f(); this.geoCache.set(k, g); } return g; }

  private makeTower(t: Tower): THREE.Group {
    const g = new THREE.Group(), tier = t.branch >= 0 ? 2 : t.lvl, top = new THREE.Group(); top.name = 'top'; g.add(top); const add = (o: THREE.Object3D, y = 0) => { o.position.y = y; top.add(o); return o; };
    switch (t.type) {
      case 'coral': { const [b, tip] = t.branch === 0 ? [0xd83a28, 0xffc060] : t.branch === 1 ? [0xe87aa8, 0xffe8f0] : [0xf0587e, 0xffc8d4];
        const m = new THREE.Mesh(this.geo(`c${t.branch}:${tier}`, () => coralGeo(11 + t.branch, 3 + (tier > 0 ? 1 : 0), new THREE.Color(b), new THREE.Color(tip))), mat(0xffffff, { vertexColors: true, roughness: 0.6, emissive: t.branch === 0 ? 0xff5020 : 0x000000, emissiveIntensity: 0.25 })); m.scale.setScalar(1 + tier * 0.12); add(m); break; }
      case 'cannon': { void makeProp('cannon', 46 + tier * 6).then((o) => { o.rotation.y = Math.PI / 2; if (t.branch === 0) o.traverse((q) => { const mm = q as THREE.Mesh; if (mm.isMesh) { mm.material = (mm.material as THREE.MeshStandardMaterial).clone(); (mm.material as THREE.MeshStandardMaterial).color.setHex(0x5a5470); } }); shade(o); top.add(o); if (t.branch === 1) { o.scale.setScalar(0.72); o.position.x = -9; const o2 = o.clone(true); o2.position.x = 9; top.add(o2); } });
        const shell = new THREE.Mesh(new THREE.SphereGeometry(5 + tier, 14, 10), mat(t.branch === 0 ? 0x2a2838 : 0xfff6ee, { roughness: 0.12, metalness: 0.15 })); shell.position.set(17, 6, -10); top.add(shell); break; }
      case 'jelly': { const post = new THREE.Mesh(new THREE.CylinderGeometry(3, 4.5, 34, 8), mat(0x8a7258)); post.position.y = 17; g.add(post); const j = jelly(15 + tier * 2.5, t.branch === 1 ? 0x7ad8ff : t.branch === 0 ? 0xff8ae0 : 0xb090ff); j.name = 'bob'; add(j, 46); break; }
      case 'kelp': { const col = t.branch === 0 ? 0x2f7a3a : 0x55a84a; const k = new THREE.Mesh(this.geo('k' + tier, () => kelpGeo(9 + tier * 5, 44 + tier * 8, 17)), swaying(mat(col, { side: THREE.DoubleSide }), `float hh = position.y * position.y * 0.004; transformed.x += sin(uT * 1.8 + position.y * 0.07 + org.x) * hh; transformed.z += cos(uT * 1.5 + position.x * 0.2) * hh * 0.6;`)); add(k); break; }
      case 'beam': { const H = 52 + tier * 8, tw = new THREE.Mesh(new THREE.CylinderGeometry(8, 13, H, 18), mat(0xfff6ea)); tw.position.y = H / 2; g.add(tw);
        for (const f of [0.22, 0.62]) { const r = 13 - 5 * f + 0.5, b = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.7, r, H * 0.16, 18), mat(0xe05546)); b.position.y = H * f + H * 0.08; g.add(b); }
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(12, 11, 3, 18), mat(0x4a4058)); deck.position.y = H + 1; g.add(deck);
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 10, 12), mat(0xfff3b0, { emissive: 0xffe070, emissiveIntensity: 2 })); lamp.position.y = H + 7; g.add(lamp);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(10, 9, 16), mat(0xe05546)); roof.position.y = H + 16; g.add(roof); break; }
    }
    // gold studs on the slab show the level, on every tower
    for (let i = 0; i < tier; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), mat(0xffc840, { emissive: 0xc88010, emissiveIntensity: 0.4 })); s.position.set((i - (tier - 1) / 2) * 7, 2, 16); g.add(s); }
    return shade(g) as THREE.Group;
  }

  private makeEnemy(e: Enemy): Body {
    const r = e.def.r, obj = new THREE.Group(), b: Body = { obj, yaw: Math.PI / 2, seen: 0, pop: 0 }; this.scene.add(obj);
    const rig = (name: string, size: number, by: 'height' | 'length', tint?: Parameters<typeof makeRig>[3]) => { void makeRig(name, size, by, tint).then((q) => { b.rig = q; q.play('walk', 1.3); obj.add(q.group); }); };
    const id: EnemyId = e.def.id;
    if (id === 'crab') { rig('crab', r * 3.6, 'length'); b.sideways = true; }
    else if (id === 'puffer') rig('puffer', r * 2.6, 'length');
    else if (id === 'gulper') rig('angler', r * 3.4, 'length');
    else if (id === 'grey') rig('penguin', r * 3.2, 'height', greyTint);
    else if (id === 'jelly') { const j = jelly(r * 1.05, 0xff9ac8); j.name = 'bob'; j.position.y = r * 2.4; obj.add(shade(j)); }
    else if (id === 'urchin') {
      const spikes = this.geo('urchin', () => { const ps: THREE.BufferGeometry[] = [], n = 70; for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 1.7, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), g = new THREE.ConeGeometry(0.07, 0.95, 5); g.translate(0, 1.15, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); ps.push(g); } return mergeGeometries(ps, false)!; });
      const u = new THREE.Group(); u.name = 'roll'; u.add(new THREE.Mesh(this.geo('ub', () => new THREE.SphereGeometry(0.82, 18, 12)), mat(0x4a2f6a, { roughness: 0.5 })), new THREE.Mesh(spikes, mat(0x7a4a9a, { roughness: 0.45 })));
      for (const s of [-1, 1]) { const w = new THREE.Mesh(this.geo('ue', () => new THREE.SphereGeometry(0.2, 10, 8)), mat(0xffffff, { roughness: 0.2 })); w.position.set(s * 0.3, 0.32, 0.72); const p = new THREE.Mesh(this.geo('up', () => new THREE.SphereGeometry(0.1, 8, 6)), mat(0x101018)); p.position.set(s * 0.3, 0.32, 0.89); u.add(w, p); }
      u.scale.setScalar(r * 0.95); u.position.y = r * 1.0; obj.add(shade(u));
    } else { // the sand eel: one swimming body, bent in the vertex shader
      const g = this.geo('eel', () => { const L = 46, q = new THREE.CapsuleGeometry(4.4, L, 5, 10); q.rotateX(Math.PI / 2); const p = q.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = (p.getZ(i) + L / 2 + 4.4) / (L + 8.8), k = 0.25 + 0.75 * Math.min(1, u * 1.5); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } q.translate(0, 5, -L / 2); q.computeVertexNormals(); return q; });
      const body = new THREE.Mesh(g, swaying(mat(0x7aa83a, { roughness: 0.45 }), 'transformed.x += sin(uT * 11.0 + position.z * 0.16 + org.x * 0.02) * (2.0 - position.z * 0.09);')); obj.add(shade(body));
      for (const s of [-1, 1]) { const w = new THREE.Mesh(this.geo('ue2', () => new THREE.SphereGeometry(1.5, 8, 6)), mat(0xfff6a0, { emissive: 0x908020 })); w.position.set(s * 2.6, 7.5, 3); obj.add(w); }
    }
    return b;
  }

  render(o: { k: number; ox: number; oy: number; Vw: number; Vh: number; t: number; dt: number; hot: number; quality: 'low' | 'medium' | 'high'; plane: { x: number; y: number } | null; morph: number }) {
    const { renderer } = getGL(); showGL(true); sizeGL(o.quality); uTime.value = o.t; this.frame++;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; this.sun.castShadow = o.quality !== 'low';
    const g = this.g, cx = (o.Vw / 2 - o.ox) / o.k, cy = (o.Vh / 2 - o.oy) / o.k, hw = o.Vw / 2 / o.k, hh = o.Vh / 2 / o.k, c = this.cam;
    c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix();
    c.position.set(cx, 2600 * SIN, Z(cy) + 2600 * Math.cos(TILT)); c.lookAt(cx, 0, Z(cy));
    // build stones
    this.pads.forEach((p, i) => { p.material = o.hot === i ? this.padHot : this.padMat; });
    const eggs = Math.ceil((g.eggs / g.eggsMax) * 10); this.eggs.forEach((e, i) => { e.visible = i < eggs; });
    for (const r of this.crowd) r.update(o.dt);
    // towers
    const alive = new Set<number>();
    for (const t of g.towers) {
      alive.add(t.spot); const key = `${t.type}:${t.lvl}:${t.branch}`; let q = this.towers.get(t.spot);
      if (!q || q.key !== key) { if (q) this.scene.remove(q.obj); const obj = this.makeTower(t), [x, y] = g.map.spots[t.spot]; obj.position.set(x, 5.5, Z(y)); this.scene.add(obj); q = { key, obj, kick: 1, cd: t.cd }; this.towers.set(t.spot, q); }
      if (t.cd > q.cd + 0.05 && t.type !== 'kelp') q.kick = 0.55; q.cd = t.cd; q.kick = Math.max(0, q.kick - o.dt * 4);
      q.obj.scale.setScalar(1.32); const top = q.obj.getObjectByName('top')!, s = Math.sin(q.kick * Math.PI); top.scale.set(1 + s * 0.12, 1 - s * 0.16, 1 + s * 0.12);
      if (t.type === 'cannon') top.rotation.y = Math.atan2(Math.cos(t.aim), Math.sin(t.aim) / SIN);
      const b = q.obj.getObjectByName('bob'); if (b) b.position.y = 46 + Math.sin(o.t * 2.4 + t.spot) * 2.5;
    }
    for (const [k, q] of this.towers) if (!alive.has(k)) { this.scene.remove(q.obj); this.towers.delete(k); }
    // enemies
    for (const e of g.enemies) {
      if (e.dead) continue; let b = this.bodies.get(e.id); if (!b) { b = this.makeEnemy(e); this.bodies.set(e.id, b); }
      b.seen = this.frame; b.obj.position.set(e.x, Math.max(-12, groundY(e.x, e.y)), Z(e.y));
      let d = Math.atan2(Math.cos(e.ang), Math.sin(e.ang) / SIN) + (b.sideways ? Math.PI / 2 : 0) - b.yaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; b.yaw += d * Math.min(1, o.dt * 9); b.obj.rotation.y = b.yaw;
      if (e.hitT > 0.1) b.pop = 1; b.pop = Math.max(0, b.pop - o.dt * 7); const pf = e.puff > 0 ? 1.35 : 1; b.obj.scale.set(pf * (1 + b.pop * 0.12), pf * (1 - b.pop * 0.18), pf * (1 + b.pop * 0.12));
      const still = e.root > 0 || e.stun > 0; if (b.rig) { b.rig.play(e.blocked ? 'attack' : 'walk', still ? 0.05 : 1.3 * (1 - e.slow)); b.rig.update(o.dt); }
      const j = b.obj.getObjectByName('bob'); if (j) { j.position.y = e.def.r * 2.4 + Math.sin(o.t * 3 + e.id) * 3; const q = 1 + Math.sin(o.t * 4 + e.id) * 0.06; j.scale.set(q, 2 - q, q); }
      const rl = b.obj.getObjectByName('roll'); if (rl) rl.rotation.z = Math.sin(o.t * 5 + e.id) * 0.18;
    }
    for (const [id, b] of this.bodies) if (b.seen !== this.frame) { this.scene.remove(b.obj); this.bodies.delete(id); }
    // the hero
    const h = g.hero, H = this.hero;
    if (H) { H.group.visible = h.dead <= 0; const dx = h.tx - h.x, dy = h.ty - h.y, mv = Math.hypot(dx, dy) > 4 && h.target === null; H.group.position.set(h.x, Math.max(-6, groundY(h.x, h.y)), Z(h.y));
      const want = mv ? Math.atan2(dx, dy / SIN) : h.target !== null ? (h.face < 0 ? -Math.PI / 2 : Math.PI / 2) : -0.5; let d = want - this.heroYaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; this.heroYaw += d * Math.min(1, o.dt * 10); H.group.rotation.y = this.heroYaw;
      H.play(h.target !== null ? 'attack' : mv ? 'walk' : 'idle', mv ? 1.8 : 1); H.update(o.dt); }
    this.effects(o.dt);
    // the paper strike: your craft crossing overhead, its shadow running along the sand
    if (o.plane && !this.plane) { this.plane = buildCraft(0, o.morph).g; this.plane.scale.setScalar(105); this.plane.traverse((q) => { q.castShadow = true; }); this.scene.add(this.plane); }
    if (this.plane) { this.plane.visible = !!o.plane; if (o.plane) { this.plane.position.set(o.plane.x, 105, Z(o.plane.y) + 60); this.plane.rotation.set(0.2 + Math.sin(o.t * 5) * 0.06, 0, -0.06); scarfT.value = o.t; (this.plane.userData.rig as Rig | undefined)?.update(o.dt); } }
    renderer.render(this.scene, c);
  }
  private plane: THREE.Group | null = null;
  /** bursts: a fixed pool of droplets, sand and sparks that fly out, slow in the air and fall */
  private bits = Array.from({ length: 320 }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, r: 1 })); private nextBit = 0; private seenFx = new WeakSet<object>();
  private bitMesh = (() => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0xffffff, { roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.12 }), 320); m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 320; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); this.scene.add(m); return m; })();
  private burst(x: number, y: number, n: number, speed: number, size: number, cols: number[]) {
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) { const k = this.nextBit, b = this.bits[k]; this.nextBit = (k + 1) % this.bits.length; const a = Math.random() * 6.283, u = 0.35 + Math.random() * 0.65; b.x = x; b.y = 6; b.z = Z(y); b.vx = Math.cos(a) * speed * u; b.vz = Math.sin(a) * speed * u; b.vy = speed * (0.7 + Math.random() * 1.1); b.max = b.life = 0.5 + Math.random() * 0.5; b.r = size * (0.5 + Math.random() * 0.8); this.bitMesh.setColorAt(k, c.setHex(cols[i % cols.length])); }
    this.bitMesh.instanceColor!.needsUpdate = true;
  }
  private effects(dt: number) {
    for (const f of this.g.fx) { if (f.t < 0 || this.seenFx.has(f)) continue; this.seenFx.add(f);
      if (f.kind === 'bomb') this.burst(f.x, f.y, 46, 210, 5, [0xe8cfa0, 0xd8b880, 0xffffff, 0xffa050]); else if (f.kind === 'boom') this.burst(f.x, f.y, 16, 120, 3.4, [0xfff6ee, 0xe8cfa0, 0xffd8e4]); else if (f.kind === 'flop') this.burst(f.x, f.y, 34, 170, 4.2, [0xbfeaff, 0xffffff, 0x7fd0f0]); }
    const M = new THREE.Matrix4(), drag = Math.exp(-2.4 * dt);
    this.bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.vx *= drag; b.vz *= drag; b.vy = b.vy * drag - 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 2) { b.y = 2; b.vy *= -0.25; b.vx *= 0.6; b.vz *= 0.6; } } const s = b.life > 0 ? b.r * Math.min(1, (b.life / b.max) * 2.2) : 0; M.makeScale(s, s, s).setPosition(b.x, b.y, b.z); this.bitMesh.setMatrixAt(i, M); });
    this.bitMesh.instanceMatrix.needsUpdate = true;
  }
  /** a retry swaps the simulation; the beach stays */
  setGame(g: Defense) { this.g = g; for (const b of this.bodies.values()) this.scene.remove(b.obj); this.bodies.clear(); for (const q of this.towers.values()) this.scene.remove(q.obj); this.towers.clear(); }
  dispose() { showGL(false); this.sun.shadow.map?.dispose(); this.geoCache.forEach((g) => g.dispose()); }
}

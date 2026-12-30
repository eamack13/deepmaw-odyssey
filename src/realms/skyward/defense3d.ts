// The Nest Defense in 3D: a sculpted beach, its towers and its creatures (nestModels.ts, drawn by nestHerd.ts).
// The camera is orthographic and tilted, and world depth is stretched by 1/sin(tilt), so the ground lands exactly on
// the 2D layer's layout coordinates: screen = (ox + x·k, oy + y·k). Clicks, menus, range rings and text need no change.
import * as THREE from 'three';
import { drawHalfShade, getGL, showGL, sizeGL } from '../../engine/gl';
import { instanceKit } from '../../engine/kit';
import { mulberry32 } from '../../engine/rng';
import { WIND, type Defense, type Enemy, type Tower } from './defenseSim';
import { ENEMIES, distToPath, pathLength, pointAt, type MapDef } from './defenseData';
import { buildCraft, scarfT } from './flight3d';
import { Rig, makeRig, makeProp, tealTint } from './skyModels';
import { Herd, creaturePose, towerPose } from './nestHerd';
import { loadNest, nestNames } from './nestModels';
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
const uTime = { value: 0 };
const mat = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const shade = (g: THREE.Object3D) => { g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; };


/** the light and the ground of each beach: noon, a rose morning, a pale low tide, dusk */
const LOOKS: Record<MapDef['look'], { sky: number; bounce: number; hemi: number; sun: number; sunK: number; at: [number, number, number]; sand: [number, number, number]; path: [number, number, number]; grass: [number, number, number]; expo: number }> = {
  noon: { sky: 0xdff2ff, bounce: 0xd8b888, hemi: 1.5, sun: 0xfff0d0, sunK: 2.7, at: [620, 760, -420], sand: [1, 0.9, 0.74], path: [0.74, 0.62, 0.48], grass: [1.5, 1.75, 1.05], expo: 1.05 },
  rose: { sky: 0xffe4ec, bounce: 0xd89a80, hemi: 1.35, sun: 0xffd2ac, sunK: 2.8, at: [760, 560, -260], sand: [1, 0.8, 0.7], path: [0.82, 0.56, 0.5], grass: [1.25, 1.6, 1.15], expo: 1.05 },
  mist: { sky: 0xe6f6ec, bounce: 0x9ab088, hemi: 1.75, sun: 0xfff8e2, sunK: 1.7, at: [420, 860, -300], sand: [0.8, 0.82, 0.68], path: [0.62, 0.62, 0.5], grass: [1.0, 1.7, 1.1], expo: 1.02 },
  dusk: { sky: 0x9fb0f0, bounce: 0x6a5a78, hemi: 1.25, sun: 0xffb48c, sunK: 1.55, at: [-760, 420, -360], sand: [0.72, 0.7, 0.82], path: [0.58, 0.52, 0.62], grass: [0.7, 1.0, 0.95], expo: 1.1 },
};
interface Look3 { yaw: number; step: number; d: number; seen: number; flash: number; name: string; sc: number; x: number; y: number }
interface Ghost { name: string; x: number; y: number; h: number; yaw: number; sc: number; t: number; vx: number; seed: number; puff: number }

export class DefenseScene3D {
  readonly scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  private sun: THREE.DirectionalLight;
  private L: (typeof LOOKS)['noon'];
  /** everything that moves, and everything that never does */
  private herd = new Herd(); private still = new Herd();
  private seen = new Map<number, Look3>(); private ghosts: Ghost[] = [];
  private kicks = new Map<number, { key: string; pop: number; kick: number; shots: number; aim: number }>();
  private hero: Rig | null = null; private heroYaw = 0; private heroStep = 0; private frame = 0; private cheer = 0; private morph: number;
  ready: Promise<unknown>;

  constructor(private g: Defense, morph: number) {
    const S = this.scene, m = g.map, L = (this.L = LOOKS[m.look]); this.morph = morph;
    S.add(new THREE.HemisphereLight(L.sky, L.bounce, L.hemi));
    this.sun = new THREE.DirectionalLight(L.sun, L.sunK);
    this.sun.position.set(500 + L.at[0], L.at[1], Z(320) + L.at[2]); this.sun.target.position.set(500, 0, Z(320)); this.sun.castShadow = true;
    const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); sc.camera.left = -680; sc.camera.right = 680; sc.camera.top = 620; sc.camera.bottom = -620; sc.camera.near = 50; sc.camera.far = 2400; sc.bias = -0.0008; sc.normalBias = 1.2; sc.radius = 3; sc.intensity = 0.72;
    S.add(this.sun, this.sun.target, this.herd.group, this.still.group);
    this.buildGround(); this.buildSea(); this.edgePath();
    this.ready = Promise.all([Promise.all(nestNames().map(loadNest)).then(() => { this.furnish(); }), this.dress(), this.people(morph)]).catch((e) => console.warn(String(e)));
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
    const base = new THREE.Color(m.ground).multiply(new THREE.Color(...this.L.sand));
    const gm = new THREE.MeshStandardMaterial({ map: tex(sandC, true), normalMap: tex(sandN, false), normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.95 });
    gm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uMask: { value: mask }, uGrass: { value: tex(grassC, true) }, uSand: { value: base }, uBox: { value: new THREE.Vector4(X0, Z(Y0), W, Z(Y1) - Z(Y0)) } });
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position;');
      sh.fragmentShader = 'varying vec3 vW; uniform sampler2D uMask, uGrass; uniform vec3 uSand; uniform vec4 uBox;\nfloat hN(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float vN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hN(i), hN(i+vec2(1,0)), f.x), mix(hN(i+vec2(0,1)), hN(i+vec2(1,1)), f.x), f.y); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec2 mu = (vW.xz - uBox.xy) / uBox.zw; vec4 mk = texture2D(uMask, mu);
        vec3 sand = texture2D(map, vMapUv).rgb; float lum = dot(sand, vec3(0.33)); float big = vN(vW.xz * 0.009) * 0.6 + vN(vW.xz * 0.031) * 0.4;
        vec3 col = uSand * (0.72 + lum * 0.75) * mix(0.88, 1.08, big);
        float edge = vN(vW.xz * 0.12) * 0.35 + vN(vW.xz * 0.4) * 0.15;
        float path = smoothstep(0.25, 0.6, mk.r + edge - 0.22); col = mix(col, uSand * vec3(${this.L.path.map((v) => v.toFixed(2)).join(', ')}) * (0.75 + lum * 0.7), path * 0.85);
        float gr = smoothstep(0.35, 0.62, mk.g + edge - 0.2) * (1.0 - path); vec3 gc = texture2D(uGrass, vMapUv * 1.3).rgb * vec3(${this.L.grass.map((v) => v.toFixed(2)).join(', ')}) + vec3(0.03, 0.07, 0.0); col = mix(col, gc * mix(0.85, 1.15, big), gr);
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

  /** pebbles and broken shells kicked to the sides of the path, so it reads as walked, not painted */
  private edgePath() {
    const m = this.g.map, R = mulberry32(40 + m.i), out: THREE.Matrix4[] = [], cols: THREE.Color[] = [], pal = { noon: [0xcfc2ac, 0xf2e2cc, 0xb8a890], rose: [0xe8b8a8, 0xffe0d8, 0xc89a98], mist: [0xa8ac98, 0xd8dcc4, 0x8a9080], dusk: [0x8a88a0, 0xb0aec4, 0x6a6880] }[m.look];
    for (const p of m.paths) { const len = pathLength(p); for (let d = 110; d < len; d += 5 + R() * 9) for (const s of [-1, 1]) { if (R() < 0.42) continue; const q = pointAt(p, d), o = s * (27 + R() * 9), x = q.x - Math.sin(q.ang) * o, y = q.y + Math.cos(q.ang) * o; if (m.paths.some((w) => distToPath(w, x, y) < 25) || m.spots.some(([a, b]) => Math.hypot(a - x, b - y) < 34) || Math.hypot(m.nest[0] - x, m.nest[1] - y) < 56) continue;
      const r = 1.6 + R() * R() * 4.6; out.push(new THREE.Matrix4().compose(new THREE.Vector3(x, r * 0.25, Z(y)), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 3, R() * 6, 0)), new THREE.Vector3(r * (1 + R() * 0.5), r * 0.62, r))); cols.push(new THREE.Color(pal[Math.floor(R() * 3)]).multiplyScalar(0.85 + R() * 0.3)); } }
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0xffffff, { roughness: 0.9 }), out.length); out.forEach((q, i) => { im.setMatrixAt(i, q); im.setColorAt(i, cols[i]); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.scene.add(im);
  }

  /** where may something stand? clear of the path, the stones, the nest, and what already stands there */
  private taken: [number, number, number][] = [];
  private free(x: number, y: number, r: number) { const m = this.g.map; return this.taken.every(([a, b, q]) => Math.hypot(a - x, b - y) > q + r + 4) && m.paths.every((p) => distToPath(p, x, y) > 32 + r) && m.spots.every(([a, b]) => Math.hypot(a - x, b - y) > 40 + r) && Math.hypot(m.nest[0] - x, m.nest[1] - y) > 74 + r; }

  /** the sculpted things that never move: the nest, and what each beach is known for */
  private furnish() {
    const m = this.g.map, H = this.still, R = mulberry32(210 + m.i * 7), M = new THREE.Matrix4(); H.begin();
    const put = (n: string, x: number, y: number, s: number, rot = R() * 6.28, dy = 0) => { M.compose(new THREE.Vector3(x, groundY(x, y) + dy, Z(y)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(s, s, s)); H.add(n, M); };
    put('nest', m.nest[0], m.nest[1], 1.12, 0.4);
    const some = (n: string, count: number, r: number, lo: number, hi: number, o: { inside?: boolean; rot?: number; dy?: number } = {}) => { for (let i = 0; i < count; i++) for (let k = 0; k < 90; k++) { const inn = o.inside ?? true, x = inn ? 130 + R() * 850 : 130 + R() * 1000, y = inn ? 24 + R() * 592 : R() < 0.5 ? -50 + R() * 70 : 630 + R() * 60, s = lo + R() * (hi - lo); if (!this.free(x, y, r * s)) continue; this.taken.push([x, y, r * s]); put(n, x, y, s, o.rot === undefined ? undefined : o.rot + (R() - 0.5) * 0.5, o.dy ?? 0); break; } };
    const wet = (n: string, count: number, lo: number, hi: number) => { for (let i = 0; i < count; i++) for (let k = 0; k < 40; k++) { const x = -40 + R() * 90, y = 20 + R() * 600; if (m.paths.some((p) => distToPath(p, x, y) < 52) || this.taken.some(([a, b, q]) => Math.hypot(a - x, b - y) < q + 34)) continue; this.taken.push([x, y, 26]); put(n, x, y, lo + R() * (hi - lo), n === 'reefA' ? R() - 0.5 : undefined, 3); break; } };
    switch (m.id) {
      case 'coral': wet('reefA', 2, 0.9, 1.2); wet('reefC', 3, 0.9, 1.3); wet('reefB', 2, 0.9, 1.2); some('pool', 3, 34, 0.75, 1); some('reefA', 4, 24, 0.7, 1, { rot: 0.2 }); some('reefC', 5, 20, 0.6, 0.95); some('reefB', 5, 20, 0.6, 0.95); some('starfish', 6, 12, 0.5, 0.8); some('conch', 4, 12, 0.7, 1); break;
      case 'kelp': some('ribs', 1, 56, 0.72, 0.72, { rot: 1.57 }); some('pool', 4, 34, 0.6, 0.9); wet('reefC', 3, 0.8, 1.1); some('conch', 5, 12, 0.6, 1); some('reefB', 4, 20, 0.5, 0.8); some('starfish', 4, 12, 0.5, 0.75); break;
      case 'lastnest': some('watcher', 5, 15, 0.95, 1.2, { rot: -1.2 }); some('watcher', 7, 15, 1, 1.35, { inside: false, rot: -0.6 }); some('lantern', 8, 10, 1, 1.15, { rot: 0 }); some('pool', 2, 34, 0.6, 0.85); some('conch', 3, 12, 0.6, 0.9); break;
      default: some('castle', 2, 25, 0.8, 1); some('pool', 2, 34, 0.7, 0.95); wet('reefC', 1, 0.8, 1); some('starfish', 7, 12, 0.5, 0.8); some('conch', 6, 12, 0.6, 1); some('reefB', 2, 20, 0.5, 0.7);
    }
    H.end();
    // still water in the tide pools, and a warm ring of light on the sand under each lantern
    const water = new THREE.MeshStandardMaterial({ color: new THREE.Color(m.water).multiplyScalar(0.62), roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.88 }), disc = new THREE.CircleGeometry(33, 28).rotateX(-Math.PI / 2);
    const glow = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex(), color: 0xffa050, opacity: 0.55 }), quad = new THREE.PlaneGeometry(190, 190).rotateX(-Math.PI / 2);
    for (const [n, geo, mt, y] of [['pool', disc, water, 0.8], ['lantern', quad, glow, 1.2]] as [string, THREE.BufferGeometry, THREE.Material, number][]) for (const at of H.where(n)) { const q = new THREE.Mesh(geo, mt); q.position.set(at.x, Math.max(at.y, -8) + y, at.z); if (n === 'pool') { q.scale.setScalar(at.s); q.receiveShadow = true; } q.renderOrder = 1; this.scene.add(q); }
  }

  /** palms, rocks, driftwood and grass */
  private async dress() {
    const m = this.g.map, R = mulberry32(77 + m.i * 13), S = this.scene, dusk = m.look === 'dusk', mist = m.look === 'mist';
    const spot = (r: number, inside: boolean, tries = 60): [number, number] | null => { for (let i = 0; i < tries; i++) { const x = inside ? 150 + R() * 820 : 170 + R() * 950, y = inside ? 20 + R() * 600 : R() < 0.55 ? -60 + R() * 70 : 668 + R() * 60; if (this.free(x, y, r)) { if (r >= 6) this.taken.push([x, y, r]); return [x, y]; } } return null; };
    const put = async (name: string, size: number, x: number, y: number, rot: number, dy = 0) => { const o = await makeProp(name, size); o.position.set(x, groundY(x, y) + dy, Z(y)); o.rotation.y = rot; S.add(o); };
    const jobs: Promise<unknown>[] = [];
    if (!dusk) for (let i = 0; i < (mist ? 5 : 11); i++) { const p = spot(6, false); if (p) jobs.push(put(['palm1', 'palm2', 'palm3'][i % 3], 120 + R() * 45, p[0], p[1], R() * 6.28)); }
    for (let i = 0; i < (dusk ? 13 : 8); i++) { const p = spot(16, true); if (p) jobs.push(put(['rock1', 'rock2', 'rock3', 'rock5'][i % 4], 18 + R() * (dusk ? 34 : 22), p[0], p[1], R() * 6.28, -2)); }
    for (const [x, y] of [[-20, 330], [10, 640], [-60, 20]]) if (this.free(x, y, 30)) jobs.push(put(R() < 0.5 ? 'cliff1' : 'cliff2', 80, x, y, R() * 6.28, -6));
    if (!dusk) for (const [n, s] of [['barrel', 24], ['chest', 28], ['bucket', 18], ['anchor', 34]] as [string, number][]) { const p = spot(14, true); if (p) jobs.push(put(n, s, p[0], p[1], R() * 6.28)); }
    const one = (x: number, y: number, s: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, Z(y)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(s, s, s));
    const sc = (n: number, r: number, lo: number, hi: number, inside: boolean) => { const out: THREE.Matrix4[] = []; for (let i = 0; i < n; i++) { const p = spot(r, inside, 12); if (p) out.push(one(p[0], p[1], lo + R() * (hi - lo))); } return out; };
    const near = (n: number, lo: number, hi: number) => { const out: THREE.Matrix4[] = []; for (let i = 0; i < n; i++) { const a = R() * 6.28, d = 66 + R() * 120, x = m.nest[0] + 40 + Math.cos(a) * d, y = m.nest[1] + Math.sin(a) * d * 0.9; if (m.paths.some((p) => distToPath(p, x, y) < 34) || m.spots.some(([p, q]) => Math.hypot(p - x, q - y) < 40)) continue; out.push(one(x, y, lo + R() * (hi - lo))); } return out; };
    const inst = (name: string, ms: THREE.Matrix4[], seed: number) => jobs.push(instanceKit('nature', name, 'iron', ms, { seed }).then((o) => { // the kit's battlefield greens, brightened for a beach
      o.traverse((q) => { const im = q as THREE.Mesh; if (im.isMesh) { const mm = (im.material as THREE.MeshStandardMaterial).clone(); if (!name.startsWith('log')) { const h = { h: 0, s: 0, l: 0 }; mm.color.getHSL(h); mm.color.setHSL(h.h + (dusk ? 0.08 : 0), Math.min(0.75, h.s * (dusk ? 0.8 : 1.35)), Math.min(0.5, h.l * (dusk ? 1.5 : 2.1) + 0.05)); } mm.side = THREE.DoubleSide; im.material = mm; } });
      S.add(o);
    }));
    inst('grass_large', [...near(60, 40, 62), ...sc(34, 4, 34, 58, false), ...sc(mist ? 34 : 12, 6, 30, 44, true)], 1);
    inst('grass_leafs', [...near(24, 40, 60), ...sc(mist ? 22 : 10, 6, 34, 48, true)], 2);
    inst('plant_bushDetailed', [...near(8, 46, 66), ...sc(12, 10, 60, 95, false)], 3);
    if (!dusk) { inst('flower_redA', near(18, 34, 46), 4); inst('flower_yellowA', near(18, 34, 46), 5); }
    inst('log', sc(4, 22, 34, 46, true), 6);
    await Promise.all(jobs);
  }
  private async people(morph: number) { if (morph < 3) { this.hero = await makeRig('fish', 40, 'length', tealTint); this.scene.add(this.hero.group); } }
  /** the colony around the nest: who stands where */
  private crowd = Array.from({ length: 8 }, (_, i) => ({ a: -0.95 + (i / 7) * 1.9, r: 68 + (i % 3) * 9, n: i % 4 === 3 ? 'chick' : i % 2 ? 'folk2' : 'folk', s: i % 4 === 3 ? 0.44 : 0.66 + (i % 3) * 0.05 }));

  // ---------------------------------------------------------------- every frame
  private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private V = new THREE.Vector3(); private Sc = new THREE.Vector3(); private col = new THREE.Color(); private E3 = new THREE.Euler();
  private at(x: number, h: number, y: number, yaw: number, sx: number, sy = sx, rx = 0, rz = 0) { return this.M.compose(this.V.set(x, h, Z(y)), this.Q.setFromEuler(this.E3.set(rx, yaw, rz, 'YXZ')), this.Sc.set(sx, sy, sx)); }

  render(o: { k: number; ox: number; oy: number; Vw: number; Vh: number; t: number; dt: number; hot: number; quality: 'low' | 'medium' | 'high'; plane: { x: number; y: number } | null; morph: number }) {
    const { renderer } = getGL(); showGL(true); sizeGL(o.quality); uTime.value = o.t; this.frame++;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; this.sun.castShadow = o.quality !== 'low'; renderer.toneMappingExposure = this.L.expo;
    const g = this.g, cx = (o.Vw / 2 - o.ox) / o.k, cy = (o.Vh / 2 - o.oy) / o.k, hw = o.Vw / 2 / o.k, hh = o.Vh / 2 / o.k, c = this.cam, H = this.herd, dt = o.dt, t = o.t;
    c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix();
    c.position.set(cx, 2600 * SIN, Z(cy) + 2600 * Math.cos(TILT)); c.lookAt(cx, 0, Z(cy));
    H.begin(); this.cheer = Math.max(0, this.cheer - dt);
    // build stones: the one under the pointer lights up
    g.map.spots.forEach(([x, y], i) => H.add('plate', this.at(x, -1, y, i * 1.7, 1), undefined, o.hot === i ? this.col.setRGB(1.5, 1.36, 0.95) : this.col.setRGB(1, 1, 1)));
    // the eggs left, each in its place
    const eggs = Math.ceil((g.eggs / g.eggsMax) * 10); for (let i = 0; i < eggs; i++) { const a = i < 7 ? (i / 7) * 6.28 : (i / 3) * 6.28, r = i < 7 ? 21 : 7; H.add('egglet', this.at(g.map.nest[0] + Math.cos(a) * r, 7 + (i < 7 ? 0 : 3), g.map.nest[1] + Math.sin(a) * r * SIN, i, 0.98, 0.98, Math.sin(i * 3) * 0.2, Math.cos(i * 5) * 0.2)); }
    // the colony: it hops when a wave is beaten, and shuffles when it is not
    this.crowd.forEach((q, i) => { const x = g.map.nest[0] + 10 + Math.cos(q.a) * q.r, y = g.map.nest[1] + Math.sin(q.a) * q.r * 0.95, hop = this.cheer > 0 ? Math.abs(Math.sin(t * 9 + i * 1.3)) * 13 : 0; H.add(q.n, this.at(x, hop, y, -1.2 + i * 0.1, q.s), creaturePose(q.n, { t, seed: i * 1.7, step: this.cheer > 0 ? t * 12 + i : Math.sin(t * 0.7 + i) * 1.2, fight: 0, wind: this.cheer > 0 ? 0.9 : 0, puff: 0, naked: false })); });
    for (const tw of g.towers) this.tower(tw, t, dt);
    for (const k of this.kicks.keys()) if (!g.towers.some((tw) => tw.spot === k)) this.kicks.delete(k);
    for (const e of g.enemies) if (!e.dead) this.creature(e, t, dt);
    // the beaten are thrown back over the sand and are gone
    for (const [id, b] of this.seen) if (b.seen !== this.frame) { this.seen.delete(id); if (g.eggs > 0 && b.d >= 0 && Math.hypot(b.x - g.map.nest[0] - 80, b.y - g.map.nest[1]) > 70) this.ghosts.push({ name: b.name, x: b.x, y: b.y, h: 0, yaw: b.yaw, sc: b.sc, t: 0, vx: -60 - Math.random() * 50, seed: id, puff: 0 }); }
    for (const q of this.ghosts) { q.t += dt; q.x += q.vx * dt; const u = q.t / 0.5, s = q.sc * Math.max(0.01, 1 - u * u); H.add(q.name, this.at(q.x, Math.sin(Math.min(1, u) * 3) * 34, q.y, q.yaw + u * 3, s, s, -u * 4), creaturePose(q.name, { t: t * 3, seed: q.seed, step: t * 30, fight: 1, wind: 0, puff: 0, naked: true })); }
    this.ghosts = this.ghosts.filter((q) => q.t < 0.5);
    this.heroes(t, dt); this.missiles();
    H.end();
    this.effects(dt);
    // the paper strike: your craft crossing overhead, its shadow running along the sand
    if (o.plane && !this.plane) { this.plane = buildCraft(0, o.morph).g; this.plane.scale.setScalar(105); this.plane.traverse((q) => { q.castShadow = true; }); this.scene.add(this.plane); }
    if (this.plane) { this.plane.visible = !!o.plane; if (o.plane) { this.plane.position.set(o.plane.x, 105, Z(o.plane.y) + 60); this.plane.rotation.set(0.2 + Math.sin(t * 5) * 0.06, 0, -0.06); scarfT.value = t; (this.plane.userData.rig as Rig | undefined)?.update(dt); } }
    drawHalfShade(this.scene, c, this.sun);
  }
  private tower(tw: Tower, t: number, dt: number) {
    const [x, y] = this.g.map.spots[tw.spot], name = tw.type + (tw.branch >= 0 ? 'AB'[tw.branch] : tw.lvl); let k = this.kicks.get(tw.spot);
    if (!k || k.key !== name) { if (k) this.burst(x, y, 18, 90, 3, [0xffe27a, 0xffffff, 0xffc860]); k = { key: name, pop: 1, kick: 0, shots: tw.shots ?? 0, aim: k?.aim ?? 0.6 }; this.kicks.set(tw.spot, k); }
    if ((tw.shots ?? 0) !== k.shots) { k.shots = tw.shots ?? 0; k.kick = tw.type === 'cannon' && tw.branch === 1 ? 0.7 : 1; }
    k.kick = Math.max(0, k.kick - dt * 4.2); k.pop = Math.max(0, k.pop - dt * 3.4);
    let da = Math.atan2(Math.cos(tw.aim), Math.sin(tw.aim) / SIN) - k.aim; if (!k.shots) da = 0; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832; k.aim += da * Math.min(1, dt * 12);
    const asleep = (tw.sleep ?? 0) > 0, spring = 1 + Math.sin(k.pop * 9) * k.pop * 0.35 - k.pop * 0.25, beam = Math.atan2(Math.cos(tw.ang), Math.sin(tw.ang) / SIN);
    this.herd.add(name, this.at(x, 5, y, tw.type === 'cannon' || tw.type === 'beam' ? 0 : 0.25, 1.06 * (2 - spring), 1.06 * spring), towerPose(name, { t: asleep ? 0 : t, seed: tw.spot * 1.3, aim: k.aim, kick: k.kick, beam, asleep, shots: k.shots }), asleep ? this.col.setRGB(0.42, 0.44, 0.6) : this.col.setRGB(1, 1, 1));
  }
  private creature(e: Enemy, t: number, dt: number) {
    const D = e.def, mm = D.model, sc = D.s * (e.elite ? 1.36 : 1); let b = this.seen.get(e.id);
    const face = Math.atan2(Math.cos(e.ang), Math.sin(e.ang) / SIN) + (D.id === 'crab' ? Math.PI / 2 - 0.5 : 0);
    if (!b) { b = { yaw: face, step: e.id * 1.7, d: e.d, seen: 0, flash: 0, name: mm, sc, x: e.x, y: e.y }; this.seen.set(e.id, b); }
    b.seen = this.frame; b.x = e.x; b.y = e.y;
    const moved = Math.max(0, e.d - b.d); b.d = e.d; b.step += moved * (D.boss ? 0.13 : D.r < 11 ? 0.3 : 0.24) + (e.blocked ? dt * 5 : 0);
    let d = face - b.yaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; b.yaw += d * Math.min(1, dt * 8);
    b.flash = e.hitT > 0.05 ? 1 : Math.max(0, b.flash - dt * 7);
    const wind = e.wind > 0 ? Math.min(1, (WIND - e.wind) * 1.6) : 0, dizzy = e.stun > 0 ? Math.sin(t * 14 + e.id) * 0.12 : 0;
    // floaters hang in the air, sharks and flounders swim in the sand
    let h = Math.max(-14, groundY(e.x, e.y)) + (D.float ? 26 + Math.sin(t * 2.6 + e.id) * 4 : 0) - (D.id === 'sandshark' ? 9 - (e.run > 0 ? 5 : 0) : 0); if (e.buried) h -= 15;
    const sq = b.flash * 0.14, rx = e.run > 0 ? 0.12 : 0, tint = b.flash > 0 ? this.col.setScalar(1 + b.flash * 0.9) : e.wind > 0 ? this.col.setRGB(1.25 + Math.sin(t * 16) * 0.3, 0.92, 0.8) : e.haste > 0 ? this.col.setRGB(1.2, 1.15, 0.85) : e.root > 0 ? this.col.setRGB(0.8, 1.1, 0.8) : this.col.setRGB(1, 1, 1);
    this.herd.add(mm, this.at(e.x, h, e.y, b.yaw, sc * (1 + sq), sc * (1 - sq), rx, dizzy), creaturePose(mm, { t: e.stun > 0 ? 0 : t, seed: e.id, step: b.step, fight: e.blocked ? 1 : 0, wind, puff: e.puff > 0 ? 1 : 0, naked: e.shell <= 0 && !!D.shell }), tint);
    if (e.elite) this.herd.add('crown', this.at(e.x, h + CROWN[mm] * sc, e.y, b.yaw + t * 0.8, 1.15), undefined, this.col.setRGB(1.15, 1.1, 1));
    if (D.buries && (e.buried || e.phase > 2.3) && Math.random() < dt * 26) this.burst(e.x - 6 + Math.random() * 12, e.y, 1, 34, 3.2, [0xd8c090, 0xe8d8b0]);
    if (e.run > 0 && Math.random() < dt * 40) this.burst(e.x - 10, e.y, 2, 60, 3, [0xe8d8b0, 0xd8c090]);
  }
  private heroes(t: number, dt: number) {
    const g = this.g, h = g.hero, R3 = this.hero, dx = h.tx - h.x, dy = h.ty - h.y, mv = Math.hypot(dx, dy) > 4 && h.target === null;
    const want = mv ? Math.atan2(dx, dy / SIN) : h.target !== null || h.slap > 0 ? (h.face < 0 ? -Math.PI / 2 : Math.PI / 2) : -0.5; let d = want - this.heroYaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; this.heroYaw += d * Math.min(1, dt * 10);
    if (mv) this.heroStep += dt * 13;
    const flop = g.fx.find((f) => f.kind === 'flop'), up = flop ? Math.sin(Math.min(1, flop.t / 0.22) * Math.PI) * 30 : 0;
    if (R3) { R3.group.visible = h.dead <= 0; R3.group.position.set(h.x, Math.max(-6, groundY(h.x, h.y)) + up, Z(h.y)); R3.group.rotation.set(flop ? 0.8 : 0, this.heroYaw, 0, 'YXZ'); R3.play(h.target !== null ? 'attack' : mv ? 'walk' : 'idle', mv ? 1.8 : 1); R3.update(dt); }
    else if (h.dead <= 0) this.herd.add('hero', this.at(h.x, Math.max(-6, groundY(h.x, h.y)) + up, h.y, this.heroYaw, 0.92, 0.92, flop ? 1.35 * Math.sin(Math.min(1, flop.t / 0.5) * Math.PI) : 0), creaturePose('hero', { t, seed: 3, step: this.heroStep, fight: h.target !== null || h.slap > 0 ? 1 : 0, wind: 0, puff: 0, naked: false }), h.hurt > 0.1 ? this.col.setRGB(1.5, 0.8, 0.8) : this.col.setRGB(1, 1, 1));
    g.guards.forEach((q, i) => { const mv2 = q.target === null && Math.hypot(q.hx - q.x, q.hy - q.y) > 4, fade = Math.min(1, q.t * 2); this.herd.add(i % 2 ? 'folk2' : 'folk', this.at(q.x, 0, q.y, q.face < 0 ? -1.4 : 1.4, 0.7 * fade), creaturePose('folk', { t, seed: i * 2, step: mv2 ? q.walk : 0, fight: q.target !== null ? 1 : 0, wind: 0, puff: 0, naked: false }), q.hurt > 0.1 ? this.col.setRGB(1.4, 0.85, 0.85) : this.col.setRGB(1, 1, 1)); });
  }
  /** darts and pearls in the air */
  private darts = this.pool(new THREE.ConeGeometry(2.1, 17, 7).rotateX(Math.PI / 2), mat(0xffffff, { roughness: 0.3, emissive: 0xff5070, emissiveIntensity: 0.35 }), 90);
  private pearls = this.pool(new THREE.SphereGeometry(1, 18, 12), mat(0xffffff, { roughness: 0.12, metalness: 0.1 }), 60);
  private pool(geo: THREE.BufferGeometry, m: THREE.Material, n: number) { const im = new THREE.InstancedMesh(geo, m, n); im.frustumCulled = false; im.castShadow = true; im.count = 0; for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(1, 1, 1)); this.scene.add(im); return im; }
  private missiles() {
    let a = 0, b = 0; const dir = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
    for (const s of this.g.shots) {
      const u = Math.min(1, s.t / s.dur), h0 = s.kind === 'dart' ? 52 : 44, h1 = 12;
      if (s.kind === 'dart') { if (a >= 90) continue; dir.set(s.tx - s.sx, h1 - h0, Z(s.ty) - Z(s.sy)).normalize(); this.M.compose(this.V.set(s.x, h0 + (h1 - h0) * u, Z(s.y)), this.Q.setFromUnitVectors(z, dir), this.Sc.setScalar(1)); this.darts.setMatrixAt(a, this.M); this.darts.setColorAt(a++, this.col.setHex(s.burn ? 0xffa040 : 0xff9ab4)); }
      else { if (b >= 60) continue; const big = s.splash > 70, r = big ? 11 : s.splash < 40 ? 4.4 : 7, y = h0 + (h1 - h0) * u + Math.sin(u * Math.PI) * (s.dur > 0.6 ? 85 : 30); this.M.compose(this.V.set(s.x, y, Z(s.y)), this.Q.identity(), this.Sc.setScalar(r)); this.pearls.setMatrixAt(b, this.M); this.pearls.setColorAt(b++, this.col.setHex(big ? 0x3a3450 : 0xfff4ee)); }
    }
    this.darts.count = a; this.pearls.count = b; for (const p of [this.darts, this.pearls]) { p.instanceMatrix.needsUpdate = true; p.instanceColor!.needsUpdate = true; }
  }
  /** a wave is beaten: the colony hops and throws petals */
  celebrate() { this.cheer = 2.6; const [nx, ny] = this.g.map.nest; this.burst(nx, ny, 60, 190, 3.4, [0xffd0e0, 0xffe27a, 0xffffff, 0xa8e0ff, 0xb8f0a0]); }
  private plane: THREE.Group | null = null;
  /** bursts: a fixed pool of droplets, sand and sparks that fly out, slow in the air and fall */
  private bits = Array.from({ length: 420 }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, r: 1 })); private nextBit = 0; private seenFx = new WeakSet<object>();
  private bitMesh = (() => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0xffffff, { roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.12 }), 420); m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 420; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); this.scene.add(m); return m; })();
  private burst(x: number, y: number, n: number, speed: number, size: number, cols: number[]) {
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) { const k = this.nextBit, b = this.bits[k]; this.nextBit = (k + 1) % this.bits.length; const a = Math.random() * 6.283, u = 0.35 + Math.random() * 0.65; b.x = x; b.y = 6; b.z = Z(y); b.vx = Math.cos(a) * speed * u; b.vz = Math.sin(a) * speed * u; b.vy = speed * (0.7 + Math.random() * 1.1); b.max = b.life = 0.5 + Math.random() * 0.5; b.r = size * (0.5 + Math.random() * 0.8); this.bitMesh.setColorAt(k, c.setHex(cols[i % cols.length])); }
    this.bitMesh.instanceColor!.needsUpdate = true;
  }
  private effects(dt: number) {
    for (const f of this.g.fx) { if (f.t < 0 || this.seenFx.has(f)) continue; this.seenFx.add(f);
      switch (f.kind) {
        case 'bomb': this.burst(f.x, f.y, 46, 210, 5, [0xe8cfa0, 0xd8b880, 0xffffff, 0xffa050]); break;
        case 'boom': this.burst(f.x, f.y, (f.r ?? 40) > 70 ? 34 : 14, 120, 3.4, [0xfff6ee, 0xe8cfa0, 0xffd8e4]); break;
        case 'flop': this.burst(f.x, f.y, 34, 170, 4.2, [0xbfeaff, 0xffffff, 0x7fd0f0]); break;
        case 'pop': this.burst(f.x, f.y, f.r ? 9 + f.r * 0.5 : 14, 100, 3, [0xe8d8b0, 0xffffff, 0xf0c8a0]); break;
        case 'power': this.burst(f.x, f.y, 50, 230, 4, [0xb8c8e8, 0xffffff, 0x8890b0]); break;
      } }
    const M = new THREE.Matrix4(), drag = Math.exp(-2.4 * dt);
    this.bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.vx *= drag; b.vz *= drag; b.vy = b.vy * drag - 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 2) { b.y = 2; b.vy *= -0.25; b.vx *= 0.6; b.vz *= 0.6; } } const s = b.life > 0 ? b.r * Math.min(1, (b.life / b.max) * 2.2) : 0; M.makeScale(s, s, s).setPosition(b.x, b.y, b.z); this.bitMesh.setMatrixAt(i, M); });
    this.bitMesh.instanceMatrix.needsUpdate = true;
  }
  /** a retry swaps the simulation; the beach stays */
  setGame(g: Defense) { this.g = g; this.seen.clear(); this.ghosts.length = 0; this.kicks.clear(); }
  dispose() {
    showGL(false); getGL().renderer.toneMappingExposure = 1.05; this.sun.shadow.map?.dispose(); this.herd.dispose(); this.still.dispose();
    this.scene.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh) m.dispose(); });
  }
}
/** how high each creature carries a crown */
const CROWN: Record<string, number> = Object.fromEntries(Object.values(ENEMIES).map((e) => [e.model, { crab: 27, eel: 16, hermit: 34, nipper: 24, urchin: 32, drift: 27, shieldback: 18, puffer: 31, flounder: 13, mender: 22, sandshark: 30, grey: 43, fishling: 26 }[e.model] ?? 60]));
let glowT: THREE.CanvasTexture | null = null;
function glowTex() { if (!glowT) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,0.9)'); q.addColorStop(0.3, 'rgba(255,255,255,0.38)'); q.addColorStop(0.65, 'rgba(255,255,255,0.09)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); glowT = new THREE.CanvasTexture(c); } return glowT; }

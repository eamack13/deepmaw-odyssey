// Skyward's flight in 3D: the zone's sky and sea (air.ts), its coast (rock.ts, landmarks.ts), and everything on the flight
// plane: the craft, rings, pages, terns, weather, and what reaches out of the water.
// The gameplay plane is z = 0 and the camera is set so that plane maps exactly onto the 2D layer's
// sx(x) = (x − camX)·ppm, sy(y) = waterY − y·ppm. The horizon is dropped below mid-screen by shifting the lens, not by
// tilting the camera, so that mapping stays true. Words and the HUD stay on the 2D canvas on top.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getGL, showGL, sizeGL } from '../../engine/gl';
import { instanceKit } from '../../engine/kit';
import { mulberry32 } from '../../engine/rng';
import type { ZoneDef } from '../../systems/skyward';
import { LOOKS, PersonModel } from './own/nexus-personModel';
import { Clouds, MAX_SHORES, makeSky, Sea, seaHeight, skyPuffs, type Puff } from './air';
import { BOSS_SIZE, bossTexture } from './bossShapes';
import { animateCraft, buildCraft, pageTexture, scarfT, type Craft, type Ups } from './craft';
import { Birds, Particles, SP, Trails, Wakes } from './fx';
import { landmarks, shaftMat, type Piece } from './landmarks';
import { grass, HOME, homeIsland, merged, noise3, rockMat, shade, stack, woodMat } from './rock';
import { makeProp } from './skyModels';
import { SeaSection } from './section';
import { ZONE_LOOKS, type AirLook } from './zoneLooks';
export { buildCraft, scarfT } from './craft';

export const FOV = 22; const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), TAU = Math.PI * 2;
export type Quality = 'low' | 'medium' | 'high';
export type FlightFx = 'ring' | 'lure' | 'paper' | 'skip' | 'splash' | 'boost' | 'flock' | 'grab' | 'launch' | 'loop' | 'goal';
export interface FlightFrame {
  camX: number; ppm: number; Vw: number; Vh: number; wy: number; horizon: number; x: number; y: number; vx: number; vy: number; pitch: number; stick: number; t: number; dt: number;
  tier: number; morph: number; up: Ups; boosts: number; burning: boolean; warn: number; flying: boolean; phase: 'ready' | 'fly' | 'splash' | 'done'; ride: number; quality: Quality; reduced: boolean; craftPx: number;
}
/** fog that lands on the colour the sky has at the horizon (three mixes it in after the output conversion, so it is handed the finished colour) */
export function hazeFog(L: AirLook, D = 0) { const c = new THREE.Color(L.sky[2]).lerp(new THREE.Color(L.sky[1]), 0.25).convertLinearToSRGB(); return Object.assign(new THREE.Fog(0xffffff, D + L.haze[0] * 0.25, D + L.haze[1] * 0.95), { color: c }); }
/** the lights every Skyward scene uses: sky and sea bounce, a key from over your shoulder, and the sun behind as a rim */
export function skyLights(S: THREE.Scene, L: AirLook, keyDir = new THREE.Vector3(30, 80, 90)) {
  const hemi = new THREE.HemisphereLight(L.light.sky, L.light.ground, L.light.hemi), key = new THREE.DirectionalLight(L.light.key, L.light.keyI), rim = new THREE.DirectionalLight(L.light.rim, L.light.rimI);
  key.position.copy(keyDir); rim.position.set(...L.sun).normalize().multiplyScalar(100); rim.position.y = Math.max(rim.position.y, 26); S.add(hemi, key, rim); return { hemi, key, rim };
}
/** what metal and wet things mirror: this sky, once */
export function skyEnvironment(S: THREE.Scene, L: AirLook, k = 0.55) { const s = new THREE.Scene(), sky = makeSky(L); sky.u.uR.value = 0.12; s.add(sky.mesh); const sea = new THREE.Mesh(new THREE.CircleGeometry(20000, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(L.sea[1]).lerp(new THREE.Color(L.sea[0]), 0.4) })); sea.rotation.x = -Math.PI / 2; sea.position.y = -200; s.add(sea); const g = new THREE.PMREMGenerator(getGL().renderer), rt = g.fromScene(s, 0.03, 1, 50000); S.environment = rt.texture; S.environmentIntensity = k; g.dispose(); sky.mesh.geometry.dispose(); return rt; }
/** the Lighthouse, across the water: `lamp` is where its light sits */
export function lighthouse(L: AirLook) {
  const g = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), prof = (p: [number, number][]) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 28);
  const tower = prof([[19, 0], [17, 10], [14, 40], [11.5, 90], [10.5, 118], [14, 122], [14, 125], [9, 125]]), p = tower.getAttribute('position'), c = new Float32Array(p.count * 3), a = new THREE.Color(0xf4ead8), b = new THREE.Color(0xc4574a); for (let i = 0; i < p.count; i++) { const y = p.getY(i), q = y > 118 ? new THREE.Color(0x4a4c66) : y > 36 && y < 92 ? b : a; c.set([q.r, q.g, q.b], i * 3); } tower.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const roof = prof([[11, 141], [10.4, 143], [4, 152], [0.5, 158], [0.4, 166]]); shade(roof, () => 1); g.add(new THREE.Mesh(tower, stone), new THREE.Mesh(roof, new THREE.MeshStandardMaterial({ color: 0x4a4c66, roughness: 0.6, metalness: 0.3 })));
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 15, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c8, fog: false })); lamp.position.y = 133; g.add(lamp);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0.25 + L.night * 0.6 } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float a; varying vec2 u; void main(){ float r = length(u); gl_FragColor = vec4(vec3(1.0, 0.9, 0.66), a * (exp(-r * 5.0) * 1.4 + pow(max(0.0, 1.0 - r), 3.0) * 0.4)); }' })); halo.position.set(0, 133, 12); g.add(halo);
  const foot = new THREE.Mesh(stack(77, [[60, -10], [52, 4], [36, 14], [22, 18]], { rough: 0.5 }), rockMat(L, 34)); g.add(foot); return g;
}
/** a cone of lamplight, soft at the edge and thinning out: apex at the origin, reaching along −y */
export function beamCone(len: number, r: number, a: number) {
  const g = new THREE.CylinderGeometry(1.5, r, len, 40, 1, true); g.translate(0, -len / 2, 0);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: a } }, vertexShader: 'varying float k, e; void main(){ k = 1.0 - uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); e = abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float a; varying float k, e; void main(){ gl_FragColor = vec4(vec3(1.0, 0.92, 0.7), a * pow(e, 2.2) * (0.25 + 0.75 * exp(-k * 2.2))); }' }));
}

/** gold rope: two strands wound round each other, studded where they cross */
function ringGeometry() {
  const gs: THREE.BufferGeometry[] = [], tint = (g: THREE.BufferGeometry, r: number, gg: number, b: number) => { const n = g.getAttribute('position').count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([r, gg, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  for (const ph of [0, Math.PI]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 150 }, (_, i) => { const a = (i / 150) * TAU, q = a * 14 + ph, r = 6.6 + Math.cos(q) * 0.36; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(q) * 0.36); }), true); gs.push(tint(new THREE.TubeGeometry(c, 260, 0.4, 7, true), 1, ph ? 0.86 : 1, ph ? 0.72 : 1)); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, s = new THREE.OctahedronGeometry(i % 2 ? 0.62 : 0.9); s.scale(1, 1, 0.8); s.translate(Math.cos(a) * 6.6, Math.sin(a) * 6.6, 0); const q = s.toNonIndexed(); q.computeVertexNormals(); gs.push(tint(q, 1.6, 0.5, 0.42)); }
  return mergeGeometries(gs.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }), false)!;
}
/** a page torn from a book: ragged edge, a curl in it */
function scrapGeometry() { const g = new THREE.PlaneGeometry(4.2, 5.4, 10, 12), p = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), e = Math.abs(x) > 2 || Math.abs(y) > 2.6 ? (noise3(x * 3, y * 3, 2) - 0.5) * 0.7 : 0; p.setXYZ(i, x + e, y + e, Math.sin(x * 0.8 + y * 0.4) * 0.5 + Math.pow(Math.max(0, x + y - 1.4), 2) * 0.13); } g.computeVertexNormals(); return g; }

export class FlightScene3D {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(FOV, 1.6, 1, 60000); readonly L: AirLook;
  private sky: ReturnType<typeof makeSky>; private sea: Sea; private section: SeaSection; private clouds: Clouds; private pieces: Piece[]; private env: THREE.WebGLRenderTarget; private lights: ReturnType<typeof skyLights>;
  private hold = new THREE.Group(); private craft: Craft | null = null; private craftKey = ''; private shadow: THREE.Mesh; private buoys: THREE.Group[] = []; private lh: THREE.Group; private beam: THREE.Mesh; private lamp: THREE.PointLight;
  /** nothing of the coast's own stands between here and here */ bare: [number, number] | null = null;
  readonly parts: Particles; private trails: Trails; private wakes: Wakes; private terns: Birds; private flash = 0; private nextFlash = 5; private bolt: THREE.Mesh | null = null; private shake = 0; private roll = 0; private beamX = 0; private wind = 0; private skim = 0; private rays: THREE.Mesh | null = null;
  private popped: { x: number; y: number; t: number; lure: boolean }[] = [];
  constructor(readonly Z: ZoneDef, rampH: number, goals: number[], readonly quality: Quality) {
    const S = this.scene, L = (this.L = ZONE_LOOKS[Z.i]), night = L.night > 0.5;
    this.sky = makeSky(L); this.sea = new Sea(L, quality); this.section = new SeaSection(this.sea.u, L.moss, quality === 'low'); this.sea.u.uCut.value = 0; S.add(this.sky.mesh, this.sea.mesh, this.section.mesh); this.clouds = new Clouds(L, skyPuffs(L, Z.i * 977 + 3)); S.add(this.clouds.mesh);
    S.fog = hazeFog(L); this.lights = skyLights(S, L); this.env = skyEnvironment(S, L, night ? 0.9 : 0.55);
    S.add(homeIsland(L, rampH - 3)); this.ramp(rampH); void this.dress(rampH - 3);
    this.pieces = landmarks(Z.idea, L, quality === 'low'); for (const p of this.pieces) S.add(p.o);
    this.lh = lighthouse(L); this.lh.position.set(night ? -520 : -330, 0, -1500); S.add(this.lh); this.beam = beamCone(2600, night ? 105 : 80, night ? 0.5 : 0.1); this.beam.position.copy(this.lh.position).setY(133); this.beam.renderOrder = 3; S.add(this.beam);
    goals.forEach((gx, k) => { const b = this.buoy(k > 0); b.position.set(gx, 0, 0); S.add(b); this.buoys.push(b); });
    if (L.shafts > 0.25 && quality !== 'low') { const g = new THREE.Group(), m = shaftMat(L.glow, 0.1 * L.shafts); for (let i = 0; i < 7; i++) { const q = new THREE.PlaneGeometry(320 + (i % 3) * 220, 5200); q.translate(0, -2600, 0); const o = new THREE.Mesh(q, m); o.rotation.z = -0.95 + i * 0.2; g.add(o); } this.rays = g as unknown as THREE.Mesh; g.renderOrder = -1; S.add(g); }
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0.5 } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float a; varying vec2 u; void main(){ float r = length(u); gl_FragColor = vec4(0.0, 0.03, 0.09, a * smoothstep(1.0, 0.1, r)); }' })); this.shadow.rotation.x = -Math.PI / 2; S.add(this.shadow);
    this.parts = new Particles(quality === 'low' ? 220 : 520); this.trails = new Trails(56, night ? 0xbfd0ff : 0xffffff); this.wakes = new Wakes(50, night ? 0x9ab4e0 : 0xffffff); this.terns = new Birds(80); S.add(this.parts.mesh, this.trails.mesh, this.wakes.mesh, this.terns.mesh, this.hold);
    this.lamp = new THREE.PointLight(0xffe0a8, night ? 900 : 0, 90, 1.7); this.lamp.position.set(6, 10, 16); if (night) S.add(this.lamp);
    const [len, wig] = BOSS_SIZE[Z.boss] ?? [120, 0.5], u = this.sea.u; u.uBoss.value = bossTexture(Z.boss); (u.uBossAt.value as THREE.Vector4).set(200, -80, len, wig);
  }

  /** the ramp: a sway-backed run of planks on posts, a pennant on every other one, lanterns at the lip */
  private ramp(H: number) {
    const S = this.scene, yAt = (u: number) => H + 7 * (1 - u) * (1 - u) - 2 * u * (1 - u) - 0.4, wood = woodMat(0xffd8a8), dark = woodMat(0xa07850), planks: THREE.BufferGeometry[] = [], posts: THREE.BufferGeometry[] = [];
    const box = (l: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.8 + l.length * 0.37, uv.getY(i) * Math.max(w, d) * 0.12 + l.length * 0.21); g.rotateZ(rz); g.translate(x, y, z); l.push(g); };
    for (let i = 0; i < 26; i++) { const u = i / 25, x = -26 + 26.4 * u, s = Math.atan2(yAt(Math.min(1, u + 0.02)) - yAt(Math.max(0, u - 0.02)), 26 * 0.04); box(planks, 1.02, 0.3, 5.6, x, yAt(u), 0, s); if (i % 5 === 0) for (const z of [-2.9, 2.9]) box(posts, 0.42, yAt(u) - H + 5.2, 0.42, x, (yAt(u) + H - 3) / 2 + 0.6, z); }
    for (const z of [-2.9, 2.9]) for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, x = -26 + 26 * u; box(posts, 2.35, 0.24, 0.24, x, yAt(u) + 1.35, z, Math.atan2(yAt(u + 0.03) - yAt(u - 0.03), 26 * 0.06)); }
    S.add(new THREE.Mesh(mergeGeometries(planks, false)!, wood), new THREE.Mesh(mergeGeometries(posts, false)!, dark));
    const flags: THREE.BufferGeometry[] = [], cs = [0xe8584a, 0xffcf4a, 0x4ac0c8, 0xff9ab0]; for (let i = 0; i < 15; i++) for (const z of [-2.9, 2.9]) { const u = (i + 0.5) / 15, x = -26 + 26 * u, y = yAt(u) + 1.3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x - 0.55, y, z, x + 0.55, y, z, x, y - 1.1, z + 0.12], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); const c = new THREE.Color(cs[(i + (z > 0 ? 0 : 2)) % 4]); g.setAttribute('color', new THREE.Float32BufferAttribute([c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b], 3)); flags.push(g); }
    S.add(new THREE.Mesh(mergeGeometries(flags, false)!, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 })));
    const lamps = merged([-2.9, 2.9].map((z) => { const g = new THREE.SphereGeometry(0.6, 12, 9); g.translate(0.2, yAt(1) + 2.6, z); return shade(g, () => 1); })); S.add(new THREE.Mesh(lamps, new THREE.MeshBasicMaterial({ color: 0xffdf90 })));
  }
  private buoy(gold: boolean) {
    const b = new THREE.Group(), c = gold ? 0xf0b83a : 0xe0493c, red = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: gold ? 0.7 : 0.05 }), white = new THREE.MeshStandardMaterial({ color: 0xfff6e6, roughness: 0.5 }), lathe = (p: [number, number][], m: THREE.Material) => b.add(new THREE.Mesh(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 28), m));
    lathe([[0, -2], [3.4, -1.2], [3.9, 0.2], [3.5, 1.3], [2.6, 1.9]], red); lathe([[2.6, 1.9], [2.35, 3.4]], white); lathe([[2.35, 3.4], [1.9, 5.6], [1.1, 6.4], [0, 6.5]], red); lathe([[4.05, -0.5], [4.25, 0], [4.05, 0.5]], white);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 11, 8), white); mast.position.y = 11.5; b.add(mast); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10), new THREE.MeshBasicMaterial({ color: gold ? 0xffe08a : 0xffa890 })); lamp.position.y = 17.4; b.add(lamp);
    const f = new THREE.PlaneGeometry(6.4, 3.6, 14, 4), p = f.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 6.4 + 0.5; p.setY(i, p.getY(i) * (1 - u * 0.35)); } f.translate(3.2, 14.6, 0); const m = new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 }); m.onBeforeCompile = (sh) => { sh.uniforms.uT = scarfT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += sin(uT * 7.0 - position.x * 1.4) * position.x * 0.13;'); }; b.add(new THREE.Mesh(f, m)); return b;
  }
  /** palms, bushes, flowers and Pip's leftovers on the island */
  private async dress(H: number) {
    const S = this.scene, R = mulberry32(8), put = async (n: string, size: number, x: number, y: number, z: number) => { const o = await makeProp(n, size); o.position.set(x, y, z); o.rotation.y = R() * 6.28; S.add(o); }, jobs: Promise<unknown>[] = [];
    for (const [x, z, s] of [[-12, -26, 17], [-33, -42, 22], [-47, -15, 19], [-60, -52, 23], [-76, -22, 20], [-96, -44, 22]]) jobs.push(put(['palm1', 'palm2', 'palm3'][Math.floor(R() * 3)], s, x, H + 0.6, z));
    jobs.push(put('barrel', 2.6, -31, H + 0.7, 6), put('barrel', 2.6, -34, H + 0.7, 5), put('chest', 3, -38, H + 0.7, -4));
    const spots = (n: number, lo: number, hi: number) => { const ms: THREE.Matrix4[] = []; for (let i = 0; i < n; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.86, x = HOME.cx + Math.cos(a) * r * HOME.rx, z = HOME.cz + Math.sin(a) * r * HOME.rz; if (Math.abs(z) < 4.5 && x > -32) continue; const s = lo + R() * (hi - lo); ms.push(new THREE.Matrix4().compose(new THREE.Vector3(x, H + 0.6, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(s, s, s))); } return ms; };
    const kit = (name: string, ms: THREE.Matrix4[], c: number | null) => instanceKit('nature', name, 'iron', ms, { shadows: false, vary: 0.2 }).then((o) => { o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { const mm = (m.material as THREE.MeshStandardMaterial).clone(); if (c !== null) mm.color.setHex(c); mm.side = THREE.DoubleSide; m.material = mm; } }); S.add(o); });
    const green = new THREE.Color(this.L.moss).lerp(new THREE.Color(0x5a9a34), 0.5).getHex(); S.add(grass(spots(this.quality === 'low' ? 120 : 420, 4, 8), 0x3d6a1c, 0xa8d050, scarfT)); jobs.push(kit('plant_bushDetailed', spots(16, 4, 8), green), kit('flower_yellowA', spots(26, 4, 6), null));
    await Promise.all(jobs).catch((e) => console.warn(String(e)));
  }

  // ------------------------------------------------------------ weather
  private front: Clouds | null = null; private rain: { m: THREE.Mesh; x0: number; x1: number }[] = []; private draftU = { uT: { value: 0 }, c: { value: new THREE.Color() } }; private storms: { x0: number; x1: number; wind: number }[] = [];
  /** storm fronts: a shelf of dark cloud with rain under it. Updrafts: warm air streaming up from the water, carrying motes */
  weather(storms: { x0: number; x1: number; wind: number }[], drafts: { x: number; w: number; h: number }[]) {
    const S = this.scene, R = mulberry32(17); this.storms = storms; this.drafts = drafts;
    if (storms.length) {
      const P: Puff[] = []; for (const q of storms) for (let x = q.x0 - 30; x < q.x1 + 30; x += 21) for (let k = 0; k < 3; k++) P.push({ x: x + R() * 16, y: 4 + k * 9 + R() * 10, z: 5 - k * 26 - R() * 8, w: 88 + R() * 60 + k * 20, cell: Math.floor(R() * 4), flip: R() < 0.5, a: k ? 0.96 : 0.75, far: 0, dark: 0.75 });
      this.front = new Clouds(this.L, P, true); this.front.mesh.renderOrder = 3; S.add(this.front.mesh);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: this.draftU.uT }, vertexShader: 'attribute float wind; varying vec2 u; varying vec3 w; varying float k; void main(){ u = uv; k = wind; w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
        fragmentShader: `uniform float uT; varying vec2 u; varying vec3 w; varying float k; float h(float n){ return fract(sin(n * 91.7) * 43758.5); }
          float drops(vec2 p, float s, float v, float seed){ p.x += p.y * k * 0.035; float c = floor(p.x * s), r = h(c + seed), f = fract(p.x * s) - 0.5, y = fract(p.y * (0.035 + r * 0.02) + uT * v * (0.8 + r * 0.4) + r * 7.0); return smoothstep(0.16, 0.0, abs(f + (r - 0.5) * 0.5)) * smoothstep(0.0, 0.12, y) * smoothstep(0.34, 0.12, y); }
          void main(){ float side = smoothstep(0.0, 0.12, u.x) * smoothstep(1.0, 0.88, u.x); float veil = 0.16 + 0.1 * sin(w.x * 0.11 - uT + w.y * 0.02); float d = drops(w.xy, 1.5, 3.4, 1.0) * 0.5 + drops(w.xy, 0.8, 2.6, 9.0) * 0.45; gl_FragColor = vec4(mix(vec3(0.42, 0.45, 0.6), vec3(0.82, 0.86, 1.0), clamp(d * 1.6, 0.0, 1.0)), side * (veil + d * 0.6)); }` });
      for (const q of storms) for (const z of [-14, 9]) { const w = q.x1 - q.x0 + 40, g = new THREE.PlaneGeometry(w, 1); g.setAttribute('wind', new THREE.Float32BufferAttribute(new Array(4).fill(q.wind), 1)); const o = new THREE.Mesh(g, m); o.position.set((q.x0 + q.x1) / 2, 0, z); o.renderOrder = z > 0 ? 5 : 2; o.frustumCulled = false; S.add(o); this.rain.push({ m: o, x0: q.x0, x1: q.x1 }); }
      this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xf4f0ff, fog: false, transparent: true, side: THREE.DoubleSide })); this.bolt.visible = false; this.bolt.frustumCulled = false; S.add(this.bolt);
    }
    this.draftU.c.value.set(this.L.night > 0.5 ? '#a8c0ff' : '#fff2d8');
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.draftU, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u = uv; w = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w,1.0); }',
      fragmentShader: `uniform float uT; uniform vec3 c; varying vec2 u; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float side = sin(u.x * 3.14159), up = (1.0 - smoothstep(0.4, 1.0, u.y)) * smoothstep(0.0, 0.05, u.y), x = w.x + sin(w.y * 0.07 + uT * 0.8) * 3.0;
          float q = n(vec2(x * 0.34, w.y * 0.035 - uT * 0.9)) * 0.6 + n(vec2(x * 0.9, w.y * 0.08 - uT * 1.7)) * 0.4; float a = side * side * up * (0.07 + 0.5 * smoothstep(0.48, 0.86, q)); gl_FragColor = vec4(c, a); }` });
    for (const d of drafts) { const o = new THREE.Mesh(new THREE.PlaneGeometry(d.w * 1.5, d.h), m); o.position.set(d.x + d.w / 2, d.h / 2, -2); o.renderOrder = 1; S.add(o); }
  }
  private drafts: { x: number; w: number; h: number }[] = [];
  private strike(cx: number) {
    const x0 = cx + (Math.random() - 0.3) * 900, z = -700 - Math.random() * 500, P: number[] = [], seg = (x: number, y: number, w: number, n: number) => { let a = x, b = y; for (let i = 0; i < n && b > 0; i++) { const na = a + (Math.random() - 0.5) * 46, nb = b - 22 - Math.random() * 20, w2 = w * 0.92; P.push(a - w, b, z, a + w, b, z, na - w2, nb, z, a + w, b, z, na + w2, nb, z, na - w2, nb, z); if (Math.random() < 0.22 && w > 1.2) seg(na, nb, w * 0.45, 5); a = na; b = nb; w = w2; } }; seg(x0, 420, 3, 18); this.bolt!.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.bolt!.geometry = g;
  }

  /** what reaches up out of the sea: kelp with leaves, pale arms with suckers; both sway in the shader */
  private reachM: THREE.Group[] = [];
  reach(list: { x: number; kind: string; ph: number }[], tops: number[]) {
    if (!this.reachM.length) {
      const sway = (m: THREE.MeshStandardMaterial) => { m.onBeforeCompile = (sh) => { sh.uniforms.uT = scarfT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 o = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float k = position.y; transformed.x += sin(uT * 2.0 + k * 6.0 + o.x) * k * 2.6; transformed.z += cos(uT * 1.6 + k * 5.0 + o.x) * k * 2.0; }'); }; return m; };
      const kelp = sway(new THREE.MeshStandardMaterial({ color: 0x6a8a26, roughness: 0.45, side: THREE.DoubleSide })), leaf = sway(new THREE.MeshStandardMaterial({ color: 0x9ab83a, roughness: 0.45, side: THREE.DoubleSide, emissive: 0x3a4a08, emissiveIntensity: 0.35 }));
      const arm = sway(new THREE.MeshStandardMaterial({ color: 0xe0c8f0, roughness: 0.22 })), cup = sway(new THREE.MeshStandardMaterial({ color: 0xffeaf4, roughness: 0.3 }));
      const stem = new THREE.CylinderGeometry(0.35, 0.8, 1, 8, 24); stem.translate(0, 0.5, 0); const limb = new THREE.CylinderGeometry(0.3, 2.1, 1, 16, 32); limb.translate(0, 0.5, 0);
      const many = (n: number, f: (i: number) => THREE.BufferGeometry) => mergeGeometries(Array.from({ length: n }, (_, i) => f(i)), false)!;
      const leaves = many(20, (i) => { const q = new THREE.PlaneGeometry(5.2, 0.075, 6, 1), p = q.getAttribute('position') as THREE.BufferAttribute; for (let v = 0; v < p.count; v++) { const u = (p.getX(v) + 2.6) / 5.2; p.setY(v, p.getY(v) * Math.sin(Math.max(0.06, Math.min(0.97, u)) * Math.PI) - u * u * 0.05 + u * 0.03); } q.translate(2.6, 0, 0); q.rotateY(i * 2.4); q.translate(0, 0.1 + i * 0.045, 0); return q; });
      const cups = many(26, (i) => { const u = 0.05 + (i >> 1) * 0.07, w = 2.1 - 1.8 * u, q = new THREE.TorusGeometry(0.42 * (1.1 - u * 0.7), 0.13, 6, 14); q.scale(1, 0.05, 1); q.translate((i & 1 ? 1 : -1) * w * 0.42, u, w * 0.88); return q; });
      for (const q of list) { const g = new THREE.Group(); for (const [ge, m] of (q.kind === 'kelp' ? [[stem, kelp], [leaves, leaf]] : [[limb, arm], [cups, cup]]) as [THREE.BufferGeometry, THREE.Material][]) { const o = new THREE.Mesh(ge, m); o.frustumCulled = false; g.add(o); } g.position.set(q.x, -1, 0); this.scene.add(g); this.reachM.push(g); }
    }
    this.reachM.forEach((g, i) => { const was = g.visible; g.visible = tops[i] > 0.5; if (g.visible) { g.scale.y = tops[i] + 1; if (!was && list[i].kind === 'arm') { this.wakes.add(g.position.x, 0, 5, 2.4, 2.6); this.spray(g.position.x, 0.4, 14, 1); } } });
  }

  // ------------------------------------------------------------ rings, pages, birds
  private rings: THREE.InstancedMesh | null = null; private film: THREE.InstancedMesh | null = null; private lures: THREE.InstancedMesh | null = null; private paper: THREE.InstancedMesh | null = null; private filmU = { uT: { value: 0 } };
  pickups(rings: { x: number; y: number; taken: boolean; lure?: boolean }[], scraps: { x: number; y: number; ph: number; taken: boolean }[], t: number, cx: number, D: number, next: number) {
    const night = this.L.night > 0.5, mk = (geo: THREE.BufferGeometry, m: THREE.Material, n: number) => { const q = new THREE.InstancedMesh(geo, m, Math.max(1, n)); q.frustumCulled = false; this.scene.add(q); return q; };
    if (!this.rings) {
      const geo = ringGeometry(), gold = new THREE.MeshStandardMaterial({ color: 0xffc23a, vertexColors: true, metalness: 0.62, roughness: 0.24, emissive: 0xffa020, emissiveIntensity: night ? 1.1 : 0.42 }); gold.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor;'); };
      this.rings = mk(geo, gold, rings.length); this.lures = mk(geo, new THREE.MeshStandardMaterial({ color: 0xb8d8ff, vertexColors: true, emissive: 0x4a9cff, emissiveIntensity: 1.5, roughness: 0.3 }), rings.length);
      this.film = mk(new THREE.CircleGeometry(6.3, 36), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.filmU, vertexShader: 'varying vec2 u; varying float s; void main(){ u = position.xy / 6.3; vec4 w = instanceMatrix * vec4(position, 1.0); s = instanceMatrix[3].x; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform float uT; varying vec2 u; varying float s; void main(){ float r = length(u), a = atan(u.y, u.x); float q = 0.5 + 0.5 * sin(a * 3.0 + r * 9.0 - uT * 2.6 + s); vec3 c = 0.55 + 0.45 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + r * 0.7 + a * 0.16 + uT * 0.12)); float e = pow(r, 3.0) * 0.32 + q * 0.09 + smoothstep(0.02, 0.0, abs(fract(uT * 0.32 + s * 0.013) * 2.6 - 0.8 - (u.x + u.y) * 0.5) - 0.04) * 0.25; gl_FragColor = vec4(mix(c, vec3(1.0, 0.86, 0.5), 0.45), e * (1.0 - smoothstep(0.96, 1.0, r))); }' }), rings.length); this.film.renderOrder = 2;
      this.paper = mk(scrapGeometry(), new THREE.MeshStandardMaterial({ map: pageTexture(), side: THREE.DoubleSide, roughness: 0.8, emissive: 0xfff2d8, emissiveMap: pageTexture(), emissiveIntensity: night ? 0.75 : 0.28 }), scraps.length);
    }
    this.filmU.uT.value = t; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), K = new THREE.Vector3(), C = new THREE.Color(); let a = 0, b = 0, c = 0;
    const face = (x: number, k: number) => Q.setFromEuler(E.set(0, 1.0 - Math.atan((x - cx) / D) + Math.sin(t * 1.6 + x) * 0.08 + k, 0));
    for (const r of rings) { if (r.taken) continue; const lead = Math.abs(r.x - next) < 0.01 ? 1 + 0.06 * Math.sin(t * 7) : 1; M.compose(P.set(r.x, r.y, 0), face(r.x, 0), K.setScalar(lead)); if (r.lure) { this.lures!.setMatrixAt(b++, M); continue; } if (night) { const q = 0.22 + 1.5 * Math.exp(-(((r.x - this.beamX) / 75) ** 2)) + 0.7 * Math.exp(-(((r.x - this.hold.position.x) / 60) ** 2)); this.rings.setColorAt(a, C.setScalar(Math.min(1.6, q))); } this.film!.setMatrixAt(a, M); this.rings.setMatrixAt(a++, M); }
    const solid = a; for (const q of this.popped) { const u = q.t / 0.32; if (u < 1) { M.compose(P.set(q.x, q.y, 0), face(q.x, u * 5), K.setScalar((1 + u * 0.5) * (1 - u * u))); if (a < rings.length) { if (night) this.rings.setColorAt(a, C.setScalar(1.6)); this.rings.setMatrixAt(a++, M); } } }
    for (const s of scraps) { if (s.taken) continue; Q.setFromEuler(E.set(Math.sin(t * 1.4 + s.ph) * 0.5, Math.sin(t * 1.1 + s.ph * 2) * 0.9, Math.sin(t * 1.9 + s.ph) * 0.35 - 0.2)); M.compose(P.set(s.x, s.y + Math.sin(t * 2 + s.ph), 0), Q, K.setScalar(1.12)); this.paper!.setMatrixAt(c++, M); }
    for (const [m, n] of [[this.rings, a], [this.film, solid], [this.lures, b], [this.paper, c]] as [THREE.InstancedMesh, number][]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  /** terns: each flock a loose arrowhead; the ones carrying you close in under the wings and beat harder */
  birds(flocks: { x: number; y: number; ph: number; k: number }[], t: number, camX: number, width: number) {
    const b = this.terns; b.begin(t);
    for (const f of flocks) for (let i = 0; i < 11; i++) { const row = Math.ceil(i / 2), s = i % 2 ? 1 : -1, q = f.k, wob = Math.sin(t * 1.1 + i * 2 + f.ph), x = f.x - row * (5.4 - q * 1.6) + 7 * (1 - q) + wob * 1.2 + q * 9, y = f.y + s * row * (2.4 - q * 1.1) + wob * 0.9 - q * 5.5, z = s * row * (4.2 + q * 1.2) - 2; b.put(x, y, z, 5.6, Math.sin(t + i) * 0.06 - 0.25, 0.08 + q * 0.12, 0.42 + s * 0.08, i * 1.9 + f.ph, (7 + q * 7 + (i % 3)) * 1.0); }
    // and a few with nowhere to be, wheeling further out
    const span = width * 3 + 400; for (let i = 0; i < 9; i++) { const z = -60 - i * 34, x0 = i * 211 + t * (5 + (i % 3) * 2), x = x0 + span * Math.floor((camX - x0) / span + 0.5), a = t * 0.3 + i * 2.1; b.put(x + Math.cos(a) * 22, 34 + i * 11 + Math.sin(a * 1.3) * 7, z, 5.5, -a % TAU, 0, 0.5, i * 3.1, 4 + (i % 4)); } b.end();
  }

  /** Cass, standing on a midnight-blue glider like it is nothing */
  private rivalG: THREE.Group | null = null; private rivalP: PersonModel | null = null; private rivalT = new Trails(40, 0xbfc8ff);
  private echoG: THREE.Object3D | null = null; private echoM: THREE.MeshBasicMaterial | null = null;
  /** you, on another flight: pale gold, a little further off, and never in the way */
  echo(e: { x: number; y: number; vx: number; vy: number } | null, s: number, a: number) {
    if (!e || a <= 0) { if (this.echoG) this.echoG.visible = false; return; }
    if (!this.echoG) { const m = this.echoM = new THREE.MeshBasicMaterial({ color: '#ffc452', transparent: true, opacity: 0.5, depthWrite: false }); this.echoG = buildCraft(0, -1, {}).g; this.echoG.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.material = m; q.castShadow = false; } }); this.scene.add(this.echoG); }
    this.echoG.visible = true; this.echoM!.opacity = 0.55 * a; this.echoG.scale.setScalar(s); this.echoG.position.set(e.x, e.y, -5); this.echoG.rotation.set(0.2, 0, Math.max(-0.9, Math.min(0.9, Math.atan2(e.vy, Math.max(4, e.vx)) * 0.8)));
  }
  rival(x: number, y: number, s: number, t: number, dt: number) {
    if (!this.rivalG) {
      this.rivalG = buildCraft(2, -1, { dye: [0x2f3f78, 0xe8ecff], up: { wings: 6, body: 6, glider: 4 } }).g; const c = new PersonModel({ ...LOOKS.cass, helmetUnderArm: false }, 'cass'); this.rivalP = c;
      const h = new THREE.Group(); h.add(c.group); h.scale.setScalar(0.3); h.rotation.y = Math.PI / 2 - 0.5; h.position.set(-0.03, 0.08, 0); this.rivalG.add(h); this.scene.add(this.rivalG, this.rivalT.mesh);
    }
    this.rivalG.scale.setScalar(s); this.rivalG.position.set(x, y, -9); this.rivalG.rotation.set(0.34 + Math.sin(t * 1.3) * 0.07, -0.18, 0.05 + Math.sin(t * 0.8) * 0.05); this.rivalG.updateMatrixWorld(true);
    this.rivalT.push(this.rivalG.localToWorld(new THREE.Vector3(-0.2, 0.2, 0.8)), this.rivalG.localToWorld(new THREE.Vector3(-0.2, 0.2, -0.8)), 0.7); this.rivalT.update(s * 0.025);
    if (this.rivalP!.ready) this.rivalP!.update(dt, false);
  }

  // ------------------------------------------------------------ feedback
  private spray(x: number, y: number, n: number, k: number, vx = 0) { const col = this.L.night > 0.5 ? 0xa8d0f0 : 0xffffff; for (let i = 0; i < n; i++) { const a = Math.PI * (0.12 + Math.random() * 0.76), v = (9 + Math.random() * 17) * k; this.parts.add({ x: x + (Math.random() - 0.5) * 3, y, z: (Math.random() - 0.5) * 4, vx: Math.cos(a) * v * 0.7 + vx, vy: Math.sin(a) * v, vz: (Math.random() - 0.5) * 9 * k, life: 0.7 + Math.random() * 0.8, size: 0.35 + Math.random() * 0.75, col, a: 0.95, kind: SP.drop, g: 26, drag: 0.4, stretch: 1.6 }); } for (let i = 0; i < n / 5; i++) this.parts.add({ x: x + (Math.random() - 0.5) * 5, y: y + 1, vx: vx * 0.5 + (Math.random() - 0.5) * 8, vy: 4 + Math.random() * 8 * k, life: 0.8 + Math.random() * 0.6, size: 4 + Math.random() * 5 * k, grow: 1.3, col, a: 0.34, kind: SP.puff, drag: 2, spin: 0.6 }); }
  /** something happened: `s` is the size of the craft in metres */
  event(kind: FlightFx, x: number, y: number, s: number, reduced: boolean) {
    const p = this.parts, burst = (n: number, cols: number[], v: number, size: number, k: number, life = 0.8) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.4, q = v * (0.6 + Math.random() * 0.7); p.add({ x, y, vx: Math.cos(a) * q * 0.7, vy: Math.sin(a) * q, life: life * (0.6 + Math.random() * 0.7), size: size * (0.6 + Math.random() * 0.8), col: cols[i % cols.length], kind: k, drag: 2.6, spin: 4, add: k === SP.paper ? 0 : 0.9 }); } }, kick = (k: number) => { if (!reduced) this.shake = Math.max(this.shake, k); };
    if (kind === 'ring') { this.popped.push({ x, y, t: 0, lure: false }); burst(16, [0xffe08a, 0xffc040, 0xfff6d8], 26, 2.1, SP.star); p.add({ x, y, life: 0.45, size: 12, grow: 1.6, col: 0xffe6a0, a: 0.8, kind: SP.ring, add: 0.8 }); }
    else if (kind === 'lure') { burst(18, [0x8fc0ff, 0xd8ecff], 22, 1.9, SP.dot); kick(0.7); }
    else if (kind === 'paper') { burst(7, [0xfffaf0, 0xf0e4c8], 12, 1.5, SP.paper, 0.9); burst(5, [0xffffff], 9, 1.5, SP.star, 0.5); }
    else if (kind === 'skip') { this.spray(x, 0.4, 34, 1, 14); this.wakes.add(x, 0, 7, 2.2, 2.4); this.wakes.add(x + 6, 0, 4, 1.6, 2.2); kick(0.45); }
    else if (kind === 'splash') { this.spray(x, 0.4, 90, 1.7, 5); for (let i = 0; i < 4; i++) this.wakes.add(x + (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 4, 7 + i * 3, 2.6 + i * 0.4, 2.6); for (let i = 0; i < 9; i++) p.add({ x, y: 2, vx: (Math.random() - 0.4) * 26, vy: 16 + Math.random() * 14, life: 2.2, size: 2, col: 0xfffaf0, kind: SP.paper, g: 9, drag: 1.3, spin: 5 }); kick(1.1); }
    else if (kind === 'boost') { for (let i = 0; i < 26; i++) p.add({ x: x - s * 0.3 - Math.random() * 4, y: y + (Math.random() - 0.5) * 3, vx: -14 - Math.random() * 26, vy: (Math.random() - 0.5) * 12, life: 0.6 + Math.random() * 0.7, size: 3 + Math.random() * 4, grow: 1.4, col: [0xff9ab4, 0xffd890, 0xffffff][i % 3], a: 0.7, kind: SP.puff, drag: 2.2, spin: 1.4 }); p.add({ x: x - s * 0.2, y, life: 0.5, size: 9, grow: 3, col: 0xffd8e0, a: 0.9, kind: SP.ring, add: 0.7 }); if (!reduced) this.roll = TAU; kick(0.6); }
    else if (kind === 'flock') burst(14, [0xffffff, 0xe8eef6], 14, 1.3, SP.paper, 1.4);
    else if (kind === 'loop') { burst(20, [0xffd070, 0xff9a70, 0xffffff], 30, 1.9, SP.star, 1); }
    else if (kind === 'goal') { burst(36, [0xff7a5a, 0xffd060, 0x5ad0d8, 0xffffff], 36, 1.9, SP.paper, 1.8); burst(16, [0xfff0b0], 26, 2.4, SP.star, 1.1); }
    else if (kind === 'grab') { this.spray(x, y * 0.4, 18, 0.8); kick(0.5); }
    else if (kind === 'launch') { for (let i = 0; i < 22; i++) p.add({ x: x - 4 - Math.random() * 12, y: y - 2 + Math.random() * 1.5, z: (Math.random() - 0.5) * 5, vx: -6 - Math.random() * 12, vy: Math.random() * 5, life: 0.8 + Math.random() * 0.7, size: 2.4 + Math.random() * 3, grow: 1.6, col: 0xf6ecd8, a: 0.5, kind: SP.puff, drag: 2, spin: 1 }); kick(0.35); }
  }

  /** Draw the 3D layer for this frame. */
  render(o: FlightFrame) {
    const { renderer } = getGL(); showGL(true); renderer.shadowMap.enabled = false; const aspect = sizeGL(o.quality), L = this.L, night = L.night > 0.5, dt = Math.min(0.05, Math.max(0, o.dt));
    const Hm = o.Vh / o.ppm, D = Hm / 2 / TAN, cx = o.camX + o.Vw / 2 / o.ppm, cy = (o.wy - o.horizon) / o.ppm, c = this.cam;
    this.shake = Math.max(0, this.shake - dt * 2.2); const sh = o.reduced ? 0 : this.shake * this.shake * Hm * 0.012;
    c.aspect = aspect; c.near = Math.max(0.5, D * 0.02); c.far = D + 60000; c.setViewOffset(o.Vw, o.Vh, 0, o.Vh / 2 - o.horizon, o.Vw, o.Vh); c.updateProjectionMatrix();
    c.position.set(cx + Math.sin(o.t * 61) * sh, cy + Math.cos(o.t * 53) * sh, D); c.rotation.set(0, 0, 0); c.updateMatrixWorld(true);
    // lightning, when the sky is in the mood
    this.flash = Math.max(0, this.flash - dt * 2.6); if (this.bolt) { if (o.t > this.nextFlash) { this.nextFlash = o.t + 5 + Math.random() * 8; this.strike(cx); this.flash = o.reduced ? 0.25 : 0.85; } this.bolt.visible = this.flash > 0.12; (this.bolt.material as THREE.MeshBasicMaterial).opacity = Math.min(1, this.flash * 1.6); } const fl = this.flash * (0.75 + 0.25 * Math.sin(o.t * 70));
    this.sky.mesh.position.copy(c.position); this.sky.u.uT.value = o.t; this.sky.u.uFlash.value = fl * 0.35; this.lights.hemi.intensity = L.light.hemi + fl * 1.5;
    { const fog = this.scene.fog as THREE.Fog; fog.near = D + L.haze[0] * 0.25; fog.far = D + L.haze[1] * 0.95; }
    this.clouds.update(o.t, c.position, fl); const top = cy + (o.horizon / o.ppm); this.front?.update(o.t, c.position, fl, Math.max(70, top - 26)); for (const q of this.rain) { q.m.scale.y = Math.max(90, top) + 20; q.m.position.y = q.m.scale.y / 2; }
    this.draftU.uT.value = o.t; if (this.rays) { const sun = new THREE.Vector3(...L.sun).normalize(); this.rays.position.copy(c.position).addScaledVector(sun, 2600); }
    // the coast slides by; each piece returns only once it has left the screen
    const shores: [number, number, number, number][] = [[HOME.cx, HOME.cz, HOME.rx * 0.97, HOME.rz * 0.97]]; for (const p of this.pieces) { const x = p.x + p.span * Math.floor((cx - p.x) / p.span + 0.5); p.o.position.x = x; p.o.visible = !(this.bare && x > this.bare[0] && x < this.bare[1]) && x + p.span > cx && Math.abs(x - cx) < (o.Vw / o.ppm / 2) * ((D - p.z) / D) + 260 + (p.foot?.[0] ?? 80); if (p.o.visible && p.foot) shores.push([x, p.z, p.foot[0], p.foot[1]]); }
    if (cx - o.Vw / o.ppm > HOME.cx + HOME.rx + 200) shores.shift(); const far = shores.slice(0, MAX_SHORES); this.sea.shores.forEach((v, i) => (far[i] ? v.set(...far[i]) : v.set(0, 0, 0, 0)));
    // the thing below keeps pace with you, sometimes sinking out of sight
    { const u = this.sea.u, at = u.uBossAt.value as THREE.Vector4, big = at.z; at.x += (cx + Math.sin(o.t * 0.13) * o.Vw / o.ppm * 0.3 - at.x) * Math.min(1, dt * 0.5) + dt * 3; if (Math.abs(at.x - cx) > 900) at.x = cx - 200; at.y = -big * 0.1 - 12 - Math.sin(o.t * 0.11) * 6; u.uBossK.value = 0.86 * THREE.MathUtils.smoothstep(Math.sin(o.t * 0.21 - 0.9) + (this.Z.boss === 'leviathan' ? 0.7 : 0.35), -0.3, 0.5); }
    // the Lighthouse sweeps; at night its beam is what you fly by
    { const half = o.Vw / o.ppm / 2; this.beamX = night ? cx + Math.sin(o.t * 0.5) * half * 0.95 : cx + Math.sin(o.t * 0.35) * 2400; const from = this.beam.position, to = new THREE.Vector3(this.beamX, night ? 26 : 200, night ? 0 : -400), d = to.sub(from).normalize(); this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d); (this.sea.u.uBeam.value as THREE.Vector3).set(this.beamX, 46, night ? 0.75 : 0); }
    this.sea.update({ t: o.t, cam: c.position, flash: fl }, c);
    this.section.update(cx, o.Vw / o.ppm, (o.wy - o.Vh) / o.ppm, o.ppm);
    const wave = L.wave, sy = (x: number, z: number) => seaHeight(x, z, o.t, wave);
    for (const b of this.buoys) { const x = b.position.x; b.position.y = sy(x, 0) * 0.8; b.rotation.z = Math.sin(o.t * 1.3 + x) * 0.08; b.rotation.x = Math.sin(o.t * 0.9 + x) * 0.05; }

    // --- the craft: close to a constant size on screen, tipped toward you so you see its wings, leaning into the stick
    const key = `${o.tier}:${o.morph}:${JSON.stringify(o.up)}`; if (key !== this.craftKey) { if (this.craft) this.hold.remove(this.craft.g); this.craft = buildCraft(o.tier, o.morph, { up: o.up }); this.hold.add(this.craft.g); this.craftKey = key; this.trails.clear(); }
    const cr = this.craft!, s = o.craftPx / o.ppm, h = this.hold; h.visible = o.flying; h.scale.setScalar(s); h.position.set(o.x, o.y + s * 0.05, 0); scarfT.value = o.t;
    this.roll = Math.max(0, this.roll - dt * 10); h.rotation.set(0.24 + Math.sin(o.t * 1.7) * 0.05, -0.1, o.pitch); cr.g.rotation.x = this.roll + o.stick * -0.16 + Math.sin(o.t * 38) * 0.07 * (o.reduced ? 0.3 : 1) * o.warn; animateCraft(cr, o.t, dt);
    cr.flame.visible = o.burning; if (o.burning) cr.flame.scale.setScalar(0.9 + Math.random() * 0.3); cr.charges.forEach((q, i) => (q.visible = i < o.boosts)); h.updateMatrixWorld(true);
    if (night) { this.lamp.position.set(o.x + 7, o.y + 9, 18); this.lamp.intensity = 900 + 1700 * Math.exp(-(((o.x - this.beamX) / 60) ** 2)); this.lights.key.intensity = L.light.keyI; }
    const v = Math.hypot(o.vx, o.vy), fly = o.phase === 'fly', unit = 6 / o.ppm; if (o.flying && fly) this.trails.push(cr.g.localToWorld(cr.tips[0].clone()), cr.g.localToWorld(cr.tips[1].clone()), Math.min(1, Math.max(0.12, (v - 12) / 26) + Math.abs(o.stick) * 0.35)); else if (!o.flying) this.trails.clear(); this.trails.update(s * 0.02);
    if (o.burning) { const q = cr.g.localToWorld(new THREE.Vector3(-0.45, -0.13, 0)); for (let i = 0; i < 2; i++) this.parts.add({ x: q.x, y: q.y, vx: -o.vx * 0.2 - 8 - Math.random() * 8, vy: (Math.random() - 0.5) * 6, life: 0.7 + Math.random() * 0.5, size: s * 0.1, grow: 2.4, col: i ? 0xffc890 : 0xf0e8e8, a: 0.42, kind: SP.puff, drag: 1.6, spin: 1 }); if (Math.random() < 0.5) this.parts.add({ x: q.x, y: q.y, vx: -20, vy: (Math.random() - 0.5) * 16, life: 0.5, size: 0.9, col: 0xffd070, kind: SP.dot, add: 1, g: 8 }); }
    // wind you can see: long pale strokes that thicken with speed
    this.wind += fly && !o.reduced ? dt * Math.max(0, v - 15) * 0.9 : 0; while (this.wind > 1) { this.wind -= 1; const Vm = o.Vw / o.ppm, a = Math.atan2(o.vy, o.vx), px = o.x + (Math.random() * 0.75 - 0.1) * Vm, py = o.y + (Math.random() - 0.5) * Hm * 0.8, z = -12 + Math.random() * 26; if (py > 3) this.parts.add({ x: px, y: py, z, vx: -Math.cos(a) * v * 1.4, vy: -Math.sin(a) * v * 1.4, life: 0.35 + Math.random() * 0.25, size: 0.5 * unit, col: night ? 0xaac0ff : 0xffffff, a: 0.5, kind: SP.dot, stretch: 26 + v * 0.7 }); }
    // skimming: a rooster tail and a white line on the water
    const under = o.y - sy(o.x, 0); if (o.flying && fly && under < 6 && o.vx > 8) { this.skim += dt * o.vx * 2.6; while (this.skim > 2.4) { this.skim -= 2.4; this.wakes.add(o.x - s * 0.2, (Math.random() - 0.5) * 1.4, 1.6 + Math.random(), 1.5, 2.2, 1.9, Math.min(1, (6 - under) / 4)); if (under < 4) this.spray(o.x - s * 0.25, 0.3, 2, 0.45, o.vx * 0.5); } }
    { const H = Math.max(0, o.y), m = (this.shadow.material as THREE.ShaderMaterial).uniforms.a; this.shadow.visible = o.flying && H < 110; this.shadow.position.set(o.x + H * 0.12, sy(o.x, 0) + 0.3, -H * 0.1); this.shadow.scale.set(s * (1.1 + H * 0.012), s * (1.3 + H * 0.016), 1); m.value = 0.5 * Math.max(0, 1 - H / 110) * (night ? 0.6 : 1); }
    for (const d of this.drafts) if (Math.abs(d.x + d.w / 2 - cx) < o.Vw / o.ppm && Math.random() < dt * 9) this.parts.add({ x: d.x + d.w * (0.15 + Math.random() * 0.7), y: 1 + Math.random() * d.h * 0.3, z: (Math.random() - 0.5) * 8, vx: Math.sin(o.t + d.x) * 2, vy: 24 + Math.random() * 16, life: 1.6 + Math.random(), size: 0.9 * unit, col: night ? 0xa8d8ff : 0xffe6a8, a: 0.85, kind: SP.dot, add: 0.8 });
    if (night && Math.random() < dt * 14) this.parts.add({ x: cx + (Math.random() - 0.5) * o.Vw / o.ppm, y: 1 + Math.random() * 26, z: -10 - Math.random() * 40, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2, life: 2.6, size: 0.8 * unit, col: 0x7ae8ff, a: 0.8, kind: SP.dot, add: 1 });
    if (this.L === ZONE_LOOKS[2] && Math.random() < dt * 12) this.parts.add({ x: cx + (Math.random() - 0.5) * o.Vw / o.ppm, y: 4 + Math.random() * 90, z: -4 - Math.random() * 50, vx: 2 + Math.random() * 3, vy: (Math.random() - 0.5) * 2, life: 3.4, size: 0.7 * unit, col: 0xfff6b8, a: 0.8, kind: SP.dot, add: 0.9 });
    if (this.L === ZONE_LOOKS[5] && Math.random() < dt * 12) this.parts.add({ x: cx + (Math.random() - 0.5) * o.Vw / o.ppm, y: 1 + Math.random() * 60, z: -4 - Math.random() * 50, vx: 3 + Math.random() * 4, vy: 2 + Math.random() * 4, life: 2.8, size: 0.75 * unit, col: 0xffb060, a: 0.9, kind: SP.dot, add: 1 });
    for (const q of this.popped) q.t += dt; this.popped = this.popped.filter((q) => q.t < 0.32);
    this.parts.update(dt); this.wakes.update(dt, sy);
    renderer.render(this.scene, c);
  }
  hide() { showGL(false); }
  dispose() {
    this.env.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.shared) return; m.geometry.dispose(); for (const x of Array.isArray(m.material) ? m.material : [m.material]) x.dispose(); });
  }
}

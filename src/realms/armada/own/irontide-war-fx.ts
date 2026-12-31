// Iron Tide effects: smoke, fire, dust, sparks, muzzle flashes, explosions with debris, tracers and craters.
// Everything lives in fixed pools and is drawn in five instanced batches (smoke, glow, debris, tracers, craters), so a
// heavy firefight allocates nothing and costs five draw calls. The smoke and fire shapes are Kenney's (docs/assets.md).
import { G } from './irontide-war-ballistics';
import * as THREE from 'three';
import { heightAt, normalAt, type Terrain } from './irontide-war-terrain';
import puffsUrl from '../../../assets/textures/fx/puffs.webp';

/** cells of the puff atlas (4 × 2): four smoke shapes, two fireballs, a spark, a soft glow */
const FIRE = 4, SPARK = 6, GLOW = 7;
const MAX_SMOKE = 900, MAX_GLOW = 420, MAX_DEBRIS = 160, MAX_TRACERS = 160, MAX_CRATERS = 120;

const VERT = /* glsl */`
attribute vec4 aPos; attribute vec4 aCol; attribute vec4 aRot; attribute float aGnd; varying float vOff; // aPos: centre + size; aRot: angle, atlas cell, age 0..1, heat inside
uniform vec3 uSun; varying vec4 vCol; varying vec2 vUv2; varying vec2 vP; varying vec3 vSun; varying vec3 vUp; varying vec3 vEye; varying vec3 vAge;
#include <fog_pars_vertex>
void main() {
  vec4 mvPosition = viewMatrix * vec4(aPos.xyz, 1.0);
  float c = cos(aRot.x), s = sin(aRot.x); vec2 p = mat2(c, s, -s, c) * position.xy;
  // a puff right in front of the lens thins out instead of filling the screen
  vCol = aCol; 
  #ifdef GLOWS
    vCol.a *= smoothstep(2.0, 6.0 + aPos.w * 3.0, -mvPosition.z);
  #else
    vCol.a *= smoothstep(1.0, 3.0 + aPos.w, -mvPosition.z);
  #endif
  vP = p * 2.0; vSun = mat3(viewMatrix) * uSun; vUp = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0); vEye = normalize(mvPosition.xyz); vAge = vec3(aRot.z, aRot.w, fract(aPos.w * 0.13 + aRot.x));
  mvPosition.xy += p * aPos.w; vOff = (aPos.y + dot(vec3(p, 0.0), vUp) * aPos.w - aGnd) / (0.12 + aPos.w * 0.3); // how far above the ground, in puffs: it thins into the ground instead of being cut by it
  vec2 cell = vec2(mod(aRot.y, 4.0), 1.0 - floor(aRot.y / 4.0)); vUv2 = (cell + uv) / vec2(4.0, 2.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
uniform sampler2D map; uniform vec3 uSunC; uniform vec3 uAmb; varying vec4 vCol; varying vec2 vUv2; varying vec2 vP; varying vec3 vSun; varying vec3 vUp; varying vec3 vEye; varying vec3 vAge; varying float vOff;
#include <fog_pars_fragment>
void main() {
  #ifndef GLOWS
    // the cloud turns over on itself: the picture is stirred by a slower, larger copy of itself as it ages
    vec2 cell0 = floor(vUv2 * vec2(4.0, 2.0)) / vec2(4.0, 2.0), in0 = vUv2 - cell0, stir = texture2D(map, cell0 + clamp(vec2(in0.y * 2.0, in0.x * 0.5) * 0.5 + vec2(0.06, 0.12), vec2(0.005), vec2(0.245, 0.495))).ra - 0.5;
    vec4 t = texture2D(map, cell0 + clamp(in0 + stir * vec2(0.030, 0.060) * (0.4 + vAge.x), vec2(0.003), vec2(0.247, 0.497)));
    // it does not fade like a picture: it frays, thin parts first
    float gone = vAge.x * vAge.x * 0.75, a = smoothstep(gone, gone + 0.95, t.a * (0.8 + 0.4 * t.r)); a = a * (1.25 - 0.25 * a) * vCol.a * smoothstep(0.0, 1.0, vOff); if (a < 0.004) discard;
  #else
    vec4 t = texture2D(map, vUv2); float a = t.a * vCol.a; if (a < 0.004) discard;
  #endif
  #ifdef GLOWS
    if (vUv2.x < 0.5 && vUv2.y < 0.5) { // a ball of fire isn't a picture of one: it's hottest in the middle, it boils, and it burns away from the outside, red last
      vec2 c0 = floor(vUv2 * vec2(4.0, 2.0)) / vec2(4.0, 2.0), i0 = vUv2 - c0, st = texture2D(map, c0 + clamp(vec2(i0.y * 0.5, i0.x * 2.0) * 0.6 + vec2(0.04, 0.09), vec2(0.005), vec2(0.245, 0.495))).ra - 0.5;
      t = texture2D(map, c0 + clamp(i0 + st * vec2(0.035, 0.07) * (0.3 + vAge.x), vec2(0.003), vec2(0.247, 0.497)));
      float r2 = min(1.0, dot(vP, vP)), lump = dot(t.rgb, vec3(0.3, 0.5, 0.2)), h = t.a * (0.25 + 0.75 * lump) + 0.42 * (1.0 - r2) + 0.35 * st.x, gone = 0.10 + vAge.x * 0.85, hot = clamp((h - gone) * 1.7, 0.0, 1.0);
      a = smoothstep(gone, gone + 0.22, h) * t.a * min(1.0, vCol.a * 1.5); if (a < 0.004) discard;
      gl_FragColor = vec4(mix(mix(vec3(0.42, 0.035, 0.004), vec3(1.0, 0.30, 0.035), smoothstep(0.0, 0.4, hot)), vec3(1.0, 0.80, 0.42), smoothstep(0.35, 0.95, hot)) * (0.7 + hot * 3.0), a);
    } else gl_FragColor = vec4(t.rgb * vCol.rgb * 3.4, a);
    #ifdef USE_FOG
      gl_FragColor.a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); // light fades into haze, it doesn't turn into it
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  #else
    // each puff is lit as a lumpy ball: warm on the sun's side, the sky's colour above, dark below, and edged with light when the sun is behind it
    float rr = min(1.0, dot(vP, vP)); vec3 n = normalize(vec3(vP * 0.95 + (t.r - 0.5) * 0.9, sqrt(1.0 - rr) + 0.25));
    float sun = smoothstep(-0.55, 1.0, dot(n, vSun)), through = pow(max(dot(vEye, vSun), 0.0), 6.0) * (1.0 - t.a * 0.75) * 1.6, up = 0.72 + 0.38 * dot(n, vUp);
    vec3 heat = vAge.y * vAge.y * mix(vec3(0.9, 0.10, 0.01), vec3(5.0, 2.1, 0.5), clamp((t.r * 1.5 + (1.0 - rr) * 0.5 - 0.45) * vAge.y, 0.0, 1.0)) * smoothstep(0.25, 0.7, t.r + 0.35 * (1.0 - rr));
    gl_FragColor = vec4((0.55 + 0.45 * t.rgb) * vCol.rgb * (uAmb * up + uSunC * (sun + through)) + heat, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  #endif
}`;

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; grow: number; rise: number; rot: number; spin: number; cell: number; a: number; c0: THREE.Color; c1: THREE.Color; d: number; heat: number }

/** the wind that blows over the whole field: the smoke, the grass, the reeds and the dust all go the same way, m/s */
export const WIND: [number, number] = [1.7, 0.7];
/** one instanced batch of camera-facing puffs */
class Puffs {
  readonly mesh: THREE.Mesh; private live: P[] = []; private free: P[] = [];
  private aPos: THREE.InstancedBufferAttribute; private aCol: THREE.InstancedBufferAttribute; private aRot: THREE.InstancedBufferAttribute; private aGnd: THREE.InstancedBufferAttribute; private geo = new THREE.InstancedBufferGeometry();
  constructor(private max: number, map: THREE.Texture, private glow: boolean, private T: Terrain) {
    const q = new THREE.PlaneGeometry(1, 1); this.geo.index = q.index; this.geo.setAttribute('position', q.getAttribute('position')); this.geo.setAttribute('uv', q.getAttribute('uv'));
    const at = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.aPos = at(4); this.aCol = at(4); this.aRot = at(4); this.aGnd = at(1); this.geo.setAttribute('aGnd', this.aGnd); this.geo.setAttribute('aPos', this.aPos); this.geo.setAttribute('aCol', this.aCol); this.geo.setAttribute('aRot', this.aRot); this.geo.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(0.6, 0.56, 0.48) }, uAmb: { value: new THREE.Color(0.6, 0.64, 0.7) } }]), defines: glow ? { GLOWS: '' } : {}, transparent: true, depthWrite: false, fog: true, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.uniforms.map.value = map; this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = glow ? 6 : 5;
  }
  get count() { return this.live.length; }
  /** (for tests) how many screens' worth of smoke there was, and how much smaller the puffs were drawn */ get load() { return [this.cover, this.fit]; }
  add(): P {
    let p = this.free.pop();
    if (!p) p = this.live.length >= this.max ? this.live.shift()! : { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 1, grow: 0, rise: 0, rot: 0, spin: 0, cell: 0, a: 1, c0: new THREE.Color(), c1: new THREE.Color(), d: 0, heat: 0 };
    this.live.push(p); return p;
  }
  update(dt: number) {
    const drag = Math.exp(-(this.glow ? 0.8 : 1.5) * dt), wx = this.glow ? 0 : WIND[0], wz = this.glow ? 0 : WIND[1]; let n = 0;
    for (const p of this.live) {
      p.life -= dt; if (p.life <= 0) { this.free.push(p); continue; }
      p.vy = (p.vy + p.rise * dt) * drag; p.vx = wx + (p.vx - wx) * drag; p.vz = wz + (p.vz - wz) * drag; if (p.heat > 0) p.heat = Math.max(0, p.heat - dt * 1.9); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt; p.rot += p.spin * dt; this.live[n++] = p;
    }
    this.live.length = n;
  }
  /** how many times over the smoke may cover the whole picture. Where a dozen big puffs lie on each other nobody can count them, and each costs a full screen */
  most = 5; private fit = 1; private cover = 0;
  draw(eye: THREE.Vector3, to?: THREE.Vector3) {
    let L = this.live, over = 0;
    if (!this.glow) { for (const p of L) { p.d = (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2; if (!to || (p.x - eye.x) * to.x + (p.y - eye.y) * to.y + (p.z - eye.z) * to.z > -p.size * 0.5) over += Math.min(1, (0.45 * p.size * p.size) / Math.max(1, p.d)); } this.cover = over; const want = Math.max(0.55, Math.min(1, Math.sqrt(this.most / Math.max(0.01, over)))); this.fit += (want - this.fit) * 0.12; L = [...L].sort((a, b) => b.d - a.d); } // smoke blends, so the farthest goes first
    const A = this.aPos.array, C = this.aCol.array, R = this.aRot.array, H = this.aGnd.array;
    L.forEach((p, i) => {
      const k = 1 - p.life / p.max; A[i * 4] = p.x; A[i * 4 + 1] = p.y; A[i * 4 + 2] = p.z; A[i * 4 + 3] = p.size * this.fit;
      C[i * 4] = p.c0.r + (p.c1.r - p.c0.r) * k; C[i * 4 + 1] = p.c0.g + (p.c1.g - p.c0.g) * k; C[i * 4 + 2] = p.c0.b + (p.c1.b - p.c0.b) * k; C[i * 4 + 3] = p.a * Math.min(1, (1 - k) * (this.glow ? 1.6 : 2.6)) * (this.glow ? 1 : Math.min(1, 0.35 + (p.max - p.life) * 7));
      R[i * 4] = p.rot; R[i * 4 + 1] = p.cell; R[i * 4 + 2] = k; R[i * 4 + 3] = p.heat; if (!this.glow) H[i] = p.d < 160000 && p.y < 200 ? heightAt(this.T, p.x, p.z) : -999;
    });
    this.geo.instanceCount = L.length; this.aPos.needsUpdate = this.aCol.needsUpdate = this.aRot.needsUpdate = this.aGnd.needsUpdate = true;
  }
  dispose() { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

export const rnd = (a: number, b: number) => a + Math.random() * (b - a), V0 = new THREE.Vector3(), tv = new THREE.Vector3(), tw = new THREE.Vector3(), tc = new THREE.Color();
/** a broken clod or splinter: no two sides alike */
function shard() { const g = new THREE.IcosahedronGeometry(0.15, 0), P = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.75 + 0.5 * Math.abs(Math.sin(x * 71 + y * 53 + z * 37)); P.setXYZ(i, x * k * 1.35, y * k * 0.7, z * k); } g.computeVertexNormals(); return g; }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
export class Fx {
  private map: THREE.Texture; private smokes: Puffs; private glows: Puffs;
  private bits = Array.from({ length: MAX_DEBRIS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 1, life: 0 })); private nextBit = 0;
  private bitMesh: THREE.InstancedMesh;
  private craterMesh: THREE.InstancedMesh; private nextCrater = 0; onCrater?: (x: number, z: number, r: number) => void;
  private lights: { l: THREE.PointLight; life: number }[] = [];
  private trMesh: THREE.Mesh;
  constructor(public scene: THREE.Scene, public T: Terrain) {
    this.map = new THREE.TextureLoader().load(puffsUrl); this.map.colorSpace = THREE.SRGBColorSpace;
    this.smokes = new Puffs(MAX_SMOKE, this.map, false, this.T); this.glows = new Puffs(MAX_GLOW, this.map, true, this.T);
    this.bitMesh = new THREE.InstancedMesh(shard(), new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.95, flatShading: true }), MAX_DEBRIS); this.bitMesh.castShadow = true;
    const cc = document.createElement('canvas'); cc.width = cc.height = 128; const x = cc.getContext('2d')!;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, r = 40 + Math.random() * 22; x.strokeStyle = `rgba(34,26,18,${0.12 + Math.random() * 0.2})`; x.lineWidth = 5 + Math.random() * 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); x.stroke(); } // thrown earth
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 50); g.addColorStop(0, 'rgba(16,11,7,0.95)'); g.addColorStop(0.55, 'rgba(32,24,16,0.72)'); g.addColorStop(1, 'rgba(40,30,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
    this.craterMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), new THREE.MeshStandardMaterial({ map: ct, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), MAX_CRATERS); this.craterMesh.receiveShadow = true;
    const tg = new THREE.BufferGeometry(), ix: number[] = []; for (const k of ['position', 'color']) { const a = new THREE.BufferAttribute(new Float32Array(MAX_TRACERS * 12), 3); a.setUsage(THREE.DynamicDrawUsage); tg.setAttribute(k, a); } for (let i = 0; i < MAX_TRACERS; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); tg.setIndex(ix); tg.setDrawRange(0, 0);
    this.trMesh = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    for (const im of [this.bitMesh, this.craterMesh]) for (let i = 0; i < im.count; i++) im.setMatrixAt(i, NONE);
    for (const m of [this.smokes.mesh, this.glows.mesh, this.bitMesh, this.craterMesh, this.trMesh]) { m.frustumCulled = false; scene.add(m); }
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffc080, 0, 40, 2); scene.add(l); this.lights.push({ l, life: 0 }); }
  }
  /** how much is alive (tests and the performance budget) */
  columns = true; // (the fleet has its own, larger ones)
  get load() { return { smoke: this.smokes.count, glow: this.glows.count }; }
  spawn(cell: number, pos: THREE.Vector3, v: THREE.Vector3, life: number, size: number, grow: number, col0: number, col1: number, rise = 0, alpha = 1, heat = 0) {
    const p = (cell >= FIRE ? this.glows : this.smokes).add();
    p.x = pos.x; p.y = pos.y; p.z = pos.z; p.vx = v.x; p.vy = v.y; p.vz = v.z; p.life = p.max = life; p.size = size; p.grow = grow; p.rise = rise; p.a = alpha; p.cell = cell; p.rot = Math.random() * 6.28; p.spin = cell < FIRE ? rnd(-0.25, 0.25) : 0; p.c0.setHex(col0); p.c1.setHex(col1); p.heat = heat;
  }
  puff() { return (Math.random() * 4) | 0; }
  /** the view flinches from a big one */
  onBlast?: (at: THREE.Vector3, size: number, shell: boolean) => void;
  private fireball() { return FIRE + ((Math.random() * 2) | 0); }
  flashLight(pos: THREE.Vector3, power: number) { const L = this.lights.reduce((a, b) => (a.life < b.life ? a : b)); L.l.position.copy(pos); L.l.intensity = power; L.life = 0.12; }
/** the sun and the sky that light the smoke (set by the world) */
  light(sun: THREE.Vector3, sunC: THREE.Color, amb: THREE.Color) { const u = (this.smokes.mesh.material as THREE.ShaderMaterial).uniforms; u.uSun.value.copy(sun); u.uSunC.value.copy(sunC); u.uAmb.value.copy(amb); }
  /** air pushed outward along the ground: the grass lies down in a ring as it passes */
  onWave?: (x: number, z: number, power: number) => void;
  private ring(pos: THREE.Vector3, n: number, v: number, size: number, alpha: number) { // dust blown off the ground, running outward
    for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.283, x = pos.x + Math.cos(a) * size, z = pos.z + Math.sin(a) * size; this.spawn(this.puff(), tv.set(x, heightAt(this.T, x, z) + 0.35, z), new THREE.Vector3(Math.cos(a) * v * rnd(0.7, 1.2), rnd(0.2, 0.9), Math.sin(a) * v * rnd(0.7, 1.2)), rnd(1.1, 2.2), size * 0.8, size * 0.9, 0x9a8a70, 0xb0a48e, 0.1, alpha); }
  }
  muzzle(pos: THREE.Vector3, dir: THREE.Vector3, big: number, sighting = false) { // (at the sight the smoke is drawn thin on the glass instead, so you can follow your shell)
    this.onWave?.(pos.x, pos.z, 0.7 * big); if (sighting) { this.flashLight(pos, 60 * big); this.onBlast?.(pos, big, false); return; }
    const side = new THREE.Vector3(dir.z, 0, -dir.x).normalize(), v = (f: number, s: number, j: number) => dir.clone().multiplyScalar(f).addScaledVector(side, s).add(new THREE.Vector3(rnd(-j, j), rnd(-j, j) * 0.6 + 0.4, rnd(-j, j)));
    this.spawn(GLOW, tv.copy(pos).addScaledVector(dir, 0.5 * big), V0, 0.07, 4.5 * big, 14, 0xffd090, 0xff7020);
    // a tongue of flame ahead, and a jet out of each side of the brake
    for (let i = 0; i < 4; i++) this.spawn(this.fireball(), tv.copy(pos).addScaledVector(dir, (0.3 + i * 0.8) * big), dir.clone().multiplyScalar(14), 0.07 + i * 0.02, (1.9 - i * 0.3) * big, 5, 0xffffff, 0xff8030);
    for (const k of [-1, 1]) for (let i = 0; i < 2; i++) this.spawn(this.fireball(), tv.copy(pos).addScaledVector(dir, -0.25 * big).addScaledVector(side, k * (0.6 + i * 0.7) * big), v(-1, k * 12, 0), 0.08 + i * 0.02, (1.3 - i * 0.3) * big, 4, 0xffffff, 0xff8030);
    // the smoke: driven forward, stopped by the air, then carried off by the wind
    for (let i = 0; i < 9; i++) this.spawn(this.puff(), tv.copy(pos).addScaledVector(dir, 0.6 + i * 0.35), v((7 + i * 3.4) * Math.sqrt(big), 0, 1.6), rnd(2, 4.2), (0.8 + i * 0.09) * big, rnd(1.1, 1.8) * big, 0xe4dccd, 0xa8a297, 0.35, 0.62, 0.75 - i * 0.05);
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) this.spawn(this.puff(), tv.copy(pos).addScaledVector(side, k * 0.4), v(-1.5, k * (7 + i * 3.5) * Math.sqrt(big), 1), rnd(1.3, 2.4), 0.75 * big, 1.3 * big, 0xe4dccd, 0xa8a297, 0.3, 0.55, 0.6);
    if (big >= 1 && pos.y - heightAt(this.T, pos.x, pos.z) < 5) this.ring(pos, 9, 9 * big, 1.6 * big, 0.36);
    this.flashLight(pos, 60 * big); if (big > 1) this.onBlast?.(pos, big, false);
  }
  explosion(pos: THREE.Vector3, size: number, dirt = true) {
    const at = (s: number) => tv.set(pos.x + rnd(-s, s), pos.y + rnd(0, s), pos.z + rnd(-s, s)), low = pos.y - heightAt(this.T, pos.x, pos.z) < 4;
    // one: a white flash, gone in a blink, and the air it pushes
    this.spawn(GLOW, tv.copy(pos).setY(pos.y + 0.5), V0, 0.1, 9 * size, 20 * size, 0xfff0d8, 0xff8030, 0, 0.9); if (low) { this.onWave?.(pos.x, pos.z, size * 1.2); this.ring(pos, 8 + Math.round(size * 4), 7 + 5 * size, 1.1 * size, 0.5); }
    // two: the fire, rolling upward inside its own smoke
    for (let i = 0; i < 3 + size * 2; i++) this.spawn(this.fireball(), at(size * 0.9), new THREE.Vector3(rnd(-3, 3) * size, rnd(2, 6) * size, rnd(-3, 3) * size), rnd(0.18, 0.42), rnd(1.3, 2.1) * size, 3 * size, 0xffe8d0, 0x902006, 0, 0.7);
    for (let i = 0; i < 7 + size * 4; i++) { const a = Math.random() * 6.28, sp = rnd(1, 4.5) * Math.sqrt(size); this.spawn(this.puff(), at(size * 0.8), new THREE.Vector3(Math.cos(a) * sp, rnd(2, 7) * Math.sqrt(size), Math.sin(a) * sp), rnd(2.6, 5), 2 * size, rnd(1.2, 1.9) * size, dirt ? 0x4c4034 : 0x2c2826, 0x8c867c, 1.5, 0.88, rnd(0.8, 1.25)); }
    for (let i = 0; i < 8 + size * 4; i++) { const a = Math.random() * 6.28, sp = rnd(2, 2 + 6 * size); this.spawn(SPARK, pos, new THREE.Vector3(Math.cos(a) * sp, rnd(4, 4 + 10 * size), Math.sin(a) * sp), rnd(0.5, 1), 0.42, 0, 0xffe0a0, 0xff6020, -16); }
    // three: earth thrown up in spikes, falling back
    if (dirt) { for (let j = 0; j < 4 + size * 2; j++) { const a = Math.random() * 6.28, lean = rnd(0.1, 0.55), sp = rnd(11, 19) * Math.sqrt(size); for (let i = 0; i < 4; i++) { const f = sp * (0.45 + i * 0.2); this.spawn(this.puff(), pos, new THREE.Vector3(Math.cos(a) * lean * f, f, Math.sin(a) * lean * f), rnd(1, 1.7), (1.1 - i * 0.18) * size, 0.7 * size, 0x3e3022, 0x6a5a46, -15, 0.85); } }
      for (let i = 0; i < 10 + size * 5; i++) { const b = this.bits[this.nextBit]; this.nextBit = (this.nextBit + 1) % MAX_DEBRIS; const a = Math.random() * 6.28, sp = rnd(3, 11); b.p.copy(pos); b.v.set(Math.cos(a) * sp, rnd(7, 18), Math.sin(a) * sp); b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); b.s = 0.4 + Math.random() * Math.random() * size * 1.1; b.life = 3.5; } }
    // four: a haze that hangs over the place and drifts away
    if (size >= 1) for (let i = 0; i < 2 + size; i++) this.spawn(this.puff(), at(size * 2), new THREE.Vector3(rnd(-0.5, 0.5), rnd(0.3, 1), rnd(-0.5, 0.5)), rnd(12, 20), 4 * size, 0.55 * size, 0x8a8174, 0xa8a298, 0.02, 0.2);
    this.flashLight(pos, 200 * size); if (size > 1) this.onBlast?.(pos, size, true);
    if (dirt && low) this.crater(pos.x, pos.z, 1.5 + size * 1.2);
  }
  /** what a turning track throws up behind it: dust off a road, clods from mud, spray from a ford, a little chaff from grass */
  track(pos: THREE.Vector3, back: THREE.Vector3, on: 'water' | 'mud' | 'road' | 'rock' | 'grass', k: number, wet: number) {
    const v = new THREE.Vector3(back.x * rnd(1, 3) * k + rnd(-0.6, 0.6), rnd(0.6, 1.6), back.z * rnd(1, 3) * k + rnd(-0.6, 0.6));
    if (on === 'water') { v.y = rnd(2, 5) * k; this.spawn(this.puff(), pos, v, rnd(0.5, 0.9), 0.6, 1.6, 0xe8f0f0, 0xb8c8cc, -8, 0.6); return; }
    if (on === 'mud' || (wet > 0.5 && on !== 'rock')) { if (Math.random() < 0.6 * k) { const b = this.bits[this.nextBit]; this.nextBit = (this.nextBit + 1) % MAX_DEBRIS; b.p.copy(pos); b.v.set(v.x * 1.6, rnd(2, 5.5) * k, v.z * 1.6); b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); b.s = rnd(0.25, 0.7); b.life = 1.6; } if (Math.random() < 0.3) this.spawn(this.puff(), pos, v, 0.6, 0.5, 0.8, 0x4a3a28, 0x5a4a38, -7, 0.5 * k); return; }
    if (on === 'grass' && Math.random() < 0.55) return; this.spawn(this.puff(), pos, v, rnd(2, 4) * (on === 'road' ? 1.2 : 0.7), 0.9, rnd(1.3, 2.3), 0x9a8a70, 0xb0a48e, 0.25, (on === 'road' ? 0.5 : 0.24) * k);
  }
  /** a scorch on the ground, lying along the slope */
  crater(x: number, z: number, r: number) { this.onCrater?.(x, z, r);
    const i = this.nextCrater; this.nextCrater = (i + 1) % MAX_CRATERS; const n = normalAt(this.T, x, z);
    Q.setFromUnitVectors(UP, tv.set(n[0], n[1], n[2])); M.compose(tv.set(x + n[0] * 0.08, heightAt(this.T, x, z) + 0.08, z + n[2] * 0.08), Q, SC.setScalar(r * 1.25));
    this.craterMesh.setMatrixAt(i, M); this.craterMesh.instanceMatrix.needsUpdate = true;
  }
  dust(pos: THREE.Vector3, amount: number) { if (Math.random() < amount) this.spawn(this.puff(), pos, new THREE.Vector3(rnd(-1, 1), rnd(1, 2), rnd(-1, 1)), rnd(2, 4), 1.5, 2.4, 0x9a8a70, 0xb0a48e, 0.3, 0.42); }
  smoke(pos: THREE.Vector3, dark: boolean, size = 1) { this.spawn(this.puff(), pos, new THREE.Vector3(rnd(-0.75, 0.75), rnd(3, 5), rnd(-0.75, 0.75)), rnd(4, 7.5), 1.5 * size, 0.95 * size, dark ? 0x2a2622 : 0xc8c0b4, dark ? 0x5a5650 : 0xe0d8d0, 1.2, dark ? 0.62 : 0.5); }
  /** a cloud of ink: thick, dark, slow */
  ink(pos: THREE.Vector3, size: number) { this.spawn(this.puff(), pos, new THREE.Vector3(rnd(-0.6, 0.6), rnd(-0.1, 0.5), rnd(-0.6, 0.6)), rnd(2.4, 3.6), size, size * 0.12, 0x1c1a26, 0x34303c, 0.05, 0.78); }
  /** through the plate: a white flash, a jet of sparks back out of the hole, and a glow from inside it */
  pierced(at: THREE.Vector3, dir: THREE.Vector3, n: THREE.Vector3) {
    const o = tv.copy(at).addScaledVector(n, 0.15).clone(); this.spawn(GLOW, o, V0, 0.09, 3.4, 9, 0xffffff, 0xff8a30); this.spawn(this.fireball(), o, n.clone().multiplyScalar(2), 0.3, 0.8, 1.5, 0xfff0c0, 0xff5010);
    for (let i = 0; i < 12; i++) this.spawn(SPARK, o, n.clone().multiplyScalar(rnd(5, 13)).add(new THREE.Vector3(rnd(-2.6, 2.6), rnd(-1.5, 3), rnd(-2.6, 2.6))), rnd(0.25, 0.6), 0.32, 0, 0xffffff, 0xff9030, -10); for (let i = 0; i < 4; i++) this.spawn(SPARK, o, dir.clone().multiplyScalar(-rnd(2, 6)).add(new THREE.Vector3(rnd(-1, 1), rnd(0, 2), rnd(-1, 1))), 0.5, 0.26, 0, 0xffe0a0, 0xff6020, -8); this.smoke(o, true, 0.35);
  }
  /** skated off: a long streak of sparks the way it went */
  skid(at: THREE.Vector3, v: THREE.Vector3) { const d = v.clone().normalize(); for (let i = 0; i < 18; i++) this.spawn(SPARK, at, d.clone().multiplyScalar(rnd(10, 38)).add(new THREE.Vector3(rnd(-1.6, 1.6), rnd(-0.8, 2), rnd(-1.6, 1.6))), rnd(0.22, 0.62), rnd(0.2, 0.42), 0, 0xffffff, 0xffb050, -9); this.spawn(GLOW, at, V0, 0.06, 1.8, 6, 0xffe8c0, 0xffa040); }
  /** stopped: a flat fan along the plate, and a puff of paint */
  flat(at: THREE.Vector3, n: THREE.Vector3) { const a = new THREE.Vector3(0, 1, 0).cross(n); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); const b = n.clone().cross(a); for (let i = 0; i < 14; i++) { const k = (i / 14) * 6.283 + rnd(-0.2, 0.2), sp = rnd(5, 12); this.spawn(SPARK, at, a.clone().multiplyScalar(Math.cos(k) * sp).addScaledVector(b, Math.sin(k) * sp).addScaledVector(n, rnd(0.4, 1.6)), rnd(0.15, 0.36), 0.28, 0, 0xffe8c0, 0xff9040, -8); } this.spawn(this.puff(), at, n.clone().multiplyScalar(1.6), 0.8, 0.5, 1.1, 0x8a857c, 0x9a958c, 0.2, 0.42); }
  /** a track gone: links in the air */
  links(at: THREE.Vector3, n: THREE.Vector3) { for (let i = 0; i < 7; i++) { const b = this.bits[this.nextBit]; this.nextBit = (this.nextBit + 1) % MAX_DEBRIS; b.p.copy(at); b.v.set(n.x * rnd(2, 6) + rnd(-2, 2), rnd(3, 8), n.z * rnd(2, 6) + rnd(-2, 2)); b.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); b.s = rnd(0.35, 0.55); b.life = 4; } this.spark(at, 6); }
  /** burning powder forced out of a hatch: a roaring upright tongue */
  jet(pos: THREE.Vector3, k: number) { for (let i = 0; i < 2; i++) this.spawn(this.fireball(), pos, new THREE.Vector3(rnd(-1, 1), rnd(11, 19) * k, rnd(-1, 1)), rnd(0.28, 0.5), 0.7 * k, 2.2 * k, 0xfff2c8, 0xff6a18); if (Math.random() < 0.4) this.spawn(SPARK, pos, new THREE.Vector3(rnd(-3, 3), rnd(14, 24), rnd(-3, 3)), rnd(0.5, 1), 0.35, 0, 0xffffff, 0xffa040, -12); if (Math.random() < 0.3) this.smoke(pos, true, 0.8); }
  /** plates and hatches, thrown high */
  shards(pos: THREE.Vector3, size: number) { for (let i = 0; i < 5 + size * 3; i++) { const b = this.bits[this.nextBit]; this.nextBit = (this.nextBit + 1) % MAX_DEBRIS; const a = Math.random() * 6.28, sp = rnd(2, 8); b.p.copy(pos); b.v.set(Math.cos(a) * sp, rnd(8, 16), Math.sin(a) * sp); b.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)); b.s = rnd(0.5, 1.2); b.life = 5; } }
  /** a tall column that leans with the wind: something burning a long way off, or a chimney */
  column(pos: THREE.Vector3, size = 1) { this.spawn(this.puff(), pos, new THREE.Vector3(rnd(1.2, 2.2), rnd(5, 7) , rnd(0.2, 0.9)), 11 * Math.sqrt(size), 2.6 * size, 1.5 * size, 0x26221f, 0x6a645e, 0.55, 0.55); }
  /** a missile's trail: thin, white, and it hangs where it was laid */
  trail(pos: THREE.Vector3) { this.spawn(this.puff(), pos, V0, rnd(1.8, 2.6), 0.9, 1.5, 0xe8e4dc, 0xd0ccc4, 0, 0.7); this.spawn(GLOW, pos, V0, 0.07, 3, 0, 0xffc070, 0xff7020); }
  /** the air wrung out at a wingtip in a hard turn */
  wisp(pos: THREE.Vector3, k: number) { this.spawn(this.puff(), pos, V0, 0.7, 0.28, 0.5, 0xffffff, 0xf0f2f4, 0, 0.4 * k); }
  fire(pos: THREE.Vector3, k = 1) { this.spawn(this.fireball(), tv.set(pos.x + rnd(-0.5, 0.5) * k, pos.y + Math.random() * k, pos.z + rnd(-0.5, 0.5) * k), new THREE.Vector3(0, 2.5 * k, 0), 0.55, 1.6 * k, 1.2 * k, 0xffffff, 0xc04010); }
  flare(pos: THREE.Vector3, v: THREE.Vector3) { this.spawn(GLOW, pos, v, 0.12, 3.2, -6, 0xffd8a0, 0xff8030, 0, 0.6); this.spawn(SPARK, pos, v, 0.1, 1.1, 0, 0xffffff, 0xfff0d0); this.spawn(this.puff(), pos, V0, 2.2, 0.7, 0.9, 0xf0ece4, 0xd8d4cc, 0.2, 0.5); }
  spark(pos: THREE.Vector3, n = 8) { for (let i = 0; i < n; i++) this.spawn(SPARK, pos, new THREE.Vector3(Math.random() - 0.5, Math.random(), Math.random() - 0.5).normalize().multiplyScalar(rnd(8, 18)), rnd(0.3, 0.6), 0.35, 0, 0xffffff, 0xffa040, -10); }
/** the shells in the air this frame: where each is drawn, which way it flies, how far it has come (set by battle.ts) */
  readonly streaks: { p: THREE.Vector3; d: THREE.Vector3; far: number; kind: 'shell' | 'bullet'; col: number }[] = [];
  /** how much of the world one pixel covers, a metre from the eye (set by the view) */
  pixel = 0.0016;
  /** what a shell throws up depends on what it lands in */
  impact(what: 'earth' | 'stone' | 'wood' | 'water' | 'steel', pos: THREE.Vector3, n: THREE.Vector3, size = 1) {
    const out = (up: number, side: number) => new THREE.Vector3(n.x * up * 0.6 + rnd(-side, side), up * (0.35 + 0.65 * Math.max(0, n.y)), n.z * up * 0.6 + rnd(-side, side)), at = tv.copy(pos).addScaledVector(n, 0.2);
    if (what === 'steel') { this.spark(pos, 14); this.spawn(GLOW, at, V0, 0.08, 2.4 * size, 6, 0xffe0b0, 0xff8030); return; }
    if (what === 'water') { // a big shell stands a column up out of the river: a core that goes highest, a collar round its foot, and rain when it comes down
      if (size > 0.8 && this.columns) { const q = Math.sqrt(size); for (let i = 0; i < 30; i++) { const f = (i + Math.random()) / 30, a = Math.random() * 6.28, w = (1 - f) * 2.6 + 0.35; this.spawn(this.puff(), tv.set(pos.x + Math.cos(a) * 0.5 * (1 - f) * size, pos.y + f, pos.z + Math.sin(a) * 0.5 * (1 - f) * size), new THREE.Vector3(Math.cos(a) * w, (5 + 19 * f * f + 3 * Math.random()) * q, Math.sin(a) * w), 1.1 + f * 0.8, (0.95 - f * 0.55) * size, (0.7 + f * 0.8) * size, 0xeef5f6, 0x9fb2b8, -12, 0.5); } for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, w = rnd(1.5, 4.5) * q; this.spawn(SPARK, tv.set(pos.x, pos.y + 0.4, pos.z), new THREE.Vector3(Math.cos(a) * w, rnd(8, 17) * q, Math.sin(a) * w), rnd(1, 1.7), 0.3, 0, 0x9fb4bc, 0x6a7c84, -17, 0.5); } }
      for (let i = 0; i < 16; i++) this.spawn(this.puff(), tv.set(pos.x + rnd(-0.5, 0.5) * size, pos.y, pos.z + rnd(-0.5, 0.5) * size), new THREE.Vector3(rnd(-0.7, 0.7), rnd(4, 15) * Math.sqrt(size), rnd(-0.7, 0.7)), rnd(0.9, 1.7), 0.9 * size, 1.5 * size, 0xe8f0f0, 0xb8c8cc, -7, 0.75); for (let i = 0; i < 9; i++) { const a = i * 0.7, q = rnd(2, 4) * size; this.spawn(this.puff(), pos, new THREE.Vector3(Math.cos(a) * q, 0.6, Math.sin(a) * q), 1, 0.7 * size, 1.6 * size, 0xe0ecec, 0xc0d0d4, -1, 0.5); } return; }
    const [c0, c1, n0, up] = what === 'earth' ? [0x4a3a28, 0x8a7a62, 12, 13] : what === 'stone' ? [0xb8b0a2, 0xd0cabe, 11, 7] : [0x8a7050, 0xb09a78, 7, 8];
    for (let i = 0; i < n0; i++) this.spawn(this.puff(), at, out(rnd(up * 0.25, up) * Math.sqrt(size), 1.6), rnd(1.1, 2.6), 0.8 * size, 1.9 * size, c0, c1, what === 'earth' ? -5 : -0.6, 0.72);
    if (what === 'stone') this.spark(pos, 5);
    for (let i = 0; i < 7 + size * 3; i++) { const b = this.bits[this.nextBit]; this.nextBit = (this.nextBit + 1) % MAX_DEBRIS; b.p.copy(at); b.v.copy(out(rnd(5, 13), 4)); b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); b.s = (what === 'wood' ? 0.22 : 0.18) + Math.random() * 0.3 * size; b.life = 2.4; }
    if (what === 'earth') this.crater(pos.x, pos.z, 0.9 * size);
  }
  update(dt: number) {
    this.smokes.update(dt); this.glows.update(dt);
    for (const d of this.bits) {
      if (d.life <= 0) continue; d.life -= dt; d.v.y -= G * dt; d.p.addScaledVector(d.v, dt); d.r.addScaledVector(d.w, dt);
      const gy = heightAt(this.T, d.p.x, d.p.z); if (d.p.y < gy) { d.p.y = gy; d.v.multiplyScalar(0.3); d.v.y = Math.abs(d.v.y) * 0.3; d.w.multiplyScalar(0.5); }
    }
    for (const L of this.lights) { L.life -= dt; if (L.life <= 0) L.l.intensity = 0; }
  }
  /** fill the batches for this frame's camera */
  /** how many screens' worth of smoke is drawn at most */ set thick(k: number) { this.smokes.most = k; } get haze() { return this.smokes.load; }
  draw(eye: THREE.Vector3, to?: THREE.Vector3) {
    this.smokes.draw(eye, to); this.glows.draw(eye);
    this.bits.forEach((d, i) => { if (d.life > 0) M.compose(d.p, Q.setFromEuler(E.set(d.r.x, d.r.y, d.r.z)), SC.setScalar(d.s * Math.min(1, d.life * 2))); this.bitMesh.setMatrixAt(i, d.life > 0 ? M : NONE); }); this.bitMesh.instanceMatrix.needsUpdate = true;
    const g = this.trMesh.geometry, P = g.getAttribute('position') as THREE.BufferAttribute, C = g.getAttribute('color') as THREE.BufferAttribute; let n = 0;
    for (const t of this.streaks) { if (n >= MAX_TRACERS) break; // a glowing head and a tail 20 m long, turned to face the eye and never thinner than two pixels
      const shell = t.kind === 'shell', L = Math.min(shell ? 20 : 9, t.far), d = t.p.distanceTo(eye), w = Math.max(shell ? 0.2 : 0.07, this.pixel * d * (shell ? 1.3 : 0.8)), side = tw.copy(t.p).sub(eye).cross(t.d).normalize().multiplyScalar(w), k = 4 * n++, f = (shell ? 9 : 5) / (1 + d / 1400); tc.setHex(t.col).multiplyScalar(f);
      for (let e = 0; e < 2; e++) for (let h = 0; h < 2; h++) { const s = h ? 1 : -1, q = e ? 0.25 : 1; P.setXYZ(k + e * 2 + h, t.p.x + side.x * s * q - t.d.x * L * e, t.p.y + side.y * s * q - t.d.y * L * e, t.p.z + side.z * s * q - t.d.z * L * e); C.setXYZ(k + e * 2 + h, e ? 0 : tc.r, e ? 0 : tc.g, e ? 0 : tc.b); }
    }
    g.setDrawRange(0, n * 6); P.needsUpdate = C.needsUpdate = true;
  }
  dispose() {
    this.smokes.dispose(); this.glows.dispose(); this.map.dispose();
    for (const m of [this.bitMesh, this.craterMesh, this.trMesh]) { const mt = m.material as THREE.MeshStandardMaterial; mt.map?.dispose(); mt.dispose(); m.geometry.dispose(); if (m instanceof THREE.InstancedMesh) m.dispose(); }
  }
}

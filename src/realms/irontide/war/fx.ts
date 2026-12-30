// Iron Tide effects: smoke, fire, dust, sparks, muzzle flashes, explosions with debris, tracers and craters.
// Everything lives in fixed pools and is drawn in five instanced batches (smoke, glow, debris, tracers, craters), so a
// heavy firefight allocates nothing and costs five draw calls. The smoke and fire shapes are Kenney's (docs/assets.md).
import { G } from './ballistics';
import * as THREE from 'three';
import { heightAt, normalAt, type Terrain } from './terrain';
import puffsUrl from '../../../assets/textures/fx/puffs.webp';

/** cells of the puff atlas (4 × 2): four smoke shapes, two fireballs, a spark, a soft glow */
const FIRE = 4, SPARK = 6, GLOW = 7;
const MAX_SMOKE = 900, MAX_GLOW = 420, MAX_DEBRIS = 160, MAX_TRACERS = 160, MAX_CRATERS = 120;

const VERT = /* glsl */`
attribute vec4 aPos; attribute vec4 aCol; attribute vec2 aRot; // aPos: centre + size; aRot: angle, atlas cell
varying vec4 vCol; varying vec2 vUv2; varying float vTop;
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
  vTop = p.y;
  mvPosition.xy += p * aPos.w;
  vec2 cell = vec2(mod(aRot.y, 4.0), 1.0 - floor(aRot.y / 4.0)); vUv2 = (cell + uv) / vec2(4.0, 2.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
uniform sampler2D map; varying vec4 vCol; varying vec2 vUv2; varying float vTop;
#include <fog_pars_fragment>
void main() {
  vec4 t = texture2D(map, vUv2); float a = t.a * vCol.a; if (a < 0.004) discard;
  #ifdef GLOWS
    gl_FragColor = vec4(t.rgb * vCol.rgb * 3.4, a);
    #ifdef USE_FOG
      gl_FragColor.a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); // light fades into haze, it doesn't turn into it
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  #else
    gl_FragColor = vec4(t.rgb * vCol.rgb * (0.86 + 0.42 * vTop), a); // lit from the sky: brighter on top, darker underneath
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  #endif
}`;

interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; grow: number; rise: number; rot: number; spin: number; cell: number; a: number; c0: THREE.Color; c1: THREE.Color; d: number }

/** one instanced batch of camera-facing puffs */
class Puffs {
  readonly mesh: THREE.Mesh; private live: P[] = []; private free: P[] = [];
  private aPos: THREE.InstancedBufferAttribute; private aCol: THREE.InstancedBufferAttribute; private aRot: THREE.InstancedBufferAttribute; private geo = new THREE.InstancedBufferGeometry();
  constructor(private max: number, map: THREE.Texture, private glow: boolean) {
    const q = new THREE.PlaneGeometry(1, 1); this.geo.index = q.index; this.geo.setAttribute('position', q.getAttribute('position')); this.geo.setAttribute('uv', q.getAttribute('uv'));
    const at = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.aPos = at(4); this.aCol = at(4); this.aRot = at(2); this.geo.setAttribute('aPos', this.aPos); this.geo.setAttribute('aCol', this.aCol); this.geo.setAttribute('aRot', this.aRot); this.geo.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]), defines: glow ? { GLOWS: '' } : {}, transparent: true, depthWrite: false, fog: true, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.uniforms.map.value = map; this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = glow ? 6 : 5;
  }
  get count() { return this.live.length; }
  add(): P {
    let p = this.free.pop();
    if (!p) p = this.live.length >= this.max ? this.live.shift()! : { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 1, grow: 0, rise: 0, rot: 0, spin: 0, cell: 0, a: 1, c0: new THREE.Color(), c1: new THREE.Color(), d: 0 };
    this.live.push(p); return p;
  }
  update(dt: number) {
    const drag = Math.exp(-0.8 * dt); let n = 0;
    for (const p of this.live) {
      p.life -= dt; if (p.life <= 0) { this.free.push(p); continue; }
      p.vy = (p.vy + p.rise * dt) * drag; p.vx *= drag; p.vz *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt; p.rot += p.spin * dt; this.live[n++] = p;
    }
    this.live.length = n;
  }
  draw(eye: THREE.Vector3) {
    let L = this.live;
    if (!this.glow) { for (const p of L) p.d = (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2; L = [...L].sort((a, b) => b.d - a.d); } // smoke blends, so the farthest goes first
    const A = this.aPos.array, C = this.aCol.array, R = this.aRot.array;
    L.forEach((p, i) => {
      const k = 1 - p.life / p.max; A[i * 4] = p.x; A[i * 4 + 1] = p.y; A[i * 4 + 2] = p.z; A[i * 4 + 3] = p.size;
      C[i * 4] = p.c0.r + (p.c1.r - p.c0.r) * k; C[i * 4 + 1] = p.c0.g + (p.c1.g - p.c0.g) * k; C[i * 4 + 2] = p.c0.b + (p.c1.b - p.c0.b) * k; C[i * 4 + 3] = p.a * Math.min(1, (1 - k) * 1.6);
      R[i * 2] = p.rot; R[i * 2 + 1] = p.cell;
    });
    this.geo.instanceCount = L.length; this.aPos.needsUpdate = this.aCol.needsUpdate = this.aRot.needsUpdate = true;
  }
  dispose() { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a), V0 = new THREE.Vector3(), tv = new THREE.Vector3(), tw = new THREE.Vector3(), tc = new THREE.Color();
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
    this.smokes = new Puffs(MAX_SMOKE, this.map, false); this.glows = new Puffs(MAX_GLOW, this.map, true);
    this.bitMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.95, flatShading: true }), MAX_DEBRIS); this.bitMesh.castShadow = true;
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
  get load() { return { smoke: this.smokes.count, glow: this.glows.count }; }
  private spawn(cell: number, pos: THREE.Vector3, v: THREE.Vector3, life: number, size: number, grow: number, col0: number, col1: number, rise = 0, alpha = 1) {
    const p = (cell >= FIRE ? this.glows : this.smokes).add();
    p.x = pos.x; p.y = pos.y; p.z = pos.z; p.vx = v.x; p.vy = v.y; p.vz = v.z; p.life = p.max = life; p.size = size; p.grow = grow; p.rise = rise; p.a = alpha; p.cell = cell; p.rot = Math.random() * 6.28; p.spin = cell < FIRE ? rnd(-0.25, 0.25) : 0; p.c0.setHex(col0); p.c1.setHex(col1);
  }
  private puff() { return (Math.random() * 4) | 0; }
  /** the view flinches from a big one */
  onBlast?: (at: THREE.Vector3, size: number, shell: boolean) => void;
  private fireball() { return FIRE + ((Math.random() * 2) | 0); }
  flashLight(pos: THREE.Vector3, power: number) { const L = this.lights.reduce((a, b) => (a.life < b.life ? a : b)); L.l.position.copy(pos); L.l.intensity = power; L.life = 0.12; }
  muzzle(pos: THREE.Vector3, dir: THREE.Vector3, big: number, sighting = false) { // (at the sight the smoke is drawn thin on the glass instead, so you can follow your shell)
    if (sighting) { this.flashLight(pos, 60 * big); this.onBlast?.(pos, big, false); return; }
    this.spawn(GLOW, tv.copy(pos).addScaledVector(dir, 0.6 * big), V0, 0.08, 5 * big, 10, 0xffd090, 0xff7020);
    for (let i = 0; i < 3; i++) this.spawn(this.fireball(), tv.copy(pos).addScaledVector(dir, (0.5 + i * 0.9) * big), dir.clone().multiplyScalar(8), 0.1 + i * 0.02, (2.2 - i * 0.5) * big, 6, 0xffffff, 0xff8030);
    for (let i = 0; i < 7; i++) this.spawn(this.puff(), tv.copy(pos).addScaledVector(dir, 1 + i * 0.5), dir.clone().multiplyScalar(6 + i * 2).add(new THREE.Vector3(rnd(-1.5, 1.5), rnd(1, 2), rnd(-1.5, 1.5))), rnd(1.6, 2.8), 1.5 * big, 3 * big, 0xd8d0c0, 0x8a8478, 0.6, 0.6);
    this.flashLight(pos, 60 * big); if (big > 1) this.onBlast?.(pos, big, false);
  }
  explosion(pos: THREE.Vector3, size: number, dirt = true) {
    const at = (s: number) => tv.set(pos.x + rnd(-s, s), pos.y + rnd(0, s), pos.z + rnd(-s, s));
    this.spawn(GLOW, tv.copy(pos).setY(pos.y + 0.5), V0, 0.16, 7 * size, 12 * size, 0xffc890, 0xc04010, 0, 0.7);
    for (let i = 0; i < 4 + size * 2; i++) this.spawn(this.fireball(), at(size * 1.1), new THREE.Vector3(rnd(-3, 3) * size, rnd(1, 6) * size, rnd(-3, 3) * size), rnd(0.35, 0.75), rnd(1.4, 2.4) * size, 2.2 * size, 0xffe8d0, 0x902006, 0, 0.62);
    for (let i = 0; i < 8 + size * 4; i++) { const a = Math.random() * 6.28, sp = rnd(2, 2 + 6 * size); this.spawn(SPARK, pos, new THREE.Vector3(Math.cos(a) * sp, rnd(4, 4 + 10 * size), Math.sin(a) * sp), rnd(0.5, 1), 0.5, 0, 0xffe0a0, 0xff6020, -16); }
    for (let i = 0; i < 9 + size * 4; i++) { const a = Math.random() * 6.28, sp = rnd(1, 4); this.spawn(this.puff(), at(size), new THREE.Vector3(Math.cos(a) * sp, rnd(2, 6), Math.sin(a) * sp), rnd(2.5, 5.5), 2.6 * size, 2.6 * size, dirt ? 0x5a4a3a : 0x322c28, 0x9a948a, 0.8, 0.85); }
    if (dirt) for (let i = 0; i < 8 + size * 3; i++) {
      const b = this.bits[this.nextBit]; this.nextBit = (this.nextBit + 1) % MAX_DEBRIS; const a = Math.random() * 6.28, sp = rnd(3, 10);
      b.p.copy(pos); b.v.set(Math.cos(a) * sp, rnd(6, 16), Math.sin(a) * sp); b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); b.s = 0.5 + Math.random() * size * 0.7; b.life = 3;
    }
    this.flashLight(pos, 200 * size); if (size > 1) this.onBlast?.(pos, size, true);
    if (dirt && pos.y - heightAt(this.T, pos.x, pos.z) < 1.5) this.crater(pos.x, pos.z, 1.5 + size * 1.2);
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
  /** a tall column that leans with the wind: something burning a long way off, or a chimney */
  column(pos: THREE.Vector3, size = 1) { this.spawn(this.puff(), pos, new THREE.Vector3(rnd(1.2, 2.2), rnd(5, 7) , rnd(0.2, 0.9)), 11 * Math.sqrt(size), 2.6 * size, 1.5 * size, 0x26221f, 0x6a645e, 0.55, 0.55); }
  /** a missile's trail: thin, white, and it hangs where it was laid */
  trail(pos: THREE.Vector3) { this.spawn(this.puff(), pos, V0, rnd(1.8, 2.6), 0.9, 1.5, 0xe8e4dc, 0xd0ccc4, 0, 0.7); this.spawn(GLOW, pos, V0, 0.07, 3, 0, 0xffc070, 0xff7020); }
  /** the air wrung out at a wingtip in a hard turn */
  wisp(pos: THREE.Vector3, k: number) { this.spawn(this.puff(), pos, V0, 0.7, 0.28, 0.5, 0xffffff, 0xf0f2f4, 0, 0.4 * k); }
  fire(pos: THREE.Vector3) { this.spawn(this.fireball(), tv.set(pos.x + rnd(-0.5, 0.5), pos.y + Math.random(), pos.z + rnd(-0.5, 0.5)), new THREE.Vector3(0, 2.5, 0), 0.55, 1.6, 1.2, 0xffffff, 0xc04010); }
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
    if (what === 'water') { for (let i = 0; i < 16; i++) this.spawn(this.puff(), tv.set(pos.x + rnd(-0.5, 0.5) * size, pos.y, pos.z + rnd(-0.5, 0.5) * size), new THREE.Vector3(rnd(-0.7, 0.7), rnd(4, 15) * Math.sqrt(size), rnd(-0.7, 0.7)), rnd(0.9, 1.7), 0.9 * size, 1.5 * size, 0xe8f0f0, 0xb8c8cc, -7, 0.75); for (let i = 0; i < 9; i++) { const a = i * 0.7, q = rnd(2, 4) * size; this.spawn(this.puff(), pos, new THREE.Vector3(Math.cos(a) * q, 0.6, Math.sin(a) * q), 1, 0.7 * size, 1.6 * size, 0xe0ecec, 0xc0d0d4, -1, 0.5); } return; }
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
  draw(eye: THREE.Vector3) {
    this.smokes.draw(eye); this.glows.draw(eye);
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

// The Iron Tide battlefield in 3D: terrain with blended photo textures, the river, sky and haze, sun shadows, forests
// (instanced, chunked, culled by distance; trees fall when a tank drives through them), villages with real collision,
// bridges, rocks and props. Owner Playtest Feedback #1, item 1 ("not a grey blob with sticks").
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getGL } from '../../../engine/gl';
import { SIZE, N, CELL, HALF, heightAt, normalAt, mulberry, distToPolyline, type Terrain } from './terrain';
import type { Physics } from './physics';
import { makeBridge, pierSpots, makeWindmill } from './models';
import { Building, windowGlow } from './buildings';
import { placeKit, mergeKit, at as put, type KitPart } from '../../../engine/kit';
import { Sun, Contact, bakeShade } from './shade';
import { Bank } from './bank';
import { Row } from './row';
import { Clouds } from './clouds';
import { layHaze } from './haze';
import { RIM } from './tankModel';
import { Marks, Grass, FIELD, ROAD, landMap, sideMap, groundAt } from './ground';
import { Eye, Herd } from './herd';
import { Forest, KINDS, BUSH, SNAG, blow, whip, type Tree } from './trees';
import grassC from '../../../assets/textures/iron/grass_color.jpg?url';
import grassN from '../../../assets/textures/iron/grass_normal.jpg?url';
import dirtC from '../../../assets/textures/iron/dirt_color.jpg?url';
import mudC from '../../../assets/textures/iron/mud_color.jpg?url';
import rockC from '../../../assets/textures/iron/rock_color.jpg?url';
import rockN from '../../../assets/textures/iron/rock_normal.jpg?url';
import gravelC from '../../../assets/textures/iron/gravel_color.jpg?url';
import gravelN from '../../../assets/textures/iron/gravel_normal.jpg?url';
import dirtN from '../../../assets/textures/iron/dirt_normal.jpg?url';
import mudN from '../../../assets/textures/iron/mud_normal.jpg?url';
import mossC from '../../../assets/textures/iron/moss_color.jpg?url';
import mossN from '../../../assets/textures/iron/moss_normal.jpg?url';
import { MOODS, type Mood } from './moods';
import { Dressing } from './dressing';
import { Wilds } from './wilds';

const L = new THREE.TextureLoader();
/** every picture made for this battle: those that only a rewritten shader reads can be found nowhere else when it is over */
let hands: THREE.Texture[] = [];
function tex(url: string, srgb: boolean) { const t = L.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; hands.push(t); return t; }
/** several tiling pictures of one size in one texture: a graphics card may refuse a shader that reads more than sixteen */
function stack(urls: string[], n = 512) {
  const data = new Uint8Array(n * n * 4 * urls.length); for (let i = 0; i < data.length; i += 4) { data[i] = data[i + 1] = 128; data[i + 2] = data[i + 3] = 255; }
  const t = new THREE.DataArrayTexture(data, n, n, urls.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; hands.push(t);
  void Promise.all(urls.map((u, k) => new Promise<void>((done) => { const im = new Image(); im.onerror = () => done(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true })!; x.translate(0, n); x.scale(1, -1); x.drawImage(im, 0, 0, n, n); data.set(x.getImageData(0, 0, n, n).data, k * n * n * 4); done(); }; im.src = u; }))).then(() => { t.needsUpdate = true; }); return t;
}

export type { Tree } from './trees';
export interface House { x: number; z: number; w: number; d: number; h: number; rot: number; obj: Building; body: import('cannon-es').Body; hp: number; ruined: boolean; /** its rubble ground flat by something heavy */ flat?: boolean; kind: number }

/** a boulder about a metre across: a rough ball split along a dozen flat faces, as rock breaks */
function boulder(seed: number) {
  const R = mulberry(seed * 77), g = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal')), P = g.getAttribute('position') as THREE.BufferAttribute, d = new THREE.Vector3();
  const cuts = Array.from({ length: 13 }, () => ({ n: new THREE.Vector3(R() * 2 - 1, R() * 1.7 - 0.7, R() * 2 - 1).normalize(), k: 0.36 + R() * 0.2 })), sx = 0.85 + R() * 0.4, sz = 0.85 + R() * 0.4;
  for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i).normalize(); let r = 0.62; for (const c of cuts) { const q = d.dot(c.n); if (q > 0.05) r = Math.min(r, c.k / q); } r += Math.sin(d.x * 11 + seed) * Math.sin(d.y * 13) * Math.sin(d.z * 12 + seed) * 0.016; P.setXYZ(i, d.x * r * sx, d.y * r + 0.22, d.z * r * sz); }
  return toCreasedNormals(g, 0.45);
}

/** haze mixes in real light now (picture.ts), where pale air covers more: a little thinner, darker and bluer looks as far off as it did */
const THIN = 0.8, air = (c: number) => new THREE.Color(c).multiply(new THREE.Color(0.66, 0.74, 0.86));

export class BattleWorld {
  scene = new THREE.Scene();
  sun: Sun; readonly contact: Contact;
  trees: Tree[] = [];
  treeGrid = new Map<number, Tree[]>();
  houses: House[] = [];
  forest!: Forest; private falling = new Set<Tree>();
  water!: THREE.Mesh;
  private waterNormal!: THREE.Texture; private waterT = { value: 0 };
  constructor(public T: Terrain, public P: Physics, public quality: 'low' | 'medium' | 'high', private calm = false, readonly mood: Mood = MOODS.day) {
    const S = this.scene, HAZE = air(mood.haze), SUN = new THREE.Vector3(...mood.sun).normalize(), glare = new THREE.Color(mood.sunC).multiplyScalar(mood.glare);
    S.background = new THREE.Color(HAZE);
    layHaze(); S.fog = new THREE.FogExp2(HAZE, -mood.fog * THIN * (quality === 'low' ? 1.45 : 1));
    // sky: a photograph (ambientCG, CC0) turned so that its sun is the sun that casts the shadows, sinking into haze
    const skyT = L.load(mood.sky, () => this.lightFrom(sky)); skyT.colorSpace = THREE.SRGBColorSpace; skyT.wrapS = THREE.RepeatWrapping; skyT.generateMipmaps = false; skyT.minFilter = THREE.LinearFilter;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { tSky: { value: skyT }, hz: { value: new THREE.Color(HAZE) }, sunDir: { value: SUN }, turn: { value: mood.skySun - Math.atan2(SUN.z, SUN.x) / (Math.PI * 2) }, ground: { value: 0 }, gain: { value: mood.gain }, glare: { value: glare } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tSky; uniform vec3 hz; uniform vec3 sunDir; uniform float turn; uniform float ground; uniform float gain; uniform vec3 glare; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); vec2 uv = vec2(fract(atan(d.z, d.x) / 6.2831853 + turn), clamp(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963, 0.004, 0.996));
        vec3 c = texture2D(tSky, uv).rgb; c = c * (1.0 + 1.6 * dot(c, vec3(0.33)) * dot(c, vec3(0.33))); // give the bright clouds their light back
        c = mix(hz, min(c * 1.15 * gain, vec3(1.5)), smoothstep(0.0, 0.2, d.y)); c = mix(c, vec3(0.13, 0.12, 0.06), ground * smoothstep(0.0, -0.08, d.y)); float s = max(dot(d, sunDir), 0.0);
        c += glare * (pow(s, 1800.0) * 4.0 + pow(s, 24.0) * 0.18); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    sky.name = 'sky'; sky.frustumCulled = false; sky.renderOrder = -1; S.add(sky); this.sky = sky;
    S.add(new THREE.HemisphereLight(...mood.hemi)); windowGlow(mood.lamps);
    RIM.set(HAZE).multiplyScalar(0.24 * Math.min(1, mood.gain) * mood.env);
    this.sun = new Sun(S, mood.sun, mood.sunC, mood.sunI, quality, mood.glare > 0.4 ? 0.62 : 0);
    const land = landMap(T); this.road = new THREE.DataTexture(land, ROAD, ROAD); this.road.magFilter = this.road.minFilter = THREE.LinearFilter; this.road.needsUpdate = true;
    this.clouds = new Clouds(T.seed, mood, quality); S.add(this.clouds.mesh);
    this.buildTerrain();
    this.marks = new Marks(T).paint(); S.add(this.marks.mesh);
    for (const v of T.villages) for (const h of v.houses) this.marks.floor(h.x, h.z, h.w + 0.8, h.d + 0.8, h.rot);
    this.grass = new Grass(T, this.marks, quality, calm, this.road, SUN); S.add(this.grass.group);
    this.buildWater();
    this.buildBridges();
    this.buildVillages();
    this.buildForests(); bakeShade(land, T, this.trees);
    this.buildRocks();
    this.contact = new Contact(T); S.add(this.contact.mesh);
    this.dressing = new Dressing(T, P, quality); S.add(this.dressing.group);
    if (mood.rain) this.buildRain(quality === 'low' ? 700 : 2200);
    // night: lights that have to exist from the start (adding one mid-battle would rebuild every shader): the lantern, and two starshells
    if (mood.sight < 300) { this.lamp = new THREE.PointLight(0xffc070, 0, 230, 1.6); S.add(this.lamp); for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xfff0d8, 0, 420, 1.5); S.add(l); this.shells.push(l); } }
  }
  private sky!: THREE.Mesh; private wilds!: Wilds;
  private lamp: THREE.PointLight | null = null; private shells: THREE.PointLight[] = []; private glow: THREE.Sprite | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  /** give back everything the graphics card holds for this battle (what is shared with the next one is simply sent again) */
  dispose() {
    this.envRT?.dispose(); this.forest?.dispose(); const seen = new Set<unknown>(), tex = (v: unknown) => { if (v && (v as THREE.Texture).isTexture && !seen.has(v)) { seen.add(v); (v as THREE.Texture).dispose(); } };
    this.scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh; m.geometry?.dispose(); m.skeleton?.dispose(); if ((o as THREE.InstancedMesh).isInstancedMesh || (o as unknown as { _matricesTexture?: unknown })._matricesTexture) (o as THREE.InstancedMesh).dispose(); (o as THREE.DirectionalLight).shadow?.dispose();
      for (const q of [m.material, m.customDepthMaterial].flat()) if (q) { for (const v of Object.values(q)) tex(v); const u = (q as THREE.ShaderMaterial).uniforms; if (u) for (const k in u) tex(u[k]?.value); }
    });
    tex(this.waterNormal); hands.forEach(tex); hands = [];
  }
  /** the lantern at p: the light it throws, and its glow in the haze */
  beacon(p: THREE.Vector3) {
    this.lamp?.position.copy(p); const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 1, 32, 32, 32); for (let i = 0; i <= 16; i++) { const k = i / 16; g.addColorStop(k, `rgba(255,${Math.round(214 - 60 * k)},${Math.round(140 - 80 * k)},${(0.75 * Math.exp(-k * 7) * (1 - k) ** 2).toFixed(4)})`); } x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.glow.position.copy(p); this.glow.scale.setScalar(26); this.scene.add(this.glow); this.beaconPower(1);
  }
  /** the smoke and dust are lit by this mission's sun and sky */
  lightSmoke(fx: { light(sun: THREE.Vector3, sunC: THREE.Color, amb: THREE.Color): void }) { const m = this.mood; fx.light(new THREE.Vector3(...m.sun).normalize(), new THREE.Color(m.sunC).multiplyScalar(0.24 * m.sunI), new THREE.Color(m.hemi[0]).lerp(new THREE.Color(1, 1, 1), 0.35).multiplyScalar(0.95 * m.env * Math.min(1, m.gain) * (m.sunI < 1 && m.gain < 0.56 && m.wet < 0.5 ? 0.3 : 1))); }
  beaconPower(k: number) { if (this.lamp) this.lamp.intensity = 420 * k; if (this.glow) this.glow.material.opacity = k; }
  /** starshells drifting down under their parachutes */
  starlight(S: { pos: THREE.Vector3; life: number }[]) { this.shells.forEach((l, i) => { const s = S[i]; l.intensity = s ? 2600 * Math.min(1, s.life / 3) * (0.9 + 0.1 * Math.sin(s.life * 23)) : 0; if (s) l.position.copy(s.pos); }); }
  /** the mist thins as the morning goes on */
  setFog(k: number) { (this.scene.fog as THREE.FogExp2).density = -this.mood.fog * THIN * (this.quality === 'low' ? 1.45 : 1) * k; }
  readonly dressing: Dressing; readonly clouds: Clouds;

  readonly road: THREE.DataTexture; readonly marks: Marks; readonly grass: Grass;
  /** the sky lights the metal, the mud and the shade: the same picture, with the field below it, as image-based light */
  private lightFrom(sky: THREE.Mesh) {
    const m = (sky.material as THREE.ShaderMaterial).clone(), pm = new THREE.PMREMGenerator(getGL().renderer), s = new THREE.Scene(); m.uniforms.ground.value = 1; m.toneMapped = false;
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), m)); this.envRT = pm.fromScene(s, 0.02, 0.1, 100); this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = this.mood.env; m.dispose(); pm.dispose();
  }

  private buildTerrain() {
    const T = this.T, geo = new THREE.PlaneGeometry(SIZE, SIZE, N - 1, N - 1); geo.rotateX(-Math.PI / 2);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, T.h[i]);
    geo.setAttribute('splat', new THREE.Float32BufferAttribute(T.splat, 4));
    geo.computeVertexNormals();
    const low = this.quality === 'low', mat = new THREE.MeshStandardMaterial({ map: tex(grassC, true), roughness: 1, metalness: 0 });
    const side = new THREE.DataTexture(sideMap(T), ROAD, ROAD, THREE.RedFormat); side.magFilter = side.minFilter = THREE.LinearFilter; side.unpackAlignment = 1; side.needsUpdate = true; hands.push(side);
    const u: Record<string, THREE.IUniform> = { tDirt: { value: tex(dirtC, true) }, tMud: { value: tex(mudC, true) }, tRock: { value: tex(rockC, true) }, tGravel: { value: tex(gravelC, true) }, tMoss: { value: tex(mossC, true) }, tRoad: { value: this.road }, tSide: { value: side }, uWet: { value: this.mood.wet }, uPlot: { value: Array.from({ length: 18 }, (_, i) => { const p = T.plots[i]; return p ? new THREE.Vector4(p.x, p.z, p.rot, Math.hypot(p.w, p.d) + 3) : new THREE.Vector4(0, 0, 0, -1); }) } };
    if (!low) u.nAll = { value: stack([grassN, dirtN, mudN, rockN, gravelN, mossN]) }; // (one texture, not six: seventeen in this shader was one more than a Mac allows, and the ground was not drawn at all)
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; varying vec4 vSplat; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSplat = splat; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tDirt; uniform sampler2D tMud; uniform sampler2D tRock; uniform sampler2D tGravel; uniform sampler2D tMoss; uniform sampler2D tRoad; uniform sampler2D tSide; uniform float uWet; uniform vec4 uPlot[18];
float offRoad(vec2 p){ return (texture2D(tSide, p / ${SIZE.toFixed(1)} + 0.5).r * 255.0 - 128.0) / 14.0; }
// the road across its width: worn down where the wheels go, high in the middle, a shallow ditch outside
float ridge(float s, float w){ float a = abs(s); return -0.16 * exp(-pow((a - 1.55 - w) / 0.42, 2.0)) - 0.20 * exp(-pow((a - 6.3 - w * 2.0) / 0.8, 2.0)) + 0.05 * exp(-pow((a - 3.6) / 0.7, 2.0)); }
${low ? '' : 'uniform highp sampler2DArray nAll;\nvec2 tn(float k, vec2 uv){ return texture(nAll, vec3(uv, k)).xy * 2.0 - 1.0; }'}
varying vec4 vSplat; varying vec3 vWP; varying vec3 vWN; float kMoss, kDirt, kMud, kRoad, kRock, kDitch, kRut = 0.0, gRough; vec3 rw; ${FIELD}
#define RIVER ${T.waterY.toFixed(2)}
float lum(vec3 c){ return dot(c, vec3(0.3, 0.6, 0.1)); }
// one ground meets another where its stones stand up through the other's soil, not in a smooth fade
float meet(float k, float top, float under){ return smoothstep(0.32, 0.68, k + (top - under) * 0.9 * (1.0 - abs(k * 2.0 - 1.0))); }`)
        .replace('#include <map_fragment>', `
vec2 wp = vWP.xz; float away = length(vViewPosition);
// two scales of the same texture, blended by a slow noise: no visible tiling at a kilometre
float mv = vn(wp / 90.0) * 0.5 + vn(wp / 23.0) * 0.3 + vn(wp / 3.1) * 0.2, big = smoothstep(20.0, 160.0, away);
vec3 grass = mix(texture2D(map, wp / 5.0).rgb, texture2D(map, mat2(0.8, 0.6, -0.6, 0.8) * wp / 43.0).rgb * 0.5 + texture2D(map, mat2(0.28, -0.96, 0.96, 0.28) * wp / 101.0).rgb * 0.5, 0.25 + big * 0.7) * fieldTint(wp);
vec3 moss = mix(texture2D(tMoss, wp / 4.6).rgb, texture2D(tMoss, wp / 27.0).rgb, big * 0.6) * vec3(0.72, 0.68, 0.5);
vec2 wq = bent(wp); float km = smoothstep(0.4, 0.66, vn(wq / 19.0) * 0.5 + vn(mat2(0.6, -0.8, 0.8, 0.6) * wq / 6.7) * 0.3 + vn(wp / 2.3) * 0.2); kMoss = mix(meet(km, lum(moss) * 2.0, lum(grass) * 2.0), 0.36 + km * 0.2, big);
vec3 col = mix(grass, moss, kMoss * 0.85); vec4 plot = texture2D(tRoad, wp / ${SIZE.toFixed(1)} + 0.5) * step(max(abs(wp.x), abs(wp.y)), ${HALF.toFixed(1)}); col = crop(col, plot.y); float under = lum(col) * 2.2;
// under the blades it is darker: they shade their own roots
col *= mix(vec3(0.50, 0.58, 0.44), vec3(1.0), smoothstep(15.0, 95.0, away));
vec3 dirt = mix(texture2D(tDirt, wp / 5.0).rgb, texture2D(tDirt, wp / 37.0).rgb, 0.15 + big * 0.5);
vec3 mud = texture2D(tMud, wp / 4.5).rgb * 0.8, gravel = mix(texture2D(tGravel, wp / 3.0).rgb, texture2D(tGravel, wp / 19.0).rgb, big * 0.6);
rw = pow(abs(vWN), vec3(4.0)); rw /= rw.x + rw.y + rw.z; vec3 rock = texture2D(tRock, vWP.zy / 14.0).rgb * rw.x + texture2D(tRock, wp / 14.0).rgb * rw.y + texture2D(tRock, vWP.xy / 14.0).rgb * rw.z;
rock = mix(rock, (texture2D(tRock, vWP.zy / 61.0).rgb * rw.x + texture2D(tRock, wp / 61.0).rgb * rw.y + texture2D(tRock, vWP.xy / 61.0).rgb * rw.z), 0.25 + big * 0.35) * mix(vec3(0.72, 0.68, 0.62), vec3(1.05, 1.0, 0.95), mv);
float kd = clamp(vSplat.x * 0.9 + (mv - 0.5) * 0.7, 0.0, 1.0); kDirt = mix(meet(kd, lum(dirt) * 2.2, under), smoothstep(0.1, 0.9, kd), big); col = mix(col, dirt, kDirt);
// ploughed land: brown, in furrows you can see from close by
// (they run the way this field lies)
float fur = 0.5; if (plot.z > 0.01 && away < 120.0) for (int i = 0; i < 18; i++) { vec2 q = wp - uPlot[i].xy; if (dot(q, q) < uPlot[i].w * abs(uPlot[i].w)) { fur = 0.5 + 0.5 * sin((q.x * sin(uPlot[i].z) + q.y * cos(uPlot[i].z) + vn(wp / 9.0) * 0.5) * 5.2); break; } } col = mix(col, dirt * vec3(0.78, 0.68, 0.6) * mix(1.0, 0.62 + 0.6 * fur, 1.0 - smoothstep(25.0, 110.0, away)), plot.z * (1.0 - plot.x)); kDirt = max(kDirt, plot.z);
float dry = vWP.y - RIVER, shore = smoothstep(4.6, 1.6, dry + (mv - 0.5) * 3.0); kMud = meet(clamp(vSplat.w * 1.15 * shore + (mv - 0.5) * 0.4, 0.0, 1.0), lum(mud) * 2.0, under);
// the bank: grey silt, a belt of washed gravel, and a dark wet line where the water has just been
mud = mix(vec3(lum(mud)), mud, 0.6) * vec3(0.86, 0.83, 0.76); float peb = smoothstep(0.35, 0.62, vn(wp / 5.0) * 0.6 + vn(wp / 1.3) * 0.4 + 0.16 * smoothstep(1.6, 0.3, dry)) * smoothstep(2.6, 1.0, dry); mud = mix(mud, gravel * vec3(0.80, 0.79, 0.76), peb); col = mix(col, mud, kMud);
float damp = smoothstep(0.75 + 0.5 * vn(wp / 3.0), 0.1, dry) * kMud;
// the road: gravel between two worn ruts of bare earth, grass down the middle, edges that crumble away into the verge
float roadS = 9.0, wob = (vn(wp / 7.0) - 0.5) * 0.55; vec2 roadN = vec2(0.0); kRoad = 0.0; kDitch = 0.0;
if (plot.x > 0.0) {
  roadS = offRoad(wp); float ra = abs(roadS), near = 1.0 - smoothstep(60.0, 220.0, away), chip = (vn(wp / 1.7) - 0.5) * 1.5 + (vn(wp / 0.6) - 0.5) * 0.7;
  kRoad = meet(smoothstep(5.2, 3.5, ra + chip), lum(gravel) * 1.8, under);
  float rut = exp(-pow((ra - 1.55 - wob) / 0.55, 2.0)), mid = smoothstep(0.85, 0.25, ra + chip * 0.35) * smoothstep(0.28, 0.6, vn(wp / 5.5 + 9.0));
  vec3 way = mix(gravel * vec3(0.92, 0.86, 0.76), dirt * vec3(1.05, 0.98, 0.88), 0.34 + 0.3 * vn(wp / 6.0)); way = mix(way, dirt * vec3(0.62, 0.56, 0.50), rut * 0.85 * (0.75 + 0.5 * vn(wp / 2.1)));
  way = mix(way, mix(col, way, 0.25), mid * 0.9); col = mix(col, way, kRoad);
  kDitch = exp(-pow((ra - 6.3 - wob * 2.0) / 0.75, 2.0)) * (1.0 - plot.y); col *= 1.0 - 0.34 * kDitch; kRut = rut * kRoad;
  vec2 g = vec2(offRoad(wp + vec2(1.2, 0.0)) - offRoad(wp - vec2(1.2, 0.0)), offRoad(wp + vec2(0.0, 1.2)) - offRoad(wp - vec2(0.0, 1.2))); g /= max(length(g), 0.01);
  roadN = -g * (ridge(roadS + 0.12, wob) - ridge(roadS - 0.12, wob)) / 0.24 * 1.25 * near;
}
kRock = meet(clamp(vSplat.y * 1.1 + (mv - 0.5) * 0.45, 0.0, 1.0), lum(rock) * 1.8, under); col = mix(col, rock, kRock);
// wet mud shines, and lies in puddled patches
float wet = kMud * smoothstep(0.5, 0.85, vn(wp / 11.0) * 0.55 + vn(wp / 2.7) * 0.25 + (1.0 - lum(mud) * 3.5) * 0.25) * smoothstep(0.5, 1.0, vSplat.w) * (1.0 - kRoad) * (1.0 - kRock); 
// rain: everything darker and smoother, and standing water in the ruts of the road
wet = max(wet, uWet * smoothstep(0.52, 0.66, vn(wp / 7.0) * 0.6 + vn(wp / 1.9) * 0.4) * max(kRoad, kMud) * 0.95 * (1.0 - kRoad * 0.7 * (1.0 - kRut))); col *= (1.0 - 0.3 * wet) * (1.0 - 0.24 * uWet); col *= 1.0 - 0.42 * damp; gRough = mix(0.95 - 0.35 * uWet * (0.4 + 0.6 * mv), mix(0.28, 0.08, uWet), wet); gRough = mix(gRough, 0.38, damp * 0.8);
col *= mix(vec3(1.0), vec3(0.36, 0.40, 0.44), plot.w); // under trees, along walls, in hollows
diffuseColor.rgb *= col;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
        .replace('#include <normal_fragment_maps>', low ? '' : `
vec2 bn = mix(tn(0.0, wp / 5.0), tn(5.0, wp / 4.6), kMoss * 0.85); bn = mix(bn, tn(1.0, wp / 5.0) * 1.2, kDirt); bn = mix(bn, tn(2.0, wp / 4.5) * (1.3 - wet), kMud); bn = mix(bn, tn(4.0, wp / 3.0) * 1.3, kRoad);
vec2 ra = tn(3.0, vWP.zy / 14.0), rb = tn(3.0, wp / 14.0), rc = tn(3.0, vWP.xy / 14.0);
vec3 dn = mix(vec3(bn.x, 0.0, bn.y), vec3(rb.x * rw.y + rc.x * rw.z, ra.y * rw.x + rc.y * rw.z, ra.x * rw.x + rb.y * rw.y) * 1.5, kRock) * mix(1.0, 0.45, smoothstep(30.0, 300.0, away));
normal = normalize((viewMatrix * vec4(normalize(vWN + dn + vec3(roadN.x, 0.0, roadN.y)), 0.0)).xyz);`);
    };
    mat.customProgramCacheKey = () => low ? 'iron-terrain-low' : 'iron-terrain';
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 'terrain';
    this.scene.add(m); this.wilds = new Wilds(T, mat); this.scene.add(this.wilds.group);
  }

  private buildWater() {
    const T = this.T, pts = T.riverOn, w = 110, verts: number[] = [], idx: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i], [nx, nz] = pts[Math.min(pts.length - 1, i + 1)], [px, pz] = pts[Math.max(0, i - 1)];
      const dx = nx - px, dz = nz - pz, L2 = Math.hypot(dx, dz) || 1, ox = (-dz / L2) * w / 2, oz = (dx / L2) * w / 2;
      verts.push(x + ox, T.waterY, z + oz, x - ox, T.waterY, z - oz);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setIndex(idx); g.computeVertexNormals();
    // the river: clear and brown over the shallows, dark green where it is deep, foam where it laps the bank and streaks on the
    // current; it mirrors the sky more the flatter you look at it (docs/polish-notes.md, Water)
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, img = x.createImageData(256, 256), H = new Float32Array(65536), RW = mulberry(8), lat = Float32Array.from({ length: 4096 }, () => RW());
    const nz = (u: number, v: number, f: number) => { const a = Math.floor(u * f), b = Math.floor(v * f), p = u * f - a, q = v * f - b, P = p * p * (3 - 2 * p), Q = q * q * (3 - 2 * q), g2 = (i: number, j2: number) => lat[(((j2 % f) + f) % f * 61 + ((i % f) + f) % f * 7 + f * 131) % 4096]; return (g2(a, b) * (1 - P) + g2(a + 1, b) * P) * (1 - Q) + (g2(a, b + 1) * (1 - P) + g2(a + 1, b + 1) * P) * Q; };
    // choppy little crests: layered noise folded at its middle, bent by more noise so nothing lines up
    for (let j2 = 0; j2 < 256; j2++) for (let i = 0; i < 256; i++) { let u = i / 256, v = j2 / 256, h = 0; const bu = nz(u, v, 4) * 0.12, bv = nz(v, u, 5) * 0.12; u += bu; v += bv; for (const [f, k] of [[5, 1], [11, 0.6], [23, 0.34], [47, 0.17]]) h += (1 - Math.abs(nz(u, v, f) * 2 - 1)) ** 1.6 * k; H[j2 * 256 + i] = h; }
    for (let j2 = 0; j2 < 256; j2++) for (let i = 0; i < 256; i++) { const o = (j2 * 256 + i) * 4, q = (a: number, b: number) => H[((b + 256) % 256) * 256 + ((a + 256) % 256)]; img.data[o] = 128 + (q(i - 1, j2) - q(i + 1, j2)) * 330; img.data[o + 1] = 128 + (q(i, j2 - 1) - q(i, j2 + 1)) * 330; img.data[o + 2] = Math.min(255, Math.max(0, H[j2 * 256 + i] * 125)); img.data[o + 3] = 255; }
    x.putImageData(img, 0, 0); this.waterNormal = new THREE.CanvasTexture(c); this.waterNormal.wrapS = this.waterNormal.wrapT = THREE.RepeatWrapping; this.waterNormal.anisotropy = 4;
    const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0, transparent: true, side: THREE.DoubleSide, envMapIntensity: 1.35 });
    // the bridge's piers stand in the current: white where it breaks on them, and a torn wake behind
    const piers = T.bridges.slice(0, 4).flatMap((b) => pierSpots(b.len + 20).map((z) => new THREE.Vector4(b.x + z * Math.sin(b.rot), b.z + z * Math.cos(b.rot), Math.cos(b.rot), Math.sin(b.rot)))); if (!piers.length) piers.push(new THREE.Vector4(1e5, 1e5, 1, 0));
    wm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tLand: { value: this.grass.land }, tRip: { value: this.waterNormal }, uT: this.waterT, uY: { value: T.waterY }, uPier: { value: piers } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 flow; varying vec2 vFlow; varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow; vWP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform highp sampler2D tLand; uniform sampler2D tRip; uniform float uT; uniform float uY; varying vec2 vFlow; varying vec3 vWP; float foam; vec2 rip; uniform vec4 uPier[${piers.length}];
float bed(vec2 p){ if (max(abs(p.x), abs(p.y)) > ${(HALF - 0.5).toFixed(1)}) return uY - 2.0; vec2 g = (p + ${HALF.toFixed(1)}) / ${CELL.toFixed(5)}, f = fract(g); ivec2 c = ivec2(clamp(floor(g), 0.0, ${(N - 2).toFixed(1)}));
  float a = texelFetch(tLand, c, 0).x, b = texelFetch(tLand, c + ivec2(1, 0), 0).x, d = texelFetch(tLand, c + ivec2(0, 1), 0).x, e = texelFetch(tLand, c + ivec2(1, 1), 0).x;
  return f.x + f.y < 1.0 ? a + f.x * (b - a) + f.y * (d - a) : e + (1.0 - f.x) * (d - e) + (1.0 - f.y) * (b - e); }`)
        .replace('#include <color_fragment>', `
vec2 fl = normalize(vFlow), wq = vWP.xz; vec3 r1 = texture2D(tRip, wq / 15.0 - fl * uT * 0.055).xyz, r2 = texture2D(tRip, vec2(-wq.y, wq.x) / 7.3 - vec2(-fl.y, fl.x) * uT * 0.13).xyz;
float deep = max(0.0, uY - bed(wq) + (r1.z - 0.4) * 0.12); rip = (r1.xy - 0.5) * 1.2 + (vec2(r2.y, -r2.x) + vec2(-0.5, 0.5)) * 0.9; rip *= mix(1.0, 0.3, smoothstep(60.0, 500.0, length(vViewPosition)));
float lap = 0.5 + 0.5 * sin(uT * 1.3 + r2.z * 4.0), edge = (1.0 - smoothstep(0.02, 0.10 + 0.12 * lap, deep)) * smoothstep(0.35, 0.75, r1.z * 0.6 + r2.z * 0.6), streak = smoothstep(0.62, 0.9, r1.z * 0.7 + r2.z * 0.5) * smoothstep(1.8, 0.5, deep);
foam = clamp(edge * (0.35 + 0.9 * r2.z) + streak * 0.16, 0.0, 0.85);
for (int i = 0; i < ${piers.length}; i++) { vec4 P = uPier[i]; vec2 o = wq - P.xy; if (dot(o, o) > 900.0) continue; vec2 q = vec2(o.x * P.z - o.y * P.w, o.x * P.w + o.y * P.z), way = vec2(fl.x * P.z - fl.y * P.w, fl.x * P.w + fl.y * P.z); if (way.x < 0.0) { q.x = -q.x; way.x = -way.x; }
  float d = length(max(abs(q) - vec2(4.6, 1.5), 0.0)) - 0.5, tear = r1.z * 0.65 + r2.z * 0.6, s = q.x - 4.5, wide = 1.6 + s * 0.10, side = abs(q.y - way.y / max(way.x, 0.3) * max(s, 0.0));
  float ring = smoothstep(1.1, 0.1, d - (q.x < -4.0 ? 0.7 : 0.0)) * smoothstep(0.5, 0.86, tear + 0.10), wake = step(0.0, s) * smoothstep(20.0, 2.0, s) * smoothstep(wide + 1.0, wide - 0.6, side) * smoothstep(0.56, 0.92, tear + 0.20 * smoothstep(wide - 1.4, wide, side));
  foam = max(foam, clamp(ring * 0.8 + wake * 0.6, 0.0, 0.85)); }
vec3 wcol = mix(vec3(0.115, 0.10, 0.052), vec3(0.018, 0.042, 0.036), smoothstep(0.1, 2.4, deep)); diffuseColor.rgb = mix(wcol, vec3(0.62, 0.63, 0.58), foam); diffuseColor.a = max(smoothstep(0.0, 0.05, deep) * (1.0 - exp(-deep * 1.9 - 0.25)), foam * smoothstep(0.0, 0.04, deep));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.07, 0.8, foam);').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3(rip.x * 0.55, 1.0, rip.y * 0.55)), 0.0)).xyz);');
    };
    wm.customProgramCacheKey = () => 'iron-river' + piers.length; const flow: number[] = []; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let k = 0; k < 2; k++) flow.push((b[0] - a[0]) / q, (b[1] - a[1]) / q); }
    g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2)); this.water = new THREE.Mesh(g, wm); this.water.renderOrder = 2; this.water.name = 'river';
    this.water.receiveShadow = true; this.scene.add(this.water);
  }

  private buildBridges() {
    for (const b of this.T.bridges) {
      const y = b.y;
      const br = makeBridge(b.len + 20, y - this.T.waterY + 5); br.position.set(b.x, y, b.z); br.rotation.y = b.rot; this.scene.add(br);
      this.P.box(b.x, y, b.z, 8, 0.8, b.len + 20, b.rot, 'bridge');
      for (const s of [-1, 1]) this.P.box(b.x + Math.cos(b.rot) * s * 3.9, y + 1.6, b.z - Math.sin(b.rot) * s * 3.9, 0.4, 2.4, b.len + 20, b.rot, 'rail');
    }
  }

  row!: Row; private mills: THREE.Object3D[] = [];
  private buildVillages() {
    const T = this.T; this.row = new Row(T.villages.reduce((a, v) => a + v.houses.length, 0)); this.scene.add(this.row.group);
    for (const v of T.villages) {
      for (const hs of v.houses) {
        const y = heightAt(T, hs.x, hs.z);
        const obj = new Building(hs.w, hs.d, hs.h, hs.kind, Math.round(hs.x * 13 + hs.z * 7)); obj.group.position.set(hs.x, y - 0.1, hs.z); obj.group.rotation.y = hs.rot; this.scene.add(obj.group);
        if (hs.ruined) { const q = hs.kind % 2 ? 1 : -1; obj.hit(new THREE.Vector3(q * hs.w * 0.42, hs.h * 0.95, hs.d * 0.2), 2.7, 0.7, true); obj.hit(new THREE.Vector3(-q * hs.w * 0.1, hs.h * 1.1, -hs.d * 0.4), 2.2, 0.6, true); } obj.join(this.row); // (the ruined ones were shelled once already)
        const hb = hs.ruined ? hs.h * 0.7 : hs.h;
        const body = this.P.box(hs.x, y - 0.3 + hb / 2, hs.z, hs.w, hb, hs.d, hs.rot, 'house');
        this.houses.push({ ...hs, obj, body, hp: hs.ruined ? 260 : 600, ruined: false });
      }
      // the square: a windmill on the edge (a landmark you can see from anywhere in the valley), a well, carts, stalls
      const R = mulberry(Math.round(v.x * 7 + v.z));
      const wm = [v.x + v.r * 0.85, v.z - v.r * 0.4];
      const low = Math.min(...[-3, 3].flatMap((x) => [-3, 3].map((z) => heightAt(T, wm[0] + x, wm[1] + z)))), mill = makeWindmill(); mill.group.position.set(wm[0], low + 0.35, wm[1]); mill.group.rotation.y = Math.atan2(v.x - wm[0], v.z - wm[1]) + 0.9; mill.group.traverse((o) => { o.castShadow = o.receiveShadow = true; }); mill.sails.rotation.z = R() * 6; this.mills.push(mill.sails); this.scene.add(mill.group);
      this.P.box(wm[0], heightAt(T, wm[0], wm[1]) + 8, wm[1], 5.6, 16, 5.6, 0, 'house');
      // the street: what people left outside when they went down to the cellars, in a few merged meshes a village
      const props: [string, string, number][] = [['town', 'cart', 3.2], ['town', 'cart-high', 3.2], ['town', 'stall-red', 3.4], ['town', 'stall-green', 3.4], ['survival', 'barrel', 2.4], ['survival', 'box-large', 2.6], ['graveyard', 'hay-bale', 3], ['town', 'fence-broken', 3.5], ['survival', 'resource-wood', 3], ['town', 'planks', 2.8], ['graveyard', 'lightpost-single', 3], ['survival', 'resource-planks', 3], ['town', 'wall-broken', 3], ['graveyard', 'bench', 2.8], ['survival', 'bucket', 2.4], ['graveyard', 'debris-wood', 3.2]], parts: KitPart[] = [];
      const lay = (n: [string, string, number], x: number, z: number, rot: number) => parts.push({ pack: n[0], name: n[1], m: put(x, heightAt(T, x, z), z, rot, n[2]) });
      for (let i = 0; i < 26; i++) {
        const a = R() * Math.PI * 2, d = 12 + R() * (v.r - 18), x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d;
        if (distToPolyline(x, z, T.road).d > 6 && !v.houses.some((h) => Math.hypot(h.x - x, h.z - z) < Math.hypot(h.w, h.d) / 2 + 1)) lay(props[i % props.length], x, z, R() * 6);
      }
      // against the houses: a woodpile, a barrel, a bench by the door
      for (const h of v.houses) for (let k = 0; k < 2; k++) { const s = R() < 0.5 ? 1 : -1, o = (R() - 0.5) * h.w * 0.7, e = h.d / 2 + 0.9; lay(props[[4, 8, 13, 14, 5, 11][Math.floor(R() * 6)]], h.x + Math.cos(h.rot) * o + Math.sin(h.rot) * e * s, h.z - Math.sin(h.rot) * o + Math.cos(h.rot) * e * s, h.rot + (s > 0 ? 0 : Math.PI)); }
      void mergeKit(parts, 'iron', { shadows: this.quality !== 'low' }).then((g) => this.scene.add(g));
      void placeKit(this.scene, 'town', 'fountain-round-detail', 'iron', v.x + 8, heightAt(T, v.x + 8, v.z + 8), v.z + 8, 0, 3.2);
    }
    // a watermill on the river by the first village
    const v0 = T.villages[1], rp = T.river.reduce((b, p) => (Math.hypot(p[0] - v0.x, p[1] - v0.z) < Math.hypot(b[0] - v0.x, b[1] - v0.z) ? p : b));
    void placeKit(this.scene, 'town', 'watermill', 'iron', rp[0] + 40, Math.max(T.waterY, heightAt(T, rp[0] + 40, rp[1])) - 0.5, rp[1], 1.5, 8);
  }

  /** where the trees stand: tall grass, then bushes, then young trees, then the old ones, so no wood ends in a wall */
  private buildForests() {
    const T = this.T, R = mulberry(T.seed * 101 + 7), density = this.quality === 'low' ? 0.45 : this.quality === 'high' ? 1.4 : 1, sum = KINDS.reduce((a, k) => a + k.share, 0);
    const plant = (type: number, x: number, z: number, y: number, s: number) => {
      const tr: Tree = { x, z, y, s, rot: R() * 6.28, down: 0, type, bare: 0, k: 0.8 + R() * 0.34, h: R(), m: new Float32Array(16) }; this.treeMatrix(tr); this.trees.push(tr);
      const gk = Math.floor(x / 10) * 100003 + Math.floor(z / 10); let gl = this.treeGrid.get(gk); if (!gl) { gl = []; this.treeGrid.set(gk, gl); } gl.push(tr); };
    for (let iz = 0; iz < N; iz += 1) for (let ix = 0; ix < N; ix += 1) {
      const f = T.forest[iz * N + ix]; if (f < 0.1) continue;
      const spot = () => { const x = -HALF + (ix + R() - 0.5) * CELL, z = -HALF + (iz + R() - 0.5) * CELL, y = heightAt(T, x, z); return y < T.waterY + 1 ? null : [x, z, y]; };
      if (f < 0.6) for (let k = Math.floor((f < 0.25 ? 0.7 : 1.5) * density + R()); k > 0; k--) { const q = spot(); if (q) plant(BUSH, q[0], q[1], q[2], KINDS[BUSH].tall * (0.6 + R() * 0.8)); }
      if (f < 0.25) continue;
      for (let k = Math.floor(f * 1.6 * density + R()); k > 0; k--) {
        const q = spot(); if (!q) continue; let r = R() * sum, type = 0; while (type < KINDS.length - 1 && (r -= KINDS[type].share) > 0) type++; if (type === BUSH) type = 0;
        // dead and shelled trees where the fighting was, near the road
        if (type !== SNAG && R() < 0.22 && distToPolyline(q[0], q[1], T.road).d < 45) type = SNAG;
        const age = Math.min(1, 0.35 + (f - 0.25) * 1.5); plant(type, q[0], q[1], q[2], KINDS[type].tall * age * (0.72 + R() * 0.5));
      }
    }
    // orchards: rows of small round trees, eight metres apart, with one missing here and there
    const O = mulberry(T.seed * 211 + 3); for (const p of T.plots) if (p.orchard) { const c = Math.cos(p.rot), s = Math.sin(p.rot); for (let u = -p.w + 6; u <= p.w - 5; u += 8) for (let v = -p.d + 6; v <= p.d - 5; v += 7) { if (O() < 0.09) continue; const a = u + (O() - 0.5) * 0.9, b = v + (O() - 0.5) * 0.9, x = p.x + a * c + b * s, z = p.z - a * s + b * c, y = heightAt(T, x, z); if (y > T.waterY + 1) plant(3, x, z, y, 4.6 + O() * 1.5); } }
    // and a tree or two by most of the houses
    for (const v of T.villages) for (const h of v.houses) for (let k = 0; k < 2; k++) { if (O() < 0.35) continue; const a = O() * 6.28, d = Math.hypot(h.w, h.d) / 2 + 3 + O() * 5, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d, y = heightAt(T, x, z); if (y < T.waterY + 1 || distToPolyline(x, z, T.road).d < 9 || (T.rail.length && distToPolyline(x, z, T.rail).d < 9) || v.houses.some((q) => q !== h && Math.hypot(q.x - x, q.z - z) < Math.hypot(q.w, q.d) / 2 + 2)) continue; plant(O() < 0.3 ? 4 : 3, x, z, y, 6 + O() * 5); }
    this.forest = new Forest(this.trees, this.quality); this.scene.add(this.forest.group);
  }
  private treeMatrix(t: Tree) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    const fall = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(t.rot), 0, -Math.sin(t.rot)), t.down * Math.PI * 0.48);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot).premultiply(fall);
    m.compose(new THREE.Vector3(t.x, t.y - 0.2, t.z), q, new THREE.Vector3(t.s, t.s, t.s)).toArray(t.m);
  }
  /** a tank (or a shell blast) knocks trees down; returns how many fell */
  /** how much wood came down: a bush or a sapling counts little, a full tree 1 */
  knockTrees(x: number, z: number, r: number, fromX = x, fromZ = z) {
    let n = 0;
    for (let gx = Math.floor((x - r) / 10); gx <= Math.floor((x + r) / 10); gx++) for (let gz = Math.floor((z - r) / 10); gz <= Math.floor((z + r) / 10); gz++)
      for (const t of this.treeGrid.get(gx * 100003 + gz) ?? []) if (t.down === 0 && Math.hypot(t.x - x, t.z - z) < r) { t.down = 0.01; t.rot = Math.atan2(t.x - fromX, t.z - fromZ) + Math.PI / 2; this.falling.add(t); n = Math.max(n, t.type === BUSH ? 0.12 : Math.min(1, t.s / 11)); }
    return n;
  }
  /** a gun or a shell goes off at (x, z): trees whip back, and close to a shell they lose their leaves */
  shake(x: number, z: number, power: number, strip = 0) {
    whip(x, z, power); if (strip <= 0) return; const c = Math.ceil(strip / 10);
    for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) for (const t of this.treeGrid.get((Math.floor(x / 10) + i) * 100003 + Math.floor(z / 10) + j) ?? []) { const k = 1 - Math.hypot(t.x - x, t.z - z) / strip; if (k > 0) { t.bare = Math.min(0.92, t.bare + 0.25 + k * 0.5); this.forest.touch(t); } }
  }
  /** is a point inside a standing tree's crown? (the camera stops short of foliage) */
  inCrown(x: number, y: number, z: number) {
    for (const t of this.treeGrid.get(Math.floor(x / 10) * 100003 + Math.floor(z / 10)) ?? []) {
      if (t.down > 0) continue; const d = Math.hypot(t.x - x, t.z - z);
      if (d < t.s * 0.32 + 0.6 && y > t.y + t.s * 0.2 && y < t.y + t.s * 1.05) return true;
    }
    return false;
  }
  /** rain: short streaks in a box that travels with the eye, one draw */
  private rainT = { value: 0 }; private rainM: THREE.LineSegments | null = null;
  private buildRain(n: number) {
    const R = mulberry(5), P = new Float32Array(n * 6), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [R(), R(), R()]; P.set([...a, ...a], i * 6); E[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 1));
    this.rainM = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.rainT, uC: { value: new THREE.Color(this.mood.haze).multiplyScalar(1.5) }, uA: { value: 0.16 + this.mood.rain * 0.22 }, uN: { value: this.mood.rain } },
      vertexShader: `attribute float e; uniform float uT; uniform float uN; varying float vA; void main(){ vec3 box = vec3(46.0, 26.0, 46.0), v = vec3(4.0, -26.0, 1.5); float sp = 0.8 + 0.4 * fract(position.x * 37.0);
        vec3 p = mod(position * box + v * uT * sp - cameraPosition, box) - box * 0.5 + cameraPosition - v * e * 0.028; vA = step(fract(position.z * 91.0), uN) * (1.0 - e * 0.8) * smoothstep(1.0, 4.0, distance(p, cameraPosition)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vA; void main(){ if (vA < 0.01) discard; gl_FragColor = vec4(uC, vA * uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    this.rainM.frustumCulled = false; this.rainM.renderOrder = 7; this.scene.add(this.rainM);
  }
  readonly rocks: { x: number; z: number; r: number }[] = [];
  private bank: Bank | null = null;
  private buildRocks() {
    const T = this.T, R = mulberry(T.seed * 53 + 1), shapes = [1, 2, 3, 4].map(boulder), per: THREE.Matrix4[][] = shapes.map(() => []);
    // stones lie where something brought them: below a steep slope, with the biggest in the middle and its splinters round it
    const lay = (x: number, z: number, s: number) => {
      const y = heightAt(T, x, z); if (y < T.waterY + 1 || Math.max(Math.abs(x), Math.abs(z)) > HALF * 0.9 || distToPolyline(x, z, T.road).d < 13 + s || T.villages.some((v) => Math.hypot(v.x - x, v.z - z) < v.r + 20) || T.plots.some((p) => Math.hypot(p.x - x, p.z - z) < Math.hypot(p.w, p.d))) return;
      const k = Math.floor(R() * shapes.length), n = normalAt(T, x, z), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28));
      per[k].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - s * 0.18, z), q, new THREE.Vector3(s, s * (0.55 + R() * 0.6), s * (0.75 + R() * 0.4))));
      if (s > 3.2) { this.P.box(x, y + s * 0.3, z, s * 1.4, s * 0.9, s * 1.4, R() * 6, 'rock'); this.rocks.push({ x, z, r: s * 0.7 }); }
    };
    const steep = (x: number, z: number) => 1 - normalAt(T, x, z)[1];
    for (let i = 0, n = 0; i < 4000 && n < 46; i++) {
      const x = (R() - 0.5) * SIZE * 0.86, z = (R() - 0.5) * SIZE * 0.86, above = Math.max(...[0, 1, 2, 3, 4, 5].map((k) => steep(x + Math.cos(k * 1.047) * 45, z + Math.sin(k * 1.047) * 45)));
      if (steep(x, z) > 0.1 || (above < 0.12 && i % 60)) continue; n++; const big = 3.4 + R() * 4.2, m = 5 + Math.floor(R() * 9), lie = R() * 6.28; lay(x, z, big);
      for (let k = 0; k < m; k++) { const d = big * (0.9 + R() * R() * 4), a = lie + (R() - 0.5) * 2.6 + (k % 3 ? 0 : 3.1); lay(x + Math.cos(a) * d, z + Math.sin(a) * d, big * (0.08 + R() * R() * 0.4)); }
    }
    // the boulders wear the cliffs' own rock, projected from three sides, with moss and dust on top (no painted green caps)
    const m = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tRock: { value: tex(rockC, true) }, tMoss: { value: tex(mossC, true) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP; varying vec3 vRN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP = (instanceMatrix * vec4(position, 1.0)).xyz; vRN = normalize(mat3(instanceMatrix) * normal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRock; uniform sampler2D tMoss; varying vec3 vRP; varying vec3 vRN;').replace('#include <color_fragment>', `
vec3 rw = pow(abs(normalize(vRN)), vec3(4.0)); rw /= rw.x + rw.y + rw.z; vec3 rk = texture2D(tRock, vRP.zy / 5.0).rgb * rw.x + texture2D(tRock, vRP.xz / 5.0).rgb * rw.y + texture2D(tRock, vRP.xy / 5.0).rgb * rw.z;
vec3 ms = texture2D(tMoss, vRP.xz / 3.0).rgb; diffuseColor.rgb = mix(rk * 1.25, ms * vec3(0.6, 0.58, 0.42), smoothstep(0.55, 0.95, vRN.y + (dot(rk, vec3(0.33)) - 0.3) * 1.2) * 0.8);`);
    };
    m.customProgramCacheKey = () => 'iron-boulder';
    shapes.forEach((g, k) => { const im = new THREE.InstancedMesh(g, m, per[k].length); per[k].forEach((q, n) => im.setMatrixAt(n, q)); im.castShadow = this.quality !== 'low'; im.receiveShadow = true; im.name = 'boulders'; const fg = new THREE.IcosahedronGeometry(1, 1), from = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute), mid = from.getCenter(new THREE.Vector3()), half = from.getSize(new THREE.Vector3()).multiplyScalar(0.5); fg.scale(half.x, half.y, half.z).translate(mid.x, mid.y, mid.z); const far = new THREE.InstancedMesh(fg, m, per[k].length); far.receiveShadow = true; far.name = 'boulders'; this.scene.add(im, far); this.stones.push(new Herd([im], far, this.quality === 'high' ? 130 : this.quality === 'low' ? 45 : 75, 520)); });
    this.bank = new Bank(T, shapes[1], m, this.quality, this.calm); this.scene.add(this.bank.group);
  }

  /** 1, or less on a machine that cannot keep up: how far off things are drawn in full */ ease = 1; private eye = new Eye(); private stones: Herd[] = [];
  /** per frame: falling trees, the sun's shadow box follows the camera's target, distant chunks are culled */
  update(dt: number, cam: THREE.Camera, focus: THREE.Vector3) {
    this.sun.update(dt, cam, focus, groundAt(this.T, focus.x, focus.z)); this.rainT.value += dt; this.dressing.update(dt, cam, this.ease); { const moved = this.eye.look(cam, this.ease); for (const h of this.stones) h.update(this.eye, moved); } this.forest.ease = this.grass.ease = this.ease;
    this.waterT.value += dt; this.sky.position.copy(cam.position); this.wilds.update(cam.position);
    blow(dt); for (const t of this.falling) { t.down = Math.min(1, t.down + dt * (0.6 + t.down * 2.5)); this.treeMatrix(t); this.forest.touch(t); if (t.down >= 1) this.falling.delete(t); }
    this.forest.update(getGL().renderer, cam);
    for (const m of this.mills) m.rotation.z += dt * 0.32;
    // a windmill's shadow is not worth a second drawing from the far side of the valley
    if (this.quality !== 'low') for (const m of this.mills) { const G = m.parent!, on = Math.hypot(G.position.x - focus.x, G.position.z - focus.z) < 320; if (G.userData.casts !== on) { G.userData.casts = on; G.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = on; }); } } for (const h of this.houses) h.obj.step(dt);
    this.bank?.update(dt, cam.position, this.ease); this.clouds.update(dt, cam.position); this.grass.update(dt, cam); if (!this.grass.group.visible) this.marks.follow(cam.position.x, cam.position.z);
  }
}

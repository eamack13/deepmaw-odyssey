// The Iron Tide battlefield in 3D: terrain with blended photo textures, the river, sky and haze, sun shadows, forests
// (instanced, chunked, culled by distance; trees fall when a tank drives through them), villages with real collision,
// bridges, rocks and props. Owner Playtest Feedback #1, item 1 ("not a grey blob with sticks").
import * as THREE from 'three';
import { getGL } from '../../../engine/gl';
import { SIZE, N, CELL, HALF, heightAt, normalAt, mulberry, distToPolyline, type Terrain } from './terrain';
import type { Physics } from './physics';
import { makeHouse, makeBridge } from './models';
import { instanceKit, placeKit } from '../../../engine/kit';
import { Marks, Grass, FIELD } from './ground';
import { broadleaf, pine, instanceTrees, type TreeType } from './trees';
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
import skyU from '../../../assets/textures/iron/sky.webp?url';

const L = new THREE.TextureLoader();
function tex(url: string, srgb: boolean) { const t = L.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

/** where the sun stands in the sky picture, as a fraction of its width */
const SKY_SUN = 0.498;
export const HAZE = 0xb4bdc2;
const SUN = new THREE.Vector3(450, 620, -640).normalize();

export interface Tree { x: number; z: number; y: number; s: number; rot: number; down: number; chunk: number; type: number; idx: number }
export interface House { x: number; z: number; w: number; d: number; h: number; rot: number; obj: THREE.Group; body: import('cannon-es').Body; hp: number; ruined: boolean; kind: number }

export class BattleWorld {
  scene = new THREE.Scene();
  sun: THREE.DirectionalLight;
  trees: Tree[] = [];
  treeGrid = new Map<number, Tree[]>();
  houses: House[] = [];
  private chunks: { g: THREE.Group; x: number; z: number; ims: THREE.InstancedMesh[][] }[] = [];
  water!: THREE.Mesh;
  private waterNormal!: THREE.Texture;
  constructor(public T: Terrain, public P: Physics, public quality: 'low' | 'medium' | 'high', calm = false) {
    const S = this.scene;
    S.background = new THREE.Color(HAZE);
    S.fog = new THREE.FogExp2(HAZE, quality === 'low' ? 0.0011 : 0.00075);
    // sky: a photographed afternoon (ambientCG, CC0) turned so that its sun is the sun that casts the shadows, sinking into haze
    const skyT = L.load(skyU, () => this.lightFrom(sky)); skyT.colorSpace = THREE.SRGBColorSpace; skyT.wrapS = THREE.RepeatWrapping; skyT.generateMipmaps = false; skyT.minFilter = THREE.LinearFilter;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { tSky: { value: skyT }, hz: { value: new THREE.Color(HAZE) }, sunDir: { value: SUN }, turn: { value: SKY_SUN - Math.atan2(SUN.z, SUN.x) / (Math.PI * 2) }, ground: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tSky; uniform vec3 hz; uniform vec3 sunDir; uniform float turn; uniform float ground; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); vec2 uv = vec2(fract(atan(d.z, d.x) / 6.2831853 + turn), clamp(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963, 0.004, 0.996));
        vec3 c = texture2D(tSky, uv).rgb; c = c * (1.0 + 1.6 * dot(c, vec3(0.33)) * dot(c, vec3(0.33))); // give the bright clouds their light back
        c = mix(hz, c * 1.15, smoothstep(0.0, 0.2, d.y)); c = mix(c, vec3(0.13, 0.12, 0.06), ground * smoothstep(0.0, -0.08, d.y)); float s = max(dot(d, sunDir), 0.0);
        c += vec3(1.0, 0.92, 0.78) * (pow(s, 1800.0) * 4.0 + pow(s, 24.0) * 0.18); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    sky.name = 'sky'; S.add(sky);
    S.add(new THREE.HemisphereLight(0xc4d4e4, 0x5a4a30, 0.45));
    this.sun = new THREE.DirectionalLight(0xffeccc, 3.0);
    this.sun.position.set(450, 620, -640);
    if (quality !== 'low') {
      this.sun.castShadow = true; this.sun.shadow.mapSize.set(quality === 'high' ? 4096 : 2048, quality === 'high' ? 4096 : 2048);
      const c = this.sun.shadow.camera; c.left = -140; c.right = 140; c.top = 140; c.bottom = -140; c.near = 10; c.far = 2000; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.25;
    }
    S.add(this.sun); S.add(this.sun.target);
    this.buildTerrain();
    this.marks = new Marks(T).paint(); S.add(this.marks.mesh);
    for (const v of T.villages) for (const h of v.houses) this.marks.floor(h.x, h.z, h.w + 0.8, h.d + 0.8, h.rot);
    this.grass = new Grass(T, this.marks, quality, calm); S.add(this.grass.group);
    this.buildWater();
    this.buildBridges();
    this.buildVillages();
    void this.buildForests();
    void this.buildRocks();
  }

  readonly marks: Marks; readonly grass: Grass;
  /** the sky lights the metal, the mud and the shade: the same picture, with the field below it, as image-based light */
  private lightFrom(sky: THREE.Mesh) {
    const m = (sky.material as THREE.ShaderMaterial).clone(), pm = new THREE.PMREMGenerator(getGL().renderer), s = new THREE.Scene(); m.uniforms.ground.value = 1; m.toneMapped = false;
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), m)); this.scene.environment = pm.fromScene(s, 0.02, 0.1, 100).texture; this.scene.environmentIntensity = 0.75; m.dispose(); pm.dispose();
  }

  private buildTerrain() {
    const T = this.T, geo = new THREE.PlaneGeometry(SIZE, SIZE, N - 1, N - 1); geo.rotateX(-Math.PI / 2);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, T.h[i]);
    geo.setAttribute('splat', new THREE.Float32BufferAttribute(T.splat, 4));
    geo.computeVertexNormals();
    const low = this.quality === 'low', mat = new THREE.MeshStandardMaterial({ map: tex(grassC, true), roughness: 1, metalness: 0 });
    const u: Record<string, THREE.IUniform> = { tDirt: { value: tex(dirtC, true) }, tMud: { value: tex(mudC, true) }, tRock: { value: tex(rockC, true) }, tGravel: { value: tex(gravelC, true) }, tMoss: { value: tex(mossC, true) } };
    if (!low) Object.assign(u, { nGrass: { value: tex(grassN, false) }, nDirt: { value: tex(dirtN, false) }, nMud: { value: tex(mudN, false) }, nRock: { value: tex(rockN, false) }, nGravel: { value: tex(gravelN, false) }, nMoss: { value: tex(mossN, false) } });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; varying vec4 vSplat; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSplat = splat; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tDirt; uniform sampler2D tMud; uniform sampler2D tRock; uniform sampler2D tGravel; uniform sampler2D tMoss;
${low ? '' : 'uniform sampler2D nGrass; uniform sampler2D nDirt; uniform sampler2D nMud; uniform sampler2D nRock; uniform sampler2D nGravel; uniform sampler2D nMoss;'}
varying vec4 vSplat; varying vec3 vWP; varying vec3 vWN; float kMoss, kDirt, kMud, kRoad, kRock, gRough; vec3 rw; ${FIELD}
float lum(vec3 c){ return dot(c, vec3(0.3, 0.6, 0.1)); }
vec2 tn(sampler2D t, vec2 uv){ return texture2D(t, uv).xy * 2.0 - 1.0; }
// one ground meets another where its stones stand up through the other's soil, not in a smooth fade
float meet(float k, float top, float under){ return smoothstep(0.32, 0.68, k + (top - under) * 0.9 * (1.0 - abs(k * 2.0 - 1.0))); }`)
        .replace('#include <map_fragment>', `
vec2 wp = vWP.xz; float away = length(vViewPosition);
// two scales of the same texture, blended by a slow noise: no visible tiling at a kilometre
float mv = vn(wp / 90.0) * 0.5 + vn(wp / 23.0) * 0.3 + vn(wp / 3.1) * 0.2, big = smoothstep(20.0, 160.0, away);
vec3 grass = mix(texture2D(map, wp / 5.0).rgb, texture2D(map, mat2(0.8, 0.6, -0.6, 0.8) * wp / 43.0).rgb, 0.2 + big * 0.5) * fieldTint(wp);
vec3 moss = mix(texture2D(tMoss, wp / 4.6).rgb, texture2D(tMoss, wp / 27.0).rgb, big * 0.6) * vec3(0.72, 0.68, 0.5);
float km = smoothstep(0.42, 0.62, vn(wp / 17.0) * 0.6 + vn(wp / 5.3) * 0.4); kMoss = mix(meet(km, lum(moss) * 2.0, lum(grass) * 2.0), 0.3 + km * 0.35, big);
vec3 col = mix(grass, moss, kMoss * 0.85); float under = lum(col) * 2.2;
// under the blades it is darker: they shade their own roots
col *= mix(0.72, 1.0, smoothstep(8.0, 60.0, away) );
vec3 dirt = mix(texture2D(tDirt, wp / 5.0).rgb, texture2D(tDirt, wp / 37.0).rgb, 0.15 + big * 0.5);
vec3 mud = texture2D(tMud, wp / 4.5).rgb * 0.8, gravel = mix(texture2D(tGravel, wp / 3.0).rgb, texture2D(tGravel, wp / 19.0).rgb, big * 0.6);
rw = pow(abs(vWN), vec3(4.0)); rw /= rw.x + rw.y + rw.z; vec3 rock = texture2D(tRock, vWP.zy / 14.0).rgb * rw.x + texture2D(tRock, wp / 14.0).rgb * rw.y + texture2D(tRock, vWP.xy / 14.0).rgb * rw.z;
rock = mix(rock, (texture2D(tRock, vWP.zy / 61.0).rgb * rw.x + texture2D(tRock, wp / 61.0).rgb * rw.y + texture2D(tRock, vWP.xy / 61.0).rgb * rw.z), 0.25 + big * 0.35) * mix(vec3(0.72, 0.68, 0.62), vec3(1.05, 1.0, 0.95), mv);
float kd = clamp(vSplat.x * 0.9 + (mv - 0.5) * 0.7, 0.0, 1.0); kDirt = mix(meet(kd, lum(dirt) * 2.2, under), smoothstep(0.1, 0.9, kd), big); col = mix(col, dirt, kDirt);
kMud = meet(clamp(vSplat.w * 1.15 + (mv - 0.5) * 0.4, 0.0, 1.0), lum(mud) * 2.0, under); col = mix(col, mud, kMud);
kRoad = meet(clamp(vSplat.z + (mv - 0.5) * 0.35, 0.0, 1.0), lum(gravel) * 1.8, under); col = mix(col, mix(gravel, dirt, 0.35 + 0.3 * vn(wp / 6.0)), kRoad);
kRock = meet(clamp(vSplat.y * 1.1 + (mv - 0.5) * 0.45, 0.0, 1.0), lum(rock) * 1.8, under); col = mix(col, rock, kRock);
// wet mud shines, and lies in puddled patches
float wet = kMud * smoothstep(0.45, 0.75, vn(wp / 4.0)) * (1.0 - kRoad) * (1.0 - kRock); col *= 1.0 - 0.45 * wet; gRough = mix(0.95, 0.28, wet);
diffuseColor.rgb *= col;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
        .replace('#include <normal_fragment_maps>', low ? '' : `
vec2 bn = mix(tn(nGrass, wp / 5.0), tn(nMoss, wp / 4.6), kMoss * 0.85); bn = mix(bn, tn(nDirt, wp / 5.0) * 1.2, kDirt); bn = mix(bn, tn(nMud, wp / 4.5) * (1.3 - wet), kMud); bn = mix(bn, tn(nGravel, wp / 3.0) * 1.3, kRoad);
vec2 ra = tn(nRock, vWP.zy / 14.0), rb = tn(nRock, wp / 14.0), rc = tn(nRock, vWP.xy / 14.0);
vec3 dn = mix(vec3(bn.x, 0.0, bn.y), vec3(rb.x * rw.y + rc.x * rw.z, ra.y * rw.x + rc.y * rw.z, ra.x * rw.x + rb.y * rw.y) * 1.5, kRock) * mix(1.0, 0.45, smoothstep(30.0, 300.0, away));
normal = normalize((viewMatrix * vec4(normalize(vWN + dn), 0.0)).xyz);`);
    };
    mat.customProgramCacheKey = () => low ? 'iron-terrain-low' : 'iron-terrain';
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 'terrain';
    this.scene.add(m);
  }

  private buildWater() {
    const T = this.T, pts = T.river, w = 78, verts: number[] = [], idx: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i], [nx, nz] = pts[Math.min(pts.length - 1, i + 1)], [px, pz] = pts[Math.max(0, i - 1)];
      const dx = nx - px, dz = nz - pz, L2 = Math.hypot(dx, dz) || 1, ox = (-dz / L2) * w / 2, oz = (dx / L2) * w / 2;
      verts.push(x + ox, T.waterY, z + oz, x - ox, T.waterY, z - oz);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setIndex(idx); g.computeVertexNormals();
    // water: a rippling normal map (painted here), glossy, dark green-grey, reflecting the sky
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, img = x.createImageData(256, 256);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
      const u = (i / 256) * Math.PI * 2, v = (j / 256) * Math.PI * 2;
      const dx = Math.cos(u * 3 + v) * 0.5 + Math.cos(u * 7 - v * 2) * 0.3 + Math.cos(u * 13 + v * 5) * 0.15, dz = Math.cos(v * 4 + u * 2) * 0.5 + Math.cos(v * 9 - u) * 0.3;
      const o = (j * 256 + i) * 4; img.data[o] = 128 + dx * 60; img.data[o + 1] = 128 + dz * 60; img.data[o + 2] = 255; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); this.waterNormal = new THREE.CanvasTexture(c); this.waterNormal.wrapS = this.waterNormal.wrapT = THREE.RepeatWrapping; this.waterNormal.repeat.set(6, 60);
    this.water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1e2c2a, roughness: 0.05, metalness: 0.7, normalMap: this.waterNormal, normalScale: new THREE.Vector2(0.6, 0.6), transparent: true, opacity: 0.92 }));
    const uv: number[] = []; for (let i = 0; i < pts.length; i++) uv.push(0, i / pts.length, 1, i / pts.length); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.water.receiveShadow = true; this.scene.add(this.water);
  }

  private buildBridges() {
    for (const b of this.T.bridges) {
      const ax = b.x - Math.sin(b.rot) * b.len / 2, az = b.z - Math.cos(b.rot) * b.len / 2, bx2 = b.x + Math.sin(b.rot) * b.len / 2, bz = b.z + Math.cos(b.rot) * b.len / 2;
      const y = Math.max(heightAt(this.T, ax, az), heightAt(this.T, bx2, bz), this.T.waterY + 3) + 0.2;
      const br = makeBridge(b.len + 20); br.position.set(b.x, y, b.z); br.rotation.y = b.rot; this.scene.add(br);
      this.P.box(b.x, y, b.z, 8, 0.8, b.len + 20, b.rot, 'bridge');
      for (const s of [-1, 1]) this.P.box(b.x + Math.cos(b.rot) * s * 3.9, y + 0.9, b.z - Math.sin(b.rot) * s * 3.9, 0.4, 1.0, b.len + 20, b.rot, 'rail');
    }
  }

  private buildVillages() {
    const T = this.T;
    for (const v of T.villages) {
      for (const hs of v.houses) {
        const y = heightAt(T, hs.x, hs.z);
        const obj = makeHouse(hs.w, hs.d, hs.h, hs.kind, hs.ruined); obj.position.set(hs.x, y - 0.3, hs.z); obj.rotation.y = hs.rot; this.scene.add(obj);
        const hb = hs.ruined ? hs.h * 0.7 : hs.h;
        const body = this.P.box(hs.x, y - 0.3 + hb / 2, hs.z, hs.w, hb, hs.d, hs.rot, 'house');
        this.houses.push({ ...hs, obj, body, hp: hs.ruined ? 200 : 600 });
      }
      // the square: a windmill on the edge (a landmark you can see from anywhere in the valley), a well, carts, stalls
      const R = mulberry(Math.round(v.x * 7 + v.z));
      const wm = [v.x + v.r * 0.85, v.z - v.r * 0.4];
      void placeKit(this.scene, 'town', 'windmill', 'iron', wm[0], heightAt(T, wm[0], wm[1]) - 0.3, wm[1], R() * 6, 9, (o) => { o.name = 'windmill'; });
      this.P.box(wm[0], heightAt(T, wm[0], wm[1]) + 8, wm[1], 7, 16, 7, 0, 'house');
      const props: [string, string, number][] = [['town', 'cart', 3.2], ['town', 'cart-high', 3.2], ['town', 'stall-red', 3.4], ['town', 'stall-green', 3.4], ['survival', 'barrel', 2.4], ['survival', 'box-large', 2.6], ['graveyard', 'hay-bale', 3], ['town', 'fence-broken', 3.5], ['survival', 'resource-wood', 3]];
      for (let i = 0; i < 14; i++) {
        const [pack, name, sc] = props[i % props.length], a = R() * Math.PI * 2, d = 12 + R() * (v.r - 20), x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d;
        if (distToPolyline(x, z, T.road).d < 6) continue;
        void placeKit(this.scene, pack, name, 'iron', x, heightAt(T, x, z), z, R() * 6, sc);
      }
      void placeKit(this.scene, 'town', 'fountain-round-detail', 'iron', v.x + 8, heightAt(T, v.x + 8, v.z + 8), v.z + 8, 0, 3.2);
    }
    // a watermill on the river by the first village
    const v0 = T.villages[1], rp = T.river.reduce((b, p) => (Math.hypot(p[0] - v0.x, p[1] - v0.z) < Math.hypot(b[0] - v0.x, b[1] - v0.z) ? p : b));
    void placeKit(this.scene, 'town', 'watermill', 'iron', rp[0] + 40, Math.max(T.waterY, heightAt(T, rp[0] + 40, rp[1])) - 0.5, rp[1], 1.5, 8);
  }

  /** forests: Kenney trees, recoloured to natural greens, instanced per 600 m chunk */
  private async buildForests() {
    const T = this.T, R = mulberry(T.seed * 101 + 7);
    // realistic procedural trees (trees.ts): two pines, three broadleaves; [type, height in metres]
    const kinds: TreeType[] = [pine(1), pine(2), broadleaf(3), broadleaf(4), broadleaf(5)];
    const types: [number, number][] = [[0, 19], [1, 16], [2, 13], [3, 12], [4, 10]];
    const density = this.quality === 'low' ? 0.45 : this.quality === 'high' ? 1.4 : 1;
    const CH = 600, nC = SIZE / CH;
    const perChunk: Tree[][][] = Array.from({ length: nC * nC }, () => types.map(() => []));
    for (let iz = 0; iz < N; iz += 1) for (let ix = 0; ix < N; ix += 1) {
      const f = T.forest[iz * N + ix]; if (f < 0.25) continue;
      const n = Math.floor(f * 1.6 * density + R());
      for (let k = 0; k < n; k++) {
        const x = -HALF + (ix + R() - 0.5) * CELL, z = -HALF + (iz + R() - 0.5) * CELL, y = heightAt(T, x, z);
        if (y < T.waterY + 1) continue;
        const type = R() < 0.55 ? Math.floor(R() * 2) : 2 + Math.floor(R() * 3);
        const c = Math.min(nC - 1, Math.floor((x + HALF) / CH)) + Math.min(nC - 1, Math.floor((z + HALF) / CH)) * nC;
        const tr: Tree = { x, z, y, s: types[type][1] * (0.75 + R() * 0.5), rot: R() * 6.28, down: 0, chunk: c, type, idx: perChunk[c][type].length };
        perChunk[c][type].push(tr); this.trees.push(tr);
        const gk = Math.floor(x / 10) * 100003 + Math.floor(z / 10); let gl = this.treeGrid.get(gk); if (!gl) { gl = []; this.treeGrid.set(gk, gl); } gl.push(tr);
      }
    }
    for (let c = 0; c < nC * nC; c++) {
      const g = new THREE.Group(), ims: THREE.InstancedMesh[][] = [];
      for (let ty = 0; ty < types.length; ty++) {
        const list = perChunk[c][ty];
        const mats = list.map((t) => this.treeMatrix(t));
        const grp = instanceTrees(kinds[types[ty][0]], mats, c * 7 + ty, this.quality !== 'low');
        ims.push(grp.children as THREE.InstancedMesh[]);
        for (const im of grp.children as THREE.InstancedMesh[]) { im.frustumCulled = true; }
        g.add(grp);
      }
      this.scene.add(g);
      this.chunks.push({ g, x: -HALF + ((c % nC) + 0.5) * CH, z: -HALF + (Math.floor(c / nC) + 0.5) * CH, ims });
    }
  }
  private treeMatrix(t: Tree) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    const fall = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(t.rot), 0, -Math.sin(t.rot)), t.down * Math.PI * 0.48);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot).premultiply(fall);
    return m.compose(new THREE.Vector3(t.x, t.y - 0.2, t.z), q, new THREE.Vector3(t.s, t.s, t.s));
  }
  /** a tank (or a shell blast) knocks trees down; returns how many fell */
  knockTrees(x: number, z: number, r: number, fromX = x, fromZ = z) {
    let n = 0;
    for (let gx = Math.floor((x - r) / 10); gx <= Math.floor((x + r) / 10); gx++) for (let gz = Math.floor((z - r) / 10); gz <= Math.floor((z + r) / 10); gz++)
      for (const t of this.treeGrid.get(gx * 100003 + gz) ?? []) if (t.down === 0 && Math.hypot(t.x - x, t.z - z) < r) { t.down = 0.01; t.rot = Math.atan2(t.x - fromX, t.z - fromZ) + Math.PI / 2; n++; }
    return n;
  }
  /** is a point inside a standing tree's crown? (the camera stops short of foliage) */
  inCrown(x: number, y: number, z: number) {
    for (const t of this.treeGrid.get(Math.floor(x / 10) * 100003 + Math.floor(z / 10)) ?? []) {
      if (t.down > 0) continue; const d = Math.hypot(t.x - x, t.z - z);
      if (d < t.s * 0.32 + 0.6 && y > t.y + t.s * 0.2 && y < t.y + t.s * 1.05) return true;
    }
    return false;
  }
  private rocks: { x: number; z: number; r: number }[] = [];
  private async buildRocks() {
    const T = this.T, R = mulberry(T.seed * 53 + 1), names = ['rock_largeA', 'rock_largeC', 'rock_largeE', 'rock_tallB'], per: THREE.Matrix4[][] = names.map(() => []);
    for (let i = 0; i < 260; i++) {
      const x = (R() - 0.5) * SIZE * 0.86, z = (R() - 0.5) * SIZE * 0.86, y = heightAt(T, x, z);
      if (y < T.waterY + 1 || distToPolyline(x, z, T.road).d < 15 || T.villages.some((v) => Math.hypot(v.x - x, v.z - z) < v.r + 20)) continue;
      const s = 3 + R() * 6, k = Math.floor(R() * names.length), n = normalAt(T, x, z);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28));
      per[k].push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - s * 0.15, z), q, new THREE.Vector3(s, s * (0.6 + R() * 0.6), s)));
      if (s > 4.5) { this.P.box(x, y + s * 0.3, z, s * 1.4, s * 0.9, s * 1.4, R() * 6, 'rock'); this.rocks.push({ x, z, r: s * 0.7 }); }
    }
    for (let k = 0; k < names.length; k++) this.scene.add(await instanceKit('nature', names[k], 'iron', per[k], { vary: 0.12, seed: k }));
  }

  /** per frame: falling trees, the sun's shadow box follows the camera's target, distant chunks are culled */
  update(dt: number, cam: THREE.Camera, focus: THREE.Vector3) {
    this.sun.position.set(focus.x + 450, focus.y + 620, focus.z - 640); this.sun.target.position.copy(focus);
    if (this.waterNormal) { this.waterNormal.offset.y -= dt * 0.012; this.waterNormal.offset.x += dt * 0.003; }
    for (const t of this.trees) if (t.down > 0 && t.down < 1) {
      t.down = Math.min(1, t.down + dt * (0.6 + t.down * 2.5));
      const ch = this.chunks[t.chunk]; if (!ch) continue;
      for (const im of ch.ims[t.type] ?? []) { im.setMatrixAt(t.idx, this.treeMatrix(t)); im.instanceMatrix.needsUpdate = true; }
    }
    this.grass.update(dt, cam); if (!this.grass.group.visible) this.marks.follow(cam.position.x, cam.position.z);
    const cp = cam.position, far = this.quality === 'low' ? 1100 : 1800;
    for (const ch of this.chunks) ch.g.visible = Math.hypot(ch.x - cp.x, ch.z - cp.z) < far + 430;
  }
}

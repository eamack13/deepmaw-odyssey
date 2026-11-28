// The Iron Tide battlefield in 3D: terrain with blended photo textures, the river, sky and haze, sun shadows, forests
// (instanced, chunked, culled by distance; trees fall when a tank drives through them), villages with real collision,
// bridges, rocks and props. Owner Playtest Feedback #1, item 1 ("not a grey blob with sticks").
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getGL } from '../../../engine/gl';
import { SIZE, N, CELL, HALF, heightAt, normalAt, mulberry, distToPolyline, type Terrain } from './terrain';
import type { Physics } from './physics';
import { makeHouse, makeBridge } from './models';
import { instanceKit, placeKit } from '../../../engine/kit';
import { broadleaf, pine, instanceTrees, type TreeType } from './trees';
import grassC from '../../../assets/textures/iron/grass_color.jpg?url';
import grassN from '../../../assets/textures/iron/grass_normal.jpg?url';
import dirtC from '../../../assets/textures/iron/dirt_color.jpg?url';
import mudC from '../../../assets/textures/iron/mud_color.jpg?url';
import rockC from '../../../assets/textures/iron/rock_color.jpg?url';
import rockN from '../../../assets/textures/iron/rock_normal.jpg?url';
import gravelC from '../../../assets/textures/iron/gravel_color.jpg?url';

const L = new THREE.TextureLoader();
function tex(url: string, srgb: boolean) { const t = L.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

export const HAZE = 0xb6b2a6, SKY_TOP = 0x5f7184;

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
  constructor(public T: Terrain, public P: Physics, public quality: 'low' | 'medium' | 'high') {
    const S = this.scene;
    S.background = new THREE.Color(HAZE);
    S.fog = new THREE.FogExp2(HAZE, quality === 'low' ? 0.0011 : 0.00075);
    // sky: a gradient dome, haze at the horizon, a hot white sun behind smoke
    const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(SKY_TOP) }, hz: { value: new THREE.Color(HAZE) }, sunDir: { value: new THREE.Vector3(0.45, 0.62, -0.64).normalize() } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 hz; uniform vec3 sunDir; varying vec3 vD;
        void main(){ float h = clamp(vD.y, 0.0, 1.0); vec3 c = mix(hz, top, pow(h, 0.55)); float s = max(dot(vD, sunDir), 0.0);
        c += vec3(1.0, 0.92, 0.78) * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.25); gl_FragColor = vec4(c, 1.0); }`,
    }));
    S.add(sky);
    S.add(new THREE.HemisphereLight(0xc8d0d8, 0x4a3b2a, 0.75));
    // image-based ambient light: metal and wet surfaces have something to reflect (without it, metal reads black)
    const pm = new THREE.PMREMGenerator(getGL().renderer); S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.55;
    this.sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
    this.sun.position.set(450, 620, -640);
    if (quality !== 'low') {
      this.sun.castShadow = true; this.sun.shadow.mapSize.set(quality === 'high' ? 4096 : 2048, quality === 'high' ? 4096 : 2048);
      const c = this.sun.shadow.camera; c.left = -140; c.right = 140; c.top = 140; c.bottom = -140; c.near = 10; c.far = 2000; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.6;
    }
    S.add(this.sun); S.add(this.sun.target);
    this.buildTerrain();
    this.buildWater();
    this.buildBridges();
    this.buildVillages();
    void this.buildForests();
    void this.buildRocks();
  }

  private buildTerrain() {
    const T = this.T, geo = new THREE.PlaneGeometry(SIZE, SIZE, N - 1, N - 1); geo.rotateX(-Math.PI / 2);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, T.h[i]);
    geo.setAttribute('splat', new THREE.Float32BufferAttribute(T.splat, 4));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: tex(grassC, true), normalMap: tex(grassN, false), normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.95, metalness: 0 });
    const u = { tDirt: { value: tex(dirtC, true) }, tMud: { value: tex(mudC, true) }, tRock: { value: tex(rockC, true) }, tRockN: { value: tex(rockN, false) }, tGravel: { value: tex(gravelC, true) } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; varying vec4 vSplat; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSplat = splat; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tDirt; uniform sampler2D tMud; uniform sampler2D tRock; uniform sampler2D tRockN; uniform sampler2D tGravel;
varying vec4 vSplat; varying vec3 vWP; varying vec3 vWN;
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
vec3 tri(sampler2D t, vec3 p, vec3 n, float s){ vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z); return texture2D(t, p.zy / s).rgb * w.x + texture2D(t, p.xz / s).rgb * w.y + texture2D(t, p.xy / s).rgb * w.z; }`)
        .replace('#include <map_fragment>', `
vec2 wp = vWP.xz;
// two scales of the same texture, blended by a slow noise: no visible tiling at a kilometre
float mv = vn(wp / 90.0) * 0.6 + vn(wp / 23.0) * 0.4;
vec3 grass = mix(texture2D(map, wp / 7.0).rgb, texture2D(map, wp / 31.0).rgb, 0.35 + mv * 0.3);
grass *= mix(vec3(0.82, 0.86, 0.7), vec3(1.08, 1.04, 0.9), vn(wp / 140.0));
vec3 dirt = mix(texture2D(tDirt, wp / 8.0).rgb, texture2D(tDirt, wp / 37.0).rgb, 0.4);
vec3 mud = texture2D(tMud, wp / 6.0).rgb;
vec3 gravel = texture2D(tGravel, wp / 4.0).rgb;
vec3 rock = tri(tRock, vWP, vWN, 14.0);
vec3 col = grass;
col = mix(col, dirt, clamp(vSplat.x + (mv - 0.5) * 0.6, 0.0, 1.0));
col = mix(col, mud, clamp(vSplat.w * 1.2, 0.0, 1.0));
col = mix(col, gravel, smoothstep(0.25, 0.75, vSplat.z));
col = mix(col, rock, smoothstep(0.35, 0.7, vSplat.y + (mv - 0.5) * 0.3));
diffuseColor.rgb *= col;`);
    };
    mat.customProgramCacheKey = () => 'iron-terrain';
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
    const cp = cam.position, far = this.quality === 'low' ? 1100 : 1800;
    for (const ch of this.chunks) ch.g.visible = Math.hypot(ch.x - cp.x, ch.z - cp.z) < far + 430;
  }
}

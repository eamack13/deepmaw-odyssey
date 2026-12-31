// The people of Vey, dozens of them in one draw call. One figure (personModel.ts) is recorded standing and walking into a
// texture; the vertex shader plays it back for every person at their own moment, place and coat colour.
import * as THREE from 'three';
import { LOOKS, PersonModel, type PersonSpec } from './personModel';
import * as K from './kit3d';
import { melts } from './own/fade';
import { inTheWay } from './own/twoshot';

export const IDLE_F = 16, WALK_F = 20, WALK_CYCLE = 1.45; // metres walked in one turn of the walk clip
export interface Soul {
  x: number; y: number; z: number; h: number; tint: number; size: number;
  /** a round to walk, corner to corner; none: they stand (and wait) */
  path?: [number, number][]; hx: number; hz: number; hold?: boolean; held?: number; at: number; speed: number; pause: number; phase: number; walk: number; /** which body (vey/folk.ts) */ look?: number;
}
export const soul = (x: number, y: number, z: number, h: number, seed: number, path?: [number, number][]): Soul => {
  const r = (k: number) => { const v = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  return { x, y, z, h, hx: x, hz: z, tint: [0x4a4854, 0x54505a, 0x3e424e, 0x5a5250, 0x46404c][Math.floor(r(1) * 5)], size: 0.95 + r(2) * 0.1, path, at: 0, speed: 1.0 + r(3) * 0.35, pause: 0, phase: r(4), walk: 0 };
};
const ELBOW = 0.85; // how near a body lets the Diver come
const wrap = (a: number) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

/** one step of someone's round: they turn like people, stop for the Diver, and step aside if walked into (pure: tested) */
export function stepSoul(s: Soul, dt: number, px: number, pz: number, free: (x: number, z: number) => boolean = () => true) {
  s.phase = (s.phase + dt / 3.2) % 1;
  const dx = px - s.x, dz = pz - s.z, d = Math.hypot(dx, dz);
  if (d < ELBOW) { // walked into: they step aside (never into a wall)
    const a = d > 1e-3 ? Math.atan2(-dx, -dz) : s.h + 1.57; for (const t of [0, 0.8, -0.8, 1.5, -1.5]) { const nx = px + Math.sin(a + t) * ELBOW, nz = pz + Math.cos(a + t) * ELBOW; if (!free(nx, nz)) continue; const k = Math.min(1, dt * 10); s.x += (nx - s.x) * k; s.z += (nz - s.z) * k; break; }
  }
  if (!s.path) { s.walk = 0; if (d > ELBOW + 0.6) { const k = Math.min(1, dt * 1.5); s.x += (s.hx - s.x) * k; s.z += (s.hz - s.z) * k; } return; }
  if (s.pause > 0) { s.pause -= dt; s.walk += (0 - s.walk) * Math.min(1, dt * 6); return; }
  const [tx, tz] = s.path[s.at], gx = tx - s.x, gz = tz - s.z, g = Math.hypot(gx, gz);
  if (g < 0.25) { s.at = (s.at + 1) % s.path.length; if ((s.at * 7 + Math.floor(s.tint)) % 5 === 0) s.pause = 2.5; return; }
  const want = Math.atan2(gx, gz); s.h += wrap(want - s.h) * Math.min(1, dt * 5);
  const ahead = d < 1.5 && Math.abs(wrap(Math.atan2(dx, dz) - s.h)) < 1; // the Diver is in the way: after you
  s.walk += ((ahead || s.hold ? 0 : 1) - s.walk) * Math.min(1, dt * 6);
  const v = s.speed * s.walk * Math.max(0.15, Math.cos(wrap(want - s.h))); s.x += Math.sin(want) * v * dt; s.z += Math.cos(want) * v * dt;
  s.phase = (s.phase + (v * dt) / WALK_CYCLE) % 1;
}

export class Crowd {
  /** an evening for two: whoever's this near has gone home */ hush: { x: number; z: number; r: number } | null = null;
  /** two people are talking: nobody stands in their picture */ talk: { cam: number[]; me: number[]; them: number[] } | null = null;
  /** where a raised hand is, frame by frame */ hand: number[] = [];
  mesh: THREE.Mesh | null = null; far!: THREE.Mesh; /** and further off than that */ dots!: THREE.Mesh; blobs!: THREE.InstancedMesh; readonly souls: Soul[] = [];
  constructor(protected max = 64, private spec: PersonSpec = LOOKS.clerk) {}
  add(...s: Soul[]) { this.souls.push(...s.slice(0, this.max - this.souls.length)); }
  async load(scene: THREE.Scene) {
    const who = new PersonModel(this.spec, 'crowd'); await who.loaded; if (!who.ready) return;
    const b = who.bake([['Idle_Loop', IDLE_F], ['Walk_Loop', WALK_F]]), W = 1024, H = Math.ceil((b.nv * b.nf) / W);
    // normals per frame, from the posed shape itself
    const P = new Float32Array(W * H * 4), N = new Int8Array(W * H * 4), nrm = new Float32Array(b.nv * 3), twin = new Int32Array(b.nv), key = new Map<string, number>();
    for (let v = 0; v < b.nv; v++) { const k = `${b.pos[v * 3].toFixed(4)},${b.pos[v * 3 + 1].toFixed(4)},${b.pos[v * 3 + 2].toFixed(4)},${b.kind[v] === 1 ? 1 : 0}`; const t = key.get(k); twin[v] = t ?? v; if (t === undefined) key.set(k, v); }
    for (let f = 0; f < b.nf; f++) {
      const o = f * b.nv * 3; nrm.fill(0);
      for (let i = 0; i < b.index.length; i += 3) {
        const p = o + b.index[i] * 3, q = o + b.index[i + 1] * 3, r = o + b.index[i + 2] * 3, X = b.pos;
        const ax = X[q] - X[p], ay = X[q + 1] - X[p + 1], az = X[q + 2] - X[p + 2], bx = X[r] - X[p], by = X[r + 1] - X[p + 1], bz = X[r + 2] - X[p + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        for (let k = 0; k < 3; k++) { const v = twin[b.index[i + k]] * 3; nrm[v] += nx; nrm[v + 1] += ny; nrm[v + 2] += nz; }
      }
      for (let v = 0; v < b.nv; v++) { const j = (f * b.nv + v) * 4, q = o + v * 3, t = twin[v] * 3, l = Math.hypot(nrm[t], nrm[t + 1], nrm[t + 2]) || 1; P[j] = b.pos[q]; P[j + 1] = b.pos[q + 1]; P[j + 2] = b.pos[q + 2]; for (let k = 0; k < 3; k++) N[j + k] = Math.round((nrm[t + k] / l) * 127); }
    }
    this.hand = b.hand; const tp = new THREE.DataTexture(P, W, H, THREE.RGBAFormat, THREE.FloatType); tp.needsUpdate = true;
    const tn = new THREE.DataTexture(N, W, H, THREE.RGBAFormat, THREE.ByteType); tn.internalFormat = 'RGBA8_SNORM'; tn.needsUpdate = true;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.pos.slice(0, b.nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(b.uv, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(b.col, 3)); g.setAttribute('aK', new THREE.BufferAttribute(b.kind, 1)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.nv * 3), 3)); g.setAttribute('aId', new THREE.BufferAttribute(Float32Array.from({ length: b.nv }, (_, i) => i), 1)); g.setIndex(b.index);
    const own = (q: THREE.InstancedBufferGeometry) => { for (const [n, k] of [['iA', 4], ['iB', 3], ['iT', 3]] as [string, number][]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.max * k), k); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(n, a); } q.instanceCount = 0; return q; };
    own(g);
    const mat = new THREE.MeshStandardMaterial({ map: b.skinMap, roughness: 0.82, side: THREE.DoubleSide }); mat.name = 'crowd';
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tP: { value: tp }, tN: { value: tn } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        uniform highp sampler2D tP; uniform highp sampler2D tN; attribute vec4 iA; attribute vec3 iB; attribute vec3 iT; attribute vec3 aCol; attribute float aK; attribute float aId; varying vec3 vC; varying float vK; varying vec3 vQ;
        ivec2 at(float f) { int i = int(f) * ${b.nv} + int(aId + 0.5); return ivec2(i % ${W}, i / ${W}); }
        vec3 rec(highp sampler2D t, float ph, float walk) { // the recording, between its frames, between standing and walking
          float a = ph * ${IDLE_F}.0, b = ph * ${WALK_F}.0, a0 = floor(a), b0 = floor(b);
          vec3 s = walk < 0.999 ? mix(texelFetch(t, at(mod(a0, ${IDLE_F}.0)), 0).xyz, texelFetch(t, at(mod(a0 + 1.0, ${IDLE_F}.0)), 0).xyz, a - a0) : vec3(0.0);
          vec3 w = walk > 0.001 ? mix(texelFetch(t, at(${IDLE_F}.0 + mod(b0, ${WALK_F}.0)), 0).xyz, texelFetch(t, at(${IDLE_F}.0 + mod(b0 + 1.0, ${WALK_F}.0)), 0).xyz, b - b0) : vec3(0.0);
          return mix(s, w, walk); }
        vec3 spin(vec3 v) { float c = cos(iA.w), s = sin(iA.w); return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); }`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = spin(normalize(rec(tN, iB.x, iB.y)));')
        .replace('#include <begin_vertex>', 'vec3 transformed = spin(rec(tP, iB.x, iB.y) * iB.z) + iA.xyz; vC = aCol * (aK < 0.5 ? iT : vec3(1.0)); vK = aK; vQ = rec(tP, 0., 0.);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC; varying float vK; varying vec3 vQ;').replace('#include <map_fragment>', 'diffuseColor.rgb = vC * (vK > 0.5 && vK < 1.5 ? texture2D(map, vMapUv).rgb : vec3(1.0)); if (vK < 0.5) { /* a worn coat: belt, buttons, folds, wet shoulders, the street round the hem */ float a = atan(vQ.x, vQ.z), low = smoothstep(1.0, .55, vQ.y), nr = smoothstep(26., 6., vViewPosition.z); float fo = sin(a * 9. + sin(vQ.y * 6.) * .7) * .6 + sin(a * 17. + 1.3 + vQ.y * 3.) * .4; diffuseColor.rgb *= .84 + .2 * fo * low + .07 * sin(vQ.y * 23. + a * 3. + sin(a * 5.) * 2.) * (1. - low); float patchy = sin(vQ.x * 11. + vQ.y * 7.) * sin(vQ.z * 13. - vQ.y * 9.); diffuseColor.rgb *= .92 + .12 * patchy; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.5, .47, .46), smoothstep(.62, .32, vQ.y + .05 * patchy) * .75); diffuseColor.rgb *= mix(1., .74, smoothstep(1.33, 1.46, vQ.y + .02 * patchy) * step(abs(vQ.x), .3)); float r = length(vQ.xz); if (r < .27) { float b = smoothstep(.024, .019, abs(vQ.y - 1.035)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .032, .022), b); if (vQ.z > 0. && abs(vQ.x) < .02) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .38, .14), b); if (vQ.z > 0. && vQ.y > 1.06 && vQ.y < 1.42) { float bt = smoothstep(.013, .009, length(vec2(vQ.x - .035, mod(vQ.y, .085) - .042))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .3, .13), bt * nr); diffuseColor.rgb *= 1. - .5 * smoothstep(.006, .002, abs(vQ.x)) * nr; } } } if (vK < 0.5 || vK > 1.5) { float w = sin(vQ.x * 900.) * sin(vQ.y * 900.) * .06 * smoothstep(5., 1.5, vViewPosition.z), f = sin(atan(vQ.x, vQ.z) * 13. + sin(vQ.y * 5.)) * .10 * smoothstep(1.05, .7, vQ.y); diffuseColor.rgb *= (.62 + .38 * smoothstep(.1, 1.3, vQ.y)) * (1. + w + f); } // wool, folds, and wet hems');
    };
    melts(mat); { const was = mat.customProgramCacheKey.bind(mat); mat.customProgramCacheKey = () => `crowd${b.nv}|` + was(); } // each body's recording has its own length written into its shader
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.name = 'crowd'; this.mesh.receiveShadow = true; scene.add(this.mesh);
    const lg = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'uv', 'aCol', 'aK', 'normal', 'aId']) lg.setAttribute(n, g.getAttribute(n)); lg.setIndex(coarse(b.pos, b.kind, b.uv, b.col, b.index)); own(lg);
    this.far = new THREE.Mesh(lg, mat); this.far.frustumCulled = false; this.far.name = 'crowdFar'; this.far.receiveShadow = true; scene.add(this.far);
    const dg = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'uv', 'aCol', 'aK', 'normal', 'aId']) dg.setAttribute(n, g.getAttribute(n)); dg.setIndex(coarse(b.pos, b.kind, b.uv, b.col, b.index, 0.1)); own(dg); this.dots = new THREE.Mesh(dg, mat); this.dots.frustumCulled = false; this.dots.name = 'crowdDots'; scene.add(this.dots);
    const bg = new THREE.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
    this.blobs = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ map: K.softTex('glow'), color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false }), this.max + 12); this.blobs.frustumCulled = false; this.blobs.name = 'crowdShade'; this.blobs.count = 0; scene.add(this.blobs);
  }
  protected step(dt: number, px: number, pz: number, free?: (x: number, z: number) => boolean) {
    for (const s of this.souls) if (s.path) s.hold = this.souls.some((o) => { if (o === s || o.path !== s.path) return false; const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz); return d < 1.3 && Math.abs(wrap(Math.atan2(dx, dz) - s.h)) < 0.9 && Math.abs(wrap(o.h - s.h)) < 1.2; }); // nobody walks up the back of the one in front
    for (const s of this.souls) { s.held = s.hold ? (s.held ?? 0) + dt : 0; if ((s.held ?? 0) > 2.5) s.hold = false; /* two who each wait for the other: one goes */ stepSoul(s, dt, px, pz, free); }
    if (this.talk) { const k = this.talk; for (const s of this.souls) if (inTheWay(s.x, s.z, k.cam, k.me, k.them)) { const mx = (k.me[0] + k.them[0] + k.cam[0]) / 3, mz = (k.me[2] + k.them[2] + k.cam[2]) / 3, l = Math.hypot(s.x - mx, s.z - mz) || 1, nx = s.x + ((s.x - mx) / l) * 1.8 * dt, nz = s.z + ((s.z - mz) / l) * 1.8 * dt; if (!free || free(nx, nz)) { s.x = nx; s.z = nz; } } }
  }
  update(dt: number, px: number, pz: number, cam: THREE.Camera, free?: (x: number, z: number) => boolean, others: { x: number; y: number; z: number; r: number }[] = []) { this.step(dt, px, pz, free); this.paint(cam, others); }
  /** draw everyone who can be seen */
  paint(cam: THREE.Camera, others: { x: number; y: number; z: number; r: number }[] = []) {
    if (!this.mesh) return;
    const f = new THREE.Vector3(); cam.getWorldDirection(f); const c = new THREE.Color(), m = new THREE.Matrix4(), n = [0, 0, 0], G = [this.mesh, this.far, this.dots].map((q) => q.geometry as THREE.InstancedBufferGeometry); let all = 0;
    for (const s of this.souls) { // only the people in front of the camera and near enough to be people
      if (this.hush && Math.hypot(s.x - this.hush.x, s.z - this.hush.z) < this.hush.r) continue;
      if (this.talk && inTheWay(s.x, s.z, this.talk.cam, this.talk.me, this.talk.them)) continue;
      const dx = s.x - cam.position.x, dz = s.z - cam.position.z, d = Math.hypot(dx, dz); if (d < 2.5 || d > 62 || (d > 4 && dx * f.x + dz * f.z < d * 0.2 * Math.hypot(f.x, f.z))) continue;
      const L = d < 8 ? 0 : d < 21 ? 1 : 2, g = G[L], i = n[L]++; (g.getAttribute('iA') as THREE.BufferAttribute).setXYZW(i, s.x, s.y, s.z, s.h); (g.getAttribute('iB') as THREE.BufferAttribute).setXYZ(i, s.phase, s.walk < 0.02 ? 0 : s.walk, s.size); c.setHex(s.tint); (g.getAttribute('iT') as THREE.BufferAttribute).setXYZ(i, c.r, c.g, c.b);
      this.blobs.setMatrixAt(all++, m.makeScale(1.15, 1, 1.15).setPosition(s.x, s.y + 0.03, s.z));
    }
    for (const o of others.slice(0, 12)) this.blobs.setMatrixAt(all++, m.makeScale(o.r, 1, o.r).setPosition(o.x, o.y + 0.035, o.z));
    G.forEach((g, L) => { g.instanceCount = n[L]; for (const a of ['iA', 'iB', 'iT']) g.getAttribute(a).needsUpdate = true; }); this.mesh.visible = n[0] > 0; this.far.visible = n[1] > 0; this.dots.visible = n[2] > 0;
    this.blobs.count = all; this.blobs.instanceMatrix.needsUpdate = true;
  }
}
/** the figure with far fewer triangles, for people across the street: vertices that stand close together become one */
export function coarse(pos: Float32Array, kind: Float32Array, uv: Float32Array, col: Float32Array, index: number[], cell = 0.05) {
  const at = new Map<string, number>(), to = (v: number) => { const y = pos[v * 3 + 1], c = y > 1.45 ? cell * 0.44 : cell, k = kind[v], q = (x: number) => Math.floor(x / c + 0.5); const key = `${k}|${q(pos[v * 3])},${q(y)},${q(pos[v * 3 + 2])}|${k === 1 ? Math.floor(uv[v * 2] * 8) + ',' + Math.floor(uv[v * 2 + 1] * 8) : Math.round(col[v * 3] * 20)}`; let r = at.get(key); if (r === undefined) { r = v; at.set(key, v); } return r; };
  const out: number[] = []; for (let i = 0; i < index.length; i += 3) { const a = to(index[i]), b = to(index[i + 1]), c = to(index[i + 2]); if (a !== b && b !== c && a !== c) out.push(a, b, c); } return out;
}

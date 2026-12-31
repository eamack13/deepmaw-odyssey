// The golden dinosaur of Vey: old, warm, dented and delighted to see you (docs/hub-build.md, section 6). Its tail stays in the basin.
import * as THREE from 'three';
import { GROUND } from '../places';
import type { Glow } from './glow';
import { KIND } from './glow';
import { P, type Mason, type V3 } from './mason';
import { carve, egg, limb, melt, model, type Clay } from './sculpt';
import { U } from './stuff';

export const AT = { x: -6, z: 17, r: 3 };
type Q = [number, number, number, number];
const chain = (x: number, y: number, z: number, p: Q[]) => { let d = 1e9; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; d = Math.min(d, limb(x, y, z, [a[0], a[1], a[2]], [b[0], b[1], b[2]], a[3], b[3])); } return d; };
const NECK: Q[] = [[0.85, 2.25, 0, 0.62], [1.25, 2.75, 0.02, 0.5], [1.5, 3.35, 0.05, 0.4], [1.58, 3.95, 0.08, 0.335], [1.6, 4.5, 0.1, 0.3], [1.72, 4.95, 0.1, 0.29]], TAIL: Q[] = [[-0.95, 1.85, 0, 0.58], [-1.5, 1.45, 0.12, 0.42], [-1.95, 1.05, 0.45, 0.3], [-2.1, 0.8, 0.95, 0.21], [-1.85, 0.72, 1.4, 0.15], [-1.4, 0.78, 1.62, 0.1], [-1.1, 0.98, 1.5, 0.055]];
const LEGS: [V3, V3, V3][] = [[[0.75, 1.75, 0.5], [0.95, 1.05, 0.62], [1.02, 0.42, 0.66]], [[0.75, 1.75, -0.5], [0.72, 1.05, -0.62], [0.68, 0.42, -0.64]], [[-0.7, 1.7, 0.52], [-0.88, 1.05, 0.6], [-0.78, 0.42, 0.62]], [[-0.7, 1.7, -0.52], [-0.6, 1.05, -0.62], [-0.52, 0.42, -0.64]]];
const HEAD: V3 = [2.02, 5.14, 0.1];
const beast: Clay = (x, y, z) => {
  let d = egg(x, y, z, [0, 2.05, 0], [1.32, 0.86, 0.8]); d = melt(d, chain(x, y, z, NECK), 0.42); d = melt(d, chain(x, y, z, TAIL), 0.4);
  for (const [a, b, c] of LEGS) { d = melt(d, Math.min(limb(x, y, z, a, b, 0.4, 0.29), limb(x, y, z, b, c, 0.29, 0.27)), 0.24); d = melt(d, egg(x, y, z, [c[0] + 0.05, 0.3, c[2]], [0.33, 0.16, 0.29]), 0.12); for (const k of [-0.16, 0, 0.16]) d = melt(d, egg(x, y, z, [c[0] + 0.3 - Math.abs(k) * 0.35, 0.24, c[2] + k], [0.085, 0.075, 0.07]), 0.03); }
  // the head: a kind forehead, a long soft muzzle, cheeks, and a smile that goes too far back
  const [hx, hy, hz] = HEAD; d = melt(d, egg(x, y, z, [hx - 0.12, hy + 0.05, hz], [0.38, 0.32, 0.31]), 0.18); d = melt(d, egg(x, y, z, [hx + 0.3, hy - 0.1, hz], [0.4, 0.2, 0.26]), 0.16); d = melt(d, egg(x, y, z, [hx + 0.2, hy - 0.26, hz], [0.36, 0.1, 0.2]), 0.07);
  const zz = Math.abs(z - hz); for (const s of [1]) { void s; d = melt(d, egg(x, y, zz, [hx + 0.02, hy + 0.2, 0.22], [0.13, 0.13, 0.1]), 0.05); d = melt(d, egg(x, y, zz, [hx + 0.6, hy + 0.02, 0.11], [0.06, 0.045, 0.05]), 0.04); d = carve(d, egg(x, y, zz, [hx + 0.645, hy + 0.035, 0.115], [0.035, 0.025, 0.028]), 0.02); }
  const lip = hy - 0.19 + 0.16 * Math.max(0, (hx + 0.12 - x) / 0.35) ** 2; if (x > hx - 0.2) d = carve(d, Math.max(Math.abs(y - lip) - 0.02, Math.abs(x - hx - 0.35) - 0.55), 0.035);
  // folds where the neck bends, a row of worn plates down the back, and four hundred years of dents
  if (y > 2.7 && y < 4.9) d += 0.012 * Math.sin(y * 21) * Math.max(0, (x - 1.55) * 2 + 0.4); const sp = Math.abs(z - 0.05); if (sp < 0.1 && d < 0.2) d -= 0.035 * Math.max(0, 1 - sp / 0.1) * (0.5 + 0.5 * Math.cos((x * 0.8 - y * 0.7) * 17));
  return d + 0.018 * Math.sin(x * 3.1 + 1) * Math.sin(y * 3.7) * Math.sin(z * 4.3 + 2) + 0.007 * Math.sin(x * 11 + z * 7) * Math.sin(y * 9 + 1);
};
export interface Water { update(t: number): void }
export function dinosaur(M: Mason, G: Glow, S: THREE.Scene, quality: string): Water {
  const { x, z, r } = AT, st = P('ashlar', 0x9c968a), dk = P('block', 0x6e6a62); M.at(x, z, 'dino');
  M.frame(x, 0, z, 0, () => {
    // an eight-sided basin, each stone cut separately, worn low where people sit
    const n = 8, R0 = r - 0.02; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / 8, w = 2 * R0 * Math.tan(Math.PI / n); M.push(new THREE.Matrix4().makeRotationY(a)); for (let k = -1; k <= 1; k++) M.box((k * w) / 3, 0.12, R0 - 0.2, w / 3 - 0.015, 0.36, 0.34, st, { b: 0.025 }); M.box(0, 0, R0 - 0.12, w + 0.12, 0.14, 0.62, dk, { b: 0.03 }).box(0, 0.48, R0 - 0.2, w + 0.02, 0.14, 0.52, st, { b: 0.05 }); M.box(w / 2, 0.06, R0 - 0.2, 0.3, 0.6, 0.62, dk, { b: 0.05 }); M.pop(); }
    M.turn(0, 0, 0, [[1.5, 0.02], [1.45, 0.16], [1.2, 0.2], [0, 0.2]], dk, 18); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; M.ball(Math.cos(a) * 1.35, 0.1, Math.sin(a) * 1.35, [0.3, 0.17, 0.24], dk, 9); }
    M.shape(model(beast, [-2.55, 0.05, -1.25], [2.95, 5.75, 2], quality === 'low' ? 0.085 : 0.06), P('render', 0xffc23e, { m: 0.62 }), undefined, 'box', (a, b, c, _nx, ny) => { const e = 0.09, h = (beast(a + e, b, c) + beast(a - e, b, c) + beast(a, b + e, c) + beast(a, b - e, c) + beast(a, b, c + e) + beast(a, b, c - e)) / (6 * e), foot = Math.hypot(a - 1.15, b - 0.35, c - 0.66) < 0.5, green = Math.min(1, Math.max(0, -h * 1.5 + (ny < -0.6 ? 0.12 : 0) + (b < 0.45 ? 0.3 : 0) - 0.1)); if (foot) return [0xffd873, 0.2]; const g = 0.16 + green * 0.84 > 0.5 ? green : green * 0.5, mix = (p: number, q: number) => Math.round(p + (q - p) * g); return [(mix(0xff, 0x6c) << 16) | (mix(0xbe, 0x8c) << 8) | mix(0x3c, 0x5a), 0.34 + green * 0.7 + Math.max(0, h) * 0.1]; });
    for (const s of [1, -1]) { M.ball(HEAD[0] + 0.09, HEAD[1] + 0.21, HEAD[2] + s * 0.265, [0.075, 0.08, 0.05], P('plain', 0x17130e, { r: 0.1 }), 10); M.ball(HEAD[0] + 0.13, HEAD[1] + 0.24, HEAD[2] + s * 0.3, 0.014, P('plain', 0xffffff, { glow: 14 }), 6); }
    M.box(0, 0.16, R0 + 0.12, 1.1, 0.42, 0.05, P('metal', 0xb8893c, { m: 1, r: 0.7 }), { b: 0.02 }); M.sign(0, 0.38, R0 + 0.15, 1.02, 0.34, (c, w, h) => { c.fillStyle = '#6d5122'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1c0a'; c.textAlign = 'center'; c.font = `700 ${h * 0.34}px Georgia`; c.fillText('OUR FIRST MAYOR', w / 2, h * 0.42); c.font = `italic ${h * 0.24}px Georgia`; c.fillText('a large and gentle animal', w / 2, h * 0.76); }, { px: 260 });
  });
  G.add(x + 2.2, 0.75, z + 0.6, 0xffc878, 1.2, 8).add(x - 0.6, 0.9, z + 2.3, 0xffc878, 1.3, 7).add(x + 0.5, 0.9, z - 2.3, 0xffc878, 1.1, 7).add(x + 2.6, 5.6, z + 1.6, 0xffd090, 0.8, 5).cover(x - 0.9, x + 0.9, z - 0.5, z + 0.5, 1);
  // the water: a thick falling rope out of its mouth, the sheet it breaks into, rings in the pool and spray over the rim
  const pool = new THREE.Mesh(new THREE.CircleGeometry(r - 0.36, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U }, vertexShader: 'varying vec3 vP; varying vec2 vQ; void main() { vQ = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; varying vec2 vQ; uniform float uT; uniform sampler2D tL; uniform vec4 uVol, uBeam; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5); }
      void main() { vec2 s = vec2(0.); for (int i = 0; i < 3; i++) { vec2 c = i == 0 ? vec2(2.5, .1) : i == 1 ? vec2(-.6, 1.9) : vec2(.2, -2.); float d = distance(vQ, c); s += (vQ - c) / max(d, .05) * sin(d * 19. - uT * 11. + float(i)) * exp(-d * (i == 0 ? .85 : 2.)) * (i == 0 ? .3 : .12); } vec2 g = floor(vQ * 3.), f = fract(vQ * 3.) - .5; float r = h(g + floor(uT * 1.4)), t = fract(uT * 1.4), dd = length(f); s += f * exp(-pow((dd - t * .45) * 22., 2.)) * step(.6, r) * 2. * (1. - t);
        vec3 n = normalize(vec3(-s.x, 1., -s.y)), V = normalize(cameraPosition - vP), R = reflect(-V, n); float F = .04 + .96 * pow(1. - max(dot(n, V), 0.), 5.); vec3 E = texture2D(tL, clamp((vP.xz - uVol.xy) * uVol.zw, .003, .997) * .5).rgb; vec3 gold = vec3(1., .62, .2) * smoothstep(.1, .8, 1. - length(vQ - vec2(.3, 0.)) / 2.6 + s.x * .6 + s.y * .4);
        vec3 c = vec3(.012, .032, .034) + E * .05 + gold * (E + .12) * (.12 + F) + vec3(.06, .08, .13) * F + E * pow(max(R.y, 0.), 6.) * .0 + vec3(1., .86, .6) * pow(max(abs(s.x) + abs(s.y) - .1, 0.), 2.) * 1.2 * (E + .06); float foam = exp(-distance(vQ, vec2(2.5, .1)) * 4.5); c += (E * .5 + .05) * foam * (.6 + .4 * h(floor(vQ * 40. + uT * 9.)));
        gl_FragColor = vec4(c, .9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); pool.position.set(x, GROUND + 0.42, z); pool.name = 'basin'; S.add(pool);
  const flow = (rad: number, a: V3, vx: number, end: number, op: number) => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const t = (i / 14) * Math.sqrt((2 * (a[1] - end)) / 9.8); pts.push(new THREE.Vector3(x + a[0] + vx * t, GROUND + a[1] - 4.9 * t * t, z + a[2])); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, rad, 9), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) { const k = uv.getX(i), c = new THREE.CatmullRomCurve3(pts).getPoint(k), w = 0.7 + 1.5 * k * k; p.setXYZ(i, c.x + (p.getX(i) - c.x) * w, p.getY(i), c.z + (p.getZ(i) - c.z) * w); }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, op: { value: op } }, vertexShader: 'varying vec2 vU; varying vec3 vP, vN; void main() { vU = uv; vN = normalMatrix * normal; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 vU; varying vec3 vP, vN; uniform float uT, op; uniform sampler2D tL; uniform vec4 uVol; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() { float a = vU.y * 6.283, k = vU.x; float n = ns(vec2(sin(a) * 2.4 + 5., k * 9. - uT * 6.5)) * .6 + ns(vec2(cos(a) * 5. + 9., k * 26. - uT * 15.)) * .4; float tear = smoothstep(k * k * .85, k * k * .85 + .22, n + .12); float rim = pow(1. - abs(normalize(vN).z), 1.6); vec3 E = texture2D(tL, clamp((vP.xz - uVol.xy) * uVol.zw, .003, .997) * .5).rgb + .1; vec3 c = E * (.35 + 1.5 * rim + 1.1 * pow(n, 3.)) * mix(vec3(1., .9, .72), vec3(.8, .92, 1.), k); gl_FragColor = vec4(c, op * tear * (.28 + .6 * rim + .3 * n));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.name = 'spout'; m.renderOrder = 3; S.add(m); };
  flow(0.09, [HEAD[0] + 0.6, HEAD[1] - 0.2, HEAD[2]], 0.16, 0.42, 1);
  const N = quality === 'low' ? 40 : 130, P0 = new Float32Array(N * 3), seed = new Float32Array(N * 4).map(() => Math.random()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P0, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(seed, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x + 2.6, GROUND + 0.8, z), 3);
  const spray = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, o: { value: new THREE.Vector3(x + 2.62, GROUND + 0.45, z + 0.1) } }, vertexShader: 'attribute vec4 aQ; uniform float uT; uniform vec3 o; varying float vA; void main() { float t = fract(uT * (1.1 + aQ.x * .6) + aQ.y), a = aQ.z * 6.283, v = .25 + aQ.w * .75; vec3 p = o + vec3(cos(a) * v * t, 1.6 * (.5 + aQ.x) * t - 2.6 * t * t, sin(a) * v * t); vA = 1. - t; vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = (1.6 + aQ.x * 2.) * 11. / -m.z; }', fragmentShader: 'varying float vA; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .88, .65) * smoothstep(.5, .1, d) * vA * .55, 1.); }' })); spray.name = 'spray'; S.add(spray);
  return { update() { /* the shaders keep their own time */ } };
}

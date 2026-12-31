// What you walk on: one paving everywhere, one pale kerb wherever it stops, a wall going down into the water, one kind of bridge, and
// steps. The brass line of the Lamplighter's Walk is let into it, and the Rill runs down through it to the canal.
import * as THREE from 'three';
import { GROUND } from '../places';
import * as B from '../look/build';
import { BLOCK, DECK, PAVE, STONE, WOOD } from '../look/draw';
import { cut } from './grey';
import { rng } from './houses';
import { BRIDGES, GROUNDS, inPoly, LINE, onBridge, RILL, RILL2, STAIRS, stairAt, steps, veyGround, type Ground, type P2 } from './map';
import { P, type Mason, type Paint, type V3 } from './mason';
import { U } from './stuff';

const PIER = ['rushpier', 'pier'], DEEP = -2.6;
/** where a person who has fallen in can walk up out of it: x, z of the top; the way down; out over the water */
export const WAYS_OUT: [number, number, number, number, number, number, number][] = [
  [14, 4, 0, 1, 1, 0, 7], [21, -2.2, 0, -1, -1, 0, 7], [23.4, 3.5, 1, 0, 0, 1, 6], [21, 11.2, 0, 1, -1, 0, 7], [14, 14, 0, 1, 1, 0, 7], [-14, 13.2, 0, 1, -1, 0, 6], [-14, -3.4, 0, 1, -1, 0, 6], [-1.6, -12, 1, 0, 0, -1, 7], [22.6, -18.2, 1, 0, 0, 1, 7], [-18, 28.4, 0, 1, 1, 0, 7], [45, -5, 0, 1, 1, 0, 7], [-12.7, -31, 0, 1, -1, 0, 6],
];
/** all of it. Gives back the ways up out of the water */
export function streets(S: B.Site) {
  const { M } = S; GROUNDS.forEach((g, i) => { if (g.id !== 'steps') { paving(M, g, i); edge(S, g); } });
  for (const b of BRIDGES) B.bridge(S, b.x, b.z, b.span, b.wide, b.rise, !!b.ns, b.lamps !== false);
  M.at(0, 33); M.frame(0, 0, 0, 0, () => { // the Salt Steps, and a low wall either side of them
    for (let i = 0; i < steps.n + 3; i++) { const z = steps.z0 + (i + 0.5) * steps.run, y = -(i + 1) * steps.rise; for (let k = 0; k < 6; k++) { const a = -4 + (8 * (k + (i % 2 && k ? 0.5 : 0))) / 6, b = Math.min(4, -4 + (8 * (k + 1 + (i % 2 ? 0.5 : 0))) / 6); if (b > a + 0.05) M.box((a + b) / 2, y - 0.42, z + 0.03, b - a - 0.014, 0.42, steps.run + 0.08, STONE, { b: 0.03 }); } }
    for (const s of [-1, 1]) { M.box(s * 4.3, DEEP, 30.6, 0.56, 0.35 - DEEP, 7.2, BLOCK, { skip: 'b' }).box(s * 4.3, 0.35, 30.6, 0.74, 0.14, 7.36, STONE, { b: 0.03 }); M.box(s * 4.3, DEEP, 34.5, 0.9, 1.0 - DEEP, 0.9, BLOCK, { skip: 'b' }).box(s * 4.3, 1.0, 34.5, 1.06, 0.14, 1.06, STONE, { b: 0.03 }).ball(s * 4.3, 1.36, 34.5, 0.27, STONE, 12); }
  });
  for (const s of [-1, 1]) { S.W.box(s * 4.3, 30.6, 0.6, 7.2, GROUND - 4, GROUND + 0.49); S.W.box(s * 4.3, 34.5, 0.9, 0.9, GROUND - 4, GROUND + 1.6, 'thin'); }
  for (const q of STAIRS) { // the flights up to the terrace
    const along = q.up === 'n' || q.up === 's', len = along ? q.z1 - q.z0 : q.x1 - q.x0, r = len / q.n, wide = along ? q.x1 - q.x0 : q.z1 - q.z0, cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; M.at(cx, cz);
    M.frame(0, 0, 0, 0, () => { for (let i = 0; i < q.n; i++) { const c = q.up === 'n' ? q.z1 - (i + 0.5) * r : q.up === 'w' ? q.x1 - (i + 0.5) * r : (along ? q.z0 : q.x0) + (i + 0.5) * r, x = along ? cx : c, z = along ? c : cz, h = stairAt(q, x, z), k = Math.round(wide / 1.3); for (let j = 0; j < k; j++) { const o = -wide / 2 + ((j + 0.5) / k) * wide; M.box(along ? x + o : x, h - 0.36, along ? z : z + o, along ? wide / k - 0.012 : r + 0.05, 0.36, along ? r + 0.05 : wide / k - 0.012, STONE, { b: 0.02, skip: 'b' }); } for (const e of [-1, 1]) { const ox = along ? cx + (e * wide) / 2 : x, oz = along ? z : cz + (e * wide) / 2, w = 0.3; M.box(ox, DEEP, oz, along ? w : r + 0.01, h + 0.36 - DEEP, along ? r + 0.01 : w, BLOCK, { skip: 'b' }).box(ox, h + 0.36, oz, along ? w + 0.14 : r + 0.01, 0.13, along ? r + 0.01 : w + 0.14, STONE); S.W.box(ox, oz, along ? w : r, along ? r : w, GROUND + DEEP, GROUND + h + 0.49, 'thin'); } } });
  }
  line(M); return WAYS_OUT.map((q) => B.stairs(S, ...q));
}
/** the top of one island, in slabs small enough that the Hill can bend */
function paving(M: Mason, g: Ground, order: number) {
  const X = g.poly.map((p) => p[0]), Z = g.poly.map((p) => p[1]), c = g.id === 'lane' ? 1 : 8.5, lift = -order * 0.0025, pier = PIER.includes(g.id), q: Paint = pier ? DECK : PAVE;
  for (let x = Math.floor(Math.min(...X) / c) * c; x < Math.max(...X); x += c) for (let z = Math.floor(Math.min(...Z) / c) * c; z < Math.max(...Z); z += c) {
    const p = cut(g.poly, x, x + c, z, z + c); if (p.length < 3) continue; M.at(x, z, 'ground:' + Math.round(x / 45) + ',' + Math.round(z / 45));
    const v = p.map(([a, b]): V3 => [a, GROUND + g.h(a, b) + lift, b]), along: V3 | undefined = pier ? (g.id === 'pier' ? [0.98, 0, 0.2] : [1, 0, 0]) : undefined;
    for (const t of THREE.ShapeUtils.triangulateShape(p.map(([a, b]) => new THREE.Vector2(a, b)), [])) { const [a, b, d] = t.map((i) => v[i]), s = (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]); if (Math.abs(s) < 1e-6) continue; M.face(s < 0 ? [a, b, d] : [a, d, b], q, along); }
  }
}
/** where it stops: a wall down to whatever's below, and a kerb of long stones, broken where a bridge lands */
function edge(S: B.Site, g: Ground) {
  const { M } = S, pier = PIER.includes(g.id);
  for (let i = 0; i < g.poly.length; i++) {
    const a = g.poly[i], b = g.poly[(i + 1) % g.poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.05) continue; const ex = (b[0] - a[0]) / len, ez = (b[1] - a[1]) / len; let nx = ez, nz = -ex; if (inPoly((a[0] + b[0]) / 2 + nx * 0.05, (a[1] + b[1]) / 2 + nz * 0.05, g.poly)) { nx = -nx; nz = -nz; }
    const ry = Math.atan2(nx, nz), n = Math.max(1, Math.round(len / 1.15)), w = len / n; let run: { k0: number; low: number; h0: number; h: number } | null = null; const mid = (k: number) => [a[0] + ex * w * k, a[1] + ez * w * k] as const;
    const shut = (k: number) => { if (!run) return; const m = mid((run.k0 + k) / 2), l = (k - run.k0) * w, r = run; M.at(m[0], m[1]); const flip = Math.cos(ry) * ex - Math.sin(ry) * ez < 0; M.frame(m[0], 0, m[1], ry, () => { const [h0, h1] = flip ? [r.h, r.h0] : [r.h0, r.h]; M.face([[-l / 2, r.low, 0], [l / 2, r.low, 0], [l / 2, h1, 0], [-l / 2, h0, 0]], BLOCK); }); run = null; };
    for (let k = 0; k < n; k++) { const [x, z] = mid(k + 0.5), at = (e: number) => { const [p, q] = mid(k + e); return g.h(p - nx * 0.02, q - nz * 0.02); }, h = at(0.5), out = veyGround(x + nx * 0.3, z + nz * 0.3, false); if (out !== null && out > h - 0.12) { shut(k); continue; }
      const low = out === null ? DEEP : out - 0.1;
      if (pier) { M.at(x, z); M.frame(x, 0, z, ry, () => { M.box(0, h - 0.3, -0.08, w, 0.29, 0.16, WOOD); if (k % 2 === 0) M.box(0, DEEP - 0.6, -0.16, 0.24, 0.6 - DEEP + h + (k % 4 === 0 ? 0.75 : -0.1), 0.24, WOOD, { b: 0.03 }); }); if (k % 4 === 0 && k % 2 === 0) S.W.disc(x - nx * 0.16, z - nz * 0.16, 0.14, GROUND - 1, GROUND + h + 0.75, 'thin'); continue; }
      if (run && (run.low !== low || (k - run.k0) * w > 6)) shut(k); run ??= { k0: k, low, h0: at(0), h }; run.h = at(1);
      if (!(out === null && onBridge(x + nx * 0.15, z + nz * 0.15))) { M.at(x, z); M.frame(x, 0, z, ry, () => M.box(0, h - 0.18, -0.17, w - 0.02, 0.25, 0.5, STONE, { b: 0.025, skip: 'b' })); }
    } shut(n);
  }
}
/** the brass line, let into the stone and worn bright */
function line(M: Mason) {
  M.at(0, 0, 'ground:line'); const brass = P('metal', 0xc99a4a, { m: 1, r: 0.45 }), y = GROUND + 0.034;
  for (let i = 0; i < LINE.length - 1; i++) { const a = LINE[i], b = LINE[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / 0.5); for (let k = 0; k < n; k++) { const p: P2 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], q: P2 = [a[0] + ((b[0] - a[0]) * (k + 0.96)) / n, a[1] + ((b[1] - a[1]) * (k + 0.96)) / n], h0 = veyGround(...p), h1 = veyGround(...q); if (h0 === null || h1 === null || Math.abs(h1 - h0) > 0.34 || nearSteps(p)) continue; const u = [-(q[1] - p[1]), q[0] - p[0]].map((v) => (v / (len / n)) * 0.045); M.face([[p[0] - u[0], y + h0, p[1] - u[1]], [p[0] + u[0], y + h0, p[1] + u[1]], [q[0] + u[0], y + h1, q[1] + u[1]], [q[0] - u[0], y + h1, q[1] - u[1]]], brass); } }
}
const nearSteps = (p: P2) => STAIRS.some((s) => p[0] > s.x0 - 0.2 && p[0] < s.x1 + 0.2 && p[1] > s.z0 - 0.2 && p[1] < s.z1 + 0.2);

/** the Rill: a hand's depth of quick water in a stone channel, all the way down to the sea */
export function rill(M: Mason, S: THREE.Object3D) {
  const pos: number[] = [], uv: number[] = [], ix: number[] = [], R = rng(9), W = 0.24; let v = 0;
  for (const line of [RILL, RILL2]) { const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), n = Math.ceil(c.getLength() / 0.42), pts = c.getSpacedPoints(n); let last = -1; M.at(line[0][0], line[0][1], 'ground:line');
    for (let i = 0; i <= n; i++) { const p = pts[i], q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, h = veyGround(p.x, p.z); if (h === null) { last = -1; continue; } const b = pos.length / 3; for (const s of [-1, 1]) { pos.push(p.x + nx * W * s, GROUND + h + 0.02, p.z + nz * W * s); uv.push(s, v); } v += 0.42; if (last >= 0) ix.push(last, last + 1, b, b, last + 1, b + 1); last = b;
      if (i < n) M.frame(p.x, h, p.z, Math.atan2(dx, dz), () => { for (const s of [-1, 1]) M.box(s * (W + 0.1), -0.14, 0.2, 0.2 + R() * 0.03, 0.185, 0.41, STONE, { b: 0.02, skip: 'b' }); }); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main() { vU = uv; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uT; uniform sampler2D tL; uniform vec4 uVol; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { float a = n(vec2(vU.x * 3., vU.y * 2.2 - uT * 3.4)), b = n(vec2(vU.x * 7. + 4., vU.y * 5. - uT * 6.)); vec3 E = texture2D(tL, clamp((vP.xz - uVol.xy) * uVol.zw, .003, .997) * .5).rgb; vec3 V = normalize(cameraPosition - vP); float F = .06 + .94 * pow(1. - max(V.y, 0.), 4.); float gl = pow(a * .6 + b * .5, 4.); vec3 c = vec3(.005, .009, .011) + vec3(.03, .042, .07) * F * (.4 + a) + E * (.03 + gl * 1.1 + F * .2 * a) + vec3(.5, .6, .7) * smoothstep(.78, .95, a * .5 + b * .55 + abs(vU.x) * .12) * (.04 + E * .3); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.name = 'rill'; S.add(m);
}

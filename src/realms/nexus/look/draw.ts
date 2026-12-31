// The one paintbox for Vey on the water (docs/hub-canals.md). One material draws every wall, boat, plant and person: clean, a little
// painted, no photographs. Water is drawn here too, because where the city meets it is the whole point.
import { crumbs } from './crumbs';
import * as THREE from 'three';
import { GROUND } from '../places';
import { type Paint } from '../vey/mason';
import { HEAD, halo, U } from '../vey/stuff';
import { C } from './palette';

/** what a thing is made of. 'block' is stone laid in courses; 'pave' is the one paving */
export const KINDS = ['stone', 'plaster', 'tile', 'wood', 'paint', 'gold', 'cloth', 'leaf', 'pave', 'skin', 'block'] as const;
export type Kind = (typeof KINDS)[number];
/** paint of a kind, for the Mason. `lined`: louvres on a shutter, stripes on cloth */
export const Q = (k: Kind, c: number, o: { glow?: number; lined?: boolean; turn?: boolean } = {}): Paint => ({ own: true, s: 'plain', c, r: KINDS.indexOf(k) * 0.2, m: o.lined ? 1 : 0, glow: o.glow, turn: o.turn });
export const STONE = Q('stone', C.stone), BLOCK = Q('block', C.stone), PAVE = Q('pave', C.stone), TILE = Q('tile', C.tile), WOOD = Q('wood', C.wood), DECK = Q('wood', C.deck), GREEN = Q('paint', C.green), SHUT = Q('paint', C.green, { lined: true }), GOLD = Q('gold', C.gold), LINEN = Q('cloth', C.linen), RED = Q('cloth', C.red), STRIPE = Q('cloth', C.linen, { lined: true }), LEAF = Q('leaf', C.leaf), LAMP = Q('stone', C.lamp, { glow: 235 });

/** the canals lie this far below the paving */ export const DROP = 0.7;
export const WATER = GROUND - DROP;
const v3 = (c: number, k = 1) => { const q = new THREE.Color(c); return `vec3(${(q.r * k).toFixed(4)}, ${(q.g * k).toFixed(4)}, ${(q.b * k).toFixed(4)})`; };
const W = WATER.toFixed(2), G = GROUND.toFixed(2);

/** the night: painted cloud, a low moon, a lighter edge where the lagoon ends */
const SKY = /* glsl */ `
float fb(vec2 p) { return ns(p) * .55 + ns(p * 2.1 + 7.) * .29 + ns(p * 4.3 + 3.) * .16; }
const vec3 MOON = vec3(.44, .36, -.82);
uniform float uClear;
vec3 skyAt(vec3 d) { float h = max(d.y, 0.); vec3 c = mix(${v3(C.skyLow, 0.95)}, ${v3(C.sky, 0.7)}, smoothstep(0., .22, h)); c = mix(c, ${v3(C.skyHigh, 0.75)}, smoothstep(.15, .8, h));
  vec2 q = d.xz / (h + .22); float n = fb(q * 1.15 + vec2(uT * .006, 0.)), e = fb(q * 1.15 + vec2(uT * .006 + .22, -.16)); float cl = smoothstep(.26, .56, n) * (1. - uClear); vec3 cc = mix(${v3(C.skyHigh, 1.3)}, ${v3(C.cloud, 0.9)}, smoothstep(-.12, .16, n - e)); cc = mix(cc, ${v3(C.under, 1.5)}, .55 * smoothstep(.5, .05, h)); c = mix(c, cc, cl * smoothstep(.0, .12, h) * .94);
  float m = dot(normalize(d), normalize(MOON)); c += ${v3(C.moon, 0.32)} * pow(max(m, 0.), 24.) + ${v3(C.moon, 1.6)} * smoothstep(.9988, .9992, m) * (1. - cl * .92);
  vec2 st = floor(d.xz / (h + .3) * 60.); float s = step(.992, h12(st)); c += vec3(.5) * s * (1. - cl) * smoothstep(.15, .5, h) * smoothstep(.5, .1, length(fract(d.xz / (h + .3) * 60.) - .5)); return c; }
`;
const MIST = /* glsl */ `{ float fd = length(vWP - cameraPosition), ff = 1. - exp(-fd * fd * .00030); vec3 fc = mix(${v3(C.mist, 1.0)}, ${v3(C.skyLow, 0.95)}, smoothstep(-.02, .12, (vWP.y - cameraPosition.y) / max(fd, 1.))); col = mix(col, fc, ff * .92); }`;
/** light on anything: blue night from above, warm lamps, the beam */
const SHADE = /* glsl */ `
vec3 shade(vec3 base, vec3 n, vec3 v, float gloss, float open) {
  vec3 E, Dv; float op; lampAt(vWP + n * .3, E, Dv, op); E *= vec3(1., .93, .74); op = mix(op, 1., .35);
  vec3 amb = mix(vec3(.085, .085, .095), vec3(.21, .25, .31), n.y * .5 + .5) * op; float mo = max(dot(n, normalize(MOON)), 0.); amb += ${v3(C.moon)} * mo * .20 * op;
  float w = .42 + .8 * max(dot(n, Dv) * .9 + .1, 0.); vec3 c = base * (amb * open + E / (1. + .32 * max(E.r, E.g)) * w * .80);
  vec3 H = normalize(normalize(Dv + vec3(0., .001, 0.)) + v); c += E * gloss * pow(max(dot(n, H), 0.), 26.) * .55 + ${v3(C.moon, 0.10)} * gloss * pow(max(dot(n, normalize(normalize(MOON) + v)), 0.), 30.);
  float bm = beamAt(vWP); if (bm > .003) { vec3 L = normalize(vec3(0., ${(GROUND + 34).toFixed(1)}, 0.) - vWP); c += base * ${v3(C.beam)} * bm * 1.1 * (.2 + max(dot(n, L), 0.)); }
  return c; }
`;

export const splash = { /** how much of J is on him, 0..1 */ uGore: { value: 0 }, uGoreC: { value: new THREE.Color(C.blood) } };
const R0 = { uRes: { value: new THREE.Vector2(1, 1) }, tMir: { value: null as THREE.Texture | null }, uMir: { value: 0 }, uCalm: { value: 1 }, uClear: { value: 0 }, tShore: { value: null as THREE.Texture | null }, uSh: { value: new THREE.Vector4(-80, -80, 1 / 160, 1 / 160) } };

/** everything solid */
let solid: THREE.ShaderMaterial | null = null;
export const painted = () => solid ??= new THREE.ShaderMaterial({ name: 'painted', side: THREE.DoubleSide, uniforms: { ...U, ...R0, uNear: { value: 1 } }, vertexShader: /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
uniform float uT; attribute vec3 color; attribute vec4 aS; varying vec3 vWP, vN, vC; varying vec2 vU; varying vec4 vS; varying float vOwn;
void main() { vU = uv * 2.; vC = color * 2.; vS = aS; vOwn = 0.;
  #include <skinbase_vertex>
  vec3 objectNormal = normal;
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  #ifdef USE_SKINNING
  vOwn = 1.;
  #endif
  vec4 w = vec4(transformed, 1.); vec3 nn = objectNormal;
  #ifdef USE_INSTANCING
  w = instanceMatrix * w; nn = mat3(instanceMatrix) * nn;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
  #endif
  w = modelMatrix * w; if (aS.z > .55 && aS.z < .65 && vOwn < .5) { float q = uT * 1.1 + w.x * .9 + w.z * .7 + w.y; w.xz += vec2(sin(q), cos(q * .8)) * .035 * (1. - abs(nn.y)); } vWP = w.xyz; vN = mat3(modelMatrix) * nn; gl_Position = projectionMatrix * viewMatrix * w; }`,
fragmentShader: /* glsl */ `
varying vec3 vN, vC; varying vec2 vU; varying vec4 vS; varying float vOwn; uniform vec4 uLP[12]; uniform vec3 uLC[12]; ${HEAD} ${SKY} ${SHADE}
float line(float x, float w) { float f = fwidth(x) * .8, d = abs(fract(x + .5) - .5); return (1. - smoothstep(w, w + max(f, .004), d)) * clamp(w * 3.2 / max(f, .0001), 0., 1.); }
void main() { int k = int(vS.z * 10. + .5); bool lined = vS.y > .5; float grit = 0.; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(cameraPosition - vWP); vec3 base = vC; vec2 u = vU; float gloss = .05, y = vWP.y - ${G};
  float big = fb(vWP.xz * .55 + vWP.y * vec2(.62, -.41)), fine = ns((vWP.xz + vWP.yy * vec2(.8, -.7)) * 5.); float still = 1. - vOwn;
  if (vOwn > .5) { big = .5; fine = .5; }
  if (k == 0) { base *= .84 + .26 * big; float run = ns(vWP.xz * 7. + vWP.y * .4); base *= 1. - .30 * smoothstep(.45, .85, run) * still; }
  else if (k == 10) { float r = u.y / .42, q = floor(r); vec2 b = vec2(u.x / .92 + mod(q, 2.) * .5, r); float j = max(line(b.x, .011), line(b.y, .02)); base *= .94 + .12 * h12(floor(b)) + .08 * (big - .5); base *= 1. - .5 * j; float run = ns(vec2(u.x * 4., vWP.y * .35)) * .6 + ns(vec2(u.x * 12., vWP.y * .7)) * .4; base *= 1. - .48 * smoothstep(.44, .82, run); base = mix(base, base * vec3(.60, .68, .52), smoothstep(.45, .75, fb(vec2(u.x, vWP.y) * .8 + 31.)) * .7); gloss = .08; }
  else if (k == 1) { base *= .88 + .24 * big; base = mix(base, base * vec3(1.1, 1.06, .98), smoothstep(.55, .75, fb(vWP.xz * 1.3 + vWP.y * vec2(.9, .7) + 9.)) * .5); base *= .975 + .05 * fine; vec2 q = vec2(u.x, vWP.y); float n1 = fb(q * vec2(.75, .6) + 3.), low = smoothstep(3.4, 0., y) * .10; float off = smoothstep(.605 - low, .618 - low, n1 + (ns(q * 9.) - .5) * .10), lip = smoothstep(.575 - low, .605 - low, n1 + (ns(q * 9.) - .5) * .10) * (1. - off);
    float r = q.y / .17, qr = floor(r); vec2 b = vec2(q.x / .40 + mod(qr, 2.) * .5, r); float bj = max(line(b.x, .03), line(b.y, .06)); vec3 raw = mix(vC, ${v3(C.terra)}, .72) * (.50 + .30 * h12(floor(b))) * (1. - .45 * bj); base = mix(base * (1. - .32 * lip), raw, off);
    float cr = abs(ns(q * vec2(1.5, 1.1) + ns(q * 6.) * .22 + 11.) - .5), cw = fwidth(cr) + .004; base *= 1. - .5 * smoothstep(cw * 1.4, 0., cr) * smoothstep(.48, .6, ns(q * .5 + 20.)) * clamp(.012 / cw, 0., 1.) * (1. - off);
    float run = ns(vec2(q.x * 5.5, q.y * .42)) * .6 + ns(vec2(q.x * 15., q.y * .8)) * .4; base *= 1. - .50 * smoothstep(.46, .80, run); base = mix(base, base * vec3(.52, .58, .48), smoothstep(2.3 + big, .1, y) * .75); }
  else if (k == 2) { float c = u.x / .24, r = u.y / .36; float a = (fract(c) - .5) * 2.; float f = 1. - smoothstep(.3, .9, fwidth(c)); float cell = h12(vec2(floor(c), floor(r + .5 * mod(floor(c), 2.)))); base *= (.84 + .3 * cell * f + .1 * big); base *= mix(1., .58 + .52 * sqrt(max(1. - a * a, 0.)), f); base *= 1. - .55 * f * step(.90, cell); base = mix(base, base * vec3(.6, .74, .5), smoothstep(.5, .75, big) * .7); base *= 1. - .34 * f * smoothstep(.2, 0., fract(r + .5 * mod(floor(c), 2.))); gloss = .16; }
  else if (k == 3) { float g = u.y / .2; base *= .86 + .22 * h12(vec2(floor(g), 3.)) + .14 * ns(vec2(u.x * 1.6, u.y * 16.)); base *= 1. - .4 * line(g, .03) * still; gloss = .14; }
  else if (k == 4) { base *= .78 + .36 * big; base = mix(base, ${v3(C.wood)} * 1.5, smoothstep(.60, .68, ns(vWP.xz * 11. + vWP.y * vec2(3.1, 7.)) * .6 + ns(vWP.xz * 27. + vWP.y * 19.) * .4) * still * .8); if (lined) { float s = u.y / .085; float f = 1. - smoothstep(.35, 1., fwidth(s)); base *= mix(.86, .62 + .5 * fract(s), f); } gloss = .2; }
  else if (k == 5) { float e = pow(1. - max(dot(n, v), 0.), 2.); base = mix(base, base * 1.35, e); gloss = 1.3; }
  else if (k == 6) { if (lined) base = mix(base, ${v3(C.red)}, step(.5, fract(u.x / .62))); base *= .72 + .42 * ns(u * 1.7) ; }
  else if (k == 7) { base *= .7 + .55 * ns(vWP.xz * 9. + vWP.y * 7.); }
  else if (k == 9) { gloss = .08; base *= .80 + .30 * ns(vU * 9.); }
  float pave = 0., wet = 0.;
  if (k == 8) { vec2 p = vWP.xz; float r = p.y / .8, q = floor(r); vec2 b = vec2(p.x / 1.25 + mod(q, 2.) * .5 + h12(vec2(q, 1.)) * .2, r); float j = max(line(b.x, .009), line(b.y, .014)); float t = h12(floor(b)); base *= .80 + .13 * t + .2 * (big - .5); base = mix(base, base * vec3(1.03, .985, .93), step(.72, fract(t * 7.))); base *= 1. - .28 * j; n = normalize(n + vec3(t - .5, 0., fract(t * 9.) - .5) * .035); pave = 1.; wet = smoothstep(.40, .68, fb(p * .32 + 3.)) * .8 + .2; base *= mix(1., .8, wet * .6); base *= 1. - .30 * smoothstep(.10, .0, min(abs(fract(b.x) - .5) * -1. + .5, abs(fract(b.y) - .5) * -1. + .5)); base *= 1. - .34 * smoothstep(.50, .74, fb(p * 1.3 + 40.)); float cr = abs(ns(p * 1.9 + ns(p * 7.) * .2) - .5), cw = fwidth(cr) + .004; base *= 1. - .5 * smoothstep(cw * 1.4, 0., cr) * step(.70, fract(t * 13.)) * clamp(.014 / cw, 0., 1.); }
  // everything that meets the water carries the same three lines: dry, a dark wet band, and weed
  float rise = vWP.y - ${W}, edge = rise + (ns(vWP.xz * 2.2 + 5.) - .5) * .12 + (ns(vWP.xz * 8.) - .5) * .05; if (vOwn < .5 && vS.x > .01 && k != 7 && rise < .6) { float wl = 1. - smoothstep(.36, .42, edge), wd = 1. - smoothstep(.17, .22, edge); base *= mix(1., .52, wl); gloss += wl * .5; base = mix(base, ${v3(C.weed)} * (.9 + .9 * ns(vWP.xz * 14. + vWP.y * 9.)), wd * .92); }
  // darker at the foot of a wall
  float open = 1.; if (abs(n.y) < .5 && still > .5) open = mix(.78, 1., smoothstep(-.05, 1.3, y)); if (n.y < -.5) open = .7;
  vec3 col = shade(base, n, v, gloss, open);
  // the water throws its light up on whatever stands in it
  if (y < 2.2 && still > .5) { vec2 ca = vWP.xz * 3.1 + vWP.y * vec2(2.1, -2.7); float c1 = ns(ca + uT * vec2(.5, .33)), c2 = ns(ca * 1.3 - uT * vec2(.4, -.5)); float c = pow(1. - abs(c1 - c2), 9.); float sh = 1. - smoothstep(-.5, 1.1, y); if (pave < .5 && k != 7) col += base * ${v3(C.shallow, 1.0)} * c * sh * .5 * (n.y > .5 ? 0. : 1.); }
  if (vOwn > .5) { float rim = pow(1. - max(dot(n, v), 0.), 3.); col += base * vec3(.30, .38, .55) * rim * .7; }
  if (pave > .5) { // wet slabs: the lamps lie down across them, softly
    vec3 rn = normalize(mix(vec3(0., 1., 0.), n, .7)), R = reflect(-v, rn); float F = min(.04 + .96 * pow(1. - max(dot(rn, v), 0.), 5.), .5); vec3 add = min(skyAt(vec3(R.x, max(R.y, .02), R.z)), vec3(.42)) * .7; vec2 rh = normalize(R.xz + 1e-4); float re = R.y / max(length(R.xz), .001);
    for (int i = 0; i < 12; i++) { if (uLP[i].w <= 0.) continue; vec3 L = uLP[i].xyz - vWP; float hd = length(L.xz); if (hd > 30.) continue; vec2 lh = L.xz / max(hd, .01); float cc = dot(rh, lh); if (cc < 0.) continue; float s = rh.x * lh.y - rh.y * lh.x, e = re - L.y / max(hd, .3); add += uLC[i] * exp(-s * s * (70. + hd * 14.) - e * e * 5.) / (1. + hd * hd * .014); }
    col += add * (F + .02) * wet * (.75 + .5 * fine); }
  float g = vS.w > .97 ? 0. : vS.w; col += vC * g * 1.7;
  ${MIST}
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });

/** arched windows with somebody's evening behind them */
let win: THREE.ShaderMaterial | null = null;
export const panes = () => win ??= new THREE.ShaderMaterial({ name: 'panes', uniforms: { ...U, ...R0 }, vertexShader: 'attribute vec4 aR; attribute vec4 aK; attribute vec3 aC; varying vec2 vU; varying vec4 vR, vK; varying vec3 vWP, vN, vC; void main() { vU = uv; vR = aR; vK = aK; vC = aC; vN = normal; vWP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWP, 1.); }',
  fragmentShader: /* glsl */ `varying vec2 vU; varying vec4 vR, vK; varying vec3 vN, vC; ${HEAD} ${SKY} ${SHADE}
void main() { vec2 s = vR.xy, p = vec2((vU.x - .5) * s.x, vU.y * s.y); float ar = s.x * .5; if (p.y > s.y - ar && length(vec2(p.x, p.y - s.y + ar)) > ar && vK.x < 5.) discard;
  float seed = vR.z; vec3 v = normalize(cameraPosition - vWP), n = normalize(vN); vec3 t = normalize(cross(vec3(0., 1., 0.), n)); vec2 par = vec2(-dot(v, t), -v.y) / max(dot(v, n), .25) * .35; vec2 q = p + par; float on = vK.w;
  float gl = exp(-length((q - vec2(sin(seed * 9.) * s.x * .2, s.y * .62)) * vec2(1.1, .8)) * 1.35); vec3 warm = vC * (.32 + .95 * gl);
  float sill = smoothstep(.02, 0., q.y - s.y * (.18 + .1 * fract(seed * 3.))); warm *= 1. - .55 * sill; bool clerk = vK.x > 2.9 && vK.x < 4.; float who = clerk ? 1. : step(.52, fract(seed * 13.7)); vec2 m = q - vec2(clerk ? 0. : s.x * .16 * sin(seed * 40.), 0.); /* nobody at a window ever moves */ float bd = min(length(m - vec2(0., s.y * .52)) - .115, max(abs(m.x) - .19 + .10 * smoothstep(s.y * .36, s.y * .45, m.y), m.y - s.y * .45)); warm *= 1. - .90 * who * smoothstep(.03, -.03, bd);
  float cu = abs(p.x) - s.x * (.34 - .08 * sin(p.y * 1.3 + seed)); float fold = .8 + .2 * sin(p.x * 46.); if (!clerk && fract(seed * 5.1) > .55) warm = mix(warm, vC * ${v3(C.linen)} * .5 * fold, smoothstep(0., .02, cu));
  vec3 R = reflect(-v, n); vec3 off = skyAt(normalize(vec3(R.x, abs(R.y) + .05, R.z))) * .55 + ${v3(C.skyHigh, 0.25)}; vec3 col = mix(off, warm * on, step(.05, on)); col += off * .5 * pow(1. - max(dot(n, v), 0.), 4.);
  float bx = min(abs(p.x), 9.), by = abs(fract(p.y / .52) - .5) * .52; float f = fwidth(p.x) + .001; float bar = 1. - smoothstep(.02, .02 + f, bx); bar = max(bar, 1. - smoothstep(.015, .015 + f, .26 - by)); bar *= clamp(.05 / f, 0., 1.); col = mix(col, shade(${v3(C.green)}, n, v, .1, 1.), bar);
  ${MIST}
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
export const skin = { stone: painted as () => THREE.Material, glass: panes as () => THREE.Material, halo: halo as () => THREE.Material };

/** the lagoon and the canals: shallow and green by the walls, the whole lit city lying in it, long and soft */
export class Lagoon {
  readonly mesh: THREE.Mesh; private rt: THREE.WebGLRenderTarget | null = null; private cam = new THREE.PerspectiveCamera(); private m = new THREE.Matrix4(); on = true;
  constructor(scene: THREE.Scene, land: [number, number][][], calm: boolean) {
    const N = 320, d = new Uint8Array(N * N), S = 160 / N; const inn = (h: [number, number][], x: number, z: number) => { let c = false; for (let i = 0, j = h.length - 1; i < h.length; j = i++) if ((h[i][1] > z) !== (h[j][1] > z) && x < ((h[j][0] - h[i][0]) * (z - h[i][1])) / (h[j][1] - h[i][1]) + h[i][0]) c = !c; return c; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -80 + (i + 0.5) * S, z = -80 + (j + 0.5) * S; let b = 6; for (const h of land) { if (inn(h, x, z)) { b = 0; break; } for (let a = 0; a < h.length; a++) { const [px, pz] = h[a], [qx, qz] = h[(a + 1) % h.length], ex = qx - px, ez = qz - pz, t = Math.max(0, Math.min(1, ((x - px) * ex + (z - pz) * ez) / (ex * ex + ez * ez))); b = Math.min(b, Math.hypot(x - px - ex * t, z - pz - ez * t)); } } d[j * N + i] = (b / 6) * 255; }
    const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; R0.tShore.value = t; R0.uCalm.value = calm ? 0.35 : 1;
    const mat = new THREE.ShaderMaterial({ name: 'lagoon', uniforms: { ...U, ...R0, uMat: { value: this.m } }, vertexShader: 'uniform mat4 uMat; varying vec3 vWP; varying vec4 vM; void main() { vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; vM = uMat * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `varying vec4 vM; uniform sampler2D tMir, tShore; uniform vec4 uSh; uniform float uMir, uCalm; uniform vec4 uLP[12]; uniform vec3 uLC[12]; ${HEAD} ${SKY} ${SHADE}
float swell(vec2 p) { float t = uT; return ns(p * .8 + t * vec2(.22, .13)) * .55 + ns(p * vec2(2.3, 1.9) - t * vec2(.21, .33)) * .28 + ns(p * vec2(5.1, 5.7) + t * vec2(-.5, .42)) * .12; }
vec2 drop(vec2 p) { vec2 g = floor(p), f = fract(p) - .5; float h = h12(g), t = fract(uT * .55 + h), r = length(f - (vec2(h, fract(h * 17.)) - .5) * .4); float w = sin((r - t * .42) * 60.) * exp(-abs(r - t * .42) * 34.) * (1. - t); return f / max(r, .02) * w; }
void main() { vec2 p = vWP.xz; vec3 toC = cameraPosition - vWP; float dist = length(toC); vec3 v = toC / dist; float far = exp(-dist * .035);
  float e = .09, h0 = swell(p); vec2 g = vec2(swell(p + vec2(e, 0.)) - h0, swell(p + vec2(0., e)) - h0) / e; g = g * .12 + (drop(p * 1.1) + drop(p * 1.7 + 3.3)) * .05 * uCalm * far; vec3 n = normalize(vec3(-g.x, 1., -g.y));
  float sd = texture2D(tShore, clamp((p - uSh.xy) * uSh.zw, 0., 1.)).r * 6.;
  // what's under it: pale stones by the walls, going green
  float dep = smoothstep(.0, 3.4, sd); vec2 st = p + g * .8; float peb = ns(st * 2.6) * .6 + ns(st * 6.) * .4; vec3 bed = ${v3(C.stone)} * vec3(.42, .72, .62) * (.55 + .6 * smoothstep(.35, .75, peb)); vec3 body = mix(bed, ${v3(C.shallow)}, smoothstep(0., .5, dep) * .75 + .2); body = mix(body, ${v3(C.deep)}, dep * .72);
  float ca = pow(1. - abs(ns(st * 1.7 + uT * .3) - ns(st * 2.1 - uT * .23)), 10.); body += ${v3(C.shallow)} * ca * .4 * (1. - dep * .5);
  vec3 col = shade(body, vec3(0., 1., 0.), v, 0., 1.) * 1.12;
  float ndv = max(dot(n, v), 0.), F = .20 + .76 * pow(1. - ndv, 2.2); vec3 rf;
  if (uMir > .5) { vec2 m = vM.xy / vM.w; vec2 o = vec2(g.x * .55, g.y * .2 + abs(g.x) * .2) * (.30 + .5 / (1. + dist * .12)); float ln = .012 + .05 / (1. + dist * .14); rf = vec3(0.); float ws = 0.; for (int i = 0; i < 6; i++) { float k = (float(i) - 1.5) / 4.; float w = 1. - abs(k) * .5; rf += texture2D(tMir, clamp(m + o * (1. + k * .5) + vec2(0., -k * ln * (.4 + 6. * abs(g.x + g.y))), .001, .999)).rgb * w; ws += w; } rf /= ws; }
  else { vec3 R = reflect(-v, n); rf = skyAt(vec3(R.x, abs(R.y) + .02, R.z)) * .8; vec2 rh = normalize(R.xz + 1e-4); float re = abs(R.y) / max(length(R.xz), .001); for (int i = 0; i < 12; i++) { if (uLP[i].w <= 0.) continue; vec3 L = uLP[i].xyz - vWP; float hd = length(L.xz); vec2 lh = L.xz / max(hd, .01); float cc = dot(rh, lh); if (cc < 0.) continue; float s = rh.x * lh.y - rh.y * lh.x, q = re - L.y / max(hd, .3); rf += uLC[i] * exp(-s * s * 260. - q * q * 7.) * .8; } }
  col = mix(col, rf * vec3(.90, 1.02, 1.), F);
  // the edge laps: a soft pale line that comes and goes
  float lap = sd + (ns(p * 1.7 + uT * .25) - .5) * .28; float fo = smoothstep(.17, .09, lap) * smoothstep(-.12, .04, lap) * (.35 + .65 * ns(p * 5. - uT * .3)); col += ${v3(C.foam, 0.30)} * fo;
  float bm = beamAt(vWP + vec3(0., 3., 0.)); col += ${v3(C.beam, 0.30)} * bm * (.4 + 6. * max(g.x + g.y, 0.));
  ${MIST}
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), mat); this.mesh.position.y = WATER; this.mesh.name = 'lagoon'; scene.add(this.mesh);
  }
  /** draw the city upside down, for the water to hold */
  reflect(R: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, quality: string, hide: THREE.Object3D[]) {
    if (quality === 'low' || !this.on) { R0.uMir.value = 0; return; } const z = R.getDrawingBufferSize(new THREE.Vector2()), k = quality === 'high' ? 0.7 : 0.5, w = Math.max(2, Math.floor(z.x * k)), h = Math.max(2, Math.floor(z.y * k));
    if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); R0.tMir.value = this.rt.texture; } else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    const c = this.cam, d = new THREE.Vector3(); cam.updateMatrixWorld(); cam.getWorldDirection(d); const p = cam.position; const L = this.mesh.position.y; c.position.set(p.x, 2 * L - p.y, p.z); c.up.set(0, -1, 0); // turned over
    { const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); c.up.set(up.x, -up.y, up.z); } c.lookAt(p.x + d.x, 2 * L - (p.y + d.y), p.z + d.z); c.far = cam.far; c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld();
    this.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // cut away what's under the surface
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -L + 0.02).applyMatrix4(c.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    R0.uMir.value = 0; const was = hide.map((o) => o.visible), tm = R.toneMapping; this.mesh.visible = false; hide.forEach((o) => (o.visible = false)); R.toneMapping = THREE.NoToneMapping; const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.rt); R.clear(); crumbs.wet = true; R.render(scene, c); crumbs.wet = false; R.setRenderTarget(null); R.shadowMap.autoUpdate = au; R.toneMapping = tm; this.mesh.visible = true; hide.forEach((o, i) => (o.visible = was[i])); R0.uMir.value = 1;
  }
  dispose() { this.rt?.dispose(); R0.tMir.value = null; R0.uMir.value = 0; }
}
/** the sky, all round */
export function dome(scene: THREE.Scene) { const m = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({ name: 'dome', side: THREE.BackSide, depthWrite: false, uniforms: { ...U, uClear: R0.uClear }, vertexShader: 'varying vec3 vWP; varying vec3 vD; void main() { vD = position; vWP = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position.z = gl_Position.w * .99999; }', fragmentShader: `varying vec3 vD; ${HEAD} ${SKY} void main() { gl_FragColor = vec4(skyAt(normalize(vD)), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -10; m.name = 'dome'; scene.add(m); return m; }

/** give a loose shape its paint, so that it can be drawn with everything else */
export function dab(g0: THREE.BufferGeometry, q: Paint, m?: THREE.Matrix4, bone = -1): THREE.BufferGeometry {
  const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); const n = g.getAttribute('position').count, c = new THREE.Color(q.c), col = new Float32Array(n * 3), s = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { col.set([c.r / 2, c.g / 2, c.b / 2], i * 3); s.set([0, (q.m ?? 0) * 255, (q.r ?? 0) * 127.5, q.glow ?? 0], i * 4); }
  const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined, p = g.getAttribute('position'), u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = uv ? uv.getX(i) : p.getX(i) / 2; u[i * 2 + 1] = uv ? uv.getY(i) : p.getY(i) / 2; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', p); o.setAttribute('normal', g.getAttribute('normal')); o.setAttribute('uv', new THREE.BufferAttribute(u, 2)); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setAttribute('aS', new THREE.BufferAttribute(s, 4, true));
  if (bone >= 0) { const a = new Uint16Array(n * 4), w = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = bone; w[i * 4] = 1; } o.setAttribute('skinIndex', new THREE.BufferAttribute(a, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); } return o;
}
/** what J leaves on the Diver himself: splashes on his front, until the rain has had them */
export function spatter(m: THREE.Material) {
  const q = m as THREE.MeshStandardMaterial; if (!q.isMeshStandardMaterial || q.transparent || q.userData.gore) return; q.userData.gore = true; const was = q.onBeforeCompile.bind(q), key = q.customProgramCacheKey.bind(q);
  q.onBeforeCompile = (sh, r) => { was(sh, r); Object.assign(sh.uniforms, splash); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRaw = position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRaw; uniform float uGore; uniform vec3 uGoreC; float gh(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); } float gn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(gh(i), gh(i + e.yxx), f.x), mix(gh(i + e.xyx), gh(i + e.yyx), f.x), f.y), mix(mix(gh(i + e.xxy), gh(i + e.yxy), f.x), mix(gh(i + e.xyy), gh(i + e.yyy), f.x), f.y), f.z); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (uGore > .01) { float gk = smoothstep(.0, .05, gn(vRaw * 9.) * .62 + gn(vRaw * 27.) * .38 - 1. + uGore * .60) * smoothstep(-.32, .06, vRaw.z + .06); diffuseColor.rgb = mix(diffuseColor.rgb, uGoreC * .34, gk * .94); roughnessFactor = mix(roughnessFactor, .25, gk); }'); };
  q.customProgramCacheKey = () => 'gore|' + key(); q.needsUpdate = true;
}

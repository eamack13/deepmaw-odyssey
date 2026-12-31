// What the new city is made of. One material draws every stone, brick, plank and slate in it: the pictures sit in a stack, and each
// corner of each block says which picture it wants. The same light (glow.ts) falls on people and props through `lit()`.
import * as THREE from 'three';
import { melts } from '../own/fade';
import { GROUND } from '../places';
import { Glow } from './glow';

const C = import.meta.glob('../../../assets/hub/stone/*_c.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const N = import.meta.glob('../../../assets/hub/stone/*_n.jpg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const PC = import.meta.glob('../../../assets/hub/props/*_c.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const PN = import.meta.glob('../../../assets/hub/props/*_n.jpg', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export const LAYERS = ['sett', 'cobble', 'flag', 'block', 'ashlar', 'rubble', 'brick', 'whitebrick', 'plaster', 'slate', 'shingle', 'clay', 'plank', 'beam', 'paint', 'concrete', 'metal', 'render', 'plain'] as const;
export type Stuff = (typeof LAYERS)[number];
/** metres across one picture */
export const SPAN: Record<Stuff, number> = { sett: 2.1, cobble: 2, flag: 2.6, block: 2.4, ashlar: 1.9, rubble: 2.2, brick: 1.9, whitebrick: 1.9, plaster: 2.6, slate: 2.2, shingle: 2.4, clay: 2.2, plank: 1.8, beam: 1.5, paint: 1.7, concrete: 3.4, metal: 1.4, render: 2.4, plain: 2 };
/** the average colour each picture was packed to, so a tint means the colour you get */
const MEAN: Record<Stuff, [number, number, number]> = { sett: [118, 114, 108], cobble: [108, 104, 98], flag: [104, 98, 92], block: [112, 108, 102], ashlar: [168, 162, 150], rubble: [118, 112, 104], brick: [122, 74, 58], whitebrick: [150, 146, 140], plaster: [160, 157, 150], slate: [92, 98, 106], shingle: [112, 104, 94], clay: [132, 84, 64], plank: [112, 92, 76], beam: [92, 78, 66], paint: [150, 148, 146], concrete: [140, 142, 138], metal: [140, 134, 128], render: [170, 168, 164], plain: [255, 255, 255] };
export const mean = Object.fromEntries(LAYERS.map((k) => [k, new THREE.Color().setRGB(MEAN[k][0] / 255, MEAN[k][1] / 255, MEAN[k][2] / 255, THREE.SRGBColorSpace)])) as Record<Stuff, THREE.Color>;

function pick(url: string, size: number): Promise<Uint8ClampedArray> { return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0, size, size); ok(g.getImageData(0, 0, size, size).data); }; i.onerror = () => no(new Error('a picture is missing')); i.src = url; }); }
/** a stack of pictures; a plain grey one until they've all arrived */
function stack(u: { value: THREE.DataArrayTexture }, urls: string[], size: number, srgb: boolean, grey: number[]): Promise<void> {
  const make = (d: Uint8Array, s: number, n: number) => { const t = new THREE.DataArrayTexture(d as never, s, s, n); t.format = THREE.RGBAFormat; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 6; t.needsUpdate = true; return t; };
  const n = urls.length + 1; u.value = make(new Uint8Array(4 * n).map((_, i) => grey[i % 4]), 1, n);
  return Promise.all(urls.map((q) => pick(q, size))).then((L) => { const d = new Uint8Array(size * size * 4 * n); L.forEach((q, i) => d.set(q, i * size * size * 4)); for (let i = urls.length * size * size * 4; i < d.length; i += 4) d.set(srgb ? [255, 255, 255, 255] : [128, 128, 200, 255], i); const old = u.value; u.value = make(d, size, n); old.dispose(); });
}

const S = 12;
export const U = {
  tC: { value: null as unknown as THREE.DataArrayTexture }, tN: { value: null as unknown as THREE.DataArrayTexture }, tPC: { value: null as unknown as THREE.DataArrayTexture }, tPN: { value: null as unknown as THREE.DataArrayTexture },
  tL: { value: null as THREE.Texture | null }, tD: { value: null as THREE.Texture | null }, uVol: { value: Glow.vol }, uT: { value: 0 }, uBeam: { value: new THREE.Vector4(1, 0, 0, 0) }, uWet: { value: 1 }, uFlash: { value: 0 }, uLP: { value: Array.from({ length: S }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: S }, () => new THREE.Vector3()) }, uLit: { value: 0 }, uTide: { value: 0 },
};
/** the plain colour of a place on a thing's picture, softened so that no photograph is left in it */
let soft: Promise<(layer: number, u: number, v: number) => [number, number, number]> | null = null;
export const hues = () => soft ??= Promise.all(Object.keys(PC).sort().map((k) => pick(PC[k], 24))).then((L) => { const lin = Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r), mids: number[][] = []; return (l: number, u: number, v: number) => { const d = L[Math.min(L.length - 1, l)], x = Math.min(23, Math.max(0, Math.floor((u - Math.floor(u)) * 24))), y = Math.min(23, Math.max(0, Math.floor((v - Math.floor(v)) * 24))), o = (y * 24 + x) * 4; const m = (mids[l] ??= [0, 1, 2].map((k) => { let s = 0; for (let i = k; i < d.length; i += 4) s += lin[d[i]]; return (s * 4) / d.length; })); return [0, 1, 2].map((k) => lin[d[o + k]] * 0.55 + m[k] * 0.45) as [number, number, number]; }; });
let loading: Promise<unknown> | null = null;
export function pictures(quality: string) { const s = quality === 'low' ? 512 : 1024, by = (o: Record<string, string>, k: string, e: string) => Object.entries(o).find(([p]) => p.endsWith('/' + k + e))![1], L = LAYERS.slice(0, -1); return loading ??= Promise.all([stack(U.tC, L.map((k) => by(C, k, '_c.webp')), s, true, [120, 116, 110, 255]), stack(U.tN, L.map((k) => by(N, k, '_n.jpg')), 512, false, [128, 128, 200, 255]), stack(U.tPC, Object.keys(PC).sort().map((k) => PC[k]), s * 2, true, [110, 90, 70, 255]), stack(U.tPN, Object.keys(PN).sort().map((k) => PN[k]), 1024, false, [128, 128, 200, 255])]); }

export const HEAD = /* glsl */ `
uniform sampler2D tL, tD; uniform vec4 uVol, uBeam; uniform float uT, uWet, uFlash; varying vec3 vWP;
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
vec4 vt(sampler2D t, vec2 q, float l) { return texture2D(t, (vec2(mod(l, 2.), floor(l * .5)) + clamp(q, .003, .997)) * .5); }
/** the lamplight at a place: its colour, which way it comes from, and whether rain falls there */
void lampAt(vec3 p, out vec3 e, out vec3 d, out float sky) { float y = p.y - ${GROUND.toFixed(2)}, l = y < 3. ? max(y - .3, 0.) / 2.7 : y < 7.5 ? 1. + (y - 3.) / 4.5 : min(3., 2. + (y - 7.5) / 6.5), a = min(2., floor(l)), k = l - a; vec2 q = (p.xz - uVol.xy) * uVol.zw; e = mix(vt(tL, q, a).rgb, vt(tL, q, a + 1.).rgb, k); vec4 f = mix(vt(tD, q, a), vt(tD, q, a + 1.), k); d = f.xyz * 2. - 1.; sky = f.w; float edge = smoothstep(0., .02, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))); e *= edge; sky = mix(1., sky, edge); if (y > 14.) e *= exp(-(y - 14.) * .22); }
/** the lighthouse going round: a blade of white gold, and what it does to whatever it crosses */
float beamAt(vec3 p) { vec2 r = p.xz; float d = length(r); r /= max(d, .01); float a = abs(dot(r, uBeam.xy)), s = 1. - a * a; return exp(-s * 900. / (1. + d * .02)) * uBeam.z * smoothstep(5., 12., d) * (.35 + .65 * smoothstep(1., 9., p.y)); }
`;
/** light the thing by the city's lamps. `body` is a person or a prop: no puddles on it */
export const LIGHT = (paving: boolean) => /* glsl */ `
{ vec3 E, Dv; float op; vec3 wn = inverseTransformDirection(normal, viewMatrix), wv = normalize(cameraPosition - vWP); lampAt(vWP + wn * .28, E, Dv, op); float wrap = .3 + .85 * max(dot(wn, Dv) * .85 + .12, 0.);
  { float nk = mix(.42, 1., op); reflectedLight.indirectDiffuse *= nk; reflectedLight.indirectSpecular *= mix(.5, 1., op); reflectedLight.directDiffuse *= op; reflectedLight.directSpecular *= op; } reflectedLight.indirectDiffuse += material.diffuseColor * E * wrap; vec3 H = normalize(normalize(Dv + vec3(0., .001, 0.)) + wv); float sh = 2. / max(material.roughness * material.roughness, .012), sp = pow(max(dot(wn, H), 0.), sh) * (sh + 8.) * .02; reflectedLight.indirectSpecular += material.specularColor * E * (min(sp, 14.) * length(Dv) + .22 * (.4 + .6 * max(dot(reflect(-wv, wn), Dv), 0.)));
  float bm = beamAt(vWP); if (bm > .003) { vec3 L = normalize(vec3(0., ${(GROUND + 44).toFixed(1)}, 0.) - vWP); reflectedLight.indirectDiffuse += material.diffuseColor * vec3(1., .86, .6) * bm * 1.5 * (.15 + max(dot(wn, L), 0.)) * (.3 + .7 * op); reflectedLight.indirectSpecular += material.specularColor * vec3(1., .86, .6) * bm * 5. * pow(max(dot(wn, normalize(L + wv)), 0.), 30.); }
  reflectedLight.indirectDiffuse += material.diffuseColor * vec3(.5, .55, .8) * uFlash * .35 * op;
${paving ? /* glsl */ `
  reflectedLight.directSpecular *= mix(1., .12, pud); reflectedLight.indirectSpecular *= mix(1., .07, pud);
  if (wetK > .02) { // every lamp lies down across the wet stone, in a long smear that comes with you
    vec3 rn = normalize(mix(vec3(0., 1., 0.), wn, mix(.34, .03, pud))), R = reflect(-wv, rn); R.y = max(R.y, .01); float F = min(.035 + .965 * pow(1. - max(dot(rn, wv), 0.), 5.), .42); vec3 add = vec3(0.); vec2 rh = normalize(R.xz + 1e-4); float re = R.y / max(length(R.xz), .001);
    float tight = mix(90., 700., pud), tall = mix(2.4, 26., pud);
    for (int i = 0; i < ${S}; i++) { vec3 L = uLP[i].xyz - vWP; float hd = length(L.xz); if (uLP[i].w <= 0. || hd > 34.) continue; vec2 lh = L.xz / max(hd, .01); float c = dot(rh, lh); if (c < 0.) continue; float s = rh.x * lh.y - rh.y * lh.x, e = re - L.y / max(hd, .3); add += uLC[i] * exp(-s * s * tight * (.35 + hd * .09) - e * e * tall) / (1. + hd * hd * .012); }
    add *= mix(.25 + 1.5 * smoothstep(.12, .42, dot(tx.rgb, vec3(.33))) * smoothstep(.2, .75, ns(vWP.xz * 5.5) * .5 + ns(vWP.xz * 1.7 + 4.) * .6), .18 + .62 * smoothstep(.18, .8, ns(vec2(length(cameraPosition.xz - vWP.xz) * 6.5 - uT * .3, dot(vWP.xz, vec2(.7, -.7)) * 1.6))), pud); // broken by the stones, and by the rain where there's a puddle to lie in
    // the tower stands in the puddles too
    vec2 o = vWP.xz; float b = dot(o, rh), cc = dot(o, o) - 20., q = b * b - cc; float tw = 0.; if (q > 0. && b < 0.) { float tt = -b - sqrt(q), hh = tt * re; tw = smoothstep(47., 44., hh) * smoothstep(0., 7., q); add += (vec3(.055, .06, .075) * tw + vec3(2.2, 1.75, 1.05) * smoothstep(41., 42.5, hh) * tw * uBeam.w) * mix(.15, 1., pud); }
    vec3 sk = mix(vec3(.012, .019, .030), vec3(.012, .02, .05), smoothstep(.03, .3, R.y)) + vec3(.4, .45, .7) * uFlash; add += sk * mix(.3, .7, pud) * (1. - tw) * op; add += E * .1 * pud; add /= 1. + .3 * max(add.r, add.g);
    reflectedLight.indirectSpecular += add * (F * 1.25 + .035) * wetK * mix(.55, 1.3, pud) * 1.6; }` : ''}
}`;
/** the city's mist takes the colour of the place it hangs in */
export const MIST = /* glsl */ `
{ float fd = length(vWP - cameraPosition), ff = 1. - exp(-fd * fd * fogDensity * fogDensity); vec3 fc = fogColor; vec2 m = mix(vWP.xz, cameraPosition.xz, .25);
  fc += vec3(.055, .030, .008) * exp(-dot(m - vec2(40., 6.), m - vec2(40., 6.)) / 380.) + vec3(.012, .030, .018) * exp(-dot(m - vec2(39., -32.), m - vec2(39., -32.)) / 500.) + vec3(.040, .018, .005) * exp(-dot(m - vec2(-34., -6.), m - vec2(-34., -6.)) / 420.) + vec3(.003, .026, .024) * exp(-dot(m - vec2(-34., 34.), m - vec2(-34., 34.)) / 420.) + vec3(.026, .015, .006) * exp(-dot(m - vec2(-12., 18.), m - vec2(-12., 18.)) / 160.);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, ff); gl_FragColor.rgb += vec3(1., .86, .6) * beamAt(vWP) * .012; }`;
export type Sh = THREE.WebGLProgramParametersWithUniforms;
export const worldPos = (sh: Sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWP = (modelMatrix * wq).xyz; }'); };

/** people carry a little light of their own accord: an edge of sky, and more of the lamps than stone gets */
const FILL = `{ vec3 E, Dv; float op; vec3 wn = inverseTransformDirection(normal, viewMatrix), wv = normalize(cameraPosition - vWP); lampAt(vWP + wn * .4, E, Dv, op); float rim = pow(1. - max(dot(wn, wv), 0.), 2.5); reflectedLight.indirectDiffuse += material.diffuseColor * (E * .55 + vec3(.10, .12, .17)) + (E * .10 + vec3(.022, .03, .052) * op) * rim * (.4 + .6 * max(wn.y + .4, 0.)); }`;
/** a person's or an animal's own material, lit by the same lamps */
export function lit(m: THREE.Material) {
  const q = m as THREE.MeshStandardMaterial; if (!q.isMeshStandardMaterial || q.userData.vey) return; q.userData.vey = true; const was = q.onBeforeCompile.bind(q), key = q.customProgramCacheKey.bind(q);
  q.onBeforeCompile = (sh, r) => { was(sh, r); if (sh.fragmentShader.includes('vWP;')) return; Object.assign(sh.uniforms, { tL: U.tL, tD: U.tD, uVol: U.uVol, uBeam: U.uBeam, uT: U.uT, uWet: U.uWet, uFlash: U.uFlash }); worldPos(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LIGHT(false) + FILL); };
  q.customProgramCacheKey = () => 'vey|' + key(); q.needsUpdate = true;
}

/** the stone of the city (or, from the other stack, its props) */
function cityMat(props: boolean) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1, side: props ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, props ? { tC: U.tPC, tN: U.tPN } : {}); worldPos(sh);
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vWP;', 'varying vec3 vWP; attribute vec4 aS; varying vec4 vS; varying vec2 vT; varying vec3 vGN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = vec4(floor(aS.x * 255. + .5), aS.y, aS.z * 2., aS.w * 255.); vT = uv; vGN = normal;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= 2.;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tC, tN; varying vec4 vS; varying vec2 vT; varying vec3 vGN; uniform vec4 uLP[${S}]; uniform vec3 uLC[${S}];\n${HEAD}
vec2 ring(vec2 p, float s) { vec2 i = floor(p), f = fract(p) - .5; float r = h12(i + s), t = fract(uT * (.7 + r * .5) + r * 7.); vec2 o = f - (vec2(h12(i + 3.1 + s), h12(i + 7.7 + s)) - .5) * .6; float d = length(o), w = exp(-pow((d - t * .42) * 30., 2.)) * (1. - t); return o / max(d, .01) * w * sin((d - t * .42) * 60.); }`)
      .replace('#include <map_fragment>', `vec4 tx = texture(tC, vec3(vT, vS.x)); diffuseColor.rgb *= tx.rgb;${props ? ' if (tx.a < .45) discard;' : ''}
vec3 gE, gD; float open; lampAt(vWP + vGN * .28, gE, gD, open); float up = smoothstep(.55, .9, vGN.y), pav = step(249.5, vS.w) * step(vS.w, 250.5), pud = 0., wetK = 0.; vec2 rip = vec2(0.);
${props ? 'diffuseColor.rgb *= mix(1., .72, open * up * uWet); wetK = 0.;' : `
{ float n1 = ns(vWP.xz * .23 + vWP.y * .11), n2 = ns(vWP.xz * 1.1 + vWP.y * .7 + 9.); diffuseColor.rgb *= .78 + .34 * n1 + .14 * n2;
  if (up < .5) { float run = ns(vec2(dot(vWP.xz, vec2(1.7, 1.31)) * 2.1, vWP.y * .22)), foot = exp(-max(vWP.y - ${GROUND.toFixed(2)}, 0.) * .9); diffuseColor.rgb *= mix(1., .62 + .55 * run, .6) * (1. - .34 * foot * (.5 + n2)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .86, .58), smoothstep(.55, .95, run * .6 + foot * .7) * .45); }
  else diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.68, .86, .55), smoothstep(.6, .85, n1) * .4);
  wetK = up * open * uWet; if (pav > .5) { float lum = dot(tx.rgb, vec3(.33)); float dip = ns(vWP.xz * .31 + 3.) * .62 + ns(vWP.xz * .83 + 11.) * .28 + (.2 - lum) * .9; pud = smoothstep(.575, .66, dip) * open * uWet; rip = (ring(vWP.xz * 2.3, 0.) + ring(vWP.xz * 3.7 + 5., 2.)) * wetK; }
  diffuseColor.rgb *= mix(1., mix(.62, .34, pud), wetK); diffuseColor.rgb *= mix(1., .82, (1. - up) * open * uWet); }`}`)
      .replace('#include <roughnessmap_fragment>', `vec3 nr = texture(tN, vec3(vT, vS.x)).rgb; float roughnessFactor = clamp(nr.b * vS.z, .06, 1.); roughnessFactor = mix(roughnessFactor, mix(.3 + .3 * nr.b, .05, pud), max(wetK, pud) * .85);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vS.y;')
      .replace('#include <normal_fragment_maps>', `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vT), s1 = dFdy(vT); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float dt = max(dot(T, T), dot(B, B)), sc = dt == 0. ? 0. : inversesqrt(dt); vec2 nx = (nr.rg * 2. - 1.) * mix(1.15, .1, pud); normal = normalize(T * sc * nx.x + B * sc * nx.y * -1. + normal * sqrt(max(1. - dot(nx, nx), .05))); if (wetK > .02 && dot(rip, rip) > 1e-5) normal = normalize(normal + (viewMatrix * vec4(rip.x, 0., rip.y, 0.)).xyz * .5); }`)
      .replace('#include <emissivemap_fragment>', `if (vS.w > .5 && vS.w < 249.) totalEmissiveRadiance += diffuseColor.rgb * vS.w * .05;`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LIGHT(!props)).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n').replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', MIST + '\n#include <tonemapping_fragment>');
  };
  m.customProgramCacheKey = () => 'veycity' + props; m.userData.vey = true; return m;
}
let city: THREE.MeshStandardMaterial | null = null, prop: THREE.MeshStandardMaterial | null = null;
export const stone = () => city ??= cityMat(false); export const propMat = () => prop ??= cityMat(true); let thin: THREE.Material | null = null; /** for posts: it melts when it stands between you and the Diver */ export const post = () => thin ??= melts(cityMat(false) as THREE.MeshStandardMaterial);

/** lit rooms behind glass: a painted box for each window, seen from where you stand */
let panes: THREE.ShaderMaterial | null = null;
export const glass = () => panes ??= new THREE.ShaderMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { ...U, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 } }, vertexShader: /* glsl */ `attribute vec4 aR; attribute vec4 aK; attribute vec3 aC; varying vec2 vU; varying vec4 vR, vK; varying vec3 vWP, vN, vC; void main() { vU = uv; vR = aR; vK = aK; vC = aC; vN = normal; vWP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWP, 1.); }`,
  fragmentShader: /* glsl */ `varying vec2 vU; varying vec4 vR, vK; varying vec3 vN, vC; uniform vec3 fogColor; uniform float fogDensity, uLit; ${HEAD}
void main() { vec3 V = normalize(vWP - cameraPosition), n = normalize(vN), t = normalize(cross(vec3(0., 1., 0.), n)); vec3 r = vec3(dot(V, t), V.y, max(-dot(V, n), .03)); vec2 sz = vR.xy; float seed = vR.z, dep = vK.x; vec3 p = vec3(vU * sz, 0.);
  // drops running down the glass, and the bars
  float gy = vU.y * sz.y * 7., gx = vU.x * sz.x * 16.; float dr = ns(vec2(floor(gx) * 3.3 + seed, gy * .5 + uT * (.25 + h12(vec2(floor(gx), seed)) * .8))); p.xy += (dr - .5) * .06;
  vec3 iv = 1. / r; vec3 far = max(-p * iv, (vec3(sz, dep) - p) * iv); float k = min(min(far.x, far.y), far.z); vec3 h = p + r * k; vec3 col = vC; float lz = h.z / dep;
  vec3 c; if (k == far.z) { vec2 q = h.xy; c = col * .8; float sh = step(.5, fract(seed * 7.3)); vec2 g = vec2(q.x * 5.5, q.y * 3.); float bk = h12(floor(g * vec2(2.4, 1.)) + seed); if (sh > .5 && q.y > sz.y * .28) c *= fract(g.y) < .16 ? vec3(.35) : (.35 + .75 * bk) * mix(vec3(1.), vec3(h12(vec2(floor(g.x * 2.4), seed)), .7, .5), .4); else { float pic = step(abs(q.x - sz.x * (.3 + .4 * fract(seed * 3.1))), .22) * step(abs(q.y - sz.y * .62), .18); c = mix(c, col * .35, pic); }
    // somebody at home
    float who = step(.62, fract(seed * 13.7)); vec2 m = q - vec2(sz.x * (.5 + .28 * sin(uT * .13 + seed * 40.)), 0.); float bd = min(length((m - vec2(0., sz.y * .62)) * vec2(1., .95)) - .13, max(abs(m.x) - .24 + (m.y - sz.y * .5) * .18, m.y - sz.y * .52)); c *= mix(1., .16, who * smoothstep(.05, -.03, bd)); }
  else if (k == far.y) c = r.y > 0. ? col * .55 : col * vec3(.42, .3, .22) * (.7 + .3 * step(.5, fract(h.z * 3.))); else c = col * .62 * (.75 + .25 * step(.5, fract(h.z * 1.7 + h.y * 0.)));
  float lampy = exp(-length(vec3(h.x - sz.x * .5, h.y - sz.y * 1.05, (h.z - dep * .55))) * .75); c *= .35 + 1.9 * lampy; c += col * .35 * exp(-length((p + r * dep * .5).xy - vec2(sz.x * .5, sz.y * .95)) * 5.);
  float cur = smoothstep(.02, .0, abs(vU.x - .5) - (.5 - vK.z * (.75 + .25 * sin(vU.y * 9. + seed * 30.)))) ; c = mix(col * vec3(.5, .24, .18) * (.6 + .4 * sin(vU.x * sz.x * 60.)), c, vK.z > .01 ? cur : 1.);
  float on = step(vK.y, uLit + .5) * (vK.w > 0. ? 1. : .0); float fl = .93 + .07 * sin(uT * 9. + seed * 70.) * sin(uT * 3.7 + seed * 20.); vec3 E, Dv; float op; lampAt(vWP + n * .3, E, Dv, op);
  vec3 off = vec3(.012, .017, .028) + c * .012; c = mix(off, c * vK.w * fl, on);
  float F = .05 + .95 * pow(1. - max(-dot(V, n), 0.), 5.); vec3 R = reflect(V, n); c = mix(c, mix(vec3(.05, .065, .1), vec3(.02, .03, .06), clamp(R.y * 2., 0., 1.)) + E * .16 + vec3(.5, .55, .8) * uFlash, F * .8); c += (dr > .78 ? .05 : 0.) * (E + .1); c += E * .02; c += vec3(1., .86, .6) * beamAt(vWP) * .5;
  vec2 b = abs(fract(vU * vec2(max(1., floor(sz.x / .42)), max(1., floor(sz.y / .5))) + .5) - .5) / (vec2(max(1., floor(sz.x / .42)), max(1., floor(sz.y / .5))) / sz); if (min(b.x, b.y) < .018) c = vec3(.02, .018, .017) + E * .05;
  gl_FragColor = vec4(c, 1.); ${MIST}
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });

/** the blur of light round a lamp in the rain: one point each, hidden when the lamp is */
let haloM: THREE.ShaderMaterial | null = null;
export const halo = () => haloM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uH: { value: 800 } }, vertexShader: 'attribute vec4 aC; varying vec4 vC; uniform float uH, uT; void main() { vec4 m = viewMatrix * modelMatrix * vec4(position, 1.); float d = -m.z; vC = vec4(aC.rgb * (.9 + .1 * sin(uT * 7. + position.x * 9.) * sin(uT * 4.3 + position.z * 7.)), smoothstep(.4, 1.6, d) * exp(-d * .014)); m.xyz *= 1. - min(.12 / max(d, .2), .4); gl_Position = projectionMatrix * m; gl_PointSize = min(max(aC.a * uH * projectionMatrix[1][1] / max(d, .3), 5.), 420.); }', fragmentShader: `varying vec4 vC; void main() { vec2 q = gl_PointCoord - .5; float r = length(q) * 2.; if (r > 1.) discard; float f = pow(1. - r, 2.2) * .34 + pow(1. - r, 9.) * .5; gl_FragColor = vec4(vC.rgb * f * vC.a, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });

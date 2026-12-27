// Skyward's flight in 3D (overhaul §4: "a beautiful 2.5D or 3D presentation"): sky, sun, a sea that runs to the
// horizon, clouds at every depth, the cliff and ramp, the Lighthouse far behind you, and the craft as a model.
// The gameplay plane is z = 0 and the camera is set so that plane maps exactly onto the 2D layer's
// sx(x) = (x − camX)·ppm, sy(y) = waterY − y·ppm. Rings, pickups, pops and the HUD stay on the 2D canvas on top.
import * as THREE from 'three';
import { getGL, showGL, sizeGL } from '../../engine/gl';
import type { ZoneDef } from '../../systems/skyward';
import { mulberry32 } from '../../engine/rng';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeProp, makeRig, tealTint, type Rig } from './skyModels';
import { instanceKit } from '../../engine/kit';
import { LOOKS, PersonModel } from '../nexus/personModel';
import grassC from '../../assets/textures/sky/grass_color.jpg?url';

const FOV = 38;
const col = (c: string) => new THREE.Color(c);

/** a cumulus: hundreds of small puffs heaped into towers, each lit from above and shaded below, on a flat base */
export function cloudTexture(seed: number) {
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!, R = mulberry32(seed), base = 206;
  const heaps = Array.from({ length: 4 + Math.floor(R() * 3) }, () => ({ x: 120 + R() * 272, h: 50 + R() * 110, w: 60 + R() * 60 }));
  const roof = (x: number) => heaps.reduce((m, q) => Math.max(m, q.h * Math.exp(-(((x - q.x) / q.w) ** 2))), 0);
  const puffs: { x: number; y: number; r: number; v: number }[] = [];
  for (let i = 0; i < 520; i++) { const x = 40 + R() * 432, top = roof(x) * Math.min(1, (x - 30) / 70, (482 - x) / 70); if (top < 8) continue; const v = Math.pow(R(), 0.7); puffs.push({ x, y: base - 8 - v * top, r: (9 + R() * 17) * (1.1 - v * 0.35), v }); }
  puffs.sort((a, b) => a.v - b.v);
  for (const p of puffs) {
    // cool violet in the folds underneath, warm white on the crowns
    const L = 0.55 + 0.45 * p.v + (R() - 0.5) * 0.1, c = (k: number) => { const u = Math.max(0, Math.min(1, L * k)); return `${Math.round(178 + 77 * u)},${Math.round(184 + 68 * u)},${Math.round(214 + 32 * u)}`; };
    const q = g.createRadialGradient(p.x + p.r * 0.25, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
    q.addColorStop(0, `rgba(${c(1.12)},0.9)`); q.addColorStop(0.55, `rgba(${c(0.95)},0.62)`); q.addColorStop(0.85, `rgba(${c(0.8)},0.2)`); q.addColorStop(1, `rgba(${c(0.8)},0)`);
    g.fillStyle = q; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
  }
  // the flat base dissolves
  g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, base - 26, 0, base + 14); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = f; g.fillRect(0, base - 26, W, H);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Tileable water: waves in many directions with sharpened crests, as a normal map (rg) and height (b). Its mipmaps
 *  flatten the ripples with distance, so the sea never shimmers or lines up into stripes. */
let waterTex: THREE.DataTexture | null = null;
function waterNormals(): THREE.DataTexture {
  if (waterTex) return waterTex;
  const N = 256, R = mulberry32(99), h = new Float32Array(N * N), W: number[][] = [];
  for (let i = 0; i < 46; i++) { const k = 2 + Math.pow(R(), 1.6) * 22, a = R() * Math.PI * 2; W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), R() * 6.283, 1 / Math.pow(k, 1.15)]); }
  let lo = 1e9, hi = -1e9;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [kx, ky, ph, a] of W) v += (1 - Math.abs(Math.sin(((kx * x + ky * y) / N) * Math.PI + ph))) * a; h[y * N + x] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const d = new Uint8Array(N * N * 4), at = (x: number, y: number) => (h[((y + N) % N) * N + ((x + N) % N)] - lo) / (hi - lo);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, gx = (at(x + 1, y) - at(x - 1, y)) * 5, gy = (at(x, y + 1) - at(x, y - 1)) * 5; d[i] = 128 + Math.max(-1, Math.min(1, gx)) * 127; d[i + 1] = 128 + Math.max(-1, Math.min(1, gy)) * 127; d[i + 2] = at(x, y) * 255; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return (waterTex = t);
}

/** paper, with faint ruled lines (the First Page) */
function paperTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d')!; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(90,110,170,0.35)'; g.lineWidth = 1; for (let y = 12; y < 128; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  g.strokeStyle = 'rgba(220,90,90,0.35)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(20, 128); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** cloth wings: a dyed panel, contrast stripes along the span, stitching */
function wingTexture(base: number, trim: number, moth: boolean) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d')!, hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
  g.fillStyle = hex(base); g.fillRect(0, 0, 128, 128); g.fillStyle = hex(trim);
  if (moth) { for (let i = 0; i < 5; i++) { g.globalAlpha = 0.5; g.beginPath(); g.arc(64, 0, 24 + i * 24, 0, 7); g.lineWidth = 5; g.strokeStyle = hex(trim); g.stroke(); } g.globalAlpha = 1; } else { g.fillRect(0, 88, 128, 16); g.fillRect(0, 112, 128, 6); }
  g.strokeStyle = 'rgba(60,40,30,0.35)'; g.setLineDash([5, 4]); g.lineWidth = 1.5; for (const y of [32, 64, 84]) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  // uv = shape coordinates: x −0.28..0.24, y 0..0.84
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.9, 1.25); t.offset.set(0.53, 0); return t;
}
export const scarfT = { value: 0 };
const tri = (a: number[], b: number[], c: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); g.computeVertexNormals(); return g; };

/** The craft, nose along +x, about 1 unit long; the pilot sits on top. Five tiers (CRAFTS in systems/skyward). */
export function buildCraft(tier: number, morph: number, dye?: [wing: number, trim: number]): { g: THREE.Group; flame: THREE.Sprite } {
  const g = new THREE.Group(), side = THREE.DoubleSide;
  const paper = new THREE.MeshStandardMaterial({ map: paperTexture(), roughness: 0.85, side, flatShading: true });
  const wood = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.7 });
  const cloth = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side, flatShading: true });
  if (tier === 0) { // a folded paper plane: two wings and a keel
    // two wings with a dihedral, their inner folds, the double keel, and turned-up tips
    for (const q of [1, -1]) {
      g.add(new THREE.Mesh(tri([0.6, 0.02, 0], [-0.45, 0.09, q * 0.4], [-0.45, 0.03, q * 0.03]), paper));
      g.add(new THREE.Mesh(tri([0.6, 0.02, 0], [-0.45, 0.03, q * 0.03], [-0.42, -0.17, 0]), paper));
      g.add(new THREE.Mesh(tri([-0.45, 0.09, q * 0.4], [-0.16, 0.07, q * 0.29], [-0.47, 0.2, q * 0.42]), paper));
    }
  } else {
    const span = [0, 0.9, 1.2, 1.3, 1.5][tier], wc = [0, 0xff8a5a, 0xf2e4c4, 0xe8d8b8, 0x5a4a7a][tier];
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.75, 4, 10), tier === 4 ? cloth(0x3a2e4a) : wood); body.rotation.z = Math.PI / 2; g.add(body);
    // broad swept wings of stitched cloth over ribs, thick enough to read from the side
    const half = span * 0.56, wingShape = new THREE.Shape();
    wingShape.moveTo(0.24, 0); wingShape.quadraticCurveTo(0.2, half * 0.7, -0.04, half); wingShape.lineTo(-0.27, half * 0.97);
    for (let k = 1; k <= 4; k++) { const y0 = half * (0.97 - (k - 1) * 0.2425), y1 = half * (0.97 - k * 0.2425); wingShape.quadraticCurveTo(-0.2, (y0 + y1) / 2, -0.28, y1); } // scalloped trailing edge
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.018, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 10 }); wingGeo.rotateX(Math.PI / 2);
    const wt = wingTexture(dye ? dye[0] : wc, dye ? dye[1] : [0, 0xffe0a0, 0xd8584a, 0x3f8f98, 0xc890ff][tier], tier === 4);
    const wm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.75, side, emissive: tier === 4 ? 0x3a2060 : 0x000000, emissiveIntensity: 0.5 });
    for (const s of [1, -1]) { const w = new THREE.Mesh(wingGeo, wm); w.scale.z = s; w.position.y = 0.07; w.rotation.x = -s * 0.12; g.add(w);
      for (let k = 1; k <= 3; k++) { const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.5, 6), wood); rib.rotation.z = Math.PI / 2; rib.position.set(-0.02, 0.085 + 0.12 * half * 0.27 * k, s * half * 0.27 * k); g.add(rib); }
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, half * 0.62, 6), wood); strut.position.set(0.08, -0.0, s * half * 0.3); strut.rotation.x = s * 1.25; g.add(strut); }
    // tail
    const fin = new THREE.Mesh(tri([-0.3, 0.04, 0], [-0.5, 0.26, 0], [-0.5, 0.02, 0]), cloth(tier === 4 ? 0x2a2040 : 0xd8584a)); g.add(fin);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.34), cloth(wc)); tp.scale.setScalar(1.25); tp.position.set(-0.45, 0.03, 0); g.add(tp);
    if (tier === 1) { // a kite's ribbon tail
      const pts = [0, 1, 2, 3, 4, 5].map((i) => new THREE.Vector3(-0.5 - i * 0.12, Math.sin(i) * 0.04, 0));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 4), cloth(0xffcf4a)));
    }
    if (tier >= 3) { // the rocket slung underneath
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0xc8783a, metalness: 0.8, roughness: 0.35 })); tube.rotation.z = Math.PI / 2; tube.position.set(-0.08, -0.1, 0); g.add(tube);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xd8584a, roughness: 0.5 })); cone.rotation.z = -Math.PI / 2; cone.position.set(0.19, -0.1, 0); g.add(cone);
    }
    if (tier === 4) { // the Moth: eye-spots and feathered antennae
      for (const s of [1, -1]) { const eye = new THREE.Mesh(new THREE.CircleGeometry(0.07, 18), new THREE.MeshBasicMaterial({ color: 0xffd27a, side })); eye.rotation.x = -Math.PI / 2; eye.position.set(-0.04, 0.135, s * span * 0.34); g.add(eye);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.3, 4), wood); ant.position.set(0.5, 0.12, s * 0.05); ant.rotation.set(s * 0.3, 0, -0.9); g.add(ant); }
    }
  }
  // the pilot: the little fish from the Deep, and once the feathers come in, a penguin leaning into the wind
  const pilot = new THREE.Group(), fish = morph < 3; pilot.position.set(fish ? 0.02 : -0.06, tier === 0 ? 0.03 : 0.09, 0); g.add(pilot);
  g.userData.pilot = pilot;
  if (morph >= 0) void (fish ? makeRig('fish', 0.4, 'length', tealTint) : makeRig('penguin', 0.44)).then((q) => {
    q.play(fish ? 'swim' : 'idle', 1.4); g.userData.rig = q;
    q.group.rotation.y = Math.PI / 2; const lean = new THREE.Group(); lean.rotation.z = fish ? 0 : -0.62; lean.add(q.group); pilot.add(lean);
  }).catch((e) => console.warn(String(e)));
  // a scarf, streaming back
  const sg = new THREE.PlaneGeometry(0.42, 0.055, 12, 1); sg.translate(-0.21, 0, 0);
  const sm = new THREE.MeshStandardMaterial({ color: 0xe0483a, roughness: 0.9, side });
  sm.onBeforeCompile = (sh) => { sh.uniforms.uT = scarfT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float k = -position.x; transformed.y += sin(uT * 13.0 - k * 16.0) * k * 0.16 - k * 0.08; transformed.z += cos(uT * 9.0 - k * 12.0) * k * 0.2;'); };
  const scarf = new THREE.Mesh(sg, sm); scarf.visible = morph >= 0; scarf.position.set(fish ? 0.03 : 0.1, fish ? 0.12 : 0.24, 0); pilot.add(scarf);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  flame.position.set(-0.36, tier >= 3 ? -0.1 : 0, 0); flame.scale.set(0.3, 0.16, 1); flame.visible = false; g.add(flame);
  g.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh) mm.castShadow = false; });
  return { g, flame };
}

/** The sky dome (gradient, sun or moon, stars) and the sea to the horizon, shared by the flights and the Nest. */
export function skyAndSea(skyC: string[], seaC: string[], sunDir: THREE.Vector3, night: boolean) {
    // the sky: a gradient dome with the sun (or the moon) painted in
    const skyU = { top: { value: col(skyC[0]) }, mid: { value: col(skyC[1]) }, hor: { value: col(skyC[2]) }, sun: { value: sunDir }, night: { value: night ? 1 : 0 } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU,
      vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top, mid, hor, sun; uniform float night; varying vec3 vd;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
        void main(){ float e = clamp(vd.y, -0.2, 1.0);
          vec3 c = e < 0.1 ? mix(hor, mid, smoothstep(-0.02, 0.1, e)) : mix(mid, top, smoothstep(0.08, 0.34, e));
          float d = max(dot(normalize(vd), sun), 0.0);
          c += (night > 0.5 ? vec3(0.55,0.6,0.8) : vec3(1.0,0.92,0.7)) * (smoothstep(0.9988, 0.9993, d) * 0.9 + pow(d, 220.0) * 0.4 + pow(d, 14.0) * 0.16);
          if (night > 0.5) { vec3 q = floor(vd * 420.0); float s = step(0.9975, h(q)); c += vec3(s) * smoothstep(0.05, 0.3, e); }
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }` }));
    sky.renderOrder = -10;
    // the sea: waves, a fresnel sheen, the sun's glitter, and haze toward the horizon
    const seaU: Record<string, THREE.IUniform> = { t: { value: 0 }, shallow: { value: col(seaC[0]) }, deep: { value: col(seaC[1]) }, hor: { value: col(skyC[2]) }, sun: { value: sunDir }, camPos: { value: new THREE.Vector3() }, night: { value: night ? 1 : 0 }, waves: { value: waterNormals() } };
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000, 1, 1), new THREE.ShaderMaterial({ uniforms: seaU,
      vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float t, night; uniform vec3 shallow, deep, hor, sun, camPos; uniform sampler2D waves; varying vec3 wp;
        void main(){
          vec3 v = normalize(camPos - wp); float dist = length(camPos - wp); vec2 p = wp.xz;
          // four scales of the same wave map drifting different ways: chop, waves, swell, and the far shimmer
          vec3 c2 = texture2D(waves, p / 1900.0 + t * 0.0012).xyz, c3 = texture2D(waves, mat2(0.6, 0.8, -0.8, 0.6) * p / 5300.0).xyz;
          p += (c2.xy - 0.5) * 45.0 + (c3.xy - 0.5) * 130.0; // bend the tiling, so it never lines up into rows from high above
          vec3 a = texture2D(waves, p / 23.0 + vec2(t * 0.035, t * 0.02)).xyz, b = texture2D(waves, mat2(0.8, -0.6, 0.6, 0.8) * p / 71.0 - vec2(t * 0.016, t * 0.011)).xyz;
          vec3 c1 = texture2D(waves, mat2(0.28, 0.96, -0.96, 0.28) * p / 260.0 + vec2(t * 0.006, -t * 0.004)).xyz;
          vec2 g = (a.xy - 0.5) * 0.5 + (b.xy - 0.5) * 0.7 + (c1.xy - 0.5) * 0.75 + (c2.xy - 0.5) * 0.5;
          vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
          float swell = c1.z * 0.55 + b.z * 0.45, ndv = max(dot(n, v), 0.0);
          float fres = 0.03 + 0.85 * pow(1.0 - ndv, 4.0);
          // light coming through the crests, deeper colour in the troughs and with distance
          vec3 c = mix(deep, shallow, clamp(0.25 + swell * 0.95 - smoothstep(60.0, 2600.0, dist) * 0.45, 0.0, 1.0));
          c += shallow * smoothstep(0.55, 0.95, swell) * 0.18;
          c = mix(c, hor * (night > 0.5 ? 0.6 : 0.95), fres * 0.62);
          vec3 r = reflect(-v, n); float rs = max(dot(r, sun), 0.0);
          c += (night > 0.5 ? vec3(0.5,0.55,0.8) : vec3(1.0,0.93,0.78)) * (pow(rs, 260.0) * 1.5 + pow(rs, 24.0) * 0.12);
          // whitecaps where the crests of two scales meet
          float cap = smoothstep(0.98, 1.22, a.z * 0.55 + b.z * 0.75) * smoothstep(0.42, 0.62, c1.z) * (1.0 - smoothstep(250.0, 1100.0, dist));
          c = mix(c, vec3(night > 0.5 ? 0.45 : 1.0), cap * 0.75);
          c = mix(c, hor, smoothstep(1800.0, 24000.0, dist) * 0.94);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }` }));
    sea.rotation.x = -Math.PI / 2;
    return { sky, sea, seaU };
}

export class FlightScene3D {
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(FOV, 1.6, 1, 60000);
  private sky: THREE.Mesh; private sea: THREE.Mesh; private seaU: Record<string, THREE.IUniform>;
  private clouds: { s: THREE.Sprite; x: number; y: number; z: number; span: number }[] = [];
  private craft: { g: THREE.Group; flame: THREE.Sprite } | null = null; private craftKey = '';
  private shadow: THREE.Mesh; private buoys: THREE.Group[] = []; private sunDir: THREE.Vector3;
  private beam: THREE.Mesh; private lastT = 0;
  constructor(readonly Z: ZoneDef, rampH: number, goals: number[]) {
    const S = this.scene, night = Z.idea === 'night';
    this.sunDir = new THREE.Vector3(0.45, night ? 0.35 : 0.22, -1).normalize();
    const air = skyAndSea(Z.sky, Z.sea, this.sunDir, night); this.sky = air.sky; this.sea = air.sea; this.seaU = air.seaU; S.add(this.sky, this.sea);
    // light
    S.add(new THREE.HemisphereLight(col(Z.sky[0]), col(Z.sea[1]), night ? 0.5 : 1.25));
    // the visible sun hangs ahead in the sky; the light on the craft comes from over your shoulder, so it never reads as a silhouette
    const sunL = new THREE.DirectionalLight(night ? 0x9fb0ff : 0xfff0d8, night ? 0.9 : 2.4); sunL.position.set(30, 80, 90); S.add(sunL);
    const rim = new THREE.DirectionalLight(night ? 0x8090ff : 0xffe0b0, night ? 0.4 : 1.0); rim.position.copy(this.sunDir).multiplyScalar(100); S.add(rim);
    // clouds at every depth (the near ones are faint: haze between you and the craft)
    const R = mulberry32(Z.i * 977 + 3), tex = [cloudTexture(11), cloudTexture(23), cloudTexture(37)];
    for (let i = 0; i < 46; i++) {
      const z = -300 - R() * 5200, sc = 220 + R() * 520 * (1 + -z / 4000);
      const m = new THREE.SpriteMaterial({ map: tex[i % 3], transparent: true, depthWrite: false, opacity: night ? 0.35 : 0.92, color: night ? 0x6a74a8 : Z.idea === 'storm' ? 0xb4b4d4 : 0xffffff, fog: false, toneMapped: false });
      const s = new THREE.Sprite(m); s.scale.set(sc, sc * 0.5, 1);
      this.clouds.push({ s, x: R() * 9000, y: 40 + R() * (z < -2000 ? 900 : 500), z, span: 9000 }); S.add(s);
    }
    // the home island: a grassy plateau with a rock face, its lip at x = 0
    const cliffH = rampH - 3; S.add(this.island(cliffH)); void this.dress(cliffH);
    const plank = new THREE.MeshStandardMaterial({ color: 0xb07a44, roughness: 0.8 });
    for (let i = 0; i < 14; i++) { // the ramp: a curved run of planks from the lip back up the slope
      const u = i / 13, x = -26 + 26 * u, y = rampH + 7 * (1 - u) * (1 - u) - 1 * u * (1 - u) * 2;
      const pl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 5), plank); pl.position.set(x, y, 0); pl.rotation.z = -Math.atan2(14 * (1 - u) + 2 * (1 - 2 * u), 26) * 0.9; S.add(pl);
    }
    for (const z of [-2.6, 2.6]) for (let i = 0; i < 4; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 8, 6), plank); leg.position.set(-24 + i * 7, cliffH + 1, z); S.add(leg); }
    // home: the Lighthouse, far behind you across the water, its beam turning
    const lh = new THREE.Group(); const tower = new THREE.Mesh(new THREE.CylinderGeometry(14, 22, 140, 10), new THREE.MeshStandardMaterial({ color: 0x5a5c7a, roughness: 0.9 })); tower.position.y = 70; lh.add(tower);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c8 })); lamp.position.y = 148; lh.add(lamp);
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(40, 900, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: night ? 0.22 : 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.geometry.translate(0, -450, 0); this.beam.position.y = 148; lh.add(this.beam);
    { const q = this.beam.geometry.getAttribute('position') as THREE.BufferAttribute, a = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) a.fill(q.getY(i) > -450 ? 1 : 0, i * 3, i * 3 + 3); this.beam.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3)); (this.beam.material as THREE.MeshBasicMaterial).vertexColors = true; } // the beam fades to nothing
    lh.position.set(-1600, 0, -2600); S.add(lh);
    // distant islands on the horizon
    for (let i = 0; i < 9; i++) { const R2 = mulberry32(100 + i); const isl = new THREE.Mesh(new THREE.ConeGeometry(300 + R2() * 500, 120 + R2() * 260, 7), new THREE.MeshStandardMaterial({ color: 0x8a9ab8, roughness: 1, flatShading: true })); isl.position.set(-2000 + i * 2400 + R2() * 800, 20, -6000 - R2() * 6000); isl.scale.y = 0.6; S.add(isl); }
    // buoys at the goal and the far mark
    goals.forEach((gx, k) => {
      const b = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: k ? 0xc9a24a : 0xd8584a, roughness: 0.5 });
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 3, 12), red); hull.position.y = 1; b.add(hull);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.7, 12), new THREE.MeshStandardMaterial({ color: 0xffffff })); band.position.y = 1.6; b.add(band);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 7, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a4a })); mast.position.y = 6; b.add(mast);
      const flag = new THREE.Mesh(tri([0, 9.5, 0], [3.5, 8.7, 0], [0, 7.9, 0]), new THREE.MeshStandardMaterial({ color: k ? 0xc9a24a : 0xd8584a, side: THREE.DoubleSide })); b.add(flag);
      b.position.set(gx, 0, 0); S.add(b); this.buoys.push(b);
    });
    // the craft's shadow on the water (a soft dark ellipse)
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sg = sc.getContext('2d')!; const rg = sg.createRadialGradient(32, 32, 2, 32, 32, 30); rg.addColorStop(0, 'rgba(0,10,30,0.55)'); rg.addColorStop(1, 'rgba(0,10,30,0)'); sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; S.add(this.shadow);
  }

  /** the island's shape: a rounded slab, plateau rings then cliff rings, coloured in strata */
  private island(H: number): THREE.Group {
    const g = new THREE.Group(), R = mulberry32(41), A = 120, cx = -84, cz = -34, rx = 86, rz = 52;
    const edge = Array.from({ length: A }, (_, i) => { const a = (i / A) * 6.2832; return 0.95 + 0.05 * Math.sin(a * 5 + 1) * Math.sin(a * 3) + (R() - 0.5) * 0.022; });
    const rim = (i: number, k: number) => { const a = (i / A) * 6.2832, c = Math.cos(a), q = Math.sin(a), n = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(q), 4), -0.25) * edge[i % A] * k; return [cx + c * n * rx, cz + q * n * rz]; };
    const build = (rings: { k: number; y: (i: number) => number }[], color: (y: number, j: number) => THREE.Color, m: THREE.Material) => {
      const P: number[] = [], C: number[] = [], U: number[] = [], I: number[] = [];
      rings.forEach((q, j) => { for (let i = 0; i <= A; i++) { const [x, z] = rim(i % A, q.k), y = q.y(i % A), c = color(y, j); P.push(x, y, z); C.push(c.r, c.g, c.b); U.push(x / 14, z / 14); if (j && i) { const a = j * (A + 1) + i, b = a - (A + 1); I.push(b - 1, b, a, b - 1, a, a - 1); } } });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals(); const o = new THREE.Mesh(geo, m); g.add(o);
    };
    const gt = new THREE.TextureLoader().load(grassC); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
    build([0.01, 0.25, 0.5, 0.75, 0.93, 1.0, 1.012].map((k, j) => ({ k, y: () => H + 0.8 - (j === 5 ? 0.5 : j === 6 ? 1.6 : 0) })), () => new THREE.Color(1.5, 1.7, 1.1), new THREE.MeshStandardMaterial({ map: gt, vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
    // the rock face: leaning in, ledges jutting out, darker and wetter toward the water
    const J = 13, bump = Array.from({ length: J * A }, () => R()), rock = [0xc9ad88, 0xb8956e, 0xd6bd98, 0xa88662].map((c) => new THREE.Color(c));
    const P: number[] = [], C: number[] = [], I: number[] = [];
    for (let j = 0; j < J; j++) { const u = j / (J - 1); for (let i = 0; i <= A; i++) { const ii = i % A, big = bump[(((ii >> 2) % (A / 4)) * 4 + j * A) % bump.length], k = 0.995 - u * 0.055 + (j ? (big - 0.5) * 0.02 + (bump[j * A + ii] - 0.5) * 0.008 : 0), [x, z] = rim(ii, k), y = H - 0.2 - u * (H + 9) + (j && j < J - 1 ? (bump[j * A + ii] - 0.5) * 0.7 : 0); const c = rock[(j * 7 + (j % 3)) % 4].clone().multiplyScalar(0.8 + big * 0.35); if (y < 2.5) c.multiplyScalar(0.55); P.push(x, y, z); C.push(c.r, c.g, c.b); if (j && i) { const a = j * (A + 1) + i, b = a - (A + 1); I.push(b - 1, b, a, b - 1, a, a - 1); } } }
    let geo: THREE.BufferGeometry = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo = geo.toNonIndexed(); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, flatShading: true })));
    return g;
  }
  /** palms, grass and boulders on the island; rocks at its foot */
  private async dress(H: number) {
    const S = this.scene, R = mulberry32(8), put = async (n: string, size: number, x: number, y: number, z: number) => { const o = await makeProp(n, size); o.position.set(x, y, z); o.rotation.y = R() * 6.28; S.add(o); };
    const jobs: Promise<unknown>[] = [];
    for (const [x, z, s] of [[-14, -24, 17], [-31, -40, 21], [-46, -14, 19], [-58, -52, 23], [-74, -22, 20], [-96, -44, 22], [-120, -18, 19]]) jobs.push(put(['palm1', 'palm2', 'palm3'][Math.floor(R() * 3)], s, x, H + 0.6, z));
    for (const [x, z, s] of [[2, 14, 11], [-9, 20, 14], [7, -8, 9], [-34, 21, 12], [-62, 21, 15], [9, -34, 13]]) jobs.push(put(['rock1', 'rock2', 'rock3', 'rock5'][Math.floor(R() * 4)], s, x, -3, z));
    for (const [x, z, s] of [[-12, 8, 3], [-40, 9, 4], [-20, -16, 3.4]]) jobs.push(put('rock' + (1 + Math.floor(R() * 3)), s, x, H + 0.5, z));
    jobs.push(put('barrel', 2.6, -31, H + 0.7, 6), put('barrel', 2.6, -34, H + 0.7, 5), put('chest', 3, -38, H + 0.7, -4));
    const ms: THREE.Matrix4[] = []; for (let i = 0; i < 90; i++) { const x = -4 - R() * 140, z = 11 - R() * 84; if (Math.abs(z) < 3.5 && x > -30) continue; const s = 3 + R() * 3; ms.push(new THREE.Matrix4().compose(new THREE.Vector3(x, H + 0.7, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28), new THREE.Vector3(s, s, s))); }
    jobs.push(instanceKit('nature', 'grass_large', 'iron', ms, { shadows: false }).then((o) => { o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { const mm = (m.material as THREE.MeshStandardMaterial).clone(); mm.color.setHSL(0.27, 0.55, 0.36); mm.side = THREE.DoubleSide; m.material = mm; } }); S.add(o); }));
    await Promise.all(jobs).catch((e) => console.warn(String(e)));
  }

  /** storms: a dark ceiling of cloud over the rain. Updrafts: warm air streaming up from the water */
  private storm: { s: THREE.Sprite; x: number; dy: number; w: number }[] = []; private draftU = { t: { value: 0 }, night: { value: 0 } };
  weather(storms: { x0: number; x1: number }[], drafts: { x: number; w: number; h: number }[], night: boolean) {
    const R = mulberry32(17), tex = [cloudTexture(51), cloudTexture(52)];
    for (const q of storms) for (let x = q.x0 - 10; x < q.x1 + 10; x += 13) for (let k = 0; k < 2; k++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[(k + Math.floor(x)) & 1], color: k ? 0x6c6c96 : 0x8c8cb4, transparent: true, depthWrite: false, opacity: 0.92, toneMapped: false })), w = 34 + R() * 22;
      s.scale.set(w, -w * 0.42, 1); s.position.z = -12 - k * 9; s.renderOrder = 2; this.scene.add(s); this.storm.push({ s, x: x + R() * 8, dy: (k ? 3 : -1) + R() * 5, w });
    }
    this.draftU.night.value = night ? 1 : 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.draftU, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u = uv; w = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w,1.0); }',
      fragmentShader: `uniform float t, night; varying vec2 u; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float side = smoothstep(0.0, 0.35, u.x) * smoothstep(1.0, 0.65, u.x), up = (1.0 - smoothstep(0.35, 1.0, u.y)) * smoothstep(0.0, 0.04, u.y);
          float q = n(vec2(w.x * 0.45 + sin(w.y * 0.09 + t) * 0.9, w.y * 0.07 - t * 1.5)) * 0.6 + n(vec2(w.x * 1.1, w.y * 0.16 - t * 2.4)) * 0.4;
          gl_FragColor = vec4(mix(vec3(1.0, 0.93, 0.82), vec3(0.75, 0.8, 1.0), night), side * up * (0.1 + 0.55 * smoothstep(0.45, 0.85, q))); }` });
    for (const d of drafts) { const o = new THREE.Mesh(new THREE.PlaneGeometry(d.w * 1.3, d.h), m); o.position.set(d.x + d.w / 2, d.h / 2, -2); o.renderOrder = 1; this.scene.add(o); }
  }

  /** what reaches up out of the sea: kelp with leaves, pale arms with suckers; both sway in the shader */
  private reachM: THREE.Group[] = [];
  reach(list: { x: number; kind: string; ph: number }[], tops: number[]) {
    if (!this.reachM.length) {
      const sway = (m: THREE.MeshStandardMaterial) => { m.onBeforeCompile = (sh) => { sh.uniforms.uT = scarfT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 o = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float k = position.y; transformed.x += sin(uT * 2.0 + k * 6.0 + o.x) * k * 2.6; transformed.z += cos(uT * 1.6 + k * 5.0 + o.x) * k * 2.0; }'); }; return m; };
      const kelp = sway(new THREE.MeshStandardMaterial({ color: 0x3f8a3a, roughness: 0.6, side: THREE.DoubleSide })), leaf = sway(new THREE.MeshStandardMaterial({ color: 0x6fb84a, roughness: 0.6, side: THREE.DoubleSide }));
      const arm = sway(new THREE.MeshStandardMaterial({ color: 0xd8c8f0, roughness: 0.35 })), cup = sway(new THREE.MeshStandardMaterial({ color: 0xf6e8ff, roughness: 0.4 }));
      const stem = new THREE.CylinderGeometry(0.35, 0.8, 1, 8, 24); stem.translate(0, 0.5, 0); const limb = new THREE.CylinderGeometry(0.3, 2.1, 1, 12, 28); limb.translate(0, 0.5, 0);
      const many = (n: number, f: (i: number) => THREE.BufferGeometry) => mergeGeometries(Array.from({ length: n }, (_, i) => f(i)), false)!;
      const leaves = many(14, (i) => { const q = new THREE.PlaneGeometry(4.6, 0.07, 6, 1), p = q.getAttribute('position') as THREE.BufferAttribute; for (let v = 0; v < p.count; v++) { const u = (p.getX(v) + 2.3) / 4.6; p.setY(v, p.getY(v) * Math.sin(Math.max(0.06, Math.min(0.97, u)) * Math.PI) + u * 0.03); } q.translate(2.3, 0, 0); q.rotateY(i * 2.4); q.translate(0, 0.12 + i * 0.063, 0); return q; });
      const cups = many(22, (i) => { const u = 0.05 + (i >> 1) * 0.082, w = 2.1 - 1.8 * u, q = new THREE.SphereGeometry(0.42 * (1.1 - u * 0.7), 8, 6); q.scale(1, 0.035, 0.5); q.translate((i & 1 ? 1 : -1) * w * 0.4, u, w * 0.9); return q; });
      for (const q of list) { const g = new THREE.Group(); for (const [ge, m] of (q.kind === 'kelp' ? [[stem, kelp], [leaves, leaf]] : [[limb, arm], [cups, cup]]) as [THREE.BufferGeometry, THREE.Material][]) { const o = new THREE.Mesh(ge, m); o.frustumCulled = false; g.add(o); } g.position.set(q.x, -1, 0); this.scene.add(g); this.reachM.push(g); }
    }
    this.reachM.forEach((g, i) => { g.visible = tops[i] > 0.5; if (g.visible) g.scale.y = tops[i] + 1; });
  }

  /** gold rings and scraps of paper, as instanced models on the flight plane */
  private rings: THREE.InstancedMesh | null = null; private lures: THREE.InstancedMesh | null = null; private paper: THREE.InstancedMesh | null = null;
  pickups(rings: { x: number; y: number; taken: boolean; lure?: boolean }[], scraps: { x: number; y: number; ph: number; taken: boolean }[], t: number, cx: number, D: number) {
    const mk = (geo: THREE.BufferGeometry, m: THREE.Material, n: number) => { const q = new THREE.InstancedMesh(geo, m, Math.max(1, n)); q.frustumCulled = false; this.scene.add(q); return q; };
    this.rings ??= mk(new THREE.TorusGeometry(6.6, 0.62, 10, 40), new THREE.MeshStandardMaterial({ color: 0xffc23a, emissive: 0xc87800, emissiveIntensity: 0.55, roughness: 0.28 }), rings.length);
    this.lures ??= mk(new THREE.TorusGeometry(6.6, 0.62, 10, 40), new THREE.MeshStandardMaterial({ color: 0xc8dcff, emissive: 0x6090ff, emissiveIntensity: 0.9, roughness: 0.3 }), rings.length);
    this.paper ??= mk(new THREE.PlaneGeometry(3.6, 2.5), new THREE.MeshStandardMaterial({ map: paperTexture(), side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0.12 }), scraps.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    let a = 0, b = 0, c = 0;
    for (const r of rings) { if (r.taken) continue; Q.setFromEuler(E.set(0, 1.05 - Math.atan((r.x - cx) / D) + Math.sin(t * 1.6 + r.x) * 0.08, 0)); M.compose(P.set(r.x, r.y, 0), Q, one); if (r.lure) this.lures.setMatrixAt(b++, M); else this.rings.setMatrixAt(a++, M); }
    for (const s of scraps) { if (s.taken) continue; Q.setFromEuler(E.set(Math.sin(t * 2.2 + s.ph) * 0.7, Math.sin(t * 1.7 + s.ph * 2) * 0.8, Math.sin(t * 3 + s.ph) * 0.4)); M.compose(P.set(s.x, s.y + Math.sin(t * 2 + s.ph), 0), Q, one); this.paper.setMatrixAt(c++, M); }
    for (const [m, n] of [[this.rings, a], [this.lures, b], [this.paper, c]] as [THREE.InstancedMesh, number][]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  }

  /** Cass, standing on a midnight-blue glider like it is nothing */
  private rivalG: THREE.Group | null = null; private rivalP: PersonModel | null = null;
  rival(x: number, y: number, s: number, t: number, dt: number) {
    if (!this.rivalG) {
      this.rivalG = buildCraft(2, -1, [0x2f3f78, 0xe8ecff]).g; const c = new PersonModel({ ...LOOKS.cass, helmetUnderArm: false }, 'cass'); this.rivalP = c;
      const h = new THREE.Group(); h.add(c.group); h.scale.setScalar(0.3); h.rotation.y = Math.PI / 2 - 0.5; h.position.set(-0.03, 0.08, 0); this.rivalG.add(h); this.scene.add(this.rivalG);
    }
    this.rivalG.scale.setScalar(s); this.rivalG.position.set(x, y, -3); this.rivalG.rotation.set(0.34 + Math.sin(t * 1.3) * 0.07, -0.18, 0.05 + Math.sin(t * 0.8) * 0.05);
    if (this.rivalP!.ready) this.rivalP!.update(dt, false);
  }

  /** Draw the 3D layer for this frame. `px*` are the 2D layer's mapping, so both layers line up exactly. */
  render(o: { camX: number; ppm: number; Vw: number; Vh: number; wy: number; x: number; y: number; pitch: number; t: number; tier: number; morph: number; burning: boolean; warn: number; flying: boolean; quality: 'low' | 'medium' | 'high'; craftPx: number }) {
    const { renderer } = getGL(); showGL(true);
    const aspect = sizeGL(o.quality);
    const Hm = o.Vh / o.ppm, D = (Hm / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const cx = o.camX + (o.Vw / 2) / o.ppm, cy = (o.wy - o.Vh / 2) / o.ppm;
    this.cam.aspect = aspect; this.cam.near = Math.max(0.5, D * 0.02); this.cam.far = D + 60000; this.cam.updateProjectionMatrix();
    this.cam.position.set(cx, cy, D); this.cam.lookAt(cx, cy, 0);
    this.sky.position.copy(this.cam.position); this.draftU.t.value = o.t;
    const sk = Math.max(1, Hm / 95);
    for (const q of this.storm) { q.s.position.set(q.x + Math.sin(o.t * 0.3 + q.x) * 1.5, cy + Hm / 2 + (q.dy - 5) * sk, q.s.position.z); q.s.scale.set(q.w * Math.sqrt(sk), -q.w * 0.42 * sk, 1); } // always just under the top of the view
    this.sea.position.set(cx, 0, 0);
    this.seaU.t.value = o.t; (this.seaU.camPos.value as THREE.Vector3).copy(this.cam.position);
    for (const c of this.clouds) { // wrap each cloud round the camera so the sky never runs out
      const k = Math.round((cx - c.x) / c.span); c.s.position.set(c.x + k * c.span, c.y, c.z);
    }
    this.beam.rotation.z = Math.PI / 2 + Math.sin(o.t * 0.5) * 1.2;
    for (const b of this.buoys) { b.position.y = Math.sin(o.t * 2 + b.position.x) * 0.4; b.rotation.z = Math.sin(o.t * 1.3 + b.position.x) * 0.06; }
    // the craft: a constant size on screen (like the 2D sprite), turned by pitch, wobbling near a stall
    const key = o.tier + ':' + o.morph;
    if (key !== this.craftKey) { if (this.craft) this.scene.remove(this.craft.g); this.craft = buildCraft(o.tier, o.morph); this.scene.add(this.craft.g); this.craftKey = key; }
    const cr = this.craft!, s = o.craftPx / o.ppm;
    cr.g.visible = o.flying; cr.g.scale.setScalar(s); cr.g.position.set(o.x, o.y + s * 0.05, 0);
    scarfT.value = o.t; (cr.g.userData.rig as Rig | undefined)?.update(Math.min(0.05, Math.max(0, o.t - this.lastT))); this.lastT = o.t;
    // tipped toward you, so you see the wings and not just their edges
    cr.g.rotation.set(0.42 + Math.sin(o.t * 1.7) * 0.08 + Math.sin(o.t * 38) * 0.08 * o.warn, -0.18, o.pitch);
    const pilot = cr.g.userData.pilot as THREE.Object3D; pilot.rotation.z = Math.sin(o.t * 3) * 0.05;
    cr.flame.visible = o.burning; if (o.burning) { const f = 0.8 + Math.random() * 0.4; cr.flame.scale.set(0.34 * f, 0.18 * f, 1); }
    const h = Math.max(0, o.y); this.shadow.visible = o.flying && h < 90; this.shadow.position.set(o.x, 0.05, 0); this.shadow.scale.setScalar(s * (1 + h * 0.02)); (this.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - h / 90);
    renderer.render(this.scene, this.cam);
  }
  hide() { showGL(false); }
  dispose() {
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => { const mm = x as THREE.MeshStandardMaterial; if (!m.userData.shared) { mm.map?.dispose(); x.dispose(); } }); });
  }
}

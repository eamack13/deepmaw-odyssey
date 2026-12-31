// The night over the new city: deep blue going to teal at the sea's edge, violet only in the clouds, a small cold moon. And the
// black water under it. All of it is worked out in the shader, so there's no picture to stretch and no seam to see.
import * as THREE from 'three';
import { GROUND } from '../places';
import type { SeaLight } from '../sky';
import { rng } from './houses';
import { U } from './stuff';

export const HOR = new THREE.Color(0x101c2e), MOON = new THREE.Vector3(-0.52, 0.42, -0.74).normalize();
const SKY = /* glsl */ `uniform float uT, uFlash, uClear; uniform vec3 uMoon, uHor;
float hh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float a = .5, r = 0.; for (int i = 0; i < 4; i++) { r += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return r; }
vec3 base(vec3 d) { float y = max(d.y, 0.); vec3 c = mix(uHor * 1.25, vec3(.010, .022, .062), smoothstep(0., .22, y)); c = mix(c, vec3(.003, .006, .022), smoothstep(.2, .8, y)); c += vec3(.010, .040, .044) * exp(-y * 14.) ; float m = max(dot(d, uMoon), 0.); return c + vec3(.10, .13, .22) * pow(m, 24.) * .8 + vec3(.05, .06, .12) * pow(m, 5.) * .5; }`;
const uni = () => ({ uT: U.uT, uFlash: U.uFlash, uMoon: { value: MOON }, uHor: { value: HOR }, uClear: { value: 0 } });

export class Night {
  readonly group = new THREE.Group(); private mat: THREE.ShaderMaterial;
  constructor() {
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni(), vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; ${SKY}
      void main() { vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 c = base(d); vec2 q = d.xz / (y + .22); float m = max(dot(d, uMoon), 0.);
        float a = fb(q * 1.15 + uT * vec2(.006, .002)), b = fb(q * 2.7 - uT * vec2(.004, .007) + a * 1.4); float dens = a * .72 + b * .38; float cl = smoothstep(.44, .74, dens) * smoothstep(.01, .14, y) * (1. - uClear);
        vec3 g = d * 210., id = floor(g), f = fract(g) - .5; float h = fract(sin(dot(id, vec3(12.99, 78.23, 37.72))) * 43758.55); if (h > .9955) c += mix(vec3(.7, .8, 1.), vec3(1., .85, .7), fract(h * 331.)) * smoothstep(.36, 0., length(f)) * (.2 + .9 * fract(h * 7919.)) * (.75 + .25 * sin(uT * 1.7 + h * 900.)) * (1. - cl) * smoothstep(.04, .3, y);
        float disc = smoothstep(.99945, .99962, m); c += vec3(.86, .92, 1.05) * disc * (.62 + .5 * vn(d.xy * 60.)) * (1. - cl * .8) + vec3(.3, .36, .5) * pow(m, 900.) * (1. - cl * .5);
        float edge = smoothstep(.44, .60, dens) - smoothstep(.56, .8, dens); vec3 cc = mix(vec3(.018, .017, .038), vec3(.046, .038, .080), smoothstep(.5, .9, b)) + vec3(.16, .17, .30) * edge * (pow(m, 7.) * 1.5 + .06); cc += vec3(.030, .020, .012) * exp(-y * 5.); cc = mix(uHor * 1.3, cc, smoothstep(.02, .24, y)); c = mix(c, cc, cl * .9) + vec3(.5, .55, .85) * uFlash * (.1 + cl * .55);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), this.mat); dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'sky'; this.group.add(dome); this.beyond();
  }
  /** the drowned city going on after this one: three rings, each fainter, and no roof in them drawn twice */
  private beyond() {
    [[128, 40, 0.16, 5], [205, 62, 0.42, 9], [310, 96, 0.68, 14]].forEach(([r, H, fade, seed], ring) => {
      const W = 4096, T = 384, c = document.createElement('canvas'); c.width = W; c.height = T; const g = c.getContext('2d')!, R = rng(seed), px = T / H, body = new THREE.Color(0x060a12).lerp(HOR.clone().multiplyScalar(1.15), fade), css = '#' + body.getHexString();
      const win = (x: number, y: number, w: number, h: number, k = 0.3) => { if (R() > k) return; const v = R(); g.fillStyle = v < 0.75 ? `rgba(255,176,96,${0.75 - fade * 0.7})` : v < 0.9 ? `rgba(190,225,190,${0.6 - fade * 0.6})` : `rgba(255,120,90,${0.6 - fade * 0.6})`; g.fillRect(x, y, w, h); g.fillStyle = css; }; g.fillStyle = css;
      for (let x = 0; x < W; ) { const t = R(), m = (v: number) => v * px * 0.62, w = m(5 + R() * 9), h = m(6 + R() * 13), y = T - h; if (x + w > W) break; if (t < 0.16) { x += w * (0.4 + R()); continue; }
        if (t < 0.5) { const p = w * (0.35 + R() * 0.3), up = m(3 + R() * 5); g.fillRect(x, y, w, h); g.beginPath(); g.moveTo(x - 3, y + 1); g.lineTo(x + p, y - up); g.lineTo(x + w + 3, y + 1); g.fill(); g.fillRect(x + w * 0.72, y - up * 0.8, m(0.9), up); }
        else if (t < 0.6) { g.fillRect(x, y, w, h); g.beginPath(); g.ellipse(x + w / 2, y + 2, w * 0.46, w * 0.5, 0, Math.PI, 0); g.fill(); g.fillRect(x + w / 2 - 1.5, y - w * 0.75, 3, w * 0.4); }
        else if (t < 0.7) { const q = m(3), e = h * 1.5; g.fillRect(x, T - e, q, e); g.beginPath(); g.moveTo(x - 3, T - e + 1); g.lineTo(x + q / 2, T - e - m(9 + R() * 6)); g.lineTo(x + q + 3, T - e + 1); g.fill(); for (let k = 0; k < 4; k++) win(x + q * 0.35, T - e + 8 + k * 22, 4, 9, 0.5); x += q + 6; continue; }
        else if (t < 0.77) { g.lineWidth = 3; g.strokeStyle = css; const e = m(16 + R() * 8); g.fillRect(x + 6, T - e, 5, e); g.beginPath(); g.moveTo(x - 6, T - e * 0.86); g.lineTo(x + 8, T - e); g.lineTo(x + m(9), T - e * 0.8); g.lineTo(x - 10, T - e * 0.82); g.stroke(); g.fillRect(x + m(8.4), T - e * 0.8, 1.6, e * 0.4); x += m(6); continue; }
        else if (t < 0.84) { g.save(); g.translate(x + w / 2, T); g.rotate((R() - 0.5) * 0.24); g.fillRect(-w * 0.28, -h * 1.7, w * 0.56, h * 1.8); g.fillRect(-w * 0.34, -h * 1.7 - 6, w * 0.68, 7); for (let k = 0; k < 9; k++) win(-w * 0.2 + (k % 3) * w * 0.15, -h * 1.6 + Math.floor(k / 3) * 26, 5, 8); g.restore(); x += w; continue; }
        else { g.fillRect(x, y, w, h); g.fillRect(x - 2, y - 5, w + 4, 6); for (let k = 0; k < 3; k++) if (R() < 0.6) g.fillRect(x + R() * w * 0.9, y - m(1.5), m(0.8), m(1.6)); }
        for (let q = y + 8; q < T - 34; q += 17) for (let p = x + 6; p < x + w - 9; p += 13) win(p, q, 4, 7, 0.17); x += w * (0.9 + R() * 0.25); }
      const m = g.createLinearGradient(0, T - 130, 0, T), q = HOR.clone().multiplyScalar(1.1).getHexString(), n = parseInt(q, 16), rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`; m.addColorStop(0, `rgba(${rgb},0)`); m.addColorStop(1, `rgba(${rgb},0.97)`); g.globalCompositeOperation = 'source-atop'; g.fillStyle = m; g.fillRect(0, T - 130, W, 130);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, H, 72, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })); s.position.y = H / 2 - 1; s.rotation.y = ring * 1.7 + 0.4; s.renderOrder = -7 - ring; s.name = 'farCity'; this.group.add(s);
    });
  }
  /** how much of the cloud has gone: 0 to 1 */ clear(k: number) { this.mat.uniforms.uClear.value = k; }
  update(_t: number, _flash: number, cam: THREE.Vector3) { this.group.position.set(cam.x * 0.8, 0, cam.z * 0.8); }
}

export class Water {
  readonly mesh: THREE.Mesh; private mat: THREE.ShaderMaterial; private lights: SeaLight[] = [];
  constructor(private max: number) {
    this.mat = new THREE.ShaderMaterial({ fog: false, defines: { NL: max }, uniforms: { ...uni(), tL: U.tL, uVol: U.uVol, uBeam: U.uBeam, uL: { value: Array.from({ length: max }, () => new THREE.Vector4()) }, uC: { value: Array.from({ length: max }, () => new THREE.Vector3()) }, uN: { value: 0 } }, vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vP; uniform vec4 uL[NL]; uniform vec3 uC[NL]; uniform int uN; uniform sampler2D tL; uniform vec4 uVol, uBeam; ${SKY}
      vec2 wave(vec2 p, vec2 v, float s) { float e = .22; p = p * s + v * uT; float a = vn(p); return vec2(vn(p + vec2(e, 0.)) - a, vn(p + vec2(0., e)) - a) / e; }
      void main() { vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; // the canal between the houses is still; the open sea is not
        float still = smoothstep(-13., -14., vP.z) * smoothstep(-22., -20.8, vP.z) * smoothstep(8., 14., vP.x) * smoothstep(70., 60., vP.x);
        vec2 s = wave(vP.xz, vec2(.32, .21), .42) * .16 + wave(vP.zx, vec2(-.4, .3), 1.3) * .10 + wave(vP.xz + 9., vec2(.7, -.5), 3.9) * .055; s *= mix(1., .10, still) / (1. + dist * .013);
        vec2 g = floor(vP.xz * 3.4), f = fract(vP.xz * 3.4) - .5; float r = hh(g), t = fract(uT * (.7 + r * .5) + r * 9.), dd = length(f); if (dist < 40.) s += f / max(dd, .02) * exp(-pow((dd - t * .45) * 24., 2.)) * (1. - t) * .14;
        vec3 N = normalize(vec3(-s.x, 1., -s.y)), R = reflect(V, N); R.y = abs(R.y); float F = .025 + .975 * pow(1. - max(dot(-V, N), 0.), 5.); vec3 deep = vec3(.0022, .0058, .0105) + vec3(.001, .010, .010) * max(s.x * 3. + .3, 0.);
        vec3 c = mix(deep, base(R) * 1.15, F); c += vec3(.7, .8, 1.) * pow(max(dot(R, uMoon), 0.), 190.) * .7;
        vec2 rh = normalize(R.xz); float el = R.y / max(length(R.xz), .001); for (int i = 0; i < NL; i++) { if (i >= uN) break; vec3 L = uL[i].xyz - vP; float d = length(L.xz); vec2 lh = L.xz / d; if (dot(rh, lh) < 0.) continue; float side = rh.x * lh.y - rh.y * lh.x, e = el - L.y / d; c += uC[i] * exp(-side * side * mix(260., 1500., still) - e * e * mix(9., 40., still)) * (.10 + F) * uL[i].w / (1. + d * .05); }
        vec2 q = (vP.xz - uVol.xy) * uVol.zw; if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) c += texture2D(tL, clamp(q, .003, .997) * .5).rgb * (.012 + .1 * F);
        vec2 ra = vP.xz / max(length(vP.xz), 1.); float bs = 1. - pow(dot(ra, uBeam.xy), 2.); c += vec3(1., .86, .6) * exp(-bs * 900.) * uBeam.z * (.02 + .5 * F + 1.6 * pow(max(s.x + s.y, 0.), 2.));
        c += vec3(.25, .3, .5) * uFlash * F; c = mix(c, uHor, 1. - exp(-dist * dist * .00011)); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), this.mat); this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = GROUND - 1; this.mesh.name = 'water';
  }
  puddles() { return new THREE.Group(); } setPoolLights() { /* the stones hold their own puddles */ }
  setLights(l: SeaLight[]) { this.lights = l.slice(0, this.max); this.lights.forEach((q, i) => { (this.mat.uniforms.uL.value as THREE.Vector4[])[i].set(q.p.x, q.p.y, q.p.z, 1); (this.mat.uniforms.uC.value as THREE.Vector3[])[i].set(q.c.r, q.c.g, q.c.b); }); this.mat.uniforms.uN.value = this.lights.length; }
  update() { this.lights.forEach((q, i) => { (this.mat.uniforms.uL.value as THREE.Vector4[])[i].w = q.on(); }); }
}
/** what brass and wet stone see round them: a blue night with warm windows low down */
export function reflections(R: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(R); s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; void main() { vec3 n = normalize(d); vec3 c = mix(vec3(.10, .15, .22), vec3(.02, .035, .09), smoothstep(0., .6, n.y)); c = mix(c, vec3(.035, .03, .028), smoothstep(0., -.12, n.y)); c += vec3(.5, .6, .9) * pow(max(dot(n, normalize(vec3(-.52, .42, -.74))), 0.), 60.); gl_FragColor = vec4(c, 1.); }' })));
  const r = rng(4); for (let i = 0; i < 34; i++) { const a = r() * 6.28, m = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + r() * 3, 2 + r() * 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.6, 0.26).multiplyScalar(1.2 + r() * 3.4), side: THREE.DoubleSide })); m.position.set(Math.cos(a) * 34, 1 + r() * 13, Math.sin(a) * 34); m.lookAt(0, 0, 0); s.add(m); } const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

// The sea cut open along the flight's plane, as an aquarium shows it: the swell for a top edge, light falling through it,
// a school or two, the bed with its weed, and the thing below. This is what makes the flight a flat, side-on picture.
import * as THREE from 'three';

export class SeaSection {
  readonly mesh: THREE.Mesh; private u: Record<string, THREE.IUniform>;
  constructor(sea: Record<string, THREE.IUniform>, weed: string, low = false) {
    this.u = { ...sea, uC: { value: new THREE.Vector4() }, uPx: { value: 0.16 }, uWeed: { value: new THREE.Color(weed) } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.u, defines: low ? { LOW: 1 } : {},
      vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); p = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 p; uniform float uT, uWave, uNight, uPx, uBossK, uBed, uPlank; uniform vec3 uShallow, uDeep, uSunCol, uBedCol, uWeed; uniform vec4 uW[6], uC, uBossAt; uniform float uWs[6]; uniform sampler2D uRip, uBoss;
        float h1(float n){ return fract(sin(n * 91.17) * 43758.5); }
        float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = i.x + i.y * 57.0; return mix(mix(h1(a), h1(a + 1.0), f.x), mix(h1(a + 57.0), h1(a + 58.0), f.x), f.y); }
        float ridge(float x){ return n1(x * 0.021) * 9.0 + n1(x * 0.09 + 7.0) * 3.0 + n1(x * 0.41 + 3.0) * 0.8; }
        // weed: blades that stand on the bed and lean with the swell
        float blades(vec2 q, float bed, float w, float tall, float seed){ float a = 0.0; for (int k = -1; k <= 1; k++) { float c = floor(q.x / w) + float(k), r = h1(c + seed); if (r < 0.35) continue; float H = tall * (0.35 + r * 0.65), u = clamp((q.y - bed) / H, 0.0, 1.0), x = (c + 0.5) * w + (r - 0.5) * w * 0.8 + sin(uT * 0.9 + c * 1.7 + u * 3.2) * u * u * 1.5; a = max(a, smoothstep(0.34 * (1.0 - u * 0.85) + uPx, 0.34 * (1.0 - u * 0.85), abs(q.x - x) - sin(u * 26.0 + c) * 0.12) * step(q.y, bed + H)); } return a; }
        // one small fish in some of the cells of a drifting grid, tail beating
        float fish(vec2 q, float s, float v){ q.x -= uT * v; vec2 id = floor(q / s), f = fract(q / s) - 0.5; float r = h1(id.x * 7.3 + id.y * 31.7), sc = n1(id.x * 0.31 + s * 3.0) * n1(id.y * 0.9 + id.x * 0.13 + 5.0); if (r > smoothstep(0.26, 0.5, sc) * 0.95) return 0.0; f -= vec2(0.0, (h1(r * 90.0) - 0.5) * 0.5 + sin(uT * 0.8 + r * 40.0) * 0.06); f *= s / (0.7 + h1(r * 55.0)); f.x *= sign(v); float b = length(vec2(f.x, f.y * 2.7)) - 0.62, t = max(abs(f.y + sin(uT * 9.0 + r * 60.0) * 0.1) - (-f.x - 0.5) * 0.6, abs(f.x + 0.8) - 0.28); return smoothstep(uPx * 1.2, 0.0, min(b, t)); }
        void main(){
          float h = 0.0; for (int i = 0; i < 4; i++) h += sin(uW[i].x * p.x * uW[i].z - uWs[i] * uT) * uW[i].w; h *= uWave; float r0 = texture2D(uRip, vec2(p.x / 23.0 + uT * 0.05, 0.3)).b - 0.5; h += r0 * 0.7 * uWave;
          float d = h - p.y; if (d < -uPx) discard; d = max(d, 0.0);
          float day = 1.0 - uNight * 0.7, far = exp(-d / 13.0);
          vec3 c = mix(uDeep, uShallow, far * 0.92);
          // light through the swell: soft leaning shafts, and a net of brightness just under the surface
          float sh = n1((p.x + d * 0.55) * 0.11 + uT * 0.10) * n1((p.x + d * 0.6) * 0.31 - uT * 0.14); c += uSunCol * smoothstep(0.24, 0.75, sh) * exp(-d / 17.0) * 0.42 * day;
          float net = pow(1.0 - abs(2.0 * texture2D(uRip, vec2(p.x, d * 2.2) / 27.0 + vec2(uT * 0.02, -uT * 0.03)).b - 1.0), 4.0); c += uSunCol * net * exp(-d / 4.5) * 0.34 * day;
          // far bed, then near bed, each fainter with distance, each at its own pace
          float x2 = p.x - uC.x * 0.45, b2 = -34.0 + ridge(x2 + 500.0) * 1.25; float k2 = max(smoothstep(0.6, -0.6, p.y - b2), blades(vec2(x2, p.y), b2, 3.1, 13.0, 4.0)); c = mix(c, mix(uDeep, mix(uBedCol, uWeed, 0.55), 0.22 + 0.1 * uBed), k2 * 0.6);
          // whatever lives down there keeps its distance
          vec2 q = (p - uBossAt.xy) / uBossAt.z; q.y += sin(q.x * 5.0 - uT * 1.3) * 0.05 * uBossAt.w; q = vec2(q.x, -q.y) + 0.5; vec4 bo = texture2D(uBoss, clamp(q, 0.0, 1.0)); float in_ = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0); c = mix(c, uDeep * 0.35, bo.a * in_ * uBossK * 0.82); c += bo.rgb * in_ * uBossK * 1.2;
          c = mix(c, uDeep * 0.55, fish(p * vec2(1.0, 1.0) + vec2(0.0, 40.0), 5.5, 3.2) * 0.75 * smoothstep(1.5, 4.0, d)); 
          #ifndef LOW
          c = mix(c, mix(uShallow, vec3(1.0), 0.35), fish(p + vec2(31.0, 77.0), 7.5, -2.2) * 0.4 * smoothstep(2.0, 5.0, d));
          #endif
          float b1 = -30.0 + ridge(p.x), g1 = smoothstep(0.35, -0.35, p.y - b1), w1 = blades(p, b1, 2.3, 10.0, 1.0); vec3 sand = uBedCol * (0.75 + 0.3 * n2(p * vec2(0.5, 1.6)) + 0.18 * n2(p * 2.7)) * mix(0.34, 0.8, exp(-(d - 14.0) / 16.0)); vec3 weed = uWeed * (0.25 + 0.6 * clamp((p.y - b1) / 9.0, 0.0, 1.0));
          c = mix(c, mix(weed, uDeep, 0.35), w1 * 0.9); c = mix(c, mix(mix(uDeep, uWeed * 0.5, 0.4), sand, clamp(uBed * 1.25, 0.0, 1.0)), g1);
          if (uPlank > 0.0) { vec2 g = p * 0.7; vec2 id = floor(g); float r = h1(id.x * 3.1 + id.y * 17.0); c += vec3(0.2, 0.85, 1.0) * uPlank * step(0.8, r) * smoothstep(0.16, 0.0, length(fract(g) - 0.5 - vec2(sin(uT * 0.4 + r * 50.0), cos(uT * 0.3 + r * 30.0)) * 0.3)) * (0.3 + 0.7 * sin(uT * 1.5 + r * 80.0) * sin(uT * 1.5 + r * 80.0)) * 0.9; }
          float a = mix(0.62, 0.985, smoothstep(0.0, 11.0, d));
          // the edge itself: a bright skin with foam caught on it
          float skin = smoothstep(uPx * 3.0 + 0.35, 0.0, d), fo = smoothstep(0.35, 0.8, texture2D(uRip, vec2(p.x / 31.0 - uT * 0.02, 0.7)).a + r0 * 0.5); c = mix(c, mix(uShallow, uSunCol, 0.75) * mix(1.0, 0.6, uNight), skin * (0.55 + 0.45 * fo)); c = mix(c, uSunCol * mix(1.0, 0.55, uNight), fo * smoothstep(1.1 * uWave + 0.4, 0.0, d) * 0.6); a = max(a, skin * 0.95);
          a *= smoothstep(-uPx, uPx * 0.3, h - p.y); gl_FragColor = vec4(max(c, 0.0), a);
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); this.mesh.renderOrder = 4; this.mesh.frustumCulled = false;
  }
  /** cx: the middle of the view; w, h: its size in metres; y0: its lowest height */
  update(cx: number, w: number, y0: number, ppm: number) { const top = 8, h = Math.max(1, top - y0 + 4); this.mesh.visible = y0 < 6; this.mesh.position.set(cx, top - h / 2, 0); this.mesh.scale.set(w * 1.1, h, 1); (this.u.uC.value as THREE.Vector4).set(cx, w, y0, 0); this.u.uPx.value = 1 / ppm; }
}

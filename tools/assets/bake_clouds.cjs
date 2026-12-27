// Bakes Skyward's cloud atlas (our own work, no source images): ray-marches eight clouds in a WebGL shader and stores the
// light, not the colour, so every zone can paint them with its own sun and shade.
//   r = sunlight that reaches the point (from the upper right), g = sky light (open or folded in), b = thin bright edge, a = cover
// Usage: node tools/assets/bake_clouds.cjs <out.png>   then: cwebp/PIL to src/assets/textures/sky/clouds.webp
const fs = require('fs'); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const W = 640, H = 320, COLS = 2, ROWS = 4;
const FS = `#version 300 es
precision highp float; uniform vec2 cell; uniform float seed, kind; out vec4 o;
float h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y), mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
float wor(vec3 p){ vec3 i = floor(p), f = fract(p); float d = 1.; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 g = vec3(x,y,z), r = g + h33(i + g) - f; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
float R(float k){ return fract(sin(seed * 91.7 + k * 47.3) * 43758.5); }
// heaps of billows on a flat base; x -2..2, y -1..1
float shape(vec3 p){
  float d = 1e3;
  if (kind < .5) { for (int i = 0; i < 15; i++) { float k = float(i), x = (k / 14. - .5) * 2.95 + (R(k) - .5) * .25, e = 1. - pow(abs(x) / 1.6, 2.), r = (.2 + .22 * R(k + 20.)) * (.5 + .65 * e); float y = -.42 + r * .5 + max(0., e) * .62 * R(k + 40.); d = min(d, length(p - vec3(x, y, (R(k + 60.) - .5) * .5)) - r); }
    vec3 q = (p - vec3(0., -.44, 0.)) / vec3(1.45, .3, .45); d = min(d, (length(q) - 1.) * .3); }
  else if (kind < 1.5) { for (int i = 0; i < 16; i++) { float k = float(i), u = R(k), hh = k / 15., x = (u - .5) * (2. - hh * 1.35), r = .33 - hh * .1 + .1 * R(k + 9.); d = min(d, length(p - vec3(x + hh * .15, -.45 + hh * 1.02, (R(k + 60.) - .5) * .4)) - r); }
    vec3 q = (p - vec3(.02, -.2, 0.)) / vec3(.62, .62, .4); d = min(d, (length(q) - 1.) * .45); }
  else { for (int i = 0; i < 7; i++) { float k = float(i), x = (k / 6. - .5) * 2.7; d = min(d, length((p - vec3(x, (R(k) - .5) * .22, 0.)) * vec3(.42, 2.6 + R(k + 5.), 1.)) - .26); } }
  return d;
}
float dens(vec3 p){
  float d = shape(p); if (d > .35) return 0.;
  vec3 q = p + seed * 3.17; float big = wor(q * 2.1) * .55 + wor(q * 4.6) * .28 + wor(q * 9.5) * .14, f = fbm(q * 7.);
  if (kind > 1.5) { float s = fbm(q * vec3(1.6, 5., 2.)); return clamp((-d - .02 + (s - .5) * .75) * 3.2, 0., 1.) * .5; }
  float v = -d + (big - .42) * .42 + (f - .5) * .13;
  v *= smoothstep(-.62, -.44, p.y + (f - .5) * .12); // the flat base
  return clamp(v * 9., 0., 1.);
}
void main(){
  vec2 uv = (gl_FragCoord.xy / cell * 2. - 1.) * vec2(2., 1.);
  vec3 sun = normalize(vec3(.62, .62, .36)); float T = 1., Ls = 0., La = 0., Lb = 0.; const int N = 96; float dz = 2.2 / float(N);
  float j = h3(vec3(gl_FragCoord.xy, seed)) ;
  for (int i = 0; i < N; i++) { vec3 p = vec3(uv, 1.1 - (float(i) + j) * dz); float d = dens(p); if (d > .003) {
    float sh = 0.; for (int k = 1; k <= 7; k++) sh += dens(p + sun * float(k) * .075) * .075; float up = 0.; for (int k = 1; k <= 4; k++) up += dens(p + vec3(0., 1., .25) * float(k) * .13) * .13;
    float beer = exp(-sh * 17.), l = mix(beer, exp(-sh * 4.) * .5, .38) , a = 1. - exp(-d * dz * 34.);
    Ls += T * a * l; La += T * a * exp(-up * 3.6); Lb += T * a * exp(-sh * 26.) * (1. - d); T *= 1. - a; if (T < .01) break; } }
  float A = 1. - T, k = max(A, .001); vec2 e = smoothstep(vec2(1.98, .99), vec2(1.8, .9), abs(uv)); A *= e.x * e.y;
  o = vec4(clamp(Ls / k * 1.05, 0., 1.), clamp(La / k, 0., 1.), clamp(Lb / k * 1.6, 0., 1.), A);
}`;
(async () => {
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  const url = await p.evaluate(({ FS, W, H, COLS, ROWS }) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false }), sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }')); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const all = new Uint8Array(W * COLS * H * ROWS * 4), px = new Uint8Array(W * H * 4), S = [[1, 0], [2, 0], [5, 0], [8, 0], [3, 1], [6, 1], [4, 2], [9, 2]];
    g.uniform2f(g.getUniformLocation(pr, 'cell'), W, H);
    S.forEach(([seed, kind], i) => { g.uniform1f(g.getUniformLocation(pr, 'seed'), seed); g.uniform1f(g.getUniformLocation(pr, 'kind'), kind); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); const cx = i % COLS, cy = (i / COLS) | 0; for (let y = 0; y < H; y++) all.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), ((cy * H + y) * W * COLS + cx * W) * 4); });
    let s = ''; for (let i = 0; i < all.length; i += 32768) s += String.fromCharCode.apply(null, all.subarray(i, i + 32768)); return btoa(s); // raw RGBA: a 2D canvas would premultiply and lose the thin edges
  }, { FS, W, H, COLS, ROWS });
  fs.writeFileSync(process.argv[2], Buffer.from(url, 'base64')); console.log('raw RGBA', W * COLS, 'x', H * ROWS); await b.close();
})();

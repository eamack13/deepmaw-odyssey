// One WebGL canvas and renderer for every 3D view (the Nexus in 3D, Iron Tide…), under the 2D canvas.
// The 2D canvas stays on top as a transparent layer for the HUD, dialogue and panels.
import { begin, common } from './pace';
import * as THREE from 'three';

// Every pixel asked every lamp for its light, even lamps too far off to reach it. A lamp out of range now costs one comparison.
{ const C = THREE.ShaderChunk as Record<string, string>, k = 'lights_fragment_begin', b = '\t\tRE_Direct( directLight,'; if (C[k].includes(b)) C[k] = C[k].split(b).join('\t\tif ( directLight.visible ) RE_Direct( directLight,'); else console.warn('three.js moved its lamps: see gl.ts'); }

let shared: { canvas: HTMLCanvasElement; renderer: THREE.WebGLRenderer } | null = null;
export function getGL() {
  if (shared) return shared;
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  canvas.style.cssText = 'display:none;position:fixed;inset:0;width:100vw;height:100vh;';
  document.body.insertBefore(canvas, document.body.firstChild);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  shared = { canvas, renderer };
  // a graphics chip inside the processor: begin a step down, and let the pace find out whether it can do more
  if (/intel|iris|uhd graphics|radeon\(tm\) graphics|vega \d|adreno|mali/i.test(gpu().name)) begin(0.85, 1); else if (gpu().none) begin(0.5, 2);
  return shared;
}
/** the graphics card's name, and whether the browser is doing without one (then every 3D world crawls, whatever we do) */
let card: { name: string; none: boolean } | null = null;
export function gpu() {
  if (card) return card; const c = getGL().renderer.getContext(), x = c.getExtension('WEBGL_debug_renderer_info'), name = String(c.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : c.RENDERER) ?? '');
  return card = { name, none: /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name) };
}
/** z-onecolour: the scenery goes grey; names, signs and prompts are on the other canvas and keep their colour */
let grey = false;
export function greyGL(on: boolean) { if (on === grey) return; grey = on; getGL().canvas.style.filter = on ? 'saturate(0.06) contrast(1.06)' : ''; }
/** the same, where people are about: the picture just drawn goes grey, and then `keep` is drawn again over it in its own colours */
const KEEP = 5; let grab: { t: THREE.FramebufferTexture; s: THREE.Scene; c: THREE.Camera; lit: WeakSet<THREE.Object3D> } | null = null;
export function greyPass(scene: THREE.Scene, cam: THREE.Camera, keep: (THREE.Object3D | null | undefined)[]) {
  const R = getGL().renderer, z = R.getDrawingBufferSize(new THREE.Vector2());
  if (!grab || grab.t.image.width !== z.x || grab.t.image.height !== z.y) {
    grab?.t.dispose(); const t = new THREE.FramebufferTexture(z.x, z.y), s = new THREE.Scene();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { m: { value: t } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D m; void main() { vec3 c = texture2D(m, v).rgb; float l = dot(c, vec3(0.3, 0.55, 0.15)); gl_FragColor = vec4(mix(vec3(l), c, 0.05), 1.0); }' }));
    q.frustumCulled = false; s.add(q); grab = { t, s, c: new THREE.Camera(), lit: new WeakSet() };
  }
  if (!grab.lit.has(scene)) { grab.lit.add(scene); scene.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(KEEP); }); }
  R.copyFramebufferToTexture(grab.t); const bg = scene.background, ac = R.autoClear, sm = R.shadowMap.autoUpdate, mask = cam.layers.mask; R.autoClear = false; R.shadowMap.autoUpdate = false; R.render(grab.s, grab.c);
  for (const k of keep) k?.traverse((o) => o.layers.enable(KEEP)); scene.background = null; cam.layers.set(KEEP); R.render(scene, cam);
  cam.layers.mask = mask; scene.background = bg; R.autoClear = ac; R.shadowMap.autoUpdate = sm;
}
export function showGL(on: boolean) { getGL().canvas.style.display = on ? 'block' : 'none'; }
/**
 * How many pixels are drawn for each one of the window's, one way. What a laptop's graphics chip can fill does not grow with the
 * window, so there is a most: 0.9, 1.7 and 5 million pixels a frame on Low, Medium and High. A big window is drawn a little softer, not slower.
 */
export function density(quality: 'low' | 'medium' | 'high', w: number, h: number, dpr: number, scale = 1) {
  const most = Math.sqrt((quality === 'low' ? 0.9e6 : quality === 'high' ? 5e6 : 1.7e6) / Math.max(1, w * h));
  return Math.min(most, quality === 'low' ? Math.max(0.6, 0.5 / scale) : quality === 'high' ? Math.min(2, dpr) : Math.min(1.25, dpr));
}
/** Size the renderer to the window at the quality's pixel ratio; returns the aspect ratio. */
export function sizeGL(quality: 'low' | 'medium' | 'high', scale = common.scale): number {
  const { renderer } = getGL();
  const pr = scale * density(quality, innerWidth, innerHeight, devicePixelRatio || 1, scale);
  if (Math.abs(renderer.getPixelRatio() - pr) > 1e-4) renderer.setPixelRatio(pr);
  const w = innerWidth, h = innerHeight, size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) renderer.setSize(w, h, false);
  return w / h;
}
/** Draw a scene whose shadows are redrawn every second frame only (every fourth on a machine that cannot keep up): nobody sees a shadow lag by a sixtieth of a second, and it is up to half the work */
const turn = new WeakMap<THREE.Scene, number>();
export function drawHalfShade(scene: THREE.Scene, cam: THREE.Camera, sun: THREE.DirectionalLight | THREE.SpotLight, p = common) {
  const R = getGL().renderer, sm = R.shadowMap, n = (turn.get(scene) ?? 0) + 1; turn.set(scene, n); sm.autoUpdate = false; if (n < 4 || !sun.shadow.map || n % (p.ease ? 4 : 2) === 0) sm.needsUpdate = true;
  R.render(scene, cam); sm.autoUpdate = true;
}
/** Clear the 2D canvas so the 3D view shows through it. */
export function clear2D(ctx: CanvasRenderingContext2D) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }

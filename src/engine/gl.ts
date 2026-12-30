// One WebGL canvas and renderer for every 3D view (the Nexus in 3D, Iron Tide…), under the 2D canvas.
// The 2D canvas stays on top as a transparent layer for the HUD, dialogue and panels.
import * as THREE from 'three';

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
  return shared;
}
/** z-onecolour: the scenery goes grey; names, signs and prompts are on the other canvas and keep their colour */
let grey = false;
export function greyGL(on: boolean) { if (on === grey) return; grey = on; getGL().canvas.style.filter = on ? 'saturate(0.06) contrast(1.06)' : ''; }
export function showGL(on: boolean) { getGL().canvas.style.display = on ? 'block' : 'none'; }
/** Size the renderer to the window at the quality's pixel ratio; returns the aspect ratio. */
export function sizeGL(quality: 'low' | 'medium' | 'high', scale = 1): number {
  const { renderer } = getGL();
  const pr = scale * (quality === 'low' ? Math.max(0.6, 0.5 / scale) : quality === 'high' ? Math.min(2, devicePixelRatio || 1) : Math.min(1.25, devicePixelRatio || 1));
  if (Math.abs(renderer.getPixelRatio() - pr) > 1e-4) renderer.setPixelRatio(pr);
  const w = innerWidth, h = innerHeight, size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) renderer.setSize(w, h, false);
  return w / h;
}
/** Clear the 2D canvas so the 3D view shows through it. */
export function clear2D(ctx: CanvasRenderingContext2D) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }

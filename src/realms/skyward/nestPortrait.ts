// Small pictures of the Nest Defense's towers and creatures for the 2D cards: each model is rendered once, off screen.
import * as THREE from 'three';
import { getGL } from '../../engine/gl';
import { buildNest, hasNest, loadNest, nestModel } from './nestModels';

const N = 192, cache = new Map<string, HTMLCanvasElement>();
let P: { scene: THREE.Scene; cam: THREE.OrthographicCamera; rt: THREE.WebGLRenderTarget; buf: Uint8Array } | null = null;
const LUT = Uint8Array.from({ length: 256 }, (_, i) => { const v = i / 255; return Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); });

/** the picture of a model, or null while it is still loading */
export function nestPortrait(name: string): HTMLCanvasElement | null {
  const had = cache.get(name); if (had) return had;
  if (!hasNest(name)) { void loadNest(name).catch(() => {}); return null; }
  if (!P) {
    const scene = new THREE.Scene(), k = new THREE.DirectionalLight(0xfff0d8, 2.7), r = new THREE.DirectionalLight(0xbfdcff, 1.3); k.position.set(3, 5, 4); r.position.set(-3, 2, -4); scene.add(new THREE.HemisphereLight(0xe6f4ff, 0xc8a880, 1.6), k, r);
    P = { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000), rt: new THREE.WebGLRenderTarget(N, N, { samples: 4 }), buf: new Uint8Array(N * N * 4) };
  }
  const p = P, { obj } = buildNest(nestModel(name)), { renderer } = getGL(); obj.rotation.y = 0.45; p.scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), r = Math.max(s.y * 0.94 + s.z * 0.18, s.x, 24) * 0.54;
  Object.assign(p.cam, { left: -r, right: r, top: r, bottom: -r }); p.cam.updateProjectionMatrix(); p.cam.position.set(c.x, c.y + 300, c.z + 800); p.cam.lookAt(c);
  const old = renderer.getRenderTarget(), a = renderer.getClearAlpha();
  renderer.setRenderTarget(p.rt); renderer.setClearAlpha(0); renderer.clear(); renderer.render(p.scene, p.cam); renderer.readRenderTargetPixels(p.rt, 0, 0, N, N, p.buf); renderer.setRenderTarget(old); renderer.setClearAlpha(a);
  p.scene.remove(obj);
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const img = new ImageData(N, N), d = img.data;
  for (let y = 0; y < N; y++) for (let x = 0, i = (N - 1 - y) * N * 4, j = y * N * 4; x < N; x++, i += 4, j += 4) { const al = p.buf[i + 3], q = al ? 255 / al : 0; for (let k2 = 0; k2 < 3; k2++) d[j + k2] = LUT[Math.min(255, Math.round(p.buf[i + k2] * q))]; d[j + 3] = al; }
  cv.getContext('2d')!.putImageData(img, 0, 0); cache.set(name, cv); return cv;
}

const dark = new Map<string, HTMLCanvasElement>();
/** only its outline: something you have not met yet */
export function nestShadow(name: string): HTMLCanvasElement | null {
  const had = dark.get(name); if (had) return had; const p = nestPortrait(name); if (!p) return null;
  const c = document.createElement('canvas'); c.width = p.width; c.height = p.height; const x = c.getContext('2d')!; x.drawImage(p, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#8a7c92'; x.fillRect(0, 0, c.width, c.height); dark.set(name, c); return c;
}

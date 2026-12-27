// The craft and its pilot as a picture for the 2D panels: rendered in 3D off screen, on a slow turntable.
import * as THREE from 'three';
import { getGL } from '../../engine/gl';
import { buildCraft, scarfT } from './flight3d';
import type { Rig } from './skyModels';

const SIZE = 512;
let P: { scene: THREE.Scene; cam: THREE.PerspectiveCamera; rt: THREE.WebGLRenderTarget; cv: HTMLCanvasElement; img: ImageData; buf: Uint8Array; craft: THREE.Group | null; key: string; last: number } | null = null;

export function craftPortrait(tier: number, morph: number, t: number): HTMLCanvasElement {
  if (!P) {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20), cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
    scene.add(new THREE.HemisphereLight(0xe6f4ff, 0xc8a880, 1.7)); const k = new THREE.DirectionalLight(0xfff0d8, 2.6); k.position.set(2, 4, 4); const r = new THREE.DirectionalLight(0xbfdcff, 1.4); r.position.set(-3, 2, -4); scene.add(k, r);
    cam.position.set(0, 1.0, 3.3); cam.lookAt(0, 0.1, 0);
    const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    P = { scene, cam, rt, cv, img: new ImageData(SIZE, SIZE), buf: new Uint8Array(SIZE * SIZE * 4), craft: null, key: '', last: -1 };
  }
  const p = P, key = tier + ':' + morph;
  if (key !== p.key) { if (p.craft) p.scene.remove(p.craft); p.craft = buildCraft(tier, morph).g; p.scene.add(p.craft); p.key = key; p.last = -1; }
  if (p.last >= 0 && t >= p.last && t - p.last < 1 / 20) return p.cv; // 20 pictures a second is plenty for a slow turn
  const dt = p.last < 0 ? 0 : Math.min(0.1, t - p.last); p.last = t; scarfT.value = t;
  (p.craft!.userData.rig as Rig | undefined)?.update(dt);
  p.craft!.rotation.set(0.12, -0.55 + Math.sin(t * 0.5) * 0.5, 0.1 + Math.sin(t * 1.1) * 0.04); p.craft!.position.y = Math.sin(t * 1.4) * 0.03;
  const { renderer } = getGL(), old = renderer.getRenderTarget(), a = renderer.getClearAlpha();
  renderer.setRenderTarget(p.rt); renderer.setClearAlpha(0); renderer.clear(); renderer.render(p.scene, p.cam); renderer.readRenderTargetPixels(p.rt, 0, 0, SIZE, SIZE, p.buf); renderer.setRenderTarget(old); renderer.setClearAlpha(a);
  // a render target holds linear, premultiplied, upside-down pixels: put them right for the 2D canvas
  const d = p.img.data; for (let y = 0; y < SIZE; y++) for (let x = 0, i = (SIZE - 1 - y) * SIZE * 4, j = y * SIZE * 4; x < SIZE; x++, i += 4, j += 4) { const al = p.buf[i + 3]; d[j] = LUT[p.buf[i]]; d[j + 1] = LUT[p.buf[i + 1]]; d[j + 2] = LUT[p.buf[i + 2]]; d[j + 3] = al; }
  p.cv.getContext('2d')!.putImageData(p.img, 0, 0); return p.cv;
}
/** a filmic lift from linear light to the screen (the renderer only tone-maps what goes straight to the canvas) */
const LUT = Uint8Array.from({ length: 256 }, (_, i) => { const v = i / 255; return Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); });

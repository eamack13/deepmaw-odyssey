// Third-party CC0 models (docs/assets.md), loaded once, recoloured per world, cloned or instanced.
// Packs live in src/assets/models/<pack>/<name>.glb; Kenney "colormap" packs get the world's recoloured swatch map
// (src/assets/textures/kenney/<pack>-<look>.png); the Nature Kit uses material colours, mapped per look in code.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const GLBS = import.meta.glob('../assets/models/*/*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const MAPS = import.meta.glob('../assets/textures/kenney/*.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export type Look = 'nexus' | 'iron';

const texLoader = new THREE.TextureLoader();
const mapCache = new Map<string, THREE.Texture>();
function swatch(pack: string, look: Look) {
  const k = `${pack}-${look}`; let t = mapCache.get(k);
  if (!t) {
    const url = Object.entries(MAPS).find(([p]) => p.endsWith(`/${k}.png`))?.[1];
    if (!url) return null;
    t = texLoader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.magFilter = THREE.NearestFilter; mapCache.set(k, t);
  }
  return t;
}
/** Nature Kit materials by role, per look: realistic greens and barks for Iron Tide, the drowned palette for the Nexus */
const NATURE: Record<Look, Record<string, number>> = {
  iron: { leaf: 0x3d5a2a, leafDark: 0x2c4422, bark: 0x5a4632, rock: 0x77746e, dirt: 0x6a5a44, flower: 0xb04a3a, other: 0x8a8070 },
  nexus: { leaf: 0x2a4a40, leafDark: 0x1e3630, bark: 0x3a2e30, rock: 0x4a4456, dirt: 0x3a3040, flower: 0x7a2f4a, other: 0x4a4456 },
};
function natureRole(m: THREE.MeshStandardMaterial) {
  const n = (m.name || '').toLowerCase(), c = m.color, hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl);
  if (n.includes('leaf') || n.includes('grass') || n.includes('green')) return hsl.l < 0.3 ? 'leafDark' : 'leaf';
  if (n.includes('wood') || n.includes('bark') || n.includes('trunk')) return 'bark';
  if (n.includes('stone') || n.includes('rock') || n.includes('cliff')) return 'rock';
  if (n.includes('dirt') || n.includes('sand')) return 'dirt';
  if (n.includes('flower') || n.includes('red') || n.includes('purple') || n.includes('yellow')) return 'flower';
  if (hsl.h > 0.2 && hsl.h < 0.45 && hsl.s > 0.2) return 'leaf';
  if (hsl.s < 0.15) return 'rock';
  return hsl.h < 0.12 ? 'bark' : 'other';
}

const cache = new Map<string, Promise<THREE.Object3D>>();
/** a template (don't add it to a scene; clone it, or instance it) */
export function loadKit(pack: string, name: string, look: Look): Promise<THREE.Object3D> {
  const key = `${pack}/${name}/${look}`;
  let p = cache.get(key);
  if (!p) {
    const url = Object.entries(GLBS).find(([k]) => k.endsWith(`/${pack}/${name}.glb`))?.[1];
    if (!url) return Promise.reject(new Error(`no model ${pack}/${name}`));
    const mgr = new THREE.LoadingManager();
    const sw = swatch(pack, look);
    // the pack's own colormap is never loaded: point it at our recoloured one (or an empty pixel)
    mgr.setURLModifier((u) => (u.includes('colormap') ? (Object.entries(MAPS).find(([k2]) => k2.endsWith(`/${pack}-${look}.png`))?.[1] ?? u) : u));
    const mats = new Map<THREE.Material, THREE.Material>();
    p = new GLTFLoader(mgr).loadAsync(url).then((g) => {
      g.scene.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh) return;
        m.castShadow = true; m.receiveShadow = true;
        const src = m.material as THREE.MeshStandardMaterial;
        let out = mats.get(src);
        if (!out) {
          if (sw) out = new THREE.MeshStandardMaterial({ map: sw, roughness: look === 'iron' ? 0.85 : 0.6, metalness: 0.05 });
          else { const role = natureRole(src); out = new THREE.MeshStandardMaterial({ color: NATURE[look][role] ?? NATURE[look].other, roughness: role === 'rock' ? 0.9 : 0.8, flatShading: true }); out.name = role; }
          mats.set(src, out);
        }
        m.material = out;
      });
      return g.scene;
    });
    cache.set(key, p);
  }
  return p;
}

/** clone a model into a parent once it has loaded */
export function placeKit(parent: THREE.Object3D, pack: string, name: string, look: Look, x: number, y: number, z: number, rotY = 0, scale = 1, then?: (o: THREE.Object3D) => void) {
  return loadKit(pack, name, look).then((tpl) => { const o = tpl.clone(); o.position.set(x, y, z); o.rotation.y = rotY; o.scale.setScalar(scale); parent.add(o); then?.(o); return o; }).catch((e) => { console.warn(String(e)); return null; });
}

/**
 * Instance a model many times (trees, rocks, grass): one InstancedMesh per sub-mesh, with per-instance colour
 * variation so a forest never looks copy-pasted. Returns a group to add to the scene.
 */
export async function instanceKit(pack: string, name: string, look: Look, mats: THREE.Matrix4[], o: { shadows?: boolean; vary?: number; seed?: number } = {}) {
  const tpl = await loadKit(pack, name, look), grp = new THREE.Group();
  if (!mats.length) return grp;
  tpl.updateMatrixWorld(true);
  let r = (o.seed ?? 1) >>> 0; const rnd = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  const cols = mats.map(() => 1 - (o.vary ?? 0.15) + rnd() * (o.vary ?? 0.15) * 2);
  tpl.traverse((c) => {
    const m = c as THREE.Mesh; if (!m.isMesh) return;
    const geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld);
    const im = new THREE.InstancedMesh(geo, m.material as THREE.Material, mats.length);
    mats.forEach((mx, i) => { im.setMatrixAt(i, mx); im.setColorAt(i, new THREE.Color(cols[i], cols[i] * (0.97 + (i % 3) * 0.015), cols[i] * 0.98)); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = o.shadows ?? true; im.receiveShadow = true; im.computeBoundingSphere();
    grp.add(im);
  });
  return grp;
}

// Third-party CC0 assets for the 3D Nexus (logged in docs/assets.md). Every file here was resized and recoloured to
// the Nexus palette before it was committed (docs/art-direction.md §1). The Lighthouse never uses any of them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import plazaC from '../../assets/textures/plaza-cobble_color.jpg?url';
import plazaN from '../../assets/textures/plaza-cobble_normal.jpg?url';
import plazaR from '../../assets/textures/plaza-cobble_rough.jpg?url';
import alleyC from '../../assets/textures/alley-cobble_color.jpg?url';
import alleyN from '../../assets/textures/alley-cobble_normal.jpg?url';
import plankC from '../../assets/textures/wet-planks_color.jpg?url';
import plankN from '../../assets/textures/wet-planks_normal.jpg?url';
import metalC from '../../assets/textures/patina-metal_color.jpg?url';
import metalN from '../../assets/textures/patina-metal_normal.jpg?url';
import castleMap from '../../assets/textures/castle-colormap.png?url';

const GLB = import.meta.glob('../../assets/models/castle/*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

const loader = new THREE.TextureLoader();
const texCache = new Map<string, THREE.Texture>();
function tex(url: string, srgb: boolean) {
  let t = texCache.get(url);
  if (!t) { t = loader.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; texCache.set(url, t); }
  return t;
}

/** Materials built from the processed ambientCG textures. Each call returns a fresh material sharing textures. */
export const A = {
  /** the main plaza: Paving Stones 046, wet (low roughness, a little metal so puddle light reads) */
  plazaCobble: () => new THREE.MeshStandardMaterial({ map: tex(plazaC, true), normalMap: tex(plazaN, false), normalScale: new THREE.Vector2(1.1, 1.1), roughnessMap: tex(plazaR, false), roughness: 0.62, metalness: 0.16, color: 0xd8d0e8 }),
  /** alleys, the niche and Lantern Court: Paving Stones 151 */
  alleyCobble: () => new THREE.MeshStandardMaterial({ map: tex(alleyC, true), normalMap: tex(alleyN, false), roughness: 0.5, metalness: 0.14, color: 0xd0c8e0 }),
  /** piers, walkways, the plank bridge: Planks 037 A */
  planks: () => new THREE.MeshStandardMaterial({ map: tex(plankC, true), normalMap: tex(plankN, false), roughness: 0.6, metalness: 0.05, color: 0xe0d8e0 }),
  /** verdigris railings and gates: Metal 063 */
  patina: () => new THREE.MeshStandardMaterial({ map: tex(metalC, true), normalMap: tex(metalN, false), roughness: 0.45, metalness: 0.7, color: 0x9aa8a8 }),
};

// ---------------------------------------------------------------- Kenney Castle Kit (geometry only, recoloured)
let kitMat: THREE.MeshStandardMaterial | null = null;
function castleMat() {
  if (!kitMat) { const t = tex(castleMap, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.NearestFilter; t.flipY = false; kitMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.58, metalness: 0.12, flatShading: false }); }
  return kitMat;
}
const glbCache = new Map<string, Promise<THREE.Object3D>>();
/** Load one Castle Kit piece by name (e.g. 'wall-doorway'); resolves to a template to clone. */
export function castlePiece(name: string): Promise<THREE.Object3D> {
  let p = glbCache.get(name);
  if (!p) {
    const url = Object.entries(GLB).find(([k]) => k.endsWith('/' + name + '.glb'))?.[1];
    if (!url) return Promise.reject(new Error('no castle piece ' + name));
    const mgr = new THREE.LoadingManager();
    mgr.setURLModifier((u) => (u.includes('colormap.png') ? castleMap : u));
    p = new GLTFLoader(mgr).loadAsync(url).then((g) => {
      g.scene.traverse((o: THREE.Object3D) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = castleMat(); m.castShadow = m.receiveShadow = true; } });
      return g.scene;
    });
    glbCache.set(name, p);
  }
  return p;
}
/** Place a clone of a Castle Kit piece once it loads. */
export function placeCastle(parent: THREE.Object3D, name: string, x: number, y: number, z: number, rotY = 0, sx = 1, sy = sx, sz = sx, onPlaced?: (o: THREE.Object3D) => void) {
  return castlePiece(name).then((tpl) => { const o = tpl.clone(); o.position.set(x, y, z); o.rotation.y = rotY; o.scale.set(sx, sy, sz); parent.add(o); onPlaced?.(o); return o; }).catch((e) => { console.warn(e); return null; });
}

// Third-party CC0 assets for the 3D Nexus (logged in docs/assets.md). Every file here was resized and recoloured to
// the Nexus palette before it was committed (docs/art-direction.md §1). The Lighthouse never uses any of them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import plazaC from '../../../assets/textures/plaza-cobble_color.jpg?url';
import plazaN from '../../../assets/textures/plaza-cobble_normal.jpg?url';
import plazaR from '../../../assets/textures/plaza-cobble_rough.jpg?url';
import alleyC from '../../../assets/textures/alley-cobble_color.jpg?url';
import alleyN from '../../../assets/textures/alley-cobble_normal.jpg?url';
import plankC from '../../../assets/textures/wet-planks_color.jpg?url';
import plankN from '../../../assets/textures/wet-planks_normal.jpg?url';
import metalC from '../../../assets/textures/patina-metal_color.jpg?url';
import metalN from '../../../assets/textures/patina-metal_normal.jpg?url';
import castleMap from '../../../assets/textures/castle-colormap.png?url';

const GLB = import.meta.glob('../../../assets/models/castle/*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

const loader = new THREE.TextureLoader();
const texCache = new Map<string, THREE.Texture>();
function tex(url: string, srgb: boolean) {
  let t = texCache.get(url);
  if (!t) { t = loader.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; texCache.set(url, t); }
  return t;
}

/**
 * Procedural weathering in world space, so tiled textures never look repeated: low-frequency colour drift,
 * darker grime patches, wetter (glossier) patches, and a little moss in the low spots. Costs a few ALU ops.
 */
export function weather(m: THREE.MeshStandardMaterial, o: { grime?: number; moss?: number; wet?: number; scale?: number } = {}) {
  const grime = o.grime ?? 0.35, moss = o.moss ?? 0.25, wet = o.wet ?? 0.5, sc = o.scale ?? 1;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWPos;
float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1, 0)), f.x), mix(wHash(i + vec2(0, 1)), wHash(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
vec2 wp = (vWPos.xz + vWPos.y * 0.37) * ${(0.09 * sc).toFixed(3)};
float n1 = wNoise(wp) * 0.6 + wNoise(wp * 3.1) * 0.3 + wNoise(wp * 9.7) * 0.1;
float n2 = wNoise(wp * 1.7 + 17.0);
diffuseColor.rgb *= mix(1.0 - ${grime.toFixed(2)}, 1.0 + ${(grime * 0.4).toFixed(2)}, n1);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.10, 0.08), smoothstep(0.62, 0.85, n2) * ${moss.toFixed(2)});`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor *= mix(1.0 - ${wet.toFixed(2)}, 1.15, smoothstep(0.3, 0.7, n1));`);
  };
  m.customProgramCacheKey = () => `weather-${grime}-${moss}-${wet}-${sc}`;
  return m;
}

/** Materials built from the processed ambientCG textures. Each call returns a fresh material sharing textures. */
export const A = {
  /** the main plaza: Paving Stones 046, damp (25% less shine than the first pass, Overhaul #1 §2.5; the puddles stay glossy) */
  plazaCobble: () => weather(new THREE.MeshStandardMaterial({ map: tex(plazaC, true), normalMap: tex(plazaN, false), normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: tex(plazaR, false), roughness: 1.15, metalness: 0, color: 0xf2e6f0 }), { grime: 0.4, moss: 0.2, wet: 0.42 }),
  /** alleys, the niche and Lantern Court: Paving Stones 151 */
  alleyCobble: () => weather(new THREE.MeshStandardMaterial({ map: tex(alleyC, true), normalMap: tex(alleyN, false), roughness: 0.62, metalness: 0.09, color: 0xd0c8e0 }), { grime: 0.45, moss: 0.4, wet: 0.38, scale: 1.6 }),
  /** piers, walkways, the plank bridge: Planks 037 A */
  planks: () => weather(new THREE.MeshStandardMaterial({ map: tex(plankC, true), normalMap: tex(plankN, false), roughness: 0.68, metalness: 0.04, color: 0xe0d8e0 }), { grime: 0.35, moss: 0.3, wet: 0.3, scale: 2 }),
  /** verdigris railings and gates: Metal 063 */
  patina: () => new THREE.MeshStandardMaterial({ map: tex(metalC, true), normalMap: tex(metalN, false), roughness: 0.45, metalness: 0.7, color: 0x9aa8a8 }),
};

// ---------------------------------------------------------------- Kenney Castle Kit (geometry only, recoloured)
let kitMat: THREE.MeshStandardMaterial | null = null;
function castleMat() {
  if (!kitMat) { const t = tex(castleMap, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.NearestFilter; t.flipY = false; kitMat = weather(new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(1.55, 1.5, 1.6), roughness: 0.68, metalness: 0.08, flatShading: false }), { grime: 0.45, moss: 0.35, wet: 0.34, scale: 2.2 }); }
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
/** every placement still loading (the plaza merges static pieces once they're all in) */
export const castleLoads: Promise<unknown>[] = [];
export function placeCastle(parent: THREE.Object3D, name: string, x: number, y: number, z: number, rotY = 0, sx = 1, sy = sx, sz = sx, onPlaced?: (o: THREE.Object3D) => void) {
  const p = castlePiece(name).then((tpl) => { const o = tpl.clone(); o.position.set(x, y, z); o.rotation.y = rotY; o.scale.set(sx, sy, sz); parent.add(o); onPlaced?.(o); return o; }).catch((e) => { console.warn(e); return null; });
  castleLoads.push(p); return p;
}

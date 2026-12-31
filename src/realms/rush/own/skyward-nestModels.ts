// The Nest Defense's own models (tools/assets/nest_models.py): towers, creatures and landmarks sculpted in code.
// Each file is a small tree of named pieces with a pivot, coloured and shaded per vertex, sharing five materials.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const URLS = import.meta.glob('../../../assets/models/nest/*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export type MatName = 'matte' | 'gloss' | 'metal' | 'glow' | 'glass';
export interface Piece { name: string; parent: number; at: THREE.Vector3; meshes: { geo: THREE.BufferGeometry; mat: MatName }[] }
export interface NestModel { name: string; pieces: Piece[]; height: number; radius: number }

/** a soft light along the edges, so a creature or tower stands clear of the ground behind it */
function rim(m: THREE.MeshStandardMaterial, k: number) {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float rimK = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6); outgoingLight += (diffuseColor.rgb * 0.75 + vec3(0.06, 0.07, 0.09)) * rimK * ${k.toFixed(2)};\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rim' + k; return m;
}
const makeMats = (): Record<MatName, THREE.Material> => ({
  matte: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), 0.7),
  gloss: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24 }), 0.6),
  metal: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.62 }), 0.5),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7) }),
  glass: rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, transparent: true, opacity: 0.86, depthWrite: false }), 1.6),
});
export const NEST_MATS = makeMats();
/** the same five for the herd, which draws every copy of a piece at once (a material that switches between the two recompiles) */
export const HERD_MATS = makeMats();

const ready = new Map<string, NestModel>(), pending = new Map<string, Promise<NestModel>>();
export const nestNames = () => Object.keys(URLS).map((k) => k.split('/').pop()!.replace('.glb', ''));
/** a model that has already been loaded (loadNest) */
export function nestModel(name: string): NestModel { const m = ready.get(name); if (!m) throw new Error('nest model not loaded: ' + name); return m; }
export function hasNest(name: string) { return ready.has(name); }
export function loadNest(name: string): Promise<NestModel> {
  let p = pending.get(name);
  if (!p) {
    const url = Object.entries(URLS).find(([k]) => k.endsWith(`/${name}.glb`))?.[1];
    if (!url) return Promise.reject(new Error('no nest model ' + name));
    p = new GLTFLoader().loadAsync(url).then((g) => {
      const pieces: Piece[] = [], box = new THREE.Box3();
      const walk = (o: THREE.Object3D, parent: number, base: THREE.Vector3) => {
        for (const c of o.children) {
          if ((c as THREE.Mesh).isMesh) { // the 16-bit positions, brought back to layout units around the piece's pivot
            const m = c as THREE.Mesh, src = m.geometry.getAttribute('position'), a = new Float32Array(src.count * 3), geo = m.geometry.clone();
            for (let i = 0; i < src.count; i++) { a[i * 3] = src.getX(i) * m.scale.x + m.position.x; a[i * 3 + 1] = src.getY(i) * m.scale.y + m.position.y; a[i * 3 + 2] = src.getZ(i) * m.scale.z + m.position.z; }
            geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); geo.computeBoundingBox(); geo.computeBoundingSphere(); geo.userData.shared = true;
            pieces[parent].meshes.push({ geo, mat: ((m.material as THREE.Material).name || 'matte') as MatName }); box.union(geo.boundingBox!.clone().translate(base));
          } else { pieces.push({ name: c.name, parent, at: c.position.clone(), meshes: [] }); walk(c, pieces.length - 1, base.clone().add(c.position)); }
        }
      };
      const root = g.scene.getObjectByName('root') ?? g.scene; walk(root, -1, new THREE.Vector3());
      const m: NestModel = { name, pieces, height: box.max.y, radius: Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z) };
      ready.set(name, m); return m;
    });
    pending.set(name, p);
  }
  return p;
}

/** one copy of a model as ordinary meshes; its moving pieces are found by name in `parts` */
export function buildNest(m: NestModel): { obj: THREE.Group; parts: Record<string, THREE.Object3D> } {
  const obj = new THREE.Group(), nodes: THREE.Object3D[] = [], parts: Record<string, THREE.Object3D> = {};
  for (const p of m.pieces) {
    const o = new THREE.Group(); o.name = p.name; o.position.copy(p.at); nodes.push(o); parts[p.name] = o; (p.parent < 0 ? obj : nodes[p.parent]).add(o);
    for (const q of p.meshes) { const x = new THREE.Mesh(q.geo, NEST_MATS[q.mat]); x.castShadow = q.mat !== 'glow' && q.mat !== 'glass'; x.receiveShadow = q.mat === 'matte' || q.mat === 'gloss'; if (q.mat === 'glass') x.renderOrder = 3; o.add(x); }
  }
  return { obj, parts };
}

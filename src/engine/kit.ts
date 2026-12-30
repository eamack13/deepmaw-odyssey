// Third-party CC0 models (docs/assets.md), loaded once, recoloured per world, cloned or instanced.
// Packs live in src/assets/models/<pack>/<name>.glb; Kenney "colormap" packs get the world's recoloured swatch map
// (src/assets/textures/kenney/<pack>-<look>.png); the Nature Kit uses material colours, mapped per look in code.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const GLBS = import.meta.glob('../assets/models/*/*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const MAPS = import.meta.glob('../assets/textures/kenney/*.png', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const QTEX = import.meta.glob(['../assets/textures/qv/*', '../assets/textures/qp/*'], { query: '?url', import: 'default', eager: true }) as Record<string, string>;
/** Quaternius megakits share trim-sheet texture sets; our recoloured copies are bound by material name */
const QMAT: Record<string, { set: string; pack: 'qv' | 'qp'; orm?: boolean; rough?: boolean; normal?: boolean; tint?: number }> = {
  MI_Brick: { set: 'Brick', pack: 'qv', rough: true, normal: true }, MI_Plaster: { set: 'Plaster', pack: 'qv', orm: true, normal: true },
  MI_RockTrim: { set: 'RockTrim', pack: 'qv', orm: true, normal: true }, MI_RoundTiles: { set: 'RoundTiles', pack: 'qv', rough: true, normal: true },
  MI_UnevenBrick: { set: 'UnevenBrick', pack: 'qv', rough: true, normal: true }, MI_WoodTrim: { set: 'WoodTrim', pack: 'qv', rough: true, normal: true },
  MI_WoodTrim_Wear: { set: 'WoodTrim', pack: 'qv', rough: true, normal: true }, MI_MetalOrnaments: { set: 'MetalOrnaments', pack: 'qv', rough: true },
  MI_Trim_Furniture: { set: 'Trim_Furniture', pack: 'qp', orm: true, normal: true }, MI_Trim_Metal: { set: 'Trim_Metal', pack: 'qp', orm: true, normal: true },
  MI_Trim_Metal_Vertex: { set: 'Trim_Metal', pack: 'qp', orm: true, normal: true }, MI_Trim_Props: { set: 'Trim_Props', pack: 'qp', orm: true, normal: true },
  MI_Trim_Props_Vertex: { set: 'Trim_Props', pack: 'qp', orm: true, normal: true }, MI_Trim_Cloth: { set: 'Trim_Cloth', pack: 'qp', orm: true, normal: true },
  MI_Banner: { set: 'Trim_Cloth', pack: 'qp', orm: true, normal: true, tint: 0xb04050 },
};
function qtex(pack: string, file: string, srgb: boolean) {
  const url = Object.entries(QTEX).find(([k]) => k.endsWith(`/${pack}/${file}`))?.[1]; if (!url) return null;
  let t = mapCache.get(url); if (!t) { t = texLoader.load(url); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; mapCache.set(url, t); }
  return t;
}
function quaternius(src: THREE.MeshStandardMaterial, hasVColor: boolean): THREE.Material {
  const d = QMAT[src.name];
  if (src.name === 'MI_WindowGlass') return new THREE.MeshStandardMaterial({ color: 0x2a2030, emissive: 0xffb060, emissiveIntensity: 0.25, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.85 });
  if (src.name === 'MI_Vine') return new THREE.MeshStandardMaterial({ map: qtex('qv', 'VineLeaf.png', true), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85, color: 0xb8c8b8 });
  if (src.name === 'MI_Page_Empty') return new THREE.MeshStandardMaterial({ color: 0xc8b8a0, roughness: 0.9 });
  if (!d) return new THREE.MeshStandardMaterial({ color: 0x4a4456, roughness: 0.8 });
  const m = new THREE.MeshStandardMaterial({ map: qtex(d.pack, `${d.set}_color.jpg`, true), roughness: 1, metalness: d.orm ? 1 : 0, vertexColors: hasVColor && src.name.endsWith('_Vertex') });
  const n = d.normal ? qtex(d.pack, `${d.set}_normal.jpg`, false) : null; if (n) m.normalMap = n;
  if (d.orm) { const o = qtex(d.pack, `${d.set}_orm.jpg`, false); if (o) { m.roughnessMap = o; m.metalnessMap = o; m.aoMap = o; } }
  else if (d.rough) { const r = qtex(d.pack, `${d.set}_roughness.jpg`, false); if (r) m.roughnessMap = r; m.roughness = 1; }
  if (d.tint) m.color.setHex(d.tint);
  m.name = src.name;
  return m;
}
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
const SHARED = new Map<string, THREE.Material>();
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
          // one shared material per (pack family, material, look): pieces from different files can then merge into one draw call
          if (pack === 'qv' || pack === 'qp') { const vc = !!m.geometry.getAttribute('color'), k = `q|${src.name}|${vc}`; out = SHARED.get(k) ?? quaternius(src, vc); SHARED.set(k, out); }
          else if (sw) { const k = `sw|${pack}|${look}`; out = SHARED.get(k) ?? new THREE.MeshStandardMaterial({ map: sw, roughness: look === 'iron' ? 0.85 : 0.6, metalness: 0.05 }); SHARED.set(k, out); }
          else { const role = natureRole(src), k = `n|${look}|${role}`; out = SHARED.get(k) ?? Object.assign(new THREE.MeshStandardMaterial({ color: NATURE[look][role] ?? NATURE[look].other, roughness: role === 'rock' ? 0.9 : 0.8, flatShading: true }), { name: role }); SHARED.set(k, out); }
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

/** corners that triangles share stay shared: the graphics card then works out each one once */
export function indexed(g: THREE.BufferGeometry) { if (!g.index) g.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: g.getAttribute('position').count }, (_, i) => i), 1)); return g; }
/** how far off a thing this wide (metres) with this many triangles is worth drawing; 0: always. A cup is not seen from across the square; a cart is */
export const seenTo = (wide: number, tris: number) => (wide < 0.9 ? 24 : wide < 2 ? 42 : wide < 3.4 && tris > 500 ? 60 : 0);
export interface KitPart { pack: string; name: string; m: THREE.Matrix4 }
/**
 * Kit-bash many pieces into a few meshes: every piece's sub-meshes are transformed into place and merged per material,
 * so a whole street of modular houses costs a handful of draw calls. Collision is added separately by the caller.
 */
export async function mergeKit(parts: KitPart[], look: Look, o: { shadows?: boolean; /** by squares of twenty-two metres, the small things apart, so that a crowded street is only drawn where you look */ cells?: boolean; /** leave out what is smaller than this, metres: for things that are only ever seen from far off */ least?: number } = {}) {
  const tpls = new Map<string, THREE.Object3D>();
  await Promise.all([...new Set(parts.map((p) => `${p.pack}/${p.name}`))].map(async (k) => {
    const [pack, name] = k.split('/');
    try { const t = await loadKit(pack, name, look); t.updateMatrixWorld(true); tpls.set(k, t); } catch (e) { console.warn(String(e)); }
  }));
  const buckets = new Map<string, { mat: THREE.Material; small: number; geos: THREE.BufferGeometry[] }>();
  const mx = new THREE.Matrix4();
  for (const p of parts) {
    const t = tpls.get(`${p.pack}/${p.name}`); if (!t) continue;
    t.traverse((c) => {
      const m = c as THREE.Mesh; if (!m.isMesh) return;
      const g = indexed(m.geometry.clone());
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a);
      g.morphAttributes = {}; g.clearGroups();
      mx.multiplyMatrices(p.m, m.matrixWorld); g.applyMatrix4(mx);
      g.computeBoundingBox(); const q = g.boundingBox!, wide = q.getSize(new THREE.Vector3()).length(); if (o.least && wide < o.least) return; const small = o.cells ? seenTo(wide, g.index!.count / 3) : 0;
      const mat = m.material as THREE.Material, key = (o.cells ? `${small}|${Math.round((q.min.x + q.max.x) / 44)},${Math.round((q.min.z + q.max.z) / 44)}|` : '') + mat.uuid + '|' + Object.keys(g.attributes).sort().join(',');
      let b = buckets.get(key); if (!b) { b = { mat, small, geos: [] }; buckets.set(key, b); }
      b.geos.push(g);
    });
  }
  const grp = new THREE.Group();
  for (const b of buckets.values()) {
    const g = mergeGeometries(b.geos, false); if (!g) continue;
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, b.mat); mesh.castShadow = o.shadows ?? true; mesh.receiveShadow = true; mesh.userData.small = b.small; grp.add(mesh);
  }
  return grp;
}
/** a placement matrix: translate, then turn about y, then scale */
export function at(x: number, y: number, z: number, rotY = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(sx, sy, sz));
}

const STONE = new Map<string, THREE.MeshStandardMaterial>();
/** A material from one of the Quaternius village texture sets (tileable brick, plaster, the rock trim sheet), for
 *  hand-built shapes that sit beside the kit pieces: shrines, curbs, quay walls. UVs are set per shape (see texBox). */
export function stoneMat(set: 'Brick' | 'UnevenBrick' | 'RockTrim' | 'Plaster' | 'WoodTrim', tint = 0xffffff) {
  const k = `${set}|${tint}`; let m = STONE.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ map: qtex('qv', `${set}_color.jpg`, true), normalMap: qtex('qv', `${set}_normal.jpg`, false), roughness: 0.88, metalness: 0, color: tint });
    const r = qtex('qv', `${set}_roughness.jpg`, false); if (r) m.roughnessMap = r;
    STONE.set(k, m);
  }
  return m;
}
/** A box whose UVs tile the texture at `per` metres a tile (or, with `band`, squeeze v into one strip of a trim sheet). */
export function texBox(w: number, h: number, d: number, mat: THREE.Material, o: { per?: number; band?: [number, number] } = {}) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv') as THREE.BufferAttribute, per = o.per ?? 2;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i, [fu, fv] = dims[f];
    uv.setX(k, uv.getX(k) * fu / per);
    uv.setY(k, o.band ? o.band[0] + uv.getY(k) * (o.band[1] - o.band[0]) : uv.getY(k) * fv / per);
  }
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

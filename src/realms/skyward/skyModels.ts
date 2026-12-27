// Skyward's CC0 models (docs/assets.md): loaded once, cloned per use. Every model comes back facing +z, standing on
// y = 0, `size` units tall (or long), with its walk/idle/swim clips ready to play.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const URLS = import.meta.glob('../../assets/models/sky/*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const cache = new Map<string, Promise<GLTF>>();
export function loadSky(name: string): Promise<GLTF> {
  let p = cache.get(name);
  if (!p) {
    const url = Object.entries(URLS).find(([k]) => k.endsWith(`/${name}.glb`))?.[1];
    if (!url) return Promise.reject(new Error('no sky model ' + name));
    p = new GLTFLoader().loadAsync(url).then((g) => {
      g.scene.traverse((o) => {
        const m = o as THREE.Mesh; if (!m.isMesh) return; m.userData.shared = true; // cached: scenes must not dispose it
        m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
        // plain standard materials: the exporter's "physical" ones cost more, and stopped drawing in a second scene
        const plain = (q: THREE.Material) => { const x = q as THREE.MeshStandardMaterial; if (x.map) { x.map.magFilter = THREE.LinearFilter; x.map.minFilter = THREE.LinearMipmapLinearFilter; x.map.anisotropy = 4; x.map.needsUpdate = true; } return new THREE.MeshStandardMaterial({ name: x.name, color: x.color, map: x.map, normalMap: x.normalMap, emissive: x.emissive, emissiveMap: x.emissiveMap, vertexColors: x.vertexColors, side: x.side, roughness: 0.75 }); };
        m.material = Array.isArray(m.material) ? m.material.map(plain) : plain(m.material);
      });
      return g;
    });
    cache.set(name, p);
  }
  return p;
}

export type Clip = 'idle' | 'walk' | 'swim' | 'fast' | 'attack';
const CLIPS: Record<Clip, RegExp> = { idle: /^idle$|Swimming_Normal$/, walk: /^walk$|Swimming_Normal$/, swim: /^swim$|Swimming_Normal$/, fast: /Swimming_Fast$|^swim$|^walk$/, attack: /Attack$|^walk$/ };
/** a recolour: replaces a material (by name), e.g. the faceless grey ones, or the hero's teal */
export type Tint = (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial;

/** One animated creature. Move and turn `group`; call update(dt) each frame. */
export class Rig {
  readonly group = new THREE.Group();
  readonly body: THREE.Object3D;
  private mixer: THREE.AnimationMixer; private acts = new Map<Clip, THREE.AnimationAction>(); private cur: Clip | null = null;
  constructor(g: GLTF, size: number, by: 'height' | 'length', tint?: Tint) {
    this.body = clone(g.scene); this.mixer = new THREE.AnimationMixer(this.body);
    if (tint) this.body.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map((x) => tint(x as THREE.MeshStandardMaterial)) : tint(m.material as THREE.MeshStandardMaterial); });
    for (const k of Object.keys(CLIPS) as Clip[]) { const c = g.animations.find((a) => CLIPS[k].test(a.name)); if (c) this.acts.set(k, this.mixer.clipAction(c)); }
    this.play('idle'); this.mixer.update(0.01);
    // measure in the posed state: a rig's rest pose can be flat (the crab's is)
    this.body.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(this.body, true), d = b.getSize(new THREE.Vector3()), s = size / Math.max(1e-3, by === 'height' ? d.y : Math.max(d.x, d.z)), c = b.getCenter(new THREE.Vector3());
    this.body.scale.multiplyScalar(s); this.body.position.set(-c.x * s, -b.min.y * s, -c.z * s);
    this.group.add(this.body); this.mixer.update(Math.random() * 2);
  }
  play(k: Clip, speed = 1) {
    const a = this.acts.get(k); if (!a) return;
    a.timeScale = speed; if (this.cur === k) return;
    const old = this.cur && this.acts.get(this.cur); this.cur = k;
    if (old === a) return;
    a.reset().play(); if (old) old.crossFadeTo(a, 0.2, false);
  }
  update(dt: number) { this.mixer.update(dt); }
}
export async function makeRig(name: string, size: number, by: 'height' | 'length' = 'height', tint?: Tint) { return new Rig(await loadSky(name), size, by, tint); }

/** A still prop as one merged-looking clone, `size` units in its largest dimension, standing on the ground. */
export async function makeProp(name: string, size: number): Promise<THREE.Group> {
  const g = await loadSky(name), o = g.scene.clone(true), grp = new THREE.Group();
  const b = new THREE.Box3().setFromObject(o), d = b.getSize(new THREE.Vector3()), s = size / Math.max(d.x, d.y, d.z), c = b.getCenter(new THREE.Vector3());
  o.scale.multiplyScalar(s); o.position.set(-c.x * s, -b.min.y * s, -c.z * s);
  grp.add(o); return grp;
}

/** the grey ones: a penguin's shape, no markings, no face */
const GREY = new THREE.MeshStandardMaterial({ color: 0x8c8c96, roughness: 0.9 });
export const greyTint: Tint = () => GREY;
/** the hero before the feathers: the little fish from the Deep, in teal */
const tealCache = new Map<string, THREE.MeshStandardMaterial>();
export const tealTint: Tint = (m) => {
  let t = tealCache.get(m.name);
  if (!t) { t = m.clone(); const h = { h: 0, s: 0, l: 0 }; t.color.getHSL(h); if (h.s > 0.25) t.color.setHSL(0.49, 0.6, Math.min(0.55, h.l * 1.6 + 0.1)); tealCache.set(m.name, t); }
  return t;
};

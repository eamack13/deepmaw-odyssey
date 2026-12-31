// The people of Vey, rebuilt (Overhaul #1 §3, Feedback #3): a rigged Quaternius Universal Base Character (CC0) with
// its own face and skin, dressed in code (a woven coat, leather boots, a coat skirt, scarf, cape, props on bones),
// with a CC0 hairstyle rebound to the same skeleton and tinted, animated with the Universal Animation Library.
// One model type for every named character; each gets a spec from docs/story.md (look and voice sheets).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import bodyFUrl from '../../assets/models/char/body_f.glb?url';
import animUrl from '../../assets/models/char/anims.glb?url';
import hairSimpleUrl from '../../assets/models/char/hair_simpleparted.glb?url';
import hairLongUrl from '../../assets/models/char/hair_long.glb?url';
import hairBunsUrl from '../../assets/models/char/hair_buns.glb?url';
import skinUrl from '../../assets/textures/char/skin_f.jpg?url';
import skinNUrl from '../../assets/textures/char/skin_f_normal.jpg?url';
import hair1Url from '../../assets/textures/char/hair.jpg?url';
import hair2Url from '../../assets/textures/char/hair2.jpg?url';
import eyeUrl from '../../assets/textures/char/eye.jpg?url';
import { softTex } from './kit3d';
import { canvasTex, smoothSuit, brassRough, mergePerBone } from './diverModel';

export interface PersonSpec {
  hair: 'simpleparted' | 'long' | 'buns';
  hairColor: string;
  coat: string; coatTrim: string; boots: string;
  /** a long coat or robe below the waist: length (m) and flare */
  skirt?: { length: number; flare: number; color?: string; open?: number }; // open: the front gap of an open coat, in radians
  trousers?: string; // legs in their own cloth (otherwise the coat runs down the legs)
  belt?: string; buttons?: boolean; // a belt with a brass buckle; a double row of brass buttons
  scarf?: string; cape?: string;
  helmetUnderArm?: boolean; lantern?: boolean; wideHat?: string;
  /** the Painter: a brush in hand, and a smear of paint where the face should be */
  brush?: boolean; smudge?: string;
  /** the Bureau's round hat, the same for everyone */
  bowler?: string;
  /** a naval officer's cap: a plain band and a peak, no badge */
  cap?: string;
  /** a yellow-day hat for people who go out in boats; a tall one for people who don't; a flat one for people who run errands */
  souwester?: string; topHat?: string; flatCap?: string;
  /** carried up over the head. Only in recordings (crowd.ts): it follows the hand */ umbrella?: boolean;
  /** an overcoat cut straight from the shoulder: no waist */
  box?: boolean;
  /** Mother Brine: layered shawls, and Mortimer the crab on her shoulder */
  shawls?: string[]; crab?: boolean;
  /** breadth: 1 is the base body */
  girth?: number;
  scale?: number;
}

const L = new THREE.TextureLoader();
const tex = (u: string, srgb: boolean, flip = false) => { const t = L.load(u); t.flipY = flip; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const HAIR: Record<PersonSpec['hair'], string> = { simpleparted: hairSimpleUrl, long: hairLongUrl, buns: hairBunsUrl };
let shared: Promise<{ body: THREE.Object3D; clips: THREE.AnimationClip[]; hair: Record<string, THREE.Object3D> }> | null = null;
function loadShared() {
  if (!shared) {
    const g = new GLTFLoader();
    shared = Promise.all([g.loadAsync(bodyFUrl), g.loadAsync(animUrl), ...Object.values(HAIR).map((u) => g.loadAsync(u))]).then(([b, a, ...hs]) => {
      const clips = a.animations.map((c) => { const k = c.clone(); k.tracks = k.tracks.filter((t) => t.name.endsWith('.quaternion') || t.name === 'pelvis.position'); return k; });
      const keys = Object.keys(HAIR); const hair: Record<string, THREE.Object3D> = {}; hs.forEach((h, i) => (hair[keys[i]] = h.scene));
      return { body: b.scene, clips, hair };
    });
  }
  return shared;
}
/** woven wool: a fine weave with slight streaks, greyscale (tinted by the material colour) */
function woolTex() {
  return canvasTex(256, 256, (g, R) => {
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) { g.fillStyle = `rgba(0,0,0,${0.06 + R() * 0.06})`; g.fillRect(0, y, 256, 1); }
    for (let x = 0; x < 256; x += 2) { g.fillStyle = `rgba(255,255,255,${0.04 + R() * 0.05})`; g.fillRect(x, 0, 1, 256); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${0.04 + R() * 0.05})`; g.fillRect(R() * 256, 0, 1 + R() * 2, 256); }
  }, 21);
}

/** how far forward a coat's front stands at (x, y) in the bind pose: flat across, rounding away to the arms and up to the throat */
export function chestFront(x: number, y: number) {
  if (y < 1.12 || y > 1.46 || Math.abs(x) > 0.17) return Infinity; // the arms are held out at this height in the bind pose: leave them alone
  const c = y < 1.3 ? 0.1 : 0.1 - ((y - 1.3) / 0.16) ** 1.6 * 0.062;
  return c - (Math.abs(x) / 0.17) ** 2.4 * 0.05;
}

export class PersonModel {
  readonly group = new THREE.Group();
  ready = false;
  readonly loaded: Promise<void>;
  private mixer!: THREE.AnimationMixer;
  private idle!: THREE.AnimationAction; private talk!: THREE.AnimationAction; private talking = false; private talkK = 0;
  private hanging: THREE.Object3D[] = []; private still: [THREE.Object3D, THREE.Quaternion][] = [];
  private posture: { b: THREE.Object3D; rest: THREE.Quaternion; raw: THREE.Quaternion }[] = [];
  private skin!: THREE.MeshStandardMaterial; private clips: THREE.AnimationClip[] = [];
  private lanternFlame: THREE.Sprite | null = null; private claw: THREE.Group | null = null;
  private t = Math.random() * 10;
  constructor(readonly spec: PersonSpec, readonly id: string) { this.loaded = this.build(); }

  private async build() {
    const sh = await loadShared(), sp = this.spec;
    // a fresh skinned copy of the shared body (SkeletonUtils-style clone: rebinding by bone name)
    const root = clone(sh.body) as THREE.Object3D; root.updateMatrixWorld(true);
    const bone = (n: string) => root.getObjectByName(n) as THREE.Bone;
    const skinMat = new THREE.MeshStandardMaterial({ map: tex(skinUrl, true), normalMap: tex(skinNUrl, false), roughness: 0.62, color: 0xf0e6ea });
    this.skin = skinMat; this.clips = sh.clips;
    const wool = woolTex();
    const coatMat = new THREE.MeshStandardMaterial({ map: wool, color: sp.coat, roughness: 0.88, name: 'coat' }); wool.repeat.set(4, 4);
    const bootMat = new THREE.MeshStandardMaterial({ color: sp.boots, roughness: 0.45, metalness: 0.05, envMapIntensity: 1.3 });
    let body: THREE.SkinnedMesh | null = null;
    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      const mn = (m.material as THREE.Material).name;
      if (mn === 'MI_Eyes') { m.material = new THREE.MeshStandardMaterial({ map: tex(eyeUrl, true), roughness: 0.2 }); return; }
      if (mn.startsWith('MI_Hair')) { m.material = new THREE.MeshStandardMaterial({ map: tex(hair2Url, true), color: sp.hairColor, roughness: 0.7 }); return; }
      body = m;
    });
    if (body) {
      const m = body as THREE.SkinnedMesh, geo = m.geometry.index ? m.geometry : m.geometry; m.geometry = geo.clone();
      const g = m.geometry, J = g.getAttribute('skinIndex') as THREE.BufferAttribute, W = g.getAttribute('skinWeight') as THREE.BufferAttribute;
      const bones = m.skeleton.bones.map((b) => b.name), pos = g.getAttribute('position') as THREE.BufferAttribute, nor = g.getAttribute('normal') as THREE.BufferAttribute;
      const region = new Uint8Array(pos.count); // 0 skin, 1 coat, 2 boots
      for (let i = 0; i < pos.count; i++) {
        let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w > bw) { bw = w; best = J.getComponent(i, k); } }
        const bn = bones[best] || '';
        region[i] = /Head|hand|index|middle|ring|pinky|thumb/.test(bn) || (bn === 'neck_01' && pos.getY(i) > 1.5) ? 0 : /foot|ball|calf/.test(bn) ? 2 : sp.trousers && /thigh/.test(bn) ? 3 : 1;
      }
      // cloth: smoothed and loosened a little (no sculpted muscle reading through a wool coat)
      // a modest, tailored front (Feedback #6): the base sculpt's chest is drawn in to one plane, as heavy wool wears it
      for (let i = 0; i < pos.count; i++) { if (region[i] !== 1) continue; const z = pos.getZ(i), f = chestFront(pos.getX(i), pos.getY(i)); if (z > f) pos.setZ(i, f + (z - f) * 0.15); }
      if (sp.box) for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (region[i] !== 1 || y < 0.9 || y > 1.36 || Math.abs(x) > 0.24) continue;
        const k = Math.min(1, (y - 0.9) / 0.08) * Math.min(1, (1.36 - y) / 0.12), e = Math.hypot(x / 0.172, z / 0.128); if (e > 0.05 && e < 1) { pos.setX(i, x * (1 + (1 / e - 1) * k)); pos.setZ(i, z * (1 + (1 / e - 1) * k)); } }
      else for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (region[i] !== 1 || y < 0.92 || y > 1.3 || Math.abs(x) > 0.2) continue; // heavy cloth goes straight across the hollows of a waist
        const up = Math.min(1, Math.max(0, (y - 1.06) / 0.2)), k = Math.min(1, (y - 0.92) / 0.06) * Math.min(1, (1.3 - y) / 0.1), e = Math.hypot(x / (0.142 + up * 0.014), z / (0.114 + up * 0.008)); if (e > 0.05 && e < 1) { pos.setX(i, x * (1 + (1 / e - 1) * k)); pos.setZ(i, z * (1 + (1 / e - 1) * k)); } }
      smoothSuit(g, (i) => region[i] !== 0, 12);
      for (let i = 0; i < pos.count; i++) if (region[i] !== 0) { const puff = region[i] === 2 ? 0.008 : 0.014; pos.setXYZ(i, pos.getX(i) + nor.getX(i) * puff, pos.getY(i) + nor.getY(i) * puff, pos.getZ(i) + nor.getZ(i) * puff); }
      pos.needsUpdate = true;
      // split the triangles into material groups by region
      const idx = g.index!, tris: number[][] = [[], [], [], []];
      for (let t = 0; t < idx.count; t += 3) { const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2); const rs = [region[a], region[b], region[c]]; const r = rs.every((v) => v === 0) ? 0 : rs.includes(2) ? 2 : rs.includes(3) ? 3 : 1; tris[r].push(a, b, c); }
      g.setIndex(tris.flat()); g.clearGroups();
      let at0 = 0; tris.forEach((tr, k) => { g.addGroup(at0, tr.length, k); at0 += tr.length; });
      const legMat = new THREE.MeshStandardMaterial({ map: wool, color: sp.trousers ?? sp.coat, roughness: 0.9 });
      m.material = [skinMat, coatMat, bootMat, legMat];
    }
    // hair: the CC0 hairstyle is skinned to the same rig: rebind it to this body's bones by name
    const hsrc = sh.hair[sp.hair];
    hsrc.traverse((o) => {
      const hm = o as THREE.SkinnedMesh; if (!hm.isSkinnedMesh) return;
      const h = new THREE.SkinnedMesh(hm.geometry, new THREE.MeshStandardMaterial({ map: tex(sp.hair === 'simpleparted' ? hair1Url : hair2Url, true), color: sp.hairColor, roughness: 0.65 }));
      const bones = hm.skeleton.bones.map((b) => bone(b.name)).filter(Boolean);
      if (bones.length !== hm.skeleton.bones.length) return;
      root.add(h); h.bind(new THREE.Skeleton(bones, hm.skeleton.boneInverses), hm.bindMatrix.clone());
      h.castShadow = true; h.frustumCulled = false;
    });
    // attachments, placed in the bind pose (world) and carried by their bones
    const attach = (b: THREE.Object3D, o: THREE.Object3D, w: THREE.Matrix4) => { b.updateMatrixWorld(true); b.matrixWorld.clone().invert().multiply(w).decompose(o.position, o.quaternion, o.scale); b.add(o); o.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).castShadow = true; }); };
    const W = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    const held: [THREE.Object3D, string, number, number][] = []; // carried things: [object, hand, how far it hangs below the hand, turn]
    const trim = new THREE.MeshStandardMaterial({ color: sp.coatTrim, roughness: 0.4, metalness: 0.6, envMapIntensity: 1.6 });
    if (sp.skirt) { // the long coat below the waist: an open, flared skirt hung from the hips, with a trim hem
      const gap = sp.skirt.open ?? 0, th0 = gap / 2, thL = Math.PI * 2 - gap; // three.js measures theta from +z: the gap faces front
      // cloth, not a lampshade: it's gathered at the waist, goes out over the hips and hangs in folds that deepen towards the hem
      const { length: LEN, flare: FL } = sp.skirt, deep = gap ? 0.011 : 0.034, rim = (a: number, u0: number) => { const u = Math.min(1, Math.max(0, u0));
        const side = Math.sin(a) ** 2, hips = (0.012 + 0.066 * side) * Math.exp(-(((u * LEN - 0.12) / 0.13) ** 2)), bell = gap ? u : 0.62 * u + 0.38 * Math.sin((u * Math.PI) / 2), n = Math.cos(a * 11 + 1.1 * Math.sin(a * 2 + 0.6)) * 0.62 + Math.cos(a * 7 + 2.1) * 0.38, edge = gap ? Math.min(1, Math.max(0, Math.min(a - th0, th0 + thL - a) / 0.5)) : 1; return 0.17 + FL * bell + hips + deep * edge * u ** 1.15 * (n > 0 ? n ** 0.75 : n);
      };
      const NA = 110, NR = 14, sg = new THREE.CylinderGeometry(1, 1, LEN, NA, NR, true, th0, thL), sp0 = sg.getAttribute('position') as THREE.BufferAttribute; for (let k = 0; k < sp0.count; k++) { const a = th0 + ((k % (NA + 1)) / NA) * thL, u = 0.5 - sp0.getY(k) / LEN, r = rim(a, u); sp0.setXYZ(k, Math.sin(a) * r, sp0.getY(k), Math.cos(a) * r); }
      sg.computeVertexNormals(); if (!gap) { const N = sg.getAttribute('normal') as THREE.BufferAttribute, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let r = 0; r <= NR; r++) { const a = r * (NA + 1), b = a + NA; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } } // no seam down the front
      const sk = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: wool, color: sp.skirt.color ?? sp.coat, roughness: 0.88, side: THREE.DoubleSide, name: sp.skirt.color ? '' : 'coat' })); sk.scale.set(1, 1, gap ? 0.94 : 0.86);
      const line = (f: (k: number) => THREE.Vector3, n: number, r: number, closed = false) => sk.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, k) => f(k / (closed ? n : n - 1))), closed), n * 2, r, 5, closed), trim)), at = (a: number, u: number) => new THREE.Vector3(Math.sin(a) * rim(a, u), LEN * (0.5 - u), Math.cos(a) * rim(a, u));
      line((k) => at(th0 + k * thL, 1), 84, 0.0095, !gap); if (gap) for (const a of [th0, th0 + thL]) line((k) => at(a, k), 8, 0.009);
      if (gap) { const sash = new THREE.Mesh(new THREE.LatheGeometry([[0.15, 0.075], [0.176, 0.06], [0.188, 0.02], [0.194, -0.03], [0.19, -0.05], [0.17, -0.055]].map(([x, y]) => new THREE.Vector2(x, y)), 40), new THREE.MeshStandardMaterial({ map: wool, color: sp.skirt.color ?? sp.coat, roughness: 0.88, side: THREE.DoubleSide, name: sp.skirt.color ? '' : 'coat' })); sash.position.y = LEN / 2; sk.add(sash); } // the hem, and the open edges
      else { const band = new THREE.Mesh(new THREE.LatheGeometry([[0.166, 0.05], [0.176, 0.045], [0.181, 0.01], [0.182, -0.03], [0.174, -0.036]].map(([x, y]) => new THREE.Vector2(x, y)), 44), new THREE.MeshStandardMaterial({ map: wool, color: new THREE.Color(sp.coatTrim).lerp(new THREE.Color(sp.coat), 0.72), roughness: 0.7, side: THREE.DoubleSide })); band.position.y = LEN / 2 + 0.005; sk.add(band); }
      attach(bone('pelvis'), sk, W(0, 1.0 - sp.skirt.length / 2, -0.005));
    }
    if (sp.belt) { // a leather belt at the waist with a brass buckle
      const bm = new THREE.MeshStandardMaterial({ color: sp.belt, roughness: 0.5 }), brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3, envMapIntensity: 2 });
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.018, 6, 32), bm); belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.9, 1.7);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.012), brass); buckle.position.set(0, 0.195, 0); buckle.rotation.x = -Math.PI / 2; belt.add(buckle);
      const bg = new THREE.Group(); bg.add(belt); attach(bone('pelvis'), bg, W(0, 1.03, 0.0)); // a wrapper: attach() overwrites the object's own rotation and scale
    }
    if (sp.buttons) { // a double-breasted diving coat: two rows of brass buttons
      const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3, envMapIntensity: 2 }), geo = new THREE.SphereGeometry(0.011, 8, 6);
      for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) { const b = new THREE.Mesh(geo, brass); const y = 1.07 + k * 0.065; attach(bone(k < 2 ? 'spine_02' : 'spine_03'), b, W(sx * 0.055, y, 0.112 + k * 0.006)); }
    }
    if (sp.scarf) { // a scarf wound at the throat, one long tail falling down the back
      const sMat = new THREE.MeshStandardMaterial({ map: wool, color: sp.scarf, roughness: 0.9 });
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.03, 8, 20), sMat); wrap.rotation.x = Math.PI / 2; wrap.scale.set(1, 0.85, 1);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.03, 0, -0.06), new THREE.Vector3(0.06, -0.15, -0.12), new THREE.Vector3(0.05, -0.42, -0.14)]), 10, 0.028, 6), sMat); tail.scale.set(1.6, 1, 0.5); wrap.add(tail);
      attach(bone('neck_01'), wrap, W(0, 1.52, 0.0));
    }
    if (sp.cape) {
      const cape = new THREE.Mesh(capeCloth(), new THREE.MeshStandardMaterial({ map: wool, color: sp.cape, roughness: 0.9, side: THREE.DoubleSide }));
      const cg = new THREE.Group(); cape.position.set(0, 0.03, 0.05); cg.add(cape); attach(bone('spine_03'), cg, W(0, 1.47, -0.07)); this.hanging.push(cg); // cloth hangs straight, however the back bends
    }
    if (sp.helmetUnderArm) { // her own brass helmet: polished, never dented
      const brass = new THREE.MeshStandardMaterial({ color: 0xd6dde8, metalness: 1, roughness: 0.22, roughnessMap: brassRough(), envMapIntensity: 2.4 });
      const hg = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), brass); hg.add(dome);
      const port = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 24), new THREE.MeshStandardMaterial({ color: 0x9fb4ff, metalness: 1, roughness: 0.25 })); port.position.z = 0.145; hg.add(port);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.072, 20), new THREE.MeshStandardMaterial({ color: 0x1a2a3a, metalness: 0.4, roughness: 0.05 })); glass.position.z = 0.142; hg.add(glass);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.05, 20), brass); collar.position.y = -0.14; hg.add(collar);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 20), brass); loop.position.y = 0.175; hg.add(loop);
      held.push([hg, 'hand_l', 0.215, 0.35]);
    }
    if (sp.lantern) { // Wren's lantern: brass frame, glass, a living flame
      const lg = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.35, envMapIntensity: 2 });
      const glassM = new THREE.MeshStandardMaterial({ color: 0xffd090, emissive: 0xffa040, emissiveIntensity: 1.4, transparent: true, opacity: 0.75 });
      lg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8), glassM));
      const capM = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.06, 8), brass); capM.position.y = 0.1; lg.add(capM);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.02, 8), brass); base.position.y = -0.08; lg.add(base);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.005, 6, 16, Math.PI), brass); handle.position.y = 0.13; lg.add(handle);
      this.lanternFlame = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('glow'), color: 0xffb050, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); this.lanternFlame.scale.set(0.22, 0.26, 1); lg.add(this.lanternFlame);
      held.push([lg, 'hand_r', 0.22, 0]);
    }
    if (sp.wideHat) {
      const hm = new THREE.MeshStandardMaterial({ color: sp.wideHat, roughness: 0.8 }), hat = new THREE.Group();
      hat.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.015, 32), hm)); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 24), hm); crown.position.y = 0.07; hat.add(crown);
      attach(bone('Head'), hat, W(0, 1.735, -0.015, -0.1));
    }
    if (sp.bowler) {
      const hm = new THREE.MeshStandardMaterial({ color: sp.bowler, roughness: 0.7 }), hat = new THREE.Group();
      hat.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0.125], [0.05, 0.12], [0.085, 0.098], [0.104, 0.06], [0.108, 0.012], [0.112, 0.004], [0.15, 0.004], [0.166, 0.018], [0.168, 0.012], [0.15, -0.004], [0.1, -0.004]].map(([x, y]) => new THREE.Vector2(x, y)), 24), hm)); hat.scale.set(1, 1, 1.12);
      attach(bone('Head'), hat, W(0, 1.712, -0.012, -0.08));
    }
    if (sp.cap) { // a soft crown, wider than its band, a dark peak, a thin brass cord
      const cm = new THREE.MeshStandardMaterial({ color: sp.cap, roughness: 0.85 }), dark = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.35 }), brass = new THREE.MeshStandardMaterial({ color: 0xa8894a, metalness: 0.8, roughness: 0.4 }), cap = new THREE.Group();
      cap.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0.092], [0.07, 0.09], [0.125, 0.078], [0.137, 0.064], [0.128, 0.05], [0.106, 0.036], [0.106, -0.008]].map(([x, y]) => new THREE.Vector2(x, y)), 28), cm));
      const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.158, 0.03, 20, 1, true, -0.95, 1.9), dark); (peak.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; peak.position.y = -0.018; peak.scale.z = 1.12; cap.add(peak);
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.109, 0.0045, 6, 24, 2.0), brass); cord.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 1.0); cord.position.y = 0.004; cap.add(cord); cap.scale.set(1, 1, 1.1);
      attach(bone('Head'), cap, W(0, 1.735, -0.008, -0.06));
    }
    const lathe = (p: [number, number][], c: string, z = 1.1, n = 26) => { const m = new THREE.Mesh(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide })), g = new THREE.Group(); m.scale.z = z; g.add(m); return g; };
    if (sp.souwester) attach(bone('Head'), lathe([[0, 0.115], [0.06, 0.107], [0.1, 0.075], [0.115, 0.01], [0.15, -0.02], [0.195, -0.052], [0.19, -0.056], [0.11, -0.01]], sp.souwester, 1.28), W(0, 1.725, -0.035, -0.1));
    if (sp.topHat) attach(bone('Head'), lathe([[0, 0.25], [0.1, 0.25], [0.118, 0.24], [0.106, 0.12], [0.109, 0.01], [0.15, 0.004], [0.172, 0.018], [0.17, 0.008], [0.1, -0.006]], sp.topHat), W(0, 1.715, -0.012, -0.07));
    if (sp.flatCap) attach(bone('Head'), lathe([[0, 0.066], [0.08, 0.06], [0.128, 0.036], [0.132, 0.018], [0.108, 0], [0.104, -0.012]], sp.flatCap, 1.32), W(0, 1.735, 0.022, 0.09));
    if (sp.brush) {
      const bg = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.6 });
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.26, 6), wood); bg.add(handle);
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.03, 8), new THREE.MeshStandardMaterial({ color: 0xc8c8d0, metalness: 1, roughness: 0.3 })); ferrule.position.y = 0.14; bg.add(ferrule);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 8), new THREE.MeshStandardMaterial({ color: sp.smudge ?? 0xe86aa0, emissive: sp.smudge ?? 0xe86aa0, emissiveIntensity: 0.25 })); tip.position.y = 0.18; bg.add(tip);
      held.push([bg, 'hand_r', 0.02, 0]);
    }
    if (sp.smudge) { // a smear of paint across the face: never quite a face
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (g, R) => { g.clearRect(0, 0, 64, 64); for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${200 + R() * 55},${70 + R() * 40},${130 + R() * 40},${0.6 + R() * 0.4})`; g.lineWidth = 5 + R() * 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(4 + R() * 10, 10 + R() * 44); g.lineTo(50 + R() * 10, 12 + R() * 40); g.stroke(); } }, 3), transparent: true, alphaTest: 0.1, roughness: 0.4 }));
      attach(bone('Head'), sm, W(0, 1.675, 0.105, 0, 0, 0.15));
    }
    if (sp.shawls) sp.shawls.forEach((c, i) => { // each shawl a loose cone over the last, longer and lower toward the outside, points falling front and back
      const top = 0.1 + i * 0.012, h = 0.2 + i * 0.075, r = 0.235 + i * 0.022, geo = new THREE.CylinderGeometry(top, r, h, 36, 5, true), p = geo.getAttribute('position') as THREE.BufferAttribute;
      for (let k = 0; k < p.count; k++) { const t = 0.5 - p.getY(k) / h, a = Math.atan2(p.getX(k), p.getZ(k)), fold = 1 + Math.sin(a * 11 + i * 2) * 0.035 * t; p.setXYZ(k, p.getX(k) * fold, p.getY(k) - t * t * Math.abs(Math.cos(a)) ** 3 * (0.08 + i * 0.03), p.getZ(k) * fold); }
      geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: wool, color: c, roughness: 0.95, side: THREE.DoubleSide })); m.scale.set(1, 1, 0.72);
      const g2 = new THREE.Group(); g2.add(m); attach(bone('spine_03'), g2, W(0, 1.5 - h / 2 - i * 0.012, -0.012));
    });
    if (sp.crab) { // Mortimer: disapproves of everything
      const cg = new THREE.Group(), shell = new THREE.MeshStandardMaterial({ color: 0xd8552e, roughness: 0.45, envMapIntensity: 1.4 }), dark = new THREE.MeshStandardMaterial({ color: 0x9a3218, roughness: 0.6 }), ball = new THREE.SphereGeometry(1, 16, 12);
      const add = (mat: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, rz = 0, to: THREE.Object3D = cg) => { const m = new THREE.Mesh(ball, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz; to.add(m); return m; };
      add(shell, 0, 0.045, 0, 0.062, 0.036, 0.046); add(dark, 0, 0.032, 0.006, 0.055, 0.024, 0.043);
      for (const q of [-1, 1]) {
        add(shell, q * 0.022, 0.092, 0.03, 0.006, 0.02, 0.006); add(new THREE.MeshStandardMaterial({ color: 0xf6f0e4, roughness: 0.2 }), q * 0.022, 0.114, 0.032, 0.013, 0.013, 0.013); add(new THREE.MeshStandardMaterial({ color: 0x14100e, roughness: 0.1 }), q * 0.021, 0.113, 0.042, 0.006, 0.007, 0.005);
        add(dark, q * 0.022, 0.126, 0.034, 0.016, 0.004, 0.013, q * -0.45); // the brow
        const claw = new THREE.Group(); claw.position.set(q * 0.07, 0.05, 0.035); cg.add(claw); add(dark, 0, -0.004, 0, 0.022, 0.009, 0.009, q * 0.5, claw); add(shell, q * 0.026, 0.02, 0.012, 0.018, 0.024, 0.013, q * -0.3, claw); add(shell, q * 0.012, 0.045, 0.014, 0.005, 0.016, 0.007, q * -0.35, claw); add(shell, q * 0.036, 0.045, 0.014, 0.007, 0.018, 0.008, q * 0.15, claw); if (q > 0) this.claw = claw;
        for (let k = 0; k < 3; k++) { const l = add(dark, q * 0.066, 0.022, 0.015 - k * 0.022, 0.026, 0.006, 0.006, q * -0.6); l.rotation.y = q * (k - 1) * -0.4; }
      }
      cg.scale.setScalar(1.15); const w2 = new THREE.Group(); w2.add(cg); attach(bone('clavicle_l'), w2, W(0.155, 1.49, 0.0, 0, 0.35, -0.12));
    }
    // a hit-box for clicks and the talk prompt
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.95; Object.assign(hit.userData, { kind: 'npc', id: this.id }); this.group.add(hit);
    for (const n of ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r']) { const b = bone(n); if (b) this.posture.push({ b, rest: b.quaternion.clone(), raw: b.quaternion.clone() }); }
    // animation: a slow idle, a livelier one while talking
    this.mixer = new THREE.AnimationMixer(root);
    const clip = (n: string) => sh.clips.find((c) => c.name === n)!;
    this.idle = this.mixer.clipAction(clip('Idle_Loop')); this.talk = this.mixer.clipAction(clip('Idle_Talking_Loop'));
    this.idle.play(); this.idle.time = Math.random() * 3; this.talk.setEffectiveWeight(0).play();
    // what a hand carries is placed once the arms are down (the bind pose holds them straight out), hanging from the fingers
    this.mixer.update(0); root.updateMatrixWorld(true);
    for (const [o, h, drop, turn] of held) {
      const hb = bone(h), hp = new THREE.Vector3().setFromMatrixPosition(hb.matrixWorld), fp = new THREE.Vector3().setFromMatrixPosition((bone(h.replace('hand', 'middle_02')) ?? hb).matrixWorld);
      const w = new THREE.Group(); w.add(o); o.position.y = -drop; o.rotation.set(o === held[0]?.[0] && sp.brush ? 0.4 : 0, turn, sp.brush ? -0.3 : 0); hb.add(w);
      w.position.copy(hb.worldToLocal(fp.lerp(hp, 0.15))); if (!sp.brush) this.hanging.push(w); else w.quaternion.copy(hb.getWorldQuaternion(new THREE.Quaternion()).invert());
    }
    if (sp.helmetUnderArm) for (const n of ['clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l']) { const b = bone(n); if (b) this.still.push([b, b.quaternion.clone()]); } // the arm that carries the helmet doesn't gesture with it
    root.scale.setScalar(sp.scale ?? 1); root.scale.x *= sp.girth ?? 1; root.scale.z *= sp.girth ?? 1;
    this.group.add(root);
    { const own = new Set<THREE.Object3D>([...held.map((h) => h[0]), ...this.hanging, ...this.still.map((q) => q[0])]); if (this.claw) { let a: THREE.Object3D | null = this.claw; while (a && !(a as THREE.Bone).isBone) { own.add(a); a = a.parent; } } if (this.lanternFlame) own.add(this.lanternFlame);
      this.group.updateMatrixWorld(true); mergePerBone(this.group, own); }
    this.ready = true;
  }
  /** how sure the pose is (always 1: tested) */ get posed() { return this.idle.getEffectiveWeight() + this.talk.getEffectiveWeight(); }
  get hitBox() { return this.group.children.find((c) => c.userData.kind === 'npc') as THREE.Mesh | undefined; }

  /**
   * The whole figure, posed at `n` moments of a clip, as plain arrays: every skinned vertex and every rigid thing it wears
   * (crowd.ts draws dozens of people from one such recording, in one draw call).
   */
  bake(clips: [string, number][]) {
    this.group.updateMatrixWorld(true);
    const parts: { m: THREE.Mesh; mats: THREE.Material[]; n: number }[] = [];
    this.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m.userData as { kind?: string }).kind === 'npc') return; const mats = Array.isArray(m.material) ? m.material : [m.material]; if (mats[0].transparent) return; parts.push({ m, mats, n: m.geometry.getAttribute('position').count }); });
    const nv = parts.reduce((a, p) => a + p.n, 0), nf = clips.reduce((a, c) => a + c[1], 0), pos = new Float32Array(nv * nf * 3), col = new Float32Array(nv * 3), kind = new Float32Array(nv), uv = new Float32Array(nv * 2), idx: number[] = [];
    let base = 0;
    for (const { m, mats, n } of parts) {
      const g = m.geometry, u = g.getAttribute('uv') as THREE.BufferAttribute | undefined, ix = g.index ? g.index : null, cnt = ix ? ix.count : n;
      const groups = g.groups.length && Array.isArray(m.material) ? g.groups : [{ start: 0, count: cnt, materialIndex: 0 }];
      for (const gr of groups) { const mt = mats[gr.materialIndex ?? 0] as THREE.MeshStandardMaterial, k = mt === this.skin ? 1 : mt.name === 'coat' ? 0 : 2;
        for (let q = gr.start; q < gr.start + gr.count; q++) { const v = ix ? ix.getX(q) : q; idx.push(base + v); kind[base + v] = k; col.set(m.name === 'Eyes' ? [0.32, 0.26, 0.24] : [mt.color.r, mt.color.g, mt.color.b], (base + v) * 3); } }
      if (u) for (let v = 0; v < n; v++) uv.set([u.getX(v), u.getY(v)], (base + v) * 2);
      base += n;
    }
    const v3 = new THREE.Vector3(); let f = 0; this.mixer.stopAllAction(); const up = this.spec.umbrella ? ['upperarm_r', 'lowerarm_r', 'hand_r', 'middle_01_r'].map((n) => this.group.getObjectByName(n)!) : null;
    const aim = (b: THREE.Object3D, to: THREE.Object3D, d: THREE.Vector3) => { b.updateWorldMatrix(true, true); const a = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), c = new THREE.Vector3().setFromMatrixPosition(to.matrixWorld).sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(c, d.normalize()), w = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(q); b.quaternion.copy(b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); };
    const straight = this.hanging.map((h) => h), hand: number[] = [];
    for (const [name, count] of clips) {
      const clip = this.clips.find((c) => c.name === name)!, a = this.mixer.clipAction(clip); a.reset().setEffectiveWeight(1).play();
      for (let i = 0; i < count; i++, f++) {
        for (const p of this.posture) p.b.quaternion.copy(p.raw);
        a.time = (i / count) * clip.duration; this.mixer.update(0);
        for (const p of this.posture) { p.raw.copy(p.b.quaternion); p.b.quaternion.slerp(p.rest, 0.5); }
        if (up) { aim(up[0], up[1], new THREE.Vector3(-0.22, -0.9, 0.36)); aim(up[1], up[2], new THREE.Vector3(0.42, 0.72, 0.62)); }
        this.group.updateMatrixWorld(true); for (const h of straight) h.quaternion.copy(h.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()); if (straight.length) this.group.updateMatrixWorld(true); if (up) { const p = up[3] ? new THREE.Vector3().setFromMatrixPosition(up[3].matrixWorld) : new THREE.Vector3(); hand.push(p.x, p.y, p.z); }
        const o = f * nv * 3; let b = 0, low = Infinity;
        for (const { m, n } of parts) {
          const P = m.geometry.getAttribute('position') as THREE.BufferAttribute, sk = m as THREE.SkinnedMesh; if (sk.isSkinnedMesh) sk.skeleton.update();
          for (let v = 0; v < n; v++) { v3.fromBufferAttribute(P, v); if (sk.isSkinnedMesh) sk.applyBoneTransform(v, v3); v3.applyMatrix4(m.matrixWorld); const q = o + (b + v) * 3; pos[q] = v3.x; pos[q + 1] = v3.y; pos[q + 2] = v3.z; if (v3.y < low) low = v3.y; }
          b += n;
        }
        if (up) hand[hand.length - 2] -= low;
        for (let q = o + 1; q < o + nv * 3; q += 3) pos[q] -= low; // the lower foot always on the ground
      }
      a.stop();
    }
    return { nv, nf, pos, col, kind, uv, index: idx, skinMap: this.skin.map!, hand };
  }

  update(dt: number, talking: boolean) {
    if (!this.ready) return;
    this.t += dt;
    // two clips, always adding up to one whole pose: a skeleton that nothing drives, even for one frame, snaps to a stiff T
    this.talking = talking; this.talkK += ((talking ? 1 : 0) - this.talkK) * (1 - Math.exp(-dt * 7)); this.talk.enabled = this.idle.enabled = true; this.talk.setEffectiveWeight(this.talkK); this.idle.setEffectiveWeight(1 - this.talkK);
    for (const p of this.posture) p.b.quaternion.copy(p.raw);
    this.mixer.update(dt);
    for (const p of this.posture) { p.raw.copy(p.b.quaternion); p.b.quaternion.slerp(p.rest, 0.5); } // the library's fighter's crouch, stood up straight
    for (const [b, q] of this.still) b.quaternion.copy(q);
    if (this.hanging.length) { this.group.updateMatrixWorld(true); const up = this.group.getWorldQuaternion(new THREE.Quaternion()); for (const h of this.hanging) h.quaternion.copy(h.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(up)); } // a lantern hangs straight down
    if (this.claw) { const k = (this.t % 7) / 1.1; this.claw.rotation.z = k < 1 ? Math.sin(k * Math.PI * 4) * 0.35 * (1 - k) : 0; } // Mortimer snips at the air now and then
    if (this.lanternFlame) { const k = 0.8 + 0.2 * Math.sin(this.t * 13) * Math.sin(this.t * 7); this.lanternFlame.scale.set(0.22 * k, 0.26 * k, 1); }
  }
}

/** a cape that sits on the shoulders and hangs in folds from them, open down the front */
function capeCloth() {
  const g = new THREE.PlaneGeometry(1, 1, 56, 18), a = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { const u = a.getX(i) + 0.5, v = 0.5 - a.getY(i), sh = Math.min(1, v / 0.14), fall = Math.max(0, (v - 0.14) / 0.86), open = 0.36 + 0.2 * Math.min(1, v * 2.2), th = Math.PI * (open + u * (2 - 2 * open)), r = 0.075 + 0.118 * Math.sin((sh * Math.PI) / 2) + fall * 0.115 + Math.sin(th * 11 + Math.sin(th * 3) * 1.2) * 0.02 * fall ** 0.7, y = -0.075 * sh * sh - fall * 0.98 + Math.cos(th * 11) * 0.006 * fall; a.setXYZ(i, Math.sin(th) * r * 1.18, y, Math.cos(th) * r * 0.86 - 0.015 * sh); } g.computeVertexNormals(); return g;
}
/** the looks, from docs/story.md */
export const LOOKS: Record<string, PersonSpec> = {
  cass: { hair: 'long', hairColor: '#2a2630', coat: '#2a2e3a', coatTrim: '#9fb4ff', boots: '#18161c', skirt: { length: 0.44, flare: 0.07, open: 0.9 }, trousers: '#3a3c4c', belt: '#5a3a26', buttons: true, scarf: '#6a1f2e', helmetUnderArm: true, scale: 1.03 },
  painter: { hair: 'long', hairColor: '#0a0608', coat: '#2a1420', coatTrim: '#e86aa0', boots: '#120c10', skirt: { length: 0.98, flare: 0.21, color: '#241018' }, wideHat: '#141016', brush: true, smudge: '#e86aa0', scale: 1.08 },
  brine: { hair: 'buns', hairColor: '#cfc8bc', coat: '#3a4a3a', coatTrim: '#8a6a3a', boots: '#241a16', skirt: { length: 0.92, flare: 0.21, color: '#2e3a34' }, shawls: ['#6a5a3a', '#4a5a6a', '#6a3a4a', '#3f5a44'], crab: true, scale: 0.93, girth: 1.14 },
  mara: { hair: 'long', hairColor: '#4a6a68', coat: '#27484a', coatTrim: '#8ad0d8', boots: '#1a2224', skirt: { length: 0.98, flare: 0.24, color: '#1e3a3e' }, shawls: ['#3a6a6a', '#2c5254'], scale: 1.0 },
  clerk: { hair: 'simpleparted', hairColor: '#1c1a20', coat: '#c8c8d0', coatTrim: '#3a3840', boots: '#14121a', skirt: { length: 0.56, flare: 0.075, open: 0.3 }, trousers: '#24222c', buttons: true, box: true, bowler: '#17151c' },
  // Captain Harrow: a long naval coat kept perfectly, brass where brass should be, grey hair, and one red scarf she has never explained
  harrow: { hair: 'buns', hairColor: '#8c8c90', coat: '#26323e', coatTrim: '#a8894a', boots: '#14161a', skirt: { length: 0.62, flare: 0.09, open: 0.7 }, trousers: '#1c232b', belt: '#3a2a20', buttons: true, scarf: '#7a1f2a', cap: '#26323e', scale: 1.04 },
  hand: { hair: 'simpleparted', hairColor: '#3a3028', coat: '#3f4a50', coatTrim: '#59646c', boots: '#1a1a1c', skirt: { length: 0.3, flare: 0.05, open: 0.2 }, trousers: '#2a3036', buttons: true, box: true, lantern: true, scale: 0.99 },
  // Aster Vale: short grey hair, overalls the colour of a clear evening, ink on both hands
  aster: { hair: 'simpleparted', hairColor: '#a9a9ae', coat: '#5b76a6', coatTrim: '#e2d3ac', boots: '#2e2622', skirt: { length: 0.3, flare: 0.05, open: 0.2 }, trousers: '#46608c', belt: '#7a5638', buttons: true, scale: 0.97 },
  // people met in the rain
  shawl: { hair: 'buns', hairColor: '#6a5a48', coat: '#c8c8d0', coatTrim: '#6a5a4a', boots: '#241a16', skirt: { length: 0.94, flare: 0.2, color: '#4a4048' }, shawls: ['#9a5a48', '#b08a58'], umbrella: true, scale: 0.94, girth: 1.06 },
  oilskin: { hair: 'simpleparted', hairColor: '#8a6a40', coat: '#d0d0d0', coatTrim: '#6a6250', boots: '#2a3a34', skirt: { length: 0.5, flare: 0.13, open: 0.25 }, trousers: '#3a4048', box: true, souwester: '#d09a2c', scale: 1.0, girth: 1.08 },
  lad: { hair: 'simpleparted', hairColor: '#8a4a28', coat: '#c8c8d0', coatTrim: '#4a4438', boots: '#2a2018', skirt: { length: 0.2, flare: 0.04, open: 0.2 }, trousers: '#5a5044', scarf: '#b0483a', flatCap: '#6a5a44', buttons: true, scale: 0.82 },
  tall: { hair: 'simpleparted', hairColor: '#3a3230', coat: '#c8c8d0', coatTrim: '#5a5048', boots: '#14121a', skirt: { length: 0.72, flare: 0.17, open: 0.3 }, trousers: '#3a3840', topHat: '#2a2630', scarf: '#c8b48a', umbrella: true, buttons: true, scale: 1.07 },
  long: { hair: 'long', hairColor: '#7a3a24', coat: '#c8c8d0', coatTrim: '#8a7a5a', boots: '#2a1c18', skirt: { length: 0.8, flare: 0.17, open: 0.5 }, trousers: '#4a4650', belt: '#6a4830', scarf: '#d0a040', scale: 0.99 },
  caped: { hair: 'long', hairColor: '#c8b88a', coat: '#c8c8d0', coatTrim: '#a8894a', boots: '#201a1c', skirt: { length: 0.96, flare: 0.22 }, cape: '#5a3444', wideHat: '#4a2c38', scale: 0.98 },
  wren: { hair: 'buns', hairColor: '#1c1418', coat: '#2a2234', coatTrim: '#ffb35a', boots: '#241a16', skirt: { length: 0.78, flare: 0.2, color: '#221c2a' }, cape: '#1a1624', lantern: true, scale: 0.96 },
};

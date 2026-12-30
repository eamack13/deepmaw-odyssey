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
import { canvasTex, smoothSuit, brassRough } from './diverModel';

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

export class PersonModel {
  readonly group = new THREE.Group();
  ready = false;
  readonly loaded: Promise<void>;
  private mixer!: THREE.AnimationMixer;
  private idle!: THREE.AnimationAction; private talk!: THREE.AnimationAction; private talking = false;
  private lanternFlame: THREE.Sprite | null = null; private claw: THREE.Group | null = null;
  private t = Math.random() * 10;
  constructor(readonly spec: PersonSpec, readonly id: string) { this.loaded = this.build(); }

  private async build() {
    const sh = await loadShared(), sp = this.spec;
    // a fresh skinned copy of the shared body (SkeletonUtils-style clone: rebinding by bone name)
    const root = clone(sh.body) as THREE.Object3D; root.updateMatrixWorld(true);
    const bone = (n: string) => root.getObjectByName(n) as THREE.Bone;
    const skinMat = new THREE.MeshStandardMaterial({ map: tex(skinUrl, true), normalMap: tex(skinNUrl, false), roughness: 0.62, color: 0xf0e6ea });
    const wool = woolTex();
    const coatMat = new THREE.MeshStandardMaterial({ map: wool, color: sp.coat, roughness: 0.88 }); wool.repeat.set(4, 4);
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
    const trim = new THREE.MeshStandardMaterial({ color: sp.coatTrim, roughness: 0.4, metalness: 0.6, envMapIntensity: 1.6 });
    if (sp.skirt) { // the long coat below the waist: an open, flared skirt hung from the hips, with a trim hem
      const gap = sp.skirt.open ?? 0, th0 = gap / 2, thL = Math.PI * 2 - gap; // three.js measures theta from +z: the gap faces front
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17 + sp.skirt.flare, sp.skirt.length, 28, 4, true, th0, thL), new THREE.MeshStandardMaterial({ map: wool, color: sp.skirt.color ?? sp.coat, roughness: 0.88, side: THREE.DoubleSide }));
      sk.scale.set(1, 1, 0.82); const hem = new THREE.Mesh(new THREE.TorusGeometry(0.17 + sp.skirt.flare, 0.012, 6, 32, thL), trim); hem.rotation.set(Math.PI / 2, 0, Math.PI / 2 + th0); hem.position.y = -sp.skirt.length / 2; sk.add(hem);
      if (gap) for (const sgn of [-1, 1]) { const a = sgn * th0, edge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, sp.skirt.length, 6), trim); const rm = 0.17 + sp.skirt.flare / 2; edge.position.set(Math.sin(a) * rm, 0, Math.cos(a) * rm); edge.rotation.set(Math.cos(a) * Math.atan(sp.skirt.flare / sp.skirt.length), 0, -Math.sin(a) * Math.atan(sp.skirt.flare / sp.skirt.length)); sk.add(edge); }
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
      const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 1.05, 24, 2, true, Math.PI * 0.62, Math.PI * 0.76), new THREE.MeshStandardMaterial({ map: wool, color: sp.cape, roughness: 0.9, side: THREE.DoubleSide }));
      attach(bone('spine_03'), cape, W(0, 0.98, -0.02));
    }
    if (sp.helmetUnderArm) { // her own brass helmet: polished, never dented
      const brass = new THREE.MeshStandardMaterial({ color: 0xd6dde8, metalness: 1, roughness: 0.22, roughnessMap: brassRough(), envMapIntensity: 2.4 });
      const hg = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), brass); hg.add(dome);
      const port = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 24), new THREE.MeshStandardMaterial({ color: 0x9fb4ff, metalness: 1, roughness: 0.25 })); port.position.z = 0.145; hg.add(port);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.072, 20), new THREE.MeshStandardMaterial({ color: 0x1a2a3a, metalness: 0.4, roughness: 0.05 })); glass.position.z = 0.142; hg.add(glass);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.05, 20), brass); collar.position.y = -0.14; hg.add(collar);
      attach(bone('lowerarm_l'), hg, W(0.27, 1.02, 0.1, 0, 0.6, 0));
    }
    if (sp.lantern) { // Wren's lantern: brass frame, glass, a living flame
      const lg = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.35, envMapIntensity: 2 });
      const glassM = new THREE.MeshStandardMaterial({ color: 0xffd090, emissive: 0xffa040, emissiveIntensity: 1.4, transparent: true, opacity: 0.75 });
      lg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8), glassM));
      const capM = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.06, 8), brass); capM.position.y = 0.1; lg.add(capM);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.02, 8), brass); base.position.y = -0.08; lg.add(base);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.005, 6, 16, Math.PI), brass); handle.position.y = 0.13; lg.add(handle);
      this.lanternFlame = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffb050, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); this.lanternFlame.scale.set(0.22, 0.26, 1); lg.add(this.lanternFlame);
      attach(bone('hand_r'), lg, W(-0.27, 0.7, 0.05));
    }
    if (sp.wideHat) {
      const hm = new THREE.MeshStandardMaterial({ color: sp.wideHat, roughness: 0.8 }), hat = new THREE.Group();
      hat.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.015, 32), hm)); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 24), hm); crown.position.y = 0.07; hat.add(crown);
      attach(bone('Head'), hat, W(0, 1.735, -0.015, -0.1));
    }
    if (sp.brush) {
      const bg = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.6 });
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.26, 6), wood); bg.add(handle);
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.009, 0.03, 8), new THREE.MeshStandardMaterial({ color: 0xc8c8d0, metalness: 1, roughness: 0.3 })); ferrule.position.y = 0.14; bg.add(ferrule);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 8), new THREE.MeshStandardMaterial({ color: sp.smudge ?? 0xe86aa0, emissive: sp.smudge ?? 0xe86aa0, emissiveIntensity: 0.25 })); tip.position.y = 0.18; bg.add(tip);
      attach(bone('hand_r'), bg, W(-0.3, 0.78, 0.08, 0.3, 0, -0.5));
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
    // animation: a slow idle, a livelier one while talking
    this.mixer = new THREE.AnimationMixer(root);
    const clip = (n: string) => sh.clips.find((c) => c.name === n)!;
    this.idle = this.mixer.clipAction(clip('Idle_Loop')); this.talk = this.mixer.clipAction(clip('Idle_Talking_Loop'));
    this.idle.play(); this.idle.time = Math.random() * 3; this.talk.setEffectiveWeight(0).play();
    root.scale.setScalar(sp.scale ?? 1); root.scale.x *= sp.girth ?? 1; root.scale.z *= sp.girth ?? 1;
    this.group.add(root);
    this.ready = true;
  }
  get hitBox() { return this.group.children.find((c) => c.userData.kind === 'npc') as THREE.Mesh | undefined; }

  update(dt: number, talking: boolean) {
    if (!this.ready) return;
    this.t += dt;
    if (talking !== this.talking) { this.talking = talking; const [a, b] = talking ? [this.idle, this.talk] : [this.talk, this.idle]; b.enabled = true; /* a faded-out action switches itself off: without this nobody drives the skeleton, and it snaps to a T-pose */ b.setEffectiveTimeScale(1).setEffectiveWeight(1); a.crossFadeTo(b, 0.35, false); }
    this.mixer.update(dt);
    if (this.claw) { const k = (this.t % 7) / 1.1; this.claw.rotation.z = k < 1 ? Math.sin(k * Math.PI * 4) * 0.35 * (1 - k) : 0; } // Mortimer snips at the air now and then
    if (this.lanternFlame) { const k = 0.8 + 0.2 * Math.sin(this.t * 13) * Math.sin(this.t * 7); this.lanternFlame.scale.set(0.22 * k, 0.26 * k, 1); }
  }
}

/** the looks, from docs/story.md */
export const LOOKS: Record<string, PersonSpec> = {
  cass: { hair: 'simpleparted', hairColor: '#2a2630', coat: '#2a2e3a', coatTrim: '#9fb4ff', boots: '#18161c', skirt: { length: 0.44, flare: 0.07, open: 0.9 }, trousers: '#3a3c4c', belt: '#5a3a26', buttons: true, scarf: '#6a1f2e', helmetUnderArm: true, scale: 1.03 },
  painter: { hair: 'long', hairColor: '#0a0608', coat: '#2a1420', coatTrim: '#e86aa0', boots: '#120c10', skirt: { length: 0.98, flare: 0.3, color: '#241018' }, wideHat: '#141016', brush: true, smudge: '#e86aa0', scale: 1.08 },
  brine: { hair: 'buns', hairColor: '#cfc8bc', coat: '#3a4a3a', coatTrim: '#8a6a3a', boots: '#241a16', skirt: { length: 0.92, flare: 0.26, color: '#2e3a34' }, shawls: ['#6a5a3a', '#4a5a6a', '#6a3a4a', '#3f5a44'], crab: true, scale: 0.93, girth: 1.14 },
  mara: { hair: 'long', hairColor: '#4a6a68', coat: '#27484a', coatTrim: '#8ad0d8', boots: '#1a2224', skirt: { length: 0.98, flare: 0.24, color: '#1e3a3e' }, shawls: ['#3a6a6a', '#2c5254'], scale: 1.0 },
  wren: { hair: 'buns', hairColor: '#1c1418', coat: '#2a2234', coatTrim: '#ffb35a', boots: '#241a16', skirt: { length: 0.78, flare: 0.2, color: '#221c2a' }, cape: '#1a1624', lantern: true, scale: 0.96 },
};

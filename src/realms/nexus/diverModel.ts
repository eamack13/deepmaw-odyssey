// The Diver, rebuilt (owner request, 2026-11-29): a rigged Quaternius Universal Base Character (CC0) animated with the
// Universal Animation Library (CC0), dressed as an old deep-sea diver: a worn canvas suit, leather gloves, brass boots
// with lead soles, a riveted brass corselet with lead weights, and a bespoke round brass helmet with a glass front port,
// full of seawater, with the fish (the one who is really wearing the suit) swimming inside.
// The suit changes with the Portrait (src/portrait/spec.ts): feathers (Skyward), iron (Iron Tide), moss (the Grotto),
// salt (the Deep and the Armada).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import bodyUrl from '../../assets/models/char/body.glb?url';
import animUrl from '../../assets/models/char/anims.glb?url';
import { mulberry32 } from '../../engine/rng';

export interface DiverLook { suit: string; brass: string; fish: string; fishDark: string; belly: string; feathers: number; iron: number; moss: number; salt: number }
export const DEFAULT_LOOK: DiverLook = { suit: '#5a6a5e', brass: '#c9a24a', fish: '#3fb1c2', fishDark: '#1f5d8a', belly: '#e6f7f1', feathers: 0, iron: 0, moss: 0, salt: 0.1 };

// ---------------------------------------------------------------- procedural textures
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, R: () => number) => void, seed = 1, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g, mulberry32(seed));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** woven canvas: a light weave, darker stains, stitched repair patches, and (with salt) a white crust */
function suitTextures(salt: number) {
  const draw = (g: CanvasRenderingContext2D, R: () => number, bump: boolean) => {
    g.fillStyle = bump ? '#808080' : '#d8d2c4'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) { g.fillStyle = bump ? `rgba(0,0,0,${0.18 + R() * 0.1})` : `rgba(60,50,40,${0.06 + R() * 0.05})`; g.fillRect(0, y, 512, 1); }
    for (let x = 0; x < 512; x += 3) { g.fillStyle = bump ? `rgba(255,255,255,${0.12 + R() * 0.1})` : `rgba(255,250,240,${0.04 + R() * 0.04})`; g.fillRect(x, 0, 1, 512); }
    if (!bump) for (let i = 0; i < 40; i++) { const x = R() * 512, y = R() * 512, r = 8 + R() * 50, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(40,30,20,${0.12 + R() * 0.18})`); gr.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // repair patches with stitches
    for (let i = 0; i < 6; i++) {
      const x = R() * 460, y = R() * 460, w = 24 + R() * 40, h = 20 + R() * 36;
      g.fillStyle = bump ? 'rgba(255,255,255,0.25)' : `rgba(${150 + R() * 40},${130 + R() * 30},${100 + R() * 20},0.55)`; g.fillRect(x, y, w, h);
      g.strokeStyle = bump ? 'rgba(0,0,0,0.6)' : 'rgba(40,30,20,0.7)'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.strokeRect(x + 3, y + 3, w - 6, h - 6); g.setLineDash([]);
    }
    // salt: a white crust in drifts and speckles
    if (!bump && salt > 0.02) for (let i = 0; i < 1800 * Math.pow(salt, 1.5); i++) { const x = R() * 512, y = R() * 512, r = 0.5 + R() * (i % 40 ? 3 : 14); g.fillStyle = `rgba(245,245,238,${0.3 + R() * 0.5})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  };
  return { map: canvasTex(512, 512, (g, R) => draw(g, R, false), 11), bump: canvasTex(512, 512, (g, R) => draw(g, R, true), 11, false) };
}
/** worn brass: polished highs, darker tarnish in the hollows (roughness map), optional verdigris and rust */
export function brassRough() {
  return canvasTex(256, 256, (g, R) => {
    g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) { const x = R() * 256, y = R() * 256, r = 2 + R() * 18; g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${0.04 + R() * 0.08})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(0,0,0,${0.08 + R() * 0.1})`; g.lineWidth = 0.6; g.beginPath(); const x = R() * 256, y = R() * 256; g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 40, y + (R() - 0.5) * 8); g.stroke(); }
  }, 5, false);
}
function featherTex() {
  return canvasTex(64, 256, (g, R) => {
    g.clearRect(0, 0, 64, 256);
    g.fillStyle = 'rgb(150,146,142)'; g.beginPath(); g.moveTo(32, 8); g.bezierCurveTo(62, 60, 62, 190, 34, 246); g.lineTo(30, 246); g.bezierCurveTo(2, 190, 2, 60, 32, 8); g.fill(); // the vane is whole, so it reads as a feather and not as splinters
    g.strokeStyle = 'rgba(80,70,60,1)'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 256); g.lineTo(32, 10); g.stroke();
    for (let y = 20; y < 246; y += 3) { const w = Math.sin(((y - 10) / 236) * Math.PI) * 28; g.strokeStyle = `rgba(${196 - R() * 44},${190 - R() * 42},${182 - R() * 40},0.95)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(32, y); g.lineTo(32 - w, y - 10 - R() * 4); g.moveTo(32, y); g.lineTo(32 + w, y - 10 - R() * 4); g.stroke(); }
  }, 7);
}
function mossTex() {
  return canvasTex(128, 128, (g, R) => {
    g.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 500; i++) { const a = R() * Math.PI * 2, d = Math.pow(R(), 0.7) * 58, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d; g.fillStyle = `rgba(${60 + R() * 50},${110 + R() * 70},${40 + R() * 30},${0.7 + R() * 0.3})`; g.beginPath(); g.arc(x, y, 1 + R() * 3, 0, Math.PI * 2); g.fill(); }
  }, 9);
}

// ---------------------------------------------------------------- the helmet (bespoke) and the fish
function lathe(pts: [number, number][], seg: number, mat: THREE.Material) { return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat); }
/** a cut-out mask for the bonnet's ports, in SphereGeometry UV space (front +z at u = 0.25) */
function portMask(ports: { u: number; ang: number }[], thetaLen: number) {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#000';
    const cy = (Math.PI / 2 / thetaLen) * 256; // the equator, in canvas rows (the texture is flipped: row 0 is the crown)
    for (const p of ports) { g.beginPath(); g.ellipse(p.u * 512, cy, (p.ang / (Math.PI * 2)) * 512, (p.ang / thetaLen) * 256, 0, 0, Math.PI * 2); g.fill(); }
  }, 1, false);
}
function makeFish(look: DiverLook) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: look.fish, roughness: 0.35, metalness: 0.1, emissive: new THREE.Color(look.fish).multiplyScalar(0.18) });
  const dark = new THREE.MeshStandardMaterial({ color: look.fishDark, roughness: 0.5, side: THREE.DoubleSide });
  const belly = new THREE.MeshStandardMaterial({ color: look.belly, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), skin); body.scale.set(0.62, 0.8, 1.35); g.add(body);
  const bel = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 8, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), belly); bel.scale.set(0.6, 0.8, 1.3); g.add(bel);
  const tail = new THREE.Group(); tail.position.z = -0.075; g.add(tail);
  const fin = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w * 0.6, h * 0.2, w, h); s.quadraticCurveTo(w * 0.7, 0, w, -h); s.quadraticCurveTo(w * 0.6, -h * 0.2, 0, 0); return new THREE.ShapeGeometry(s, 6); };
  const tf = new THREE.Mesh(fin(0.07, 0.045), dark); tf.rotation.y = Math.PI / 2; tail.add(tf);
  const dorsal = new THREE.Mesh(fin(0.05, 0.02), dark); dorsal.rotation.set(0, Math.PI / 2, Math.PI / 2); dorsal.position.set(0, 0.04, 0.01); g.add(dorsal);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf8f6ee, roughness: 0.2 })); eye.position.set(s * 0.032, 0.015, 0.05); g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshStandardMaterial({ color: 0x101018, roughness: 0.1 })); pupil.position.set(s * 0.042, 0.016, 0.055); g.add(pupil);
    const pec = new THREE.Mesh(fin(0.03, 0.012), dark); pec.position.set(s * 0.03, -0.012, 0.01); pec.rotation.set(0, s * 0.6, 0); pec.name = 'pec'; g.add(pec);
  }
  g.userData = { tail, skin, dark, belly };
  return g;
}

/** smooth away the base body's sculpted muscles so it reads as a loose canvas suit (welded by position: no seam cracks) */
export function smoothSuit(geo: THREE.BufferGeometry, movable: (i: number) => boolean, iters = 40) {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute, idx = geo.index; if (!idx) return;
  const key = new Map<string, number>(), rep = new Int32Array(pos.count); let n = 0;
  for (let i = 0; i < pos.count; i++) { const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`; let r = key.get(k); if (r === undefined) { r = n++; key.set(k, r); } rep[i] = r; }
  const P = new Float32Array(n * 3), mov = new Uint8Array(n), nb: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
  for (let i = 0; i < pos.count; i++) { P.set([pos.getX(i), pos.getY(i), pos.getZ(i)], rep[i] * 3); if (movable(i)) mov[rep[i]] = 1; }
  for (let t = 0; t < idx.count; t += 3) { const a = rep[idx.getX(t)], b = rep[idx.getX(t + 1)], c = rep[idx.getX(t + 2)]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  for (let it = 0; it < iters; it++) {
    const Q = P.slice();
    for (let v = 0; v < n; v++) { if (!mov[v] || !nb[v].size) continue; let x = 0, y = 0, z = 0; for (const u of nb[v]) { x += P[u * 3]; y += P[u * 3 + 1]; z += P[u * 3 + 2]; } const k = 1 / nb[v].size, l = it % 2 ? -0.34 : 0.5; Q[v * 3] += (x * k - P[v * 3]) * l; Q[v * 3 + 1] += (y * k - P[v * 3 + 1]) * l; Q[v * 3 + 2] += (z * k - P[v * 3 + 2]) * l; }
    P.set(Q);
  }
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, P[rep[i] * 3], P[rep[i] * 3 + 1], P[rep[i] * 3 + 2]);
  geo.computeVertexNormals();
  // one normal for every copy of a point: with a normal each, the puff that follows pulls the texture seams open
  const nor = geo.getAttribute('normal') as THREE.BufferAttribute, N = new Float32Array(n * 3);
  for (let i = 0; i < pos.count; i++) { N[rep[i] * 3] += nor.getX(i); N[rep[i] * 3 + 1] += nor.getY(i); N[rep[i] * 3 + 2] += nor.getZ(i); }
  for (let i = 0; i < pos.count; i++) { const x = N[rep[i] * 3], y = N[rep[i] * 3 + 1], z = N[rep[i] * 3 + 2], l = Math.hypot(x, y, z) || 1; nor.setXYZ(i, x / l, y / l, z / l); }
}

/** merge a rigid attachment's opaque meshes per material, in the group's own space (dozens of bolts → a few draw calls) */
/** everything rigid that hangs from one bone, in one mesh per material (what moves by itself, `skip`, stays separate) */
export function mergePerBone(root: THREE.Object3D, skip: Set<THREE.Object3D>) {
  const bones: THREE.Object3D[] = []; root.traverse((o) => { if ((o as THREE.Bone).isBone) bones.push(o); });
  for (const b of bones) { const own = b.children.filter((c) => !(c as THREE.Bone).isBone && !skip.has(c) && c.visible); if (own.length < 2) continue; const h = new THREE.Group(); b.add(h); own.forEach((c) => h.add(c)); h.updateMatrixWorld(true); mergeInto(h, skip); }
}
export function mergeInto(group: THREE.Object3D, skip: Set<THREE.Object3D>) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), buckets = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  group.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || m === group || skip.has(m) || Array.isArray(m.material) || (m.material as THREE.Material).transparent) return;
    let a: THREE.Object3D | null = m; while (a && a !== group) { if (skip.has(a)) return; a = a.parent; }
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
    g.clearGroups(); g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    const mat = m.material as THREE.Material; let b = buckets.get(mat); if (!b) { b = { geos: [], meshes: [] }; buckets.set(mat, b); }
    b.geos.push(g); b.meshes.push(m);
  });
  for (const [mat, b] of buckets) {
    if (b.meshes.length < 2) continue;
    const geo = mergeGeometries(b.geos, false); if (!geo) continue;
    for (const m of b.meshes) m.parent?.remove(m);
    const mm = new THREE.Mesh(geo, mat); mm.castShadow = true; group.add(mm);
  }
}

// ---------------------------------------------------------------- the model
type ClipName = 'Idle_Loop' | 'Walk_Loop' | 'Jog_Fwd_Loop' | 'Jump_Start' | 'Jump_Loop' | 'Jump_Land' | 'Interact' | 'Idle_Talking_Loop' | 'Swim_Fwd_Loop';
export interface DiverState { moving: boolean; speed: number; air: boolean; talking?: boolean; sitting?: boolean }

export class DiverModel {
  readonly group = new THREE.Group();
  ready = false;
  private mixer!: THREE.AnimationMixer;
  private actions = new Map<ClipName, THREE.AnimationAction>();
  private current: ClipName | null = null;
  private wasAir = false; private landT = 0;
  private root!: THREE.Object3D; private soles: THREE.Mesh[] = [];
  private helm!: THREE.Object3D; private helmRest = new THREE.Quaternion();
  private fish!: THREE.Group; private bubbles: THREE.Sprite[] = [];
  private suitMat!: THREE.MeshStandardMaterial; private brassMat!: THREE.MeshStandardMaterial; private bonnetMat!: THREE.MeshStandardMaterial; private leadMat!: THREE.MeshStandardMaterial;
  private layers = { feathers: [] as THREE.Object3D[], iron: [] as THREE.Object3D[], moss: [] as THREE.Object3D[] };
  private look: DiverLook = DEFAULT_LOOK;
  private t = 0;
  readonly loaded: Promise<void>;

  constructor(look: DiverLook = DEFAULT_LOOK) { this.look = look; this.loaded = this.load(); }

  private async load() {
    const L = new GLTFLoader();
    const [body, anims] = await Promise.all([L.loadAsync(bodyUrl), L.loadAsync(animUrl)]);
    const root = body.scene; root.updateMatrixWorld(true);
    const bone = (n: string) => root.getObjectByName(n) as THREE.Bone;
    // ---- materials
    const tx = suitTextures(this.look.salt);
    this.suitMat = new THREE.MeshStandardMaterial({ map: tx.map, bumpMap: tx.bump, bumpScale: 1.4, roughness: 0.93, vertexColors: true });
    this.suitMat.map!.repeat.set(3, 3); this.suitMat.bumpMap!.repeat.set(3, 3);
    this.brassMat = new THREE.MeshStandardMaterial({ color: this.look.brass, metalness: 1, roughness: 0.34, roughnessMap: brassRough(), envMapIntensity: 2.6 });
    const lead = new THREE.MeshStandardMaterial({ color: 0x3a3c42, metalness: 0.7, roughness: 0.55, envMapIntensity: 1.5 }); this.leadMat = lead;
    const leather = new THREE.MeshStandardMaterial({ color: 0x2e2018, roughness: 0.55, metalness: 0.05, envMapIntensity: 1.4 });
    // ---- the body: a baggy canvas suit; gloved hands; head tucked away inside the helmet
    const headC = new THREE.Vector3(0, 1.64, 0.0);
    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
      if ((m.geometry.getAttribute('position').count || 0) < 1000) { m.visible = false; return; } // eyes, brows
      const geo = m.geometry, pos = geo.getAttribute('position') as THREE.BufferAttribute, nor = geo.getAttribute('normal') as THREE.BufferAttribute;
      const J = geo.getAttribute('skinIndex') as THREE.BufferAttribute, W = geo.getAttribute('skinWeight') as THREE.BufferAttribute;
      const bones = m.skeleton.bones.map((b) => b.name), col = new Float32Array(pos.count * 3), v = new THREE.Vector3();
      smoothSuit(geo, (i) => { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w > bw) { bw = w; best = J.getComponent(i, k); } } return !/hand|index|middle|ring|pinky|thumb|Head/.test(bones[best] || ''); });
      for (let i = 0; i < pos.count; i++) {
        let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w > bw) { bw = w; best = J.getComponent(i, k); } }
        const bn = bones[best] || '';
        const hand = /hand|index|middle|ring|pinky|thumb/.test(bn), head = /Head|neck/.test(bn), foot = /foot|ball/.test(bn);
        v.fromBufferAttribute(pos, i);
        if (head) v.lerp(headC, 0.55); // inside the helmet, never poking through it
        else { const puff = hand ? 0.006 : foot ? 0.004 : /spine|pelvis|clavicle/.test(bn) ? 0.035 : /thigh|calf|upperarm|lowerarm/.test(bn) ? 0.03 : 0.02; v.x += nor.getX(i) * puff; v.y += nor.getY(i) * puff; v.z += nor.getZ(i) * puff; }
        pos.setXYZ(i, v.x, v.y, v.z);
        const c = hand ? [0.32, 0.22, 0.16] : foot ? [0.25, 0.22, 0.2] : [1, 1, 1];
        col.set(c, i * 3);
      }
      pos.needsUpdate = true; geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.deleteAttribute('color_1');
      m.material = this.suitMat; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    });
    // attach a part to a bone, given where it should sit in the bind pose (world space)
    const attach = (b: THREE.Object3D, o: THREE.Object3D, world: THREE.Matrix4) => { const inv = b.matrixWorld.clone().invert(); o.matrixAutoUpdate = true; inv.multiply(world).decompose(o.position, o.quaternion, o.scale); b.add(o); o.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).castShadow = true; }); return o; };
    const W = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    const chest = bone('spine_03'), waist = bone('spine_02'), pelvis = bone('pelvis');

    // ---- the helmet (bespoke): a round brass bonnet, three ports, glass, seawater, the fish
    const HR = 0.205, helm = new THREE.Group();
    const front = 0.6, side = 0.42, TH = Math.PI * 0.78;
    const bonnet = new THREE.Mesh(new THREE.SphereGeometry(HR, 48, 32, 0, Math.PI * 2, 0, TH), this.brassMat.clone());
    (bonnet.material as THREE.MeshStandardMaterial).alphaMap = portMask([{ u: 0.25, ang: front }, { u: 0.0, ang: side }, { u: 0.5, ang: side }, { u: 1.0, ang: side }], TH);
    (bonnet.material as THREE.MeshStandardMaterial).alphaTest = 0.5; (bonnet.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    helm.add(bonnet); this.bonnetMat = bonnet.material as THREE.MeshStandardMaterial;
    // port rims: front (with a hinged frame and a wing nut), and grilled side ports
    const portRim = (dir: THREE.Vector3, ang: number, tube: number, grille: boolean) => {
      const g = new THREE.Group(); const r = HR * Math.sin(ang), d = HR * Math.cos(ang) + 0.004;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 36), this.brassMat); ring.position.z = d; g.add(ring);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(r + tube * 1.4, tube * 0.55, 8, 36), this.brassMat); ring2.position.z = d - tube; g.add(ring2);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, nut = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 6), this.brassMat); nut.rotation.x = Math.PI / 2; nut.position.set(Math.cos(a) * (r + tube * 1.4), Math.sin(a) * (r + tube * 1.4), d + 0.004); g.add(nut); }
      if (grille) for (const k of [-0.5, 0, 0.5]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, r * 2 * Math.sqrt(1 - k * k), 6), this.brassMat); bar.position.set(k * r, 0, d + 0.006); g.add(bar); }
      g.lookAt(dir); helm.add(g); return g;
    };
    portRim(new THREE.Vector3(0, 0, 1), front, 0.011, false);
    portRim(new THREE.Vector3(1, 0, 0), side, 0.008, true); portRim(new THREE.Vector3(-1, 0, 0), side, 0.008, true);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), this.brassMat); wing.position.set(0, -HR * Math.sin(front) - 0.02, HR * Math.cos(front) + 0.01); helm.add(wing);
    // the top: an air valve and a gooseneck (the cut hose hangs down the back)
    const valve = lathe([[0.001, 0.0], [0.022, 0.0], [0.024, 0.02], [0.016, 0.03], [0.016, 0.06], [0.026, 0.065], [0.001, 0.07]], 16, this.brassMat); valve.position.y = HR - 0.01; helm.add(valve);
    const goose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.1, -0.12), new THREE.Vector3(0, 0.12, -0.24), new THREE.Vector3(0, 0.02, -0.28)]), 12, 0.018, 8), this.brassMat); helm.add(goose);
    // the neck ring where the bonnet meets the corselet
    const neckRing = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.66, HR * 0.72, 0.05, 32, 1, true), this.brassMat); neckRing.position.y = -HR * 0.78; (neckRing.material as THREE.Material).side = THREE.DoubleSide; helm.add(neckRing);
    // glass in the ports (one inner shell: only seen through the ports), and the seawater inside
    const glass = new THREE.Mesh(new THREE.SphereGeometry(HR * 0.985, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xe8fbff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, depthWrite: false }));
    glass.renderOrder = 3; helm.add(glass);
    const water = new THREE.Mesh(new THREE.SphereGeometry(HR * 0.96, 32, 24), new THREE.MeshStandardMaterial({ color: 0x1a7a80, emissive: 0x0b4a4e, emissiveIntensity: 0.55, transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false, side: THREE.BackSide }));
    water.renderOrder = 1; helm.add(water);
    this.fish = makeFish(this.look); this.fish.position.set(0, 0, 0.02); helm.add(this.fish);
    const bubMat = new THREE.SpriteMaterial({ map: canvasTex(32, 32, (g) => { g.strokeStyle = 'rgba(220,255,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 11, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(10, 9, 4, 3); }), transparent: true, depthWrite: false });
    for (let i = 0; i < 6; i++) { const b = new THREE.Sprite(bubMat); b.scale.setScalar(0.012 + (i % 3) * 0.006); b.userData.t = i / 6; b.renderOrder = 2; helm.add(b); this.bubbles.push(b); }
    attach(chest, helm, W(0, 1.67, 0.01)); this.helm = helm; this.helmRest.copy(helm.quaternion);
    // ---- the corselet: a riveted brass shoulder plate with wing-nut studs, and lead weights front and back
    const cors = lathe([[0.11, 0.06], [0.135, 0.055], [0.2, 0.02], [0.25, -0.03], [0.265, -0.07], [0.255, -0.1], [0.23, -0.11]], 36, this.brassMat);
    cors.scale.set(1, 1, 0.78); cors.add(new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.009, 8, 40), this.brassMat).rotateX(Math.PI / 2).translateZ(0.09));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, nut = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.016, 6), this.brassMat); nut.position.set(Math.cos(a) * 0.23, -0.075, Math.sin(a) * 0.23); cors.add(nut); }
    attach(chest, cors, W(0, 1.5, 0.0));
    for (const z of [0.15, -0.17]) {
      const wgt = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.16, 0.05, 3, 0.015), lead);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 12), this.brassMat); ring.position.set(0, 0.095, 0); wgt.add(ring);
      attach(waist, wgt, W(0, 1.25, z, z > 0 ? -0.12 : 0.12));
    }
    // ---- belt and knife
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 8, 32), leather); belt.scale.set(1, 0.78, 1);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.012), this.brassMat); buckle.position.set(0, 0.145, 0); belt.add(buckle);
    attach(pelvis, belt, W(0, 1.02, 0.0, Math.PI / 2));
    const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.012, 0.22, 8), leather); const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 8), this.brassMat); hilt.position.y = 0.15; sheath.add(hilt);
    attach(pelvis, sheath, W(0.19, 0.93, 0.03, 0, 0, 0.15));
    // ---- brass boots with lead soles and toe caps; brass cuffs at the wrists
    for (const s of ['l', 'r'] as const) {
      const foot = bone(`foot_${s}`), ball = bone(`ball_leaf_${s}`) ?? bone(`ball_${s}`);
      const fp = new THREE.Vector3().setFromMatrixPosition(foot.matrixWorld), bp = new THREE.Vector3().setFromMatrixPosition(ball.matrixWorld);
      const len = Math.max(0.3, Math.hypot(bp.x - fp.x, bp.z - fp.z) + 0.2), cx = fp.x, cz = (fp.z - 0.06 + bp.z + 0.02) / 2;
      const boot = new THREE.Group();
      const upper = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.15, len - 0.02, 3, 0.05), leather); upper.position.y = 0.1;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.2, 16), leather); shaft.position.set(0, 0.22, -0.05); boot.add(shaft);
      for (let i = 0; i < 4; i++) { const hook = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), this.brassMat); hook.position.set(0, 0.16 + i * 0.045, 0.04); boot.add(hook); } boot.add(upper);
      const sole = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.05, len + 0.03, 2, 0.014), lead); sole.position.y = 0.025; boot.add(sole); sole.geometry.computeBoundingBox(); this.soles.push(sole);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.brassMat); toe.scale.set(1, 0.85, 0.95); toe.rotation.x = Math.PI / 2; toe.position.set(0, 0.09, len / 2 - 0.07); boot.add(toe);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 24, 1, true), this.brassMat); band.position.set(0, 0.31, -0.05); (band.material as THREE.Material).side = THREE.DoubleSide; boot.add(band);
      for (const k of [-0.05, 0.05]) { const strap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.03), lead); strap.position.set(0, 0.16, k); boot.add(strap); }
      attach(foot, boot, W(cx, 0, cz));
      const hand = bone(`hand_${s}`), cuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 8, 20), this.brassMat); cuff.rotation.x = Math.PI / 2; hand.add(cuff);
    }
    // ---- the Portrait layers
    const fMat = new THREE.MeshStandardMaterial({ map: featherTex(), color: 0xb4ada2, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
    const R = mulberry32(31);
    for (let i = 0; i < 48; i++) { // feathers: a mantle down the back from the corselet's rim, a short tail under the belt, a plume on the crown
      const big = i % 4 === 3, f = new THREE.Object3D(); // drawn all together (feathersMesh); each keeps its own place and sway
      const spot = i % 3, a = Math.PI * (1.08 + 0.84 * (((i * 7) % 48) / 47)), out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const face = Math.atan2(out.x, out.z);
      if (spot === 0) attach(chest, f, W(out.x * 0.24, 1.42, out.z * 0.235, 0, face, 0).multiply(new THREE.Matrix4().makeRotationX(-0.1 - R() * 0.12)));
      else if (spot === 1) attach(pelvis, f, W(out.x * 0.2, 1.01, out.z * 0.185, 0, face, 0).multiply(new THREE.Matrix4().makeRotationX(-0.22 - R() * 0.12)));
      else if (i % 9 === 2) attach(chest, f, W((R() - 0.5) * 0.06, 1.88, -0.04 - R() * 0.06, Math.PI - 0.5 - R() * 0.6, (R() - 0.5) * 0.8, 0));
      else attach(chest, f, W(out.x * 0.23, 1.34, out.z * 0.22, 0, face, 0).multiply(new THREE.Matrix4().makeRotationX(-0.06 - R() * 0.1))); // a second, lower row
      f.userData.k = R(); if (big) f.scale.set(1.23, 1.3, 1); this.layers.feathers.push(f);
    }
    { const fg = new THREE.PlaneGeometry(0.085, 0.23); fg.translate(0, -0.1, 0); this.plumage = new THREE.InstancedMesh(fg, fMat, 48); this.plumage.frustumCulled = false; this.plumage.castShadow = true; this.group.add(this.plumage); }
    const rust = new THREE.MeshStandardMaterial({ color: 0x5a3a2a, metalness: 0.6, roughness: 0.8 });
    for (const s of [-1, 1]) { // iron: riveted pauldrons on the shoulders and a plate over the shin
      const p = new THREE.Group();
      for (let k = 0; k < 3; k++) { const lame = new THREE.Mesh(new THREE.CylinderGeometry(0.13 - k * 0.012, 0.13 - k * 0.012, 0.07, 18, 1, true, -Math.PI * 0.55, Math.PI * 1.1), rust); lame.rotation.z = Math.PI / 2; lame.position.set(-k * 0.055, -k * 0.035, 0); (lame.material as THREE.Material).side = THREE.DoubleSide; p.add(lame);
        for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6, rv = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), rust); rv.position.set(-k * 0.055 + 0.03, -k * 0.035 + Math.cos(a) * (0.13 - k * 0.012), Math.sin(a) * (0.13 - k * 0.012)); p.add(rv); } }
      attach(bone(s < 0 ? 'upperarm_l' : 'upperarm_r'), p, W(s * -0.36, 1.42, 0, 0, s < 0 ? 0 : Math.PI, 0)); this.layers.iron.push(p);
      const shin = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.3, 0.035, 2, 0.012), rust); attach(bone(s < 0 ? 'calf_l' : 'calf_r'), shin, W(s * -0.1, 0.38, 0.06)); this.layers.iron.push(shin);
      for (const y of [0.27, 0.49]) { const rv = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 4), rust); attach(bone(s < 0 ? 'calf_l' : 'calf_r'), rv, W(s * -0.1, y, 0.08)); this.layers.iron.push(rv); }
    }
    const mMat = new THREE.MeshStandardMaterial({ map: mossTex(), alphaTest: 0.3, roughness: 1, side: THREE.DoubleSide });
    for (let i = 0; i < 34; i++) { // moss: on the boots, the corselet's edge, the shoulders and the helmet's crown
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), mMat), spot = i % 4, a = R() * Math.PI * 2;
      if (spot === 0) attach(bone(i % 8 < 4 ? 'foot_l' : 'foot_r'), m, W(i % 8 < 4 ? 0.1 : -0.1, 0.2, (R() - 0.5) * 0.2, -Math.PI / 2, 0, 0));
      else if (spot === 1) attach(chest, m, W(Math.cos(a) * 0.25, 1.44, Math.sin(a) * 0.2, -Math.PI / 2 + 0.3, 0, a));
      else if (spot === 2) attach(chest, m, W((R() - 0.5) * 0.12, 1.875, (R() - 0.5) * 0.12, -Math.PI / 2, 0, a));
      else attach(waist, m, W(Math.cos(a) * 0.2, 1.1, Math.sin(a) * 0.16, 0, a, 0));
      this.layers.moss.push(m);
    }
    // ---- fewer draw calls: merge each rigid attachment (the fish, bubbles, glass and water stay separate)
    root.updateMatrixWorld(true);
    mergeInto(helm, new Set<THREE.Object3D>([this.fish, ...this.bubbles, glass, water]));
    mergeInto(cors, new Set());
    root.traverse((o) => { if (o !== helm && o !== cors && (o as THREE.Group).isGroup && o.parent && (o.parent as THREE.Bone).isBone && !this.layers.feathers.includes(o) && !this.layers.moss.includes(o)) mergeInto(o, new Set<THREE.Object3D>(this.soles)); }); // the soles stay: the ground fit reads them
    for (const [n, idle, run] of [['pelvis', 0.4, 0.55], ['spine_01', 0.5, 0.7], ['spine_02', 0.5, 0.7], ['spine_03', 0.5, 0.7], ['thigh_l', 0.35, 0.3], ['thigh_r', 0.35, 0.3], ['calf_l', 0.35, 0.25], ['calf_r', 0.35, 0.25]] as [string, number, number][]) { const b = bone(n); if (b) this.posture.push({ b, rest: b.quaternion.clone(), raw: b.quaternion.clone(), idle, run }); }
    mergePerBone(root, new Set<THREE.Object3D>([helm, ...this.soles.map((q) => q.parent!), ...this.layers.feathers, ...this.layers.iron, ...this.layers.moss]));
    // ---- animation
    this.mixer = new THREE.AnimationMixer(root);
    for (const clip of anims.animations) {
      clip.tracks = clip.tracks.filter((t) => t.name.endsWith('.quaternion') || t.name === 'pelvis.position'); // keep this body's proportions
      const a = this.mixer.clipAction(clip); this.actions.set(clip.name as ClipName, a);
    }
    for (const n of ['Jump_Start', 'Jump_Land', 'Interact'] as ClipName[]) { const a = this.actions.get(n); if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } }
    this.group.add(root); this.root = root;
    this.setLook(this.look);
    this.measure(); this.play('Idle_Loop', 0);
    this.ready = true;
  }

  private sitK = 0;
  /** sitting on the ground, knees up: each limb is turned about the Diver's own left-right axis, on top of whatever the clip did */
  private sit(k: number) {
    this.group.updateMatrixWorld(true); const right = new THREE.Vector3(1, 0, 0).transformDirection(this.group.matrixWorld), q = new THREE.Quaternion(), w = new THREE.Quaternion(), p = new THREE.Quaternion();
    for (const [n, a] of [['thigh_l', -2.12], ['thigh_r', -2.0], ['calf_l', 1.9], ['calf_r', 1.8], ['foot_l', 0.2], ['foot_r', 0.2], ['spine_01', 0.12], ['upperarm_l', -0.75], ['upperarm_r', -0.75], ['lowerarm_l', -0.35], ['lowerarm_r', -0.35]] as [string, number][]) {
      const b = this.root.getObjectByName(n); if (!b?.parent) continue; b.updateWorldMatrix(true, false); b.getWorldQuaternion(w); b.parent.getWorldQuaternion(p); q.setFromAxisAngle(right, a * k); b.quaternion.copy(p.invert().multiply(q).multiply(w)); b.updateMatrixWorld(true);
    }
  }
  private plumage!: THREE.InstancedMesh;
  private posture: { b: THREE.Object3D; rest: THREE.Quaternion; raw: THREE.Quaternion; idle: number; run: number }[] = []; private stride = 0;
  private play(n: ClipName, fade = 0.22, speed = 1) {
    const a = this.actions.get(n); if (!a) return;
    a.timeScale = speed; this.fade = fade;
    if (this.current === n) return;
    this.current = n; a.enabled = true; a.paused = false; if (!(this.weight.get(n)! > 0.02 && a.loop === THREE.LoopRepeat)) a.time = 0; a.play(); if (fade <= 0) for (const k of this.actions.keys()) this.weight.set(k, k === n ? 1 : 0);
  }
  private fade = 0.2; private weight = new Map<ClipName, number>();
  /** walking and running at once: how much of the run there is, 0..1 */ private runK = 0;
  /** every clip's share of the pose. They always add up to one, so he can never fall back into the stiff pose he was built in */
  private blend(dt: number, on: boolean, speed: number) {
    const P = this.pace, k = 1 - Math.exp(-dt * 3.2 / Math.max(0.02, this.fade)); let sum = 0;
    this.runK += ((speed > P.walk + 0.55 * (P.jog - P.walk) ? 1 : 0) - this.runK) * (1 - Math.exp(-dt * 9));
    const want = (n: ClipName) => (!on ? (n === this.current ? 1 : 0) : n === 'Jog_Fwd_Loop' ? this.runK : n === 'Walk_Loop' ? 1 - this.runK : 0);
    for (const n of this.actions.keys()) { const w = this.weight.get(n) ?? 0, q = w + (want(n) - w) * k, v = q < 0.002 ? 0 : q; this.weight.set(n, v); sum += v; }
    if (sum < 0.001) { this.weight.set(this.current ?? 'Idle_Loop', 1); sum = 1; }
    // both strides keep the same foot forward, and go at exactly the pace of the ground
    const walk = this.actions.get('Walk_Loop')!, jog = this.actions.get('Jog_Fwd_Loop')!, lw = walk.getClip().duration, lj = jog.getClip().duration;
    if (on) { const W = this.weight.get('Walk_Loop')!, J = this.weight.get('Jog_Fwd_Loop')!, q = W + J || 1, len = (W * P.walk * lw + J * P.jog * lj) / q; this.step = (this.step + (speed * dt) / len) % 1; }
    for (const [n, a] of this.actions) { const w = this.weight.get(n)! / sum; if (w > 0 && !a.isRunning()) { a.enabled = true; if (a.loop === THREE.LoopRepeat) a.paused = false; a.play(); } a.enabled = w > 0; a.setEffectiveWeight(w); }
    walk.timeScale = jog.timeScale = 0; walk.time = this.step * lw; jog.time = ((this.step + P.shift) % 1) * lj;
  }
  private step = 0;
  /** how fast the ground really goes by under each clip, in this body and this posture (measured once, from his own boots) */
  pace = { walk: 1.5, jog: 4, shift: 0 };
  private measure() {
    const N = 32, foot = (n: ClipName) => { const a = this.actions.get(n)!, L = a.getClip().duration, z: number[][] = [[], []], y: number[][] = [[], []], b = ['foot_l', 'foot_r'].map((q) => this.root.getObjectByName(q)!), v = new THREE.Vector3(), inv = new THREE.Matrix4();
      for (const [q, k] of this.actions) { k.enabled = q === n; k.setEffectiveWeight(q === n ? 1 : 0); } a.play(); a.timeScale = 1;
      for (let i = 0; i < N; i++) { for (const p of this.posture) p.b.quaternion.copy(p.raw); a.time = (i / N) * L; this.mixer.update(0); for (const p of this.posture) { p.raw.copy(p.b.quaternion); p.b.quaternion.slerp(p.rest, p.run); } this.group.updateMatrixWorld(true); inv.copy(this.group.matrixWorld).invert(); b.forEach((o, k) => { v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv); z[k].push(v.z); y[k].push(v.y); }); }
      // while a foot is the lower one it is the one on the ground: how fast does it go backwards?
      let sum = 0, c = 0; for (const k of [0, 1]) for (let i = 0; i < N; i++) { const j = (i + 1) % N, lo = Math.min(...y[k]); if (y[k][i] < y[1 - k][i] && y[k][i] < lo + 0.05 && z[k][j] < z[k][i]) { sum += ((z[k][i] - z[k][j]) * N) / L; c++; } }
      return { v: c ? sum / c : 0, at: z[0].indexOf(Math.max(...z[0])) / N }; };
    const w = foot('Walk_Loop'), j = foot('Jog_Fwd_Loop'); if (w.v > 0.4) this.pace.walk = w.v; if (j.v > 1) this.pace.jog = j.v; this.pace.shift = (j.at - w.at + 1) % 1;
    for (const [q, k] of this.actions) { k.stop(); this.weight.set(q, 0); }
  }

  /** the suit follows the Portrait: colours, feathers, iron, moss and salt */
  setLook(l: DiverLook) {
    const saltChanged = Math.abs(l.salt - this.look.salt) > 0.05;
    this.look = l; if (!this.suitMat) return;
    this.suitMat.color.set(l.suit).lerp(new THREE.Color('#ecebe4'), l.salt * 0.35).lerp(new THREE.Color('#d8d2c8'), l.feathers * 0.3).lerp(new THREE.Color('#4a5a34'), l.moss * 0.35).lerp(new THREE.Color('#5a3a28'), l.iron * 0.35);
    if (saltChanged) { const tx = suitTextures(l.salt); tx.map.repeat.set(3, 3); this.suitMat.map = tx.map; this.suitMat.needsUpdate = true; }
    this.brassMat.color.set(l.brass).lerp(new THREE.Color('#7a3a22'), l.iron * 0.7).lerp(new THREE.Color('#5a9a7a'), l.moss * 0.6).lerp(new THREE.Color('#e8e6dc'), l.salt * 0.35);
    this.brassMat.roughness = 0.3 + l.iron * 0.4 + l.salt * 0.35 + l.moss * 0.2; this.brassMat.metalness = 1 - l.iron * 0.35 - l.salt * 0.3;
    this.bonnetMat.color.copy(this.brassMat.color); this.bonnetMat.roughness = this.brassMat.roughness; this.bonnetMat.metalness = this.brassMat.metalness;
    this.leadMat.color.set('#3a3c42').lerp(new THREE.Color('#d8d8d0'), l.salt * 0.5);
    const show = (arr: THREE.Object3D[], w: number) => arr.forEach((o, i) => { o.visible = w > 0.04 && i < Math.ceil(arr.length * Math.min(1, w * 1.6)); });
    show(this.layers.feathers, l.feathers); show(this.layers.iron, l.iron); show(this.layers.moss, l.moss);
    const u = this.fish.userData as { skin: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial; belly: THREE.MeshStandardMaterial };
    u.skin.color.set(l.fish); u.skin.emissive.set(l.fish).multiplyScalar(0.18); u.dark.color.set(l.fishDark); u.belly.color.set(l.belly);
  }

  /** the lowest point of the lead soles, in the model's own frame (0 = standing exactly on the floor) */
  soleLow() {
    const v = new THREE.Vector3(), inv = this.group.matrixWorld.clone().invert(); let lo = Infinity;
    for (const m of this.soles) { const b = m.geometry.boundingBox!; for (let k = 0; k < 8; k++) { v.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).applyMatrix4(inv); lo = Math.min(lo, v.y); } }
    return lo;
  }

  update(dt: number, st: DiverState) {
    if (!this.ready) return;
    this.t += dt;
    // animation state
    if (st.air) { if (!this.wasAir) this.play('Jump_Start', 0.08); else if (this.current === 'Jump_Start' && this.actions.get('Jump_Start')!.time > 0.25) this.play('Jump_Loop', 0.15); }
    else if (this.wasAir) { this.play(st.moving ? 'Jog_Fwd_Loop' : 'Jump_Land', 0.08); this.landT = st.moving ? 0 : 0.32; }
    else if (this.landT > 0 && !st.moving) this.landT -= dt;
    else if (st.moving) this.play(st.speed > 2.6 ? 'Jog_Fwd_Loop' : 'Walk_Loop', 0.16);
    else this.play(st.talking ? 'Idle_Talking_Loop' : 'Idle_Loop', 0.24);
    this.blend(dt, st.moving && !st.air && this.landT <= 0, st.speed);
    this.wasAir = st.air;
    // posture: the library's runner bends double and lunges; a diver in lead boots stands up straight and takes shorter strides
    for (const p of this.posture) p.b.quaternion.copy(p.raw);
    this.mixer.update(dt);
    this.stride += ((st.moving && !st.air ? 1 : 0) - this.stride) * Math.min(1, dt * 8);
    for (const p of this.posture) { p.raw.copy(p.b.quaternion); p.b.quaternion.slerp(p.rest, st.air ? p.idle * 0.5 : p.idle + (p.run - p.idle) * this.stride); }
    this.sitK += ((st.sitting ? 1 : 0) - this.sitK) * Math.min(1, dt * 5); if (this.sitK > 0.01) this.sit(this.sitK);
    // the helmet sits on the corselet, but stays nearly level as the spine bends (a real helmet doesn't nod much)
    { const chest = this.helm.parent!; this.group.updateMatrixWorld(true);
      const cq = new THREE.Quaternion(); chest.getWorldQuaternion(cq); const gq = new THREE.Quaternion(); this.group.getWorldQuaternion(gq);
      const level = cq.invert().multiply(gq); this.helm.quaternion.copy(this.helmRest).slerp(level, 0.7);
      // ground fit: the library's mannequin stands a little differently from this body; keep the lead soles on the floor
      if (!st.air) { const lo = this.soleLow(); if (Number.isFinite(lo)) this.root.position.y -= lo; /* exact: the lower sole always rests on the floor */ } }
    // the fish swims slow circles, mostly looking out of the front port; it startles when you jump
    const t = this.t, f = this.fish, k = st.air ? 2.2 : st.moving ? 1.4 : 1;
    f.position.set(Math.sin(t * 0.7 * k) * 0.06, Math.sin(t * 1.3) * 0.025 + 0.01, 0.02 + Math.cos(t * 0.7 * k) * 0.03);
    f.rotation.y = Math.sin(t * 0.7 * k) * 0.5; f.rotation.z = Math.sin(t * 1.1) * 0.08;
    (f.userData.tail as THREE.Object3D).rotation.y = Math.sin(t * 9 * k) * 0.45;
    f.children.forEach((c) => { if (c.name === 'pec') c.rotation.z = Math.sin(t * 6) * 0.3; });
    for (const b of this.bubbles) { b.userData.t = ((b.userData.t as number) + dt * 0.35 * k) % 1; const p = b.userData.t as number; b.position.set(Math.sin(p * 9 + b.id) * 0.04 + 0.05, -0.12 + p * 0.26, 0.05 + Math.cos(p * 7 + b.id) * 0.03); (b.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI); }
    const inv = this.group.matrixWorld.clone().invert(), fm = new THREE.Matrix4(); let nf = 0;
    for (const fe of this.layers.feathers) if (fe.visible) { const u = fe.userData as { k: number; q?: THREE.Quaternion }; u.q ??= fe.quaternion.clone(); fe.quaternion.copy(u.q); fe.rotateZ(Math.sin(t * 2 + u.k * 9) * 0.06); fe.updateMatrix(); this.plumage.setMatrixAt(nf++, fm.copy(inv).multiply(fe.parent!.matrixWorld).multiply(fe.matrix)); } // sway about where it was pinned, never instead of it
    this.plumage.count = nf; this.plumage.visible = nf > 0; this.plumage.instanceMatrix.needsUpdate = true;
  }
}

import type { GameState } from '../../state/gamestate';
import { portraitSpec, worldWeights } from '../../portrait/spec';
import { worn } from '../../systems/wardrobe';
/** the 3D suit's look, from the same numbers that paint the Portrait */
export function diverLook(s: GameState): DiverLook {
  const p = portraitSpec(s), w = worldWeights(s);
  const S = worn(s, 'suit')?.cols, M = worn(s, 'metal')?.cols, F = worn(s, 'fish')?.cols; // what you chose to wear, over what the Portrait paints
  return { suit: S?.[0] ?? p.pal.suit, brass: M?.[0] ?? p.pal.brass, fish: F?.[0] ?? p.pal.fish, fishDark: F?.[1] ?? p.pal.fishDark, belly: F?.[2] ?? p.pal.belly,
    feathers: w.skyward, iron: w.irontide, moss: w.grotto, salt: Math.min(1, w.deep * 0.12 + w.armada) };
}

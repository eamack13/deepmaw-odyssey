// Realistic trees for Iron Tide (Owner Playtest Feedback #1: "as realistic as possible", instanced, cheap).
// Bark from the graded ambientCG photo texture; foliage from crossed alpha cards with a painted leaf or needle
// texture, normals bent outward so a crown shades like a volume. Each type is one geometry per material, instanced.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import barkC from '../../../assets/textures/iron/bark_color.jpg?url';
import barkN from '../../../assets/textures/iron/bark_normal.jpg?url';
import { mulberry } from './terrain';

function foliageTexture(kind: 'leaf' | 'needle', seed: number) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, R = mulberry(seed);
  x.clearRect(0, 0, 256, 256);
  if (kind === 'leaf') {
    // a cluster of leaves: lots of small ellipses, light on top, shadowed toward the middle
    for (let i = 0; i < 900; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 118, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r * 0.9;
      const light = 0.55 + (1 - r / 118) * 0.1 + (128 - py) / 256 * 0.5 + (R() - 0.5) * 0.25;
      const g = Math.round(52 + light * 58), rr = Math.round(g * (0.74 + R() * 0.2)), b = Math.round(g * (0.34 + R() * 0.12));
      x.fillStyle = `rgb(${rr},${g},${b})`; x.save(); x.translate(px, py); x.rotate(R() * Math.PI); x.beginPath(); x.ellipse(0, 0, 5 + R() * 4, 2.4 + R() * 1.5, 0, 0, Math.PI * 2); x.fill(); x.restore();
    }
  } else {
    // needles: dark green strokes radiating from a twig
    for (let k = 0; k < 9; k++) {
      const by = 20 + k * 26, len = 110 - Math.abs(k - 4) * 12;
      x.strokeStyle = 'rgb(60,45,30)'; x.lineWidth = 2; x.beginPath(); x.moveTo(128 - len, by); x.lineTo(128 + len, by + 6); x.stroke();
      for (let i = 0; i < 160; i++) { const t = R() * 2 - 1, px = 128 + t * len, py = by + t * 3, ang = (R() - 0.5) * 1.6 + Math.PI / 2 * (R() < 0.5 ? 1 : -1), l = 8 + R() * 10; const g = Math.round(52 + R() * 46); x.strokeStyle = `rgb(${Math.round(g * 0.68)},${g},${Math.round(g * 0.5)})`; x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(ang) * l * 0.4, py + Math.sin(ang) * l); x.stroke(); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** a card (quad) centred at p, facing n, w × h, with normals bent along `bend` (outward from the crown) */
function card(p: THREE.Vector3, n: THREE.Vector3, up: THREE.Vector3, w: number, h: number, bend: THREE.Vector3) {
  const g = new THREE.PlaneGeometry(w, h); const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), n, up).setPosition(p);
  g.applyMatrix4(m);
  const nrm = g.getAttribute('normal') as THREE.BufferAttribute; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, bend.x, bend.y, bend.z);
  return g;
}
function cylinder(r0: number, r1: number, h: number, from: THREE.Vector3, dir: THREE.Vector3) {
  const g = new THREE.CylinderGeometry(r1, r0, h, 7, 1, true); g.translate(0, h / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); g.applyQuaternion(q); g.translate(from.x, from.y, from.z);
  return g;
}
const clean = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };

/** how far in front of the camera leaves dissolve, so nothing hides your tank (metres; set by the view every frame) */
export const leafClear = { value: 0 };
/** a card's two faces share one bent normal: without this the side turned from you is lit from behind and goes black */
function leafMaterial(map: THREE.Texture, alphaTest: number, roughness: number) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest, side: THREE.DoubleSide, roughness });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uClear = leafClear;
    sh.fragmentShader = 'uniform float uClear;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      { float d = length(vViewPosition), off = length(vViewPosition.xy) / max(0.001, vViewPosition.z); // a round window over the middle of the view
        float keep = max(smoothstep(uClear * 0.82, uClear, d), smoothstep(0.5, 0.95, off) * smoothstep(1.5, 5.0, d));
        float dith = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (keep < dith * 0.98 + 0.01) discard; }`).replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  m.customProgramCacheKey = () => 'iron-leaf2'; return m;
}

export interface TreeType { bark: THREE.BufferGeometry; leaves: THREE.BufferGeometry; barkMat: THREE.Material; leafMat: THREE.Material; height: number }
let barkMat: THREE.MeshStandardMaterial | null = null;
const L = new THREE.TextureLoader();

/** a broadleaf (oak-like) tree, about 1 unit tall: scale it to the height you want */
export function broadleaf(seed: number): TreeType {
  const R = mulberry(seed);
  barkMat ??= (() => { const m = new THREE.MeshStandardMaterial({ map: L.load(barkC), normalMap: L.load(barkN), roughness: 0.95 }); m.map!.colorSpace = THREE.SRGBColorSpace; m.map!.wrapS = m.map!.wrapT = THREE.RepeatWrapping; return m; })();
  const bark: THREE.BufferGeometry[] = [], leaves: THREE.BufferGeometry[] = [];
  bark.push(cylinder(0.045, 0.028, 0.5, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
  const crown = new THREE.Vector3(0, 0.66, 0);
  for (let i = 0; i < 4; i++) { const a = R() * 6.28, d = new THREE.Vector3(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6); bark.push(cylinder(0.022, 0.008, 0.3, new THREE.Vector3(0, 0.38 + R() * 0.12, 0), d)); }
  const nC = 26;
  for (let i = 0; i < nC; i++) {
    const dir = new THREE.Vector3(R() * 2 - 1, R() * 1.4 - 0.4, R() * 2 - 1).normalize(), p = crown.clone().add(dir.clone().multiply(new THREE.Vector3(0.3, 0.24, 0.3)));
    const n = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize(), s = 0.22 + R() * 0.12;
    leaves.push(card(p, n, new THREE.Vector3(0, 1, 0), s, s, dir.clone().add(new THREE.Vector3(0, 0.4, 0)).normalize()));
  }
  const leafMat = leafMaterial(foliageTexture('leaf', seed), 0.45, 0.85);
  return { bark: mergeGeometries(bark.map(clean))!, leaves: mergeGeometries(leaves.map(clean))!, barkMat, leafMat, height: 1 };
}
/** a pine: a straight trunk, tiers of drooping needle cards */
export function pine(seed: number): TreeType {
  const R = mulberry(seed);
  barkMat ??= (() => { const m = new THREE.MeshStandardMaterial({ map: L.load(barkC), normalMap: L.load(barkN), roughness: 0.95 }); m.map!.colorSpace = THREE.SRGBColorSpace; m.map!.wrapS = m.map!.wrapT = THREE.RepeatWrapping; return m; })();
  const bark = [cylinder(0.026, 0.003, 0.97, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))], leaves: THREE.BufferGeometry[] = [];
  const tiers = 11;
  for (let k = 0; k < tiers; k++) {
    const q = k / (tiers - 1), y = 0.2 + q * 0.73, r = 0.27 * Math.pow(1 - q, 0.85) + 0.035 + R() * 0.02, n = k > 6 ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + R() * 0.5 + k, out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const p = new THREE.Vector3(0, y, 0).addScaledVector(out, r * 0.5), droop = new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(-out.z, 0, out.x), 1.25);
      leaves.push(card(p, droop, out, r * 1.15, 0.075 + 0.085 * (1 - q), out.clone().add(new THREE.Vector3(0, 0.6, 0)).normalize()));
    }
    // a flat card on top of each tier, so the tree reads from above as well
    const top = card(new THREE.Vector3(0, y + 0.02, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), r * 1.6, r * 1.6, new THREE.Vector3(0, 1, 0));
    top.rotateY(R() * 6.28); leaves.push(top);
  }
  const leafMat = leafMaterial(foliageTexture('needle', seed), 0.4, 0.9);
  return { bark: mergeGeometries(bark.map(clean))!, leaves: mergeGeometries(leaves.map(clean))!, barkMat, leafMat, height: 1 };
}

/** three metres of hedge: a thick, uneven bank of leaves with a few bare stems at its foot */
export function hedge(seed: number): TreeType {
  const R = mulberry(seed), t = broadleaf(seed), leaves: THREE.BufferGeometry[] = [], bark: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 30; i++) {
    const p = new THREE.Vector3((R() - 0.5) * 3, 0.35 + R() * 0.85, (R() - 0.5) * 0.7), out = new THREE.Vector3((R() - 0.5) * 0.5, p.y - 0.4, p.z * 2.2).normalize(), s = 0.8 + R() * 0.45;
    leaves.push(card(p, new THREE.Vector3(R() * 1.2 - 0.6, R() - 0.5, R() * 2 - 1).normalize(), new THREE.Vector3(0, 1, 0), s, s * 0.85, out));
  }
  for (let i = 0; i < 7; i++) bark.push(cylinder(0.035, 0.015, 0.8, new THREE.Vector3((R() - 0.5) * 2.8, 0, (R() - 0.5) * 0.4), new THREE.Vector3(R() - 0.5, 1.4, R() - 0.5)));
  return { ...t, bark: mergeGeometries(bark.map(clean))!, leaves: mergeGeometries(leaves.map(clean))! };
}

/** instance a tree type: two InstancedMeshes (bark, foliage) with per-instance tint */
export function instanceTrees(t: TreeType, mats: THREE.Matrix4[], seed: number, shadows: boolean) {
  const g = new THREE.Group(), R = mulberry(seed);
  const tints = mats.map(() => { const k = 0.82 + R() * 0.32; return new THREE.Color(k * (0.95 + R() * 0.1), k, k * (0.9 + R() * 0.1)); });
  for (const [geo, mat] of [[t.bark, t.barkMat], [t.leaves, t.leafMat]] as [THREE.BufferGeometry, THREE.Material][]) {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, mats.length)); im.count = mats.length;
    mats.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, tints[i]); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = shadows; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im);
  }
  return g;
}

// The craft: five hulls, and every one of Pip's six upgrade lines as a part you can see (docs/research/launch-upgrade.md
// rule 3). Nose along +x, wings along z, about 1 unit long; the pilot rides on top.
import * as THREE from 'three';
import { makeRig, tealTint, type Rig } from './skyModels';
import type { UpId } from '../../systems/skyward';
import { TEX } from './rock';

export type Ups = Partial<Record<UpId, number>>;
export interface CraftOpts { dye?: [wing: number, trim: number]; up?: Ups }
export interface Craft { g: THREE.Group; flame: THREE.Group; charges: THREE.Object3D[]; tips: [THREE.Vector3, THREE.Vector3]; wings: THREE.Object3D[] }
/** the time that scarves, ribbons and cloth flutter by (shared by every craft and by the kelp) */
export const scarfT = { value: 0 };
const TAU = Math.PI * 2, side = THREE.DoubleSide;
const canvas = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const mat = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, side, ...o });
const brass = () => mat(0xe0a848, { metalness: 0.85, roughness: 0.28 }), copper = () => mat(0xd88850, { metalness: 0.85, roughness: 0.32 }), bamboo = () => mat(0xd2ac62, { roughness: 0.55 }), dark = () => mat(0x6a4526);
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, r2 = r) => { const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, d.length(), 7), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** the First Page: your own handwriting, a blot, a margin, the creases of seven folds */
let page: THREE.CanvasTexture | null = null;
export function pageTexture() {
  return (page ??= canvas(512, 512, (g) => {
    g.fillStyle = '#fbf4e2'; g.fillRect(0, 0, 512, 512); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(190,150,90,${0.02 + R() * 0.03})`; g.beginPath(); g.arc(R() * 512, R() * 512, 10 + R() * 50, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(100,130,190,0.3)'; g.lineWidth = 1.5; for (let y = 34; y < 512; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.strokeStyle = 'rgba(220,90,90,0.5)'; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 512); g.stroke();
    g.strokeStyle = 'rgba(38,44,92,0.8)'; g.lineCap = 'round'; for (let y = 30; y < 500; y += 30) { let x = 78; const end = 300 + R() * 190; while (x < end) { const w = 14 + R() * 36; g.lineWidth = 1.6 + R(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < w; k += 5) g.quadraticCurveTo(x + k + 1, y - 4 - R() * 9, x + k + 5, y - R() * 3); g.stroke(); x += w + 10; } }
    g.fillStyle = 'rgba(38,44,92,0.75)'; g.beginPath(); g.arc(400, 122, 13, 0, TAU); g.arc(414, 134, 7, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(120,90,50,0.35)'; g.lineWidth = 2; for (const [a, b, c, d] of [[0, 0, 512, 512], [256, 0, 256, 512], [512, 60, 60, 512]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  }));
}
/** sailcloth: a dyed weave with stitched seams, a contrast hem and, as the wings improve, more bands of colour */
const cloth = (base: number, trim: number, bands: number) => canvas(256, 512, (g) => {
  g.fillStyle = hex(base); g.fillRect(0, 0, 256, 512); g.globalAlpha = 0.07; for (let i = 0; i < 256; i += 3) { g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(i, 0, 1, 512); } for (let i = 0; i < 512; i += 3) { g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(0, i, 256, 1); } g.globalAlpha = 1;
  g.fillStyle = hex(trim); g.fillRect(0, 440, 256, 72); for (let b = 0; b < bands; b++) g.fillRect(0, 392 - b * 74, 256, 26);
  g.strokeStyle = 'rgba(70,45,30,0.55)'; g.setLineDash([9, 7]); g.lineWidth = 2.5; for (const y of [124, 250, 376, 436]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } g.beginPath(); g.moveTo(236, 0); g.lineTo(236, 512); g.stroke(); g.setLineDash([]);
  const q = g.createLinearGradient(0, 0, 256, 0); q.addColorStop(0, 'rgba(255,255,255,0.18)'); q.addColorStop(0.35, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(60,20,40,0.22)'); g.fillStyle = q; g.fillRect(0, 0, 256, 512);
});
/** moth wings: powder, veins, and eyes that look back */
const mothTex = () => canvas(512, 512, (g) => {
  const q = g.createRadialGradient(256, 0, 20, 256, 60, 520); q.addColorStop(0, '#f4e6ff'); q.addColorStop(0.4, '#b9a0e4'); q.addColorStop(0.75, '#7b5fb8'); q.addColorStop(1, '#3a2a63'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(48,30,86,0.5)'; g.lineWidth = 4; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(256, -10); g.quadraticCurveTo(256 + i * 30, 220, 256 + i * 56, 512); g.stroke(); }
  g.strokeStyle = 'rgba(255,240,210,0.65)'; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 440 + ((x / 32) % 2) * 22); g.stroke();
  const eye = (x: number, y: number, r: number) => { for (const [k, c] of [[1, '#2a1b4c'], [0.82, '#ffcf70'], [0.6, '#e0683c'], [0.42, '#241540'], [0.14, '#fff6dc']] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(x - (k < 0.2 ? r * 0.16 : 0), y - (k < 0.2 ? r * 0.18 : 0), r * k, 0, TAU); g.fill(); } }; eye(250, 300, 78);
  g.globalAlpha = 0.25; for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? '#fff' : '#d8b8ff'; g.fillRect((i * 97) % 512, (i * 61 + ((i * i) % 47)) % 512, 2, 2); } g.globalAlpha = 1;
});

/** a stretched surface: leading edge and trailing edge as curves of the span (0 root, 1 tip), bellied between its ribs */
function sail(le: (u: number) => [number, number, number], te: (u: number) => [number, number, number], belly: number, ribs: number): THREE.BufferGeometry {
  const N = 28, M = 10, P: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N, a = le(u), b = te(u), bil = 0.35 + 0.65 * Math.abs(Math.sin(u * ribs * Math.PI)); for (let j = 0; j <= M; j++) { const v = j / M; P.push(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v + Math.sin(Math.min(1, v * 1.5) * Math.PI * 0.7) * belly * bil, a[2] + (b[2] - a[2]) * v); U.push(v, 1 - u); if (i && j) { const k = i * (M + 1) + j, w = k - M - 1; I.push(w - 1, w, k, w - 1, k, k - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** cloth that trembles at its trailing edge */
const flutter = (m: THREE.MeshStandardMaterial, k = 0.012) => { m.onBeforeCompile = (sh) => { sh.uniforms.uT = scarfT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.y += sin(uT * 21.0 + position.z * 22.0 + uv.x * 5.0) * uv.x * uv.x * ${k.toFixed(4)};`); }; m.customProgramCacheKey = () => 'flutter' + k; return m; };
const tri = (...p: number[][]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap(([x, , z]) => [x * 0.9 + 0.5, z * 1.1 + 0.5]), 2)); g.computeVertexNormals(); return g; };
/** a ribbon streaming back from the origin along −x */
const ribbon = (len: number, w: number, c: number, amp = 1) => {
  const g = new THREE.PlaneGeometry(len, w, 22, 1); g.translate(-len / 2, 0, 0); const m = mat(c, { roughness: 0.9 });
  m.onBeforeCompile = (sh) => { sh.uniforms.uT = scarfT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n float k = -position.x; transformed.y += (sin(uT * 13.0 - k * 16.0) * k * 0.16 - k * 0.08) * ${amp.toFixed(2)}; transformed.z += cos(uT * 9.0 - k * 12.0) * k * 0.2 * ${amp.toFixed(2)};`); }; m.customProgramCacheKey = () => 'ribbon' + amp; return new THREE.Mesh(g, m);
};
const feather = (len: number, c: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-len * 0.35, len * 0.17, -len, len * 0.03); s.quadraticCurveTo(-len * 0.5, -len * 0.15, 0, 0); const g = new THREE.ShapeGeometry(s, 8); g.rotateX(-Math.PI / 2); return new THREE.Mesh(g, mat(c, { roughness: 0.9 })); };

const SPAN = [0.42, 0.5, 0.74, 0.62, 0.72];

export function buildCraft(tier: number, morph: number, o: CraftOpts = {}): Craft {
  const g = new THREE.Group(), up = o.up ?? {}, L = (k: UpId) => up[k] ?? 0, wings: THREE.Object3D[] = [], charges: THREE.Object3D[] = [];
  const W = L('wings'), B = L('body'), half = SPAN[tier] * (1 + 0.035 * W), wingY = tier === 0 ? 0.06 : 0.08;
  const add = <T extends THREE.Object3D>(q: T) => { g.add(q); return q; };
  const bands = Math.min(4, Math.floor(W / 2) + (tier > 1 ? 1 : 0)), dyes: [number, number][] = [[0, 0], [0xffd060, 0xe8584a], [0xf6e8c8, 0x3f9fc0], [0xe8573e, 0xfff0d0], [0, 0]];
  const [dyeA, dyeB] = o.dye ?? dyes[tier], sailM = () => flutter(new THREE.MeshStandardMaterial({ map: cloth(dyeA, dyeB, bands), roughness: 0.82, side }));
  const pair = (f: (s: number) => THREE.Object3D) => { for (const s of [1, -1]) { const q = f(s); wings.push(q); add(q); } };
  const wood = new THREE.MeshStandardMaterial({ map: TEX.plank(), color: B >= 6 ? 0xd05a3c : B >= 5 ? 0xf6ecd8 : B >= 4 ? 0xb49a80 : 0xe8b878, roughness: B >= 6 ? 0.18 : 0.6 });

  if (tier === 0) { // the First Page, folded: wings with a dihedral, their inner folds, the double keel, turned-up tips
    const paper = new THREE.MeshStandardMaterial({ map: pageTexture(), roughness: 0.85, side, flatShading: true }), under = new THREE.MeshStandardMaterial({ map: pageTexture(), color: 0xe4d6b8, roughness: 0.9, side, flatShading: true }), z = half;
    for (const s of [1, -1]) {
      add(new THREE.Mesh(tri([0.62, 0.02, 0], [-0.46, 0.1, s * z], [-0.46, 0.035, s * 0.035]), paper)); add(new THREE.Mesh(tri([0.62, 0.022, 0], [-0.46, 0.112, s * z * 0.56], [-0.46, 0.05, s * 0.036]), paper));
      add(new THREE.Mesh(tri([0.62, 0.02, 0], [-0.46, 0.035, s * 0.035], [-0.43, -0.18, 0]), under));
      add(new THREE.Mesh(tri([-0.46, 0.1, s * z], [-0.12, 0.075, s * z * 0.69], [-0.5, 0.215, s * z * 1.05]), paper));
      if (W >= 1) add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.05), mat(0xffb8a0, { roughness: 0.6 })), -0.24, 0.103, s * z * 0.42, -Math.PI / 2 + s * 0.17, 0, s * 0.5)); // tape
    }
    if (B >= 1) add(at(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 8), mat(0xe8584a)), 0.56, 0.005, 0, 0, 0, -Math.PI / 2)); // a card nose
  } else if (tier === 1) { // Kite-Wing: a patchwork diamond over crossed spars, a tail of bows
    const m = sailM(); pair((s) => new THREE.Mesh(sail((u) => [0.6 - u * 0.52, wingY + 0.02 + u * 0.13, s * u * half], (u) => [-0.5 + u * 0.44, wingY + u * 0.12, s * u * half], 0.075, 1), m));
    const bm = bamboo(); add(rod(V(0.62, wingY, 0), V(-0.52, wingY - 0.01, 0), 0.016, bm)); for (const s of [1, -1]) add(rod(V(0.06, wingY - 0.02, 0), V(0.06, wingY + 0.14, s * half * 1.03), 0.013, bm)), add(rod(V(0.02, wingY - 0.18, 0), V(0.05, wingY + 0.07, s * half * 0.6), 0.004, dark()));
    add(rod(V(0.02, wingY, 0), V(0.02, wingY - 0.19, 0), 0.012, bm)); const rb = ribbon(0.95, 0.018, 0xe8584a, 0.8); add(at(rb, -0.5, wingY, 0));
    for (let i = 1; i <= 4; i++) { const b = new THREE.Mesh(tri([0, 0, 0], [0.03, 0.05, 0.05], [-0.03, 0.05, 0.05]), mat([0xffcf4a, 0x4ac0c8, 0xff8a9a, 0xffffff][i - 1])), c = b.clone(); c.rotation.x = Math.PI; const q = new THREE.Group(); q.add(b, c); q.userData.bow = i * 0.2; add(at(q, -0.5 - i * 0.2, wingY - i * 0.016, 0)); }
  } else if (tier === 2) { // Sail-Glider: long ribbed sails on a bamboo frame, wire-braced, a wicker seat
    const m = sailM(), le = (u: number): [number, number, number] => [0.2 - u * u * 0.26, wingY + 0.02 + Math.sin(u * 1.6) * 0.13, u * half], te = (u: number): [number, number, number] => [-0.26 - 0.035 * Math.abs(Math.sin(u * 5 * Math.PI)) + u * 0.1, wingY + Math.sin(u * 1.6) * 0.12, u * half], bm = bamboo();
    pair((s) => { const q = new THREE.Group(); q.add(new THREE.Mesh(sail((u) => { const p = le(u); return [p[0], p[1], p[2] * s]; }, (u) => { const p = te(u); return [p[0], p[1], p[2] * s]; }, 0.05, 5), m)); for (let k = 0; k <= 5; k++) { const a = le(k / 5), b = te(k / 5); q.add(rod(V(a[0], a[1] + 0.006, a[2] * s), V(b[0] + 0.02, b[1] + 0.012, b[2] * s), 0.007, bm)); } const pts = [0, 0.25, 0.5, 0.75, 1].map((u) => { const p = le(u); return V(p[0] + 0.005, p[1], p[2] * s); }); q.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.014, 7), bm)); for (const u of [0.35, 0.8]) { const p = le(u); q.add(rod(V(0.02, -0.17, 0), V(p[0] - 0.1, p[1], p[2] * s), 0.0035, dark())); } return q; });
    add(rod(V(0.56, 0.0, 0), V(-0.62, 0.03, 0), 0.026, bm, 0.018)); add(rod(V(0.02, wingY, 0), V(0.02, -0.18, 0), 0.012, bm)); const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.09, 14, 1, true), mat(0xb98848, { roughness: 1 })); add(at(seat, 0.02, 0.06, 0));
  } else if (tier === 3) { // Rocket-Wing: a varnished teardrop hull, swept cloth wings with brass tips
    const hull = new THREE.Mesh(new THREE.LatheGeometry([[0.0, -0.58], [0.03, -0.56], [0.06, -0.4], [0.1, -0.1], [0.115, 0.14], [0.09, 0.36], [0.04, 0.5], [0.0, 0.54]].map(([x, y]) => new THREE.Vector2(x, y)), 20), wood); hull.rotation.z = -Math.PI / 2; add(hull);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 16), brass()); add(at(nose, 0.5, 0, 0, 0, 0, -Math.PI / 2)); for (const x of [-0.26, 0.02, 0.27]) add(at(new THREE.Mesh(new THREE.TorusGeometry(x === 0.27 ? 0.104 : x < -0.1 ? 0.084 : 0.113, 0.008, 6, 24), brass()), x, 0, 0, 0, Math.PI / 2));
    const m = sailM(); pair((s) => { const q = new THREE.Group(); q.add(new THREE.Mesh(sail((u) => [0.26 - u * 0.42, wingY - 0.03 + u * 0.09, s * (0.07 + u * half)], (u) => [-0.22 - u * 0.24, wingY - 0.03 + u * 0.09, s * (0.07 + u * half)], 0.045, 3), m)); q.add(rod(V(0.265, wingY - 0.03, s * 0.07), V(-0.16, wingY + 0.06, s * (0.07 + half)), 0.013, dark())); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), brass()); q.add(at(tip, -0.17, wingY + 0.06, s * (0.075 + half))); return q; });
  } else { // the Moth: four powdered wings that breathe, a furred body, feathered antennae
    const mt = mothTex(), m = flutter(new THREE.MeshStandardMaterial({ map: mt, roughness: 0.7, side, emissive: 0xffffff, emissiveMap: mt, emissiveIntensity: 0.22 }), 0.01);
    pair((s) => { const q = new THREE.Group(), f = new THREE.Mesh(sail((u) => [0.22 + Math.sin(u * 2.4) * 0.13 - u * 0.06, wingY + u * 0.16, s * u * half], (u) => [-0.12 + u * 0.06, wingY + u * 0.14, s * u * half * 0.96], 0.03, 2), m), h = new THREE.Mesh(sail((u) => [-0.05 - u * 0.1, wingY - 0.012 + u * 0.05, s * u * half * 0.68], (u) => [-0.34 - Math.sin(u * 2.6) * 0.16, wingY - 0.015 + u * 0.05, s * u * half * 0.66], 0.03, 2), m); q.add(f, h); q.userData.flap = s; return q; });
    const fur = mat(0x8a74b4, { roughness: 1 }); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.085 - Math.abs(i - 1.6) * 0.013, 14, 10), i % 2 ? fur : mat(0xf0e4c8, { roughness: 1 })); b.scale.set(1.15, 1, 1); add(at(b, 0.24 - i * 0.12, 0.015, 0)); }
    for (const s of [1, -1]) { const c = new THREE.QuadraticBezierCurve3(V(0.3, 0.06, s * 0.03), V(0.5, 0.17, s * 0.09), V(0.6, 0.1, s * 0.2)); add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.006, 5), dark())); for (let k = 2; k < 9; k++) { const p = c.getPoint(k / 9); for (const q of [1, -1]) add(rod(p, V(p.x - 0.02, p.y + q * 0.04 * (1 - k / 14), p.z + s * 0.012), 0.003, fur)); } }
  }
  // the keel spar and nose that Body upgrades dress the light craft with
  if (tier === 1 || tier === 2) { if (B >= 2) add(at(new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.13, 10), wood), 0.62, tier === 1 ? wingY : 0, 0, 0, 0, -Math.PI / 2)); if (B >= 3) for (const s of [1, -1]) add(rod(V(0.42, -0.02, s * 0.045), V(-0.42, 0.0, s * 0.045), 0.011, bamboo())); }

  // --- Glider: tail feathers, flaps, slats, a second wing, the gull's own feathers
  const G = L('glider');
  if (tier > 0 && tier < 4) { const fin = new THREE.Mesh(tri([-0.32, 0.05, 0], [-0.56, 0.27, 0], [-0.52, 0.03, 0]), mat(dyeB)); add(fin); const tp = new THREE.Mesh(sail((u) => [-0.36 - u * 0.05, 0.05, u * 0.19 - 0.0], (u) => [-0.54, 0.05, u * 0.19], 0.012, 1), sailM()); add(tp); const t2 = tp.clone(); t2.scale.z = -1; add(t2); }
  if (G >= 1) for (let k = -2; k <= 2; k++) { const f = feather(0.24 - Math.abs(k) * 0.02, k % 2 ? 0xffffff : 0x5a6a8a); add(at(f, -0.46, 0.055 + Math.abs(k) * 0.004, k * 0.022, 0, k * 0.24)); }
  const wx = tier === 0 ? -0.46 : tier === 1 ? -0.2 : tier === 3 ? -0.33 : -0.24;
  if (G >= 2) for (const s of [1, -1]) add(at(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.008, half * 0.42), mat(0xff9a5a)), wx - 0.02, wingY + 0.055, s * half * 0.5, s * -0.12, 0, 0.3));
  if (G >= 3) for (const s of [1, -1]) add(rod(V(tier === 0 ? 0.3 : 0.24, wingY + 0.02, s * half * 0.22), V(tier === 0 ? -0.16 : 0.05, wingY + 0.12, s * half * 0.8), 0.01, brass()));
  if (G >= 4 && tier < 4) { const m = sailM(), y = wingY + 0.27; for (const s of [1, -1]) { add(new THREE.Mesh(sail((u) => [0.2 - u * 0.1, y + u * 0.04, s * u * half * 0.72], (u) => [-0.06 - u * 0.02, y + u * 0.035, s * u * half * 0.72], 0.03, 3), m)); for (const u of [0.28, 0.62]) add(rod(V(0.02, wingY + 0.03 + u * 0.08, s * half * u), V(0.06, y + u * 0.03, s * half * u), 0.007, bamboo())); } }
  if (G >= 5) for (const s of [1, -1]) for (let k = 0; k < 4; k++) add(at(feather(0.2 - k * 0.02, k % 2 ? 0xe8eef4 : 0x8a96ac), (tier === 3 ? -0.2 : -0.02) - k * 0.05, wingY + 0.12, s * half * (0.98 - k * 0.03), 0, s * -(0.95 - k * 0.16)));

  // --- Rocket: a firework, a pair, a kettle, the Lighthouse's flare, a comet in a net
  const Rk = o.up ? L('rocket') : tier === 3 ? 2 : 0, ry = tier === 3 ? -0.17 : -0.12, flame = new THREE.Group();
  const firework = (z: number) => { const f = new THREE.Group(), t = canvas(64, 64, (c) => { c.fillStyle = '#e8483e'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#ffe08a'; for (let i = 0; i < 6; i++) { c.save(); c.translate(((i * 23) % 64), 10 + i * 9); c.rotate(i); c.fillRect(-4, -1.5, 8, 3); c.fillRect(-1.5, -4, 3, 8); c.restore(); } c.fillStyle = '#ffd060'; c.fillRect(0, 0, 64, 5); c.fillRect(0, 59, 64, 5); }); f.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 14), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })), 0, 0, 0, 0, 0, Math.PI / 2), at(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 14), mat(0xffd060)), 0.225, 0, 0, 0, 0, -Math.PI / 2)); f.add(rod(V(-0.12, 0.03, 0), V(-0.42, 0.03, 0), 0.006, bamboo())); return at(f, -0.06, ry, z); };
  if (Rk === 1) add(firework(0)); if (Rk === 2) { add(firework(0.06)); add(firework(-0.06)); }
  if (Rk === 3) { const k = new THREE.Group(), c = copper(); k.add(new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 14), c), at(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 12), c), -0.13, 0.01, 0, 0, 0, Math.PI / 2 - 0.25), at(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 18, Math.PI), dark()), 0, 0.07, 0), at(new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), brass()), 0, 0.115, 0), at(new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.008, 6, 22), brass()), 0, 0, 0, Math.PI / 2)); add(at(k, -0.02, ry - 0.03, 0)); }
  if (Rk === 4) { const k = new THREE.Group(), b = brass(); k.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc860, emissiveIntensity: 1.3, roughness: 0.3 })), 0, 0, 0, 0, 0, Math.PI / 2)); for (const x of [-0.11, 0.11]) k.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.03, 16), b), x, 0, 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 6; i++) k.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.01, 0.01), b), 0, Math.sin(i * 1.047) * 0.07, Math.cos(i * 1.047) * 0.07)); k.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 16), b), 0.17, 0, 0, 0, 0, -Math.PI / 2)); add(at(k, -0.04, ry, 0)); }
  if (Rk >= 5) { const k = new THREE.Group(); k.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), new THREE.MeshStandardMaterial({ color: 0xbfeaff, emissive: 0x58c0ff, emissiveIntensity: 1.7, flatShading: true }))); const net = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(0.1, 8, 6)), new THREE.LineBasicMaterial({ color: 0x8a6a3a })); k.add(net, at(ribbon(0.34, 0.05, 0x9fdcff), -0.07, 0, 0)); add(at(k, 0, ry - 0.02, 0)); }
  // the flame: a bright core in a soft glow
  const fl = (c: number, l: number, r: number, a: number) => { const q = new THREE.ConeGeometry(r, l, 14, 6, true); q.rotateZ(Math.PI / 2); q.translate(-l / 2, 0, 0); return new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, uT: scarfT, a: { value: a }, l: { value: l } }, vertexShader: 'uniform float uT, l; varying float k; void main(){ k = clamp(-position.x / l, 0.0, 1.0); vec3 p = position; p.yz *= 1.0 + 0.25 * sin(uT * 47.0 + k * 9.0); p.y += sin(uT * 31.0 - k * 8.0) * k * 0.03; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform vec3 c; uniform float a; varying float k; void main(){ float q = (1.0 - k) * (1.0 - k) * a * smoothstep(0.0, 0.06, k); gl_FragColor = vec4(c * q, q); }' })); };
  const blue = Rk >= 5; flame.add(fl(blue ? 0x50a8ff : 0xff7a20, 0.5, 0.075, 0.9), fl(blue ? 0xd0f4ff : 0xfff0a0, 0.28, 0.04, 1.4)); at(flame, Rk === 3 ? -0.22 : -0.24, ry, 0); flame.visible = false; add(flame);

  // --- Boosters: pouches of sneeze powder tied under the wings, one per charge
  for (let i = 0; i < L('booster'); i++) { const q = new THREE.Group(), s = i % 2 ? -1 : 1, z = s * half * (i < 2 ? 0.34 : 0.62), c = [0xff8aa8, 0x8ad8c8, 0xffcf60, 0xb8a0f0][i]; const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), mat(c, { roughness: 1 })); b.scale.set(1, 1.1, 1); q.add(b, at(new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.05, 10, 1, true), mat(c, { roughness: 1 })), 0, 0.065, 0, Math.PI), at(new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12), mat(0x7a5232)), 0, 0.047, 0, Math.PI / 2)); add(at(q, 0.02, wingY - 0.06 + (tier === 0 ? 0.0 : 0.02), z)); charges.push(q); }

  // the pilot: the little fish from the Deep, and once the feathers come in, a penguin leaning into the wind
  const pilot = new THREE.Group(), fish = morph < 3; pilot.position.set(fish ? 0.02 : -0.06, tier === 0 ? 0.045 : tier === 3 ? 0.1 : tier === 4 ? 0.07 : 0.1, 0); g.add(pilot); g.userData.pilot = pilot;
  if (morph >= 0) void (fish ? makeRig('fish', 0.4, 'length', tealTint) : makeRig('penguin', 0.44)).then((q) => {
    q.play(fish ? 'swim' : 'idle', 1.4); g.userData.rig = q; q.group.rotation.y = Math.PI / 2; const lean = new THREE.Group(); lean.rotation.z = fish ? 0 : -0.62; lean.add(q.group); pilot.add(lean);
    if (!fish) { // flying goggles, pushed up to the brow: the rig is 1.0735 tall and its eyes sit at 0.76
      const k = new THREE.Group(), lens = mat(0x9fe0f0, { roughness: 0.08, metalness: 0.2 }); for (const x of [-1, 1]) k.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 20), brass()), x * 0.085, 0.86, 0.17, -0.55, x * 0.3), at(new THREE.Mesh(new THREE.CircleGeometry(0.07, 18), lens), x * 0.085, 0.86, 0.172, -0.55, x * 0.3)); k.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.022, 6, 26), mat(0x5a3a26)), 0, 0.83, 0, Math.PI / 2 - 0.2)); k.scale.setScalar(1.0735); (q.body.getObjectByName('body') ?? q.group).add(k); }
  }).catch((e) => console.warn(String(e)));
  if (morph >= 0) pilot.add(at(ribbon(0.42, 0.055, 0xe0483a), fish ? 0.03 : 0.1, fish ? 0.12 : 0.24, 0));
  g.traverse((q) => { const mm = q as THREE.Mesh; if (mm.isMesh) mm.castShadow = false; });
  return { g, flame, charges, tips: [V(-0.2, wingY + 0.1, half), V(-0.2, wingY + 0.1, -half)], wings };
}
/** per-frame life that belongs to the craft itself: the Moth's breathing wings, the pilot's animation, bows on the tail */
export function animateCraft(c: Craft, t: number, dt: number) {
  (c.g.userData.rig as Rig | undefined)?.update(dt); for (const w of c.wings) if (w.userData.flap) w.rotation.x = -w.userData.flap * (0.1 + Math.sin(t * 5) * 0.16);
  for (const q of c.g.children) if (q.userData.bow) { const k = q.userData.bow as number; q.position.y = 0.08 + (Math.sin(t * 13 - k * 16) * k * 0.16 - k * 0.08) * 0.8; q.position.z = Math.cos(t * 9 - k * 12) * k * 0.16; }
}

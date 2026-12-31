// The Nexus asset kits (docs/art-direction.md §8), authored in code: hand-drawn canvas textures and low-poly,
// flat-shaded geometry. Every visible thing is built from these kits so the city reads as one place.
// 1 unit = 1 metre. The Diver is ~1.8 m tall; the Lighthouse ~34 m.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { stoneMat, texBox } from '../../../engine/kit';
import { mulberry32 } from '../../../engine/rng';

const TAU = Math.PI * 2;

// ============================================================ textures (Weather/Ground/Material kits)
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
function tex(c: HTMLCanvasElement, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4;
  return t;
}
const cache = new Map<string, THREE.Texture>();
function cached(k: string, make: () => THREE.Texture) { let t = cache.get(k); if (!t) { t = make(); cache.set(k, t); } return t; }

/** Wet cobblestones: rounded stones in slate mortar, a sheen on each top edge. Returns colour + roughness maps. */
export function cobbleMaps() {
  const make = (rough: boolean) => {
    const [c, g] = canvas(512, 512), R = mulberry32(31);
    g.fillStyle = rough ? '#d0d0d0' : '#14111b'; g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 15; row++) for (let col = 0; col < 13; col++) {
      const cx = col * 40 + (row % 2) * 20 + (R() - 0.5) * 8, cy = row * 35 + (R() - 0.5) * 6, rx = 16 + R() * 4, ry = 13 + R() * 3;
      const pts: [number, number][] = [];
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, j = 0.85 + R() * 0.2; pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]); }
      for (const [ox, oy] of [[0, 0], [512, 0], [0, 512], [512, 512], [-512, 0], [0, -512]]) {
        g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy))); g.closePath();
        if (rough) { g.fillStyle = `rgb(${90 + R() * 40 | 0},${90 + R() * 40 | 0},${90 + R() * 40 | 0})`; g.fill(); }
        else {
          const v = 34 + R() * 22, tint = R();
          g.fillStyle = `rgb(${v + tint * 6 | 0},${v - 2 | 0},${v + 10 + tint * 8 | 0})`; g.fill();
          g.save(); g.clip();
          const hg = g.createLinearGradient(cx + ox - rx, cy + oy - ry, cx + ox + rx, cy + oy + ry);
          hg.addColorStop(0, 'rgba(150,140,185,0.32)'); hg.addColorStop(0.45, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,0.35)');
          g.fillStyle = hg; g.fillRect(cx + ox - rx, cy + oy - ry, rx * 2, ry * 2);
          g.restore();
        }
      }
    }
    if (!rough) { // salt and damp patches
      for (let i = 0; i < 40; i++) { const x = R() * 512, y = R() * 512, r = 10 + R() * 40; const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(${R() < 0.3 ? '200,200,210' : '0,0,0'},${0.08 + R() * 0.08})`); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    }
    return c;
  };
  return { map: cached('cobble', () => tex(make(false), 6)), rough: cached('cobbleR', () => tex(make(true), 6, false)) };
}

/** Ashlar stone blocks with mortar, grime streaks and a wet dark base: the Lighthouse and the facades. */
export function stoneTex(tone: 'pale' | 'dark' | 'tower' = 'pale') {
  return cached('stone' + tone, () => {
    const [c, g] = canvas(256, 512), R = mulberry32(tone === 'dark' ? 6 : 5);
    const base = tone === 'dark' ? [46, 42, 56] : [92, 86, 100];
    g.fillStyle = `rgb(${base[0] - 30},${base[1] - 30},${base[2] - 26})`; g.fillRect(0, 0, 256, 512);
    for (let y = 0, row = 0; y < 512; y += 32, row++) {
      let x = row % 2 ? -24 : 0;
      while (x < 256) { const w = 40 + R() * 36, v = (R() - 0.5) * 18; g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v + 4 | 0})`; g.fillRect(x + 2, y + 2, w - 4, 28); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 2, y + 2, w - 4, 3); x += w; }
    }
    for (let i = 0; i < 26; i++) { const x = R() * 256, w = 2 + R() * 6; const sg = g.createLinearGradient(0, 0, 0, 512); sg.addColorStop(0, 'rgba(10,8,16,0)'); sg.addColorStop(0.3 + R() * 0.4, `rgba(10,8,16,${0.18 + R() * 0.2})`); sg.addColorStop(1, 'rgba(10,8,16,0.1)'); g.fillStyle = sg; g.fillRect(x, 0, w, 512); }
    if (tone === 'tower') return tex(c, 1);
    const wet = g.createLinearGradient(0, 380, 0, 512); wet.addColorStop(0, 'rgba(6,5,12,0)'); wet.addColorStop(1, 'rgba(6,5,12,0.6)'); g.fillStyle = wet; g.fillRect(0, 380, 256, 132);
    g.fillStyle = 'rgba(79,138,125,0.35)'; for (let i = 0; i < 30; i++) g.fillRect(R() * 256, 470 + R() * 40, 4 + R() * 10, 2 + R() * 4);
    return tex(c, 1);
  });
}
export function woodTex() {
  return cached('wood', () => {
    const [c, g] = canvas(256, 256), R = mulberry32(9);
    for (let x = 0; x < 256; x += 32) { const v = (R() - 0.5) * 20; g.fillStyle = `rgb(${78 + v | 0},${66 + v | 0},${58 + v | 0})`; g.fillRect(x, 0, 32, 256); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, 0, 2, 256); g.strokeStyle = 'rgba(30,22,18,0.35)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x + 4 + R() * 24, 0); g.bezierCurveTo(x + R() * 32, 80, x + R() * 32, 170, x + 4 + R() * 24, 256); g.stroke(); } }
    const salt = g.createLinearGradient(0, 170, 0, 256); salt.addColorStop(0, 'rgba(230,230,225,0)'); salt.addColorStop(1, 'rgba(230,230,225,0.45)'); g.fillStyle = salt; g.fillRect(0, 170, 256, 86);
    return tex(c, 1);
  });
}
export function patinaTex() {
  return cached('patina', () => {
    const [c, g] = canvas(128, 128), R = mulberry32(12);
    g.fillStyle = '#9a7a34'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 70; i++) { const x = R() * 128, y = R() * 128, r = 4 + R() * 16; const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, `rgba(79,138,125,${0.5 + R() * 0.4})`); gg.addColorStop(1, 'rgba(79,138,125,0)'); g.fillStyle = gg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(232,196,106,0.35)'; g.fillRect(R() * 128, R() * 128, 2 + R() * 4, 1); }
    return tex(c, 1);
  });
}
export function slateTex() {
  return cached('slate', () => {
    const [c, g] = canvas(256, 256), R = mulberry32(14);
    g.fillStyle = '#16131e'; g.fillRect(0, 0, 256, 256);
    for (let y = 0, row = 0; y < 256; y += 20, row++) for (let x = (row % 2) * 12 - 12; x < 256; x += 24) { const v = (R() - 0.5) * 14; g.fillStyle = `rgb(${38 + v | 0},${36 + v | 0},${52 + v | 0})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22, y); g.lineTo(x + 22, y + 16); g.quadraticCurveTo(x + 11, y + 24, x, y + 16); g.fill(); }
    return tex(c, 1);
  });
}
/** Leaded stained glass. lit = warm interior light; some panes are broken (dark). */
export function glassTex(lit: boolean, seed = 1) {
  return cached('glass' + lit + seed, () => {
    const [c, g] = canvas(64, 128), R = mulberry32(seed * 17 + (lit ? 1 : 0));
    const cols = lit ? ['#ffc070', '#ff9a50', '#ffd890', '#c86a8a', '#6ac8a8', '#ffb060'] : ['#1a1426', '#221a30', '#14101e'];
    g.fillStyle = '#100c14'; g.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 128; y += 16) for (let x = 0; x < 64; x += 16) { if (R() < 0.08) continue; g.fillStyle = cols[(R() * cols.length) | 0]; g.globalAlpha = lit ? 0.75 + R() * 0.25 : 1; g.fillRect(x + 1.5, y + 1.5, 13, 13); }
    g.globalAlpha = 1; return tex(c, 1);
  });
}
export function softTex(kind: 'mist' | 'glow' | 'ripple' | 'beam') {
  return cached('soft' + kind, () => {
    const [c, g] = canvas(128, 128);
    if (kind === 'mist') { const R = mulberry32(3); for (let i = 0; i < 26; i++) { const x = 20 + R() * 88, y = 40 + R() * 48, r = 16 + R() * 30; const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, 'rgba(255,255,255,0.18)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gg; g.fillRect(0, 0, 128, 128); } }
    else if (kind === 'glow') { const gg = g.createRadialGradient(64, 64, 0, 64, 64, 64); gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gg; g.fillRect(0, 0, 128, 128); }
    else if (kind === 'ripple') { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(64, 64, 38, 0, TAU); g.stroke(); }
    else { const gg = g.createLinearGradient(0, 0, 0, 128); gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gg; g.fillRect(0, 0, 128, 128); }
    const t = new THREE.CanvasTexture(c); return t;
  });
}
export function portalTex() {
  return cached('portal', () => {
    const [c, g] = canvas(256, 256);
    const gg = g.createRadialGradient(128, 128, 10, 128, 128, 128); gg.addColorStop(0, '#bff8ff'); gg.addColorStop(0.35, '#2a9ab0'); gg.addColorStop(1, '#04161e'); g.fillStyle = gg; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(160,240,255,0.5)'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); for (let a = 0; a < 10; a += 0.1) { const r = 10 + a * 11 + i * 2; g.lineTo(128 + Math.cos(a + i * 0.9) * r, 128 + Math.sin(a + i * 0.9) * r); } g.stroke(); }
    return tex(c, 1);
  });
}
/** Painted hanging signs: the Studio's palette-and-brush, the Lighthouse's ship-bell. */
export function signTex(kind: 'studio' | 'keeper') {
  return cached('sign' + kind, () => {
    const [c, g] = canvas(256, 160);
    g.fillStyle = '#2a1a14'; g.beginPath(); g.roundRect(4, 4, 248, 152, 14); g.fill();
    g.strokeStyle = '#b8913a'; g.lineWidth = 6; g.beginPath(); g.roundRect(10, 10, 236, 140, 10); g.stroke();
    if (kind === 'studio') {
      g.fillStyle = '#d8c8a8'; g.beginPath(); g.ellipse(110, 82, 62, 44, -0.2, 0, TAU); g.fill();
      g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(132, 104, 12, 9, 0, 0, TAU); g.fill();
      for (const [x, y, col] of [[80, 60, '#c83a4a'], [110, 52, '#e8c060'], [140, 64, '#4a8adf'], [74, 92, '#6ac86a']] as [number, number, string][]) { g.fillStyle = col; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill(); }
      g.strokeStyle = '#8a6a4a'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(160, 120); g.lineTo(222, 40); g.stroke();
      g.fillStyle = '#e86aa0'; g.beginPath(); g.ellipse(228, 32, 8, 14, 0.6, 0, TAU); g.fill();
    } else {
      g.fillStyle = '#c9a24a'; g.beginPath(); g.moveTo(128, 30); g.quadraticCurveTo(82, 40, 80, 118); g.lineTo(176, 118); g.quadraticCurveTo(174, 40, 128, 30); g.fill();
      g.fillStyle = '#2a1a14'; g.beginPath(); g.arc(128, 124, 10, 0, TAU); g.fill();
      g.fillStyle = '#fff1c8'; g.font = '700 22px "Cormorant Garamond", serif'; g.textAlign = 'center'; g.fillText('VEY', 128, 148);
    }
    return tex(c, 1);
  });
}

// ============================================================ materials
export const M = {
  stone: () => new THREE.MeshStandardMaterial({ map: stoneTex('pale'), roughness: 0.78, metalness: 0.05, flatShading: true }),
  darkStone: () => new THREE.MeshStandardMaterial({ map: stoneTex('dark'), roughness: 0.6, metalness: 0.1, flatShading: true }),
  brass: () => new THREE.MeshStandardMaterial({ map: patinaTex(), roughness: 0.42, metalness: 0.75, flatShading: true }),
  iron: () => new THREE.MeshStandardMaterial({ color: 0x16131c, roughness: 0.5, metalness: 0.7, flatShading: true }),
  wood: () => new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.85, flatShading: true }),
  slate: () => new THREE.MeshStandardMaterial({ map: slateTex(), roughness: 0.55, metalness: 0.15, flatShading: true }),
  glass: (lit: boolean, seed = 1) => new THREE.MeshStandardMaterial({ map: glassTex(lit, seed), emissive: lit ? 0xffffff : 0x000000, emissiveMap: lit ? glassTex(lit, seed) : null, emissiveIntensity: lit ? 1.15 : 0, roughness: 0.2, metalness: 0.1 }),
  glow: (col: number, opacity = 0.8) => new THREE.SpriteMaterial({ map: softTex('glow'), color: col, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }),
  flat: (col: number, rough = 0.8) => new THREE.MeshStandardMaterial({ color: col, roughness: rough, flatShading: true }),
};

/** UVs on box faces scale with size so textures keep a consistent density (2 m per tile). */
function boxUV(geo: THREE.BoxGeometry, w: number, h: number, d: number, tile = 2) {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / (tile * 2)); }
  uv.needsUpdate = true; return geo;
}
export function box(w: number, h: number, d: number, mat: THREE.Material, tile = 2) { const m = new THREE.Mesh(boxUV(new THREE.BoxGeometry(w, h, d), w, h, d, tile), mat); m.castShadow = m.receiveShadow = true; return m; }
function lathe(profile: [number, number][], seg: number, mat: THREE.Material) { const m = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat); m.castShadow = true; return m; }

function lancetGeo(w: number, h: number) {
  const s = new THREE.Shape();
  const spring = h - w * 0.8;
  s.moveTo(-w / 2, 0); s.lineTo(-w / 2, spring);
  s.quadraticCurveTo(-w / 2, spring + w * 0.55, 0, h);
  s.quadraticCurveTo(w / 2, spring + w * 0.55, w / 2, spring);
  s.lineTo(w / 2, 0); s.closePath();
  const g = new THREE.ShapeGeometry(s, 6);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute, pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / h);
  return g;
}
export function lancetWindow(w: number, h: number, lit: boolean, seed = 1) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(lancetGeo(w + 0.24, h + 0.18), M.darkStone()); frame.position.z = -0.01; g.add(frame);
  const pane = new THREE.Mesh(lancetGeo(w, h), M.glass(lit, seed)); pane.position.z = 0.02; g.add(pane);
  const mull = box(0.06, h * 0.92, 0.04, M.iron()); mull.position.set(0, h * 0.46, 0.04); g.add(mull);
  g.userData.pane = pane;
  return g;
}

// ============================================================ the Lighthouse Kit
export interface LighthouseParts { group: THREE.Group; lamps: THREE.Mesh[]; lampMat: THREE.MeshStandardMaterial[]; beam: THREE.Group; lantern: THREE.Mesh; windows: THREE.Mesh[]; door: THREE.Object3D; light: THREE.PointLight }
export function lighthouse(): LighthouseParts {
  const g = new THREE.Group();
  // plinth: octagonal steps of dark stone rising out of the water
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(7.4 - i * 0.7, 7.8 - i * 0.7, 0.7, 8), M.darkStone()); p.position.y = 0.35 + i * 0.7; p.rotation.y = Math.PI / 8; p.receiveShadow = true; g.add(p); }
  // the tower: a lathe with a flared foot, a long taper, and a corbelled crown
  const prof: [number, number][] = [[5.6, 2.1], [5.2, 3.2], [4.7, 6], [4.2, 14], [3.7, 22], [3.3, 28], [3.25, 29.2], [4.1, 29.8], [4.3, 30.4], [0.01, 30.45]];
  const towerMat = M.stone(); towerMat.map = stoneTex('tower').clone(); towerMat.map.repeat.set(6, 5); towerMat.map.needsUpdate = true;
  const tower = lathe(prof, 12, towerMat); g.add(tower);
  // string courses (dark stone bands)
  for (const y of [6, 14, 22]) { const r = 4.7 - (y - 6) * 0.0625 * 1.0; const band = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.16, 4, 12), M.darkStone()); band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band); }
  // a spiral of lit windows climbing the stair inside
  const windows: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const y = 5 + i * 3, a = i * 1.15 + 0.4, r = 4.75 - (y / 30) * 1.5 + 0.02;
    const w = lancetWindow(0.62, 1.4, true, i + 1); w.position.set(Math.sin(a) * r, y, Math.cos(a) * r); w.rotation.y = a; g.add(w); windows.push(w.userData.pane);
  }
  // the door: a pointed arch with a brass-banded wooden door, facing +z
  const doorG = new THREE.Group(); doorG.position.set(0, 2.1, 5.25);
  const arch = new THREE.Mesh(lancetGeo(2.3, 3.6), M.darkStone()); arch.position.z = -0.02; doorG.add(arch);
  const door = new THREE.Mesh(lancetGeo(1.8, 3.1), M.wood()); door.position.z = 0.04; doorG.add(door);
  for (const yy of [0.7, 1.9]) { const b = box(1.7, 0.1, 0.05, M.brass()); b.position.set(0, yy, 0.08); doorG.add(b); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12), M.brass()); ring.position.set(0.5, 1.3, 0.12); doorG.add(ring);
  g.add(doorG);
  // gallery: a brass ring with balusters
  const gal = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 4.4, 0.4, 16), M.darkStone()); gal.position.y = 30.6; g.add(gal);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(5.05, 0.06, 4, 32), M.brass()); rail.rotation.x = Math.PI / 2; rail.position.y = 31.8; g.add(rail);
  const bal = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 4), M.brass(), 40);
  const m4 = new THREE.Matrix4(); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; m4.makeTranslation(Math.cos(a) * 5.05, 31.25, Math.sin(a) * 5.05); bal.setMatrixAt(i, m4); } g.add(bal);
  // the lantern room: brass mullions around glass, fourteen lamps inside
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc070, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide });
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.6, 8, 1, true), lanternMat); lantern.position.y = 32.7; g.add(lantern);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + Math.PI / 8; const m = box(0.12, 3.8, 0.12, M.brass()); m.position.set(Math.cos(a) * 2.62, 32.7, Math.sin(a) * 2.62); g.add(m); }
  const lamps: THREE.Mesh[] = [], lampMat: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, mat = new THREE.MeshStandardMaterial({ color: 0x2a2030, emissive: 0xfff1c8, emissiveIntensity: 0 }); const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), mat); l.position.set(Math.cos(a) * 1.5, 32.1 + (i % 2) * 1.1, Math.sin(a) * 1.5); g.add(l); lamps.push(l); lampMat.push(mat); }
  // copper dome with verdigris, a finial and a weather vane in the shape of a fish
  const dome = lathe([[3.1, 0], [3, 0.6], [2.4, 1.6], [1.2, 2.5], [0.3, 2.9], [0.01, 3]], 8, M.brass()); dome.position.y = 34.5; g.add(dome);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.6, 6), M.brass()); fin.position.y = 38.2; g.add(fin);
  const vane = new THREE.Mesh(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.9, 0); s.quadraticCurveTo(0, 0.45, 0.6, 0); s.lineTo(0.95, 0.3); s.lineTo(0.95, -0.3); s.lineTo(0.6, 0); s.quadraticCurveTo(0, -0.45, -0.9, 0); return s; })()), new THREE.MeshStandardMaterial({ color: 0x9a7a34, metalness: 0.8, roughness: 0.4, side: THREE.DoubleSide })); vane.position.y = 39.1; vane.name = 'vane'; g.add(vane);
  // the beam: two opposed additive cones (a rotating double lens)
  const beam = new THREE.Group(); beam.position.y = 32.7;
  const beamMat = new THREE.MeshBasicMaterial({ map: softTex('beam'), color: 0xfff1c8, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const dir of [1, -1]) { const cone = new THREE.Mesh(new THREE.ConeGeometry(14, 150, 18, 1, true), beamMat); cone.geometry.translate(0, -75, 0); cone.rotation.z = dir * Math.PI / 2 - dir * 0.06; beam.add(cone); }
  g.add(beam);
  const light = new THREE.PointLight(0xffc880, 120, 120, 1.4); light.position.y = 32.7; g.add(light);
  const halo = new THREE.Sprite(M.glow(0xffe0a0, 0.9)); halo.scale.set(12, 12, 1); halo.position.y = 32.7; halo.name = 'halo'; g.add(halo);
  return { group: g, lamps, lampMat, beam, lantern, windows, door: doorG, light };
}

// ============================================================ the Drowned Facade Kit
export interface FacadeOpts { w: number; d: number; storeys: number; roof: 'gable' | 'spire'; seed: number; lit: number; tilt?: number; door?: number; balcony?: boolean }
export function facadeHouse(o: FacadeOpts) {
  const g = new THREE.Group(), R = mulberry32(o.seed), sh = 3.4, H = o.storeys * sh + 1;
  const body = box(o.w, H, o.d, R() < 0.5 ? M.stone() : M.darkStone()); body.position.y = H / 2; g.add(body);
  // waterline band and a plinth of black stone
  const pl = box(o.w + 0.2, 0.9, o.d + 0.2, M.darkStone()); pl.position.y = 0.45; g.add(pl);
  // roof: a steep slate gable (or a needle spire)
  if (o.roof === 'gable') {
    const s = new THREE.Shape(); s.moveTo(-o.w / 2 - 0.3, 0); s.lineTo(0, o.w * 0.95); s.lineTo(o.w / 2 + 0.3, 0); s.closePath();
    const rg = new THREE.ExtrudeGeometry(s, { depth: o.d + 0.5, bevelEnabled: false }); rg.translate(0, 0, -(o.d + 0.5) / 2);
    const roof = new THREE.Mesh(rg, M.slate()); roof.position.y = H; roof.castShadow = true; g.add(roof);
    const ch = box(0.6, 2.2, 0.6, M.darkStone()); ch.position.set(o.w * 0.25, H + o.w * 0.55, -o.d * 0.2); ch.rotation.z = 0.05; g.add(ch);
  } else {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(Math.max(o.w, o.d) * 0.72, o.w * 2.6, 4), M.slate()); sp.rotation.y = Math.PI / 4; sp.position.y = H + o.w * 1.3; g.add(sp);
  }
  // lancet windows on the front (+z), lit by how many lamps burn
  const cols = Math.max(1, Math.round(o.w / 2.2));
  for (let s = 0; s < o.storeys; s++) for (let c = 0; c < cols; c++) {
    if (s === 0 && o.door !== undefined && c === o.door) continue;
    const lit = R() < 0.15 + o.lit * 0.07;
    const win = lancetWindow(0.8, 1.7, lit, (o.seed * 7 + s * 3 + c) % 9 + 1); win.position.set(-o.w / 2 + (c + 0.5) * (o.w / cols), 1.1 + s * sh, o.d / 2 + 0.02); g.add(win);
  }
  if (o.door !== undefined) {
    const dx = -o.w / 2 + (o.door + 0.5) * (o.w / cols);
    const arch = new THREE.Mesh(lancetGeo(1.5, 2.7), M.darkStone()); arch.position.set(dx, 0.9, o.d / 2 + 0.03); g.add(arch);
    const dr = new THREE.Mesh(lancetGeo(1.15, 2.35), M.wood()); dr.position.set(dx, 0.9, o.d / 2 + 0.06); g.add(dr);
    // the water-level notches every door in Vey carries
    for (let k = 0; k < 3; k++) { const n = box(0.35, 0.04, 0.02, M.flat(0xd8d0c0)); n.position.set(dx + 0.95, 1.1 + k * 0.45, o.d / 2 + 0.05); g.add(n); }
  }
  if (o.balcony) { const b = box(o.w * 0.6, 0.15, 0.8, M.darkStone()); b.position.set(0, sh + 0.9, o.d / 2 + 0.4); g.add(b); const r = box(o.w * 0.6, 0.06, 0.06, M.iron()); r.position.set(0, sh + 1.7, o.d / 2 + 0.78); g.add(r); for (let k = 0; k < 7; k++) { const p = box(0.05, 0.8, 0.05, M.iron()); p.position.set(-o.w * 0.3 + k * o.w * 0.1, sh + 1.3, o.d / 2 + 0.78); g.add(p); } }
  if (o.tilt) g.rotation.z = o.tilt;
  return g;
}

/** The Painter's Studio: a crooked narrow house, a red door, a great slanted north skylight, an easel inside. */
export function studio() {
  const g = new THREE.Group();
  const w = 6, d = 6, H = 8.5;
  const body = box(w, H, d, M.darkStone()); body.position.y = H / 2; g.add(body);
  const pl = box(w + 0.3, 0.9, d + 0.3, M.darkStone()); pl.position.y = 0.45; g.add(pl);
  // steep crooked roof with an enormous skylight on the front slope
  const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.4, 0); s.lineTo(-0.6, 6.4); s.lineTo(w / 2 + 0.4, 0); s.closePath();
  const rg = new THREE.ExtrudeGeometry(s, { depth: d + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.6) / 2);
  const roof = new THREE.Mesh(rg, M.slate()); roof.position.y = H; g.add(roof);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.4), M.glass(true, 4)); sky.position.set(-1.9, H + 3, 0.6); sky.rotation.set(0, Math.PI / 2, 0.6); sky.rotateX(0); g.add(sky);
  // the great north window on the front, warm, with an easel silhouette inside
  const winG = new THREE.Group(); winG.position.set(-1, 1.5, d / 2 + 0.03);
  const frame = box(3.2, 4.6, 0.12, M.iron()); frame.position.y = 2.3; winG.add(frame);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3, 4.4), new THREE.MeshStandardMaterial({ map: studioInteriorTex(), emissive: 0xffffff, emissiveMap: studioInteriorTex(), emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.1 })); glass.position.set(0, 2.3, 0.07); winG.add(glass);
  const easel = new THREE.Group(); easel.position.set(0.2, 0.6, 0.09);
  for (const [x, r] of [[-0.45, 0.2], [0.45, -0.2]] as [number, number][]) { const leg = box(0.1, 3, 0.02, M.flat(0x1a0e0a)); leg.position.set(x, 1.5, 0); leg.rotation.z = r; easel.add(leg); }
  const canv = box(1.3, 1.6, 0.02, M.flat(0x120a08)); canv.position.set(0, 2.1, 0.01); easel.add(canv); winG.add(easel);
  for (let k = 1; k < 3; k++) { const mu = box(0.06, 4.4, 0.06, M.iron()); mu.position.set(-1.5 + k, 2.3, 0.1); winG.add(mu); }
  g.add(winG);
  // the red door, and paint-spattered steps
  const arch = new THREE.Mesh(lancetGeo(1.6, 2.9), M.darkStone()); arch.position.set(1.8, 0.9, d / 2 + 0.03); g.add(arch);
  const door = new THREE.Mesh(lancetGeo(1.25, 2.55), new THREE.MeshStandardMaterial({ color: 0x8a1420, roughness: 0.55, metalness: 0.1, flatShading: true })); door.position.set(1.8, 0.9, d / 2 + 0.07); g.add(door);
  const knob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), M.brass()); knob.position.set(2.2, 2, d / 2 + 0.12); g.add(knob);
  for (let k = 0; k < 3; k++) { const st = box(1.9, 0.3, 0.6, M.darkStone()); st.position.set(1.8, 0.15 + k * 0.3, d / 2 + 0.3 + (2 - k) * 0.55); g.add(st); }
  const R = mulberry32(44); for (let i = 0; i < 14; i++) { const sp = new THREE.Mesh(new THREE.CircleGeometry(0.06 + R() * 0.08, 6), new THREE.MeshBasicMaterial({ color: [0xc83a4a, 0xe8c060, 0x4a8adf, 0xe86aa0][i % 4] })); sp.rotation.x = -Math.PI / 2; sp.position.set(1.8 + (R() - 0.5) * 1.6, 0.92 + 0.0, d / 2 + 0.3 + R() * 1.4); g.add(sp); }
  // a crooked chimney
  const ch = box(0.7, 3, 0.7, M.darkStone()); ch.position.set(1.6, H + 3, -1.5); ch.rotation.z = -0.12; g.add(ch);
  // the whole house leans
  g.rotation.z = 0.035;
  return { group: g, door, glass };
}

/** What you see through the Studio's north window: candlelight, canvases turned to the wall, a sheet over one easel. */
export function studioInteriorTex() {
  return cached('studioInt', () => {
    const [c, g] = canvas(192, 280), R = mulberry32(21);
    const bg = g.createRadialGradient(70, 150, 10, 90, 140, 200); bg.addColorStop(0, '#ffcf8a'); bg.addColorStop(0.35, '#c86a3a'); bg.addColorStop(1, '#2a120c'); g.fillStyle = bg; g.fillRect(0, 0, 192, 280);
    for (let i = 0; i < 6; i++) { const x = 10 + i * 30 + R() * 8, h = 60 + R() * 40; g.fillStyle = `rgba(40,18,12,${0.75 + R() * 0.2})`; g.fillRect(x, 280 - h - 20, 24, h); g.fillStyle = 'rgba(255,220,160,0.15)'; g.fillRect(x, 280 - h - 20, 2, h); }
    g.fillStyle = 'rgba(30,12,8,0.9)'; g.fillRect(96, 90, 70, 90); g.fillStyle = 'rgba(240,230,210,0.85)'; g.beginPath(); g.moveTo(92, 86); g.quadraticCurveTo(130, 70, 170, 88); g.lineTo(176, 190); g.quadraticCurveTo(130, 200, 88, 188); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,12,8,0.9)'; g.lineWidth = 5; g.beginPath(); g.moveTo(110, 190); g.lineTo(98, 262); g.moveTo(150, 190); g.lineTo(164, 262); g.stroke();
    for (const [x, y] of [[40, 70], [52, 64]]) { const f = g.createRadialGradient(x, y, 0, x, y, 26); f.addColorStop(0, 'rgba(255,240,190,1)'); f.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = f; g.fillRect(x - 26, y - 26, 52, 52); }
    return tex(c, 1);
  });
}

// ============================================================ the Street Kit
export function lampPost(on: boolean) {
  const g = new THREE.Group();
  const post = lathe([[0.18, 0], [0.16, 0.3], [0.09, 0.4], [0.07, 3.6], [0.11, 3.7], [0.01, 3.75]], 6, M.iron()); g.add(post);
  const arm = box(0.9, 0.06, 0.06, M.iron()); arm.position.set(0.42, 3.55, 0); g.add(arm);
  const head = new THREE.Group(); head.position.set(0.82, 3.0, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 4), M.brass()); cap.position.y = 0.42; cap.rotation.y = Math.PI / 4; head.add(cap);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.5, 4), new THREE.MeshStandardMaterial({ color: on ? 0xffe0a0 : 0x2a2030, emissive: on ? 0xffb060 : 0x000000, emissiveIntensity: on ? 1.6 : 0, roughness: 0.2 })); glass.rotation.y = Math.PI / 4; head.add(glass);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4, b = box(0.03, 0.55, 0.03, M.brass()); b.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17); head.add(b); }
  const chain = box(0.02, 0.5, 0.02, M.iron()); chain.position.y = 0.8; head.add(chain);
  g.add(head);
  let glow: THREE.Sprite | null = null;
  if (on) { glow = new THREE.Sprite(M.glow(0xffb060, 0.75)); glow.scale.set(2.4, 2.4, 1); glow.position.copy(head.position); g.add(glow); }
  g.userData = { head, glass, glow };
  return g;
}
export function hangingSign(kind: 'studio' | 'keeper') {
  const g = new THREE.Group();
  const bracket = box(1.6, 0.08, 0.08, M.iron()); bracket.position.set(0.8, 0, 0); g.add(bracket);
  const sw = new THREE.Group(); sw.position.set(1.2, -0.05, 0);
  for (const x of [-0.45, 0.45]) { const c = box(0.02, 0.35, 0.02, M.iron()); c.position.set(x, -0.17, 0); sw.add(c); }
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.06), [M.wood(), M.wood(), M.wood(), M.wood(), new THREE.MeshStandardMaterial({ map: signTex(kind), roughness: 0.7 }), new THREE.MeshStandardMaterial({ map: signTex(kind), roughness: 0.7 })]);
  board.position.y = -0.72; sw.add(board);
  g.add(sw); g.userData.swing = sw;
  return g;
}
export function bollard() { return lathe([[0.22, 0], [0.24, 0.15], [0.2, 0.8], [0.26, 0.9], [0.18, 1.0], [0.01, 1.05]], 6, M.iron()); }
export function crate() { const b = box(0.8, 0.8, 0.8, M.wood(), 0.8); b.position.y = 0.4; return b; }
export function barrel() { const g = new THREE.Group(); const b = lathe([[0.32, 0], [0.4, 0.45], [0.32, 0.9], [0.01, 0.9]], 10, M.wood()); g.add(b); for (const y of [0.15, 0.75]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.025, 4, 12), M.iron()); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); } return g; }
export function ropeCoil() { // one rope laid round on itself: a flat coil two layers deep, its end left lying, with the lay of the strands painted on
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#8a7650'; x.fillRect(0, 0, 64, 64); x.lineWidth = 7; for (let i = -64; i < 128; i += 21) { x.strokeStyle = 'rgba(40,28,14,0.75)'; x.beginPath(); x.moveTo(i, 64); x.lineTo(i + 64, 0); x.stroke(); x.strokeStyle = 'rgba(226,200,146,0.35)'; x.beginPath(); x.moveTo(i + 9, 64); x.lineTo(i + 73, 0); x.stroke(); }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.repeat.set(110, 1); map.anisotropy = 4;
  const P: THREE.Vector3[] = [], W = 0.032; for (let k = 0; k <= 150; k++) { const u = k / 150, turns = u * 9, up = turns > 5.2 ? 1 : 0, r = up ? 0.17 + (turns - 5.2) * 0.062 : 0.42 - turns * 0.056, a = turns * Math.PI * 2; P.push(new THREE.Vector3(Math.cos(a) * r * 1.06, W + up * W * 1.75 + Math.sin(a * 0.7) * 0.004, Math.sin(a) * r)); }
  const l = P[P.length - 1]; P.push(new THREE.Vector3(l.x + 0.1, W * 1.6, l.z + 0.16), new THREE.Vector3(l.x + 0.16, W, l.z + 0.3), new THREE.Vector3(l.x + 0.1, W, l.z + 0.44));
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 420, W, 6), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); m.castShadow = m.receiveShadow = true; g.add(m); return g;
}
/** Candles on a ledge: wax drips, flames that flicker (animated by the scene). */
export function candles(n = 4, seed = 1) {
  const g = new THREE.Group(), R = mulberry32(seed), flames: THREE.Sprite[] = [];
  for (let i = 0; i < n; i++) {
    const h = 0.18 + R() * 0.3, c = lathe([[0.05, 0], [0.055, h * 0.6], [0.045, h], [0.01, h + 0.01]], 6, new THREE.MeshStandardMaterial({ color: 0xf0e6cc, emissive: 0xffb070, emissiveIntensity: 0.25, roughness: 0.6 }));
    c.position.set((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.25); g.add(c);
    const f = new THREE.Sprite(M.glow(0xffb050, 0.95)); f.scale.set(0.22, 0.34, 1); f.position.set(c.position.x, h + 0.1, c.position.z); g.add(f); flames.push(f);
  }
  g.userData.flames = flames; return g;
}
/** Seaweed hanging at the waterline: strips that sway (animated by the scene). */
/** all the weed along the island's rim, in one mesh; it sways in the shader */
export function seaweedRim(at: [number, number, number][], uT: { value: number }) {
  const geos: THREE.BufferGeometry[] = []; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide });
  at.forEach((o, i) => { const w = seaweed(11, i); w.position.set(...o); w.updateMatrixWorld(true); w.children.forEach((c, k) => { const m = c as THREE.Mesh, g = m.geometry.clone().applyMatrix4(m.matrixWorld), n = g.getAttribute('position').count, s = new Float32Array(n * 2); for (let v = 0; v < n; v++) { s[v * 2] = o[1]; s[v * 2 + 1] = i + k; } g.setAttribute('aSway', new THREE.BufferAttribute(s, 2)); geos.push(g); }); });
  mat.customProgramCacheKey = () => 'seaweed';
  mat.onBeforeCompile = (sh) => { sh.uniforms.uSway = uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSway; uniform float uSway;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += (aSway.x - position.y) * sin(uSway * 1.1 + aSway.y) * 0.25;'); };
  const m = new THREE.Mesh(mergeGeometries(geos)!, mat); m.name = 'seaweed'; return m;
}
/** a tuft of wrack hanging from a wall: forked, frilled fronds that curl as they fall, olive at the root and amber at the wet tips, with little air bladders */
export function seaweed(n: number, seed: number) {
  const g = new THREE.Group(), R = mulberry32(seed * 7 + 3), pos: number[] = [], col: number[] = [], idx: number[] = [], root = new THREE.Color(0x26301a), tip = new THREE.Color(0x6e5c26), c = new THREE.Color();
  const frond = (x: number, y: number, z: number, L: number, w0: number, a: number, lean: number, shade: number, forks: number) => {
    const K = 8, b = pos.length / 3; let px = x, py = y, pz = z; const ph = R() * 6, sx = Math.cos(a), sz = Math.sin(a);
    for (let k = 0; k <= K; k++) {
      const u = k / K, w = w0 * (0.55 + 0.75 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.9)) * (k % 2 ? 1.18 : 0.84), bend = lean * (0.4 + u) + Math.sin(u * 5 + ph) * 0.35, tw = a + Math.sin(u * 3 + ph) * 0.7; if (k) { px += -sz * Math.sin(bend) * (L / K); pz += sx * Math.sin(bend) * (L / K); py -= Math.cos(bend) * (L / K); }
      c.copy(root).lerp(tip, u * u * 0.9).multiplyScalar(shade); for (const s of [-1, 1]) { pos.push(px + Math.cos(tw) * w * s, py, pz + Math.sin(tw) * w * s); col.push(c.r, c.g, c.b); } if (k) { const q = b + k * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); }
      if (forks && (k === 3 || k === 5)) frond(px, py, pz, L * (0.55 - u * 0.2), w0 * 0.72, a + (k === 3 ? 0.7 : -0.8), lean + (k === 3 ? 0.55 : -0.55), shade * 1.08, forks - 1);
      if (k === 4 && w0 > 0.03) { const o = pos.length / 3, r = 0.022; for (const [ax, ay, az] of [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]]) { pos.push(px + Math.cos(tw) * w + ax * r, py + ay * r * 1.5, pz + Math.sin(tw) * w + az * r); col.push(0.3 * shade, 0.24 * shade, 0.08 * shade); } for (const [p, q, s] of [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]]) idx.push(o + p, o + q, o + s); }
    }
  };
  for (let i = 0; i < n; i++) frond((R() - 0.5) * 1.5, R() * 0.12, (R() - 0.5) * 0.3, 0.55 + R() * 0.85, 0.034 + R() * 0.016, R() * Math.PI, (R() - 0.5) * 0.5, 0.75 + R() * 0.5, 1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }))); return g;
}
/** The Tide Gate: a carved stone arch standing in the water, the Deep turning inside it (Owner Playtest Feedback #4:
 *  "a dramatic frame"): stepped plinths, banded pillars with capitals, an arch of voussoirs with a brass keystone,
 *  braziers burning on the plinths, and a carved plaque that says where it goes. */
export function tideGate() {
  const g = new THREE.Group();
  const stone = stoneMat('RockTrim', 0xc8c0d4), band: [number, number] = [0.34, 0.57], course: [number, number] = [0.6, 0.98];
  const put = (m: THREE.Mesh, x: number, y: number, z: number) => { m.position.set(x, y, z); g.add(m); return m; };
  for (const x of [-2.55, 2.55]) {
    put(texBox(2.0, 0.6, 2.2, stone, { per: 1.5, band }), x, 0.3, 0);                 // the plinth, rising from the water
    put(texBox(1.6, 0.35, 1.8, stone, { per: 1.5, band }), x, 0.78, 0);
    for (let k = 0; k < 6; k++) put(texBox(1.1 - (k % 2) * 0.08, 0.92, 1.25 - (k % 2) * 0.08, stone, { per: 1.2, band: course }), x, 1.41 + k * 0.92, 0); // banded drums
    put(texBox(1.45, 0.3, 1.6, stone, { per: 1.2, band }), x, 6.98, 0);              // the capital
    put(texBox(1.25, 0.2, 1.4, stone, { per: 1.2, band }), x, 6.73, 0);
    const basket = new THREE.Group(); basket.position.set(x, 0.6, 1.0); g.add(basket); // a brazier on the plinth's front step
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.3, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x5a3a2a, metalness: 0.7, roughness: 0.45, side: THREE.DoubleSide })); bowl.position.y = 0.9; basket.add(bowl);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.8, 6), M.iron()); stem.position.y = 0.4; basket.add(stem);
    const fire = new THREE.Sprite(M.glow(0xff9040, 0.95)); fire.scale.set(0.9, 1.3, 1); fire.position.y = 1.35; fire.name = 'brazier'; basket.add(fire);
  }
  // the arch: wedge-shaped voussoirs round a pointed curve, from capital to capital
  const vm = stoneMat('RockTrim', 0xb8b0c8);
  // a two-centred pointed arch: each half is a circle centred under the other half (springing at x = ±2.55, y 7.13)
  const A0 = 2.55, C0 = 0.9, RR = A0 + C0, th1 = Math.acos(-C0 / RR), pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 8; i++) { const th = Math.PI + (th1 - Math.PI) * (i / 8); pts.push(new THREE.Vector2(C0 + RR * Math.cos(th), 7.13 + RR * Math.sin(th))); }
  for (let i = 7; i >= 0; i--) pts.push(new THREE.Vector2(-pts[i].x, pts[i].y));
  for (let i = 0; i < 16; i++) { const a = pts[i], b = pts[i + 1], mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const n = mid.clone().sub(new THREE.Vector2(mid.x < 0 ? C0 : -C0, 7.13)).normalize(); // outward, from this half's centre
    const v = texBox(len + 0.06, 0.95, 1.2, vm, { per: 1, band }); v.position.set(mid.x + n.x * 0.47, mid.y + n.y * 0.47, 0); v.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); g.add(v); }
  const apex = pts[8];
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 1.4), M.brass()); key.position.set(0, apex.y + 0.45, 0); g.add(key);
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 20), M.brass()); eye.position.set(0, apex.y + 0.45, 0.72); g.add(eye);
  // the plaque under the keystone (it faces the steps, +z)
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c2 = cv.getContext('2d')!;
  c2.fillStyle = '#4a4458'; c2.fillRect(0, 0, 512, 128); c2.strokeStyle = '#9a90a8'; c2.lineWidth = 6; c2.strokeRect(8, 8, 496, 112);
  c2.font = 'bold 46px Georgia, serif'; c2.textAlign = 'center'; c2.fillStyle = '#1e1a26'; c2.fillText('THE TIDE GATE', 258, 62); c2.fillStyle = '#d8d0e4'; c2.fillText('THE TIDE GATE', 256, 60);
  c2.font = 'italic 28px Georgia, serif'; c2.fillStyle = '#c9a24a'; c2.fillText('down into the Deep', 256, 100);
  const pt = new THREE.CanvasTexture(cv); pt.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.12), [M.darkStone(), M.darkStone(), M.darkStone(), M.darkStone(), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.7 }), M.darkStone()]);
  plaque.position.set(0, 7.6, 0.62); g.add(plaque);
  // merge the dressed stone into two meshes (the gate is kept out of the city-wide merge because its portal turns)
  for (const mat of [stone, vm]) {
    const ms = g.children.filter((o) => (o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === mat) as THREE.Mesh[];
    const geos = ms.map((m) => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); });
    ms.forEach((m) => g.remove(m)); const one = new THREE.Mesh(mergeGeometries(geos, false)!, mat); one.castShadow = one.receiveShadow = true; g.add(one);
  }
  const portal = new THREE.Mesh(lancetGeo(3.9, 9.1), new THREE.MeshBasicMaterial({ map: portalTex(), transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
  portal.position.set(0, 0.6, 0); g.add(portal);
  const glow = new THREE.Sprite(M.glow(0x7fe3ff, 0.55)); glow.scale.set(10, 10, 1); glow.position.y = 4.5; g.add(glow);
  g.userData.portal = portal;
  return g;
}
/** The Sky Stair: a spiral of stone steps around a slender column, climbing into a cloud bank. */
export function skyStair(open: boolean) {
  const g = new THREE.Group();
  const col = lathe([[0.5, 0], [0.4, 1], [0.35, 26], [0.01, 26.1]], 8, M.darkStone()); g.add(col);
  const steps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.22, 0.75), M.stone(), 70), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 70; i++) { const a = i * 0.42, y = 0.3 + i * 0.36; q.setFromEuler(new THREE.Euler(0, -a, 0)); m4.compose(new THREE.Vector3(Math.cos(a) * 1.3, y, Math.sin(a) * 1.3), q, new THREE.Vector3(1, 1, 1)); steps.setMatrixAt(i, m4); }
  g.add(steps);
  // the cloud it climbs into: soft puffs, darker beneath (it was a heap of faceted lumps)
  const R = mulberry32(8), puff = (c: number, o: number) => new THREE.SpriteMaterial({ map: softTex('glow'), color: c, transparent: true, opacity: o, depthWrite: false }), under = puff(open ? 0x8a80a8 : 0x3a3450, 0.55), top = puff(open ? 0xe8e0f4 : 0x5a5470, open ? 0.5 : 0.42);
  for (let i = 0; i < 13; i++) { const lo = i < 5, c = new THREE.Sprite(lo ? under : top), w = 4 + R() * 4; c.scale.set(w * 1.5, w * 0.8, 1); c.position.set((R() - 0.5) * 9, (lo ? 24.6 : 25.6) + R() * 2, (R() - 0.5) * 7); g.add(c); }
  if (open) { const glow = new THREE.Sprite(M.glow(0xfff3c0, 0.7)); glow.scale.set(16, 10, 1); glow.position.y = 26; g.add(glow); }
  return g;
}

// ============================================================ the Character Kit
export interface FigureSpec {
  coat: number; skin: number; hair: number; accent: number;
  height: number; // metres
  coatShape: 'long' | 'suit' | 'shawls' | 'robe';
  hairStyle?: 'bob' | 'swept' | 'bun' | 'none';
  hat?: 'wide' | 'none';
  cape?: boolean; scarf?: number; lantern?: boolean; brush?: boolean; helmetUnderArm?: boolean; smudge?: boolean; crab?: boolean;
}
export interface Figure { group: THREE.Group; parts: { head: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D; coat: THREE.Object3D; lantern?: THREE.Object3D; flame?: THREE.Sprite; scarf?: THREE.Object3D } }
export function figure(sp: FigureSpec): Figure {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const k = sp.height / 1.75;
  body.scale.setScalar(k);
  const coatM = new THREE.MeshStandardMaterial({ color: sp.coat, roughness: 0.75, flatShading: true });
  const skinM = new THREE.MeshStandardMaterial({ color: sp.skin, roughness: 0.6, flatShading: true });
  const hairM = new THREE.MeshStandardMaterial({ color: sp.hair, roughness: 0.55, flatShading: true });
  const accM = new THREE.MeshStandardMaterial({ color: sp.accent, roughness: 0.5, flatShading: true });
  const bootM = M.flat(0x0e0a10, 0.5);
  // legs (pivot at the hip)
  const leg = () => { const p = new THREE.Group(); p.position.y = 0.85; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.8, 5), M.flat(0x15121c)); l.position.y = -0.4; p.add(l); const b = box(0.13, 0.12, 0.26, bootM); b.position.set(0, -0.82, 0.05); p.add(b); return p; };
  const legL = leg(), legR = leg(); legL.position.x = -0.1; legR.position.x = 0.1; body.add(legL, legR);
  // the coat: the silhouette-defining shape
  let coat: THREE.Object3D;
  if (sp.coatShape === 'long') coat = lathe([[0.36, 0.12], [0.3, 0.6], [0.22, 1.1], [0.2, 1.4], [0.24, 1.42], [0.01, 1.44]], 7, coatM);
  else if (sp.coatShape === 'suit') coat = lathe([[0.2, 0.75], [0.2, 0.9], [0.22, 1.2], [0.25, 1.4], [0.01, 1.44]], 7, coatM);
  else if (sp.coatShape === 'shawls') coat = lathe([[0.42, 0.05], [0.48, 0.5], [0.42, 0.95], [0.3, 1.25], [0.01, 1.32]], 8, coatM);
  else coat = lathe([[0.32, 0.02], [0.3, 0.5], [0.26, 1.0], [0.21, 1.42], [0.01, 1.46]], 7, coatM);
  body.add(coat);
  if (sp.cape) { const cape = lathe([[0.42, 0.98], [0.3, 1.22], [0.22, 1.42], [0.01, 1.44]], 7, new THREE.MeshStandardMaterial({ color: 0x2c2638, roughness: 0.7, flatShading: true })); body.add(cape); }
  if (sp.coatShape === 'shawls') for (let i = 0; i < 3; i++) { const sh = new THREE.Mesh(new THREE.TorusGeometry(0.42 - i * 0.05, 0.06, 4, 10), M.flat([0x5a3a4a, 0x4a5a6a, 0x6a5a3a][i])); sh.rotation.x = Math.PI / 2; sh.position.y = 0.95 + i * 0.12; body.add(sh); }
  if (sp.scarf !== undefined) { const sc = box(0.12, 0.55, 0.04, M.flat(sp.scarf)); sc.position.set(-0.12, 1.15, -0.22); sc.rotation.x = 0.4; body.add(sc); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.06, 4, 8), M.flat(sp.scarf)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.43; body.add(ring); }
  // arms (pivot at the shoulder)
  const arm = (side: number) => { const p = new THREE.Group(); p.position.set(side * 0.26, 1.36, 0); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.6, 5), coatM); a.position.y = -0.3; p.add(a); const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), skinM); h.position.y = -0.62; p.add(h); return p; };
  const armL = arm(-1), armR = arm(1); body.add(armL, armR);
  armL.rotation.z = 0.12; armR.rotation.z = -0.12;
  // head: a faceted low-poly head (not a smooth ball) and a neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 5), skinM); neck.position.y = 1.48; body.add(neck);
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  const hd = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), skinM); hd.scale.set(0.92, 1.08, 0.95); head.add(hd);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 4), skinM); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.01, 0.13); head.add(nose);
  for (const x of [-0.045, 0.045]) { const e = box(0.035, 0.012, 0.01, M.flat(0x120c14)); e.position.set(x, 0.02, 0.122); head.add(e); }
  if (sp.smudge) { const sm = new THREE.Mesh(new THREE.CircleGeometry(0.1, 7), new THREE.MeshBasicMaterial({ color: 0xe86aa0, transparent: true, opacity: 0.7 })); sm.position.set(0.02, 0.0, 0.135); sm.rotation.z = -0.5; sm.scale.set(1.3, 0.6, 1); head.add(sm); }
  if (sp.hairStyle === 'bob') {
    const cap = lathe([[0.155, -0.12], [0.16, -0.02], [0.15, 0.06], [0.12, 0.13], [0.06, 0.16], [0.01, 0.165]], 9, hairM); cap.rotation.y = Math.PI; head.add(cap);
    const back = box(0.3, 0.22, 0.12, hairM); back.position.set(0, -0.04, -0.08); head.add(back);
    const fringe = box(0.26, 0.06, 0.06, hairM); fringe.position.set(0, 0.075, 0.105); head.add(fringe);
    // the blunt cut: the cap stops short at the front so the face shows
    const face = new THREE.Mesh(new THREE.IcosahedronGeometry(0.128, 1), skinM); face.scale.set(0.86, 0.85, 0.6); face.position.set(0, -0.03, 0.06); head.add(face);
  } else if (sp.hairStyle === 'swept') { const s = lathe([[0.14, -0.02], [0.14, 0.08], [0.08, 0.17], [0.01, 0.17]], 7, hairM); head.add(s); const q = box(0.24, 0.06, 0.16, hairM); q.position.set(0.02, 0.16, 0.06); q.rotation.z = -0.25; head.add(q); }
  else if (sp.hairStyle === 'bun') { const c = lathe([[0.14, -0.02], [0.13, 0.09], [0.01, 0.15]], 7, hairM); head.add(c); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), hairM); b.position.set(0, 0.17, -0.05); head.add(b); }
  if (sp.hat === 'wide') { const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.025, 12), M.flat(0x0a0608, 0.6)); brim.position.y = 0.1; head.add(brim); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.2, 8), M.flat(0x0a0608, 0.6)); crown.position.y = 0.21; head.add(crown); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.04, 8), accM); band.position.y = 0.14; head.add(band); }
  const parts: Figure['parts'] = { head, armL, armR, legL, legR, coat };
  if (sp.lantern) {
    const ln = new THREE.Group(); ln.position.set(0, -0.68, 0.06); armR.add(ln);
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.2, 4), M.brass()); frame.rotation.y = Math.PI / 4; ln.add(frame);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.16, 4), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb050, emissiveIntensity: 2 })); gl.rotation.y = Math.PI / 4; ln.add(gl);
    const fl = new THREE.Sprite(M.glow(sp.accent, 0.9)); fl.scale.set(0.9, 0.9, 1); ln.add(fl);
    armR.rotation.x = -0.15;
    parts.lantern = ln; parts.flame = fl;
  }
  if (sp.brush) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.5, 4), M.flat(0x8a6a4a)); br.position.set(0, -0.72, 0.15); br.rotation.x = 1.1; armR.add(br); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 5), M.flat(0xe86aa0)); tip.position.set(0, -0.62, 0.37); tip.rotation.x = 1.1 + Math.PI; armR.add(tip); armR.rotation.x = -0.6; }
  if (sp.helmetUnderArm) { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), new THREE.MeshStandardMaterial({ color: 0xa0b8d8, metalness: 0.9, roughness: 0.15, transparent: true, opacity: 0.8 })); h.position.set(0.06, -0.48, 0.1); armL.add(h); armL.rotation.z = 0.5; }
  if (sp.crab) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), M.flat(0xd9643f)); c.scale.set(1.3, 0.6, 1); c.position.set(-0.3, 1.42, 0); body.add(c); }
  g.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { group: g, parts };
}

/** The Diver: an old canvas-and-brass diving suit, a glass helmet full of seawater, a fish inside. */
export function diver() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const suit = new THREE.MeshStandardMaterial({ color: 0x2f5257, roughness: 0.8, flatShading: true });
  const leg = (x: number) => { const p = new THREE.Group(); p.position.set(x, 0.82, 0); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.75, 6), suit); l.position.y = -0.38; p.add(l); const b = box(0.2, 0.16, 0.34, M.flat(0x3a2818, 0.6)); b.position.set(0, -0.8, 0.05); p.add(b); const sole = box(0.22, 0.04, 0.36, M.brass()); sole.position.set(0, -0.88, 0.05); p.add(sole); return p; };
  const legL = leg(-0.13), legR = leg(0.13); body.add(legL, legR);
  const torso = lathe([[0.2, 0.75], [0.3, 0.85], [0.33, 1.1], [0.3, 1.3], [0.22, 1.38], [0.01, 1.4]], 8, suit); body.add(torso);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 4, 12), M.flat(0x5a4020)); belt.rotation.x = Math.PI / 2; belt.position.y = 0.9; body.add(belt);
  const tank = lathe([[0.1, 0], [0.12, 0.05], [0.12, 0.5], [0.06, 0.58], [0.01, 0.6]], 8, M.brass()); tank.position.set(0, 0.9, -0.33); body.add(tank);
  const arm = (side: number) => { const p = new THREE.Group(); p.position.set(side * 0.36, 1.28, 0); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.6, 6), suit); a.position.y = -0.3; p.add(a); const gl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), M.flat(0x3a2818, 0.6)); gl.position.y = -0.64; p.add(gl); return p; };
  const armL = arm(-1), armR = arm(1); body.add(armL, armR);
  // collar: a riveted brass ring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.12, 10), M.brass()); collar.position.y = 1.42; body.add(collar);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.025, 0), M.brass()); r.position.set(Math.cos(a) * 0.37, 1.42, Math.sin(a) * 0.37); body.add(r); }
  // the helmet: glass, with water and a fish inside
  const helm = new THREE.Group(); helm.position.y = 1.72; body.add(helm);
  const water = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 2), new THREE.MeshStandardMaterial({ color: 0x2a9ab0, transparent: true, opacity: 0.55, roughness: 0.1, emissive: 0x0a3a4a, emissiveIntensity: 0.5 })); helm.add(water);
  const glass = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 2), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2 })); helm.add(glass);
  const fish = new THREE.Group(); helm.add(fish);
  const fb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ color: 0x3fb1c2, roughness: 0.4, flatShading: true, emissive: 0x0a2a30, emissiveIntensity: 0.4 })); fb.scale.set(1.6, 0.9, 0.7); fish.add(fb);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x1f5d8a, flatShading: true })); tail.rotation.z = Math.PI / 2; tail.position.x = -0.2; fish.add(tail);
  const eye = new THREE.Mesh(new THREE.IcosahedronGeometry(0.022, 0), M.flat(0xf8f8f0)); eye.position.set(0.09, 0.03, 0.05); fish.add(eye);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 5, 14), M.brass()); rim.position.y = -0.12; rim.rotation.x = Math.PI / 2; helm.add(rim);
  const port = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 4, 12), M.brass()); port.position.z = 0.26; helm.add(port);
  g.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { group: g, parts: { legL, legR, armL, armR, helm, fish, body } };
}

/** The far drowned city: gothic silhouettes standing in the lagoon, a few windows still lit. */
export function distantCity(n: number, rMin: number, rMax: number, seed: number) {
  // Owner Playtest Feedback #4: no flat cutouts. Each far building has a real roofline (a gable, a stepped tower with a
  // spire, or a parapet and chimneys), rows of windows (some lit), and a colour that fades with distance, so the city
  // reads in layers. All merged: three draw calls for the lot.
  const g = new THREE.Group(), R = mulberry32(seed);
  const bodies: THREE.BufferGeometry[] = [], lit: THREE.Matrix4[] = [], dark: THREE.Matrix4[] = [];
  const near = new THREE.Color(0x4a3e5a), far = new THREE.Color(0x1a1428);
  const paint = (geo: THREE.BufferGeometry, c: THREE.Color) => { const n2 = geo.getAttribute('position').count, a = new Float32Array(n2 * 3); for (let i = 0; i < n2; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  const place = (geo: THREE.BufferGeometry, m: THREE.Matrix4, c: THREE.Color) => { const gg = geo.index ? geo.toNonIndexed() : geo; gg.applyMatrix4(m); gg.deleteAttribute('uv'); bodies.push(paint(gg, c)); };
  const gable = (w: number, d: number, h: number) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.3, 0); sh.lineTo(0, h); sh.lineTo(w / 2 + 0.3, 0); sh.closePath(); const e = new THREE.ExtrudeGeometry(sh, { depth: d + 0.4, bevelEnabled: false }); e.translate(0, 0, -(d + 0.4) / 2); return e; };
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, r = rMin + R() * (rMax - rMin), k = (r - rMin) / (rMax - rMin);
    const col = near.clone().lerp(far, k).multiplyScalar(0.85 + R() * 0.3);
    const B = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * r, -0.5, Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(-Math.cos(a), -Math.sin(a)) + (R() - 0.5) * 0.6, (R() - 0.5) * 0.06)), new THREE.Vector3(1, 1, 1));
    const kind = R(), storeys = 2 + Math.floor(R() * 6), h = storeys * 3.2 + 1, w = 4 + R() * 5, d = w * (0.7 + R() * 0.4);
    place(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), B, col);
    place(new THREE.BoxGeometry(w + 0.5, 0.5, d + 0.5).translate(0, h, 0), B, col.clone().multiplyScalar(1.15)); // a cornice
    if (kind < 0.45) place(gable(w, d, w * 0.75).translate(0, h, 0), B, col.clone().multiplyScalar(0.8));
    else if (kind < 0.75) { // a stepped tower: a narrower storey, then a spire
      const w2 = w * 0.55; place(new THREE.BoxGeometry(w2, 5, w2).translate(0, h + 2.5, 0), B, col);
      place(new THREE.ConeGeometry(w2 * 0.75, w2 * 3, 4).rotateY(Math.PI / 4).translate(0, h + 5 + w2 * 1.5, 0), B, col.clone().multiplyScalar(0.8));
    } else { for (let c2 = 0; c2 < 2; c2++) place(new THREE.BoxGeometry(0.8, 2.4, 0.8).translate((c2 ? 1 : -1) * w * 0.3, h + 1.2, (R() - 0.5) * d * 0.4), B, col); }
    // windows on the face toward the city, storey by storey
    const cols = Math.max(1, Math.floor(w / 1.7));
    for (let s2 = 0; s2 < storeys; s2++) for (let c2 = 0; c2 < cols; c2++) {
      const m = B.clone().multiply(new THREE.Matrix4().makeTranslation(-w / 2 + (c2 + 0.5) * (w / cols), 2 + s2 * 3.2, d / 2 + 0.03));
      (R() < 0.3 + 0.12 * (1 - k) ? lit : dark).push(m);
    }
  }
  const body = new THREE.Mesh(mergeGeometries(bodies, false)!, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  g.add(body);
  const winGeo = new THREE.PlaneGeometry(0.7, 1.3);
  for (const [list, mat] of [[lit, new THREE.MeshBasicMaterial({ color: 0xffb466 })], [dark, new THREE.MeshBasicMaterial({ color: 0x0a0812 })]] as [THREE.Matrix4[], THREE.Material][]) {
    const im = new THREE.InstancedMesh(winGeo, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; g.add(im);
  }
  return g;
}

// ============================================================ the Rooftop & Secrets kit (exploration)
/** A house with a flat, walkable roof behind a parapet (Vey's roof gardens). Front faces +z. */
export function flatRoofHouse(w: number, d: number, h: number, seed: number, lit = 0) {
  const g = new THREE.Group(), R = mulberry32(seed);
  const body = box(w, h, d, R() < 0.5 ? M.stone() : M.darkStone()); body.position.y = h / 2; g.add(body);
  const pl = box(w + 0.2, 0.9, d + 0.2, M.darkStone()); pl.position.y = 0.45; g.add(pl);
  const roofTop = box(w, 0.12, d, M.slate(), 3); roofTop.position.y = h + 0.06; roofTop.userData.kind = 'ground'; g.add(roofTop);
  for (const [x, z, pw, pd] of [[0, d / 2, w, 0.25], [0, -d / 2, w, 0.25], [w / 2, 0, 0.25, d], [-w / 2, 0, 0.25, d]] as [number, number, number, number][]) { const p = box(pw, 0.45, pd, M.darkStone()); p.position.set(x, h + 0.22, z); g.add(p); }
  const cols = Math.max(1, Math.round(w / 2.4)), rows = Math.max(1, Math.floor((h - 1) / 3.3));
  for (const side of [1, -1]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + (c + 0.5) * (w / cols), z = side * (d / 2 + 0.02);
    if (r === 0 && side > 0 && c === Math.floor(cols / 2)) { // a closed wooden door, never a dark hole that reads as an open doorway
      const dg = new THREE.Group(); dg.position.set(x, 0.9, z);
      const arch = new THREE.Mesh(lancetGeo(1.5, 2.7), M.darkStone()); arch.position.z = 0.01; dg.add(arch);
      const dr = new THREE.Mesh(lancetGeo(1.15, 2.35), M.wood()); dr.position.z = 0.04; dg.add(dr);
      for (const yy of [0.5, 1.5]) { const b = box(1.1, 0.08, 0.04, M.iron()); b.position.set(0, yy, 0.07); dg.add(b); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 12), M.brass()); ring.position.set(0.32, 1.1, 0.09); dg.add(ring);
      g.add(dg); continue;
    }
    const win = lancetWindow(0.7, 1.5, r > 0 && R() < 0.2 + lit * 0.06, (seed * 5 + r * 3 + c) % 9 + 1);
    win.position.set(x, 1.2 + r * 3.3, z); if (side < 0) win.rotation.y = Math.PI; g.add(win);
    if (r === 0) { const sh = new THREE.Mesh(lancetGeo(0.74, 1.52), M.wood()); sh.position.set(x, 1.2, z + side * 0.06); if (side < 0) sh.rotation.y = Math.PI; g.add(sh); } // shuttered at street level
  }
  const ch = box(0.6, 1.6, 0.6, M.darkStone()); ch.position.set(w * 0.3, h + 0.8, -d * 0.25); g.add(ch);
  return { group: g, roofTop };
}
/** A Returned Key: one of the keys the Tide brings back from other realities. Collectible. */
export function returnedKey() {
  const g = new THREE.Group(), m = M.brass();
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 12), m); bow.position.y = 0.2; g.add(bow);
  const shaft = box(0.04, 0.34, 0.04, m); shaft.position.y = -0.06; g.add(shaft);
  for (const y of [-0.17, -0.22]) { const tooth = box(0.1, 0.035, 0.035, m); tooth.position.set(0.05, y, 0); g.add(tooth); }
  const glow = new THREE.Sprite(M.glow(0xffd890, 0.7)); glow.scale.set(1.3, 1.3, 1); g.add(glow);
  return g;
}
/** A note weighted under a stone, glowing faintly until read. */
/** A folded note on the ground, held down by a smooth pale pebble. The group's origin is the ground. */
export function stoneNote(col = 0xff8aa0) {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ color: 0xf0e6d0, emissive: 0x3a2a20, emissiveIntensity: 0.3, roughness: 0.9 }));
  paper.rotation.set(-Math.PI / 2, 0, 0.4); paper.position.set(0, 0.012, 0); paper.receiveShadow = true; g.add(paper);
  const corner = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.1), paper.material); corner.rotation.set(-Math.PI / 2 + 0.5, 0, 0.4); corner.position.set(0.16, 0.03, 0.07); g.add(corner);
  const stone = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshStandardMaterial({ color: 0x9a94a8, roughness: 0.55 })); stone.scale.set(1.2, 0.45, 0.9); stone.position.set(-0.06, 0.05, -0.02); stone.castShadow = true; g.add(stone);
  const gl = new THREE.Sprite(M.glow(col, 0.5)); gl.scale.set(1.2, 1.2, 1); gl.position.y = 0.15; gl.name = 'glow'; g.add(gl);
  return g;
}
/** Just the glow that marks an unread note (for notes that are part of a built prop, like the shrine's) */
export function noteGlow(col = 0xff8aa0) { const g = new THREE.Group(); const gl = new THREE.Sprite(M.glow(col, 0.5)); gl.scale.set(0.9, 0.9, 1); gl.name = 'glow'; g.add(gl); return g; }

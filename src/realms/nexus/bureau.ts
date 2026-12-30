// The Bureau of Arrivals (docs/decisions.md 132; docs/nexus-layout.md): an office far too large for the city, on the water
// north of Studio Row. Outside, hundreds of identical windows going up into the dark. Inside, one hall: a wall of counters
// (closed for your convenience), a queue that has not moved, cabinets to the ceiling, and a form about you, already filled in.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeKit, at, stoneMat, texBox, type KitPart } from '../../engine/kit';
import { mulberry32 } from '../../engine/rng';
import type { DistrictCtx } from './districts';
import { soul, type Crowd } from './crowd';
import * as K from './kit3d';
import { A } from './assets3d';

/** the hall, in plan: outer walls, the door in the south wall, the counter near the north one */
export const HALL = { x0: 28, x1: 56, z0: -45, z1: -17, door: 42, counter: -39.2, h: 8.6 };
/** the seven windows, left to right. There is no order. Only number 11 is open. */
export const WINDOWS = [4, 9, 1, 14, 11, 3, 7];
export const WIN_X = (i: number) => 33 + i * 3; // number 11 stands at x 45
const NOTICE: Record<number, [string, string]> = { 4: ['CLOSED', 'for your convenience'], 9: ['BACK', 'yesterday'], 1: ['PLEASE ASK', 'at window 14'], 14: ['PLEASE ASK', 'at window 1'], 3: ['CLOSED', 'due to demand'], 7: ['OPEN', '(not now)'] };

type Ctx2 = CanvasRenderingContext2D;
function paint(w: number, h: number, draw: (g: Ctx2) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const lit = (map: THREE.Texture, glow: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, roughness: 0.75, ...o });
const SERIF = '"Cormorant Garamond", Georgia, serif', MONO = '"IBM Plex Mono", monospace';

/** a plate with words on it, facing `ry` */
function plate(c: DistrictCtx, x: number, y: number, z: number, ry: number, w: number, h: number, lines: [string, number, string?][], o: { bg?: string; fg?: string; glow?: number } = {}) {
  const S = 256, W = Math.round(w * S), H = Math.round(h * S), t = paint(W, H, (g) => {
    g.fillStyle = o.bg ?? '#e6dcc4'; g.fillRect(0, 0, W, H); g.strokeStyle = o.fg ?? '#2a2028'; g.lineWidth = S * 0.012; g.strokeRect(S * 0.03, S * 0.03, W - S * 0.06, H - S * 0.06);
    g.fillStyle = o.fg ?? '#2a2028'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tot = lines.reduce((a, l) => a + l[1] * 1.15, 0); let y0 = (h - tot) / 2;
    for (const [s, size, font] of lines) { g.font = `${font === MONO ? 600 : 700} ${size * S}px ${font ?? SERIF}`; g.fillText(s, W / 2, (y0 + size * 0.6) * S, W * 0.9); y0 += size * 1.15; }
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), lit(t, o.glow ?? 0.35)); m.position.set(x, y, z); m.rotation.y = ry; c.scene.add(m); return { m, t };
}

export async function bureau(c: DistrictCtx, crowd: Crowd) {
  const Y = c.Y, S = c.scene, R = mulberry32(4017), parts: KitPart[] = [], { x0, x1, z0, z1, door, h } = HALL, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, T = 0.5;
  const ashlar = stoneMat('RockTrim', 0x8c8698), brick = stoneMat('Brick', 0x9a94a6), wood = stoneMat('WoodTrim', 0x9a6a48), SL: [number, number] = [0.34, 0.57];
  const put = (m: THREE.Mesh, x: number, y: number, z: number, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; S.add(m); return m; };
  const block = (x: number, y0: number, z: number, w: number, hh: number, d: number, mat: THREE.Material, solid = true) => { put(texBox(w, hh, d, mat, mat === ashlar || mat === wood ? { per: 1.6, band: SL } : { per: 2.4 }), x, y0 + hh / 2, z); if (solid) c.world.box(x, z, w, d, y0, y0 + hh); };

  // ---- the causeway from the quay to the door, and the steps' cheek walls
  c.solid(door, -14, 4.4, 6.2, -1.2, Y, A.alleyCobble());
  for (const s of [-1, 1]) { block(door + s * 2.35, Y - 0.9, -14.1, 0.4, 1.75, 5.7, brick); block(door + s * 2.35, Y + 0.85, -14.1, 0.55, 0.12, 5.8, ashlar); }
  // ---- the mass: three stepped blocks going up out of sight
  const tier: [number, number, number, number][] = [[28, 28, Y + h + 0.6, 24], [19, 19, 24, 44], [11, 11, 44, 70]]; // width, depth, from, to
  for (const [w, d, y0, y1] of tier) { put(texBox(w, y1 - y0, d, brick, { per: 2.6 }), cx, (y0 + y1) / 2, cz); put(texBox(w + 0.9, 0.6, d + 0.9, ashlar, { per: 2, band: SL }), cx, y1 - 0.1, cz); put(texBox(w + 0.5, 0.35, d + 0.5, ashlar, { per: 2, band: SL }), cx, y1 - 1.5, cz); }
  c.world.box(cx, cz, x1 - x0, z1 - z0, Y + h, 80, 'barrier');
  // the hall's own walls: thick stone, a tall door in the south one
  const DW = 3.2, DH = 5.2;
  block(cx, -1.4, z0 + T / 2, x1 - x0, Y + h + 2, T, brick); for (const x of [x0 + T / 2, x1 - T / 2]) block(x, -1.4, cz, T, Y + h + 2, z1 - z0 - 2 * T, brick);
  for (const [a, b] of [[x0, door - DW / 2], [door + DW / 2, x1]]) block((a + b) / 2, -1.4, z1 - T / 2, b - a, Y + h + 2, T, brick);
  block(door, Y + DH, z1 - T / 2, DW, h - DH + 0.6, T, brick);
  // the portal: pilasters, a heavy lintel, and the name over it
  for (const s of [-1, 1]) { block(door + s * (DW / 2 + 0.45), Y, z1 + 0.18, 0.8, DH + 0.5, 0.5, ashlar); put(texBox(1.05, 0.3, 0.75, ashlar, { per: 1, band: SL }), door + s * (DW / 2 + 0.45), Y + DH + 0.6, z1 + 0.18); }
  put(texBox(DW + 3.4, 0.9, 0.7, ashlar, { per: 1.8, band: SL }), door, Y + DH + 1.2, z1 + 0.2); put(texBox(DW + 4, 0.22, 1.0, ashlar, { per: 1.8, band: SL }), door, Y + DH + 1.75, z1 + 0.25);
  plate(c, door, Y + DH + 1.2, z1 + 0.575, 0, 5.4, 0.62, [['BUREAU OF ARRIVALS', 0.4]], { bg: '#2a2430', fg: '#e8c878', glow: 0.7 });
  for (const s of [-1, 1]) { const g = new THREE.Sprite(K.M.glow(0xffb860, 0.7)); g.scale.set(1.5, 1.5, 1); g.position.set(door + s * 2.05, Y + 3.7, z1 + 0.75); S.add(g); parts.push({ pack: 'qp', name: 'Lantern_Wall', m: at(door + s * 2.05, Y + 3.3, z1 + 0.42, 0, 1.6) }); }
  for (const x of [x0, x1]) for (const z of [z0, z1]) put(texBox(1.3, Y + h + 3, 1.3, ashlar, { per: 1.8, band: SL }), x, (Y + h + 0.2) / 2 - 0.9, z);
  put(texBox(x1 - x0 + 1, 0.45, z1 - z0 + 1, ashlar, { per: 2, band: SL }), cx, Y + h + 0.5, cz);
  // ---- windows: every one the same, a few with somebody still working behind them
  const frame = mergeGeometries([[0, 0.95, 1.1, 0.16], [0, -0.95, 1.2, 0.18], [-0.47, 0, 0.14, 1.8], [0.47, 0, 0.14, 1.8], [0, 0.15, 0.85, 0.05], [0, 0, 0.05, 1.8]].map(([x, y, w, hh], i) => new THREE.BoxGeometry(w, hh, i < 4 ? 0.26 : 0.1).translate(x, y, i < 4 ? 0.06 : 0.02)))!;
  const spots: THREE.Matrix4[] = [];
  for (const [w, d, y0, y1] of [[28, 28, Y + 0.4, Y + h], ...tier] as [number, number, number, number][]) for (let f = 0; f < 4; f++) {
    const ry = f * Math.PI / 2, wide = f % 2 ? d : w, dep = f % 2 ? w : d, n = Math.floor((wide - 1.6) / 1.75), rows = Math.floor((y1 - y0 - 1.6) / 2.7);
    for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) {
      const u = (i - (n - 1) / 2) * 1.75, y = y0 + 1.6 + r * 2.7, m = new THREE.Matrix4().makeRotationY(ry).setPosition(cx + Math.sin(ry) * dep / 2 + Math.cos(ry) * u, y, cz + Math.cos(ry) * dep / 2 - Math.sin(ry) * u);
      if (y < Y + 8 && f === 0 && Math.abs(u) < 3.4) continue; spots.push(m);
    }
  }
  const fr = new THREE.InstancedMesh(frame, new THREE.MeshStandardMaterial({ color: 0x6a6476, roughness: 0.9 }), spots.length), pane = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.86, 1.8).translate(0, 0, 0.015), new THREE.MeshBasicMaterial({ color: 0xffffff }), spots.length), col = new THREE.Color();
  spots.forEach((m, i) => { fr.setMatrixAt(i, m); pane.setMatrixAt(i, m); const k = R(); pane.setColorAt(i, k < 0.2 ? col.setRGB(0.95, 0.58, 0.24).multiplyScalar(0.55 + R() * 0.5) : k < 0.32 ? col.setRGB(0.5, 0.36, 0.2).multiplyScalar(0.7) : col.setRGB(0.035, 0.035, 0.07)); });
  fr.name = pane.name = 'bureauWindows'; S.add(fr, pane);

  // ---- inside: a floor of worn squares, a coffered ceiling, two rows of columns
  const floorT = paint(512, 512, (g) => { for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const v = (i + k) % 2 ? 58 : 168, j = Math.floor(R() * 14); g.fillStyle = `rgb(${v + j},${v - 4 + j},${v - 8 + j})`; g.fillRect(i * 128, k * 128, 128, 128); for (let q = 0; q < 26; q++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,245,225'},${0.02 + R() * 0.05})`; g.beginPath(); g.ellipse(i * 128 + R() * 128, k * 128 + R() * 128, 4 + R() * 26, 1 + R() * 5, R() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(i * 128, k * 128, 128, 128); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping;
  const fm = c.solid(cx, cz, x1 - x0 - 0.02, z1 - z0 - 0.02, -1.2, Y, null); void fm;
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 2 * T, z1 - z0 - 0.02), lit(floorT, 0.16, { roughness: 0.42 })); floorT.repeat.set((x1 - x0) / 4.4, (z1 - z0) / 4.4); f.rotation.x = -Math.PI / 2; f.position.set(cx, Y, cz); f.receiveShadow = true; f.userData.kind = 'ground'; S.add(f); }
  const ceilT = paint(256, 256, (g) => { g.fillStyle = '#54403a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#35272a'; g.fillRect(26, 26, 204, 204); g.fillStyle = '#6d5548'; g.fillRect(26, 222, 204, 8); g.fillRect(222, 26, 8, 204); g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(128, 128, 12, 0, 7); g.fill(); }); ceilT.wrapS = ceilT.wrapT = THREE.RepeatWrapping; ceilT.repeat.set(9, 9);
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), lit(ceilT, 0.4)); f.rotation.x = Math.PI / 2; f.position.set(cx, Y + h, cz); S.add(f); }
  const marble = lit(paint(128, 256, (g) => { g.fillStyle = '#8f8478'; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '50,40,40' : '235,220,200'},${0.05 + R() * 0.15})`; g.beginPath(); let x = R() * 128, y = 0; g.moveTo(x, y); while (y < 256) { y += 20; x += (R() - 0.5) * 34; g.lineTo(x, y); } g.stroke(); } }), 0.22, { roughness: 0.35 });
  for (const x of [35, 50]) for (const z of [-21.5, -28.5, -35.5]) { put(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, h - 1.1, 20), marble), x, Y + h / 2, z); for (const [y, r] of [[0.3, 0.62], [h - 0.3, 0.66]]) put(new THREE.Mesh(new THREE.BoxGeometry(r * 2, 0.6, r * 2), marble), x, Y + y, z); c.world.box(x, z, 1.24, 1.24, 0, Y + h); }
  // the south wall from within: dark panelling to shoulder height, plaster above, a cornice; and round the door
  const plaster = lit(paint(256, 256, (g) => { g.fillStyle = '#75655a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '40,28,24' : '180,160,140'},0.05)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 10 + R() * 40, 5 + R() * 16, R() * 3, 0, 7); g.fill(); } }), 0.32);
  const panel = paint(256, 256, (g) => { g.fillStyle = '#4a2f22'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#2c1a14'; g.fillRect(24, 24, 208, 208); g.fillStyle = '#5d3d2c'; g.fillRect(32, 32, 200, 200); g.fillStyle = 'rgba(255,215,170,0.2)'; g.fillRect(24, 226, 208, 6); g.fillRect(226, 24, 6, 208); }); panel.wrapS = panel.wrapT = THREE.RepeatWrapping;
  const inner = (a: number, b: number, y0: number, y1: number, mat: THREE.Material) => { const m = put(new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), mat), (a + b) / 2, (y0 + y1) / 2, z1 - T - 0.015, Math.PI); return m; };
  for (const [a, b] of [[x0 + T, door - DW / 2], [door + DW / 2, x1 - T]]) { inner(a, b, Y + 1.9, Y + h, plaster); const pt = panel.clone(); pt.repeat.set(Math.round((b - a) / 1.2), 1); pt.needsUpdate = true; inner(a, b, Y + 0.25, Y + 1.8, lit(pt, 0.3)); for (const [y, hh, d] of [[Y + 0.13, 0.26, 0.07], [Y + 1.86, 0.12, 0.1]]) put(texBox(b - a, hh, d, wood, { per: 1.6, band: SL }), (a + b) / 2, y, z1 - T - d / 2); }
  inner(door - DW / 2, door + DW / 2, Y + DH, Y + h, plaster); put(texBox(x1 - x0 - 2 * T, 0.35, 0.3, wood, { per: 1.6, band: SL }), cx, Y + h - 0.18, z1 - T - 0.15);
  for (const s of [-1, 1]) put(texBox(0.26, DH + 0.1, 0.12, wood, { per: 1.6, band: SL }), door + s * (DW / 2 + 0.13), Y + DH / 2, z1 - T - 0.06); put(texBox(DW + 0.8, 0.34, 0.16, wood, { per: 1.6, band: SL }), door, Y + DH + 0.2, z1 - T - 0.08);
  // and the ends of the long walls, where the cabinets stop
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0 - 2 * T, h), plaster); m.position.set(s < 0 ? x0 + T + 0.012 : x1 - T - 0.012, Y + h / 2, cz); m.rotation.y = -s * Math.PI / 2; S.add(m); }
  // the cabinets: drawers to the ceiling on both long walls, a rolling ladder on each
  const drawT = paint(512, 512, (g) => { g.fillStyle = '#4a2f22'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 6; i++) for (let k = 0; k < 8; k++) { const x = i * 85.3 + 4, y = k * 64 + 4, v = R() * 16; g.fillStyle = `rgb(${112 + v},${74 + v},${50 + v})`; g.fillRect(x, y, 77, 56); g.fillStyle = 'rgba(255,220,170,0.25)'; g.fillRect(x, y, 77, 3); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x, y + 53, 77, 3); g.fillStyle = '#ded0ae'; g.fillRect(x + 20, y + 12, 38, 14); g.fillStyle = '#3a2a20'; g.font = '600 11px monospace'; g.textAlign = 'center'; g.fillText(String(1000 + Math.floor(R() * 8999)), x + 39, y + 23); g.fillStyle = '#c9a24a'; g.fillRect(x + 28, y + 36, 22, 5); } });
  drawT.wrapS = drawT.wrapT = THREE.RepeatWrapping; drawT.repeat.set(5.6, 2.4); const cab = lit(drawT, 0.3);
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 + T + 0.35 : x1 - T - 0.35, len = 20.4, z = -28.4; const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h - 1.1), cab); m.position.set(x - s * 0.36, Y + 0.5 + (h - 1.1) / 2, z); m.rotation.y = -s * Math.PI / 2; S.add(m);
    block(x, Y, z, 0.8, 0.5, len + 0.1, wood, false); block(x, Y + h - 0.6, z, 0.9, 0.3, len + 0.1, wood, false); for (const e of [-1, 1]) block(x, Y, z + e * (len / 2 + 0.05), 0.82, h - 0.4, 0.3, wood, false); c.world.box(x, z, 0.9, len + 0.4, 0, Y + h);
    const lx = x - s * 0.75, lz = s < 0 ? -33 : -25.5; for (const e of [-0.28, 0.28]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 7.4, 0.07), wood); r.position.set(lx, Y + 3.6, lz + e); r.rotation.z = s * -0.09; S.add(r); }
    for (let k = 0; k < 13; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.56), wood); r.position.set(lx + (k * 0.55 + 0.4 - 3.6) * s * 0.09, Y + 0.4 + k * 0.55, lz); S.add(r); }
    c.world.box(lx - s * 0.1, lz, 0.9, 0.8, 0, Y + 6);
  }
  // ---- the counter: seven windows, one of them open
  const CZ = HALL.counter; block(cx, Y, CZ, x1 - x0 - 2 * T, 1.08, 0.7, wood, false); block(cx, Y + 1.08, CZ + 0.05, x1 - x0 - 2 * T, 0.08, 0.95, stoneMat('WoodTrim', 0xd09a68), false);
  c.world.box(cx, CZ - 2.6, x1 - x0, 5.9, 0, Y + h); // the public stays on this side
  block(cx, Y + 3.3, CZ, x1 - x0 - 2 * T, 1.1, 0.5, wood, false); block(cx, Y + 4.4, CZ + 0.1, x1 - x0 - 2 * T, 0.22, 0.8, wood, false);
  const wall = lit(paint(64, 64, (g) => { g.fillStyle = '#6a5a4c'; g.fillRect(0, 0, 64, 64); }), 0.3); put(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 2 * T, h - 4.4), wall), cx, Y + 4.4 + (h - 4.4) / 2, CZ);
  for (let i = 0; i <= WINDOWS.length; i++) block(31.5 + i * 3, Y + 1.1, CZ, i === 0 || i === 7 ? 0.5 : 0.5, 2.3, 0.6, wood, false);
  for (const s of [-1, 1]) block(s < 0 ? (x0 + T + 31.4) / 2 : (x1 - T + 52.6) / 2, Y + 1.1, CZ, 2.9, 2.3, 0.4, wood, false);
  WINDOWS.forEach((n, i) => {
    const x = WIN_X(i); plate(c, x, Y + 3.85, CZ + 0.29, 0, 0.8, 0.62, [[String(n), 0.52]], { bg: '#2a2430', fg: '#e8c878', glow: 0.8 });
    if (n !== 11) { const sh = lit(paint(256, 256, (g) => { for (let k = 0; k < 16; k++) { const v = 62 + (k % 2) * 10; g.fillStyle = `rgb(${v + 34},${v + 12},${v})`; g.fillRect(0, k * 16, 256, 16); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, k * 16 + 14, 256, 2); } }), 0.22); put(new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.2), sh), x, Y + 2.2, CZ - 0.02);
      const [a, b] = NOTICE[n]; plate(c, x + (R() - 0.5) * 0.3, Y + 2.25 + (R() - 0.5) * 0.12, CZ + 0.04, 0, 1.3, 0.72, [[a, 0.24], [b, 0.17]], { glow: 0.45 }).m.rotation.z = (R() - 0.5) * 0.05; }
    else { // number 11: a lit little room of pigeonholes, and a clerk
      const holes = lit(paint(256, 256, (g) => { g.fillStyle = '#5a3c2a'; g.fillRect(0, 0, 256, 256); for (let q = 0; q < 8; q++) for (let k = 0; k < 8; k++) { g.fillStyle = '#1c1210'; g.fillRect(q * 32 + 3, k * 32 + 3, 26, 26); if (R() < 0.8) { g.fillStyle = R() < 0.2 ? '#b85a48' : '#e2d6b8'; const hh = 5 + R() * 14; g.fillRect(q * 32 + 5, k * 32 + 28 - hh, 22, hh); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 3; y < hh; y += 3) g.fillRect(q * 32 + 5, k * 32 + 28 - y, 22, 1); } } }), 0.75);
      put(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), holes), x, Y + 2.2, CZ - 1.8); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.4), wall); m.position.set(x + s * 1.27, Y + 2.2, CZ - 0.9); m.rotation.y = -s * Math.PI / 2; S.add(m); }
      const gl = new THREE.Sprite(K.M.glow(0xffc070, 0.5)); gl.position.set(x, Y + 3, CZ - 0.9); gl.scale.set(2.2, 1.6, 1); S.add(gl);
      crowd.add({ ...soul(x, Y, CZ - 0.75, 0, 11), size: 1.02 });
      for (const [nm, dx, dz] of [['BookGroup_Medium_1', -0.8, 0], ['Book_Stack_1', 0.85, 0.1], ['CandleStick_Triple', -0.35, -0.1]] as [string, number, number][]) parts.push({ pack: 'qp', name: nm, m: at(x + dx, Y + 1.16, CZ + dz, 0) });
    }
  });
  // paper, everywhere there is a flat place for it
  const paper = new THREE.MeshStandardMaterial({ color: 0xe2d8c0, roughness: 0.95, emissive: 0xe2d8c0, emissiveIntensity: 0.12 });
  for (let i = 0; i < 26; i++) { const x = 30 + R() * 24; if (Math.abs(x - WIN_X(4)) < 1.3) continue; const n = 0.05 + R() * 0.35, m = new THREE.Mesh(new THREE.BoxGeometry(0.24, n, 0.32), paper); m.position.set(x, Y + 1.16 + n / 2, CZ + (R() - 0.5) * 0.35); m.rotation.y = (R() - 0.5) * 0.7; S.add(m); }
  // the board, the clock and the rules
  const board = plate(c, WIN_X(3), Y + 5.75, CZ + 0.2, 0, 5.2, 1.5, [['NOW SERVING', 0.34], ['0012', 0.78, MONO]], { bg: '#17131c', fg: '#ffb45a', glow: 0.95 }); void board;
  { const clock = paint(256, 256, (g) => { g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#2a2028'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#2a2028'; g.font = `700 26px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 14; i++) { const a = (i / 14) * Math.PI * 2; g.fillText(String(i), 128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); } g.lineCap = 'round'; for (const [a, l, w] of [[-0.24, 52, 9], [0.02, 82, 5]]) { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); } });
    const m = put(new THREE.Mesh(new THREE.CircleGeometry(0.85, 36), lit(clock, 0.6)), WIN_X(0) + 0.4, Y + 6.1, CZ + 0.12); void m; const ring = put(new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.07, 8, 36), K.M.brass()), WIN_X(0) + 0.4, Y + 6.1, CZ + 0.12); void ring; }
  plate(c, WIN_X(6) - 0.4, Y + 6.0, CZ + 0.12, 0, 3.2, 1.7, [['PERSONS WHO ARE EARLY', 0.23], ['will wait.', 0.2], ['PERSONS WHO ARE ON TIME', 0.23], ['will wait.', 0.2], ['persons who are late, ask at the open window', 0.13]], { glow: 0.45 });
  // ---- the ticket machine, the ropes, the benches
  { const x = 38.4, z = -19.2; block(x, Y, z, 0.62, 1.25, 0.5, stoneMat('RockTrim', 0x9a3a34)); plate(c, x, Y + 0.95, z - 0.27, Math.PI, 0.44, 0.4, [['TAKE', 0.11], ['A NUMBER', 0.09]]); plate(c, x, Y + 1.62, z, 0, 0.7, 0.5, [['TAKE A NUMBER', 0.09], ['KEEP IT', 0.11]]); const t = put(new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.2), paper), x, Y + 0.62, z - 0.27, Math.PI); void t;
    c.spots.push({ id: 'b_ticket', kind: 'lm', pos: new THREE.Vector3(x, Y, z - 0.9), r: 1.1, label: 'Take a number' }); }
  const brass = K.M.brass(), rope = K.M.flat(0x7a2430), qx = WIN_X(4);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const z = -37.2 + k * 2, x = qx + s * 0.62; put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), brass), x, Y + 0.475, z); put(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.05, 14), brass), x, Y + 0.025, z);
    if (k < 8) { const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.2, 1), new THREE.Vector3(0, 0, 2)]), 8, 0.022, 6), rope); r.position.set(x, Y + 0.9, z); S.add(r); } }
  c.world.box(qx, -29.2, 1.56, 16.4, 0, Y + 1.9); // the line does not part for anyone
  for (let k = 0; k < 15; k++) crowd.add(soul(qx + (R() - 0.5) * 0.16, Y, -37.0 + k * 1.08, Math.PI + (R() - 0.5) * 0.24, 40 + k)); // they face the window
  for (const [x, z, ry] of [[30.5, -27.6, Math.PI / 2], [53.5, -32, -Math.PI / 2], [53.5, -36, -Math.PI / 2]]) { parts.push({ pack: 'qp', name: 'Bench', m: at(x, Y, z, ry) }); c.world.box(x, z, 0.8, 2.8, 0, Y + 0.5); }
  // ---- two doors, on opposite sides of the hall. They are the same door.
  for (const [s, name] of [[1, 'APPEALS'], [-1, 'NO ENTRY']] as [number, string][]) { const x = s > 0 ? x1 - T - 0.06 : x0 + T + 0.06, ry = -s * Math.PI / 2;
    const d = texBox(1.3, 2.5, 0.12, stoneMat('WoodTrim', 0x7a5a48), { per: 1.3 }); put(d, x, Y + 1.25, -18.55, ry); const f = texBox(1.7, 0.22, 0.24, ashlar, { per: 1, band: SL }); put(f, x, Y + 2.62, -18.55, ry); for (const e of [-1, 1]) put(texBox(0.2, 2.6, 0.24, ashlar, { per: 1, band: SL }), x, Y + 1.3, -18.55 + e * 0.75, ry);
    put(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), brass), x - s * 0.12, Y + 1.1, -18.55 + s * 0.48); plate(c, x - s * 0.08, Y + 3.0, -18.55, ry, 1.3, 0.34, [[name, 0.22]], { bg: '#2a2430', fg: '#e8c878', glow: 0.7 }); }
  c.spots.push({ id: 'b_appeals', kind: 'lm', pos: new THREE.Vector3(54.4, Y, -18.6), r: 1.0, label: 'Appeals' }, { id: 'b_noentry', kind: 'lm', pos: new THREE.Vector3(29.6, Y, -18.6), r: 1.0, label: 'No Entry' },
    { id: 'b_window', kind: 'lm', pos: new THREE.Vector3(qx - 1.5, Y, CZ + 1.0), r: 1.0, label: 'Window 11' }, { id: 'b_shut', kind: 'lm', pos: new THREE.Vector3(WIN_X(2), Y, CZ + 1.0), r: 1.2, label: 'Window 1' }, { id: 'b_queue', kind: 'lm', pos: new THREE.Vector3(qx, Y, -19.9), r: 1.2, label: 'The end of the line' });
  // ---- light: globes on long stems, and one real lamp's worth of warmth on whoever walks in
  const globe = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  for (const x of [35, 42.5, 50]) for (const z of [-25, -32]) { put(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), brass), x, Y + h - 1.1, z); put(new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), globe), x, Y + h - 2.35, z); const g = new THREE.Sprite(K.M.glow(0xffc070, 0.55)); g.scale.set(2.4, 2.4, 1); g.position.set(x, Y + h - 2.35, z); S.add(g); }
  if (c.quality !== 'low') { const L = new THREE.PointLight(0xffc890, 90, 26, 1.5); L.position.set(42, Y + 6, -28); S.add(L); }
  const g = await mergeKit(parts, 'nexus', { cells: true }); g.name = 'bureau'; S.add(g);
}

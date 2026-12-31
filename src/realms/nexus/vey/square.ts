// What fills Lamp Square: not decoration but things somebody left there. A tree with a bench round it, a paper kiosk, a chestnut
// stove, a boat being mended, a goal, a pump. They stand in from the edges far enough that nowhere is just cobbles, and never on
// the ways people run: the Steps to the great door, and each door to Wren.
import * as THREE from 'three';
import type { CityWorld } from '../own/walk';
import { GROUND } from '../places';
import { KIND, type Glow } from './glow';
import { KIT, rng } from './houses';
import { boat, m4 } from './corners';
import { brolly } from './market';
import { P, type Mason, type V3 } from './mason';

const { IRON, BRASS } = KIT, WOOD = P('beam', 0x6a5240), PLK = P('plank', 0x7a624a), STO = P('block', 0x8a8376);
/** where each scene stands: the tests keep the ways between the doors clear of these */
export const SCENES2 = { tree: [11.6, 13, 1.75], kiosk: [9.3, 2, 1], stove: [6.9, 18.6, 1], boat: [13.4, 25.6, 1.9], net: [20.1, 17.4, 2.2], pump: [-11.9, 6.6, 0.9], cart: [-11.6, -3.4, 1.3], glass: [-8.6, 30.2, 0.5] } as const;
/** the goal: its middle, half its width, and which way it faces */
export const GOAL = { x: 19.6, z: 17.2, half: 1.75, nx: -0.8944, nz: 0.4472, y: 1.9 };
const bulb = (M: Mason, x: number, y: number, z: number, on: boolean, r = 0.055, c = 0xffc070) => M.ball(x, y, z, r, on ? P('plain', c, { glow: 150 }) : P('plain', 0x6a5a48, { r: 0.4 }), 7);

/** a wire of small lamps from a to b, hanging in between. Before its lamp in the tower is lit the bulbs are only glass */
function strings(M: Mason, G: Glow, a: V3, b: V3, from: number, sag = 0.9) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(l / 0.95)), at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, GROUND + a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], cx = (a[0] + b[0]) / 2, cz = (a[2] + b[2]) / 2; M.at(cx, cz); M.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.011, IRON, 4, 14);
  for (const on of from ? [true, false] : [true]) { M.at(cx, cz, from ? `wires:${from}:${on ? 'open' : 'shut'}` : ''); for (let i = 1; i < n; i++) { const [x, y, z] = at(i / n); bulb(M, x, y - 0.12, z, on, 0.058, [0xffc070, 0xffb050, 0xffdca0][i % 3]); } }
  for (const t of [0.3, 0.7]) { const [x, y, z] = at(t); G.add(x, y - GROUND - 0.5, z, KIND.gold, 0.9, 7.5, from); }
}
/** a bench of slats on iron ends, facing +z */
const bench = (M: Mason, W: CityWorld, x: number, z: number, ry: number, w = 1.7) => { M.frame(x, 0, z, ry, () => { for (const s of [-1, 1]) { M.tube([[s * (w / 2 - 0.14), 0, 0.2], [s * (w / 2 - 0.14), 0.42, 0.24], [s * (w / 2 - 0.14), 0.42, -0.16], [s * (w / 2 - 0.14), 0.86, -0.3]], 0.024, IRON, 5); M.beam([s * (w / 2 - 0.14), 0, -0.24], [s * (w / 2 - 0.14), 0.42, -0.16], 0.04, 0.04, IRON); } for (let i = 0; i < 4; i++) M.box(0, 0.43, -0.13 + i * 0.12, w, 0.035, 0.1, PLK, { b: 0.01 }); for (let i = 0; i < 3; i++) M.push(m4(0, 0.55 + i * 0.13, -0.2 - i * 0.045)).box(0, 0, 0, w, 0.1, 0.03, PLK, { b: 0.01 }).pop(); }); W.turned(x, z, w, 0.55, ry, GROUND, GROUND + 0.46); };
const pot = (M: Mason, W: CityWorld, x: number, z: number, s = 1, plant = 'potted_plant_02', ry = x * 3) => { M.prop(plant, x, GROUND, z, ry, s); W.disc(x, z, 0.26 * s, GROUND, GROUND + 0.5); };

/** a spray of leaves painted on a card: a hundred cards make a crown, where a hundred flat leaves only make confetti */
let spray: THREE.CanvasTexture | null = null;
function leafTex() {
  if (spray) return spray; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, R = rng(8); g.translate(128, 128);
  for (let i = 0; i < 95; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 98, l = 15 + R() * 12, v = 120 + R() * 110; g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(a + (R() - 0.5) * 1.8); g.fillStyle = `rgb(${v * 0.86},${v},${v * 0.66})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.1, -l * 0.62, l, 0); g.quadraticCurveTo(-l * 0.1, l * 0.62, -l, 0); g.fill(); g.strokeStyle = `rgba(30,40,20,0.45)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * 0.8, 0); g.stroke(); g.restore(); }
  spray = new THREE.CanvasTexture(c); spray.colorSpace = THREE.SRGBColorSpace; spray.anisotropy = 4; return spray;
}
interface Leaf { p: V3; s: number; k: number; a: number; b: number; gold: boolean }
export function leafy(S: THREE.Object3D, L: Leaf[]) {
  const p: number[] = [], u: number[] = [], c: number[] = [], n: number[] = [], ix: number[] = [], C = new THREE.Vector3(); for (const q of L) C.add(new THREE.Vector3(...q.p)); C.divideScalar(L.length); const N = new THREE.Vector3(), e = new THREE.Euler(), v = new THREE.Vector3();
  for (const q of L) { e.set(q.b, q.a, q.a * 2.7); N.set(q.p[0] - C.x, (q.p[1] - C.y) * 1.6 + 0.5, q.p[2] - C.z).normalize(); const t = q.gold ? [0.3, 0.17, 0.045] : [0.085, 0.15, 0.055], b = p.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x * q.s, y * q.s, 0).applyEuler(e); p.push(q.p[0] + v.x, q.p[1] + v.y, q.p[2] + v.z); u.push((x + 1) / 2, (y + 1) / 2); n.push(N.x, N.y, N.z); c.push(...t.map((k) => k * q.k)); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: leafTex(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55 })); m.name = 'leaves'; m.userData.vey = true; m.castShadow = true; S.add(m); return m;
}

/** the old tree in the middle of everything: a trunk three people could just reach round, and lanterns people have hung in it */
function oldTree(M: Mason, G: Glow, W: CityWorld, S: THREE.Object3D) {
  const [x, z] = SCENES2.tree, R = rng(41), bark = P('beam', 0x4a4036, { r: 1.1 }), tips: V3[] = []; M.at(x, z);
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, r = 0.95 + R() * 0.25; M.tube([[x + Math.cos(a) * r, GROUND + 0.42, z + Math.sin(a) * r], [x + Math.cos(a) * 0.5, GROUND + 0.62, z + Math.sin(a) * 0.5], [x + Math.cos(a) * 0.22, GROUND + 1.5, z + Math.sin(a) * 0.22]], 0.13, bark, 6, 5); }
  M.turn(x, GROUND + 0.4, z, [[0.52, 0], [0.4, 0.5], [0.33, 1.3], [0.35, 2.3], [0.42, 2.75]], bark, 12);
  const limb = (a: V3, d: V3, l: number, r: number, k: number) => { const b: V3 = [a[0] + d[0] * l, a[1] + d[1] * l, a[2] + d[2] * l]; M.tube([a, [(a[0] + b[0]) / 2 + (R() - 0.5) * l * 0.22, (a[1] + b[1]) / 2 + l * 0.05, (a[2] + b[2]) / 2 + (R() - 0.5) * l * 0.22], b], r, bark, k > 1 ? 7 : 5, 4); if (k < 2) tips.push(b); if (k === 0) return; for (let i = 0; i < (k === 2 ? 3 : 2); i++) { const w = R() * 6.28 + i * 2.3, e: V3 = [d[0] * 0.75 + Math.cos(w) * 0.6, d[1] * 0.55 + 0.22, d[2] * 0.75 + Math.sin(w) * 0.6], n = Math.hypot(...e); limb(b, [e[0] / n, e[1] / n, e[2] / n], l * (0.62 + R() * 0.12), r * 0.6, k - 1); } };
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + R() * 0.4; limb([x, GROUND + 2.9, z], [Math.cos(a) * 0.76, 0.62 + R() * 0.15, Math.sin(a) * 0.76], 1.65, 0.17, 2); }
  // leaves in clumps, darker underneath, warm where the lanterns reach
  leafy(S, tips.flatMap((t) => Array.from({ length: 15 }, () => { const a = R() * 6.28, b = Math.acos(2 * R() - 1), q = 0.25 + R() * 0.7, y = Math.cos(b) * q * 0.7; return { p: [t[0] + Math.sin(b) * Math.cos(a) * q, Math.max(GROUND + 3.3, t[1] + y), t[2] + Math.sin(b) * Math.sin(a) * q] as V3, s: 0.42 + R() * 0.3, k: 0.55 + (y + 0.5) * 0.5 + R() * 0.25, a: R() * 6.28, b: (R() - 0.5) * 1.9, gold: R() < 0.1 }; })));
  // the ring of stone round its roots, and a bench built onto that
  for (let i = 0; i < 16; i++) M.push(m4(x, GROUND, z, (i / 16) * Math.PI * 2)).box(0, 0, 1.2, 0.49, 0.42, 0.34, STO, { b: 0.03 }).box(0, 0.42, 1.38, 0.6, 0.05, 0.46, PLK, { b: 0.012 }).box(0, 0, 1.52, 0.09, 0.42, 0.08, WOOD).pop(); M.turn(x, GROUND, z, [[1.08, 0.36], [0.4, 0.44]], P('beam', 0x2e2820, { k: 0.4 }), 16); M.prop('fern_02', x + 0.6, GROUND + 0.36, z + 0.55, 1, 0.42).prop('fern_02', x - 0.62, GROUND + 0.36, z - 0.4, 3, 0.38);
  W.disc(x, z, 1.62, GROUND, GROUND + 0.47); W.disc(x, z, 0.52, GROUND, GROUND + 3.2); G.cover(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 3.3);
  // lanterns, one for anybody who's late
  [[1.5, 2.65, 0.7], [-1.35, 2.85, 0.95], [0.3, 2.5, -1.6], [-1.1, 3.0, -1.2], [1.9, 3.05, -0.8], [0.2, 2.75, 1.9]].forEach(([a, y, b], i) => { M.beam([x + a, GROUND + y + 0.33, z + b], [x + a * 0.92, GROUND + y + 1.35, z + b * 0.92], 0.01, 0.01, IRON); M.prop('Lantern_01', x + a, GROUND + y, z + b, i, 1.15); bulb(M, x + a, GROUND + y + 0.15, z + b, true, 0.05); });
  G.add(x + 1.4, 2.6, z + 1, KIND.gold, 1.5, 8).add(x - 1.3, 2.7, z - 0.4, KIND.gold, 1.5, 8).add(x + 0.6, 2.6, z - 1.5, KIND.gold, 1.1, 7);
  M.prop('wicker_basket_01', x - 1.42, GROUND + 0.47, z + 0.5, 0.5, 0.9).prop('food_apple_01', x - 1.4, GROUND + 0.55, z + 0.46).prop('food_apple_01', x - 1.5, GROUND + 0.55, z + 0.56); brolly(M, x + 1.9, GROUND + 0.42, z + 0.95, 0.55, 0x8a2f34, 0xd8ccb0, [1.9, 0.6, 0.2]);
}
/** where the Evening Tide is sold: eight sides, a green tin roof, and more posters than wall */
function kiosk(M: Mason, G: Glow, W: CityWorld) {
  const [x, z] = SCENES2.kiosk, wall = P('paint', 0x2f5648), trim = P('paint', 0xc9b98e), roof = P('metal', 0x4c6a5c, { m: 0.4 }), ry = 0.35; M.at(x, z); M.frame(x, 0, z, ry, () => {
    const r = 0.86, side = 2 * r * Math.tan(Math.PI / 8); M.turn(0, 0, 0, [[1.02, 0], [1.02, 0.16], [0.94, 0.2]], STO, 8, Math.PI / 8, Math.PI * 2 + Math.PI / 8);
    for (let i = 0; i < 8; i++) { M.push(m4(0, 0, 0, (i * Math.PI) / 4)); const open = i === 0; if (open) { M.box(0, 0.2, r - 0.04, side, 0.86, 0.07, wall, { b: 0.01 }).box(0, 1.06, r + 0.08, side + 0.1, 0.05, 0.36, PLK, { b: 0.01 }).box(0, 2.12, r - 0.04, side, 0.36, 0.07, wall); M.pane(-side / 2 + 0.05, 1.12, r - 0.14, side - 0.1, 1, { c: 0xffb860, power: 1.5, deep: 0.8 }); } else M.box(0, 0.2, r - 0.04, side, 2.28, 0.07, wall);
      M.push(m4(0, 0, 0, Math.PI / 8)).box(0, 0.2, r / Math.cos(Math.PI / 8) - 0.05, 0.08, 2.3, 0.08, trim, { b: 0.015 }).pop();
      if (!open) M.sign(0, 1.35, r + 0.004, side * 0.82, 1.2, (g, w, h) => poster(g, w, h, i), { px: 200 }); M.pop(); }
    M.turn(0, 2.46, 0, [[1.12, 0], [1.14, 0.08], [0.9, 0.2], [0.72, 0.5], [0.42, 0.78], [0.12, 0.92], [0.1, 1.05], [0.16, 1.12], [0.05, 1.22], [0.015, 1.5]], roof, 8, Math.PI / 8, Math.PI * 2 + Math.PI / 8);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) M.box(-0.24 + i * 0.16, 1.11 + k * 0.012, r + 0.1, 0.13, 0.012, 0.19, P('plain', [0xd8ccb0, 0xc8b890, 0xe0d8c0][k], { r: 0.9 }), { skip: 'b' }); M.sign(0, 2.3, r + 0.004, 0.68, 0.24, (g, w, h) => { g.fillStyle = '#e6d6a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c2a22'; g.font = `700 ${h * 0.5}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('The Evening Tide', w / 2, h * 0.52, w * 0.94); }, { px: 300, glow: 0.4 });
    M.prop('Lantern_01', 0.42, 2.06, r + 0.2, 0, 1.1); bulb(M, 0.42, 2.2, r + 0.2, true); });
  W.disc(x, z, 1.05, GROUND, GROUND + 3.4); const f: V3 = [x + Math.sin(ry) * 1.5, 1.8, z + Math.cos(ry) * 1.5]; G.add(...f, KIND.gold, 1.9, 7.5);
}
const NEWS = [['WATER', 'STILL', 'RISING'], ['HAVE YOU', 'SEEN', 'THIS STEP?'], ['MORTIMER', 'FOR', 'MAYOR'], ['BUREAU', 'REGRETS', 'EVERYTHING'], ['CHOIR', 'REHEARSAL', 'WET ROOM'], ['LOST:', 'ONE', 'AFTERNOON'], ['RAIN', 'BY POPULAR', 'DEMAND'], ['SOUP', 'ON', 'THURSDAY']];
function poster(g: CanvasRenderingContext2D, w: number, h: number, i: number) {
  const C = [['#c8b88c', '#5a2018'], ['#d8cba4', '#20302a'], ['#8f3a2c', '#f0dcae'], ['#b9c4b0', '#22302a'], ['#d6a84a', '#3a2010'], ['#ded4ba', '#2a2a30'], ['#3f6470', '#f0e2be'], ['#c9794a', '#2a1410']][i % 8], T = NEWS[i % 8]; g.fillStyle = C[0]; g.fillRect(0, 0, w, h); g.strokeStyle = C[1]; g.lineWidth = w * 0.02; g.strokeRect(w * 0.05, h * 0.035, w * 0.9, h * 0.93); g.fillStyle = C[1]; g.textAlign = 'center'; g.textBaseline = 'middle';
  T.forEach((t, k) => { g.font = `700 ${h * 0.13}px Georgia`; g.fillText(t, w / 2, h * (0.56 + k * 0.14), w * 0.82); }); g.beginPath(); if (i % 3 === 0) { for (let k = 0; k < 4; k++) { g.moveTo(w * 0.15, h * (0.17 + k * 0.08)); for (let q = 0; q <= 20; q++) g.lineTo(w * (0.15 + q * 0.035), h * (0.17 + k * 0.08 + Math.sin(q * 0.9) * 0.018)); } g.lineWidth = w * 0.025; g.stroke(); } else if (i % 3 === 1) { g.arc(w / 2, h * 0.28, w * 0.2, 0, 7); g.moveTo(w / 2, h * 0.28); g.lineTo(w * 0.62, h * 0.21); g.lineWidth = w * 0.03; g.stroke(); } else { g.ellipse(w / 2, h * 0.3, w * 0.26, h * 0.09, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * w * 0.3, h * 0.2, w * 0.09, 0, 7); g.fill(); } }
}
/** chestnuts, on a stove with a wheel at each corner; the shelter is an umbrella that has given up being carried */
function stove(M: Mason, G: Glow, W: CityWorld) {
  const [x, z] = SCENES2.stove; M.at(x, z); M.frame(x, 0, z, -0.7, () => { M.prop('barrel_stove', -0.35, 0, 0, 0, 1.12); M.box(0.55, 0.62, 0, 1.05, 0.06, 0.62, PLK, { b: 0.015 }); for (const a of [0.1, 1]) for (const s of [-0.24, 0.24]) M.beam([a, 0, s], [a, 0.62, s], 0.05, 0.05, WOOD); M.box(0.55, 0.2, 0, 0.95, 0.03, 0.54, PLK); M.prop('wicker_basket_02', 0.35, 0.68, 0, 0.2, 1).prop('brass_pot_01', 0.78, 0.68, 0.05).prop('wicker_basket_01', 0.55, 0.23, 0, 0.1, 1.1); const R = rng(3); for (let i = 0; i < 26; i++) M.ball(0.35 + (R() - 0.5) * 0.24, 0.86 + R() * 0.05, (R() - 0.5) * 0.16, [0.024, 0.02, 0.024], P('plain', 0x4a2412, { r: 0.35 }), 5); for (let i = 0; i < 5; i++) M.turn(0.62 + i * 0.09, 0.68, -0.2, [[0.012, 0], [0.04, 0.13], [0.036, 0.13]], P('plain', 0xd8ccb0, { r: 0.9 }), 7);
    M.beam([0.98, 0, -0.34], [0.98, 2.5, -0.34], 0.05, 0.05, WOOD); M.box(-0.35, 0.34, 0.345, 0.17, 0.07, 0.02, P('plain', 0xff5a14, { glow: 60 })); M.sign(0.55, 0.42, 0.33, 0.8, 0.26, (g, w, h) => { g.fillStyle = '#2a2018'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0e0b8'; g.font = `italic 700 ${h * 0.56}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Hot. Honest.', w / 2, h * 0.54, w * 0.92); }, { px: 240 }); M.prop('Lantern_01', 0.98, 1.72, -0.16, 0, 1.1); bulb(M, 0.98, 1.86, -0.16, true); });
  brolly(M, x + 0.55, GROUND + 2.35, z + 0.5, 1.45, 0xa8432e, 0xe0cfa4, [0.05, 0.3, -0.05]); W.turned(x + 0.1, z + 0.1, 1.9, 0.75, -0.7, GROUND, GROUND + 1.1); W.disc(x + 0.55, z + 0.5, 1.5, GROUND + 2.05, GROUND + 3.1); G.add(x - 0.2, 0.6, z + 0.5, 0xff7a2a, 0.9, 5).add(x + 0.6, 1.8, z + 0.6, KIND.gold, 1.5, 7).cover(x - 0.9, x + 2, z - 0.9, z + 1.9, 2.4);
  M.prop('wooden_crate_01', x + 1.75, GROUND, z - 0.4, 0.6, 0.9); W.turned(x + 1.75, z - 0.4, 0.74, 0.38, 0.6, GROUND, GROUND + 0.55);
}
/** somebody's boat, upside down on trestles, half red. It has been half red for a long time */
function mending(M: Mason, G: Glow, W: CityWorld) {
  const [x, z] = SCENES2.boat, ry = 0.5; M.at(x, z); M.frame(x, 0, z, ry, () => { M.push(new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, 1.42, 0)); boat(M, 3.7, 0x8f3f30, 0x6a5240); M.pop(); M.beam([-1.6, 1.42, 0], [1.7, 1.42, 0], 0.07, 0.09, WOOD); for (const a of [-1, 1.05]) { M.beam([a, 0.6, -0.72], [a, 0.6, 0.72], 0.11, 0.1, WOOD); for (const s of [-1, 1]) for (const e of [-0.14, 0.14]) M.beam([a, 0.6, s * 0.5], [a + e, 0, s * 0.66], 0.055, 0.055, WOOD); }
    M.prop('wooden_ladder', 0.2, 0, 1.15, 0.2, 0.85).prop('wooden_bucket_01', -0.9, 0, 1.05, 0.4, 0.8).prop('brass_pot_01', -0.4, 0, 1.3, 0, 0.9).prop('Lantern_01', 1.05, 0.65, 0.62, 0.5, 1.2); bulb(M, 1.05, 0.8, 0.62, true, 0.05); M.turn(-0.4, 0.22, 1.3, [[0.12, 0], [0.001, 0.01]], P('plain', 0x9a3626, { r: 0.2 }), 10); for (let i = 0; i < 5; i++) M.shape(new THREE.TorusGeometry(0.27 - (i % 2) * 0.03, 0.028, 5, 18).rotateX(Math.PI / 2), P('beam', 0xa08a62), m4(-1.75, 0.03 + i * 0.045, 0.75), 'tube'); M.prop('old_tyre', 1.95, 0.1, 0.2, 0, 1, 0xffffff, [Math.PI / 2, 0, 0]).prop('wine_barrel_01', 1.95, 0, -0.75, 0.4, 0.95); });
  W.turned(x, z, 3.6, 1.25, ry, GROUND, GROUND + 1.46); W.disc(x + 1.95 * Math.cos(ry) - 0.75 * Math.sin(ry), z - 1.95 * Math.sin(ry) - 0.75 * Math.cos(ry), 0.4, GROUND, GROUND + 0.86); G.add(x + 1.4, 1.3, z + 0.6, KIND.flame, 1.7, 7);
}
/** two bollards, a chalk line, and a fishing net hung behind so the ball doesn't drown */
function goal(M: Mason, G: Glow, W: CityWorld) {
  const ry = Math.atan2(GOAL.nx, GOAL.nz), h = GOAL.half; M.at(GOAL.x, GOAL.z); M.frame(GOAL.x, 0, GOAL.z, ry, () => { for (const s of [-1, 1]) { M.turn(s * h, 0, 0, [[0.2, 0], [0.2, 0.08], [0.14, 0.16], [0.12, 0.66], [0.17, 0.74], [0.17, 0.82], [0.1, 0.92], [0.02, 0.95]], IRON, 12); M.beam([s * (h + 0.05), 0, -1.1], [s * (h + 0.05), 2.1, -1.1], 0.09, 0.09, WOOD); M.beam([s * (h + 0.05), 2.05, -1.1], [s * (h + 0.05), 0.05, -1.75], 0.02, 0.02, KIT.STONE); }
    M.beam([-h - 0.1, 2.05, -1.1], [h + 0.1, 2.05, -1.1], 0.05, 0.05, WOOD); const y = (t: number, u: number) => 2.05 - t * 2 + (t < 0.02 ? 0 : Math.sin(u * 9) * 0.03), zz = (t: number, u: number) => -1.1 - Math.sin(t * Math.PI) * 0.16 * (1 + Math.sin(u * 5) * 0.4), cord = P('beam', 0x9a8c68, { r: 1 }); for (let i = 0; i <= 14; i++) { const u = i / 14, X = -h + u * h * 2; M.tube([0, 0.33, 0.66, 1].map((t) => [X, y(t, u), zz(t, u)] as V3), 0.009, cord, 3, 6); } for (let j = 1; j <= 8; j++) { const t = j / 8; M.tube([0, 0.25, 0.5, 0.75, 1].map((u) => [-h + u * h * 2, y(t, u) - 0.04 * Math.sin(u * 12), zz(t, u)] as V3), 0.009, cord, 3, 8); } for (let i = 0; i < 6; i++) M.ball(-h + 0.3 + i * 0.6, 2.0, -1.1, 0.075, P('paint', i % 2 ? 0xa8432e : 0xd8ccb0), 8);
    // chalk: the line, the spot, and the score so far
    const ch = P('plaster', 0xd8d4c8, { r: 1.2 }); for (let i = 0; i < 12; i++) M.box(-h + 0.32 + i * 0.26, 0.012, (i % 3) * 0.008, 0.24, 0.004, 0.055, ch, { skip: 'bnsew' }); M.shape(new THREE.TorusGeometry(1.7, 0.028, 3, 26, Math.PI).rotateX(Math.PI / 2), ch, new THREE.Matrix4().makeScale(1, 0.12, 1).setPosition(0, 0.012, 0.2)); M.turn(0, 0.012, 3.4, [[0.09, 0], [0.001, 0.003]], ch, 10); });
  const back = 1.15; W.turned(GOAL.x - GOAL.nx * back, GOAL.z - GOAL.nz * back, h * 2 + 0.3, 0.22, ry, GROUND, GROUND + 2.1); for (const s of [-1, 1]) W.disc(GOAL.x + s * h * Math.cos(ry), GOAL.z - s * h * Math.sin(ry), 0.2, GROUND, GROUND + 0.95); G.add(GOAL.x + GOAL.nx * 1.2, 2.6, GOAL.z + GOAL.nz * 1.2, KIND.gold, 0.9, 7);
}
/** the pump everybody says not to drink from, and the trough that goes with it */
function pump(M: Mason, G: Glow, W: CityWorld) {
  const [x, z] = SCENES2.pump; M.at(x, z); M.frame(x, 0, z, 1.25, () => { M.box(0, 0, -0.35, 0.72, 0.18, 0.72, STO, { b: 0.03 }).turn(0, 0.18, -0.35, [[0.2, 0], [0.2, 0.1], [0.12, 0.18], [0.11, 1.05], [0.15, 1.12], [0.15, 1.22], [0.1, 1.34], [0.03, 1.5]], P('metal', 0x35564c, { m: 0.4 }), 12).tube([[0, 1.05, -0.3], [0, 1.08, 0.02], [0, 0.92, 0.12]], 0.045, P('metal', 0x35564c, { m: 0.4 }), 8); M.tube([[0, 1.4, -0.42], [0, 1.5, -0.75], [0, 1.05, -0.98]], 0.022, IRON, 6); M.ball(0, 1.05, -0.98, 0.045, BRASS, 8);
    for (const [a, b, w, d] of [[0, 0.44, 1.5, 0.12], [0, -0.06, 1.5, 0.12], [-0.69, 0.19, 0.12, 0.4], [0.69, 0.19, 0.12, 0.4]]) M.box(a, 0, b, w, 0.46, d, STO, { b: 0.025 }); M.box(0, 0.32, 0.19, 1.28, 0.03, 0.4, P('plain', 0x0e1a22, { r: 0.06 })); M.prop('concrete_cat_statue', 1.05, 0, 0.1, 0.4, 1.25); });
  W.turned(x, z, 1.6, 1.3, 1.25, GROUND, GROUND + 0.48); G.add(x + 1, 2.2, z, KIND.flame, 0.7, 6);
}
/** a handcart with everything a person owns on it, parked. There's a ticket on it */
function cart(M: Mason, W: CityWorld) {
  const [x, z] = SCENES2.cart; M.at(x, z); M.frame(x, 0, z, 1.9, () => { M.push(new THREE.Matrix4().makeRotationZ(-0.05)); M.box(0, 0.6, 0, 1.7, 0.07, 0.95, PLK, { b: 0.01 }); for (const s of [-1, 1]) { M.box(0, 0.67, s * 0.46, 1.7, 0.18, 0.04, PLK).beam([0.8, 0.6, s * 0.4], [1.75, 0.78, s * 0.34], 0.055, 0.055, WOOD); M.shape(new THREE.TorusGeometry(0.42, 0.04, 6, 22), WOOD, m4(-0.15, 0.42, s * 0.58), 'tube'); for (let i = 0; i < 4; i++) { const a = i * 0.785; M.beam([-0.15 - Math.cos(a) * 0.4, 0.42 - Math.sin(a) * 0.4, s * 0.58], [-0.15 + Math.cos(a) * 0.4, 0.42 + Math.sin(a) * 0.4, s * 0.58], 0.03, 0.03, WOOD); } } M.beam([1, 0, 0], [0.75, 0.6, 0], 0.06, 0.06, WOOD);
    M.prop('GreenChair_01', -0.35, 0.67, 0, 0.7, 0.85).prop('wooden_crate_01', 0.42, 0.67, 0.12, 0.1, 0.9).prop('mantel_clock_01', 0.42, 0.99, 0.12, 0.3, 1.2).prop('ornate_mirror_01', -0.78, 0.67, 0.2, 1.4, 0.9).prop('Ukulele_01', 0.05, 0.67, -0.3, 0.4, 1).prop('potted_plant_04', 0.68, 1.02, 0.02, 0, 0.9); M.pop(); M.sign(0.4, 0.8, 0.49, 0.36, 0.2, (g, w, h) => { g.fillStyle = '#dfe8d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a4a3a'; g.font = `700 ${h * 0.27}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ARRIVING', w / 2, h * 0.3, w * 0.9); g.fillText('SINCE TUESDAY', w / 2, h * 0.68, w * 0.9); }, { px: 300 }); });
  W.turned(x, z, 1.9, 1.2, 1.9, GROUND, GROUND + 1.05);
}
/** a brass telescope on a post at the top of the Steps, for looking at the way you came */
function spyglass(M: Mason, W: CityWorld) { const [x, z] = SCENES2.glass; M.at(x, z); M.frame(x, 0, z, 0.35, () => { M.turn(0, 0, 0, [[0.26, 0], [0.26, 0.06], [0.08, 0.14], [0.06, 1.12], [0.12, 1.16]], IRON, 12); M.push(new THREE.Matrix4().makeTranslation(0, 1.32, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.12))); M.turn(0, -0.5, 0, [[0.05, 0], [0.055, 0.02], [0.05, 0.3], [0.07, 0.32], [0.07, 0.7], [0.1, 0.78], [0.1, 0.94], [0.085, 0.94]], BRASS, 14); M.pop(); }); W.disc(x, z, 0.26, GROUND, GROUND + 1.4); }

export function square(M: Mason, G: Glow, W: CityWorld, S: THREE.Object3D) {
  M.bend = null; oldTree(M, G, W, S); kiosk(M, G, W); stove(M, G, W); mending(M, G, W); goal(M, G, W); pump(M, G, W); cart(M, W); spyglass(M, W);
  // wires of lamps overhead: the tree is what they're all tied to
  const T: V3 = [SCENES2.tree[0], 5.2, SCENES2.tree[1]]; strings(M, G, T, [22.9, 4.3, 11.9], 0); strings(M, G, T, [17.1, 5.2, 0.6], 0); strings(M, G, T, [14.7, 4.7, 24.9], 0, 0.7);
  M.at(14.7, 24.9); M.beam([14.7, GROUND, 24.9], [14.7, GROUND + 4.8, 24.9], 0.12, 0.12, WOOD); W.disc(14.7, 24.9, 0.12, GROUND, GROUND + 4.8); strings(M, G, [14.7, 4.7, 24.9], [21.6, 3.9, 23.4], 3, 0.6);
  strings(M, G, [-15, 5.6, -1.2], [-5.3, 6.6, -1.4], 2, 1.1); strings(M, G, [-15, 5.8, 5.4], [-5.1, 6.6, 1.9], 2, 1.1);
  // sitting down, and things in pots
  M.at(5, 24); bench(M, W, 5.4, 22.6, -2.2); bench(M, W, -10.6, 12.6, 1.35, 1.5); bench(M, W, 7.6, -11.6, 0); bench(M, W, -5.6, -11.9, 0); bench(M, W, 12.4, 9, 0.3); bench(M, W, -8.2, 27.6, 2.6);
  for (const [x, z, s, n] of [[14.9, 2.6, 1, ''], [15.1, 4, 0.8, ''], [-13.9, 1.1, 0.9, ''], [-13.8, -5.6, 1, ''], [4.6, 23.7, 0.7, ''], [6.4, -12.1, 0.9, ''], [-4.3, -12.2, 0.8, ''], [22, 14.4, 0.9, '']] as [number, number, number, string][]) pot(M, W, x, z, s, n || undefined);
  for (const [x, z, ry] of [[15.4, 6.6, 1.57], [-13.9, 8, 1.57], [10.5, -12.2, 0], [1.5, -12.3, 0]]) { M.at(x, z); M.prop('planter_box_01', x, GROUND, z, ry, 1.2).prop('fern_02', x, GROUND + 0.42, z, ry, 0.4); W.turned(x, z, 1.1, 0.5, ry, GROUND, GROUND + 0.55); }
  for (const [n, x, z, ry, s, r] of [['wine_barrel_01', 21.6, 13.2, 0.3, 1, 0.42], ['wooden_crate_01', 20.7, 13.1, 0.8, 1, 0.4], ['ocean_buoy', 10.6, 29, 0.6, 0.62, 0.36], ['wine_barrel_01', -13.8, -2.2, 0, 0.95, 0.4], ['wooden_bucket_02', 16.2, 23.4, 0.6, 1, 0.32], ['wooden_crate_01', 16.9, 27.6, 1.2, 1, 0.42], ['wooden_crate_01', 17.3, 28.3, 0.5, 1, 0.42], ['standing_chalkboard_01', 8.4, 16.6, 0.4, 0.75, 0.32]] as [string, number, number, number, number, number][]) { M.at(x, z); M.prop(n, x, GROUND, z, ry, s); W.disc(x, z, r, GROUND, GROUND + (n === 'ocean_buoy' ? 1.6 : 0.6)); }
  // lobster pots along the sea edge, and rope
  M.at(-9, 29); for (const [x, z, ry, y] of [[-11.2, 26.9, 0.2, 0], [-11, 27.7, -0.1, 0], [-11.1, 27.3, 0.1, 0.42]]) M.frame(x, y, z, ry, () => { M.box(0, 0, 0, 0.74, 0.03, 0.46, PLK); for (const a of [-0.35, 0, 0.35]) M.shape(new THREE.TorusGeometry(0.21, 0.016, 4, 10, Math.PI), WOOD, m4(a, 0.03, 0, Math.PI / 2).multiply(new THREE.Matrix4().makeScale(1, 1.7, 1)), 'tube'); for (let i = 0; i < 5; i++) { const t = (i / 4) * Math.PI; M.beam([-0.36, 0.03 + Math.sin(t) * 0.36, Math.cos(t) * 0.21], [0.36, 0.03 + Math.sin(t) * 0.36, Math.cos(t) * 0.21], 0.012, 0.02, WOOD); } }); W.box(-11.1, 27.3, 0.9, 1.3, GROUND, GROUND + 0.8);
  // hopscotch, by somebody who could only count to eight
  M.at(8, 12); const ch = P('plaster', 0xcfcabb, { r: 1.2 }); M.frame(7.4, 0, 11, 0.25, () => { let z = 0; for (const n of [1, 1, 2, 1, 2, 1]) { for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : i ? 0.24 : -0.24; for (const [dx, dz, w, d] of [[0, 0.22, 0.46, 0.03], [0, -0.22, 0.46, 0.03], [0.22, 0, 0.03, 0.46], [-0.22, 0, 0.03, 0.46]]) M.box(a + dx, 0.012, z + dz, w, 0.004, d, ch, { skip: 'bnsew' }); } z -= 0.46; } });
}
/** people who are standing about in the square, in ones and twos: x, z, facing, seed */
export const STANDING: [number, number, number, number][] = [[8.5, 19.9, -2.6, 91], [9.1, 20.7, -2.7, 92], [9.4, 14.6, 1.1, 94], [10.1, 15.6, 2.8, 95], [14.2, 12.2, -1.3, 96], [10.1, 4.2, -2.7, 97], [15.6, 16.6, 1.6, 98], [16.4, 20.6, 0.9, 99], [11.6, 23.4, 0.6, 100], [-7.2, 29.4, 0.6, 104], [-10.2, 4.4, -0.9, 105]];

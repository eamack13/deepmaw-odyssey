// The street of the Rush: an arch, a mayor on a barrel, four striped booths with their game turning on the roof,
// the wheel that chooses for you, and a stall of hats. You walk along it; the camera walks with you.
import * as THREE from 'three';
import { A } from './own/nexus-assets3d';
import { woodMat } from './own/skyward-rock';
import { buildNest, nestModel } from './own/skyward-nestModels';
import { awning, Bulbs, type BulbAt, bunting, BUNT, Crowd, dye, type Fair, fairLetters, fuse, lathe, M4, mat, mesh, paint, sag, signBoard, fairArch } from './fair';
import { Brolly, Figure, marker, TinTank } from './figures';
import { HATS } from '../../systems/rush/score';

export interface Spot { id: string; x: number; z: number; r: number; label: string; hint: string; top: number }
export const SPOTS: Spot[] = [
  { id: 'exit', x: -16.2, z: -1.2, r: 1.9, label: 'The arch', hint: 'back to the city', top: 4.9 },
  { id: 'mortimer', x: -12.2, z: -2.2, r: 1.7, label: 'Mortimer', hint: 'candidate for mayor', top: 2.9 },
  { id: 'tinmaus', x: -8, z: -2.1, r: 1.9, label: 'Tin Maus', hint: 'SHOVE', top: 5.4 },
  { id: 'duel', x: -3.7, z: -2.1, r: 1.9, label: 'Bridge Duel', hint: 'WAIT', top: 5.4 },
  { id: 'mix', x: 0.7, z: -1.9, r: 1.9, label: 'Quick mix', hint: 'let the wheel choose', top: 5.1 },
  { id: 'puffer', x: 5.1, z: -2.1, r: 1.9, label: 'Hot Pufferfish', hint: 'PASS', top: 5.4 },
  { id: 'sitting', x: 9.4, z: -2.1, r: 1.9, label: 'The Sitting', hint: 'PAINT', top: 5.4 },
  { id: 'hats', x: 14, z: -1.9, r: 2, label: 'Hats and bunting', hint: 'for tickets', top: 4.6 },
];
const BOOTH: Record<string, [string, string]> = { tinmaus: ['#b8483c', '#e0a040'], duel: ['#3f6a9a', '#c86a5a'], puffer: ['#3f8a7c', '#e8b04a'], sitting: ['#8a4a78', '#5a7ab8'] };
/** who's hanging about, and where */
export const FOLK: { id: string; x: number; z: number; face: number }[] = [
  { id: 'mortimer', x: -12.2, z: -3.7, face: 0.1 }, { id: 'brine', x: -13.35, z: -2.75, face: 0.35 }, { id: 'gallow', x: -6.05, z: -1.5, face: 0.5 }, { id: 'cassius', x: -1.75, z: -1.7, face: -0.15 }, { id: 'pip', x: 2.75, z: -2.3, face: 0.35 }, { id: 'bramble', x: 3.45, z: -1.75, face: -0.55 }, { id: 'painter', x: 11.4, z: -2.0, face: -0.4 },
];

export class Street {
  readonly group = new THREE.Group(); readonly you: Figure; readonly folk = new Map<string, Figure>(); x = -14; z = 0.9; yaw = 1.2; private toys: ((t: number, dt: number) => void)[] = []; private crowd: Crowd; private bulbs: Bulbs; private pointer: THREE.Object3D; private spin = 0; private shelf = new THREE.Group(); private hatKey = ''; private flag: THREE.Sprite;
  constructor(private F: Fair, deco: Record<string, boolean>) {
    const G = this.group, B: BulbAt[] = [];
    { const g = new THREE.PlaneGeometry(64, 24, 1, 1).rotateX(-Math.PI / 2), uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 18, uv.getY(i) * 6.8); const m = A.plazaCobble(); m.color.set('#b8a8a8'); const o = mesh(g, m, 0, 0, 2); o.castShadow = false; G.add(o); }
    G.add(fuse([dye(new THREE.BoxGeometry(64, 9, 1.2), '#4a3a44', M4(0, -4.55, -10.4)), dye(new THREE.BoxGeometry(64, 0.5, 0.5), '#6a565e', M4(0, 0.25, -9.9)), ...Array.from({ length: 13 }, (_, i) => dye(new THREE.BoxGeometry(0.62, 1.1, 0.62), '#5a4850', M4(-30 + i * 5, 0.55, -9.9)))]));
    for (const s of SPOTS) if (BOOTH[s.id]) this.booth(s, BOOTH[s.id], B);
    this.arch(B); this.pointer = this.mixWheel(B); this.hatStall(B); this.barrel(B);
    // lamps on poles, strings between them, bunting under the strings
    const poles = [-18.6, -14.2, -10.1, -5.85, -1.5, 2.95, 7.25, 11.7, 16.6], tops = poles.map((x, i) => new THREE.Vector3(x, 5.6 + (i % 2) * 0.35, -4.4)), gs: THREE.BufferGeometry[] = [], strings: THREE.Vector3[][] = [];
    for (const [i, t] of tops.entries()) { gs.push(dye(new THREE.CylinderGeometry(0.06, 0.09, t.y, 8), i % 2 ? '#a04038' : '#e8d8b0', M4(t.x, t.y / 2, t.z)), dye(new THREE.SphereGeometry(0.14, 10, 8), '#c89a48', M4(t.x, t.y + 0.06, t.z)), dye(new THREE.CylinderGeometry(0.2, 0.28, 0.24, 8), '#4a3a40', M4(t.x, 0.12, t.z))); if (i) strings.push(sag(tops[i - 1], t, 0.75, 10)); }
    const front = [-20, -9, 2, 13, 24].map((x, i) => new THREE.Vector3(x, 7.6 + (i % 2) * 0.7, 3.2)); for (let i = 1; i < front.length; i++) strings.push(sag(front[i - 1], front[i], 1.0, 16)); for (let i = 0; i < 4; i++) strings.push(sag(front[i], tops[2 * i + 1], 0.9, 12));
    G.add(fuse(gs)); strings.forEach((L, i) => L.forEach((p, j) => { if (j % (i > 7 ? 2 : 1) === 0 && j) B.push({ p: p.clone().setY(p.y - 0.09), c: ['#ffc070', '#ffb060', '#ffd8a0'][j % 3], s: 0.62 }); }));
    const flags = strings.slice(8, 16).map((L) => L.map((p) => p.clone().setY(p.y - 0.02))); if (deco.bunting) flags.push(...strings.slice(0, 8)); G.add(bunting(flags, 0.42, F.uT));
    if (deco.lanterns) { const L: THREE.BufferGeometry[] = []; for (let i = 0; i < 9; i++) { const x = -15 + i * 3.9, y = 4.5 + (i % 2) * 0.5; L.push(dye(new THREE.SphereGeometry(0.3, 14, 10), '#ff8a3a', M4(x, y, -3.6, 0, 0, 0, [1, 1.15, 1])), dye(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10), '#5a2a20', M4(x, y + 0.34, -3.6)), dye(new THREE.CylinderGeometry(0.008, 0.008, 1, 4), '#1a1218', M4(x, y + 0.85, -3.6))); B.push({ p: new THREE.Vector3(x, y, -3.6), c: '#ff8030', s: 2.1 }); } const o = fuse(L, { emissive: 0xff7a30, emissiveIntensity: 0.35 }); G.add(o); }
    if (deco.flowers) { const L: THREE.BufferGeometry[] = []; for (const x of [-10.1, -5.85, 7.25, 11.8, -14.4]) { L.push(dye(new THREE.CylinderGeometry(0.36, 0.28, 0.42, 14), '#8a5a38', M4(x, 0.21, -1.2))); for (let k = 0; k < 13; k++) { const a = k * 2.4, r = 0.08 + (k % 4) * 0.08, h = 0.6 + (k % 3) * 0.1; L.push(dye(new THREE.SphereGeometry(0.1, 7, 5), '#4a7a48', M4(x + Math.cos(a) * r, 0.45, -1.2 + Math.sin(a) * r)), dye(new THREE.SphereGeometry(0.085, 8, 6), BUNT[k % 5], M4(x + Math.cos(a) * r * 1.2, h, -1.2 + Math.sin(a) * r * 1.2, 0, 0, 0, [1, 0.7, 1]))); } } G.add(fuse(L)); }
    if (deco.posters) for (const [i, x] of [-10.1, -1.5, 7.25, 16.6].entries()) { const t = paint(256, 340, (g) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#b83a3a'; g.fillRect(0, 0, 256, 66); fairLetters(g, 'VOTE', 128, 36, 50, '#fff4dc', '#5a1414'); g.fillStyle = '#d8552e'; g.beginPath(); g.ellipse(128, 190, 74, 48, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 88, 158, 26, 32, s * 0.4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128 + s * 26, 132, 16, 0, 7); g.fill(); g.fillStyle = '#1a1018'; g.beginPath(); g.arc(128 + s * 24, 134, 8, 0, 7); g.fill(); g.fillStyle = '#d8552e'; } fairLetters(g, 'MORTIMER', 128, 280, 38, '#33506a', '#d8c8a0'); g.font = '600 17px "Fraunces", serif'; g.fillStyle = '#4a3a34'; g.fillText('SIDEWAYS, WITH HONOUR', 128, 318); }); const m = mesh(new THREE.PlaneGeometry(0.8, 1.06), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), x, 1.75, -4.28, 0, 0, i % 2 ? 0.05 : -0.04); G.add(m); }
    if (deco.statue) { const { obj } = buildNest(nestModel('puffer')); obj.scale.setScalar(0.03); const br = new THREE.MeshStandardMaterial({ color: 0xc89a48, metalness: 0.85, roughness: 0.3 }); obj.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = br; }); obj.position.set(16.9, 1.35, 0.1); obj.rotation.y = -0.5; G.add(obj, lathe([[0, 0], [0.7, 0], [0.7, 0.16], [0.5, 0.24], [0.46, 1.1], [0.62, 1.2], [0.62, 1.34], [0, 1.34]], mat('#5a4850'), 24)); G.children[G.children.length - 1].position.set(16.9, 0, 0.1); }
    this.bulbs = new Bulbs(B); G.add(this.bulbs.points);
    const at: THREE.Vector3[] = []; for (let i = 0; i < 44; i++) { const x = -19 + (i / 44) * 38 + Math.sin(i * 7.7) * 0.5; if (SPOTS.some((s) => Math.abs(s.x - x) < 1.5 && s.id !== 'mortimer')) continue; at.push(new THREE.Vector3(x, 0, -7.4 - (i % 3) * 0.8)); } this.crowd = new Crowd(at, new THREE.Vector3(0, 0, 10)); G.add(this.crowd.mesh);
    this.you = new Figure('you', 1.05); G.add(this.you.group); this.flag = marker('you', 0.44); G.add(this.flag);
    for (const f of FOLK) { const o = new Figure(f.id); o.group.position.set(f.x, f.id === 'mortimer' ? 1.0 : f.id === 'gallow' ? 0.46 : 0, f.z); o.group.rotation.y = f.face; G.add(o.group); this.folk.set(f.id, o); }
    { const c = FOLK.find((f) => f.id === 'gallow')!, L: THREE.BufferGeometry[] = [dye(new THREE.BoxGeometry(0.98, 0.4, 0.72), '#5a3a26', M4(0, 0.22, 0))]; // the crate he stands on
      for (const y of [0.09, 0.23, 0.37]) for (const z of [-0.38, 0.38]) L.push(dye(new THREE.BoxGeometry(1.06, 0.115, 0.05), y > 0.2 && y < 0.3 ? '#8a6040' : '#7a5236', M4(0, y, z)));
      for (let i = 0; i < 5; i++) L.push(dye(new THREE.BoxGeometry(0.2, 0.045, 0.82), i % 2 ? '#8a6242' : '#7c5638', M4(-0.43 + i * 0.215, 0.44, 0)));
      for (const x of [-0.5, 0.5]) for (const z of [-0.41, 0.41]) L.push(dye(new THREE.BoxGeometry(0.09, 0.44, 0.04), '#4a3020', M4(x, 0.22, z)));
      const o = fuse(L); o.position.set(c.x, 0, c.z); o.rotation.y = c.face; G.add(o); }
    G.add(this.shelf);
  }
  private booth(s: Spot, [c1, c2]: [string, string], B: BulbAt[]) {
    const g = new THREE.Group(); g.position.set(s.x, 0, -4.7); const W = 3.5, D = 2.3, wood = '#7a5238', dark = '#4a3028', gs: THREE.BufferGeometry[] = [];
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) gs.push(dye(new THREE.CylinderGeometry(0.075, 0.09, 2.75, 10), '#e8d8b0', M4(x, 1.37, z)), ...[0.4, 1.0, 1.6, 2.2].map((y) => dye(new THREE.TorusGeometry(0.085, 0.03, 5, 12), c1, M4(x, y, z, Math.PI / 2 + 0.35))));
    for (let i = 0; i < 10; i++) gs.push(dye(new THREE.BoxGeometry(W / 10 - 0.02, 0.92, 0.07), i % 2 ? '#e6d8b8' : c1, M4(-W / 2 + (i + 0.5) * (W / 10), 0.52, D / 2 - 0.05))); gs.push(dye(new THREE.BoxGeometry(W + 0.25, 0.1, 0.62), wood, M4(0, 1.02, D / 2 - 0.12)), dye(new THREE.BoxGeometry(W + 0.1, 0.12, 0.2), dark, M4(0, 0.06, D / 2)), dye(new THREE.BoxGeometry(W + 0.3, 0.16, D + 0.3), dark, M4(0, 2.74, 0)), dye(new THREE.BoxGeometry(0.06, 2.6, D), dark, M4(-W / 2, 1.3, 0)), dye(new THREE.BoxGeometry(0.06, 2.6, D), dark, M4(W / 2, 1.3, 0)));
    g.add(fuse(gs)); const roof = awning(W + 0.9, D + 0.9, 1.05, c1, '#f0e2c4', 9); roof.position.y = 2.86; g.add(roof);
    const back = mesh(new THREE.PlaneGeometry(W, 2.1), new THREE.MeshStandardMaterial({ map: scene2d(s.id, c1, c2), emissive: 0xffffff, emissiveMap: scene2d(s.id, c1, c2), emissiveIntensity: 0.42, roughness: 0.9 }), 0, 1.72, -D / 2 + 0.05); back.castShadow = false; g.add(back);
    const sg = signBoard(3.1, 0.62, s.label.toUpperCase(), '', c1); sg.position.set(0, 3.02, D / 2 + 0.52); sg.rotation.x = -0.12; g.add(sg); for (let i = 0; i < 11; i++) for (const y of [2.68, 3.38]) B.push({ p: new THREE.Vector3(s.x - 1.5 + i * 0.3, y, -4.7 + D / 2 + 0.6), c: i % 2 ? '#ffd890' : '#ffae50', s: 0.36, ph: (i % 4) / 4 }); for (const x of [-1.1, 0, 1.1]) B.push({ p: new THREE.Vector3(s.x + x, 2.5, -4.5), s: 1.1 });
    // the toy on the roof: the game itself, small, going round
    const toy = new THREE.Group(); toy.position.set(0, 4.05, 0); g.add(toy, mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.14, 24), mat('#c89a48', { metalness: 0.4, roughness: 0.4 }), 0, 3.96, 0));
    if (s.id === 'tinmaus') { const a = new TinTank('you'), b = new TinTank('gallow'); for (const k of [a, b]) { k.group.scale.setScalar(0.34); toy.add(k.group); } a.group.rotation.y = Math.PI / 2; b.group.rotation.y = -Math.PI / 2; this.toys.push((t, dt) => { const q = Math.max(0, Math.sin(t * 2.4)); a.group.position.x = -0.62 + q * 0.18; b.group.position.x = 0.62 - q * 0.18; toy.rotation.y = t * 0.5; a.update(dt, 4, 0); b.update(dt, 4, 0); }); }
    else if (s.id === 'duel') { const a = new Brolly('#ffd24a'), b = new Brolly('#7a94e8'); toy.add(a.group, b.group); a.group.position.set(-0.1, 1.05, 0.05); b.group.position.set(0.1, 1.05, -0.05); this.toys.push((t, dt) => { a.group.rotation.z = -0.6 - Math.max(0, Math.sin(t * 3)) * 0.3; b.group.rotation.z = 0.6 + Math.max(0, Math.sin(t * 3 + 0.4)) * 0.3; b.open = Math.sin(t * 0.9) > 0.55; toy.rotation.y = Math.sin(t * 0.4) * 0.4; a.update(dt); b.update(dt); }); }
    else if (s.id === 'puffer') { const p = buildNest(nestModel('puffer')).obj; toy.add(p); this.toys.push((t) => { const q = (t * 0.16) % 1; p.scale.setScalar(0.017 + q * 0.021 + Math.sin(t * (8 + q * 30)) * 0.0004 * q); p.position.y = 0.02 + Math.abs(Math.sin(t * 1.6)) * 0.12; p.rotation.y = t * 0.8; }); }
    else { const w = woodMat(0xb88858); for (const [x, z, rz, rx] of [[-0.32, 0.1, -0.14, -0.1], [0.32, 0.1, 0.14, -0.1], [0, -0.28, 0, 0.28]]) toy.add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.5, 7), w, x, 0.72, z, rx, 0, rz)); const cv = mesh(new THREE.BoxGeometry(0.86, 0.86, 0.05), mat('#f0e4c8'), 0, 0.9, 0.18, -0.12); const pic = mesh(new THREE.PlaneGeometry(0.78, 0.78), new THREE.MeshStandardMaterial({ map: scene2d('art', c1, c2), roughness: 0.8 }), 0, 0.905, 0.209, -0.12); toy.add(cv, pic); this.toys.push((t) => { toy.rotation.y = Math.sin(t * 0.5) * 0.6; }); }
    this.group.add(g);
  }
  private arch(B: BulbAt[]) { const x0 = -16.2, z = -3.1; this.group.add(fairArch(B, x0, z)); const s = signBoard(3.7, 0.95, 'THE RUSH', 'no refunds, no reasons', '#7a2c34'); s.position.set(x0, 4.2, z + 0.25); this.group.add(s); }
  private mixWheel(B: BulbAt[]) {
    const s = SPOTS.find((q) => q.id === 'mix')!, g = new THREE.Group(); g.position.set(s.x, 0, -4.3); const t = paint(512, 512, (c) => { const cols = [...Object.values(BOOTH).map((q) => q[0])]; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(256, 256); c.arc(256, 256, 250, (i / 8) * 6.2832, ((i + 1) / 8) * 6.2832); c.fillStyle = cols[i % 4]; c.fill(); c.lineWidth = 6; c.strokeStyle = '#f0dca8'; c.stroke(); c.save(); c.translate(256, 256); c.rotate(((i + 0.5) / 8) * 6.2832 + Math.PI / 2); fairLetters(c, ['SHOVE', 'WAIT', 'PASS', 'PAINT'][i % 4], 0, -178, 42, '#fff0cc', '#2a1018'); c.restore(); } c.beginPath(); c.arc(256, 256, 46, 0, 7); c.fillStyle = '#e8b04a'; c.fill(); });
    const disc = mesh(new THREE.CircleGeometry(1.42, 48), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.18 }), 0, 2.35, 0.12); const spin = new THREE.Group(); spin.position.set(0, 2.35, 0.12); disc.position.set(0, 0, 0); spin.add(disc); const pegs: THREE.BufferGeometry[] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; pegs.push(dye(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6), '#f0d890', M4(Math.cos(a) * 1.36, Math.sin(a) * 1.36, 0.06, Math.PI / 2))); } spin.add(fuse(pegs)); g.add(spin);
    g.add(fuse([dye(new THREE.TorusGeometry(1.5, 0.11, 8, 48), '#c89a48', M4(0, 2.35, 0.08)), dye(new THREE.CylinderGeometry(0.1, 0.16, 2.9, 10), '#7a5238', M4(-0.85, 1.2, -0.15, 0, 0, -0.24)), dye(new THREE.CylinderGeometry(0.1, 0.16, 2.9, 10), '#7a5238', M4(0.85, 1.2, -0.15, 0, 0, 0.24)), dye(new THREE.BoxGeometry(2.7, 0.2, 1.1), '#5a3a30', M4(0, 0.1, 0)), dye(new THREE.ConeGeometry(0.16, 0.42, 4), '#fff0cc', M4(0, 3.82, 0.24, Math.PI))])); const sg = signBoard(2.7, 0.52, 'QUICK MIX', '', '#4a3a6a'); sg.position.set(0, 4.36, 0.05); g.add(sg); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; B.push({ p: new THREE.Vector3(s.x + Math.cos(a) * 1.52, 2.35 + Math.sin(a) * 1.52, -4.05), s: 0.42, ph: (i % 4) / 4 }); } this.group.add(g); return spin;
  }
  private hatStall(B: BulbAt[]) {
    const g = new THREE.Group(); g.position.set(14, 0, -4.6); const gs: THREE.BufferGeometry[] = [], W = 4.2; for (const x of [-W / 2, W / 2]) gs.push(dye(new THREE.CylinderGeometry(0.07, 0.09, 2.9, 10), '#e8d8b0', M4(x, 1.45, 0.9)), dye(new THREE.CylinderGeometry(0.07, 0.09, 2.9, 10), '#e8d8b0', M4(x, 1.45, -0.8))); gs.push(dye(new THREE.BoxGeometry(W + 0.1, 2.7, 0.08), '#4a3a50', M4(0, 1.35, -0.8)), dye(new THREE.BoxGeometry(W, 0.08, 0.42), '#7a5238', M4(0, 1.15, -0.5)), dye(new THREE.BoxGeometry(W, 0.08, 0.42), '#7a5238', M4(0, 1.95, -0.6)), dye(new THREE.BoxGeometry(W + 0.2, 0.5, 0.7), '#6a4a5a', M4(0, 0.25, 0.4)), dye(new THREE.BoxGeometry(W + 0.3, 0.08, 0.86), '#8a6040', M4(0, 0.54, 0.4)));
    g.add(fuse(gs)); const r = awning(W + 0.8, 2.6, 0.9, '#8a5a9a', '#f0e2c4', 11); r.position.y = 2.95; g.add(r); const s = signBoard(2.6, 0.5, 'HATS', '', '#5a3a6a'); s.position.set(0, 3.05, 1.42); g.add(s); this.shelf.position.set(14, 0, -4.6); for (const x of [-1.2, 0, 1.2]) B.push({ p: new THREE.Vector3(14 + x, 2.62, -4.2), s: 1 }); this.group.add(g);
    HATS.forEach((h, i) => { const o = buildNest(nestModel('r_hat_' + h.id)).obj; o.scale.setScalar(0.021); const top = i >= 6; o.position.set(-1.72 + (top ? i - 6 : i) * (top ? 0.86 : 0.69), top ? 1.99 : 1.19, top ? -0.55 : -0.45); o.name = h.id; this.shelf.add(o); });
  }
  private barrel(B: BulbAt[]) { const o = lathe([[0, 0], [0.42, 0], [0.54, 0.5], [0.42, 1.0], [0, 1.0]], woodMat(0xb07a48), 20); o.position.set(-12.2, 0, -3.7); const h = fuse([0.16, 0.84].map((y) => dye(new THREE.TorusGeometry(0.47, 0.035, 6, 24), '#3a3438', M4(-12.2, y, -3.7, Math.PI / 2)))); const s = signBoard(1.7, 0.5, 'VOTE CRAB', '', '#a8402c'); s.position.set(-10.85, 0.95, -3.75); s.rotation.set(-0.1, -0.3, -0.04); this.group.add(o, h, s, mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 6), mat('#5a3a30'), -10.85, 0.45, -3.85)); B.push({ p: new THREE.Vector3(-11.3, 2.9, -4.2), s: 0.9 }); }
  /** hats you own leave the shelf */
  stock(own: Record<string, boolean>, worn: string) { const k = JSON.stringify(own) + worn; if (k === this.hatKey) return; this.hatKey = k; this.shelf.children.forEach((c) => { c.visible = !own[c.name]; }); this.you.wear(worn); }
  cheer(k = 1) { this.crowd.cheer(k); }
  whirl() { this.spin = 14; }
  update(t: number, dt: number, o: { speaker: string | null; talking: boolean }) {
    for (const f of this.toys) f(t, dt); this.bulbs.update(t, this.F.h); this.crowd.update(t, dt); this.spin = Math.max(0, this.spin - dt * 7); this.pointer.rotation.z -= dt * (0.12 + this.spin);
    const Y = this.you; Y.group.position.set(this.x, 0, this.z); Y.group.rotation.y = this.yaw; Y.update(dt); Y.talk = o.speaker === 'you' && o.talking ? 1 : 0; this.flag.position.set(this.x, Y.top + 0.42 + Math.sin(t * 2.4) * 0.05, this.z); this.flag.visible = !o.speaker;
    for (const f of FOLK) { const a = this.folk.get(f.id)!, near = Math.hypot(this.x - f.x, this.z - f.z) < 3.4, want = near || o.speaker === f.id ? Math.atan2(this.x - f.x, this.z - f.z) : f.face; let d = want - a.group.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); a.group.rotation.y += d * Math.min(1, dt * 4); a.talk = o.speaker === f.id && o.talking ? 1 : 0; if (f.id === 'mortimer') a.pose = Math.sin(t * 0.5) > 0.4 ? 'cheer' : 'stand'; a.update(dt); }
  }
}
/** the painted cloth at the back of each booth */
const cloth: Record<string, THREE.Texture> = {};
function scene2d(id: string, c1: string, c2: string): THREE.Texture {
  return (cloth[id] ??= paint(id === 'art' ? 256 : 512, id === 'art' ? 256 : 308, (g) => {
    const W = id === 'art' ? 256 : 512, H = id === 'art' ? 256 : 308, q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2a2444'); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H); for (let i = 0; i < 24; i++) { g.rotate((Math.PI * 2) / 24); g.fillStyle = i % 2 ? 'rgba(255,220,150,0.13)' : 'rgba(0,0,0,0.06)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-80, -900); g.lineTo(80, -900); g.fill(); } g.restore();
    if (id === 'art') { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, W, H); g.fillStyle = '#5a7ab8'; g.beginPath(); g.ellipse(120, 150, 86, 70, 0.2, 0, 7); g.fill(); g.fillStyle = '#c8584a'; g.beginPath(); g.ellipse(160, 90, 44, 38, 0, 0, 7); g.fill(); g.strokeStyle = '#e8b04a'; g.lineWidth = 14; g.beginPath(); g.moveTo(30, 200); g.quadraticCurveTo(120, 130, 220, 210); g.stroke(); return; }
    const st = (x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - 1.57, k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }; g.fillStyle = 'rgba(255,230,170,0.8)'; for (let i = 0; i < 14; i++) st(20 + ((i * 131) % 480), 18 + ((i * 67) % 120), 5 + (i % 3) * 3);
    g.fillStyle = c2; g.beginPath(); g.ellipse(256, 316, 220, 74, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(256, 322, 210, 62, 0, 0, 7); g.fill();
    fairLetters(g, { tinmaus: 'SHOVE', duel: 'WAIT', puffer: 'PASS', sitting: 'PAINT' }[id] ?? '', 256, 126, 104, '#fff0cc', '#2a1018');
  }));
}

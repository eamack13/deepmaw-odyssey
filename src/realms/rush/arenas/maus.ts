// Tin Maus: somebody's kitchen table, carried out to the fair. The three you're playing sit round it, very large;
// the fourth chair is yours, and the camera is sitting in it.
import * as THREE from 'three';
import type { Ev } from '../../../systems/rush/game';
import { type MausState, TM } from '../../../systems/rush/tinmaus';
import { woodMat } from '../../skyward/rock';
import { awning, Bulbs, type BulbAt, bunting, dye, type Fair, fuse, lathe, M4, mat, mesh, paint, sag } from '../fair';
import { Figure, marker, TinTank, youRing } from '../figures';
import { type Arena, light, mix, mixA, shot } from './arena';

interface Pawn { tank: TinTank; flag: THREE.Sprite; px: number; pz: number; pyaw: number; fall: { v: THREE.Vector3; w: THREE.Vector3; t: number } | null; drop: number; sp: number; yaw: number }
export function mausArena(F: Fair, s: MausState): Arena<MausState> {
  const G = new THREE.Group(), T = new THREE.Group(); G.add(T); const flaps: THREE.Group[] = [], D = TM.hd * 2, mid = (TM.hw - TM.flap) * 2;
  light(F, 2, 27, 9, 0, 0, 0, 2300, 0.66); F.warm.position.set(0, 9, -12); F.warm.intensity = 170; F.warm.distance = 60;
  const top = cloth(s.layout), leg = woodMat(0x8a5a3a), rimM = woodMat(0xa06a42);
  const slab = (w: number, u0: number, u1: number, hole = false) => { let g: THREE.BufferGeometry; if (hole) { const sh = new THREE.Shape(); sh.moveTo(-w / 2, -D / 2); sh.lineTo(w / 2, -D / 2); sh.lineTo(w / 2, D / 2); sh.lineTo(-w / 2, D / 2); const h = new THREE.Path(); h.absarc(0, 0, TM.hole, 0, 6.2832, true); sh.holes.push(h); g = new THREE.ShapeGeometry(sh, 48); g.rotateX(-Math.PI / 2); } else g = new THREE.PlaneGeometry(w, D).rotateX(-Math.PI / 2); const p = g.getAttribute('position'), uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + ((p.getX(i) + w / 2) / w) * (u1 - u0), 0.5 - p.getZ(i) / D); const m = mesh(g, top); m.castShadow = false; return m; };
  const k = TM.flap / (TM.hw * 2); T.add(slab(mid, k, 1 - k, s.layout === 'pie'));
  const edge = (w: number, d: number, x: number, z: number, o: THREE.Object3D) => { const m = mesh(new THREE.BoxGeometry(w, 0.7, d), rimM, x, -0.36, z); o.add(m); };
  edge(mid, 0.3, 0, D / 2 - 0.15, T); edge(mid, 0.3, 0, -D / 2 + 0.15, T); if (s.layout !== 'pie') { const u = mesh(new THREE.BoxGeometry(mid, 0.6, D - 0.4), rimM, 0, -0.34, 0); u.castShadow = true; T.add(u); }
  for (const q of [-1, 1]) { const f = new THREE.Group(); f.position.set((q * mid) / 2, 0, 0); const p = slab(TM.flap, q < 0 ? 0 : 1 - k, q < 0 ? k : 1); p.position.x = (q * TM.flap) / 2; const b = mesh(new THREE.BoxGeometry(TM.flap, 0.62, D), rimM, (q * TM.flap) / 2, -0.33, 0); f.add(p, b); flaps.push(f); T.add(f); T.add(fuse([-5.6, 0, 5.6].map((z) => dye(new THREE.BoxGeometry(0.72, 0.07, 1.3), '#c89a48', M4((q * mid) / 2, 0.02, z))), { metalness: 0.7, roughness: 0.35 })); }
  for (const x of [-7.4, 7.4]) for (const z of [-6.6, 6.6]) T.add(mesh(new THREE.CylinderGeometry(0.55, 0.38, 15, 12), leg, x, -8, z));
  if (s.layout === 'pie') { // the pie: a tin set into the table, its crust broken, something purple keeping warm
    T.add(lathe([[TM.hole + 0.02, 0.02], [TM.hole + 0.3, 0.2], [TM.hole + 0.12, 0.32], [TM.hole - 0.1, 0.16], [TM.hole - 0.2, -1.6], [0, -1.7]], mat('#b8a890', { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }), 48)); const j = mesh(new THREE.CircleGeometry(TM.hole - 0.15, 40).rotateX(-Math.PI / 2), mat('#5a1f4a', { roughness: 0.12 }), 0, -0.75, 0); T.add(j);
    const cr: THREE.BufferGeometry[] = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; cr.push(dye(new THREE.SphereGeometry(0.33, 9, 7), i % 2 ? '#d89a50' : '#c8843e', M4(Math.cos(a) * (TM.hole + 0.1), 0.16, Math.sin(a) * (TM.hole + 0.1), 0, -a, 0, [0.85, 0.55, 1.05]))); } for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; cr.push(dye(new THREE.SphereGeometry(0.4, 10, 6), '#b06a9a', M4(Math.cos(a) * (0.6 + (i % 2) * 0.7), -0.72, Math.sin(a) * (0.6 + (i % 2) * 0.7), 0, 0, 0, [1, 0.3, 1]))); } T.add(fuse(cr)); }
  const rooks = s.rooks.map((_, i) => { const o = lathe([[0, 0], [1.05, 0], [1.08, 0.3], [0.78, 0.55], [0.62, 1.0], [0.56, 2.0], [0.72, 2.3], [0.95, 2.45], [0.95, 3.0], [0.62, 3.0], [0.6, 2.7], [0, 2.7]], mat(i ? '#2e2838' : '#f0e2c4', { roughness: 0.25 }), 28); const g = new THREE.Group(); g.add(o); const n = fuse(Array.from({ length: 6 }, (_, j) => dye(new THREE.BoxGeometry(0.4, 0.34, 0.42), i ? '#2e2838' : '#f0e2c4', M4(Math.cos(j * 1.047) * 0.78, 3.12, Math.sin(j * 1.047) * 0.78, 0, -j * 1.047))), { roughness: 0.25 }); g.add(n); T.add(g); return g; }), rx = s.rooks.map((r) => r.x);
  // a lamp on a long cord, over the middle
  { const L = lathe([[0.4, 1.2], [0.5, 1.15], [1.9, 0.2], [2.0, 0], [1.9, 0.05], [0.45, 1.05]], mat('#3f6a5a', { side: THREE.DoubleSide, roughness: 0.35, metalness: 0.3 }), 36); L.position.set(0, 11.6, -6); L.castShadow = false; G.add(L, mesh(new THREE.CylinderGeometry(0.03, 0.03, 12, 5), mat('#1a141c'), 0, 18.6, -6)); }
  // the others, sitting round it
  const bots = s.players.map((p, i) => ({ p, i })).filter((q) => !q.p.you), seat: [number, number, number][] = [[-15.6, -7.5, 0.95], [0, -12.6, 0], [15.6, -7.5, -0.95]], big = s.players.map(() => null as Figure | null);
  bots.forEach((q, n) => { const f = new Figure(q.p.id, 8.4), [x, z, ry] = seat[n]; f.group.position.set(x, q.p.id === 'gallow' ? -5.2 : -8.4, z); f.group.rotation.y = ry; G.add(f.group); big[q.i] = f; const st = mesh(new THREE.CylinderGeometry(3.6, 3.2, 0.7, 24), woodMat(0x7a4a34), x, q.p.id === 'gallow' ? -5.6 : -8.8, z); G.add(st); });
  // the tent they've put it in
  { const B: BulbAt[] = [], up: THREE.Vector3[][] = []; const a = sag(new THREE.Vector3(-30, 15, -19), new THREE.Vector3(30, 15, -19), 3.6, 24), b = sag(new THREE.Vector3(-30, 18, -16), new THREE.Vector3(30, 18, -16), 4.6, 24); up.push(a, b); for (const p of [...a, ...b]) B.push({ p: p.clone().setY(p.y - 0.35), s: 2.1 }); const bulbs = new Bulbs(B); G.add(bunting(up, 1.5, F.uT), bulbs.points); (G.userData.b = bulbs); const r = awning(20, 10, 4, '#b8483c', '#f0e2c4', 14); r.position.set(-30, 6, -34); G.add(r); const r2 = awning(20, 10, 4, '#3f6a9a', '#f0e2c4', 14); r2.position.set(27, 6, -36); G.add(r2); }
  const pawns: Pawn[] = s.tanks.map((t, i) => { const tank = new TinTank(s.players[i].id), flag = marker(s.players[i].id, 1.45); T.add(tank.group, flag); return { tank, flag, px: t.x, pz: t.z, pyaw: t.yaw, fall: null, drop: 0, sp: 0, yaw: t.yaw }; }), me = s.players.findIndex((p) => p.you), ring = youRing(1.75); T.add(ring);
  let fold = 0, cheer = 0;
  return {
    group: G,
    pre(q) { q.tanks.forEach((t, i) => { const p = pawns[i]; p.px = t.x; p.pz = t.z; p.pyaw = t.yaw; }); q.rooks.forEach((r, i) => { rx[i] = r.x; }); },
    ev(q, e: Ev) {
      const B = F.bits; if (e.k === 'dash') { const t = q.tanks[e.i]; for (let i = 0; i < 9; i++) B.add(t.x - Math.sin(t.yaw) * 1.3, 0.3, t.z - Math.cos(t.yaw) * 1.3, -Math.sin(t.yaw) * 5 + (Math.random() - 0.5) * 3, 1 + Math.random() * 2, -Math.cos(t.yaw) * 5 + (Math.random() - 0.5) * 3, '#e8dcc8', { s: 0.42, life: 0.45, g: 1, drag: 4 }); }
      else if (e.k === 'hit' || e.k === 'clang') { const n = Math.min(26, 6 + Math.round((e.v ?? 4) * 1.4)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 4 + Math.random() * 8; B.add(e.x!, 0.9, e.y!, Math.cos(a) * v, 2 + Math.random() * 7, Math.sin(a) * v, i % 3 ? '#ffd27a' : '#fff4d8', { s: 0.2, life: 0.4, g: 22 }); } for (const j of [e.i, e.j ?? -1]) if (j >= 0) pawns[j].tank.kick((j % 2 ? 1 : -1) * Math.min(5, (e.v ?? 4) * 0.42)); if ((e.i === me || e.j === me) && (e.v ?? 0) > 5) F.jolt(Math.min(1.6, (e.v ?? 0) * 0.12)); }
      else if (e.k === 'fall') { const t = q.tanks[e.i], p = pawns[e.i], h = Math.hypot(t.x, t.z) || 1, pie = q.layout === 'pie' && h < TM.hole + 0.6; p.fall = { v: pie ? new THREE.Vector3(-t.x, 1.5, -t.z) : new THREE.Vector3(Math.sin(t.yaw) * t.sp * 0.6 + t.kx * 0.7, 2.6, Math.cos(t.yaw) * t.sp * 0.6 + t.kz * 0.7), w: new THREE.Vector3(3 + Math.random() * 4, 1, Math.random() * 8 - 4), t: pie ? 100 : 0 }; if (pie) for (let i = 0; i < 34; i++) { const a = i * 0.7, v = 1 + Math.random() * 4; B.add(Math.cos(a), 0, Math.sin(a), Math.cos(a) * v, 6 + Math.random() * 7, Math.sin(a) * v, i % 4 ? '#7a2f66' : '#c8843e', { s: 0.4, life: 0.9, g: 20 }); } const w = big[e.i]; if (w) { w.pose = 'sad'; setTimeout(() => { w.pose = 'stand'; }, 1700); } const j = e.j !== undefined && e.j >= 0 ? big[e.j] : null; if (j) { j.pose = 'cheer'; setTimeout(() => { j.pose = 'stand'; }, 1500); } }
      else if (e.k === 'back') { const p = pawns[e.i]; p.fall = null; p.drop = 1; }
      else if (e.k === 'fold') { for (const x of [-1, 1]) B.puff((x * mid) / 2, 0.2, 0, 22, '#d8c8a8', 7, 3, 0.5, 0.9); F.jolt(1.4); }
    },
    update(q, a, t, dt) {
      const crk = q.creaked && q.fold === 0 ? Math.sin(t * 38) * 0.018 + Math.sin(t * 7) * 0.02 : 0; fold += (q.fold - fold) * Math.min(1, dt * 9); flaps.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * (fold * 1.5 + Math.abs(crk)); }); rooks.forEach((r, i) => { r.position.set(mix(rx[i], q.rooks[i].x, a), 0, q.rooks[i].z); r.rotation.y = t * 0.4; });
      q.tanks.forEach((k2, i) => {
        const p = pawns[i], g = p.tank.group, tn = Math.atan2(Math.sin(k2.yaw - p.yaw), Math.cos(k2.yaw - p.yaw)) / Math.max(dt, 0.001); p.yaw = k2.yaw;
        if (p.fall) { const f = p.fall; f.t += dt; f.v.y -= 30 * dt; g.position.addScaledVector(f.v, dt); g.rotation.x += f.w.x * dt; g.rotation.z += f.w.z * dt; if (f.t > 100 && g.position.y < -0.7) { f.v.multiplyScalar(0.8); f.v.y = -0.6; f.w.multiplyScalar(0.9); } g.visible = f.t > 100 ? f.t < 101.1 : g.position.y > -16; p.flag.visible = false; if (i === me) ring.visible = false; if (k2.out <= 0) p.fall = null; return; }
        if (k2.out > 0) { g.visible = false; return; } g.visible = true; p.drop = Math.max(0, p.drop - dt * 2.4); const jump = Math.hypot(k2.x - p.px, k2.z - p.pz) > 2, x = jump ? k2.x : mix(p.px, k2.x, a), z = jump ? k2.z : mix(p.pz, k2.z, a), y = p.drop > 0 ? p.drop * p.drop * 7 : 0; g.position.set(x, y, z); g.rotation.set(0, mixA(p.pyaw, k2.yaw, a), 0); const s2 = k2.prot > 0 && Math.sin(t * 26) > 0.3 ? 0.94 : 1; g.scale.setScalar(s2); p.tank.update(dt, k2.sp, tn * 0.2); p.flag.visible = true; p.flag.position.set(x, 2.55 + y + Math.sin(t * 3 + i) * 0.07, z);
        if (i === me) { ring.visible = true; ring.position.set(x, 0.03, z); const m = ring.material as THREE.MeshBasicMaterial; m.opacity = k2.cd > 0 ? 0.4 : 0.95; ring.scale.setScalar(k2.cd > 0 ? 0.92 : 1 + Math.sin(t * 5) * 0.03); }
      });
      cheer = Math.max(0, cheer - dt); big.forEach((f, i) => { if (!f) return; const k3 = q.tanks[i]; f.look = THREE.MathUtils.clamp(Math.atan2(k3.x - f.group.position.x, k3.z - f.group.position.z) - f.group.rotation.y, -0.6, 0.6); f.update(dt); }); (G.userData.b as Bulbs).update(t, F.h);
    },
    shot: (q) => { const f = q.fold > 0.5 ? 1 : 0; return shot(0, 22.5 - f * 1.6, 21.5 - f * 1.4, 0, -0.6, 0.6, 40); },
    cheer(k) { cheer = k; }, head: (i) => pawns[i].tank.group.position.clone().setY(3),
  };
}
/** what's on the table */
function cloth(layout: string): THREE.Material {
  const W = 1536, H = 1024, wood = (g: CanvasRenderingContext2D, a: string, b: string) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, (i * H) / 8, W, H / 8); g.fillStyle = 'rgba(40,16,8,0.45)'; g.fillRect(0, (i * H) / 8, W, 3); g.strokeStyle = 'rgba(60,26,12,0.16)'; for (let j = 0; j < 9; j++) { g.lineWidth = 1 + (j % 3); g.beginPath(); const y = (i * H) / 8 + 8 + j * 13; g.moveTo(0, y); for (let x = 0; x <= W; x += 64) g.lineTo(x, y + Math.sin(x * 0.006 + j * 2 + i * 5) * 5); g.stroke(); } } };
  const ringStain = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.strokeStyle = 'rgba(70,34,14,0.28)'; g.lineWidth = 8; g.beginPath(); g.arc(x, y, r, 0.3, 6.1); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(x + 3, y + 2, r - 9, 1, 5); g.stroke(); };
  const t = paint(W, H, (g) => {
    if (layout === 'chess') { wood(g, '#8a5a38', '#80502f'); const c = 112, x0 = W / 2 - c * 4, y0 = H / 2 - c * 4; g.fillStyle = '#3a2420'; g.fillRect(x0 - 18, y0 - 18, c * 8 + 36, c * 8 + 36); for (let i = 0; i < 64; i++) { const a = i % 8, b = i >> 3; g.fillStyle = (a + b) % 2 ? '#6a3a34' : '#ecdcb8'; g.fillRect(x0 + a * c, y0 + b * c, c, c); } g.strokeStyle = 'rgba(232,192,110,0.8)'; g.lineWidth = 4; g.strokeRect(x0 - 9, y0 - 9, c * 8 + 18, c * 8 + 18); return; }
    wood(g, layout === 'pie' ? '#a8744a' : '#b07c50', layout === 'pie' ? '#9c6a42' : '#a67248');
    if (layout === 'kitchen') { const m = 118; g.save(); g.fillStyle = '#f2e8d4'; g.fillRect(m, m, W - m * 2, H - m * 2); const n = 24, w = (W - m * 2) / n; g.fillStyle = 'rgba(192,64,56,0.5)'; for (let i = 0; i < n; i += 2) g.fillRect(m + i * w, m, w, H - m * 2); for (let j = 0; j * w < H - m * 2; j += 2) g.fillRect(m, m + j * w, W - m * 2, Math.min(w, H - m * 2 - j * w)); g.strokeStyle = '#b8483c'; g.lineWidth = 6; g.strokeRect(m + 6, m + 6, W - m * 2 - 12, H - m * 2 - 12); g.setLineDash([10, 9]); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(m + 14, m + 14, W - m * 2 - 28, H - m * 2 - 28); g.restore(); ringStain(g, 470, 660, 54); ringStain(g, 1120, 330, 46); }
    else { ringStain(g, 300, 260, 60); ringStain(g, 1230, 760, 52); g.fillStyle = 'rgba(230,190,130,0.55)'; for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 190 + (i % 11) * 14; g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, 2 + (i % 4) * 1.6, 0, 7); g.fill(); } }
    // chalk round the flaps: this part goes
    g.strokeStyle = 'rgba(255,248,230,0.55)'; g.lineWidth = 5; g.setLineDash([22, 16]); const f = (TM.flap / (TM.hw * 2)) * W; for (const x of [f, W - f]) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, H - 10); g.stroke(); }
  });
  return new THREE.MeshStandardMaterial({ map: t, roughness: layout === 'kitchen' ? 0.85 : 0.5 });
}

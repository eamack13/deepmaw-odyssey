// The Sitting: a tent with the sides rolled up, four easels, and the Painter being kind for no reason.
// Your own canvas is large and flat on the 2D layer (rush.ts); here are the others', being painted as you watch.
import * as THREE from 'three';
import { LINEN, N, phaseOf, type SittingState } from '../../../systems/rush/sitting';
import { woodMat } from '../own/skyward-rock';
import { awning, Bulbs, type BulbAt, dye, type Fair, fuse, M4, mat, mesh, sag, bunting, paint } from '../fair';
import { Figure, marker } from '../figures';
import { type Arena, light, shot } from './arena';

/** paint a canvas's cells, big and soft-cornered, onto any 2D canvas */
export function drawArt(g: CanvasRenderingContext2D, cv: Uint8Array, pal: string[], x: number, y: number, size: number) {
  const c = size / N; g.fillStyle = LINEN; g.fillRect(x, y, size, size); g.fillStyle = 'rgba(120,90,60,0.08)'; for (let i = 0; i < N; i += 2) { g.fillRect(x + i * c, y, c * 0.5, size); g.fillRect(x, y + i * c, size, c * 0.5); }
  for (let k = 1; k < 5; k++) { g.fillStyle = pal[k - 1]; g.beginPath(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (cv[j * N + i] !== k) continue; let w = 1; while (i + w < N && cv[j * N + i + w] === k) w++; const X = x + i * c, Y = y + j * c, o = c * 0.42; g.roundRect(X - o, Y - o, w * c + o * 2, c + o * 2, c * 0.85); i += w - 1; } g.fill(); }
  g.save(); g.beginPath(); g.rect(x, y, size, size); g.clip(); g.globalAlpha = 0.1; g.fillStyle = '#fff'; for (let j = 0; j < N; j++) for (let i = (j * 7) % 5; i < N; i += 5) if (cv[j * N + i]) g.fillRect(x + i * c, y + j * c, c * 3.2, c * 0.3); g.fillStyle = '#000'; for (let j = 0; j < N; j++) for (let i = (j * 3) % 7; i < N; i += 7) if (cv[j * N + i]) g.fillRect(x + i * c, y + (j + 0.6) * c, c * 2.6, c * 0.28); g.restore();
}
export function sittingArena(F: Fair, s: SittingState): Arena<SittingState> {
  const G = new THREE.Group(), me = s.players.findIndex((p) => p.you), B: BulbAt[] = []; light(F, -1, 9, 7, -1.5, 0.8, -1.5, 460, 0.8); F.warm.position.set(-2, 3.6, 1.8); F.warm.intensity = 20; F.warm.distance = 16;
  const rug = paint(512, 384, (g) => { g.fillStyle = '#6a2f3c'; g.fillRect(0, 0, 512, 384); g.strokeStyle = '#d8a858'; g.lineWidth = 12; g.strokeRect(24, 24, 464, 336); g.lineWidth = 3; g.strokeRect(44, 44, 424, 296); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { g.save(); g.translate(76 + i * 45, 74 + j * 47); g.rotate(Math.PI / 4); g.fillStyle = (i + j) % 2 ? '#a84a4a' : '#3f5a7a'; g.fillRect(-12, -12, 24, 24); g.fillStyle = '#e8c078'; g.fillRect(-4, -4, 8, 8); g.restore(); } });
  const fl = mesh(new THREE.PlaneGeometry(30, 16).rotateX(-Math.PI / 2), woodMat(0x8a6048), 0, 0, -1); fl.castShadow = false; { const uv = fl.geometry.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 5); } const r = mesh(new THREE.PlaneGeometry(8.6, 5.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95 }), -1.9, 0.012, -0.9); r.castShadow = false; G.add(fl, r);
  const roof = awning(17, 9, 1.9, '#8a4a78', '#f0e2c4', 16); roof.position.set(-1, 4.1, -2.6); roof.castShadow = false; G.add(roof); const gs: THREE.BufferGeometry[] = []; for (const x of [-9, -3.7, 1.7, 7]) gs.push(dye(new THREE.CylinderGeometry(0.09, 0.11, 4.2, 10), '#e8d8b0', M4(x, 2.1, -6.4))); gs.push(dye(new THREE.BoxGeometry(17, 0.9, 0.2), '#5a3a4a', M4(-1, 0.45, -6.6)), dye(new THREE.BoxGeometry(17.2, 0.1, 0.34), '#8a6040', M4(-1, 0.93, -6.6))); G.add(fuse(gs)); const L = [sag(new THREE.Vector3(-9, 4, -6.3), new THREE.Vector3(-1, 4, -6.3), 0.7, 12), sag(new THREE.Vector3(-1, 4, -6.3), new THREE.Vector3(7, 4, -6.3), 0.7, 12)]; G.add(bunting(L, 0.34, F.uT)); for (const q of L) for (const p of q) B.push({ p: p.clone().setY(p.y - 0.1), s: 0.55 });
  const bulbs = new Bulbs(B); G.add(bulbs.points); const w = woodMat(0xb88858);
  const pos: [number, number, number][] = [[-6.0, -1.6, 0.34], [-3.75, -2.3, 0.14], [-1.5, -1.9, -0.04]]; let n = 0;
  const seats = s.players.map((p, i) => {
    if (i === me) return null; const [x, z, ry] = pos[n++], g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); for (const [a, b, rz, rx] of [[-0.42, 0.06, -0.12, -0.09], [0.42, 0.06, 0.12, -0.09], [0, -0.42, 0, 0.26]]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.15, 8), w, a, 1.05, b, rx, 0, rz)); g.add(mesh(new THREE.BoxGeometry(1.25, 0.06, 0.16), w, 0, 0.62, 0.2));
    const c = document.createElement('canvas'); c.width = c.height = 240; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; g.add(mesh(new THREE.BoxGeometry(1.2, 1.2, 0.05), mat('#e6d8bc'), 0, 1.25, 0.14, -0.09), mesh(new THREE.PlaneGeometry(1.12, 1.12), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }), 0, 1.253, 0.168, -0.09));
    // they stand beside it, half turned, so you can see both
    const f = new Figure(p.id, 1.02); f.group.position.set(x + Math.cos(ry) * 1.05 + Math.sin(ry) * 0.45, 0, z - Math.sin(ry) * 1.05 + Math.cos(ry) * 0.45); f.group.rotation.y = ry - 1.05; G.add(f.group); const flag = marker(p.id, 0.36); G.add(flag); return { f, c, t, seen: -1, flag };
  });
  const painter = s.players.some((p) => p.id === 'painter') ? null : new Figure('painter', 1.08); if (painter) { painter.group.position.set(3.15, 0, -3.3); painter.group.rotation.y = -0.35; G.add(painter.group); }
  return {
    group: G, pre() {}, ev() {},
    update(q, _a, t, dt) {
      const ph = phaseOf(q); seats.forEach((k, i) => { if (!k) return; const e = q.easels[i]; if (e.dirty !== k.seen) { k.seen = e.dirty; drawArt(k.c.getContext('2d')!, e.cv, q.sub.pal, 0, 0, 240); k.t.needsUpdate = true; } k.f.pose = ph === 'paint' ? (e.down ? 'paint' : 'stand') : ph === 'judge' ? (q.marks.length && q.marks[i].total === Math.max(...q.marks.map((m) => m.total)) ? 'cheer' : 'stand') : 'stand'; k.f.look = ph === 'paint' ? -0.35 + Math.sin(t * 0.7 + i) * 0.3 : 0.4; k.f.update(dt); k.flag.position.copy(k.f.group.position).setY(k.f.top + 0.28); });
      if (painter) { painter.pose = ph === 'judge' ? 'point' : 'stand'; painter.look = Math.sin(t * 0.4) * 0.5; painter.update(dt); } bulbs.update(t, F.h);
    },
    shot: () => shot(-1.5, 2.6, 8.4, -0.15, 1.3, -2.4, 45), cheer() {}, head: (i) => (seats[i] ? seats[i]!.f.group.position.clone().setY(seats[i]!.f.top + 0.6) : new THREE.Vector3(0, -50, 0)),
  };
}

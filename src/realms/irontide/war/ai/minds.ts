// F4: what every crew is thinking, drawn over the battle: what it is doing and why, the way it means to drive, where it
// believes its enemy is, and how far off its gun is laid. For the owner and for finding bugs; never on unless asked for.
import * as THREE from 'three';
import type { DeepAPI } from '../../../deep/types';
import type { Battle3D } from '../battle';
import { believes } from './brain';

export function drawMinds(D: DeepAPI, b: Battle3D, project: (p: THREE.Vector3) => { x: number; y: number; vis: boolean }) {
  const { ctx, ui } = D; ctx.save(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 2; const on = (x: number, z: number, h = 1.5) => project(new THREE.Vector3(x, b.groundY(x, z) + h, z));
  const go = (pts: { x: number; y: number; vis: boolean }[]) => { ctx.beginPath(); let pen = false; for (const p of pts) { if (!p.vis) { pen = false; continue; } if (pen) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); pen = true; } ctx.stroke(); };
  for (const u of b.units) {
    if (!u.alive || u.player) continue; const A = u.ai, me = b.unitPos(u), hue = u.team ? '255,150,110' : '130,210,255', k = A.target ? believes(b, u, A.target) : null;
    ctx.strokeStyle = `rgba(${hue},0.8)`; const way: { x: number; y: number; vis: boolean }[] = [on(me.x, me.z)]; let lx = me.x, lz = me.z; for (const [x, z] of A.drv.path.slice(0, 14)) { const n = Math.ceil(Math.hypot(x - lx, z - lz) / 20); for (let i = 1; i <= n; i++) way.push(on(lx + ((x - lx) * i) / n, lz + ((z - lz) * i) / n)); lx = x; lz = z; } go(way);
    if (A.goal) { const p = on(A.goal.x, A.goal.z); if (p.vis) { ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 6.29); ctx.stroke(); } }
    if (A.spot) { const s = on(A.spot.x, A.spot.z), h = A.spot.hide ? on(A.spot.hide[0], A.spot.hide[1]) : null; if (s.vis) { ctx.strokeStyle = 'rgba(140,255,150,0.9)'; ctx.strokeRect(s.x - 6, s.y - 6, 12, 12); ui.txt(`${Math.round(A.spot.score)}: ${A.spot.why}`, s.x, s.y + 16, 10, 'rgb(170,255,180)', 'center', undefined, 600); } if (h?.vis) { ctx.strokeStyle = 'rgba(140,200,150,0.7)'; ctx.setLineDash([3, 3]); go([s, h]); ctx.setLineDash([]); } }
    if (k) { ctx.strokeStyle = k.vis ? 'rgba(255,70,60,0.75)' : 'rgba(255,220,90,0.75)'; ctx.setLineDash(k.vis ? [] : [6, 6]); go([project(b.muzzlePos(u)), project(k.pos)]); ctx.setLineDash([]); }
    const p = project(me.clone().setY(me.y + u.st.spec.hgt + 2)); if (!p.vis) continue; const g = A.gun;
    const lines = [`${u.name ?? u.kind} ${u.id} (${A.job}): ${A.state}${A.drv.why && A.drv.why !== A.state ? ', ' + A.drv.why : ''}`, k ? `${k.vis ? 'sees' : `last saw ${k.age.toFixed(0)} s ago:`} ${A.target!.kind}, ${Math.round(k.pos.distanceTo(me))} m${A.canPierce ? '' : ', too thick from here'}` : 'sees nobody', k ? `gun ${g.err.toFixed(1)} m off at 400${A.masked > 0 ? ', no clear line' : ''}${u.reload > 0 ? `, loading ${u.reload.toFixed(1)}` : ''}` : ''].filter(Boolean);
    const w = 216, x = p.x - w / 2, y = p.y - 10 - lines.length * 14; ctx.fillStyle = 'rgba(0,0,0,0.62)'; ui.rr(x, y, w, lines.length * 14 + 6, 4); ctx.fill(); lines.forEach((s, i) => ui.txt(s, p.x, y + 11 + i * 14, 11, `rgb(${hue})`, 'center', undefined, i ? 500 : 700));
  }
  ctx.restore();
}

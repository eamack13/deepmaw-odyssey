// Bridge Duel: a plank between two chimneys, two umbrellas, a lamp with three glasses, and a canal that's seen it all before.
import * as THREE from 'three';
import type { Ev } from '../../../systems/rush/game';
import { BD, type Bout, type DuelState, lampOf } from '../../../systems/rush/duel';
import { colOf } from '../../../systems/rush/bots';
import { woodMat } from '../own/skyward-rock';
import { Bulbs, type BulbAt, bunting, Crowd, dye, type Fair, fuse, M4, mat, mesh, sag, stoneMat, texBox } from '../fair';
import { Brolly, Figure, marker, type Pose, youRing } from '../figures';
import { type Arena, light, mix, shot } from './arena';

const WATER = -4.6;
interface Man { f: Figure; flag: THREE.Sprite; b: Brolly; px: number; fall: { t: number; x: number; z: number; dir: number; splash: boolean } | null }
export function duelArena(F: Fair, s: DuelState): Arena<DuelState> {
  const G = new THREE.Group(), me = s.players.findIndex((p) => p.you), B: BulbAt[] = []; light(F, -3, 13, 11, 0, 0.6, -2, 900, 0.75); F.warm.position.set(0, 4.4, 1.5); F.warm.intensity = 26; F.warm.distance = 22;
  const Z = [0.6, -6.4], X = [0, 0], lamps: { on: THREE.MeshStandardMaterial[]; g: THREE.Group }[] = [], planks: THREE.Object3D[] = [];
  const water = mesh(new THREE.PlaneGeometry(60, 34).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0e2430, roughness: 0.12, metalness: 0.35 }), 0, WATER, -7); water.castShadow = false; ripple(water.material as THREE.MeshStandardMaterial, F.uT); G.add(water);
  const brick = stoneMat('Brick', 0xb89a94), trim = stoneMat('RockTrim', 0xa89aa8), pw = woodMat(s.layout === 'wet' ? 0x8a7060 : 0xd8a468); if (s.layout === 'wet') pw.roughness = 0.18;
  Z.forEach((z, k) => {
    const g = new THREE.Group(); g.position.set(X[k], 0, z); G.add(g); const H = BD.half + 0.25;
    if (s.layout === 'rope') { const slats: THREE.BufferGeometry[] = [], n = 17; for (let i = 0; i < n; i++) { const x = -H + ((i + 0.5) / n) * H * 2; slats.push(dye(new THREE.BoxGeometry((H * 2) / n - 0.08, 0.1, 1.15), i % 3 ? '#a87448' : '#8f6038', M4(x, -0.05, 0, 0, 0, (i % 2 ? 1 : -1) * 0.015))); } for (const q of [-0.62, 0.62]) { const hi = sag(new THREE.Vector3(-H, 1.0, q), new THREE.Vector3(H, 1.0, q), 0.24, 16); for (let i = 1; i < hi.length; i++) { const a = hi[i - 1], b = hi[i], L = a.distanceTo(b); if (q < 0) slats.push(dye(new THREE.CylinderGeometry(0.025, 0.025, L, 5), '#c8b088', M4((a.x + b.x) / 2, (a.y + b.y) / 2, q, 0, 0, Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2))); if (q < 0 && i % 2) slats.push(dye(new THREE.CylinderGeometry(0.015, 0.015, a.y, 4), '#a89068', M4(a.x, a.y / 2, q))); } } const m = fuse(slats); g.add(m); planks.push(m); }
    else { const m = new THREE.Group(); for (const q of [-0.36, 0.36]) m.add(mesh(new THREE.BoxGeometry(H * 2, 0.16, 0.68), pw, 0, -0.08, q)); m.add(fuse([-2.6, 0, 2.6].map((x) => dye(new THREE.BoxGeometry(0.18, 0.1, 1.36), '#6a4a38', M4(x, -0.2, 0))))); g.add(m); planks.push(m); }
    for (const q of [-1, 1]) { const c = texBox(1.7, 10, 1.9, brick, { per: 2.4 }); c.position.set(q * (H + 0.8), -5.1, 0); const cap = texBox(2.0, 0.24, 2.2, trim, { per: 2 }); cap.position.set(q * (H + 0.8), -0.12, 0); g.add(c, cap); const pot = fuse([dye(new THREE.CylinderGeometry(0.24, 0.31, 0.9, 12), '#a8603c', M4(q * (H + 1.2), 0.45, -0.55)), dye(new THREE.TorusGeometry(0.26, 0.05, 6, 16), '#8a4a2c', M4(q * (H + 1.2), 0.88, -0.55, Math.PI / 2))]); g.add(pot); }
    // the lamp: two warm glasses, then a green one twice the size. It can be read without the colours
    const L = new THREE.Group(); L.position.set(0, 3.15, -0.75); const on = [0xffa030, 0xffa030, 0x4cff7a].map((c) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.16), emissive: c, emissiveIntensity: 0, roughness: 0.2 })); L.add(fuse([dye(new THREE.BoxGeometry(1.95, 0.74, 0.3), '#2c2636'), dye(new THREE.BoxGeometry(2.05, 0.1, 0.44), '#c89a48', M4(0, 0.4, 0)), dye(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), '#4a3a44', M4(1.35, -1.3, -0.1)), dye(new THREE.BoxGeometry(0.5, 0.08, 0.08), '#4a3a44', M4(1.12, 0.05, -0.1))])); ([[-0.68, 0.17], [-0.18, 0.17], [0.52, 0.29]] as const).forEach(([x, r], i) => { L.add(mesh(new THREE.SphereGeometry(r, 20, 14), on[i], x, 0, 0.17), mesh(new THREE.TorusGeometry(r + 0.03, 0.035, 8, 24), mat('#c89a48', { metalness: 0.6, roughness: 0.4 }), x, 0, 0.16)); }); g.add(L); lamps.push({ on, g: L });
  });
  // the canal's walls, the crowd along them, flags over the water
  const at: THREE.Vector3[] = []; for (const [z, y, n] of [[-12.4, -0.5, 30], [-14, 0.5, 26]] as const) for (let i = 0; i < n; i++) at.push(new THREE.Vector3(-15 + (i / n) * 30 + Math.sin(i * 5.3) * 0.3, y, z)); const crowd = new Crowd(at, new THREE.Vector3(0, 0, 4)); G.add(crowd.mesh);
  { const w = texBox(40, 6, 2, stoneMat('UnevenBrick', 0x9a8a94), { per: 3 }); w.position.set(0, -3.5, -12.4); const w2 = texBox(40, 7, 3, stoneMat('UnevenBrick', 0x8a7a88), { per: 3 }); w2.position.set(0, -3, -14.8); G.add(w, w2); const rail = sag(new THREE.Vector3(-20, 0.45, -11.5), new THREE.Vector3(20, 0.45, -11.5), 0, 2); void rail; const a = sag(new THREE.Vector3(-13, 6.6, -10), new THREE.Vector3(1, 7.4, -9), 1.3, 16), b = sag(new THREE.Vector3(1, 7.4, -9), new THREE.Vector3(14, 6.4, -10), 1.3, 16); G.add(bunting([a, b], 0.46, F.uT)); for (const L of [a, b]) L.forEach((p, i) => { if (i % 2) B.push({ p: p.clone().setY(p.y - 0.12), s: 0.7 }); }); for (let i = 0; i < 9; i++) B.push({ p: new THREE.Vector3(-14 + i * 3.5, 1.9 + (i % 2) * 0.3, -12.9), s: 1.2 }); }
  const bulbs = new Bulbs(B); G.add(bulbs.points);
  const men: Man[] = s.players.map((p) => { const f = new Figure(p.id, 1.16), b = new Brolly(colOf(p.id)), flag = marker(p.id, 0.42); f.hold(b); G.add(f.group, flag); return { f, b, flag, px: 0, fall: null }; }), ring = youRing(0.55); G.add(ring);
  /** your duel is always the near one */
  const lane = (q: DuelState, bi: number) => (q.bouts[bi].f.some((f) => f.seat === me) ? 0 : 1);
  const poseOf = (b: Bout, k: number): Pose => { const f = b.f[k]; return f.pose === 'windup' || (f.pose === 'won' && f.poseT < 0.35) ? 'strike' : f.pose === 'guard' ? 'guard' : f.pose === 'hurt' || f.pose === 'stumble' ? 'reel' : f.pose === 'open' ? 'reel' : f.pose === 'won' ? (b.over ? 'cheer' : 'fence') : 'fence'; };
  let cheering = 0;
  return {
    group: G,
    pre(q) { q.bouts.forEach((b) => b.f.forEach((f) => { men[f.seat].px = f.x; })); },
    ev(q, e: Ev) {
      const bi = e.y ?? 0, z = Z[lane(q, bi)], near = z === Z[0], b = q.bouts[bi];
      if (e.k === 'fall') { const m = men[e.i]; m.fall = { t: 0, x: e.x ?? 0, z, dir: b.f[0].seat === e.i ? -1 : 1, splash: false }; crowd.cheer(1.3); if (near) F.jolt(1); }
      else if (e.k === 'hit' || e.k === 'early') { const x = e.x ?? 0; F.bits.puff(x, 1.1, z + 0.2, near ? 14 : 8, e.k === 'hit' ? '#ffe2a0' : '#b8c8d8', 3.4, 3, 0.12, 0.45); crowd.cheer(0.4); if (near && e.k === 'hit') F.jolt(0.7); }
      else if (e.k === 'block' || e.k === 'clash') { const x = (b.f[0].x + b.f[1].x) / 2; F.bits.puff(x, 1.25, z + 0.2, 10, '#fff4d8', 3, 2, 0.09, 0.35); }
      else if (e.k === 'next') for (const m of men) m.fall = null;
    },
    update(q, a, t, dt) {
      ring.visible = false; planks.forEach((p, i) => { p.position.y = s.layout === 'rope' ? Math.sin(t * 1.7 + i) * 0.03 : 0; });
      q.bouts.forEach((b, bi) => {
        const ln = lane(q, bi), z = Z[ln], n = lampOf(b), L = lamps[ln]; L.on.forEach((m, i) => { const w = n === 3 ? i === 2 : i < n; m.emissiveIntensity += ((w ? (i === 2 ? 3.4 : 2.2) : 0) - m.emissiveIntensity) * Math.min(1, dt * 26); }); L.g.rotation.z = Math.sin(t * 1.1 + ln) * 0.015;
        b.f.forEach((f, k) => {
          const m = men[f.seat], g = m.f.group, ry = k ? -Math.PI / 2 + 0.3 : Math.PI / 2 - 0.3;
          if (m.fall) { const w = m.fall; w.t += dt; const fl = w.t < 0.3 ? 0 : 1; m.b.open = fl > 0; m.f.pose = 'tumble'; const u = w.t, y = u < 0.35 ? Math.sin((u / 0.35) * Math.PI * 0.5) * 0.35 : 0.35 - (u - 0.35) * (1.1 + Math.min(2.6, (u - 0.35) * 2.2)); g.position.set(w.x + w.dir * Math.min(1.1, u * 1.6), y, w.z + Math.min(1.25, u * 1.7)); g.rotation.set(0, ry + Math.sin(u * 4) * 0.5, w.dir * -0.35 * Math.min(1, u * 2)); m.f.update(dt); m.flag.visible = false; if (y < WATER - 0.4 && !w.splash) { w.splash = true; for (let i = 0; i < 46; i++) { const an = i * 0.61, v = 1 + Math.random() * 3; F.bits.add(g.position.x, WATER, g.position.z, Math.cos(an) * v, 4 + Math.random() * 6, Math.sin(an) * v, i % 3 ? '#9fd0e0' : '#e8f6ff', { s: 0.2, life: 0.9, g: 13 }); } } g.visible = y > WATER - 1.4; return; }
          const x = Math.abs(f.x - m.px) > 1.6 ? f.x : mix(m.px, f.x, a), was = g.position.x; g.visible = true; m.b.open = f.pose === 'guard'; const pz = poseOf(b, k); m.f.pose = pz; const lunge = f.pose === 'windup' ? 0.34 : f.pose === 'won' && f.poseT < 0.25 ? 0.42 : 0, back = f.pose === 'hurt' || f.pose === 'stumble' ? Math.min(0.35, f.poseT * 2) : 0, to = X[ln] + x + (k ? -1 : 1) * (lunge - back); const nx = g.position.z === z ? mix(was, to, Math.min(1, dt * 26)) : to; g.position.set(nx, 0, z); g.rotation.set(0, ry, 0); m.f.speed = Math.min(3, Math.abs(nx - was) / Math.max(dt, 0.001)); m.f.update(dt); m.flag.visible = true; m.flag.position.set(nx, m.f.top + 0.35 + Math.sin(t * 3 + k) * 0.04, z);
          if (f.seat === me) { ring.visible = true; ring.position.set(nx, 0.03, z); }
        });
      });
      cheering = Math.max(0, cheering - dt); crowd.update(t, dt); bulbs.update(t, F.h);
    },
    shot: () => shot(0.35, 3.0, 9.2, 0, 0.85, -1.4, 42), cheer(k) { crowd.cheer(k); cheering = k; }, head: (i) => men[i].f.group.position.clone().setY(men[i].f.group.position.y + men[i].f.top + 0.4),
  };
}
/** slow water: the surface leans a little, so the lamps lie down across it in pieces */
export function ripple(m: THREE.MeshStandardMaterial, uT: { value: number }, k = 1) { m.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp; uniform float uT;').replace('#include <normal_fragment_maps>', `vec2 rp = vRp.xz * ${(1.6 * k).toFixed(2)}; vec2 sl = vec2(sin(rp.x * 1.7 + rp.y * 0.6 + uT * 1.1) + 0.6 * sin(rp.x * 3.9 - rp.y * 2.3 - uT * 1.7), sin(rp.y * 2.3 - rp.x * 0.7 + uT * 0.9) + 0.6 * sin(rp.y * 4.7 + rp.x * 1.9 + uT * 1.5)) * 0.055; normal = normalize(normal + (viewMatrix * vec4(sl.x, 0.0, sl.y, 0.0)).xyz);`); }; }

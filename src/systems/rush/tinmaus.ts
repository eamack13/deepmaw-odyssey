// Tin Maus: SHOVE. Four toy tanks on a table; the last word is always the floor.
import { type MiniGame, type PadInput, type Round, SKILLS, clamp, edges, headingOf, nameOf, places, round, think, turn } from './game';

export const TM = { hw: 12, hd: 8, flap: 3.4, speed: 7, turn: 2.443, dash: 14, dashT: 0.35, dashCd: 1.6, r: 1.25, secs: 75, foldAt: 55, warn: 3, back: 1.5, prot: 1, hole: 2.3, credit: 2.6 };
export interface Tank { x: number; z: number; yaw: number; sp: number; kx: number; kz: number; dashT: number; cd: number; out: number; prot: number; off: number; /** what those were worth: double once the flaps are down */ pts: number; falls: number; hits: number; by: number; byT: number; behind: boolean; edge: boolean; stun: number }
export interface MausState extends Round { tanks: Tank[]; /** how far the flaps have folded, 0..1 */ fold: number; rooks: { x: number; z: number; vx: number }[]; creaked: boolean; touch: number[] }

const SPAWN: [number, number][] = [[-7, -4.4], [7, 4.4], [7, -4.4], [-7, 4.4]];
export const halfWidth = (s: MausState) => TM.hw - (s.fold > 0.5 ? TM.flap : 0);
const inHole = (s: MausState, x: number, z: number, m = 0) => s.layout === 'pie' && Math.hypot(x, z) < TM.hole + m;
export const onTable = (s: MausState, x: number, z: number, m = 0) => Math.abs(x) < halfWidth(s) - m && Math.abs(z) < TM.hd - m && !inHole(s, x, z, m);

function put(s: MausState, i: number, first: boolean) {
  const t = s.tanks[i]; let best = SPAWN[i];
  if (!first) { let d0 = -1; for (const [x, z] of [[-4, -3], [4, 3], [4, -3], [-4, 3], [-5.5, 0], [5.5, 0]] as [number, number][]) { const d = Math.min(...s.tanks.filter((q, j) => j !== i && q.out <= 0).map((q) => Math.hypot(q.x - x, q.z - z)), 99); if (d > d0) { d0 = d; best = [x, z]; } } }
  Object.assign(t, { x: best[0], z: best[1], yaw: headingOf(-best[0], -best[1]), sp: 0, kx: 0, kz: 0, dashT: 0, cd: 0, out: 0, prot: first ? 0 : TM.prot, by: -1, byT: 9, stun: 0 });
}

export const tinmaus: MiniGame<MausState> = {
  id: 'tinmaus', name: 'Tin Maus', verb: 'SHOVE', secs: TM.secs, layouts: ['kitchen', 'chess', 'pie'], keys: [['W A S D', 'drive'], ['Space', 'dash']],
  trick: 'Send two off without falling once.',
  create(seed, layout, players) {
    const s = { ...round(seed, layout, players), fold: 0, rooks: [], creaked: false, touch: [], tanks: players.map(() => ({ off: 0, pts: 0, falls: 0, hits: 0, behind: false, edge: false }) as unknown as Tank) } as MausState;
    if (layout === 'chess') { const d = s.R() < 0.5 ? 1 : -1; s.rooks = [{ x: -3 * d, z: -3.4, vx: 2.4 * d }, { x: 3 * d, z: 3.4, vx: -2.4 * d }]; }
    s.tanks.forEach((_, i) => put(s, i, true)); return s;
  },
  step(s, dt, input) {
    if (s.over) return; const E = edges(s, input); s.t += dt; const live = s.t >= 0;
    for (const r of s.rooks) { r.x += r.vx * dt; const lim = halfWidth(s) - 2.2; if (Math.abs(r.x) > lim) { r.x = Math.sign(r.x) * lim; r.vx = -Math.sign(r.x) * 2.4; } }
    if (!s.creaked && s.t >= TM.foldAt - TM.warn) { s.creaked = true; s.ev.push({ k: 'creak', i: -1 }); }
    if (s.t >= TM.foldAt && s.fold < 1) { if (!s.fold) s.ev.push({ k: 'fold', i: -1 }); s.fold = Math.min(1, s.fold + dt * 1.6); }
    s.tanks.forEach((t, i) => {
      const p = input[i];
      if (t.out > 0) { t.out -= dt; if (t.out <= 0) { put(s, i, false); s.ev.push({ k: 'back', i, x: t.x, y: t.z }); } return; }
      t.prot = Math.max(0, t.prot - dt); t.cd = Math.max(0, t.cd - dt); t.byT += dt; t.stun = Math.max(0, t.stun - dt);
      const m = t.stun > 0 ? 0 : Math.min(1, Math.hypot(p.x, p.y)); let want = 0;
      if (m > 0.1) { const d = turn(t.yaw, headingOf(p.x, p.y)); t.yaw += clamp(d, -TM.turn * dt, TM.turn * dt); want = TM.speed * m * clamp(Math.cos(d) * 1.4 + 0.15, 0, 1); }
      if (E[i].act && t.cd <= 0 && t.stun <= 0) { t.dashT = TM.dashT; t.cd = TM.dashCd; s.ev.push({ k: 'dash', i, x: t.x, y: t.z }); }
      if (t.dashT > 0) { t.dashT -= dt; t.sp = TM.dash; } else t.sp += clamp(want - t.sp, -26 * dt, 22 * dt);
      const f = Math.exp(-2.6 * dt); t.kx *= f; t.kz *= f;
      t.x += (Math.sin(t.yaw) * t.sp + t.kx) * dt; t.z += (Math.cos(t.yaw) * t.sp + t.kz) * dt;
    });
    // bumps
    const N = s.tanks.length;
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
      const A = s.tanks[a], B = s.tanks[b]; if (A.out > 0 || B.out > 0 || A.prot > 0 || B.prot > 0) continue;
      const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 0.01; if (d >= TM.r * 2) continue;
      const nx = dx / d, nz = dz / d, o = (TM.r * 2 - d) / 2; A.x -= nx * o; A.z -= nz * o; B.x += nx * o; B.z += nz * o;
      const key = a * 8 + b; if ((s.touch[key] ?? -9) > s.t - 0.16) continue;
      const fa = Math.sin(A.yaw) * nx + Math.cos(A.yaw) * nz, fb = -(Math.sin(B.yaw) * nx + Math.cos(B.yaw) * nz); // how squarely each faces the other
      const ca = Math.max(0, fa * A.sp), cb = Math.max(0, fb * B.sp), rel = Math.max(0, ca + cb + Math.max(0, A.kx * nx + A.kz * nz) - Math.min(0, B.kx * nx + B.kz * nz)); if (rel < 1.2) continue;
      s.touch[key] = s.t;
      const shove = (i: number, j: number, k: number, sx: number, sz: number, back: boolean) => { const T = s.tanks[j]; T.kx += sx * k; T.kz += sz * k; T.sp *= 0.35; T.dashT = 0; T.by = i; T.byT = 0; T.behind = back; s.tanks[i].hits++; if (s.players[j].id === 'pip') T.stun = 0.35; };
      const head = fa > 0.6 && fb > 0.6 && Math.min(ca, cb) > 2;
      if (head) { shove(a, b, rel * 0.6, nx, nz, false); shove(b, a, rel * 0.6, -nx, -nz, false); }
      else if (ca >= cb) { const back = fb < -0.45; shove(a, b, rel * (back ? 1.6 : 1.1), nx, nz, back); A.sp *= 0.25; A.dashT = 0; }
      else { const back = fa < -0.45; shove(b, a, rel * (back ? 1.6 : 1.1), -nx, -nz, back); B.sp *= 0.25; B.dashT = 0; }
      s.ev.push({ k: head ? 'clang' : 'hit', i: ca >= cb ? a : b, j: ca >= cb ? b : a, x: (A.x + B.x) / 2, y: (A.z + B.z) / 2, v: rel });
    }
    for (const r of s.rooks) s.tanks.forEach((t) => { if (t.out > 0) return; const dx = t.x - r.x, dz = t.z - r.z, d = Math.hypot(dx, dz) || 0.01, R = TM.r + 1; if (d < R) { t.x = r.x + (dx / d) * R; t.z = r.z + (dz / d) * R; if (t.sp > 9) t.dashT = 0; } });
    s.tanks.forEach((t, i) => {
      if (t.out > 0) return;
      if (!live) { const c = TM.r * 0.6; t.x = clamp(t.x, -TM.hw + c, TM.hw - c); t.z = clamp(t.z, -TM.hd + c, TM.hd - c); const d = Math.hypot(t.x, t.z); if (inHole(s, t.x, t.z, c) && d > 0.01) { t.x *= (TM.hole + c) / d; t.z *= (TM.hole + c) / d; } return; }
      if (onTable(s, t.x, t.z)) return;
      t.out = TM.back; t.falls++; t.edge = t.byT > 1.2 && (t.dashT > 0 || t.cd > TM.dashCd - 0.8);
      const by = t.byT < TM.credit ? t.by : -1; if (by >= 0) { s.tanks[by].off++; s.tanks[by].pts += s.fold > 0 ? 2 : 1; } else t.by = -1;
      s.ev.push({ k: 'fall', i, j: by, x: t.x, y: t.z });
    });
    if (s.t >= TM.secs) s.over = true;
  },
  bot(s, i, skill, r) {
    return think(s, i, skill, r, () => {
      const K = SKILLS[skill], me = s.tanks[i], id = s.players[i].id, M = s.mind[i].m; if (me.out > 0) return { x: 0, y: 0, act: false, alt: false };
      if (!(M.errT > s.t)) { M.errT = s.t + 0.7; M.err = (r() * 2 - 1) * K.aim * 1.6; M.roam = r(); }
      const L = this.lead(s), best = Math.max(...L.filter((_, j) => j !== i));
      // who to shove: near, near an edge, and a little more if they're winning
      let foe = -1, fs = -1e9;
      s.tanks.forEach((t, j) => { if (j === i || t.out > 0 || t.prot > 0.4) return; const d = Math.hypot(t.x - me.x, t.z - me.z), e = Math.min(halfWidth(s) - Math.abs(t.x), TM.hd - Math.abs(t.z)); let v = -d - e * 0.45 + (L[j] === best ? 1.2 : 0); if (id === 'gallow' && L[j] === best) v += 6; if (v > fs) { fs = v; foe = j; } });
      let tx = 0, tz = 0, act = false;
      const look = K.react + 0.22, vx = Math.sin(me.yaw) * me.sp + me.kx, vz = Math.cos(me.yaw) * me.sp + me.kz;
      if (foe >= 0) {
        const t = s.tanks[foe], lead = Math.min(0.5, Math.hypot(t.x - me.x, t.z - me.z) / 12), px = t.x + (Math.sin(t.yaw) * t.sp + t.kx) * lead, pz = t.z + (Math.cos(t.yaw) * t.sp + t.kz) * lead;
        // which way is off? toward the nearest edge from where they are
        const ex = halfWidth(s) - Math.abs(px), ez = TM.hd - Math.abs(pz); let ox = ex < ez ? Math.sign(px) || 1 : 0, oz = ex < ez ? 0 : Math.sign(pz) || 1; const dh = Math.hypot(px, pz); if (s.layout === 'pie' && dh - TM.hole < Math.min(ex, ez)) { ox = -px / dh; oz = -pz / dh; }
        const dx = px - me.x, dz = pz - me.z, d = Math.hypot(dx, dz) || 1, line = (dx * ox + dz * oz) / d;
        if (line > 0.1 || d < 2.8) { tx = dx; tz = dz; } else { tx = px - ox * 3.4 - me.x; tz = pz - oz * 3.4 - me.z; }
        const off = Math.abs(turn(me.yaw, headingOf(dx, dz) + M.err)); const land = 5.4 - K.nerve * 1.4;
        act = s.t > 0.2 && me.cd <= 0 && off < 0.3 && d < 5 && (line > 0.1 || K.nerve < 0.4) && (onTable(s, me.x + Math.sin(me.yaw) * land, me.z + Math.cos(me.yaw) * land) || d < 3.4);
      }
      if (id === 'bramble' && M.roam < 0.22) { tx = Math.sin(s.t * 1.7 + i) * 4; tz = Math.cos(s.t * 1.3) * 4; act = act || M.roam < 0.02; }
      if (foe < 0) { tx = -me.x; tz = -me.z; }
      let a = headingOf(tx, tz) + M.err;
      // the edge: turn back in time (and the braver, the later)
      const mg = 1.1 + (1 - K.nerve) * 0.9, soon = { x: me.x + vx * look, z: me.z + vz * look };
      if (!onTable(s, soon.x, soon.z, mg) && !(act && onTable(s, me.x, me.z, 0.6))) { if (s.layout === 'pie' && Math.hypot(soon.x, soon.z) < TM.hole + mg) { const side = Math.sign(me.x * vz - me.z * vx) || 1; a = headingOf(me.x + me.z * side * -0.8, me.z + me.x * side * 0.8); } else a = headingOf(-me.x * 1.0, -me.z); act = false; }
      if (s.t < 0) return { x: Math.sin(a) * 0.6, y: Math.cos(a) * 0.6, act: false, alt: false };
      const q = { x: Math.sin(a), y: Math.cos(a), act, alt: false }; if (id === 'mortimer') q.y *= 0.15;
      return q;
    });
  },
  lead: (s) => s.tanks.map((t) => t.pts - t.falls),
  done(s) { return s.over ? places(s.tanks.map((t) => (t.pts - t.falls) * 100 + t.off * 10 + t.hits * 0.1), s.seed) : null; },
  cause(s, i) {
    const t = s.tanks[i]; if (!t.falls) return 'You never sent anyone off.';
    if (t.edge) return 'Dashed at the edge.'; if (t.by < 0) return 'Drove off. Nobody helped.';
    return t.behind ? `Turned your back on ${nameOf(s, t.by)}.` : `${nameOf(s, t.by)} had the longer run-up.`.replace('the Painter', 'They');
  },
  tricked: (s, i) => s.over && s.tanks[i].off >= 2 && s.tanks[i].falls === 0,
};
export type { PadInput };

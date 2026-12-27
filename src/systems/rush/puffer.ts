// Hot Pufferfish: PASS. An empty bath house, one very round fish, and nobody wants to be holding him.
import { type MiniGame, type Round, SKILLS, clamp, edges, headingOf, nameOf, places, round, think, turn } from './game';

export const HP = { R: 9, r: 0.62, speed: 6, carry: 6.4, turn: 9.5, range: 9.5, cone: 0.72, fly: 13, fuse: [9, 16] as const, quick: 0.25, bonus: 2, noBack: 1, deal: 2, after: 1.7, lives: 2, duck: 2 };
export interface Bather { x: number; z: number; yaw: number; vx: number; vz: number; lives: number; outAt: number; fumble: number; pops: number; quicks: number; passes: number; from: number; safe: number }
export interface Fish { state: 'deal' | 'held' | 'fly' | 'gone'; who: number; by: number; byT: number; fuse: number; t: number; T: number; x: number; z: number; fx: number; fz: number; quick: boolean }
export interface PufferState extends Round { men: Bather[]; fish: Fish[]; go: number; restT: number; duck: { x: number; z: number }; outs: number }

/** how round he is, 0..1: his size and his hum both follow this, so you can always tell (to a second and a half or so) */
export const swell = (f: Fish) => clamp(1 - f.fuse / HP.fuse[1], 0, 1);
const alive = (s: PufferState) => s.men.map((_, i) => i).filter((i) => s.men[i].lives > 0);
const busy = (s: PufferState, i: number) => s.fish.some((f) => f.state !== 'gone' && f.who === i);
/** who you'd throw to from here: the nearest bather roughly in front of you */
export function aimAt(s: PufferState, i: number, f: Fish): number {
  const me = s.men[i]; let best = -1, bv = 1e9;
  for (const j of alive(s)) { if (j === i || busy(s, j) || (j === f.by && f.byT < HP.noBack)) continue; const t = s.men[j], d = Math.hypot(t.x - me.x, t.z - me.z), a = Math.abs(turn(me.yaw, headingOf(t.x - me.x, t.z - me.z))); if (d > HP.range || a > HP.cone) continue; if (s.layout === 'duck' && blocked(s, me, t)) continue; const v = d * (1 + a * 1.5); if (v < bv) { bv = v; best = j; } }
  return best;
}
/** the big duck is in the way */
function blocked(s: PufferState, a: { x: number; z: number }, b: { x: number; z: number }) { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, k = clamp(((s.duck.x - a.x) * dx + (s.duck.z - a.z) * dz) / L, 0, 1); return Math.hypot(a.x + dx * k - s.duck.x, a.z + dz * k - s.duck.z) < HP.duck * 0.8; }
function send(s: PufferState, f: Fish, to: number) { const a = s.men[f.who], b = s.men[to]; f.fx = a.x; f.fz = a.z; f.by = f.who; f.byT = 0; f.who = to; f.state = 'fly'; f.t = 0; f.T = Math.max(0.32, Math.hypot(b.x - a.x, b.z - a.z) / HP.fly); f.quick = false; a.passes++; }

function dealFish(s: PufferState) {
  const A = alive(s), n = s.go >= 3 && A.length >= 3 ? 2 : 1, pool = A.slice(); s.go++; s.fish = [];
  for (let k = 0; k < n; k++) { const who = pool.splice(Math.floor(s.R() * pool.length), 1)[0]; s.fish.push({ state: 'deal', who, by: -1, byT: 9, fuse: HP.fuse[0] + s.R() * (HP.fuse[1] - HP.fuse[0]) + k * 1.5, t: 0, T: HP.deal, x: 0, z: 0, fx: 0, fz: 0, quick: false }); s.ev.push({ k: 'deal', i: who }); }
}

export const puffer: MiniGame<PufferState> = {
  id: 'puffer', name: 'Hot Pufferfish', verb: 'PASS', secs: 150, layouts: ['bath', 'duck', 'plug'], keys: [['W A S D', 'run'], ['Space', 'throw to who you face']],
  trick: 'Three quick returns in one round.',
  create(seed, layout, players) {
    const s = { ...round(seed, layout, players), men: [], fish: [], go: 0, restT: 0, duck: { x: 0, z: 0 }, outs: 0 } as unknown as PufferState;
    s.men = players.map((_, i) => { const a = Math.PI / 4 + (i * Math.PI) / 2, x = Math.sin(a) * 5.4, z = Math.cos(a) * 5.4; return { x, z, yaw: headingOf(-x, -z), vx: 0, vz: 0, lives: HP.lives, outAt: 0, fumble: 0, pops: 0, quicks: 0, passes: 0, from: -1, safe: 0 }; });
    return s;
  },
  step(s, dt, input) {
    if (s.over) return; const E = edges(s, input); s.t += dt;
    if (s.layout === 'duck') { s.duck.x = Math.sin(s.t * 0.23 + s.seed) * 2.6; s.duck.z = Math.cos(s.t * 0.31 + s.seed) * 2.2; }
    const swirl = s.layout === 'plug' ? 1.5 * clamp(s.t / 4, 0, 1) * (Math.floor(Math.max(0, s.t) / 20) % 2 ? -1 : 1) : 0;
    s.men.forEach((m, i) => {
      if (m.lives <= 0) return; const p = input[i], L = Math.hypot(p.x, p.y), carry = s.fish.some((f) => f.state === 'held' && f.who === i), sp = carry ? HP.carry : HP.speed;
      m.fumble = Math.max(0, m.fumble - dt); m.safe = Math.max(0, m.safe - dt);
      const wx = L > 0.1 ? (p.x / Math.max(1, L)) * sp : 0, wz = L > 0.1 ? (p.y / Math.max(1, L)) * sp : 0, k = Math.min(1, dt * 11); m.vx += (wx - m.vx) * k; m.vz += (wz - m.vz) * k;
      if (L > 0.1) m.yaw += clamp(turn(m.yaw, headingOf(p.x, p.y)), -HP.turn * dt, HP.turn * dt);
      const d0 = Math.hypot(m.x, m.z) || 1; m.x += (m.vx - (m.z / d0) * swirl) * dt; m.z += (m.vz + (m.x / d0) * swirl) * dt;
      const d = Math.hypot(m.x, m.z), lim = HP.R - HP.r; if (d > lim) { m.x *= lim / d; m.z *= lim / d; }
      if (s.layout === 'duck') { const q = Math.hypot(m.x - s.duck.x, m.z - s.duck.z) || 0.01, R = HP.duck + HP.r; if (q < R) { m.x = s.duck.x + ((m.x - s.duck.x) / q) * R; m.z = s.duck.z + ((m.z - s.duck.z) / q) * R; } }
    });
    for (let a = 0; a < s.men.length; a++) for (let b = a + 1; b < s.men.length; b++) { const A = s.men[a], B = s.men[b]; if (A.lives <= 0 || B.lives <= 0) continue; const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 0.01, o = (HP.r * 2 - d) / 2; if (o > 0) { A.x -= (dx / d) * o; A.z -= (dz / d) * o; B.x += (dx / d) * o; B.z += (dz / d) * o; } }
    if (s.t < 0) return;
    if (!s.fish.some((f) => f.state !== 'gone')) {
      if (s.restT > 0) { s.restT -= dt; if (s.restT > 0) return; }
      if (alive(s).length <= 1) { s.over = true; return; }
      dealFish(s);
    }
    for (const f of s.fish) {
      if (f.state === 'gone') continue; const h = s.men[f.who]; f.byT += dt; f.t += dt;
      if (f.state === 'deal') { f.x = h.x; f.z = h.z; if (f.t >= HP.deal) { f.state = 'held'; f.byT = 9; s.ev.push({ k: 'catch', i: f.who, x: h.x, y: h.z }); } continue; }
      f.fuse -= dt; if (s.t > 125) f.fuse = Math.min(f.fuse, 3);
      if (f.state === 'fly') {
        const left = f.T - f.t; if (E[f.who].act) { if (left <= HP.quick) f.quick = true; else h.fumble = 0.4; }
        const k = clamp(f.t / f.T, 0, 1); f.x = f.fx + (h.x - f.fx) * k; f.z = f.fz + (h.z - f.fz) * k; if (k < 1) continue;
        if (f.quick && h.fumble <= 0 && f.fuse > 0 && s.men[f.by].lives > 0 && !s.fish.some((q) => q !== f && q.state !== 'gone' && q.who === f.by)) { h.quicks++; f.fuse = Math.min(HP.fuse[1], f.fuse + HP.bonus); const to = f.by; s.ev.push({ k: 'quick', i: f.who, j: to, x: h.x, y: h.z }); send(s, f, to); f.byT = HP.noBack; continue; }
        f.state = 'held'; s.ev.push({ k: 'catch', i: f.who, j: f.by, x: h.x, y: h.z });
      } else {
        f.x = h.x; f.z = h.z;
        if (E[f.who].act && h.fumble <= 0) { const to = aimAt(s, f.who, f); if (to >= 0) { s.ev.push({ k: 'throw', i: f.who, j: to, x: h.x, y: h.z }); send(s, f, to); continue; } s.ev.push({ k: 'nobody', i: f.who }); }
      }
      if (f.state === 'held' && f.fuse <= 0) {
        f.state = 'gone'; h.lives--; h.pops++; h.from = f.by; s.ev.push({ k: 'pop', i: f.who, j: f.by, x: h.x, y: h.z });
        if (h.lives <= 0) { h.outAt = s.t + s.outs++ * 1e-3; s.ev.push({ k: 'out', i: f.who, x: h.x, y: h.z }); }
        s.men.forEach((m, j) => { if (j === f.who || m.lives <= 0) return; const dx = m.x - h.x, dz = m.z - h.z, d = Math.hypot(dx, dz) || 1; if (d < 4) { m.vx += (dx / d) * 11; m.vz += (dz / d) * 11; } });
        if (alive(s).length <= 1) for (const q of s.fish) q.state = 'gone';
        if (!s.fish.some((q) => q.state !== 'gone')) s.restT = HP.after;
      }
    }
  },
  bot(s, i, skill, r) {
    return think(s, i, skill, r, () => {
      const K = SKILLS[skill], me = s.men[i], id = s.players[i].id, M = s.mind[i].m, stop = { x: 0, y: 0, act: false, alt: false }; if (me.lives <= 0) return stop;
      if (!(M.t0 > s.t)) { M.t0 = s.t + 0.6; M.err = (r() * 2 - 1) * K.aim * 1.8; M.w = r() * 6.28; }
      const mine = s.fish.find((f) => f.state !== 'gone' && f.who === i), go = (x: number, z: number, act = false) => { const a = headingOf(x, z) + M.err; let q = { x: Math.sin(a), y: Math.cos(a), act, alt: false }; if (id === 'mortimer') q = { ...q, y: q.y * 0.25 }; return q; };
      if (mine) {
        if (mine.state === 'fly') { // a quick return, if they dare: press as it lands
          const left = mine.T - mine.t - K.react; if (M.fk !== mine.fx * 31 + s.go) { M.fk = mine.fx * 31 + s.go; M.dare = r() < { gentle: 0.05, even: 0.16, sharp: 0.34 }[skill] ? 1 : 0; }
          return { ...stop, x: Math.sin(M.w) * 0.4, y: Math.cos(M.w) * 0.4, act: M.dare > 0 && left > -0.08 && left < 0.22 };
        }
        const held = mine.by * 1000 + s.go + me.passes * 0.01; if (M.hk !== held) { M.hk = held; M.keep = 0.6 + r() * 1.2 + (K.nerve - 0.2) * 1.5; M.guess = (r() * 2 - 1) * 1.5 * (1.15 - K.nerve); }
        const left = mine.fuse + M.guess, hold = left > M.keep + 2.2 * K.nerve + 1.4 && K.nerve > 0.4 && r() > 0.12;
        let foe = -1, fv = 1e9; for (const j of alive(s)) { if (j === i || busy(s, j) || (j === mine.by && mine.byT < HP.noBack - 0.2)) continue; const t = s.men[j], v = Math.hypot(t.x - me.x, t.z - me.z) + (s.layout === 'duck' && blocked(s, me, t) ? 5 : 0) - t.lives * 0.8; if (v < fv) { fv = v; foe = j; } }
        if (foe < 0) return go(-me.x, -me.z); const t = s.men[foe], dx = t.x + t.vx * 0.2 - me.x, dz = t.z + t.vz * 0.2 - me.z;
        const can = aimAt(s, i, mine) >= 0; if (id === 'bramble' && !M['fg' + s.go] && r() < 0.1) { M['fg' + s.go] = 1; M.dream = s.t + 1.4; } if (M.dream > s.t) return { ...stop, x: Math.sin(M.w) * 0.5, y: Math.cos(M.w) * 0.5 }; // forgets she's holding him
        return go(dx, dz, can && !hold && Math.floor(s.t * 5) % 2 === 0);
      }
      // keep away from whoever has him, along the wall if there's no other way
      let ax = 0, az = 0; for (const f of s.fish) if (f.state !== 'gone') { const h = s.men[f.who], dx = me.x - h.x, dz = me.z - h.z, d = Math.hypot(dx, dz) || 1, k = 14 / (d * d + 1); ax += (dx / d) * k; az += (dz / d) * k; }
      const d = Math.hypot(me.x, me.z), wall = Math.max(0, d - 5.5) * 0.22; ax -= (me.x / (d || 1)) * wall; az -= (me.z / (d || 1)) * wall; const side = Math.sin(M.w) > 0 ? 1 : -1; if (d > 6) { ax += (-me.z / d) * side * 0.35; az += (me.x / d) * side * 0.35; }
      ax += Math.sin(M.w) * 0.2; az += Math.cos(M.w) * 0.2; if (Math.hypot(ax, az) < 0.22) return stop; return go(ax, az);
    });
  },
  lead: (s) => s.men.map((m) => (m.lives > 0 ? 1000 + m.lives * 100 : m.outAt)),
  done(s) { return s.over ? places(s.men.map((m) => (m.lives > 0 ? 1e4 + m.lives : m.outAt)), s.seed) : null; },
  cause(s, i) { const m = s.men[i]; if (!m.pops) return 'Nobody blew up. Suspicious.'; if (m.from < 0) return 'You never let him go.'; return m.passes ? `${nameOf(s, m.from)} kept him until the end.`.replace(/^./, (c) => c.toUpperCase()) : 'You held him too long.'; },
  tricked: (s, i) => s.men[i].quicks >= 3,
};

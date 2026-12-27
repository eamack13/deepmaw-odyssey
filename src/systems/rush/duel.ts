// Bridge Duel: WAIT. Umbrellas on a plank over the canal. Everybody meets everybody once, best of five strikes.
import { type MiniGame, type Round, SKILLS, clamp, edges, nameOf, places, round, think } from './game';

export const BD = { gap: 1.6, step: 0.55, stepT: 0.16, stepCd: 0.24, reach: 1.95, near: 1.05, knock: 1.2, half: 3.6, windup: 0.12, open: 0.5, guardMax: 1.2, wait: [1.4, 4.0] as const, late: 2.6, rest: 1.0, turnover: 2.6, need: 3, creak: 24 };
export type Pose = 'ready' | 'windup' | 'open' | 'guard' | 'hurt' | 'stumble' | 'fall' | 'won';
/** x runs along the plank from its middle; the left fencer faces +x */
export interface Fencer { seat: number; x: number; from: number; to: number; stT: number; cd: number; pose: Pose; poseT: number; guardT: number; tired: number }
export interface Bout { f: [Fencer, Fencer]; hits: [number, number]; /** seconds since the lamp began to warm; negative while they rest */ t: number; green: number; over: number; winner: number; no: number; lastPose: string }
export interface DuelState extends Round { stage: number; bouts: [Bout, Bout]; breakT: number; wins: number[]; hits: number[]; taken: number[]; early: number[]; blocked: number[]; early1: number[]; lost: string[] }

const PAIRS: [[number, number], [number, number]][] = [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]]];
const wet = (s: DuelState) => s.layout === 'wet', gapOf = (s: DuelState) => (s.layout === 'rope' ? 2.35 : BD.gap);
/** the lamp: 0 dark, 1 amber, 2 amber again, 3 green */
export const lampOf = (b: Bout) => (b.over || b.t < 0 ? 0 : b.t >= b.green ? 3 : b.t >= b.green * 0.5 ? 2 : 1);

function stand(s: DuelState, b: Bout) { // the plank moves under whoever is winning: the loser backs toward the edge and the other steps up
  const c = (b.hits[0] - b.hits[1]) * BD.knock, g = gapOf(s) / 2;
  b.f.forEach((f, k) => { f.x = clamp(c + (k ? g : -g), -BD.half + 0.2, BD.half - 0.2); f.stT = 0; f.pose = 'ready'; f.poseT = 0; f.guardT = 0; f.cd = 0; f.tired = 0; });
}
function deal(s: DuelState, b: Bout, rest: number) { b.t = -rest; b.no++; b.green = BD.wait[0] + s.R() * (BD.wait[1] - BD.wait[0]); }
function bout(s: DuelState, p: [number, number], first: boolean): Bout {
  const f = (seat: number): Fencer => ({ seat, x: 0, from: 0, to: 0, stT: 0, cd: 0, pose: 'ready', poseT: 0, guardT: 0, tired: 0 });
  const b: Bout = { f: [f(p[0]), f(p[1])], hits: [0, 0], t: 0, green: 0, over: 0, winner: -1, no: 0, lastPose: '' }; stand(s, b); deal(s, b, first ? 0.4 : 1.2); return b;
}
function point(s: DuelState, bi: number, k: number, how: string) { // fencer k wins the exchange
  const b = s.bouts[bi], w = b.f[k], l = b.f[1 - k]; b.hits[k]++; s.hits[w.seat]++; s.taken[l.seat]++;
  if (how !== 'early') { w.pose = 'won'; w.poseT = 0; } b.lastPose = how;
  if (b.hits[k] >= BD.need) { b.over = 0.001; b.winner = w.seat; s.wins[w.seat]++; s.lost[l.seat] = how; l.pose = 'fall'; l.poseT = 0; s.ev.push({ k: 'fall', i: l.seat, j: w.seat, x: l.x, y: bi }); }
  else { l.pose = how === 'early' ? 'stumble' : 'hurt'; l.poseT = 0; s.ev.push({ k: how === 'early' ? 'early' : 'hit', i: w.seat, j: l.seat, x: l.x, y: bi }); }
}

export const duel: MiniGame<DuelState> = {
  id: 'duel', name: 'Bridge Duel', verb: 'WAIT', secs: 150, layouts: ['plank', 'wet', 'rope'], keys: [['Space', 'strike'], ['E', 'guard'], ['A D', 'step']],
  trick: 'Win a duel by letting them fall.',
  create(seed, layout, players) {
    const z = () => players.map(() => 0), s = { ...round(seed, layout, players), stage: 0, breakT: 0, wins: z(), hits: z(), taken: z(), early: z(), blocked: z(), early1: z(), lost: players.map(() => '') } as unknown as DuelState;
    s.bouts = [bout(s, PAIRS[0][0], true), bout(s, PAIRS[0][1], true)]; return s;
  },
  step(s, dt, input) {
    if (s.over) return; const E = edges(s, input); s.t += dt; const live = s.t >= 0;
    s.bouts.forEach((b, bi) => {
      const [A, B] = b.f; if (b.over) b.over += dt;
      b.f.forEach((f) => { f.poseT += dt; });
      if (b.over) return;
      if (live) { const was = lampOf(b); b.t += dt; const now = lampOf(b); if (now !== was && now) s.ev.push({ k: now === 3 ? 'green' : 'amber', i: -1, y: bi }); }
      const running = b.t >= 0, settled = b.f.some((f) => f.pose === 'hurt' || f.pose === 'stumble' || f.pose === 'won');
      if (settled) { if (Math.max(A.poseT, B.poseT) > 0 && Math.min(A.poseT, B.poseT) >= 0.75) { stand(s, b); deal(s, b, BD.rest - 0.5); } else return; }
      if (b.t > b.green + BD.late) { stand(s, b); deal(s, b, 0.6); return; } // nobody dared
      b.f.forEach((f, k) => {
        const p = input[f.seat], e = E[f.seat], dir = k ? -1 : 1, other = b.f[1 - k];
        f.cd = Math.max(0, f.cd - dt); f.tired = Math.max(0, f.tired - dt);
        if (f.stT > 0) { f.stT = Math.max(0, f.stT - dt); f.x = f.to + (f.from - f.to) * (f.stT / BD.stepT); }
        if (f.pose === 'open') { if (f.poseT >= BD.open) f.pose = 'ready'; else return; }
        if (f.pose === 'windup') return;
        if (p.alt && f.tired <= 0) { if (f.pose !== 'guard') { f.pose = 'guard'; f.poseT = 0; f.guardT = 0; s.ev.push({ k: 'guard', i: f.seat, y: bi }); } f.guardT += dt; if (f.guardT > BD.guardMax) { f.pose = 'ready'; f.tired = 0.7; } }
        else if (f.pose === 'guard') { f.pose = 'ready'; f.tired = Math.max(f.tired, 0.18); }
        if (e.act) { f.pose = 'windup'; f.poseT = 0; return; }
        if (p.x && f.cd <= 0 && f.stT <= 0 && f.pose === 'ready') {
          const d = Math.sign(p.x) * BD.step * (wet(s) ? 1.6 : 1), lim = BD.half - 0.15; let to = clamp(f.x + d, -lim, lim);
          if ((other.x - to) * dir < BD.near) to = other.x - dir * BD.near; if (Math.abs(to - f.x) > 0.05) { f.from = f.x; f.to = to; f.stT = BD.stepT; f.cd = BD.stepCd; s.ev.push({ k: 'step', i: f.seat, y: bi }); }
        }
      });
      if (!live) { b.f.forEach((f) => { if (f.pose === 'windup' && f.poseT >= BD.windup) f.pose = 'ready'; }); return; }
      // strikes land, both at once if they're that close
      const hit = b.f.map((f) => f.pose === 'windup' && f.poseT >= BD.windup), early = b.t < b.green;
      if (!hit[0] && !hit[1]) return;
      if (early) { // before the green: the striker trips over their own nerves
        const k = hit[0] && hit[1] ? (s.R() < 0.5 ? 0 : 1) : hit[0] ? 0 : 1; if (!running) { b.f[k].pose = 'open'; b.f[k].poseT = 0.2; return; }
        s.early[b.f[k].seat]++; point(s, bi, 1 - k, 'early'); return;
      }
      if (hit[0] && hit[1]) { s.ev.push({ k: 'clash', i: A.seat, j: B.seat, y: bi }); b.f.forEach((f) => { f.pose = 'open'; f.poseT = BD.open - 0.3; }); return; }
      const k = hit[0] ? 0 : 1, f = b.f[k], o = b.f[1 - k];
      if (Math.abs(o.x - f.x) > BD.reach) { f.pose = 'open'; f.poseT = 0.12; s.ev.push({ k: 'miss', i: f.seat, y: bi }); return; }
      if (o.pose === 'guard') { f.pose = 'open'; f.poseT = 0; o.tired = 0; s.blocked[o.seat]++; s.ev.push({ k: 'block', i: o.seat, j: f.seat, y: bi }); return; }
      point(s, bi, k, o.pose === 'open' ? 'open' : 'slow');
    });
    if (s.bouts.every((b) => b.over > 0.9)) { s.breakT += dt; if (s.breakT > BD.turnover - 0.9) { s.breakT = 0; if (s.stage >= 2) s.over = true; else { s.stage++; const p = PAIRS[s.stage]; s.bouts = [bout(s, p[0], false), bout(s, p[1], false)]; s.ev.push({ k: 'next', i: s.stage }); } } }
  },
  bot(s, i, skill, r) {
    const K = SKILLS[skill], M = s.mind[i].m, id = s.players[i].id, bi = s.bouts[0].f.some((f) => f.seat === i) ? 0 : 1, b = s.bouts[bi], k = b.f[0].seat === i ? 0 : 1, me = b.f[k], foe = b.f[1 - k], dir = k ? -1 : 1, none = { x: 0, y: 0, act: false, alt: false };
    if (b.over || s.t < 0) return none;
    const key = s.stage * 100 + b.no;
    if (M.key !== key) { // one plan for each lighting of the lamp
      M.key = key; const u = r(); M.sawT = -1; M.fired = 0;
      const jump = { gentle: 0.17, even: 0.11, sharp: 0.06 }[skill] + (id === 'cassius' ? 0.05 : 0) + (M.taunt ? 0.6 : 0); M.taunt = 0;
      M.plan = u < jump ? 1 : u < jump + 0.1 + K.nerve * 0.16 ? 2 : 0; // 1: too soon · 2: guard first, strike the opening · 0: wait and strike
      if (id === 'bramble' && r() < 0.08) M.plan = 1; if (id === 'harrow') M.plan = r() < 0.6 ? 2 : 0;
      M.when = b.green * (0.45 + r() * 0.5); M.gAt = BD.wait[0] + r() * 1.7; M.delay = K.react * (0.78 + r() * 0.5) + (id === 'pip' && b.lastPose === 'early' ? 0.12 : 0); M.pre = r();
    }
    if (b.t < 0) return none;
    const gap = Math.abs(foe.x - me.x), p = { ...none };
    if (gap > BD.reach - 0.1 && b.t > 0.25 + M.pre * 0.5) p.x = me.cd > 0 ? 0 : dir; // close enough to strike
    if (M.plan === 1 && b.t > M.when) { p.act = !M.fired; M.fired = 1; return p; }
    const lit = b.t >= b.green; if (lit && M.sawT < 0) M.sawT = b.t;
    const seen = lit && b.t - M.sawT >= M.delay; if (!seen) { if (M.plan === 2) p.alt = b.t > M.gAt && b.t < M.gAt + 1.1; return p; }
    if (M.plan === 2 && me.pose === 'guard' && foe.pose !== 'open' && me.guardT < 1.0) { p.alt = true; return p; }
    if (foe.pose === 'guard' && (M.holdG ??= r()) < 0.35 + K.nerve * 0.6 && gap < BD.reach + 0.5) { p.x = 0; return p; } // wait for the umbrella to drop
    M.holdG = r(); if (gap <= BD.reach) { M.tick = (M.tick ?? 0) + 1; p.act = M.tick % 8 === 0 || !M.fired; M.fired = 1; }
    return p;
  },
  lead: (s) => s.wins.map((w, i) => w * 10 + s.hits[i] - s.taken[i]),
  done(s) { return s.over ? places(s.wins.map((w, i) => w * 100 + s.hits[i] - s.taken[i]), s.seed) : null; },
  cause(s, i) {
    const h = s.lost[i], who = s.players.map((_, j) => j).filter((j) => j !== i).sort((a, b) => s.wins[b] - s.wins[a])[0];
    if (!h) return 'Fewer clean strikes. That’s all.'; if (s.early[i] >= 2 || h === 'early') return 'Struck before the green.'; if (h === 'open') return 'You struck an umbrella.'; return `${nameOf(s, who)} saw it first.`.replace(/^./, (c) => c.toUpperCase());
  },
  tricked: (s, i) => s.lost.some((h, j) => j !== i && h === 'early' && met(s, i, j)),
};
/** did i beat j? (each pair meets once; the loser remembers how) */
function met(s: DuelState, i: number, j: number) { return s.wins[i] > 0 && s.beat?.[j] === i; }
declare module './duel' { interface DuelState { beat?: Record<number, number> } }

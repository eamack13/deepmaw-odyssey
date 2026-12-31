// One light commander for each side. Every three seconds it looks at the fight and hands out jobs: some keep heads down
// from cover, one or two go round the side once the others are shooting, some hold their ground, the rest go where the
// line is thin. It also says how many may fire at the player at once, and calls everyone back when half of them are gone.
import type { Battle3D, Unit } from '../battle';

export type Job = 'base' | 'flank' | 'hold' | 'reserve';
/** the plain facts of one crew, so the jobs can be handed out (and tested) without a battle */
export interface Hand { id: number; kind: string; d: number; holds: boolean; ready: boolean; hurt: boolean; job: Job; onPlayer: boolean }
/** at most this many aim at the player at once: easy, normal, hard */
export const GUNS_ON_PLAYER = [2, 3, 4];
const FLANKS = ['crab', 'minnow', 'squid'], BASE = ['eel', 'gallow', 'squid', 'crab', 'minnow'];
export function handOut(H: Hand[]): Map<number, Job> {
  const out = new Map<number, Job>(), free = H.filter((h) => { if (h.holds) out.set(h.id, 'hold'); return !h.holds; }).sort((a, b) => a.d - b.d), close = (h: Hand) => h.d < (h.job === 'flank' ? 720 : 520), near = free.filter(close); for (const h of free) if (!close(h)) out.set(h.id, 'reserve');
  if (near.length < 2) { for (const h of near) out.set(h.id, 'base'); return out; }
  const set = H.some((h) => h.ready && h.job !== 'flank'), many = near.length < 3 ? 1 : Math.min(2, Math.floor(near.length / 2)); // nobody goes round until somebody is shooting
  for (const h of near) if (h.job === 'flank' && !h.hurt && [...out.values()].filter((j) => j === 'flank').length < 2) out.set(h.id, 'flank'); // one already on its way round goes on
  if (set) for (const h of [...near].sort((a, b) => (b.job === 'flank' ? 1 : 0) - (a.job === 'flank' ? 1 : 0) || FLANKS.indexOf(a.kind) - FLANKS.indexOf(b.kind))) if (!out.has(h.id) && [...out.values()].filter((j) => j === 'flank').length < many && FLANKS.includes(h.kind) && !h.hurt) out.set(h.id, 'flank');
  const rest = near.filter((h) => !out.has(h.id)).sort((a, b) => BASE.indexOf(a.kind) - BASE.indexOf(b.kind)); rest.forEach((h, i) => out.set(h.id, i < 3 ? 'base' : 'reserve')); return out;
}
export class Commander {
  /** in a push the quick ones go right in and take the ground; between pushes everyone shoots from cover */ push = true; private turnAt = 0;
  private next = 0; private most = 0; /** until when everyone falls back to gather themselves */ regroup = 0; private quiet = 0; allowed = new Set<number>();
  constructor(readonly team: 0 | 1) { this.next = team * 1.5; }
  tick(b: Battle3D) {
    if (b.t < this.next) return; this.next = b.t + 3; const L = b.units.filter((u) => u.alive && u.team === this.team && !u.player && !u.truck && !u.tame && !u.parked && !u.hulk && !u.quarter && u.st.role !== 'flak' && u.st.role !== 'artillery');
    // green crews gather themselves for longer between pushes than they push
    if (b.t > this.turnAt) { this.push = !this.push; const g = L.length ? b.grade(L[0]) : 1; this.turnAt = b.t + (this.push ? [18, 26, 32] : [26, 13, 8])[g]; if (this.push) { const u = L.find((x) => x.ai.spot && x.ai.target); if (u) b.shout(u, ['Now! All together!', 'In we go!'][Math.floor(b.t) % 2]); } }
    this.most = Math.max(this.most, L.length); const H: Hand[] = L.map((u) => ({ id: u.id, kind: u.kind, d: u.ai.target ? b.unitPos(u.ai.target).distanceTo(b.unitPos(u)) : 999, holds: !!u.ai.hold || !!u.ace, ready: u.ai.state === 'fight' || u.ai.state === 'snipe' || u.ai.state === 'behind cover', hurt: u.hp < u.maxHp * 0.35, job: u.ai.job, onPlayer: !!u.ai.target?.player }));
    const J = handOut(H); for (const u of L) { const j = J.get(u.id) ?? 'reserve'; if (j === 'flank' && u.ai.job !== 'flank') { u.ai.flankT = b.t; u.ai.spot = null; b.shout(u, ['Going round!', 'I’ll take his side!', 'Round the side!'][u.id % 3]); } u.ai.job = j; }
    // half of them gone: the rest pull back once, gather, and come on again
    if (this.most >= 4 && L.length <= this.most / 2 && b.t > this.quiet) { this.regroup = b.t + 14; this.quiet = b.t + 60; this.most = L.length; const u = L.find((x) => x.ai.target); if (u) b.shout(u, 'Back! Back to the others!'); }
    if (this.team === 1 && b.player) { // the nearest few that can see you may fire; the others move, or find something else to shoot at
      const all = GUNS_ON_PLAYER[L.length ? Math.max(...L.map((u) => b.grade(u))) : 1], most = b.def?.kind === 'train' ? all - 1 : all /* you have a train to stop */, on = L.filter((u) => { const m = u.ai.mem.get(b.player.id); return u.ai.target?.player || (!!m && b.t - m.t < 6 && b.unitPos(u).distanceTo(b.unitPos(b.player)) < 800); }).sort((x, y) => (this.allowed.has(y.id) ? 60 : 0) - (this.allowed.has(x.id) ? 60 : 0) + b.unitPos(x).distanceTo(b.unitPos(b.player)) - b.unitPos(y).distanceTo(b.unitPos(b.player))); this.allowed = new Set(on.slice(0, most).map((u) => u.id));
    }
  }
  /** may this crew fire at the player just now? Anyone he drives right up to may */
  may(u: Unit, d: number) { return u.team === 0 || d < 70 || !!u.ace || u.st.role === 'boss' || this.allowed.has(u.id); }
}

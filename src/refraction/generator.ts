// The generator (docs/worlds/refraction.md, 8.2): what the three open panes of the Fourteenfold Window show. Pure: the same save
// always sees the same three Facets, however often it looks.
import type { GameState, WorldId } from '../state/gamestate';
import { TRAIT_KEYS } from '../state/gamestate';
import { hashString, mulberry32, pickR } from '../engine/rng';
import type { Atmos, FacetPlan } from './plan';
import { AXES, FRAMES, FRAME_IDS, MISSING } from './frames';
import { ANOMALIES, BENDS } from './bends';
import { LIVE, MUT, clash, type MutWorld } from './mutators';

export const DEEP_IDS = ['shallows', 'reef', 'kelp', 'twilight', 'midnight', 'ancient'];
export const PANES = 3;
/** Lamps in a later Facet: five groups, by any mix of worlds' Light. The aim alone gives all of it. */
export const POOLED = [6, 14, 22, 31, 40];

const shuffle = <T>(R: () => number, a: readonly T[]) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
/** the mutator world a WorldId's share of play counts for */
const PLAYED: [MutWorld, WorldId][] = [['deep', 'deep'], ['skyward', 'skyward'], ['nests', 'skyward'], ['irontide', 'irontide'], ['grotto', 'grotto'], ['armada', 'armada'], ['smallworld', 'smallworld'], ['nexus', 'nexus']];

/** Can the aim be met without what's missing? (Each frame lists what its aim needs; a mutator can contradict a missing thing too.) */
export function aimOk(p: Pick<FacetPlan, 'frame' | 'missing' | 'muts'>): boolean {
  const m = MISSING[p.missing]; return FRAMES[p.frame].missing.includes(p.missing) && !m.not?.some((id) => p.muts.includes(id));
}
export function facetSeed(s: GameState): number {
  const tr = [...TRAIT_KEYS].sort((a, b) => Math.abs(s.traits[b]) - Math.abs(s.traits[a])).slice(0, 2).map((k) => k + Math.sign(s.traits[k])).join();
  return hashString([s.odyssey.name, s.portrait.seed, s.loops + 2, tr, s.portrait.history.slice(-5).join()].join('|'));
}

export interface Pool { frames: string[]; muts: string[] }
export const LIVE_POOL: Pool = { frames: FRAME_IDS.filter((f) => FRAMES[f].ready), muts: LIVE };

/** Three panes to choose from. */
export function planFacets(s: GameState, pool: Pool = LIVE_POOL): FacetPlan[] {
  const n = s.loops + 2, seed0 = facetSeed(s), R0 = mulberry32(seed0), rf = s.refraction;
  // the bag: no frame comes back until every one has been. When fewer than three are left, the panes offer the same ones at different prices.
  const round = rf.frames.length % pool.frames.length, used = round ? rf.frames.slice(-round) : [];
  let bag = n === 2 && pool.frames.includes('return') ? ['return'] : shuffle(R0, pool.frames.filter((f) => !used.includes(f)));
  if (!bag.length) bag = shuffle(R0, pool.frames);
  const hung = rf.hung, last = rf.past[rf.past.length - 1], out: FacetPlan[] = [];
  for (let pane = 0; pane < PANES; pane++) {
    let plan: FacetPlan | null = null;
    for (let tries = 0; tries <= 20 && !plan; tries++) {
      const seed = (seed0 + pane * 7919 + tries) >>> 0, R = mulberry32(seed), frame = bag[pane % bag.length], F = FRAMES[frame];
      // the verb: one you've never had, else the one longest ago; neighbouring panes of one frame offer different ones
      const fresh = F.verbs.filter((v) => !rf.verbs.includes(v)), byAge = [...F.verbs].sort((a, b) => rf.verbs.lastIndexOf(a) - rf.verbs.lastIndexOf(b));
      const verbs = fresh.length ? shuffle(mulberry32(seed0), fresh) : byAge.slice(0, 1), verb = verbs[Math.floor(pane / bag.length) % verbs.length];
      const miss = F.missing.filter((m) => m !== last?.missing), missing = pickR(R, miss.length ? miss : F.missing);
      const muts = dealMuts(s, R, pool.muts.filter((id) => !MISSING[missing].not?.includes(id)), n, F.worlds), atmos = dealAtmos(R, last?.atmos ?? null, F.atmos);
      if (aimOk({ frame, missing, muts }) && !hung.some((h) => h === missing) || tries === 20)
        plan = { n, seed, frame, verb, missing, muts, atmos, chunks: Object.fromEntries(DEEP_IDS.map((id) => [id, Math.floor(R() * 2 ** 31)])), bends: ([0, 1, 2] as const).map((c) => dealBend(R, c, rf.eras)), anomaly: null };
      if (plan && R() < 0.35) { const left = Object.keys(ANOMALIES).filter((a) => !rf.anomalies.includes(a)); if (left.length) plan.anomaly = pickR(R, left); }
    }
    out.push(plan!);
  }
  return out;
}

function dealBend(R: () => number, col: 0 | 1 | 2, eras: Record<string, string>) { return pickR(R, BENDS.filter((b) => b.col === col && (b.id !== 'keeper-home' || Object.keys(eras).length >= 4))).id; }

export const mutCount = (n: number) => 2 + (n >= 4 ? 1 : 0) + (n >= 8 ? 1 : 0);
function dealMuts(s: GameState, R: () => number, pool: string[], n: number, worlds: WorldId[]): string[] {
  const t = s.time.byWorld, recent = new Set(s.refraction.past.slice(-3).flatMap((p) => p.muts || [])), has = (w: MutWorld) => pool.some((id) => MUT[id].world === w);
  const rank = PLAYED.filter(([w]) => has(w)).sort((a, b) => (t[b[1]] || 0) - (t[a[1]] || 0)), most = rank[0]?.[0], least = rank[rank.length - 1]?.[0], out: string[] = [];
  const draw = (only?: MutWorld) => {
    const w = pool.map((id) => { const m = MUT[id]; if ((only && m.world !== only) || out.some((o) => clash(MUT[o], m))) return 0; return (recent.has(id) ? 0.0001 : 1) * (PLAYED.some(([mw, wid]) => mw === m.world && worlds.includes(wid)) ? 3 : 1); });
    let sum = w.reduce((a, b) => a + b, 0); if (!sum) return;
    sum *= R(); for (let i = 0; i < w.length; i++) { sum -= w[i]; if (w[i] && sum <= 0) { out.push(pool[i]); return; } }
  };
  draw(most); draw(least); for (let g = 0; out.length < mutCount(n) && g < 20; g++) draw();
  return out;
}
function dealAtmos(R: () => number, last: Atmos | null, fixed: Partial<Atmos> = {}): Atmos {
  const one = (k: keyof typeof AXES) => { const f = fixed[k as keyof Atmos]; if (f && f !== last?.[k]) return f; const a = (AXES[k] as readonly string[]).filter((x) => x !== last?.[k]); return pickR(R, a); };
  return { palette: one('palette'), hour: one('hour'), weather: one('weather'), light: one('light'), mode: one('mode'), grain: one('grain') };
}

// The Rush: what every game in the fairground has in common (docs/worlds/rush.md, sections 7 and 12).
// Each game is a pure simulation: a fixed step, a seed, no DOM and no Math.random. Bots press the same buttons you do.
import { mulberry32 } from '../../engine/rng';

export type Skill = 'gentle' | 'even' | 'sharp';
/** all that separates one level from the next: seconds to react, aim error (radians), and nerve (how long they hold on) */
export const SKILLS: Record<Skill, { react: number; aim: number; nerve: number }> = {
  gentle: { react: 0.45, aim: 0.244, nerve: 0.2 }, even: { react: 0.3, aim: 0.14, nerve: 0.5 }, sharp: { react: 0.18, aim: 0.07, nerve: 0.85 },
};
/** x: right, y: toward the camera (S), each -1..1; act: Space or click; alt: E; px/py: the pointer over a canvas, 0..1; pick: a colour */
export interface PadInput { x: number; y: number; act: boolean; alt: boolean; hat?: boolean; px?: number; py?: number; pick?: number }
export const IDLE: PadInput = { x: 0, y: 0, act: false, alt: false };
export interface PlayerDef { id: string; you?: boolean }
/** something that happened this step: the view turns it into sound, dust and shouting */
export interface Ev { k: string; i: number; j?: number; x?: number; y?: number; v?: number }

export interface Round {
  /** starts at -COUNT: you can already move while it counts down (P1) */
  t: number; seed: number; layout: string; players: PlayerDef[]; ev: Ev[]; over: boolean;
  R: () => number; mind: Mind[]; was: { act: boolean; alt: boolean; x: number }[];
}
export const COUNT = 3, DT = 1 / 60;

export interface MiniGame<S extends Round = Round> {
  id: string; name: string; verb: string;
  /** the longest a round can last */
  secs: number; layouts: string[]; keys: [string, string][];
  /** the thing nobody asks you to do */
  trick: string;
  create(seed: number, layout: string, players: PlayerDef[]): S;
  step(s: S, dt: number, input: PadInput[]): void;
  bot(s: S, i: number, skill: Skill, r: () => number): PadInput;
  /** places by seat (1 = first), once the round is over */
  done(s: S): number[] | null;
  /** how each seat is doing now: higher is better */
  lead(s: S): number[];
  /** why this seat didn't win, in six words or fewer */
  cause(s: S, i: number): string;
  tricked(s: S, i: number): boolean;
}

export function round(seed: number, layout: string, players: PlayerDef[]): Round {
  return { t: -COUNT, seed, layout, players, ev: [], over: false, R: mulberry32(seed ^ 0x5bd1e995), mind: players.map(() => ({ q: [], out: IDLE, next: -COUNT - 1, m: {} })), was: players.map(() => ({ act: false, alt: false, x: 0 })) };
}
/** true on the step a key goes down */
export function edges(s: Round, input: PadInput[]) {
  return input.map((p, i) => { const w = s.was[i], e = { act: p.act && !w.act, alt: p.alt && !w.alt, x: Math.sign(p.x) !== w.x ? Math.sign(p.x) : 0 }; s.was[i] = { act: p.act, alt: p.alt, x: Math.sign(p.x) }; return e; });
}

/** a bot's head: what it decided is only done `react` seconds later */
export interface Mind { q: { at: number; p: PadInput }[]; out: PadInput; next: number; m: Record<string, number> }
export function think(s: Round, i: number, skill: Skill, r: () => number, decide: () => PadInput, every = 0.1): PadInput {
  const M = s.mind[i];
  if (s.t >= M.next) { M.next = s.t + every; M.q.push({ at: s.t + SKILLS[skill].react * (0.8 + r() * 0.4), p: decide() }); }
  while (M.q.length && M.q[0].at <= s.t) M.out = M.q.shift()!.p;
  return M.out;
}

/** places from scores: more is better; `seed` breaks a dead heat the same way every time */
export function places(score: number[], seed: number): number[] {
  const R = mulberry32(seed ^ 0x1b873593), tie = score.map(() => R());
  const order = score.map((_, i) => i).sort((a, b) => score[b] - score[a] || tie[a] - tie[b]), out: number[] = [];
  order.forEach((i, k) => { out[i] = k + 1; });
  return out;
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** the smallest turn from a to b */
export const turn = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
/** a heading (0 = +z, toward the camera) from a direction */
export const headingOf = (x: number, z: number) => Math.atan2(x, z);
export const NAMES: Record<string, string> = { you: 'you', cassius: 'Cass', gallow: 'Gallow', pip: 'Pip', bramble: 'Bramble', harrow: 'Harrow', fennimore: 'Fennimore', mortimer: 'Mortimer', painter: 'the Painter' };
export const nameOf = (s: Round, i: number) => NAMES[s.players[i]?.id] ?? 'Somebody';

/** play a whole round with bots only (tests, and the seats of people who aren't here) */
export function autoplay<S extends Round>(g: MiniGame<S>, seed: number, layout: string, players: PlayerDef[], skill: Skill[], watch?: (s: S) => void): S {
  const s = g.create(seed, layout, players), r = mulberry32(seed ^ 0x2545f491);
  for (let n = 0; n < 60 * 200 && !g.done(s); n++) { g.step(s, DT, players.map((_, i) => g.bot(s, i, skill[i], r))); watch?.(s); s.ev.length = 0; }
  return s;
}

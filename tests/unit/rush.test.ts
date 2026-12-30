import { describe, it, expect } from 'vitest';
import { autoplay, COUNT, DT, SKILLS, type MiniGame, type PadInput, type PlayerDef, type Round, type Skill } from '../../src/systems/rush/game';
import { GAMES } from '../../src/systems/rush/games';
import { drawBag } from '../../src/systems/rush/bag';
import { payPearls, recordRound, buyHat, wearHat, HATS, PEARL_CAP } from '../../src/systems/rush/score';
import { skillFor } from '../../src/systems/rush/bots';
import { judge, packArt, raster, SUBJECTS, unpackArt, YOU, N } from '../../src/systems/rush/sitting';
import { TM, type MausState } from '../../src/systems/rush/tinmaus';
import { HP, type PufferState } from '../../src/systems/rush/puffer';
import type { DuelState } from '../../src/systems/rush/duel';
import { freshState } from '../../src/state/gamestate';
import { mulberry32 } from '../../src/engine/rng';

const FOUR: PlayerDef[] = ['a', 'b', 'c', 'd'].map((id) => ({ id })), all = (k: Skill): Skill[] => [k, k, k, k];
const ROUNDS = Number(process.env.RUSH_ROUNDS ?? 400);
const lay = (g: MiniGame, n: number) => g.layouts[n % g.layouts.length];

describe.each(GAMES.map((g) => [g.id, g] as const))('rush: %s', (_, g) => {
  it('is fair between equals, the right length, and never quite over', () => {
    const wins = [0, 0, 0, 0], secs: number[] = []; let back = 0, half = 0;
    for (let n = 0; n < ROUNDS; n++) {
      const st: { t: number; last: number[] }[] = []; let next = 0;
      const s = autoplay(g, 1000 + n * 7919, lay(g, n), FOUR, all('even'), (q) => { if (q.t >= next) { next += 1; const L = g.lead(q), inn = L.filter((v) => g.id !== 'puffer' || v >= 1000), lo = Math.min(...inn); /* the last of those still in */ st.push({ t: q.t, last: L.map((v, i) => (v === lo ? i : -1)).filter((i) => i >= 0) }); } });
      const P = g.done(s)!; expect(P).not.toBeNull(); expect([...P].sort()).toEqual([1, 2, 3, 4]);
      const w = P.indexOf(1); wins[w]++; secs.push(s.t); const h = st[Math.floor(st.length / 2)]; if (h.last.length === 1) { half++; if (h.last[0] === w) back++; }
    }
    secs.sort((a, b) => a - b); const med = secs[secs.length >> 1], share = wins.map((w) => w / ROUNDS);
    console.log(g.id, 'seats', share.map((v) => v.toFixed(2)).join(' '), 'median', med.toFixed(0), 'max', secs[secs.length - 1].toFixed(0), 'comeback', (back / half).toFixed(2), 'of', half);
    for (const v of share) expect(Math.abs(v - 0.25)).toBeLessThanOrEqual(0.06);
    expect(med).toBeGreaterThanOrEqual(59); expect(med).toBeLessThanOrEqual(150); expect(secs[secs.length - 1]).toBeLessThanOrEqual(150.1);
    if (g.id === 'sitting') return; // nobody sees a score until the end of a painting, so there is no half-time to come back from
    expect(back / half).toBeGreaterThanOrEqual(g.id === 'duel' ? 0.05 : 0.1); expect(back / half).toBeLessThanOrEqual(0.25);
  }, 120000);
  it('rewards skill without killing hope', () => {
    const pair = (hi: Skill, lo: Skill) => { let a = 0, n = 0; for (let k = 0; k < ROUNDS / 2; k++) { const sk: Skill[] = k % 2 ? [hi, lo, hi, lo] : [lo, hi, lo, hi], s = autoplay(g, 77 + k * 104729, lay(g, k), FOUR, sk), P = g.done(s)!; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (sk[i] === hi && sk[j] === lo) { n++; if (P[i] < P[j]) a++; } } return a / n; };
    const v = pair('sharp', 'gentle'); console.log(g.id, 'sharp over gentle', v.toFixed(2));
    expect(v).toBeGreaterThanOrEqual(0.7); expect(v).toBeLessThanOrEqual(0.95);
  }, 120000);
  it('plays out the same from the same seed, whoever is playing', () => {
    const cast: PlayerDef[] = ['you', 'cassius', 'gallow', 'bramble'].map((id) => ({ id })), run = (seed: number) => { const s = autoplay(g, seed, lay(g, seed), cast, all('even')); return JSON.stringify([g.done(s), s.t, g.lead(s)]); };
    for (const k of [1, 2, 3]) expect(run(k)).toBe(run(k));
  }, 30000);
  it('explains a loss in six words, and starts with nothing decided', () => {
    for (let n = 0; n < 24; n++) { const cast: PlayerDef[] = ['you', 'cassius', 'pip', 'bramble'].map((id) => ({ id })), s = autoplay(g, 500 + n, lay(g, n), cast, ['gentle', 'even', 'sharp', 'even']); for (let i = 0; i < 4; i++) { const c = g.cause(s, i); expect(c.length).toBeGreaterThan(3); expect(c.split(/\s+/).length, c).toBeLessThanOrEqual(6); } }
    const s = g.create(3, g.layouts[0], FOUR); expect(g.done(s)).toBeNull(); expect(s.t).toBe(-COUNT);
  }, 30000);
  it('lets everyone move during the count, and decides nothing until it ends', () => {
    const s = g.create(9, g.layouts[0], FOUR), out: PadInput = { x: -1, y: 0, act: false, alt: false }; const evs: string[] = [];
    while (s.t < -DT) { g.step(s, DT, FOUR.map(() => ({ ...out, act: Math.floor(s.t * 6) % 2 === 0 }))); evs.push(...s.ev.map((e) => e.k)); s.ev.length = 0; }
    expect(evs.filter((k) => ['fall', 'out', 'pop', 'early'].includes(k))).toEqual([]);
  });
});

it('every game that teaches does it in one verb and three keys or fewer', () => { for (const g of GAMES) { expect(g.verb.split(' ').length).toBeLessThanOrEqual(3); expect(g.keys.length).toBeLessThanOrEqual(3); expect(g.layouts.length).toBeGreaterThanOrEqual(3); expect(g.trick.length).toBeGreaterThan(8); } });

describe('rush: the rules inside the games', () => {
  const G = Object.fromEntries(GAMES.map((g) => [g.id, g])), r = mulberry32(5);
  it('no tank or bather outruns the player, and the flaps creak before they fold', () => {
    let creak = 0, fold = 0; const g = G.tinmaus, s = g.create(4, 'kitchen', FOUR) as unknown as MausState;
    while (!g.done(s)) { g.step(s, DT, FOUR.map((_, i) => g.bot(s, i, 'sharp', r))); for (const t of s.tanks) expect(t.sp).toBeLessThanOrEqual(TM.dash + 1e-6); for (const e of s.ev) { if (e.k === 'creak') creak = s.t; if (e.k === 'fold') fold = s.t; } s.ev.length = 0; }
    expect(fold - creak).toBeGreaterThanOrEqual(1.5);
    const p = G.puffer, q = p.create(4, 'bath', FOUR) as unknown as PufferState; let dealt = 0, caught = 0;
    while (!p.done(q)) { p.step(q, DT, FOUR.map((_, i) => { const b = p.bot(q, i, 'sharp', r); expect(Math.hypot(b.x, b.y)).toBeLessThanOrEqual(1.001); return b; })); for (const e of q.ev) { if (e.k === 'deal' && !dealt) dealt = q.t; if (e.k === 'catch' && !caught) caught = q.t; } q.ev.length = 0; }
    expect(caught - dealt).toBeGreaterThanOrEqual(1.5); expect(HP.carry).toBeLessThan(HP.speed * 1.1);
  });
  it('a duel: too soon costs a step, an umbrella opens the striker, and the lamp warns first', () => {
    const g = G.duel, idle: PadInput = { x: 0, y: 0, act: false, alt: false }, fresh = () => { const s = g.create(8, 'plank', FOUR) as unknown as DuelState; while (s.bouts[0].t < 0.3) g.step(s, DT, FOUR.map(() => idle)); return s; };
    const s = fresh(), press = (a: PadInput, n = 12) => { for (let k = 0; k < n; k++) g.step(s, DT, [a, idle, idle, idle]); };
    press({ ...idle, act: true }); expect(s.bouts[0].hits).toEqual([0, 1]); expect(s.early[0]).toBe(1);
    const q = fresh(); q.bouts[0].t = q.bouts[0].green + 0.01; for (let k = 0; k < 12; k++) g.step(q, DT, [{ ...idle, act: true }, { ...idle, alt: true }, idle, idle]);
    expect(q.bouts[0].hits).toEqual([0, 0]); expect(q.bouts[0].f[0].pose).toBe('open'); expect(q.blocked[1]).toBe(1);
    for (const b of q.bouts) expect(b.green).toBeGreaterThanOrEqual(1.4);
  });
  it('holding a guard forever does not work', () => {
    const g = G.duel, idle: PadInput = { x: 0, y: 0, act: false, alt: false }, s = g.create(8, 'plank', FOUR) as unknown as DuelState; let best = 0;
    for (let k = 0; k < 60 * 10; k++) { g.step(s, DT, [{ ...idle, alt: true }, idle, idle, idle]); best = Math.max(best, s.bouts[0].f[0].guardT); } expect(best).toBeLessThan(1.25);
  });
  it('the Painter is fair: the thing itself scores 95, a blank canvas 20 at most', () => {
    for (const q of [...SUBJECTS, YOU]) { const a = raster(q); expect(judge(a, a).total, q.id).toBeGreaterThanOrEqual(95); expect(judge(new Uint8Array(N * N), a).total).toBeLessThanOrEqual(20); expect(judge(new Uint8Array(N * N).fill(1), a).total, q.id).toBeLessThan(60); const p = packArt(q.id, a); expect(p.length).toBeLessThanOrEqual(1200); expect(unpackArt(p)!.cv).toEqual(a); }
    expect(unpackArt('kettle:zzz')).toBeNull(); expect(unpackArt('')).toBeNull();
  });
  it('a painting can be made with the keys alone', () => {
    const g = G.sitting, s = g.create(2, 'boot', FOUR); while (s.t < 7) g.step(s, DT, FOUR.map(() => ({ x: 0, y: 0, act: false, alt: false })));
    for (let k = 0; k < 60 * 48; k++) g.step(s, DT, [{ x: Math.sin(k / 26), y: Math.cos(k / 41), act: true, alt: false }, ...FOUR.slice(1).map(() => ({ x: 0, y: 0, act: false, alt: false }))]);
    expect(g.lead(s)[0]).toBeGreaterThan(25);
  });
});

describe('rush: the bag, the tickets and the bots’ manners', () => {
  it('never repeats until the bag is empty, and never across two bags', () => {
    const r = mulberry32(1), G = ['a', 'b', 'c', 'd', 'e', 'f', 'g']; let bag: string[] = [], last = ''; const seq: string[] = [];
    for (let i = 0; i < 700; i++) { const d = drawBag(bag, G, last, r); bag = d.bag; expect(d.game).not.toBe(last); last = d.game; seq.push(d.game); }
    for (let i = 0; i < 700; i += 7) expect(new Set(seq.slice(i, i + 7)).size).toBe(7);
    expect(drawBag(['gone'], G, 'a', r).game).not.toBe('a');
  });
  it('pays tickets once for a trick, and at most 150 pearls an hour of play', () => {
    const s = freshState(0, 1); expect(recordRound(s, 'duel', 1, true)).toMatchObject({ tickets: 3, pearls: 12, trick: true }); expect(recordRound(s, 'duel', 3, true)).toMatchObject({ tickets: 1, pearls: 8, trick: false });
    for (let i = 0; i < 40; i++) payPearls(s, 12); expect(s.deep.pearls).toBe(PEARL_CAP); s.time.total += 3601; expect(payPearls(s, 12)).toBe(12);
    expect(s.rush.form.duel).toEqual([1, 3]); s.rush.tickets = 5; expect(buyHat(s, 'topper')).toBe(false); expect(buyHat(s, HATS[0].id)).toBe(true); expect(s.rush.tickets).toBe(0); expect(s.rush.hat).toBe(HATS[0].id); wearHat(s, HATS[0].id); expect(s.rush.hat).toBe('');
  });
  it('starts gentle, follows your last five, and keeps to its three levels', () => {
    const s = freshState(0, 1); expect(skillFor(s, 'duel')).toBe('gentle'); for (let i = 0; i < 5; i++) recordRound(s, 'duel', 1, false); expect(skillFor(s, 'duel')).toBe('sharp'); for (let i = 0; i < 5; i++) recordRound(s, 'duel', 4, false); expect(skillFor(s, 'duel')).toBe('gentle');
    expect(SKILLS.sharp.react).toBeGreaterThanOrEqual(0.18);
  });
});
export type { Round };

// The Still Grotto's rules (spec 2.9): an idle clicker with offline earnings, golden pearls, achievements,
// prestige and a Mope.io-style evolution. Pure functions on a small state block, so the economy is unit-tested.
// Glow is the Grotto's own big-number currency; it reaches the shared pearl wallet only through the Basin,
// with soft diminishing returns, so the idle numbers can never break the other worlds (spec 2.16).
import { glowTide, guestMood, snowRate } from '../refraction/rules';
import { perk } from './account';
import type { GameState } from '../state/gamestate';

export interface GrottoState {
  glow: number; // spendable
  life: number; // glow earned this age (since the last Long Sleep)
  ever: number; // glow earned across every age (drives the evolution)
  clicks: number;
  helpers: Record<string, number>;
  ups: string[]; // click upgrades bought
  sold: number; // glow ever sold at the Basin
  moss: number; // from the Long Sleep (prestige): +6% glow per moss, forever
  sleeps: number;
  goldens: number;
  ach: string[];
  frenzy: number; // seconds of golden frenzy left
  lastTick: number; // ms timestamp of the last simulated moment (offline earnings are computed from it)
  arrived: boolean;
  dreams: string[]; // dream fragments already dreamt
  bestOffline: number;
}

export function freshGrotto(now = 0): GrottoState {
  return { glow: 0, life: 0, ever: 0, clicks: 0, helpers: {}, ups: [], sold: 0, moss: 0, sleeps: 0, goldens: 0, ach: [], frenzy: 0, lastTick: now, arrived: false, dreams: [], bestOffline: 0 };
}

// ---------------------------------------------------------------- helpers (generators)
export interface HelperDef { id: string; name: string; desc: string; base: number; rate: number }
export const HELPERS: HelperDef[] = [
  { id: 'worm', name: 'Glowworm', desc: 'Hangs from the ceiling and thinks bright thoughts.', base: 15, rate: 0.2 },
  { id: 'shrimp', name: 'Lantern Shrimp', desc: 'Carries a lantern. Will not say where it got it.', base: 110, rate: 1.1 },
  { id: 'moss', name: 'Moss Bed', desc: 'Soft, warm, faintly humming.', base: 1200, rate: 8 },
  { id: 'coral', name: 'Coral Lamp', desc: 'A branch of coral that remembers sunlight.', base: 13000, rate: 47 },
  { id: 'choir', name: 'Jelly Choir', desc: 'Forty jellyfish singing one very slow note.', base: 140000, rate: 260 },
  { id: 'temple', name: 'Oyster Temple', desc: 'A cathedral of shells. Every pew is a pearl.', base: 1.6e6, rate: 1400 },
  { id: 'breath', name: 'The Leviathan’s Breath', desc: 'Far below, something enormous exhales, very slowly, in its sleep.', base: 2.2e7, rate: 7800 },
];
export const HELPER_GROWTH = 1.15;
export function helperCost(id: string, owned: number): number { const h = HELPERS.find((x) => x.id === id)!; return Math.ceil(h.base * Math.pow(HELPER_GROWTH, owned)); }

// ---------------------------------------------------------------- click upgrades
export interface UpDef { id: string; name: string; desc: string; cost: number; need?: (g: GrottoState) => boolean }
export const CLICK_UPS: UpDef[] = [
  { id: 'polish', name: 'Polished Shell', desc: 'Clicks make twice as much glow.', cost: 100 },
  { id: 'nacre', name: 'Nacre Flippers', desc: 'Clicks twice as strong again.', cost: 2000, need: (g) => g.clicks >= 50 },
  { id: 'echo', name: 'The Echo Tap', desc: 'Each click also gives 2% of your glow per second.', cost: 25000, need: (g) => g.life >= 5000 },
  { id: 'patience', name: 'Patience', desc: 'Helpers make 50% more glow.', cost: 60000, need: (g) => totalHelpers(g) >= 25 },
  { id: 'dreaming', name: 'Lucid Dreaming', desc: 'While you sleep, the Grotto works at 75% instead of 50%.', cost: 250000, need: (g) => g.sleeps >= 1 || g.life >= 1e5 },
  { id: 'gold', name: 'A Nose for Gold', desc: 'Golden pearls come twice as often.', cost: 1e6, need: (g) => g.goldens >= 1 },
  { id: 'tide', name: 'The Inner Tide', desc: 'Each click also gives 5% of your glow per second.', cost: 1e7, need: (g) => g.clicks >= 1000 },
];

export function totalHelpers(g: GrottoState) { let n = 0; for (const h of HELPERS) n += g.helpers[h.id] || 0; return n; }

// ---------------------------------------------------------------- the evolution (persists across the Long Sleep)
export const FORMS = [
  { at: 0, name: 'Hatchling', line: 'Small, soft-shelled, new.' },
  { at: 1e3, name: 'Shellback', line: 'Your shell has hardened. You can sit on things now.' },
  { at: 1e5, name: 'Moss-Back', line: 'Moss grows on your back. Glowworms have moved in.' },
  { at: 1e7, name: 'Lantern Turtle', line: 'A light hangs from your brow, like the anglers of the Deep.' },
  { at: 1e9, name: 'Reef-Bearer', line: 'A small reef grows on your shell. It has its own fish.' },
  { at: 1e11, name: 'The Ancient', line: 'You are older than the Grotto. The Gardener nods to you as an equal.' },
];
export function formOf(g: GrottoState): number { let k = 0; for (let i = 0; i < FORMS.length; i++) if (g.ever >= FORMS[i].at) k = i; return k; }

// ---------------------------------------------------------------- rates
/** What the Refraction changes in the cave (docs/worlds/refraction.md §11). Not saved: main.ts keeps it up to date.
 *  `here`: you are in the cave; `open`: the Basin is open in front of you */
export const weather = { muts: [] as string[], t: 0, here: false, open: false };
/** how well one kind works today: its neighbours, and the snow */
export function moodOf(g: GrottoState, id: string): number { return (weather.muts.includes('g-guests') ? guestMood(g.helpers, id) : 1) * (weather.muts.includes('g-snow') ? snowRate(id) : 1); }
/** the tide of glow: what comes at the flood runs away again unless the Basin is open to catch it. Nobody has to sit and wait for
 *  it: while you're out it averages itself */
export function tideOf(): number { if (!weather.muts.includes('g-tidal') || !weather.here) return 1; const k = glowTide(weather.t); return weather.open ? k : Math.min(1, k); }
export function mult(g: GrottoState): number {
  return (1 + g.moss * 0.06) * (1 + formOf(g) * 0.1) * (g.frenzy > 0 ? 7 : 1);
}
export function perSecond(g: GrottoState): number {
  let r = 0;
  for (const h of HELPERS) r += (g.helpers[h.id] || 0) * h.rate * moodOf(g, h.id);
  if (g.ups.includes('patience')) r *= 1.5;
  return r * mult(g) * tideOf();
}
export function perClick(g: GrottoState): number {
  let c = 1;
  if (g.ups.includes('polish')) c *= 2;
  if (g.ups.includes('nacre')) c *= 2;
  c *= 1 + formOf(g) * 0.5;
  let pct = 0;
  if (g.ups.includes('echo')) pct += 0.02;
  if (g.ups.includes('tide')) pct += 0.05;
  return c * (g.frenzy > 0 ? 7 : 1) * (1 + g.moss * 0.06) + perSecond(g) * pct;
}

export function earn(g: GrottoState, amt: number) { g.glow += amt; g.life += amt; g.ever += amt; }
export function click(g: GrottoState): number { const a = perClick(g); earn(g, a); g.clicks++; return a; }
export function tick(g: GrottoState, dt: number) {
  if (dt <= 0) return;
  earn(g, perSecond(g) * dt);
  if (g.frenzy > 0) g.frenzy = Math.max(0, g.frenzy - dt);
}
export function buyHelper(g: GrottoState, id: string): boolean {
  const c = helperCost(id, g.helpers[id] || 0);
  if (g.glow < c) return false;
  g.glow -= c; g.helpers[id] = (g.helpers[id] || 0) + 1; return true;
}
export function upAvailable(g: GrottoState, u: UpDef) { return !g.ups.includes(u.id) && (!u.need || u.need(g)); }
export function buyUp(g: GrottoState, id: string): boolean {
  const u = CLICK_UPS.find((x) => x.id === id)!;
  if (!upAvailable(g, u) || g.glow < u.cost) return false;
  g.glow -= u.cost; g.ups.push(id); return true;
}

// ---------------------------------------------------------------- golden pearls
/** Seconds until the next golden pearl drifts past. */
export function goldenInterval(g: GrottoState, r: number): number { return (g.ups.includes('gold') ? 0.5 : 1) * (70 + r * 110); }
/** Catching one: half the time a frenzy (×7 for 30 s), half the time a lump of glow (15 minutes' worth, at least 50 clicks'). */
export function catchGolden(g: GrottoState, r: number): { kind: 'frenzy' | 'lump'; amt: number } {
  g.goldens++;
  if (r < 0.5) { g.frenzy = 30; return { kind: 'frenzy', amt: 30 }; }
  const amt = Math.max(perSecond(g) * 900, perClick(g) * 50, 25);
  earn(g, amt);
  return { kind: 'lump', amt };
}

// ---------------------------------------------------------------- the Basin: glow → pearls, with diminishing returns
/** Pearls the Basin has paid for `sold` glow, in total. Every tenfold more glow pays a little more than the last. */
export function basinPearls(sold: number): number { return Math.floor(12 * Math.pow(Math.log10(1 + sold / 50), 1.6)); }
export function sellQuote(g: GrottoState, amt: number): number { return basinPearls(g.sold + amt) - basinPearls(g.sold); }
export function sell(g: GrottoState, s: GameState, amt: number): number {
  amt = Math.min(amt, g.glow);
  const p = Math.round(perk(s, 'tending', sellQuote(g, amt)));
  g.glow -= amt; g.sold += amt; s.deep.pearls += p;
  return p;
}

// ---------------------------------------------------------------- the Long Sleep (prestige)
/** Moss for sleeping now: grows with the square root of this age's glow. */
export function mossFor(g: GrottoState): number { return Math.floor(Math.sqrt(g.life / 1e6)); }
export function longSleep(g: GrottoState): number {
  const m = mossFor(g);
  if (m < 1) return 0;
  g.moss += m; g.sleeps++;
  g.glow = 0; g.life = 0; g.helpers = {}; g.frenzy = 0;
  g.ups = g.ups.filter((u) => u === 'dreaming' || u === 'gold'); // two lessons you keep
  return m;
}

// ---------------------------------------------------------------- offline: "While you slept…"
export const OFFLINE_CAP_H = 12;
export function offlineRate(g: GrottoState) { return g.ups.includes('dreaming') ? 0.75 : 0.5; }
/** Earnings for time away (ms). Capped at 12 hours; frenzies don't run while you sleep. */
export function offlineEarnings(g: GrottoState, awayMs: number): { secs: number; glow: number; capped: boolean } {
  const secs = Math.max(0, Math.min(awayMs / 1000, OFFLINE_CAP_H * 3600));
  const fr = g.frenzy; g.frenzy = 0;
  const glow = perSecond(g) * secs * offlineRate(g);
  g.frenzy = fr;
  return { secs, glow, capped: awayMs / 1000 > OFFLINE_CAP_H * 3600 };
}

// ---------------------------------------------------------------- achievements
export interface AchDef { id: string; name: string; test: (g: GrottoState) => boolean }
export const ACHIEVEMENTS: AchDef[] = [
  { id: 'first', name: 'The First Glow', test: (g) => g.clicks >= 1 },
  { id: 'c100', name: 'Tender Flippers (100 clicks)', test: (g) => g.clicks >= 100 },
  { id: 'c1000', name: 'Devoted (1,000 clicks)', test: (g) => g.clicks >= 1000 },
  { id: 'h1', name: 'Company', test: (g) => totalHelpers(g) >= 1 },
  { id: 'h25', name: 'A Little Congregation (25 helpers)', test: (g) => totalHelpers(g) >= 25 },
  { id: 'h100', name: 'A Whole Parish (100 helpers)', test: (g) => totalHelpers(g) >= 100 },
  { id: 'every', name: 'One of Everything', test: (g) => HELPERS.every((h) => (g.helpers[h.id] || 0) > 0) },
  { id: 'k', name: 'A Thousand Lights', test: (g) => g.ever >= 1e3 },
  { id: 'm', name: 'A Million Lights', test: (g) => g.ever >= 1e6 },
  { id: 'b', name: 'A Billion Lights', test: (g) => g.ever >= 1e9 },
  { id: 'gold1', name: 'Something Golden', test: (g) => g.goldens >= 1 },
  { id: 'gold10', name: 'Magpie (10 golden pearls)', test: (g) => g.goldens >= 10 },
  { id: 'sell', name: 'The Basin', test: (g) => g.sold > 0 },
  { id: 'sleep1', name: 'The Long Sleep', test: (g) => g.sleeps >= 1 },
  { id: 'night', name: 'A Whole Night (8 hours away)', test: (g) => g.bestOffline >= 8 * 3600 },
];
export function checkAchievements(g: GrottoState): AchDef[] {
  const out: AchDef[] = [];
  for (const a of ACHIEVEMENTS) if (!g.ach.includes(a.id) && a.test(g)) { g.ach.push(a.id); out.push(a); }
  return out;
}

// ---------------------------------------------------------------- Light for the Lighthouse
/** 2 per evolution reached, ½ per achievement, 1 per Long Sleep (up to 5). Max 10 + 7.5 + 5 = 22.5. */
export function grottoLight(g: GrottoState): number { return formOf(g) * 2 + g.ach.length * 0.5 + Math.min(5, g.sleeps); }

// ---------------------------------------------------------------- numbers
export function fmtBig(n: number): string {
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const u = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  let i = -1; let v = n;
  while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + u[i];
}

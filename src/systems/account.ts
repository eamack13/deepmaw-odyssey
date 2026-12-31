// The Account: one bar fed by everything you do, eight skills, and daily and weekly challenges (spec 2.16).
// It only watches. Each metric below reads a number out of the save; whenever that number has grown, the growth is worth
// experience. No world has to know this file exists, and a Facet that resets a world's numbers takes nothing away.
import type { GameState } from '../state/gamestate';
import { totalRelics, totalStars } from './light';
import { LORE } from '../lore/entries';
import { hashString, mulberry32 } from '../engine/rng';

export type Skill = 'swimming' | 'flight' | 'command' | 'gunnery' | 'seafaring' | 'tending' | 'heart' | 'lore';
export const SKILLS: Record<Skill, { name: string; from: string; /** each level adds 1% of this */ gives: string }> = {
  swimming: { name: 'Swimming', from: 'eating, bosses and relics in the Deep', gives: 'pearls for finishing a dive' },
  flight: { name: 'Flight', from: 'distance, buoys and far marks in Skyward', gives: 'paper from every flight' },
  command: { name: 'Command', from: 'nests defended, and the stars you kept', gives: 'paper from every nest' },
  gunnery: { name: 'Gunnery', from: 'battles in Iron Tide', gives: 'scrap from every battle' },
  seafaring: { name: 'Seafaring', from: 'the grey water', gives: 'scrap from every mission' },
  tending: { name: 'Tending', from: 'the Grotto', gives: 'pearls from the Basin' },
  heart: { name: 'Heart', from: 'the people who know you', gives: 'pearls people give you' },
  lore: { name: 'Lore', from: 'fragments, lamps and questions', gives: 'experience, in everything' },
};
export const SKILL_IDS = Object.keys(SKILLS) as Skill[];

interface Tasks { key: string; ids: string[]; prog: Record<string, number>; done: string[] }
export interface AccountState { began: boolean; xp: number; paid: number; skills: Record<string, number>; seen: Record<string, number>; day: Tasks; week: Tasks; finished: number; titles: string[]; title: string }
const noTasks = (): Tasks => ({ key: '', ids: [], prog: {}, done: [] });
export function freshAccount(): AccountState { return { began: false, xp: 0, paid: 1, skills: {}, seen: {}, day: noTasks(), week: noTasks(), finished: 0, titles: [], title: '' }; }

const count = (a?: boolean[]) => (a || []).filter(Boolean).length, sum = (a?: number[]) => (a || []).reduce((x, y) => x + (y || 0), 0);
interface Metric { skill: Skill; xp: number; get: (s: GameState) => number; open?: (s: GameState) => boolean; /** challenge: what to do, and how much of it in a day */ ask?: [string, number] }
const sky = (s: GameState) => s.sky.runs > 0, iron = (s: GameState) => s.iron.battles > 0, rush = (s: GameState) => tot(s.rush.rounds) > 0, tot = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
export const METRICS: Record<string, Metric> = {
  eaten: { skill: 'swimming', xp: 0.1, get: (s) => s.deep.stats.eaten || 0, ask: ['Eat # creatures in the Deep', 120] },
  bosses: { skill: 'swimming', xp: 25, get: (s) => s.deep.stats.bosses || 0, ask: ['Beat # bosses in the Deep', 2] },
  cleared: { skill: 'swimming', xp: 40, get: (s) => s.deep.cleared },
  relics: { skill: 'swimming', xp: 12, get: (s) => totalRelics(s) },
  dstars: { skill: 'swimming', xp: 8, get: (s) => totalStars(s) },
  runs: { skill: 'flight', xp: 5, get: (s) => s.sky.runs, open: sky, ask: ['Launch # times', 5] },
  dist: { skill: 'flight', xp: 0.006, get: (s) => s.sky.totalDist, open: sky, ask: ['Fly # metres', 3000] },
  buoys: { skill: 'flight', xp: 25, get: (s) => count(s.sky.goal) + count(s.sky.far) },
  defenses: { skill: 'command', xp: 14, get: (s) => s.sky.defenses, open: (s) => s.sky.defenses > 0, ask: ['Defend a nest # times', 2] },
  nstars: { skill: 'command', xp: 18, get: (s) => sum(s.sky.td.stars) + 2 * count(s.sky.td.heroic) + 2 * count(s.sky.td.iron) },
  battles: { skill: 'gunnery', xp: 22, get: (s) => s.iron.battles, open: iron, ask: ['Fight # battles in Iron Tide', 2] },
  won: { skill: 'gunnery', xp: 40, get: (s) => count(s.iron.won) + count(s.iron.ace) },
  rounds: { skill: 'command', xp: 12, get: (s) => tot(s.rush.rounds), open: rush, ask: ['Play # rounds in the Rush', 5] },
  tins: { skill: 'gunnery', xp: 15, get: (s) => s.rush.wins.tinmaus ?? 0, open: (s) => (s.rush.rounds.tinmaus ?? 0) > 0, ask: ['Win Tin Maus', 1] },
  hearts: { skill: 'heart', xp: 15, get: (s) => (s.rush.wins.puffer ?? 0) + (s.rush.wins.sitting ?? 0) },
  duels: { skill: 'command', xp: 15, get: (s) => s.rush.wins.duel ?? 0 },
  tricks: { skill: 'command', xp: 100, get: (s) => Object.values(s.rush.tricks).filter(Boolean).length },
  missions: { skill: 'seafaring', xp: 45, get: (s) => count(Object.values(s.armada.won)) + count(Object.values(s.armada.mark)) },
  landings: { skill: 'seafaring', xp: 10, get: (s) => s.armada.landings, open: (s) => s.armada.landings > 0, ask: ['Land on the carrier # times', 2] },
  mercies: { skill: 'seafaring', xp: 20, get: (s) => s.armada.mercies },
  sunk: { skill: 'seafaring', xp: 8, get: (s) => s.armada.sunk },
  smalldays: { skill: 'flight', xp: 25, get: (s) => count(Object.values(s.small.days)) },
  watered: { skill: 'tending', xp: 6, get: (s) => s.small.watered },
  turned: { skill: 'lore', xp: 300, get: (s) => s.refraction.turned },
  clicks: { skill: 'tending', xp: 0.03, get: (s) => s.grotto.clicks, open: (s) => s.grotto.arrived, ask: ['Make # pearls by hand', 250] },
  grottoAch: { skill: 'tending', xp: 12, get: (s) => s.grotto.ach.length },
  goldens: { skill: 'tending', xp: 8, get: (s) => s.grotto.goldens, open: (s) => s.grotto.arrived, ask: ['Catch # golden pearls', 3] },
  sleeps: { skill: 'tending', xp: 60, get: (s) => s.grotto.sleeps },
  bonds: { skill: 'heart', xp: 4, get: (s) => Object.values(s.rel).reduce((a, r) => a + Math.max(0, r.aff), 0) },
  scenes: { skill: 'heart', xp: 6, get: (s) => Object.values(s.rel).reduce((a, r) => a + r.seen.length, 0) },
  quests: { skill: 'heart', xp: 15, get: (s) => Object.values(s.odyssey.quests).filter((q) => q === 'done').length },
  lore: { skill: 'lore', xp: 8, get: (s) => s.lore.found.length, open: (s) => s.lore.found.length + WEEK_MUL <= LORE.length, ask: ['Find # lore fragment', 1] },
  lamps: { skill: 'lore', xp: 80, get: (s) => s.odyssey.lampsLit },
};

// ---------------------------------------------------------------- levels
/** experience from level n to n+1 (n counts on past 100: every hundred is a Tide, and the climb starts over) */
export const levelNeed = (n: number) => 60 + 18 * (((n - 1) % 100) + 1);
export function levelOf(xp: number) { let n = 1; while (xp >= levelNeed(n)) { xp -= levelNeed(n); n++; } return { n, shown: ((n - 1) % 100) + 1, tide: Math.floor((n - 1) / 100), into: xp, need: levelNeed(n) }; }
export const SKILL_CAP = 50;
export const skillNeed = (n: number) => 40 + 30 * n;
export function skillOf(s: GameState, k: Skill) { let xp = s.account.skills[k] || 0, n = 0; while (n < SKILL_CAP && xp >= skillNeed(n)) { xp -= skillNeed(n); n++; } return { n, into: xp, need: skillNeed(n) }; }

/** a skill's perk: `amt`, and one percent more of it for each level */
export function perk(s: GameState, k: Skill, amt: number): number { return amt * (1 + skillOf(s, k).n / 100); }

export const TITLES: Record<number, string> = { 5: 'Late Arrival', 10: 'Lamplighter', 20: 'the Unfolded', 30: 'Keeper of Small Hours', 40: 'Nobody’s Echo', 50: 'Half a Lighthouse', 60: 'the Well-Travelled Fish', 70: 'Friend of the Tide', 80: 'Fourteen Minus One', 90: 'the Recognised', 100: 'Diver' };
/** what reaching level n pays */
export function levelReward(n: number) { const l = ((n - 1) % 100) + 1; return { pearls: 20 + 5 * l, marks: l % 5 === 0 ? 1 + Math.floor(l / 10) : 0, title: n <= 100 ? TITLES[l] : undefined }; }

// ---------------------------------------------------------------- challenges
export const DAILY = 3, WEEKLY = 2, WEEK_MUL = 6;
export const DAY_XP = 120, WEEK_XP = 500;
const pad = (n: number) => String(n).padStart(2, '0');
export function dayKey(now: Date) { return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`; }
/** the Monday this day belongs to */
export function weekKey(now: Date) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)); return 'w' + dayKey(d); }
export const target = (id: string, week: boolean) => METRICS[id].ask![1] * (week ? WEEK_MUL : 1);
export function taskText(id: string, week: boolean) { return METRICS[id].ask![0].replace('#', target(id, week).toLocaleString('en-GB')).replace(/fragment$/, target(id, week) > 1 ? 'fragments' : 'fragment'); }

function deal(s: GameState, key: string, n: number): Tasks {
  const pool = Object.keys(METRICS).filter((id) => METRICS[id].ask && (METRICS[id].open?.(s) ?? true)), R = mulberry32((hashString(key) ^ s.portrait.seed) >>> 0), ids: string[] = [];
  while (ids.length < n && pool.length) ids.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
  return { key, ids, prog: {}, done: [] };
}

export interface Notice { text: string; kind: 'level' | 'skill' | 'task' }
/** Look at the save, turn what has grown into experience, pay what was earned. Cheap; called about once a second. */
export function watch(s: GameState, now = new Date()): Notice[] {
  const A = s.account, out: Notice[] = [], first = !A.began; A.began = true;
  if (s.odyssey.revealed) { const d = dayKey(now), w = weekKey(now); if (A.day.key !== d) A.day = deal(s, d, DAILY); if (A.week.key !== w) A.week = deal(s, w, WEEKLY); }
  const before = Object.fromEntries(SKILL_IDS.map((k) => [k, skillOf(s, k).n]));
  for (const [id, m] of Object.entries(METRICS)) {
    const v = m.get(s) || 0, d = v - (A.seen[id] || 0); if (!d) continue; A.seen[id] = v; if (d < 0) continue;
    A.xp += d * m.xp * (1 + before.lore / 100); A.skills[m.skill] = (A.skills[m.skill] || 0) + d * m.xp;
    if (first) continue; // what an old save already did is worth experience, not today's challenges
    for (const [T, week] of [[A.day, false], [A.week, true]] as [Tasks, boolean][]) {
      if (!T.ids.includes(id) || T.done.includes(id)) continue;
      T.prog[id] = (T.prog[id] || 0) + d; if (T.prog[id] < target(id, week)) continue;
      T.done.push(id); A.finished++; A.xp += week ? WEEK_XP : DAY_XP; if (week) s.wallet.tideMarks += 3; else s.deep.pearls += 60;
      out.push({ kind: 'task', text: `${taskText(id, week)}: done  +${week ? WEEK_XP + ' XP, 3 Tide Marks' : DAY_XP + ' XP, 60 pearls'}` });
    }
  }
  for (const k of SKILL_IDS) { const n = skillOf(s, k).n; if (n > before[k]) { for (let i = before[k] + 1; i <= n; i++) s.deep.pearls += 10 + 2 * i; out.push({ kind: 'skill', text: `${SKILLS[k].name} ${n}` }); } }
  const L = levelOf(A.xp); let pearls = 0, marks = 0, title = '';
  while (A.paid < L.n) { const r = levelReward(++A.paid); pearls += r.pearls; marks += r.marks; if (r.title && !A.titles.includes(r.title)) { A.titles.push(r.title); title = r.title; } }
  if (pearls) { s.deep.pearls += pearls; s.wallet.tideMarks += marks; out.push({ kind: 'level', text: `Level ${L.shown}  +${pearls} pearls${marks ? `, ${marks} Tide Mark${marks > 1 ? 's' : ''}` : ''}${title ? `, “${title}”` : ''}` }); }
  return out;
}

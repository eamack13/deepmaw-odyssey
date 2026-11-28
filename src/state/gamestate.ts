// One global GameState for the whole Odyssey. Versioned; see save.ts for migrations.
import type { DeepSave } from '../realms/deep/types';

export const SAVE_VERSION = 1;

export type WorldId = 'deep' | 'nexus' | 'skyward' | 'irontide' | 'grotto' | 'armada' | 'smallworld' | 'refraction';
export const WORLD_IDS: WorldId[] = ['deep', 'nexus', 'skyward', 'irontide', 'grotto', 'armada', 'smallworld', 'refraction'];

export type CharId = 'wren' | 'cassius' | 'keeper' | 'painter' | 'brine' | 'pip' | 'bramble' | 'ilse' | 'gallow' | 'gardener' | 'echo';

/** Personality axes fed by choices. Each runs roughly -10..10 and drives the Portrait's expression. */
export interface Traits {
  warmth: number; // cold ↔ warm
  guard: number; // open ↔ guarded
  mirth: number; // solemn ↔ playful
  sorrow: number; // light ↔ grieving
  courage: number; // careful ↔ reckless
  wonder: number; // jaded ↔ curious
}
export const TRAIT_KEYS: (keyof Traits)[] = ['warmth', 'guard', 'mirth', 'sorrow', 'courage', 'wonder'];

export interface Relationship {
  aff: number; // affection 0..100
  met: boolean;
  seen: string[]; // dialogue scenes already played
  romance: boolean; // the player chose to pursue this person
}

export interface OdysseyState {
  revealed: boolean;
  revealedAt: number;
  name: string;
  session: number; // the "SESSION 0001" counter: one per Facet
  chapter: number;
  lampsLit: number; // Lighthouse lamps relit (0..12)
  flags: Record<string, number | boolean | string>;
  quests: Record<string, 'active' | 'done'>;
  nexusX: number; // where the Diver stands in the Nexus (shared by 2D and 3D views)
  lastRealm: string;
}

/** Skyward (World 2): the paper plane, the metamorphosis, the tower defense. */
export interface SkywardState {
  firstPage: boolean; // found the torn page that becomes the paper plane
  up: Record<string, number>; // flight upgrades: ramp, wings, body, rockets, glider, boosters
  paper: number; // Skyward's material
  parts: number; // tower parts earned on flights
  runs: number;
  best: { dist: number; height: number; speed: number };
  zones: Record<string, { best: number; rings: number }>; // per zone (flying over each Deepmaw stage)
  zonesOpen: number; // how many zones are open
  stage: number; // metamorphosis stage 0 (fish) .. 5 (penguin)
  maps: Record<string, { stars: number; heroic: boolean; iron: boolean }>;
  towers: string[]; // unlocked tower types
  rival: { wins: number; losses: number };
}
export function freshSkyward(): SkywardState {
  return { firstPage: false, up: { ramp: 0, wings: 0, body: 0, rockets: 0, glider: 0, boosters: 0 }, paper: 0, parts: 0, runs: 0, best: { dist: 0, height: 0, speed: 0 }, zones: {}, zonesOpen: 1, stage: 0, maps: {}, towers: ['coral', 'pearl'], rival: { wins: 0, losses: 0 } };
}

export interface GameState {
  v: number;
  created: number;
  lastSeen: number;
  deep: DeepSave;
  odyssey: OdysseyState;
  time: { total: number; byWorld: Record<WorldId, number> }; // seconds
  rel: Record<CharId, Relationship>;
  traits: Traits;
  portrait: { seed: number; history: string[] }; // history: colour keys sampled from past events
  wallet: { tideMarks: number; mats: Record<string, number> };
  lore: { found: string[]; read: string[] };
  skyward: SkywardState;
  loops: number;
  settings: { quality: 'low' | 'medium' | 'high'; reducedMotion: boolean };
}

export function freshDeep(): DeepSave {
  // Mirrors freshSave() in legacy/core.js. Kept here so save code can run without a canvas.
  return {
    pearls: 0, cleared: 0, form: 0,
    up: { fins: 0, jaws: 0, scales: 0, burst: 0, lure: 0 },
    ab: { ironjaw: false, rudder: false, glow: false, sonar: false, shock: false },
    relics: {}, stars: {}, best: {}, feats: {}, seenShop: false, hard: false,
    stats: { eaten: 0, kills: 0, rocks: 0, pearls: 0, deaths: 0, bosses: 0, runs: 0 }, muted: false, ending: false, newShop: [],
  };
}

const CHARS: CharId[] = ['wren', 'cassius', 'keeper', 'painter', 'brine', 'pip', 'bramble', 'ilse', 'gallow', 'gardener', 'echo'];

export function freshState(now = Date.now(), seed = (Math.random() * 2 ** 31) | 0): GameState {
  const byWorld = {} as Record<WorldId, number>;
  for (const w of WORLD_IDS) byWorld[w] = 0;
  const rel = {} as Record<CharId, Relationship>;
  for (const c of CHARS) rel[c] = { aff: 0, met: false, seen: [], romance: false };
  return {
    v: SAVE_VERSION,
    created: now,
    lastSeen: now,
    deep: freshDeep(),
    odyssey: { revealed: false, revealedAt: 0, name: '', session: 1, chapter: 0, lampsLit: 0, flags: {}, quests: {}, nexusX: 520, lastRealm: 'deep' },
    time: { total: 0, byWorld },
    rel,
    traits: { warmth: 0, guard: 0, mirth: 0, sorrow: 0, courage: 0, wonder: 0 },
    portrait: { seed, history: [] },
    wallet: { tideMarks: 0, mats: {} },
    lore: { found: [], read: [] },
    skyward: freshSkyward(),
    loops: 0,
    settings: { quality: 'medium', reducedMotion: false },
  };
}

/** Fill any missing fields from a fresh state (deep merge of plain objects). Never deletes data. */
export function withDefaults<T>(value: unknown, defaults: T): T {
  if (Array.isArray(defaults)) return (Array.isArray(value) ? value : defaults) as T;
  if (defaults && typeof defaults === 'object') {
    const src = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
    const out: Record<string, unknown> = { ...src };
    for (const k of Object.keys(defaults as object)) out[k] = withDefaults(src[k], (defaults as Record<string, unknown>)[k]);
    return out as T;
  }
  if (value === undefined || value === null) return defaults;
  if (typeof defaults === 'number' && typeof value !== 'number') return defaults;
  if (typeof defaults === 'boolean' && typeof value !== 'boolean') return defaults;
  if (typeof defaults === 'string' && typeof value !== 'string') return defaults;
  return value as T;
}

export const clampTrait = (v: number) => Math.max(-10, Math.min(10, v));

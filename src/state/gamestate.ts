// One global GameState for the whole Odyssey. Versioned; see save.ts for migrations.
import type { DeepSave } from '../realms/deep/types';
import { freshGrotto, type GrottoState } from '../systems/grotto';
import { freshIron, type IronState } from '../systems/irontide';
import { freshWardrobe, type WardrobeState } from '../systems/wardrobe';
import { freshRush, type RushState } from '../systems/rush/state';
import { freshArmada, type ArmadaState } from '../systems/armada/state';
import { freshUnder, type UnderState } from '../systems/undertow/state';
import { freshSmall, type SmallState } from '../systems/smallworld/state';
import { freshRefraction, type RefractionState } from '../refraction/state';
import { freshAccount, type AccountState } from '../systems/account';

export const SAVE_VERSION = 4;

export type WorldId = 'deep' | 'nexus' | 'skyward' | 'irontide' | 'grotto' | 'armada' | 'smallworld' | 'refraction';
export const WORLD_IDS: WorldId[] = ['deep', 'nexus', 'skyward', 'irontide', 'grotto', 'armada', 'smallworld', 'refraction'];

export type CharId = 'wren' | 'cassius' | 'keeper' | 'painter' | 'brine' | 'pip' | 'bramble' | 'ilse' | 'gallow' | 'gardener' | 'echo' | 'fennimore' | 'mara' | 'aster';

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
  sky: SkyState;
  grotto: GrottoState;
  iron: IronState;
  rush: RushState;
  armada: ArmadaState;
  under: UnderState;
  small: SmallState;
  refraction: RefractionState;
  /** names signed in the Ledger, one per Facet: it survives everything */
  ledger: string[];
  account: AccountState;
  wardrobe: WardrobeState;
  /** rungs earned on each ladder of the Collections */
  collections: Record<string, number>;
  loops: number;
  settings: { quality: 'low' | 'medium' | 'high'; reducedMotion: boolean; /** 0..1 each */ music: number; sound: number; shake: number; flash: number; /** 0, 1 or 2: how much larger the small print is */ textSize: number; colours: 'full' | 'redgreen' | 'blueyellow'; /** the key you press → the one the worlds ask for */ keys: Record<string, string> };
}

/** Skyward (World 2): the paper plane, the metamorphosis and the nest defense. */
export interface SkyState {
  up: Record<string, number>; // flight upgrade levels (see systems/skyward.ts)
  best: number[]; // best distance per zone, metres
  goal: boolean[]; // reached the zone's buoy
  far: boolean[]; // reached the zone's far mark (twice the buoy)
  td: { stars: number[]; heroic: boolean[]; iron: boolean[] }; // per defense map
  runs: number;
  defenses: number;
  morphSeen: number; // the last metamorphosis stage that was announced
  totalDist: number;
  rivalBeaten: boolean;
}

export function freshSky(): SkyState {
  return {
    up: { ramp: 0, wings: 0, body: 0, rocket: 0, glider: 0, booster: 0 },
    best: [0, 0, 0, 0, 0, 0], goal: [false, false, false, false, false, false], far: [false, false, false, false, false, false],
    td: { stars: [0, 0, 0, 0], heroic: [false, false, false, false], iron: [false, false, false, false] },
    runs: 0, defenses: 0, morphSeen: 0, totalDist: 0, rivalBeaten: false,
  };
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

const CHARS: CharId[] = ['wren', 'cassius', 'keeper', 'painter', 'brine', 'pip', 'bramble', 'ilse', 'gallow', 'gardener', 'echo', 'fennimore', 'mara', 'aster'];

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
    sky: freshSky(),
    grotto: freshGrotto(now),
    iron: freshIron(),
    rush: freshRush(),
    armada: freshArmada(),
    under: freshUnder(),
    small: freshSmall(),
    refraction: freshRefraction(),
    ledger: [],
    account: freshAccount(),
    wardrobe: freshWardrobe(),
    collections: {},
    loops: 0,
    settings: { quality: 'medium', reducedMotion: false, music: 1, sound: 1, shake: 1, flash: 1, textSize: 0, colours: 'full', keys: {} },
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

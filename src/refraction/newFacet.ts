// Turning the crystal (docs/worlds/refraction.md, 8.1): the old save goes in, a new one comes out. Pure.
// It starts from a fresh save and copies over what stays, by name: anything not listed here goes. A test prints both lists,
// so whoever adds a part to the save sees which side it falls on.
import { freshState, type CharId, type GameState, type WorldId } from '../state/gamestate';
import { MIN_AFF, stood } from './facts';
import type { FacetFact } from './state';
import type { FacetPlan } from './plan';

/** Whole parts of the save that come through untouched. */
export const STAYS = ['v', 'created', 'account', 'wardrobe', 'collections', 'ledger', 'settings', 'wallet', 'portrait', 'traits', 'time', 'lore'] as const satisfies readonly (keyof GameState)[];
/** Parts that come through changed; the code below says how. */
export const HALF = ['odyssey', 'rel', 'grotto', 'refraction', 'loops', 'lastSeen', 'deep'] as const satisfies readonly (keyof GameState)[];
/** Flags that aren't progress: hints already learned, things bought to wear, the choice of picture. */
export const FLAG_STAYS = /^(hint_|cos_|bought_|opt_|eve_past_|unlockFuture$|paintStyle$)/;
/** People you have met are still people you've met: nobody introduces the city to you twice. */
export const FLAG_KNOWN = ['arrived', 'metWren', 'metCass', 'metPainter', 'metBrine', 'sawFountain', 'sawTideGate', 'sawWell', 'sawSkyStair', 'folded', 'keeperHat', 'wayHome', 'islandDone', 'satDone', 'painterThumb', 'painterMarked', 'painterFriend', 'metMara', 'darkDone', 'darkKept', 'readNoteD', 'flyTutorial'];
export const PAST = 40, NOTE = 60;

/** The word left for whoever wakes up: one short line of plain text. */
export const cleanNote = (t: string) => t.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NOTE);

/** the fold-forward list: everywhere you have ever been */
export const PLACES = ['deep', 'nexus', 'skyward', 'grotto', 'irontide', 'rush', 'armada', 'smallworld'] as const;
export function reachedNow(s: GameState): string[] {
  const t = s.time.byWorld, here = (p: string) => p === 'deep' || p === 'nexus' || (t[p as WorldId] || 0) > 0 || (p === 'skyward' && s.sky.runs > 0) || (p === 'grotto' && s.grotto.arrived) || (p === 'irontide' && s.iron.battles > 0) || (p === 'rush' && Object.keys(s.rush.rounds).length > 0);
  return PLACES.filter((p) => s.refraction.reached.includes(p) || here(p));
}

export function factOf(s: GameState, note: string): FacetFact {
  const rf = s.refraction, base = rf.base, people = (Object.keys(s.rel) as CharId[]).filter((c) => s.rel[c].met), by = [...people].sort((a, b) => s.rel[b].aff - s.rel[a].aff);
  const worlds = (Object.keys(s.time.byWorld) as WorldId[]).sort((a, b) => (s.time.byWorld[b] - (base[b] || 0)) - (s.time.byWorld[a] - (base[a] || 0)));
  const loved = by.find((c) => s.rel[c].romance) ?? (by[0] && s.rel[by[0]].aff >= 20 ? by[0] : null), low = by[by.length - 1];
  return { n: s.loops + 1, frame: rf.plan?.frame || '', loved, hurt: low && s.rel[low].aff < 0 ? low : null, lastLamp: s.odyssey.lampsLit, world: worlds[0], eras: { ...rf.eras }, note, missing: rf.plan?.missing || '', verb: rf.plan?.verb || '', muts: [...(rf.plan?.muts || [])], atmos: rf.plan?.atmos ?? null, stood: stood(s), aim: rf.aim };
}

export function newFacet(old: GameState, plan: FacetPlan, now: number, o: { note?: string; hang?: string[] } = {}): GameState {
  const s = structuredClone(old), out = freshState(now, s.portrait.seed), rf = s.refraction, note = cleanNote(o.note || ''), hang = (o.hang || []).slice(0, 3);
  for (const k of STAYS) (out as unknown as Record<string, unknown>)[k] = s[k];
  out.loops = s.loops + 1; out.lastSeen = now;

  const F: GameState['odyssey']['flags'] = {};
  for (const [k, v] of Object.entries(s.odyssey.flags)) if (FLAG_STAYS.test(k)) F[k] = v;
  for (const k of FLAG_KNOWN) if (s.odyssey.flags[k]) F[k] = s.odyssey.flags[k];
  F.arrived = F.metWren = true;
  out.odyssey = { ...out.odyssey, revealed: true, revealedAt: s.odyssey.revealedAt, name: s.odyssey.name, session: s.odyssey.session + 1, flags: F, lastRealm: 'nexus' };

  // half remembered: a third of what there was between you (Wren: half); who they are to you, not what you did together
  for (const c of Object.keys(s.rel) as CharId[]) out.rel[c] = { ...(out.rel[c] ?? { seen: [], romance: false }), aff: Math.round(s.rel[c].aff / (c === 'wren' ? 2 : 3)), met: s.rel[c].met, seen: [], romance: false };
  // the Grotto: helpers gone, the turtle keeps Stillness (its moss) and what it dreamt
  out.grotto = { ...out.grotto, moss: s.grotto.moss, sleeps: s.grotto.sleeps, dreams: s.grotto.dreams, ach: s.grotto.ach, arrived: s.grotto.arrived };
  out.deep.muted = s.deep.muted; // a setting that lives in the old save

  const own = [...new Set([...rf.heirlooms, ...hang])], loreAt = { ...rf.loreAt }; for (const id of s.lore.found) loreAt[id] ??= s.loops + 1;
  const keepLast = (list: string[], add: string[]) => [...list.filter((x) => !add.includes(x)), ...add];
  out.refraction = {
    ...out.refraction, plan, past: [...rf.past, factOf(s, note)].slice(-PAST), heirlooms: own, hung: hang, verbs: keepLast(rf.verbs, [plan.verb]), mutSeen: keepLast(rf.mutSeen, plan.muts), frames: [...rf.frames, plan.frame], reached: reachedNow(s),
    echoes: rf.echoes, notes: note ? [...rf.notes, note] : rf.notes, anomalies: rf.anomalies, ending: rf.ending, turned: rf.turned + 1, greeted: rf.greeted, recognised: rf.recognised, base: { ...s.time.byWorld }, loreAt,
  };
  for (const h of hang) HANGS[h]?.(out);
  return out;
}

const warm = (c: CharId) => (s: GameState) => { s.rel[c].met = true; s.rel[c].aff = Math.max(s.rel[c].aff, MIN_AFF); };
/** what each heirloom changes in the Facet it was carried into */
export const HANGS: Record<string, (s: GameState) => void> = {
  bolt: (s) => { s.iron.up = { ...s.iron.up, [Object.keys(s.iron.up)[0] ?? 'gun']: 1 }; },
  page: (s) => { s.sky.up.ramp = Math.max(1, s.sky.up.ramp); },
  oilcan: (s) => { s.odyssey.lampsLit = 1; },
  seed: (s) => { s.refraction.eras.festival = 'kelp'; },
  ticket: () => { /* read where the Era begins: a second act is allowed */ },
  cup: warm('cassius'),
  photo: (s) => { warm('pip')(s); warm('bramble')(s); },
  kettle: warm('gallow'),
  helmet: (s) => { s.deep.up.scales = 1; },
  moss: (s) => { s.grotto.glow += 100; },
};

/** The sheet, before you agree: the same three lists the code above obeys. */
export function sheet(s: GameState, plan: FacetPlan) {
  return {
    keep: ['your name, and your portrait', 'account, skills and titles', 'everything you wear', 'Tide Marks, paper and scrap', 'the Archive, the ledger, the Collections', 'every place you have reached', 'your settings'],
    half: ['what people feel: a third of it', 'Wren: half', ...(s.grotto.arrived ? ['the turtle’s moss, and its dreams'] : [])],
    lose: ['the Deep’s stages, form and upgrades', 'pearls', 'progress in every other world', 'lamps and errands', 'what you did in the days that are over'],
    gives: plan.verb, takes: plan.n >= 3 ? plan.missing : null,
  };
}

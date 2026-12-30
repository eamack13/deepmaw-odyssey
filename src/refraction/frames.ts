// The twelve frames: what a Facet is about. A frame changes what you're trying to do, which is what keeps Facet 9 from being
// Facet 2 in other colours (docs/worlds/refraction.md, 8.3). `ready` frames can be offered; the rest wait until their aim can be played.
import type { GameState, WorldId } from '../state/gamestate';

export interface VerbDef { name: string; text: string }
export const VERBS: Record<string, VerbDef> = {
  recall: { name: 'Recall', text: 'put yourself back as you were, eight seconds ago' }, whistle: { name: 'Whistle', text: 'call whoever likes you best' },
  melt: { name: 'Melt', text: 'turn ice, wax and glass' }, skate: { name: 'Skate', text: 'go fast where it is frozen' },
  carry: { name: 'Carry flame', text: 'take a light where there is none' }, hush: { name: 'Hush', text: 'silence a circle: no alarms, no bells' },
  parley: { name: 'Parley', text: 'talk first, and be answered' }, lend: { name: 'Lend', text: 'give your ability to somebody else' },
  dig: { name: 'Dig', text: 'go down through what looks like the end' }, rope: { name: 'Rope', text: 'tie any two things' },
  question: { name: 'Question', text: 'ask an object where it has been' }, pocket: { name: 'Pocket', text: 'put a room in your pocket' },
  swap: { name: 'Swap', text: 'change places with what you see' }, taunt: { name: 'Taunt', text: 'be the only thing they look at' },
  dream: { name: 'Dream', text: 'walk into a sleeper' }, tuck: { name: 'Tuck in', text: 'stop a machine, kindly' },
  smudge: { name: 'Smudge', text: 'wipe an edge away. Walls too' }, pose: { name: 'Pose', text: 'become part of the scenery' },
  dance: { name: 'Dance', text: 'make them keep your time' }, bake: { name: 'Bake', text: 'make what somebody misses' },
  trim: { name: 'Trim', text: 'give one lamp’s hour to another' }, signal: { name: 'Signal', text: 'say it with the light' }, sit: { name: 'Sit', text: 'sit down, anywhere' },
};
/** what can be missing. `is` is only said from Facet 3 on: in Facet 2 the sheet won't say. `needs`: aims that can't do without it */
export const MISSING: Record<string, { is: string; not?: string[] }> = {
  marketnoise: { is: 'the Market’s noise' }, street: { is: 'one street' }, seacolour: { is: 'the sea’s colour' }, moon: { is: 'the moon', not: ['i-moon'] }, gallowanger: { is: 'Gallow’s anger' },
  tide: { is: 'the tide', not: ['d-tides', 'n-tide', 'g-tidal'] }, goodname: { is: 'your good name' }, trophy: { is: 'your first trophy' }, noise: { is: 'noise', not: ['x-rhyme', 'z-song'] },
  reflection: { is: 'your reflection' }, remember: { is: 'the word “remember”' }, answers: { is: 'Wren’s answers. She writes' }, enemy: { is: 'the enemy', not: ['d-allies', 'd-gifts', 'i-truce', 'n-guests', 'n-recycle'] },
};
export interface FrameDef { name: string; aim: string; how: string; verbs: string[]; missing: string[]; worlds: WorldId[]; atmos?: Partial<Record<'hour' | 'weather' | 'light' | 'palette', string>>; ready: boolean }
export const FRAMES: Record<string, FrameDef> = {
  return: { name: 'The Return', aim: 'Get everyone to one table, for one supper.', how: 'The same streets, a little off. Everybody half remembers you.', verbs: ['recall', 'whistle'], missing: ['marketnoise', 'street'], worlds: ['deep', 'nexus', 'grotto', 'skyward', 'irontide'], ready: true },
  thaw: { name: 'The Thaw', aim: 'The Deep is frozen. Bring one summer.', how: 'On foot, under the ice.', verbs: ['melt', 'skate'], missing: ['seacolour'], worlds: ['deep', 'skyward'], atmos: { weather: 'snow' }, ready: false },
  night: { name: 'The Long Night', aim: 'Keep one flame moving, from world to world.', how: 'No lamps are lit. You carry the light.', verbs: ['carry', 'hush'], missing: ['moon'], worlds: ['deep', 'nexus', 'skyward', 'smallworld'], atmos: { hour: 'long night' }, ready: false },
  truce: { name: 'The Truce', aim: 'End the war without winning it.', how: 'They talk first. Fighting is the failure.', verbs: ['parley', 'lend'], missing: ['gallowanger'], worlds: ['irontide', 'armada'], ready: false },
  flood: { name: 'The Flood Goes Out', aim: 'The water has gone. See what it left.', how: 'Cellars, streets below, ships on their sides.', verbs: ['dig', 'rope'], missing: ['tide'], worlds: ['nexus', 'deep'], ready: false },
  trial: { name: 'The Trial', aim: 'Someone took the bell. Everyone says it was you.', how: 'Find witnesses. One of them is lying.', verbs: ['question', 'pocket'], missing: ['goodname'], worlds: ['nexus', 'armada'], ready: false },
  rival: { name: 'The Rival’s Loop', aim: 'Cass is one step ahead of you, this time.', how: 'A race. She leaves you her leftovers.', verbs: ['swap', 'taunt'], missing: ['trophy'], worlds: ['deep', 'skyward', 'nexus'], ready: false },
  small: { name: 'The Small Hours', aim: 'Everyone is asleep. Wake five of them.', how: 'In by their dreams, from the Grotto.', verbs: ['dream', 'tuck'], missing: ['noise'], worlds: ['grotto', 'nexus'], atmos: { hour: 'long night' }, ready: false },
  gallery: { name: 'The Gallery', aim: 'Your portrait is finished. Spoil it.', how: 'Change yourself, in five places.', verbs: ['smudge', 'pose'], missing: ['reflection'], worlds: ['nexus', 'grotto'], ready: false },
  wedding: { name: 'The Wedding', aim: 'Pip and Bramble, again, for the first time.', how: 'Errands, songs, the longest table. Nobody fights.', verbs: ['dance', 'bake'], missing: ['remember'], worlds: ['skyward', 'nexus', 'smallworld'], ready: false },
  other: { name: 'The Other Keeper', aim: 'Wren left. You keep the light.', how: 'The worlds come to you.', verbs: ['trim', 'signal'], missing: ['answers'], worlds: ['nexus', 'armada'], ready: false },
  quiet: { name: 'The Quiet One', aim: 'Nothing is wrong.', how: 'No one will tell you what to do.', verbs: ['sit'], missing: ['enemy'], worlds: ['nexus', 'grotto', 'smallworld'], atmos: { weather: 'still' }, ready: false },
};
export const FRAME_IDS = Object.keys(FRAMES);

// ---------------------------------------------------------------- atmosphere
/** bg: the furthest dark or light; mid: ground; ink: text and edges; warm: what is on your side; foe: what isn't. Contrast is tested. */
export interface Palette { bg: string; mid: string; ink: string; warm: string; foe: string; /** how strongly it washes a world, 0..1 */ wash: number }
export const PALETTES: Record<string, Palette> = {
  'dusk rose': { bg: '#2a1626', mid: '#7a4a5e', ink: '#ffe6dc', warm: '#ffb890', foe: '#ff6a7a', wash: 0.4 },
  ash: { bg: '#1b1b1d', mid: '#5c5b5a', ink: '#ece8e0', warm: '#e8c48a', foe: '#e8705a', wash: 0.55 },
  'ink and one colour': { bg: '#0e0f14', mid: '#3c3f4a', ink: '#f2f0ea', warm: '#ffc24a', foe: '#ff5a5a', wash: 0.8 },
  verdigris: { bg: '#0d211d', mid: '#3f7a68', ink: '#e2f6ea', warm: '#ffd08a', foe: '#ff7a5e', wash: 0.4 },
  'bone and brass': { bg: '#2a2318', mid: '#8a7348', ink: '#fbf3df', warm: '#f2c25a', foe: '#ff7058', wash: 0.45 },
  'deep violet': { bg: '#170f2c', mid: '#4d3a86', ink: '#ece4ff', warm: '#ffc78a', foe: '#ff6a9a', wash: 0.4 },
  winter: { bg: '#16202c', mid: '#6c8294', ink: '#f2f8ff', warm: '#ffd9a0', foe: '#ff7a72', wash: 0.45 },
  'sodium lamp': { bg: '#201405', mid: '#8a5a1c', ink: '#fff0d0', warm: '#ffc04a', foe: '#ff6e4a', wash: 0.45 },
  seaglass: { bg: '#0c2229', mid: '#4a8a90', ink: '#e4fbfa', warm: '#ffe0a0', foe: '#ff7c70', wash: 0.35 },
  negative: { bg: '#e6ebe6', mid: '#a9b8b2', ink: '#14201e', warm: '#7a4a08', foe: '#b3202e', wash: 0.5 },
};
export const AXES = {
  palette: Object.keys(PALETTES),
  hour: ['always dusk', 'noon that doesn’t move', 'long night', 'dawn', 'the hour the bell rings', 'backwards'],
  weather: ['still', 'storm', 'snow', 'warm rain', 'fog', 'falling paper', 'ash', 'leaves'],
  light: ['lanterns only', 'one hard sun', 'moon', 'under water', 'candle', 'aurora'],
  mode: ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'],
  grain: ['clean', 'etching', 'watercolour', 'old film'],
} as const;
const lin = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const luminance = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
/** WCAG contrast ratio of two colours */
export const contrast = (a: string, b: string) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// ---------------------------------------------------------------- heirlooms
/** `from`: what this Facet has to have held for you to own it */
export interface Heirloom { name: string; does: string; said: string; from: (s: GameState) => boolean; /** a missing thing that would make it useless */ clash?: string }
const f = (k: string) => (s: GameState) => !!s.odyssey.flags[k];
export const HEIRLOOMS: Record<string, Heirloom> = {
  bolt: { name: 'Grandfather Rust’s bolt', does: 'The Maus starts with one module.', said: 'That’s off the Maus. He’ll want it back. He won’t say so.', from: (s) => s.iron.battles > 0 },
  page: { name: 'the First Page', does: 'The plane flies better from the first minute.', said: 'You kept it folded. Good. Pip will pretend she doesn’t mind.', from: f('foldedPage') },
  oilcan: { name: 'the oil can', does: 'One lamp stays lit.', said: 'That’s my oil can. That’s my father’s oil can.', from: (s) => s.odyssey.lampsLit >= 1 },
  seed: { name: 'a kelp seed, from before', does: 'The canal forest comes back with you.', said: 'It’s sprouting in your pocket. You did notice.', from: (s) => !!s.refraction.eras.festival },
  cup: { name: 'Cass’s dented cup', does: 'Cass starts out almost civil.', said: 'She’ll say she threw it at you. She did.', from: f('metCass') },
  ticket: { name: 'the festival ticket', does: 'The Dry Festival lets you in twice.', said: 'Admit one. It’s four hundred years old. Where did you get this?', from: (s) => !!s.refraction.eras.festival },
  photo: { name: 'Bramble’s photograph', does: 'Pip and Bramble start as friends.', said: 'They look happy. She’s blurred. She never could hold still.', from: (s) => s.rel.bramble.met },
  kettle: { name: 'Gallow’s kettle', does: 'Gallow starts out warm.', said: 'He carried that through a war. You must have asked nicely.', from: (s) => s.rel.gallow.met },
  helmet: { name: 'your own helmet, older', does: 'One more heart in the Deep.', said: 'You had two of them, then. You only ever wear the one.', from: (s) => s.deep.form >= 4 },
  moss: { name: 'a cushion of moss', does: 'The Grotto starts with a hundred glow.', said: 'It’s warm. Why is it warm?', from: (s) => s.grotto.arrived },
};
export const HANG = 3;
/** what you could hang: what this Facet gave you, and what you brought into it */
export const owned = (s: GameState) => Object.keys(HEIRLOOMS).filter((k) => s.refraction.heirlooms.includes(k) || HEIRLOOMS[k].from(s));

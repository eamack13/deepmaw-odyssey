// The Portrait, part 1: a pure function from the save to a "painting spec".
// No canvas here, so it is unit-testable: the same save always gives the same spec, and
// different seeds give visibly different portraits (spec 2.4).
import type { GameState, WorldId, Traits } from '../state/gamestate';
import { TRAIT_KEYS } from '../state/gamestate';
import { mulberry32, hashString } from '../engine/rng';

export type PWorld = Exclude<WorldId, 'nexus' | 'refraction'>;
export const P_WORLDS: PWorld[] = ['deep', 'skyward', 'irontide', 'grotto', 'armada', 'smallworld'];

export interface Stroke { x: number; y: number; len: number; ang: number; w: number; col: string; a: number }
export interface Crack { pts: [number, number][]; hue: number; w: number }
export interface Mark { kind: string; x: number; y: number; s: number; r: number; col: string }

import { stepOf } from '../realms/nexus/look/dust';
export interface PortraitSpec {
  /** what he's done with J (src/realms/nexus/look/dust.ts): how far it's got, 0 to 5 */ dust?: number;
  seed: number;
  name: string;
  form: number; // the fish's form from the Deep
  weights: Record<PWorld, number>; // share of influence 0..1 (sums to ~1)
  dominant: PWorld;
  traits: Traits; // -1..1
  expr: { brow: number; browInner: number; lid: number; pupil: number; mouth: number; mouthOpen: number; tilt: number; gazeX: number; gazeY: number; tear: number; sparkle: number };
  pal: { bg0: string; bg1: string; glow: string; suit: string; suitDark: string; brass: string; fish: string; fishDark: string; belly: string; iris: string; accent: string; frame: string };
  strokes: Stroke[];
  marks: Mark[];
  cracks: Crack[];
  hidden: { ch: string; x: number; y: number; a: number }[];
  frameSeed: number;
}

// world palettes for the background and accents
const WORLD_PAL: Record<PWorld, { bg0: string; bg1: string; glow: string; accent: string }> = {
  deep: { bg0: '#05121f', bg1: '#123a4a', glow: '#7fe3ff', accent: '#2a8396' },
  skyward: { bg0: '#3a5b80', bg1: '#f6dca0', glow: '#fff3c0', accent: '#ffcf6a' },
  irontide: { bg0: '#1c1712', bg1: '#5a3a22', glow: '#ff8a3a', accent: '#8a4a26' },
  grotto: { bg0: '#06201c', bg1: '#2f5f48', glow: '#7fffe0', accent: '#6aa85a' },
  armada: { bg0: '#1a1f26', bg1: '#5a646e', glow: '#dfe6ee', accent: '#7a1f2a' },
  smallworld: { bg0: '#0b1230', bg1: '#3a3f8a', glow: '#ffe8a8', accent: '#ff5a6a' },
};

function hex(h: string): [number, number, number] { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function toHex(c: [number, number, number]) { return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
export function mixHex(a: string, b: string, t: number) { const A = hex(a), B = hex(b); return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); }
function blend(cols: [string, number][]) { let r = 0, g = 0, b = 0, w = 0; for (const [c, k] of cols) { const h = hex(c); r += h[0] * k; g += h[1] * k; b += h[2] * k; w += k; } return toHex([r / w, g / w, b / w]); }

export function worldWeights(s: GameState): Record<PWorld, number> {
  const t = s.time.byWorld;
  // the prologue always counts: the Deep is where you came from
  const raw: Record<PWorld, number> = { deep: (t.deep || 0) + 600 + s.deep.cleared * 120, skyward: (t.skyward || 0) + (s.sky?.morphSeen || 0) * 240, irontide: t.irontide || 0, grotto: t.grotto || 0, armada: t.armada || 0, smallworld: t.smallworld || 0 };
  const sum = P_WORLDS.reduce((a, w) => a + raw[w], 0) || 1;
  const out = {} as Record<PWorld, number>;
  for (const w of P_WORLDS) out[w] = raw[w] / sum;
  return out;
}

export function portraitSpec(s: GameState): PortraitSpec {
  const seed = (s.portrait.seed ^ hashString(s.odyssey.name || 'diver')) >>> 0;
  const R = mulberry32(seed);
  const r = (a: number, b: number) => a + R() * (b - a);
  const weights = worldWeights(s);
  const dominant = P_WORLDS.reduce((a, w) => (weights[w] > weights[a] ? w : a), 'deep' as PWorld);
  const traits = {} as Traits;
  for (const k of TRAIT_KEYS) traits[k] = Math.max(-1, Math.min(1, (s.traits[k] || 0) / 10));
  const T = traits;

  // ---- palette: a blend of the worlds you live in, tinted by the history of what you did
  const bg0 = blend(P_WORLDS.map((w) => [WORLD_PAL[w].bg0, weights[w] + 0.001] as [string, number]));
  let bg1 = blend(P_WORLDS.map((w) => [WORLD_PAL[w].bg1, weights[w] + 0.001] as [string, number]));
  const glow = blend(P_WORLDS.map((w) => [WORLD_PAL[w].glow, weights[w] + 0.001] as [string, number]));
  const hist = s.portrait.history.filter((h) => /^#[0-9a-f]{6}$/i.test(h));
  if (hist.length) bg1 = mixHex(bg1, hist[Math.floor(R() * hist.length)], 0.35);
  // warmth warms the light, sorrow cools it
  bg1 = mixHex(bg1, T.warmth > 0 ? '#ffb070' : '#5070c0', Math.abs(T.warmth) * 0.18);
  bg1 = mixHex(bg1, '#3a4a80', Math.max(0, T.sorrow) * 0.25);
  const accent = hist.length ? hist[hist.length - 1] : WORLD_PAL[dominant].accent;
  const form = Math.max(0, Math.min(4, s.deep.form | 0));
  const FISH = [['#a7ecdf', '#4fbdb5', '#f2fff9', '#2b5e66'], ['#6fd8cb', '#2a95a0', '#ecfff7', '#1f4f63'], ['#3fb1c2', '#1f5d8a', '#e6f7f1', '#e3a23a'], ['#2a8396', '#16324f', '#d8ede5', '#f2c14e'], ['#33459a', '#121637', '#cbd6f2', '#6ff3ff']][form];
  // iron greys the fish; skyward pales it toward penguin black and white
  let fish = mixHex(FISH[0], '#8a8f96', weights.irontide * 0.8);
  fish = mixHex(fish, '#f4f4f0', weights.skyward * 0.7);
  let fishDark = mixHex(FISH[1], '#3b4148', weights.irontide * 0.8);
  fishDark = mixHex(fishDark, '#15161a', weights.skyward * 0.8);
  const pal = {
    bg0, bg1, glow,
    suit: mixHex(mixHex('#2c4a52', '#5a3a22', weights.irontide), '#3a4a3a', weights.grotto * 0.6),
    suitDark: mixHex('#122428', '#1c1712', weights.irontide),
    brass: mixHex(mixHex('#c9a24a', '#8a6a3a', weights.irontide * 0.7), '#7aa86a', weights.grotto * 0.5),
    fish, fishDark, belly: FISH[2], iris: FISH[3], accent,
    frame: mixHex('#b8913a', '#6a6a72', weights.irontide * 0.6),
  };

  // ---- expression from the six traits
  const expr = {
    brow: -T.courage * 0.35 + T.guard * 0.25 - T.wonder * 0.2, // + = lowered/stern
    browInner: Math.max(0, T.sorrow) * 0.6 - Math.max(0, T.mirth) * 0.1, // raised inner brow = sadness
    lid: Math.max(0, T.guard) * 0.45 + Math.max(0, -T.wonder) * 0.2, // 0 open .. 1 closed
    pupil: 0.45 + T.wonder * 0.18 + T.warmth * 0.05,
    mouth: T.warmth * 0.6 + T.mirth * 0.5 - T.sorrow * 0.6, // + smile
    mouthOpen: Math.max(0, T.mirth) * 0.4 + Math.max(0, T.wonder) * 0.2,
    tilt: T.courage * 0.1 + T.mirth * 0.06 + r(-0.04, 0.04),
    gazeX: r(-0.3, 0.3) + T.guard * 0.25,
    gazeY: -T.wonder * 0.35 + T.sorrow * 0.3,
    tear: Math.max(0, T.sorrow - 0.35),
    sparkle: Math.max(0, T.mirth) * 0.8 + Math.max(0, T.wonder) * 0.6,
  };

  // ---- background brushwork, unique per seed
  const strokes: Stroke[] = [];
  const nStrokes = 140;
  for (let i = 0; i < nStrokes; i++) {
    const y = r(0, 1), x = r(0, 1);
    const col = mixHex(bg0, bg1, Math.min(1, Math.max(0, 1 - y + r(-0.3, 0.3))));
    strokes.push({ x, y, len: r(0.05, 0.22), ang: r(-0.5, 0.5) + (R() < 0.3 ? Math.PI / 2 : 0), w: r(0.006, 0.03), col: R() < 0.08 ? glow : col, a: r(0.15, 0.5) });
  }

  // ---- world marks: the body records where you have been
  const marks: Mark[] = [];
  const add = (kind: string, n: number, col: string, region: () => [number, number], s = [0.6, 1.4]) => {
    for (let i = 0; i < n; i++) { const [x, y] = region(); marks.push({ kind, x, y, s: r(s[0], s[1]), r: r(0, Math.PI * 2), col }); }
  };
  const onHelmet = (): [number, number] => { const a = r(0, Math.PI * 2), d = Math.sqrt(R()) * 0.85; return [0.5 + Math.cos(a) * d * 0.25, 0.42 + Math.sin(a) * d * 0.25]; };
  const onSuit = (): [number, number] => [r(0.18, 0.82), r(0.74, 0.97)];
  const onFish = (): [number, number] => [r(0.4, 0.62), r(0.37, 0.47)];
  const W = weights;
  add('scale', Math.round(W.deep * 40), mixHex(pal.fishDark, '#7fe3ff', 0.3), onFish, [0.5, 1]);
  add('freckle', Math.round(W.deep * 14), '#7fe3ff', onFish, [0.3, 0.7]);
  add('feather', Math.round(W.skyward * 36), '#fffaf0', () => (R() < 0.5 ? onSuit() : [r(0.25, 0.75), r(0.64, 0.74)]));
  add('down', Math.round(W.skyward * 30), '#ffffff', onFish, [0.3, 0.8]);
  add('rivet', Math.round(W.irontide * 30), '#d8d0c0', onSuit, [0.5, 0.9]);
  add('rust', Math.round(W.irontide * 22), '#8a4a26', () => (R() < 0.6 ? onSuit() : onHelmet()), [0.8, 2]);
  add('scar', Math.round(W.irontide * 6), '#e8d8c8', onFish, [0.8, 1.4]);
  add('moss', Math.round(W.grotto * 34), '#6aa85a', () => (R() < 0.7 ? onSuit() : [r(0.3, 0.7), r(0.62, 0.7)]), [0.6, 1.6]);
  add('lichen', Math.round(W.grotto * 18), '#c8d88a', onSuit, [0.4, 0.9]);
  add('salt', Math.round(W.armada * 40), '#f4f2ea', () => (R() < 0.5 ? onSuit() : onHelmet()), [0.3, 0.8]);
  add('medal', Math.min(5, Math.round(W.armada * 9)), '#e8c060', () => [r(0.3, 0.45), r(0.8, 0.9)], [0.9, 1.1]);
  if (W.armada > 0.12) marks.push({ kind: 'ribbon', x: 0.62, y: 0.83, s: 1, r: 0, col: '#111111' });
  add('star', Math.round(W.smallworld * 40), '#ffe8a8', () => { const a = r(-Math.PI, 0), d = r(0.3, 0.42); return [0.5 + Math.cos(a) * d, 0.42 + Math.sin(a) * d]; }, [0.3, 1]);

  // ---- every loop adds a crack of refracted light
  const cracks: Crack[] = [];
  for (let i = 0; i < Math.min(40, s.loops); i++) {
    const pts: [number, number][] = [];
    let x = r(0.05, 0.95), y = R() < 0.5 ? 0 : r(0, 1);
    let a = Math.atan2(0.42 - y, 0.5 - x) + r(-0.8, 0.8);
    for (let k = 0; k < 9; k++) { pts.push([x, y]); x += Math.cos(a) * r(0.03, 0.08); y += Math.sin(a) * r(0.03, 0.08); a += r(-0.6, 0.6); }
    cracks.push({ pts, hue: r(0, 360), w: r(0.003, 0.007) });
  }

  // ---- ARG: letters hidden in the brushwork; they only line up when warmth and wonder are both high
  const msg = 'IT WAS ALWAYS YOU';
  const align = Math.max(0, Math.min(1, (T.warmth + T.wonder) / 1.4));
  const hidden = [...msg].map((ch, i) => ({ ch, x: 0.12 + (i / msg.length) * 0.76 + (1 - align) * r(-0.08, 0.08), y: 0.955 + (1 - align) * r(-0.4, 0.02), a: 0.05 + align * 0.18 }));

  return { dust: stepOf(s.odyssey.flags), seed, name: s.odyssey.name, form, weights, dominant, traits, expr, pal, strokes, marks, cracks, hidden, frameSeed: seed % 9973 };
}

/** A short plain-English description of the portrait, used by characters and the Studio. */
export function describePortrait(p: PortraitSpec): string {
  const w = p.weights, bits: string[] = [];
  const top = [...P_WORLDS].sort((a, b) => w[b] - w[a]);
  const words: Record<PWorld, string> = { deep: 'scaled and dark-eyed', skyward: 'soft with down', irontide: 'riveted and scarred', grotto: 'mossed and still', armada: 'salt-crusted and decorated', smallworld: 'crowned with tiny stars' };
  bits.push(words[top[0]]);
  if (w[top[1]] > 0.15) bits.push(words[top[1]]);
  const T = p.traits;
  const mood = T.sorrow > 0.4 ? 'grieving' : T.mirth > 0.4 ? 'amused' : T.warmth > 0.4 ? 'kind' : T.guard > 0.4 ? 'guarded' : T.courage > 0.4 ? 'defiant' : T.wonder > 0.4 ? 'wide-eyed' : T.warmth < -0.4 ? 'cold' : 'unreadable';
  return `${bits.join(', ')}; the expression ${mood}${p.cracks.length ? `; ${p.cracks.length} crack${p.cracks.length > 1 ? 's' : ''} of light` : ''}`;
}

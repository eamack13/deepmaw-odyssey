// The Wardrobe and the Trade Letters (spec 2.16). Cosmetics only: a forged letter can never give anyone an advantage.
import type { GameState } from '../state/gamestate';
import { crc32, fromB64Url, toB64Url } from '../state/codec';
import { SKILL_IDS, levelOf, skillOf, type Skill } from './account';

export type Slot = 'suit' | 'metal' | 'fish';
export const SLOTS: Record<Slot, string> = { suit: 'Suit', metal: 'Helmet', fish: 'The fish inside' };
/** cost in Tide Marks (these can be traded), or something you have to have done (these cannot) */
export interface Cosmetic { id: string; slot: Slot; name: string; cols: [string, string?, string?]; cost?: number; need?: { text: string; ok: (s: GameState) => boolean } }
const lvl = (n: number) => ({ text: `Account level ${n}`, ok: (s: GameState) => levelOf(s.account.xp).n >= n });
const skill = (k: Skill, n: number, name: string) => ({ text: `${name} ${n}`, ok: (s: GameState) => skillOf(s, k).n >= n });
export const COSMETICS: Cosmetic[] = [
  { id: 's_harbour', slot: 'suit', name: 'Harbour blue', cols: ['#3f5f86'], cost: 2 },
  { id: 's_oxblood', slot: 'suit', name: 'Oxblood', cols: ['#7a3034'], cost: 2 },
  { id: 's_moss', slot: 'suit', name: 'Moss', cols: ['#566b34'], cost: 2 },
  { id: 's_mustard', slot: 'suit', name: 'Lifeboat yellow', cols: ['#b98a2e'], cost: 3 },
  { id: 's_plum', slot: 'suit', name: 'Lantern Court plum', cols: ['#5d3f6e'], cost: 3 },
  { id: 's_ink', slot: 'suit', name: 'Ink', cols: ['#23262f'], cost: 4 },
  { id: 's_salt', slot: 'suit', name: 'Bleached salt', cols: ['#c9c6b8'], cost: 4 },
  { id: 's_rose', slot: 'suit', name: 'Reef rose', cols: ['#b8667a'], cost: 4 },
  { id: 's_wick', slot: 'suit', name: 'Wick white', cols: ['#e8dfc4'], need: lvl(25) },
  { id: 's_grave', slot: 'suit', name: 'Gravekeeper', cols: ['#39483f'], need: skill('lore', 10, 'Lore') },
  { id: 'm_copper', slot: 'metal', name: 'Copper', cols: ['#c46a3c'], cost: 3 },
  { id: 'm_pewter', slot: 'metal', name: 'Pewter', cols: ['#8b9298'], cost: 3 },
  { id: 'm_verdigris', slot: 'metal', name: 'Verdigris', cols: ['#4f9a86'], cost: 4 },
  { id: 'm_black', slot: 'metal', name: 'Gunmetal', cols: ['#3f434c'], need: skill('gunnery', 10, 'Gunnery') },
  { id: 'm_silver', slot: 'metal', name: 'Silver', cols: ['#d6dce4'], cost: 6 },
  { id: 'm_rose', slot: 'metal', name: 'Rose gold', cols: ['#d99a86'], cost: 6 },
  { id: 'm_gold', slot: 'metal', name: 'Bright gold', cols: ['#ffcf4a'], need: lvl(50) },
  { id: 'f_clown', slot: 'fish', name: 'Ember', cols: ['#ff7a2e', '#a8321a', '#fff2dc'], cost: 3 },
  { id: 'f_moon', slot: 'fish', name: 'Moonlit', cols: ['#b9c8e8', '#5a6a9a', '#f4f7ff'], cost: 3 },
  { id: 'f_violet', slot: 'fish', name: 'Violet', cols: ['#a06ae0', '#4a2a86', '#eadcff'], cost: 3 },
  { id: 'f_lime', slot: 'fish', name: 'Kelp light', cols: ['#8fd04a', '#3a6a2a', '#f2ffd8'], cost: 4 },
  { id: 'f_koi', slot: 'fish', name: 'Paper koi', cols: ['#f4efe4', '#d8402e', '#ffffff'], cost: 5 },
  { id: 'f_midnight', slot: 'fish', name: 'Midnight', cols: ['#2c3a78', '#0e1234', '#7fe3ff'], need: skill('swimming', 15, 'Swimming') },
  { id: 'f_gold', slot: 'fish', name: 'The gold one', cols: ['#ffd24a', '#b8741a', '#fff6cf'], need: { text: 'every skill at 10', ok: (s) => SKILL_IDS.every((k) => skillOf(s, k).n >= 10) } },
];
export const COSMETIC: Record<string, Cosmetic> = Object.fromEntries(COSMETICS.map((c) => [c.id, c]));

export interface WardrobeState { own: string[]; wear: Partial<Record<Slot, string>>; /** letters this save has already opened */ opened: string[]; sent: number }
export function freshWardrobe(): WardrobeState { return { own: [], wear: {}, opened: [], sent: 0 }; }

export const has = (s: GameState, id: string) => { const c = COSMETIC[id]; return !!c && (c.need ? c.need.ok(s) : s.wardrobe.own.includes(id)); };
export function buy(s: GameState, id: string): boolean {
  const c = COSMETIC[id]; if (!c?.cost || has(s, id) || s.wallet.tideMarks < c.cost) return false;
  s.wallet.tideMarks -= c.cost; s.wardrobe.own.push(id); return true;
}
/** put it on; wearing what you wear takes it off again */
export function wear(s: GameState, id: string) { const c = COSMETIC[id]; if (!has(s, id)) return; if (s.wardrobe.wear[c.slot] === id) delete s.wardrobe.wear[c.slot]; else s.wardrobe.wear[c.slot] = id; }
export function worn(s: GameState, slot: Slot): Cosmetic | null { const id = s.wardrobe.wear[slot]; return id && has(s, id) ? COSMETIC[id] : null; }

// ---------------------------------------------------------------- Trade Letters
// DML1.<base64url(JSON)>.<crc32>. What goes in leaves your save when you seal it. A letter opens once per save.
export const MAX_MARKS = 20;
export interface Letter { id: string; from: string; item?: string; marks: number; note: string }
const clean = (t: unknown, n: number) => String(t ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export function sealLetter(s: GameState, o: { item?: string; marks?: number; note?: string }, id: string): string {
  const marks = Math.floor(o.marks || 0), W = s.wardrobe;
  if (!o.item && !marks) throw new Error('Put something in the envelope first.');
  if (marks < 0 || marks > MAX_MARKS || marks > s.wallet.tideMarks) throw new Error('You don’t have that many Tide Marks to send.');
  if (o.item && !W.own.includes(o.item)) throw new Error('That isn’t yours to send.');
  s.wallet.tideMarks -= marks; W.sent++;
  if (o.item) { W.own = W.own.filter((x) => x !== o.item); for (const k of Object.keys(W.wear) as Slot[]) if (W.wear[k] === o.item) delete W.wear[k]; }
  const L: Letter = { id, from: clean(s.odyssey.name || 'a Diver', 24), marks, note: clean(o.note, 140), ...(o.item ? { item: o.item } : {}) }, body = toB64Url(JSON.stringify(L));
  return `DML1.${body}.${crc32(body).toString(16).padStart(8, '0')}`;
}
export function readLetter(code: string): Letter {
  const m = /^DML1\.([A-Za-z0-9_-]{1,2000})\.([0-9a-f]{8})$/.exec(code.replace(/\s+/g, ''));
  if (!m) throw new Error('That doesn’t look like a Trade Letter.');
  if (crc32(m[1]).toString(16).padStart(8, '0') !== m[2]) throw new Error('The seal is broken: part of the letter is missing. Copy all of it.');
  let r: Record<string, unknown>; try { r = JSON.parse(fromB64Url(m[1])); } catch { throw new Error('The ink has run. This letter can’t be read.'); }
  const item = typeof r?.item === 'string' && COSMETIC[r.item]?.cost ? r.item : undefined, marks = Math.max(0, Math.min(MAX_MARKS, Math.floor(Number(r?.marks) || 0))), id = clean(r?.id, 40);
  if (!id || (!item && !marks)) throw new Error('The envelope is empty.');
  return { id, from: clean(r.from, 24) || 'a Diver', item, marks, note: clean(r.note, 140) };
}
/** Open a letter: what was inside is yours. An item you already have arrives as half its price in Tide Marks. */
export function openLetter(s: GameState, code: string): { letter: Letter; marks: number; item?: Cosmetic } {
  const L = readLetter(code), W = s.wardrobe; if (W.opened.includes(L.id)) throw new Error('You have already opened this letter.');
  W.opened.push(L.id); let marks = L.marks, item: Cosmetic | undefined;
  if (L.item) { if (W.own.includes(L.item)) marks += Math.ceil(COSMETIC[L.item].cost! / 2); else { W.own.push(L.item); item = COSMETIC[L.item]; } }
  s.wallet.tideMarks += marks; return { letter: L, marks, item };
}

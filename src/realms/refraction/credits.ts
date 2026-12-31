// The end that isn't one: names going up over the street as it is, and then the street goes on (docs/worlds/refraction.md, 10).
import type { GameState } from '../../state/gamestate';
import type { EraId } from './roofs';

/** Facet 3 at the earliest, once every day that's over has been walked into, in this life or another */
export const ERAS: EraId[] = ['festival', 'coral', 'fair', 'launch'];
export function mayEnd(s: GameState): boolean { const seen = new Set([...s.refraction.past.flatMap((p) => Object.keys(p.eras).filter((k) => p.eras[k])), ...Object.keys(s.refraction.eras).filter((k) => s.refraction.eras[k])]); return s.loops >= 2 && !s.refraction.ending && ERAS.every((e) => seen.has(e)); }

export type Row = { t: string; k: 'title' | 'head' | 'line' | 'gap' };
export function creditRows(s: GameState): Row[] {
  const n = s.odyssey.name || 'Diver', r = s.refraction, R: Row[] = [], head = (t: string, ...l: string[]) => { R.push({ t, k: 'head' }, ...l.map((x) => ({ t: x, k: 'line' as const })), { t: '', k: 'gap' }); };
  R.push({ t: 'DEEPMAW: ODYSSEY', k: 'title' }, { t: '', k: 'gap' });
  head('The Diver', n); head('The lamps', 'Wren Vane', 'and, before her, a man mending something'); head('Second place', 'Cass Thorne', '(first, on one occasion)'); head('Paint', 'the Painter, darling');
  head('Weights and measures', 'Mother Brine', 'Mortimer'); head('Aeroplanes', 'Pip'); head('Aeroplanes coming down safely', 'Bramble'); head('The war', 'Sergeant Gallow, who is sorry about the noise'); head('Asleep', 'the Gardener'); head('The dead, by name', 'Captain Harrow');
  head('Letters', 'Aster Vale, unsent'); head('Rain', 'itself');
  head('With things lent, for nothing, by people who’ll never know', 'Quaternius', 'Kenney', 'ambientCG', 'Poly Haven', 'methodical pixel'); 
  head('Turned', `${r.turned} ${r.turned === 1 ? 'time' : 'times'}, by you`); if (r.notes.length) head('Additional writing', n);
  head('The fourteenth lamp', '—'); R.push({ t: 'Thank you for climbing all those stairs.', k: 'line' }, { t: '', k: 'gap' }, { t: '', k: 'gap' });
  return R;
}
export const GAP: Record<Row['k'], number> = { title: 70, head: 27, line: 32, gap: 34 }, SPEED = 34;
export const creditsLong = (rows: Row[], h: number) => (rows.reduce((a, r) => a + GAP[r.k], 0) + h) / SPEED;

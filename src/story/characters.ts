// The cast, as data. Looks are parameters for the Nexus renderer (src/realms/nexus/people.ts).
import type { CharId, GameState } from '../state/gamestate';

export interface CharDef {
  id: CharId;
  name: string;
  title: string;
  color: string; // name colour in dialogue, and the colour they add to the Portrait's history
  romanceable: boolean;
  look: { kind: 'wren' | 'cassius' | 'painter' | 'brine' | 'keeper' | 'echo' | 'penguin' | 'turtle' | 'crab'; h: number; coat: string; skin: string; hair: string; accent: string };
}

export const CHARS: Record<string, CharDef> = {
  wren: { id: 'wren', name: 'Wren Vane', title: "the Keeper's daughter", color: '#ffcf8a', romanceable: true, look: { kind: 'wren', h: 1.0, coat: '#1e1a2a', skin: '#e9ddd2', hair: '#14101a', accent: '#ffb35a' } },
  cassius: { id: 'cassius', name: 'Cass Thorne', title: 'a rival diver', color: '#c9d6ff', romanceable: true, look: { kind: 'cassius', h: 1.12, coat: '#22262e', skin: '#d8c8b8', hair: '#c8c2b8', accent: '#9fb4ff' } },
  painter: { id: 'painter', name: 'The Painter', title: 'painter of your Portrait', color: '#e8a0c8', romanceable: false, look: { kind: 'painter', h: 1.22, coat: '#2a1420', skin: '#d0c0d0', hair: '#0a0608', accent: '#e86aa0' } },
  brine: { id: 'brine', name: 'Mother Brine', title: 'the Market', color: '#9fe0c0', romanceable: false, look: { kind: 'brine', h: 0.9, coat: '#3a4a3a', skin: '#c8a888', hair: '#d8d0c0', accent: '#ff8a5c' } },
  keeper: { id: 'keeper', name: 'The Keeper', title: 'missing', color: '#fff1c8', romanceable: false, look: { kind: 'keeper', h: 1.08, coat: '#2a2418', skin: '#d8c8b0', hair: '#e8e0d0', accent: '#fff1c8' } },
  pip: { id: 'pip', name: 'Pip Featherstone', title: 'a builder of wings, Skyward', color: '#ffb36a', romanceable: false, look: { kind: 'penguin', h: 0.85, coat: '#2e3a5a', skin: '#fff4dc', hair: '#2e3a5a', accent: '#d8584a' } },
  bramble: { id: 'bramble', name: 'Bramble Featherstone', title: 'Pip’s wife, Skyward', color: '#f4a0c8', romanceable: false, look: { kind: 'penguin', h: 0.82, coat: '#3a4568', skin: '#fff4dc', hair: '#3a4568', accent: '#f4d0e0' } },
  fennimore: { id: 'fennimore', name: 'Fennimore', title: 'the fish restaurant, Skyward', color: '#9fd8ff', romanceable: false, look: { kind: 'penguin', h: 0.85, coat: '#34405e', skin: '#fff4dc', hair: '#34405e', accent: '#ffffff' } },
  gardener: { id: 'gardener', name: 'The Gardener', title: 'keeper of the Still Grotto', color: '#9fe0c0', romanceable: false, look: { kind: 'turtle', h: 1, coat: '#5a6a4a', skin: '#a8b89a', hair: '#e8f0e0', accent: '#9ff8e8' } },
  gallow: { id: 'gallow', name: 'Sergeant Gallow', title: 'the Kelpford Crab Column, Iron Tide', color: '#ff9a6a', romanceable: false, look: { kind: 'crab', h: 1, coat: '#9a2a1a', skin: '#d8582a', hair: '#5a5a4a', accent: '#c8c0a0' } },
  ilse: { id: 'ilse', name: 'Captain Harrow', title: 'the Second Bell, the Grey Armada', color: '#b8c8d8', romanceable: false, look: { kind: 'wren', h: 1.1, coat: '#2c3a48', skin: '#cdb8a4', hair: '#9a9a9c', accent: '#a8894a' } },
  mara: { id: 'mara', name: 'Mara Vey', title: 'of the Tidebound', color: '#8ad0d8', romanceable: false, look: { kind: 'wren', h: 1.04, coat: '#24464a', skin: '#b08a72', hair: '#3a5a5e', accent: '#8ad0d8' } },
  aster: { id: 'aster', name: 'Aster Vale', title: 'sits by the flower, the Small World', color: '#a9d6ff', romanceable: false, look: { kind: 'wren', h: 0.98, coat: '#5b76a6', skin: '#c99a78', hair: '#a9a9ae', accent: '#e2d3ac' } },
  echo: { id: 'echo', name: 'D.', title: 'the Diver Who Came Before', color: '#ff8aa0', romanceable: false, look: { kind: 'echo', h: 1.0, coat: '#0a0a10', skin: '#ffffff', hair: '#000000', accent: '#ff8aa0' } },
};

/** Relationship levels. Every scene can check these; every level-up is announced (visible progress). */
export const REL_LEVELS = [
  { at: 0, name: 'Stranger' },
  { at: 10, name: 'Acquaintance' },
  { at: 25, name: 'Friend' },
  { at: 45, name: 'Close' },
  { at: 70, name: 'Devoted' },
  { at: 90, name: 'Bound' },
];
export function relLevel(aff: number) { let i = 0; for (let k = 0; k < REL_LEVELS.length; k++) if (aff >= REL_LEVELS[k].at) i = k; return i; }
export function relName(s: GameState, id: CharId) {
  const r = s.rel[id]; const lv = relLevel(r.aff);
  return r.romance && lv >= 4 ? 'Beloved' : REL_LEVELS[lv].name;
}

// The Nexus, authored once as data. The 2D view unrolls it as a promenade (x = position along it);
// the 3D view (M4) bends the same promenade into a ring around the Lighthouse.
import type { CharId, GameState } from '../../state/gamestate';

export type LandmarkKind = 'tidegate' | 'steps' | 'note' | 'plaque' | 'market' | 'board' | 'post' | 'archive' | 'lighthouse' | 'studio' | 'forge' | 'vault' | 'trophies' | 'seawall' | 'skystair' | 'irongate' | 'well' | 'rush' | 'pier' | 'observatory' | 'wardrobe';

export interface Landmark {
  id: string;
  kind: LandmarkKind;
  x: number; // centre along the promenade
  w: number; // facade width
  h: number; // facade height
  name: string;
  sub?: string; // shown when closed: a glimpse of what's there
  needLamp?: number; // opens when this many lamps are lit
  portal?: string; // world id this leads to
  district: string;
}

export const NEXUS_WIDTH = 6400;
export const LIGHTHOUSE_X = 3000;

export const LANDMARKS: Landmark[] = [
  { id: 'steps', kind: 'steps', x: 260, w: 360, h: 120, name: 'The Drowned Steps', district: 'the Steps' },
  { id: 'tidegate', kind: 'tidegate', x: 420, w: 220, h: 300, name: 'The Tide Gate', sub: 'Down into the Deep', portal: 'deep', district: 'the Steps' },
  { id: 'plaque', kind: 'plaque', x: 640, w: 40, h: 60, name: 'A brass plaque', district: 'the Steps' },
  { id: 'note', kind: 'note', x: 760, w: 30, h: 20, name: 'A note under a stone', district: 'the Steps' },
  { id: 'market', kind: 'market', x: 1150, w: 300, h: 220, name: 'Mother Brine’s Market', district: 'Candle Row' },
  { id: 'board', kind: 'board', x: 1500, w: 120, h: 150, name: 'The Quest Board', sub: 'Notices, mostly about a missing crab mayor', needLamp: 5, district: 'Candle Row' },
  { id: 'post', kind: 'post', x: 1760, w: 260, h: 300, name: 'The Post Office', sub: 'Trade Letters — opens when the seventh lamp is lit', needLamp: 7, district: 'Candle Row' },
  { id: 'archive', kind: 'archive', x: 2240, w: 380, h: 360, name: 'The Archive', sub: 'Every fragment you’ve found', district: 'Candle Row' },
  { id: 'lighthouse', kind: 'lighthouse', x: LIGHTHOUSE_X, w: 300, h: 900, name: 'The Lighthouse', district: 'the Lighthouse' },
  { id: 'studio', kind: 'studio', x: 3620, w: 300, h: 330, name: 'The Painter’s Studio', district: 'Gallery Lane' },
  { id: 'wardrobe', kind: 'wardrobe', x: 3980, w: 200, h: 260, name: 'The Wardrobe', sub: 'Shuttered. Mannequins in the window wear your old fins.', needLamp: 3, district: 'Gallery Lane' },
  { id: 'trophies', kind: 'trophies', x: 4300, w: 260, h: 310, name: 'The Hall of Trophies', sub: 'Behind the glass: the Leviathan’s tooth. Cassius says it’s his.', needLamp: 2, district: 'Gallery Lane' },
  { id: 'skystair', kind: 'skystair', x: 4720, w: 240, h: 520, name: 'The Sky Stair', sub: 'A spiral stair into the clouds. The wind is dead.', needLamp: 1, portal: 'skyward', district: 'the High Quarter' },
  { id: 'forge', kind: 'forge', x: 5100, w: 260, h: 280, name: 'The Forge', sub: 'Cold. Someone has chalked “BACK AT LAMP IV” on the anvil.', needLamp: 4, district: 'the High Quarter' },
  { id: 'irongate', kind: 'irongate', x: 5420, w: 220, h: 340, name: 'The Iron Gate', sub: 'Through the bars: smoke, mud, and something enormous made of rust.', needLamp: 3, portal: 'irontide', district: 'the Far Quarters' },
  { id: 'well', kind: 'well', x: 5700, w: 160, h: 160, name: 'The Grotto Well', sub: 'Far down, something glows and breathes slowly.', needLamp: 4, portal: 'grotto', district: 'the Far Quarters' },
  { id: 'rush', kind: 'rush', x: 5940, w: 220, h: 260, name: 'The Rush', sub: 'Bunting, a scoreboard, and a sign: CLOSED FOR FUN.', needLamp: 5, district: 'the Far Quarters' },
  { id: 'pier', kind: 'pier', x: 6150, w: 200, h: 200, name: 'The Armada Pier', sub: 'Grey ships on a grey sea, waiting for orders.', needLamp: 8, portal: 'armada', district: 'the Far Quarters' },
  { id: 'observatory', kind: 'observatory', x: 6320, w: 140, h: 360, name: 'The Observatory', sub: 'The telescope is pointed at a planet the size of a house.', needLamp: 10, portal: 'smallworld', district: 'the Far Quarters' },
];

export const LM = Object.fromEntries(LANDMARKS.map((l) => [l.id, l])) as Record<string, Landmark>;

export interface NpcPlacement { id: CharId; x: number; face: number }
/** Where each character stands right now (the city changes as the story moves). */
export function npcPlacements(s: GameState): NpcPlacement[] {
  const f = s.odyssey.flags, out: NpcPlacement[] = [];
  out.push({ id: 'cassius', x: f.chapter1Done ? 4380 : 560, face: f.chapter1Done ? -1 : 1 });
  out.push({ id: 'wren', x: LIGHTHOUSE_X - 170, face: 1 });
  out.push({ id: 'brine', x: 1200, face: -1 });
  if (f.metPainter) out.push({ id: 'painter', x: 3720, face: -1 });
  return out;
}

export const isOpen = (s: GameState, l: Landmark) => (l.needLamp ?? 0) <= s.odyssey.lampsLit;

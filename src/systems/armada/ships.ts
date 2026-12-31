// Every ship in the Grey Armada, in numbers (docs/worlds/armada.md, section 7). Metres, seconds, degrees where it says so.
export type ShipType = 'bell' | 'cutter' | 'frigate' | 'lancer' | 'diver' | 'battleship' | 'flagship' | 'supply' | 'ghost' | 'hulk' | 'ally';
export interface ShipDef {
  name: string; hull: number; /** full speed */ v: number; len: number; beam: number; /** seconds for a half circle at half speed */ turn: number; /** seconds from stop to full */ up: number;
  /** guns: shells a salvo, damage a shell, seconds between salvos, reach, warning before they fire */ guns?: { n: number; dmg: number; every: number; range: number; tell: number };
  torps?: { n: number; dmg: number; every: number; range: number }; /** the distance it likes to fight at */ station: number; nerve: number; crew: number;
}
export const SHIPS: Record<ShipType, ShipDef> = {
  bell: { name: 'the Second Bell', hull: 1000, v: 19, len: 58, beam: 8, turn: 14, up: 8, guns: { n: 6, dmg: 40, every: 6, range: 1200, tell: 0 }, torps: { n: 4, dmg: 380, every: 24, range: 900 }, station: 350, nerve: 1, crew: 12 },
  cutter: { name: 'cutter', hull: 240, v: 24, len: 32, beam: 5.5, turn: 10, up: 6, guns: { n: 2, dmg: 30, every: 4, range: 620, tell: 0.8 }, station: 230, nerve: 0.35, crew: 11 },
  frigate: { name: 'frigate', hull: 700, v: 17, len: 72, beam: 10, turn: 17, up: 10, guns: { n: 6, dmg: 28, every: 8, range: 950, tell: 1.5 }, station: 430, nerve: 0.6, crew: 34 },
  lancer: { name: 'torpedo boat', hull: 320, v: 26, len: 34, beam: 5.5, turn: 10, up: 6, torps: { n: 3, dmg: 300, every: 20, range: 900 }, station: 430, nerve: 0.3, crew: 9 },
  diver: { name: 'submarine', hull: 420, v: 9, len: 52, beam: 6, turn: 18, up: 9, torps: { n: 1, dmg: 300, every: 25, range: 800 }, station: 300, nerve: 0.45, crew: 16 },
  battleship: { name: 'battleship', hull: 2600, v: 12, len: 128, beam: 19, turn: 30, up: 18, guns: { n: 4, dmg: 85, every: 12, range: 1400, tell: 3 }, station: 900, nerve: 0.8, crew: 120 },
  flagship: { name: 'the Mourning Flagship', hull: 6000, v: 9, len: 190, beam: 34, turn: 42, up: 24, guns: { n: 6, dmg: 55, every: 11, range: 1400, tell: 3 }, station: 520, nerve: 1, crew: 0 },
  supply: { name: 'supply boat', hull: 560, v: 9.5, len: 26, beam: 7, turn: 14, up: 6, station: 0, nerve: 1, crew: 6 },
  ghost: { name: 'a ship of the line', hull: 9999, v: 11, len: 58, beam: 8, turn: 14, up: 8, station: 0, nerve: 1, crew: 41 },
  hulk: { name: 'the practice hulk', hull: 190, v: 0.01, len: 46, beam: 9, turn: 99, up: 9, station: 0, nerve: 1, crew: 0 },
  ally: { name: 'ally', hull: 900, v: 17, len: 62, beam: 9, turn: 15, up: 9, guns: { n: 4, dmg: 26, every: 8, range: 900, tell: 1.2 }, station: 420, nerve: 1, crew: 30 },
};
export const rad = (d: number) => (d * Math.PI) / 180;
export const wrap = (a: number) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
/** where a weapon can reach, as degrees off the bow */
export const ARC = { guns: [35, 145], torps: [0, 35], charges: [140, 180] } as const;
export const FITTINGS = [
  { id: 'barrels', name: 'Rifled barrels', desc: 'The guns reach 10% further.' }, { id: 'hands', name: 'Quick hands', desc: 'Repairs take 15% less time.' }, { id: 'rudder', name: 'Broad rudder', desc: 'She turns a little tighter.' },
  { id: 'tubes', name: 'Deep tubes', desc: 'Torpedoes run 5 metres a second faster.' }, { id: 'paper', name: 'Thicker paper', desc: 'Ten more seconds of ink for the plane.' }, { id: 'horn', name: 'Louder horn', desc: 'Nothing at all. It’s just much louder.' },
] as const;
export const FIT_COST = [40, 90, 160];

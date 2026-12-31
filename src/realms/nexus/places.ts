// Where everything stands. There are two cities while the new one is being built (docs/hub-build.md): `setCity` moves every
// door, person, note and key from one to the other. Nothing else in the hub writes a position down for itself.
export type City = 'old' | 'new';
export const GROUND = 0.6;
const G = GROUND;
type At = { x: number; z: number }; type Face = At & { face: number };
/** [x, z, heading of the Diver, yaw of the camera] */
export type Arrive = [number, number, number, number];
const PI = Math.PI;
/** he looks along `h`, and the camera is behind him */
const facing = (x: number, z: number, h: number): Arrive => [x, z, h, h - PI];

const OLD = {
  /** the lantern: over what point, how high, and how high the gallery's floor is */
  light: { x: 0, z: -19.5, y: 31.2, foot: G - 2.1, gallery: G - 2.1 + 30.8 },
  sea: -0.2, gate: { z: 21.6 }, sky: { x: 12.4, z: -10.6 },
  wren: { x: -2.8, z: -11.8, face: 0.5 }, painter: { x: 8.4, z: 2.9, face: -1.2 }, cass: { x: -2.6, z: 9.8, face: 0.4 },
  brine: { x: 48, z: 20.35, face: PI }, counter: { x: 48, z: 18.3 }, mara: { x: 2.1, y: G - 0.96, z: 16.4 },
  /** where you wake, where you come out of the ledger's cupboard, and Wren when the crystal has been turned */
  wake: { x: 0.6, z: 13.4 }, cupboard: { x: 4.1, z: -12.6 }, wrenFresh: { x: 1.9, z: 8.8 },
  ledger: { x: 4.1, z: -14.1, ry: 0 }, stair: { x: -4.1, z: -14.1, ry: 0 }, table: { x: -8.4, z: 7.1 }, fold: { x: -2.95, z: 11.3 },
  stall: { x: -7.25, z: -3.5, face: 1.0 }, heron: { x: -8.4, z: 11.2 }, paper: { x: 3.7, z: -13.1, face: -0.22 }, snow: { x: -9.2, z: -2.4 },
  mug: { x: -3.13, y: 1.1, z: -13.62 }, home: { x: 1.6, z: -11.2 },
  kelp: { x: -12.2, y: 0, z: -18.4, ry: 0.35 }, patience: { x: 13.5, y: -0.55, z: 21.2, ry: 0.06 }, bird: { x: -8.6, y: 0.42, z: 12.9, ry: 1.0 },
  rush: { x: 53.9, y: G, z: 13.5, ry: -PI / 2 }, armada: { x: -21.2, y: 0.05, z: 14.9, ry: 0 }, observatory: { x: -14, y: 0.5, z: -31.4 }, drain: { x: -36.7, z: -2.2 }, well: { x: -31.5, z: 2.6 }, irongate: { x: 13.6, z: 6.2, ry: -0.65, sx: 12.6, sz: 4.9 }, stone: { x: 1.8, z: 9.6 },
  /** the kindling shot: from here, looking at the lantern */
  kindle: [-9, 6, 0] as [number, number, number], high: [0, 14, -12] as [number, number, number],
  /** what you can hear, and where from */
  sounds: { market: [39, 15, 25], harbour: [-12, 15, 22], harbour2: [14, 15, 22], archive: [-42, -3.5, 18], row: [44, -7, 22] } as Record<string, [number, number, number]>,
  arrive: { deep: facing(0, 15.5, PI), skyward: [9.2, -7, -2.4, 2.4 - PI], grotto: facing(-29.4, 2.6, PI / 2), irontide: [11.4, 3.6, -2.5, 0.6], armada: facing(-19.6, 14.9, PI / 2), smallworld: [-13.6, -29.6, 0, PI], refraction: [-4.1, -12.4, 0, PI], fresh: [0.4, 11.9, PI, 0], undertow: facing(-35.4, -2.2, PI / 2), rush: [51.2, 13.5, -PI / 2, PI / 2], home: [0, 6, PI, 0], wake: [0.6, 13.4, PI, 0] } as Record<string, Arrive>,
};
type Places = typeof OLD;

const NEW: Places = {
  light: { x: 0, z: 0, y: G + 44, foot: G, gallery: G + 42.1 },
  sea: G - 0.7, gate: { z: 39 }, sky: { x: 24.6, z: -11.6 },
  wren: { x: 2.7, z: 8, face: 0.1 }, painter: { x: 10.2, z: 0.75, face: 0.35 }, cass: { x: -3, z: 25.4, face: 0.4 },
  brine: { x: 24.4, z: 12.1, face: -2.36 }, counter: { x: 22.6, z: 10.3 }, mara: { x: 2.5, y: G - 0.7, z: 32.7 },
  wake: { x: 0.4, z: 29.2 }, cupboard: { x: 6.1, z: 4.4 }, wrenFresh: { x: 1.9, z: 24.2 },
  ledger: { x: 4.68, z: 3.34, ry: 0.95 }, stair: { x: -6.0, z: 0.94, ry: -1.416 }, table: { x: -7.4, z: 22.4 }, fold: { x: 3.4, z: 26.2 },
  stall: { x: 12.4, z: 5.2, face: -1.4 }, heron: { x: 9.3, z: 26.2 }, paper: { x: 5.6, z: 6.7, face: 0.35 }, snow: { x: -11.4, z: 7.4 },
  mug: { x: -5.9, y: 1.1, z: 2.0 }, home: { x: 0.9, z: 9.4 },
  kelp: { x: -8.8, y: 0, z: -19.4, ry: 0.35 }, patience: { x: 12.5, y: -0.75, z: 33.4, ry: 0.06 }, bird: { x: 9.9, y: 0.42, z: 31.2, ry: 2.8 },
  rush: { x: 47.6, y: G, z: 9.6, ry: PI }, armada: { x: -37.1, y: G, z: 42.3, ry: 1.2 }, observatory: { x: -8.6, y: G, z: -26.6 }, drain: { x: -9, z: 8 }, well: { x: -27.3, z: -6.6 }, irongate: { x: 11.8, z: 23.4, ry: -1.85, sx: 10.3, sz: 23 }, stone: { x: 2.4, z: 23.6 },
  kindle: [-12.6, 5, 21], high: [0, 20, 4],
  sounds: { market: [34, 6, 24], harbour: [-28, 31, 24], harbour2: [6, 31, 20], archive: [-36, -20, 20], row: [33, -10, 22] },
  arrive: { deep: facing(0, 30.9, PI), skyward: facing(21.6, -9.7, -1.5), grotto: facing(-25.2, -4.9, 0.6), irontide: facing(9.7, 22.8, -1.9), armada: facing(-36.2, 40.2, 0.37), smallworld: facing(-7.4, -24.6, 0.3), refraction: facing(-7.8, 1.3, -1.3), fresh: [0.4, 27.4, PI, 0], undertow: facing(-8.2, 9.4, 1.1), rush: facing(47, 8.3, -1.7), home: [0, 26.5, PI, 0], wake: [0.4, 29.2, PI, 0] },
};

const copy = <T,>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
/** the places of the city you're in */
export const HERE: Places = copy(OLD);
export let CITY: City = 'old';
const pour = (to: Record<string, unknown>, from: Record<string, unknown>) => { for (const k of Object.keys(from)) { const v = from[k]; if (Array.isArray(v)) to[k] = [...v]; else if (v && typeof v === 'object') { if (!to[k] || typeof to[k] !== 'object') to[k] = {}; pour(to[k] as Record<string, unknown>, v as Record<string, unknown>); } else to[k] = v; } };
const also: ((c: City) => void)[] = [];
/** anything else that has to move with the city */
export const onCity = (f: (c: City) => void) => { also.push(f); };
export function setCity(c: City) { if (c === CITY) return; CITY = c; pour(HERE as unknown as Record<string, unknown>, (c === 'new' ? NEW : OLD) as unknown as Record<string, unknown>); for (const f of also) f(c); }
export type { At, Face };

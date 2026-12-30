// Iron Tide's campaign: which battles are open, what they pay, the Garage (tanks and modules bought with scrap), the
// crew (skills bought with stripes, which only new victories give) and the Light. Plain data and rules, no drawing:
// the battles themselves live in src/realms/irontide/war/.
import { perk } from './account';
import type { GameState } from '../state/gamestate';

export type PlayTank = 'maus' | 'minnow' | 'crab' | 'squid' | 'eel' | 'octopus' | 'puffer' | 'gallow';
export type Special = 'brace' | 'sprint' | 'autoload' | 'ink' | 'charge' | 'barrage' | 'inflate' | 'salute';
export interface IronState {
  won: boolean[]; ace: boolean[]; heroic: boolean[]; best: number[]; up: Record<string, number>; battles: number; gallow: '' | 'spared' | 'sunk'; arrived: boolean;
  tanks: Record<string, boolean>; tank: string; crew: Record<string, number>; stripes: number; opts: { mouse: boolean; assist: boolean; /** the hit camera; left out means on */ xray?: boolean };
}
/** how many battles the campaign has; Mercy is the last */
export const FRONT = 10, MERCY = 9;
const none = <T,>(v: T): T[] => Array.from({ length: FRONT }, () => v);
export function freshIron(): IronState {
  return { won: none(false), ace: none(false), heroic: none(false), best: none(0), up: { plates: 0, pump: 0, engine: 0 }, battles: 0, gallow: '', arrived: false,
    tanks: { maus: true }, tank: 'maus', crew: { loader: 0, driver: 0, gunner: 0, radio: 0 }, stripes: 0, opts: { mouse: false, assist: true } };
}
/** saves from before the longer campaign have five battles: the new ones start unfought, and old victories get their stripes */
export function tidyIron(s: IronState) {
  const old = s.won.length < FRONT;
  for (const k of ['won', 'ace', 'heroic'] as const) while (s[k].length < FRONT) s[k].push(false);
  while (s.best.length < FRONT) s.best.push(0);
  if (old) s.stripes += s.won.filter(Boolean).length + s.ace.filter(Boolean).length;
  if (!s.tanks[s.tank]) s.tank = 'maus';
  return s;
}

// ---------------------------------------------------------------- the front
/** a battle opens when any one of these has been won (all of them for the last) */
export const OPENS: { any?: number[]; all?: number[] }[] = [{}, { any: [0] }, { any: [0] }, { any: [1, 2] }, { any: [3] }, { any: [3] }, { any: [4, 5] }, { any: [6] }, { any: [6] }, { all: [7, 8] }];
export function battleOpen(s: IronState, i: number) { const o = OPENS[i]; return (o.any ? o.any.some((k) => s.won[k]) : true) && (o.all ? o.all.every((k) => s.won[k]) : true); }

// ---------------------------------------------------------------- the Garage: a tree of tanks and modules
export interface PlayDef { id: PlayTank; name: string; role: string; line: string; special: Special; key: string; does: string; cd: number; hp: number; reload: number; dmg: number; pen: number; vmax: number }
export const TANKS: PlayDef[] = [
  { id: 'maus', name: 'The Maus', role: 'fortress', line: 'The largest ever built. Slow, stubborn, and yours.', special: 'brace', key: 'Brace', does: 'Lock the hull: takes 60% less for 7 s', cd: 35, hp: 2400, reload: 6, dmg: 430, pen: 270, vmax: 11 },
  { id: 'minnow', name: 'The Minnow', role: 'scout', line: 'Small, quick, and gone before the shell lands.', special: 'sprint', key: 'Sprint', does: 'Twice the speed for 6 s', cd: 22, hp: 1250, reload: 2.6, dmg: 190, pen: 165, vmax: 18 },
  { id: 'crab', name: 'The Crab', role: 'brawler', line: 'Three shells in the rack and no manners.', special: 'autoload', key: 'Autoload', does: 'The next three shots load in under a second', cd: 26, hp: 1650, reload: 4, dmg: 260, pen: 200, vmax: 15 },
  { id: 'squid', name: 'The Squid', role: 'ambusher', line: 'Seen once. Then only ink.', special: 'ink', key: 'Ink', does: 'A cloud no gunner can see into, for 14 s', cd: 30, hp: 1850, reload: 4.8, dmg: 320, pen: 225, vmax: 14 },
  { id: 'eel', name: 'The Eel', role: 'tank hunter', line: 'No turret. Turn the whole animal and strike.', special: 'charge', key: 'Charge', does: 'The next shell strikes twice as hard and goes through anything', cd: 28, hp: 1700, reload: 6.2, dmg: 520, pen: 330, vmax: 12.5 },
  { id: 'octopus', name: 'The Octopus', role: 'artillery', line: 'Shoots at things that cannot see it.', special: 'barrage', key: 'Barrage', does: 'Five shells walk across the aim point', cd: 40, hp: 1500, reload: 7.5, dmg: 460, pen: 150, vmax: 11.5 },
  { id: 'puffer', name: 'The Puffer', role: 'flak', line: 'He has been practising. He only inflates by accident sometimes.', special: 'inflate', key: 'Inflate', does: 'Puff up: the next 8 s of hits bounce, and nearby hulls are shoved away', cd: 34, hp: 1750, reload: 0.2, dmg: 46, pen: 105, vmax: 13 },
  { id: 'gallow', name: 'The Sergeant’s Crab', role: 'gift', line: '“On loan. LOAN, I said. Bring it back pinched and I pinch you.”', special: 'salute', key: 'Whistle', does: 'Two crabs of the old column come to your side', cd: 75, hp: 2700, reload: 5.4, dmg: 410, pen: 270, vmax: 11.5 },
];
export const tankDef = (id: string) => TANKS.find((t) => t.id === id) ?? TANKS[0];

export interface Node { id: string; kind: 'tank' | 'mod'; name: string; desc: string; base: number; max: number; needs: string[]; x: number; y: number }
/** x, y: where the node hangs in the Garage's tree (columns and rows) */
export const TREE: Node[] = [
  { id: 'plates', kind: 'mod', name: 'Welded plates', desc: '+12% armour and hull a level', base: 40, max: 5, needs: [], x: 0, y: 0 },
  { id: 'pump', kind: 'mod', name: 'Shell hoist', desc: '−7% reload a level', base: 45, max: 5, needs: [], x: 0, y: 1 },
  { id: 'engine', kind: 'mod', name: 'Diesel heart', desc: '+8% engine a level', base: 40, max: 5, needs: [], x: 0, y: 2 },
  { id: 'racks', kind: 'mod', name: 'Wing racks', desc: 'The paper plane carries one more bomb and missile a level', base: 70, max: 3, needs: [], x: 0, y: 3 },
  { id: 'coral', kind: 'mod', name: 'Coral skirts', desc: 'Skyward’s coral grows on the sides: +30% side armour a level', base: 80, max: 2, needs: ['plates'], x: 1, y: 0 },
  { id: 'caps', kind: 'mod', name: 'Capped shells', desc: '+7% penetration a level', base: 60, max: 3, needs: ['pump'], x: 1, y: 1 },
  { id: 'minnow', kind: 'tank', name: 'The Minnow', desc: '', base: 90, max: 1, needs: ['engine'], x: 1, y: 2 },
  { id: 'glass', kind: 'mod', name: 'Ground glass', desc: 'A stronger sight, and enemies are marked from further off', base: 60, max: 2, needs: ['racks'], x: 1, y: 3 },
  { id: 'crab', kind: 'tank', name: 'The Crab', desc: '', base: 160, max: 1, needs: ['minnow'], x: 2, y: 1.5 },
  { id: 'puffer', kind: 'tank', name: 'The Puffer', desc: '', base: 220, max: 1, needs: ['minnow', 'glass'], x: 2, y: 2.7 },
  { id: 'squid', kind: 'tank', name: 'The Squid', desc: '', base: 280, max: 1, needs: ['crab'], x: 3, y: 1 },
  { id: 'octopus', kind: 'tank', name: 'The Octopus', desc: '', base: 300, max: 1, needs: ['crab', 'puffer'], x: 3, y: 2.3 },
  { id: 'eel', kind: 'tank', name: 'The Eel', desc: '', base: 380, max: 1, needs: ['squid'], x: 4, y: 1 },
  { id: 'gallow', kind: 'tank', name: 'The Sergeant’s Crab', desc: '', base: 0, max: 1, needs: [], x: 4, y: 2.3 },
];
export const node = (id: string) => TREE.find((n) => n.id === id)!;
export const levelOf = (s: IronState, id: string) => (node(id).kind === 'tank' ? (s.tanks[id] ? 1 : 0) : s.up[id] || 0);
export function nodeCost(id: string, lvl: number) { const n = node(id); return lvl >= n.max ? Infinity : Math.round(n.base * Math.pow(1.7, lvl)); }
/** why a node cannot be bought yet ('' when it can) */
export function nodeLocked(gs: GameState, id: string): string {
  const s = gs.iron, n = node(id);
  if (levelOf(s, id) >= n.max) return 'done';
  if (id === 'gallow') return 'He would have to want you to have it.';
  const missing = n.needs.filter((k) => !levelOf(s, k)); if (missing.length) return `First: ${missing.map((k) => node(k).name).join(', ')}`;
  if (id === 'coral' && !gs.sky.defenses) return 'Coral comes from Skyward: defend a nest there first.';
  if ((gs.wallet.mats.scrap || 0) < nodeCost(id, levelOf(s, id))) return 'Not enough scrap';
  return '';
}
export function buyNode(gs: GameState, id: string): boolean {
  if (nodeLocked(gs, id)) return false; const s = gs.iron, lv = levelOf(s, id);
  gs.wallet.mats.scrap = (gs.wallet.mats.scrap || 0) - nodeCost(id, lv);
  if (node(id).kind === 'tank') { s.tanks[id] = true; s.tank = id; } else s.up[id] = lv + 1;
  return true;
}

// ---------------------------------------------------------------- the crew
export type Skill = 'loader' | 'driver' | 'gunner' | 'radio';
export interface CrewDef { id: Skill; name: string; job: string; key: string; ability: string; does: string; cd: number; ranks: [string, string, string]; line: string }
export const CREW: CrewDef[] = [
  { id: 'loader', name: 'Pocket', job: 'loader, a mantis shrimp', key: '3', ability: 'Rush the breech', does: 'The gun is loaded, now', cd: 32, ranks: ['Rush the breech (3)', '6% faster reload', 'Rush comes back a third sooner'], line: '“Do not put your fin there. I mean it kindly.”' },
  { id: 'driver', name: 'Dab', job: 'driver, a flatfish', key: '4', ability: 'Steam burst', does: 'Mends tracks and engine, and a burst of speed', cd: 30, ranks: ['Steam burst (4)', '12% quicker turning', 'Tracks are mended twice as fast'], line: '“I drive by belly. The ground tells me things.”' },
  { id: 'gunner', name: 'Squint', job: 'gunner, a four-eyed fish', key: '5', ability: 'Hold your breath', does: 'For 6 s shells fly true and pierce a third deeper', cd: 34, ranks: ['Hold your breath (5)', '20% faster turret', 'Hits on modules last half as long again'], line: '“Two eyes for the sky, two for the sergeant.”' },
  { id: 'radio', name: 'Morse', job: 'radio, a toadfish who hums', key: '6', ability: 'Called strike', does: 'Four friendly shells on the aim point', cd: 55, ranks: ['Called strike (6)', 'Two more tankettes roll with you', 'The strike drops seven'], line: '“Hmmmm. They say yes. They say hurry.”' },
];
/** rank n costs n stripes */
export const rankCost = (rank: number) => (rank >= 3 ? Infinity : rank + 1);
export function trainCrew(s: IronState, id: Skill): boolean { const r = s.crew[id] || 0, c = rankCost(r); if (s.stripes < c) return false; s.stripes -= c; s.crew[id] = r + 1; return true; }

// ---------------------------------------------------------------- results and Light
/** 2 Light a battle, ½ for an ace (no tank lost), ½ for the heroic version. The last of it is in Mercy: until that is
 *  fought, the front gives no more than 19½, so Lamp VII always follows its own chapter. */
export function ironLight(s: IronState): number {
  let L = 0; for (let i = 0; i < FRONT; i++) L += (s.won[i] ? 2 : 0) + (s.ace[i] ? 0.5 : 0) + (s.heroic[i] ? 0.5 : 0);
  return s.won[MERCY] ? Math.max(20, L) : Math.min(19.5, L);
}
export interface Outcome { state: string; livesLost: number; kills: number }
export interface Pay { scrap: number; pearls: number; stripes: number; first: boolean; ace: boolean; heroic: boolean; light: number }
export function recordBattle(gs: GameState, i: number, b: Outcome, heroic = false): Pay {
  const s = gs.iron, won = b.state === 'won', before = ironLight(s), first = won && !s.won[i], ace = won && b.livesLost === 0 && !s.ace[i], hero = won && heroic && !s.heroic[i];
  s.battles++; if (won) s.won[i] = true; if (ace) s.ace[i] = true; if (hero) s.heroic[i] = true;
  s.best[i] = Math.max(s.best[i], b.kills);
  const scrap = Math.round(perk(gs, 'gunnery', (won ? 50 + 14 * i : 12) + b.kills * 4) * (heroic && won ? 1.6 : 1)), pearls = (first ? 60 + 20 * i : 0) + (hero ? 80 : 0), stripes = +first + +ace + +hero;
  gs.wallet.mats.scrap = (gs.wallet.mats.scrap || 0) + scrap; gs.deep.pearls += pearls; s.stripes += stripes;
  // what other worlds read: the front's Light, and how many battles have been won (the Grotto grows generators from it)
  gs.odyssey.flags.light_irontide = ironLight(s); gs.odyssey.flags.ironVictories = s.won.filter(Boolean).length;
  return { scrap, pearls, stripes, first, ace, heroic: hero, light: ironLight(s) - before };
}

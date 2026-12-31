// The Small World: what the save remembers (docs/worlds/smallworld.md, section 11). Nothing here gets worse with time away.
import type { LandId } from './ball';
export interface SmallState {
  days: Record<string, boolean>; built: Record<string, boolean>; lands: Record<string, boolean>;
  letters: string[]; replies: Record<string, string>; watered: number; bells: number; bestLap: number; seed: 'none' | 'taken' | 'left'; level: 'easy' | 'normal' | 'hard'; starsOut: number;
}
export function freshSmall(): SmallState { return { days: {}, built: {}, lands: {}, letters: [], replies: {}, watered: 0, bells: 0, bestLap: 0, seed: 'none', level: 'normal', starsOut: 0 }; }
export const STORY = ['noon', 'post', 'edge', 'rain', 'walls', 'sea', 'mirror', 'suns', 'kites', 'unsent'];
export const ERRANDS: LandId[] = ['cap', 'wall', 'city', 'sand', 'isles', 'wood', 'quiet'];
/** Light from the Small World, for Lamps XI (8) and XII (20): 1½ a story day, 1 a building, ½ a land and ½ for all seven, 1 for a lap under 100 seconds. 28 at most. */
export function smallLight(s: SmallState): number {
  const lands = ERRANDS.filter((l) => s.lands[l]).length;
  return STORY.filter((d) => s.days[d]).length * 1.5 + BUILDINGS.filter((b) => s.built[b.id]).length + lands * 0.5 + (lands === ERRANDS.length ? 0.5 : 0) + (s.bestLap > 0 && s.bestLap < 100 ? 1 : 0);
}
export type BuildId = 'lamp' | 'harbour' | 'observatory' | 'mill' | 'forge' | 'pond' | 'post' | 'chair';
export interface Building { id: BuildId; name: string; dust: number; also?: { mat: 'salvage' | 'paper' | 'scrap' | 'glow'; n: number; from: string }; land: LandId; e: number; nn: number; r: number; does: string; done: string }
/** what can be raised, what it costs, and where it stands (metres east and north of the middle of a land) */
export const BUILDINGS: Building[] = [
  { id: 'lamp', name: 'Lamp-post', dust: 20, land: 'hill', e: 5.2, nn: -4.2, r: 0.7, does: 'One more heart in the air', done: 'It lights itself at dusk. Nobody has seen it do it.' },
  { id: 'chair', name: 'A second chair', dust: 30, land: 'hill', e: -2.0, nn: -3.0, r: 0.8, does: 'Nothing', done: 'Aster has moved hers a little. It would be rude to notice.' },
  { id: 'harbour', name: 'Little Harbour', dust: 60, also: { mat: 'salvage', n: 60, from: 'the Grey Armada' }, land: 'hill', e: 1.5, nn: -17.0, r: 2.6, does: 'A tiny ship calls. Stardust every morning', done: 'A ship as long as your arm has come in, with nobody aboard, on time.' },
  { id: 'mill', name: 'Windmill', dust: 60, also: { mat: 'paper', n: 80, from: 'Skyward' }, land: 'wood', e: 9, nn: 12, r: 2.0, does: 'One more heart, and warm air over the Great Wood', done: 'It turns the wind, or the other way about.' },
  { id: 'forge', name: 'Forge the size of a kettle', dust: 60, also: { mat: 'scrap', n: 60, from: 'Iron Tide' }, land: 'sand', e: 10, nn: 9, r: 1.2, does: 'Your guns bite a sixth harder', done: 'It whistles when it is ready, like the other kind.' },
  { id: 'pond', name: 'Pond', dust: 40, also: { mat: 'glow', n: 3000, from: 'the Still Grotto' }, land: 'isles', e: -1, nn: 5, r: 1.8, does: 'One more heart, and somebody small to talk to', done: 'Somebody very small has moved in already.' },
  { id: 'post', name: 'Post box', dust: 80, land: 'city', e: -9, nn: -10, r: 0.6, does: 'Letters you catch can be answered', done: 'The Lamp City has queued. It is four inches long.' },
  { id: 'observatory', name: 'Observatory', dust: 90, also: { mat: 'salvage', n: 120, from: 'the Grey Armada' }, land: 'wall', e: -8, nn: 14, r: 2.4, does: 'Shows how the other worlds are getting on', done: 'It points up. Everything it shows you is below.' },
];
export const hearts = (s: SmallState) => 3 + (s.built.lamp ? 1 : 0) + (s.built.mill ? 1 : 0) + (s.built.pond ? 1 : 0);
/** how hard one shot bites, in hearts */
export const bite = (s: SmallState) => (s.built.forge ? 0.4 : 0.334);
export type Have = { dust: number; mats: Record<string, number | undefined> };
export function canBuild(s: SmallState, b: Building, have: Have) { return !s.built[b.id] && have.dust >= b.dust && (!b.also || (have.mats[b.also.mat] ?? 0) >= b.also.n); }
/** what is still missing, in words, and where it comes from */
export function missing(b: Building, have: Have): string[] { const o: string[] = []; if (have.dust < b.dust) o.push(`${b.dust - have.dust} more stardust, from the raiders`); if (b.also && (have.mats[b.also.mat] ?? 0) < b.also.n) o.push(`${b.also.n - (have.mats[b.also.mat] ?? 0)} more ${b.also.mat}, from ${b.also.from}`); return o; }

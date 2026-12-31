// The Nest Defense, as data: maps, enemies, towers and waves (spec 2.7, Kingdom Rush / Bloons feel).
// Layout space is 1000 × 640; the realm scales it to the screen.

export type Pt = [number, number];
export interface MapDef { i: number; id: string; name: string; sub: string; paths: Pt[][]; spots: Pt[]; nest: Pt; shells: number; waves: string[]; ground: string; water: string; look: 'noon' | 'rose' | 'mist' | 'dusk'; /** health of everything here */ tough: number }
export type EnemyId = 'crab' | 'eel' | 'hermit' | 'nipper' | 'urchin' | 'jelly' | 'shieldback' | 'puffer' | 'flounder' | 'mender' | 'sandshark' | 'grey' | 'fishling' | 'bailiff' | 'bellows' | 'gulper' | 'tallone';
/** what a boss does every `every` seconds, after a wind-up you can see and interrupt */
export type BossPower = 'summons' | 'gale' | 'spit' | 'dark';
export interface EnemyDef {
  id: EnemyId; name: string; hp: number; spd: number; armor: number; mr: number; bounty: number; eggs: number; r: number; dps: number; float?: boolean; boss?: boolean;
  /** the sculpted model and its size on the board */
  model: string; s: number;
  /** a second skin that only heavy hits crack (Hermit) */ shell?: number;
  /** whole hits it shrugs off, whatever their size (Shieldback) */ shield?: number;
  /** half its time under the sand, out of reach of aimed towers (Flounder) */ buries?: boolean;
  /** health per second it gives everyone near it (Mender) */ heals?: number;
  /** left alone, it runs (Sandshark) */ charges?: boolean;
  power?: BossPower; every?: number;
  /** `tag` is the trait in one word */ trait: string; tag?: string; desc: string; tip: string;
}

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  crab: { id: 'crab', name: 'Shore Crab', model: 'crab', s: 0.74, hp: 34, spd: 42, armor: 0, mr: 0, bounty: 5, eggs: 1, r: 12, dps: 5, trait: '', desc: 'Sideways and stubborn. The first one up the beach every night.', tip: 'Anything works.' },
  eel: { id: 'eel', name: 'Sand Eel', model: 'eel', s: 0.86, hp: 36, spd: 92, armor: 0, mr: 0, bounty: 6, eggs: 1, r: 10, dps: 4, trait: 'fast', desc: 'Gone before a slow tower has turned round.', tip: 'Darts, or kelp to slow it.' },
  hermit: { id: 'hermit', name: 'Hermit Crab', model: 'hermit', s: 0.8, hp: 38, spd: 30, armor: 0, mr: 0, bounty: 9, eggs: 1, r: 13, dps: 6, shell: 70, trait: 'borrowed shell', tag: 'shell', desc: 'Darts bounce off the shell. Crack it, and what is left runs for its life.', tip: 'Pearls and stings crack the shell.' },
  nipper: { id: 'nipper', name: 'Nipper', model: 'nipper', s: 0.72, hp: 13, spd: 74, armor: 0, mr: 0, bounty: 2, eggs: 1, r: 8, dps: 2, trait: 'swarms', desc: 'One is nothing. There is never one.', tip: 'Splash, chains and beams.' },
  urchin: { id: 'urchin', name: 'Urchin', model: 'urchin', s: 0.72, hp: 100, spd: 25, armor: 0.7, mr: 0, bounty: 11, eggs: 1, r: 13, dps: 9, trait: 'armoured', desc: 'Darts and pearls barely scratch it.', tip: 'Stings and beams go through armour.' },
  jelly: { id: 'jelly', name: 'Drift Jelly', model: 'drift', s: 0.95, hp: 64, spd: 34, armor: 0, mr: 0.85, bounty: 8, eggs: 1, r: 13, dps: 4, float: true, trait: 'floats', desc: 'Drifts over kelp and splashes, over your hero too.', tip: 'Darts. Stings hardly touch it.' },
  shieldback: { id: 'shieldback', name: 'Shieldback', model: 'shieldback', s: 0.9, hp: 80, spd: 34, armor: 0, mr: 0, bounty: 11, eggs: 1, r: 13, dps: 7, shield: 9, trait: 'stops 9 hits', tag: '9 hits', desc: 'Its back stops nine hits, big or small, then splits.', tip: 'Many small hits, not one big one.' },
  puffer: { id: 'puffer', name: 'Pufferfish', model: 'puffer', s: 0.86, hp: 160, spd: 30, armor: 0.1, mr: 0.1, bounty: 13, eggs: 2, r: 14, dps: 8, trait: 'puffs up', tag: 'puffs', desc: 'Hit it and it swells, too tight for darts and pearls for a moment.', tip: 'Stings and beams do not care.' },
  flounder: { id: 'flounder', name: 'Flounder', model: 'flounder', s: 0.94, hp: 88, spd: 40, armor: 0, mr: 0, bounty: 11, eggs: 1, r: 13, dps: 6, buries: true, trait: 'hides in sand', tag: 'hides', desc: 'Slips under the sand, where no tower can aim at it, and comes up again.', tip: 'Beams, kelp and your hero dig it up.' },
  mender: { id: 'mender', name: 'Mender', model: 'mender', s: 0.98, hp: 92, spd: 36, armor: 0, mr: 0.2, bounty: 16, eggs: 1, r: 12, dps: 2, heals: 9, trait: 'heals others', tag: 'heals', desc: 'Knits everyone near it back together. Not itself.', tip: 'Kill it first: set a tower to “strongest”, or bomb it.' },
  sandshark: { id: 'sandshark', name: 'Sandshark', model: 'sandshark', s: 0.9, hp: 220, spd: 38, armor: 0.1, mr: 0.35, bounty: 20, eggs: 2, r: 16, dps: 14, charges: true, trait: 'charges', desc: 'Left alone for a moment, it runs. Nothing on foot stops it then.', tip: 'Slow it, or stand in its way before it starts.' },
  grey: { id: 'grey', name: '?', model: 'grey', s: 0.86, hp: 80, spd: 50, armor: 0.25, mr: 0.25, bounty: 9, eggs: 1, r: 12, dps: 10, trait: '', desc: 'Grey. No face. They wave as they come.', tip: 'Nobody knows.' },
  fishling: { id: 'fishling', name: 'Fishling', model: 'fishling', s: 0.62, hp: 40, spd: 66, armor: 0, mr: 0, bounty: 3, eggs: 1, r: 10, dps: 4, trait: '', desc: 'It was swallowed once already today and is not in the mood.', tip: 'Anything works.' },
  bailiff: { id: 'bailiff', name: 'The Bailiff', model: 'bailiff', s: 0.95, hp: 900, spd: 17, armor: 0.2, mr: 0.1, bounty: 90, eggs: 6, r: 28, dps: 22, boss: true, power: 'summons', every: 11, trait: 'BOSS', desc: 'He has a paper for you. A tower that is served stops work for five seconds.', tip: 'Belly Flop him while he winds up.' },
  bellows: { id: 'bellows', name: 'The Bellows', model: 'bellows', s: 0.86, hp: 1900, spd: 17, armor: 0.1, mr: 0.3, bounty: 120, eggs: 7, r: 28, dps: 24, boss: true, power: 'gale', every: 12, trait: 'BOSS', desc: 'An organ with fins. One long note, and everything on the beach hurries.', tip: 'Belly Flop it while it breathes in.' },
  gulper: { id: 'gulper', name: 'The Gulper', model: 'gulper', s: 0.9, hp: 2700, spd: 18, armor: 0.25, mr: 0.25, bounty: 140, eggs: 7, r: 30, dps: 30, boss: true, power: 'spit', every: 10, trait: 'BOSS', desc: 'Mostly mouth. What it swallowed is still in there, and comes out running.', tip: 'Belly Flop it before it opens wide.' },
  tallone: { id: 'tallone', name: 'The Tall One', model: 'tallone', s: 0.98, hp: 4200, spd: 15, armor: 0.3, mr: 0.3, bounty: 200, eggs: 10, r: 26, dps: 34, boss: true, power: 'dark', every: 13, trait: 'BOSS', desc: 'The same shape as the others, drawn out too far. When its lamp goes dark, so do your towers.', tip: 'Belly Flop it while the lamp dims.' },
};
export const ENEMY_ORDER = Object.keys(ENEMIES) as EnemyId[];

export type TowerId = 'coral' | 'cannon' | 'jelly' | 'kelp' | 'beam';
export interface TowerLevel { name: string; cost: number; range: number; rate: number; dmg: number; magic?: boolean; splash?: number; targets?: number; chain?: number; burn?: number; stun?: number; slow?: number; slowR?: number; root?: number; rootDps?: number; beams?: number; shred?: number; track?: boolean; desc: string }
export interface TowerDef { id: TowerId; name: string; col: string; levels: [TowerLevel, TowerLevel]; branches: [TowerLevel, TowerLevel] }

export const TOWERS: Record<TowerId, TowerDef> = {
  coral: { id: 'coral', name: 'Coral Spire', col: '#ff8aa8',
    levels: [
      { name: 'Coral Spire', cost: 70, range: 140, rate: 0.75, dmg: 8, desc: 'Fast darts at one target.' },
      { name: 'Coral Spire II', cost: 100, range: 155, rate: 0.6, dmg: 13, desc: 'Faster, sharper darts.' }],
    branches: [
      { name: 'Fire Coral', cost: 170, range: 165, rate: 0.6, dmg: 18, burn: 9, desc: 'Darts that burn (9 per second for 3 s).' },
      { name: 'Staghorn', cost: 170, range: 165, rate: 0.55, dmg: 14, targets: 3, desc: 'Three darts at three targets.' }] },
  cannon: { id: 'cannon', name: 'Pearl Cannon', col: '#e8e0ff',
    levels: [
      { name: 'Pearl Cannon', cost: 100, range: 150, rate: 2.4, dmg: 22, splash: 52, desc: 'Lobs pearls that splash. They burst on the sand, so floaters drift over.' },
      { name: 'Pearl Cannon II', cost: 140, range: 160, rate: 2.2, dmg: 36, splash: 58, desc: 'Heavier pearls.' }],
    branches: [
      { name: 'Black Pearl', cost: 230, range: 175, rate: 3.2, dmg: 90, splash: 82, stun: 0.6, desc: 'One huge pearl every 3 seconds. 90 damage, and it knocks walkers flat for half a second.' },
      { name: 'Pearl Gatling', cost: 230, range: 165, rate: 0.55, dmg: 15, splash: 34, desc: 'A stream of small pearls.' }] },
  jelly: { id: 'jelly', name: 'Jelly Coil', col: '#a898ff',
    levels: [
      { name: 'Jelly Coil', cost: 100, range: 130, rate: 1.4, dmg: 14, magic: true, chain: 2, desc: 'Stings jump between enemies. Ignores armour.' },
      { name: 'Jelly Coil II', cost: 140, range: 140, rate: 1.25, dmg: 20, magic: true, chain: 3, desc: 'Longer chains.' }],
    branches: [
      { name: 'Man-o’-War', cost: 220, range: 150, rate: 1.15, dmg: 26, magic: true, chain: 6, desc: 'Chains through six.' },
      { name: 'Box Jelly', cost: 220, range: 145, rate: 1.3, dmg: 30, magic: true, chain: 2, stun: 0.9, desc: 'Stuns what it stings.' }] },
  kelp: { id: 'kelp', name: 'Kelp Snare', col: '#7ad08a',
    levels: [
      { name: 'Kelp Snare', cost: 60, range: 95, rate: 3.2, dmg: 0, slow: 0.4, slowR: 85, root: 1.0, desc: 'Slows everything nearby; roots one at a time. Floaters drift over it.' },
      { name: 'Kelp Snare II', cost: 90, range: 105, rate: 2.6, dmg: 0, slow: 0.45, slowR: 95, root: 1.2, desc: 'Thicker kelp.' }],
    branches: [
      { name: 'Strangler', cost: 150, range: 110, rate: 2.0, dmg: 0, slow: 0.45, slowR: 95, root: 1.5, rootDps: 30, desc: 'Roots squeeze (30 per second).' },
      { name: 'Kelp Forest', cost: 150, range: 140, rate: 2.4, dmg: 0, slow: 0.6, slowR: 140, root: 1.2, desc: 'A whole forest. Everything crawls.' }] },
  beam: { id: 'beam', name: 'Lighthouse Beam', col: '#fff1a8',
    levels: [
      { name: 'Lighthouse Beam', cost: 170, range: 210, rate: 0, dmg: 34, magic: true, beams: 1, desc: 'A turning beam burns everything it sweeps. Ignores armour.' },
      { name: 'Lighthouse Beam II', cost: 220, range: 230, rate: 0, dmg: 48, magic: true, beams: 1, desc: 'Brighter.' }],
    branches: [
      { name: 'Searchlight', cost: 300, range: 260, rate: 0, dmg: 60, magic: true, beams: 1, shred: 0.4, track: true, desc: 'Stops turning and follows one enemy, stripping 40% of its armour. Digs up flounders.' },
      { name: 'Lamp of XIV', cost: 300, range: 230, rate: 0, dmg: 50, magic: true, beams: 2, desc: 'Two beams, turning together. Nobody knows who lit it.' }] },
};
export const TOWER_ORDER: TowerId[] = ['coral', 'cannon', 'jelly', 'kelp', 'beam'];

/**
 * Waves as short strings: groups separated by ',' ; each group is `type*count/gap@path+delay`.
 * A `!` after the type makes it an elite: three times the health, and a crown.
 * e.g. "crab*8/0.9, eel*4/0.6@1+3" → eight crabs a second apart on path 0, then four eels on path 1 starting 3 s in.
 */
const RAW: MapDef[] = [
  { i: 0, id: 'shoreline', name: 'The Shoreline Nests', sub: 'where the colony lays its eggs', shells: 260, ground: '#f4e2b0', water: '#7fd8e8', look: 'noon', tough: 1.35,
    paths: [[[-40, 150], [220, 150], [300, 330], [520, 330], [600, 170], [780, 170], [840, 430], [1040, 430]]],
    spots: [[150, 230], [240, 70], [380, 250], [400, 410], [455, 245], [620, 260], [690, 90], [740, 290], [920, 350], [920, 510], [330, 410]],
    nest: [960, 430],
    waves: ['crab*6/1.1', 'crab*8/0.9, eel*3/0.7+6', 'hermit*3/2.2, crab*6/0.8+4', 'eel*10/0.55, crab*6/0.8+3', 'hermit*5/1.6, eel*6/0.5+7', 'crab!*2/3, crab*10/0.6+2', 'eel*12/0.4, hermit*6/1.3+3, crab*8/0.6+8', 'crab*10/0.6, bailiff*1/1+5, eel*8/0.6+12'] },
  { i: 1, id: 'coral', name: 'The Coral Steps', sub: 'two ways up from the reef', shells: 300, ground: '#ffd8c8', water: '#59c7e6', look: 'rose', tough: 1.15,
    paths: [[[-40, 110], [260, 110], [400, 270], [640, 270], [720, 480], [1040, 480]], [[-40, 500], [240, 500], [400, 270], [640, 270], [720, 480], [1040, 480]]],
    spots: [[150, 190], [150, 420], [250, 215], [265, 365], [420, 170], [470, 370], [560, 180], [600, 380], [760, 360], [820, 560], [880, 400], [100, 30]],
    nest: [960, 480],
    waves: ['crab*6/1@0, crab*6/1@1', 'jelly*5/1.2@0, eel*5/0.7@1', 'nipper*18/0.3@0, crab*6/0.8@1+2', 'urchin*4/1.6@1, eel*8/0.5@0', 'jelly*7/0.8@0, hermit*4/1.4@1', 'shieldback*4/1.8@0, nipper*16/0.3@1+3', 'urchin!*1/1@0, jelly*8/0.7@1+2', 'shieldback*5/1.4@1, eel*12/0.4@0, urchin*4/1.3@1+6', 'nipper*30/0.2@0, urchin*6/1@1, jelly!*2/3@0+6', 'bellows*1/1@0+3, crab*14/0.6@1, jelly*8/0.8@0+10, eel*10/0.5@1+18'] },
  { i: 2, id: 'kelp', name: 'The Kelp Shelf', sub: 'the long way round, at low tide', shells: 340, ground: '#e4eab8', water: '#7cc49a', look: 'mist', tough: 1.5,
    paths: [[[-40, 110], [860, 110], [860, 245], [140, 245], [140, 380], [860, 380], [860, 505], [1040, 505]]],
    spots: [[300, 178], [500, 178], [700, 178], [940, 178], [60, 312], [300, 313], [520, 313], [740, 313], [300, 455], [560, 455], [945, 400], [770, 462]],
    nest: [960, 505],
    waves: ['crab*10/0.8', 'flounder*4/1.6, eel*6/0.6+4', 'puffer*3/2.5, crab*10/0.6+2', 'mender*1/1+2, hermit*6/1.2', 'eel*16/0.35, jelly*6/1+3', 'sandshark*2/5, nipper*20/0.25+3', 'puffer*5/1.6, mender*2/4+2, urchin*4/1.6+4', 'flounder*8/0.9, shieldback*5/1.3+4', 'sandshark*4/2.5, jelly*10/0.6+2', 'puffer!*2/4, mender*2/5+1, nipper*26/0.2+6', 'urchin*8/0.9, sandshark!*1/1+4, eel*14/0.35+9', 'gulper*1/1+4, crab*12/0.6, mender*2/5+6, flounder*8/0.8+14, puffer*4/1.5+22'] },
  { i: 3, id: 'lastnest', name: 'The Last Nest', sub: 'where the grey ones come from', shells: 560, ground: '#e8e4e8', water: '#5f78ae', look: 'dusk', tough: 1,
    paths: [[[-40, 120], [420, 120], [520, 320], [1040, 320]], [[-40, 520], [690, 520], [820, 320], [1040, 320]]],
    spots: [[180, 200], [330, 40], [360, 220], [560, 210], [330, 445], [760, 220], [900, 230], [900, 420], [190, 445], [470, 445], [600, 440], [730, 600]],
    nest: [960, 320],
    waves: ['crab*8/0.8@0, crab*8/0.8@1', 'eel*8/0.5@0, jelly*6/1@1', 'hermit*5/1.4@0, puffer*3/2@1', 'grey*6/1@0', 'grey*7/0.8@1, nipper*20/0.25@0+2', 'shieldback*6/1.2@0, urchin*6/1.2@1', 'flounder*8/0.8@1, grey*8/0.8@0+3, mender*1/1@0+4', 'sandshark*4/2@0, jelly*10/0.6@1', 'grey!*2/3@0, grey*12/0.5@1+2', 'puffer*6/1.2@0, mender*2/3@0+1, nipper*30/0.2@1+4', 'urchin!*2/3@1, sandshark*4/2@0, eel*14/0.35@1+8', 'grey*14/0.5@0, shieldback*8/0.9@1, mender*2/4@0+3', 'gulper*1/1@1, sandshark*4/2@0+4, jelly*12/0.5@0+8', 'tallone*1/1@0+4, grey*14/0.7@0, grey*14/0.7@1, mender*2/5@1+10, grey!*2/4@1+20'] },
];
/** corners become curves, so the creatures walk a path and not a diagram */
export function roundPath(p: Pt[], r = 62): Pt[] {
  const out: Pt[] = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la / 2, lc / 2);
    const s: Pt = [b[0] + ((a[0] - b[0]) / la) * k, b[1] + ((a[1] - b[1]) / la) * k], e: Pt = [b[0] + ((c[0] - b[0]) / lc) * k, b[1] + ((c[1] - b[1]) / lc) * k];
    for (let j = 0; j <= 7; j++) { const t = j / 7, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); }
  }
  out.push(p[p.length - 1]); return out;
}
const curved = (m: MapDef): MapDef => ({ ...m, paths: m.paths.map((p) => roundPath(p)) });
export const MAPS: MapDef[] = RAW.map(curved);
/** Bramble's practice beach: three short waves, one new thing at a time (lesson.ts says what) */
export const LESSON: MapDef = curved({ i: -1, id: 'lesson', name: 'Bramble’s Practice Beach', sub: 'three small waves, nothing at stake', shells: 150, ground: '#f6e4b4', water: '#8fe0e8', look: 'noon', tough: 1,
  paths: [[[-40, 230], [330, 230], [440, 400], [700, 400], [780, 250], [1040, 250]]],
  spots: [[290, 320], [400, 230], [540, 320], [600, 480], [710, 290], [880, 330], [560, 90]],
  nest: [960, 250], waves: ['crab*4/1.6', 'crab*7/1.1', 'crab*10/0.8, eel*4/0.8+6'] });
export const mapOf = (i: number): MapDef => (i < 0 ? LESSON : MAPS[i]);

export interface SpawnGroup { type: EnemyId; elite: boolean; n: number; gap: number; path: number; delay: number }
export function parseWave(w: string): SpawnGroup[] {
  return w.split(',').map((g) => {
    const m = /^\s*(\w+)(!?)\*(\d+)\/([\d.]+)(?:@(\d+))?(?:\+([\d.]+))?\s*$/.exec(g);
    if (!m) throw new Error('bad wave group: ' + g);
    return { type: m[1] as EnemyId, elite: !!m[2], n: +m[3], gap: +m[4], path: m[5] ? +m[5] : 0, delay: m[6] ? +m[6] : 0 };
  });
}

/** Stars from eggs lost (20 eggs). */
export function starsFor(eggsLeft: number, eggsMax: number): number {
  const lost = eggsMax - eggsLeft;
  if (eggsLeft <= 0) return 0;
  if (eggsMax < 20) return 3; // Heroic and Iron: surviving is the star
  return lost <= 2 ? 3 : lost <= 9 ? 2 : 1;
}

export function pathLength(p: Pt[]): number { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
export function pointAt(p: Pt[], d: number): { x: number; y: number; ang: number } {
  for (let i = 1; i < p.length; i++) {
    const sx = p[i][0] - p[i - 1][0], sy = p[i][1] - p[i - 1][1], L = Math.hypot(sx, sy);
    if (d <= L || i === p.length - 1) { const k = Math.min(1, Math.max(0, d / L)); return { x: p[i - 1][0] + sx * k, y: p[i - 1][1] + sy * k, ang: Math.atan2(sy, sx) }; }
    d -= L;
  }
  return { x: p[0][0], y: p[0][1], ang: 0 };
}
export function distToPath(p: Pt[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], ay = p[i - 1][1], bx = p[i][0], by = p[i][1], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
    best = Math.min(best, Math.hypot(x - ax - dx * k, y - ay - dy * k));
  }
  return best;
}

// The Nest Defense, as data: maps, enemies, towers and waves (spec 2.7, Kingdom Rush / Bloons feel).
// Layout space is 1000 × 640; the realm scales it to the screen.

export type Pt = [number, number];
export interface MapDef { i: number; id: string; name: string; sub: string; paths: Pt[][]; spots: Pt[]; nest: Pt; shells: number; waves: string[]; ground: string; water: string }
export type EnemyId = 'crab' | 'eel' | 'urchin' | 'jelly' | 'puffer' | 'gulper' | 'grey';
export interface EnemyDef { id: EnemyId; name: string; hp: number; spd: number; armor: number; mr: number; bounty: number; eggs: number; r: number; dps: number; float?: boolean; boss?: boolean; desc: string }

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  crab: { id: 'crab', name: 'Shore Crab', hp: 32, spd: 42, armor: 0, mr: 0, bounty: 5, eggs: 1, r: 11, dps: 5, desc: 'Sideways and stubborn.' },
  eel: { id: 'eel', name: 'Sand Eel', hp: 36, spd: 92, armor: 0, mr: 0, bounty: 6, eggs: 1, r: 9, dps: 4, desc: 'Fast. Slow it down.' },
  urchin: { id: 'urchin', name: 'Urchin', hp: 95, spd: 25, armor: 0.7, mr: 0, bounty: 10, eggs: 1, r: 12, dps: 9, desc: 'Heavily armoured: darts and pearls barely scratch it. Stings and the beam go through.' },
  jelly: { id: 'jelly', name: 'Drift Jelly', hp: 62, spd: 34, armor: 0, mr: 0.85, bounty: 8, eggs: 1, r: 12, dps: 4, float: true, desc: 'Floats over kelp and pearl splashes. Shrugs off most stings: darts work.' },
  puffer: { id: 'puffer', name: 'Pufferfish', hp: 150, spd: 30, armor: 0.1, mr: 0.1, bounty: 13, eggs: 2, r: 13, dps: 8, desc: 'Puffs up when hit, armour for a moment.' },
  gulper: { id: 'gulper', name: 'Gulper', hp: 1100, spd: 19, armor: 0.25, mr: 0.25, bounty: 80, eggs: 5, r: 26, dps: 30, boss: true, desc: 'Mostly mouth.' },
  grey: { id: 'grey', name: '?', hp: 74, spd: 54, armor: 0.3, mr: 0.3, bounty: 9, eggs: 1, r: 11, dps: 10, desc: 'Grey. No face. They are always smiling, somehow.' },
};

export type TowerId = 'coral' | 'cannon' | 'jelly' | 'kelp' | 'beam';
export interface TowerLevel { name: string; cost: number; range: number; rate: number; dmg: number; magic?: boolean; splash?: number; targets?: number; chain?: number; burn?: number; stun?: number; slow?: number; slowR?: number; root?: number; rootDps?: number; beams?: number; shred?: number; desc: string }
export interface TowerDef { id: TowerId; name: string; col: string; levels: [TowerLevel, TowerLevel]; branches: [TowerLevel, TowerLevel] }

export const TOWERS: Record<TowerId, TowerDef> = {
  coral: { id: 'coral', name: 'Coral Spire', col: '#ff8aa8',
    levels: [
      { name: 'Coral Spire', cost: 70, range: 140, rate: 0.75, dmg: 8, desc: 'Fast darts at one target.' },
      { name: 'Coral Spire II', cost: 100, range: 155, rate: 0.6, dmg: 12, desc: 'Faster, sharper darts.' }],
    branches: [
      { name: 'Fire Coral', cost: 170, range: 165, rate: 0.6, dmg: 16, burn: 7, desc: 'Darts that burn (7 per second for 3 s).' },
      { name: 'Staghorn', cost: 170, range: 165, rate: 0.55, dmg: 11, targets: 3, desc: 'Three darts at three targets.' }] },
  cannon: { id: 'cannon', name: 'Pearl Cannon', col: '#e8e0ff',
    levels: [
      { name: 'Pearl Cannon', cost: 100, range: 150, rate: 2.4, dmg: 22, splash: 52, desc: 'Lobs pearls that splash. They burst on the sand, so floaters drift over.' },
      { name: 'Pearl Cannon II', cost: 140, range: 160, rate: 2.2, dmg: 36, splash: 58, desc: 'Heavier pearls.' }],
    branches: [
      { name: 'Black Pearl', cost: 230, range: 175, rate: 3.2, dmg: 90, splash: 82, desc: 'A huge, slow pearl. Flattens crowds.' },
      { name: 'Pearl Gatling', cost: 230, range: 165, rate: 0.55, dmg: 15, splash: 34, desc: 'A stream of small pearls.' }] },
  jelly: { id: 'jelly', name: 'Jelly Coil', col: '#a898ff',
    levels: [
      { name: 'Jelly Coil', cost: 90, range: 130, rate: 1.35, dmg: 17, magic: true, chain: 2, desc: 'Stings jump between enemies. Ignores armour.' },
      { name: 'Jelly Coil II', cost: 130, range: 140, rate: 1.2, dmg: 25, magic: true, chain: 3, desc: 'Longer chains.' }],
    branches: [
      { name: 'Man-o’-War', cost: 200, range: 150, rate: 1.1, dmg: 30, magic: true, chain: 6, desc: 'Chains through six.' },
      { name: 'Box Jelly', cost: 200, range: 145, rate: 1.2, dmg: 38, magic: true, chain: 2, stun: 0.9, desc: 'Stuns what it stings.' }] },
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
      { name: 'Searchlight', cost: 300, range: 260, rate: 0, dmg: 60, magic: true, beams: 1, shred: 0.4, desc: 'Strips armour from what it finds.' },
      { name: 'Lamp of XIV', cost: 300, range: 230, rate: 0, dmg: 50, magic: true, beams: 2, desc: 'Two beams. Nobody knows who lit it.' }] },
};
export const TOWER_ORDER: TowerId[] = ['coral', 'cannon', 'jelly', 'kelp', 'beam'];

/**
 * Waves as short strings: groups separated by ',' ; each group is `type*count/gap@path+delay`.
 * e.g. "crab*8/0.9, eel*4/0.6@1+3" → eight crabs a second apart on path 0, then four eels on path 1 starting 3 s in.
 */
export const MAPS: MapDef[] = [
  { i: 0, id: 'shoreline', name: 'The Shoreline Nests', sub: 'where the colony lays its eggs', shells: 260, ground: '#f4e2b0', water: '#7fd8e8',
    paths: [[[-40, 150], [220, 150], [300, 330], [520, 330], [600, 170], [780, 170], [840, 430], [1040, 430]]],
    spots: [[150, 230], [240, 70], [380, 250], [400, 410], [455, 245], [620, 260], [690, 90], [740, 290], [920, 350], [920, 510], [330, 410]],
    nest: [960, 430],
    waves: ['crab*6/1.1', 'crab*8/0.9, eel*3/0.7+6', 'eel*8/0.6', 'crab*10/0.7, urchin*2/2+4', 'urchin*4/1.6, crab*8/0.6+3', 'eel*10/0.45, crab*6/0.8+2', 'urchin*6/1.2, eel*8/0.5+5', 'crab*14/0.4, urchin*5/1.4+3, eel*8/0.4+8'] },
  { i: 1, id: 'coral', name: 'The Coral Steps', sub: 'two ways up from the reef', shells: 300, ground: '#ffd8c8', water: '#59c7e6',
    paths: [[[-40, 110], [260, 110], [400, 270], [640, 270], [720, 480], [1040, 480]], [[-40, 540], [260, 540], [400, 270], [640, 270], [720, 480], [1040, 480]]],
    spots: [[150, 190], [150, 460], [250, 215], [300, 360], [420, 170], [470, 370], [560, 180], [600, 380], [760, 360], [820, 560], [880, 400], [100, 30]],
    nest: [960, 480],
    waves: ['crab*6/1@0, crab*6/1@1', 'jelly*5/1.2@0, eel*5/0.7@1', 'crab*10/0.6@0, jelly*4/1.4@1+3', 'urchin*4/1.6@1, eel*8/0.5@0', 'jelly*8/0.8@0, jelly*8/0.8@1', 'puffer*3/2.4@0, crab*10/0.5@1', 'eel*12/0.4@0, urchin*5/1.3@1+2', 'puffer*4/2@1, jelly*8/0.7@0+3', 'urchin*6/1@0, urchin*6/1@1, eel*10/0.4@0+6', 'puffer*5/1.6@0, jelly*10/0.6@1, crab*16/0.35@0+8'] },
  { i: 2, id: 'kelp', name: 'The Kelp Shelf', sub: 'the long way round', shells: 340, ground: '#e4eab8', water: '#7cc49a',
    paths: [[[-40, 90], [860, 90], [860, 250], [140, 250], [140, 420], [860, 420], [860, 570], [1040, 570]]],
    spots: [[300, 170], [500, 170], [700, 170], [940, 170], [60, 330], [300, 335], [520, 335], [740, 335], [300, 500], [560, 500], [940, 480], [760, 620]],
    nest: [960, 570],
    waves: ['crab*10/0.8', 'eel*10/0.5, jelly*4/1.2+4', 'puffer*3/2.5, crab*10/0.6+2', 'urchin*6/1.4, jelly*6/1+3', 'eel*16/0.35', 'puffer*6/1.6, urchin*4/1.6+4', 'jelly*12/0.6, crab*12/0.5+2', 'gulper*1/1, crab*12/0.6+2', 'urchin*8/0.9, puffer*5/1.4+4, eel*12/0.35+9', 'gulper*2/8, jelly*10/0.6+2, puffer*6/1.2+10'] },
  { i: 3, id: 'lastnest', name: 'The Last Nest', sub: 'where the grey ones come from', shells: 460, ground: '#e8e4e8', water: '#8aa0c8',
    paths: [[[-40, 120], [420, 120], [520, 320], [1040, 320]], [[-40, 580], [700, 580], [820, 320], [1040, 320]]],
    spots: [[180, 200], [330, 40], [360, 220], [560, 210], [620, 420], [760, 220], [900, 230], [900, 420], [200, 500], [450, 500], [600, 500], [690, 440]],
    nest: [960, 320],
    waves: ['crab*8/0.8@0, crab*8/0.8@1', 'eel*8/0.5@0, jelly*6/1@1', 'urchin*5/1.4@0, puffer*3/2@1', 'grey*6/1@0', 'grey*6/0.9@1, eel*10/0.4@0+2', 'jelly*10/0.6@0, urchin*6/1.2@1', 'puffer*6/1.4@0, grey*8/0.8@1+3', 'gulper*1/1@0, grey*10/0.6@1+4', 'grey*14/0.5@0, urchin*8/0.9@1', 'jelly*14/0.5@1, puffer*6/1.2@0+3, grey*10/0.5@0+9', 'gulper*1/1@1, gulper*1/1@0+6, eel*16/0.3@0+3', 'grey*14/0.5@0, grey*14/0.5@1, gulper*1/1@0+10'] },
];

export interface SpawnGroup { type: EnemyId; n: number; gap: number; path: number; delay: number }
export function parseWave(w: string): SpawnGroup[] {
  return w.split(',').map((g) => {
    const m = /^\s*(\w+)\*(\d+)\/([\d.]+)(?:@(\d+))?(?:\+([\d.]+))?\s*$/.exec(g);
    if (!m) throw new Error('bad wave group: ' + g);
    return { type: m[1] as EnemyId, n: +m[2], gap: +m[3], path: m[4] ? +m[4] : 0, delay: m[5] ? +m[5] : 0 };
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

// Skyward tower defense: pure data. Towers, sea creatures, maps, modes.
// Coordinates live in a 1000x620 logical space. `rate` is seconds between attacks.

export type Mode = 'normal' | 'heroic' | 'iron';
export type TowerId = 'coral' | 'pearl' | 'jelly' | 'kelp' | 'beam';
export type EnemyId = 'sprat' | 'piranha' | 'crab' | 'puffer' | 'jelly' | 'urchin' | 'urchinlet' | 'eel' | 'squid' | 'isopod' | 'gulleater';
export interface Pt { x: number; y: number }

export interface TowerStats {
  range: number; dmg: number; rate: number;
  /** pearl: splash radius; cluster = number of bomblets */
  splash?: number; cluster?: number;
  /** coral: enemies a spike passes through; shred = armor removed per hit (stacks to 0) */
  pierce?: number; shred?: number;
  /** jelly: total enemies in the chain, jump range, stun seconds */
  chains?: number; chainRange?: number; stun?: number;
  /** kelp: speed multiplier, slow seconds, root seconds, area radius, max enemies, dps while rooted */
  slow?: number; slowTime?: number; root?: number; area?: number; targets?: number; dps?: number;
  /** beam: line width, ignores armor, dazzle = seconds of 40% slow (works on anything not a boss) */
  width?: number; ignoreArmor?: boolean; dazzle?: number;
}
export interface TowerUpgrade { name: string; cost: number; desc: string; set: Partial<TowerStats> }
export interface TowerDef extends TowerStats {
  id: TowerId; name: string; desc: string; cost: number; color: string;
  ups: [TowerUpgrade, TowerUpgrade];
  branches: [TowerUpgrade, TowerUpgrade];
}

export const TOWERS: Record<TowerId, TowerDef> = {
  coral: {
    id: 'coral', name: 'Coral Spire', desc: 'Flicks sharp little spikes, very fast, at one creature at a time.', cost: 70, color: '#ff8a7a',
    range: 125, dmg: 11, rate: 0.45, pierce: 1,
    ups: [
      { name: 'Sharper Polyps', cost: 60, desc: 'The polyps have been practising. Nobody asked them to.', set: { dmg: 15, rate: 0.4 } },
      { name: 'Tall Spire', cost: 90, desc: 'Taller, pinker, and it can see further than it would like.', set: { dmg: 21, rate: 0.36, range: 140 } },
    ],
    branches: [
      { name: 'Reef Gatling', cost: 210, desc: 'Spikes, spikes, spikes! It hums while it works. It does not stop humming.', set: { dmg: 15, rate: 0.11, range: 145 } },
      { name: 'Brain Coral', cost: 230, desc: 'Thinks very hard, then throws a lance that goes through four of them and cracks their shells.', set: { dmg: 60, rate: 0.65, pierce: 4, shred: 0.15, range: 170 } },
    ],
  },
  pearl: {
    id: 'pearl', name: 'Pearl Cannon', desc: 'A clam that lobs heavy pearls. Slow, but everything nearby gets a bonk.', cost: 110, color: '#fff2d6',
    range: 150, dmg: 30, rate: 1.6, splash: 50,
    ups: [
      { name: 'Bigger Pearls', cost: 80, desc: 'Grown with love, and also with grit.', set: { dmg: 44, splash: 55 } },
      { name: 'Pressure Clam', cost: 120, desc: 'Squeezes so hard the pearls come out angry.', set: { dmg: 62, rate: 1.45, range: 165 } },
    ],
    branches: [
      { name: 'Mother-of-Pearl Mortar', cost: 260, desc: 'One enormous pearl, from very far away. Mother is watching.', set: { dmg: 160, splash: 85, rate: 2.1, range: 235 } },
      { name: 'Cluster Clam', cost: 240, desc: 'The pearl bursts into five baby pearls. They are all very excited.', set: { dmg: 64, rate: 1.3, cluster: 5, splash: 52 } },
    ],
  },
  jelly: {
    id: 'jelly', name: 'Jelly Coil', desc: 'A friendly jellyfish in a jar. Its zap jumps between creatures and stuns them.', cost: 120, color: '#c9a8ff',
    range: 120, dmg: 20, rate: 1, chains: 3, chainRange: 75, stun: 0.25,
    ups: [
      { name: 'Brighter Bell', cost: 90, desc: 'Glows a little more. Smiles a little wider.', set: { dmg: 27, chains: 4 } },
      { name: 'Copper Coil', cost: 130, desc: 'Copper makes the zaps taste better, apparently.', set: { dmg: 34, chains: 5, stun: 0.35 } },
    ],
    branches: [
      { name: 'Storm Bell', cost: 260, desc: 'A storm in a jar! The zap leaps across the whole crowd.', set: { dmg: 34, chains: 9, chainRange: 95, rate: 0.75 } },
      { name: "Man o' War", cost: 250, desc: 'Fewer jumps, but every sting holds them still for a long, long moment.', set: { dmg: 72, chains: 3, stun: 1.1, rate: 1.2 } },
    ],
  },
  kelp: {
    id: 'kelp', name: 'Kelp Snare', desc: 'Kelp roots a whole group in place, then slows them. Barely hurts. Jellies float right over it.', cost: 80, color: '#7fd67a',
    range: 115, dmg: 4, rate: 2.2, slow: 0.5, slowTime: 1.8, root: 0.6, area: 45, targets: 4,
    ups: [
      { name: 'Thicker Fronds', cost: 60, desc: 'More fronds for more friends.', set: { targets: 6, slowTime: 2.2, dmg: 6 } },
      { name: 'Holdfast', cost: 90, desc: 'Holds fast. Holds on. Holds.', set: { root: 0.9, area: 55, range: 125 } },
    ],
    branches: [
      { name: 'Kelp Forest', cost: 200, desc: 'A whole forest, happy to meet everyone at once.', set: { targets: 14, area: 85, slow: 0.35, slowTime: 3 } },
      { name: 'Strangler Kelp', cost: 220, desc: 'A long, firm hug that does not let go. It hurts, a lot.', set: { root: 2, dps: 24, targets: 5, dmg: 14 } },
    ],
  },
  beam: {
    id: 'beam', name: 'Lighthouse Beam', desc: 'A little lighthouse. Charges for ages, then a beam pierces everything in a line.', cost: 160, color: '#ffe27a',
    range: 170, dmg: 120, rate: 3.2, width: 18,
    ups: [
      { name: 'Polished Lens', cost: 120, desc: 'So clean you can see yourself. Do not look too long.', set: { dmg: 165 } },
      { name: 'Brighter Wick', cost: 160, desc: 'The keeper says it is fine. The keeper is always smiling.', set: { dmg: 230, rate: 3, range: 190 } },
    ],
    branches: [
      { name: 'Fresnel Lance', cost: 320, desc: 'A single white-hot line that ignores armour entirely.', set: { dmg: 540, rate: 3.6, width: 22, range: 235, ignoreArmor: true } },
      { name: 'Revolving Lamp', cost: 300, desc: 'Sweeps fast and wide, dazzling whatever it touches. Even the jellies.', set: { dmg: 105, rate: 1.1, width: 30, dazzle: 1.2 } },
    ],
  },
};
export const TOWER_ORDER: TowerId[] = ['coral', 'kelp', 'pearl', 'jelly', 'beam'];

/** Stats of a tower at a tier (0 base, 1, 2, 3 = branch). */
export function towerStats(def: TowerDef, tier: number, branch: '' | 'a' | 'b'): TowerStats {
  const s: TowerStats = {
    range: def.range, dmg: def.dmg, rate: def.rate, splash: def.splash, cluster: def.cluster, pierce: def.pierce, shred: def.shred,
    chains: def.chains, chainRange: def.chainRange, stun: def.stun, slow: def.slow, slowTime: def.slowTime, root: def.root,
    area: def.area, targets: def.targets, dps: def.dps, width: def.width, ignoreArmor: def.ignoreArmor, dazzle: def.dazzle,
  };
  if (tier >= 1) Object.assign(s, def.ups[0].set);
  if (tier >= 2) Object.assign(s, def.ups[1].set);
  if (tier >= 3 && branch) Object.assign(s, def.branches[branch === 'a' ? 0 : 1].set);
  return s;
}

export interface EnemyDef {
  id: EnemyId; name: string; desc: string;
  /** which original creature art draws it, and at what radius */
  art: string; r: number;
  hp: number; speed: number; armor: number; bounty: number;
  /** damage per second dealt to the hero while blocked */
  atk: number;
  /** lives lost if it reaches the nests (default 1) */
  lives?: number;
  slowImmune?: boolean; unblockable?: boolean; boss?: boolean;
  split?: { into: EnemyId; n: number };
  inflate?: { every: number; dur: number };
  burst?: { every: number; dur: number; mult: number };
  /** squid ink / angler lamp: blinds towers within radius for dur seconds */
  blind?: { every: number; radius: number; dur: number };
}

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  sprat: { id: 'sprat', name: 'Sprat', desc: 'Small, silver, and terribly keen.', art: 'minnow', r: 9, hp: 30, speed: 55, armor: 0, bounty: 4, atk: 4 },
  piranha: { id: 'piranha', name: 'Piranha', desc: 'Fast, flimsy, and never alone.', art: 'piranha', r: 9, hp: 22, speed: 92, armor: 0, bounty: 3, atk: 6 },
  crab: { id: 'crab', name: 'Shore Crab', desc: 'Armoured and in no hurry at all.', art: 'crab', r: 13, hp: 120, speed: 36, armor: 0.3, bounty: 10, atk: 10 },
  puffer: { id: 'puffer', name: 'Puffer', desc: 'Puffs up now and then. While puffed, nothing hurts it.', art: 'puffer', r: 11, hp: 85, speed: 44, armor: 0, bounty: 9, atk: 6, inflate: { every: 4.5, dur: 1.2 } },
  jelly: { id: 'jelly', name: 'Moon Jelly', desc: 'Floats over Kelp Snares. Cannot be blocked.', art: 'jelly', r: 12, hp: 75, speed: 42, armor: 0, bounty: 8, atk: 0, slowImmune: true, unblockable: true },
  urchin: { id: 'urchin', name: 'Urchin Roller', desc: 'Rolls along. Pops into two smaller urchins.', art: 'urchin', r: 10, hp: 95, speed: 40, armor: 0.15, bounty: 7, atk: 8, split: { into: 'urchinlet', n: 2 } },
  urchinlet: { id: 'urchinlet', name: 'Urchinlet', desc: 'Half an urchin, twice as quick.', art: 'urchin', r: 6, hp: 32, speed: 62, armor: 0, bounty: 2, atk: 4 },
  eel: { id: 'eel', name: 'Snap Eel', desc: 'Every few seconds it bolts forward in a burst.', art: 'barracuda', r: 9, hp: 75, speed: 52, armor: 0, bounty: 9, atk: 9, burst: { every: 3.5, dur: 0.8, mult: 2.7 } },
  squid: { id: 'squid', name: 'Ink Squid', desc: 'Squirts ink over nearby towers, blinding them.', art: 'squidling', r: 11, hp: 95, speed: 48, armor: 0, bounty: 12, atk: 7, blind: { every: 5, radius: 95, dur: 2.4 } },
  isopod: { id: 'isopod', name: 'Giant Isopod', desc: 'Half its body is armour. The other half is also armour.', art: 'isopod', r: 14, hp: 280, speed: 27, armor: 0.5, bounty: 20, atk: 16 },
  gulleater: { id: 'gulleater', name: 'the Gull-Eater', desc: 'An anglerfish with a lamp that is hard to look at. Costs 5 lives if it gets through.', art: 'angler', r: 30, hp: 4200, speed: 20, armor: 0.25, bounty: 300, atk: 45, lives: 5, boss: true, blind: { every: 7, radius: 160, dur: 1.8 } },
};

/** [enemyId, count, spacingSeconds, pathIndex] */
export type WaveGroup = [EnemyId, number, number, number];

export interface MapDef {
  id: string; name: string; desc: string; w: number; h: number;
  paths: Pt[][]; spots: Pt[]; shells: number; lives: number;
  waves: WaveGroup[][];
  /** hp multiplier for the whole map, and extra hp per wave (wave i gets ×(1 + ramp·i)) */
  hpScale: number; hpRamp: number;
  hero: Pt; nest: Pt;
  sea: ('left' | 'top' | 'right' | 'bottom')[];
  intro: string;
}

const P = (...a: number[]): Pt[] => { const o: Pt[] = []; for (let i = 0; i < a.length; i += 2) o.push({ x: a[i], y: a[i + 1] }); return o; };

export const MAPS: MapDef[] = [
  {
    id: 'nest-1', name: 'Puffin Point', desc: 'A gentle S of sand down to the nests. A lovely first day.', w: 1000, h: 620,
    paths: [P(-40, 110, 700, 110, 770, 150, 790, 230, 740, 300, 300, 300, 230, 340, 210, 420, 260, 490, 820, 500, 930, 500)],
    spots: P(200, 205, 420, 205, 620, 205, 870, 250, 330, 405, 520, 400, 700, 405, 110, 230, 880, 410, 120, 420),
    shells: 260, lives: 20, hpScale: 1.5, hpRamp: 0.07,
    hero: { x: 640, y: 500 }, nest: { x: 950, y: 500 }, sea: ['left'],
    intro: 'Welcome to Puffin Point! The sea has sent some visitors. Please show them the way back. Kindly. Firmly.',
    waves: [
      [['sprat', 8, 1.2, 0]],
      [['sprat', 12, 0.9, 0]],
      [['piranha', 10, 0.6, 0], ['sprat', 6, 0.9, 0]],
      [['crab', 4, 2.2, 0], ['sprat', 8, 0.8, 0]],
      [['urchin', 6, 1.6, 0], ['piranha', 10, 0.5, 0]],
      [['puffer', 6, 1.6, 0], ['sprat', 12, 0.6, 0]],
      [['crab', 6, 1.6, 0], ['urchin', 6, 1.4, 0]],
      [['piranha', 24, 0.35, 0], ['puffer', 5, 1.4, 0]],
      [['crab', 8, 1.3, 0], ['urchin', 8, 1.2, 0], ['piranha', 14, 0.4, 0]],
      [['isopod', 3, 3.5, 0], ['crab', 8, 1.2, 0], ['piranha', 20, 0.35, 0]],
    ],
  },
  {
    id: 'nest-2', name: 'The Twin Coves', desc: 'Two coves, two trails, one very crowded beach.', w: 1000, h: 620,
    paths: [
      P(-40, 130, 250, 130, 340, 190, 420, 310, 560, 310, 640, 250, 760, 250, 830, 310, 830, 420, 900, 470, 940, 470),
      P(-40, 520, 250, 520, 340, 450, 420, 310, 560, 310, 640, 250, 760, 250, 830, 310, 830, 420, 900, 470, 940, 470),
    ],
    spots: P(160, 220, 160, 430, 300, 320, 470, 220, 470, 400, 610, 395, 700, 165, 700, 340, 920, 350, 740, 450, 560, 160),
    shells: 300, lives: 20, hpScale: 1.45, hpRamp: 0.08,
    hero: { x: 830, y: 380 }, nest: { x: 955, y: 470 }, sea: ['left'],
    intro: 'Two coves! Twice the visitors! We have made twice as many smiles. Please wear one.',
    waves: [
      [['sprat', 8, 1, 0], ['sprat', 8, 1, 1]],
      [['piranha', 10, 0.6, 0], ['sprat', 10, 0.8, 1]],
      [['crab', 4, 2, 1], ['urchin', 4, 1.8, 0]],
      [['jelly', 6, 1.4, 0], ['piranha', 12, 0.5, 1]],
      [['eel', 6, 1.4, 1], ['crab', 5, 1.6, 0]],
      [['puffer', 6, 1.4, 0], ['urchin', 6, 1.4, 1], ['sprat', 14, 0.5, 0]],
      [['squid', 4, 2.4, 0], ['jelly', 8, 1.1, 1]],
      [['piranha', 22, 0.3, 0], ['piranha', 22, 0.3, 1], ['crab', 6, 1.5, 0]],
      [['isopod', 3, 3, 1], ['eel', 8, 1.1, 0], ['squid', 4, 2, 1]],
      [['urchin', 10, 1, 0], ['puffer', 8, 1.2, 1], ['jelly', 10, 0.9, 0]],
      [['crab', 10, 1, 1], ['isopod', 4, 2.4, 0], ['piranha', 26, 0.28, 1]],
      [['squid', 6, 1.6, 0], ['eel', 10, 0.9, 1], ['isopod', 5, 2.2, 0], ['jelly', 12, 0.8, 1]],
    ],
  },
  {
    id: 'nest-3', name: 'Lighthouse Shoal', desc: 'A long winding shoal under the old lighthouse. Something big is coming.', w: 1000, h: 620,
    paths: [P(-40, 85, 860, 85, 915, 125, 915, 215, 860, 250, 160, 250, 105, 290, 105, 380, 160, 410, 860, 410, 915, 450, 915, 515, 860, 555, 380, 555)],
    spots: P(250, 168, 480, 168, 710, 168, 860, 168, 220, 330, 420, 330, 620, 330, 820, 330, 300, 485, 520, 485, 740, 485, 630, 485),
    shells: 340, lives: 20, hpScale: 1.85, hpRamp: 0.09,
    hero: { x: 520, y: 555 }, nest: { x: 330, y: 560 }, sea: ['left', 'top'],
    intro: 'The lighthouse is on! It is always on. It has never once been off. Something is swimming toward the light.',
    waves: [
      [['sprat', 14, 0.8, 0]],
      [['piranha', 16, 0.45, 0], ['crab', 3, 2, 0]],
      [['urchin', 8, 1.2, 0], ['jelly', 6, 1.2, 0]],
      [['eel', 8, 1.1, 0], ['puffer', 6, 1.3, 0]],
      [['crab', 8, 1.2, 0], ['squid', 4, 2, 0]],
      [['piranha', 30, 0.28, 0], ['jelly', 8, 1, 0]],
      [['isopod', 4, 2.6, 0], ['urchin', 10, 1, 0]],
      [['squid', 6, 1.5, 0], ['eel', 10, 0.9, 0], ['puffer', 8, 1, 0]],
      [['crab', 12, 0.9, 0], ['jelly', 12, 0.8, 0], ['piranha', 20, 0.3, 0]],
      [['isopod', 6, 2, 0], ['squid', 6, 1.4, 0], ['urchin', 12, 0.8, 0]],
      [['eel', 14, 0.7, 0], ['puffer', 12, 0.8, 0], ['jelly', 14, 0.7, 0]],
      [['crab', 14, 0.8, 0], ['isopod', 6, 1.8, 0], ['piranha', 34, 0.25, 0]],
      [['squid', 8, 1.2, 0], ['urchin', 16, 0.7, 0], ['eel', 14, 0.6, 0]],
      [['isopod', 8, 1.5, 0], ['jelly', 16, 0.6, 0], ['crab', 12, 0.8, 0], ['puffer', 10, 0.8, 0]],
      [['piranha', 24, 0.3, 0], ['gulleater', 1, 1, 0], ['squid', 6, 1.6, 0], ['crab', 10, 1, 0]],
    ],
  },
];

export function getMap(id: string): MapDef { return MAPS.find((m) => m.id === id) ?? MAPS[0]; }

export const MODES: Record<Mode, { name: string; desc: string; hpMul: number; extraWaves: number; lives: number | null; maxTowerTypes: number | null }> = {
  normal: { name: 'Normal', desc: 'The shore as it was meant to be.', hpMul: 1, extraWaves: 0, lives: null, maxTowerTypes: null },
  heroic: { name: 'Heroic', desc: 'Tougher creatures (+35% hp) and two extra waves.', hpMul: 1.35, extraWaves: 2, lives: null, maxTowerTypes: null },
  iron: { name: 'Iron', desc: 'One life. Only your two cheapest towers.', hpMul: 1, extraWaves: 0, lives: 1, maxTowerTypes: 2 },
};

/** The waves for a map in a mode. Heroic inserts two tougher copies of the second-to-last wave before the finale. */
export function wavesFor(map: MapDef, mode: Mode): WaveGroup[][] {
  const w = map.waves.map((g) => g.map((x) => [...x] as WaveGroup));
  const extra = MODES[mode].extraWaves;
  if (extra > 0 && w.length >= 2) {
    const src = w[w.length - 2], last = w.pop()!;
    for (let k = 1; k <= extra; k++) w.push(src.map(([id, n, sp, p]) => [id, Math.round(n * (1 + 0.25 * k)), sp * 0.9, p] as WaveGroup));
    w.push(last);
  }
  return w;
}

/** Towers usable in a mode: unlocked ones (all if none given), and in Iron only the cheapest two. */
export function allowedTowers(unlocked: string[], mode: Mode): TowerId[] {
  let ids = TOWER_ORDER.filter((id) => unlocked.includes(id));
  if (!ids.length) ids = [...TOWER_ORDER];
  const cap = MODES[mode].maxTowerTypes;
  if (cap) ids = [...ids].sort((a, b) => TOWERS[a].cost - TOWERS[b].cost).slice(0, cap);
  return ids;
}

export const ANNOUNCER = {
  start: ['Big day! Big, big day! Press Start when you are ready. We are always ready.', 'Hello! The eggs are warm and the sea is busy. Shall we begin?'],
  wave: [
    'Wave {n}! Everyone is SO happy to be here!',
    'Wave {n}! More guests! We did not invite them, but we are delighted!',
    'Wave {n}! Remember to smile. They can tell when you do not.',
    'Wave {n}! The eggs are fine. The eggs are always fine.',
    'Wave {n}! Some of them have too many legs. That is okay! Probably!',
    'Wave {n}! Lovely weather for it. The sky is a nice blue. The usual blue.',
    'Wave {n}! If you hear humming, that is just the reef. Hum along!',
    'Wave {n}! Keep the shells coming! Shells are love! Shells are currency!',
    'Wave {n}! Don\'t look at the water too long. It looks back. Ha ha!',
  ],
  last: 'Last wave! Then everybody gets to rest. Forever! Just kidding. Until tomorrow!',
  boss: 'Oh! A lamp in the water! Don\'t look at it. Don\'t look at it. Isn\'t it pretty?',
  leak: ['Oops! That one got to the nests. It was only visiting!', 'An egg wobbled! The egg is fine! Ha ha!', 'Lives are just numbers. Lovely numbers. Please keep them.'],
  win: 'You did it! The nests are safe and everyone is still smiling. Everyone. Still.',
  lose: 'The nests are... resting now. That is fine! We will try again! We always try again.',
};

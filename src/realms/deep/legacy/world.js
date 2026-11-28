'use strict';
// =====================================================================
// world.js — stage definitions, level building, terrain physics,
// environment rendering (backgrounds, parallax, terrain, hazards, light)
// =====================================================================
const STAGES = [
  {
    id: 'shallows', name: 'Sunlit Shallows', sub: 'where every story begins', boss: 'snapjaw', bossName: 'Snapjaw', bossTitle: 'King of the Shallows',
    objective: 'Swim through the shallows and defeat Snapjaw in his lair.', len: 5800, H: 1000, seed: 11, dark: 0, rays: 1,
    pal: { top: '#7fe2e0', bot: '#1d86a3', far: '#4bb3c4', mid: '#2f97ae', rock: '#d8bd84', rockDark: '#9c7c4a', edge: '#fff0c0', particle: '#ffffff', fog: '#7fd6dc' },
    decor: ['seagrass', 'shell', 'rock', 'starfish'], music: { id: 's0', root: 62, scale: 'major', bpm: 96, prog: [0, 3, 4, 3], arp: [0, null, 2, 4, null, 7, 4, 2] },
    roster: ['minnow', 'crab', 'jelly'], reward: 70, evolve: 1, unlockText: 'Iron Jaw and tier II upgrades are now in the shop',
  },
  {
    id: 'reef', name: 'Coral Kingdom', sub: 'a city of colour, and of teeth', boss: 'moray', bossName: 'The Moray Matriarch', bossTitle: 'Queen of the Burrows',
    objective: 'Cross the reef and drive the Moray Matriarch from her burrows.', len: 7200, H: 1100, seed: 23, dark: 0, rays: 0.8,
    pal: { top: '#59c7e6', bot: '#1c5f9e', far: '#5a8fc8', mid: '#3c77b0', rock: '#f08aa0', rockDark: '#9c4a78', edge: '#ffd0dc', particle: '#fff5fa', fog: '#5aa8d8' },
    decor: ['coral', 'fan', 'anemone', 'coral'], music: { id: 's1', root: 64, scale: 'lydian', bpm: 104, prog: [0, 4, 5, 3], arp: [0, 2, 4, null, 7, 4, 2, null] },
    roster: ['minnow', 'puffer', 'barracuda', 'eel', 'jelly'], reward: 110, evolve: 0, unlockText: 'Rudder Fin and tier III upgrades are now in the shop',
  },
  {
    id: 'kelp', name: 'Kelp Cathedral', sub: 'golden light, strong currents', boss: 'wyrm', bossName: 'The Kelp Wyrm', bossTitle: 'Coil of the Forest',
    objective: 'Ride the currents through the forest and defeat the Kelp Wyrm.', len: 7600, H: 1200, seed: 37, dark: 0.1, rays: 1, requires: 'rudder',
    pal: { top: '#a8d98a', bot: '#1f5a4a', far: '#4f8f5e', mid: '#2f6e4a', rock: '#7a6a48', rockDark: '#40382a', edge: '#c9d68a', particle: '#f4ffd0', fog: '#8fc48a' },
    decor: ['kelp', 'rock', 'kelp', 'urchinBed'], music: { id: 's2', root: 57, scale: 'dorian', bpm: 88, prog: [0, 3, 0, 4], arp: [0, null, 4, null, 2, null, 7, 4] },
    roster: ['minnow', 'pike', 'urchin', 'jelly'], reward: 160, evolve: 2, unlockText: 'Glow Gland, Sonar and tier IV upgrades are now in the shop',
  },
  {
    id: 'twilight', name: 'Twilight Drop', sub: 'where the sunlight gives up', boss: 'squid', bossName: 'The Pale Mother', bossTitle: 'Giant of the Twilight',
    objective: 'Descend into the twilight and survive the Pale Mother.', len: 7800, H: 1200, seed: 41, dark: 0.55, rays: 0.25,
    pal: { top: '#2e4f9a', bot: '#0d1638', far: '#27387a', mid: '#1b2a5e', rock: '#3a4a7a', rockDark: '#1a2040', edge: '#7f9fe0', particle: '#bcd0ff', fog: '#26346e' },
    decor: ['spire', 'tube', 'rock', 'tube'], music: { id: 's3', root: 55, scale: 'minor', bpm: 80, prog: [0, 5, 3, 4], arp: [0, null, null, 4, null, 2, null, 7], lead: 'sine' },
    roster: ['lantern', 'squidling', 'barracuda', 'angler', 'jelly'], reward: 220, evolve: 0, unlockText: 'Shock Organ and tier V upgrades are now in the shop',
  },
  {
    id: 'midnight', name: 'Midnight Hollow', sub: 'eyes in every shadow', boss: 'lurker', bossName: 'The Lurker', bossTitle: 'Light That Lies',
    objective: 'Find your way through total darkness and unmask the Lurker.', len: 8000, H: 1200, seed: 53, dark: 0.93, rays: 0,
    pal: { top: '#0b1030', bot: '#03040e', far: '#121a40', mid: '#0c1230', rock: '#1d2140', rockDark: '#0a0c1e', edge: '#4a5aa0', particle: '#8fb8ff', fog: '#0a0e26' },
    decor: ['crystal', 'rock', 'tube', 'crystal'], music: { id: 's4', root: 50, scale: 'phryg', bpm: 70, prog: [0, 1, 0, 5], arp: [0, null, null, null, 7, null, null, 1], lead: 'sine' },
    roster: ['lantern', 'angler', 'gulper', 'isopod', 'jelly'], reward: 300, evolve: 3, unlockText: 'The way to the Ancient Deep is open',
  },
  {
    id: 'ancient', name: 'The Ancient Deep', sub: 'something older than the sea', boss: 'leviathan', bossName: 'The Leviathan', bossTitle: 'First and Last',
    objective: 'Enter the drowned ruins and face the Leviathan.', len: 8400, H: 1300, seed: 67, dark: 0.72, rays: 0,
    pal: { top: '#2a0f22', bot: '#08040c', far: '#3a1430', mid: '#24102a', rock: '#3c2a3a', rockDark: '#160c18', edge: '#ff7a4a', particle: '#ffb08a', fog: '#2a0f20' },
    decor: ['pillar', 'vent', 'rock', 'rune'], music: { id: 's5', root: 45, scale: 'phryg', bpm: 76, prog: [0, 1, 5, 4], arp: [0, null, 1, null, 4, null, 1, 7], pad: 'triangle' },
    roster: ['shade', 'gulper', 'isopod', 'eel', 'urchin'], reward: 450, evolve: 4, unlockText: 'You have reached the bottom of the world',
  },
];
const BOSS_MUSIC = i => ({ id: 'boss' + i, root: [50, 52, 45, 43, 38, 33][i], scale: i >= 3 ? 'phryg' : 'minor', bpm: [132, 138, 128, 124, 118, 140][i], prog: [0, 5, 3, 4], boss: true });

// ---------------- level building ----------------
// Stages are authored as a sequence of designed segments. Each segment shapes the
// tunnel (open water, a squeeze, a vertical drop, a fork, a sealed room, a chase)
// and places its own content. The boss arena always closes the stage.
let LV = null;
const SEG = (type, len, o = {}, add = null) => ({ type, len, o, add });
const PROF = {
  open: (L, o, t, x) => [L.H / 2 + (o.c || 0) * L.H + L.n1(x) * L.H * 0.1 * (o.amp ?? 1), L.H * (o.g || 0.6) + L.n2(x) * 50],
  narrow: (L, o, t, x) => [L.H / 2 + (o.c || 0) * L.H + L.n1(x) * L.H * 0.035, o.g || 290],
  shaft: (L, o, t, x) => [L.H * lerp(o.from, o.to, easeInOut(t)), o.g || 540],
  fork: (L, o, t, x) => [L.H / 2 + (o.c || 0) * L.H, Math.min(L.H - 70, (o.g || 900) * (0.75 + 0.25 * Math.sin(Math.PI * clamp(t * 1.4 - 0.2, 0, 1))))],
  room: (L, o, t, x) => [L.H / 2 + (o.c || 0) * L.H, o.g || 640],
  chase: (L, o, t, x) => [L.H / 2 + (o.c || 0) * L.H + L.n1(x * 1.6) * L.H * 0.07, (o.g || 0.5) * L.H + L.n2(x) * 40],
};
function buildLevel(si) {
  const st = STAGES[si], rng = mulberry(st.seed * 977 + 13);
  const R = (a, b) => a + rng() * (b - a);
  const plan = PLANS[st.id];
  const levelLen = plan.reduce((a, s) => a + s.len, 0) + 1700;
  const L = {
    st, si, len: levelLen, H: st.H, step: 32, ceil: [], floor: [], rocks: [], cracked: [], currents: [], tangles: [], vents: [],
    pearls: [], relics: [], enemies: [], decor: [], hints: [], kelps: [], ruins: [], gates: [], ambushes: [], chases: [], hearts: [], marks: [],
    arena: { x0: levelLen - 1500, x1: levelLen }, rng, R,
  };
  const ph = [R(0, 9), R(0, 9), R(0, 9), R(0, 9)];
  L.n1 = x => Math.sin(x * 0.0013 + ph[0]) * 0.7 + Math.sin(x * 0.0037 + ph[1]) * 0.3;
  L.n2 = x => Math.sin(x * 0.0021 + ph[2]) * 0.6 + Math.sin(x * 0.0053 + ph[3]) * 0.4;
  // segment ranges
  let x = 0; const segs = plan.map(s => { const r = Object.assign({}, s, { x0: x, x1: x + s.len }); x += s.len; return r; });
  const n = Math.ceil(L.len / L.step) + 3, rc = [], rg = [];
  for (let i = 0; i < n; i++) {
    const px = i * L.step;
    let c, g;
    if (px >= L.arena.x0 - 200) { c = L.H / 2; g = 680; }
    else { const s = segs.find(q => px >= q.x0 && px < q.x1) || segs[segs.length - 1]; const t = (px - s.x0) / s.len; [c, g] = PROF[s.type](L, s.o, t, px); }
    rc.push(c); rg.push(Math.max(230, g));
  }
  // smooth the joins between segments
  const sm = (arr, w) => arr.map((v, i) => { let a = 0, k = 0; for (let j = -w; j <= w; j++) { const q = arr[clamp(i + j, 0, arr.length - 1)]; a += q; k++; } return a / k; });
  const sc = sm(rc, 5), sg = sm(rg, 5);
  for (let i = 0; i < n; i++) {
    const px = i * L.step, keep = px >= L.arena.x0 - 120;
    const c = keep ? rc[i] : sc[i], g = keep ? rg[i] : sg[i];
    L.ceil.push(clamp(c - g / 2, 30, L.H - 260)); L.floor.push(clamp(c + g / 2, 260, L.H - 30));
  }
  L.idx = x => clamp(x / L.step, 0, n - 1.001);
  L.ceilAt = x => { const f = L.idx(x), i = f | 0; return lerp(L.ceil[i], L.ceil[i + 1], f - i); };
  L.floorAt = x => { const f = L.idx(x), i = f | 0; return lerp(L.floor[i], L.floor[i + 1], f - i); };
  L.midAt = x => (L.ceilAt(x) + L.floorAt(x)) / 2;
  L.gapAt = x => L.floorAt(x) - L.ceilAt(x);
  // ---- authoring helpers ----
  L.enemy = (type, x, y, o = {}) => { const e = makeEnemy(type, x, y ?? L.midAt(x), o); L.enemies.push(e); return e; };
  L.pearlLine = (x0, y0, x1, y1, n, bend = 0) => { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); L.pearls.push(makePearl(lerp(x0, x1, t), lerp(y0, y1, t) - Math.sin(t * Math.PI) * bend, 1)); } };
  L.trail = (x0, x1, n, off = 0) => { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / Math.max(1, n - 1)); L.pearls.push(makePearl(x, L.midAt(x) + off + Math.sin(i * 0.9) * 24, 1)); } };
  L.bigPearl = (x, y) => L.pearls.push(makePearl(x, y, 5));
  L.hoard = (x, y, n = 6) => { for (let i = 0; i < n; i++) L.pearls.push(makePearl(x + Math.cos(i / n * TAU) * 22, y + Math.sin(i / n * TAU) * 22, i === 0 ? 5 : 2)); };
  L.relic = (i, x, y, kind = 'open') => { if (kind === 'geode') L.cracked.push({ x, y, r: 34, hp: 4, maxHp: 4, content: 'relic', relic: i, t: 0 }); else L.relics.push({ i, x, y, kind, t: R(0, 6), taken: false }); };
  L.rock = (x, y, r) => L.rocks.push({ x, y, r, seed: R(0, 99) });
  L.cage = (x, y, n = 6, rad = 70) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; L.cracked.push({ x: x + Math.cos(a) * rad, y: y + Math.sin(a) * rad, r: 30, hp: 3, maxHp: 3, content: null, t: 0 }); } L.hoard(x, y, 6); };
  L.crackWall = (x, y0, y1) => { for (let y = y0 + 30; y < y1 - 10; y += 52) L.cracked.push({ x, y, r: 30, hp: 3, maxHp: 3, content: null, t: 0 }); };
  L.current = (x, y, w, h, fx, fy, strong = false) => L.currents.push({ x, y, w, h, fx, fy, strong, ph: R(0, 9) });
  L.tangle = (x, y, w, h) => L.tangles.push({ x, y, w, h });
  L.vent = (x, period = 3.2, off = 0, onCeil = false) => L.vents.push({ x, y: L.floorAt(x), period, t: off, h: 0 });
  L.hint = (x, text) => L.hints.push({ x, text, shown: false });
  L.school = (type, x, y, n) => { for (let i = 0; i < n; i++) L.enemy(type, x + R(-60, 60), y + R(-40, 40), { home: { x, y } }); };
  L.heart = (x, y) => L.hearts.push({ x, y, t: R(0, 6), taken: false });
  L.floorE = (type, x, o = {}) => L.enemy(type, x, L.floorAt(x) - EDEF[type].r * (EDEF[type].ride ?? 0.7), o);
  L.ceilE = (type, x, o = {}) => L.enemy(type, x, L.ceilAt(x) + EDEF[type].r * (EDEF[type].ride ?? 0.7), Object.assign({ onCeil: true }, o));
  L.island = (a, b) => { // splits a fork into an upper and a lower route
    for (let x = a; x <= b; x += 64) { const t = (x - a) / (b - a), r = (L.gapAt(x) * 0.2) * Math.min(1, Math.sin(t * Math.PI) * 2.2 + 0.25); L.rock(x, L.midAt(x), Math.max(40, r)); }
  };
  L.upY = x => (L.ceilAt(x) + (L.midAt(x) - L.gapAt(x) * 0.2)) / 2;
  L.loY = x => (L.floorAt(x) + (L.midAt(x) + L.gapAt(x) * 0.2)) / 2;
  L.ambush = (a, b, name, waves, reward = {}) => {
    const gl = { x: a + 50, closed: 0, target: 0, inside: 1 }, gr = { x: b - 50, closed: 0, target: 0, inside: -1 };
    L.gates.push(gl, gr);
    L.ambushes.push({ a, b, name, waves, reward, gl, gr, state: 'idle', wave: -1, spawned: [], t: 0 });
    L.marks.push({ x: (a + b) / 2, kind: 'ambush' });
  };
  L.chase = (a, b, kind, name) => { L.chases.push({ a, b, kind, name, state: 'idle', cx: 0, t: 0, rocks: [] }); L.marks.push({ x: (a + b) / 2, kind: 'chase' }); };
  // decoration along floor and ceiling
  for (let x = 40; x < L.len; x += R(26, 70)) {
    const kind = st.decor[(rng() * st.decor.length) | 0];
    L.decor.push({ kind, x, ceil: false, s: R(0.6, 1.4), seed: R(0, 100) });
    if (rng() < 0.25) L.decor.push({ kind: kind === 'kelp' || kind === 'seagrass' ? 'drip' : kind === 'coral' ? 'fan' : kind, x: x + R(-10, 10), ceil: true, s: R(0.4, 1), seed: R(0, 100) });
  }
  if (st.id === 'kelp') for (let x = 300; x < L.arena.x0 - 200; x += R(90, 170)) L.kelps.push({ x, h: R(0.55, 0.95), seed: R(0, 9), fg: R(0, 1) < 0.22 });
  if (st.id === 'ancient') for (let x = 500; x < L.arena.x0 - 200; x += R(420, 700)) L.ruins.push({ x, y: L.floorAt(x), h: R(140, 260), w: R(40, 64) });
  // segment content
  for (const s of segs) { if (s.type === 'fork') L.island(s.x0 + 180, s.x1 - 180); if (s.add) s.add(L, s.x0, s.x1, R); }
  L.hint(L.arena.x0 - 260, st.bossWarn || 'Something big lives ahead...');
  // keep everything out of the rock
  for (const e of L.enemies) if (!e.anchored && !e.walker) e.y = clamp(e.y, L.ceilAt(e.x) + e.r + 6, L.floorAt(e.x) - e.r - 6);
  for (const p of L.pearls) p.y = clamp(p.y, L.ceilAt(p.x) + 16, L.floorAt(p.x) - 16);
  // ruins must not sit inside forks' islands or rooms
  L.ruins = L.ruins.filter(r => !segs.some(s => (s.type === 'fork' || s.type === 'room' || s.type === 'chase') && r.x > s.x0 - 60 && r.x < s.x1 + 60));
  return L;
}
const fl = (L, x, off = 0) => L.floorAt(x) - off, ce = (L, x, off = 0) => L.ceilAt(x) + off;

// ---------------- the six stages, segment by segment ----------------
const PLANS = {
  shallows: [
    SEG('open', 1000, { g: 0.66 }, (L, a, b) => { L.hint(a + 120, 'WASD / arrows / mouse to swim'); L.hint(a + 520, 'Tap SPACE or click to bite — small fish heal you'); L.trail(a + 250, a + 900, 9); L.school('minnow', a + 700, L.midAt(a + 700) - 40, 6); }),
    SEG('open', 800, { g: 0.6 }, (L, a, b) => { L.hint(a + 60, 'Crabs pinch. Bite them — or swim over'); L.floorE('crab', a + 360); L.floorE('crab', a + 620); L.pearlLine(a + 300, fl(L, a + 300, 90), a + 700, fl(L, a + 700, 90), 6); }),
    SEG('narrow', 600, { g: 320 }, (L, a, b) => { L.hint(a + 40, 'Jellyfish sting. Time your swim'); L.enemy('jelly', a + 300, L.midAt(a + 300), { amp: 90 }); L.trail(a + 80, a + 520, 6); }),
    SEG('room', 1150, {}, (L, a, b) => {
      L.hint(a - 140, 'HOLD bite to charge a lunge — slam enemies into rocks!');
      L.rock(a + 380, fl(L, a + 380, 10), 46); L.rock(b - 380, ce(L, b - 380, 10), 46);
      L.ambush(a, b, 'Crab Ring', [[['crab', 3, 'floor']], [['crab', 2, 'floor'], ['piranha', 3, 'right']]], { pearls: 14, heart: true });
    }),
    SEG('fork', 1400, { g: 880 }, (L, a, b) => {
      L.hint(a + 80, 'Two routes. Higher is calmer — lower pays better');
      L.enemy('jelly', a + 600, L.upY(a + 600)); L.trail(a + 300, b - 300, 0); L.pearlLine(a + 300, L.upY(a + 300), b - 300, L.upY(b - 300), 7);
      L.relic(1, a + 950, L.upY(a + 950), 'geode');
      L.floorE('crab', a + 500); L.floorE('crab', a + 800); L.floorE('crab', a + 1050); L.hoard(a + 820, L.loY(a + 820) + 30, 6); L.relic(0, b - 330, L.loY(b - 330));
    }),
    SEG('shaft', 900, { from: 0.42, to: 0.6, g: 520 }, (L, a, b) => { L.school('minnow', a + 450, L.midAt(a + 450), 5); L.trail(a + 100, b - 100, 8); L.enemy('piranha', a + 700, L.midAt(a + 700)); L.enemy('piranha', a + 760, L.midAt(a + 760) + 40); }),
    SEG('open', 1200, { g: 0.64 }, (L, a, b) => {
      L.hint(a + 60, 'The jelly garden. Something shines inside');
      for (let i = 0; i < 6; i++) L.enemy('jelly', a + 200 + i * 140, L.midAt(a + 200 + i * 140) + (i % 2 ? -110 : 100), { amp: 70 + i * 8 });
      L.relic(2, a + 560, L.midAt(a + 560)); L.trail(a + 150, b - 150, 10); L.floorE('crab', b - 250);
    }),
    SEG('narrow', 500, { g: 360 }),
  ],
  reef: [
    SEG('open', 900, { g: 0.62 }, (L, a, b) => { L.hint(a + 160, 'Puffers swell up when you get close. Strike when they deflate'); L.enemy('puffer', a + 600, L.midAt(a + 600)); L.school('minnow', a + 350, L.midAt(a + 350), 5); L.trail(a + 200, b - 100, 8); }),
    SEG('fork', 1500, { g: 920 }, (L, a, b) => {
      L.enemy('puffer', a + 500, L.upY(a + 500)); L.enemy('puffer', a + 900, L.upY(a + 900)); L.pearlLine(a + 300, L.upY(a + 300), b - 300, L.upY(b - 300), 8);
      L.enemy('eel', a + 560, fl(L, a + 560, 4), { dir: -Math.PI / 2 }); L.enemy('eel', a + 1000, fl(L, a + 1000, 4), { dir: -Math.PI / 2 });
      L.relic(0, a + 780, L.loY(a + 780)); L.cage(b - 380, L.loY(b - 380), 5, 58); L.hint(a + 140, 'Burrows below. Cracked coral hides treasure — an Iron Jaw breaks it');
    }),
    SEG('room', 1150, {}, (L, a, b) => { L.rock(a + 560, L.midAt(a + 560), 50); L.ambush(a, b, 'Puffer Court', [[['puffer', 2, 'mid'], ['piranha', 3, 'right']], [['barracuda', 1, 'right'], ['puffer', 2, 'mid'], ['piranha', 2, 'left']]], { pearls: 18, heart: true }); }),
    SEG('chase', 1900, { g: 0.52 }, (L, a, b) => {
      L.chase(a, b, 'barracuda', 'The Great Barracuda');
      L.enemy('puffer', a + 500, L.midAt(a + 500) - 60); L.enemy('jelly', a + 850, L.midAt(a + 850) + 70); L.enemy('puffer', a + 1250, L.midAt(a + 1250) + 50); L.enemy('jelly', a + 1550, L.midAt(a + 1550) - 60);
      L.rock(a + 1050, L.midAt(a + 1050), 52); L.relic(1, a + 1400, ce(L, a + 1400, 50)); L.trail(a + 200, b - 100, 14);
    }),
    SEG('narrow', 500, { g: 360 }, (L, a, b) => { L.school('minnow', a + 250, L.midAt(a + 250), 5); L.hint(a + 40, 'Breathe.'); }),
    SEG('open', 1200, { g: 0.62 }, (L, a, b) => {
      L.enemy('barracuda', a + 400, L.midAt(a + 400) - 100); L.enemy('eel', a + 550, fl(L, a + 550, 4), { dir: -Math.PI / 2 }); L.enemy('eel', a + 700, ce(L, a + 700, 4), { dir: Math.PI / 2 });
      L.enemy('barracuda', a + 900, L.midAt(a + 900) + 100); L.relic(2, a + 1000, fl(L, a + 1000, 40), 'geode'); L.trail(a + 150, b - 100, 9);
    }),
  ],
  kelp: [
    SEG('open', 1000, { g: 0.6 }, (L, a, b) => { L.hint(a + 160, 'Currents push you around. Ride them'); L.current(a + 300, 0, 600, L.H, 240, 0); L.school('minnow', a + 500, L.midAt(a + 500), 5); L.trail(a + 250, b - 100, 9); }),
    SEG('shaft', 1000, { from: 0.36, to: 0.64, g: 560 }, (L, a, b) => { L.current(a + 200, 0, 600, L.H, 0, 180); L.hint(a + 60, 'Pike lurk in the kelp. Watch for the flash'); L.enemy('barracuda', a + 500, L.midAt(a + 500) - 80, { variant: 'pike' }); L.floorE('urchin', a + 700); L.floorE('urchin', a + 780); L.trail(a + 100, b - 100, 8); }),
    SEG('room', 1150, {}, (L, a, b) => { L.floorE('urchin', a + 450); L.ceilE('urchin', a + 700); L.floorE('urchin', b - 350); L.ambush(a, b, 'Pike Grove', [[['pike', 2, 'right'], ['piranha', 3, 'left']], [['pike', 2, 'left'], ['piranha', 4, 'right'], ['jelly', 1, 'mid']]], { pearls: 20, heart: true }); L.hint(a - 120, 'Slam them into the urchins!'); }),
    SEG('fork', 1500, { g: 960 }, (L, a, b) => {
      L.tangle(a + 300, L.ceilAt(a + 300), 600, L.midAt(a + 300) - L.ceilAt(a + 300)); L.relic(1, a + 650, L.upY(a + 650)); L.pearlLine(a + 300, L.upY(a + 300), b - 300, L.upY(b - 300), 7);
      for (let i = 0; i < 4; i++) L.floorE('urchin', a + 380 + i * 160); L.enemy('barracuda', a + 900, L.loY(a + 900), { variant: 'pike' }); L.hoard(a + 1000, L.loY(a + 1000), 6);
      L.relic(0, b - 300, ce(L, b - 300, 50), 'hidden'); L.hint(a + 120, 'Above, tangleweed. Below, urchins. Something shimmers by the ceiling…');
    }),
    SEG('open', 1700, { g: 0.62, amp: 0.4 }, (L, a, b) => {
      L.hint(a + 40, 'The Gauntlet: up, down, up — then the torrent');
      for (let i = 0; i < 4; i++) L.current(a + 120 + i * 300, 0, 240, L.H, 0, i % 2 ? -340 : 340);
      for (let i = 0; i < 5; i++) { L.floorE('urchin', a + 100 + i * 300); L.ceilE('urchin', a + 250 + i * 300); }
      L.trail(a + 120, a + 1250, 10);
      L.current(a + 1250, 0, 420, L.H, -520, 0, true); L.bigPearl(a + 1460, L.midAt(a + 1460) - 80);
    }),
    SEG('open', 700, { g: 0.58 }, (L, a, b) => { L.relic(2, a + 400, fl(L, a + 400, 40), 'geode'); L.floorE('urchin', a + 320); L.floorE('urchin', a + 480); L.school('minnow', a + 200, L.midAt(a + 200), 4); }),
  ],
  twilight: [
    SEG('open', 1000, { g: 0.6 }, (L, a, b) => { L.hint(a + 160, 'The light is fading. Lanternfish glow — and heal'); L.school('lantern', a + 500, L.midAt(a + 500), 6); L.trail(a + 200, b - 100, 9); }),
    SEG('narrow', 700, { g: 340 }, (L, a, b) => { L.hint(a + 40, 'Squid spit ink. Bite the blobs — or dodge'); L.enemy('squidling', a + 300, L.midAt(a + 300)); L.enemy('squidling', a + 550, L.midAt(a + 550)); L.trail(a + 100, b - 100, 6); }),
    SEG('fork', 1500, { g: 940 }, (L, a, b) => {
      L.hint(a + 100, 'A light in the dark is not always food');
      L.enemy('angler', a + 600, L.upY(a + 600)); L.enemy('angler', a + 1000, L.upY(a + 1000)); L.relic(2, a + 800, L.upY(a + 800)); L.pearlLine(a + 300, L.upY(a + 300), b - 300, L.upY(b - 300), 7);
      L.enemy('jelly', a + 600, L.loY(a + 600), { variant: 'deep' }); L.enemy('jelly', a + 900, L.loY(a + 900), { variant: 'deep' }); L.relic(1, a + 1100, L.loY(a + 1100)); L.relic(0, a + 500, ce(L, a + 500, 50), 'hidden');
    }),
    SEG('room', 1150, {}, (L, a, b) => { L.rock(a + 560, fl(L, a + 560, 0), 60); L.ambush(a, b, 'Ink Trap', [[['squidling', 2, 'mid'], ['piranha', 4, 'right']], [['barracuda', 2, 'left'], ['squidling', 2, 'mid'], ['jelly', 1, 'mid']]], { pearls: 24, heart: true }); }),
    SEG('shaft', 1100, { from: 0.36, to: 0.64, g: 560 }, (L, a, b) => { L.enemy('angler', a + 350, L.midAt(a + 350) - 120); L.enemy('angler', a + 750, L.midAt(a + 750) + 120); L.school('lantern', a + 550, L.midAt(a + 550), 5); L.trail(a + 100, b - 100, 9); }),
    SEG('open', 1300, { g: 0.6 }, (L, a, b) => { L.enemy('barracuda', a + 300, L.midAt(a + 300) - 100); L.enemy('jelly', a + 600, L.midAt(a + 600), { variant: 'deep' }); L.enemy('squidling', a + 800, L.midAt(a + 800) + 90); L.enemy('barracuda', a + 1050, L.midAt(a + 1050) + 100); L.cage(a + 650, L.midAt(a + 650) - 140, 5, 56); L.trail(a + 150, b - 100, 10); }),
  ],
  midnight: [
    SEG('open', 900, { g: 0.6 }, (L, a, b) => { L.hint(a + 140, 'Total darkness. Lanterns, lures and eyes are all you will see'); L.school('lantern', a + 450, L.midAt(a + 450), 6); L.trail(a + 200, b - 100, 8); }),
    SEG('narrow', 800, { g: 360 }, (L, a, b) => { L.hint(a + 40, 'Isopods are armoured. An Iron Jaw cracks them — they carry pearls'); L.floorE('isopod', a + 300); L.ceilE('isopod', a + 450); L.floorE('isopod', a + 600); L.enemy('gulper', b - 100, L.midAt(b - 100)); }),
    SEG('room', 1150, {}, (L, a, b) => { L.ambush(a, b, 'Isopod Nest', [[['isopod', 2, 'floor'], ['piranha', 4, 'right']], [['gulper', 1, 'right'], ['piranha', 4, 'left'], ['isopod', 1, 'ceil']]], { pearls: 28, heart: true }); }),
    SEG('chase', 2100, { g: 0.5 }, (L, a, b) => {
      L.chase(a, b, 'gulper', 'The Gulper King');
      L.enemy('angler', a + 600, L.midAt(a + 600) + 100); L.enemy('jelly', a + 1000, L.midAt(a + 1000) - 80, { variant: 'deep' }); L.enemy('angler', a + 1450, L.midAt(a + 1450) - 100);
      L.rock(a + 800, L.midAt(a + 800), 50); L.rock(a + 1700, L.midAt(a + 1700), 50); L.relic(0, a + 1200, ce(L, a + 1200, 50), 'hidden'); L.trail(a + 200, b - 100, 14);
    }),
    SEG('fork', 1400, { g: 920 }, (L, a, b) => {
      L.enemy('angler', a + 550, L.upY(a + 550)); L.enemy('angler', a + 900, L.upY(a + 900)); L.relic(2, a + 720, L.upY(a + 720)); L.pearlLine(a + 300, L.upY(a + 300), b - 300, L.upY(b - 300), 7);
      L.floorE('isopod', a + 500); L.floorE('isopod', a + 700); L.relic(1, a + 950, L.loY(a + 950), 'geode'); L.school('lantern', a + 300, L.loY(a + 300), 4);
    }),
    SEG('open', 700, { g: 0.56 }, (L, a, b) => { L.enemy('gulper', a + 400, L.midAt(a + 400)); L.trail(a + 100, b - 100, 6); }),
  ],
  ancient: [
    SEG('open', 1000, { g: 0.58 }, (L, a, b) => { L.hint(a + 140, 'Vents erupt on a rhythm — watch the bubbles'); L.vent(a + 500, 3, 0); L.vent(a + 700, 3, 1.5); L.trail(a + 200, b - 100, 8); L.enemy('shade', a + 850, L.midAt(a + 850)); }),
    SEG('room', 1150, {}, (L, a, b) => { L.vent(a + 400, 3.4, 0); L.vent(b - 400, 3.4, 1.7); L.ambush(a, b, 'Shade Hall', [[['shade', 2, 'mid'], ['isopod', 2, 'floor']], [['shade', 3, 'mid'], ['piranha', 4, 'right']]], { pearls: 32, heart: true }); L.hint(a - 120, 'Knock them into the vents!'); }),
    SEG('fork', 1500, { g: 960 }, (L, a, b) => {
      L.relic(1, a + 800, L.upY(a + 800), 'hidden'); L.enemy('shade', a + 600, L.upY(a + 600)); L.pearlLine(a + 300, L.upY(a + 300), b - 300, L.upY(b - 300), 7);
      for (let i = 0; i < 4; i++) L.vent(a + 420 + i * 170, 2.6, i * 0.65); L.relic(0, a + 1000, L.loY(a + 1000)); L.hoard(a + 700, L.loY(a + 700) - 20, 6);
    }),
    SEG('chase', 2100, { g: 0.52 }, (L, a, b) => {
      L.chase(a, b, 'collapse', 'The ruins are collapsing!');
      L.vent(a + 700, 2.4, 0); L.vent(a + 1300, 2.4, 1.2); L.enemy('shade', a + 1000, L.midAt(a + 1000)); L.trail(a + 200, b - 100, 14);
    }),
    SEG('shaft', 1000, { from: 0.34, to: 0.66, g: 560 }, (L, a, b) => { L.enemy('eel', a + 300, fl(L, a + 300, 4), { dir: -Math.PI / 2 }); L.enemy('eel', a + 600, ce(L, a + 600, 4), { dir: Math.PI / 2 }); L.enemy('gulper', a + 800, L.midAt(a + 800)); L.trail(a + 100, b - 100, 8); }),
    SEG('open', 1000, { g: 0.58 }, (L, a, b) => { L.relic(2, a + 500, L.midAt(a + 500), 'geode'); L.floorE('isopod', a + 400); L.floorE('isopod', a + 620); L.enemy('shade', a + 750, L.midAt(a + 750)); L.floorE('urchin', a + 300); }),
  ],
};

// ---------------- terrain physics ----------------
function collideTerrain(o, r, bounce = 0.1) {
  if (!LV) return false;
  let hitAny = false;
  const f = LV.floorAt(o.x);
  if (o.y + r > f) {
    const s = (LV.floorAt(o.x + 8) - LV.floorAt(o.x - 8)) / 16, l = Math.sqrt(1 + s * s), nx = s / l, ny = -1 / l;
    const depth = o.y + r - f; o.x += nx * depth * 0.0; o.y -= depth;
    const vn = o.vx * nx + o.vy * ny; if (vn < 0) { o.vx -= nx * vn * (1 + bounce); o.vy -= ny * vn * (1 + bounce); }
    hitAny = true;
  }
  const c = LV.ceilAt(o.x);
  if (o.y - r < c) {
    const s = (LV.ceilAt(o.x + 8) - LV.ceilAt(o.x - 8)) / 16, l = Math.sqrt(1 + s * s), nx = -s / l, ny = 1 / l;
    o.y += c - (o.y - r);
    const vn = o.vx * nx + o.vy * ny; if (vn < 0) { o.vx -= nx * vn * (1 + bounce); o.vy -= ny * vn * (1 + bounce); }
    hitAny = true;
  }
  for (const k of LV.rocks) hitAny = collideCircle(o, r, k.x, k.y, k.r, bounce) || hitAny;
  for (const k of LV.cracked) if (k.hp > 0) hitAny = collideCircle(o, r, k.x, k.y, k.r, bounce) || hitAny;
  for (const g of LV.gates) if (g.closed > 0.4) { // sealed ambush gates
    const d = o.x - g.x, m = r + 22;
    if (Math.abs(d) < m) { const side = g.inside; o.x = g.x + side * m; if (o.vx * side < 0) o.vx = -o.vx * bounce; hitAny = true; }
  }
  for (const k of LV.ruins) { // pillars as tall capsules
    const top = k.y - k.h; const cx = clamp(o.x, k.x - k.w / 2, k.x + k.w / 2), cy = clamp(o.y, top, k.y);
    const dx = o.x - cx, dy = o.y - cy, d = hyp(dx, dy);
    if (d < r && d > 0.001) { const nx = dx / d, ny = dy / d; o.x += nx * (r - d); o.y += ny * (r - d); const vn = o.vx * nx + o.vy * ny; if (vn < 0) { o.vx -= nx * vn * (1 + bounce); o.vy -= ny * vn * (1 + bounce); } hitAny = true; }
  }
  return hitAny;
}
function collideCircle(o, r, x, y, R, bounce) {
  const dx = o.x - x, dy = o.y - y, d = hyp(dx, dy), m = r + R;
  if (d >= m || d < 0.001) return false;
  const nx = dx / d, ny = dy / d; o.x = x + nx * m; o.y = y + ny * m;
  const vn = o.vx * nx + o.vy * ny; if (vn < 0) { o.vx -= nx * vn * (1 + bounce); o.vy -= ny * vn * (1 + bounce); }
  return true;
}
function currentAt(x, y) {
  let fx = 0, fy = 0, strong = false;
  for (const c of LV.currents) if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) { const e = Math.min(1, (x - c.x) / 80, (c.x + c.w - x) / 80); fx += c.fx * e; fy += c.fy * e; if (c.strong) strong = true; }
  return { fx, fy, strong };
}
const inTangle = (x, y) => LV.tangles.some(t => x > t.x && x < t.x + t.w && y > t.y && y < t.y + t.h);

// ---------------- environment rendering ----------------
const BGCACHE = {};
function bgLayer(L, depth) {
  const key = L.st.id + depth; if (BGCACHE[key]) return BGCACHE[key];
  const rng = mulberry(L.st.seed * 31 + depth * 7), shapes = [];
  const span = L.len * depth + 4000;
  for (let x = -400; x < span; x += 120 + rng() * 260) shapes.push({ x, w: 120 + rng() * 320, h: 120 + rng() * (depth < 0.4 ? 520 : 340), k: rng(), top: rng() < 0.45 });
  return BGCACHE[key] = shapes;
}
function drawShape(kind, x, base, w, h, top, k) {
  const d = top ? 1 : -1;
  ctx.beginPath();
  if (kind === 'coral') { ctx.moveTo(x - w / 2, base); for (let i = 0; i <= 6; i++) { const t = i / 6; ctx.lineTo(x - w / 2 + w * t, base + d * h * (0.35 + 0.65 * Math.abs(Math.sin(t * 7 + k * 9)))); } ctx.lineTo(x + w / 2, base); }
  else if (kind === 'kelp') { ctx.moveTo(x - w * 0.08, base); ctx.quadraticCurveTo(x + w * 0.3 * Math.sin(k * 9), base + d * h * 0.5, x, base + d * h * 1.6); ctx.quadraticCurveTo(x + w * 0.3 * Math.sin(k * 9) + w * 0.1, base + d * h * 0.5, x + w * 0.08, base); }
  else if (kind === 'pillar') { ctx.rect(x - w * 0.15, top ? base : base - h * 1.3, w * 0.3, h * 1.3); ctx.rect(x - w * 0.22, top ? base + h * 1.25 : base - h * 1.35, w * 0.44, h * 0.1); }
  else { ctx.moveTo(x - w / 2, base); ctx.quadraticCurveTo(x - w * 0.2, base + d * h * 1.1, x + w * 0.05, base + d * h * (0.7 + k * 0.4)); ctx.quadraticCurveTo(x + w * 0.3, base + d * h * 0.9, x + w / 2, base); }
  ctx.closePath(); ctx.fill();
}
function drawBackground(L, camX, camY, t) {
  const st = L.st, P = st.pal;
  // water column: brighter near the surface, darker with depth
  const g = ctx.createLinearGradient(0, -camY, 0, L.H - camY);
  g.addColorStop(0, P.top); g.addColorStop(1, P.bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
  // light rays
  if (st.rays > 0) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 420 - camX * 0.15) % (V.w + 600) + V.w + 600) % (V.w + 600) - 300 + Math.sin(t * 0.3 + i) * 40;
      const gr = ctx.createLinearGradient(0, 0, 0, V.h); gr.addColorStop(0, `rgba(255,255,230,${0.11 * st.rays})`); gr.addColorStop(1, 'rgba(255,255,230,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx, -10); ctx.lineTo(bx + 120, -10); ctx.lineTo(bx + 360, V.h); ctx.lineTo(bx + 160, V.h); ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  const kinds = { shallows: 'rock', reef: 'coral', kelp: 'kelp', twilight: 'rock', midnight: 'rock', ancient: 'pillar' };
  [[0.2, P.far, 0.55], [0.45, P.mid, 0.8]].forEach(([d, col, a]) => {
    ctx.fillStyle = col; ctx.globalAlpha = a;
    for (const s of bgLayer(L, d)) {
      const x = s.x - camX * d; if (x < -s.w || x > V.w + s.w) continue;
      const base = s.top ? (0 - camY) * d * 0.6 - 40 : V.h + (L.H - camY - V.h) * d * 0.4 + 40;
      drawShape(s.k < 0.5 ? kinds[st.id] : 'rock', x, base, s.w, s.h * (d < 0.3 ? 0.9 : 0.6), s.top, s.k);
    }
    ctx.globalAlpha = 1;
  });
  // drifting motes (parallax)
  ctx.fillStyle = rgba(P.particle, st.dark > 0.5 ? 0.35 : 0.5);
  for (let i = 0; i < 70; i++) {
    const z = 0.3 + (i % 5) * 0.15, x = ((i * 397 - camX * z + t * 6 * (i % 3 - 1)) % V.w + V.w) % V.w;
    const y = ((i * 211 - camY * z - t * (st.id === 'shallows' || st.id === 'reef' ? 14 : -5) * z) % V.h + V.h) % V.h;
    ctx.fillRect(x, y, 1.2 + (i % 3) * 0.6, 1.2 + (i % 3) * 0.6);
  }
}
function drawDecor(d, x, y, t, P) {
  const s = d.s, dir = d.ceil ? 1 : -1, sw = Math.sin(t * 1.3 + d.seed) * 0.15;
  switch (d.kind) {
    case 'seagrass': ctx.strokeStyle = '#5aa86a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * 5 - 8, y); ctx.quadraticCurveTo(x + i * 5 - 8 + sw * 40, y + dir * 25 * s, x + i * 5 - 8 + sw * 70 + (i - 2) * 6, y + dir * (40 + i * 9) * s); ctx.stroke(); } break;
    case 'shell': ctx.fillStyle = '#f6e2c4'; ctx.beginPath(); ctx.arc(x, y, 7 * s, Math.PI, TAU); ctx.fill(); ctx.strokeStyle = '#c9a27a'; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(Math.PI + i * 0.78) * 7 * s, y + Math.sin(Math.PI + i * 0.78) * 7 * s); ctx.stroke(); } break;
    case 'starfish': ctx.fillStyle = '#ff8a5c'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = (i % 2 ? 4 : 10) * s; ctx.lineTo(x + Math.cos(a) * rr, y - 5 + Math.sin(a) * rr); } ctx.fill(); break;
    case 'rock': ctx.fillStyle = P.rockDark; ctx.beginPath(); ctx.ellipse(x, y, 22 * s, 12 * s, 0, 0, TAU); ctx.fill(); break;
    case 'coral': { const cols = ['#ff7aa8', '#ffb86a', '#c98aff', '#ff6a6a', '#7ae0c0']; ctx.strokeStyle = cols[(d.seed | 0) % cols.length]; ctx.lineCap = 'round'; const br = (bx, by, a, len, w, n) => { if (n <= 0) return; const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke(); br(ex, ey, a - 0.45 + sw * 0.3, len * 0.72, w * 0.7, n - 1); br(ex, ey, a + 0.4 + sw * 0.3, len * 0.7, w * 0.7, n - 1); }; br(x, y, dir < 0 ? -Math.PI / 2 : Math.PI / 2, 22 * s, 6 * s, 3); break; }
    case 'fan': ctx.fillStyle = rgba('#c060c8', 0.75); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 30 * s, dir < 0 ? Math.PI * 1.1 : 0.1, dir < 0 ? Math.PI * 1.9 : Math.PI * 0.9); ctx.fill(); break;
    case 'anemone': ctx.strokeStyle = '#ff9ac0'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.25 + sw; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 20 * s, y + Math.sin(a) * 20 * s * -dir * -1); ctx.stroke(); } ctx.fillStyle = '#d0507a'; ctx.beginPath(); ctx.arc(x, y, 6 * s, 0, TAU); ctx.fill(); break;
    case 'kelp': ctx.strokeStyle = '#6a8f3a'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sw * 50, y - 40 * s, x + sw * 80, y - 70 * s); ctx.stroke(); break;
    case 'drip': ctx.strokeStyle = rgba('#3a6a3a', 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sw * 30, y + 30 * s, x + sw * 40, y + 55 * s); ctx.stroke(); break;
    case 'urchinBed': ctx.fillStyle = '#3a2a40'; ctx.beginPath(); ctx.arc(x, y, 6 * s, 0, TAU); ctx.fill(); break;
    case 'spire': ctx.fillStyle = P.rockDark; ctx.beginPath(); ctx.moveTo(x - 10 * s, y); ctx.lineTo(x, y + dir * 70 * s); ctx.lineTo(x + 10 * s, y); ctx.fill(); break;
    case 'tube': ctx.fillStyle = '#d8d0c0'; for (let i = 0; i < 3; i++) { ctx.fillRect(x + i * 7 - 10, y + (dir < 0 ? -(18 + i * 9) * s : 0), 5, (18 + i * 9) * s); } ctx.fillStyle = '#ff5a6a'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + i * 7 - 7.5, y + dir * (18 + i * 9) * s, 4, 0, TAU); ctx.fill(); } break;
    case 'crystal': ctx.fillStyle = rgba('#6fb8ff', 0.8); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.4; ctx.beginPath(); ctx.moveTo(x - 4 + i * 4, y); ctx.lineTo(x + Math.cos(a) * 30 * s, y + Math.sin(a) * 30 * s * -dir * -1); ctx.lineTo(x + 4 + i * 4, y); ctx.fill(); } break;
    case 'pillar': ctx.fillStyle = '#4a3446'; ctx.fillRect(x - 6 * s, y + (dir < 0 ? -40 * s : 0), 12 * s, 40 * s); break;
    case 'vent': ctx.fillStyle = '#2a1820'; ctx.beginPath(); ctx.moveTo(x - 14 * s, y); ctx.lineTo(x - 5 * s, y + dir * 22 * s); ctx.lineTo(x + 5 * s, y + dir * 22 * s); ctx.lineTo(x + 14 * s, y); ctx.fill(); break;
    case 'rune': ctx.strokeStyle = rgba('#ff7a4a', 0.5 + 0.3 * Math.sin(t * 2 + d.seed)); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + dir * 14, 7 * s, 0, TAU); ctx.moveTo(x, y + dir * 4); ctx.lineTo(x, y + dir * 24); ctx.stroke(); break;
  }
}
function drawKelpStalk(k, L, camX, t, front) {
  const x = k.x, base = L.floorAt(x), top = lerp(base, L.ceilAt(x), k.h);
  ctx.strokeStyle = front ? rgba('#2f5a22', 0.85) : '#5d8a32'; ctx.lineWidth = front ? 9 : 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, base);
  const segs = 8; let px = x, py = base;
  for (let i = 1; i <= segs; i++) { const yy = lerp(base, top, i / segs), xx = x + Math.sin(t * 0.9 + k.seed + i * 0.5) * 14 * (i / segs); ctx.lineTo(xx, yy); px = xx; py = yy; }
  ctx.stroke();
  ctx.fillStyle = front ? rgba('#3f7a2a', 0.85) : '#86b048';
  for (let i = 1; i <= segs; i++) { const yy = lerp(base, top, i / segs), xx = x + Math.sin(t * 0.9 + k.seed + i * 0.5) * 14 * (i / segs); const sd = i % 2 ? 1 : -1; ctx.beginPath(); ctx.ellipse(xx + sd * 14, yy, 16, 6, sd * 0.5 + Math.sin(t + i) * 0.2, 0, TAU); ctx.fill(); }
}
function drawTerrain(L, camX, camY, t) {
  const P = L.st.pal, x0 = Math.max(0, camX - 80), x1 = Math.min(L.len + 400, camX + V.w + 80), step = 16;
  const rockG = (y0, y1) => grad(0, y0, 0, y1, [[0, P.rock], [1, P.rockDark]]);
  // ceiling
  ctx.beginPath(); ctx.moveTo(x0, camY - 50);
  for (let x = x0; x <= x1 + step; x += step) ctx.lineTo(x, L.ceilAt(x) + Math.sin(x * 0.05) * 3);
  ctx.lineTo(x1 + step, camY - 50); ctx.closePath();
  ctx.fillStyle = rockG(camY + 300, camY - 50); ctx.fill();
  ctx.strokeStyle = P.edge; ctx.globalAlpha = 0.45; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = x0; x <= x1 + step; x += step) { const y = L.ceilAt(x) + Math.sin(x * 0.05) * 3; x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.globalAlpha = 1;
  // floor
  ctx.beginPath(); ctx.moveTo(x0, camY + V.h + 50);
  for (let x = x0; x <= x1 + step; x += step) ctx.lineTo(x, L.floorAt(x) + Math.sin(x * 0.04 + 2) * 3);
  ctx.lineTo(x1 + step, camY + V.h + 50); ctx.closePath();
  ctx.fillStyle = rockG(camY + V.h - 300, camY + V.h + 50); ctx.fill();
  ctx.strokeStyle = P.edge; ctx.globalAlpha = 0.6; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = x0; x <= x1 + step; x += step) { const y = L.floorAt(x) + Math.sin(x * 0.04 + 2) * 3; x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.globalAlpha = 1;
  // pebbles/texture in the rock
  ctx.fillStyle = rgba('#000000', 0.12);
  for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60) { const y = L.floorAt(x) + 30 + ((x * 7) % 50); ctx.beginPath(); ctx.ellipse(x, y, 14, 6, 0, 0, TAU); ctx.fill(); const y2 = L.ceilAt(x) - 30 - ((x * 11) % 50); ctx.beginPath(); ctx.ellipse(x + 20, y2, 12, 5, 0, 0, TAU); ctx.fill(); }
  // decor
  for (const d of L.decor) { if (d.x < x0 - 60 || d.x > x1 + 60) continue; drawDecor(d, d.x, d.ceil ? L.ceilAt(d.x) : L.floorAt(d.x), t, P); }
  // ruins
  for (const k of L.ruins) { if (k.x < x0 - 100 || k.x > x1 + 100) continue; ctx.fillStyle = grad(k.x - k.w / 2, 0, k.x + k.w / 2, 0, [[0, '#2a1c28'], [0.5, '#5a4050'], [1, '#2a1c28']]); ctx.fillRect(k.x - k.w / 2, k.y - k.h, k.w, k.h + 20); ctx.fillStyle = '#6a4c5c'; ctx.fillRect(k.x - k.w * 0.7, k.y - k.h - 14, k.w * 1.4, 16); ctx.strokeStyle = rgba('#ff7a4a', 0.4 + 0.2 * Math.sin(t * 2 + k.x)); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(k.x, k.y - k.h * 0.6, k.w * 0.22, 0, TAU); ctx.stroke();
    // ODYSSEY: a flicker in the mural — for a moment the rune is a diver's helmet with a fish inside
    if (Math.sin(t * 0.9 + k.x * 0.01) > 0.985) { const hx = k.x, hy = k.y - k.h * 0.6; ctx.strokeStyle = 'rgba(255,230,200,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, k.w * 0.3, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,230,200,0.7)'; ctx.beginPath(); ctx.ellipse(hx, hy, k.w * 0.14, k.w * 0.07, 0, 0, TAU); ctx.fill(); ctx.fillRect(hx - k.w * 0.32, hy + k.w * 0.24, k.w * 0.64, 3); } }
  // boulders
  for (const k of L.rocks) { if (k.x + k.r < x0 || k.x - k.r > x1) continue; ctx.fillStyle = radial(k.x - k.r * 0.3, k.y - k.r * 0.4, k.r * 0.1, k.r * 1.1, [[0, P.rock], [1, P.rockDark]]); ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU, rr = k.r * (0.92 + 0.08 * Math.sin(a * 3 + k.seed)); ctx.lineTo(k.x + Math.cos(a) * rr, k.y + Math.sin(a) * rr); } ctx.fill(); }
  // cracked rocks (breakable with Iron Jaw)
  for (const k of L.cracked) {
    if (k.hp <= 0 || k.x + k.r < x0 || k.x - k.r > x1) continue;
    const sh = k.t > 0 ? Math.sin(k.t * 60) * 3 * k.t : 0;
    ctx.fillStyle = radial(k.x - k.r * 0.3 + sh, k.y - k.r * 0.4, k.r * 0.1, k.r * 1.1, [[0, '#cfc4b2'], [1, '#6e6456']]);
    ctx.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU, rr = k.r * (0.9 + 0.1 * ((i * 7) % 3) / 2); ctx.lineTo(k.x + sh + Math.cos(a) * rr, k.y + Math.sin(a) * rr); } ctx.fill();
    ctx.strokeStyle = '#2a241c'; ctx.lineWidth = 2.5; ctx.beginPath(); const dmg = 1 - k.hp / k.maxHp;
    ctx.moveTo(k.x + sh - k.r * 0.5, k.y - k.r * 0.2); ctx.lineTo(k.x + sh - k.r * 0.1, k.y + k.r * 0.05); ctx.lineTo(k.x + sh + k.r * 0.2, k.y - k.r * 0.3); ctx.lineTo(k.x + sh + k.r * 0.55, k.y + k.r * 0.1);
    if (dmg > 0.3) { ctx.moveTo(k.x + sh - k.r * 0.1, k.y + k.r * 0.05); ctx.lineTo(k.x + sh, k.y + k.r * 0.6); }
    if (dmg > 0.6) { ctx.moveTo(k.x + sh + k.r * 0.2, k.y - k.r * 0.3); ctx.lineTo(k.x + sh + k.r * 0.1, k.y - k.r * 0.8); }
    ctx.stroke();
    if (k.content === 'relic') glow(k.x, k.y, k.r * 1.4, '#ffcf6a', 0.25 + 0.15 * Math.sin(t * 3));
  }
  // vents
  for (const v of L.vents) {
    if (v.x < x0 - 100 || v.x > x1 + 100) continue;
    ctx.fillStyle = '#1a0c10'; ctx.beginPath(); ctx.moveTo(v.x - 30, v.y + 4); ctx.lineTo(v.x - 12, v.y - 22); ctx.lineTo(v.x + 12, v.y - 22); ctx.lineTo(v.x + 30, v.y + 4); ctx.fill();
    glow(v.x, v.y - 20, 40, '#ff6a2a', 0.5 + 0.3 * Math.sin(t * 4 + v.x));
  }
}
function drawCurrents(L, camX, t) {
  for (const c of L.currents) {
    if (c.x + c.w < camX - 50 || c.x > camX + V.w + 50) continue;
    const mag = hyp(c.fx, c.fy), dx = c.fx / mag, dy = c.fy / mag;
    ctx.strokeStyle = c.strong ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.16)'; ctx.lineWidth = c.strong ? 3 : 2; ctx.lineCap = 'round';
    for (let i = 0; i < (c.strong ? 46 : 26); i++) {
      const u = ((i * 0.618 + t * mag / 900) % 1), v = (i * 0.37) % 1;
      const x = c.x + (dx !== 0 ? (dx > 0 ? u : 1 - u) * c.w : v * c.w), yy = c.y + (dy !== 0 ? (dy > 0 ? u : 1 - u) * c.h : v * c.h);
      if (yy < L.ceilAt(x) || yy > L.floorAt(x)) continue;
      const len = c.strong ? 46 : 26; ctx.globalAlpha = Math.sin(u * Math.PI);
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - dx * len, yy - dy * len); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  for (const tg of L.tangles) {
    if (tg.x + tg.w < camX - 50 || tg.x > camX + V.w + 50) continue;
    ctx.strokeStyle = 'rgba(80,120,40,0.55)'; ctx.lineWidth = 3;
    for (let x = tg.x; x < tg.x + tg.w; x += 22) { const b = L.floorAt(x), tp = L.ceilAt(x); ctx.beginPath(); ctx.moveTo(x, b); for (let y = b; y > tp; y -= 30) ctx.lineTo(x + Math.sin(t * 1.4 + y * 0.03 + x) * 10, y); ctx.stroke(); }
  }
}
// screen-space darkness with light holes
function drawDarkness(L, lights, camX, camY, dark) {
  if (dark < 0.02) return;
  const w = darkCv.width, h = darkCv.height, k = w / V.w;
  dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, w, h);
  dctx.fillStyle = `rgba(2,3,10,${dark})`; dctx.fillRect(0, 0, w, h);
  dctx.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const x = (l.x - camX) * k, y = (l.y - camY) * k, r = l.r * k; if (x < -r || x > w + r || y < -r || y > h + r) continue;
    const g = dctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${l.a ?? 1})`); g.addColorStop(0.6, `rgba(0,0,0,${(l.a ?? 1) * 0.7})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g; dctx.beginPath(); dctx.arc(x, y, r, 0, TAU); dctx.fill();
  }
  dctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(darkCv, 0, 0, V.w, V.h);
}

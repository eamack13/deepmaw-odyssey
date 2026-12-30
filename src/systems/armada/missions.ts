// Eight missions and the open water after them (docs/worlds/armada.md, section 8). Each is a list of steps; nothing here draws.
import type { Battle, MissionDef, Prop, Ship } from './sim';
import { mulberry32, pickR } from '../../engine/rng';

const P = (kind: string, x: number, z: number, h = 0, r?: number): Prop => ({ kind, x, z, h, t: 0, r });
const foe = (b: Battle, type: Ship['type'], brg: number, d: number, o: Partial<Ship> = {}) => { const a = b.me.h - (brg * Math.PI) / 180, x = b.me.x + Math.sin(a) * d, z = b.me.z + Math.cos(a) * d; return b.add(type, 1, x, z, a + Math.PI, o); };
const left = (b: Battle) => b.foes().length;
const GOLD = ['sail', 'bellbuoy', 'whale', 'gulls', 'piano', 'boat', 'door', 'chairs'];

export const MISSIONS: MissionDef[] = [
  { id: 'first_watch', n: 1, name: 'First Watch', kind: 'A morning in fog', blurb: 'Take her out. Bring her back. In between, there may be a cutter.', mark: 'No fires', fog: 0.55, swell: 0.6, news: ['bellbuoy', 'whale', 'boat'],
    land: [P('rock', -520, 700), P('light', 820, 260), P('wreck', -760, -420, 0.8)],
    setup(b) { b.floor = 0.25; b.me.x = 0; b.me.z = -620; b.me.v = 0; for (let i = 0; i < 9; i++) if (i !== 5) b.props.push(P('mine', -230 + i * 58, -260 + Math.sin(i * 2) * 14)); b.go('ahead', 'W for half ahead'); },
    tick(b) {
      if (b.step === 'ahead' && b.me.v > 7) { b.say('Mines ahead, a line of them. There’s a gap to starboard.'); b.go('gap', 'Steer through the gap with A and D'); }
      if (b.step === 'gap' && (b.me.z > -235 || b.stepT > 75)) { const me = b.me, a = me.h + Math.PI / 2; b.add('hulk', 1, me.x + Math.sin(a) * 330 + Math.sin(me.h) * 150, me.z + Math.cos(a) * 330 + Math.cos(me.h) * 150, me.h + 0.4, { order: 0, mode: 'script', nerve: 1, seen: true }); b.say('Practice hulk to port, Captain says to spoil it.'); b.go('hulk', 'Point at the hulk. Click when the mark is full'); }
      if (b.step === 'hulk' && !b.ships.some((s) => s.type === 'hulk' && s.alive)) b.go('wait', '');
      if (b.step === 'wait' && b.stepT > 14) { foe(b, 'cutter', 80, 640, { nerve: 1 }); b.go('cutter', 'Sink the cutter'); }
      if (b.step === 'cutter' && !left(b)) { b.go('after', ''); b.ev.push({ k: 'bell' }); }
      if (b.step === 'after' && b.stepT > 4) b.win();
    }, marked: (b) => !b.stat.fire },

  { id: 'milk_run', n: 2, name: 'The Milk Run', kind: 'An escort', blurb: 'Three supply boats. They sing. Keep two of them singing.', mark: 'All three arrive', fog: 0.25, news: ['gulls', 'sail', 'whale'],
    land: [P('rock', 640, 420, 1), P('harbour', 0, 1010), P('rig', -700, 100)],
    setup(b) { b.stat.convoy = 1; b.me.x = 60; b.me.z = -900; b.me.order = 1; b.me.v = 9; for (let i = 0; i < 3; i++) b.add('supply', 0, -50 - (i % 2) * 40, -860 - i * 62, 0, { goal: { x: -20 + i * 22, z: 940 - i * 45 }, name: ['the Patience', 'the Second Helping', 'the Eventually'][i] }); b.go('sail', 'Bring the supply boats to harbour'); b.say('Boats are under way. They’ve started already. The singing, I mean.'); },
    tick(b) {
      const S = b.ships.filter((s) => s.type === 'supply'), up = S.filter((s) => s.alive), lead = Math.max(...up.map((s) => s.z), -999);
      if (b.step === 'sail' && b.t > 32) { foe(b, 'cutter', 50, 900); b.go('one'); }
      if (b.step === 'one' && b.stepT > 34) { foe(b, 'lancer', -60, 950); b.go('two'); }
      if (b.step === 'two' && b.stepT > 45) { foe(b, 'cutter', 90, 950); b.go('three'); }
      if (b.step === 'three' && b.stepT > 30) { foe(b, 'lancer', 30, 950); b.go('four'); }
      if (up.length < 2) { b.over = 'lost'; b.ev.push({ k: 'lost' }); return; } if (lead > 850 && up.every((s) => s.z > 800)) { b.stat.arrived = up.length; b.win(); }
    }, marked: (b) => b.stat.arrived === 3 },

  { id: 'lanterns', n: 3, name: 'Lanterns', kind: 'Night. Hold your fire', blurb: 'A line of ships with nobody in them will pass at two bells. Take the empty place.', mark: 'Never leave the line', night: true, fog: 0.35, swell: 0.45, news: ['chairs', 'bellbuoy', 'door'],
    land: [P('light', 900, 500), P('arch', -500, 820, 0.5), P('rock', 300, -850)],
    setup(b) { b.me.x = 330; b.me.z = -700; b.me.order = 1; b.stat.in = 0; b.stat.a = -1.9; for (let i = 0; i < 6; i++) if (i !== 3) b.add('ghost', 2, 0, 0, 0, { goal: null, blind: i, order: 1 }); this.tick(b, 0); b.go('join', 'Take the empty place in the line'); },
    tick(b, dt) {
      // the line sails a wide slow circle round the middle of the sea
      if (b.step !== 'foe' && b.step !== 'end') b.stat.a += dt * 0.0175; const R = 620, at = (i: number) => { const a = b.stat.a - i * 0.19; return { x: Math.sin(a) * R, z: Math.cos(a) * R, h: a + Math.PI / 2 }; }; for (const s of b.ships) if (s.type === 'ghost') { const q = at(s.blind); if (b.step !== 'end') { s.x = q.x; s.z = q.z; s.h = q.h; s.v = 0; } } const me = b.me, q = at(3), d = b.dist(me, q); b.stat.d = d; b.stat.qx = q.x; b.stat.qz = q.z;
      if (b.step === 'join' && d < 60) { b.ev.push({ k: 'scene', id: 'armada_lanterns' }); b.go('keep', 'Keep your place until the bell'); }
      if (b.step === 'keep') { if (d < 75) b.stat.in += dt; else if (d > 110) b.stat.left = 1; if (b.stat.in > 70) { b.ev.push({ k: 'bell' }); b.go('foe', 'A frigate, a living one. Drive it off'); foe(b, 'frigate', 70, 780); } }
      if (b.step === 'foe' && !left(b)) b.go('end', ''); if (b.step === 'end' && b.stepT > 5) b.win();
    }, marked: (b) => !b.stat.left },

  { id: 'paper_over_steel', n: 4, name: 'Paper Over Steel', kind: 'The plane', blurb: 'She has two turrets and we have one sheet of paper. The Captain has filled in the form.', mark: 'Land at the first try', fog: 0.1, plane: true, news: ['gulls', 'sail', 'whale'],
    land: [P('rock', 800, -300), P('rig', -650, 500), P('light', 300, 950)],
    setup(b) { b.me.x = 0; b.me.z = -850; b.me.order = 1; b.me.v = 8; const s = b.add('battleship', 1, -200, 420, 1.2, { nerve: 1 }); s.seen = true; b.go('fly', 'Q to launch the plane'); b.say('There she is. Out of our reach, and we’re nearly not out of hers.'); },
    tick(b) {
      const s = b.ships.find((q) => q.type === 'battleship')!; if (b.step === 'fly' && b.deck.flying) b.go('bomb', 'Bomb her two turrets'); if (b.stepT > 25 && b.step === 'bomb' && !b.stat.gulls) { b.stat.gulls = 1; b.deck.addGull(); b.say('Gulls. The kind with engines.'); } if (b.stat.gulls === 1 && b.stepT > 70) { b.stat.gulls = 2; b.deck.addGull(); b.deck.addGull(); }
      if ((b.step === 'bomb' || b.step === 'fly') && (!s.alive || s.turrets.every((h) => h <= 0) || s.hull < s.max * 0.5)) { s.mode = 'script'; s.goal = { x: s.x * 6, z: s.z * 6 + 3000 }; b.attackers.delete(s.id); b.stat.base = b.deck.landings; b.go('land', b.deck.flying ? 'Bring the plane home onto the deck' : 'She’s leaving'); }
      if (b.step === 'land') { if (b.deck.landings > b.stat.base) { b.stat.first = b.deck.perfect ? 1 : 0; b.win(); } else if (!b.deck.flying && b.stepT > 6) b.win(); }
    }, marked: (b) => !!b.stat.first },

  { id: 'quiet_below', n: 5, name: 'The Quiet Below', kind: 'A hunt', blurb: 'Three of them, under us. They hold their breath for forty seconds. So do we, it turns out.', mark: 'Let one go', fog: 0.3, swell: 0.5, news: ['bellbuoy', 'gulls', 'boat'],
    land: [P('wreck', 560, 300, 0.4), P('rock', -640, -200), P('rig', 100, 900)],
    setup(b) { b.me.x = 0; b.me.z = -700; b.me.order = 1; foe(b, 'diver', 25, 520, { air: 22, nerve: 0.3 }); b.go('hunt', 'Find the submarines. Drop charges on their wakes'); b.say('Wake, but no ship on it. Follow the wake.'); },
    tick(b) {
      const gone = b.ships.filter((s) => s.type === 'diver' && !s.alive).length, struck = b.ships.filter((s) => s.type === 'diver' && s.mode === 'struck' && s.alive).length, done = gone + struck, n = b.ships.filter((s) => s.type === 'diver').length;
      if (n === 1 && (done >= 1 || b.t > 60)) foe(b, 'diver', -50, 560, { nerve: 0.6 }); if (n === 2 && (done >= 2 || b.t > 130)) { foe(b, 'diver', 40, 600, { nerve: 0.3 }); foe(b, 'cutter', -90, 800); }
      if (n === 3 && !left(b)) b.win();
    }, marked: (b) => b.mercies > 0 || b.ships.some((s) => s.mode === 'struck') },

  { id: 'harrows_hour', n: 6, name: 'Harrow’s Hour', kind: 'Night. Her course', blurb: 'She has drawn a line on the chart. She won’t say what is at the end of it.', mark: 'Never under half hull', night: true, fog: 0.4, swell: 0.8, news: ['chairs', 'bellbuoy', 'door'],
    land: [P('light', 850, 650), P('arch', -720, 300, 1.2), P('rock', 500, -620)],
    setup(b) { b.me.x = -260; b.me.z = -880; b.me.order = 1; for (let i = 0; i < 6; i++) b.props.push(P('lampbuoy', -260 + Math.sin(i * 0.75) * 260, -700 + i * 210)); b.go('course', 'Follow the lamps she laid'); },
    tick(b) {
      const L = b.props.filter((p) => p.kind === 'lampbuoy'), i = b.stat.at ?? 0; if (b.step === 'course') { if (i < L.length && b.dist(b.me, L[i]) < 75) { b.stat.at = i + 1; b.ev.push({ k: 'bell' }); L[i].r = 1; } if (i === 3 && !b.stat.early) { b.stat.early = 1; foe(b, 'lancer', 70, 900); } if ((b.stat.at ?? 0) >= L.length) { b.ev.push({ k: 'scene', id: 'harrow_hour' }); b.go('hold', 'Stay with this place. Three minutes'); b.stat.hx = b.me.x; b.stat.hz = b.me.z; } }
      if (b.step === 'hold') { if (!b.stat.w1 && b.stepT > 6) { b.stat.w1 = 1; foe(b, 'frigate', -80, 900); } if (!b.stat.w2 && b.stepT > 65) { b.stat.w2 = 1; foe(b, 'lancer', 100, 950); } if (!b.stat.w3 && b.stepT > 100) { b.stat.w3 = 1; foe(b, 'frigate', 60, 950); } if (b.stepT > 180 || (b.stat.w3 && b.stepT > 104 && !left(b))) { for (const s of b.foes()) { s.mode = 'script'; s.goal = { x: s.x * 5, z: s.z * 5 }; } b.win(); } }
    }, marked: (b) => b.lowest >= 0.5 },

  { id: 'the_line', n: 7, name: 'The Line', kind: 'A fleet action', blurb: 'Three ships will do what you signal. T changes the flag.', mark: 'Lose no ally', fog: 0.15, news: ['gulls', 'sail'],
    land: [P('rock', -780, 260), P('light', 700, 700), P('wreck', 300, -760, 2)],
    setup(b) { b.me.x = 0; b.me.z = -760; b.me.order = 1; b.me.v = 9; for (let i = 0; i < 3; i++) b.add('ally', 0, (i % 2 ? 1 : -1) * 20, -860 - i * 95, 0, { name: ['the Unfinished', 'the Tuesday', 'the Good Behaviour'][i] }); foe(b, 'frigate', -30, 1000); foe(b, 'frigate', 25, 1050); b.go('line', 'Break their line. T signals your ships'); },
    tick(b) { if (b.step === 'line' && (left(b) <= 1 || b.stepT > 90)) { foe(b, 'lancer', 80, 950); foe(b, 'frigate', -70, 1000); b.go('two'); } if (b.step === 'two' && (left(b) <= 1 || b.stepT > 100)) { const s = foe(b, 'battleship', 10, 1050, { nerve: 1 }); s.hull = s.max = 1700; b.go('big', 'The battleship. Torpedoes, or paper'); } if (b.step === 'big' && !left(b)) { b.stat.kept = b.ships.filter((s) => s.type === 'ally' && s.alive).length; b.win(); } },
    marked: (b) => b.stat.kept === 3 },

  { id: 'mourning_flagship', n: 8, name: 'The Mourning Flagship', kind: 'The last bell', blurb: 'Every ship she ever mourned, bolted together. It’s looking for one more.', mark: 'No guns in the light', night: true, fog: 0.3, swell: 0.9, news: ['chairs', 'door', 'bellbuoy'],
    land: [P('light', 950, 500), P('arch', -850, 250, 0.4), P('wreck', 0, -950, 1)],
    setup(b) { b.me.x = 0; b.me.z = -760; b.me.order = 1; const s = b.add('flagship', 1, 200, 420, Math.PI / 2, { nerve: 1 }); s.seen = true; b.go('guns', 'Fight her. She can’t hear you yet'); },
    tick(b, dt) {
      const F = b.ships.find((s) => s.type === 'flagship')!, near = b.dist(b.me, F); b.fogNow = b.step === 'fog' ? 1 : 0;
      if (b.step === 'guns' && (F.hull < 4100 || b.stepT > 150)) { F.hull = Math.min(F.hull, 4100); b.go('fog', 'Fog. Listen for her bell and close in'); b.say('Can’t see her. I can hear her.'); b.stat.bell = 0; }
      if (b.step === 'fog') { b.stat.bell -= dt; if (b.stat.bell <= 0) { b.stat.bell = 5; b.ev.push({ k: 'bell' }); } if (F.hull < 2300 || (near < 240 && b.stepT > 25) || b.stepT > 150) { F.hull = Math.min(F.hull, 2300); b.ev.push({ k: 'scene', id: 'flagship' }); b.go('light', 'Hold your fire. Stay in her light'); b.stat.lit = 0; b.fired = false; F.mode = 'script'; F.goal = null; F.order = 1; F.rud = 0.35; b.attackers.clear(); b.holdFire = true; } }
      if (b.step === 'light') { F.order = 1; if (Math.hypot(F.x, F.z) > 520) b.steerTo(F, 0, 0); else F.rud = 0.3 * Math.sin(b.t * 0.12); if (b.fired) { b.fired = false; b.stat.shot = 1; b.stat.dark = 6; } b.stat.dark = Math.max(0, (b.stat.dark ?? 0) - dt); // where her searchlight falls: abeam of her, moving slowly
        const a = F.h + Math.PI / 2 + Math.sin(b.stepT * 0.11) * 0.5, d = 260 + Math.sin(b.stepT * 0.07) * 60; b.stat.lx = F.x + Math.sin(a) * d; b.stat.lz = F.z + Math.cos(a) * d; if (Math.hypot(b.me.x - b.stat.lx, b.me.z - b.stat.lz) < 78 && !b.stat.dark) b.stat.lit += dt; if (b.stat.lit >= 40) { b.ev.push({ k: 'bell' }); b.win(); } }
    }, marked: (b) => !b.stat.shot },
];
export const MISSION_BY_ID: Record<string, MissionDef> = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

// ---------------------------------------------------------------- open water: a patrol from a seed, with one odd thing in it
export const TWISTS = ['fog', 'moons', 'race', 'rival', 'stowaway', 'calm'] as const;
export function patrol(seed: number): MissionDef & { twist: (typeof TWISTS)[number] } {
  const R = mulberry32(seed * 131 + 7), twist = pickR(R, TWISTS), waves = twist === 'calm' ? 1 : 3 + Math.floor(R() * 2), plan = Array.from({ length: waves }, () => pickR(R, [['cutter', 'cutter'], ['frigate'], ['lancer', 'cutter'], ['diver', 'cutter'], ['frigate', 'lancer']] as Ship['type'][][])), at = Array.from({ length: waves }, () => (R() - 0.5) * 220), kinds = ['rock', 'light', 'wreck', 'rig', 'arch'];
  const NOTE: Record<string, string> = { fog: 'The fog has been in since Thursday.', moons: 'There are two moons tonight. The log says not to mention it.', race: 'A cutter wants to know which of you is faster.', rival: 'Somebody you let go has painted your name on their bow.', stowaway: 'There is one more hand aboard than there was.', calm: 'Nothing is expected. Bring a chair.' };
  return { id: 'patrol', n: 20 + (seed % 997), name: 'Open Water', kind: 'A patrol', blurb: NOTE[twist], mark: '', twist, night: twist === 'moons' || R() < 0.3, fog: twist === 'fog' ? 0.75 : 0.15 + R() * 0.2, swell: twist === 'calm' ? 0.2 : 0.6 + R() * 0.5, news: GOLD, land: [0, 1, 2].map((i) => P(kinds[Math.floor(R() * kinds.length)], Math.sin(i * 2.1 + seed) * 820, Math.cos(i * 2.1 + seed) * 820, R() * 6)),
    setup(b) { b.me.order = 1; b.stat.w = 0; b.go('patrol', twist === 'race' ? 'Beat the cutter to the light' : 'Patrol until the bell'); },
    tick(b) { const w = b.stat.w; if (w < waves && ((w === 0 && b.t > 26) || (w > 0 && !left(b) && b.stepT > 24) || b.stepT > 130)) { plan[w].forEach((k, i) => foe(b, k, at[w] + i * 55, 850)); b.stat.w = w + 1; b.go('patrol'); } if (w >= waves && !left(b) && b.stepT > 6) { b.ev.push({ k: 'bell' }); b.win(); } }, marked: () => false };
}

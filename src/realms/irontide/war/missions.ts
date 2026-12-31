// The ten battles of the front, as data and as rules. Each kind of battle is a small script: what stands on the field,
// what happens as it runs, where the crews go, and what wins it. The battle itself (tanks, shells, planes) is battle.ts.
import * as THREE from 'three';
import type { Battle3D, Unit } from './battle';
import type { TankKind } from './tankModel';
import type { MoodId } from './moods';
import { HALF, distToPolyline } from './terrain';
import { makeCar, makeDump, makeFlag, makeLantern, type CarKind } from './models';
import { railY, walk } from './dressing';

export type MissionKind = 'assault' | 'breakthrough' | 'air' | 'bridge' | 'convoy' | 'works' | 'night' | 'train' | 'aces' | 'mercy' | 'range';
export interface MissionDef { i: number; name: string; sub: string; kind: MissionKind; seed: number; mood: MoodId; brief: string; tip: string; heroic: string; map: [number, number]; rail?: boolean }
export const MISSIONS: MissionDef[] = [
  { i: 0, name: 'Kelpford', sub: 'take the villages', kind: 'assault', seed: 3, mood: 'day', map: [0.1, 0.72], brief: 'Capture and hold the three villages. Holding more of them drains the enemy’s reserves. Sergeant Gallow is somewhere north of the river.', tip: 'Stand in a village ring to take it.', heroic: 'Gallow is on the field from the first minute.' },
  { i: 1, name: 'Octopus Ridge', sub: 'silence the guns', kind: 'breakthrough', seed: 11, mood: 'morning', map: [0.2, 0.42], brief: 'Four artillery batteries are shelling the valley from the northern village. Break through and destroy them all.', tip: 'Keep moving: their shells land where you were.', heroic: 'Six batteries, and they have your range.' },
  { i: 2, name: 'The Flak Orchard', sub: 'own the sky', kind: 'air', seed: 17, mood: 'noon', map: [0.24, 0.84], brief: 'Flak and fighters own this valley. Destroy the three flak sites and shoot down four fighters. Your plane is ready.', tip: 'Q: fly. Turn often, the flak finds a straight line.', heroic: 'Six fighters to bring down, and they hunt in pairs.' },
  { i: 3, name: 'Eel Crossing', sub: 'hold the bridge', kind: 'bridge', seed: 23, mood: 'overcast', map: [0.36, 0.6], brief: 'Hold the bridge for five minutes. Eel tank destroyers will try to cross. Mines are your friend.', tip: 'M: lay a mine where they will come.', heroic: 'Every wave brings two more.' },
  { i: 4, name: 'The Grey Shore', sub: 'see them through', kind: 'convoy', seed: 31, mood: 'dusk', map: [0.48, 0.82], brief: 'Escort four supply carriers along the road to the northern village. They keep behind you, so go first and clear the way. At least two must arrive.', tip: 'Go ahead of them, not beside them.', heroic: 'Three of the four must arrive.' },
  { i: 5, name: 'Rustwater', sub: 'burn the fuel', kind: 'works', seed: 41, mood: 'mist', map: [0.5, 0.36], brief: 'Their fuel is hidden in the morning mist: four dumps, somewhere inside the marked circles. Find them and burn them before the mist lifts. Squid crews are laying ink to hide them.', tip: 'Nobody sees far today. Neither do they.', heroic: 'Less time, and thicker ink.' },
  { i: 6, name: 'Low Lantern', sub: 'keep it burning', kind: 'night', seed: 47, mood: 'night', map: [0.63, 0.6], brief: 'The lantern at Low Lantern is the only light on the front, and they want it out. Four attacks, from every side, in the dark. Your flares are starshells tonight: what they light, everyone can see.', tip: 'F: starshell. Fire at the flashes.', heroic: 'Six attacks, and the lamp is cracked already.' },
  { i: 7, name: 'The 6:15', sub: 'it must not arrive', kind: 'train', seed: 53, mood: 'evening', rail: true, map: [0.76, 0.8], brief: 'An armoured train is coming down the valley with everything the enemy has left. Stop the engine, or shoot away its freight: no more than one wagon may get through. Shoot a wagon loose and all behind it stay behind.', tip: 'A bomb on the rails ahead stops it while they mend the line.', heroic: 'It does not stop for water, and nothing may get through.' },
  { i: 8, name: 'Three Aces', sub: 'in the rain', kind: 'aces', seed: 61, mood: 'storm', map: [0.79, 0.34], brief: 'Three crews nobody has beaten are loose in the storm. Needle shoots once and moves. Old Boil throws shells from behind the hills. Two-Coats comes out of his own ink. Each shows on the map only when he fires.', tip: 'Watch the map after each shot: that is where he was.', heroic: 'They have learned to work together.' },
  { i: 9, name: 'Mercy', sub: 'the last of the column', kind: 'mercy', seed: 71, mood: 'last', map: [0.91, 0.55], brief: 'Gallow holds the last bridge with what remains of the Kelpford Crab Column. Break the column, then break him. What you do after that is up to you.', tip: 'Tracks, then turret. He can be stopped without being killed.', heroic: 'His column is at full strength.' },
];

/** things people say over the radio, by what just happened */
export const BARKS: Record<string, [string, string][]> = {
  kill: [['Squint', 'That one’s done.'], ['Pocket', 'Next!'], ['Squint', 'Saw it with all four.'], ['Morse', 'Hmm-hmm. They heard that in Weedwater.']],
  bounce: [['Squint', 'It skated off. Find a flatter plate.'], ['Pocket', 'I loaded that one with LOVE.'], ['Squint', 'Too steep. Wait till he turns.']],
  saved: [['Dab', 'That one slid right off us. Good angle.'], ['Dab', 'Keep her nose like that.']],
  hurt: [['Dab', 'We’re letting in dry. Fall back a bit?'], ['Pocket', 'Something’s on fire. Something of ours.']],
  tracks: [['Dab', 'Track’s off! R, and I’ll get it back on.'], ['Dab', 'We’re not going anywhere till that’s mended.']],
  jam: [['Squint', 'Turret’s stuck. Turn the whole tank.']],
  engine: [['Dab', 'Engine’s coughing. She’ll only walk for a bit.']],
  breech: [['Pocket', 'Breech is bent. I’ll be slow.']],
  fly: [['Morse', 'Hmmm. Mind the wings. They’re only paper.'], ['Morse', 'We’ll keep the engine warm.']],
};

export interface Script {
  setup(b: Battle3D): void;
  step(b: Battle3D, dt: number): void;
  /** where a crew goes when it isn't busy fighting (undefined: wherever crews usually go) */
  goal?(b: Battle3D, u: Unit): THREE.Vector3 | null | undefined;
  status(b: Battle3D): string;
}
const V = (x: number, z: number, b: Battle3D) => new THREE.Vector3(x, b.groundY(x, z), z);
const foes = (b: Battle3D) => b.units.filter((u) => u.alive && u.team === 1);
const north = (b: Battle3D, spread = 80) => b.near(b.roadAt(0.04), spread);
const wave = (b: Battle3D, kinds: TankKind[], at: THREE.Vector3, spread = 80) => kinds.map((k) => b.spawn(k, 1, b.near(at, spread), 0));
const pick = (b: Battle3D, ...k: [TankKind, number][]) => { let r = b.rnd() * k.reduce((s, x) => s + x[1], 0); for (const [n, w] of k) if ((r -= w) <= 0) return n; return k[0][0]; };
const clock = (s: number) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

export const SCRIPTS: Record<Exclude<MissionKind, 'range'>, Script> = {
  assault: {
    setup(b) {
      if (!b.heroic) b.tickets[1] = 800; // the first battle leans your way
      const W = b.T.villages;
      [W[2], W[1], W[0]].forEach((v, i) => b.objectives.push({ name: 'ABC'[i], pos: V(v.x, v.z, b), r: 45, owner: i === 2 ? 1 : 0, cap: i === 2 ? 1 : 0, kind: 'point' }));
      for (let i = 0; i < 6; i++) b.spawn(i % 3 === 2 ? 'squid' : 'crab', 1, i < 2 ? b.near(b.roadAt(0.46), 60) : i < 4 ? b.near(V(W[1].x, W[1].z, b), 90) : north(b), 0); // two are out ahead, two in the middle village, two still on the road
      b.say('gallow', b.heroic ? 'BUCKET. I came early. I could not SLEEP for looking forward to this.' : 'This is MY mud. I have the paperwork.'); if (b.heroic) b.spawn('gallow', 1, b.roadAt(0.05), 0);
    },
    step(b, dt) {
      b.capture(dt); const mine = b.objectives.filter((o) => o.owner === 0).length, theirs = b.objectives.filter((o) => o.owner === 1).length;
      if (mine > theirs) b.tickets[1] -= (mine - theirs) * 2.4 * dt; else if (theirs > mine) b.tickets[0] -= (theirs - mine) * (b.heroic ? 2.4 : 1.8) * dt;
      b.waveT -= dt; if (b.waveT <= 0) { b.waveT = b.heroic ? 32 : 40; if (foes(b).length < (b.heroic ? 9 : 6)) wave(b, (b.heroic ? [0, 1, 2] : [0, 1]).map(() => pick(b, ['crab', 7], ['squid', 3])), b.roadAt(0.03)); b.reinforce(4); }
      if (b.tickets[1] < 600 && !b.units.some((u) => u.kind === 'gallow')) { b.spawn('gallow', 1, b.roadAt(0.05), 0); b.event('info', b.unitPos(b.player), 'Sergeant Gallow enters the field!', true); b.say('gallow', 'Enough. ENOUGH. Stand aside, all of you. I will pinch it myself.'); }
      if (b.tickets[1] <= 0) b.end(true); if (b.tickets[0] <= 0) b.end(false);
    },
    goal(b, u) { const me = b.unitPos(u), o = b.objectives.filter((x) => x.owner !== u.team).sort((p, q) => p.pos.distanceTo(me) - q.pos.distanceTo(me))[0]; return o?.pos; },
    status: (b) => `reserves  ${Math.max(0, Math.ceil(b.tickets[0]))}  :  ${Math.max(0, Math.ceil(b.tickets[1]))}`,
  },
  breakthrough: {
    setup(b) {
      const v = b.T.villages[0], n = b.heroic ? 6 : 4;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, p = new THREE.Vector3(v.x + Math.cos(a) * 55, 0, v.z + Math.sin(a) * 55), u = b.spawn('octopus', 1, p, b.rnd() * 6); u.ai.hold = p.clone(); b.objectives.push({ name: `Battery ${i + 1}`, pos: p, r: 8, owner: 1, cap: 1, kind: 'battery', unit: u }); }
      for (let i = 0; i < 5; i++) b.spawn(i % 2 ? 'eel' : 'crab', 1, b.near(b.roadAt(0.3), 120), 0);
    },
    step(b, dt) {
      b.tickOff(); if (b.objectives.every((o) => o.owner === 0)) b.end(true);
      b.waveT -= dt; if (b.waveT <= 0) { b.waveT = 40; if (foes(b).length < (b.heroic ? 8 : 6)) wave(b, [pick(b, ['eel', 1], ['crab', 1]), 'crab'], b.roadAt(0.03)); b.reinforce(3); }
    },
    goal(b, u) { return u.team === 0 ? undefined : b.roadAt(0.5); },
    status: (b) => `${b.objectives.filter((o) => o.owner === 0).length} / ${b.objectives.length} batteries silenced`,
  },
  air: {
    setup(b) {
      b.T.villages.slice(0, 3).forEach((v, i) => { const p = new THREE.Vector3(v.x + 30, 0, v.z - 20), u = b.spawn('puffer', 1, p, 0); u.ai.hold = p.clone(); b.objectives.push({ name: `Flak ${i + 1}`, pos: p, r: 8, owner: 1, cap: 1, kind: 'site', unit: u }); });
      for (let i = 0; i < 3; i++) b.spawn('crab', 1, b.near(b.roadAt(0.25), 100), 0); for (let i = 0; i < (b.heroic ? 6 : 4); i++) b.spawnFighter(1); b.need = b.heroic ? 6 : 4;
    },
    step(b) { b.tickOff(); if (b.objectives.every((o) => o.owner === 0) && b.planeKills >= b.need) b.end(true); },
    goal(b, u) { return u.team === 0 ? undefined : b.roadAt(0.55); },
    status: (b) => `${b.objectives.filter((o) => o.owner === 0).length} / 3 flak sites  ·  fighters down ${Math.min(b.need, b.planeKills)} / ${b.need}`,
  },
  bridge: {
    setup(b) {
      const q = b.T.bridges.reduce((a, c) => (Math.abs(c.z) < Math.abs(a.z) ? c : a)); b.objectives.push({ name: 'The bridge', pos: V(q.x, q.z, b), r: 40, owner: 0, cap: 0, kind: 'bridge' });
      for (let i = 0; i < 4; i++) b.spawn(i % 2 ? 'eel' : 'crab', 1, b.near(b.roadAt(0.1), 100), 0); b.clock = 300;
    },
    step(b, dt) {
      b.capture(dt); const o = b.objectives[0]; if (o.owner === 1) { b.enemyHoldT += dt; if (b.enemyHoldT > 30) b.end(false); } else b.enemyHoldT = Math.max(0, b.enemyHoldT - dt * 0.5);
      b.clock -= dt; if (b.clock <= 0) b.end(true);
      b.waveT -= dt; if (b.waveT <= 0) { b.waveT = 45 - Math.min(20, b.wave * 3); b.wave++; const room = (b.heroic ? 14 : 10) - foes(b).length; if (room > 0) wave(b, Array.from({ length: Math.min(room, 3 + Math.min(3, b.wave) + (b.heroic ? 2 : 0)) }, () => pick(b, ['eel', 4], ['squid', 3], ['crab', 3])), b.roadAt(0.04), 100); b.reinforce(3); }
    },
    goal: (b) => b.objectives[0].pos,
    status: (b) => `hold ${clock(b.clock)}${b.enemyHoldT > 0 ? `  ·  ENEMY ON THE BRIDGE ${Math.ceil(30 - b.enemyHoldT)}` : ''}`,
  },
  convoy: {
    setup(b) {
      for (let i = 0; i < 4; i++) b.spawn('minnow', 0, b.roadAt(0.955 - i * 0.016), Math.PI, { truck: true });
      const v = b.T.villages; b.objectives.push({ name: v[0].name, pos: V(v[0].x, v[0].z, b), r: 50, owner: 0, cap: 0, kind: 'destination' });
      for (const q of [v[2], v[1]]) for (let i = b.heroic ? 0 : 1; i < 3; i++) { const u = b.spawn(i === 2 ? 'eel' : 'crab', 1, b.near(new THREE.Vector3(q.x, 0, q.z), 120), 0); u.ai.hold = new THREE.Vector3(q.x, 0, q.z); }
      for (let i = 0; i < 2; i++) b.spawnFighter(1); b.need = b.heroic ? 3 : 2;
    },
    step(b, dt) {
      const tr = b.units.filter((u) => u.truck), dest = b.objectives[0]; for (const u of tr) if (u.alive && !u.arrived && b.unitPos(u).distanceTo(dest.pos) < dest.r) { u.arrived = true; b.event('cap', dest.pos, 'A carrier made it through', true); }
      const got = tr.filter((u) => u.arrived).length; if (got >= b.need && tr.every((u) => u.arrived || !u.alive)) b.end(true); if (tr.filter((u) => !u.alive).length > 4 - b.need) b.end(false);
      // raiders cut in from the hills while the carriers are on the road
      b.waveT -= dt; if (b.waveT <= 0) { b.waveT = 55; const lead = tr.find((u) => u.alive && !u.arrived); if (lead && b.wave < 4) { b.wave++; const k = Math.max(0.06, b.roadProgress(b.unitPos(lead)) - 0.22); wave(b, ['crab', b.wave > 2 ? 'squid' : 'crab'], b.roadAt(k), 160); b.say('Morse', 'Hmmm. Raiders on the road ahead.'); } b.reinforce(2); }
    },
    goal(b, u) { if (u.team === 0) { const t = b.units.filter((x) => x.truck && x.alive && !x.arrived).map((x) => b.roadProgress(b.unitPos(x))); return t.length ? b.roadAt(Math.max(0, Math.min(...t) - 0.035)) : b.objectives[0].pos; } /* friends screen the road ahead of the first carrier */ const t = b.units.find((x) => x.truck && x.alive && !x.arrived); return t ? b.unitPos(t) : undefined; },
    status(b) { const t = b.units.filter((x) => x.truck); return `carriers: ${t.filter((x) => x.arrived).length} arrived  ·  ${t.filter((x) => x.alive && !x.arrived).length} on the road  ·  ${t.filter((x) => !x.alive).length} lost`; },
  },
  // find four fuel dumps in the mist, by circles that say only roughly where; squids keep them inked over
  works: {
    setup(b) {
      const W = b.T.villages; [W[0], W[1], W[2], W[1]].forEach((v, i) => {
        let p = new THREE.Vector3(v.x, 0, v.z); for (let k = 0; k < 60; k++) { const a = b.rnd() * 6.28, d = v.r + 25 + b.rnd() * 90; p = new THREE.Vector3(v.x + Math.cos(a) * d, 0, v.z + Math.sin(a) * d); if (b.open(p.x, p.z, 9) && !b.props.some((q) => q.pos.distanceTo(p) < 160)) break; }
        const q = b.addProp({ name: `Dump ${i + 1}`, kind: 'dump', x: p.x, z: p.z, size: [7.6, 3, 8.4], hp: 900, armor: 20, team: 1, obj: makeDump(), rot: b.rnd() * 6 }), a = b.rnd() * 6.28;
        b.objectives.push({ name: `Dump ${i + 1}`, pos: q.pos.clone().add(new THREE.Vector3(Math.cos(a) * 55, 0, Math.sin(a) * 55)), r: 95, owner: 1, cap: 1, kind: 'search', prop: q });
        for (const k of ['squid', i % 2 ? 'crab' : 'eel'] as TankKind[]) { const u = b.spawn(k, 1, b.near(q.pos, 60), b.rnd() * 6); u.ai.hold = b.unitPos(u); } if (b.heroic) b.spawn('squid', 1, b.near(q.pos, 70), 0).ai.hold = q.pos.clone();
      });
      b.clock = b.heroic ? 420 : 660; // (driving to all four takes about five minutes) b.say('Morse', 'Hmmm. I can hear pumps. I can’t see my own fins.');
    },
    step(b, dt) {
      b.clock -= dt; b.tickOff(); for (const o of b.objectives) if (o.kind === 'search' && o.owner === 1 && b.scoutPos().distanceTo(o.prop!.pos) < (b.plane ? 260 : 150)) { o.kind = 'site'; o.pos = o.prop!.pos.clone(); o.r = 10; b.event('cap', o.pos, 'Fuel dump found', true); }
      b.W.setFog(1 - 0.45 * Math.max(0, 1 - b.clock / (b.heroic ? 420 : 660))); if (b.objectives.every((o) => o.owner === 0)) b.end(true); if (b.clock <= 0) b.end(false);
      b.waveT -= dt; if (b.waveT <= 0) { b.waveT = 60; if (foes(b).length < 8) wave(b, ['crab', 'crab'], b.roadAt(0.04)); b.reinforce(3); }
    },
    status: (b) => `${b.objectives.filter((o) => o.owner === 0).length} / 4 burned  ·  mist lifts in ${clock(b.clock)}`,
  },
  // a lamp in the dark, and four attacks on it from different sides
  night: {
    setup(b) {
      const v = b.T.villages[2], { group, lamp } = makeLantern(), p = b.addProp({ name: 'The lantern', kind: 'lantern', x: v.x - 6, z: v.z + 14, size: [4.5, 12, 4.5], hp: b.heroic ? 3600 : 9000, armor: 40, team: 0, obj: group, rot: 0 }); p.lamp = lamp; b.W.beacon(p.pos.clone().setY(p.pos.y + 13.3));
      b.objectives.push({ name: 'Lantern', pos: p.pos.clone(), r: 30, owner: 0, cap: 0, kind: 'site', prop: p }); b.need = b.heroic ? 6 : 4; b.waveT = 14; b.base = V(v.x + 34, v.z + 34, b); b.player.flares = 10;
      const q = b.player.body.chassis.position, s = V(v.x + 34, v.z + 34, b); q.set(s.x, s.y + 3, s.z); b.units.filter((u) => u.team === 0 && !u.player).forEach((u, i) => { const a = i * 2.1, w = V(v.x + Math.cos(a) * 46, v.z + Math.sin(a) * 46, b); u.body.chassis.position.set(w.x, w.y + 3, w.z); u.ai.hold = w; });
      b.say('Squint', 'Can’t see a thing. Fire at the flashes.');
    },
    step(b, dt) {
      const p = b.objectives[0].prop!, k = p.hp / p.maxHp; if (p.lamp) p.lamp.emissiveIntensity = (3 + 3 * k) * (k < 0.4 && Math.sin(b.t * 31) > 0.6 ? 0.25 : 1); b.W.beaconPower(k < 0.4 && Math.sin(b.t * 31) > 0.6 ? 0.2 : 0.4 + 0.6 * k);
      if (!p.alive) { b.end(false); return; }
      const left = foes(b).length; if (b.wave < b.need) { b.waveT -= dt; if ((b.waveT <= 0 && (b.heroic || left < 4)) || (b.wave && !left && b.waveT > 7)) { if (b.waveT > 7) { b.waveT = 7; return; }
        const a = [Math.PI, Math.PI * 0.5, Math.PI * 1.35, 0.3, Math.PI * 0.8, Math.PI * 1.7][b.wave], c = p.pos, at = b.edge(c, a, 420); b.wave++; b.waveT = b.heroic ? 72 : 90;
        for (const u of wave(b, (['crab', 'crab', 'squid', 'crab', 'eel', 'crab', 'squid'] as TankKind[]).slice(0, (b.heroic ? 3 : 2) + b.wave), at, 70)) u.ai.mark = p; const side = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'][Math.round((((Math.atan2(at.x - c.x, at.z - c.z) / 6.2832) + 1) % 1) * 8) % 8];
        b.event('info', c, `Attack ${b.wave} of ${b.need}: from the ${side}`, true); b.say('Morse', `Hmmmm. Engines. ${side[0].toUpperCase() + side.slice(1)}.`); b.player.flares = Math.min(12, b.player.flares + 3); b.reinforce(b.heroic ? 3 : 5); } }
      else if (!left) b.end(true); else if ((b.waveT -= dt) < -60 && left < 3) { b.say('Squint', 'They’re leaving. The light’s still on.'); b.end(true); } // the last of them do not hide in the dark for ever
    },
    goal(b, u) { return u.team === 1 ? b.objectives[0].pos : undefined; },
    status(b) { const p = b.objectives[0].prop!; return `attack ${Math.min(b.need, Math.max(1, b.wave))} of ${b.need}  ·  lantern ${Math.max(0, Math.round(p.hp / p.maxHp * 100))}%  ·  ${foes(b).length} out there`; },
  },
  // an armoured train on a timetable
  train: {
    setup(b) {
      b.line = [...walk(b.T.rail, 2)]; const kinds: CarKind[] = ['engine', 'flak', 'gun', 'freight', 'freight', 'freight', 'freight', 'gun'];
      b.cars = kinds.map((k, i) => { const { group, turret } = makeCar(k), p = b.addProp({ name: k === 'engine' ? 'The engine' : k === 'freight' ? 'Freight' : k === 'gun' ? 'Gun wagon' : 'Flak wagon', kind: 'car', x: b.line[0][0], z: b.line[0][1], size: [2.8, 3.2, 10], hp: k === 'engine' ? (b.heroic ? 4600 : 3800) : k === 'freight' ? 1100 : 1900, armor: k === 'engine' ? 110 : k === 'freight' ? 25 : 90, team: 1, obj: group, rot: 0 }); p.car = { kind: k, turret, cd: 4 + i, on: true }; return p; });
      b.trainS = 95; b.trainV = 0; b.objectives.push({ name: 'The 6:15', pos: b.cars[0].pos, r: 12, owner: 1, cap: 1, kind: 'site', prop: b.cars[0] }); const e = b.line[b.line.length - 10]; b.objectives.push({ name: 'Tunnel', pos: V(e[0], e[1], b), r: 10, owner: 1, cap: 1, kind: 'destination' });
      for (let i = 0; i < 5; i++) b.spawn(i % 3 === 1 ? 'squid' : 'crab', 1, b.near(b.roadAt(0.3 + i * 0.05), 70), 0); b.halts = b.heroic ? [] : [0.25, 0.45, 0.65].map((k) => k * b.line.length * 2); b.need = b.heroic ? 0 : 1;
      b.say('Morse', 'Hmmm-hm. The 6:15 is on time. It is never on time.');
    },
    step(b, dt) {
      stepTrain(b, dt); const left = b.cars.filter((c) => c.car!.on && c.car!.kind === 'freight').length, eng = b.cars[0];
      if (!eng.alive || left <= b.need) { if (eng.alive) b.event('info', eng.pos, 'Its freight is gone', true); b.end(true); } else if (b.trainS > b.line.length * 2 - 30) b.end(false);
      b.waveT -= dt; if (b.waveT <= 0) { b.waveT = b.heroic ? 50 : 70; if (foes(b).length < (b.heroic ? 7 : 5)) wave(b, ['crab', pick(b, ['crab', 2], ['eel', 1])], b.roadAt(0.05)); b.reinforce(3); }
    },
    goal(b, u) { return u.team === 1 ? b.cars[0].pos : undefined; },
    status(b) { const left = b.cars.filter((c) => c.car!.on && c.car!.kind === 'freight').length, v = b.trainV; return `engine ${Math.max(0, Math.round(b.cars[0].hp / b.cars[0].maxHp * 100))}%  ·  freight ${left}  ·  ${v < 0.5 ? (b.trainWait > 0 ? 'STOPPED ' + Math.ceil(b.trainWait) : 'standing') : `tunnel in ${clock((b.line.length * 2 - 30 - b.trainS) / 8)}`}`; },
  },
  // three named crews, each with his own way of fighting, unseen until they fire
  aces: {
    setup(b) {
      const W = b.T.villages, mk = (k: TankKind, at: THREE.Vector3, name: string, hp: number) => { const u = b.spawn(k, 1, at, 0, { name, hp, ace: true }); b.objectives.push({ name, pos: b.unitPos(u), r: 14, owner: 1, cap: 1, kind: 'ace', unit: u }); return u; }, side = (v: { x: number; z: number }, d: number) => { for (let k = 0; k < 40; k++) { const a = b.rnd() * 6.28, p = new THREE.Vector3(v.x + Math.cos(a) * d, 0, v.z + Math.sin(a) * d); if (b.open(p.x, p.z, 6)) return p; } return new THREE.Vector3(v.x, 0, v.z + 20); };
      mk('eel', side(W[1], 170), 'Needle', 1900); mk('octopus', side(W[0], 150), 'Old Boil', 1500); mk('squid', side(W[2], 190), 'Two-Coats', 2300);
      for (let i = 0; i < 4; i++) b.spawn('crab', 1, b.near(b.roadAt(0.35), 200), 0); b.say('Squint', 'Three of them. I’ve heard the names. Nobody’s heard more than the names.');
    },
    step(b, dt) {
      const down = b.objectives.filter((o) => o.owner === 0).length; b.tickOff(); const now = b.objectives.filter((o) => o.owner === 0).length;
      if (now > down) b.say(['Squint', 'Morse', 'Pocket'][now - 1] ?? 'Pocket', ['One name fewer.', 'Hmmm. The other one’s gone quiet.', 'That’s all three! Who’s an ACE now?'][now - 1] ?? '');
      for (const o of b.objectives) if (o.unit?.alive) { const u = o.unit; if (u.shown > 0) o.pos = b.unitPos(u); o.cap = u.shown > 0 ? 1 : 0; } if (now === 3) b.end(true);
      b.waveT -= dt; if (b.waveT <= 0) { b.waveT = 60; if (foes(b).length < 6) wave(b, ['crab', 'crab'], b.roadAt(0.04)); b.reinforce(3); }
    },
    goal(b, u) {
      if (!u.ace) return undefined; const me = b.unitPos(u), you = b.scoutTank();
      if (b.heroic) return u.kind === 'octopus' ? undefined : you; // they come together
      if (u.kind === 'squid') return you; // he closes in, inks, and shoots from inside it
      if (u.ai.move) return u.ai.move; return me.distanceTo(you) > 620 ? you : null;
    },
    status: (b) => b.objectives.map((o) => `${o.name}${o.owner === 0 ? ' ✕' : o.unit!.shown > 0 ? ' seen' : ''}`).join('   ·   '),
  },
  // the column, then the sergeant; a white flag; and whatever you do next
  mercy: {
    setup(b) {
      const v = b.T.villages[1]; b.objectives.push({ name: v.name, pos: V(v.x, v.z, b), r: 60, owner: 1, cap: 1, kind: 'site' }); b.need = b.heroic ? 9 : 6;
      for (let i = 0; i < b.need; i++) { const u = b.spawn(i % 4 === 3 ? 'squid' : i === 2 ? 'eel' : 'crab', 1, b.near(new THREE.Vector3(v.x, 0, v.z + 40), 170), Math.PI * 0); if (i < 4) u.ai.hold = b.unitPos(u); }
      b.phase = 0; b.say('gallow', b.fate === 'spared' ? 'Bucket. I hoped it would not be you. I have ORDERS about this bridge.' : 'You again. Good. I would rather it was somebody I know.');
    },
    step(b, dt) { stepMercy(b, dt); },
    goal(b, u) { return u.team === 1 ? (b.phase >= 3 && b.sarge?.alive && b.sarge.team === 0 ? b.unitPos(b.sarge) : b.phase === 4 ? b.scoutTank() : b.objectives[0].pos) : undefined; },
    status(b) {
      if (b.phase === 0) return `the Kelpford Crab Column: ${foes(b).length} left`; if (b.phase === 1) return 'Sergeant Gallow: break his tracks and his turret';
      if (b.phase === 2) return `white flag  ·  ${Math.ceil(b.clock)}`; if (b.phase === 3) return `shield him: ${b.objectives.filter((o) => o.kind === 'battery' && o.owner === 1).length} guns left  ·  Gallow ${Math.max(0, Math.round((b.sarge?.hp ?? 0) / (b.sarge?.maxHp ?? 1) * 100))}%`;
      return `his column wants you: ${foes(b).length} left`;
    },
  },
};

const VOICE = 'No callsign';
function stepMercy(b: Battle3D, dt: number) {
  const left = foes(b).length, g = b.sarge, v = b.T.villages[1];
  if (b.phase === 0) {
    if (left <= 2) { b.phase = 1; b.sarge = b.spawn('gallow', 1, b.near(b.roadAt(b.roadProgress(b.objectives[0].pos) - 0.09), 20), 0, { name: 'Sergeant Gallow', hp: b.heroic ? 4200 : 3400 }); b.event('info', b.unitPos(b.player), 'Sergeant Gallow is on the bridge road', true); b.say('gallow', 'That was my whole column. Some of them could not even SHAVE yet. Come on, then.'); b.objectives[0].owner = 0; b.objectives.push({ name: 'Gallow', pos: b.unitPos(b.sarge), r: 14, owner: 1, cap: 1, kind: 'ace', unit: b.sarge }); }
  } else if (b.phase === 1 && g) {
    b.objectives[1].pos = b.unitPos(g); g.floor = g.maxHp * 0.12; // he gives in before he dies: the choice is always yours
    if (g.hp <= g.maxHp * 0.34 || (g.tracks > 0 && g.jam > 0 && g.hp < g.maxHp * 0.75)) {
      b.phase = 2; b.clock = 15; g.quarter = true; g.floor = 0; g.tracks = 999; g.jam = 999; g.hp = Math.min(g.hp, g.maxHp * 0.34); const f = makeFlag(); f.position.set(0.5, 0.4, -0.6); g.model.turret.add(f);
      for (const u of b.units) if (u.ai.target === g) u.ai.target = null; b.event('info', b.unitPos(g), 'He has struck his flag', true); b.say('gallow', 'There are four of us in here, and one is nineteen. I am asking. I have never asked.');
    }
  } else if (b.phase === 2 && g) {
    b.clock -= dt; if (!g.alive) return sink(b);
    if (b.clock < 9 && !b.told) { b.told = true; b.say(VOICE, 'Hold still a moment, big tank. We are not either of your columns. We belong to the tide.'); }
    if (b.clock <= 0) {
      b.phase = 3; b.mercy = 'spared'; g.team = 0; g.quarter = false; g.hulk = true; g.hp = g.maxHp = b.heroic ? 2600 : 3400; b.objectives[1].owner = 0; b.say('gallow', 'You are… not shooting. Right. RIGHT. Nobody tell my mother.');
      const at = [b.near(b.roadAt(0.1), 90), b.near(b.roadAt(0.07), 90), b.near(b.roadAt(0.13), 110)]; at.forEach((p, i) => { const q = b.open(p.x, p.z, 6) ? p : b.roadAt(0.06 + i * 0.03), u = b.spawn('octopus', 1, q, 0); u.ai.hold = b.unitPos(u); b.objectives.push({ name: `Gun ${i + 1}`, pos: b.unitPos(u), r: 8, owner: 1, cap: 1, kind: 'battery', unit: u }); });
      b.event('info', b.unitPos(g), 'His own guns are turning on him', true); b.waveT = 14; b.wave = 0;
    }
  } else if (b.phase === 3 && g) {
    b.tickOff(); b.waveT -= dt; if (b.waveT <= 0 && b.wave < 5) { b.wave++; b.waveT = 34; wave(b, b.wave % 2 ? ['crab', 'crab'] : ['crab', 'squid'], b.roadAt(0.2), 60); b.reinforce(3);
      const L: [string, string][] = [['gallow', 'Those are MY guns. They are shelling me for sitting down.'], [VOICE, 'Ask him what the line is for. Somebody told him once: it keeps the light safe.'], [VOICE, 'And the light keeps the sea in your streets. We would like it to go home. That is all we ever chalked.'], ['gallow', 'She has a point, the tide woman. I do not LIKE it.'], [VOICE, 'We won’t fight you for the lamps. Only look, one night, at what they hold down.']]; const q = L[b.wave - 1]; if (q) b.say(q[0], q[1]); }
    if (!g.alive && b.mercy === 'spared') { b.mercy = 'lost'; b.event('info', b.unitPos(g), 'Gallow’s crab is hit. The crew is out, running.', true); b.say('gallow', 'All four out! ALL FOUR! Leave the crab! Leave it!'); }
    if (b.objectives.every((o) => o.owner === 0)) b.end(true);
  } else if (b.phase === 4) {
    b.waveT -= dt; if (b.waveT <= 0 && b.wave < 3) { b.wave++; b.waveT = 30; wave(b, b.wave === 3 ? ['crab', 'crab', 'squid', 'eel'] : ['crab', 'crab', 'crab'], b.wave === 2 ? b.edge(new THREE.Vector3(v.x, 0, v.z), 1.2, 420) : b.roadAt(0.06), 60); if (b.wave === 1) b.say(VOICE, 'We were going to say something to you. It doesn’t matter now.'); if (b.wave === 2) b.say('Dab', 'They’re not in any order. They’re just coming.'); b.reinforce(3); }
    if (b.wave >= 3 && !left) b.end(true);
  }
}
function sink(b: Battle3D) { b.phase = 4; b.mercy = 'sunk'; b.objectives[1].owner = 0; b.wave = 0; b.waveT = 6; b.event('info', b.unitPos(b.player), 'He had struck his flag', true); b.say('Squint', '…I had my eye on the flag. I thought you did.'); }

/** where along the line the train is, and what it does to anyone in range */
function stepTrain(b: Battle3D, dt: number) {
  const eng = b.cars[0], L = b.line, at = (s: number) => { const f = Math.max(0, Math.min(L.length - 1.001, s / 2)), i = Math.floor(f), k = f - i, p = L[i], q = L[i + 1] ?? p; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] as [number, number]; };
  // it slows for a halt, for a broken line, and for a tank standing on the rails
  let stop = false; if (b.trainWait > 0) { b.trainWait -= dt; stop = true; }
  if (b.halts.length && b.trainS > b.halts[0]) { b.halts.shift(); b.trainWait = 26; b.event('info', eng.pos, 'The train has stopped for water', true); }
  for (const c of b.cuts) if (!c.done && c.s > b.trainS && c.s - b.trainS < 26) { c.done = true; b.trainWait = 26; b.event('info', eng.pos, 'The line is broken: they are mending it', true); b.say('Morse', 'Hmmm! They’ve stopped. Twenty seconds, maybe.'); }
  const v = stop || !eng.alive ? 0 : 5.4 + 3 * (eng.hp / eng.maxHp); b.trainV += Math.max(-2.2 * dt, Math.min(0.9 * dt, v - b.trainV)); b.trainS += b.trainV * dt;
  let loose = false; b.cars.forEach((c, i) => {
    if (!c.alive || loose) { if (c.car!.on) { c.car!.on = false; if (c.alive && i) b.event('info', c.pos, 'Wagons cut loose', true); } loose = true; } if (!c.car!.on && i) return;
    const [x, z] = at(b.trainS - i * 10.9 + 4), [x2, z2] = at(b.trainS - i * 10.9 - 4), mx = (x + x2) / 2, mz = (z + z2) / 2, y1 = railY(b.T, x, z), y2 = railY(b.T, x2, z2), y = (y1 + y2) / 2 + 0.42, h = Math.atan2(x - x2, z - z2), pitch = -Math.atan2(y1 - y2, 8);
    c.obj.position.set(mx, y, mz); c.obj.rotation.set(pitch, h, 0, 'YXZ'); c.pos.set(mx, y + 1.6, mz); c.body.position.set(mx, y + 1.8, mz); c.body.quaternion.setFromEuler(pitch, h, 0, 'YXZ'); c.body.velocity.set(Math.sin(h) * b.trainV, 0, Math.cos(h) * b.trainV); c.body.aabbNeedsUpdate = true;
    if (Math.max(Math.abs(mx), Math.abs(mz)) > HALF - 60) return; const K = c.car!; if (K.turret && c.alive) { K.cd -= dt; b.carGun(c, h, dt); }
  });
  if (b.trainV > 1 && Math.random() < dt * 7 && eng.alive) b.fx.column(eng.pos.clone().add(new THREE.Vector3(Math.sin(eng.obj.rotation.y) * 3.9, 3, Math.cos(eng.obj.rotation.y) * 3.9)), 0.42);
  // a tank on the rails is not there for long
  if (b.trainV > 2) for (const u of b.units) if (u.alive && !u.parked && b.unitPos(u).distanceTo(eng.pos.clone().add(new THREE.Vector3(Math.sin(eng.obj.rotation.y) * 6, 0, Math.cos(eng.obj.rotation.y) * 6))) < 4.2) { b.damage(u, 700, null, eng.pos.clone()); u.body.chassis.velocity.x += Math.cos(eng.obj.rotation.y) * 9; u.body.chassis.velocity.z -= Math.sin(eng.obj.rotation.y) * 9; u.body.chassis.velocity.y += 3; eng.hp -= 200; }
}
/** a blast near the rails breaks the line */
export function cutLine(b: Battle3D, x: number, z: number, r: number) { if (!b.line.length || distToPolyline(x, z, b.T.rail).d > r) return; let best = 1e9, s = 0; b.line.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best) { best = d; s = i * 2; } }); if (s > b.trainS + 8 && !b.cuts.some((c) => !c.done && Math.abs(c.s - s) < 40)) { b.cuts.push({ s, done: false }); b.event('cap', new THREE.Vector3(x, b.groundY(x, z), z), 'The line is cut', true); } }

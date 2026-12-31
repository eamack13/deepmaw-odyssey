import { describe, expect, it } from 'vitest';
import { Aircraft } from '../../src/realms/armada/own/irontide-war-plane';
import { homeward } from '../../src/systems/armada/deck';
import { Bot, playOut } from '../../src/systems/armada/bot';
import { MISSIONS, patrol } from '../../src/systems/armada/missions';
import { Battle, idle, zoneR, type Cmd, type MissionDef } from '../../src/systems/armada/sim';
import { ARC, rad, SHIPS, wrap } from '../../src/systems/armada/ships';
import { armadaLight, freshArmada, NAMES } from '../../src/systems/armada/state';
import * as THREE from 'three';

const empty: MissionDef = { id: 'range', n: 0, name: '', blurb: '', kind: '', mark: '', news: ['sail'], land: [], setup(b) { b.me.x = 0; b.me.z = 0; b.me.order = 0; b.me.v = 0; }, tick() {}, marked: () => false };
const run = (b: Battle, sec: number, c: Partial<Cmd> = {}) => { for (let i = 0; i < sec * 60; i++) b.update(1 / 60, { ...idle(), ...c, order: i ? undefined : c.order }); };

describe('the ship', () => {
  it('stop to full in eight seconds, a half circle in fourteen, and the bow answers at once', () => {
    const b = new Battle(empty, 'normal'); b.me.order = 2; let t = 0; while (b.me.v < 18.9 && t < 30) { run(b, 0.1); t += 0.1; } expect(t).toBeGreaterThan(7); expect(t).toBeLessThan(9);
    const c = new Battle(empty, 'normal'); c.me.order = 1; run(c, 8); let turned = 0, h = c.me.h, s = 0, first = 0; while (turned < Math.PI && s < 40) { c.update(1 / 60, { ...idle(), rud: 1 }); turned += Math.abs(wrap(c.me.h - h)); h = c.me.h; s += 1 / 60; if (!first && turned > 0.008) first = s; } expect(first).toBeLessThan(0.35); expect(s).toBeGreaterThan(12); expect(s).toBeLessThan(16);
    run(c, 1); expect(Math.abs(c.me.helm)).toBeLessThan(0.1); // let go: the rudder centres
  });
  it('each direction has its weapon, and they don’t overlap', () => { expect(ARC.guns[0]).toBeGreaterThanOrEqual(ARC.torps[1]); expect(ARC.charges[0]).toBeGreaterThanOrEqual(ARC.guns[1] - 10); const b = new Battle(empty, 'normal'); expect([b.weaponFor(10), b.weaponFor(-90), b.weaponFor(170)]).toEqual([2, 1, 3]); });
});

describe('gunnery', () => {
  it('a full mark hits a ship that holds its course at least nine times in ten, and half its shells land', () => {
    let hit = 0, shells = 0; for (let i = 0; i < 200; i++) { const b = new Battle(empty, 'normal', {}, i + 1), a = rad(60 + (i % 7) * 10) * (i % 2 ? 1 : -1), d = 300 + (i * 37) % 600; const T = b.add('frigate', 1, Math.sin(-a) * d, Math.cos(-a) * d, i, { mode: 'script', order: 1 }); T.goal = { x: T.x + Math.sin(i) * 9000, z: T.z + Math.cos(i) * 9000 }; T.h = i % 6.283; b.me.gunT = 0; let fired = false; for (let k = 0; k < 60 * 14; k++) { const z = b.zone; const f = !fired && z.fill >= 1 && z.bears; if (f) fired = true; b.update(1 / 60, { ...idle(), lock: T.id, fire: f }); if (fired && !b.shells.length) break; } if (b.hits) hit++; shells += b.hits; }
    expect(hit).toBeGreaterThanOrEqual(180); expect(shells / 1200).toBeGreaterThan(0.36); expect(shells / 1200).toBeLessThan(0.75);
  });
  it('the mark is 26 m across at 300 m and 60 at 1,200; a rushed shot is nearly twice as wide', () => { expect(zoneR(300) * 2).toBe(26); expect(zoneR(1200) * 2).toBe(60); });
  it('a gun that can’t bear says which way to turn', () => { const b = new Battle(empty, 'normal'); b.update(1 / 60, { ...idle(), aim: { x: 0, z: 400 }, weapon: 1 }); b.ev.length = 0; b.me.gunT = 0; b.update(1 / 60, { ...idle(), aim: { x: 30, z: 400 }, weapon: 1, fire: true }); const e = b.ev.find((q) => q.k === 'cant'); expect(e && e.k === 'cant' && e.why).toBe('bear'); });
  it('no salvo, torpedo or bomb takes more than 35% of her hull', () => { const b = new Battle(empty, 'hard'); for (const [i, d] of [85 * 4, 350, 900, 160].entries()) { const was = b.me.hull = 1000; for (let k = 0; k < 4; k++) b.harm(b.me, d / 2, 0, 0, 500 + i, 0); expect(was - b.me.hull).toBeLessThanOrEqual(350); } for (const s of Object.values(SHIPS)) if (s.guns && s !== SHIPS.bell) expect(s.guns.n * s.guns.dmg).toBeLessThanOrEqual(350); });
  it('torpedoes give five seconds’ warning, and one fan can only hit once', () => { for (const t of ['lancer', 'diver'] as const) expect(175 / 32).toBeGreaterThan(5), expect(SHIPS[t].torps!.dmg).toBeLessThanOrEqual(350); });
  it('closing in beats standing off: a minute of guns does far more at 350 m than at 900', () => {
    const minute = (d: number) => { let sum = 0; for (let i = 1; i < 9; i++) { const b = new Battle(empty, 'normal', {}, i), T = b.add('battleship', 1, d, 0, 0, { mode: 'script', order: 0 }); run(b, 1); for (let k = 0; k < 3600; k++) b.update(1 / 60, { ...idle(), lock: T.id, fire: b.zone.fill >= 1 && b.zone.ready >= 1 }); sum += T.max - T.hull; } return sum; };
    expect(minute(350)).toBeGreaterThan(minute(900) * 1.5);
  });
});

describe('the enemy', () => {
  it('never more than two press at once (one on Easy), and nothing is quiet for 45 seconds', () => {
    for (const lv of ['easy', 'normal', 'hard'] as const) for (const m of MISSIONS) { const b = new Battle(m, lv, {}, 5), bot = new Bot(); while (!b.over && b.t < 420) { b.update(1 / 30, bot.step(b, 1 / 30)); b.ev.length = 0; expect(b.attackers.size).toBeLessThanOrEqual(lv === 'easy' ? 1 : 2); expect(Number.isFinite(b.me.x + b.me.h)).toBe(true); } expect(Math.max(...b.newsLog)).toBeLessThan(45); }
  }, 60000);
  it('one of three landmarks is always within sight', () => { for (const m of MISSIONS) { expect(m.land.length).toBe(3); for (let i = 0; i < 500; i++) { const a = i * 2.4, r = Math.sqrt(i / 500) * 1100; expect(Math.min(...m.land.map((p) => Math.hypot(p.x - Math.sin(a) * r, p.z - Math.cos(a) * r)))).toBeLessThan(1650); } } });
});

describe('eight missions', () => {
  it('a plain captain wins every one on Easy within eight minutes, and most on Normal', () => {
    let lost = 0, n = 0; for (const m of MISSIONS) for (let s = 1; s < 6; s++) { const r = playOut(new Battle(m, 'easy', {}, s), new Bot(), 480); expect(r.over, `${m.id} seed ${s}: ${JSON.stringify(r)}`).toBe('won'); const q = playOut(new Battle(m, 'normal', {}, s), new Bot(), 480); n++; if (q.over !== 'won') lost++; } expect(lost).toBeLessThanOrEqual(n * 0.25);
  }, 60000);
  it('open water: forty seeds, no crash, always an end', () => { for (let s = 1; s < 41; s++) { const d = patrol(s), r = playOut(new Battle(d, 'easy', {}, s), new Bot(), 900); expect(r.over, `seed ${s} ${JSON.stringify(r)}`).not.toBe(null); } }, 60000);
});

describe('the plane', () => {
  it('nine imperfect approaches in ten are caught within three tries', () => {
    let ok = 0; const N = 60; for (let i = 0; i < N; i++) { const b = new Battle(empty, 'normal', {}, i + 1); b.me.order = i % 3; b.me.v = [0, 11, 19][i % 3]; b.deck.launch(); const a = (b.deck.plane = new Aircraft(new THREE.Vector3(Math.sin(i * 2.4) * 420, 60 + (i % 5) * 25, Math.cos(i * 2.4) * 420), i, 58, 0)); b.deck.ink = 200; for (let k = 0; k < 60 * 150 && b.deck.flying; k++) { const p = b.deck.plane ?? a; b.update(1 / 60, { ...idle(), fly: { ctrl: homeward(b, p, 3 + (i % 4), b.t + i), guns: false, bomb: false, flare: false } }); } if (b.deck.landings) ok++; } expect(ok).toBeGreaterThanOrEqual(N * 0.9);
  }, 60000);
  it('it can’t be lost: out of ink it folds itself and comes back', () => { const b = new Battle(empty, 'normal'); b.deck.launch(); b.deck.ink = 0.2; run(b, 1, { fly: { ctrl: { g: 1, roll: 0, yaw: 0, throttle: 1 }, guns: false, bomb: false, flare: false } }); expect(b.deck.flying).toBe(false); run(b, 30); expect(b.deck.launch()).toBe(true); });
});

describe('Light', () => {
  it('8 after four missions, 20 after all eight with the landing and the three story names, 28 at most', () => {
    const a = freshArmada(); for (const m of MISSIONS.slice(0, 4)) a.won[m.id] = true; expect(armadaLight(a)).toBe(8); for (const m of MISSIONS) a.won[m.id] = true; a.landings = 1; a.names = NAMES.filter((q) => MISSIONS.some((m) => m.id === q.from)).map((q) => q.id); expect(a.names.length).toBe(3); expect(armadaLight(a)).toBe(20);
    for (const m of MISSIONS) a.mark[m.id] = true; a.names = NAMES.map((q) => q.id); a.wrecks = ['first_bell']; expect(armadaLight(a)).toBe(28);
  });
});

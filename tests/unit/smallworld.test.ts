import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { flyTo } from '../../src/realms/smallworld/own/irontide-war-plane';
import { Frame, from, ground, grid, gridAt, LANDS, landAt, N, place, R, Walker } from '../../src/systems/smallworld/ball';
import { DAYS, freeDay, lapPlan, planFor } from '../../src/systems/smallworld/days';
import { ERRAND } from '../../src/systems/smallworld/map';
import { Ace, Flyer, FLOWER, sees, Sky, still } from '../../src/systems/smallworld/sky';
import { LETTERS, nextLetter } from '../../src/story/letters';
import { ledgerNames, NAMES_BEFORE } from '../../src/story/chapter12';
import { freshState } from '../../src/state/gamestate';
import { BUILDINGS, ERRANDS, freshSmall, smallLight } from '../../src/systems/smallworld/state';

const DT = 1 / 60, days = DAYS.filter((d) => d.kind === 'air');
const play = (id: string, level: 'easy' | 'normal' | 'hard' = 'easy', seed = 1, max = 420) => { const d = DAYS.find((q) => q.id === id)!, S = new Sky(planFor(d, freshSmall(), level), FLOWER, undefined, seed), A = new Ace(S); let t = 0, worst = 0; while (!S.over && t < max) { S.update(DT, A.step(DT)); S.ev.length = 0; worst = Math.max(worst, S.live.filter((r) => r.mode === 'chase').length); t += DT; } return { S, t, worst }; };

describe('the ball', () => {
  it('a full lap comes home: within 3 m and 2 degrees, over both poles too', () => { for (const start of [from(40, 0), from(0, 90), from(89.9, 10)]) for (const a of [0, 0.7, Math.PI / 2, 3]) { const f = new Frame(start), g = f.clone(), n = 4000, d = (2 * Math.PI * R) / n; for (let i = 0; i < n; i++) f.glide(Math.sin(a) * d, Math.cos(a) * d); expect(f.dist(start)).toBeLessThan(0.05); expect(f.q.angleTo(g.q)).toBeLessThan(0.01); } });
  it('flying level for a lap takes about two minutes and comes home', () => { const w = new Flyer(FLOWER, 45, 7.1), q0 = w.f.clone(); let t = 0, away = false; while (t < 200) { const c = flyTo(w.a, new THREE.Vector3(0, (45 - w.h) * 0.05, 1).normalize(), Math.max(0, Math.min(1, 0.4 + (57 - w.a.speed) * 0.1))); w.move(DT, c); t += DT; const d = w.f.dist(FLOWER); if (d > 100) away = true; if (away && d < 1.5) break; } expect(t).toBeGreaterThan(105); expect(t).toBeLessThan(130); expect(w.f.q.angleTo(q0.q)).toBeLessThan(0.035 * 2); });
  it('feet stand on exactly the ground that is drawn', () => { const G = grid(); const o = new THREE.Vector3(); for (let f = 0; f < 6; f++) for (let k = 0; k < 40; k++) { const i = (k * 7) % N, j = (k * 13) % N; gridAt(f, i, j, o); expect(ground(o)).toBeCloseTo(G[f][j * (N + 1) + i], 2); } });
  it('there is land where the map says, sea between, and nothing too steep to climb', () => { for (const l of LANDS) { expect(ground(l.n)).toBeGreaterThan(0.2); expect(landAt(l.n).id).toBe(l.id); } let sea = 0, n = 0, top = 0; const o = new THREE.Vector3(); for (let f = 0; f < 6; f++) for (let i = 0; i <= N; i += 3) for (let j = 0; j <= N; j += 3) { const h = ground(gridAt(f, i, j, o)); n++; if (h < 0) sea++; top = Math.max(top, h); expect(h).toBeGreaterThan(-1); } expect(sea / n).toBeGreaterThan(0.45); expect(sea / n).toBeLessThan(0.8); expect(top).toBeLessThan(9); expect(top).toBeGreaterThan(4); });
  it('you can walk straight round it, across both poles, without turning', () => { const w = new Walker(from(80, 0), [], from(90, 0)); const q = w.f.clone(); let t = 0, away = false; while (t < 400) { w.step(DT, 0, 1, false); t += DT; const d = w.f.dist(q.up()); if (d > 100) away = true; if (away && d < 1) break; } expect(t).toBeLessThan(190); expect(w.f.q.angleTo(q.q)).toBeLessThan(0.03); });
  it('nothing you can walk into holds you', () => { const at = place('hill', 0, 6), w = new Walker(place('hill', 0, 0), [{ n: at, r: 1, h: 5 }], at); for (let i = 0; i < 60 * 6; i++) w.step(DT, 0.05, 1, false); expect(w.f.dist(FLOWER)).toBeGreaterThan(8); });
});
describe('the air', () => {
  it('nobody sees through a planet', () => { const a = new Frame(from(0, 0)); expect(sees(a, 10, new Frame(from(0, 30)), 10)).toBe(true); expect(sees(a, 10, new Frame(from(0, 100)), 10)).toBe(false); });
  for (const d of days) it(`${d.name}: an ordinary pilot gets there on Easy`, () => { const w = [1, 2, 3].map((s) => play(d.id, 'easy', s)); console.log(d.id, w.map((q) => `${q.S.over || '...'} ${Math.round(q.t)}s glow ${q.S.glow} hearts ${q.S.hearts} score ${q.S.score} shots ${q.S.shotsFired}/${q.S.hits}`).join(' | ')); expect(w.filter((q) => q.S.over === 'won').length).toBeGreaterThanOrEqual(2); for (const q of w) expect(q.worst).toBeLessThanOrEqual(2); });
  it('the Unsent never turns into a chase without an end: opened within four minutes, every time', () => { for (let seed = 1; seed <= 14; seed++) { const w = play('unsent', 'normal', seed); expect(w.S.over, `seed ${seed}`).toBe('won'); expect(w.t).toBeLessThan(240); } });
  it('left alone, the flower goes dark, and calm never lets it', () => { const run = (level: 'easy' | 'calm') => { const S = new Sky(planFor(DAYS[0], freshSmall(), level), FLOWER); S.me.a.pos.y = 60 * 8; for (let i = 0; i < 60 * 240 && !S.over; i++) S.update(DT, still()); return S; }; expect(run('easy').glow).toBeLessThan(6); expect(run('calm').over).toBe(''); });
  it('a lap can be flown in under 100 seconds, with the throttle open', () => { const S = new Sky(lapPlan(freshSmall(), 'easy'), FLOWER), A = new Ace(S); while (!S.over && S.t < 200) { const k = A.step(DT); k.boost = true; S.update(DT, k); } expect(S.over).toBe('won'); expect(S.lap).toBeLessThan(100); expect(S.lap).toBeGreaterThan(40); });
  it('free days grow, and stop growing', () => { const s = freshSmall(); s.bells = 2; const a = freeDay(s).raiders!.length; for (const d of DAYS) s.days[d.id] = true; s.bells = 500; const b = freeDay(s); expect(a).toBeLessThan(6); expect(b.raiders!.length).toBeLessThanOrEqual(14); });
});
describe('the Light', () => {
  it('Lamp XI after four days and two buildings, Lamp XII after all ten and five; 28 at most', () => { const s = freshSmall(); for (const d of DAYS.slice(0, 4)) s.days[d.id] = true; s.built.lamp = s.built.chair = true; expect(smallLight(s)).toBe(8); for (const d of DAYS) s.days[d.id] = true; for (const b of BUILDINGS.slice(0, 5)) s.built[b.id] = true; expect(smallLight(s)).toBe(20); for (const b of BUILDINGS) s.built[b.id] = true; for (const e of ERRANDS) s.lands[e] = true; s.bestLap = 80; expect(smallLight(s)).toBe(28); });
});

describe('letters, errands and the Ledger', () => {
  it('no letter comes twice until all of them have been read', () => { const s = freshSmall(), seen = new Set<number>(); for (let i = 0; i < LETTERS.length; i++) { const n = nextLetter(s.letters); expect(seen.has(n)).toBe(false); seen.add(n); s.letters.push(String(n)); } expect(seen.size).toBe(LETTERS.length); expect(LETTERS[nextLetter(s.letters)]).toBeTruthy(); });
  it('every errand has three things on its own land, and a place to take them', () => { expect(ERRAND.map((e) => e.land).sort()).toEqual([...ERRANDS].sort()); for (const e of ERRAND) { expect(e.things.length).toBe(3); for (const [x, z] of [...e.things, e.goal]) { const n = place(e.land, x, z); expect(landAt(n).id).toBe(e.land); expect(ground(n)).toBeGreaterThan(0); } } });
  it('the Ledger keeps every name that has been signed, and the last one is yours', () => { const s = freshState(); expect(ledgerNames(s).slice(0, NAMES_BEFORE.length)).toEqual(NAMES_BEFORE); s.ledger = ['Ada']; expect(ledgerNames(s).at(-1)).toBe('Ada'); expect(ledgerNames(s, true)).toEqual(NAMES_BEFORE); s.ledger.push('Bo'); expect(ledgerNames(s, true).at(-1)).toBe('Ada'); });
});

import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { bestSpot, cover, weigh, type Query } from '../../src/realms/irontide/war/ai/positions';
import { GUNS_ON_PLAYER, handOut, type Hand } from '../../src/realms/irontide/war/ai/commander';
import { Nav } from '../../src/realms/irontide/war/ai/nav';
import { N, HALF, type Terrain } from '../../src/realms/irontide/war/terrain';

/** flat ground with one ridge 2.2 m high running along x at z = 0 */
const land = (ridge: number) => { const h = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const z = -HALF + (j / (N - 1)) * HALF * 2; h[j * N + i] = 10 + ridge * Math.max(0, 1 - Math.abs(z) / 22); } return { h, waterY: 0, forest: new Float32Array(0), splat: new Uint8Array(N * N * 4), road: [[900, 900], [901, 901]], river: [], bridges: [], villages: [], beyond: () => 10 } as unknown as Terrain; };
const ask = (T: Terrain, o: Partial<Query> = {}): Query => { let k = 0; return { T, nav: new Nav(T), walls: [], me: new THREE.Vector3(0, 10, 40), hgt: 2.6, team: 1, foe: { pos: new THREE.Vector3(0, 10, -150), fx: 0, fz: 1 }, more: [], mates: [], range: 190, side: 0, anchor: null, leash: 0, sore: [], gun: null, now: null, rnd: () => ((k += 0.618) % 1), ...o }; };
const hand = (id: number, kind: string, d: number, o: Partial<Hand> = {}): Hand => ({ id, kind, d, holds: false, ready: false, hurt: false, job: 'reserve', onPlayer: false, ...o });

describe('choosing ground', () => {
  it('a crew prefers a place with a shot, and one where a ridge hides the hull', () => { const q = ask(land(2.2)), open = weigh(q, 0, -60), low = weigh(q, 0, 12); expect(open.shot).toBe(true); expect(low.shot).toBe(true); expect(low.low).toBe(true); expect(low.score).toBeGreaterThan(open.score); });
  it('it knows where to back into out of sight', () => { const q = ask(land(9)), c = cover(q, 0, 3); expect(c).not.toBeNull(); expect(c![1]).toBeGreaterThan(3); expect(cover(ask(land(0)), 0, 3)).toBeNull(); });
  it('it keeps off its friends, out of your line of fire, and away from where it was hit', () => {
    const T = land(0), at = (o: Partial<Query>) => weigh(ask(T, o), 0, 40).score, plain = at({}); expect(at({ mates: [{ x: 5, z: 40 }] })).toBeLessThan(plain - 20); expect(at({ gun: { x: 0, z: 120, dx: 0, dz: -1 } })).toBeLessThan(plain - 30); expect(at({ sore: [{ x: 0, z: 40 }] })).toBeLessThan(plain - 15); expect(at({ more: [new THREE.Vector3(200, 10, 40)] })).toBeLessThan(plain - 8);
  });
  it('one sent round goes for the side, one told to hold does not stray, and one in trouble gets out of sight', () => {
    const f = bestSpot(ask(land(0), { side: 2.4, me: new THREE.Vector3(90, 10, -80), range: 90 })); expect((f.z + 150) / Math.hypot(f.x, f.z + 150)).toBeLessThan(0.7); const h = bestSpot(ask(land(0), { anchor: { x: 0, z: 40 }, leash: 50 })); expect(Math.hypot(h.x, h.z - 40)).toBeLessThanOrEqual(50.1); const c = bestSpot(ask(land(9), { me: new THREE.Vector3(0, 10, -20), cower: true })); expect(c.shot).toBe(false);
  });
});
describe('fighting as a team', () => {
  it('nobody goes round until somebody is shooting; then the quick ones do, two at most', () => {
    const L = [hand(1, 'squid', 200), hand(2, 'crab', 220), hand(3, 'crab', 230), hand(4, 'crab', 240), hand(5, 'eel', 300)]; expect([...handOut(L).values()]).not.toContain('flank'); L[0].ready = true; const J = handOut(L), f = [...J].filter(([, j]) => j === 'flank').map(([i]) => i); expect(f.length).toBe(2); expect(f).not.toContain(1); expect(f).not.toContain(5); expect(J.get(5)).toBe('base');
  });
  it('those with ground to hold hold it, the far ones wait, a hurt one is not sent round, and one alone just fights', () => { const J = handOut([hand(1, 'crab', 100, { holds: true, ready: true }), hand(2, 'crab', 900), hand(3, 'crab', 150, { hurt: true }), hand(4, 'squid', 160)]); expect(J.get(1)).toBe('hold'); expect(J.get(2)).toBe('reserve'); expect(J.get(3)).not.toBe('flank'); expect(handOut([hand(1, 'crab', 100, { ready: true })]).get(1)).toBe('base'); });
  it('two, three or four guns on you at once', () => expect(GUNS_ON_PLAYER).toEqual([2, 3, 4]));
});

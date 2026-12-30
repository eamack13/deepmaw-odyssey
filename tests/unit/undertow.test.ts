import { describe, expect, it } from 'vitest';
import { AREAS, BACK, STEP, roomAt, roomOf, type AreaId, type Dir, type DoorKind, type RoomDef, type Tool } from '../../src/systems/undertow/maps';

const all = Object.values(AREAS).flatMap((a) => a.rooms.map((r) => ({ a: a.id, r })));
const SOLID = new Set(['#', 'D', 'P', 'T', 'S', 'e', 'B', 'H']);
const DOOR: Record<Dir, [number, number][]> = { n: [[7, 0], [8, 0]], s: [[7, 6], [8, 6]], w: [[0, 3]], e: [[15, 3]] };
/** where you can get to inside a room, from a place, with these tools. Pegs count as passable: a crystal is always in reach. */
function walk(r: RoomDef, from: [number, number][], T: Set<Tool>) {
  const seen = new Set<string>(), Q = from.slice(), at = (x: number, y: number) => r.plan[y]?.[x] ?? '#', floor = (x: number, y: number) => { const c = at(x, y); if (SOLID.has(c) || c === '~') return false; if (c === 'G') return T.has('bell'); if (c === 'W') return T.has('lamp'); if (/[1-9]/.test(c)) { const k = r.put![c].k; return !['chest', 'sign', 'npc', 'statue', 'stone', 'coat'].includes(k); } return true; };
  while (Q.length) { const [x, y] = Q.pop()!, k = x + ',' + y; if (seen.has(k) || !floor(x, y)) continue; seen.add(k); for (const [dx, dy] of Object.values(STEP)) { Q.push([x + dx, y + dy]); if (T.has('anchor')) for (let n = 1; n <= 7; n++) { const c = at(x + dx * n, y + dy * n); if (c === 'P' && n > 1) { Q.push([x + dx * (n - 1), y + dy * (n - 1)]); break; } if (c === '#' || c === 'D' || (/[1-9]/.test(c) && !floor(x + dx * n, y + dy * n))) break; } } }
  return seen;
}
const near = (seen: Set<string>, r: RoomDef, n: string) => { for (let y = 0; y < 7; y++) for (let x = 0; x < 16; x++) if (r.plan[y][x] === n) for (const [dx, dy] of [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]]) if (seen.has(`${x + dx},${y + dy}`)) return true; return false; };

describe('the Undertow’s rooms', () => {
  it('are drawn properly', () => { for (const { a, r } of all) { expect(r.plan.length, a + r.id).toBe(7); for (const l of r.plan) { expect(l.length, a + ' ' + r.id + ' ' + l).toBe(16); for (const c of l) expect('.,#~<>^vBHP_TWGSrl*"cunjehsmdD123456789').toContain(c); } for (const n of Object.keys(r.put ?? {})) expect(r.plan.join(''), a + r.id + n).toContain(n); for (const n of new Set(r.plan.join('').match(/[1-9]/g) ?? [])) expect(Object.keys(r.put ?? {}), a + r.id).toContain(n); } });
  it('have doors that agree from both sides', () => { for (const { a, r } of all) for (const [d, k] of Object.entries(r.doors) as [Dir, DoorKind][]) { const o = roomAt(a, r.at[0] + STEP[d][0], r.at[1] + STEP[d][1]); expect(o, `${a} ${r.id} ${d}`).toBeTruthy(); expect(o!.doors[BACK[d]], `${a} ${r.id} ${d}`).toBe(k); for (const [x, y] of DOOR[d]) expect('.,"cj12<>^vW', `${a} ${r.id} ${d} blocked by ${r.plan[y][x]}`).toContain(r.plan[y][x]); } });
  it('can all be finished: no tool is behind the thing it opens', () => {
    const tools = new Set<Tool>(), got = new Set<string>(), keys: Record<string, number> = {}, great = new Set<string>(), opened = new Set<string>(), solved = new Set<string>(); let weights = 0, bell = false;
    const reach = new Map<string, Set<string>>(), enter = (a: AreaId, id: string, from: [number, number][]) => { const k = a + ':' + id, r = roomOf(a, id), s = reach.get(k) ?? new Set<string>(); const n = walk(r, [...from, ...[...s].map((q) => q.split(',').map(Number) as [number, number])], tools); const grew = n.size > s.size; reach.set(k, n); return grew; };
    enter('cistern', 'drain', [[7, 3]]); for (let go = true, guard = 0; go && guard < 400; guard++) {
      go = false; for (const [k, s] of [...reach]) {
        const [a, id] = k.split(':') as [AreaId, string], r = roomOf(a, id); if (enter(a, id, [])) go = true;
        if (r.solve && !solved.has(k)) { const c = r.plan.join(''), ok = r.solve === 'foes' ? !c.includes('h') || tools.has('bell') : r.solve === 'torches' ? tools.has('lamp') : r.solve === 'stones' ? tools.has('bell') : r.solve === 'plates' ? !c.includes('H') || tools.has('anchor') : { sluice: true, choir: tools.has('anchor'), kelp: tools.has('lamp'), wreck: tools.size === 3, cistern: false }[a]; if (ok) { solved.add(k); go = true; } }
        for (const [n, t] of Object.entries(r.put ?? {})) { const g = k + n; if (got.has(g) || !near(s, r, n)) continue; if (t.k === 'chest' && (!t.when || solved.has(k))) { got.add(g); go = true; if (t.has === 'key') keys[a] = (keys[a] ?? 0) + 1; else if (t.has === 'bigkey') great.add(a); else if (t.has === 'bell' || t.has === 'anchor' || t.has === 'lamp') tools.add(t.has); } else if (t.k === 'weight' && solved.has(k)) { got.add(g); weights++; go = true; } else if (t.k === 'bell' && solved.has(k)) { got.add(g); bell = true; } else if (t.k === 'stairs') { const to = roomOf(t.to, t.room), e = Object.entries(to.put!).find(([, q]) => q.k === 'stairs')!, spots: [number, number][] = []; to.plan.forEach((l, y) => [...l].forEach((c, x) => { if (c === e[0]) spots.push([x, y]); })); if (enter(t.to, t.room, spots)) go = true; } }
        for (const [d, kind] of Object.entries(r.doors) as [Dir, DoorKind][]) { if (!DOOR[d].some(([x, y]) => s.has(`${x},${y}`))) continue; const nx = roomAt(a, r.at[0] + STEP[d][0], r.at[1] + STEP[d][1])!, dk = [k, a + ':' + nx.id].sort().join('|'); if (kind === 'k' && !opened.has(dk)) { if (!(keys[a] > 0)) continue; keys[a]--; opened.add(dk); go = true; } if (kind === 'K' && !great.has(a)) continue; if (kind === 'g' && !tools.has('bell')) continue; if (kind === 't' && !tools.has('lamp')) continue; if (kind === 'W' && weights < 3) continue; if (kind === 's' && !solved.has(k) && !solved.has(a + ':' + nx.id)) continue; if (enter(a, nx.id, DOOR[BACK[d]])) go = true; }
      }
    }
    const missing = all.filter(({ a, r }) => !reach.has(a + ':' + r.id)).map(({ a, r }) => a + ':' + r.id), left = all.flatMap(({ a, r }) => Object.entries(r.put ?? {}).filter(([n, t]) => (t.k === 'chest' || t.k === 'weight') && !got.has(a + ':' + r.id + n)).map(([n]) => a + ':' + r.id + n)); expect({ missing, left, tools: [...tools], weights, bell }).toEqual({ missing: [], left: [], tools: ['bell', 'anchor', 'lamp'], weights: 3, bell: true });
  });
  it('hold no more locked doors than keys', () => { for (const a of Object.values(AREAS)) { const doors = a.rooms.reduce((n, r) => n + Object.values(r.doors).filter((k) => k === 'k').length, 0) / 2, keys = a.rooms.reduce((n, r) => n + Object.values(r.put ?? {}).filter((t) => t.k === 'chest' && t.has === 'key').length, 0); expect(keys, a.id).toBe(doors); } });
});

import { Under, still } from '../../src/systems/undertow/sim';
import { everything } from '../../src/systems/undertow/bot';
import { freshUnder, underLight } from '../../src/systems/undertow/state';
/** what the realm does with what the rules say */
export function answer(s: Under) { for (const e of s.ev.splice(0)) { if (e.k === 'stairs' && e.thing?.k === 'stairs') { s.go(e.thing.to, e.thing.room); s.held = false; } else if (e.k === 'home') s.held = false; else if (e.k === 'bell') { s.u.bell = true; s.held = false; } } }
describe('the Undertow, played', () => {
  it('can be finished by hand: every tool, weight, chest and the bell', () => {
    const u = freshUnder(), s = new Under(u), B = everything(s); let n = 0, hurts = 0; const by: Record<string, number> = {};
    try { for (; n < 60 * 3600; n++) { s.hp = s.max; const p = B.next(); if (p.done) break; s.update(1 / 60, p.value ?? still()); const h = s.ev.filter((e) => e.k === 'hurt').length; if (h) { hurts += h; by[s.room.id] = (by[s.room.id] ?? 0) + h; } answer(s); } } catch (e) { throw new Error(`${(e as Error).message} after ${(n / 60).toFixed(0)}s: tools ${u.tools} keys ${JSON.stringify(u.keys)} foes ${s.foes.map((f) => f.k + '/' + f.mode + '@' + f.x.toFixed() + ',' + f.y.toFixed())} blocks ${s.blocks.map((b) => b.x + ',' + b.y)} me ${s.x.toFixed()},${s.y.toFixed()} ${s.dir} pegs ${s.pegs}`); }
    console.log('the bell after', (n / 3600).toFixed(1), 'minutes,', hurts, 'knocks', JSON.stringify(by), 'falls', u.falls);
    expect(u.bell).toBe(true); expect(u.tools).toEqual(['bell', 'anchor', 'lamp']); expect(u.weights.length).toBe(4); expect(u.air).toBe(Object.values(AREAS).flatMap((a) => a.rooms).flatMap((r) => Object.values(r.put ?? {})).filter((t) => t.k === 'chest' && t.has === 'air').length); expect(underLight(u)).toBe(24);
  });
});

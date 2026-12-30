// Somebody who has played this before. Walks, fights and solves its way from the drain to the bell, by the same pad you have.
// Used by the tests (can it be finished?) and by the browser test (does it look right while it is?).
import { STEP, type Dir, type Tool } from './maps';
import { T, still, type Foe, type Pad, type Under } from './sim';

type Run = Generator<Pad, void, void>;
const DIRS: Dir[] = ['n', 's', 'e', 'w'], KEY = (x: number, y: number) => y * 20 + x;
const pad = (o: Partial<Pad> = {}): Pad => ({ ...still(), ...o });
const at = (s: Under): [number, number] => [Math.floor(s.x / T), Math.floor(s.y / T)];
const mid = (n: number) => (n + 0.5) * T;
interface Leg { x: number; y: number; hook?: Dir }
/** the way there, tile by tile, over gaps by anchor if it has one */
function way(s: Under, goal: (x: number, y: number) => boolean): Leg[] | null {
  const [sx, sy] = at(s), D = new Map<number, number>([[KEY(sx, sy), 0]]), from = new Map<number, { k: number; leg: Leg }>(), Q: { x: number; y: number; d: number }[] = [{ x: sx, y: sy, d: 0 }], ok = (x: number, y: number) => x >= 0 && y >= 0 && x < 20 && y < 11 && s.tile(mid(x), mid(y)) !== '~' && s.free(mid(x), mid(y));
  while (Q.length) { Q.sort((a, b) => b.d - a.d); const c = Q.pop()!, k = KEY(c.x, c.y); if (c.d > (D.get(k) ?? 1e9)) continue; if (goal(c.x, c.y)) { const out: Leg[] = []; let q = k; while (from.has(q)) { const f = from.get(q)!; out.unshift(f.leg); q = f.k; } return out; }
    const add = (x: number, y: number, w: number, leg: Leg) => { const n = KEY(x, y), d = c.d + w; if (d < (D.get(n) ?? 1e9)) { D.set(n, d); from.set(n, { k, leg }); Q.push({ x, y, d }); } };
    for (const d of DIRS) { const [dx, dy] = STEP[d], x = c.x + dx, y = c.y + dy; if (ok(x, y)) { const t = s.tile(mid(x), mid(y)), q = t >= '1' && t <= '9' ? s.thing(t) : undefined; add(x, y, 1 + ('<>^v'.includes(t) ? 40 : 0) + ((q?.k === 'stairs' || q?.k === 'home') && !goal(x, y) ? 1000 : 0), { x, y }); }
      if (s.u.tools.includes('anchor') && s.tile(mid(c.x), mid(c.y)) !== '#') for (let n = 1; n <= 7; n++) { const X = c.x + dx * n, Y = c.y + dy * n, t = s.tile(mid(X), mid(Y)); if (t === 'P') { if (n > 2 && ok(X - dx, Y - dy)) add(X - dx, Y - dy, 12, { x: X - dx, y: Y - dy, hook: d }); break; } if (s.wall(mid(X), mid(Y))) break; } } }
  return null;
}
const ONE = (s: Under, t?: Tool): Pad['tool'] => (t ? ((s.u.tools.indexOf(t) + 1) as Pad['tool']) : 0);
function* wait(n: number): Run { for (let i = 0; i < n; i++) yield pad(); }
function* face(s: Under, d: Dir): Run { for (let i = 0; i < 4 && s.dir !== d; i++) yield pad({ x: STEP[d][0], y: STEP[d][1] }); }
function* use(s: Under, d: Dir | null, t?: Tool): Run { if (t && s.u.tool !== t) yield pad({ tool: ONE(s, t) }); if (d) yield* face(s, d); yield pad({ use: true }); yield pad(); }
export function* walk(s: Under, goal: (x: number, y: number) => boolean, name = ''): Run {
  const room = s.room.id; for (let n = 0; n < 5000; n++) { while (s.slide || s.got) yield pad(); if (s.room.id !== room) return; const [x, y] = at(s); if (goal(x, y) && Math.abs(s.x - mid(x)) < 5 && Math.abs(s.y - mid(y)) < 5) return; const w = way(s, goal); if (!w) throw new Error(`no way in ${s.a}:${room} ${name} from ${x},${y}`);
    const L = w[0]; if (L?.hook) { yield* centre(s, x, y); yield* use(s, L.hook, 'anchor'); for (let i = 0; i < 200 && s.hook; i++) yield pad(); continue; } const X = L ? mid(L.x) : mid(x), Y = L ? mid(L.y) : mid(y), dx = X - s.x, dy = Y - s.y; if (L && Math.abs(L.x !== x ? dy : dx) > 3.5) yield L.x !== x ? pad({ y: Math.sign(dy) }) : pad({ x: Math.sign(dx) }); else yield pad({ x: Math.abs(dx) > 1.5 ? Math.sign(dx) : 0, y: Math.abs(dy) > 1.5 ? Math.sign(dy) : 0 }); }
  throw new Error(`walked for ever in ${s.a}:${room} ${name}`);
}
function* centre(s: Under, x: number, y: number): Run { for (let i = 0; i < 40 && (Math.abs(s.x - mid(x)) > 2 || Math.abs(s.y - mid(y)) > 2); i++) { const dx = mid(x) - s.x, dy = mid(y) - s.y, k = 0.5; yield pad({ x: Math.abs(dx) > 1.5 ? Math.sign(dx) * k : 0, y: Math.abs(dy) > 1.5 ? Math.sign(dy) * k : 0 }); } for (let i = 0; i < 12; i++) yield pad(); }
const OUT: Record<Dir, [number, number]> = { n: [9, 2], s: [9, 8], w: [2, 5], e: [17, 5] };
export function* door(s: Under, d: Dir): Run {
  const room = s.room.id, [ox, oy] = OUT[d]; yield* walk(s, (x, y) => (d === 'n' || d === 's' ? (x === 9 || x === 10) && y === oy : x === ox && y === oy), 'door ' + d); const q = s.doorAt(d); if (!q) throw new Error(`no door ${d} in ${s.a}:${room}`); if (!q.open) { const [dx, dy] = STEP[d]; for (let i = 0; i < 8; i++) yield pad({ x: dx, y: dy }); yield* use(s, d, q.kind === 'g' ? 'bell' : q.kind === 't' ? 'lamp' : undefined); yield* wait(40); if (!s.doorAt(d)!.open) throw new Error(`${s.a}:${room} door ${d} will not open`); }
  for (let i = 0; i < 400 && s.room.id === room; i++) yield pad({ x: STEP[d][0], y: STEP[d][1] }); if (s.room.id === room) throw new Error(`${s.a}:${room} could not leave by ${d}`); while (s.slide) yield pad();
}
/** next to a thing, facing it, and use it */
export function* thing(s: Under, c: string): Run { const cell: [number, number][] = []; s.g.forEach((l, y) => l.forEach((q, x) => { if (q === c) cell.push([x + 2, y + 2]); })); const beside = (x: number, y: number) => cell.find(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1); yield* walk(s, (x, y) => !!beside(x, y) && !cell.some(([a, b]) => a === x && b === y), 'thing ' + c); const [x, y] = at(s), q = beside(x, y)!, d = DIRS.find((k) => STEP[k][0] === q[0] - x && STEP[k][1] === q[1] - y)!; yield* use(s, d); while (s.got) yield pad(); }
export function* stairs(s: Under): Run { const a = s.a; yield* walk(s, (x, y) => { const c = s.tile(mid(x), mid(y)); return c >= '1' && s.thing(c)?.k === 'stairs'; }, 'stairs'); for (let i = 0; i < 60 && s.a === a; i++) yield pad(); }
export function* onto(s: Under, c: string): Run { yield* walk(s, (x, y) => s.tile(mid(x), mid(y)) === c, 'onto ' + c); yield* wait(3); while (s.got) yield pad(); }
function* hit(s: Under, f: Foe): Run { const dx = f.x - s.x, dy = f.y - s.y, d: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n'; yield* face(s, d); yield pad({ knife: true }); for (let i = 0; i < 20; i++) yield pad(); }
export function* fight(s: Under): Run {
  for (let n = 0; n < 4000 && !s.solved; n++) { const L = s.foes.filter((f) => f.k !== 'urchin' && f.k !== 'hole').sort((a, b) => Number(b.mode === 'sing') - Number(a.mode === 'sing') || Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)), f = L[0]; if (!f) { yield pad(); continue; } const d = Math.hypot(f.x - s.x, f.y - s.y);
    if (f.k === 'eel') { const tx = Math.floor(f.hx / T), ty = f.hy < 88 ? 4 : 6; yield* walk(s, (x, y) => x === tx && y === ty, 'eel'); if (f.mode === 'out') yield* hit(s, f); else yield pad(); continue; }
    if (f.k === 'choir' && f.mode !== 'sing') { yield pad(); continue; } if (f.k === 'husk' && f.stun <= 0 && f.shield && d < 60 && s.bellCd <= 0) yield* use(s, null, 'bell'); if (f.k === 'weaver' && s.u.tool !== 'lamp') yield pad({ tool: ONE(s, 'lamp') });
    if (d < f.r + 15) { if (f.k === 'weaver' && f.mode !== 'held') { yield* face(s, Math.abs(f.x - s.x) > Math.abs(f.y - s.y) ? (f.x > s.x ? 'e' : 'w') : f.y > s.y ? 's' : 'n'); yield pad(); } else yield* hit(s, f); continue; }
    if (s.slide) { yield pad(); continue; } const fx = Math.floor(f.x / T), fy = Math.floor(f.y / T), w = way(s, (x, y) => Math.abs(x - fx) + Math.abs(y - fy) <= 1), g = w?.[0]; if (g?.hook) { const [x, y] = at(s); yield* centre(s, x, y); yield* use(s, g.hook, 'anchor'); while (s.hook) yield pad(); continue; } const X = g ? mid(g.x) : f.x, Y = g ? mid(g.y) : f.y, dx = X - s.x, dy = Y - s.y; yield pad({ x: Math.abs(dx) > 2 ? Math.sign(dx) : 0, y: Math.abs(dy) > 2 ? Math.sign(dy) : 0 }); }
  if (!s.solved) throw new Error(`fought for ever in ${s.a}:${s.room.id}: ${s.foes.map((f) => f.k + f.mode + f.hp).join()}`);
}
const is = (X: number, Y: number) => (x: number, y: number) => x === X + 2 && y === Y + 2;
function* pushAt(s: Under, x: number, y: number, d: Dir, n: number): Run { yield* walk(s, is(x, y), 'push'); yield* centre(s, x + 2, y + 2); const [dx, dy] = STEP[d], x0 = s.x, y0 = s.y; for (let i = 0; i < 700 && Math.hypot(s.x - x0, s.y - y0) < n * T - 1; i++) yield pad({ x: dx, y: dy }); yield* wait(30); }
function* ringAt(s: Under, x: number, y: number): Run { yield* walk(s, is(x, y), 'ring'); yield* use(s, null, 'bell'); yield* wait(70); }
function* near(s: Under, c: string): Run { for (;;) { const cell: [number, number][] = []; s.g.forEach((l, y) => l.forEach((q, x) => { if (q === c && !s.lit.has(x + ',' + y)) cell.push([x + 2, y + 2]); })); if (!cell.length) return; const [cx, cy] = cell[0]; yield* walk(s, (x, y) => Math.abs(x - cx) + Math.abs(y - cy) === 1, 'near ' + c); yield* use(s, null, 'lamp'); yield* wait(4); } }
/** burn a way to it */
function* cutTo(s: Under, c: string): Run { for (let n = 0; n < 60; n++) { let cx = 0, cy = 0; s.g.forEach((l, y) => l.forEach((q, x) => { if (q === c) { cx = x + 2; cy = y + 2; } })); if (way(s, (x, y) => Math.abs(x - cx) + Math.abs(y - cy) === 1)) return; let best = 1e9, bx = 0, by = 0; for (let y = 2; y < 9; y++) for (let x = 2; x < 18; x++) { const w = way(s, (a, b) => a === x && b === y), D = Math.abs(x - cx) + Math.abs(y - cy); if (w && D < best) { best = D; bx = x; by = y; } } yield* walk(s, (x, y) => x === bx && y === by, 'burn'); yield* use(s, null, 'lamp'); yield* wait(6); } }
/** from the drain to the bell, every room and every chest */
export function* everything(s: Under): Run {
  const go = function* (p: string): Run { for (const c of p) yield* door(s, c as Dir); };
  yield* wait(30); yield* go('ee'); yield* stairs(s); yield* go('nw'); yield* fight(s); yield* thing(s, '1'); yield* go('n'); yield* pushAt(s, 4, 5, 'n', 3); yield* pushAt(s, 11, 5, 'n', 3); yield* thing(s, '1'); yield* go('see'); yield* fight(s); yield* go('e'); yield* thing(s, '1'); yield* go('s'); yield* ringAt(s, 7, 1); yield* thing(s, '1'); yield* thing(s, '2'); yield* go('nwn'); yield* ringAt(s, 12, 1); yield* ringAt(s, 3, 1); yield* ringAt(s, 8, 5); yield* thing(s, '4'); yield* go('swn'); yield* fight(s); yield* onto(s, '2'); yield* go('ss'); yield* stairs(s);
  yield* go('s'); yield* stairs(s); yield* go('es'); yield* thing(s, '1'); yield* go('nn'); yield* fight(s); yield* thing(s, '1'); yield* go('sen'); for (const [x, y] of [[6, 3], [10, 3]] as const) { yield* walk(s, is(x, y), 'crystal'); yield* face(s, 'n'); yield pad({ knife: true }); yield* wait(25); } yield* thing(s, '1'); yield* walk(s, is(14, 5), 'stay'); yield* walk(s, is(10, 3), 'back'); yield* walk(s, is(10, 3), 'back'); yield* go('');
  yield* face(s, 'n'); yield pad({ knife: true }); yield* wait(25); yield* go('ss'); yield* walk(s, is(6, 4), 'iron'); yield* centre(s, 8, 6); yield* use(s, 'e', 'anchor'); yield* wait(60); yield* walk(s, is(1, 4), 'iron'); yield* centre(s, 3, 6); yield* use(s, 'e', 'anchor'); yield* wait(80); yield* thing(s, '1'); yield* go('ne'); yield* fight(s); yield* onto(s, '2'); yield* go('www'); yield* stairs(s);
  yield* go('wwwws'); yield* thing(s, '1'); yield* go('nn'); yield* stairs(s); yield* go('nw'); yield* fight(s); yield* thing(s, '1'); yield* go('wn'); yield* thing(s, '1'); yield* go('seee'); yield* near(s, 'T'); yield* go('n'); yield* cutTo(s, '1'); yield* thing(s, '1'); yield* go('swn'); yield* cutTo(s, '1'); yield* thing(s, '1'); for (let i = 0; i < 14 && !way(s, (x, y) => x === 2 && y === 5); i++) { let b: [number, number] = [0, 0], D = 1e9; for (let y = 2; y < 9; y++) for (let x = 2; x < 18; x++) if (Math.abs(x - 2) + Math.abs(y - 5) < D && way(s, (p, q) => p === x && q === y)) { D = Math.abs(x - 2) + Math.abs(y - 5); b = [x, y]; } yield* walk(s, (x, y) => x === b[0] && y === b[1], 'burn'); yield* use(s, null, 'lamp'); yield* wait(6); } yield* go('w'); yield* fight(s); yield* onto(s, '2'); yield* go('ess'); yield* stairs(s);
  yield* go('eesese'); yield* thing(s, '1'); yield* thing(s, '2'); yield* go('wnws'); yield* stairs(s); yield* go('esw'); yield* thing(s, '1'); yield* go('ee'); yield* fight(s); yield* thing(s, '1'); yield* go('n'); yield* thing(s, '1'); yield* go('ssww');
  yield* near(s, 'T'); for (const [x, y, d] of [[3, 0, 'w'], [12, 0, 'e'], [12, 6, 'e'], [3, 6, 'w']] as const) { yield* walk(s, is(x, y), 'wheel'); yield* centre(s, x + 2, y + 2); yield* use(s, d, 'anchor'); for (let i = 0; i < 100 && s.hook; i++) yield pad(); } yield* wait(20); yield* thing(s, '2');
}

// The soft-lock sweep (Owner Playtest Feedback #1, item 2): a bot explores the whole Nexus with the real controller and
// the real collision, walking and jumping in eight directions from every place it can reach. It fails on:
//   - stuck spots: somewhere the Diver can stand but cannot move from at all;
//   - pockets: somewhere reachable from the plaza that has no way back to it (without the safety net);
//   - the safety net firing for being wedged ('stuck') anywhere during the sweep.
// It also lists every surface the bot can stand on, so an unintended ledge shows up in the log.
const { assert, launch, openGame } = require('../lib.cjs');
// Three browsers share it: each explores its own strip of the city, and hands over whatever it finds in somebody else's.
const CUTS = [-14, 14], mine = (x) => CUTS.filter((c) => x >= c).length;
function begin({ me, cuts }) {
  const r = window.__odyssey.current, d = r.debug, W = d.plaza.world, Body = d.body.constructor, b = new Body(W), STEP = 0.5, DT = 1 / 30, key = (x, z, y) => `${Math.round(x / STEP)},${Math.round(z / STEP)},${Math.round(y * 5)}`, who = (x) => cuts.filter((c) => x >= c).length;
  const nodes = new Map(), edges = [], queue = []; let away = [], stuck = [], sims = 0; const told = new Set();
  const add = (x, y, z) => { const k = key(x, z, y); if (who(x) !== me) { if (!told.has(k)) { told.add(k); away.push([k, x, y, z]); } return k; } if (!nodes.has(k)) { nodes.set(k, [x, y, z]); queue.push(k); } return k; };
  const dirs = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * Math.PI * 2), Math.sin((i / 16) * Math.PI * 2)]);
  for (const [x, y, z] of d.walkable()) if (who(x) === me) add(x, y, z); // everywhere he can simply walk to, to begin with, so nobody waits for work
  window.__sweep = (more) => {
    for (const [k, x, y, z] of more) if (!nodes.has(k)) { nodes.set(k, [x, y, z]); queue.push(k); } const T = performance.now();
    while (queue.length && nodes.size < 30000 && performance.now() - T < 12000) {
      const k = queue.shift(), n = nodes.get(k), out = new Set(); b.place(n[0], n[2], n[1]); if (!b.canMoveAnywhere()) { if (!d.free(b)) stuck.push(n.map((v) => +v.toFixed(2))); out.add(add(b.x, b.y, b.z)); edges.push([k, [...out]]); continue; } // the game steps him out of it
      for (const [dx, dz] of dirs) for (const jump of [false, true]) {
        b.place(n[0], n[2], n[1]); sims++; let rec = '';
        for (let f = 0; f < 45; f++) { const ev = b.step(DT, dx, dz, jump && f === 0); if (ev.recovered) { rec = ev.recovered; break; } if (f > (jump ? 3 : 4) && b.grounded) break; } // off a ledge, all the way down
        if (rec === 'stuck') { stuck.push([...n.map((v) => +v.toFixed(2)), 'wedged']); continue; } if (rec === 'fell') continue; // into the canal: hub-water sees to that
        if (b.grounded) { d.free(b); out.add(add(b.x, b.y, b.z)); } // the real landing place (the grid only names it), so the bot is never somewhere a player can't be
      }
      edges.push([k, [...out]]);
    }
    const a = away; away = []; return { away: a, left: queue.length };
  };
  window.__swept = () => ({ nodes: [...nodes], edges, stuck, sims });
}
module.exports.run = async (g) => {
  const more = [await launch(), await launch()], all = [g, ...(await Promise.all(more.map((b) => openGame(b))))]; // a browser each: pages of one browser take turns
  await Promise.all(all.map(async (p, me) => { await p.eval(() => { const G = window.__odyssey, s = G.state; G.renderEvery = 99999; s.settings.quality = 'low'; Object.assign(s.odyssey, { revealed: true, name: 'Ada', lampsLit: 1 }); Object.assign(s.odyssey.flags, { arrived: true, metWren: true, metCass: true }); G.travel('nexus3d'); }); assert(await p.realm() === 'nexus3d', 'boots into the city'); await p.eval(() => window.__odyssey.current.debug.plaza.ready); await p.advance(0.5); await p.eval(begin, { me, cuts: CUTS }); }));
  const start = await g.eval(() => { const d = window.__odyssey.current.debug, y = d.plaza.world.groundAt(0, 24, 1.2); return ['0,48,' + Math.round(y * 5), 0, y, 24]; });
  let post = [[], [], []]; post[mine(0)].push(start);
  for (let round = 0; ; round++) { const got = await Promise.all(all.map((p, i) => p.eval((m) => window.__sweep(m), post[i]))); post = [[], [], []]; for (const r of got) for (const n of r.away) post[mine(n[1])].push(n); if (process.env.TALK) console.log('    ' + round, got.map((r) => r.left + '+' + r.away.length).join(' ')); if (!got.some((r) => r.left || r.away.length)) break; }
  const parts = await Promise.all(all.map((p) => p.eval(() => window.__swept()))), nodes = new Map(parts.flatMap((p) => p.nodes)), edges = parts.flatMap((p) => p.edges), stuck = parts.flatMap((p) => p.stuck), at = (k) => nodes.get(k).map((v) => +v.toFixed(2));
  for (const p of all.slice(1)) { assert(!p.errors.length, p.errors.join('; ')); await p.close(); } for (const b of more) await b.close();
  // which of them can get back to the start?
  const rev = new Map(); for (const [a, outs] of edges) for (const c of outs) { if (!rev.has(c)) rev.set(c, []); rev.get(c).push(a); }
  const back = new Set([start[0]]), q = [start[0]]; while (q.length) for (const a of rev.get(q.shift()) || []) if (!back.has(a)) { back.add(a); q.push(a); }
  const pockets = [...nodes.keys()].filter((k) => !back.has(k)).map(at), high = [...nodes.keys()].map(at).filter((n) => n[1] > 14.5);
  console.log('    sweep: ' + nodes.size + ' places, ' + parts.reduce((s, p) => s + p.sims, 0) + ' tries, as high as ' + Math.max(...[...nodes.values()].map((n) => n[1])).toFixed(1) + ', stuck ' + stuck.length + ', pockets ' + pockets.length);
  assert(nodes.size > 9000, 'the bot explored the city: ' + nodes.size);
  assert(!high.length, 'higher than anything meant to be stood on: ' + JSON.stringify(high.slice(0, 12)));
  assert(!stuck.length, 'stuck spots: ' + JSON.stringify(stuck.slice(0, 20)) + (pockets.length ? '; no way back from: ' + JSON.stringify(pockets.slice(0, 25)) : ''));
  assert(!pockets.length, 'no way back from: ' + JSON.stringify(pockets.filter((_, i) => i % Math.ceil(pockets.length / 25) === 0)));
};

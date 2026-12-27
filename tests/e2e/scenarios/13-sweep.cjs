// The soft-lock sweep (Owner Playtest Feedback #1, item 2): a bot explores the whole Nexus with the real controller and
// the real collision, walking and jumping in eight directions from every place it can reach. It fails on:
//   - stuck spots: somewhere the Diver can stand but cannot move from at all;
//   - pockets: somewhere reachable from the plaza that has no way back to it (without the safety net);
//   - the safety net firing for being wedged ('stuck') anywhere during the sweep.
// It also lists every surface the bot can stand on, so an unintended ledge shows up in the log.
const { assert } = require('../lib.cjs');
function seed() {
  const now = Date.now();
  return { v: 3, created: now, lastPlayed: now, odyssey: { revealed: true, revealedAt: now, name: 'Ada', session: 1, chapter: 1, lampsLit: 1, flags: { arrived: true, metWren: true, metCassius: true }, quests: {}, nexusX: 0, lastRealm: 'nexus3d' } };
}
module.exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(seed()) } };

module.exports.run = async (g) => {
  await g.eval(() => { window.__odyssey.renderEvery = 30; });
  await g.advance(0.5);
  assert(await g.realm() === 'nexus3d', 'boots into the 3D Nexus');
  const res = await g.eval(() => {
    const r = window.__odyssey.current, W = r.debug.plaza.world, Body = r.debug.body.constructor;
    const STEP = 0.5, DT = 1 / 30, key = (x, z, y) => `${Math.round(x / STEP)},${Math.round(z / STEP)},${Math.round(y * 5)}`;
    const b = new Body(W);
    const start = { x: 0, z: 6, y: W.groundAt(0, 6, 99) };
    const nodes = new Map(), edges = new Map(), queue = [];
    const addNode = (x, y, z) => { const k = key(x, z, y); if (!nodes.has(k)) { nodes.set(k, { x, y, z }); queue.push(k); } return k; };
    const s0 = addNode(start.x, start.y, start.z);
    const dirs = []; for (let i = 0; i < 16; i++) dirs.push([Math.cos((i / 16) * Math.PI * 2), Math.sin((i / 16) * Math.PI * 2)]);
    let stuckEvents = 0, sims = 0;
    const stuckSpots = [], fellTo = new Set();
    while (queue.length && nodes.size < 60000) {
      const k = queue.shift(), n = nodes.get(k), out = new Set();
      b.place(n.x, n.z, n.y);
      if (!b.canMoveAnywhere()) stuckSpots.push([+n.x.toFixed(2), +n.y.toFixed(2), +n.z.toFixed(2)]);
      for (const [dx, dz] of dirs) for (const jump of [false, true]) {
        b.place(n.x, n.z, n.y); sims++;
        let rec = '';
        for (let f = 0; f < (jump ? 40 : 6); f++) {
          const ev = b.step(DT, dx, dz, jump && f === 0);
          if (ev.recovered) { rec = ev.recovered; break; }
          if (f > 1 && b.grounded && (!jump || f > 3)) break;
        }
        if (rec === 'stuck') { stuckEvents++; stuckSpots.push([+n.x.toFixed(2), +n.y.toFixed(2), +n.z.toFixed(2), 'wedged']); continue; }
        if (rec === 'fell') { fellTo.add(k); continue; } // the safety net returned us: not a path
        if (!b.grounded) continue;
        // nodes keep the real landing position (the grid only names them), so the bot is never somewhere a player can't be
        out.add(addNode(b.x, b.y, b.z));
      }
      edges.set(k, out);
    }
    // which reachable places can get back to the start?
    const rev = new Map(); for (const [a, outs] of edges) for (const c of outs) { if (!rev.has(c)) rev.set(c, []); rev.get(c).push(a); }
    const back = new Set([s0]), q2 = [s0];
    while (q2.length) { const c = q2.shift(); for (const a of rev.get(c) || []) if (!back.has(a)) { back.add(a); q2.push(a); } }
    const pockets = [...nodes.keys()].filter((k) => edges.has(k) && !back.has(k)).map((k) => { const n = nodes.get(k); return [+n.x.toFixed(2), +n.y.toFixed(2), +n.z.toFixed(2)]; });
    // every distinct standing height (rounded), to review unintended ledges
    const heights = {}; for (const n of nodes.values()) { const h = n.y.toFixed(1); heights[h] = (heights[h] || 0) + 1; }
    return { nodes: nodes.size, sims, stuckSpots, stuckEvents, pockets, heights, explored: edges.size };
  });
  console.log('    sweep:', JSON.stringify({ nodes: res.nodes, sims: res.sims, stuck: res.stuckSpots.length, pockets: res.pockets.length, heights: res.heights }));
  if (res.stuckSpots.length) console.log('    stuck spots:', JSON.stringify(res.stuckSpots.slice(0, 40)));
  if (res.pockets.length) console.log('    pockets:', JSON.stringify(res.pockets.slice(0, 60)));
  assert(res.nodes > 1500, 'the bot explored the district: ' + res.nodes);
  // no invisible ledges: nothing reachable above the designed heights (the Sky Stair tops out near 12.9 m)
  const odd = Object.keys(res.heights).map(Number).filter((h) => h > 13.2 || (h > 3.95 && h < 4.05));
  assert(odd.length === 0, 'no unintended ledges (lamp-post tops, roofs above their visuals): ' + odd.join(', '));
  assert(res.stuckSpots.length === 0, 'no stuck spots: ' + JSON.stringify(res.stuckSpots.slice(0, 20)));
  assert(res.pockets.length === 0, 'no pockets without a way back: ' + JSON.stringify(res.pockets.slice(0, 20)));
};

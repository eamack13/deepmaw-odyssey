// Sections 12.1 to 12.3 of docs/iron-tide-combat.md: tanks stand on the ground, the eye opens in the dark, trees are real near
// you and painted far away, they fall, whip and lose leaves.
const { assert } = require('../lib.cjs'); const B22 = require('./22-ballistics.cjs');
module.exports.options = B22.options;
module.exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const r = window.__odyssey.current, b = r.debug.battle, v = r.debug.view, u = b && b.player, F = b.W.forest; ' + js));
  const frames = async (n, dt) => { await g.eval(() => { window.__odyssey.renderEvery = 1; }); for (let i = 0; i < n; i++) await g.advance(dt); };
  await B22.battle(g, 0); await g.eval(() => { window.__odyssey.renderEvery = 1e6; }); await g.advance(5);
  // every tank used to hang 25 to 38 cm above the ground
  const gaps = await R(`const out = []; for (const q of b.units) { if (!q.alive) continue; q.model.far(0); q.model.roll(); const G = q.model.group; G.updateMatrixWorld(true); let lo = 9; const p = G.position.clone(), M = G.matrixWorld.clone();
    G.traverse((m) => { if (!m.isInstancedMesh) return; const P = m.geometry.attributes.position; for (let k = 0; k < m.count; k++) { m.getMatrixAt(k, M); M.premultiply(m.matrixWorld); for (let i = 0; i < P.count; i += 3) { p.fromBufferAttribute(P, i).applyMatrix4(M); lo = Math.min(lo, p.y - b.groundY(p.x, p.z)); } } }); out.push([q.kind, Math.round(lo * 1000) / 1000]); } return out;`);
  console.log('    lowest point of the tracks', JSON.stringify(gaps)); assert(gaps.length > 5 && gaps.every(([, d]) => d < 0.06 && d > -0.3), 'tracks touch the ground: ' + JSON.stringify(gaps));
  // trees
  await frames(2, 0.034); const n = await R('return { near: F.count.near, all: b.W.trees.length, shown: F.group.visible, kinds: new Set(b.W.trees.map((t) => t.type)).size };'); assert(n.shown && n.near > 10 && n.near < n.all / 4 && n.kinds === 7, 'real trees near, painted far: ' + JSON.stringify(n)); await g.shot('picture-1');
  await R('const p = b.unitPos(u); const t = b.W.trees.filter((q) => q.s > 8).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z)); window.__t = [t[0], t.find((q) => Math.hypot(q.x - t[0].x, q.z - t[0].z) > 40)]; b.W.knockTrees(t[0].x, t[0].z, 1, t[0].x - 1, t[0].z); b.W.shake(window.__t[1].x + 1, window.__t[1].z, 2, 8); return 1;');
  await g.advance(3); const t = await R('return window.__t.map((q) => ({ down: q.down, bare: q.bare }));'); assert(t[0].down === 1 && t[1].down === 0 && t[1].bare > 0.4, 'one tree fell, the shelled one lost leaves: ' + JSON.stringify(t));
  // looking at the sky the eye closes, looking at dark ground it opens
  const look = async (dy) => { await R(`const p = b.unitPos(u), h = b.groundY(p.x, p.z); v.free = { at: [p.x, h + 40, p.z], to: [p.x + 4, h + 40 + ${dy}, p.z + 4], fov: 50 }; return 1;`); await frames(6, 0.45); return R('return v.eye;'); };
  const up = await look(9), dn = await look(-9); await g.shot('picture-2'); console.log('    the eye', up, dn); assert(up > 0 && dn > 0 && Math.abs(up / dn - 1) > 0.05, `the eye adapts: ${up} then ${dn}`);
  assert(g.errors.length === 0, 'no errors: ' + g.errors.join('|'));
};

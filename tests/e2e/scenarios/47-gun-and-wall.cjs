// A gun poked into a house: the wall pushes the barrel back, and the shell hits the wall. (It used to start on the far side of it.)
const { assert } = require('../lib.cjs'); const B22 = require('./22-ballistics.cjs');
module.exports.options = B22.options;
module.exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const r = window.__odyssey.current, b = r.debug.battle, v = r.debug.view, u = b && b.player; ' + js));
  await B22.battle(g, 0); await g.advance(1);
  // a wall three metres thick, straight across the gun, at two thirds of its length
  const s = await R(`const a = b.muzzlePos(u).clone(), d = b.gunDir(u).clone(), m = u.model.gun.getWorldPosition(a.clone()), L = a.distanceTo(m), c = m.clone().addScaledVector(d, L * 0.66 + 1.5); window.__clear = b.gunIn(u); window.__L = L;
    window.__w = b.P.box(c.x, c.y, c.z, 14, 8, 3, Math.atan2(d.x, d.z), 'house'); window.__m = m; window.__d = d; return { L, clear: !window.__clear };`);
  assert(s.clear && s.L > 2, 'a clear gun meets nothing: ' + JSON.stringify(s));
  await g.advance(0.1); const w = await R('const q = b.gunIn(u), m = u.model.gun.getWorldPosition(window.__m.clone()); return { push: q && q.push, wall: q && q.at.distanceTo(m), back: -u.model.barrel.position.z, tip: b.muzzlePos(u).distanceTo(m) + u.model.barrel.position.z };'); console.log('    ', JSON.stringify(s), JSON.stringify(w));
  assert(w.push > 0.3 && w.back > 0.3 && w.tip < w.wall + 0.5, 'the barrel gives way: ' + JSON.stringify(w));
  const far = await R(`u.reload = 0; b.shells.length = 0; let far = 0, fired = 0; b.onShot = () => { fired++; }; const f = b.fire ? b.fire(u) : 0; window.__sh = b.shells[0]; return { f, n: b.shells.length };`); assert(far.n === 1, 'it fired: ' + JSON.stringify(far));
  await g.advance(0.05); const p = await R('return { left: b.shells.includes(window.__sh), at: window.__sh.pos.clone().sub(window.__m).dot(window.__d) };'); assert(!p.left, 'the shell stops at the wall: ' + JSON.stringify(p));
  assert(g.errors.length === 0, 'no errors: ' + g.errors.join('|'));
};

// The battle's buttons are always there, few, and a click on one never fires the gun (feedback #8).
const { assert } = require('../lib.cjs'), B22 = require('./22-ballistics.cjs');
exports.options = B22.options;
exports.run = async (g) => {
  await B22.battle(g, 0); const draw = (n) => g.eval((n) => { window.__odyssey.renderEvery = n; }, n);
  const state = () => g.eval(() => { const v = window.__odyssey.current.debug.view, b = v.b; return { pads: v.pads.length, x: v.pads.map((p) => Math.round(p.x)), ammo: b.ammo, scope: !!b.scope, plane: !!b.plane, reload: b.player.reload, braced: (b.cds.special || 0) > 0 }; });
  const press = async (i) => { await draw(1); await g.advance(0.034); const p = await g.eval((i) => { const v = window.__odyssey.current.debug.view, q = v.pads[i]; return [(q.x + q.w / 2) * innerWidth / v.D.V.w, (q.y + q.h / 2) * innerHeight / v.D.V.h]; }, i); await g.page.mouse.click(...p); await g.advance(0.05); await draw(1e6); return state(); };
  await draw(1e6); await g.page.mouse.move(300, 200); await g.advance(30); await draw(1); await g.advance(0.034); await g.eval(() => { const u = window.__odyssey.current.debug.battle.player; u.tracks = u.jam = u.engine = u.breech = u.fire = 0; }); await g.advance(0.034);
  let s = await state(); assert(s.pads === 4, 'four buttons, after half a minute with the pointer elsewhere: ' + s.pads); const was = s.x.join();
  await g.eval(() => { window.__odyssey.current.debug.battle.player.tracks = 5; }); await g.advance(0.034); s = await state(); assert(s.pads === 5 && s.x.slice(1).join() === was, 'Repair joins on the left and nothing else moves'); await g.eval(() => { window.__odyssey.current.debug.battle.player.tracks = 0; }); await g.advance(0.034);
  await g.shot('btn-tank');
  s = await press(1); assert(s.ammo === 'he' && s.reload <= 0, 'the shell changes and the gun does not fire: ' + JSON.stringify(s));
  s = await press(2); assert(s.braced && s.reload <= 0, 'braced, and the gun does not fire');
  s = await press(0); assert(s.scope && s.reload <= 0, 'in the sight'); await draw(1); await g.advance(0.034); assert((await state()).pads === 4, 'the buttons stay in the sight'); await g.shot('btn-sight');
  s = await press(0); assert(!s.scope, 'and out again'); s = await press(3); assert(s.plane, 'the plane'); await g.shot('btn-plane');
  await draw(1); await g.advance(0.034); assert((await state()).pads === 4, 'four in the plane');
};

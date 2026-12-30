// The Range (docs/iron-tide-combat.md, section 13): it opens from the map, every shot is measured, the numbers can be changed
// and copied, nothing there shoots back, and leaving it keeps no score.
const { assert } = require('../lib.cjs'); const B22 = require('./22-ballistics.cjs');
module.exports.options = B22.options;
module.exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const r = window.__odyssey.current, b = r.debug.battle, v = r.debug.view, u = b && b.player; ' + js));
  const draw = async (n) => { await g.eval(() => { window.__odyssey.renderEvery = 1; }); await g.advance(0.05); await g.shot(n); await g.eval(() => { window.__odyssey.renderEvery = 1e6; }); };
  await B22.camp(g); await g.eval(() => { window.__odyssey.renderEvery = 1; }); await g.advance(0.1); const scrap = await g.eval(() => window.__odyssey.state.wallet.mats.scrap);
  await g.page.keyboard.press('KeyR'); await g.advance(0.2); assert(await R('return b && b.def.kind;') === 'range', 'R on the map opens the Range'); await g.eval(() => { window.__odyssey.renderEvery = 1e6; }); await g.advance(3);
  const field = await R('return { boards: b.props.map((p) => p.name), kinds: [...new Set(b.units.filter((q) => q.team === 1).map((q) => q.kind))].length, tilt: b.units.filter((q) => q.hulk).map((q) => { const p = b.unitPos(q), h = (x, z) => b.groundY(p.x + x, p.z + z); return Math.round(Math.atan(Math.hypot(h(4, 0) - h(-4, 0), h(0, 4) - h(0, -4)) / 8) * 573) / 10; }).filter((d) => d > 2), rings: b.planes.length };');
  assert(field.boards.length === 5 && field.kinds === 7 && field.rings === 3, 'boards, tanks and planes stand ready: ' + JSON.stringify(field));
  assert([5, 10, 15].every((d) => field.tilt.filter((x) => Math.abs(x - d) < 0.6).length >= 2), 'the ramps lean 5, 10 and 15 degrees: ' + field.tilt);
  // lay the gun on the 400 m board and fire: the shell keeps to its predicted line and hits
  await R('const p = b.props[1].body.position, m = b.unitPos(u); window.__at = { x: p.x, y: p.y, z: p.z }; v.yaw = Math.atan2(m.x - p.x, m.z - p.z); v.pitch = 0.1; return 1;'); await draw('range-1');
  await R('const p = window.__at, V = b.unitPos(u).constructor; for (let i = 0; i < 900; i++) b.aimAt(u, new V(p.x, p.y, p.z), 1 / 60); u.reload = 0; b.now.steady = 9; b.fire(u); for (let i = 0; i < 90; i++) { b.stepShells(1 / 60); v.tools.step(1 / 60); } return 1;');
  const s = await R('const q = v.tools.shot; return { off: q.off, near: q.near, name: q.name, done: q.done, dist: q.dist };'); console.log('    shot', JSON.stringify(s)); assert(s.done && s.name === '400 m' && s.off < 0.1 && Math.abs(s.dist - 400) < 12, 'the shot is measured and flew as predicted: ' + JSON.stringify(s));
  await g.page.keyboard.press('KeyT'); await g.page.keyboard.press('KeyH'); await g.advance(0.1); await R('v.pitch = 0.16; v.yaw = -0.35; return 1;'); await draw('range-2');
  // the numbers: a slider changes the tank itself, and the values copy as text
  const v0 = await R('return u.st.shellV;'); await R('v.tools.dials[0].set(600); return 1;'); assert(await R('return b.shellSpeed(u);') === 600 && v0 !== 600, 'a slider changes the gun'); assert(/Shell speed: 600 m\/s/.test(await R('return v.tools.text();')), 'the values can be copied');
  // nothing shoots back; the crossing tanks cross; the wrecked are replaced
  const x0 = await R('return b.units.filter((q) => q.tame && !q.hulk).map((q) => b.unitPos(q).x);'); await g.advance(8); const x1 = await R('return b.units.filter((q) => q.tame && !q.hulk).map((q) => b.unitPos(q).x);'); assert(x0.every((x, i) => Math.abs(x - x1[i]) > 8), 'the crossing targets move: ' + x0 + ' / ' + x1);
  assert(await R('return u.hp === u.maxHp && !b.shells.some((q) => q.team === 1);'), 'nothing on the range shoots back');
  const n = await R('const e = b.units.find((q) => q.kind === "crab" && q.hulk); b.kill(e, u); return b.units.length;'); await g.advance(5); assert(await R('return b.units.length === ' + n + ' && b.units.every((q) => q.alive);'), 'a knocked-out target is replaced');
  await g.page.keyboard.press('KeyT'); await g.page.keyboard.press('F3'); await g.eval(() => { window.__odyssey.renderEvery = 1; }); await g.advance(0.3); await g.page.waitForTimeout(1200); await g.advance(0.1); assert(/fps/.test(await R('return v.meter.line[0];')), 'F3 shows the numbers'); await g.shot('range-3');
  // out again: no score, no scrap
  await R('b.state = "lost"; return 1;'); await g.advance(0.2); assert(await R('return r.debug.mode;') === 'camp' && scrap === await g.eval(() => window.__odyssey.state.wallet.mats.scrap), 'leaving the range keeps no score'); await g.shot('range-4');
  assert(g.errors.length === 0, 'no errors: ' + g.errors.join('|'));
};

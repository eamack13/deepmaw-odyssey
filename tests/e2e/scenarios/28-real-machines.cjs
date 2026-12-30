// Things a player's own machine refuses though this one allows them. On a Mac the ground of Iron Tide was not drawn at all,
// because its shader read seventeen textures (lib.cjs now reports any that reads more than sixteen, in every test).
const { assert } = require('../lib.cjs'); const s = require('./22-ballistics.cjs');
module.exports = { name: '28-real-machines', options: s.options, async run(g) {
  await g.eval(() => { window.__odyssey.state.settings.quality = 'high'; }); await s.battle(g, 0); for (let i = 0; i < 4; i++) await g.advance(0.2); await g.shot('ground-high'); const high = await g.eval(() => window.__samplers);
  await g.eval(() => { window.__odyssey.state.settings.quality = 'medium'; window.__odyssey.current.debug.startBattle(6); }); for (let i = 0; i < 4; i++) await g.advance(0.2); await g.shot('ground-medium'); const all = await g.eval(() => window.__samplers);
  const q = await g.eval(() => window.__odyssey.current.debug.view.quality); console.log('    textures in the hungriest shader', high, all, q); assert(q === 'medium', 'the setting took'); assert(high > 8, 'the full ground was drawn'); assert(all <= 16, `no shader reads more than sixteen textures (${all})`); assert(!g.errors.length, 'no errors: ' + g.errors[0]);
} };

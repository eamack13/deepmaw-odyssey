// A save made before this city was built opens in it: nothing lost, both feet on the ground, wherever he comes home from.
const { assert } = require('../lib.cjs');
const OLD = { v: 4, created: 1700000000000, lastSeen: 1700000500000, settings: { quality: 'low' }, odyssey: { revealed: true, name: 'Marlow', lampsLit: 7, flags: { arrived: true, metWren: true, metCass: true, metPainter: true, newCity: false } }, rel: {}, lore: { found: ['note:lane', 'note:harbour'] }, wardrobe: {} };
exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(OLD) } };
exports.run = async (g) => {
  const s = await g.eval(() => { const s = window.__odyssey.state; return [s.odyssey.name, s.odyssey.lampsLit, s.odyssey.flags.metCass, s.lore.found]; });
  assert(s[0] === 'Marlow' && s[1] === 7 && s[2] === true, 'the old save is read: ' + JSON.stringify(s)); assert(s[3].includes('note:lane') && s[3].includes('note:harbour'), 'with the notes he had');
  const homes = Object.keys(await g.eval(async () => { const G = window.__odyssey; if (G.current.id !== 'nexus3d') G.travel('nexus3d'); await G.current.debug.plaza.ready; return G.current.debug.here.arrive; })), bad = [];
  for (const from of homes) {
    const r = await g.eval(async (from) => { const G = window.__odyssey; G.renderEvery = 999; const R = G.current; R.exit?.(); R.enter(G.state, from); for (let i = 0; i < 40; i++) G.frame(1 / 60); const b = R.debug.body; return { x: b.x, y: b.y, z: b.z, free: b.canMoveAnywhere(), swim: !!R.debug.life?.swim, city: R.debug.plaza.constructor.name, w: R.debug.walkable().some((p) => Math.hypot(p[0] - b.x, p[2] - b.z) < 0.8 && Math.abs(p[1] - b.y) < 0.6) }; }, from);
    if (!r.free || r.swim || !r.w) bad.push(from + ' ' + JSON.stringify(r));
  }
  console.log('    came home from ' + homes.join(', ')); assert(homes.length > 3, 'there are places to come home from'); assert(!bad.length, 'home on solid ground: ' + bad.join('; '));
  const kept = await g.eval(() => { const s = window.__odyssey.state; return [s.odyssey.name, s.odyssey.lampsLit >= 7, s.lore.found.includes('note:lane')]; }); assert(kept[0] === 'Marlow' && kept[1] && kept[2], 'and nothing of his is gone');
};

// The game opens on its own, new and with everything unlocked, and nothing complains.
const { assert } = require('../lib.cjs');
exports.run = async (g) => {
  await g.eval(() => { const G = window.__odyssey, s = G.state; s.odyssey.revealed = true; s.odyssey.name = 'Diver'; s.odyssey.lampsLit = 12; s.settings.quality = 'low'; });
  for (const k of [0, 1]) {
    await g.eval((k) => { const G = window.__odyssey; G.travel('nexus3d'); if (k) { const B = G.current; } G.travel('refraction'); }, k); await g.advance(3); await g.page.waitForTimeout(1500); await g.advance(1);
    assert(await g.realm() === 'refraction', 'it opens'); await g.shot('alone-' + (k ? 'again' : 'new'));
  }
  await g.eval(() => window.__odyssey.travel('nexus3d')); await g.advance(0.5); await g.shot('alone-door');
};

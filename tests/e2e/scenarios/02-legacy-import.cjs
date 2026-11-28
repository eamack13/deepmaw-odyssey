// An old deepmaw.v2 save must import with nothing lost.
const { assert } = require('../lib.cjs');
const old = { pearls: 777, cleared: 3, form: 2, up: { fins: 2, jaws: 1, scales: 1, burst: 1, lure: 0 }, ab: { ironjaw: true, rudder: true, glow: false, sonar: false, shock: false }, relics: { shallows: [true, true, false] }, stars: { shallows: { clear: true } }, best: { shallows: 312.5 }, feats: { firstbite: true }, seenShop: true, hard: false, stats: { eaten: 40, kills: 60, rocks: 3, pearls: 900, deaths: 4, bosses: 3, runs: 9 }, muted: false, ending: false, newShop: [] };
module.exports.options = { storage: { 'deepmaw.v2': JSON.stringify(old) } };
module.exports.run = async (g) => {
  await g.advance(0.5);
  const s = await g.eval(() => ({ src: window.__odyssey.loadSource, deep: window.__odyssey.state.deep, stored: !!localStorage.getItem('deepmaw.odyssey'), legacyKept: !!localStorage.getItem('deepmaw.v2') }));
  assert(s.src === 'legacy', 'loaded from the legacy save, got ' + s.src);
  assert(s.deep.pearls === 777 && s.deep.cleared === 3 && s.deep.form === 2, 'pearls/cleared/form kept');
  assert(s.deep.up.fins === 2 && s.deep.ab.rudder === true && s.deep.relics.shallows[1] === true, 'upgrades, abilities, relics kept');
  assert(s.deep.stats.kills === 60 && s.deep.best.shallows === 312.5, 'stats and best times kept');
  assert(s.stored && s.legacyKept, 'new save written, old save left untouched');
  await g.page.keyboard.press('Enter');
  await g.advance(0.5);
  await g.shot('m1-imported-map');
};

// The finished save (play/saves/100-percent.txt), put in the way a player would: every world opens, and every menu holds everything.
const fs = require('fs'), path = require('path'), { assert } = require('../lib.cjs');
exports.name = '49-finished';
exports.run = async (g) => {
  const code = fs.readFileSync(path.join(__dirname, '../../../play/saves/100-percent.txt'), 'utf8'), p = g.page;
  await g.advance(1); await g.eval(() => window.__odyssey.openSaveCodes()); await p.click('#sc-import'); await p.fill('#sc-text', code); await p.click('#sc-import'); await p.waitForTimeout(3500);
  assert(await g.eval(() => window.__odyssey.state.odyssey.lampsLit) === 12, 'the code brings the finished save in');
  await g.eval(() => { window.__odyssey.state.settings.quality = 'low'; });
  const go = async (id) => { await g.eval(`window.__odyssey.travel('${id}')`); await g.advance(1); await p.waitForTimeout(400); await g.advance(1); assert(await g.eval(() => window.__odyssey.current.id) === id, id + ' opens'); };
  await go('nexus3d'); for (const k of ['mystery', 'menu', 'lamp', 'collections', 'account', 'archive', 'studio', 'market']) { await g.eval(`window.__odyssey.current.debug.panel = '${k}'`); await g.advance(0.3); if (k === 'mystery' || k === 'lamp') await g.shot('full-' + k); }
  await go('skyward'); for (const k of ['zones', 'hangar', 'maps', 'creatures']) { await g.eval(`window.__odyssey.current.debug.panel = '${k}'`); await g.advance(0.3); if (k === 'zones') await g.shot('full-zones'); }
  for (const id of ['grotto', 'irontide', 'rush', 'armada', 'smallworld', 'undertow', 'refraction', 'deep']) await go(id);
  // the shop at an ordinary window: the last ability's card is whole, and its button can be pressed (the five were once squashed into a pile)
  await g.eval(() => { const D = window.__odyssey.deep; D.SAVE.ab.shock = false; D.G.state = 'shop'; }); await g.advance(0.3); await p.mouse.move(931, 736); await g.advance(0.1); await p.mouse.down(); await g.advance(0.05); await p.mouse.up(); await g.advance(0.2);
  assert(await g.eval(() => window.__odyssey.deep.SAVE.ab.shock) === true, 'the Shock Organ can be bought'); await g.shot('full-shop'); await g.eval(() => { window.__odyssey.deep.G.state = 'map'; }); await g.advance(0.3);
  await g.shot('full-deep'); assert(!g.errors.length, 'no errors: ' + g.errors[0]);
};

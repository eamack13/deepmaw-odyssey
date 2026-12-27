// Boot a fresh game: it must look exactly like the original Deepmaw (the disguise).
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  await g.advance(1);
  assert(await g.realm() === 'deep', 'boots into the Deep');
  assert(await g.eval(() => window.__odyssey.deep.G.state) === 'title', 'title screen first');
  assert(await g.eval(() => document.title) === 'Deepmaw', 'page title keeps the disguise');
  await g.shot('m1-title');
  await g.page.keyboard.press('Enter');
  await g.advance(0.5);
  assert(await g.eval(() => window.__odyssey.deep.G.state) === 'map', 'Enter opens the map');
  await g.shot('m1-map');
  // the save exists under the new key and is versioned
  const v = await g.eval(() => JSON.parse(localStorage.getItem('deepmaw.odyssey')).v);
  assert(v === 4, 'odyssey save written with version 4, got ' + v);
  // a save that fails is never silent: a warning with a save code, gone again once saving works
  await g.eval(() => { const S = Storage.prototype; window.__set = S.setItem; S.setItem = () => { throw new Error('QuotaExceededError'); }; const o = window.__odyssey; o.save(true); o.save(true); });
  assert(await g.page.locator('#savewarn').isVisible(), 'a failed save shows a warning'); await g.shot('m1-save-warning');
  await g.page.locator('#savewarn button').first().click(); assert((await g.page.locator('#sc-text').inputValue()).startsWith('DMO1.'), 'it hands over a save code');
  await g.page.locator('#sc-close').click(); await g.eval(() => { Storage.prototype.setItem = window.__set; window.__odyssey.save(true); });
  assert(await g.page.locator('#savewarn').count() === 0, 'the warning goes when saving works again');
};

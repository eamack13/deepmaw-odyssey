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
  assert(v === 1, 'odyssey save written with version 1, got ' + v);
};

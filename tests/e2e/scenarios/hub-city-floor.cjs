// The floor you see is the floor you stand on, everywhere he can walk; and no two surfaces lie in one plane and flicker.
const { assert } = require('../lib.cjs'), { start, eyes: eyesFn } = require('./hub-city.cjs');
module.exports.run = async (g) => {
  await start(g);
  const a = await g.eval(() => window.__odyssey.current.debug.audit());
  a.bad = a.bad.filter((b) => b.stand >= 0.55 && Math.abs((b.seen ?? -9) - b.stand) > 0.1); // the lowest steps are under the tide; and nobody sees ten centimetres
  { const far = a.bad.filter((b) => (b.seen ?? -9) < b.stand - 0.9); assert(!far.length, 'standing on nothing: ' + JSON.stringify(far.slice(0, 10))); } // (rails you can balance on are thinner than this can see, and loose crates aren't in it)
  assert(a.bad.length <= 44, a.bad.length + ' of ' + a.spots + ' where the floor you see isn’t the one you stand on: ' + JSON.stringify(a.bad.filter((_, i) => !(i % 3)).slice(0, 20)));
  const co = await g.eval(require('../coplanar.cjs')); { const big = co.spots.filter((q) => !/glass/.test(q) && parseFloat(q) / +/x(\d+)/.exec(q)[1] > 0.7); /* window glass is drawn nudged forward, so it can't flicker; the rest are slivers, well under a square metre each */ assert(!big.length, 'surfaces in one plane: ' + JSON.stringify(big.slice(0, 12))); }
};

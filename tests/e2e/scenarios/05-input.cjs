// Trackpad-only and keyboard play: tap/click and keys must be enough. No right-click, wheel or drag needed.
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  await g.eval(() => window.__odyssey.deep.startStage(0));
  await g.advance(0.5);
  const x0 = await g.eval(() => window.__odyssey.deep.PL.x);
  await g.page.keyboard.down('ArrowRight');
  await g.advance(1.5);
  await g.page.keyboard.up('ArrowRight');
  const x1 = await g.eval(() => window.__odyssey.deep.PL.x);
  assert(x1 - x0 > 150, `arrow key swims right (${(x1 - x0).toFixed(0)}px)`);
  // trackpad: move the pointer ahead of the fish, the fish follows (mouse mode)
  const p = await g.eval(() => { const D = window.__odyssey.deep; return { x: (D.PL.x - D.G.cam.x + 300) * D.V.sc / D.V.dpr, y: (D.PL.y - D.G.cam.y) * D.V.sc / D.V.dpr }; });
  await g.page.mouse.move(p.x - 10, p.y); await g.page.mouse.move(p.x, p.y);
  await g.advance(1.2);
  const x2 = await g.eval(() => window.__odyssey.deep.PL.x);
  assert(x2 - x1 > 60, `fish follows the trackpad pointer (${(x2 - x1).toFixed(0)}px)`);
  // tap to bite
  await g.page.mouse.click(p.x, p.y);
  await g.advance(0.05);
  const bit = await g.eval(() => window.__odyssey.deep.PL.biteVis > 0 || window.__odyssey.deep.PL.biteCd > 0);
  assert(bit, 'a click bites');
  await g.page.keyboard.press('Escape');
  await g.advance(0.1);
  assert(await g.eval(() => window.__odyssey.deep.G.paused), 'Escape pauses');
  await g.shot('m1-pause');
};

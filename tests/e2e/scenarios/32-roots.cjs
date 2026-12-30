// Chapter VI, The Deep Roots: from Lamp V to Lamp VI with no dead end. The Gardener, the Long Sleep's dream, the Painter's terms, Wren.
const { assert, runDialogue } = require('../lib.cjs');
const base = JSON.parse(require('./09-grotto.cjs').options.storage['deepmaw.odyssey']);
base.odyssey.lampsLit = 5; base.odyssey.chapter = 5;
Object.assign(base.odyssey.flags, { sawWell: true, keeperName: true, chapter4Done: true, chapter5Done: true, folded: true });
base.rel.gardener.met = true;
module.exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(base) } };
module.exports.run = async (g) => {
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  const scene = () => R('r.debug.dlg && r.debug.dlg.scene.id');
  await g.eval(() => { window.__odyssey.renderEvery = 6; });
  await g.advance(1); await runDialogue(g);
  await R('S.grotto.arrived = true; S.grotto.lastTick = Date.now(); S.grotto.ever = 2e7; S.grotto.life = 9e6; S.grotto.ach = ["first","c100","h1","h25","k","m","sell","sleep1","gold1","every","c1000","h100"]; S.odyssey.lampsLit = 5;');
  await R('r.debug.interactLandmark ? r.debug.interactLandmark("well") : r.debug.interact("well");');
  await runDialogue(g); await g.advance(5);
  assert(await g.realm() === 'grotto', 'down the Well: ' + await g.realm());
  if (await scene() === 'gardener_form') { await runDialogue(g); await g.advance(2); }
  assert(await scene() === 'roots_call', 'the Gardener speaks of the roots: ' + await scene());
  await g.shot('roots-1-call');
  await runDialogue(g, [1]);
  await R('S.grotto.sleeps = 1;'); // slept; coming back down plays the dream (the button path is checked by the unit test of rootsScene)
  await R('r.debug.goUp()'); await g.advance(5); await runDialogue(g);
  await R('r.debug.interactLandmark ? r.debug.interactLandmark("well") : r.debug.interact("well");');
  await runDialogue(g); await g.advance(5);
  assert(await scene() === 'roots_dream', 'the dream of rooms: ' + await scene());
  await g.shot('roots-2-dream'); await runDialogue(g);
  assert(await R('S.odyssey.flags.undertowKey === true'), 'you wake with the key');
  await R('r.debug.goUp()'); await g.advance(5); await runDialogue(g);
  await R('r.debug.interactLandmark ? r.debug.interactLandmark("studio") : r.debug.interact("studio");'); await g.advance(0.5);
  assert(await scene() === 'painter_terms', 'the Painter’s terms: ' + await scene());
  await g.shot('roots-3-terms'); await runDialogue(g, [1]);
  assert(await R('S.odyssey.flags.painterTerms') === 'asked', 'your answer is remembered');
  await R('r.debug.talk("wren")'); await g.advance(0.3);
  assert(await scene() === 'wren_lamp6', 'Wren offers Lamp VI: ' + await scene());
  await runDialogue(g); await g.advance(9); await runDialogue(g, [0]);
  const end = await R('({ lit: S.odyssey.lampsLit, done: S.odyssey.flags.chapter6Done, lore: S.lore.found.includes("HYMN-6:1") && S.lore.found.includes("DREAM-8") })');
  assert(end.lit === 6 && end.done && end.lore, 'Lamp VI burns: ' + JSON.stringify(end));
  await g.shot('roots-4-six-lamps');
};

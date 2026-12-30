// The Small World (docs/worlds/smallworld.md), first half: fall on to it, water a flower, ring the bell, four days, seven errands, a lamp-post and a low star.
exports.name = '36-small-world'; exports.options = {};
exports.run = async (g) => {
  const { assert, R, draw, key, until, see, talk, said, settle, day, days } = require('../smallworld.cjs')(g);
  await g.eval(() => { const G = window.__odyssey, s = G.state; Object.assign(s.odyssey, { revealed: true, name: 'Ada', lampsLit: 10 }); Object.assign(s.odyssey.flags, { arrived: true, metCass: true, metWren: true, chapter1Done: true }); G.travel('smallworld'); });
  assert(await until('r.id === "smallworld" && (d.mode === "fall" || d.mode === "foot")'), 'down the eyepiece'); await draw(6); await g.advance(1.6); await see('small-1-fall'); assert(await until('d.mode === "foot"'), 'and on to the grass'); await g.advance(0.6); await see('small-2-hill');
  // walk with the keys, straight at the flower; look at Aster; water it
  const d0 = await R('d.w.f.dist(d.spots().find((q) => q.id === "flower").n)'); await g.page.keyboard.down('KeyW'); await draw(6); await g.advance(1); await g.page.keyboard.up('KeyW'); const d1 = await R('d.w.f.dist(d.spots().find((q) => q.id === "flower").n)'); assert(d1 < d0 - 2.5, `W walks towards it ${d0} ${d1}`);
  await R('d.go("hill", -3.4, 1.7, -2.9, 0.1); return 1'); await draw(6); await g.advance(0.3); await draw(1e6); assert(await R('d.near && d.near.id') === 'aster', 'Aster is there ' + await R('d.near && d.near.id')); await key('KeyE'); assert(await R('!!d.dlg'), 'E talks to her'); await draw(6); await g.advance(1); await see('small-3-aster'); await talk([0]); assert(await R('S.odyssey.flags.smallArrived'), 'met');
  await R('d.go("hill", 1.1, 0.9, 0, 0); return 1'); await draw(6); await g.advance(0.3); await draw(1e6); assert(await R('d.near && d.near.id') === 'flower', 'the flower'); await key('KeyE'); assert(await R('S.small.watered') === 1, 'watered'); await g.advance(0.6); await see('small-4-water'); await settle(); assert(said.includes('aster_noon'), 'she explains noon ' + said);
  await day('noon', 'small-7-moth'); assert(said.includes('letter_first') && await R('S.small.letters.length') > 0, 'the first letter'); assert(await R('S.wallet.mats.stardust') >= 60, 'stardust');
  // build by the keys
  await key('KeyB'); assert(await R('d.panel') === 'build', 'B opens the sheet'); await see('small-8-build'); await draw(1); await key('Enter'); await draw(1e6); assert(await R('!!S.small.built.lamp'), 'the lamp-post'); await draw(8); await g.advance(1.4); await see('small-9-lamp');
  // the post: on foot, round the back, in the dark
  await day('post'); assert(await R('!!S.odyssey.flags.smallPost'), 'a letter to carry'); await R('d.go("city", 0, -6.4, 0, -5.4); return 1'); await draw(6); await g.advance(4.6); await draw(1e6); assert(await R('!!S.small.days.post'), 'stand still and listen'); await see('small-10-mayor'); await settle();
  // seven errands
  for (const l of ['cap', 'wall', 'city', 'sand', 'isles', 'wood', 'quiet']) { const n = await R(`d.spots().filter((q) => q.id.startsWith("t:${l}:")).length`); assert(n === 3, l + ' has three things ' + n); for (let i = 0; i < 3; i++) await R(`d.use("t:${l}:${i}"); return 1`); await R(`d.use("g:${l}"); return 1`); await settle(); assert(await R(`!!S.small.lands["${l}"]`), l + ' is done'); }
  await day('edge'); await day('rain', 'small-11-rain'); assert(await R('d.spots().some((q) => q.id === "star")'), 'a star at the Cap'); await R('d.go("cap", 6, -10.6, 6, -9); return 1'); await draw(6); await g.advance(0.3); await draw(1e6); await R('d.use("star"); return 1'); await draw(6); await g.advance(1); await see('small-12-star'); await settle(); assert(await R('!!S.odyssey.flags.answeredHome'), 'you answer her');
  return { days, said };
};

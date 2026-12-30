// The Refraction's rules in the Deep (src/realms/deep/legacy/facet.js): each one does what its line on the sheet says, with the
// real keys, the two borrowed abilities work, and a dive with no rules in force is exactly the old one.
const { assert } = require('../lib.cjs');
exports.name = '38-turned-deep'; exports.options = {};
exports.run = async (g) => {
  const ev = (js) => g.eval(new Function('const g = window.__odyssey, D = g.deep, G = D.G, S = g.state; ' + (js.includes('return') ? js : 'return ' + js)));
  await ev('const s = S.odyssey; s.revealed = true; s.name = "Ada"; s.lampsLit = 12; s.flags.arrived = true; D.SAVE.cleared = 6; D.SAVE.form = 2; D.SAVE.ab.ironjaw = true; S.rel.wren.met = true; return 1');
  for (let i = 0; i < 60 && !(await ev('g.current.id === "deep" && G.state === "map"')); i++) await g.advance(0.2);
  const dive = async (muts, verb = '', si = 0) => { await ev(`S.refraction.plan = ${muts.length || verb ? `{ n: 2, seed: 1, frame: 'return', verb: '${verb}', missing: '', muts: ${JSON.stringify(muts)}, atmos: {}, chunks: {}, bends: [] }` : 'null'}; D.startStage(${si}); G.introT = 0; for (const C of D.LV.chases) C.state = 'done'; for (const A of D.LV.ambushes) A.state = 'done'; return 1`); };
  // put a creature in open water in front of the swimmer's mouth, and bite with the key
  const meet = (type, hp = 99) => ev(`const L = D.LV, p = D.PL; if (p.x < 900) { p.x = p.px = 1000; p.y = p.py = L.midAt(1000); } p.fv = p.face = 1; p.vx = p.vy = 0; p.biteCd = 0; p.inv = 0; const src = L.enemies.find((e) => e.type === '${type}') || L.enemies[0]; const e = Object.assign({}, src, { type: '${type}', x: p.x + 52, y: p.y, px: p.x + 52, py: p.y, home: { x: p.x + 52, y: p.y }, hp: ${hp}, maxHp: ${hp}, dead: false, fed: false, mate: false, stun: 0, state: 'idle', cd: 9, dmg: 1, r: 14, hitR: undefined, anchored: false, walker: false }); G.enemies.push(e); G.__e = e; return 1`);
  const bite = async () => { await g.page.keyboard.press('Space'); await g.advance(0.2); };
  const out = [];
  // nothing in force: no trace of any of it
  await dive([]); assert(await ev('G.fx === null'), 'an ordinary dive knows nothing about it');
  // right to left
  await dive(['d-mirror']); const x0 = await ev('D.PL.x'); await g.page.keyboard.down('KeyA'); await g.advance(1); await g.page.keyboard.up('KeyA'); assert((await ev('D.PL.x')) > x0 + 90, 'pressing left goes on'); await g.page.mouse.move(80, 300); await g.advance(0.1); const x1 = await ev('D.PL.x'); await g.advance(0.7); assert((await ev('D.PL.x')) > x1 + 40, 'and so does the pointer on the left'); await g.shot('turned-1-mirror');
  // on your side
  await dive(['d-allies'], '', 1); const al = await ev('const t = G.fx.ally, m = G.enemies.filter((e) => e.mate); return [t, m.length, m.every((e) => e.type === t && e.dmg === 0), G.enemies.some((e) => !e.mate)]'); assert(al[1] > 0 && al[2] && al[3], 'one kind is on your side ' + al);
  await ev('const m = G.enemies.find((e) => e.mate); G.enemies = [m]; D.PL.x = D.PL.px = 1000; D.PL.y = D.PL.py = D.LV.midAt(1000); m.x = 1050; m.y = D.PL.y; return 1'); await meet('jelly', 1.5); await ev('G.__e.x += 60; G.__e.home.x += 60; G.__e.dmg = 0; return 1'); await g.advance(4); assert(await ev('G.__e.dead && G.enemies[0].mate && !G.enemies[0].dead'), 'and fights for you'); await g.shot('turned-2-allies');
  // ink
  await dive(['d-inkblood'], '', 1); await meet('squidling', 9); await bite(); assert(await ev('G.fx.clouds.length === 1 && G.__e.hp < 9'), 'a hit leaves a cloud'); await ev('const c = G.fx.clouds[0]; D.PL.x = c.x; D.PL.y = c.y; G.__e.x = c.x + 160; G.__e.cd = 0; G.projs.length = 0; return 1'); await g.advance(1.2); assert(await ev('G.projs.length === 0'), 'nobody shoots at what it can’t see'); await g.shot('turned-3-ink');
  // gifts
  await dive(['d-gifts']); await meet('minnow'); await bite(); assert(await ev('G.fx.carry.length === 1'), 'a small fish is carried, not eaten'); await meet('crab', 50); const p0 = await ev('G.pearls.length'); await bite(); assert(await ev(`G.fx.carry.length === 0 && G.__e.fed && G.__e.dmg === 0 && G.pearls.length > ${p0}`), 'and somebody is glad of it'); await g.shot('turned-4-gifts'); await ev('G.fx.carry.length = 0; return 1'); await meet('crab', 0.1); await ev('G.enemies = [G.__e]; return 1'); const p1 = await ev('G.pearls.length'); await bite(); assert(await ev(`G.__e.dead && G.pearls.length === ${p1}`), 'killing pays nothing');
  // tides
  await dive(['d-tides']); await ev('D.PL.x = D.PL.px = 1000; D.PL.y = D.PL.py = D.LV.midAt(1000); G.enemies = []; return 1'); const y0 = await ev('D.PL.y'); await g.advance(0.8); assert((await ev('D.PL.y')) > y0 + 15, 'the sea pulls down'); await ev('G.fx.t = 38; return 1'); await g.advance(0.2); assert(await ev('G.fx.rung'), 'a bell first'); await g.advance(2.2); const y1 = await ev('D.PL.y'); await g.shot('turned-5-tides'); await g.advance(0.9); assert((await ev('D.PL.y')) < y1 - 15, 'then up');
  // full
  await dive(['d-hunger']); await meet('minnow'); await bite(); assert(await ev('G.fx.full === 3'), 'eating fills you'); await g.advance(5.5); assert(await ev('G.fx.full === 2'), 'and it passes');
  // the current goes one way
  await dive(['d-current']); await ev('D.PL.x = D.PL.px = 1000; D.PL.y = D.PL.py = D.LV.midAt(1000); G.enemies = []; return 1'); await g.advance(2); assert((await ev('D.PL.x')) > 1090, 'the sea is going somewhere');
  // clear rock: seen from further off
  await dive(['d-glass'], '', 4); assert(await ev('/rgba/.test(D.LV.st.pal.rock) && D.data.STAGES.every((s) => !/rgba/.test(s.pal.rock))'), 'clear rock, only in this dive'); await g.advance(0.3); await g.shot('turned-6-glass');
  // gentle
  await dive(['z-gentle']); await meet('jelly', 0.1); await bite(); assert(await ev('!G.__e.dead && G.__e.fed'), 'it sits down instead'); await ev('D.PL.hp = 1; D.PL.inv = 0; return 1'); await meet('piranha', 50); await ev('G.__e.x = D.PL.x + 8; G.__e.dmg = 3; return 1'); await g.advance(0.6); assert(await ev('D.PL.hp >= 1 && !D.PL.dead && G.run.hits > 0'), 'and so do you'); await g.shot('turned-7-gentle');
  await dive(['z-onecolour'], '', 1); await g.advance(0.5); await g.shot('turned-8-grey');
  // the borrowed abilities
  await dive([], 'recall'); await ev('G.enemies = []; return 1'); await g.advance(4); const was = await ev('G.fx.track[0]'); await g.page.keyboard.down('KeyD'); await g.advance(1); await g.page.keyboard.up('KeyD'); await ev('D.PL.hp = 2; return 1'); await g.page.keyboard.press('KeyR'); await g.advance(0.05); const now = await ev('return { x: D.PL.x, hp: D.PL.hp, cd: G.fx.verbCd }'); assert(Math.abs(now.x - was.x) < 60 && now.hp > 2 && now.cd > 29, 'Recall: where you were, as you were ' + JSON.stringify([was, now]));
  await dive([], 'whistle'); await meet('jelly', 3); await ev('G.__e.x += 150; G.__e.home.x += 150; D.PL.hp = 4; return 1'); await g.page.keyboard.press('KeyR'); await g.advance(1); await g.shot('turned-9-whistle'); await g.advance(3); assert(await ev('G.__e.dead && D.PL.hp > 4 && G.fx.friend.who === "Wren"'), 'Whistle: somebody comes'); await g.advance(6); assert(await ev('!G.fx.friend'), 'and goes home');
  return out;
};

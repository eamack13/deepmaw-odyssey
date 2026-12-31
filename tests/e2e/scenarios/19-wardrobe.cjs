// The Wardrobe on the real Diver, the Collections, and a Trade Letter sealed, copied and opened through the real form.
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  await g.eval(() => { const o = window.__odyssey, s = o.state; s.odyssey.revealed = true; s.odyssey.name = 'Ada'; s.odyssey.lampsLit = 7; Object.assign(s.odyssey.flags, { arrived: true, metWren: true, metPainter: true }); s.wallet.tideMarks = 12; s.deep.cleared = 6; s.deep.stats.eaten = 1500; s.deep.stats.kills = 160; s.deep.stats.bosses = 6; s.sky.runs = 12; s.sky.totalDist = 9000; o.travel('nexus3d'); });
  await g.eval(() => window.__odyssey.current.debug.plaza.ready); await g.advance(3);
  const panel = (p) => g.eval((q) => { window.__odyssey.current.debug.panel = q; }, p), st = () => g.eval(() => { const s = window.__odyssey.state; return { w: s.wardrobe, m: s.wallet.tideMarks, c: s.collections }; });
  const click = async (x, y) => { await g.eval(([a, b]) => { const I = window.__odyssey.deep.Input; I.mx = a; I.my = b; I.clicks.push({ x: a, y: b }); }, [x, y]); await g.advance(0.05); };
  // press the button with those words on it, wherever this menu has put it
  const press = async (label) => { await panel('menu'); await g.advance(0.05); await g.eval(() => { const c = window.__odyssey.deep.ctx, f = c.fillText; window.__said = []; window.__unsay = () => { c.fillText = f; }; c.fillText = function (t, x, y, ...r) { const m = c.getTransform(), V = window.__odyssey.deep.V, k = c.canvas.width / V.w; window.__said.push([String(t), (m.a * x + m.e) / k, (m.d * y + m.f) / k]); return f.call(c, t, x, y, ...r); }; }); await g.advance(0.05); const at = await g.eval((l) => { window.__unsay(); return window.__said.find((q) => q[0].includes(l)); }, label); assert(at, 'the menu has a ' + label); await click(at[1], at[2]); };
  await panel('menu'); await g.advance(0.1); await g.shot('wardrobe-menu');
  await press('Wardrobe'); assert(await g.eval(() => window.__odyssey.current.debug.panel) === 'wardrobe', 'the menu opens the Wardrobe'); await g.advance(5); await g.shot('wardrobe-open');
  // the whole Diver is in the shot, left of the card
  const box = await g.eval(() => { const d = window.__odyssey.current.debug, P = d.P, c = d.plaza.camera; return [0.1, 1.75].map((y) => { const v = c.position.clone().set(P.x, P.y + y, P.z).project(c); return [v.x, v.y]; }); });
  assert(box.every(([x, y]) => x > -0.9 && x < 0 && Math.abs(y) < 0.95), 'the Diver is framed: ' + JSON.stringify(box));
  const V = await g.eval(() => ({ w: window.__odyssey.deep.V.w, h: window.__odyssey.deep.V.h })), w = Math.min(520, V.w * 0.46), h = Math.min(660, V.h - 60), x = V.w - w - 30, y = V.h / 2 - h / 2, cw = (w - 96) / 5;
  const suit = () => g.eval(() => window.__odyssey.current.debug.plaza.diverModel.suitMat.color.getHexString()), before = await suit(), m0 = (await st()).m;
  await click(x + 28 + (cw + 10) + cw / 2, y + 120); assert(!(await st()).w.own.length, 'a first click only picks'); await click(x + 100, y + h - 55);
  let v = await st(); assert(v.w.own.includes('s_oxblood') && v.w.wear.suit === 's_oxblood' && v.m === m0 - 2, 'bought and worn: ' + JSON.stringify(v)); assert(await suit() !== before, 'the Diver’s suit changed colour');
  await g.eval(() => { const o = window.__odyssey; Object.assign(o.state.wardrobe, { own: ['s_oxblood', 'm_silver', 'f_koi'], wear: { suit: 's_oxblood', metal: 'm_silver', fish: 'f_koi' } }); o.current.debug.plaza.refreshDiver(o.state); }); await g.advance(0.5); await g.shot('wardrobe-worn');
  await panel('collections'); await g.advance(0.2); await g.shot('collections'); v = await st(); if (Object.keys(v.c).length) assert(v.c.eaten === 4 && v.c.bosses === 3, 'ladders climbed: ' + JSON.stringify(v.c)); // on its own, the hub has nobody to climb them: the larger game does that as you play
  // Mother Brine is at her stall: you can meet her, and her Market sells things
  await panel(null); await g.eval(() => { const o = window.__odyssey, d = o.current.debug; o.state.odyssey.flags.metBrine = true; o.state.deep.pearls = 500; const q = d.plaza.spots.find((p) => p.id === 'brine'); d.body.place(q.pos.x, q.pos.z); d.interact('brine'); }); await g.advance(2.5); await g.shot('brine-talk');
  const seen = await g.eval(() => { const pz = window.__odyssey.current.debug.plaza, c = pz.camera, p = pz.brine.group.position; const v = c.position.clone().set(p.x, p.y + 1.4, p.z).project(c); return { x: v.x, y: v.y, z: v.z, d: c.position.distanceTo(p) }; });
  assert(Math.abs(seen.x) < 0.7 && Math.abs(seen.y) < 0.8 && seen.z < 1 && seen.d < 5, 'Brine is in the shot while you talk: ' + JSON.stringify(seen));
  for (let i = 0; i < 6 && await g.eval(() => window.__odyssey.current.debug.panel) !== 'market'; i++) { await g.page.keyboard.press('Space'); await g.advance(0.3); }
  assert(await g.eval(() => window.__odyssey.current.debug.panel) === 'market', 'Brine opens the Market'); await g.shot('brine-market');
  // a letter, by the real form
  await press('Post'); if (!(await g.page.locator('#po-seal').count())) throw new Error('the Post Office did not open from the menu');
  await g.page.selectOption('#po-item', 'f_koi'); await g.page.fill('#po-marks', '2'); await g.page.fill('#po-note', 'For the next one <3'); const m1 = (await st()).m; await g.page.click('#po-seal');
  const code = await g.page.inputValue('#po-code'); assert(code.startsWith('DML1.'), 'a sealed letter'); v = await st(); assert(!v.w.own.includes('f_koi') && v.m === m1 - 2, 'what was sealed has left'); await g.shot('post-office');
  await g.page.fill('#po-code', code.slice(0, 40)); await g.page.click('#po-open'); assert(/Trade Letter/.test(await g.page.textContent('#po-msg')), 'half a letter is refused politely');
  await g.page.fill('#po-code', code); await g.page.click('#po-open'); assert(/From Ada: Paper koi and 2 Tide Marks/.test(await g.page.textContent('#po-msg')), 'opened: ' + await g.page.textContent('#po-msg'));
  await g.page.fill('#po-code', code); await g.page.click('#po-open'); assert(/already/.test(await g.page.textContent('#po-msg')), 'only once'); assert((await st()).m === m1, 'and paid only once');
  await g.page.keyboard.press('Escape'); assert(await g.page.locator('#overlay.on').count() === 0, 'Esc closes it');
};

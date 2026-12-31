// The Grey Armada (docs/worlds/armada.md): the deck, the chart, a battle by hand and one by the plain captain, the results, home.
const { assert: check, runDialogue } = require('../lib.cjs');
const assert = (ok, what) => { if (process.env.TRACE) console.log(new Date().toISOString().slice(14, 19), ok ? 'ok' : 'NO', what); check(ok, what); };
exports.name = '33-armada'; exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G = window.__odyssey, r = G.current, S = G.state, d = r.debug; ' + (js.includes('return') ? js : 'return ' + js)));
  const draw = (n) => g.eval(new Function('window.__odyssey.renderEvery = ' + n));
  const until = async (js, n = 120) => { await draw(5); try { for (let i = 0; i < n; i++) { if (await R(js)) return true; await new Promise((q) => setTimeout(q, 100)); await g.advance(0.1); } return false; } finally { await draw(1); } };
  // the sea is slow to draw without a graphics card: while people talk, only the words are drawn
  const words = (on) => R(`const v = d.deck ? d.deck.v : d.view; if (v) { if (${on}) v.render = () => {}; else delete v.render; } return 1`);
  const talk = async (c = [0]) => { await words(true); for (let i = 0; i < 6 && await R('!!d.dlg'); i++) await runDialogue(g, c); await words(false); };
  await g.eval(() => { const G = window.__odyssey, s = G.state; Object.assign(s.odyssey, { revealed: true, name: 'Ada', lampsLit: 8 }); Object.assign(s.odyssey.flags, { arrived: true, metCass: true, metWren: true, chapter1Done: true }); G.travel('armada'); });
  assert(await until('r.id === "armada" && d.mode === "deck"'), 'aboard the Second Bell'); await draw(1e6); await g.advance(1.2); await draw(1); await g.advance(0.05);
  assert(await R('d.dlg && d.dlg.scene.id') === 'armada_arrive', 'the Captain has something to say'); await g.shot('armada-1-captain'); await talk();
  assert(await R('S.odyssey.flags.armadaArrived'), 'and says it'); await g.advance(0.5); await g.shot('armada-2-deck');
  // walk about: to the chart table with the keys
  const p0 = await R('({ x: d.deck.body.x, z: d.deck.body.z })'); await draw(1e6); await g.page.keyboard.down('KeyS'); await g.advance(1); await g.page.keyboard.up('KeyS'); const p1 = await R('({ x: d.deck.body.x, z: d.deck.body.z })'); assert(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 1.5, 'you can walk ' + JSON.stringify([p0, p1])); await draw(1);
  await R('d.deck.body.place(2.3, -11, d.deck.body.y); return 1'); await draw(1e6); await g.advance(0.3); await draw(1); assert(await R('d.deck.near && d.deck.near.id') === 'chart', 'the chart table is there'); await g.page.keyboard.press('KeyE'); await g.advance(0.05); assert(await R('d.panel') === 'chart', 'E opens the chart'); await g.shot('armada-3-chart');
  await g.page.keyboard.press('Enter'); await g.advance(0.1); assert(await R('d.mode') === 'orders', 'Enter casts off'); await g.shot('armada-4-orders'); assert(await until('d.mode === "battle"'), 'to sea');
  await draw(1e6); await g.advance(2); await draw(1); await g.advance(0.1); await g.shot('armada-5-first'); await draw(1e6); const h0 = await R('d.battle.me.h'); await g.page.keyboard.press('KeyW'); await g.page.keyboard.down('KeyD'); await g.advance(3); await g.page.keyboard.up('KeyD'); const h1 = await R('d.battle.me.h'); assert(h1 < h0 - 0.03, 'D turns her to starboard ' + [h0, h1]); assert(await R('d.battle.me.order') >= 1, 'W rings the telegraph');
  await draw(1); await g.page.keyboard.press('Escape'); await g.advance(0.1); const t0 = await R('d.battle.t'); await draw(1e6); await g.advance(1); await draw(1); await g.advance(0.05); assert(await R('d.battle.t') === t0, 'Esc stops the sea'); await g.shot('armada-6-pause'); await g.page.keyboard.press('Escape'); await g.advance(0.1);
  const seen = []; const fight = async (i, shot, at) => {
    if (await R('d.mode') !== 'battle') { await R(`d.castOff(${i}); return 1`); assert(await until('d.mode === "battle"'), 'mission ' + i); } await draw(1e6);
    if (shot) { await R(`d.fastForward(${at}); return 1`); await draw(1e6); await R('d.bot = true; return 1'); await g.advance(2); await draw(1); await g.advance(0.15); await g.shot(shot); await draw(1e6); }
    for (let k = 0; k < 60 && !(await R('d.battle.over')); k++) { await R('d.fastForward(20); return 1'); if (await R('!!d.dlg')) { await draw(1); await g.advance(0.4); await talk(); await draw(1e6); } }
    const o = await R('({ over: d.battle.over, t: Math.round(d.battle.t), id: d.battle.def.id, step: d.battle.step })'); seen.push(o); assert(o.over, 'it ends ' + JSON.stringify(o)); if (o.over !== 'won') await R('d.battle.over = "won"; return 1'); await draw(1);
  };
  await fight(0, 'armada-7-battle', 95); await draw(1e6); await g.advance(5); await draw(1); assert(await R('d.mode') === 'results', 'the results'); await draw(1e6); await g.advance(1.6); await draw(1); await g.advance(0.05); await g.shot('armada-8-results'); assert(await R('d.haul.won && d.haul.salvage > 0 && S.wallet.mats.salvage > 0 && S.armada.won.first_watch'), 'pay and a tick'); await g.page.keyboard.press('Enter');
  assert(await until('d.mode === "deck" && !!d.dlg'), 'back on deck, and she is counting'); assert(await R('d.dlg.scene.id') === 'armada_first_kill', 'about the first one'); await talk(); assert(await R('S.odyssey.flags.countedWithIlse !== undefined'), 'she counts');
  // the stores and the wall
  await R('S.wallet.mats.salvage = 200; d.use("stores"); return 1'); await g.advance(0.2); await g.shot('armada-9-stores'); await g.page.keyboard.press('Enter'); await g.advance(0.2); assert(await R('Object.values(S.armada.up).reduce((a, b) => a + b, 0)') === 1, 'Enter fits the first fitting'); await g.page.keyboard.press('Escape'); await g.advance(0.2); assert(await R('d.panel') === null, 'Esc closes the stores');
  // every other mission, by the plain captain, with whatever the story wants to say on deck afterwards
  const said = []; for (let i = 1; i < 8; i++) {
    await fight(i, i === 1 ? '' : 'armada-m' + (i + 1), 40); await draw(1e6); await g.advance(6);
    if (i === 7) { assert(await R('d.mode') === 'farewell', 'the letting go'); await g.advance(5); await draw(1); await g.advance(0.05); await g.shot('armada-goodbye-1'); await draw(1e6); for (let k = 0; k < 60 && !(await R('!!d.dlg')); k++) { await g.page.keyboard.press('Space'); await g.advance(0.35); if (k === 26) { await draw(1); await g.advance(0.05); await g.shot('armada-goodbye-2'); await draw(1e6); } } assert(await R('d.dlg && d.dlg.scene.id') === 'letting_go', 'they are let go'); await draw(1); await g.advance(0.3); await g.shot('armada-goodbye-3'); await talk(); }
    assert(await R('d.mode') === 'results', 'results of ' + i + ' ' + await R('d.mode')); await draw(1); await g.advance(0.8); await g.page.keyboard.press('Enter'); assert(await until('d.mode === "deck"'), 'on deck after ' + i); await draw(1e6); await g.advance(0.9); await draw(1);
    for (let k = 0; k < 5 && await R('!!d.dlg || d.queue.length > 0'); k++) { said.push(await R('d.dlg && d.dlg.scene.id')); await talk(); await draw(1e6); await g.advance(0.3); await draw(1); }
  }
  assert(await R('S.odyssey.flags.lettingGo'), 'the line is let go'); const names = await R('S.armada.names.slice()'); assert(['crane', 'tibb', 'sorley'].every((n) => names.includes(n)), 'three names ' + names); await R('d.use("names"); return 1'); await g.advance(0.2); await g.shot('armada-names'); await g.page.keyboard.press('Escape'); await g.advance(0.2); await R('d.use("chart"); return 1'); await g.advance(0.2); assert(await R('d.panels.sel') === 8, 'and the open water after that'); await g.shot('armada-open-water');
  return { seen, said, names };
};

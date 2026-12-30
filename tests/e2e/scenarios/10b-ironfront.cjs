// M6, the second half: every battle of the campaign, Mercy and Mara, then Lamps V and VII. (10 covers the fighting.)
const { assert, runDialogue } = require('../lib.cjs');
const { options } = require('./10-irontide.cjs');
module.exports.options = options;

module.exports.run = async (g) => {
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  await g.eval(() => { const o = window.__odyssey, S = o.state; S.odyssey.flags.ironArrived = true; S.odyssey.flags.gallowFate = 'spared'; S.odyssey.quests.q_iron = 'done'; S.iron.won[0] = true; o.travel('irontide'); });
  await g.advance(3.5); assert(await g.realm() === 'irontide', 'in Iron Tide'); await g.eval(() => { window.__odyssey.renderEvery = 40; });
  const B = (js) => R('const b = r.debug.battle, v = r.debug.view, u = b.player; ' + js); void B;
  // every mission type builds, runs and ends cleanly
  for (let i = 1; i < 10; i++) {
    await R(`r.debug.startBattle(${i}, ${i % 3 === 0 && i < 9})`); await g.advance(0.2);
    assert(await R('r.debug.battle.def.name') === ['Kelpford', 'Octopus Ridge', 'The Flak Orchard', 'Eel Crossing', 'The Grey Shore', 'Rustwater', 'Low Lantern', 'The 6:15', 'Three Aces', 'Mercy'][i], 'mission ' + i + ' starts');
    if (i === 9) await R('r.debug.battle.mercy = "spared"; return 1;');
    await R('r.debug.fastForward(8)');
    assert(await R('r.debug.battle.state') === 'play', 'mission ' + i + ' runs');
    await g.advance(0.1); await g.shot('m6-11-mission-' + i);
    await R('r.debug.battle.end(true); r.debug.fastForward(1)'); await g.advance(0.2);
    assert(await R('r.debug.mode') === 'results', 'mission ' + i + ' ends'); await g.page.keyboard.press('Enter'); await g.advance(0.3);
    await g.advance(0.8); if (await R('!!r.debug.dlg')) await runDialogue(g, [0]);
  }
  assert(await R('S.iron.won.every(Boolean) && S.iron.heroic[3]'), 'all ten battles won, one heroic');
  for (let i = 0; i < 6 && !(await R('S.iron.tanks.gallow')); i++) { await g.advance(1); if (await R('!!r.debug.dlg')) await runDialogue(g, [0]); }
  assert(await R('S.iron.gallow') === 'spared' && await R('S.odyssey.quests.q_mercy') === 'done' && await R('!!S.odyssey.flags.metMara'), 'Mercy: Gallow is spared, and Mara makes her case');
  assert(await R('S.iron.tanks.gallow'), 'Gallow lends you his tank');
  // Lamp V
  await R('S.iron.won = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0].map(Boolean);');
  await g.eval(() => { window.__odyssey.renderEvery = 6; });
  await R('r.debug.goHome()'); await g.advance(2.5);
  assert(await g.realm() === 'nexus3d', 'back through the Gate to the 3D city');
  // calm motion, from the settings card, reaches this world too
  await g.advance(3.5); await g.eval(() => window.__odyssey.openSettings()); await g.page.click('[data-m="1"]'); assert(await R('S.settings.reducedMotion') === true, 'calm motion on'); await g.page.click('[data-m="0"]'); await g.page.click('#st-close');
  await R('r.debug.talk("wren")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_lamp5', 'Wren offers Lamp V');
  await runDialogue(g); await g.advance(8.5);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_after_lamp5', 'after Lamp V');
  await runDialogue(g);
  assert(await R('S.odyssey.lampsLit') === 5, 'five lamps');
  await g.advance(0.5); await g.shot('m6-10-five-lamps');
  // Lamp VII: once the sixth is lit, the front's light is enough for the seventh
  await R('S.iron.won = Array(10).fill(true); S.odyssey.lampsLit = 6; return 1;');
  await R('r.debug.talk("wren")'); assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_lamp7', 'Wren offers Lamp VII');
  await runDialogue(g); await g.advance(8.5); assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_after_lamp7', 'after Lamp VII');
  await runDialogue(g); assert(await R('S.odyssey.lampsLit') === 7, 'seven lamps');
};

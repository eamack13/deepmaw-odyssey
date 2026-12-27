// Skyward: fly the launch sites past the first with a strong plane (1-3 here; 4, 5 and Cass's race in 17, so both can run at once).
const { assert, runDialogue } = require('../lib.cjs');
module.exports.options = require('./07-skyward.cjs').options;

const flyZones = async (g, zones) => {
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  const steer = 'const f = g.current.debug.flight; if (f && f.phase === "fly") { const p = f.p; f.target = Math.atan2(p.vy, p.vx) + (p.y > 40 ? 0.02 : 0.12); }';
  await g.eval(() => {
    const G = window.__odyssey, s = G.state;
    Object.assign(s.odyssey.flags, { sawSkyStair: true, skyArrived: true, foldedPage: true, metPip: true, metBramble: true, flyTutorial: true });
    s.sky.runs = 4; s.sky.morphSeen = 5; Object.assign(s.sky.up, { ramp: 5, wings: 5, body: 5, rocket: 4, glider: 5, booster: 4 });
    G.travel('skyward');
  });
  await g.advance(3); await R('r.debug.queue.length = 0; return 1;'); if (await R('!!r.debug.dlg')) await runDialogue(g);
  // fly every zone with a strong plane (unlock them as a player would; the defense maps gate some)
  await R('S.sky.goal = [true, true, true, true, true, false]; S.sky.td.stars = [3, 2, 1, 0]; S.odyssey.flags.cassiusSky = false');
  await g.eval(() => { window.__odyssey.renderEvery = 40; });
  for (const z of zones) {
    await R(`r.debug.launch(${z})`);
    if (z === 5) { await g.advance(2.5); assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'cassius_sky', 'Cassius challenges you to a race'); await runDialogue(g, [0]); await g.advance(2.5); }
    assert(await R('r.debug.mode') === 'flight', 'zone ' + z + ' launches');
    await g.page.keyboard.press('Space');
    await g.advance(0.3);
    await g.page.keyboard.down('Space'); await g.advance(1.2, steer); await g.page.keyboard.up('Space');
    await g.page.keyboard.press('KeyB');
    await g.advance(2.5, steer); await g.shot(`m3-12-zone-${z}`);
    for (let i = 0; i < 200 && (await R('r.debug.mode')) === 'flight'; i++) await g.advance(0.5, steer);
    assert(await R('r.debug.mode') === 'results', 'zone ' + z + ' flight ends');
    if (z === 5) await g.shot('m3-13-results-ancient');
    await R('r.debug.finishResults()');
    for (let i = 0; i < 4; i++) { await g.advance(2.4); if (await R('!!r.debug.dlg')) await runDialogue(g); }
  }
  const best = await R('S.sky.best.slice()');
  assert(zones.every((z) => best[z] > 100), 'zones ' + zones + ' were flown: ' + best.join(','));
};
module.exports.flyZones = flyZones;
module.exports.run = (g) => flyZones(g, [1, 2, 3]);

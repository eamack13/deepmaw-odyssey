// M2: an old save that beat the Leviathan gets the Reveal, then plays Chapter I to the first lamp.
const { assert, runDialogue } = require('../lib.cjs');
const old = { pearls: 400, cleared: 6, form: 4, up: { fins: 3, jaws: 3, scales: 2, burst: 2, lure: 1 }, ab: { ironjaw: true, rudder: true, glow: true, sonar: true, shock: true },
  relics: { shallows: [true, true, false], reef: [true, false, false], ancient: [false, false, true] }, stars: { shallows: { clear: true }, reef: { clear: true } }, best: {}, feats: {}, seenShop: true, hard: false,
  stats: { eaten: 1, kills: 1, rocks: 0, pearls: 0, deaths: 0, bosses: 6, runs: 6 }, muted: false, ending: true, newShop: [] };
module.exports.options = { storage: { 'deepmaw.v2': JSON.stringify(old) } };
module.exports.run = async (g) => {
  const realmDbg = (expr) => g.eval(new Function('return (() => { const r = window.__odyssey.current; return ' + expr + '; })()'));
  await g.advance(0.3);
  await g.page.keyboard.press('Enter'); // Continue
  await g.advance(0.2);
  assert(await g.eval(() => window.__odyssey.deep.G.state) === 'ending', 'a finished old save goes to the ending');
  await g.advance(5.8); await g.shot('m2-01-ending-breaking');
  await g.advance(2.0);
  assert(await g.realm() === 'reveal', 'the ending breaks into the Reveal');
  await g.advance(0.3); await g.shot('m2-02-glass-crack');
  await g.advance(1.6); await g.shot('m2-03-shards');
  for (let i = 0; i < 40 && (await realmDbg('r.debug.phase')) !== 'name'; i++) await g.advance(0.5);
  assert(await realmDbg('r.debug.phase') === 'name', 'the login asks for a name');
  await g.shot('m2-04-login');
  await g.page.keyboard.type('Ada');
  await g.advance(0.2);
  // typing M must not mute the game while naming
  await g.page.keyboard.press('Enter');
  for (let i = 0; i < 40 && (await g.realm()) !== 'nexus2d'; i++) await g.advance(0.5);
  assert(await g.realm() === 'nexus2d', 'wakes in the Nexus');
  const st = await g.eval(() => window.__odyssey.state.odyssey);
  assert(st.revealed && st.name === 'Ada', 'revealed and named (' + st.name + ')');
  await g.advance(1.2); await g.shot('m2-05-seam-into-nexus');
  await g.advance(2.0); await g.shot('m2-06-the-nexus-title');
  await g.advance(4.0);
  assert(await realmDbg('!!r.debug.dlg'), 'the arrival narration starts');
  await g.shot('m2-07-arrival');
  assert(await runDialogue(g), 'arrival narration completes');
  // walk right with the keyboard until Cassius intercepts
  await g.page.keyboard.down('ArrowRight');
  for (let i = 0; i < 20 && !(await realmDbg('!!r.debug.dlg')); i++) await g.advance(0.2);
  await g.page.keyboard.up('ArrowRight');
  assert(await realmDbg('r.debug.dlg && r.debug.dlg.scene.id') === 'cassius_meet', 'Cassius intercepts on the Steps');
  await g.advance(1.5); await g.shot('m2-08-cassius');
  await runDialogue(g, [2]);
  assert(await g.eval(() => window.__odyssey.state.rel.cassius.aff) > 0, 'Cassius likes you a little');
  // click on the Lighthouse far away: the Diver walks there (trackpad play)
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 2600; });
  await g.advance(0.6);
  const p = await g.eval(() => { const g2 = window.__odyssey, D = g2.deep, r = g2.current; return { x: (2830 - r.debug.camX) * D.V.sc / D.V.dpr, y: (D.V.h - 250 + r.debug.lift) * D.V.sc / D.V.dpr }; });
  await g.page.mouse.click(p.x, p.y);
  for (let i = 0; i < 30 && !(await realmDbg('!!r.debug.dlg')); i++) await g.advance(0.2);
  assert(await realmDbg('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_meet', 'clicking Wren walks over and talks to her');
  await g.advance(1); await g.shot('m2-09-wren');
  await runDialogue(g, [1]);
  assert(await g.eval(() => window.__odyssey.state.odyssey.quests.q_painter) === 'active', 'Wren sends you to the Painter');
  // the Studio
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 3600; r.debug.interactLandmark('studio'); });
  await g.advance(0.5);
  for (let i = 0; i < 12; i++) { await g.page.keyboard.press('Space'); await g.advance(0.15); }
  await g.advance(1); await g.shot('m2-10-painter-reveals-portrait');
  await runDialogue(g, [0]);
  assert(await g.eval(() => window.__odyssey.state.odyssey.quests.q_lamp) === 'active', 'the Painter sends you back to light the lamp');
  // Mother Brine
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 1150; r.debug.talk('brine'); });
  await g.advance(1); await g.shot('m2-11-brine');
  await runDialogue(g, [1]);
  assert(await g.eval(() => window.__odyssey.state.wallet.tideMarks) === 1, 'Brine gives a Tide Mark from the future');
  // light the first lamp
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 2830; r.debug.talk('wren'); });
  await runDialogue(g);
  assert(await realmDbg('r.debug.cine && r.debug.cine.kind') === 'kindle', 'the kindling cinematic plays');
  await g.advance(2.5); await g.shot('m2-12-kindling');
  await g.advance(2.0); await g.shot('m2-13-lamp-relit');
  await g.advance(4);
  await runDialogue(g, [2]);
  const after = await g.eval(() => ({ lit: window.__odyssey.state.odyssey.lampsLit, done: window.__odyssey.state.odyssey.flags.chapter1Done, sky: window.__odyssey.state.odyssey.quests.q_sky, lore: window.__odyssey.state.lore.found }));
  assert(after.lit === 1 && after.done && after.sky === 'active', 'Chapter I complete: ' + JSON.stringify(after));
  assert(after.lore.includes('TAB-I-1') && after.lore.includes('LOG-0003'), 'relic tablets and the Keeper’s page are in the Archive');
  await g.advance(1); await g.shot('m2-14-city-after-first-lamp');
  // panels
  for (const p2 of ['lamp', 'studio', 'archive', 'people', 'market', 'menu']) {
    await g.eval((p3) => { window.__odyssey.current.debug.panel = p3; }, p2);
    await g.advance(0.3); await g.shot('m2-15-panel-' + p2);
  }
  await g.eval(() => { window.__odyssey.current.debug.panel = null; });
  // the Sky Stair is open now
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 4700; r.debug.interactLandmark('skystair'); });
  await g.advance(1); await g.shot('m2-16-sky-stair');
  await runDialogue(g);
  await g.advance(2.5);
  assert(await g.realm() === 'skyward', 'the open Sky Stair climbs to Skyward');
  await g.eval(() => window.__odyssey.travel('nexus2d'));
  await g.advance(0.5);
  // dive through the Tide Gate and surface again
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 420; r.debug.interactLandmark('tidegate'); });
  await runDialogue(g);
  await g.advance(1);
  assert(await g.realm() === 'deep', 'the Tide Gate leads into the Deep');
  await g.advance(1.5); await g.shot('m2-17-deep-map-after-reveal');
  await g.eval(() => window.__odyssey.emit('toNexus'));
  await g.advance(2.5);
  assert(await g.realm() === 'nexus2d', 'surfaces back into the Nexus');
  // reload: the game remembers and boots straight into the Nexus
  await g.eval(() => window.__odyssey.save(true));
  await g.page.reload();
  await g.page.waitForFunction(() => window.__odyssey && window.__odyssey.current);
  await g.eval(() => { window.__odyssey.autoLoop = false; });
  assert(await g.realm() === 'nexus2d', 'after a reload, boots into the Nexus');
  await g.advance(1); await g.shot('m2-18-welcome-back');
  assert(await g.eval(() => window.__odyssey.state.odyssey.name) === 'Ada', 'name kept after reload');
};

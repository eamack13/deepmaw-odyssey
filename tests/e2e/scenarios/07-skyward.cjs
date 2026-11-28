// M3: Skyward. Climb the Sky Stair, fold the First Page, fly every zone, defend the nests,
// change into a penguin, and carry the light home to Lamps II and III.
const { assert, runDialogue } = require('../lib.cjs');

function seed() {
  const now = Date.now();
  const byWorld = { deep: 900, nexus: 300, skyward: 0, irontide: 0, grotto: 0, armada: 0, smallworld: 0, refraction: 0 };
  const rel = {}; for (const c of ['wren', 'cassius', 'keeper', 'painter', 'brine', 'pip', 'bramble', 'ilse', 'gallow', 'gardener', 'echo']) rel[c] = { aff: 10, met: ['wren', 'cassius', 'painter', 'brine'].includes(c), seen: [], romance: false };
  return {
    v: 1, created: now, lastSeen: now,
    deep: { pearls: 300, cleared: 6, form: 4, up: { fins: 3, jaws: 3, scales: 2, burst: 2, lure: 1 }, ab: { ironjaw: true, rudder: true, glow: true, sonar: true, shock: true }, relics: { shallows: [true, true, true] }, stars: { shallows: { clear: true } }, best: {}, feats: {}, seenShop: true, hard: false, stats: {}, muted: true, ending: true, newShop: [] },
    odyssey: { revealed: true, revealedAt: now, name: 'Ada', session: 1, chapter: 1, lampsLit: 1, flags: { arrived: true, metWren: true, metCassius: true, metPainter: true, metBrine: true, chapter1Done: true, sawTideGate: true }, quests: { q_sky: 'active' }, nexusX: 4600, lastRealm: 'nexus3d' },
    time: { total: 1200, byWorld }, rel, traits: { warmth: 1, guard: 0, mirth: 0, sorrow: 0, courage: 1, wonder: 1 }, portrait: { seed: 777, history: [] }, wallet: { tideMarks: 1, mats: {} }, lore: { found: ['LOG-0001'], read: [] }, loops: 0, settings: { quality: 'medium', reducedMotion: false },
  };
}
module.exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(seed()) } };

module.exports.run = async (g) => {
  // run an expression (or several statements) against the current realm `r` and the state `S`
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  await g.advance(0.5);
  assert(await g.realm() === 'nexus3d', 'boots into the Nexus');
  assert(await R('S.v') >= 3 && await R('!!S.sky && S.sky.best.length === 6'), 'v1 save migrated (to v3) with a Skyward block');
  // climb the Sky Stair
  await R('r.debug.interactLandmark("skystair")');
  assert(await runDialogue(g), 'the stair narration plays');
  await g.advance(0.6); await g.shot('m3-01-seam-to-skyward');
  await g.advance(1.0); await g.shot('m3-02-rain-turns-to-sunlight');
  assert(await g.realm() === 'skyward', 'the Sky Stair leads to Skyward');
  await g.advance(2.0);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'sky_arrive', 'arrival scene plays');
  await g.shot('m3-03-arrival-pip');
  assert(await runDialogue(g, [2]), 'arrival dialogue completes');
  assert(await R('S.odyssey.flags.foldedPage && S.odyssey.quests.q_fly === "active" && S.lore.found.includes("PAGE-1")'), 'the First Page is folded; quest given');
  await g.advance(0.5); await g.shot('m3-04-the-nest');
  // talk to Fennimore and the grey one
  await R('r.debug.startScene("fennimore_meet")'); await g.advance(1); await g.shot('m3-05-fennimore'); await runDialogue(g, [1]);
  await R('r.debug.startScene("grey_one")'); await runDialogue(g);
  for (const p of ['zones', 'hangar', 'maps']) { await R(`r.debug.panel = "${p}"`); await g.advance(0.3); await g.shot('m3-06-panel-' + p); }
  await R('r.debug.panel = null');
  // first flight, zone 0, steering with the real pointer: launch by clicking, then hold the pointer above the plane
  await R('r.debug.launch(0)');
  await g.advance(0.4); await g.shot('m3-07-ready-on-the-ramp');
  await g.clickV(500, 300);
  await g.advance(0.2);
  assert(await R('r.debug.flight && r.debug.flight.phase') === 'fly', 'a click launches the plane');
  const steer = 'const f = g.current.debug.flight; if (f && f.phase === "fly") { const p = f.p; f.target = Math.atan2(p.vy, p.vx) + (p.y > 40 ? 0.02 : 0.12); }';
  await g.advance(1.5, steer); await g.shot('m3-08-flying-over-the-shallows');
  for (let i = 0; i < 60 && (await g.realm()) === 'skyward' && (await R('r.debug.mode')) === 'flight'; i++) await g.advance(0.5, steer);
  assert(await R('r.debug.mode') === 'results', 'the flight ends in a results screen');
  await g.shot('m3-09-results');
  const run1 = await R('({ paper: S.wallet.mats.paper, best: S.sky.best[0], runs: S.sky.runs })');
  assert(run1.paper > 0 && run1.best > 20 && run1.runs === 1, 'a run pays paper and records a best: ' + JSON.stringify(run1));
  await R('r.debug.finishResults()');
  await g.advance(2.5);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'pip_first_flight', 'Pip comments on the first flight');
  await runDialogue(g);
  // buy an upgrade through the Hangar with real clicks
  await R('S.wallet.mats.paper = 2000');
  await R('r.debug.panel = "hangar"'); await g.advance(0.2);
  const btn = await g.eval(() => { const V = window.__odyssey.deep.V; const w = Math.min(1040, V.w - 40), h = Math.min(640, V.h - 40), x = V.w / 2 - w / 2, y = V.h / 2 - h / 2; const lw = 280, gx = x + 30 + lw + 20, gw = w - lw - 80, cw = (gw - 16) / 2, ch = (h - 130 - 32) / 3; return { x: gx + cw - 128 + 56, y: y + 96 + ch - 52 + 21 }; });
  await g.clickV(btn.x, btn.y); await g.advance(0.2);
  assert(await R('S.sky.up.ramp') === 1, 'clicking Buy upgrades the ramp');
  // upgrade most things: the metamorphosis should run through its stages
  await R('Object.assign(S.sky.up, { ramp: 5, wings: 5, body: 5, rocket: 4, glider: 5, booster: 4 })');
  await R('r.debug.panel = null; r.debug.checkStory()');
  const q = await R('r.debug.queue.slice()');
  assert(q.includes('morph_1') && q.includes('morph_5'), 'metamorphosis scenes queued: ' + q.join(','));
  for (let i = 0; i < 8; i++) { await g.advance(2.4); if (await R('!!r.debug.dlg')) { if (i === 2) await g.shot('m3-10-metamorphosis'); await runDialogue(g, [1]); } }
  assert(await R('S.sky.morphSeen') === 5, 'became a penguin');
  await g.advance(0.5); await g.shot('m3-11-nest-as-a-penguin');
  // fly every zone with a strong plane (unlock them as a player would; the defense maps gate some)
  await R('S.sky.goal = [true, true, true, true, true, false]; S.sky.td.stars = [3, 2, 1, 0]; S.odyssey.flags.cassiusSky = false');
  for (const z of [1, 2, 3, 4, 5]) {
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
  assert(best.slice(1).every((b) => b > 100), 'every zone was flown: ' + best.join(','));
  // the nest defense, played by a bot through the real simulation
  await R('r.debug.startDefense(0, "normal")'); await g.advance(0.5); await g.shot('m3-14-defense-ready');
  await R('r.debug.bot()');
  await g.advance(30, 'g.current.debug.bot()'); await g.shot('m3-15-defense-mid-wave');
  for (let i = 0; i < 40 && (await R('r.debug.defense && r.debug.defense.g.state')) === 'play'; i++) await g.advance(10, 'g.current.debug.bot()');
  assert(await R('r.debug.defense.g.state') === 'won', 'the bot defends the Shoreline Nests');
  await g.advance(1.2); await g.shot('m3-16-defense-won');
  await g.page.keyboard.press('Enter'); await g.advance(0.3);
  assert(await R('r.debug.mode') === 'nest', 'Continue returns to the Nest');
  // Heroic on the same map, and the Last Nest
  await R('r.debug.startDefense(3, "normal")'); await g.advance(20, 'g.current.debug.bot()'); await g.shot('m3-17-last-nest');
  await R('r.debug.defense.done = { stars: 0, quit: true }'); await g.advance(0.2);
  // carry the light home
  await R('S.sky.goal = [true, true, true, true, true, true]; S.sky.far = [true, true, true, true, false, false]; S.sky.td.stars = [3, 3, 2, 1]');
  await R('r.debug.checkStory()');
  for (let i = 0; i < 4; i++) { await g.advance(2.4); if (await R('!!r.debug.dlg')) await runDialogue(g); }
  await g.eval(() => { window.__odyssey.renderEvery = 6; }); // the 3D Nexus is slow in the software renderer
  await g.eval(() => window.__odyssey.travel('nexus3d', undefined, { kind: 'ink', fromCol: '#bfe6ff', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus' }));
  await g.advance(1.0); await g.shot('m3-18-seam-home');
  await g.advance(2.0);
  assert(await g.realm() === 'nexus3d', 'back in the Nexus');
  await R('r.debug.talk("wren")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_lamp2', 'Wren offers to light Lamp II');
  await runDialogue(g);
  assert(await R('r.debug.cine && r.debug.cine.kind') === 'kindle', 'Lamp II kindling plays');
  await g.advance(4.5); await g.shot('m3-19-lamp-II');
  await g.advance(4);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_after_lamp2', 'Wren notices the change');
  await g.shot('m3-20-wren-notices');
  await runDialogue(g, [1]);
  await R('r.debug.talk("wren")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_lamp3', 'and Lamp III');
  await runDialogue(g);
  await g.advance(8.5);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_after_lamp3', 'Wings or Fins');
  await runDialogue(g, [2]);
  const end = await R('({ lit: S.odyssey.lampsLit, wof: S.odyssey.flags.wingsOrFins, q3: S.odyssey.quests.q_lamp3 })');
  assert(end.lit === 3 && end.wof === 'either' && end.q3 === 'done', 'Chapter III complete: ' + JSON.stringify(end));
  await g.advance(1); await g.shot('m3-21-nexus-three-lamps');
  await R('r.debug.P.x = 6; r.debug.P.z = -6'); await g.advance(0.5); await g.shot('m3-22-penguins-visit-the-nexus');
  await R('r.debug.panel = "studio"'); await g.advance(0.3); await g.shot('m3-23-portrait-after-skyward');
  await R('r.debug.panel = null');
  // the Iron Gate is awake: it folds the city (M4)
  await R('r.debug.interactLandmark("irongate")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'closed' && (await R('S.odyssey.flags.__closedText')).includes('Not yet'), 'the Iron Gate stays a locked door in the first release');
};

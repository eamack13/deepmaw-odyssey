// M3: climb the Sky Stair, fold the First Page, fly every zone, change, defend the nests, light Lamp II.
const { assert, runDialogue } = require('../lib.cjs');
const old = { pearls: 200, cleared: 6, form: 3, up: { fins: 1, jaws: 1, scales: 1, burst: 1, lure: 0 }, ab: { ironjaw: true, rudder: true, glow: false, sonar: false, shock: false }, relics: {}, stars: {}, best: {}, feats: {}, seenShop: true, hard: false, stats: { eaten: 1, kills: 1, rocks: 0, pearls: 0, deaths: 0, bosses: 6, runs: 6 }, muted: false, ending: true, newShop: [] };
module.exports.options = { storage: { 'deepmaw.v2': JSON.stringify(old) } };
const R = (g, expr) => g.eval(new Function('return (() => { const r = window.__odyssey.current; return ' + expr + '; })()'));
module.exports.run = async (g) => {
  // a player who has finished Chapter I
  await g.eval(() => {
    const G = window.__odyssey, s = G.state;
    Object.assign(s.odyssey, { revealed: true, name: 'Ada', lampsLit: 1, chapter: 1 });
    Object.assign(s.odyssey.flags, { arrived: true, metCassius: true, metWren: true, metPainter: true, chapter1Done: true });
    s.odyssey.quests = { q_wren: 'done', q_painter: 'done', q_lamp: 'done', q_sky: 'active' };
    G.travel('nexus2d');
  });
  await g.advance(1);
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 4700; r.debug.interactLandmark('skystair'); });
  await g.advance(1.3); await g.shot('m3-01-seam-to-skyward');
  await g.advance(1.5);
  assert(await g.realm() === 'skyward', 'the Sky Stair leads to Skyward');
  await g.advance(1); await g.shot('m3-02-arrival');
  for (let i = 0; i < 10 && !(await R(g, '!!r.debug.dlg')); i++) await g.advance(0.3);
  assert(await R(g, 'r.debug.dlg && r.debug.dlg.scene.id') === 'sky_arrive', 'Pip and Bramble greet you');
  await g.advance(1.5); await g.shot('m3-03-pip-and-bramble');
  await runDialogue(g, [2]);
  const fp = await g.eval(() => ({ page: window.__odyssey.state.skyward.firstPage, q: window.__odyssey.state.odyssey.quests.q_fly, lore: window.__odyssey.state.lore.found.includes('PAGE-1') }));
  assert(fp.page && fp.q === 'active' && fp.lore, 'the First Page becomes the paper plane: ' + JSON.stringify(fp));
  await g.advance(0.5); await g.shot('m3-04-hub');
  // first flight, flown with the keyboard
  await g.eval(() => window.__odyssey.current.debug.launch(0));
  await g.advance(1.2);
  await g.page.keyboard.down('ArrowUp'); await g.advance(0.5); await g.page.keyboard.up('ArrowUp');
  await g.advance(1.0); await g.shot('m3-05-first-flight');
  for (let i = 0; i < 60 && (await R(g, 'r.debug.mode')) === 'flight'; i++) await g.advance(0.5);
  assert(await R(g, 'r.debug.mode') === 'results', 'the flight ends in a splash and a results screen');
  await g.advance(0.5); await g.shot('m3-06-results');
  const k1 = await g.eval(() => window.__odyssey.state.skyward);
  assert(k1.runs === 1 && k1.best.dist > 10, 'flight recorded: ' + k1.best.dist + 'm');
  // the workshop and the metamorphosis
  await g.eval(() => { const s = window.__odyssey.state; s.deep.pearls = 99999; s.skyward.paper = 500; window.__odyssey.current.debug.mode = 'upgrades'; });
  await g.advance(0.3); await g.shot('m3-07-workshop');
  // buy five upgrades by clicking their buttons
  for (let i = 0; i < 5; i++) {
    const p = await g.eval((i) => { const D = window.__odyssey.deep, V = D.V; const bw = Math.min(1000, V.w - 40), bx = V.w / 2 - bw / 2, bh = Math.min(620, V.h - 40), by = V.h / 2 - bh / 2; const gx = bx + 300, gw = bw - 330, cw = (gw - 20) / 2; const k = i % 2; const cx = gx + k * (cw + 20), cy = by + 80; return { x: (cx + cw - 170 + 76) * V.sc / V.dpr, y: (cy + 150 - 46 + 18) * V.sc / V.dpr }; }, i);
    await g.page.mouse.click(p.x, p.y); await g.advance(0.2);
    if ((await R(g, 'r.debug.mode')) === 'meta') break;
  }
  const up = await g.eval(() => window.__odyssey.state.skyward);
  assert(Object.values(up.up).reduce((a, b) => a + b, 0) >= 5 && up.stage === 1, 'five upgrades bought by clicking; the metamorphosis begins (stage ' + up.stage + ')');
  assert(await R(g, 'r.debug.mode') === 'meta', 'the metamorphosis plays');
  await g.advance(2); await g.shot('m3-08-metamorphosis');
  await g.advance(3); await g.page.keyboard.press('Enter'); await g.advance(0.3);
  await runDialogue(g);
  // further along: nearly a penguin; fly every zone
  await g.eval(() => { const s = window.__odyssey.state; Object.assign(s.skyward.up, { ramp: 4, wings: 4, body: 4, rockets: 3, glider: 3, boosters: 2 }); s.skyward.zonesOpen = 6; window.__odyssey.current.debug.checkMeta(); });
  await g.advance(5.5); await g.page.keyboard.press('Enter'); await g.advance(0.3); await runDialogue(g, [0]);
  for (let z = 0; z < 6; z++) {
    await g.eval((z) => window.__odyssey.current.debug.launch(z), z);
    await g.page.keyboard.down('Space');
    await g.advance(3.5, "if (i % 40 === 0) g.deep.Input.keys['ArrowUp'] = i % 80 === 0; if (i % 40 === 20) g.deep.Input.keys['ArrowUp'] = false;");
    await g.page.keyboard.up('Space');
    await g.shot(`m3-09-zone${z + 1}`);
    for (let i = 0; i < 80 && (await R(g, 'r.debug.mode')) === 'flight'; i++) await g.advance(0.5);
    assert(await R(g, 'r.debug.mode') === 'results', `zone ${z + 1} flight completes`);
    await runDialogue(g); // Cassius after the race
  }
  // the nests
  await g.eval(() => window.__odyssey.current.debug.startDefense('nest-1', 'normal'));
  await g.advance(0.5); await g.shot('m3-10-defense-ready');
  await g.advance(1);
  await g.eval(() => window.__odyssey.current.debug.finishDefense({ mapId: 'nest-1', mode: 'normal', won: true, stars: 3, livesLeft: 20, wavesCleared: 12 }));
  await g.advance(0.3);
  const k2 = await g.eval(() => ({ maps: window.__odyssey.state.skyward.maps, q: window.__odyssey.state.odyssey.quests }));
  assert(k2.maps['nest-1'].stars === 3 && k2.q.q_lamp2 === 'active', 'nest victory recorded, Lamp II quest opens');
  await g.eval(() => { window.__odyssey.current.debug.mode = 'nests'; });
  await g.advance(0.3); await g.shot('m3-11-nests');
  await g.eval(() => { window.__odyssey.current.debug.mode = 'hub'; });
  await g.advance(0.3); await g.shot('m3-12-hub-later');
  // back to the Nexus: Lamp II
  await g.eval(() => window.__odyssey.current.debug.leave());
  await g.advance(3);
  assert(await g.realm() === 'nexus2d', 'back down the Sky Stair');
  const light = await g.eval(() => window.__odyssey.state.odyssey);
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 3000; r.debug.interactLandmark('lighthouse'); });
  await g.advance(0.3); await g.shot('m3-13-lamp-room-ready');
  await g.eval(() => { const r = window.__odyssey.current; r.debug.panel = null; });
  // kindle through the lamp panel's button
  await g.eval(() => { const r = window.__odyssey.current; r.debug.panel = 'lamp'; });
  await g.advance(0.2);
  const btn = await g.eval(() => { const D = window.__odyssey.deep, V = D.V; const w = Math.min(1000, V.w - 60), h = Math.min(620, V.h - 60), x = V.w / 2 - w / 2, y = V.h / 2 - h / 2; return { x: (x + 440 + 110) * V.sc / V.dpr, y: (y + h - 80 + 25) * V.sc / V.dpr }; });
  await g.page.mouse.click(btn.x, btn.y); await g.advance(0.2);
  assert(await R(g, 'r.debug.cine && r.debug.cine.kind') === 'kindle', 'Lamp II kindles from the lamp room');
  await g.advance(5); await g.shot('m3-14-lamp-II');
  await g.advance(3); await runDialogue(g);
  assert(await g.eval(() => window.__odyssey.state.odyssey.lampsLit) === 2, 'two lamps lit');
  void light;
};

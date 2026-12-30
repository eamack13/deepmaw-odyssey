// M5: the Still Grotto. Down the Well, tend the pearl bed with real clicks, buy helpers, catch a golden pearl,
// pour glow into the Basin, light Lamp IV (in the 3D city), then close the game and wake up to "While you slept…".
const { assert, runDialogue } = require('../lib.cjs');

function seed() {
  const now = Date.now();
  const byWorld = { deep: 900, nexus: 600, skyward: 1500, irontide: 0, grotto: 0, armada: 0, smallworld: 0, refraction: 0 };
  const rel = {}; for (const c of ['wren', 'cassius', 'keeper', 'painter', 'brine', 'pip', 'bramble', 'ilse', 'gallow', 'gardener', 'echo', 'fennimore']) rel[c] = { aff: 20, met: c !== 'gardener', seen: [], romance: false };
  return {
    v: 3, created: now, lastSeen: now,
    deep: { pearls: 100, cleared: 6, form: 4, up: { fins: 3, jaws: 3, scales: 2, burst: 2, lure: 1 }, ab: { ironjaw: true, rudder: true, glow: true, sonar: true, shock: true }, relics: {}, stars: {}, best: {}, feats: {}, seenShop: true, hard: false, stats: {}, muted: true, ending: true, newShop: [] },
    odyssey: { revealed: true, revealedAt: now, name: 'Ada', session: 1, chapter: 3, lampsLit: 3, flags: { arrived: true, metWren: true, metCassius: true, metPainter: true, metBrine: true, chapter1Done: true, sawTideGate: true, sawSkyStair: true, skyArrived: true, chapter2Done: true, chapter3Done: true, unlockFuture: true }, quests: {}, nexusX: 5600, lastRealm: 'nexus3d' },
    time: { total: 3000, byWorld }, rel, traits: { warmth: 2, guard: 0, mirth: 1, sorrow: 1, courage: 2, wonder: 3 }, portrait: { seed: 99, history: [] }, wallet: { tideMarks: 2, mats: { paper: 40 } }, lore: { found: [], read: [] },
    loops: 0, settings: { quality: 'medium', reducedMotion: false },
  };
}
module.exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(seed()) } };

module.exports.run = async (g) => {
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  await g.eval(() => { window.__odyssey.renderEvery = 6; });
  await g.advance(0.5);
  await R('r.debug.interactLandmark("well")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'well_first', 'the Grotto Well speaks');
  await runDialogue(g);
  await g.advance(1.0); await g.shot('m5-01-seam-down-the-well');
  assert(await g.realm() === 'grotto', 'the Well leads to the Grotto');
  await g.advance(2.0);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'grotto_arrive', 'the Gardener greets you');
  await g.shot('m5-02-the-gardener');
  await runDialogue(g, [2]);
  assert(await R('S.grotto.arrived && S.rel.gardener.met'), 'arrived; met the Gardener');
  // tend the pearl bed with real clicks
  const L = await R('r.debug.layout()');
  for (let i = 0; i < 30; i++) { await g.clickV(L.bedX + (i % 5) * 6, L.bedY - L.bedR * 0.4); await g.advance(0.05); }
  const st = await R('({ clicks: S.grotto.clicks, glow: S.grotto.glow })');
  assert(st.clicks >= 30 && st.glow >= 30, 'thirty clicks, thirty glow: ' + JSON.stringify(st));
  await g.shot('m5-03-clicking');
  // buy a glowworm by clicking its row
  await g.clickV(L.px + 60, 76 + 20); await g.advance(0.1);
  assert(await R('S.grotto.helpers.worm') === 1, 'clicking the row buys a Glowworm');
  // a busy grotto
  await R('S.grotto.glow = 5e6; S.grotto.ever = 5e6; S.grotto.life = 5e6; S.grotto.helpers = { worm: 40, shrimp: 20, moss: 18, coral: 10, choir: 8, temple: 2, breath: 1 };');
  await g.advance(5); await g.shot('m5-04-a-busy-grotto');
  assert(await R('S.grotto.glow') > 5e6, 'helpers make glow over time');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'gardener_form', 'the Gardener notices you evolved');
  { // a click that turns the page belongs to the speaker: it must not also buy what lies under it, or leave by the well
    const before = await R('JSON.stringify(S.grotto.helpers)'), size = await g.eval(() => [innerWidth, innerHeight]);
    for (const [x, y] of [[size[0] - 150, 175], [90, size[1] - 38]]) if (await R('!!r.debug.dlg')) { await g.page.mouse.click(x, y); await g.advance(0.1); }
    assert(await g.realm() === 'grotto' && await R('JSON.stringify(S.grotto.helpers)') === before, 'clicks while the Gardener speaks buy nothing and go nowhere');
  }
  await runDialogue(g);
  // golden pearl
  await R('r.debug.spawnGolden()'); await g.advance(0.1);
  const gp = await R('r.debug.golden');
  await g.clickV(gp.x, gp.y + Math.sin(gp.t * 2) * 14);
  await g.advance(0.2);
  assert(await R('S.grotto.goldens') === 1, 'caught a golden pearl');
  await g.shot('m5-05-golden-pearl');
  for (const tb of ['ups', 'basin']) { await R(`r.debug.tab = "${tb}"`); await g.advance(0.2); await g.shot('m5-06-tab-' + tb); }
  await g.advance(1.0);
  // achievements arrive from the background tick
  assert(await R('S.grotto.ach.length') >= 5, 'achievements: ' + await R('S.grotto.ach.join(",")'));
  // up the Well: the Grotto returns you to the 3D city
  await R('r.debug.goUp()');
  await g.advance(2.5);
  assert(await g.realm() === 'nexus3d', 'the Grotto returns you to the 3D city');
  await runDialogue(g);
  // Lamp IV: tend a while longer (the Lantern Turtle)
  await R('S.grotto.ever = 2e7;');
  await g.advance(1);
  await runDialogue(g);
  assert(await R('S.odyssey.quests.q_lamp4') === 'active', 'the Grotto has light enough for Lamp IV');
  await R('r.debug.talk("wren")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_lamp4', 'Wren offers Lamp IV: ' + await R('r.debug.dlg && r.debug.dlg.scene.id'));
  await runDialogue(g);
  await g.advance(3); await g.shot('m5-07-lamp-IV-in-3d');
  await g.advance(5);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_after_lamp4', 'the dream of the Keeper');
  await runDialogue(g, [0]);
  assert(await R('S.odyssey.lampsLit') === 4 && await R('S.odyssey.flags.keeperName'), 'Lamp IV lit; the Keeper has a name');
  // close the game for five hours
  await R('S.grotto.lastTick = Date.now() - 5 * 3600 * 1000; window.__odyssey.save(true); localStorage.setItem("deepmaw.odyssey", JSON.stringify(Object.assign(JSON.parse(localStorage.getItem("deepmaw.odyssey")), { grotto: Object.assign(S.grotto, { lastTick: Date.now() - 5 * 3600 * 1000 }) })));');
  await g.page.reload();
  await g.page.waitForFunction(() => window.__odyssey && window.__odyssey.current);
  await g.eval(() => { window.__odyssey.autoLoop = false; });
  assert(await g.realm() === 'grotto', 'waking up in the Grotto');
  const sl = await R('r.debug.slept');
  assert(sl && sl.secs > 4.9 * 3600 && sl.glow > 0 && sl.dream, 'While you slept…: ' + JSON.stringify(sl));
  await g.advance(1); await g.shot('m5-08-while-you-slept');
  await g.page.keyboard.press('Enter'); await g.advance(0.3);
  assert(!(await R('r.debug.slept')), 'the card dismisses');
  assert(await R('S.lore.found.includes(r.debug.slept === null ? ' + JSON.stringify(sl.dream) + ' : "")'), 'the dream is in the Archive');
};

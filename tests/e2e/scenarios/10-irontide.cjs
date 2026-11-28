// M6: Iron Tide. Through the Iron Gate into 3D mud and rust: the Maus, driving and aiming with keys and the pointer,
// the paper plane crossing into 3D, a whole battle (by a bot pilot), Sergeant Gallow, and Lamp V.
const { assert, runDialogue } = require('../lib.cjs');

function seed() {
  const now = Date.now();
  const byWorld = { deep: 900, nexus: 600, skyward: 1500, irontide: 0, grotto: 800, armada: 0, smallworld: 0, refraction: 0 };
  const rel = {}; for (const c of ['wren', 'cassius', 'keeper', 'painter', 'brine', 'pip', 'bramble', 'ilse', 'gallow', 'gardener', 'echo', 'fennimore']) rel[c] = { aff: 20, met: c !== 'gallow', seen: [], romance: false };
  return {
    v: 4, created: now, lastSeen: now,
    deep: { pearls: 100, cleared: 6, form: 4, up: { fins: 3, jaws: 3, scales: 2, burst: 2, lure: 1 }, ab: { ironjaw: true, rudder: true, glow: true, sonar: true, shock: true }, relics: {}, stars: {}, best: {}, feats: {}, seenShop: true, hard: false, stats: {}, muted: true, ending: true, newShop: [] },
    odyssey: { revealed: true, revealedAt: now, name: 'Ada', session: 1, chapter: 4, lampsLit: 4, flags: { arrived: true, metWren: true, metCassius: true, metPainter: true, metBrine: true, chapter1Done: true, sawTideGate: true, sawSkyStair: true, skyArrived: true, chapter2Done: true, chapter3Done: true, folded: true, sawWell: true, unlockFuture: true }, quests: {}, nexusX: 5300, lastRealm: 'nexus3d' },
    time: { total: 6000, byWorld }, rel, traits: { warmth: 2, guard: 0, mirth: 1, sorrow: 1, courage: 2, wonder: 3 }, portrait: { seed: 12, history: [] }, wallet: { tideMarks: 2, mats: { paper: 40 } }, lore: { found: [], read: [] },
    sky: { up: { ramp: 5, wings: 5, body: 5, rocket: 4, glider: 4, booster: 3 }, best: [400, 600, 800, 0, 0, 0], goal: [true, true, true, false, false, false], far: [false, false, false, false, false, false], td: { stars: [3, 2, 0, 0], heroic: [false, false, false, false], iron: [false, false, false, false] }, runs: 20, defenses: 3, morphSeen: 4, totalDist: 9000, rivalBeaten: false },
    loops: 0, settings: { quality: 'low', reducedMotion: false },
  };
}
module.exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(seed()) } };

module.exports.run = async (g) => {
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  await g.eval(() => { window.__odyssey.renderEvery = 6; });
  await g.advance(0.5);
  assert(await g.realm() === 'nexus3d', 'boots into the 3D city');
  await R('r.debug.interactLandmark("irongate")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'irongate_open', 'the Iron Gate opens');
  for (let i = 0; i < 40 && (await g.realm()) !== 'irontide'; i++) { await g.page.keyboard.press('Space'); await g.advance(0.05); }
  assert(await g.realm() === 'irontide', 'through the Gate into Iron Tide');
  await g.eval(() => { window.__odyssey.renderEvery = 1; }); // Iron Tide handles input every frame
  await g.advance(0.8); await g.shot('m6-01-the-portal');
  await g.advance(1.2);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'iron_arrive', 'Gallow on the radio');
  await g.shot('m6-02-gallow-on-the-radio');
  await runDialogue(g, [1]);
  await g.advance(0.3); await g.shot('m6-03-the-front');
  // click the first battle on the map
  const n0 = await g.eval(() => { const V = window.__odyssey.deep.V; return { x: V.w * 0.14, y: V.h * 0.6 }; });
  await g.clickV(n0.x, n0.y); await g.advance(0.2);
  assert(await R('r.debug.mode') === 'battle', 'clicking Kelpford starts the battle');
  await g.advance(1.0); await g.shot('m6-04-the-maus');
  // drive with W, turn with D
  const p0 = await R('({ x: r.debug.battle.player.x, z: r.debug.battle.player.z })');
  await g.page.keyboard.down('KeyW'); await g.advance(1.5); await g.page.keyboard.down('KeyD'); await g.advance(0.8); await g.page.keyboard.up('KeyD'); await g.page.keyboard.up('KeyW');
  const p1 = await R('({ x: r.debug.battle.player.x, z: r.debug.battle.player.z, a: r.debug.battle.player.a })');
  assert(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 10, 'W drives the Maus: ' + JSON.stringify([p0, p1]));
  // aim with the pointer and click to fire
  await g.page.mouse.move(700, 300); await g.advance(0.6);
  await g.page.mouse.click(700, 300); await g.advance(0.05);
  assert(await R('r.debug.battle.player.cd') > 0, 'a click fires the water cannon');
  await g.advance(0.3); await g.shot('m6-05-firing');
  // the paper plane
  await g.page.keyboard.press('KeyQ'); await g.advance(0.8);
  assert(await R('!!r.debug.battle.plane'), 'Q launches the paper plane');
  await g.page.mouse.move(900, 400); await g.advance(1.0);
  await g.page.mouse.click(900, 400); await g.advance(0.3);
  assert(await R('r.debug.battle.plane.bombs') === 3, 'a click drops a bomb from the plane');
  await g.shot('m6-06-paper-plane-in-3d');
  await g.page.keyboard.press('KeyQ'); await g.advance(1.0);
  assert(await R('!r.debug.battle.plane'), 'Q brings you back to the tank');
  // the rest of the battle, flown by a bot pilot (fast, without drawing every frame)
  for (let i = 0; i < 12 && (await R('r.debug.mode')) === 'battle'; i++) { await R('r.debug.fastForward(30)'); await g.advance(0.1); if (i === 1) await g.shot('m6-07-mid-battle'); }
  assert(await R('r.debug.mode') === 'results', 'the battle ends');
  const res = await R('r.debug.result');
  assert(res.won, 'Kelpford is won: ' + JSON.stringify(res));
  await g.advance(0.3); await g.shot('m6-08-victory');
  await g.page.keyboard.press('Enter'); await g.advance(1.2);
  if (await R('S.iron.won[0] && !S.odyssey.flags.gallowFate && r.debug.dlg')) { await g.shot('m6-09-gallow'); await runDialogue(g, [0]); }
  assert(await R('S.iron.won[0]') && (await R('S.wallet.mats.scrap')) > 0, 'scrap and the win are saved');
  // Lamp V
  await R('S.iron.won = [true, true, true, true, false];');
  await g.eval(() => { window.__odyssey.renderEvery = 6; });
  await R('r.debug.goHome()'); await g.advance(2.5);
  assert(await g.realm() === 'nexus3d', 'back through the Gate to the 3D city');
  await R('r.debug.talk("wren")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_lamp5', 'Wren offers Lamp V');
  await runDialogue(g); await g.advance(8.5);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'wren_after_lamp5', 'after Lamp V');
  await runDialogue(g);
  assert(await R('S.odyssey.lampsLit') === 5, 'five lamps');
  await g.advance(0.5); await g.shot('m6-10-five-lamps');
};

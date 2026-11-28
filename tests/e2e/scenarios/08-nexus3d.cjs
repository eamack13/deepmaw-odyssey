// M4: the Fold. The Iron Gate folds the Nexus into 3D: walk, click, talk and open panels in the 3D city,
// switch back to 2D, and come home from Skyward to the 2D city (Deep and Skyward always return to 2D).
const { assert, runDialogue } = require('../lib.cjs');

function seed() {
  const now = Date.now();
  const byWorld = { deep: 900, nexus: 600, skyward: 1500, irontide: 0, grotto: 0, armada: 0, smallworld: 0, refraction: 0 };
  const rel = {}; for (const c of ['wren', 'cassius', 'keeper', 'painter', 'brine', 'pip', 'bramble', 'ilse', 'gallow', 'gardener', 'echo', 'fennimore']) rel[c] = { aff: 20, met: true, seen: [], romance: false };
  return {
    v: 2, created: now, lastSeen: now,
    deep: { pearls: 500, cleared: 6, form: 4, up: { fins: 3, jaws: 3, scales: 2, burst: 2, lure: 1 }, ab: { ironjaw: true, rudder: true, glow: true, sonar: true, shock: true }, relics: {}, stars: {}, best: {}, feats: {}, seenShop: true, hard: false, stats: {}, muted: true, ending: true, newShop: [] },
    odyssey: { revealed: true, revealedAt: now, name: 'Ada', session: 1, chapter: 3, lampsLit: 3, flags: { arrived: true, metWren: true, metCassius: true, metPainter: true, metBrine: true, chapter1Done: true, sawTideGate: true, sawSkyStair: true, skyArrived: true, chapter2Done: true, chapter3Done: true }, quests: {}, nexusX: 5300, lastRealm: 'nexus2d' },
    time: { total: 3000, byWorld }, rel, traits: { warmth: 2, guard: 0, mirth: 1, sorrow: 1, courage: 2, wonder: 3 }, portrait: { seed: 4242, history: ['#ffe27a'] }, wallet: { tideMarks: 2, mats: { paper: 40 } }, lore: { found: ['LOG-0001'], read: [] },
    sky: { up: { ramp: 4, wings: 4, body: 3, rocket: 2, glider: 2, booster: 1 }, best: [400, 600, 800, 0, 0, 0], goal: [true, true, true, false, false, false], far: [false, false, false, false, false, false], td: { stars: [3, 2, 0, 0], heroic: [false, false, false, false], iron: [false, false, false, false] }, runs: 20, defenses: 3, morphSeen: 3, totalDist: 9000, rivalBeaten: false },
    loops: 0, settings: { quality: 'medium', reducedMotion: false },
  };
}
module.exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(seed()) } };

module.exports.run = async (g) => {
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  await g.advance(0.5);
  assert(await g.realm() === 'nexus2d', 'boots into the 2D Nexus');
  await g.shot('m4-01-iron-gate-2d');
  await R('r.debug.interactLandmark("irongate")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'irongate_fold', 'the Iron Gate begins the Fold');
  for (let i = 0; i < 40 && (await g.realm()) !== 'nexus3d'; i++) { await g.page.keyboard.press('Space'); await g.advance(0.05); }
  assert(await g.realm() === 'nexus3d', 'the city folds into 3D');
  await g.advance(0.5); await g.shot('m4-02-the-fold-a');
  await g.advance(0.6); await g.shot('m4-03-the-fold-b');
  await g.advance(1.4); await g.shot('m4-04-the-nexus-in-3d');
  assert(await R('S.odyssey.flags.folded') === true, 'the Fold is remembered');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'the_fold', 'the Painter remarks on the Fold');
  await g.advance(0.5); await g.shot('m4-05-the-painter-goes-round');
  await runDialogue(g);
  // walk with the keyboard
  const x0 = await R('r.debug.P.x');
  await g.page.keyboard.down('ArrowLeft'); await g.advance(1.5); await g.page.keyboard.up('ArrowLeft');
  const x1 = await R('r.debug.P.x');
  assert(x1 < x0 - 200, `keyboard walks along the ring (${x0} → ${x1})`);
  await g.shot('m4-06-walking');
  // W walks the way you're facing
  await g.page.keyboard.down('KeyW'); await g.advance(0.8); await g.page.keyboard.up('KeyW');
  assert(await R('r.debug.P.x') < x1 - 100, 'W walks forward');
  // click the street ahead: the Diver walks there
  const pt = await R('const sc = r.debug.scene3d; const P = r.debug.P; const p = sc.project(P.x - 400, 0, "npc"); return p;');
  assert(pt.vis, 'the street ahead is on screen');
  await g.clickV(pt.x, pt.y + 6);
  await g.advance(0.1);
  const tx = await R('r.debug.P.tx');
  assert(tx !== null && Math.abs(tx - (x1 - 0)) > 50, 'clicking the street sets a walk target: ' + tx);
  await g.advance(2.5);
  await runDialogue(g); // (if the click landed on someone, the Diver walked over and they spoke)
  // go to Wren and click her
  await R('r.debug.P.x = 2600; r.debug.P.face = 1; r.debug.P.tx = null;');
  await g.advance(2.0);
  const wp = await R('return r.debug.scene3d.project(2830, 60, "npc");');
  await g.shot('m4-07-wren-in-3d');
  await g.clickV(wp.x, wp.y);
  for (let i = 0; i < 20 && !(await R('!!r.debug.dlg')); i++) await g.advance(0.2);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.who') === 'wren', 'clicking Wren in 3D walks over and talks to her: ' + await R('r.debug.dlg && r.debug.dlg.scene.id'));
  await g.advance(0.6); await g.shot('m4-08-dialogue-in-3d');
  await runDialogue(g);
  // the Lighthouse, the Market, the Studio: panels work over the 3D city
  await R('r.debug.P.x = 3000');
  await g.advance(1.2); await g.shot('m4-09-the-lighthouse-from-below');
  for (const p of ['lamp', 'menu']) { await R(`r.debug.panel = "${p}"`); await g.advance(0.3); await g.shot('m4-10-panel-' + p); }
  await R('r.debug.panel = null');
  for (const [x, n] of [[420, 'tidegate'], [1150, 'market'], [3620, 'studio'], [4720, 'skystair']]) { await R(`r.debug.P.x = ${x - 120}; r.debug.P.face = 1;`); await g.advance(1.6); await g.shot('m4-11-' + n); }
  // quality settings, and a rough frame-time reading (software WebGL here; a real GPU is far faster)
  for (const q of ['low', 'high', 'medium']) { await R(`S.settings.quality = "${q}"`); await g.advance(0.4); if (q !== 'medium') await g.shot('m4-12-quality-' + q); }
  const ms = await g.eval(() => { const g2 = window.__odyssey; const t0 = performance.now(); for (let i = 0; i < 30; i++) g2.frame(1 / 60); return (performance.now() - t0) / 30; });
  console.log(`    (3D Nexus: ${ms.toFixed(1)} ms per frame in headless software rendering)`);
  // back to 2D from the menu, then the Sky Stair, and home again in 2D
  await R('r.debug.fold()');
  await g.advance(0.6); await g.shot('m4-13-unfold');
  await g.advance(2);
  assert(await g.realm() === 'nexus2d', 'the menu switches back to 2D');
  await R('r.debug.fold()'); await g.advance(2.5);
  assert(await g.realm() === 'nexus3d', 'and to 3D again');
  await R('r.debug.P.x = 4700; r.debug.interactLandmark("skystair")');
  await g.advance(2.5);
  assert(await g.realm() === 'skyward', 'the Sky Stair works from the 3D city');
  await g.eval(() => window.__odyssey.travel('nexus2d', undefined, { kind: 'ink', fromCol: '#bfe6ff', toCol: '#2a1a3a', world: 'nexus' }));
  await g.advance(2.5);
  assert(await g.realm() === 'nexus2d', 'returning from Skyward, the Nexus is 2D');
  // reload in 3D
  await R('r.debug.fold()'); await g.advance(2.5);
  await g.eval(() => window.__odyssey.save(true));
  const saved = await g.eval(() => { const j = JSON.parse(localStorage.getItem('deepmaw.odyssey')); return [j.odyssey.lastRealm, j.odyssey.flags.folded, window.__odyssey.current.id]; });
  assert(saved[0] === 'nexus3d' && saved[1], 'saved in 3D before the reload: ' + JSON.stringify(saved));
  await g.page.reload();
  await g.page.waitForFunction(() => window.__odyssey && window.__odyssey.current);
  await g.eval(() => { window.__odyssey.autoLoop = false; });
  assert(await g.realm() === 'nexus3d', 'after a reload, the city is still 3D');
  await g.advance(1.5); await g.shot('m4-14-welcome-back-3d');
};

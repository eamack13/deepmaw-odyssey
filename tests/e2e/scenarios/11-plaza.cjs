// The always-3D Nexus: the Leviathan → glass → login → the Fold → waking in the Lighthouse Plaza; Chapter I in 3D.
const { assert, runDialogue } = require('../lib.cjs');
const old = { pearls: 400, cleared: 6, form: 4, up: { fins: 3, jaws: 3, scales: 2, burst: 2, lure: 1 }, ab: { ironjaw: true, rudder: true, glow: true, sonar: true, shock: true }, relics: { shallows: [true, true, false] }, stars: { shallows: { clear: true } }, best: {}, feats: {}, seenShop: true, hard: false, stats: { eaten: 1, kills: 1, rocks: 0, pearls: 0, deaths: 0, bosses: 6, runs: 6 }, muted: false, ending: true, newShop: [] };
module.exports.options = { storage: { 'deepmaw.v2': JSON.stringify(old) } };
const R = (g, expr) => g.eval(new Function('return (() => { const r = window.__odyssey.current; return ' + expr + '; })()'));
module.exports.run = async (g) => {
  await g.eval(() => { window.__odyssey.renderEvery = 6; });
  await g.advance(0.3); await g.eval(() => window.__odyssey.travel('reveal')); await g.advance(8.5); // on its own this game has no Deep to end: go straight to its last crack
  assert(await g.realm() === 'reveal', 'the Reveal plays');
  for (let i = 0; i < 40 && (await R(g, 'r.debug.phase')) !== 'name'; i++) await g.advance(0.5);
  await g.page.keyboard.type('Ada'); await g.page.keyboard.press('Enter');
  for (let i = 0; i < 30 && (await g.realm()) !== 'nexus3d'; i++) await g.advance(0.25);
  assert(await g.realm() === 'nexus3d', 'the login folds straight into the 3D Nexus (no 2D Nexus)');
  await g.advance(0.6); await g.shot('m4b-01-fold-seam');
  await g.advance(1.2); await g.shot('m4b-02-arrival-high');
  await g.advance(2.5); await g.shot('m4b-03-arrival-crane');
  await g.advance(3.5); await g.shot('m4b-04-waking-on-the-steps');
  for (let i = 0; i < 10 && !(await R(g, '!!r.debug.dlg')); i++) await g.advance(0.3);
  assert(await R(g, 'r.debug.dlg && r.debug.dlg.scene.id') === 'arrive', 'the arrival narration starts');
  await runDialogue(g);
  await g.advance(0.5); await g.shot('m4b-05-plaza');
  // walk with WASD (camera-relative) toward Cassius
  await g.page.keyboard.down('KeyW'); await g.page.keyboard.down('KeyA');
  for (let i = 0; i < 20 && !(await R(g, '!!r.debug.dlg')); i++) await g.advance(0.2);
  await g.page.keyboard.up('KeyW'); await g.page.keyboard.up('KeyA');
  assert(await R(g, 'r.debug.dlg && r.debug.dlg.scene.id') === 'cassius_meet', 'Cassius intercepts at the top of the Salt Steps');
  await g.advance(1.5); await g.shot('m4b-06-cassius');
  await runDialogue(g, [2]);
  // walk to the Lighthouse and meet Wren
  await g.eval(() => window.__odyssey.current.debug.walkTo(-1.5, -9.5));
  await g.advance(4); await g.shot('m4b-07-lighthouse-approach');
  await g.eval(() => window.__odyssey.current.debug.interact('wren'));
  await g.advance(1.4); await g.shot('m4b-08-wren');
  await runDialogue(g, [1]);
  assert(await g.eval(() => window.__odyssey.state.odyssey.quests.q_painter) === 'active', 'Wren sends you to the Painter');
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 7.5; r.debug.P.z = 1; r.debug.P.heading = Math.PI / 2; });
  await g.advance(1.5); await g.shot('m4b-09-studio');
  await g.eval(() => window.__odyssey.current.debug.interact('studio'));
  for (let i = 0; i < 12; i++) { await g.page.keyboard.press('Space'); await g.advance(0.15); }
  await g.advance(1); await g.shot('m4b-10-portrait-reveal');
  await runDialogue(g, [0]);
  await g.eval(() => { window.__odyssey.current.debug.panel = 'studio'; }); await g.advance(0.3); await g.shot('m4b-11-portrait-panel');
  await g.eval(() => { window.__odyssey.current.debug.panel = null; const r = window.__odyssey.current; r.debug.P.x = -1.5; r.debug.P.z = -9.5; r.debug.interact('wren'); });
  await runDialogue(g);
  assert(await R(g, 'r.debug.cine && r.debug.cine.kind') === 'kindle', 'the kindling plays in 3D');
  await g.advance(3); await g.shot('m4b-12-kindling');
  await g.advance(2); await g.shot('m4b-13-lamp-relit');
  await g.advance(3.5); await runDialogue(g, [2]);
  assert(await g.eval(() => window.__odyssey.state.odyssey.lampsLit) === 1, 'Lamp I lit');
  await g.eval(() => { const r = window.__odyssey.current; r.debug.P.x = 0; r.debug.P.z = 5; r.debug.P.heading = Math.PI; });
  await g.advance(2); await g.shot('m4b-14-plaza-after-lamp');
  await g.eval(() => { window.__odyssey.current.debug.panel = 'menu'; }); await g.advance(0.3); await g.shot('m4b-15-menu');
  await g.eval(() => { window.__odyssey.current.debug.panel = null; });
  // click-to-walk via the real pointer
  const before = await R(g, '({x: r.debug.P.x, z: r.debug.P.z})');
  await g.page.mouse.click(640, 440); await g.advance(1.5); // a few metres ahead of the Diver (not at its feet)
  const after = await R(g, '({x: r.debug.P.x, z: r.debug.P.z})');
  assert(Math.hypot(after.x - before.x, after.z - before.z) > 0.5, 'clicking the cobbles walks the Diver there');
  // Owner Playtest Feedback #4: nothing floats or sinks. Every note on the ground sits on the floor beneath it (the
  // shrine's note is under glass on the shrine, so it is checked against the ledge instead).
  const notes = await g.eval(() => { const pz = window.__odyssey.current.debug.plaza, out = [];
    pz.scene.traverse((o) => { if (o.name === 'note' || o.name.startsWith('note:')) { const p = o.getWorldPosition(o.position.clone()); out.push({ n: o.name, y: p.y, g: pz.world.groundAt(p.x, p.z, p.y + 0.6) }); } });
    return out; });
  assert(notes.length >= 8, `found the notes (${notes.length})`);
  for (const n of notes) assert(n.g !== null && Math.abs(n.y - n.g) < (n.n === 'note:lane' ? 0.15 : 0.06), `${n.n} sits on what is under it (y ${n.y.toFixed(2)}, floor ${n.g === null ? 'none' : n.g.toFixed(2)})`);
};

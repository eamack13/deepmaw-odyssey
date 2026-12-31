// The Rush (docs/worlds/rush.md): in from the Market, a scene, every booth to its podium, the shop, the quick mix, and out.
const { assert, runDialogue } = require('../lib.cjs');
exports.name = '31-rush'; exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G = window.__odyssey, r = G.current, S = G.state, d = r.debug; ' + (js.includes('return') ? js : 'return ' + js)));
  const until = async (js, n = 60) => { for (let i = 0; i < n; i++) { if (await R(js)) return true; await new Promise((q) => setTimeout(q, 200)); await g.advance(0.1); } return false; };
  await g.eval(() => { const G = window.__odyssey, s = G.state; Object.assign(s.odyssey, { revealed: true, name: 'Ada', lampsLit: 4 }); Object.assign(s.odyssey.flags, { arrived: true, metCass: true, metWren: true, chapter1Done: true }); G.travel('nexus3d'); });
  assert(await until('r.id === "nexus3d" && !!d.P'), 'the Nexus'); await g.advance(1);
  // four lamps: closed for fun; five: open
  await R('d.interactLandmark("rush")'); assert((await R('S.odyssey.flags.__closedText')).includes('CLOSED FOR FUN'), 'dark before the fifth lamp');
  await g.eval(() => { const G = window.__odyssey; G.state.odyssey.lampsLit = 5; G.travel('nexus3d'); }); await until('r.id === "nexus3d" && !d.dlg'); await g.advance(1);
  await R('d.interactLandmark("rush")'); assert(await until('r.id === "rush" && d.mode === "street"', 120), 'the stair goes up to the Rush');
  assert(await R('d.dlg && d.dlg.scene.id') === 'rush_open', 'Mortimer greets you, sideways'); await g.advance(1.5); await g.shot('rush-1-open');
  await runDialogue(g, [0]);
  assert(!(await R('!!d.dlg')) && await R('S.odyssey.flags.rushOpen'), 'and lets you in');
  // each booth: a card the first time, then a round, then the podium pays
  const seen = {};
  for (const id of ['tinmaus', 'duel', 'puffer', 'sitting']) {
    await g.eval(() => { window.__odyssey.renderEvery = 1; }); await R(`d.use("${id}"); return 1`); await g.advance(0.1); assert(await R('d.mode') === 'card', id + ' explains itself the first time'); await g.shot('rush-2-' + id + '-card');
    await g.page.keyboard.press('Space'); await g.advance(0.2); assert(await R('d.mode') === 'play', id + ' starts with Space');
    await R('d.auto = "even"; return 1'); await g.eval(() => { window.__odyssey.renderEvery = 1e6; }); const T0 = await R('S.rush.tickets');
    await g.advance(9); await g.eval(() => { window.__odyssey.renderEvery = 1; }); await g.advance(0.2); await g.shot('rush-3-' + id); const n = await R('d.info.calls'); assert(n <= 190, id + ' draws in ' + n + ' calls'); await g.eval(() => { window.__odyssey.renderEvery = 1e6; });
    for (let i = 0; i < 24 && await R('d.mode') === 'play'; i++) await g.advance(8);
    assert(await R('d.mode') === 'podium', id + ' ends'); await g.eval(() => { window.__odyssey.renderEvery = 1; }); await g.advance(0.9); await g.shot('rush-4-' + id + '-podium');
    const e = await R('({ p: d.places.slice(), n: S.rush.rounds[d.game.id], t: S.rush.tickets })'); assert(e.p.slice().sort().join('') === '1234' && e.n === 1 && e.t > T0, id + ' places everybody and pays ' + JSON.stringify(e)); seen[id] = e.p;
    await R('d.toStreet(); return 1'); await g.advance(0.1);
  }
  // Space on the podium is another round, quickly
  await R('d.mix(); return 1'); await g.advance(0.2); assert(await R('d.mode') === 'play', 'the quick mix picks a booth and starts'); const first = await R('d.game.id');
  await R('d.auto = "even"; return 1'); await g.eval(() => { window.__odyssey.renderEvery = 1e6; }); for (let i = 0; i < 24 && await R('d.mode') === 'play'; i++) await g.advance(8); await g.eval(() => { window.__odyssey.renderEvery = 1; }); await g.advance(0.7); await g.page.keyboard.press('Space'); await g.advance(0.3);
  assert(await R('d.mode') === 'play' && await R('d.game.id') !== first, 'and Space goes on to a different one');
  // pause, leave, the shop
  await g.page.keyboard.press('Escape'); await g.advance(0.2); const t1 = await R('d.sim.t'); await g.advance(1); assert(await R('d.sim.t') === t1, 'Esc pauses'); await g.shot('rush-5-pause');
  await R('d.toStreet(); S.rush.tickets = 60; d.use("hats"); return 1'); await g.advance(0.4); await g.shot('rush-6-hats'); await R('d.toStreet(); d.street.x = -10.5; return 1'); await g.advance(0.3);
  // walk with the keyboard: right along the street, and the booths come up one after another
  const near = []; await g.eval(() => { window.__odyssey.renderEvery = 30; }); await g.page.keyboard.down('KeyD'); for (let i = 0; i < 40; i++) { await g.advance(0.15); const n = await R('d.near'); if (n && near[near.length - 1] !== n) near.push(n); } await g.page.keyboard.up('KeyD'); await g.eval(() => { window.__odyssey.renderEvery = 1; });
  assert(['tinmaus', 'duel', 'mix', 'puffer', 'sitting', 'hats'].every((q) => near.includes(q)), 'you can walk to every booth ' + near.join(','));
  await R('S.rush.rounds.tinmaus = 3; S.odyssey.flags.rushGallow = false; d.use("f_gallow"); return 1'); await g.advance(1.2); assert(await R('d.dlg && d.dlg.scene.id') === 'rush_gallow', 'Gallow has something to say'); await g.shot('rush-7-gallow');
  return { places: seen, near };
};

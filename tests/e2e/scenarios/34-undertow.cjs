// The Undertow (docs/worlds/undertow.md): in by the drain, walk and talk by hand, then somebody who has played before does all
// of it (every room, tool, keeper and chest) through the real realm to the bell, and out again to Lamp VIII.
const { assert, runDialogue } = require('../lib.cjs');
exports.name = '34-undertow'; exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G = window.__odyssey, r = G.current, S = G.state, d = r.debug; ' + (js.includes('return') ? js : 'return ' + js)));
  const until = async (js, n = 60) => { for (let i = 0; i < n; i++) { if (await R(js)) return true; await new Promise((q) => setTimeout(q, 200)); await g.advance(0.1); } return false; };
  const press = async (k, s = 0.15) => { await g.page.keyboard.press(k); await g.advance(s); };
  await g.eval(() => { const G = window.__odyssey, s = G.state; Object.assign(s.odyssey, { revealed: true, name: 'Ada', lampsLit: 7 }); Object.assign(s.odyssey.flags, { arrived: true, metCass: true, metWren: true, undertowKey: true, sawSkyStair: true }); s.deep.cleared = 6; G.travel('nexus3d'); });
  assert(await until('r.id === "nexus3d" && !!d.P'), 'the Nexus'); await g.advance(1);
  await R('d.interactLandmark("drain"); return 1'); assert(await R('d.dlg && d.dlg.scene.id') === 'drain_first', 'the key turns'); await runDialogue(g, []);
  assert(await until('r.id === "undertow"', 120), 'and it is not a drain'); await g.advance(5);
  assert(await R('!!d.box'), 'the way things are, in four lines'); await g.advance(3); await g.shot('undertow-1-arrive'); for (let i = 0; i < 10 && await R('!!d.box'); i++) await press('Space');
  const x0 = await R('d.sim.x'); await g.page.keyboard.down('KeyD'); await g.advance(0.6); await g.page.keyboard.up('KeyD'); assert(await R('d.sim.x') > x0 + 30, 'D walks right'); await press('KeyM'); assert(await R('d.map'), 'M is the map'); await g.shot('undertow-2-map'); await press('KeyM');
  await press('Escape'); assert(await R('!!d.menu'), 'Esc stops it'); await g.shot('undertow-3-pause'); await press('Escape'); assert(!(await R('d.menu')), 'and goes on');
  // the office, by hand
  await R('d.go("cistern", "office"); d.sim.x = 136; d.sim.y = 56; d.sim.dir = "n"; return 1'); await g.advance(0.3); await press('KeyE'); assert(await R('d.box && d.box.name') === 'THE CLERK', 'the Office of Drains is open'); for (let i = 0; i < 8 && !(await R('d.box.choices && d.box.shown >= d.box.text.length')); i++) await press('Space'); await g.advance(0.2); await g.shot('undertow-4-clerk'); await press('ArrowDown'); assert(await R('d.box.sel') === 1, 'answers with the arrow keys'); for (let i = 0; i < 12 && await R('!!d.box'); i++) await press('Space');
  // the hermit sells a breath
  await R('S.under.pearls = 61; d.sim.x = 248; d.sim.y = 88; d.sim.dir = "n"; return 1'); await g.advance(0.2); await press('KeyE'); for (let i = 0; i < 6 && await R('!!d.box'); i++) await press('Space'); await press('KeyE'); for (let i = 0; i < 8 && await R('!!d.box'); i++) await press('Space'); assert(await R('S.under.air') === 1 && await R('S.under.pearls') === 1, 'one breath, never used');
  // running out of air puts you by the door, with what you found
  await R('d.sim.hp = 1; d.sim.hurtT = 0; d.sim.harm(1, 0, 0); return 1'); await g.advance(0.6); await g.shot('undertow-5-out'); await g.advance(4); assert(await R('d.sim.room.id === "drain" && d.sim.hp === d.sim.max && !d.sim.dead'), 'you wake by the door');
  // all of it
  await R('d.go("cistern", "drain"); S.under.pearls = 0; S.under.done.length = 0; d.auto(true); return 1'); await g.eval(() => { window.__odyssey.renderEvery = 1e6; }); const shots = { wheel: 'sluice', keeper: 'sluicekeeper', stones: 'stones', stalls: 'choir', gap: 'gap', web: 'weaver', torches: 'torches', cabins: 'hammocks', doors: 'doors', hold: 'hold' }, seen = new Set(); let done = false;
  for (let i = 0; i < 900 && !done; i++) { await g.advance(1, 'const r = window.__odyssey.current, d = r.debug; if (d && d.sim) { d.sim.hp = d.sim.max; if (d.box) { d.box.shown = 999; d.advance(0); } }'); const q = await R('({ id: r.id, room: d.sim ? d.sim.room.id : "", held: d.sim ? d.sim.held || !!d.box : false, bell: S.under.bell })'); if (shots[q.room] && !seen.has(q.room) && !q.held) { seen.add(q.room); await g.eval(() => { window.__odyssey.renderEvery = 1; }); await g.advance(0.7); await g.shot('undertow-6-' + shots[q.room]); await g.eval(() => { window.__odyssey.renderEvery = 1e6; }); } done = q.bell; }
  const u = await R('({ tools: S.under.tools, w: S.under.weights, coat: S.under.coat, bell: S.under.bell, air: S.under.air, t: S.under.time, wreck: S.armada.wrecks, name: S.armada.names, room: d.sim && d.sim.room.id })'); assert(u.bell && u.tools.length === 3 && u.w.length === 4, 'to the bell ' + JSON.stringify(u)); assert(u.wreck.includes('first_bell'), 'and a nameplate comes up');
  await g.eval(() => { window.__odyssey.renderEvery = 1; }); assert(await until('(d.advance && d.box && (d.box.shown = 999, d.advance(0)), r.id === "nexus3d" && !!d.P)', 160), 'back in the city'); await g.advance(1);
  await R('d.startScene ? 1 : 1'); const L = await g.eval(() => { const G = window.__odyssey; return G.lightOf ? G.lightOf('deep') : null; });
  return { u, L };
};

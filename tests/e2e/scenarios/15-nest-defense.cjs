// The Nest Defense on its 3D beach: a bot plays it through the real simulation, then the clicks a player makes.
const { assert } = require('../lib.cjs');

module.exports.run = async (g) => {
  await g.eval(() => {
    const G = window.__odyssey, s = G.state;
    Object.assign(s.odyssey, { revealed: true, name: 'Ada', lampsLit: 1 });
    Object.assign(s.odyssey.flags, { arrived: true, metCass: true, metCassius: true, metWren: true, sawSkyStair: true, skyArrived: true, foldedPage: true, metPip: true, metBramble: true, flyTutorial: true });
    s.sky.runs = 4; s.sky.morphSeen = 5; s.sky.goal = [true, true, true, true, true, false]; s.sky.td.stars = [3, 2, 1, 0];
    Object.assign(s.sky.up, { ramp: 5, wings: 5, body: 5, rocket: 4, glider: 5, booster: 4 });
    G.renderEvery = 60; // drawing is slow in the software renderer; the simulation still runs every step
    G.travel('skyward');
  });
  await g.advance(4);
  const R = (js) => g.eval(new Function('const r = window.__odyssey.current, S = window.__odyssey.state; ' + (js.includes(';') ? js : 'return ' + js + ';')));
  const start = async (map) => { await R(`r.debug.startDefense(${map}, "normal")`); await g.shot('td-loading'); await R('return r.debug.defense.s3.ready.then(() => true);'); };
  /** how many pixels change when the hero's model (not its shadow) is hidden: 0 means it is not being drawn */
  const heroPixels = () => g.eval(() => {
    const G = window.__odyssey, d = G.current.debug.defense, h = d.g.hero, cv = document.getElementById('gl');
    const grab = (on) => { h.dead = on ? 0 : 1; const n = G.renderEvery; G.renderEvery = 1; d.s3.scene.traverse((o) => { o.castShadow = false; }); G.frame(0); G.renderEvery = n; const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
    const a = grab(true), b = grab(false); h.dead = 0;
    let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++;
    return n;
  });

  await start(0); await g.advance(0.2); await g.shot('m3-14-defense-ready');
  const p0 = await heroPixels(); assert(p0 > 200, 'the hero is drawn on the first board: ' + p0 + ' pixels');
  await R('r.debug.bot()');
  await g.advance(30, 'g.current.debug.bot()'); await g.shot('m3-15-defense-mid-wave');
  for (let i = 0; i < 40 && (await R('r.debug.defense && r.debug.defense.g.state')) === 'play'; i++) await g.advance(10, 'g.current.debug.bot()');
  assert(await R('r.debug.defense.g.state') === 'won', 'the bot defends the Shoreline Nests');
  await g.advance(3.2); await g.shot('m3-16-defense-won');
  await g.eval(() => { window.__odyssey.renderEvery = 1; });
  await g.page.keyboard.press('Enter'); await g.advance(0.3);
  assert(await R('r.debug.mode') === 'nest', 'Continue returns to the Nest');
  assert(!(await R('r.debug.defense')) && await R('return document.getElementById("gl").style.display;') === 'block', 'the beach is put away and the Nest is drawn');

  // a second board in the same session: its penguins once cast shadows but were not drawn
  await start(3); const p3 = await heroPixels(); assert(p3 > 200, 'the hero is drawn on the second board: ' + p3 + ' pixels');
  // a player's clicks land on the 3D stones: open the build ring on stone 0 and build from it
  const pt = await R('const d = r.debug.defense, s = d.g.map.spots[0]; return { x: d.ox + s[0] * d.k, y: d.oy + s[1] * d.k };');
  await g.clickV(pt.x, pt.y); await g.advance(0.1);
  assert(await R('return r.debug.defense.sel && r.debug.defense.sel.kind === "spot" && r.debug.defense.sel.i === 0;'), 'clicking a stone selects it');
  await g.shot('m3-17b-build-menu');
  const b = await R('const q = r.debug.defense.menuButtons.find((q) => !q.disabled); return q && { x: q.x, y: q.y };');
  assert(b, 'the build ring opens'); await g.clickV(b.x, b.y); await g.advance(0.2);
  assert(await R('r.debug.defense.g.towers.length') === 1, 'a tower is built by clicking');
  // every wave flag can be seen and clicked: none hides under a corner button
  const flags = await R('const d = r.debug.defense; return d.g.map.paths.map((p) => { const [x, y] = d.flagAt(p); return [d.ox + x * d.k, d.oy + y * d.k]; });');
  const V = await R('return { h: window.__odyssey.deep.V.h };');
  for (const [, y] of flags) assert(y > 100 && y < V.h - 110, 'a wave flag is clear of the buttons: ' + y);
  await g.clickV(flags[flags.length - 1][0], flags[flags.length - 1][1]); await g.advance(0.2);
  assert(await R('r.debug.defense.g.state') === 'play', 'clicking a flag starts the waves');
  await g.eval(() => { window.__odyssey.renderEvery = 60; });
  await g.advance(20, 'g.current.debug.bot()'); await g.shot('m3-17-last-nest');
  await R('r.debug.defense.done = { stars: 0, quit: true }; return 1;'); await g.advance(0.2);

  // the practice beach, by clicking and pressing only what it points at
  await g.eval(() => { window.__odyssey.renderEvery = 60; });
  await start(-1); const at = (x, y) => R(`const d = r.debug.defense; return { x: d.ox + ${x} * d.k, y: d.oy + ${y} * d.k };`), spot = (i) => R(`const d = r.debug.defense, s = d.g.map.spots[${i}]; return { x: d.ox + s[0] * d.k, y: d.oy + s[1] * d.k };`);
  const slow = async (n) => { await g.eval((n) => { window.__odyssey.renderEvery = n; }, n); }, tick = async () => { await slow(1); await g.advance(0.1); await slow(60); }; // buttons are laid out and clicks read when a frame is drawn
  const key = async (k) => { await slow(1); await g.page.keyboard.press(k); await g.advance(0.1); await slow(60); };
  const step = () => R('r.debug.defense.lesson'), menu = async (i) => { await tick(); const q = await R(`const q = r.debug.defense.menuButtons[${i}]; return { x: q.x, y: q.y };`); await slow(1); await g.clickV(q.x, q.y); await tick(); };
  const click = async (q) => { await slow(1); await g.clickV(q.x, q.y); await tick(); }, until = async (n, s) => { for (let i = 0; i < s && (await step()) < n; i++) await g.advance(1); assert((await step()) >= n, `the lesson moves on to step ${n}: ${await step()}`); };
  await click(await spot(1)); await until(1, 2); await g.shot('m3-18-lesson'); await menu(0); await until(2, 2);
  await key('Space'); await until(4, 60); await click(await spot(1)); await menu(0); await until(5, 2);
  await key('Escape'); await click(await at(585, 400)); await until(6, 20);
  await key('Space'); await until(7, 2); await g.advance(5); await key('Digit1'); await until(9, 80);
  await click(await spot(6)); await menu(1); await until(10, 2); assert(await R('!r.debug.defense.g.towerAt(6)'), 'the far tower is sold');
  await click(await spot(3)); await menu(1); await until(11, 2); await key('Space'); await until(12, 2);
  for (let i = 0; i < 90 && (await R('r.debug.defense.g.state')) === 'play'; i++) await g.advance(1);
  assert(await R('r.debug.defense.g.state') === 'won', 'the practice beach is won'); await g.advance(3); await g.shot('m3-19-lesson-won');
  const stars = await R('JSON.stringify(S.sky.td.stars)'); await key('Enter');
  assert(await R('S.odyssey.flags.nestLesson') === true && stars === await R('JSON.stringify(S.sky.td.stars)'), 'practice is remembered, and is no star');
  await g.eval(() => { window.__odyssey.renderEvery = 1; }); await g.advance(0.2); await g.shot('m3-20-defend');
};

// Learn to Fly: random-input flights (docs/research/launch-upgrade.md rules 7 and 8).
// Each frame the craft must stay framed: inside the middle 70% of the screen across, and never in the top 15%
// (it may skim down to the water line). Every run must end in a results screen, whatever the pilot does.
const { assert, runDialogue } = require('../lib.cjs');
const sky = require('./07-skyward.cjs');

module.exports.options = sky.options;

module.exports.run = async (g) => {
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  await g.advance(0.5);
  await R('r.debug.interactLandmark("skystair")');
  assert(await runDialogue(g), 'the stair narration plays');
  await g.advance(2.0);
  assert(await g.realm() === 'skyward', 'the Sky Stair leads to Skyward');
  await g.advance(2.0);
  assert(await runDialogue(g, [2]), 'arrival dialogue completes');
  await g.advance(0.5);
  // the pilot: random stick changes every 0.2–1 s, sometimes the rocket, sometimes a boost; and a frame check
  const pilot = `
    const r = g.current, f = r.debug.flight; if (!f || f.phase !== 'fly') return;
    const K = D.Input.keys; g.__fl = g.__fl || { next: 0, k: 0, bad: 0, worst: '' , frames: 0 };
    const s = g.__fl; s.frames++;
    if (i >= s.next) { s.next = i + 12 + Math.floor(Math.random() * 48); s.k = [-1, 0, 0, 1, 1][Math.floor(Math.random() * 5)]; K['Space'] = Math.random() < 0.3; if (Math.random() < 0.1) D.Input.pressed['KeyB'] = true; }
    K['ArrowUp'] = s.k > 0; K['ArrowDown'] = s.k < 0;
    const V = D.V, x = f.sx(f.p.x), y = f.sy(f.p.y), wy = f.waterY();
    if (x < V.w * 0.15 || x > V.w * 0.85 || y < V.h * 0.15 || y > wy + 6) { s.bad++; s.worst = Math.round(x) + ',' + Math.round(y) + ' of ' + V.w + 'x' + V.h + ' alt ' + Math.round(f.p.y); }`;
  await g.eval(() => { window.__odyssey.renderEvery = 12; }); // drawing is slow in the software renderer; every step still runs
  // (the first-flight tutorial slows time, so this runs until 3 seconds have really been flown)
  // the worst habit of a first launch: hold ↑ from the ramp. It must climb for 3 seconds, never stall or warn (polish-notes)
  await R('r.debug.launch(0)'); await g.advance(0.3); await g.clickV(500, 300); await g.advance(0.1);
  for (let i = 0; i < 12 && !((await R('(window.__odyssey.__st || {}).t')) > 7.6); i++) await g.advance(1, `const f = g.current.debug.flight; D.Input.keys.ArrowUp = true; const q = g.__st = g.__st || { stalls: 0, warn: 0, t: 0 }; if (f && f.phase === 'fly' && f.p.t < 3 * 2.6) { q.t = f.p.t; if (f.stalled) q.stalls++; q.warn = Math.max(q.warn, f.warn); }`);
  await R('window.__odyssey.deep.Input.keys.ArrowUp = false; return 1;');
  const st = await R('window.__odyssey.__st');
  assert(st.t > 7.5 && st.stalls === 0 && st.warn < 0.6, 'holding up off the ramp never stalls: ' + JSON.stringify(st));
  const ups = [{}, { ramp: 2, wings: 2 }, { ramp: 4, wings: 4, body: 3, rocket: 3, glider: 3, booster: 2 }, { ramp: 6, wings: 6, body: 6, rocket: 5, glider: 5, booster: 4 }];
  for (let run = 0; run < 8; run++) {
    const up = ups[run % ups.length];
    await R(`for (const k of ['ramp','wings','body','rocket','glider','booster']) S.sky.up[k] = ${JSON.stringify(up)}[k] || 0; window.__odyssey.__fl = null; r.debug.finishResults(); r.debug.launch(0)`);
    await g.advance(0.3);
    await g.clickV(500, 300);
    await g.advance(0.2);
    assert(await R('r.debug.flight && r.debug.flight.phase') === 'fly', `run ${run}: a click launches the plane`);
    let ended = false;
    for (let i = 0; i < 260 && !ended; i++) { await g.advance(1, pilot); ended = (await R('r.debug.mode')) === 'results'; }
    await R('const K = window.__odyssey.deep.Input.keys; K.ArrowUp = K.ArrowDown = K.Space = false');
    const fl = await R('window.__odyssey.__fl');
    assert(ended, `run ${run}: the flight ends in a results screen (no stuck state)`);
    assert(fl && fl.frames > 30, `run ${run}: flew for ${fl && fl.frames} frames`);
    assert(fl.bad === 0, `run ${run}: the craft stayed framed every frame (${fl.bad} bad frames; last at ${fl.worst})`);
    if (run === 3) await g.shot('fl-results');
  }
};

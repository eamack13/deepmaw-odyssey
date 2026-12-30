// Chapter XIII's last two days: the Fair (a soup contest you can lose) and the Launch Field. You do one thing in each, the day ends at noon,
// and what you did is standing about in the present afterwards.
const { assert } = require('../lib.cjs');
exports.name = '41-days-that-are-over'; exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G = __odyssey, r = G.current, S = G.state, d = r.debug; ' + (js.includes('return') ? js : 'return ' + js))), draw = (n) => R('G.renderEvery = ' + n + '; return 1');
  const until = async (js, n = 260) => { for (let i = 0; i < n; i++) { if (await R(js)) return true; await draw(1); await g.advance(0.1); await draw(1e6); await new Promise((r) => setTimeout(r, 80)); } throw new Error('never: ' + js + ' · ' + (await R('r.id + " " + (d && d.mode)'))); };
  // talk to the end, taking the choice whose target matches `want` when there is one
  const talkOut = async (want) => { for (let k = 0; k < 160 && (await R('!!d.dlg')); k++) { const c = await R('return d.dlg && d.dlg.choosing ? d.dlg.choices().map((c) => c.to || "") : null'); await draw(1); if (c && c.length) { const i = Math.max(0, c.findIndex((x) => want.test(x))); await g.page.keyboard.press('Digit' + (i + 1)); } else await g.page.keyboard.press('Space'); await g.advance(0.25); await draw(1e6); } assert(!(await R('!!d.dlg')), 'the talk ends'); };
  await R(`G.renderEvery = 1e6; const s = S.odyssey; S.settings.quality = 'low'; Object.assign(s, { revealed: true, name: 'Ada', lampsLit: 12 }); Object.assign(s.flags, { arrived: true, metWren: true, stairWren: true, lensSeen: true, been_festival: true, been_coral: true, keeperOffer: true, been_fair: true, been_launch: true, wrenLetter: true, tideList: true, mayTurn: true }); S.refraction.eras.festival = 'heron'; S.refraction.eras.coral = 'song'; G.travel('refraction'); return 1`);
  await until('d && d.mode === "stair"');
  // the fair, and the soup
  await R("d.toEra('fair'); return 1"); await until('d.mode === "era"'); await draw(1); await g.page.keyboard.press('Space'); await g.advance(0.3); await draw(1e6); await talkOut(/./);
  await R("d.talk('fair_cook'); return 1"); for (let k = 0; k < 90 && !(await R('!!d.soup')); k++) { await draw(1); await g.page.keyboard.press('Space'); await g.advance(0.3); await draw(1e6); } assert(await R('!!d.soup'), 'the contest begins');
  for (let i = 0; i < 5; i++) { for (let k = 0; k < 500 && (await R('return d.soup ? Math.abs(d.soup.needle - d.soup.mark) : 0')) > 0.05; k++) await g.advance(0.02); await draw(1); await g.page.keyboard.press('KeyE'); await g.advance(0.7); await draw(1e6); }
  await until('!d.soup'); await until('!!d.dlg'); await draw(1); await g.advance(1.5); await g.shot('41-soup-over'); await draw(1e6); await talkOut(/./); const act = await R('d.era.act'); assert(['win', 'lose'].includes(act), 'something came of it: ' + act);
  // noon: the day ends whether you like it or not
  await R("for (const i of [1, 2, 3, 4]) d.era.noon(i); return 1"); await draw(6); await g.advance(3); await draw(1); await g.shot('41-fair-noon'); await draw(1e6);
  // the launch field
  await R("d.toEra('launch'); return 1"); await until('d.mode === "era" && d.era.id === "launch"'); await draw(1); await g.page.keyboard.press('Space'); await g.advance(0.4); await g.shot('41-launch'); await draw(1e6); await talkOut(/./);
  assert((await R('d.era.id')) === 'launch', 'the last day is open');
};

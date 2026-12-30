// Return to the Deep: the six stages with the lights out (src/realms/deep/legacy/night.js). Every one is swum end to end with its
// keeper's changed trick running, the original records stay exactly as they were, and the daily dive pays once a day.
const { assert } = require('../lib.cjs');
exports.name = '35-dark-dives'; exports.options = {};
exports.run = async (g) => {
  const ev = (js) => g.eval(new Function('const g = window.__odyssey, D = g.deep, G = D.G, S = g.state; ' + (js.includes('return') ? js : 'return ' + js)));
  await ev('const s = S.odyssey; s.revealed = true; s.name = "Ada"; s.lampsLit = 6; s.flags.arrived = true; D.SAVE.cleared = 6; D.SAVE.form = D.data.HERO_FORMS.length - 1; Object.assign(D.SAVE.ab, { ironjaw: true, rudder: true, glow: true }); D.SAVE.stars.shallows = { clear: true }; D.SAVE.best.shallows = 99; g.travel("deep"); return 1');
  for (let i = 0; i < 60 && !(await ev('g.current.id === "deep" && G.state === "map"')); i++) await g.advance(0.2);
  assert(!(await ev('D.night.nightOpen()')), 'not before Lamp VII'); await ev('S.odyssey.lampsLit = 7; return 1'); await g.advance(1.5); const before = await ev('JSON.stringify([D.SAVE.stars, D.SAVE.best, D.SAVE.cleared])');
  await g.shot('dark-1-map-lights-on'); const y = await ev('D.V.h - 89'); await g.clickV(120, y); await g.advance(0.3); assert(await ev('G.dark'), 'the switch on the map'); await g.shot('dark-2-map');
  const out = [];
  for (let si = 0; si < 6; si++) {
    await ev(`D.night.startNight(${si}, false); G.__b = 0; return 1`); let shot = 0, done = false; const id = await ev('D.LV.st.id'); assert(await ev('D.LV.st.dark > 0.9 && D.data.STAGES.every((s) => s.dark < 0.94)'), 'only this dive is dark'); let shots = 0;
    for (let t = 0; t < 420 && !done; t++) {
      const r = await g.eval(() => { const g = window.__odyssey, D = g.deep, G = D.G, PL = D.PL, LV = D.LV; let n = 0; for (let i = 0; i < 60; i++) { if (G.state === 'play') { PL.inv = 9; PL.hp = PL.maxHp; if (!G.boss) { const amb = LV.ambushes.find((A) => A.state === 'active'); if (amb) for (const e of amb.spawned) D.test.killEnemy(e); PL.x += 12; const nx = PL.x + 60, bl = LV.rocks.some((k) => Math.abs(k.x - nx) < k.r + 40 && Math.abs(k.y - LV.midAt(nx)) < k.r + 40), ty = bl ? (LV.ceilAt(nx) + (LV.midAt(nx) - LV.gapAt(nx) * 0.2)) / 2 : LV.midAt(PL.x); PL.y += (ty - PL.y) * 0.25; PL.vx = 200; PL.vy = 0; } else if (!G.bossIntro) { G.__b += 1 / 60; if (G.__b > 10.5) D.test.killBoss(); } } g.frame(1 / 60); n = Math.max(n, G.projs.length); } return { state: G.state, b: G.__b, n, lamp: G.night && G.night.out > 0 }; });
      shots = Math.max(shots, r.b > 0 ? r.n : 0); if (id === 'twilight' && r.lamp) shots = 99; if (t === 6) await g.shot(`dark-3-${id}`); if (r.b > (id === 'twilight' ? 6.5 : 4) && shot < 1 && r.state === 'play') { shot++; await g.shot(`dark-4-${id}-keeper-${shot}`); } if (r.state === 'results') done = true;
    }
    assert(done, id + ': swum in the dark, start to finish'); assert(shots > 0, id + ': the keeper has its new trick'); await g.advance(3); if (!si) await g.shot('dark-5-result'); await ev('D.test.afterResults(); return 1'); assert(await ev('G.state === "map"'), 'back to the map'); out.push([id, shots]);
  }
  const mine = await ev('({ n: S.under.night.length, kept: JSON.stringify([D.SAVE.stars, D.SAVE.best, D.SAVE.cleared]) })'); assert(mine.n >= 6, 'six halves of light ' + mine.n); const a = JSON.parse(before), b = JSON.parse(mine.kept); for (const k in b[0]) delete b[0][k].seenBoss; for (const k in b[0]) if (!Object.keys(b[0][k]).length) delete b[0][k]; assert(JSON.stringify(a) === JSON.stringify(b), 'the first dives keep their own records ' + mine.kept);
  const day = await ev('const p = D.SAVE.pearls; D.night.startNight(D.night.dailyDive().si, true); G.__b = 0; const b = D.PL; b.inv = 99; b.x = D.LV.arena.x0 + 200; b.y = D.LV.midAt(b.x); return p'); await ev('for (let i = 0; i < 900 && G.state === "play"; i++) { D.PL.inv = 9; if (G.boss && !G.bossIntro && i > 300) D.test.killBoss(); g.frame(1 / 60); } return 1'); assert(await ev('G.state === "results" && D.SAVE.daily.streak === 1 && D.SAVE.pearls > ' + day), 'today’s dive pays'); await g.advance(3); await g.shot('dark-6-daily'); await ev('D.test.afterResults(); return 1');
  await ev('D.startStage(0); return 1'); assert(await ev('!G.night && D.LV.st.dark === 0'), 'an ordinary dive is an ordinary dive'); return out;
};

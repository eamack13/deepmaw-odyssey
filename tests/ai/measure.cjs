// The battle test of docs/iron-tide-combat.md, section 11.8: missions played by the bot with nothing drawn, and the enemy AI measured.
//   DMO_BUILD=<html> node tests/ai/measure.cjs [missions 0,1,2] [seconds] [runs]
const { launch, openGame } = require('../e2e/lib.cjs'); const B22 = require('../e2e/scenarios/22-ballistics.cjs');
const MI = (process.argv[2] || '0,1,2,3,4').split(',').map(Number), SEC = +(process.argv[3] || 120), RUNS = +(process.argv[4] || 1);
const watch = () => {
  const b = window.__odyssey.current.debug.battle, S = window.__m = { t: 0, drive: 0, crawl: 0, jam: 0, units: 0, close: 0, shots: 0, hits: 0, pens: 0, friend: 0, ai: 0, frames: 0, idle: 0, long: {}, dry: 0 }; const jams = new Map(), want = new Map();
  const wrap = (u) => { if (u.__w) return; u.__w = true; const d = u.body.drive.bind(u.body); u.body.drive = (t, s, dt, m) => { want.set(u, t); return d(t, s, dt, m); }; };
  const fire = b.fire.bind(b); b.fire = (u) => { const r = fire(u); if (r && !u.player && u.st.role !== 'flak') { S.shots++; b.shells[b.shells.length - 1].__ai = true; } return r; };
  const hit = b.hitTank.bind(b); b.hitTank = (u, s, p, n) => { const hp = u.hp, r = hit(u, s, p, n); if (s.__ai && !s.__c) { s.__c = true; if (u.team === s.team) S.friend++; else { S.hits++; if (hp - u.hp > 5) S.pens++; } } return r; };
  const ai = b.ai.bind(b); b.ai = (u, dt) => { const t = performance.now(); ai(u, dt); S.ai += performance.now() - t; };
  window.__go = (sec) => { const dt = 1 / 30; for (let k = 0; k < sec * 30 && b.state === 'play'; k++) { b.player.hp = Math.max(b.player.hp, b.player.maxHp * 0.6); for (const u of b.units) wrap(u); b.step(dt, b.botInput()); S.t += dt; S.frames++;
    const L = b.units.filter((u) => u.alive && !u.player && !u.hulk && !u.quarter); for (const u of L) { S.units += dt; const w = want.get(u) ?? 0, v = Math.abs(u.body.speed); if (Math.abs(w) > 0.1 && u.tracks <= 0) { S.drive += dt; if (v < 0.5) { S.crawl += dt; const j = (jams.get(u) ?? 0) + dt; jams.set(u, j); if (j > S.jam) { S.jam = j; const p = b.unitPos(u); S.where = [u.kind, u.team, Math.round(p.x), Math.round(p.z), u.ai.state ?? '']; } } else jams.set(u, 0); } else jams.set(u, 0);
      const p = b.unitPos(u); if (L.some((o) => o !== u && o.team === u.team && b.unitPos(o).distanceTo(p) < 12)) S.close += dt; } } return b.state; };
};
(async () => {
  const br = await launch(), all = []; for (const mi of MI) for (let r = 0; r < RUNS; r++) {
    const g = await openGame(br, B22.options); await B22.battle(g, mi); await g.eval(() => { window.__odyssey.renderEvery = 1e6; }); await g.eval(watch); if (r) await g.eval((n) => { const b = window.__odyssey.current.debug.battle; for (let i = 0; i < n * 7; i++) b.R(); }, r);
    let st = 'play'; for (let k = 0; k < SEC && st === 'play'; k += 10) st = await g.eval((n) => window.__go(n), 10); const m = await g.eval(() => window.__m); all.push(m);
    const p = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : 0); console.log(`mission ${mi} (${Math.round(m.t)} s, ${st}): crawling ${p(m.crawl, m.drive)}% longest jam ${m.jam.toFixed(1)} s ${JSON.stringify(m.where ?? [])} | bunched ${p(m.close, m.units)}% | ${m.shots} shots, ${m.hits} hits (${p(m.hits, m.shots)}%), ${m.pens} hurt (${p(m.pens, m.hits)}%), ${m.friend} on friends | AI ${(m.ai / m.frames).toFixed(2)} ms`); if (g.errors.length) console.log('errors', g.errors.slice(0, 2)); await g.page.close();
  }
  const s = (k) => all.reduce((a, m) => a + m[k], 0), p = (a, b) => Math.round((1000 * a) / Math.max(1e-6, b)) / 10; console.log(`ALL: crawling ${p(s('crawl'), s('drive'))}% jam ${Math.max(...all.map((m) => m.jam)).toFixed(1)} s | bunched ${p(s('close'), s('units'))}% | shots ${s('shots')} hits ${p(s('hits'), s('shots'))}% hurt ${p(s('pens'), s('hits'))}% friends ${s('friend')} | AI ${(s('ai') / s('frames')).toFixed(2)} ms`); await br.close();
})();

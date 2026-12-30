// The automatic battle test (docs/iron-tide-combat.md 11.8): whole battles without drawing, on many throws of the dice, measured
// against the document's table. Slow, so it is run by hand:  node tests/e2e/battles.cjs <build.html> <missions 0,1,..> <seeds> <seconds>
process.env.DMO_BUILD = process.argv[2] || process.env.DMO_BUILD || '';
const { launch, openGame } = require('./lib.cjs'), S22 = require('./scenarios/22-ballistics.cjs');
const missions = (process.argv[3] || '0,1,3,4,5,6,7,8,9').split(',').map(Number), seeds = +(process.argv[4] || 3), secs = +(process.argv[5] || 150);
const measure = ({ i, seed, secs }) => {
  const D = window.__odyssey.current.debug; window.__odyssey.renderEvery = 1e6; let q = seed * 7919 + 13; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, real = Math.random; Math.random = rnd; D.startBattle(i, false, seed); const b = D.battle; for (let k = 0; k < seed * 17; k++) b.rnd();
  const M = { drive: 0, crawl: 0, jam: 0, close: 0, all: 0, shots: 0, hits: 0, pierce: 0, still: 0, stillHit: 0, friend: 0, blind: 0, far: 0, first: [], ms: 0, n: 0, idle: 0, idleWho: '', attacks: 0, flanks: 0, worst: 0, state: '' }, J = new Map(), I = new Map(), want = new Map(), seen = new Map();
  const fire = b.fire.bind(b), hit = b.hitTank.bind(b), ai = b.ai.bind(b); b.ai = (u, dt) => { const t = performance.now(); ai(u, dt); M.ms += performance.now() - t; };
  b.fire = (u) => { const r = fire(u); if (!r || u.player || u.st.role === 'flak') return r; const s = b.shells[b.shells.length - 1]; s.ai1 = u; M.shots++; const t = u.ai.target; if (t) { const d = b.unitPos(t).distanceTo(b.unitPos(u)); if (d > 900 && u.st.role !== 'artillery') M.far++; if (!u.ai.mark && !u.ai.mem.get(t.id) && !b.minds.board[u.team].get(t.id)) M.blind++; if (Math.abs(t.body.speed) < 0.5 && d < 450 && u.st.role !== 'artillery') { M.still++; s.still = 1; } } return r; };
  b.hitTank = (u, s, p, n) => { if (s.ai1) { const by = s.ai1; s.ai1 = 0; if (u.team === s.team) M.friend++; else { M.hits++; if (s.still) M.stillHit++; const hp = u.hp, tr0 = u.tracks, r = hit(u, s, p, n); if (hp - u.hp > s.dmg * 0.1 || u.tracks > tr0) M.pierce++; return r; } } return hit(u, s, p, n); };
  for (let k = 0; k < secs * 30 && b.state === 'play'; k++) {
    b.player.hp = b.player.maxHp; for (const u of b.units) if (!u.w1) { u.w1 = 1; const d = u.body.drive.bind(u.body); u.body.drive = (t, ...r) => { want.set(u, t); return d(t, ...r); }; }
    const t0 = performance.now(); b.step(1 / 30, b.botInput()); M.worst = Math.max(M.worst, performance.now() - t0); M.n++; const L = b.units.filter((u) => u.alive && !u.player && !u.hulk && !u.quarter && u.st.role !== 'flak');
    // an attack round the side: a crew that has been on its way for 6 s or more; it got there if it stood more than 53 degrees off the enemy's nose within 420 m
    for (const u of L) { const t = u.ai.job === 'flank' && u.ai.target; if (!t) { if (u.ai.job !== 'flank') u.w2 = 0; continue; } u.w2 = (u.w2 || 0) + 1 / 30; const f = t.body.forward(), q0 = b.unitPos(u).sub(b.unitPos(t)), l = Math.hypot(q0.x, q0.z), n = (f.x * q0.x + f.z * q0.z) / l / (Math.hypot(f.x, f.z) || 1); if (u.w2 > 6 && !u.w3) { u.w3 = 1; M.attacks++; } if (u.w3 === 1 && l < 420 && n < 0.6) { u.w3 = 2; M.flanks++; } }
    for (const u of L) { M.all++; const v = Math.abs(u.body.speed), p = b.unitPos(u); if (Math.abs(want.get(u) ?? 0) > 0.1 && u.tracks <= 0) { M.drive++; if (v < 0.5) { M.crawl++; const j = (J.get(u) ?? 0) + 1 / 30; J.set(u, j); M.jam = Math.max(M.jam, j); } else J.set(u, 0); } else J.set(u, 0); if (L.some((o) => o !== u && o.team === u.team && b.unitPos(o).distanceTo(p) < 12)) M.close++;
      const why = u.ai.hold || u.ai.target || u.tracks > 0 || u.reload > 0 || u.st.role === 'artillery'; if (v < 0.3 && !why && Math.abs(want.get(u) ?? 0) < 0.1) { const j = (I.get(u) ?? 0) + 1 / 30; I.set(u, j); if (j > M.idle) { M.idle = j; M.idleWho = `${u.kind}${u.truck ? ' truck' : ''} t${u.team} ${u.ai.drv.why ?? ''} ${u.ai.state ?? ''}`; } } else I.set(u, 0); }
  }
  M.state = b.state; Math.random = real; return M;
};
(async () => {
  const br = await launch(), g = await openGame(br, S22.options); await S22.camp(g); const T = {}; const pc = (a, b) => (b ? ((100 * a) / b).toFixed(1) + '%' : '-');
  const line = (n, m) => console.log(`${n}: crawl ${pc(m.crawl, m.drive)}, jam ${m.jam.toFixed(1)} s, bunched ${pc(m.close, m.all)}, shots ${m.shots}, hit ${pc(m.hits, m.shots)} (still, <450 m: ${pc(m.stillHit, m.still)}), of hits that do something ${pc(m.pierce, m.hits)}, friends ${m.friend}, unseen ${m.blind}, too far ${m.far}, flankers ${m.flanks}/${m.attacks}, idle ${m.idle.toFixed(1)} s [${m.idleWho}], ai ${(m.ms / m.n).toFixed(2)} ms, worst step ${m.worst.toFixed(0)} ms ${m.state}`);
  for (const i of missions) { const A = {}; for (let s = 1; s <= seeds; s++) { const m = await g.eval(measure, { i, seed: s, secs }); for (const K of [A, T]) for (const k of Object.keys(m)) if (typeof m[k] === 'number') { if (['jam', 'idle', 'worst'].includes(k)) { if (m[k] > (K[k] ?? 0)) { K[k] = m[k]; if (k === 'idle') K.idleWho = m.idleWho; } } else K[k] = (K[k] ?? 0) + m[k]; } A.state = (A.state ?? '') + ' ' + m.state; } line(`mission ${i}`, A); }
  T.state = ''; line('ALL', T); console.log('errors', g.errors.length); await br.close();
})();

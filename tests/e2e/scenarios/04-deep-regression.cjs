// Regression: all six original stages and bosses, played start to finish by a bot.
// The bot is invulnerable and swims at high speed; ambush waves are culled; each boss gets
// several seconds of real fighting (its AI runs against the bot) before it is finished off.
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  for (let si = 0; si < 6; si++) {
    await g.eval((si) => window.__odyssey.deep.startStage(si), si);
    let phase = 'swim', t = 0, bossT = 0, shots = 0;
    while (t < 400) {
      const r = await g.eval(() => {
        const g = window.__odyssey, D = g.deep, G = D.G, PL = D.PL, LV = D.LV;
        for (let i = 0; i < 60; i++) {
          if (G.state === 'play') {
            PL.inv = 9; PL.hp = PL.maxHp;
            if (!G.boss) {
              const amb = LV.ambushes.find((A) => A.state === 'active');
              if (amb) for (const e of amb.spawned) D.test.killEnemy(e);
              PL.x += 12;
              const nx = PL.x + 60, blocked = LV.rocks.some((k) => Math.abs(k.x - nx) < k.r + 40 && Math.abs(k.y - LV.midAt(nx)) < k.r + 40);
              const ty = blocked ? (LV.ceilAt(nx) + (LV.midAt(nx) - LV.gapAt(nx) * 0.2)) / 2 : LV.midAt(PL.x);
              PL.y += (ty - PL.y) * 0.25; PL.vx = 200; PL.vy = 0;
            } else if (!G.bossIntro) {
              G.__bossT = (G.__bossT || 0) + 1 / 60;
              if (G.__bossT > 6) D.test.killBoss();
            }
          }
          g.frame(1 / 60);
        }
        return { state: G.state, boss: !!G.boss, intro: !!G.bossIntro, x: PL.x, bossT: G.__bossT || 0 };
      });
      t += 1;
      if (r.boss && shots === 0) { await g.shot(`m1-stage${si + 1}-boss`); shots++; }
      if (t === 3) await g.shot(`m1-stage${si + 1}-dive`);
      if (r.state === 'results') { phase = 'results'; break; }
    }
    assert(phase === 'results', `stage ${si + 1}: reached the results screen`);
    await g.advance(3);
    await g.shot(`m1-stage${si + 1}-results`);
    const after = await g.eval(() => { const D = window.__odyssey.deep; D.test.afterResults(); if (D.G.state === 'evolve') D.test.afterEvolve(); D.G.__bossT = 0; return { state: D.G.state, cleared: D.SAVE.cleared }; });
    assert(after.cleared === si + 1, `stage ${si + 1}: progress saved (cleared=${after.cleared})`);
  }
  const end = await g.eval(() => window.__odyssey.deep.G.state);
  assert(end === 'ending', 'after the Leviathan the ending begins, got ' + end);
  await g.shot('m1-ending');
  await g.advance(8.5);
  assert(await g.realm() === 'reveal', 'and then the glass cracks (the Reveal)');
};

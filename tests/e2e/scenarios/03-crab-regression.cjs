// Regression test for the "glitchy crab opening" in Stage 1 (Sunlit Shallows). See docs/audit.md.
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  await g.eval(() => window.__odyssey.deep.startStage(0));
  await g.advance(0.2);
  // --- 1. crabs walking the slopes of the second segment: they must stay on the floor every frame
  const slope = await g.eval(() => {
    const g = window.__odyssey, D = g.deep;
    const crabs = D.G.enemies.filter((e) => e.type === 'crab' && e.x < 2000);
    let maxOff = 0, frames = 0, jitter = 0;
    const lastDy = new Map();
    for (let i = 0; i < 600; i++) {
      D.PL.x = 300; D.PL.y = D.LV.midAt(300); D.PL.inv = 9; // keep the diver out of the way
      for (const c of crabs) { c.cd = 0; c.state = 'idle'; } // pure patrol
      const before = crabs.map((c) => c.y);
      g.frame(1 / 60); frames++;
      crabs.forEach((c, k) => {
        const off = Math.abs(c.y - D.test.walkerGround(c)); maxOff = Math.max(maxOff, off);
        const dy = c.y - before[k], prev = lastDy.get(c);
        // vertical motion must follow the terrain: count frames where it reverses while the ground does not
        if (prev !== undefined && Math.sign(dy) !== Math.sign(prev) && Math.abs(dy) > 0.5 && Math.abs(prev) > 0.5) jitter++;
        lastDy.set(c, dy);
      });
    }
    return { n: crabs.length, maxOff, frames, jitter };
  });
  assert(slope.n >= 2, 'found the slope crabs');
  assert(slope.maxOff < 0.01, 'crabs stay exactly on the floor (max offset ' + slope.maxOff.toFixed(3) + 'px)');
  assert(slope.jitter <= 2, 'no vertical jitter on slopes (' + slope.jitter + ' reversals)');
  // --- 2. the Crab Ring: trigger the ambush and push a crab into the boulder
  const ring = await g.eval(() => {
    const g = window.__odyssey, D = g.deep, LV = D.LV;
    const A = LV.ambushes[0];
    const cx = (A.a + A.b) / 2;
    D.PL.x = cx; D.PL.y = LV.ceilAt(cx) + 90; D.PL.inv = 9;
    for (let i = 0; i < 120; i++) { D.PL.x = cx; D.PL.y = LV.ceilAt(cx) + 90; D.PL.inv = 9; g.frame(1 / 60); }
    const crabs = A.spawned.filter((e) => e.type === 'crab' && !e.dead);
    const rock = LV.rocks.filter((k) => k.x > A.a && k.x < A.b).sort((a, b) => b.y - a.y)[0];
    const victim = crabs[0];
    victim.x = rock.x - rock.r - victim.r; victim.home.x = rock.x + 60; // patrol target is inside the rock
    let maxOff = 0, minGap = 1e9, maxStep = 0;
    for (let i = 0; i < 600; i++) {
      D.PL.x = cx + 300; D.PL.y = LV.ceilAt(cx + 300) + 90; D.PL.inv = 9;
      for (const c of crabs) { c.cd = 2; if (c.state !== 'idle') c.state = 'idle'; }
      const y0 = victim.y, x0 = victim.x;
      g.frame(1 / 60);
      maxOff = Math.max(maxOff, Math.abs(victim.y - D.test.walkerGround(victim)));
      minGap = Math.min(minGap, Math.abs(victim.x - rock.x) - rock.r);
      maxStep = Math.max(maxStep, Math.hypot(victim.x - x0, victim.y - y0));
    }
    return { state: A.state, crabs: crabs.length, maxOff, minGap, maxStep, rockR: rock.r };
  });
  assert(ring.state === 'active', 'Crab Ring ambush triggered (' + ring.state + ')');
  assert(ring.crabs >= 1, 'Crab Ring spawned crabs');
  assert(ring.maxOff < 0.01, 'crab pressed against the boulder stays on the floor (' + ring.maxOff.toFixed(3) + ')');
  assert(ring.minGap > 0, 'crab never sinks into the boulder (gap ' + ring.minGap.toFixed(1) + ')');
  assert(ring.maxStep < 8, 'crab never jumps (max step ' + ring.maxStep.toFixed(2) + 'px/frame)');
  await g.shot('m0-crab-ring');
  // --- 3. a lunge knocks a crab into the air: it must fall back down smoothly, not teleport
  const kb = await g.eval(() => {
    const g = window.__odyssey, D = g.deep;
    const c = D.G.enemies.filter((e) => e.type === 'crab' && !e.dead).sort((a, b) => Math.abs(a.x - D.PL.x) - Math.abs(b.x - D.PL.x))[0];
    c.hp = 99; c.stun = 0; c.spawnT = 0; c.kb = 0.55; c.vx = 380; c.vy = -420; c.state = 'idle';
    let maxStep = 0, landed = false, airborne = false, frames = 0;
    for (let i = 0; i < 240; i++) {
      D.PL.inv = 9; const y0 = c.y; g.frame(1 / 60); frames++;
      maxStep = Math.max(maxStep, Math.abs(c.y - y0));
      if (c.air) airborne = true;
      if (airborne && !c.air) { landed = true; break; }
    }
    return { maxStep, landed, airborne, frames, off: Math.abs(c.y - D.test.walkerGround(c)) };
  });
  assert(kb.airborne && kb.landed, 'knocked crab flies and lands (' + JSON.stringify(kb) + ')');
  assert(kb.maxStep < 25, 'no teleport to the floor (max ' + kb.maxStep.toFixed(1) + 'px/frame)');
  assert(kb.off < 0.01, 'back on the floor after landing');
};

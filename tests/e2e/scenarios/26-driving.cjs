// Driving in a real battle (docs/iron-tide-combat.md, section 6): it rolls on, shoves light tanks aside, and walls give way.
const { assert } = require('../lib.cjs'); const B22 = require('./22-ballistics.cjs');
exports.name = '26-driving'; exports.options = B22.options;
exports.run = async (g) => {
  await B22.battle(g, 0); await g.eval(() => { window.__odyssey.renderEvery = 1e6; });
  const r = await g.eval(() => {
    const b = window.__odyssey.current.debug.battle, me = b.player, T = b.W.T, idle = { throttle: 0, steer: 0, fire: false }, go = { ...idle, throttle: 1 }, out = {}; b.minds.tick = () => {}; b.ai = (u, dt) => u.body.drive(0, 0, dt); const V = me.body.chassis.position.constructor;
    const h = (x, z) => { const q = b.P.ray(new V(x, 900, z), new V(x, -50, z), me.body.chassis); return q.hasHit ? q.hitPointWorld.y : 0; };
    const put = (u, x, z, a) => { const c = u.body.chassis; c.position.set(x, h(x, z) + u.st.spec.hgt / 2 + 0.8, z); c.quaternion.setFromEuler(0, a, 0); c.velocity.setZero(); c.angularVelocity.setZero(); u.body.yawRate = 0; };
    const run = (sec, inp, each) => { for (let i = 0; i < sec * 60; i++) { b.step(1 / 60, inp); if (each?.() === false) break; } };
    // the flattest open 120 m on the map
    let best = null; for (let x = -800; x <= 800; x += 40) for (let z = -800; z <= 700; z += 40) { const y0 = h(x, z); if (y0 < T.waterY + 2) continue; let w = 0; for (let k = 0; k <= 12; k++) for (const s of [-4, 0, 4]) w = Math.max(w, Math.abs(h(x + s, z + k * 11) - y0)); if (b.W.houses.some((q) => Math.hypot(q.obj.group.position.x - x, q.obj.group.position.z - z - 60) < 80)) continue; if (!best || w < best.w) best = { x, z, w }; } out.flat = best;
    put(me, best.x, best.z, 0); run(1.5, idle); run(11, go, () => me.body.speed < 9.5 || me.body.chassis.position.z < best.z + 60); const v0 = me.body.speed, z0 = me.body.chassis.position.z; run(9, idle, () => Math.abs(me.body.speed) > 0.05); out.coast = { v0, d: me.body.chassis.position.z - z0, end: me.body.speed };
    const foe = b.units.find((u) => u.team === 1 && u.kind === 'minnow') ?? b.units.filter((u) => u.team === 1 && !u.hulk).sort((a, c) => a.st.spec.mass - c.st.spec.mass)[0];
    put(me, best.x, best.z, 0); put(foe, best.x, best.z + 55, Math.PI / 2); foe.hp = foe.maxHp; me.hp = me.maxHp; run(1, idle); const f0 = foe.body.chassis.position.z; run(14, go, () => foe.hp === foe.maxHp); const hit = me.body.last; run(1.5, go); out.ram = { kind: foe.kind, at: hit, foe: foe.maxHp - foe.hp, me: me.maxHp - me.hp, max: me.maxHp, moved: foe.body.chassis.position.z - f0, on: me.body.speed };
    // through a house
    if (foe.alive) put(foe, best.x + 200, best.z, 0); let hs = null; for (const q of b.W.houses) { if (q.ruined || q.kind === 'big') continue; const p = q.obj.group.position; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, sx = p.x - Math.sin(a) * 26, sz = p.z - Math.cos(a) * 26; let w = 0, clear = true; for (let d = 0; d <= 26; d += 4) { const x = sx + Math.sin(a) * d, z = sz + Math.cos(a) * d; if (d < 17) w = Math.max(w, Math.abs(h(x, z) - h(sx, sz))); } if (b.W.houses.some((o) => o !== q && Math.hypot(o.obj.group.position.x - sx, o.obj.group.position.z - sz) < 15)) clear = false; if (clear && (!hs || w < hs.w)) hs = { q, a, sx, sz, w }; } }
    put(me, hs.sx, hs.sz, hs.a); run(1, idle); let t = 0; run(14, go, () => { t += 1 / 60; return !hs.q.ruined; }); out.wall = { t, down: hs.q.ruined, standing: hs.q.obj.standing, w: hs.w }; return out;
  });
  assert(r.coast.v0 > 6 && r.coast.d > 6 && r.coast.d < 40 && Math.abs(r.coast.end) < 0.3, `it rolls on and stops ${JSON.stringify(r.coast)}`);
  assert(r.ram.foe > 60 && r.ram.foe > r.ram.me * 2 && r.ram.me <= r.ram.max * 0.35, `the light tank comes off worse ${JSON.stringify(r.ram)}`); assert(r.ram.moved > 2, `it is shoved aside ${JSON.stringify(r.ram)}`);
  assert(r.wall.down, `the Maus goes through a house ${JSON.stringify(r.wall)}`); return r;
};

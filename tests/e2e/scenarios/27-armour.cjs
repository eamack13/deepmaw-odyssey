// The sight and the shell agree, turrets can be hit, bursts are honest (docs/iron-tide-combat.md, section 5).
const { assert } = require('../lib.cjs'); const B22 = require('./22-ballistics.cjs');
exports.name = '27-armour'; exports.options = B22.options;
exports.run = async (g) => {
  await B22.battle(g, 0); await g.eval(() => { window.__odyssey.renderEvery = 1e6; });
  const r = await g.eval(() => {
    const b = window.__odyssey.current.debug.battle, me = b.player, V = b.unitPos(me).constructor, out = { n: 0, same: 0, near: 0, bad: [], plates: {} }; let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const foes = b.units.filter((u) => u.team === 1 && u.alive && !u.hulk), P = me.body.chassis.position, base = { x: P.x, y: P.y + 260, z: P.z }; // up in clear air, so nothing else is in the way
    let got = null; const real = b.hitTank.bind(b); b.hitTank = (u, q, p, S) => { got = S; }; b.explode = () => {};
    P.set(base.x, base.y, base.z); me.body.chassis.quaternion.set(0, 0, 0, 1);
    for (let i = 0; out.n < 200 && i < 1500; i++) {
      const u = foes[i % foes.length], c = u.body.chassis, d = 60 + R() * 640, a = R() * 6.28, was = [c.position.clone(), c.quaternion.clone(), u.yaw]; c.position.set(base.x + Math.sin(a) * d, base.y + (R() - 0.5) * 40, base.z + Math.cos(a) * d); c.quaternion.setFromEuler((R() - 0.5) * 0.5, R() * 6.28, (R() - 0.5) * 0.4); u.yaw = R() * 6.28;
      me.yaw = a; me.pitch = 0; me.model.turret.rotation.y = a; me.model.group.position.set(base.x, base.y - 1.6, base.z); me.model.group.quaternion.set(0, 0, 0, 1); me.model.group.updateMatrixWorld(true);
      const m = b.muzzlePos(me), look = b.unitPos(u).add(new V((R() - 0.5) * 4, (R() - 0.3) * 2.4, (R() - 0.5) * 4)).sub(m).normalize(), h = b.tankOn(m, look, 2000, { pen: 1, cal: 1, kind: 'bullet' }, 0, me);
      if (h && h.u === u) { const J = b.judge(me, u, h.s.at); if (J && J.plate !== undefined) {
        // lay the gun on that point and fly a real shell at it
        const L = h.s.at.distanceTo(m), v = b.shellSpeed(me), rd = b.roundOf(me); let dir = h.s.at.clone().sub(m); const flat = Math.hypot(dir.x, dir.z), e = Math.atan2(dir.y, flat) + (9.82 * flat) / (2 * v * v) / Math.cos(Math.atan2(dir.y, flat)); dir = new V(dir.x / flat * Math.cos(e), Math.sin(e), dir.z / flat * Math.cos(e));
        got = null; b.shells.length = 0; const q = { pos: m.clone(), vel: dir.multiplyScalar(v), team: 0, dmg: 400, pen: rd.pen, cal: rd.cal, splash: 0, owner: me, life: 9, kind: 'ap', bounced: 0 }; b.shells.push(q); for (let k = 0; k < 400 && b.shells.length; k++) b.stepShells(1 / 60);
        if (got && got.at.distanceTo(h.s.at) < 0.12) { out.n++; out.plates[got.plate] = (out.plates[got.plate] || 0) + 1; if (got.res.what === J.res.what) out.same++; else if (J.res.near) out.near++; else out.bad.push([u.kind, Math.round(L), J.plate, J.res.what, J.ang.toFixed(3), got.plate, got.res.what, got.ang.toFixed(3)].join(' ')); } } }
      c.position.copy(was[0]); c.quaternion.copy(was[1]); u.yaw = was[2];
    }
    // the turret is there to be hit, and a burst beside a tank is worth less than one on it, and less again behind a wall
    delete b.hitTank; delete b.explode; b.hitTank = real; return out;
  });
  console.log('    sight against shell', JSON.stringify({ ...r, bad: r.bad.slice(0, 6), nbad: r.bad.length }));
  assert(r.n === 200, 'two hundred shells landed where the sight said ' + r.n); assert(r.bad.length <= 2, 'the sight and the shell agree ' + r.bad.slice(0, 5).join(' | ')); assert(Object.keys(r.plates).some((k) => k.startsWith('turret')), 'turrets can be hit ' + JSON.stringify(r.plates));
  const h = await g.eval(() => { const b = window.__odyssey.current.debug.battle, miss = []; let n = 0; for (const u of b.units) if (u.alive && !u.truck) for (let k = 0; k < 24; k++) { const at = b.heart(u), V = at.constructor, from = at.clone().add(new V(Math.sin(k * 0.262) * 9, 0.4, Math.cos(k * 0.262) * 9)), q = b.tankOn(from, at.clone().sub(from).normalize(), 20, { pen: 1, cal: 1, kind: 'bullet' }, 0, null); n++; if (!q || q.u !== u || q.s.at.distanceTo(from) > 11) miss.push(u.kind + ' ' + k * 15); } return { n, miss }; });
  assert(h.n > 100 && !h.miss.length, 'the aim help lays the gun on the tank itself, from every side ' + JSON.stringify(h).slice(0, 200));
  const t = await g.eval(() => { const b = window.__odyssey.current.debug.battle, me = b.player, u = b.units.find((x) => x.team === 1 && x.alive && !x.hulk), p = b.stance(u), V = p.pos.constructor, hit = (pen, dmg) => { me.hp = me.maxHp; const q = b.stance(me); b.hitTank(me, { pos: new V(), vel: new V(-400, 0, 0).applyQuaternion(q.q), team: 1, dmg, pen, cal: 160, splash: 0, owner: null, life: 4, kind: 'ap', bounced: 0 }, q.pos.clone().add(new V(2, 1.8, 0).applyQuaternion(q.q))); return (me.maxHp - me.hp) / me.maxHp; };
    const boom = (x, y, kind = 'he') => { u.hp = u.maxHp; b.explode(new V(x, y, 0).applyQuaternion(p.q).add(p.pos), { dmg: 600, splash: 16, kind, owner: null }); return u.maxHp - u.hp; }; return { big: hit(990, 99999), near: boom(3, 0.8), far: boom(9, 0.8), off: boom(19, 0.8), bomb: boom(9, 0.8, 'bomb'), bombFar: boom(34, 0.8, 'bomb'), alive: u.alive }; });
  assert(t.big > 0.2 && t.big <= 0.3501, 'no single hit takes more than 35% of the Maus ' + JSON.stringify(t)); assert(t.near > t.far * 1.8 && t.far > 0 && t.off === 0, 'a burst fades with distance from the hull ' + JSON.stringify(t)); assert(t.bomb > t.far * 2 && t.bombFar === 0, 'a bomb has a wide full-strength heart, and an end ' + JSON.stringify(t));
  // a carrier you are guarding is never gone in one shot
  const car = await g.eval(() => { const b = window.__odyssey.current.debug.battle, u = b.spawn('minnow', 0, b.near(b.roadAt(0.9), 20), 0, { truck: true }); b.damage(u, 99999, null); return { alive: u.alive, left: u.hp / u.maxHp }; });
  assert(car.alive && car.left > 0.6, `a carrier is never lost to one hit (${JSON.stringify(car)})`);
  return r;
};

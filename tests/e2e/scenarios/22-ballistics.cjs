// Iron Tide, combat rebuild sections 1 and 2: the guns, the bomb marker and the lead circle, checked against the real
// shells of a real battle (not against the sums that predict them).
const { assert, runDialogue } = require('../lib.cjs');
module.exports.options = require('./10-irontide.cjs').options;
module.exports.camp = async (g) => { // the map, with the story's first scene behind us
  await g.eval(() => { window.__odyssey.renderEvery = 6; }); await g.advance(0.3);
  await g.eval(() => { window.__odyssey.travel('irontide'); }); await g.advance(1.2); await runDialogue(g, [1]); await g.advance(0.2);
};
module.exports.battle = async (g, i = 0) => { // straight into a battle
  await module.exports.camp(g);
  await g.eval((k) => { const c = window.__odyssey.current.debug.camp; c.sel = k; }, i); await g.page.keyboard.press('Enter'); for (let i = 0; i < 90 && await g.eval(() => window.__odyssey.current.debug.mode) !== 'battle'; i++) await g.advance(0.1); await g.advance(0.3);
  await g.eval(() => { window.__odyssey.renderEvery = 1e6; });
};
module.exports.run = async (g) => {
  await module.exports.battle(g);
  // ---- bug 1: the gun on a slope. Her hull is held in the clear air at a random tilt; the shell she fires is the game's own.
  const gun = await g.eval(() => {
    const b = window.__odyssey.current.debug.battle, u = b.player, C = u.body.chassis, V = b.unitPos(u).constructor, out = []; let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const home = [C.position.clone(), C.quaternion.clone()]; b.shells.length = 0;
    for (let i = 0; i < 200; i++) {
      const yaw = R() * 6.283, tilt = R() * 0.35, ta = R() * 6.283, range = 100 + R() * 1400, br = R() * 6.283, q = C.quaternion;
      q.setFromEuler(0, yaw, 0); const ax = C.position.clone().set(Math.cos(ta), 0, Math.sin(ta)), t = q.clone(); t.setFromAxisAngle(ax, tilt); t.mult(q, q);
      C.position.set(-Math.sin(br) * range * 0.45, 700, -Math.cos(br) * range * 0.45); b.sync();
      const at = new V(C.position.x + Math.sin(br) * range, 700 + (R() - 0.5) * range * 0.1, C.position.z + Math.cos(br) * range);
      u.yaw = R() * 6.283 - 3.14; u.pitch = 0; for (let k = 0; k < 900; k++) b.aimAt(u, at, 1 / 60, false);
      const E = u.st.elev; if (u.pitch < E[0] + 0.002 || u.pitch > E[1] - 0.002) { out.push(-1); continue; } // out of the gun's reach
      const s = { pos: b.muzzlePos(u), vel: b.gunDir(u).multiplyScalar(b.shellSpeed(u)), team: 0, dmg: 0, pen: 0, splash: 0, owner: u, life: 14, kind: 'ap', bounced: 0 }; b.shells.push(s);
      let miss = 1e9; for (let k = 0; k < 600 && b.shells.length; k++) { const p = s.pos.clone(); b.stepShells(1 / 60); const ab = s.pos.clone().sub(p), f = Math.max(0, Math.min(1, at.clone().sub(p).dot(ab) / ab.lengthSq())), d = p.addScaledVector(ab, f).distanceTo(at); if (d > miss + 5) break; miss = Math.min(miss, d); }
      b.shells.length = 0; out.push(miss);
    }
    C.position.copy(home[0]); C.quaternion.copy(home[1]); b.sync(); const hit = out.filter((v) => v >= 0).sort((a, z) => a - z); return { n: hit.length, worst: hit.at(-1), mid: hit[hit.length >> 1] };
  });
  console.log('    gun on slopes', JSON.stringify(gun));
  // ---- bug 2: in the sight the gun mark comes to the middle, and the middle and every drop mark tell the truth on a leaning hull
  const sight = await g.eval(() => {
    const { battle: b, view: v } = window.__odyssey.current.debug, u = b.player, C = u.body.chassis, home = [C.position.clone(), C.quaternion.clone()], q = C.quaternion, out = []; if (!b.sightEye) return 'no sight'; b.scope = true; let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) {
      q.setFromEuler((R() - 0.5) * 0.25, R() * 6.283, (R() - 0.5) * 0.5); C.position.set(0, 700, 0); b.sync(); v.yaw = R() * 6.283; v.pitch = (R() - 0.5) * 0.1; for (let k = 0; k < 900; k++) b.aimAt(u, v.laid(), 1 / 60);
      if (u.stop) continue; const eye = b.sightEye(u), look = v.lookDir(), P = b.gunMark(u, v.sight, eye), side = P.clone().sub(eye), along = side.dot(look); const off = side.addScaledVector(look, -along).length();
      const far = b.gunMark(u, 1000, eye).sub(eye), right = look.clone().cross(new (look.constructor)(0, 1, 0)).normalize(); out.push([off, Math.abs(far.dot(right))]);
    }
    C.position.copy(home[0]); C.quaternion.copy(home[1]); b.sync(); b.scope = false; return { n: out.length, middle: Math.max(...out.map((o) => o[0])), drift: Math.max(...out.map((o) => o[1])) };
  });
  console.log('    the sight', JSON.stringify(sight));
  // ---- going into the sight and out of it keeps the point aimed at, to the pixel
  const peep = await g.eval(() => {
    const { battle: b, view: v } = window.__odyssey.current.debug, H = window.__odyssey.deep.V.h, out = []; const px = (at) => { const p = v.project(at); return Math.hypot(p.x - window.__odyssey.deep.V.w / 2, p.y - H / 2); };
    for (const yaw of [0.3, 4]) { v.yaw = yaw; v.pitch = 0.12; for (let i = 0; i < 9; i++) v.render(1); const at = v.aim.clone(); v.peep(); v.render(1 / 60); out.push(px(at)); const at2 = v.aim.clone(); v.peep(); v.render(1 / 60); v.render(1 / 60); out.push(px(at2)); }
    return out.map((x) => +x.toFixed(2));
  });
  console.log('    in and out of the sight', JSON.stringify(peep));
  // ---- E measures, holds, and sets the sight; the middle then hits at that range
  const find = await g.eval(() => { const { view: v, battle: b } = window.__odyssey.current.debug; b.scope = true; v.pitch = 0.03; v.render(1 / 60); v.measure(); return v.range; }); await g.advance(0.8);
  const held = await g.eval(() => { const v = window.__odyssey.current.debug.view, h = v.finder.held; v.measure(); const s = v.sight; v.peep(); return { h, s }; }); console.log('    range finder', JSON.stringify([find, held]));
  // ---- bug 6: the bomb marker, from low to high, level and diving
  const bomb = await g.eval(() => {
    const b = window.__odyssey.current.debug.battle; b.planeCd = 0; b.takeOff(); const a = b.plane.a, V = a.pos.constructor, out = [], ex = b.explode; b.shells.length = 0;
    for (const alt of [150, 300, 800, 1500]) for (const vy of [0, -40]) {
      a.pos.set(-500, alt, -200); a.vel.set(85, vy, 30); a.bombs = 4; a.bombCd = 0; const m = b.ccip(); b.planeBomb(a); let hit = null; b.explode = (p) => { hit = p.clone(); }; for (let k = 0; k < 3000 && !hit && b.shells.length; k++) b.stepShells(1 / 60);
      out.push({ alt, vy, miss: hit ? +new V(hit.x - m.x, 0, hit.z - m.z).length().toFixed(2) : 'lost' }); b.shells.length = 0;
    }
    b.explode = ex; return out;
  });
  console.log('    bomb marker', JSON.stringify(bomb));
  // ---- bug 7: the lead circle: bullets fired at it, at a plane flying across
  const lead = await g.eval(() => {
    const b = window.__odyssey.current.debug.battle, a = b.plane.a, V = a.pos.constructor, out = []; if (!b.leadOn) return 'no leadOn';
    for (const d of [200, 400, 600, 800, 1000]) for (const mine of [0, 90]) {
      a.pos.set(0, 1500, -400); a.vel.set(0, 0, mine); const t = { pos: new V(-60, 1500, -400 + d), vel: new V(110, 5, 0) }, L = b.leadOn(a, t); const s = { pos: a.pos.clone(), vel: a.vel.clone().addScaledVector(L.clone().sub(a.pos).normalize(), 820), team: 0, dmg: 0, pen: 0, splash: 0, owner: a, life: 6, kind: 'bullet', bounced: 0 }; b.shells.push(s);
      let miss = 1e9; for (let k = 0; k < 300; k++) { const p = s.pos.clone(), q = t.pos.clone(); b.stepShells(1 / 60); t.pos.addScaledVector(t.vel, 1 / 60); for (let f = 0; f <= 1; f += 0.02) miss = Math.min(miss, p.clone().lerp(s.pos, f).distanceTo(q.clone().lerp(t.pos, f))); } b.shells.length = 0; out.push({ d, mine, miss: +miss.toFixed(2) });
    }
    return out;
  });
  console.log('    lead circle', JSON.stringify(lead));
  assert(gun.n > 60 && gun.worst < 0.5, 'a settled gun hits its aim point on any slope: ' + JSON.stringify(gun));
  assert(sight.n > 20 && sight.middle < 0.1 && sight.drift < 0.5, 'the sight and the gun agree on a leaning hull: ' + JSON.stringify(sight));
  assert(peep.every((x) => x < 1), 'in and out of the sight without a jump: ' + peep);
  assert(held.h > 0 && held.s === held.h, 'the range finder holds a range and sets the sight to it');
  assert(bomb.every((x) => x.miss < 1), 'bombs fall on the bomb marker: ' + JSON.stringify(bomb));
  assert(Array.isArray(lead) && lead.every((x) => x.miss < 0.6), 'bullets meet a plane at the lead circle: ' + JSON.stringify(lead));
  assert(g.errors.length === 0, 'no errors: ' + g.errors.join('|'));
};

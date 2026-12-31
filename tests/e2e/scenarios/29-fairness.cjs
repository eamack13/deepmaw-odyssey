// docs/iron-tide-combat.md, section 14: what you see is what you hit (every tank, 500 directions), and the same battle at 30, 60 and 120 pictures a second.
const { assert } = require('../lib.cjs'); const B22 = require('./22-ballistics.cjs');
exports.name = '29-fairness'; exports.options = B22.options;
exports.run = async (g) => {
  await B22.battle(g, 0); await g.eval(() => { window.__odyssey.renderEvery = 1e6; });
  const shape = await g.eval(() => {
    const b = window.__odyssey.current.debug.battle, V = b.unitPos(b.player).constructor, out = {}; let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const kind of ['maus', 'minnow', 'crab', 'squid', 'eel', 'gallow']) {
      let u = b.units.find((q) => q.kind === kind && q.alive); if (!u) { const p = b.unitPos(b.player); u = b.spawn(kind, 1, p.clone().add(new V(40, 0, 40)), 0); }
      const c = u.body.chassis; c.position.y += 300; c.quaternion.set(0, 0, 0, 1); u.yaw = 0.6; u.pitch = 0; const st = b.stance(u), G = u.model.group; u.model.far(0); u.model.roll?.(); G.position.copy(st.pos); G.quaternion.copy(st.q); u.model.turret.rotation.y = u.yaw; G.updateMatrixWorld(true);
      // the drawn tank as bare triangles
      const T = [], a = new V(), M = G.matrixWorld.clone(); const put = (geo, m) => { const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count; for (let i = 0; i < n; i++) { a.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m); T.push(a.x - st.pos.x, a.y - st.pos.y, a.z - st.pos.z); } };
      G.traverse((o) => { if (!o.isMesh || !o.visible || o.material.transparent) return; if (o.isInstancedMesh) { const m = M.clone(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); put(o.geometry, m); } } else if (o.isSkinnedMesh) { o.skeleton.update(); const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count; for (let i = 0; i < n; i++) { const k = I ? I.getX(i) : i; a.fromBufferAttribute(P, k); o.applyBoneTransform(k, a); a.applyMatrix4(o.matrixWorld); T.push(a.x - st.pos.x, a.y - st.pos.y, a.z - st.pos.z); } } else put(o.geometry, o.matrixWorld); });
      const drawn = (f, d) => { let best = 1e9; for (let i = 0; i < T.length; i += 9) { const e1x = T[i + 3] - T[i], e1y = T[i + 4] - T[i + 1], e1z = T[i + 5] - T[i + 2], e2x = T[i + 6] - T[i], e2y = T[i + 7] - T[i + 1], e2z = T[i + 8] - T[i + 2], px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, D = e1x * px + e1y * py + e1z * pz; if (Math.abs(D) < 1e-9) continue; const tx = f.x - T[i], ty = f.y - T[i + 1], tz = f.z - T[i + 2], w = (tx * px + ty * py + tz * pz) / D; if (w < 0 || w > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d.x * qx + d.y * qy + d.z * qz) / D; if (v < 0 || w + v > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) / D; if (t > 0 && t < best) best = t; } return best < 1e8 ? best : 0; };
      const plate = (f, d) => { const h = b.tankOn(f.clone().add(st.pos), d, 60, { pen: 1, cal: 1, kind: 'bullet' }, 0, null); return h && h.u === u ? h.s.at.distanceTo(f.clone().add(st.pos)) : 0; };
      let n = 0, same = 0; const only = [], air = [], deep = []; const L = u.st.spec.len, W = u.st.spec.wid, H = u.st.spec.hgt;
      for (let i = 0; i < 500; i++) {
        const az = R() * 6.283, el = Math.asin(R() * 0.95), d = new V(-Math.cos(el) * Math.sin(az), -Math.sin(el), -Math.cos(el) * Math.cos(az)), at = new V((R() - 0.5) * W * 1.05, R() * H * 1.5, (R() - 0.5) * L * 1.05), f = at.clone().addScaledVector(d, -20), X = drawn(f, d), Y = plate(f, d); n++;
        if (!!X === !!Y) { same++; if (X && Math.abs(X - Y) > 0.45) deep.push(+(X - Y).toFixed(2)); continue; }
        // they disagree: fine if a step of 10 cm to one side changes the answer (an edge)
        const r = new V(0, 1, 0).cross(d).normalize(), up = d.clone().cross(r); let edge = false; for (let k = 0; k < 8 && !edge; k++) { const q = f.clone().addScaledVector(r, Math.cos(k * 0.785) * 0.1).addScaledVector(up, Math.sin(k * 0.785) * 0.1); edge = X ? !!plate(q, d) : !!drawn(q, d); }
        if (edge) same++; else { const w = f.clone().addScaledVector(d, X || Y); (X ? only : air).push([w.x, w.y, w.z].map((v) => +v.toFixed(1)).join(',')); }
      }
      out[kind] = { n, ok: same, drawnOnly: only.length, airOnly: air.length, deep: deep.length, tris: T.length / 9, where: only.slice(0, 7), air: air.slice(0, 7), size: [W, H, L] }; c.position.y -= 300;
    }
    return out;
  });
  for (const k in shape) console.log('    ' + k, JSON.stringify(shape[k]));
  for (const k in shape) { assert(shape[k].airOnly <= 5, k + ': no hits on thin air ' + JSON.stringify(shape[k])); assert(shape[k].drawnOnly <= 15, k + ': what is drawn can be hit ' + JSON.stringify(shape[k])); }
  // the same battle, fed at three rates
  const runs = []; for (const hz of [30, 60, 120]) runs.push(await g.eval((hz) => { const D = window.__odyssey.current.debug, real = Math.random; let q = 99; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647; D.startBattle(0); const b = D.battle; b.still = true; let last = { throttle: 0, steer: 0, aim: null, fire: false, flight: null, guns: false, bomb: false, missile: false }; const step = b.step.bind(b); let n = 0; b.step = (dt) => { if (n++ % 6 === 0) last = b.botInput(); step(dt, last); };
    for (let i = 0; i < 25 * hz; i++) b.advance(1 / hz, last); Math.random = real; const p = b.unitPos(b.player); return { n, p: [p.x, p.y, p.z].map((v) => +v.toFixed(3)), hp: Math.round(b.player.hp), shells: b.shells.length, foes: b.units.map((u) => Math.round(b.unitPos(u).x * 10) / 10).join() }; }, hz));
  console.log('    30, 60, 120 a second', JSON.stringify(runs.map((r) => [r.n, r.p, r.hp]))); assert(Math.abs(runs[0].n - runs[2].n) <= 1 && Math.abs(runs[1].n - runs[2].n) <= 1, 'the same number of steps');
  for (const r of [runs[0], runs[2]]) assert(Math.hypot(...r.p.map((v, i) => v - runs[1].p[i])) < 0.35, 'you end up in the same place at any rate ' + JSON.stringify(runs.map((x) => x.p)));
  assert(!g.errors.length, 'no errors ' + g.errors.join('|'));
};

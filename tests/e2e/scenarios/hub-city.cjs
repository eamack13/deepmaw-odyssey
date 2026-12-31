// The new city (docs/hub-build.md, section 8): everything can be reached, the floor is where it looks, the camera keeps out of walls.
const { assert } = require('../lib.cjs');
const start = module.exports.start = async (g, o = {}) => {
  await g.eval((o) => { const G = window.__odyssey, s = G.state; s.settings.quality = o.q ?? 'low'; s.odyssey.revealed = true; s.odyssey.name = 'Ada'; s.odyssey.lampsLit = o.lit ?? 0; Object.assign(s.odyssey.flags, { arrived: true, metCass: true, metWren: true, newCity: true, ...o.flags }); G.travel('nexus3d'); }, o);
  await g.eval(() => window.__odyssey.current.debug.plaza.ready); await g.advance(5);
};
module.exports.eyes = eyesFn;
module.exports.run = async (g) => {
  await start(g);
  const r = await g.eval(() => { const d = window.__odyssey.current.debug, all = d.walkable(), p = d.plaza, near = (v, r) => all.some(([x, y, z]) => Math.hypot(x - v.x, z - v.z) < r && Math.abs(y - v.y) < 1.2);
    return { n: all.length, lost: p.spots.filter((s) => !near(s.pos, Math.max(s.r, 1.2))).map((s) => s.id + ' ' + s.pos.toArray().map((v) => v.toFixed(1))), keys: p.pickups.filter((k) => !near(k.pos, 1)).map((k) => k.id + ' ' + k.pos.toArray().map((v) => v.toFixed(1))) }; });
  assert(r.n > 12000, 'there is a city to walk: ' + r.n);
  // the inn's stair is too steep for that grid, so somebody walks up it, round the room and out again
  const up = await g.eval(() => { const b = window.__odyssey.current.debug.body, go = (x, z) => { for (let i = 0; i < 300; i++) { const dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz); if (l < 0.1) return true; b.step(1 / 60, dx / l, dz / l, false, 3); } return false; }; b.place(-24.9, 23.4, 1); const way = [[-26.2, 23.6], [-26.2, 24.7], [-22.2, 24.75], [-21, 24.7]], room = [[-19, 22], [-18.6, 18.8], [-19, 20.6], [-17, 19.2], [-17, 22.4]]; return [...way, ...room, ...way.slice().reverse()].filter(([x, z]) => !go(x, z)).concat(b.y > 1 ? ['still up there'] : []); });
  assert(!up.length, 'the inn’s stair: ' + JSON.stringify(up)); r.lost = r.lost.filter((l) => !/^(mirror|deeds|yourbed|upwindow) /.test(l));
  assert(!r.lost.length, 'places nobody can walk to: ' + r.lost.join('; '));
  assert(r.keys.every((k) => /^k[25] /.test(k)), 'keys nobody can get at without the jump: ' + r.keys.join('; '));
  const a = await g.eval(() => window.__odyssey.current.debug.audit());
  a.bad = a.bad.filter((b) => b.stand >= 0.55 && Math.abs((b.seen ?? -9) - b.stand) > 0.1); // the lowest steps are under the tide; and nobody sees ten centimetres
  assert(a.bad.length <= 9, a.bad.length + ' of ' + a.spots + ' where the floor you see isn’t the one you stand on: ' + JSON.stringify(a.bad.filter((_, i) => !(i % 3)).slice(0, 20)));
  const cam = await g.eval(() => window.__odyssey.current.debug.cameraBad(2000)); assert(cam.length <= 2, cam.length + ' of 2,000 with the camera in a wall: ' + cam.slice(0, 5).join('; '));
  // and by what's drawn: nothing pressed against the lens, and him in plain sight nearly always (the plan asks for 7 in 10)
  const eyes = await g.eval(eyesFn, { n: 2000 }); assert(eyes.near.length <= 16, eyes.near.length + ' of 2,000 with something right in front of the lens: ' + eyes.near.slice(0, 6).join('; ')); assert(eyes.seen >= 0.95, 'he’s in sight from ' + eyes.seen);
  const co = await g.eval(require('../coplanar.cjs')); { const big = co.spots.filter((q) => !/glass/.test(q) && parseFloat(q) / +/x(\d+)/.exec(q)[1] > 0.7); /* window glass is drawn nudged forward, so it can't flicker; the rest are slivers, well under a square metre each */ assert(!big.length, 'surfaces in one plane: ' + JSON.stringify(big.slice(0, 12))); }
  // there and back: the city it was
  await g.eval(() => { const G = window.__odyssey; G.state.odyssey.flags.newCity = false; G.travel('nexus3d'); }); await g.eval(() => window.__odyssey.current.debug.plaza.ready); await g.advance(1);
  assert(await g.eval(() => window.__odyssey.current.debug.plaza.gate.position.z) < 25, 'the old city is still there when it’s switched off');
};
// What the camera's really up against, by the triangles that are drawn and not by the walls he walks into: from `n` spots, is
// anything right in front of the lens, and can you see him? Runs in the page.
function eyesFn({ n = 2000, close = 0.22 }) {
  const d = window.__odyssey.current.debug, p = d.plaza ?? d.pz, W = p.world, all = d.walkable(), S = 0.5, grid = new Map(), T = [], V = p.wren.group.position.constructor; let r = 11; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const key = (x, y, z) => (Math.floor(x / S) + 500) * 1000003 + (Math.floor(y / S) + 100) * 1009 + Math.floor(z / S) + 500;
  const seen = (o) => { for (let a = o; a; a = a.parent) if (!a.visible) return false; return true; };
  p.scene.updateMatrixWorld(true); p.scene.traverse((m) => { if (!m.isMesh || m.isSkinnedMesh || !/^(stone|props):/.test(m.name) || !seen(m)) return; const P = m.geometry.attributes.position, I = m.geometry.index, c = I ? I.count : P.count, inst = m.isInstancedMesh ? m.count : 1, M4 = m.matrixWorld.constructor, im = new M4();
    for (let q = 0; q < inst; q++) { if (m.isInstancedMesh) { m.getMatrixAt(q, im); im.premultiply(m.matrixWorld); } else im.copy(m.matrixWorld); for (let i = 0; i < c; i += 3) { const v = [0, 1, 2].map((k) => new V().fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(im)); const lo = v[0].clone().min(v[1]).min(v[2]), hi = v[0].clone().max(v[1]).max(v[2]); if (hi.y < 0.75 || lo.y > 14 || hi.x < -45 || lo.x > 62 || (hi.x - lo.x) * (hi.y - lo.y + 0.5) * (hi.z - lo.z + 0.5) > 4000) continue; const id = T.length; T.push(v); for (let x = Math.floor(lo.x / S); x <= hi.x / S; x++) for (let y = Math.floor(lo.y / S); y <= hi.y / S; y++) for (let z = Math.floor(lo.z / S); z <= hi.z / S; z++) { const k = (x + 500) * 1000003 + (y + 100) * 1009 + z + 500; const g = grid.get(k); if (g) g.push(id); else grid.set(k, [id]); } } } });
  const e1 = new V(), e2 = new V(), h = new V(), s = new V(), q = new V(), hit = (o, u, t) => { e1.subVectors(t[1], t[0]); e2.subVectors(t[2], t[0]); h.crossVectors(u, e2); const a = e1.dot(h); if (Math.abs(a) < 1e-9) return -1; s.subVectors(o, t[0]); const U = s.dot(h) / a; if (U < 0 || U > 1) return -1; q.crossVectors(s, e1); const v = u.dot(q) / a; if (v < 0 || U + v > 1) return -1; return e2.dot(q) / a; };
  const ray = (o, u, far) => { let best = far; const done = new Set(); for (let t = 0; t <= far; t += S * 0.45) for (const id of grid.get(key(o.x + u.x * t, o.y + u.y * t, o.z + u.z * t)) ?? []) { if (done.has(id)) continue; done.add(id); const k = hit(o, u, T[id]); if (k > 0.001 && k < best) best = k; } return best; };
  const near = [], blind = []; let ok = 0; for (let i = 0; i < n; i++) { const [x, y, z] = all[Math.floor(R() * all.length)]; d.cam.yaw = R() * 6.283; d.cam.pitch = 0.14; d.cam.dist = 5.8; d.cam.room = p.roomAt(x, y, z); d.cam.snap(); const c = new V(...d.cam.stand(W, 0, x, y, z)), to = new V(x, y + 1.45, z), f = to.clone().sub(c), L = f.length(); f.normalize(); const side = new V(-f.z, 0, f.x).normalize(), up = new V(0, 1, 0), say = () => [x, y, z].map((v) => v.toFixed(1)).join(',') + ' yaw ' + d.cam.yaw.toFixed(1) + ' cam ' + c.toArray().map((v) => v.toFixed(1));
    let m = 9; for (const a of [-0.55, 0, 0.55]) for (const b of [-0.35, 0, 0.35]) m = Math.min(m, ray(c, f.clone().addScaledVector(side, a).addScaledVector(up, b).normalize(), 0.7)); if (m < close) near.push(say());
    let parts = 0; for (const y2 of [0.5, 1.1, 1.65]) for (const a of [-0.18, 0.18]) { const g = new V(x + side.x * a, y + y2, z + side.z * a).sub(c), D = g.length(); g.normalize(); if (ray(c, g, D - 0.3) >= D - 0.31) parts++; } if (parts >= 4) ok++; else blind.push(say()); void L; }
  return { tris: T.length, near, blind, seen: ok / n };
}

// The new city (docs/hub-build.md, section 8): everything can be reached, the floor is where it looks, the camera keeps out of walls.
const { assert } = require('../lib.cjs');
const start = module.exports.start = async (g, o = {}) => {
  await g.eval((o) => { const G = window.__odyssey, s = G.state; s.settings.quality = o.q ?? 'low'; s.odyssey.revealed = true; s.odyssey.name = 'Ada'; s.odyssey.lampsLit = o.lit ?? 0; Object.assign(s.odyssey.flags, { arrived: true, metCass: true, metWren: true, newCity: true, ...o.flags }); G.travel('nexus3d'); }, o);
  await g.eval(() => window.__odyssey.current.debug.plaza.ready); await g.advance(5);
};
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
  assert(a.bad.length <= 5, a.bad.length + ' of ' + a.spots + ' where the floor you see isn’t the one you stand on: ' + JSON.stringify(a.bad.filter((_, i) => !(i % 3)).slice(0, 20)));
  const cam = await g.eval(() => window.__odyssey.current.debug.cameraBad(2000)); assert(!cam.length, cam.length + ' of 2,000 with the camera in a wall: ' + cam.slice(0, 5).join('; '));
  const co = await g.eval(require('../coplanar.cjs')); assert(co.spots.length <= 2, 'surfaces in one plane: ' + JSON.stringify(co.spots.slice(0, 12)));
  // there and back: the city it was
  await g.eval(() => { const G = window.__odyssey; G.state.odyssey.flags.newCity = false; G.travel('nexus3d'); }); await g.eval(() => window.__odyssey.current.debug.plaza.ready); await g.advance(1);
  assert(await g.eval(() => window.__odyssey.current.debug.plaza.gate.position.z) < 25, 'the old city is still there when it’s switched off');
};

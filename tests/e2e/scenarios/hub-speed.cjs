// The plan's budget: from sixty places at Medium, with every lamp but the last alight, at most 250 things drawn and 900,000 triangles.
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  await g.eval(() => { const o = window.__odyssey, s = o.state; s.odyssey.revealed = true; s.odyssey.lampsLit = 13; Object.assign(s.odyssey.flags, { arrived: true, metWren: true }); s.settings.quality = 'medium'; o.travel('nexus3d'); });
  await g.eval(() => window.__odyssey.current.debug.plaza.ready); for (let i = 0; i < 80 && !(await g.eval(() => !!window.__odyssey.current.debug.life)); i++) await g.page.waitForTimeout(150); await g.advance(4);
  const pts = await g.eval(() => { const a = window.__odyssey.current.debug.walkable(); let r = 5; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; return Array.from({ length: 60 }, () => [...a[Math.floor(R() * a.length)], R() * 6.28]); }), over = [];
  for (const q of pts) { // the first two frames after a jump redraw every shadow; the fourth is what you'd have walking
    const [n, t] = await g.eval(([x, y, z, yaw]) => { const G = window.__odyssey, d = G.current.debug; d.body.place(x, z, y); d.cam.yaw = yaw; d.plaza.snapCamera(); const keep = G.renderEvery; G.renderEvery = 1; for (let i = 0; i < 4; i++) G.frame(1 / 60); G.renderEvery = keep; const I = d.plaza.renderer.info.render; return [I.calls, I.triangles]; }, q);
    if (n > 250 || t > 900000) over.push(q.map((v) => v.toFixed(1)).join(' ') + ': ' + n + ' things, ' + t + ' triangles');
  }
  assert(!over.length, 'too much drawn from: ' + over.join('; '));
};

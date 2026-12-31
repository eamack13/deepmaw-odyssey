// The plan's budget: from sixty places at Medium, with every lamp but the last alight, at most 250 things drawn and 900,000 triangles.
const { assert } = require('../lib.cjs');
module.exports.options = { viewport: { width: 480, height: 300 } }; // the same shape of picture, but small: what's drawn doesn't depend on the size, and how long it takes here does
module.exports.run = async (g) => {
  await g.eval(() => { const o = window.__odyssey, s = o.state; s.odyssey.revealed = true; s.odyssey.lampsLit = 13; Object.assign(s.odyssey.flags, { arrived: true, metWren: true }); s.settings.quality = 'medium'; o.travel('nexus3d'); });
  await g.eval(() => window.__odyssey.current.debug.plaza.ready); for (let i = 0; i < 80 && !(await g.eval(() => !!window.__odyssey.current.debug.life)); i++) await g.page.waitForTimeout(150); await g.advance(4);
  // three counts what it asks the graphics card for; the card (here, slow software) needn't actually do it
  await g.eval(() => { const gl = window.__odyssey.current.debug.plaza.renderer.getContext(), no = () => {}; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) gl[k] = no; const x = gl.getExtension('WEBGL_multi_draw'); if (x) for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) x[k] = no; });
  const pts = await g.eval(() => { const a = window.__odyssey.current.debug.walkable(); let r = 5; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; return Array.from({ length: 60 }, () => [...a[Math.floor(R() * a.length)], R() * 6.28]); }), over = [];
  const said = []; for (const q of pts) { // everything a frame draws: the water's copy of the city, the city, and whatever's laid over it. (The first frames after a jump redraw every shadow; the fourth is what you'd have walking.)
    const [n, t] = await g.eval(([x, y, z, yaw]) => { const G = window.__odyssey, d = G.current.debug, I = d.plaza.renderer.info; d.life.dry(); d.body.place(x, z, y); d.cam.yaw = yaw; d.cam.snap(); d.plaza.snapCamera(); const keep = G.renderEvery; G.renderEvery = 1; for (let i = 0; i < 3; i++) G.frame(1 / 60); I.autoReset = false; I.reset(); G.frame(1 / 60); G.renderEvery = keep; const r = [I.render.calls, I.render.triangles]; I.autoReset = true; return r; }, q);
    said.push([n, t]); if (n > 250 || t > 900000) over.push(q.map((v) => v.toFixed(1)).join(' ') + ': ' + n + ' things, ' + t + ' triangles');
  }
  const mid = (k) => said.map((s) => s[k]).sort((a, b) => a - b)[30], top = (k) => Math.max(...said.map((s) => s[k])); console.log(`    usually ${mid(0)} things and ${mid(1)} triangles; at worst ${top(0)} and ${top(1)}`);
  assert(!over.length, 'too much drawn from: ' + over.join('; '));
};

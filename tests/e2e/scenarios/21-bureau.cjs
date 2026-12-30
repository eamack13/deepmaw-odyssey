// The Bureau of Arrivals: you can walk in from the quay; the errand can be finished; Appeals brings you back in at the other side.
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  await g.eval(() => { const o = window.__odyssey, s = o.state; s.odyssey.revealed = true; s.odyssey.name = 'Ada'; Object.assign(s.odyssey.flags, { arrived: true, metWren: true }); o.travel('nexus3d'); });
  await g.eval(() => window.__odyssey.current.debug.plaza.ready); await g.advance(2);
  const talk = (pick) => g.eval((p) => { const d = window.__odyssey.current.debug, ids = []; for (let i = 0; i < 80 && d.dlg; i++) { if (d.dlg.choosing) d.dlg.choose(p); else d.dlg.advance(); if (d.dlg.done) break; } return ids; }, pick);
  await talk(0); await g.advance(0.5);
  // on foot from the quay, over the causeway, through the door, to the foot of the counter
  const walked = await g.eval(() => { const d = window.__odyssey.current.debug, b = d.body; b.place(40.5, -8.5); const go = (x, z) => { for (let i = 0; i < 60 * 14; i++) { const dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz); if (l < 0.3) return true; b.step(1 / 60, dx / l, dz / l, false); } return [b.x, b.y, b.z]; };
    return [go(41.6, -11), go(41.6, -20), go(40, -36.5)]; });
  assert(walked.every((w) => w === true), 'walked in from the quay: ' + JSON.stringify(walked));
  const flags = () => g.eval(() => { const s = window.__odyssey.state, b = window.__odyssey.current.debug.body; return { f: { ...s.odyssey.flags }, lore: s.lore.found.slice(), tm: s.wallet.tideMarks, at: [b.x, b.y, b.z] }; });
  const use = async (id, pick = 0) => { await g.eval((i) => { const d = window.__odyssey.current.debug, sp = d.plaza.spots.find((q) => q.id === i); d.body.place(sp.pos.x, sp.pos.z); d.interact(i); }, id); await g.advance(0.4); await talk(pick); await g.advance(0.6); return flags(); };
  let r = await use('b_window'); assert(r.f.bureauAsked && !r.f.bureauServed, 'no number, no service');
  assert(Math.abs(r.at[1] - 0.6) < 0.05, 'in the hall, not on its roof: ' + r.at);
  r = await use('b_shut'); r = await use('b_queue'); r = await use('b_ticket'); assert(r.f.bureauTicket, 'took a number');
  r = await use('b_window', 0); assert(!r.f.bureauServed, 'the early are asked to wait');
  const tm = r.tm; r = await use('b_window', 2); assert(r.f.bureauServed && r.lore.includes('FORM-14') && r.tm === tm + 3, 'the late are served: ' + JSON.stringify([r.lore, r.tm, tm]));
  await g.shot('bureau-window');
  r = await use('b_appeals'); assert(r.at[0] < 32, 'Appeals comes out at No Entry: ' + r.at);
  // nobody in the city stands in the Diver, in each other, or in a wall
  await g.advance(12);
  const crowd = await g.eval(() => { const p = window.__odyssey.current.debug.plaza, S = p.crowd.souls, bad = []; S.forEach((a, i) => { if (a.path && p.world.blocked(a.x, a.z, 0.6)) bad.push(['wall', i, +a.x.toFixed(1), +a.z.toFixed(1)]); S.forEach((b, k) => { if (k > i && Math.hypot(a.x - b.x, a.z - b.z) < 0.45) bad.push(['pair', i, k, +a.x.toFixed(1), +a.z.toFixed(1)]); }); }); return { n: S.length, bad, drawn: !!p.crowd.mesh }; });
  assert(crowd.n > 30 && crowd.drawn, 'people are out'); assert(crowd.bad.length === 0, 'the crowd overlaps: ' + JSON.stringify(crowd.bad));
};

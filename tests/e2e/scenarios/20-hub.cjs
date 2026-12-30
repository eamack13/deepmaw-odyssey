// The hub's floor and its people (Owner Playtest Feedback #6): the floor you see is the floor you stand on; nobody T-poses after a talk.
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  await g.eval(() => { const o = window.__odyssey, s = o.state; s.settings.quality = 'low'; s.odyssey.revealed = true; s.odyssey.name = 'Ada'; Object.assign(s.odyssey.flags, { arrived: true, metWren: true }); o.travel('nexus3d'); });
  await g.eval(() => window.__odyssey.current.debug.plaza.ready); await g.advance(3);
  const quiet = () => g.eval(() => { const d = window.__odyssey.current.debug; for (let i = 0; i < 80 && d.dlg; i++) { if (d.dlg.choosing) d.dlg.choose(0); else d.dlg.advance(); if (d.dlg.done) break; } d.panel = null; });
  await quiet(); await g.advance(1);
  // ---- every spot you can reach on foot: seen floor against walked floor
  const r = await g.eval(() => window.__odyssey.current.debug.audit());
  assert(r.spots > 5000, 'the audit walked the city: ' + r.spots);
  assert(r.bad.length <= 5, r.bad.length + ' spots where the floor you see is not the floor you stand on: ' + JSON.stringify(r.bad.slice(0, 12)));
  // ---- no two surfaces of the city lie in the same plane on top of each other
  const co = await g.eval(require('../coplanar.cjs')); assert(co.faces > 50000, 'looked at the city: ' + co.faces);
  assert(co.spots.length <= 2, 'surfaces overlap in one plane: ' + JSON.stringify(co.spots));
  // ---- the hands of everyone, against their own height (a T-pose holds them at the shoulders)
  const hands = () => g.eval(() => window.__odyssey.current.debug.plaza.people.map((p) => { const G = p.model.group; G.updateMatrixWorld(true); const V = G.position.constructor, y = (n) => { const b = G.getObjectByName(n), v = new V(); b.getWorldPosition(v); return v.y; };
    return { id: p.id, hand: Math.max(y('hand_l'), y('hand_r')) - y('foot_l'), wide: (() => { const a = new V(), b = new V(); G.getObjectByName('hand_l').getWorldPosition(a); G.getObjectByName('hand_r').getWorldPosition(b); return a.distanceTo(b); })() }; }));
  const calm = (h, when) => h.forEach((q) => assert(q.wide < 1.1, `${q.id} stands naturally ${when}: ` + JSON.stringify(q)));
  calm(await hands(), 'on arrival');
  for (const who of ['wren', 'wren', 'cassius', 'painter']) { // twice: the fault only showed once a clip had faded out
    await g.eval((w) => { const d = window.__odyssey.current.debug, s = d.plaza.spots.find((q) => q.id === w); d.body.place(s.pos.x + 1.2, s.pos.z + 1.2); d.interact(w); }, who); await g.advance(0.6); calm(await hands(), 'while talking to ' + who);
    await quiet(); await g.advance(0.7); calm(await hands(), 'after talking to ' + who);
  }
  await g.shot('hub-people');
};

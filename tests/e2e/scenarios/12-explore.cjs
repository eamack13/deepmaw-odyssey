// 3D controls and exploration (docs/design.md §12): camera-relative WASD, arrow-key and drag camera, Space jump,
// climbing an outside stair, a Returned Key, a hidden note, and the lamp-gated portals.
const { assert, runDialogue } = require('../lib.cjs');
function seed() {
  const now = Date.now();
  return {
    v: 3, created: now, lastPlayed: now,
    odyssey: { revealed: true, revealedAt: now, name: 'Ada', session: 1, chapter: 1, lampsLit: 0, flags: { arrived: true, metWren: true, metCassius: true }, quests: {}, nexusX: 0, lastRealm: 'nexus3d' },
  };
}
module.exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(seed()) } };
const R = (g, js) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (js.includes(';') ? js : 'return ' + js + ';')));
const hold = async (g, key, secs) => { await g.page.keyboard.down(key); await g.advance(secs); await g.page.keyboard.up(key); await g.advance(0.05); };

module.exports.run = async (g) => {
  await g.eval(() => { window.__odyssey.renderEvery = 8; });
  await g.advance(0.5);
  assert(await g.realm() === 'nexus3d', 'boots into the 3D Nexus');
  await R(g, 'r.debug.body.place(0, 4); r.debug.cam.yaw = 0;');
  await g.advance(0.3);

  // camera-relative walking: with the camera east of the Diver, W walks west
  await R(g, 'r.debug.cam.yaw = Math.PI / 2;');
  const a = await R(g, '({ x: r.debug.P.x, z: r.debug.P.z })');
  await hold(g, 'KeyW', 0.5);
  const b = await R(g, '({ x: r.debug.P.x, z: r.debug.P.z })');
  assert(b.x < a.x - 1.2 && Math.abs(b.z - a.z) < 0.2, 'W walks away from the camera: ' + JSON.stringify([a, b]));
  await hold(g, 'KeyD', 0.4);
  const c = await R(g, '({ x: r.debug.P.x, z: r.debug.P.z })');
  assert(c.z < b.z - 0.8, 'D strafes to the camera’s right: ' + JSON.stringify([b, c]));

  // arrows turn and tilt the camera, they don't walk
  const y0 = await R(g, 'r.debug.cam.yaw'), p0 = await R(g, 'r.debug.cam.pitch');
  await hold(g, 'ArrowLeft', 0.5); await hold(g, 'ArrowUp', 0.3);
  const after = await R(g, '({ yaw: r.debug.cam.yaw, pitch: r.debug.cam.pitch, x: r.debug.P.x, z: r.debug.P.z })');
  assert(after.yaw < y0 - 0.5 && after.pitch < p0 - 0.2, 'arrows spin, and ↑ looks up: ' + JSON.stringify(after));
  assert(Math.abs(after.x - c.x) < 0.01 && Math.abs(after.z - c.z) < 0.01, 'arrows do not move the Diver');

  // drag turns the camera and does not start a walk
  const yd = await R(g, 'r.debug.cam.yaw');
  await g.page.mouse.move(640, 400); await g.page.mouse.down(); await g.advance(0.05);
  for (let i = 1; i <= 8; i++) { await g.page.mouse.move(640 - i * 20, 400); await g.advance(0.02); }
  await g.page.mouse.up(); await g.advance(0.3);
  const drag = await R(g, '({ yaw: r.debug.cam.yaw, target: !!r.debug.P.target })');
  assert(Math.abs(drag.yaw - yd) > 0.5 && !drag.target, 'drag turns the camera and does not walk: ' + JSON.stringify(drag));
  // ...while a plain click still walks
  await g.page.mouse.click(640, 640); await g.advance(0.1);
  assert(await R(g, '!!r.debug.P.target'), 'a click on the ground walks there');
  await R(g, 'r.debug.P.target = null;');

  // Space jumps, with hang time, and lands with dust
  await R(g, 'r.debug.body.place(0, 4);'); await g.advance(0.2);
  const ground = await R(g, 'r.debug.P.y');
  await g.page.keyboard.press('Space');
  let top = ground, airFrames = 0;
  for (let i = 0; i < 24; i++) { await g.advance(0.05); const y = await R(g, 'r.debug.P.y'); top = Math.max(top, y); if (y > ground + 0.01) airFrames++; }
  assert(top > ground + 1.0 && top < ground + 1.6, 'a jump about 1.25 m high: ' + (top - ground));
  assert(airFrames >= 12, 'with hang time (' + airFrames * 0.05 + ' s in the air)');
  assert(Math.abs(await R(g, 'r.debug.P.y') - ground) < 0.01 && await R(g, 'r.debug.P.grounded'), 'and lands');
  await g.shot('m7-01-jump');

  // feet stand ON the ground: the model's lowest point is exactly at the floor (Owner Playtest Feedback #1, item 2)
  await R(g, 'r.debug.body.place(2, 5); r.debug.plaza.snapCamera();'); await g.advance(0.2);
  const feet = await g.eval(() => { const r = window.__odyssey.current, pz = r.debug.plaza, G = window.__odyssey; const n = G.renderEvery; G.renderEvery = 1; G.frame(1 / 60); G.renderEvery = n;
    // the rigged Diver (diverModel.ts): its lead soles; the stand-in model if the rig hasn't loaded
    const dm = pz.diverModel; if (dm && dm.ready) { dm.group.updateMatrixWorld(true); return { min: dm.group.position.y + dm.soleLow(), floor: r.debug.P.y, rig: true }; }
    const grp = pz.diver.group; grp.updateMatrixWorld(true); let min = 1e9; grp.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); min = Math.min(min, bb.min.y); } }); return { min, floor: r.debug.P.y }; });
  assert(feet.rig, 'the rigged Diver has loaded'); assert(Math.abs(feet.min - feet.floor) < 0.02, 'the feet stand on the ground, not in it: ' + JSON.stringify(feet));
  await R(g, 'r.debug.cam.yaw = -1.3; r.debug.cam.pitch = 0.05; r.debug.cam.dist = 4; r.debug.plaza.snapCamera();'); await g.advance(0.3); await g.shot('m7-00-feet-on-the-ground');
  await R(g, 'r.debug.cam.dist = 7.6;');
  // a jump off the island into the sea: the safety net puts you back on the last safe stones
  await R(g, 'r.debug.body.place(7, -12.6); r.debug.cam.yaw = 0;'); // the north shore beside the Lighthouse (the east shore now has the canal bridge) await g.advance(0.6);
  const rec0 = await R(g, 'r.debug.recoveries');
  await g.page.keyboard.down('KeyW'); await g.page.keyboard.press('Space'); await g.advance(0.9); await g.page.keyboard.up('KeyW'); await g.advance(0.4);
  const back = await R(g, '({ x: r.debug.P.x, y: r.debug.P.y, z: r.debug.P.z, rec: r.debug.recoveries })');
  assert(back.rec === rec0 + 1 && back.y > 0.5 && Math.hypot(back.x - 7, back.z + 12.6) < 2.5, 'a fall into the sea returns you to the last safe spot: ' + JSON.stringify(back));

  // walls stop you; steps you can walk up
  await R(g, 'r.debug.body.place(-28.6, -12.4, 0.6); r.debug.cam.yaw = 0;'); await g.advance(0.2);
  await hold(g, 'KeyA', 1.6);
  const stair = await R(g, '({ x: r.debug.P.x, y: r.debug.P.y })');
  assert(stair.y > 3.6, 'the outside stair climbs to the balcony: ' + JSON.stringify(stair));
  await g.shot('m7-02-outside-stair');

  // a Returned Key: walk into it
  const key = await R(g, 'return (() => { const k = r.debug.plaza.pickups.find((p) => p.id === "k6"); return { x: k.pos.x, z: k.pos.z }; })()');
  await R(g, `r.debug.body.place(${key.x - 1.4}, ${key.z}); r.debug.cam.yaw = Math.PI / 2;`); await g.advance(0.2);
  await R(g, `r.debug.walkTo(${key.x}, ${key.z});`); await g.advance(1.2);
  assert(await R(g, 'S.odyssey.flags.key_k6 === true && r.debug.keyCount() === 1'), 'the key is collected and saved');
  await g.shot('m7-03-returned-key');

  // a hidden note: its lore goes to the Archive
  await R(g, 'r.debug.body.place(-20.8, -1.6, 0.6);'); await g.advance(0.2);
  await g.page.keyboard.press('KeyE'); await g.advance(0.2);
  assert(await R(g, 'r.debug.dlg && r.debug.dlg.scene.id') === 'note:niche', 'E reads the note in the niche');
  await g.shot('m7-04-niche-note');
  // Feedback #3: one press shows the whole line at once
  const typed = await R(g, 'r.debug.dlg.shown = 0; return ({ shown: r.debug.dlg.shown, full: r.debug.dlg.text().length });');
  await g.page.keyboard.press('Space'); await g.advance(0.03);
  const typedAfter = await R(g, '({ shown: r.debug.dlg.shown, full: r.debug.dlg.text().length, i: r.debug.dlg.i })');
  assert(typed.shown < typed.full && typedAfter.shown >= typedAfter.full && typedAfter.i === 0, 'Space finishes the line instantly (and does not skip it): ' + JSON.stringify([typed, typedAfter]));
  await runDialogue(g);
  assert(await R(g, 'S.lore.found.includes("NICHE-1") && S.odyssey.flags["read_note:niche"] === true'), 'the note is filed in the Archive');

  // two clues (Wren's slip, the niche) start the opening mystery
  await g.advance(0.2);
  assert(await R(g, 'S.odyssey.quests.q_late') === 'active', 'the mystery quest begins');
  await R(g, 'r.debug.panel = "mystery";'); await g.advance(0.3); await g.shot('m7-06-mystery-board');
  await R(g, 'r.debug.panel = null;');
  await R(g, 'S.lore.found.push("LOG-0002", "ROOF-1"); S.odyssey.flags.readNoteD = true;');
  await R(g, 'r.debug.talk("wren")');
  assert(await R(g, 'r.debug.dlg && r.debug.dlg.scene.id') === 'wren_late', 'with five clues, Wren hears the question');
  await g.advance(0.5); await g.shot('m7-07-asking-wren');
  await runDialogue(g, [1]);
  assert(await R(g, 'S.odyssey.flags.askedLate === true && S.lore.found.includes("LATE-1")'), 'the question deepens');

  // portals that wake with Lamp III are dark before then
  await R(g, 'r.debug.interactLandmark("well")');
  assert(await R(g, 'r.debug.dlg && r.debug.dlg.scene.id') === 'closed', 'the Grotto Well is dark before Lamp III');
  await runDialogue(g);

  // all seven keys: a reward
  await R(g, '["k1","k2","k3","k4","k5","k7"].forEach((k) => r.debug.collectKey(k));');
  assert(await R(g, 'S.lore.found.includes("KEY-ALL") && S.wallet.tideMarks >= 7'), 'all seven keys pay out');
  await g.advance(0.3); await g.shot('m7-05-all-keys');
};

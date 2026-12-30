// M6: Iron Tide. Through the Iron Gate into 3D mud and rust: the Maus, driving and aiming with keys and the pointer,
// the paper plane crossing into 3D, a whole battle (by a bot pilot), Sergeant Gallow, and Lamp V.
const { assert, runDialogue } = require('../lib.cjs');

function seed() {
  const now = Date.now();
  const byWorld = { deep: 900, nexus: 600, skyward: 1500, irontide: 0, grotto: 800, armada: 0, smallworld: 0, refraction: 0 };
  const rel = {}; for (const c of ['wren', 'cassius', 'keeper', 'painter', 'brine', 'pip', 'bramble', 'ilse', 'gallow', 'gardener', 'echo', 'fennimore']) rel[c] = { aff: 20, met: c !== 'gallow', seen: [], romance: false };
  return {
    v: 4, created: now, lastSeen: now,
    deep: { pearls: 100, cleared: 6, form: 4, up: { fins: 3, jaws: 3, scales: 2, burst: 2, lure: 1 }, ab: { ironjaw: true, rudder: true, glow: true, sonar: true, shock: true }, relics: {}, stars: {}, best: {}, feats: {}, seenShop: true, hard: false, stats: {}, muted: true, ending: true, newShop: [] },
    odyssey: { revealed: true, revealedAt: now, name: 'Ada', session: 1, chapter: 4, lampsLit: 4, flags: { arrived: true, metWren: true, metCassius: true, metPainter: true, metBrine: true, chapter1Done: true, sawTideGate: true, sawSkyStair: true, skyArrived: true, chapter2Done: true, chapter3Done: true, folded: true, sawWell: true, unlockFuture: true }, quests: {}, nexusX: 5300, lastRealm: 'nexus3d' },
    time: { total: 6000, byWorld }, rel, traits: { warmth: 2, guard: 0, mirth: 1, sorrow: 1, courage: 2, wonder: 3 }, portrait: { seed: 12, history: [] }, wallet: { tideMarks: 2, mats: { paper: 40 } }, lore: { found: [], read: [] },
    sky: { up: { ramp: 5, wings: 5, body: 5, rocket: 4, glider: 4, booster: 3 }, best: [400, 600, 800, 0, 0, 0], goal: [true, true, true, false, false, false], far: [false, false, false, false, false, false], td: { stars: [3, 2, 0, 0], heroic: [false, false, false, false], iron: [false, false, false, false] }, runs: 20, defenses: 3, morphSeen: 4, totalDist: 9000, rivalBeaten: false },
    loops: 0, settings: { quality: 'low', reducedMotion: false },
  };
}
module.exports.options = { storage: { 'deepmaw.odyssey': JSON.stringify(seed()) } };

module.exports.run = async (g) => {
  const R = (expr) => g.eval(new Function('const r = window.__odyssey.current; const S = window.__odyssey.state; ' + (expr.includes(';') ? expr : 'return ' + expr + ';')));
  await g.eval(() => { window.__odyssey.renderEvery = 6; });
  await g.advance(0.5);
  assert(await g.realm() === 'nexus3d', 'boots into the 3D city');
  await R('r.debug.interactLandmark("irongate")');
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'irongate_open', 'the Iron Gate opens');
  for (let i = 0; i < 40 && (await g.realm()) !== 'irontide'; i++) { await g.page.keyboard.press('Space'); await g.advance(0.05); }
  assert(await g.realm() === 'irontide', 'through the Gate into Iron Tide');
  await g.eval(() => { window.__odyssey.renderEvery = 1; }); // Iron Tide handles input every frame
  await g.advance(0.8); await g.shot('m6-01-the-portal');
  await g.advance(1.2);
  assert(await R('r.debug.dlg && r.debug.dlg.scene.id') === 'iron_arrive', 'Gallow on the radio');
  await g.shot('m6-02-gallow-on-the-radio');
  await runDialogue(g, [1]);
  await g.advance(0.3); await g.shot('m6-03-the-front');
  // the front: a closed road stays closed; the first battle is chosen and rolls out
  const n3 = await R('r.debug.camp.nodePos(3)'); await g.clickV(n3.x, n3.y); await g.advance(0.1);
  assert(await R('r.debug.camp.sel') === 0, 'a battle beyond the line cannot be chosen');
  // the garage and the crew open from the tabs, and spend what you have
  await R('S.wallet.mats.scrap = 45; S.iron.stripes = 1; return 1;'); await g.page.keyboard.press('Digit2'); await g.advance(0.3);
  assert(await R('r.debug.camp.tab') === 'garage', '2 opens the garage');
  for (let i = 0; i < 40 && !(await R('!!r.debug.camp.garage')); i++) await g.advance(0.1);
  assert(await R('!!r.debug.camp.garage'), 'the garage builds its stage'); await g.shot('m6-03b-garage');
  const sp = await g.eval(() => { const V = window.__odyssey.deep.V; return { x: 24 + 60, y: 92 + (V.h - 172) * (1 + 0.5) / 4 }; }); await g.clickV(sp.x, sp.y); await g.advance(0.1);
  assert(await R('S.wallet.mats.scrap') === 0, 'scrap buys the shell hoist');
  await g.page.keyboard.press('Digit3'); await g.advance(0.3); assert(await R('r.debug.camp.tab === "crew" && !r.debug.camp.garage'), '3 opens the crew, and the garage is put away'); await g.shot('m6-03c-crew');
  const tr = await g.eval(() => { const V = window.__odyssey.deep.V, w = Math.min(268, (V.w - 48 - 54) / 4), h = Math.min(470, V.h - 210); return { x: V.w / 2 - (w * 4 + 54) / 2 + w / 2, y: 96 + h - 38 }; }); await g.clickV(tr.x, tr.y); await g.advance(0.1);
  assert(await R('S.iron.stripes === 0 && S.iron.crew.loader === 1'), 'a stripe trains the loader');
  await R('S.iron.crew.loader = 0; return 1;'); await g.page.keyboard.press('Digit1'); await g.advance(0.2);
  await g.page.keyboard.press('Enter'); await g.advance(0.2); assert(await R('r.debug.mode') === 'orders', 'a card with the orders is up while the field is built'); await g.shot('m6-03d-orders');
  for (let i = 0; i < 80 && await R('r.debug.mode') !== 'battle'; i++) await g.advance(0.15);
  assert(await R('r.debug.mode') === 'battle' && await R('r.debug.battle.def.name') === 'Kelpford', 'Roll out starts Kelpford');
  // the rebuilt battle (Owner Playtest Feedback #1, item 1): software rendering here is slow, so draw rarely
  await g.eval(() => { window.__odyssey.renderEvery = 40; });
  const B = (js) => R('const b = r.debug.battle, v = r.debug.view, u = b.player; ' + js);
  await g.advance(2.0); await g.shot('m6-04-the-maus');
  // real physics: the Maus rests on its suspension, on the ground
  const onGround = await B('const c = u.body.chassis.position; return { above: c.y - b.groundY(c.x, c.z), contact: u.body.vehicle.wheelInfos.filter((w) => w.isInContact).length };');
  assert(onGround.above > 0.5 && onGround.above < 3.5 && onGround.contact >= 6, 'the Maus sits on its suspension on the ground: ' + JSON.stringify(onGround));
  // W drives with momentum, D turns
  const p0 = await B('const c = u.body.chassis.position; return { x: c.x, z: c.z, h: u.body.heading };');
  await g.page.keyboard.down('KeyW'); await g.advance(3.0); await g.page.keyboard.up('KeyW');
  const p1 = await B('const c = u.body.chassis.position; return { x: c.x, z: c.z, h: u.body.heading, v: u.body.speed };');
  assert(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 4 && p1.v > 2.5, 'W drives the Maus (weighty: it builds speed): ' + JSON.stringify([p0, p1]));
  await g.page.keyboard.down('KeyD'); await g.advance(2.0); await g.page.keyboard.up('KeyD');
  const p2 = await B('return u.body.heading;');
  assert(Math.abs(p2 - p1.h) > 0.3, 'D turns the Maus: ' + [p1.h, p2]);
  // solid collision: drive straight at a house and stay outside it
  const hit = await B(`const h = b.W.houses.find((x) => !x.ruined); const dir = Math.atan2(h.x - (h.x - 30), 0); const c = u.body.chassis; c.position.set(h.x - Math.max(h.w, h.d) / 2 - 14, c.position.y + 40, h.z); c.velocity.setZero(); c.angularVelocity.setZero(); c.quaternion.setFromEuler(0, Math.PI / 2, 0); return { x: h.x, z: h.z, r: Math.min(h.w, h.d) / 2 };`);
  await g.advance(2.0); await g.page.keyboard.down('KeyW'); await g.advance(5.0); await g.page.keyboard.up('KeyW');
  const ph = await B('const c = u.body.chassis.position; return { x: c.x, z: c.z };');
  assert(Math.hypot(ph.x - hit.x, ph.z - hit.z) > hit.r, 'a house stops the Maus (no driving through walls): ' + JSON.stringify([hit, ph]));
  await g.shot('m6-05-against-a-house');
  // aiming above the horizon is fine: the gun climbs to its limit, nothing glitches
  await B('v.pitch = -0.55;'); await g.advance(2.0);
  const sky = await B('return { aim: v.aim && [v.aim.x, v.aim.y, v.aim.z].every(Number.isFinite), pitch: u.pitch, max: u.st.elev[1], yaw: u.yaw };');
  assert(sky.aim && Number.isFinite(sky.pitch) && sky.pitch <= sky.max + 1e-6 && Number.isFinite(sky.yaw), 'aiming above the horizon is stable: ' + JSON.stringify(sky));
  await B('v.pitch = 0.15;'); await g.advance(1.0);
  // fire: a shell with travel time and drop
  await B('u.reload = 0;'); await g.page.keyboard.press('Space'); await g.advance(0.05);
  const sh = await B('const s = b.shells.find((x) => x.owner === u); return s ? { vy: s.vel.y, sp: s.vel.length() } : null;');
  assert(sh && sh.sp > 300, 'Space fires a shell (it flies, it doesn’t teleport): ' + JSON.stringify(sh));
  await g.advance(0.5);
  const sh2 = await B('const s = b.shells.find((x) => x.owner === u); return s ? { vy: s.vel.y } : null;');
  if (sh2) assert(sh2.vy < sh.vy - 2, 'shells drop under gravity: ' + JSON.stringify([sh, sh2]));
  // armour: a glancing hit ricochets, a square hit penetrates
  const arm = await B(`const e = b.units.find((x) => x.team === 1 && x.alive && x.kind !== 'puffer'), p = b.stance(e), V = p.pos.constructor, at = (x, y, z) => new V(x, y, z).applyQuaternion(p.q), sp = e.st.spec, hp0 = e.hp;
    const shell = (d) => ({ pos: new V(), vel: d.multiplyScalar(400), team: 0, dmg: 200, pen: 270, cal: 60, splash: 0, owner: u, life: 5, kind: 'ap', bounced: 0 }), side = at(sp.wid / 2, sp.hgt * 0.9, 0).add(p.pos);
    const r1 = b.hitTank(e, shell(at(-0.2, 0, -1).normalize()), side.clone()); const hp1 = e.hp;
    b.hitTank(e, shell(at(-1, 0, 0)), side.clone()); return { kind: e.kind, r1, glanceDmg: hp0 - hp1, squareDmg: hp1 - e.hp };`);
  assert(arm.r1 === 'bounce' && arm.glanceDmg === 0 && arm.squareDmg > 100, 'angled armour: ricochet vs penetration: ' + JSON.stringify(arm));
  // the scope: zoom, a range finder
  await g.page.keyboard.press('ShiftLeft'); await g.advance(1.2);
  assert(await B('return b.scope && v.range > 0;'), 'Shift opens the scope with a range finder');
  await g.shot('m6-06-scope'); await g.page.keyboard.press('ShiftLeft'); await g.advance(0.3);
  // Esc stops the war, shows the controls, and lets go again
  await g.page.keyboard.press('Escape'); await g.advance(0.3); const st0 = await B('return b.t;'); await g.advance(1); assert(await R('r.debug.paused') && await B('return b.t;') === st0, 'Esc pauses the battle'); await g.shot('m6-06b-pause');
  await g.page.keyboard.press('Escape'); await g.advance(0.3); assert(!(await R('r.debug.paused')) && await R('r.debug.mode') === 'battle', 'Esc again carries on');
  // mines: lay one, drive an enemy onto it
  const minesBefore = await B('return u.mines;');
  await g.page.keyboard.press('KeyM'); await g.advance(0.3);
  const mine = await B('return { left: u.mines, mine: b.mines.filter((m) => m.team === 0).length };');
  assert(mine.left === minesBefore - 1 && mine.mine === 1, 'M lays a mine: ' + JSON.stringify(mine));
  const mineHit = await B('const m = b.mines.find((x) => x.team === 0); m.armed = 0; const e = b.units.find((x) => x.team === 1 && x.alive); const hp0 = e.hp; e.body.chassis.position.set(m.pos.x, m.pos.y + 3, m.pos.z); e.body.chassis.velocity.setZero(); return { id: e.id, hp0 };');
  await g.advance(1.5);
  const mineAfter = await B(`const e = b.units.find((x) => x.id === ${mineHit.id}); return { left: b.mines.filter((m) => m.team === 0).length, hp: e.hp, tracks: e.tracks };`);
  assert(mineAfter.left === 0 && mineAfter.hp < mineHit.hp0, 'an enemy drives onto the mine and it goes off: ' + JSON.stringify([mineHit, mineAfter]));
  // flares
  await B('u.flareCd = 0;'); await g.page.keyboard.press('KeyF'); await g.advance(0.1);
  assert(await B('return b.flares.length;') >= 6, 'F fires flares');
  // the plane: full 3D flight; the Maus is safe while you fly
  await B('b.planeCd = 0;'); await g.page.keyboard.press('KeyQ'); await g.advance(0.3);
  assert(await B('return !!b.plane && u.parked;'), 'Q takes off; the Maus digs in');
  const hpBefore = await B('return u.hp;'); await B('b.damage(u, 99999, null);');
  assert(await B('return u.alive && u.hp;') === hpBefore, 'while you fly, the Maus cannot be destroyed (no resets)');
  const alt0 = await B('return b.plane.a.pos.y;');
  await g.page.keyboard.down('ArrowUp'); await g.advance(1.5); await g.page.keyboard.up('ArrowUp'); await g.advance(3);
  assert(await B('return b.plane.a.pos.y;') > alt0 + 20, 'the plane climbs (pitch)');
  await g.page.keyboard.down('ArrowRight'); await g.advance(0.6); await g.page.keyboard.up('ArrowRight');
  assert(Math.abs(await B('return b.plane.a.right().y;')) > 0.2, 'the plane rolls');
  const ccip = await B('const p = b.ccip(); return p ? [p.x, p.y, p.z] : null;');
  assert(ccip && ccip.every(Number.isFinite), 'a CCIP bomb-impact point is predicted');
  await g.shot('m6-07-the-plane');
  const pv = await B('return { x: b.plane.a.vel.x, z: b.plane.a.vel.z };');
  await g.page.keyboard.press('KeyB'); await g.advance(0.05);
  const bomb = await B('const s = b.shells.find((x) => x.kind === "bomb"); return s ? { x: s.vel.x, z: s.vel.z } : null;');
  assert(bomb && Math.hypot(bomb.x - pv.x, bomb.z - pv.z) < Math.hypot(pv.x, pv.z) * 0.2 + 5, 'bombs keep the plane’s speed (they arc, not drop straight): ' + JSON.stringify([pv, bomb]));
  // let go of the keys and the wings level themselves
  await g.advance(2.5); assert(Math.abs(await B('return b.plane.a.right().y;')) < 0.15, 'the plane levels itself');
  // a missile from full health: you are warned, it hurts, and you live
  await B('const a = b.plane.a; for (const p of b.planes) { p.a.missiles = 0; p.a.gunCd = 99; } b.missiles.length = 0; a.hp = a.maxHp; b.missiles.push({ pos: a.pos.clone().addScaledVector(a.forward(), 500), vel: a.forward().multiplyScalar(-240), team: 1, target: a, life: 9, decoy: false, dmg: 520 }); return 1;');
  await g.advance(0.1); assert(await B('const m = b.incoming(); return !!m && m.eta > 0 && m.eta < 4;'), 'an incoming missile is announced'); await g.shot('m6-07b-missile-warning');
  await g.advance(2.5); const hpHit = await B('return b.plane ? b.plane.a.hp : 0;');
  assert(hpHit > 0 && hpHit < 100, 'one missile hurts but never downs a healthy plane: ' + hpHit);
  // the edge of the map: nobody turns you round, and there is land under you as far as you go
  await B('const a = b.plane.a; a.hp = 1e6; a.maxHp = 1e6; a.pos.set(1000, 900, 0); a.q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, Math.PI / 2); a.vel.set(95, 0, 0); return 1;');
  await g.advance(9); const out = await B('const p = b.plane.a.pos; b.W.update(0.01, r.debug.view.camera, b.unitPos(b.player)); return { x: p.x, vx: b.plane.a.vel.x, land: b.groundY(p.x, p.z), next: b.groundY(p.x + 5, p.z), tiles: b.W.wilds.group.children.length };');
  assert(out.x > 1500 && out.vx > 50 && out.land > 0 && Math.abs(out.land - out.next) < 12 && out.tiles > 40, 'past the edge the plane flies on over real land: ' + JSON.stringify(out));
  // a crash brings you back to the Maus: no reset, no lost life
  const lives = await B('return b.lives;');
  await B('b.plane.a.pos.y = b.plane.a.pos.y - 9999;'); await g.advance(0.3); assert(await B('return !!b.lastFlight && u.parked;'), 'the camera stays with the plane for a moment'); await g.advance(2.6);
  assert(await B('return !b.plane && !u.parked && b.state === "play";') && await B('return b.lives;') === lives, 'a plane crash returns you to the Maus without a reset');
  await g.shot('m6-08-back-in-the-maus');
  // being hit shows where from: a blow from behind and to the right marks that side, then fades
  const marks = await B('b.hurts = []; const c = r.debug.view.camera, f = c.getWorldDirection(c.position.clone()).setY(0).normalize(), hp = u.hp; const from = b.unitPos(u).clone(); from.x -= f.z * 150 + f.x * 60; from.z += f.x * 150 - f.z * 60; b.damage(u, 60, null, from); b.damage(u, 60, null, from); u.hp = hp; return b.hurts.length;');
  assert(marks === 1, "two blows from one side make one mark, got " + marks); await g.advance(0.1); await g.shot('m6-08c-hurt'); await B('b.hurts.forEach((h) => { h.t = 2.39; }); return 1;');
  // the sight is steady at every angle, above the horizon too, and a shot does not shake it
  for (const pitch of [0.12, 0, -0.18, -0.4]) {
    await B('b.scope = true; r.debug.view.pitch = ' + pitch + '; r.debug.view.zoom = 0; return 1;'); await g.advance(0.1);
    const q = await R('return (() => { const v = r.debug.view, c = v.camera; v.render(1 / 60); const a = c.quaternion.toArray(); v.shake = 1; v.render(1 / 60); const b2 = c.quaternion.toArray(); return { d: Math.max(...a.map((x, i) => Math.abs(x - b2[i]))), up: c.getWorldDirection(c.position.clone()).y, aim: v.aim.toArray().every(Number.isFinite) }; })()');
    assert(q.d < 1e-4 && q.aim && Math.abs(Math.asin(q.up) + pitch) < 0.01, 'the sight holds still and points where you aim at pitch ' + pitch + ': ' + JSON.stringify(q));
    if (pitch === 0 || pitch === -0.18) await g.shot('m6-08b-scope' + (pitch ? '-up' : ''));
  }
  await B('b.scope = false; r.debug.view.pitch = 0.25; r.debug.view.render(1 / 60); return 1;');
  // the ground remembers: tracks are printed where tanks drove, the grass is up, and the view stays cheap to draw
  assert(await B('return b.W.marks.prints;') > 20, 'driving leaves track prints');
  const look = await R('r.debug.view.info()'); assert(look.calls < 550, 'a battle view stays under 550 draw calls: ' + look.calls);
  assert(await B('return b.W.grass.group.visible && b.W.grass.group.children.some((m) => m.geometry.instanceCount > 5);'), 'grass stands round the camera');
  // the rest of the battle, flown by a bot pilot (fast, without drawing every frame)
  await R('r.debug.battle.tickets[1] = 40;');
  for (let i = 0; i < 40 && (await R('r.debug.mode')) === 'battle'; i++) { await R('r.debug.fastForward(15)'); await g.advance(0.05); }
  assert(await R('r.debug.mode') === 'results', 'the battle ends');
  const res = await R('r.debug.result');
  assert(res.won, 'Kelpford is won: ' + JSON.stringify(res));
  await g.advance(0.3); await g.shot('m6-09-victory');
  await g.page.keyboard.press('Enter'); await g.advance(1.2);
  if (await R('S.iron.won[0] && !S.odyssey.flags.gallowFate && r.debug.dlg')) { await g.shot('m6-10-gallow'); await runDialogue(g, [0]); }
  assert(await R('S.iron.won[0]') && (await R('S.wallet.mats.scrap')) > 0, 'scrap and the win are saved');
};
module.exports.seed = seed;

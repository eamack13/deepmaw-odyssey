'use strict';
// =====================================================================
// entities.js — player controller, enemies, pickups, projectiles,
// particles and combat. Physics runs at a fixed 120 Hz step; rendering
// interpolates between the previous and current step (no jitter).
// =====================================================================
const STEP = 1 / 120;
const FORMS = [
  { size: 15, hearts: 3, bite: 1, speed: 1 },
  { size: 19, hearts: 4, bite: 1.4, speed: 1.07 },
  { size: 24, hearts: 5, bite: 1.9, speed: 1.14 },
  { size: 30, hearts: 6, bite: 2.6, speed: 1.2 },
  { size: 34, hearts: 7, bite: 3.3, speed: 1.26 },
];
function heroStats() {
  const F = FORMS[SAVE.form], u = SAVE.up;
  return {
    size: F.size, hearts: F.hearts + u.scales, speed: 205 * F.speed * (1 + 0.11 * u.fins), accel: 6.5 + u.fins * 0.9,
    bite: F.bite * (1 + 0.45 * u.jaws), reach: F.size * 1.15 + 8 + u.jaws * 3,
    dash: u.burst > 0, dashCd: u.burst ? 2.0 - 0.28 * (u.burst - 1) : 99, dashPow: 2.4 + 0.18 * u.burst,
    magnet: 45 + 50 * u.lure, light: (SAVE.ab.glow ? 330 : 150) + F.size * 3,
  };
}

// ---------------- game runtime ----------------
const G = {
  t: 0, acc: 0, hitstop: 0, slow: 1, shake: 0, flash: 0, flashCol: '#fff', ink: 0,
  cam: { x: 0, y: 0, px: 0, py: 0 }, parts: [], texts: [], projs: [], rings: [],
  run: null, // per-expedition state
};
let PL = null; // the player
function makePlayer(x, y) {
  const S = heroStats();
  return {
    x, y, px: x, py: y, vx: 0, vy: 0, r: S.size * 0.85, S, face: 1, fv: 1, pitch: 0, rp: 0, phase: 0, speed01: 0,
    hp: S.hearts * 2, maxHp: S.hearts * 2, inv: 1.2, biteT: 0, biteCd: 0, biteVis: 0, bitHit: new Set(), dashT: 0, dashCd: 0, shockCd: 0, sonarCd: 0,
    flash: 0, dead: false, grabbed: null, stun: 0, bounds: null, hitThisBoss: false, charge: 0, chargeArm: false, chargeReady: false, lungeT: 0,
  };
}
function mouthPos(p) { const d = p.S.size * 1.05; const f = Math.sign(p.fv) || 1; return [p.x + Math.cos(p.pitch) * f * d, p.y + Math.sin(p.pitch) * d]; }
function updatePlayer(dt) {
  const p = PL, S = p.S;
  p.px = p.x; p.py = p.y;
  p.inv -= dt; p.biteT -= dt; p.biteCd -= dt; p.dashT -= dt; p.lungeT -= dt; p.dashCd -= dt; p.shockCd -= dt; p.sonarCd -= dt; p.stun -= dt;
  p.flash = Math.max(0, p.flash - dt * 4);
  if (p.dead) { p.vx *= 1 - dt * 2; p.vy = p.vy * (1 - dt * 2) - 30 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return; }
  // ---- input → desired direction ----
  let ix = 0, iy = 0;
  if (held('left')) ix -= 1; if (held('right')) ix += 1; if (fxOn('d-mirror')) ix = -ix; if (held('up')) iy -= 1; if (held('down')) iy += 1;
  if (ix || iy) { const l = hyp(ix, iy); ix /= l; iy /= l; Input.mouseMode = false; }
  else if (Input.mouseMode && (!Input.touch || Input.mdown)) {
    const wx = (fxOn('d-mirror') ? V.w - Input.mx : Input.mx) + G.cam.x, wy = Input.my + G.cam.y, dx = wx - p.x, dy = wy - p.y, d = hyp(dx, dy);
    const dead = 22, k = clamp((d - dead) / 170, 0, 1); // "arrive" steering: eases to a stop on the cursor, never overshoots
    if (d > 0.001) { ix = dx / d * k; iy = dy / d * k; }
  }
  if (p.grabbed || p.stun > 0) { ix *= 0.15; iy *= 0.15; }
  // ---- abilities ----
  if ((hit('dash') || Input.rclick) && S.dash && p.dashCd <= 0 && !p.grabbed) {
    let dx = ix, dy = iy; if (!dx && !dy) { dx = Math.sign(p.fv) || 1; dy = 0; }
    const l = hyp(dx, dy); dx /= l; dy /= l;
    p.vx = dx * S.speed * S.dashPow; p.vy = dy * S.speed * S.dashPow; p.dashT = 0.24; p.dashCd = S.dashCd; p.inv = Math.max(p.inv, 0.3);
    SFX.dash(); for (let i = 0; i < 10; i++) part(p.x - dx * 10, p.y - dy * 10, -dx * rand(60, 200) + rand(-40, 40), -dy * rand(60, 200) + rand(-40, 40), 0.5, rand(2, 5), 'bubble');
  }
  const biteInput = hit('bite') || (Input.clicks.length && G.state === 'play');
  const biteHeld = held('bite') || (Input.mdown && !Input.touch);
  if (biteInput) {
    p.chargeArm = true;
    if (p.biteCd <= 0) {
      p.biteT = 0.16; p.biteCd = 0.34; p.bitHit.clear(); p.biteVis = 1; SFX.bite();
      const f = Math.sign(p.fv) || 1; p.vx += Math.cos(p.pitch) * f * 90; p.vy += Math.sin(p.pitch) * 90;
      if (p.grabbed) { p.grabbed.struggle = (p.grabbed.struggle || 0) + 1; }
    }
  }
  // hold bite to charge a lunge; release to launch it
  if (p.chargeArm && biteHeld && !p.grabbed && p.lungeT <= 0) {
    p.charge += dt;
    if (p.charge >= 0.5 && !p.chargeReady) { p.chargeReady = true; tone(880, 0.12, 'triangle', 0.08); tone(1320, 0.15, 'sine', 0.05, 0, 0.05); }
    if (p.charge > 0.15 && Math.random() < 0.5) { const a = rand(0, TAU), rr = p.S.size * 2.4; part(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, -Math.cos(a) * 160, -Math.sin(a) * 160, 0.25, 2.5, 'dot', p.chargeReady ? '#ffe28a' : '#bff8ee'); }
  }
  if (!biteHeld) {
    if (p.chargeReady && !p.grabbed) {
      let dx = ix, dy = iy; if (!dx && !dy) { dx = (Math.sign(p.fv) || 1) * Math.cos(p.pitch); dy = Math.sin(p.pitch); }
      const l = hyp(dx, dy) || 1; dx /= l; dy /= l;
      p.vx = dx * S.speed * 3.4; p.vy = dy * S.speed * 3.4; p.lungeT = 0.3; p.dashT = 0.3; p.biteT = 0.3; p.biteCd = 0.35; p.bitHit.clear(); p.biteVis = 1; p.inv = Math.max(p.inv, 0.2);
      SFX.dash(); SFX.chomp(); addShake(4); G.run.lunges = (G.run.lunges || 0) + 1;
      for (let i = 0; i < 14; i++) part(p.x, p.y, -dx * rand(80, 260) + rand(-60, 60), -dy * rand(80, 260) + rand(-60, 60), 0.45, rand(2, 5), 'bubble');
    }
    p.charge = 0; p.chargeArm = false; p.chargeReady = false;
  }
  if (hit('shock') && SAVE.ab.shock && p.shockCd <= 0) doShock();
  if (hit('sonar') && SAVE.ab.sonar && p.sonarCd <= 0) doSonar();
  // ---- physics ----
  const tangle = LV && inTangle(p.x, p.y);
  const spd = S.speed * fxSpeed() * (tangle ? 0.5 : 1) * (p.charge > 0.15 ? 0.55 : 1);
  let cx = 0, cy = 0;
  if (LV) { const c = currentAt(p.x, p.y); const k = c.strong ? (SAVE.ab.rudder ? 0.2 : 1) : (SAVE.ab.rudder ? 0.3 : 0.75); cx = c.fx * k; cy = c.fy * k; if (G.fx) { const w = fxWater(p.x, p.y); cx += w[0]; cy += w[1]; } }
  if (p.dashT > 0) { p.vx = damp(p.vx, cx, 1.5, dt); p.vy = damp(p.vy, cy, 1.5, dt); }
  else {
    const k = 1 - Math.exp(-S.accel * dt);
    p.vx += (ix * spd + cx - p.vx) * k; p.vy += (iy * spd + cy - p.vy) * k;
  }
  if (p.grabbed) { const g = p.grabbed; p.vx += (g.gx - p.x) * 8 * dt; p.vy += (g.gy - p.y) * 8 * dt; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  collideTerrain(p, p.r, 0.15);
  if (p.bounds) { const b = p.bounds; if (p.x < b.x0 + p.r) { p.x = b.x0 + p.r; p.vx = Math.max(0, p.vx); } if (p.x > b.x1 - p.r) { p.x = b.x1 - p.r; p.vx = Math.min(0, p.vx); } }
  if (LV) { p.x = clamp(p.x, p.r, LV.len - p.r); }
  // ---- orientation (visual only; never feeds back into physics) ----
  const sp = hyp(p.vx, p.vy); p.speed01 = clamp(sp / S.speed, 0, 1.6);
  if (Math.abs(ix) > 0.2) p.face = Math.sign(ix);
  else if (Math.abs(p.vx) > 70) p.face = Math.sign(p.vx);
  p.fv = damp(p.fv, p.face, 11, dt);
  const targetPitch = sp > 25 ? clamp(Math.atan2(p.vy, Math.max(Math.abs(p.vx), 90)), -0.62, 0.62) : 0;
  p.pitch = damp(p.pitch, targetPitch, 7, dt);
  p.phase += dt * (5 + p.speed01 * 11);
  p.biteVis = Math.max(0, p.biteVis - dt * 5);
  // ---- bite hits ----
  if (p.biteT > 0) {
    const [mx, my] = mouthPos(p), rr = S.reach * 0.6;
    const dmg = S.bite * (p.lungeT > 0 ? 2.5 : p.dashT > 0 ? 1.5 : 1), kb = p.lungeT > 0 ? 2.8 : 1;
    for (const e of G.enemies) { if (e.dead || p.bitHit.has(e) || e.hitR === 0) continue; const ex = e.type === 'eel' ? e.hx : e.x, ey = e.type === 'eel' ? e.hy : e.y; if (hyp(ex - mx, ey - my) < rr + (e.hitR ?? e.r) * (p.lungeT > 0 ? 1.3 : 1)) { p.bitHit.add(e); biteEnemy(e, dmg, false, kb); } }
    for (const k of LV.cracked) if (k.hp > 0 && !p.bitHit.has(k) && hyp(k.x - mx, k.y - my) < rr + k.r) { p.bitHit.add(k); biteRock(k, dmg); }
    if (G.boss && !G.boss.dying && !p.bitHit.has(G.boss)) { const res = G.boss.bite(mx, my, rr, dmg); if (res) p.bitHit.add(G.boss); }
    for (const q of G.projs) if (q.biteable && !q.dead && hyp(q.x - mx, q.y - my) < rr + q.r) { q.dead = true; burst(q.x, q.y, 8, '#ffffff', 120, 0.4, 3); SFX.bite(); }
  }
}
function hurtPlayer(dmg, sx, sy, kb = 320) {
  const p = PL; if (p.inv > 0 || p.dead || G.state !== 'play') return false;
  p.hp -= dmg; if (p.hp < 1 && fxOn('z-gentle')) { p.hp = 1; p.stun = 1.1; floater(p.x, p.y - p.S.size * 2.4, 'sits down for a moment', '#ffe2a8', 14); } p.inv = 0.85; p.flash = 1; p.hitThisBoss = true; G.run.hits++; G.run.hitsBy[G.lastSrc] = (G.run.hitsBy[G.lastSrc] || 0) + 1; p.charge = 0; p.chargeReady = false;
  const dx = p.x - sx, dy = p.y - sy, d = hyp(dx, dy) || 1; p.vx = dx / d * kb; p.vy = dy / d * kb;
  SFX.hurt(); addShake(10); G.hitstop = Math.max(G.hitstop, 0.07); G.flash = 0.25; G.flashCol = '#ff3050';
  burst(p.x, p.y, 12, '#ffffff', 220, 0.5, 3);
  floater(p.x, p.y - p.S.size * 1.5, '-' + (dmg / 2 === 0.5 ? '½' : dmg / 2) + ' ♥', '#ff8a9a', 18);
  if (p.hp <= 0) { p.hp = 0; playerDies(); }
  return true;
}
function healPlayer(n) { if (PL.hp < PL.maxHp) { PL.hp = Math.min(PL.maxHp, PL.hp + n); floater(PL.x, PL.y - PL.S.size * 1.6, '+♥', '#7dffb0', 14); } }
function doShock() {
  const p = PL; p.shockCd = 7; SFX.zap(); addShake(6); G.rings.push({ x: p.x, y: p.y, r: 10, max: 190, t: 0.4, col: '#9fe4ff', w: 6 });
  const dmg = p.S.bite * 2.2;
  for (const e of G.enemies) if (!e.dead && hyp(e.x - p.x, e.y - p.y) < 190 + e.r) { e.stun = 1.6; biteEnemy(e, dmg, true); zap(p.x, p.y, e.x, e.y); }
  if (G.boss) G.boss.shock && G.boss.shock(p.x, p.y, 190, dmg);
}
function doSonar() {
  PL.sonarCd = 5.5; SFX.sonar(); G.rings.push({ x: PL.x, y: PL.y, r: 10, max: 900, t: 1.2, col: '#8fffe0', w: 3, sonar: true });
  G.revealT = 5;
}
function zap(x1, y1, x2, y2) { G.parts.push({ kind: 'zap', x: x1, y: y1, x2, y2, life: 0.18, max: 0.18 }); }

// ---------------- pickups ----------------
function makePearl(x, y, v) { return { x, y, px: x, py: y, vx: 0, vy: 0, v, t: Math.random() * 6, taken: false, free: false }; }
function dropPearls(x, y, n, big = false) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(60, 200); const p = makePearl(x, y, big && i === 0 ? 5 : 1); p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s; p.free = true; G.pearls.push(p); }
}
function updatePickups(dt) {
  const p = PL, mag = p.S.magnet, r = p.S.size + 10;
  for (const q of G.pearls) {
    if (q.taken) continue; q.px = q.x; q.py = q.y; q.t += dt;
    const dx = p.x - q.x, dy = p.y - q.y, d = hyp(dx, dy);
    if (!p.dead && d < mag) { const k = 900 * (1 - d / mag) + 200; q.vx += dx / d * k * dt; q.vy += dy / d * k * dt; }
    q.vx *= 1 - 3 * dt; q.vy *= 1 - 3 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.free) collideTerrain(q, 6, 0.4);
    if (!p.dead && d < r) {
      q.taken = true; G.run.pearls += q.v; G.run.combo = G.run.comboT > 0 ? G.run.combo + 1 : 0; G.run.comboT = 0.6;
      if (q.v >= 5) { SFX.bigpearl(); floater(q.x, q.y - 14, '+' + q.v, '#ffe28a', 16); } else SFX.pearl(G.run.combo);
      burst(q.x, q.y, 4, q.v >= 5 ? '#ffe28a' : '#e8fbff', 80, 0.35, 2);
    }
  }
  G.run.comboT -= dt;
  for (const h of LV.hearts) { if (h.taken) continue; h.t += dt; if (!p.dead && hyp(p.x - h.x, p.y - h.y) < r + 18) { h.taken = true; healPlayer(2); SFX.relic(); burst(h.x, h.y, 16, '#ff8a9a', 160, 0.6, 3); } }
  for (const k of LV.relics) {
    if (k.taken) continue; k.t += dt;
    if (k.kind === 'hidden' && !(G.revealT > 0) && hyp(p.x - k.x, p.y - k.y) > 70) continue;
    if (!p.dead && hyp(p.x - k.x, p.y - k.y) < r + 16) takeRelic(k.i, k.x, k.y), k.taken = true;
  }
}
function takeRelic(i, x, y) {
  if (G.run.relics.includes(i)) return;
  G.run.relics.push(i); SFX.relic(); G.flash = 0.3; G.flashCol = '#ffe28a'; addShake(4);
  burst(x, y, 30, '#ffd98a', 220, 1.0, 4);
  const already = (SAVE.relics[LV.st.id] || [])[i];
  floater(x, y - 30, already ? 'Relic (already found)' : 'ANCIENT RELIC!', '#ffe28a', 22);
}

// ---------------- enemies ----------------
const EDEF = {
  minnow: { r: 9, hp: 1, dmg: 0, pearls: 0, edible: true },
  lantern: { r: 10, hp: 1, dmg: 0, pearls: 0, edible: true, light: 60, lightCol: '#7fe3ff' },
  crab: { r: 22, hp: 3, dmg: 2, pearls: 3, walker: true, ride: 0.55 },
  jelly: { r: 20, hp: 2, dmg: 2, pearls: 2, sting: true, light: 70, lightCol: '#ff9ae0' },
  puffer: { r: 18, hp: 3, dmg: 1, pearls: 4 },
  barracuda: { r: 18, hp: 4, dmg: 2, pearls: 5 },
  eel: { r: 20, hp: 4, dmg: 2, pearls: 5, anchored: true },
  urchin: { r: 14, hp: 2, dmg: 2, pearls: 2, anchored: true, spiky: true },
  squidling: { r: 16, hp: 3, dmg: 1, pearls: 5 },
  angler: { r: 30, hp: 6, dmg: 3, pearls: 8, light: 90, lightCol: '#d8ff9a' },
  gulper: { r: 26, hp: 6, dmg: 2, pearls: 8 },
  isopod: { r: 22, hp: 8, dmg: 1, pearls: 14, armored: true, anchored: true, walker: true, ride: 0.45 },
  shade: { r: 20, hp: 5, dmg: 2, pearls: 7 },
  piranha: { r: 11, hp: 2, dmg: 1, pearls: 1 },
};
function makeEnemy(type, x, y, o = {}) {
  const d = EDEF[type];
  const e = Object.assign({ type, x, y, px: x, py: y, vx: 0, vy: 0, r: d.r, hp: d.hp * (SAVE.hard ? 1.6 : 1), maxHp: d.hp, dmg: d.dmg, t: rand(0, 6), seed: rand(0, 9), state: 'idle', st: 0, tele: 0, face: -1, fv: -1, flash: 0, stun: 0, dead: false, home: { x, y }, anchored: !!d.anchored, inflate: 0, ext: 0, vis: 1, cd: rand(0.5, 2) }, o);
  if (type === 'jelly') e.amp = o.amp || 60;
  if (d.walker) { e.walker = true; e.tilt = 0; e.air = false; }
  if (type === 'eel') { e.dir = o.dir ?? -Math.PI / 2; e.hitR = 0; }
  if (type === 'isopod' && o.onCeil) e.flipY = true;
  if (type === 'urchin' && o.onCeil) e.flipY = true;
  return e;
}
function enemyAI(e, dt) {
  const p = fxSeen(e), dx = p.x - e.x, dy = p.y - e.y, d = hyp(dx, dy);
  e.t += dt; e.flash = Math.max(0, e.flash - dt * 5); e.tele -= dt; e.st -= dt; e.cd -= dt;
  if (e.stun > 0) { e.stun -= dt; e.vx *= 1 - 3 * dt; e.vy *= 1 - 3 * dt; return; }
  const steer = (tx, ty, spd, k) => { const l = hyp(tx, ty) || 1; e.vx = damp(e.vx, tx / l * spd, k, dt); e.vy = damp(e.vy, ty / l * spd, k, dt); };
  switch (e.type) {
    case 'minnow': case 'lantern': {
      const hx = e.home.x - e.x, hy = e.home.y - e.y;
      let tx = Math.cos(e.t * 0.7 + e.seed) * 40 + hx * 0.6, ty = Math.sin(e.t * 0.9 + e.seed) * 30 + hy * 0.6, s = 60;
      if (d < 170 && !p.dead) { tx = -dx; ty = -dy; s = 210; e.home.x = lerp(e.home.x, e.x, dt); e.home.y = lerp(e.home.y, e.y, dt); }
      steer(tx, ty, s, 3); break;
    }
    case 'crab': {
      if (e.state === 'idle') { const tx = e.home.x + Math.sin(e.t * 0.6 + e.seed) * 110; e.vx = damp(e.vx, clamp((tx - e.x) * 2, -60, 60), 4, dt); if (d < 150 && !p.dead) { e.state = 'wind'; e.tele = 0.45; SFX.telegraph(); } }
      else if (e.state === 'wind') { e.vx = damp(e.vx, 0, 8, dt); if (e.tele <= 0) { e.state = 'snap'; e.st = 0.35; e.vx = Math.sign(dx) * 220; } }
      else if (e.state === 'snap') { e.vx = damp(e.vx, 0, 5, dt); if (e.st <= 0) { e.state = 'idle'; e.cd = 1; } }
      break;
    }
    case 'jelly': { e.vx = damp(e.vx, Math.sin(e.t * 0.4 + e.seed) * 12, 2, dt); const ty = e.home.y + Math.sin(e.t * 0.7 + e.seed) * e.amp; e.vy = damp(e.vy, (ty - e.y) * 1.5, 3, dt); break; }
    case 'puffer': {
      if (e.state === 'idle' && d < 150 && !p.dead) { e.state = 'puff'; e.st = 2.6; SFX.telegraph(); }
      if (e.state === 'puff') { e.inflate = damp(e.inflate, 1, 10, dt); if (e.st <= 0) { e.state = 'rest'; e.st = 2.2; } }
      else e.inflate = damp(e.inflate, 0, 4, dt);
      if (e.state === 'rest' && e.st <= 0) e.state = 'idle';
      steer(e.home.x + Math.sin(e.t * 0.5) * 60 - e.x, e.home.y + Math.cos(e.t * 0.7) * 30 - e.y, e.state === 'puff' ? 8 : 40, 2);
      e.hitR = e.r * (1 + e.inflate * 0.9); e.dmg = e.inflate > 0.5 ? 2 : 1; break;
    }
    case 'barracuda': {
      const range = e.variant === 'pike' ? 300 : 380;
      if (e.state === 'idle') { steer(e.home.x + Math.sin(e.t * 0.35 + e.seed) * 160 - e.x, e.home.y - e.y, 70, 2); if (d < range && e.cd <= 0 && !p.dead) { e.state = 'tele'; e.tele = e.variant === 'pike' ? 0.45 : 0.6; e.aim = { x: dx / d, y: dy / d }; e.face = Math.sign(dx) || 1; SFX.telegraph(); } }
      else if (e.state === 'tele') { e.vx = damp(e.vx, -e.aim.x * 30, 6, dt); e.vy = damp(e.vy, -e.aim.y * 30, 6, dt); if (e.tele <= 0) { e.state = 'dash'; e.st = 0.5; e.vx = e.aim.x * 880; e.vy = e.aim.y * 880; } }
      else if (e.state === 'dash') { if (e.st <= 0) { e.state = 'idle'; e.cd = 1.6; } }
      e.dmg = e.state === 'dash' ? 2 : 1; e.vis = e.variant === 'pike' && e.state === 'idle' && d > 220 ? 0.35 : 1; break;
    }
    case 'eel': {
      const bx = Math.cos(e.dir), by = Math.sin(e.dir), ax = dx * bx + dy * by, lat = Math.abs(-dx * by + dy * bx);
      if (e.state === 'idle' && ax > 0 && ax < 260 && lat < 110 && e.cd <= 0 && !p.dead) { e.state = 'tele'; e.tele = 0.45; SFX.telegraph(); }
      else if (e.state === 'tele' && e.tele <= 0) { e.state = 'out'; e.st = 1.3; }
      else if (e.state === 'out') { e.ext = damp(e.ext, 1, 14, dt); if (e.st <= 0) { e.state = 'back'; } }
      else if (e.state === 'back') { e.ext = damp(e.ext, 0, 6, dt); if (e.ext < 0.03) { e.ext = 0; e.state = 'idle'; e.cd = 1.2; } }
      const hl = e.r * 5 * e.ext + e.r * 0.4; e.hx = e.home.x + bx * hl; e.hy = e.home.y + by * hl; e.hitR = e.ext > 0.3 ? e.r * 0.8 : 0; e.dmg = e.ext > 0.3 ? 2 : 0;
      e.x = e.home.x; e.y = e.home.y; break;
    }
    case 'urchin': break;
    case 'piranha': {
      if (d > 620 || p.dead) { steer(e.home.x + Math.sin(e.t + e.seed) * 80 - e.x, e.home.y + Math.cos(e.t * 1.3) * 40 - e.y, 70, 2); e.state = 'idle'; break; }
      if (e.state === 'idle' || e.state === 'circle') {
        e.state = 'circle'; const dir = e.seed > 4.5 ? 1 : -1, an = Math.atan2(e.y - p.y, e.x - p.x) + dir * 0.7;
        steer(p.x + Math.cos(an) * 135 - e.x, p.y + Math.sin(an) * 135 - e.y, 250, 5);
        if (e.cd <= 0) { e.state = 'tele'; e.tele = 0.32; e.aim = { x: dx / d, y: dy / d }; e.face = Math.sign(dx) || 1; }
      } else if (e.state === 'tele') { e.vx = damp(e.vx, -e.aim.x * 40, 8, dt); e.vy = damp(e.vy, -e.aim.y * 40, 8, dt); if (e.tele <= 0) { e.state = 'dart'; e.st = 0.32; e.vx = e.aim.x * 520; e.vy = e.aim.y * 520; } }
      else if (e.state === 'dart') { if (e.st <= 0) { e.state = 'circle'; e.cd = rand(1.1, 2.3); } }
      break;
    }
    case 'squidling': {
      if (e.st <= 0) { e.st = rand(1, 1.6); const a = d < 380 ? Math.atan2(dy, dx) + rand(-1.6, 1.6) + (d < 150 ? Math.PI : 0) : rand(0, TAU); e.vx = Math.cos(a) * 320; e.vy = Math.sin(a) * 320; e.jet = 1; }
      e.jet = Math.max(0, (e.jet || 0) - dt * 2.5); e.vx *= 1 - 1.8 * dt; e.vy *= 1 - 1.8 * dt;
      if (d < 420 && e.cd <= 0 && !p.dead) { e.cd = rand(2.6, 3.6); const s = 260; G.projs.push({ kind: 'ink', x: e.x, y: e.y, vx: dx / d * s, vy: dy / d * s, r: 9, dmg: 1, life: 2.2, biteable: true }); noise(0.15, 0.08, 600, 2); }
      e.face = Math.sign(e.vx) || e.face; break;
    }
    case 'angler': {
      if (e.state === 'idle') { steer(e.home.x - e.x + Math.sin(e.t * 0.3) * 20, e.home.y - e.y, 30, 1.5); if (d < 200 && e.cd <= 0 && !p.dead) { e.state = 'tele'; e.tele = 0.4; e.face = Math.sign(dx) || 1; e.aim = { x: dx / d, y: dy / d }; SFX.telegraph(); } }
      else if (e.state === 'tele') { e.vx *= 0.9; e.vy *= 0.9; if (e.tele <= 0) { e.state = 'lunge'; e.st = 0.35; e.vx = e.aim.x * 700; e.vy = e.aim.y * 700; } }
      else if (e.state === 'lunge') { if (e.st <= 0) { e.state = 'idle'; e.cd = 1.8; } }
      e.dmg = e.state === 'lunge' ? 3 : 1; break;
    }
    case 'gulper': {
      if (e.state !== 'chase' && d < 330 && e.cd <= 0 && !p.dead) { e.state = 'chase'; e.st = 3.5; SFX.warn(); }
      if (e.state === 'chase') { steer(dx, dy, 175, 2.2); if (e.st <= 0) { e.state = 'idle'; e.cd = 2.5; } }
      else steer(e.home.x + Math.sin(e.t * 0.3) * 120 - e.x, e.home.y + Math.cos(e.t * 0.4) * 40 - e.y, 40, 1.5);
      break;
    }
    case 'isopod': {
      const tx = e.home.x + Math.sin(e.t * 0.25 + e.seed) * 90; e.vx = damp(e.vx, clamp((tx - e.x), -30, 30), 2, dt); break;
    }
    case 'shade': {
      e.vis = 0.5 + 0.5 * Math.sin(e.t * 1.3 + e.seed); const solid = e.vis > 0.55;
      if (solid && d < 420 && !p.dead) steer(dx, dy, 190, 2.5); else steer(e.home.x - e.x + Math.sin(e.t) * 80, e.home.y - e.y, 50, 1.5);
      e.dmg = solid ? 2 : 0; e.hitR = solid ? e.r : 0; break;
    }
  }
  if (Math.abs(e.vx) > 15 && e.type !== 'eel' && e.state !== 'tele') e.face = Math.sign(e.vx);
  e.fv = damp(e.fv, e.face, 9, dt);
}
function updateEnemies(dt) {
  const p = PL;
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (Math.abs(e.x - p.x) > V.w * 1.4 && e.type !== 'gulper') { e.px = e.x; e.py = e.y; continue; } // dormant offscreen
    e.px = e.x; e.py = e.y;
    if (e.spawnT > 0) { e.spawnT -= dt; e.t += dt; e.fv = damp(e.fv, Math.sign(p.x - e.x) || 1, 9, dt); continue; }
    if (e.kb > 0) { knockedStep(e, dt); continue; }
    if (e.mate) fxMate(e, dt); else if (e.fed) fxFed(e, dt); else if (e.hold > 0) fxHeld(e, dt); else enemyAI(e, dt); if (G.fx && G.fx.light > 0) fxShy(e, dt);
    if (e.walker) walkerStep(e, dt);
    else if (e.type !== 'eel' && e.type !== 'urchin') { e.x += e.vx * dt; e.y += e.vy * dt; if (!e.anchored) collideTerrain(e, e.r * 0.8, 0.3); }
    // contact damage
    if (!p.dead && e.dmg > 0 && !(e.kb > 0)) {
      const ex = e.type === 'eel' ? e.hx : e.x, ey = e.type === 'eel' ? e.hy : e.y, rr = (e.type === 'eel' ? e.r * 0.8 : (e.hitR ?? e.r)) * 0.85 + p.r * 0.8;
      if (hyp(p.x - ex, p.y - ey) < rr && e.stun <= 0) { G.lastSrc = e.variant === 'pike' ? 'a pike' : ENAME[e.type] || 'something'; if (hurtPlayer(e.dmg, ex, ey)) { if (e.type === 'barracuda' || e.type === 'angler') { e.state = 'idle'; e.cd = 1.6; e.vx *= -0.3; e.vy *= -0.3; } } }
    }
  }
  // separate overlapping swimmers a little (walkers only slide sideways: they never leave the floor)
  for (let i = 0; i < G.enemies.length; i++) { const a = G.enemies[i]; if (a.dead || a.anchored) continue; for (let j = i + 1; j < G.enemies.length; j++) { const b = G.enemies[j]; if (b.dead || b.anchored) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy), m = (a.r + b.r) * 0.7; if (d < m && d > 0.01) { const k = (m - d) / d * 0.25; const ax = a.x, bx = b.x; const pa = a.walker ? clamp(dx * k, -1.5, 1.5) : dx * k, pb = b.walker ? clamp(dx * k, -1.5, 1.5) : dx * k; a.x -= pa; b.x += pb; if (!a.walker || a.air) a.y -= dy * k; if (!b.walker || b.air) b.y += dy * k; if (a.walker) { walkerWalls(a, ax); a.y = a.air ? a.y : walkerGround(a, a.x); } if (b.walker) { walkerWalls(b, bx); b.y = b.air ? b.y : walkerGround(b, b.x); } } } }
}
// ODYSSEY FIX — "the crab opening feels glitchy". The original crab AI snapped y to the floor
// every step, and then the generic swimmer collision (radius 0.8r) pushed it 0.25r back up and
// reflected its velocity off the slope. The two fought each other every tick: crabs jittered on
// slopes, juddered against the Crab Ring boulder (the push-out lifted them onto the rock, the
// snap dropped them back in), floated while stunned and teleported to the floor after being
// knocked back. Walkers now own their own ground-following: they move only sideways, follow
// the floor exactly, treat rocks, geodes, gates and pillars as walls, and fall back down with
// gravity after a knock instead of snapping. tests/e2e checks this every build.
function walkerGround(e, x) { const D = EDEF[e.type]; return e.flipY ? LV.ceilAt(x) + e.r * D.ride : LV.floorAt(x) - e.r * D.ride; }
function walkerStep(e, dt) {
  const x0 = e.x;
  e.x += e.vx * dt;
  walkerWalls(e, x0);
  walkerGroundStep(e, dt);
}
// walls: boulders and geodes that touch the walker's band, closed gates, pillars
function walkerWalls(e, x0) {
  const bandY = e.flipY ? LV.ceilAt(e.x) : LV.floorAt(e.x);
  const block = (cx, half) => {
    if (Math.abs(e.x - cx) >= half) return;
    const side = x0 < cx ? -1 : x0 > cx ? 1 : (e.vx > 0 ? -1 : 1);
    e.x = cx + side * half; if (e.vx * side < 0) e.vx = 0;
    if (e.home && !e.amb) e.home.x = cx + side * (half + 90); // patrol away from it instead of pushing into it
  };
  for (const k of LV.rocks) if (Math.abs(k.y - bandY) < k.r + e.r * 1.4) block(k.x, k.r + e.r * 0.85);
  for (const k of LV.cracked) if (k.hp > 0 && Math.abs(k.y - bandY) < k.r + e.r * 1.4) block(k.x, k.r + e.r * 0.85);
  for (const k of LV.ruins) if (!e.flipY) block(k.x, k.w / 2 + e.r * 0.85);
  for (const g of LV.gates) if (g.closed > 0.4 && Math.abs(e.x - g.x) < e.r + 22) { e.x = g.x + g.inside * (e.r + 22); if (e.vx * g.inside < 0) e.vx = 0; }
  e.x = clamp(e.x, e.r, LV.len - e.r);
}
function walkerGroundStep(e, dt) {
  const gy = walkerGround(e, e.x);
  if (e.air) {
    e.vy += 1100 * dt * (e.flipY ? -1 : 1); e.y += e.vy * dt;
    if (e.flipY ? e.y <= gy : e.y >= gy) { e.y = gy; e.vy = 0; e.air = false; for (let i = 0; i < 5; i++) part(e.x + rand(-e.r, e.r), e.flipY ? e.y - e.r * 0.4 : e.y + e.r * 0.4, rand(-40, 40), e.flipY ? rand(10, 40) : -rand(10, 40), 0.5, rand(2, 4), 'dot', 'rgba(230,220,190,0.7)'); }
  } else { e.y = gy; e.vy = 0; }
  // lean with the slope (visual only)
  const s = (walkerGround(e, e.x + 10) - walkerGround(e, e.x - 10)) / 20;
  e.tilt = damp(e.tilt || 0, Math.atan(s), 10, dt);
}
// a hard-hit enemy flies; whatever it hits hurts it — walls, urchins, vents, jellyfish, other enemies
function knockedStep(e, dt) {
  e.kb -= dt; e.t += dt; e.flash = Math.max(0, e.flash - dt * 4);
  if (e.walker) e.air = true;
  const sp = hyp(e.vx, e.vy);
  e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 1 - 1.6 * dt; e.vy *= 1 - 1.6 * dt;
  let hitWhat = null;
  if (collideTerrain(e, e.r * 0.8, 0.5) && sp > 300) hitWhat = 'wall';
  for (const o of G.enemies) {
    if (o === e || o.dead || o.spawnT > 0) continue;
    const ox = o.type === 'eel' ? o.hx : o.x, oy = o.type === 'eel' ? o.hy : o.y;
    if (hyp(ox - e.x, oy - e.y) > o.r + e.r * 0.9) continue;
    if (o.type === 'urchin' || o.type === 'jelly' || (o.type === 'puffer' && o.inflate > 0.5)) { hitWhat = o.type; if (o.type !== 'urchin') biteEnemy(o, PL.S.bite, true); break; }
    if (!EDEF[o.type].edible && sp > 250 && !o.anchored) { hitWhat = 'bowl'; biteEnemy(o, PL.S.bite * 1.2, true, 2.0); break; }
  }
  for (const v of LV.vents) if (v.h > 0.35 && Math.abs(e.x - v.x) < 40 && e.y > v.y - 430 * v.h) hitWhat = 'vent';
  if (hitWhat) {
    const dmg = PL.S.bite * (hitWhat === 'wall' ? 1.6 : 2.2);
    e.hp -= dmg; e.kb = 0; e.stun = 0.9; e.flash = 1; e.vx *= 0.2; e.vy *= 0.2;
    SFX.crack(); addShake(6); G.hitstop = Math.max(G.hitstop, 0.06); G.run.slams = (G.run.slams || 0) + 1;
    burst(e.x, e.y, 18, hitWhat === 'vent' ? '#ffb070' : '#ffffff', 260, 0.6, 4);
    floater(e.x, e.y - e.r - 10, hitWhat === 'bowl' ? 'BOWLED!' : hitWhat === 'wall' ? 'SLAM!' : 'IMPALED!', '#ffd06a', 18);
    if (e.hp <= 0) killEnemy(e);
  }
  e.fv = damp(e.fv, e.face, 9, dt);
}
function biteEnemy(e, dmg, quiet, kb = 1) {
  const D = EDEF[e.type], p = PL; if (fxBite(e)) return;
  if (D.edible) { e.dead = true; fxAte(); healPlayer(1); SFX.gulp(); burst(e.x, e.y, 6, '#e8f6ff', 90, 0.4, 2); SAVE.stats.eaten++; G.hitstop = Math.max(G.hitstop, 0.025); return; }
  if (e.type === 'puffer' && e.inflate > 0.5) { SFX.clank(); G.lastSrc = 'a pufferfish'; hurtPlayer(1, e.x, e.y, 260); hintOnce('puff', 'Spiky! Wait for the puffer to deflate'); return; }
  if (e.type === 'urchin' && !SAVE.ab.ironjaw) { SFX.clank(); G.lastSrc = 'an urchin'; hurtPlayer(2, e.x, e.y, 260); hintOnce('urchin', 'Ouch! Urchins need an Iron Jaw'); return; }
  if (D.armored && !SAVE.ab.ironjaw) { SFX.clank(); e.flash = 0.6; burst(e.x, e.y, 5, '#dddddd', 100, 0.3, 2); hintOnce('armor', 'Armoured! An Iron Jaw would crack that shell'); return; }
  e.hp -= dmg; e.flash = 1; fxHit(e);
  if (!e.anchored) { const dx = e.x - p.x, dy = e.y - p.y, d = hyp(dx, dy) || 1; e.vx = dx / d * 260 * kb + p.vx * 0.3; e.vy = dy / d * 260 * kb + p.vy * 0.3; if (kb > 1) { e.kb = 0.55; e.state = 'idle'; } }
  if (!quiet) { SFX.chomp(); G.hitstop = Math.max(G.hitstop, kb > 1 ? 0.08 : 0.045); addShake(kb > 1 ? 7 : 3); }
  burst(e.x, e.y, 6, '#ffffff', 140, 0.35, 3);
  floater(e.x, e.y - e.r - 6, fmtDmg(dmg), '#fff3c0', 14);
  if (e.hp <= 0) killEnemy(e);
}
const fmtDmg = d => (Math.round(d * 10) / 10).toString();
function killEnemy(e) {
  if (fxOn('z-gentle')) return fxBeaten(e);
  e.dead = true; SFX.kill(); SAVE.stats.kills++;
  burst(e.x, e.y, 16, '#ffffff', 220, 0.6, 4); burst(e.x, e.y, 10, '#ff8a8a', 160, 0.5, 3);
  if (fxPays()) dropPearls(e.type === 'eel' ? e.hx : e.x, e.type === 'eel' ? e.hy : e.y, Math.round(EDEF[e.type].pearls * (SAVE.hard ? 1.5 : 1)), EDEF[e.type].pearls >= 8);
}
function biteRock(k, dmg) {
  if (!SAVE.ab.ironjaw) { SFX.clank(); k.t = 0.3; PL.vx *= -0.5; hintOnce('rock', 'Too hard! An Iron Jaw would break it'); return; }
  k.hp -= Math.max(1, dmg * 0.8); k.t = 0.35; SFX.crack(); addShake(4); burst(k.x, k.y, 10, '#d8ccb8', 160, 0.5, 4);
  if (k.hp <= 0) {
    SAVE.stats.rocks++; burst(k.x, k.y, 24, '#bfb3a0', 260, 0.8, 5); addShake(7);
    if (k.content === 'relic') takeRelic(k.relic, k.x, k.y); else dropPearls(k.x, k.y, 3);
  }
}
const hinted = {};
function hintOnce(k, txt) { if (hinted[k]) return; hinted[k] = true; showToast(txt); }

// ---------------- projectiles ----------------
function updateProjs(dt) {
  for (const q of G.projs) {
    if (q.dead) continue; q.life -= dt; if (q.life <= 0) { q.dead = true; continue; }
    if (q.update) q.update(q, dt); else { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 0.3 * dt; q.vy *= 1 - 0.3 * dt; }
    if (LV && !q.ghost && (q.y > LV.floorAt(q.x) || q.y < LV.ceilAt(q.x))) { q.dead = true; burst(q.x, q.y, 5, '#ffffff', 60, 0.3, 2); continue; }
    if (!PL.dead && hyp(PL.x - q.x, PL.y - q.y) < q.r + PL.r * 0.8) {
      G.lastSrc = q.kind === 'ink' && !G.boss ? 'squid ink' : G.boss ? G.boss.name : 'something';
      if (hurtPlayer(q.dmg, q.x, q.y, 240)) { if (q.kind === 'ink') G.ink = 1.6; }
      if (!q.pierce) q.dead = true;
    }
  }
  G.projs = G.projs.filter(q => !q.dead);
}
function drawProj(q) {
  if (q.draw) return q.draw(q);
  if (q.kind === 'ink') { ctx.fillStyle = '#120a18'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(30,20,40,0.5)'; ctx.beginPath(); ctx.arc(q.x - q.vx * 0.03, q.y - q.vy * 0.03, q.r * 0.8, 0, TAU); ctx.fill(); }
  else if (q.kind === 'bubble') { ctx.strokeStyle = 'rgba(220,250,255,0.9)'; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(190,240,255,0.25)'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x - q.r * 0.35, q.y - q.r * 0.35, q.r * 0.2, 0, TAU); ctx.fill(); }
  else if (q.kind === 'shard') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.vy, q.vx)); ctx.fillStyle = '#ff9ab8'; ctx.beginPath(); ctx.moveTo(q.r * 1.6, 0); ctx.lineTo(-q.r, -q.r * 0.6); ctx.lineTo(-q.r, q.r * 0.6); ctx.fill(); ctx.restore(); }
  else if (q.kind === 'spore') { glow(q.x, q.y, q.r * 3, '#c8ff6a', 0.7); ctx.fillStyle = '#e8ffb0'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.7, 0, TAU); ctx.fill(); }
  else if (q.kind === 'fire') { glow(q.x, q.y, q.r * 3, '#ff7a3a', 0.9); ctx.fillStyle = '#ffd08a'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.7, 0, TAU); ctx.fill(); }
}

// ---------------- particles & text ----------------
function part(x, y, vx, vy, life, size, kind = 'dot', col = '#ffffff') { if (G.parts.length < 900) G.parts.push({ x, y, vx, vy, life, max: life, size, kind, col }); }
function burst(x, y, n, col, spd, life, size) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = spd * rand(0.25, 1); part(x, y, Math.cos(a) * s, Math.sin(a) * s, life * rand(0.6, 1.1), size * rand(0.6, 1.2), 'dot', col); } }
function floater(x, y, s, col, size) { G.texts.push({ x, y, s, col, size, t: 1.1, max: 1.1 }); }
function addShake(v) { if (!RM) G.shake = Math.max(G.shake, v); }
function updateParts(dt) {
  for (const p of G.parts) { p.life -= dt; if (p.kind === 'zap') continue; p.vx *= 1 - 2.2 * dt; p.vy *= 1 - 2.2 * dt; if (p.kind === 'bubble') p.vy -= 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const t of G.texts) { t.t -= dt; t.y -= 34 * dt; } G.texts = G.texts.filter(t => t.t > 0);
  for (const r of G.rings) { r.t -= dt; r.r = lerp(r.r, r.max, 1 - Math.exp(-8 * dt)); } G.rings = G.rings.filter(r => r.t > 0);
}
function drawParts() {
  for (const p of G.parts) {
    const k = p.life / p.max;
    if (p.kind === 'zap') { ctx.strokeStyle = `rgba(190,240,255,${k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); for (let i = 1; i < 6; i++) ctx.lineTo(lerp(p.x, p.x2, i / 6) + rand(-14, 14), lerp(p.y, p.y2, i / 6) + rand(-14, 14)); ctx.lineTo(p.x2, p.y2); ctx.stroke(); continue; }
    if (p.kind === 'bubble') { ctx.strokeStyle = `rgba(230,250,255,${0.7 * k})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.stroke(); continue; }
    ctx.globalAlpha = k; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * k), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of G.rings) { ctx.globalAlpha = Math.min(1, r.t * 2.5); ctx.strokeStyle = r.col; ctx.lineWidth = r.w; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of G.texts) { const k = t.t / t.max; ctx.globalAlpha = Math.min(1, k * 3); ctx.font = `700 ${t.size}px ${FONT_U}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,15,25,0.7)'; ctx.save(); ctx.translate(t.x, t.y); if (fxOn('d-mirror')) ctx.scale(-1, 1); ctx.strokeText(t.s, 0, 0); ctx.fillStyle = t.col; ctx.fillText(t.s, 0, 0); ctx.restore(); }
  ctx.globalAlpha = 1;
}

// ---------------- drawing entities ----------------
function drawEnemy(e, a) {
  const x = lerp(e.px, e.x, a), y = lerp(e.py, e.y, a);
  ctx.save(); ctx.translate(x, y);
  if (e.spawnT > 0) { ctx.globalAlpha = 1 - e.spawnT / 0.8; ctx.scale(1 - e.spawnT * 0.5, 1 - e.spawnT * 0.5); }
  if (e.type === 'eel') { ctx.rotate(e.dir); ART.eel(e); ctx.restore(); return; }
  if (e.walker && e.tilt) ctx.rotate(e.tilt);
  if (e.flipY) ctx.scale(1, -1);
  if (e.type === 'barracuda' || e.type === 'squidling' || e.type === 'gulper' || e.type === 'shade' || e.type === 'angler' || e.type === 'piranha') { const pitch = clamp(Math.atan2(e.vy, Math.abs(e.vx) + 60), -0.6, 0.6); ctx.rotate(pitch * Math.sign(e.fv || 1)); }
  ctx.scale(e.fv, 1);
  if (e.vis !== undefined && e.vis < 1 && e.type === 'barracuda') ctx.globalAlpha = e.vis;
  ART[e.type](e);
  ctx.globalAlpha = 1;
  if (e.stun > 0) { ctx.scale(1 / e.fv, 1); ctx.strokeStyle = '#bff0ff'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const an = G.t * 6 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(an) * e.r, -e.r - 8 + Math.sin(an) * 4, 3, 0, TAU); ctx.stroke(); } }
  ctx.restore();
}
function drawPlayer(a) {
  const p = PL, x = lerp(p.px, p.x, a), y = lerp(p.py, p.y, a);
  if (p.dead && p.deadT > 0.6) return;
  const blink = p.inv > 0 && !p.dead && p.dashT <= 0 ? (Math.sin(G.t * 40) > 0 ? 1 : 0.45) : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(p.pitch * (Math.sign(p.fv) || 1)); ctx.scale(p.fv, 1);
  ctx.globalAlpha = blink;
  drawHero(p.S.size, { form: SAVE.form, phase: p.phase, speed01: Math.min(1, p.speed01), bite: p.biteVis, up: SAVE.up, ab: SAVE.ab, flash: p.flash * 0.7 });
  ctx.restore(); ctx.globalAlpha = 1;
  if (p.dashT > 0) { for (let i = 0; i < 2; i++) part(x + rand(-6, 6), y + rand(-6, 6), -p.vx * 0.1, -p.vy * 0.1, 0.35, rand(2, 4), 'bubble'); }
}
function lureWorld(p) { const [lx, ly] = heroLurePos(p.S.size, SAVE.form, p.phase); const f = p.fv, c = Math.cos(p.pitch * Math.sign(f || 1)), s = Math.sin(p.pitch * Math.sign(f || 1)); const X = lx * f, Y = ly; return [p.x + X * c - Y * s, p.y + X * s + Y * c]; }

'use strict';
// =====================================================================
// main.js — game flow and the fixed-step loop
// =====================================================================
Object.assign(G, { state: 'title', paused: false, mapSel: 0, uiParts: [], enemies: [], pearls: [], boss: null, revealT: 0, introT: 0, hint: null, lastSrc: 'the deep', endT: 0 });
const ENAME = { piranha: 'piranhas', crab: 'a crab', jelly: 'a jellyfish', puffer: 'a pufferfish', barracuda: 'a barracuda', eel: 'a moray eel', urchin: 'an urchin', squidling: 'a squid', angler: 'an anglerfish', gulper: 'a gulper eel', isopod: 'an isopod', shade: 'a shade' };
const TIPS = ['Small fish heal half a heart — eat them when you are hurt.', 'Pearls you collect are only fully banked if you finish the stage.', 'Spend pearls in the shop between dives. Scales add hearts.', 'Every enemy flashes or winds up before it strikes.', 'Burst Fin makes you briefly untouchable — dash through attacks.'];

function startStage(si, o = {}) {
  audioInit();
  LV = buildLevel(si);
  G.night = o.night || (o.bossOnly ? G.night : null) || null; if (G.night) nightLevel(); // night.js
  const found = SAVE.relics[LV.st.id] || [];
  for (const r of LV.relics) r.found = !!found[r.i];
  Object.assign(G, { enemies: LV.enemies, pearls: LV.pearls, projs: [], parts: [], texts: [], rings: [], boss: null, bossIntro: null, revealT: 0, ink: 0, slow: 1, hitstop: 0, shake: 0, flash: 0, acc: 0, clearPending: 0, deathPending: 0, hint: null, gateT: 0, paused: false });
  G.run = { si, pearls: 0, relics: [], hits: 0, time: 0, combo: 0, comboT: 0, bossReached: false, bossOnly: !!o.bossOnly, hitsBy: {}, ambushes: 0, escapes: 0, slams: 0, lunges: 0 };
  G.banner = null; G.fade = 1;
  if (o.bossOnly) { for (const A of LV.ambushes) A.state = 'done'; for (const C of LV.chases) C.state = 'done'; }
  const sx = o.bossOnly ? LV.arena.x0 + 170 : 140;
  fxStart(); PL = makePlayer(sx, LV.midAt(sx)); if (G.night) { G.nightTried = LV.st.id; nightSwimmer(); }
  G.cam.x = G.cam.px = clamp(PL.x - V.w / 2, 0, LV.len - V.w); G.cam.y = G.cam.py = LV.H > V.h ? clamp(PL.y - V.h / 2, 0, LV.H - V.h) : (LV.H - V.h) / 2;
  keptStart(); G.state = 'play'; G.introT = o.bossOnly ? 0 : 3.6;
  for (const h of LV.hints) h.shown = SAVE.cleared > si || !!o.bossOnly;
  Input.mouseMode = false;
  SAVE.stats.runs++; persist();
  musicSet(LV.st.music);
  if (o.bossOnly) startBossIntro();
}
function startBossIntro() {
  const st = LV.st;
  G.boss = keptBoss(BOSS_MAKERS[st.boss](), st.boss); G.bossIntro = { t: 0, dur: 3.0 };
  PL.bounds = { x0: LV.arena.x0 + 6, x1: LV.arena.x1 - 6 }; PL.hitThisBoss = false;
  G.run.bossReached = true; SFX.rumble(); addShake(8); musicSet(null);
  SAVE.stars[st.id] = Object.assign(SAVE.stars[st.id] || {}, { seenBoss: true }); persist();
  G.projs = []; for (const e of G.enemies) if (e.x > LV.arena.x0 - 200) e.dead = true;
}
function bossDefeated(b) { G.clearPending = 2.4; SAVE.stats.bosses++; if (!PL.hitThisBoss) SAVE.feats._flawless = true; for (let i = 0; i < 4; i++) G.rings.push({ x: b.x, y: b.y, r: 10, max: 300 + i * 120, t: 0.9 + i * 0.15, col: '#ffe8a8', w: 4 }); musicSet(null); }
function finishStage() {
  if (G.night) return finishNight();
  const si = G.run.si, st = LV.st, id = st.id, first = si >= SAVE.cleared;
  const prevRel = SAVE.relics[id] || [], newRel = G.run.relics.filter(i => !prevRel[i]);
  const rows = [{ k: 'Pearls collected', v: G.run.pearls }];
  if (SAVE.hard) rows.push({ k: 'Abyssal Tides bonus', v: Math.round(G.run.pearls * 0.5) });
  rows.push({ k: first ? 'Boss bounty (first victory)' : 'Boss bounty', v: first ? st.reward : Math.round(st.reward * 0.4) });
  if (newRel.length) rows.push({ k: `New relics ×${newRel.length}`, v: newRel.length * 40 });
  if (G.run.ambushes) rows.push({ k: `Ambushes survived ×${G.run.ambushes}`, v: G.run.ambushes * 15 });
  if (G.run.escapes) rows.push({ k: `Escapes ×${G.run.escapes}`, v: G.run.escapes * 25 });
  if (!PL.hitThisBoss) rows.push({ k: 'Flawless boss fight', v: 30 });
  const extra = env.hooks.swimPerk(rows.reduce((a, r) => a + r.v, 0)); if (extra) rows.push({ k: 'Swimming skill', v: extra });
  const total = rows.reduce((a, r) => a + r.v, 0);
  SAVE.pearls += total; SAVE.stats.pearls += G.run.pearls;
  const rel = SAVE.relics[id] = prevRel.slice(); for (const i of G.run.relics) rel[i] = true;
  const S = SAVE.stars[id] = Object.assign(SAVE.stars[id] || {}, { clear: true }); if ([0, 1, 2].every(i => rel[i])) S.relics = true; if (!PL.hitThisBoss) S.flawless = true;
  if (!SAVE.best[id] || G.run.time < SAVE.best[id]) SAVE.best[id] = G.run.time;
  G.pendingEvolve = 0; G.firstClear = first;
  if (first) {
    const oldCap = tierCap(); SAVE.cleared = si + 1; const cap = tierCap();
    for (const u of UPGRADES) if (SAVE.up[u.k] >= oldCap && SAVE.up[u.k] < cap) SAVE.newShop.push(u.k + SAVE.up[u.k]);
    for (const a of ABILITIES) if (a.need === SAVE.cleared) SAVE.newShop.push(a.k);
    if (st.evolve > SAVE.form) G.pendingEvolve = st.evolve;
  }
  if (id === 'midnight' && !SAVE.ab.glow) SAVE.feats._dark = true;
  persist();
  G.results = { t: 0, rows, stars: starsFor(si), time: G.run.time };
  G.state = 'results';
  checkFeats();
  env.hooks.onStageClear(si, first);
}
function afterResults() {
  if (G.pendingEvolve) { G.evo = { t: 0, from: SAVE.form, to: G.pendingEvolve }; SAVE.form = G.pendingEvolve; G.pendingEvolve = 0; persist(); G.state = 'evolve'; SFX.evolve(); musicSet(MOODS.menu); return; }
  afterEvolve();
}
function afterEvolve() {
  checkFeats();
  const si = G.run.si;
  if (G.firstClear && si === STAGES.length - 1) { G.state = 'ending'; G.endT = 0; SAVE.ending = true; persist(); musicSet(MOODS.menu); return; }
  G.state = 'map'; G.mapSel = Math.min(SAVE.cleared, STAGES.length - 1); musicSet(MOODS.menu);
  if (G.firstClear) showToast(STAGES[si].unlockText, '#ffe28a');
}
function playerDies() {
  PL.dead = true; PL.deadT = 0; SFX.death(); addShake(16); G.deathPending = 1.7; G.slow = 0.5;
  burst(PL.x, PL.y, 30, '#ffffff', 300, 1, 5); burst(PL.x, PL.y, 20, '#ff8a9a', 200, 0.8, 4);
}
function enterDeathScreen() {
  const salvage = Math.floor(G.run.pearls * 0.5), st = LV.st;
  SAVE.pearls += salvage; SAVE.stats.deaths++; SAVE.stats.pearls += salvage; persist();
  const prev = SAVE.relics[st.id] || [];
  G.deadInfo = { t: 0, salvage, cause: 'Taken by ' + G.lastSrc + ' in ' + st.name, boss: G.run.bossReached, tip: G.run.bossReached ? BOSS_HOWTO[st.boss] : (Math.random() < 0.06 ? 'You were faster last time.' : pick(TIPS)), lostRelics: G.run.relics.some(i => !prev[i]), hitsBy: Object.entries(G.run.hitsBy).sort((x, y) => y[1] - x[1]).slice(0, 4), progress: clamp(PL.x / LV.arena.x0, 0, 1), time: G.run.time };
  G.state = 'dead'; G.slow = 1; musicSet(MOODS.menu);
}
function abandonRun() { const salvage = Math.floor(G.run.pearls * 0.5); SAVE.pearls += salvage; SAVE.stats.pearls += salvage; persist(); G.state = 'map'; musicSet(MOODS.menu); showToast(`You surfaced with ${salvage} pearls`); }
function togglePause() { G.paused = !G.paused; SFX.click(); }
function onBlur() { if (G.state === 'play') G.paused = true; }

// ---------------- fixed-step simulation ----------------
function stepPlay(dt) {
  const R = G.run;
  if (!G.clearPending && !PL.dead) R.time += dt;
  G.introT -= dt; G.revealT -= dt; G.ink = Math.max(0, G.ink - dt); G.shake = Math.max(0, G.shake - dt * 30); G.flash = Math.max(0, G.flash - dt * 2.5);
  for (const h of LV.hints) if (!h.shown && PL.x > h.x) { h.shown = true; G.hint = { s: h.text, t: 4.5 }; }
  if (G.bossIntro) { G.bossIntro.t += dt; PL.stun = 0.05; PL.inv = Math.max(PL.inv, 0.5); G.gateT = Math.min(1, G.gateT + dt * 1.5); if (G.bossIntro.t >= G.bossIntro.dur) { G.bossIntro = null; musicSet(BOSS_MUSIC(R.si)); SFX.roar(); } }
  updatePlayer(dt);
  updateEnemies(dt * nightPace());
  if (G.boss && !G.bossIntro && !G.boss.dead) G.boss.update(dt * 1.12);
  if (G.night) nightTick(dt); fxTick(dt); keptTick(dt);
  updateAmbushes(dt); updateChases(dt);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  updateProjs(dt);
  updatePickups(dt);
  updateParts(dt);
  for (const k of LV.cracked) k.t = Math.max(0, k.t - dt);
  for (const v of LV.vents) {
    v.t += dt; const ph = v.t % v.period; v.tele = ph > v.period - 1.1; v.on = ph < 0.85; v.h = v.on ? Math.min(1, ph * 7) * (ph > 0.65 ? 1 - (ph - 0.65) / 0.2 : 1) : 0;
    if (v.tele && Math.random() < 0.35) part(v.x + rand(-14, 14), v.y - 20, rand(-10, 10), -rand(60, 140), 0.7, rand(2, 5), 'bubble');
    if (v.h > 0.35 && Math.abs(PL.x - v.x) < 34 && PL.y > v.y - 430 * v.h && PL.y < v.y) { G.lastSrc = 'a volcanic vent'; hurtPlayer(2, v.x, PL.y + 40); }
  }
  if (!G.boss && PL.x > LV.arena.x0 + 150 && !PL.dead) startBossIntro();
  if (G.clearPending > 0) { G.clearPending -= dt; if (G.clearPending <= 0) finishStage(); }
  if (G.deathPending > 0) { PL.deadT += dt; G.deathPending -= dt; if (G.deathPending <= 0) enterDeathScreen(); }
  updateCam(dt);
}
// ---------------- ambush rooms ----------------
function banner(s, sub, col = '#ffe0c0', t = 2.6) { G.introT = Math.min(G.introT, 0.25); G.banner = { s, sub, col, t, max: t }; }
function spawnWave(A, wave) {
  for (const [type0, n, where] of wave) for (let i = 0; i < n; i++) {
    const type = type0 === 'pike' ? 'barracuda' : type0, r = EDEF[type].r;
    let x = rand(A.a + 220, A.b - 220), y = rand(LV.midAt(x) - 150, LV.midAt(x) + 150), o = { variant: type0 === 'pike' ? 'pike' : '' };
    if (where === 'floor') y = LV.floorAt(x) - r * (EDEF[type].ride ?? 0.7);
    else if (where === 'ceil') { y = LV.ceilAt(x) + r * (EDEF[type].ride ?? 0.7); o.onCeil = true; }
    else if (where === 'left') { x = A.a + 140 + rand(0, 60); y = LV.midAt(x) + rand(-170, 170); }
    else if (where === 'right') { x = A.b - 140 - rand(0, 60); y = LV.midAt(x) + rand(-170, 170); }
    if (type === 'jelly') o.amp = 90;
    const e = makeEnemy(type, x, y, o); e.spawnT = 0.8; e.amb = true; e.cd = rand(0.6, 1.6); fxJoin(e);
    G.enemies.push(e); A.spawned.push(e);
    for (let k = 0; k < 6; k++) part(x + rand(-20, 20), y + rand(-20, 20), rand(-40, 40), -rand(30, 100), 0.7, rand(2, 6), 'bubble');
  }
}
function updateAmbushes(dt) {
  for (const A of LV.ambushes) {
    for (const g of [A.gl, A.gr]) g.closed = damp(g.closed, g.target, 7, dt);
    if (A.state === 'idle' && !PL.dead && PL.x > A.a + 240 && PL.x < A.b - 120) {
      A.state = 'active'; A.gl.target = A.gr.target = 1; A.wave = -1; A.t = 0.7;
      banner('AMBUSH', A.name, '#ff9a8a'); SFX.rumble(); SFX.warn(); addShake(8); musicSet(BOSS_MUSIC(G.run.si));
    }
    if (A.state !== 'active') continue;
    A.wt = (A.wt || 0) + dt;
    for (const e of A.spawned) if (!e.dead) { e.x = clamp(e.x, A.a + 60, A.b - 60); if (e.home) { e.home.x = clamp(e.home.x, A.a + 120, A.b - 120); } }
    if (A.wt > 30 && A.spawned.some(e => !fxDone(e))) { for (const e of A.spawned) if (!fxDone(e)) { e.dead = true; burst(e.x, e.y, 10, '#bff8ee', 160, 0.5, 3); } floater(PL.x, PL.y - 50, 'they fled!', '#bff8ee', 18); }
    if (A.spawned.every(fxDone)) {
      A.t -= dt;
      if (A.t <= 0) {
        A.wave++;
        if (A.wave >= A.waves.length) {
          A.state = 'done'; A.gl.target = A.gr.target = 0; G.run.ambushes++;
          const cx = (A.a + A.b) / 2; dropPearls(cx, LV.midAt(cx), A.reward.pearls || 10, true);
          if (A.reward.heart) LV.hearts.push({ x: cx, y: LV.midAt(cx) - 60, t: 0, taken: false });
          banner('CLEARED', 'the way opens', '#bff8ee', 2); SFX.victory(); musicSet(LV.st.music);
        } else { A.wt = 0; spawnWave(A, A.waves[A.wave]); if (A.wave > 0) banner('WAVE ' + (A.wave + 1), A.name, '#ff9a8a', 1.6); A.t = 0.9; }
      }
    }
  }
}
// ---------------- chase sequences ----------------
function updateChases(dt) {
  for (const C of LV.chases) {
    if (C.state === 'idle' && PL.x > C.a + 140 && !PL.dead) {
      C.state = 'on'; C.cx = PL.x - V.w * 0.6; C.rockT = 1;
      banner(C.kind === 'collapse' ? 'RUN' : 'SWIM!', C.name, '#ff8a9a', 3); SFX.roar(); addShake(14); musicSet(BOSS_MUSIC(G.run.si));
    }
    if (C.state === 'on') {
      C.t += dt;
      const base = Math.max(175, PL.S.speed * 0.8), gap = PL.x - C.cx, kill = 120;
      C.cx += (gap > V.w * 0.85 ? base * 1.7 : base) * dt;
      G.shake = Math.max(G.shake, 1.5);
      if (gap < kill && !PL.dead) { G.lastSrc = C.name.replace(/^The /, 'the ').replace(/!$/, ''); if (C.kind === 'collapse') G.lastSrc = 'the collapsing ruins'; if (hurtPlayer(2, C.cx, PL.y, 0)) { PL.vx = 560; } }
      if (C.kind === 'collapse') {
        C.rockT -= dt;
        if (C.rockT <= 0) { C.rockT = rand(0.45, 0.8); const x = PL.x + rand(120, 620); C.rocks.push({ x, y: LV.ceilAt(x), vy: 0, t: 0.8, r: rand(20, 34) }); }
        for (const r of C.rocks) { r.t -= dt; if (r.t > 0) continue; r.vy += 1500 * dt; r.y += r.vy * dt; if (!PL.dead && hyp(PL.x - r.x, PL.y - r.y) < r.r + PL.r * 0.8) { G.lastSrc = 'falling rock'; hurtPlayer(2, r.x, r.y); } if (r.y > LV.floorAt(r.x) - r.r) { r.dead = true; burst(r.x, LV.floorAt(r.x) - 10, 12, '#8a6a7a', 220, 0.6, 5); SFX.crack(); } }
        C.rocks = C.rocks.filter(r => !r.dead);
      }
      if (PL.x > C.b) { C.state = 'done'; C.exitT = 2; G.run.escapes++; banner('ESCAPED', C.kind === 'collapse' ? 'the ruins seal behind you' : C.name + ' gives up the hunt', '#bff8ee', 2.4); SFX.victory(); musicSet(LV.st.music); if (C.kind !== 'collapse') SFX.roar(); }
    }
    if (C.state === 'done' && C.exitT > 0) { C.exitT -= dt; C.cx -= 500 * dt; }
  }
}
function updateCam(dt) {
  const c = G.cam; c.px = c.x; c.py = c.y;
  let tx, ty;
  if (G.bossIntro && G.boss) { tx = G.boss.x - V.w / 2; ty = G.boss.y - V.h / 2; }
  else {
    // dead-zone camera: holds still while you manoeuvre near the centre, so a mouse cursor is a fixed destination
    const ox = PL.x - (c.x + V.w / 2), oy = PL.y - (c.y + V.h / 2), dzx = Input.mouseMode ? 170 : 0, dzy = 110;
    tx = Input.mouseMode ? c.x + (ox > dzx ? ox - dzx : ox < -dzx ? ox + dzx : 0) : PL.x - V.w / 2 + PL.fv * V.w * 0.1;
    ty = c.y + (oy > dzy ? oy - dzy : oy < -dzy ? oy + dzy : 0);
  }
  if (G.boss) { const A = G.boss.A; tx = V.w >= A.w ? A.cx - V.w / 2 : clamp(tx, A.x0, A.x1 - V.w); }
  else tx = clamp(tx, 0, Math.max(0, LV.len - V.w));
  ty = LV.H > V.h ? clamp(ty, 0, LV.H - V.h) : (LV.H - V.h) / 2;
  c.x = damp(c.x, tx, 4.5, dt); c.y = damp(c.y, ty, 4, dt);
}

// ---------------- rendering the dive ----------------
function renderPlay(a) {
  const cx = lerp(G.cam.px, G.cam.x, a), cy = lerp(G.cam.py, G.cam.y, a), sh = G.shake * env.hooks.feel().shake;
  const ox = sh ? (Math.sin(G.t * 91) + Math.sin(G.t * 57)) * sh * 0.5 : 0, oy = sh ? (Math.cos(G.t * 83) + Math.sin(G.t * 61)) * sh * 0.5 : 0;
  const camX = cx - ox, camY = cy - oy;
  setView(); ctx.save(); fxFlip(); drawBackground(LV, camX, camY, G.t);
  ctx.save(); ctx.translate(-camX, -camY);
  for (const k of LV.kelps) if (!k.fg && k.x > camX - 100 && k.x < camX + V.w + 100) drawKelpStalk(k, LV, camX, G.t, false);
  drawCurrents(LV, camX, G.t);
  drawTerrain(LV, camX, camY, G.t);
  if (G.boss) { const x = LV.arena.x0, top = LV.ceilAt(x), bot = LV.floorAt(x), h = (bot - top) * G.gateT; ctx.fillStyle = grad(x - 40, 0, x + 20, 0, [[0, LV.st.pal.rockDark], [1, LV.st.pal.rock]]); ctx.beginPath(); ctx.moveTo(x - 50, bot); for (let i = 0; i <= 10; i++) ctx.lineTo(x - 10 + Math.sin(i * 1.7) * 14, bot - h * i / 10); ctx.lineTo(x - 50, bot - h); ctx.fill(); }
  if (fxOn('z-onecolour')) fxGrey(camX, camY); fxBehind();
  // relics
  for (const r of LV.relics) {
    if (r.taken) continue;
    const hidden = r.kind === 'hidden' && !(G.revealT > 0) && hyp(PL.x - r.x, PL.y - r.y) > 70;
    if (hidden) { ctx.globalAlpha = 0.12 + 0.08 * Math.sin(G.t * 3 + r.t); drawPearl(r.x, r.y, 4); ctx.globalAlpha = 1; continue; }
    ctx.globalAlpha = r.found ? 0.4 : 1; drawRelic(r.x, r.y + Math.sin(G.t * 2 + r.t) * 4, 14, G.t + r.t); ctx.globalAlpha = 1;
  }
  for (const g of LV.gates) drawGate(g, LV, G.t);
  for (const h of LV.hearts) if (!h.taken) drawHeartPickup(h, G.t);
  for (const q of G.pearls) { if (q.taken) continue; const x = lerp(q.px, q.x, a), y = lerp(q.py, q.y, a) + Math.sin(G.t * 2 + q.t) * 2; drawPearl(x, y, q.v >= 5 ? 9 : 5.5, q.v >= 5); }
  for (const v of LV.vents) if (v.h > 0) { const H = 430 * v.h; ctx.fillStyle = grad(0, v.y - H, 0, v.y, [[0, 'rgba(255,120,60,0)'], [0.3, 'rgba(255,160,80,0.7)'], [1, 'rgba(255,240,200,0.95)']]); ctx.beginPath(); ctx.moveTo(v.x - 18, v.y - 20); for (let i = 0; i <= 8; i++) ctx.lineTo(v.x - 18 - i * 2 + Math.sin(G.t * 20 + i) * 6, v.y - 20 - H * i / 8); for (let i = 8; i >= 0; i--) ctx.lineTo(v.x + 18 + i * 2 + Math.sin(G.t * 17 + i) * 6, v.y - 20 - H * i / 8); ctx.fill(); }
  for (const e of G.enemies) if (!e.dead && e.x > camX - 200 && e.x < camX + V.w + 200) drawEnemy(e, a);
  if (G.boss && !G.boss.dead) G.boss.draw(a);
  for (const q of G.projs) drawProj(q);
  drawPlayer(a);
  for (const C of LV.chases) if (C.state === 'on' || (C.state === 'done' && C.exitT > 0)) drawChaser(C, LV, G.t, camY);
  for (const k of LV.kelps) if (k.fg && k.x > camX - 100 && k.x < camX + V.w + 100) drawKelpStalk(k, LV, camX, G.t, true);
  keptDraw(); fxFront(a); drawParts();
  ctx.restore();
  // darkness and the things that glow through it
  let dark = LV.st.dark; if (G.boss && LV.st.id === 'midnight') dark = 0.97; if (fxOn('d-glass')) dark *= 0.3;
  if (dark > 0.02) {
    const L = [{ x: PL.x, y: PL.y, r: PL.S.light + (G.fx && G.fx.light > 0 ? 260 * Math.min(1, G.fx.light) : 0) }];
    if (SAVE.form >= 3 || SAVE.ab.glow) { const [lx, ly] = lureWorld(PL); L.push({ x: lx, y: ly, r: 110 }); }
    for (const e of G.enemies) { const d = EDEF[e.type]; if (!e.dead && d.light) L.push({ x: e.type === 'angler' ? e.x + e.fv * e.r * 1.6 : e.x, y: e.type === 'angler' ? e.y - e.r * 0.9 : e.y, r: d.light, a: 0.8 }); }
    for (const r of LV.relics) if (!r.taken && r.kind !== 'hidden') L.push({ x: r.x, y: r.y, r: 70, a: 0.7 });
    for (const v of LV.vents) L.push({ x: v.x, y: v.y - 30, r: 120 + 260 * v.h, a: 0.8 });
    for (const q of G.pearls) if (!q.taken && q.v >= 5) L.push({ x: q.x, y: q.y, r: 50, a: 0.6 });
    if (G.boss && !G.boss.dead) for (const l of G.boss.lights) L.push(l);
    for (const C of LV.chases) if (C.state === 'on') L.push({ x: C.cx, y: PL.y, r: 260, a: 0.6 });
    for (const h of LV.hearts) if (!h.taken) L.push({ x: h.x, y: h.y, r: 70, a: 0.7 });
    for (const r of G.rings) if (r.sonar) L.push({ x: r.x, y: r.y, r: r.r, a: 0.25 * r.t });
    if (G.night) nightLights(L);
    drawDarkness(LV, L, camX, camY, dark);
  }
  ctx.save(); ctx.translate(-camX, -camY); ctx.globalCompositeOperation = 'lighter';
  if (dark > 0.3) {
    for (const e of G.enemies) { if (e.dead || e.x < camX - 100 || e.x > camX + V.w + 100) continue; const x = lerp(e.px, e.x, a), y = lerp(e.py, e.y, a);
      if (e.type === 'angler') glow(x + e.fv * e.r * 1.6, y - e.r * 0.9, 34, '#d8ff9a', 0.9);
      else if (e.type === 'lantern') glow(x, y, 26, '#7fe3ff', 0.8);
      else if (e.type === 'jelly') glow(x, y - e.r * 0.3, e.r * 2.2, '#9fd0ff', 0.5);
      else if (e.type === 'gulper') glow(x - e.fv * e.r * 4.5, y, 14, '#ff5f7e', 0.9);
      else if (e.type === 'shade' || e.type === 'barracuda' || e.type === 'squidling') glow(x + e.fv * e.r * 0.6, y - e.r * 0.2, 12, '#ff6a8a', 0.6 * (e.vis ?? 1)); }
    if (SAVE.form >= 3 || SAVE.ab.glow) { const [lx, ly] = lureWorld(PL); glow(lx, ly, 40, '#fff3b0', 0.9); }
  }
  if (G.boss && !G.boss.dead && G.boss.drawGlow) G.boss.drawGlow();
  if (G.revealT > 0) { ctx.globalCompositeOperation = 'source-over'; const k = Math.min(1, G.revealT); ctx.strokeStyle = `rgba(143,255,224,${0.7 * k})`; ctx.lineWidth = 2;
    for (const e of G.enemies) if (!e.dead && Math.abs(e.x - PL.x) < 900) { ctx.beginPath(); ctx.arc(e.type === 'eel' ? e.hx : e.x, e.type === 'eel' ? e.hy : e.y, e.r * 1.4, 0, TAU); ctx.stroke(); }
    for (const r of LV.relics) if (!r.taken && Math.abs(r.x - PL.x) < 900) { glow(r.x, r.y, 50, '#ffcf6a', 0.6 * k); drawRelic(r.x, r.y, 14, G.t); } }
  ctx.globalCompositeOperation = 'source-over'; ctx.restore(); ctx.restore();
  if (G.ink > 0) { ctx.fillStyle = `rgba(8,4,16,${Math.min(0.85, G.ink * 0.6)})`; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc((i * 263) % V.w, (i * 151 + 80) % V.h, 160 + (i % 3) * 60, 0, TAU); ctx.fill(); } }
  if (G.flash > 0) { ctx.globalAlpha = Math.min(1, G.flash) * 0.6 * env.hooks.feel().flash; ctx.fillStyle = G.flashCol; ctx.fillRect(0, 0, V.w, V.h); ctx.globalAlpha = 1; }
  // low-health vignette
  if (PL.hp <= 2 && !PL.dead) { const g = ctx.createRadialGradient(V.w / 2, V.h / 2, V.h * 0.35, V.w / 2, V.h / 2, V.h * 0.9); g.addColorStop(0, 'rgba(120,0,20,0)'); g.addColorStop(1, `rgba(140,0,30,${0.3 + 0.15 * Math.sin(G.t * 6)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h); }
  if (G.bossIntro && G.boss) drawBossIntro(G.boss, G.bossIntro.t / G.bossIntro.dur);
}

// ---------------- main loop ----------------
// ODYSSEY: the shell owns requestAnimationFrame and calls frame(dt) while the Deep is the active realm.
function frame(dt) {
  G.t += dt;
  if (hit('mute')) setMuted(!SAVE.muted);
  cv.style.cursor = G.state === 'play' && !G.paused ? 'crosshair' : 'default';
  setView();
  let stepped = true;
  switch (G.state) {
    case 'title': drawTitle(G.t); break;
    case 'map': drawMap(G.t); break;
    case 'shop': drawShop(G.t, dt); break;
    case 'evolve': drawEvolve(G.t, dt); break;
    case 'ending': drawEnding(G.t, dt); break;
    case 'play': case 'results': case 'dead': {
      if (G.state === 'play') {
        if (hit('pause')) togglePause();
        stepped = false;
        if (!G.paused) {
          if (G.hitstop > 0) G.hitstop -= dt;
          else { G.acc += dt * G.slow; let n = 0; while (G.acc >= STEP && n < 24) { stepPlay(STEP); G.acc -= STEP; n++; stepped = true; } if (n >= 24) G.acc = 0; }
        } else stepped = true;
      } else if (G.state === 'dead') { G.acc += dt * 0.5; while (G.acc >= STEP) { updateEnemies(STEP); updateParts(STEP); updateProjs(STEP); G.acc -= STEP; } }
      renderPlay(G.state === 'play' ? G.acc / STEP : 1);
      if (G.state === 'play') { drawHUD(dt); if (G.paused) drawPause(); }
      if (G.state === 'results') drawResults(G.t, dt);
      if (G.state === 'dead') drawDead(G.t, dt);
      break;
    }
  }
  if (G.state !== G.lastState) { if (!['results', 'dead'].includes(G.state)) G.fade = Math.max(G.fade || 0, 0.85); G.lastState = G.state; }
  if (G.fade > 0) { setView(); ctx.fillStyle = `rgba(2,8,16,${Math.min(1, G.fade)})`; ctx.fillRect(0, 0, V.w, V.h); G.fade -= dt * 2.4; }
  drawUIParts(dt);
  drawToasts(dt);
  if (stepped || G.state !== 'play') endInputFrame();
}
resize(); addEventListener('resize', resize);
if (document.fonts && document.fonts.load) { document.fonts.load('800 40px Fraunces').catch(() => {}); document.fonts.load('500 16px Rubik').catch(() => {}); }
// ODYSSEY: everything the shell and the other realms reuse from the original engine.
const __api = {
  G, get PL() { return PL; }, get LV() { return LV; }, get SAVE() { return SAVE; }, set SAVE(s) { SAVE = s; },
  frame, startStage, freshSave, persist, resize, setView, checkFeats,
  V, ctx, cv, Input, ACT, hit, held, clickIn, hover, endInputFrame,
  audio: { audioInit, duck, tone, noise, musicSet, musicTick, setMuted, SFX, MOODS, midi, SCALES, get AC() { return AC; }, get musBus() { return musBus; }, get sfxBus() { return sfxBus; } },
  ui: { txt, wrap, panel, button, rr, pearlCount, showToast, drawToasts, toastBox, drawUIParts, menuBackdrop, heroPreview, drawIcon, drawPearl, drawRelic, drawHeart, glow, grad, radial, eyeAt, drawHero, drawFish, ART, fmt, fmtTime },
  night: { NIGHTS, TWISTS, dailyDive, startNight, nightOpen },
  data: { STAGES, UPGRADES, ABILITIES, FEATS, HERO_FORMS, FORMS, EDEF, BOSS_MAKERS, totalRelics, starsFor },
  util: { clamp, lerp, damp, mulberry, easeOut, easeInOut, easeBack, mix, rgba, hex2rgb, TAU, FONT_T, FONT_U, RM },
  setSave(s) { Object.assign(SAVE, s); persist(); },
  // used by the automated playthroughs in tests/e2e (never called in normal play)
  test: {
    killEnemy(e) { if (!e.dead) killEnemy(e); },
    killBoss() { const b = G.boss; if (b && !b.dying) bossHurt(b, b.hp + 1, b.x, b.y); },
    walkerGround(e) { return walkerGround(e, e.x); },
    afterResults, afterEvolve,
  },
};
return __api;

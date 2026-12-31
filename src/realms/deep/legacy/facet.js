'use strict';
// =====================================================================
// facet.js — what the Refraction changes down here (docs/worlds/refraction.md §11). Nothing in here runs until the crystal has
// been turned: every hook asks G.fx first, and G.fx is null in an ordinary dive. The drawing of the original sea is never touched.
// =====================================================================
const FX_WALK_ALLY = ['crab', 'isopod'], FX_NOT_ALLY = ['eel', 'urchin', 'minnow', 'lantern'], CARRY = 3;
const fxOn = id => !!G.fx && G.fx.on.includes(id);
/** called by startStage before the swimmer is made */
function fxStart() {
  const on = env.hooks.rules(); G.fx = null; const odd = !G.run.bossOnly && !G.night && !!env.hooks.odd && env.hooks.odd(); if (!on.length && !env.hooks.verb() && !odd) return;
  G.fx = { on, clouds: [], full: 0, carry: [], t: 0, ally: null, track: [], verbCd: 0, friend: null, rung: false, dir: 1, said: {} };
  if (odd) { LV.enemies = []; G.enemies = LV.enemies; for (const A of LV.ambushes) A.state = 'done'; for (const C of LV.chases) C.state = 'done'; const x = Math.round(LV.arena.x0 * 0.55); G.fx.chair = { x, y: LV.floorAt(x) }; }
  if (on.includes('d-hunger')) G.fx.full = 2;
  if (on.includes('d-glass')) { const p = LV.st.pal; LV.st = Object.assign({}, LV.st, { pal: Object.assign({}, p, { rock: rgba(p.rock, 0.3), rockDark: rgba(p.rockDark, 0.42) }) }); }
  if (on.includes('d-allies')) { const f = LV.enemies.filter(e => !FX_NOT_ALLY.includes(e.type) && !EDEF[e.type].armored).sort((a, b) => a.x - b.x)[0]; if (f) { G.fx.ally = f.type; for (const e of LV.enemies) fxJoin(e); } }
}
function fxJoin(e) { if (G.fx && G.fx.ally === e.type) { e.mate = true; e.dmg = 0; e.bitT = 0; } }
/** left is right: the whole picture turns over, and the keys and the pointer with it (updatePlayer) */
function fxFlip() { if (fxOn('d-mirror')) { ctx.translate(V.w, 0); ctx.scale(-1, 1); } }
/** the scenery loses its colour; whatever is drawn after this keeps it */
function fxGrey(x, y) { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(x - 2, y - 2, V.w + 4, V.h + 4); ctx.globalCompositeOperation = 'source-over'; }
const fxSay = (k, s, col) => { const F = G.fx; if (F.said[k]) return; F.said[k] = true; showToast(s, col); };
/** which way is down, and how near the bell is */
const fxTide = () => env.hooks.tideAt(G.fx.t);
/** extra water, on top of the stage's own currents */
function fxWater(x, y) {
  let fx = 0, fy = 0; if (!G.fx) return [0, 0];
  if (fxOn('d-current')) { const k = G.boss ? Math.sin(G.fx.t * 0.35) : 1; fx += 118 * k; fy += Math.sin(x * 0.0021 + G.fx.t * 0.2) * 42; }
  if (fxOn('d-tides')) fy += fxTide().dir * 78;
  return [fx, fy];
}
const fxSpeed = () => (G.fx ? 1 - 0.05 * G.fx.full : 1);
const fxHidden = () => !!G.fx && G.fx.clouds.some(c => c.t > 0 && hyp(PL.x - c.x, PL.y - c.y) < c.r * 0.85);
/** what a creature thinks the swimmer is: lost in a cloud, or seen from further off through clear rock */
function fxSeen(e) {
  if (!G.fx) return PL;
  if (fxHidden()) { const a = e.seed * 1.4 + G.fx.t * 0.2; return Object.assign(Object.create(PL), { x: e.x + Math.cos(a) * 2000, y: e.y + Math.sin(a) * 400, lost: true }); }
  if (fxOn('d-glass') && hyp(PL.x - e.x, PL.y - e.y) < 700) return Object.assign(Object.create(PL), { x: lerp(PL.x, e.x, 0.3), y: lerp(PL.y, e.y, 0.3) });
  return PL;
}
/** a creature on your side: goes for the nearest one that isn't, and otherwise keeps you company */
function fxMate(e, dt) {
  const walk = FX_WALK_ALLY.includes(e.type); let best = null, bd = 420; e.t += dt; e.flash = Math.max(0, e.flash - dt * 5); e.bitT -= dt; e.stun = 0; e.inflate = damp(e.inflate || 0, 0, 4, dt); e.vis = 1; e.hitR = 0;
  for (const o of G.enemies) { if (o.dead || o.mate || o.fed || EDEF[o.type].edible || o.type === 'urchin' || (o.type === 'eel' && !o.hitR)) continue; const d = hyp((o.hx ?? o.x) - e.x, (o.hy ?? o.y) - e.y); if (d < bd) { bd = d; best = o; } }
  const side = e.seed > 4.5 ? 1 : -1, tx = best ? best.hx ?? best.x : PL.x - side * (70 + e.seed * 12), ty = best ? best.hy ?? best.y : PL.y + Math.sin(e.t + e.seed) * 40 - 30, dx = tx - e.x, dy = ty - e.y, d = hyp(dx, dy) || 1;
  const v = Math.min(1, d / 90) * (best ? 250 : Math.min(230, d * 1.4)); e.vx = damp(e.vx, dx / d * v, 4, dt); if (!walk) e.vy = damp(e.vy, dy / d * v, 4, dt); if (Math.abs(e.vx) > 15) e.face = Math.sign(e.vx);
  if (best && e.bitT <= 0 && bd < e.r + best.r + 14) { e.bitT = 0.8; best.hp -= 0.8 + PL.S.bite * 0.35; best.flash = 1; burst(best.x, best.y, 5, '#bff8ee', 120, 0.3, 3); if (!best.anchored) { best.vx += dx / d * 120; best.vy += dy / d * 80; } if (best.hp <= 0) fxBeaten(best); }
}
/** at the end of its health: killed, or, where nothing can be, sat down */
function fxBeaten(e) {
  if (fxOn('z-gentle')) { if (e.fed) return; e.fed = true; e.dmg = 0; e.hp = 1; burst(e.x, e.y, 10, '#ffe2a8', 90, 0.6, 3); floater(e.x, e.y - e.r - 10, 'sits down', '#ffe2a8', 13); if (!fxOn('d-gifts')) dropPearls(e.hx ?? e.x, e.hy ?? e.y, EDEF[e.type].pearls, EDEF[e.type].pearls >= 8); return; }
  killEnemy(e);
}
/** a bite landing: true if it has been dealt with here */
function fxBite(e) {
  const F = G.fx; if (!F) return false; if (e.mate || e.fed) { if (!e.nudge || F.t - e.nudge > 1.5) { e.nudge = F.t; floater(e.x, e.y - e.r - 8, e.mate ? 'hello' : 'full', '#bff8ee', 12); } return true; }
  if (fxOn('d-gifts')) {
    if (EDEF[e.type].edible) { if (PL.hp >= PL.maxHp - 1 && F.carry.length < CARRY) { e.dead = true; F.carry.push({ x: e.x, y: e.y, type: e.type, t: 0 }); SFX.pearl(F.carry.length); fxSay('carry', 'You’re carrying it. Somebody down here is hungry', '#ffe2a8'); return true; } return false; }
    if (F.carry.length && e.type !== 'urchin') { F.carry.pop(); e.fed = true; e.dmg = 0; SFX.gulp(); floater(e.x, e.y - e.r - 10, 'thank you', '#ffe2a8', 14); const n = env.hooks.giftFor(EDEF[e.type].pearls); dropPearls(e.hx ?? e.x, e.hy ?? e.y, n, n >= 8); return true; }
  }
  return false;
}
const fxPays = () => !fxOn('d-gifts');
function fxHit(e) { if (!fxOn('d-inkblood')) return; const x = e.hx ?? e.x, y = e.hy ?? e.y; G.fx.clouds.push({ x, y, r: 92, t: 5.5, s: e.seed }); if (G.fx.clouds.length > 9) G.fx.clouds.shift(); fxSay('ink', 'They can’t see you in that', '#c8b8ff'); }
function fxAte() { if (fxOn('d-hunger')) { G.fx.full = Math.min(8, G.fx.full + 1); G.fx.rest = 0; if (G.fx.full === 3) fxSay('full', 'You’re very full. Give it a minute', '#ffe2a8'); } }
/** somebody content: goes home slowly and bothers nobody */
function fxFed(e, dt) { e.t += dt; e.flash = 0; e.hitR = e.r; e.inflate = damp(e.inflate || 0, 0, 4, dt); e.vis = 1; e.ext = damp(e.ext || 0, 0, 5, dt); const tx = e.home.x + Math.sin(e.t * 0.5 + e.seed) * 40 - e.x, ty = e.home.y + Math.cos(e.t * 0.6) * 20 - e.y; e.vx = damp(e.vx, clamp(tx, -40, 40), 2, dt); if (!e.walker) e.vy = damp(e.vy, clamp(ty, -40, 40), 2, dt); if (Math.abs(e.vx) > 12) e.face = Math.sign(e.vx); }
const fxDone = e => e.dead || !!(G.fx && (e.mate || e.fed));

// ---- the two verbs: Recall puts you back where you were, as you were; Whistle fetches whoever likes you best
const FX_VERB = { recall: 'Recall', whistle: 'Whistle', swap: 'Swap', taunt: 'Taunt', carry: 'Carry flame', hush: 'Hush', sit: 'Sit' };
function fxVerb() {
  const F = G.fx, v = env.hooks.verb(), p = PL; if (!v || F.verbCd > 0 || p.dead || p.grabbed || G.bossIntro) return; 
  if (v === 'recall') { const q = F.track[0]; if (!q || F.track.length < 8) return; F.verbCd = 30; for (let i = 0; i < 26; i++) part(p.x + rand(-16, 16), p.y + rand(-16, 16), (q.x - p.x) * rand(0.6, 1.6), (q.y - p.y) * rand(0.6, 1.6), 0.6, rand(2, 4), 'dot', '#ffd890'); p.x = p.px = q.x; p.y = p.py = q.y; p.vx = p.vy = 0; p.hp = Math.max(p.hp, q.hp); p.inv = Math.max(p.inv, 1.2); F.track = []; G.rings.push({ x: q.x, y: q.y, r: 90, max: 8, t: 0.6, col: '#ffd890', w: 4 }); SFX.sonar(); floater(p.x, p.y - 40, 'as it was', '#ffd890', 16); }
  if (v === 'whistle') { F.verbCd = 40; const who = env.hooks.bestFriend(); tone(880, 0.18, 'sine', 0.1, 1.3); tone(1320, 0.3, 'sine', 0.1, 0.8, 0.2); F.friend = { x: G.cam.x - 60, y: p.y - 40, t: 9, bit: 0, who, vx: 1 }; floater(p.x, p.y - 44, who + '!', '#ffd890', 16); }
  const near = (r, all) => G.enemies.filter(e => !fxDone(e) && !(e.spawnT > 0) && (all || (!EDEF[e.type].edible && !e.anchored && !EDEF[e.type].armored)) && hyp(e.x - p.x, e.y - p.y) < r);
  if (v === 'swap') { // change places with what you see: it's as surprised as you are
    const e = near(460).filter(q => Math.abs(q.x - G.cam.x - V.w / 2) < V.w / 2).sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0]; if (!e || F.lock && !G.boss && !LV.ambushes.some(A => A.state === 'active')) { floater(p.x, p.y - 40, 'nobody to be', '#d8cbb4', 14); F.verbCd = 1; return; }
    const x = p.x, y = p.y; p.x = p.px = e.x; p.y = p.py = e.y; e.x = e.px = x; e.y = e.py = y; e.vx = e.vy = 0; e.hold = 2.6; p.inv = Math.max(p.inv, 1.1); F.verbCd = 9; F.track = []; for (const q of [p, e]) { G.rings.push({ x: q.x, y: q.y, r: 70, max: 8, t: 0.5, col: '#ffd890', w: 4 }); burst(q.x, q.y, 10, '#ffd890', 170, 0.5, 3); } tone(220, 0.35, 'sine', 0.1, 2); tone(660, 0.35, 'sine', 0.07, 0.5); }
  if (v === 'taunt') { F.verbCd = 16; tone(392, 0.12, 'square', 0.05, 1); tone(311, 0.3, 'square', 0.05, 1, 0.14); const L = near(640, true); for (const e of L) { e.hold = 2.4; e.fv = Math.sign(p.x - e.x) || 1; floater(e.x, e.y - e.r - 10, '!', '#ffb0a0', 18); } floater(p.x, p.y - 44, L.length ? 'Oi!' : 'Oi…', '#ffd890', 18); }
  if (v === 'hush') { F.verbCd = 24; for (const e of near(330, true)) e.hold = 4.5; G.projs.forEach(q => { if (hyp(q.x - p.x, q.y - p.y) < 330) q.life = 0; }); G.rings.push({ x: p.x, y: p.y, r: 330, max: 20, t: 1.1, col: '#c8d8ff', w: 5 }); noise(0.9, 0.1, 220, 0.7, 'lowpass'); floater(p.x, p.y - 44, 'shh', '#c8d8ff', 16); }
  if (v === 'carry') { F.verbCd = 34; F.light = 12; noise(0.4, 0.08, 1800, 0.7, 'highpass'); tone(392, 0.8, 'triangle', 0.07, 1); floater(p.x, p.y - 44, 'a light', '#ffd890', 16); }
  if (v === 'sit') { F.sit = 0.01; F.sitX = p.x; F.sitY = p.y; F.verbCd = 1; }
}
/** quite still: it's looking at you, or it's been told to hush, or it's just been somewhere else */
function fxHeld(e, dt) { e.hold -= dt; e.t += dt * 0.4; e.vx = damp(e.vx, 0, 7, dt); if (!e.walker) e.vy = damp(e.vy, 0, 7, dt); e.bitT = Math.max(e.bitT || 0, 0.2); }
/** things that live in the dark don't care for a flame */
function fxShy(e, dt) { if (fxDone(e) || e.anchored || EDEF[e.type].edible) return; const dx = e.x - PL.x, dy = e.y - PL.y, d = hyp(dx, dy); if (d < 190 && d > 1) { const k = (1 - d / 190) * 230 * dt; e.x += dx / d * k; if (!e.walker) e.y += dy / d * k; } }
/** sit still, anywhere, and it does you good */
function fxSit(dt) { const F = G.fx; if (!(F.sit > 0)) return; if (hyp(PL.x - F.sitX, PL.y - F.sitY) > 46 || PL.dead) { F.sit = 0; return; } PL.vx = damp(PL.vx, 0, 5, dt); PL.vy = damp(PL.vy, 0, 5, dt); F.sit += dt; if (F.sit > 3) { F.sit = 0; F.verbCd = 26; if (PL.hp < PL.maxHp) healPlayer(2); floater(PL.x, PL.y - 44, 'that’s better', '#ffd890', 15); tone(587, 1.4, 'sine', 0.06, 1); } }
function fxTick(dt) {
  const F = G.fx; if (!F) return; F.t += dt; F.verbCd = Math.max(0, F.verbCd - dt); for (const c of F.clouds) { c.t -= dt; c.r += dt * 6; } F.clouds = F.clouds.filter(c => c.t > 0);
  const lock = !!G.boss || LV.ambushes.some(A => A.state === 'active') || LV.chases.some(C => C.state === 'on'); if (lock !== F.lock) { F.lock = lock; F.track = []; } // never back through a shut gate
  if (hit('verb')) fxVerb(); F.light = Math.max(0, (F.light || 0) - dt); fxSit(dt); F.tk = (F.tk || 0) - dt; if (F.tk <= 0 && !PL.dead) { F.tk = 0.25; F.track.push({ x: PL.x, y: PL.y, hp: PL.hp }); if (F.track.length > 32) F.track.shift(); }
  if (F.full > 0) { F.rest = (F.rest || 0) + dt; if (F.rest > 5) { F.rest = 0; F.full--; } }
  let hx = PL.x - (Math.sign(PL.fv) || 1) * (PL.S.size + 14), hy = PL.y; for (const c of F.carry) { c.t += dt; c.x = damp(c.x, hx, 9, dt); c.y = damp(c.y, hy + Math.sin(c.t * 3) * 5, 9, dt); hx = c.x - (Math.sign(PL.fv) || 1) * 20; hy = c.y; }
  if (fxOn('d-tides')) { const T = fxTide(); if (T.warn > 0 && !F.rung) { F.rung = true; [0, 0.9, 1.8].forEach(d => tone(330, 1.4, 'sine', 0.1, 1, d)); } if (T.dir !== F.dir) { F.dir = T.dir; F.rung = false; banner('THE SEA TURNS OVER', T.dir > 0 ? 'down is down' : 'down is up', '#bfe8ff', 2.2); addShake(6); SFX.rumble(); } if (Math.random() < 0.3) part(PL.x + rand(-500, 500), PL.y + rand(-260, 260), 0, T.dir * 120, 1.4, rand(1.5, 3), 'dot', 'rgba(200,235,255,0.5)'); }
  if (fxOn('d-current') && Math.random() < 0.5) { const [a, b] = fxWater(PL.x, PL.y); part(PL.x + rand(-700, 700), PL.y + rand(-300, 300), a * 2.2, b * 2, 1.2, rand(1.5, 3), 'dot', 'rgba(220,245,255,0.5)'); }
  const f = F.friend; if (f) { f.t -= dt; if (!f.gave && f.t < 7) { f.gave = true; healPlayer(2); } f.bit -= dt; let best = null, bd = 520; if (f.t > 1.4) for (const e of G.enemies) { if (fxDone(e) || EDEF[e.type].edible || e.type === 'urchin' || Math.abs(e.x - PL.x) > 640) continue; const d = hyp((e.hx ?? e.x) - f.x, (e.hy ?? e.y) - f.y); if (d < bd) { bd = d; best = e; } }
    const tx = f.t < 1.4 ? G.cam.x + V.w + 300 : best ? best.hx ?? best.x : PL.x - 60, ty = best ? best.hy ?? best.y : PL.y - 50; f.vx = (tx - f.x); f.x = damp(f.x, tx, best ? 5 : 3, dt); f.y = damp(f.y, ty, best ? 5 : 3, dt); if (best && bd < best.r + 34 && f.bit <= 0) { f.bit = 0.35; best.hp -= PL.S.bite * 1.4; best.flash = 1; SFX.chomp(); burst(best.x, best.y, 8, '#ffd890', 160, 0.4, 3); if (best.hp <= 0) fxBeaten(best); }
    if (Math.random() < 0.5) part(f.x - 10, f.y, -60, rand(-20, 20), 0.5, 2.5, 'dot', '#ffd890'); if (f.t <= 0) F.friend = null; }
}
/** before the creatures: ink to hide in, rock you can see through */
/** nobody down here today; somebody's left a chair */
function fxChair(c) {
  ctx.save(); ctx.translate(c.x, c.y + 3); glow(0, -60, 210, '#ffe6b0', 0.22); const leg = (x, y, w, h, a, col) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 2.5); ctx.fill(); ctx.restore(); };
  leg(-17, -2, 6, 46, 0.03, '#4a2f1c'); leg(20, -2, 6, 46, -0.03, '#4a2f1c'); leg(-25, 2, 7, 50, 0.04, '#6e4628'); leg(27, 2, 7, 50, -0.04, '#6e4628'); leg(-27, -44, 7, 66, -0.09, '#7a5030'); leg(1, -20, 50, 4, 0, '#5a3a22');
  ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.moveTo(-31, -46); ctx.lineTo(31, -46); ctx.lineTo(24, -57); ctx.lineTo(-24, -57); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#6e4628'; ctx.fillRect(-31, -46, 62, 6); ctx.fillStyle = '#b06a4a'; ctx.beginPath(); ctx.ellipse(1, -53, 21, 5, 0, 0, TAU); ctx.fill();
  leg(-12, -56, 5, 56, -0.08, '#6e4628'); leg(3, -57, 5, 54, -0.08, '#6e4628'); ctx.save(); ctx.translate(-14, -103); ctx.rotate(-0.09); ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.roundRect(-20, -9, 46, 13, 5); ctx.fill(); ctx.restore(); ctx.restore();
}
function fxBehind() { if (!G.fx) return; if (G.fx.chair) { fxChair(G.fx.chair); if (Math.abs(PL.x - G.fx.chair.x) < 260) env.hooks.odd(true); } for (const c of G.fx.clouds) { const k = Math.min(1, c.t) * Math.min(1, (5.5 - c.t) * 5); ctx.globalAlpha = 0.5 * k; for (let i = 0; i < 5; i++) { const a = i * 1.26 + c.s, r = c.r * (0.62 + 0.1 * Math.sin(G.fx.t + i)); ctx.fillStyle = i % 2 ? '#1c1230' : '#2a1a48'; ctx.beginPath(); ctx.arc(c.x + Math.cos(a) * c.r * 0.38, c.y + Math.sin(a) * c.r * 0.34, r, 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1; }
function fxFront(a) {
  const F = G.fx; if (!F) return; for (const c of F.carry) { ctx.save(); ctx.translate(c.x, c.y); ctx.scale(Math.sign(PL.fv) || 1, 1); ART[c.type]({ type: c.type, r: EDEF[c.type].r, t: c.t, seed: 1, flash: 0, vx: 0, vy: 0, vis: 1 }); ctx.restore(); }
  for (const c of F.clouds) { ctx.globalAlpha = 0.28 * Math.min(1, c.t); ctx.fillStyle = '#241640'; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.8, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  for (const e of G.enemies) if (!e.dead && (e.mate || e.fed) && Math.abs(e.x - PL.x) < 1100) { const y = e.y - e.r - 15 + Math.sin(G.t * 3 + e.seed) * 2; drawHeart(e.x, y, 5.5, 1); }
  const f = F.friend; if (f) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.vx < 0 ? -1 : 1, 1); drawHero(20, { form: 1, phase: G.t * 14, speed01: 1, bite: f.bit > 0.2 ? 1 : 0, up: SAVE.up, ab: {}, flash: 0 }); ctx.restore(); glow(f.x, f.y, 60, '#ffd890', 0.5); }
  if (F.light > 0) { const k = Math.min(1, F.light) * (0.9 + 0.1 * Math.sin(G.t * 11)), x = PL.x + (Math.sign(PL.fv) || 1) * (PL.S.size * 0.9 + 12), y = PL.y - PL.S.size * 0.55; glow(x, y, 150 * k, '#ffb060', 0.5); glow(x, y, 26 * k, '#fff0c0', 0.95); }
  if (F.sit > 0) { const R = PL.S.size + 26; ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#ffd890'; ctx.beginPath(); ctx.arc(PL.x, PL.y, R, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, F.sit / 3)); ctx.stroke(); }
  for (const e of G.enemies) if (!e.dead && e.hold > 0) { ctx.globalAlpha = Math.min(1, e.hold); ctx.fillStyle = '#ffe9b8'; for (let i = 0; i < 3; i++) { const a = G.t * 2.4 + i * 2.09; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * (e.r + 4), e.y - e.r - 6 + Math.sin(a) * 5, 2.4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
}
/** along the bottom: what the sea's doing, what you're carrying, and the new thing you can do */
function fxHud() {
  const F = G.fx, v = env.hooks.verb(); if (!F) return;
  // clear rock: eyes at the edge of the picture, for whoever is out there and can see you just as well
  if (fxOn('d-glass')) for (const e of G.enemies) { if (fxDone(e) || EDEF[e.type].edible) continue; const sx = e.x - G.cam.x, off = sx < 0 ? -sx : sx - V.w; if (off < 0 || off > 800) continue; const left = (sx < 0) !== fxOn('d-mirror'), ex = left ? 26 : V.w - 26, ey = clamp(e.y - G.cam.y, 120, V.h - 70), k = 1 - off / 800, sq = Math.sin(G.t * 1.7 + e.seed * 3) > 0.96 ? 0.15 : 1; ctx.globalAlpha = 0.35 + 0.6 * k; for (const d of [-6, 6]) { ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.ellipse(ex + d, ey, 4 + k * 1.6, (4 + k * 1.6) * sq, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a1420'; ctx.beginPath(); ctx.ellipse(ex + d + (left ? 1.6 : -1.6), ey, 2, 2 * sq, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  let x = V.w - 20; const y = V.h - 30, chip = (s, col, k = 1) => { const w = s.length * 7.4 + 26; x -= w; ctx.globalAlpha = k; rr(x, y - 14, w, 28, 14); ctx.fillStyle = 'rgba(6,16,30,0.62)'; ctx.fill(); txt(s, x + w / 2, y + 1, 13, col, 'center', FONT_U, 600); ctx.globalAlpha = 1; x -= 8; };
  if (v) chip('R  ' + (FX_VERB[v] || v) + (F.verbCd > 0 ? `  ${Math.ceil(F.verbCd)}s` : ''), '#ffd890', F.verbCd > 0 ? 0.55 : 1);
  if (fxOn('d-gifts')) chip(`Carrying ${F.carry.length} of ${CARRY}`, '#ffe2a8'); if (F.full) chip(['', 'A little full', 'Full', 'Very full', 'Very full', 'Too full', 'Too full', 'A ball', 'A ball'][F.full], '#ffe2a8'); if (fxOn('d-tides')) { const T = fxTide(); chip(T.warn > 0 ? 'The bell…' : T.dir > 0 ? 'Pulling down' : 'Pulling up', '#bfe8ff'); } if (fxHidden()) chip('Hidden', '#c8b8ff');
}

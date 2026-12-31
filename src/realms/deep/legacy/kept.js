'use strict';
// =====================================================================
// kept.js — three things down here that remember a day that's over (docs/worlds/refraction.md §7): a crab who was let out of a
// trap, five morays who were eggs, and somebody very large who was once sung to. Nothing here runs without the promise behind it.
// =====================================================================
const KEPT_NAMES = { snapjaw: 'snapjawFriend', squid: 'paleSong' };
const kept = k => !G.night && env.hooks.kept(k);
function keptStart() {
  G.kept = null; if (LV.st.id !== 'reef' || !kept('morayFive')) return;
  G.kept = { t: 0, said: false, five: Array.from({ length: 5 }, (_, i) => ({ i, x: PL.x - 60 - i * 34, y: PL.y + (i % 2 ? 40 : -40), a: 0, cd: 0, hist: [], c: ['#6fae5a', '#d8a83c', '#5a9ec0', '#b87ac0', '#e07a5a'][i] })) };
}
/** called with a boss who has just been made: it may not want to fight you */
function keptBoss(b, kind) {
  const k = KEPT_NAMES[kind]; if (!k || !kept(k) || G.run.bossOnly) return b; const upd = b.update, bite = b.bite, draw = b.draw;
  if (kind === 'snapjaw') {
    // he lowers his claws and gets out of the way. Bite him and he'll oblige you
    b.calm = 0.001; const go = () => { b.dead = true; banner('HE LETS YOU BY', 'he kept half a collar, in with his treasures', '#ffd8a8', 3.4); SFX.victory(); bossDefeated(b); };
    b.update = dt => {
      if (!b.calm) return upd(dt); b.calm += dt; b.t += dt; b.px = b.x; b.py = b.y; b.guard = true; b.flash = Math.max(0, b.flash - dt * 4); b.lights = [{ x: b.x, y: b.y - 60, r: 200 }];
      const T = b.calm; if (T > 0.4 && !b.s1) { b.s1 = 1; showToast('He’s looking at your hands.', '#ffd8a8'); } if (T > 3.2 && !b.s2) { b.s2 = 1; showToast('He puts his claws down. Both of them.', '#ffd8a8'); tone(196, 0.5, 'sine', 0.12, 1.2); }
      const away = T > 5 ? Math.min(1, (T - 5) / 2.6) : 0; if (away) { b.x += 210 * dt; b.y = b.A.bot - 78 + Math.sin(b.t * 14) * 3; if (Math.random() < 0.3) part(b.x - 80, b.A.bot - 8, rand(-60, 20), -rand(20, 60), 0.6, 4, 'dot', '#e8d8b0'); } else b.y = b.A.bot - 78 + Math.sin(b.t * 1.6) * 2;
      for (const c of b.claws) { const low = T > 3; c.x = damp(c.x, b.x + c.side * (low ? 120 : 95), 5, dt); c.y = damp(c.y, low ? b.A.bot - 44 : b.y - 60, 5, dt); }
      if (T > 7.4) go();
    };
    b.bite = (mx, my, rr, dmg) => { if (!b.calm) return bite(mx, my, rr, dmg); if (hyp(mx - b.x, my - b.y + 30) > rr + 100) return false; b.calm = 0; b.st = 1; showToast('Oh. All right, then.', '#ff9a8a'); SFX.roar(); return true; };
  } else {
    // hold still and she hears it. Every tentacle in reach has to stop what it's doing to listen
    b.hum = 0; b.humT = 0; const TUNE = [392, 440, 523, 440, 392, 330, 294, 330];
    b.update = dt => {
      if (b.dying || b.done) { if (b.done) { b.done += dt; b.t += dt * 0.6; b.px = b.x; b.py = b.y; b.x += b.side * 60 * dt; b.y += 95 * dt * Math.min(1, b.done); for (const t of b.tents) { t.base = { x: b.x - b.side * 60, y: b.y + 40 + (t.i - 1.5) * 26 }; t.tip.x = damp(t.tip.x, t.base.x - b.side * 60, 2, dt); t.tip.y = damp(t.tip.y, t.base.y + 190, 2, dt); } if (b.done > 3.4) { b.dead = true; banner('SHE HAD ONLY FORGOTTEN THE TUNE', 'she goes down to where it’s quiet, humming', '#e8d0ff', 3.6); SFX.victory(); bossDefeated(b); } return; } return upd(dt); }
      const still = Math.hypot(PL.vx, PL.vy) < 60 && !PL.grabbed && !PL.dead; if (!b.s1 && b.t > 1.2) { b.s1 = 1; showToast('You know this one’s song. Hold still, and hum.', '#e8d0ff'); }
      b.humT = still ? b.humT + dt : 0; const on = b.humT > 0.7; b.hearing = damp(b.hearing || 0, on ? 1 : 0, 3, dt); if (!on) { b.hum = Math.max(0, b.hum - dt * 0.12); return upd(dt * (1 - 0.3 * Math.min(1, b.hum / 7))); }
      b.hum += dt; b.noteT = (b.noteT || 0) - dt; if (b.noteT <= 0) { b.noteT = 0.62; const n = TUNE[(b.note = (b.note || 0) + 1) % 8]; tone(n, 0.7, 'sine', 0.09, 1); if (b.hum > 4) tone(n / 2, 0.9, 'triangle', 0.08, 1, 0.12); G.rings.push({ x: PL.x, y: PL.y, r: 12, max: 320, t: 1.3, col: 'rgba(232,208,255,0.8)', w: 2 }); }
      for (const t of b.tents) if (t.state !== 'idle' && t.state !== 'hold') { t.state = 'idle'; t.st = 0; } b.st = Math.max(b.st, 0.9); b.exposed = Math.min(b.exposed, 0); b.ink = b.ink.filter(k => (k.t -= dt * 2) > 0); upd(dt * 0.45); b.st = Math.max(b.st, 0.9);
      if (b.hum > 5 && !b.s2) { b.s2 = 1; showToast('She’s joined in.', '#e8d0ff'); } if (b.hum > 9) { b.done = 0.001; PL.inv = 4; G.projs = []; tone(196, 2.4, 'sine', 0.14, 1); tone(294, 2.6, 'sine', 0.1, 1, 0.3); }
    };
    b.bite = (mx, my, rr, dmg) => { if (b.done) return false; const r = bite(mx, my, rr, dmg); if (r) b.hum = Math.max(0, b.hum - 2.5); return r; };
    b.draw = a => { draw(a); if (b.hum > 0.05 && !b.done) { const k = clamp(b.hum / 9, 0, 1), x = PL.x, y = PL.y, R = 52; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(232,208,255,0.2)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#e8d0ff'; ctx.beginPath(); ctx.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); ctx.fillStyle = '#e8d0ff'; ctx.beginPath(); ctx.ellipse(x - 3, y - R - 14, 6, 4.5, -0.4, 0, TAU); ctx.fill(); ctx.fillRect(x + 1.5, y - R - 31, 2.4, 17); } };
  }
  return b;
}
/** the five of them, not quite grown: they keep behind you until something wants you, and then they don't */
function keptTick(dt) {
  const K = G.kept; if (!K || PL.dead) return; K.t += dt; if (K.t > 3 && !K.said) { K.said = true; showToast('Five young morays have fallen in behind you. They’ve heard about your hands.', '#bff0c8'); }
  for (const m of K.five) {
    m.cd -= dt; let q = null, bd = 210; if (!G.boss && m.cd <= 0) for (const e of G.enemies) { if (e.dead || e.dying || e.mate || EDEF[e.type].edible || e.type === 'urchin' || e.type === 'eel' || e.type === 'jelly') continue; const d = hyp(e.x - PL.x, e.y - PL.y); if (d < bd + m.i * 24) { bd = d; q = e; } }
    const lead = m.i ? K.five[m.i - 1] : PL, back = m.i ? 30 : 46, fx = Math.sign(PL.fv) || 1, tx = q ? q.x : lead.x - fx * back, ty = q ? q.y : lead.y + Math.sin(K.t * 2.4 + m.i * 1.3) * 16, k = q ? 5.5 : m.i ? 6 : 4.5, ox = m.x, oy = m.y; m.x = damp(m.x, tx, k, dt); m.y = damp(m.y, ty, k, dt); const d = hyp(m.x - ox, m.y - oy); if (d > 0.4) m.a = Math.atan2(m.y - oy, m.x - ox);
    if (!m.hist.length || hyp(m.hist[0][0] - m.x, m.hist[0][1] - m.y) > 5) { m.hist.unshift([m.x, m.y]); if (m.hist.length > 14) m.hist.pop(); }
    if (q && hyp(q.x - m.x, q.y - m.y) < q.r + 16) { m.cd = 2.6 + m.i * 0.3; q.hp -= PL.S.bite * 0.5; q.flash = 1; SFX.chomp(); burst(q.x, q.y, 6, m.c, 150, 0.4, 3); if (q.hp <= 0) killEnemy(q); }
  }
}
function keptDraw() {
  const K = G.kept; if (!K) return; for (const m of K.five) {
    const H = m.hist; if (H.length < 3) continue; ctx.lineCap = ctx.lineJoin = 'round'; for (const [w, c] of [[15, 'rgba(10,20,30,0.45)'], [12, m.c]]) for (let i = 1; i < H.length; i++) { ctx.strokeStyle = c; ctx.lineWidth = w * (1 - (i / H.length) * 0.75); ctx.beginPath(); ctx.moveTo(...H[i - 1]); ctx.lineTo(...H[i]); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,250,220,0.55)'; for (let i = 2; i < H.length - 2; i += 2) { ctx.beginPath(); ctx.arc(H[i][0], H[i][1], 1.9, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.a); if (Math.abs(m.a) > Math.PI / 2) ctx.scale(1, -1); ctx.fillStyle = m.c; ctx.beginPath(); ctx.ellipse(3, 0, 12, 7.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(40,20,30,0.75)'; ctx.fillRect(7, 1.5, 8, 1.6); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -3, 3.1, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a1420'; ctx.beginPath(); ctx.arc(6, -3, 1.6, 0, TAU); ctx.fill(); ctx.restore();
  }
}

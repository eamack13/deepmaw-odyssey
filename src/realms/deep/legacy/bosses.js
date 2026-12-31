'use strict';
// =====================================================================
// bosses.js — six bosses, each with telegraphed attacks, a readable
// vulnerability window, phases, and a defeat sequence.
// =====================================================================
function arenaInfo() { const x0 = LV.arena.x0, x1 = LV.arena.x1, top = LV.ceilAt(x0 + 700), bot = LV.floorAt(x0 + 700); return { x0, x1, top, bot, cx: (x0 + x1) / 2, cy: (top + bot) / 2, w: x1 - x0, h: bot - top }; }
function bossBase(name, hp) {
  return { name, hp: hp * 1.25 * (SAVE.hard ? 1.5 : 1), maxHp: hp * 1.25 * (SAVE.hard ? 1.5 : 1), t: 0, st: 0, state: 'idle', phase: 1, flash: 0, dead: false, dying: 0, x: 0, y: 0, px: 0, py: 0, A: arenaInfo(), lights: [], introY: 0 };
}
function touch(x, y, r, dmg) { if (!PL.dead && hyp(PL.x - x, PL.y - y) < r + PL.r * 0.8) { G.lastSrc = G.boss ? G.boss.name : 'something'; return hurtPlayer(dmg, x, y); } return false; }
function bossHurt(b, dmg, x, y) {
  b.hp -= dmg; b.flash = 1; SFX.bossHit(); addShake(5); G.hitstop = Math.max(G.hitstop, 0.06);
  burst(x, y, 14, '#ffffff', 220, 0.5, 4); floater(x, y - 30, fmtDmg(dmg), '#ffe28a', 22);
  if (b.hp <= 0 && !b.dying) { b.hp = 0; b.dying = 0.001; SFX.roar(); G.slow = 0.3; G.flash = 0.5; G.flashCol = '#ffffff'; }
  else if (b.phase === 1 && b.hp < b.maxHp * 0.5) { b.phase = 2; b.enrage = 1.2; SFX.roar(); addShake(14); showToast(b.name + ' is enraged!'); }
}
function clankBack(x, y) { SFX.clank(); burst(x, y, 6, '#dddddd', 140, 0.3, 3); const dx = PL.x - x, dy = PL.y - y, d = hyp(dx, dy) || 1; PL.vx = dx / d * 260; PL.vy = dy / d * 260; }
function bossDyingTick(b, dt, explodePts) {
  b.dying += dt;
  if (Math.random() < 0.25) { const p = pick(explodePts); burst(p[0] + rand(-30, 30), p[1] + rand(-30, 30), 10, pick(['#ffffff', '#ffe28a', '#ff9a8a']), 260, 0.7, 5); addShake(4); if (Math.random() < 0.3) SFX.kill(); }
  if (b.dying > 2.2 && !b.dead) { b.dead = true; G.slow = 1; const p = explodePts[0]; if (fxOn('z-gentle')) banner('THAT’S ENOUGH', b.name + ' goes to lie down', '#ffe2a8', 3); burst(p[0], p[1], 60, '#ffffff', 420, 1.2, 6); SFX.victory(); G.flash = 0.8; G.flashCol = '#ffffff'; addShake(20); bossDefeated(b); }
}
// shared draw helper: tapered tube through points
function tube(pts, w0, w1, col, outline) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i++) { const k = i / (pts.length - 1); ctx.strokeStyle = typeof col === 'function' ? col(k, i) : col; ctx.lineWidth = lerp(w0, w1, k); ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke(); }
}

// ================= 1. SNAPJAW — giant crab =================
function makeSnapjaw() {
  const b = bossBase('Snapjaw', 18), A = b.A;
  Object.assign(b, { x: A.cx + 250, y: A.bot - 78, vx: 0, r: 95, claws: [{ side: -1, x: 0, y: 0, tx: 0, ty: 0, state: 'guard' }, { side: 1, x: 0, y: 0, tx: 0, ty: 0, state: 'guard' }], seq: 0, guard: true, dizzy: 0 });
  for (const c of b.claws) { c.x = b.x + c.side * 120; c.y = b.y - 40; }
  b.update = dt => {
    const A = b.A, p = PL; b.t += dt; b.st -= dt; b.flash = Math.max(0, b.flash - dt * 4); b.px = b.x; b.py = b.y; b.enrage = Math.max(0, (b.enrage || 0) - dt);
    if (b.dying) { bossDyingTick(b, dt, [[b.x, b.y - 40], [b.x - 80, b.y], [b.x + 80, b.y]]); return; }
    const fast = b.phase === 2 ? 1.35 : 1;
    b.y = A.bot - 78; b.dizzy -= dt;
    if (b.state === 'idle') {
      b.guard = true; b.x += clamp(p.x - b.x, -1, 1) * 60 * dt;
      for (const c of b.claws) { c.tx = b.x + c.side * 95; c.ty = b.y - 70; }
      if (b.st <= 0) { const opts = ['slam', 'slam', 'bubbles', 'charge']; b.state = opts[b.seq++ % opts.length]; if (b.phase === 2 && Math.random() < 0.4) b.state = 'slam2'; b.st = 0; b.sub = 0; }
    }
    if (b.state === 'slam' || b.state === 'slam2') {
      if (b.sub === 0) { b.ci = b.state === 'slam2' ? 0 : (p.x < b.x ? 0 : 1); b.sub = 1; b.claws[b.ci].state = 'raise'; b.st = 0.95 / fast; SFX.warn(); }
      const c = b.claws[b.ci];
      if (c.state === 'raise') { c.tx = clamp(p.x, A.x0 + 80, A.x1 - 80); c.ty = A.top + 70; if (b.st <= 0) { c.state = 'drop'; c.vy = 0; } }
      else if (c.state === 'drop') { c.vy = (c.vy || 0) + 5200 * dt; c.y += c.vy * dt; c.tx = c.x; c.ty = c.y; touch(c.x, c.y, 50, 2); if (c.y >= A.bot - 50) { c.y = A.bot - 50; c.state = 'stuck'; const second = b.state === 'slam2' && b.ci === 0; b.st = (second ? 0.45 : 1.7) / fast; addShake(14); SFX.crack(); burst(c.x, A.bot - 10, 24, '#e8d8b0', 300, 0.8, 5); if (b.phase === 2) for (const s of [-1, 1]) G.projs.push({ kind: 'bubble', x: c.x, y: A.bot - 30, vx: s * 240, vy: -60, r: 14, dmg: 1, life: 1.8, biteable: true }); } }
      else if (c.state === 'stuck') { b.guard = false; if (b.st <= 0) { c.state = 'guard'; if (b.state === 'slam2' && b.ci === 0) { b.ci = 1; b.claws[1].state = 'raise'; b.st = 0.75 / fast; SFX.warn(); } else { b.state = 'idle'; b.st = rand(1.0, 1.6) / fast; } } }
    }
    if (b.state === 'bubbles') {
      if (b.sub === 0) { b.sub = 1; b.st = 0.6; SFX.telegraph(); b.mouth = 1; }
      if (b.sub === 1 && b.st <= 0) { b.sub = 2; const n = b.phase === 2 ? 7 : 5, a0 = Math.atan2(p.y - (b.y - 60), p.x - b.x); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.22, s = 190; G.projs.push({ kind: 'bubble', x: b.x, y: b.y - 60, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 16, dmg: 1, life: 4, biteable: true }); } noise(0.4, 0.15, 900, 1); b.st = 0.8; }
      if (b.sub === 2 && b.st <= 0) { b.state = 'idle'; b.st = 1.0 / fast; b.mouth = 0; }
    }
    if (b.state === 'charge') {
      if (b.sub === 0) { b.sub = 1; b.st = 0.85 / fast; b.dir = p.x < b.x ? -1 : 1; SFX.warn(); }
      if (b.sub === 1) { b.x += Math.sin(b.t * 60) * 1.5; if (Math.random() < 0.4) part(b.x + rand(-80, 80), A.bot - 8, rand(-60, 60), -rand(20, 80), 0.6, 4, 'dot', '#e8d8b0'); if (b.st <= 0) b.sub = 2; }
      if (b.sub === 2) { b.x += b.dir * 720 * fast * dt; touch(b.x, b.y - 20, b.r, 2); if (b.x < A.x0 + 140 || b.x > A.x1 - 140) { b.x = clamp(b.x, A.x0 + 140, A.x1 - 140); b.sub = 3; b.st = 1.7; addShake(12); SFX.crack(); b.dizzy = 1.7; } }
      if (b.sub === 3) { b.guard = false; if (b.st <= 0) { b.state = 'idle'; b.st = 0.8; } }
      for (const c of b.claws) { c.tx = b.x + c.side * 110; c.ty = b.y - (b.sub === 3 ? 20 : 50); }
    }
    for (const c of b.claws) if (c.state !== 'drop' && c.state !== 'stuck') { c.x = damp(c.x, c.tx, c.state === 'raise' ? 6 : 10, dt); c.y = damp(c.y, c.ty, c.state === 'raise' ? 6 : 10, dt); }
    touch(b.x, b.y + 22, b.r * 0.6, 1);
    b.lights = [{ x: b.x, y: b.y - 60, r: 200 }];
  };
  b.face = () => [b.x, b.y - 70];
  b.bite = (mx, my, rr, dmg) => {
    const [fx, fy] = b.face();
    for (const c of b.claws) if (hyp(mx - c.x, my - c.y) < rr + 48) { clankBack(c.x, c.y); return true; }
    if (hyp(mx - fx, my - fy) < rr + 50) { if (!b.claws.some(c => c.state === 'stuck') && b.dizzy <= 0) { clankBack(fx, fy); showToastOnce('snap', 'His claws guard his face — strike when a claw is stuck!'); return true; } bossHurt(b, dmg, fx, fy); return true; }
    if (hyp(mx - b.x, my - b.y) < rr + b.r) { clankBack(b.x, b.y); return true; }
    return false;
  };
  b.draw = a => {
    const x = lerp(b.px, b.x, a), y = b.y, r = b.r, t = b.t;
    ctx.save();
    // legs
    ctx.strokeStyle = '#8a3220'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const bx = x + s * (30 + i * 28), ph = t * (b.state === 'charge' && b.sub === 2 ? 30 : 4) + i + (s > 0 ? 1.5 : 0); ctx.beginPath(); ctx.moveTo(bx, y + 10); ctx.lineTo(bx + s * 60, y - 10 - Math.max(0, Math.sin(ph)) * 20); ctx.lineTo(bx + s * 85, y + 80); ctx.stroke(); }
    // arms
    for (const c of b.claws) { ctx.strokeStyle = '#a83c24'; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(x + c.side * 70, y - 30); ctx.quadraticCurveTo((x + c.side * 70 + c.x) / 2 + c.side * 40, Math.min(y - 30, c.y) - 40, c.x, c.y); ctx.stroke(); }
    // shell
    ctx.fillStyle = grad(0, y - r, 0, y + 30, [[0, '#ff9a6a'], [1, '#b8452c']]);
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.15, r * 0.7, 0, Math.PI, TAU); ctx.quadraticCurveTo(x + r, y + 40, x, y + 40); ctx.quadraticCurveTo(x - r, y + 40, x - r * 1.15, y); ctx.fill();
    ctx.fillStyle = 'rgba(120,30,10,0.35)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x - r * 0.8 + i * r * 0.2, y - r * 0.35 - Math.sin(i) * 12, 9, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffc59a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - r * 0.6 + i * r * 0.3 - 10, y - r * 0.62); ctx.lineTo(x - r * 0.6 + i * r * 0.3, y - r * 0.85); ctx.lineTo(x - r * 0.6 + i * r * 0.3 + 10, y - r * 0.62); ctx.fill(); }
    // face
    const dz = b.dizzy > 0 || b.guard === false;
    for (const s of [-1, 1]) { ctx.strokeStyle = '#b8452c'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x + s * 22, y - 55); ctx.lineTo(x + s * 30, y - 105); ctx.stroke(); if (b.dizzy > 0) { ctx.save(); ctx.translate(x + s * 30, y - 110); ctx.rotate(t * 8 * s); eyeAt(0, 0, 13, '#222', 0); ctx.restore(); } else eyeAt(x + s * 30, y - 110, 13, '#222', Math.sign(PL.x - x)); }
    ctx.fillStyle = '#2a0a08'; ctx.beginPath(); ctx.ellipse(x, y - 55, 24, 8 + (b.mouth ? 10 : 0), 0, 0, TAU); ctx.fill();
    if (dz) { ctx.strokeStyle = `rgba(255,240,160,${0.5 + 0.4 * Math.sin(t * 10)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - 70, 58, 0, TAU); ctx.stroke(); }
    // claws
    for (const c of b.claws) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.side, 1);
      const open = c.state === 'raise' ? 0.9 : c.state === 'stuck' ? 0.1 : 0.4 + 0.1 * Math.sin(t * 2);
      ctx.fillStyle = grad(-40, -40, 40, 40, [[0, '#ff8a5c'], [1, '#b8452c']]);
      ctx.beginPath(); ctx.ellipse(0, 0, 52, 40, 0.3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c4502f'; ctx.beginPath(); ctx.moveTo(30, -20); ctx.quadraticCurveTo(90, -40 - open * 40, 100, -10 - open * 30); ctx.quadraticCurveTo(70, -10, 34, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(30, 10); ctx.quadraticCurveTo(85, 30 + open * 20, 95, 10 + open * 10); ctx.quadraticCurveTo(70, 10, 34, 4); ctx.fill();
      ctx.restore();
      if (c.state === 'raise') { ctx.strokeStyle = `rgba(255,60,60,${0.5 + 0.4 * Math.sin(t * 20)})`; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(c.x, c.y + 40); ctx.lineTo(c.x, b.A.bot - 6); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,60,60,0.25)'; ctx.beginPath(); ctx.ellipse(c.x, b.A.bot - 6, 55, 12, 0, 0, TAU); ctx.fill(); }
    }
    if (b.state === 'charge' && b.sub === 1) { ctx.fillStyle = `rgba(255,60,60,${0.25 + 0.2 * Math.sin(t * 20)})`; ctx.fillRect(b.dir > 0 ? x : b.A.x0, b.A.bot - 120, b.dir > 0 ? b.A.x1 - x : x - b.A.x0, 110); }
    if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y - 40, r * 1.15, r * 0.8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
  };
  return b;
}

// ================= 2. THE MORAY MATRIARCH — burrow ambusher =================
function makeMoray() {
  const b = bossBase('The Moray Matriarch', 32), A = b.A;
  b.holes = [
    { x: A.x0 + 260, y: A.bot, dir: -Math.PI / 2 }, { x: A.x0 + 750, y: A.bot, dir: -Math.PI / 2 }, { x: A.x0 + 1240, y: A.bot, dir: -Math.PI / 2 },
    { x: A.x0 + 500, y: A.top, dir: Math.PI / 2 }, { x: A.x0 + 1000, y: A.top, dir: Math.PI / 2 },
  ];
  Object.assign(b, { hole: null, ext: 0, len: 0, aim: 0, hx: 0, hy: 0, seq: 0, combo: 0 });
  b.update = dt => {
    const p = PL; b.t += dt; b.st -= dt; b.flash = Math.max(0, b.flash - dt * 4);
    if (b.dying) { bossDyingTick(b, dt, [[b.hx, b.hy], [b.hole ? b.hole.x : b.hx, b.hole ? b.hole.y : b.hy]]); return; }
    const fast = b.phase === 2 ? 1.3 : 1;
    if (b.state === 'idle' && b.st <= 0) {
      // choose a burrow that has a line on the player
      const cands = b.holes.filter(h => h !== b.hole).sort((a, c) => hyp(a.x - p.x, a.y - p.y) - hyp(c.x - p.x, c.y - p.y));
      b.hole = cands[Math.min(cands.length - 1, Math.random() < 0.7 ? 0 : 1)];
      b.state = 'tele'; b.st = 1.0 / fast; SFX.telegraph(); b.ext = 0;
      if (b.phase === 2 && b.seq++ % 2 === 0) { for (let i = -1; i <= 1; i++) { const a = Math.atan2(p.y - b.hole.y, p.x - b.hole.x) + i * 0.25; G.projs.push({ kind: 'shard', x: b.hole.x, y: b.hole.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, r: 9, dmg: 1, life: 2.5, delay: 0.5 }); } }
    }
    if (b.state === 'tele') { if (Math.random() < 0.5) part(b.hole.x + rand(-20, 20), b.hole.y + Math.sin(b.hole.dir) * 10, rand(-20, 20), Math.sin(b.hole.dir) * 120, 0.6, rand(3, 6), 'bubble'); b.aim = Math.atan2(p.y - b.hole.y, p.x - b.hole.x); b.len = clamp(hyp(p.x - b.hole.x, p.y - b.hole.y) + 60, 260, 640); if (b.st <= 0) { b.state = 'lunge'; b.st = 0; SFX.chomp(); } }
    if (b.state === 'lunge') { b.ext = Math.min(1, b.ext + dt * 4.5 * fast); if (b.ext >= 1) { b.state = 'hold'; b.st = (b.phase === 2 ? 1.25 : 1.7); } }
    if (b.state === 'hold') { if (b.phase === 2 && b.hp < b.maxHp * 0.3) b.aim += Math.sin(b.t * 2) * 0.6 * dt; if (b.st <= 0) b.state = 'retract'; }
    if (b.state === 'retract') { b.ext = Math.max(0, b.ext - dt * 2.2); if (b.ext <= 0) { b.state = 'idle'; b.combo++; b.st = (b.phase === 2 && b.combo % 2 === 1) ? 0.2 : rand(0.6, 1.1); } }
    // geometry
    const h = b.hole; if (h) { const L = b.len * easeOut(b.ext); b.hx = h.x + Math.cos(b.aim) * L; b.hy = h.y + Math.sin(b.aim) * L; }
    if (b.ext > 0.25 && b.state === 'lunge') { touch(b.hx, b.hy, 38, 2); for (let i = 1; i < 6; i++) { const k = i / 6; touch(lerp(h.x, b.hx, k), lerp(h.y, b.hy, k), 22, 1); } }
    for (const q of G.projs) if (q.delay > 0) { q.delay -= dt; q.x -= q.vx * dt; q.y -= q.vy * dt; }
    b.x = b.hx; b.y = b.hy; b.px = b.x; b.py = b.y;
    b.lights = [{ x: b.hx, y: b.hy, r: 160 }];
  };
  b.bite = (mx, my, rr, dmg) => {
    if (b.ext > 0.25 && hyp(mx - b.hx, my - b.hy) < rr + 40) { if (b.state === 'lunge') { clankBack(b.hx, b.hy); return true; } bossHurt(b, dmg, b.hx, b.hy); return true; }
    return false;
  };
  b.draw = a => {
    const t = b.t;
    for (const h of b.holes) { ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.dir + Math.PI / 2); ctx.fillStyle = '#2a1020'; ctx.beginPath(); ctx.ellipse(0, -4, 56, 26, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = '#ff8aa8'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 26, -2 - Math.abs(i) * 3, 9, 0, TAU); ctx.fill(); } ctx.restore(); if (b.state === 'tele' && h === b.hole) { glow(h.x - 14, h.y + Math.sin(h.dir) * 14, 18, '#ffe24a', 0.8); glow(h.x + 14, h.y + Math.sin(h.dir) * 14, 18, '#ffe24a', 0.8); } }
    const h = b.hole; if (!h || b.ext <= 0.01) return;
    const L = hyp(b.hx - h.x, b.hy - h.y), nx = -Math.sin(b.aim), ny = Math.cos(b.aim), pts = [];
    for (let i = 0; i <= 14; i++) { const k = i / 14, w = Math.sin(k * Math.PI * 2 + t * 5) * 18 * Math.sin(k * Math.PI); pts.push([lerp(h.x, b.hx, k) + nx * w, lerp(h.y, b.hy, k) + ny * w]); }
    tube(pts, 64, 50, (k, i) => i % 2 ? '#5c7d36' : '#557530');
    ctx.fillStyle = 'rgba(240,230,130,0.55)'; for (let i = 1; i < 14; i++) { ctx.beginPath(); ctx.arc(pts[i][0] + ((i * 13) % 20 - 10), pts[i][1] + ((i * 7) % 16 - 8), 6, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(b.hx, b.hy); ctx.rotate(b.aim); if (Math.cos(b.aim) < 0) ctx.scale(1, -1);
    ctx.fillStyle = '#6a8f3c'; ctx.beginPath(); ctx.ellipse(0, 0, 62, 42, 0, 0, TAU); ctx.fill();
    const op = b.state === 'hold' ? 0.5 + 0.1 * Math.sin(t * 8) : 0.25;
    ctx.fillStyle = '#1a0808'; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(70, -38 * op - 6); ctx.lineTo(70, 44 * op + 6); ctx.fill();
    ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(18 + i * 9, -30 * op); ctx.lineTo(22 + i * 9, 0); ctx.lineTo(26 + i * 9, -30 * op); ctx.fill(); ctx.beginPath(); ctx.moveTo(18 + i * 9, 34 * op); ctx.lineTo(22 + i * 9, 4); ctx.lineTo(26 + i * 9, 34 * op); ctx.fill(); }
    eyeAt(18, -26, 11, '#e0c020', 0); ctx.fillStyle = '#ffd34a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 14, -38); ctx.lineTo(-34 + i * 14, -54); ctx.lineTo(-28 + i * 14, -38); ctx.fill(); }
    if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 62, 42, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    if (b.state === 'hold') { ctx.strokeStyle = `rgba(255,240,160,${0.5 + 0.4 * Math.sin(t * 10)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.hx, b.hy, 66, 0, TAU); ctx.stroke(); }
  };
  return b;
}

// ================= 3. THE KELP WYRM — currents and charges =================
function makeWyrm() {
  const b = bossBase('The Kelp Wyrm', 40), A = b.A;
  Object.assign(b, { x: A.cx + 300, y: A.cy, vx: 0, vy: 0, a: Math.PI, segs: [], cur: 0, curDir: 1, seq: 0, daze: 0 });
  for (let i = 0; i < 22; i++) b.segs.push({ x: b.x + i * 34, y: b.y });
  // urchin beds line the walls: the current tries to push you into them
  b.urchins = []; for (let i = 0; i < 6; i++) { b.urchins.push({ x: A.x0 + 40, y: A.top + 70 + i * (A.h - 140) / 5 }); b.urchins.push({ x: A.x1 - 40, y: A.top + 70 + i * (A.h - 140) / 5 }); }
  b.update = dt => {
    const A = b.A, p = PL; b.t += dt; b.st -= dt; b.flash = Math.max(0, b.flash - dt * 4); b.px = b.x; b.py = b.y; b.daze -= dt;
    if (b.dying) { bossDyingTick(b, dt, b.segs.filter((s, i) => i % 4 === 0).map(s => [s.x, s.y])); b.cur = damp(b.cur, 0, 4, dt); return; }
    const fast = b.phase === 2 ? 1.25 : 1;
    let tx = b.x, ty = b.y, spd = 260 * fast;
    if (b.state === 'idle') {
      const k = b.t * 0.5; tx = A.cx + Math.cos(k) * A.w * 0.32; ty = A.cy + Math.sin(k * 2) * A.h * 0.3;
      if (b.st <= 0) { const o = ['charge', 'current', 'charge', b.phase === 2 ? 'spores' : 'charge']; b.state = o[b.seq++ % o.length]; b.sub = 0; }
    }
    if (b.state === 'charge') {
      if (b.sub === 0) { b.sub = 1; b.st = 0.9 / fast; SFX.warn(); }
      if (b.sub === 1) { b.aimX = p.x; b.aimY = p.y; spd = 40; tx = b.x - (p.x - b.x) * 0.1; ty = b.y - (p.y - b.y) * 0.1; if (b.st <= 0) { b.sub = 2; const d = hyp(b.aimX - b.x, b.aimY - b.y) || 1; b.cvx = (b.aimX - b.x) / d; b.cvy = (b.aimY - b.y) / d; b.st = 1.2; } }
      if (b.sub === 2) { b.vx = b.cvx * 900 * fast; b.vy = b.cvy * 900 * fast; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < A.x0 + 70 || b.x > A.x1 - 70 || b.y < A.top + 60 || b.y > A.bot - 60 || b.st <= 0) { b.x = clamp(b.x, A.x0 + 70, A.x1 - 70); b.y = clamp(b.y, A.top + 60, A.bot - 60); b.sub = 3; b.st = 2.2 / fast; b.daze = b.st; b.vx = 0; b.vy = 0; addShake(14); SFX.crack(); burst(b.x, b.y, 30, '#9fcf6a', 300, 0.9, 5); } }
      if (b.sub === 3) { spd = 0; tx = b.x; ty = b.y; if (b.st <= 0) { b.state = 'idle'; b.st = rand(1.2, 2); } }
    }
    if (b.state === 'current') {
      if (b.sub === 0) { b.sub = 1; b.st = 1.0; b.curDir = p.x < A.cx ? -1 : 1; SFX.roar(); showToastOnce('wyrmcur', 'Swim against the current — the walls are lined with urchins!'); }
      tx = b.curDir > 0 ? A.x0 + 200 : A.x1 - 200; ty = A.cy;
      if (b.sub === 1 && b.st <= 0) { b.sub = 2; b.st = 3.8; }
      if (b.sub === 2) { b.cur = damp(b.cur, b.curDir * (b.phase === 2 ? 420 : 340), 3, dt); if (b.st <= 0) { b.sub = 3; } }
      if (b.sub === 3) { b.cur = damp(b.cur, 0, 3, dt); if (Math.abs(b.cur) < 10) { b.cur = 0; b.state = 'idle'; b.st = 1.2; } }
    }
    if (b.state === 'spores') {
      if (b.sub === 0) { b.sub = 1; b.st = 0.6; SFX.telegraph(); }
      if (b.sub === 1 && b.st <= 0) { b.sub = 2; b.st = 0.6; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; G.projs.push({ kind: 'spore', x: b.x, y: b.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 11, dmg: 1, life: 4.5, biteable: true }); } }
      if (b.sub === 2 && b.st <= 0) { b.state = 'idle'; b.st = 1.5; }
    }
    if (!(b.state === 'charge' && b.sub === 2)) { const dx = tx - b.x, dy = ty - b.y, d = hyp(dx, dy); if (d > 1) { b.vx = damp(b.vx, dx / d * Math.min(spd, d * 3), 3, dt); b.vy = damp(b.vy, dy / d * Math.min(spd, d * 3), 3, dt); } b.x += b.vx * dt; b.y += b.vy * dt; }
    if (b.daze > 0) { b.vx = 0; b.vy = 0; }
    b.x = clamp(b.x, A.x0 + 60, A.x1 - 60); b.y = clamp(b.y, A.top + 50, A.bot - 50);
    if (hyp(b.vx, b.vy) > 20) b.a = Math.atan2(b.vy, b.vx);
    // body follows
    b.segs[0].x = b.x; b.segs[0].y = b.y;
    for (let i = 1; i < b.segs.length; i++) { const s = b.segs[i], q = b.segs[i - 1], dx = s.x - q.x, dy = s.y - q.y, d = hyp(dx, dy) || 1, g = 30; s.x = q.x + dx / d * g; s.y = q.y + dy / d * g; }
    // the current shoves the player
    if (b.cur) { PL.vx += b.cur * dt * (SAVE.ab.rudder ? 1.5 : 2.4); for (let i = 0; i < 3; i++) part(rand(A.x0, A.x1), rand(A.top, A.bot), b.cur * 2, 0, 0.4, 2, 'dot', 'rgba(255,255,255,0.5)'); }
    for (const u of b.urchins) touch(u.x, u.y, 30, 2);
    if (b.daze <= 0) touch(b.x, b.y, 44, 2);
    if (b.state === 'charge' && b.sub === 2) for (let i = 3; i < b.segs.length; i += 2) touch(b.segs[i].x, b.segs[i].y, 26 * (1 - i / b.segs.length * 0.5), 1);
    b.lights = [{ x: b.x, y: b.y, r: 200 }];
  };
  b.bite = (mx, my, rr, dmg) => {
    if (hyp(mx - b.x, my - b.y) < rr + 46) { if (b.daze > 0) { bossHurt(b, dmg, b.x, b.y); return true; } clankBack(b.x, b.y); showToastOnce('wyrm', 'Its scales are too slick — bait a charge into the wall!'); return true; }
    return false;
  };
  b.draw = a => {
    const A = b.A, t = b.t;
    for (const u of b.urchins) { ctx.save(); ctx.translate(u.x, u.y); ART.urchin({ r: 20, t, flash: 0 }); ctx.restore(); }
    if (b.state === 'charge' && b.sub === 1) { ctx.strokeStyle = `rgba(255,80,60,${0.5 + 0.4 * Math.sin(t * 18)})`; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.beginPath(); ctx.moveTo(b.x, b.y); const d = hyp(b.aimX - b.x, b.aimY - b.y) || 1; ctx.lineTo(b.x + (b.aimX - b.x) / d * 1500, b.y + (b.aimY - b.y) / d * 1500); ctx.stroke(); ctx.setLineDash([]); }
    const pts = b.segs.map(s => [s.x, s.y]);
    for (let i = pts.length - 1; i > 0; i -= 2) { const s = pts[i], k = i / pts.length; ctx.fillStyle = '#d8b84a'; ctx.beginPath(); ctx.ellipse(s[0], s[1] - 26 * (1 - k * 0.6), 18 * (1 - k * 0.5), 9, Math.sin(t * 3 + i) * 0.4, 0, TAU); ctx.fill(); }
    tube(pts, 64, 18, (k, i) => i % 2 ? '#4f7f2e' : '#5d9035');
    ctx.fillStyle = 'rgba(220,240,140,0.35)'; for (let i = 1; i < pts.length; i += 2) { ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1] + 6, 8 * (1 - i / pts.length * 0.6), 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); if (Math.cos(b.a) < 0) ctx.scale(1, -1);
    ctx.fillStyle = '#6aa03c'; ctx.beginPath(); ctx.ellipse(10, 0, 56, 36, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8b84a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 12, -30); ctx.lineTo(-44 + i * 12, -70 + Math.sin(t * 4 + i) * 6); ctx.lineTo(-18 + i * 12, -32); ctx.fill(); }
    const op = b.daze > 0 ? 0.6 : b.state === 'charge' ? 0.4 : 0.15;
    ctx.fillStyle = '#1a2008'; ctx.beginPath(); ctx.moveTo(20, 6); ctx.lineTo(70, -10 - op * 20); ctx.lineTo(70, 20 + op * 26); ctx.fill();
    if (b.daze > 0) { ctx.save(); ctx.translate(28, -14); ctx.rotate(t * 9); eyeAt(0, 0, 10, '#222'); ctx.restore(); } else eyeAt(28, -14, 10, '#ff4a2a');
    if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(10, 0, 56, 36, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    if (b.daze > 0) { ctx.strokeStyle = `rgba(255,240,160,${0.5 + 0.4 * Math.sin(t * 10)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(b.x, b.y, 62, 0, TAU); ctx.stroke(); }
    if (b.cur) { ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3; for (let i = 0; i < 30; i++) { const y = A.top + (i * 97 % A.h), x = A.x0 + ((i * 211 + t * b.cur * 1.5) % A.w + A.w) % A.w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sign(b.cur) * 60, y); ctx.stroke(); } }
  };
  return b;
}

// ================= 4. THE PALE MOTHER — giant squid =================
function makeSquid() {
  const b = bossBase('The Pale Mother', 55), A = b.A;
  Object.assign(b, { x: A.x1 - 330, y: A.cy, side: 1, tents: [], seq: 0, exposed: 0, ink: [] });
  for (let i = 0; i < 4; i++) b.tents.push({ i, hp: 9, maxHp: 9, state: 'idle', st: rand(0, 2), tip: { x: 0, y: 0 }, tx: 0, ty: 0, base: 0, sever: 0, regrow: 0 });
  b.update = dt => {
    const A = b.A, p = PL; b.t += dt; b.st -= dt; b.flash = Math.max(0, b.flash - dt * 4); b.px = b.x; b.py = b.y; b.exposed -= dt;
    if (b.dying) { bossDyingTick(b, dt, [[b.x, b.y], [b.x + 60, b.y - 40], [b.x - 40, b.y + 30]]); return; }
    const fast = b.phase === 2 ? 1.3 : 1;
    b.y = damp(b.y, A.cy + Math.sin(b.t * 0.5) * A.h * 0.22, 1.5, dt);
    if (b.relocate) { b.x = damp(b.x, b.relocate, 2.5, dt); if (Math.abs(b.x - b.relocate) < 5) b.relocate = 0; }
    const alive = b.tents.filter(t => t.sever <= 0);
    if (b.exposed <= 0 && alive.length <= 2 && b.tents.some(t => t.sever > 0)) { b.exposed = 4.5; SFX.roar(); showToastOnce('squid', 'She is exposed! Bite her head!'); b.flash = 0.5; }
    if (b.st <= 0 && b.exposed <= 0) {
      const free = alive.filter(t => t.state === 'idle');
      const n = b.phase === 2 ? 2 : 1;
      for (let k = 0; k < n && free.length; k++) { const t = free.splice(Math.random() * free.length | 0, 1)[0]; const opts = ['sweep', 'grab', 'sweep']; t.state = opts[(b.seq++ + k) % 3] + 'Tele'; t.st = 0.8 / fast; SFX.warn(); }
      if (b.seq % 5 === 4) { for (let i = 0; i < 3; i++) b.ink.push({ x: b.x - 100, y: b.y + rand(-80, 80), vx: -rand(80, 160), vy: rand(-60, 60), r: 60, t: 5 }); noise(0.6, 0.2, 400, 1); }
      if (b.seq % 7 === 6 && !b.relocate) { b.relocate = b.x > A.cx ? A.x0 + 330 : A.x1 - 330; b.side = -b.side; }
      b.st = rand(1.2, 1.8) / fast;
    }
    b.tents.forEach((t, i) => {
      t.st -= dt; t.base = { x: b.x - b.side * 60, y: b.y + 40 + (i - 1.5) * 26 };
      const restX = t.base.x - b.side * (180 + i * 30), restY = t.base.y + (i - 1.5) * 70 + Math.sin(b.t * 1.5 + i) * 40;
      if (t.sever > 0) { t.sever -= dt; t.tx = t.base.x - b.side * 40; t.ty = t.base.y + 30; if (t.sever <= 0) { t.hp = t.maxHp; t.state = 'idle'; } }
      else if (t.state === 'idle') { t.tx = restX; t.ty = restY; }
      else if (t.state === 'sweepTele') { t.tx = b.side > 0 ? A.x1 - 120 : A.x0 + 120; t.ty = clamp(p.y, A.top + 60, A.bot - 60); t.sy = t.ty; if (t.st <= 0) { t.state = 'sweep'; t.st = 1.1; } }
      else if (t.state === 'sweep') { const k = 1 - t.st / 1.1; t.tx = lerp(b.side > 0 ? A.x1 - 120 : A.x0 + 120, b.side > 0 ? A.x0 + 80 : A.x1 - 80, easeInOut(clamp(k, 0, 1))); t.ty = t.sy; if (t.st <= 0) t.state = 'idle'; }
      else if (t.state === 'grabTele') { t.tx = lerp(t.tip.x, p.x, 0.2); t.ty = lerp(t.tip.y, p.y, 0.2); if (t.st <= 0) { t.state = 'grab'; t.st = 0.7; t.gx = p.x; t.gy = p.y; } }
      else if (t.state === 'grab') { t.tx = t.gx; t.ty = t.gy; if (!PL.grabbed && hyp(t.tip.x - p.x, t.tip.y - p.y) < 40 && p.inv <= 0) { PL.grabbed = t; t.state = 'hold'; t.st = 3; t.struggle = 0; SFX.warn(); showToastOnce('grab', 'Grabbed! Bite rapidly to break free'); } if (t.st <= 0 && t.state === 'grab') t.state = 'idle'; }
      else if (t.state === 'hold') { t.gx = lerp(t.tip.x, b.x, 0.02); t.gy = lerp(t.tip.y, b.y, 0.02); t.tx = t.gx; t.ty = t.gy; PL.grabbed = t; if ((t.hurtT = (t.hurtT || 0) - dt) <= 0) { t.hurtT = 1; PL.inv = 0; hurtPlayer(1, t.tip.x, t.tip.y, 0); } if (t.struggle >= 4 || t.st <= 0) { t.state = 'idle'; PL.grabbed = null; PL.inv = 1; PL.vx = -b.side * 300; } }
      const spd = t.state === 'sweep' ? 30 : t.state === 'grab' ? 9 : 4;
      t.tip.x = damp(t.tip.x || t.tx, t.tx, spd, dt); t.tip.y = damp(t.tip.y || t.ty, t.ty, spd, dt);
      if (t.sever <= 0 && t.state !== 'hold') { const n = 8; for (let k = 3; k <= n; k++) { const q = tentPt(t, k / n); if (touch(q[0], q[1], 18 + (1 - k / n) * 10, t.state === 'sweep' ? 2 : 1)) break; } }
    });
    if (PL.grabbed && PL.grabbed.state !== 'hold') PL.grabbed = null;
    if (b.exposed <= 0) touch(b.x, b.y, 70, 2);
    for (const k of b.ink) { k.t -= dt; k.x += k.vx * dt; k.y += k.vy * dt; k.vx *= 1 - 0.5 * dt; k.vy *= 1 - 0.5 * dt; k.r += 20 * dt; }
    b.ink = b.ink.filter(k => k.t > 0);
    b.lights = [{ x: b.x, y: b.y, r: 260 }];
  };
  const tentPt = (t, k) => { const bx = t.base.x, by = t.base.y, cx = lerp(bx, t.tip.x, 0.5) + Math.sin(b.t * 2 + t.i) * 40, cy = lerp(by, t.tip.y, 0.5) + 60; const u = 1 - k; return [u * u * bx + 2 * u * k * cx + k * k * t.tip.x, u * u * by + 2 * u * k * cy + k * k * t.tip.y]; };
  b.bite = (mx, my, rr, dmg) => {
    if (hyp(mx - b.x, my - b.y) < rr + 70) { if (b.exposed > 0) { bossHurt(b, dmg, b.x, b.y); return true; } clankBack(b.x, b.y); showToastOnce('squid2', 'Too tough. Sever two tentacles to expose her'); return true; }
    for (const t of b.tents) { if (t.sever > 0 || !t.base) continue; for (let k = 4; k <= 8; k++) { const q = tentPt(t, k / 8); if (hyp(mx - q[0], my - q[1]) < rr + 22) { t.hp -= dmg; b.flash = 0.3; SFX.chomp(); burst(q[0], q[1], 10, '#ffd0dc', 160, 0.4, 3); floater(q[0], q[1] - 20, fmtDmg(dmg), '#fff3c0', 16); if (t.state === 'hold') t.struggle += 2; if (t.hp <= 0) { t.sever = 9; t.state = 'idle'; if (PL.grabbed === t) PL.grabbed = null; SFX.crack(); burst(q[0], q[1], 30, '#ffb0c0', 260, 0.9, 5); addShake(8); } G.hitstop = Math.max(G.hitstop, 0.04); return true; } } }
    return false;
  };
  b.shock = (x, y, R, dmg) => { for (const t of b.tents) if (t.sever <= 0 && t.base && hyp(t.tip.x - x, t.tip.y - y) < R) { t.hp -= dmg; if (t.hp <= 0) { t.sever = 9; t.state = 'idle'; } } };
  b.draw = a => {
    const t = b.t;
    for (const k of b.ink) { const g = radial(k.x, k.y, 0, k.r, [[0, `rgba(6,4,14,${Math.min(0.92, k.t / 2)})`], [1, 'rgba(6,4,14,0)']]); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, TAU); ctx.fill(); }
    for (const tn of b.tents) {
      if (!tn.base) continue;
      const pts = []; const len = tn.sever > 0 ? 0.35 : 1;
      for (let k = 0; k <= 16; k++) pts.push(tentPt(tn, k / 16 * len));
      const tele = tn.state.endsWith('Tele');
      tube(pts, 30, 8, (k) => tele ? `rgba(255,${120 + 100 * Math.sin(t * 20)},140,1)` : mix('#e8c8c8', '#b86a7a', k));
      ctx.fillStyle = 'rgba(255,240,240,0.7)'; for (let k = 4; k < pts.length; k += 2) { ctx.beginPath(); ctx.arc(pts[k][0], pts[k][1] + 6, 4, 0, TAU); ctx.fill(); }
      if (tn.sever > 0) { ctx.fillStyle = '#7a2a3a'; ctx.beginPath(); ctx.arc(pts[pts.length - 1][0], pts[pts.length - 1][1], 10, 0, TAU); ctx.fill(); }
      if (tn.state === 'sweepTele') { ctx.fillStyle = `rgba(255,60,60,${0.15 + 0.1 * Math.sin(t * 20)})`; ctx.fillRect(b.A.x0, tn.ty - 40, b.A.w, 80); }
    }
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.side, 1);
    ctx.fillStyle = grad(-80, 0, 260, 0, [[0, b.exposed > 0 ? '#ff9ab0' : '#f2dada'], [1, '#b88a98']]);
    ctx.beginPath(); ctx.moveTo(-70, -60); ctx.quadraticCurveTo(160, -110, 300, 0); ctx.quadraticCurveTo(160, 110, -70, 60); ctx.quadraticCurveTo(-110, 0, -70, -60); ctx.fill();
    ctx.fillStyle = '#e8c4c8'; ctx.beginPath(); ctx.moveTo(240, 0); ctx.lineTo(320, -70); ctx.lineTo(330, 0); ctx.lineTo(320, 70); ctx.fill();
    ctx.fillStyle = 'rgba(160,80,100,0.35)'; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(20 + (i * 47) % 200, -40 + (i * 31) % 80, 7, 0, TAU); ctx.fill(); }
    eyeAt(-30, -20, 26, b.exposed > 0 ? '#ff3a5a' : '#2a1a3a', 0);
    if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(80, 0, 190, 80, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    if (b.exposed > 0) { ctx.strokeStyle = `rgba(255,240,160,${0.5 + 0.4 * Math.sin(t * 10)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, 90, 0, TAU); ctx.stroke(); }
  };
  return b;
}

// ================= 5. THE LURKER — a lie made of light =================
function makeLurker() {
  const b = bossBase('The Lurker', 70), A = b.A;
  Object.assign(b, { x: A.cx, y: A.cy, vx: 0, vy: 0, r: 110, lures: [], seq: 0, exposed: 0, eyes: 0, face: -1 });
  const mkLures = () => { b.lures = []; for (let i = 0; i < 3; i++) b.lures.push({ x: rand(A.x0 + 200, A.x1 - 200), y: rand(A.top + 120, A.bot - 120), real: i === 0, ph: rand(0, 6), dead: false }); };
  mkLures();
  b.update = dt => {
    const A = b.A, p = PL; b.t += dt; b.st -= dt; b.flash = Math.max(0, b.flash - dt * 4); b.px = b.x; b.py = b.y; b.exposed -= dt;
    if (b.dying) { bossDyingTick(b, dt, [[b.x, b.y], [b.x - 60, b.y]]); return; }
    const fast = b.phase === 2 ? 1.3 : 1;
    for (const l of b.lures) { if (l.dead) continue; l.ph += dt; l.x += Math.sin(l.ph * 0.6) * 30 * dt; l.y += Math.cos(l.ph * 0.5) * 24 * dt; }
    const real = b.lures.find(l => l.real);
    if (b.state === 'idle') {
      // the body hangs in the dark behind its lure
      b.face = real.x < p.x ? 1 : -1; b.x = damp(b.x, real.x - b.face * 150, 3, dt); b.y = damp(b.y, real.y + 60, 3, dt);
      if (b.st <= 0) { b.state = 'eyes'; b.st = 0.85 / fast; SFX.warn(); b.eyes = 1; }
    } else if (b.state === 'eyes') { if (b.st <= 0) { b.state = 'lunge'; b.st = 0.6; const d = hyp(p.x - b.x, p.y - b.y) || 1; b.vx = (p.x - b.x) / d * 1050 * fast; b.vy = (p.y - b.y) / d * 1050 * fast; SFX.chomp(); } }
    else if (b.state === 'lunge') { b.x += b.vx * dt; b.y += b.vy * dt; touch(b.x + b.face * 50, b.y, 90, 3); if (b.st <= 0 || b.x < A.x0 + 120 || b.x > A.x1 - 120 || b.y < A.top + 90 || b.y > A.bot - 90) { b.x = clamp(b.x, A.x0 + 120, A.x1 - 120); b.y = clamp(b.y, A.top + 90, A.bot - 90); b.state = 'exposed'; b.exposed = 2.6; b.st = 2.6; addShake(10); SFX.crack(); } }
    else if (b.state === 'exposed') { b.eyes = 0; if (b.st <= 0) { b.state = b.phase === 2 && b.seq++ % 2 === 0 ? 'eyes' : 'idle'; b.st = b.state === 'eyes' ? 0.7 : rand(2.2, 3.2) / fast; if (b.state === 'idle') mkLures(); b.eyes = b.state === 'eyes' ? 1 : 0; if (b.state === 'eyes') SFX.warn(); } }
    real.x = b.x + b.face * 150; real.y = b.y - 60;
    b.lights = b.lures.filter(l => !l.dead).map(l => ({ x: l.x, y: l.y, r: l.real ? 150 + 20 * Math.sin(b.t * 9) : 150 }));
    if (b.state === 'exposed') b.lights.push({ x: b.x, y: b.y, r: 360 });
  };
  b.bite = (mx, my, rr, dmg) => {
    for (const l of b.lures) if (!l.real && !l.dead && hyp(mx - l.x, my - l.y) < rr + 16) { l.dead = true; G.flash = 0.6; G.flashCol = '#d8ff9a'; PL.stun = 0.7; SFX.zap(); showToastOnce('fake', 'A decoy! It was only light'); return true; }
    if (hyp(mx - b.x, my - b.y) < rr + b.r) { if (b.state === 'exposed') { bossHurt(b, dmg, b.x, b.y); return true; } clankBack(b.x, b.y); return true; }
    return false;
  };
  b.draw = a => {
    const t = b.t, revealed = b.state === 'exposed' || G.revealT > 0;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.face, 1);
    const R = b.r, op = b.state === 'lunge' ? 1 : b.state === 'eyes' ? 0.5 : 0.15;
    ctx.fillStyle = radial(-20, -30, 10, R * 1.3, [[0, '#3a2c4a'], [1, '#120a1a']]);
    ctx.beginPath(); ctx.ellipse(0, 0, R * 1.2, R, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#05020a'; ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(R * 1.25, -R * 0.4 - op * R * 0.4); ctx.lineTo(R * 1.25, R * 0.5 + op * R * 0.5); ctx.fill();
    ctx.fillStyle = '#efe6cf'; for (let i = 0; i < 9; i++) { const tx = R * (0.45 + i * 0.09); ctx.beginPath(); ctx.moveTo(tx, -R * 0.2 - op * R * 0.35 * (i / 8)); ctx.lineTo(tx + 6, R * 0.12); ctx.lineTo(tx + 12, -R * 0.2 - op * R * 0.35 * (i / 8)); ctx.fill(); ctx.beginPath(); ctx.moveTo(tx, R * 0.35 + op * R * 0.45 * (i / 8)); ctx.lineTo(tx + 6, R * 0.05); ctx.lineTo(tx + 12, R * 0.35 + op * R * 0.45 * (i / 8)); ctx.fill(); }
    ctx.strokeStyle = '#3d3350'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(R * 0.2, -R * 0.9); ctx.quadraticCurveTo(R * 0.9, -R * 1.5, 150, -60); ctx.stroke();
    if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.2, R, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    if (revealed && b.state !== 'exposed') { ctx.strokeStyle = 'rgba(143,255,224,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r * 1.2, b.r, 0, 0, TAU); ctx.stroke(); }
    if (b.state === 'exposed') { ctx.strokeStyle = `rgba(255,240,160,${0.5 + 0.4 * Math.sin(t * 10)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 1.3, 0, TAU); ctx.stroke(); }
  };
  b.drawGlow = () => { // drawn above the darkness: lures and eyes are all you see
    for (const l of b.lures) { if (l.dead) continue; const fl = l.real ? 0.75 + 0.25 * Math.sin(b.t * 9) : 0.9; glow(l.x, l.y, 46, '#d8ff9a', fl); ctx.fillStyle = '#f4ffd8'; ctx.beginPath(); ctx.arc(l.x, l.y, 9, 0, TAU); ctx.fill(); }
    if (b.eyes) { for (const s of [-1, 1]) glow(b.x + b.face * 40, b.y - 30 + s * 16, 26, '#ff2a4a', 0.95); }
  };
  return b;
}

// ================= 6. THE LEVIATHAN — the final guardian =================
function makeLeviathan() {
  const b = bossBase('The Leviathan', 170), A = b.A;
  Object.assign(b, { x: A.x1 - 200, y: A.cy, vx: -100, vy: 0, a: Math.PI, segs: [], scars: [], seq: 0, headOpen: 0, beam: null, rocks: [] });
  for (let i = 0; i < 34; i++) b.segs.push({ x: b.x + i * 40, y: b.y });
  [9, 18, 27].forEach(i => b.scars.push({ i, hp: 30, maxHp: 30, dead: false }));
  b.update = dt => {
    const A = b.A, p = PL; b.t += dt; b.st -= dt; b.flash = Math.max(0, b.flash - dt * 4); b.px = b.x; b.py = b.y;
    if (b.dying) { bossDyingTick(b, dt, b.segs.filter((s, i) => i % 5 === 0).map(s => [s.x, s.y])); return; }
    const scarsLeft = b.scars.filter(s => !s.dead).length, final = scarsLeft === 0, fast = final ? 1.35 : 1;
    b.glowOn = (b.t % 5) < 3.2; // scars glow (vulnerable) most of the time
    let tx, ty, spd = 330 * fast;
    if (b.state === 'idle') {
      const k = b.t * 0.42; tx = A.cx + Math.cos(k) * A.w * 0.38; ty = A.cy + Math.sin(k * 1.7) * A.h * 0.32; spd = 300 * fast;
      if (b.st <= 0) { const o = ['beam', 'rockfall', 'lunge', 'beam']; b.state = o[b.seq++ % o.length]; b.sub = 0; }
    }
    if (b.state === 'lunge') {
      if (b.sub === 0) { b.sub = 1; b.st = 0.8; SFX.warn(); }
      if (b.sub === 1) { tx = b.x; ty = b.y; spd = 30; b.headOpen = 1; if (b.st <= 0) { b.sub = 2; b.st = 0.9; const d = hyp(p.x - b.x, p.y - b.y) || 1; b.vx = (p.x - b.x) / d * 950 * fast; b.vy = (p.y - b.y) / d * 950 * fast; } }
      if (b.sub === 2) { b.x += b.vx * dt; b.y += b.vy * dt; b.x = clamp(b.x, A.x0 + 60, A.x1 - 60); b.y = clamp(b.y, A.top + 60, A.bot - 60); if (b.st <= 0) { b.sub = 3; b.st = final ? 1.6 : 0.6; b.headOpen = final ? 1 : 0; } }
      if (b.sub === 3) { tx = b.x; ty = b.y; spd = 0; if (b.st <= 0) { b.state = 'idle'; b.st = rand(1.5, 2.2); b.headOpen = 0; } }
    }
    if (b.state === 'beam') {
      if (b.sub === 0) { b.sub = 1; b.st = 1.6; b.side = p.x < A.cx ? 1 : -1; }
      tx = b.side > 0 ? A.x1 - 120 : A.x0 + 120; ty = clamp(p.y, A.top + 90, A.bot - 90);
      if (b.sub === 1 && b.st <= 0 && Math.abs(b.x - tx) < 120) { b.sub = 2; b.st = 1.0 / fast; b.beamY = b.y; SFX.warn(); b.headOpen = 1; }
      if (b.sub === 2) { spd = 40; ty = b.beamY; if (b.st <= 0) { b.sub = 3; b.st = 1.3; SFX.roar(); addShake(12); } }
      if (b.sub === 3) { spd = 0; tx = b.x; ty = b.y; const y0 = b.beamY; if (!PL.dead && Math.abs(PL.y - y0) < 46 && (b.side > 0 ? PL.x < b.x : PL.x > b.x)) hurtPlayer(2, PL.x, y0); if (b.st <= 0) { b.state = 'idle'; b.st = 1.4; b.headOpen = 0; } }
    }
    if (b.state === 'rockfall') {
      if (b.sub === 0) { b.sub = 1; b.st = 0.4; SFX.roar(); addShake(14); for (let i = 0; i < (final ? 9 : 6); i++) b.rocks.push({ x: rand(A.x0 + 60, A.x1 - 60), y: A.top - 20, vy: 0, t: 1.1 + i * 0.18, r: rand(22, 34) }); }
      const k = b.t * 0.42; tx = A.cx + Math.cos(k) * A.w * 0.38; ty = A.cy + Math.sin(k * 1.7) * A.h * 0.32;
      if (b.st <= 0 && b.rocks.length === 0) { b.state = 'idle'; b.st = 1.2; }
    }
    if (!(b.state === 'lunge' && b.sub === 2)) { const dx = tx - b.x, dy = ty - b.y, d = hyp(dx, dy); if (d > 1) { b.vx = damp(b.vx, dx / d * Math.min(spd, d * 3), 2.2, dt); b.vy = damp(b.vy, dy / d * Math.min(spd, d * 3), 2.2, dt); } b.x += b.vx * dt; b.y += b.vy * dt; }
    if (b.state === 'lunge' && b.sub === 3) { b.vx = 0; b.vy = 0; }
    b.x = clamp(b.x, A.x0 + 60, A.x1 - 60); b.y = clamp(b.y, A.top + 60, A.bot - 60);
    if (hyp(b.vx, b.vy) > 20) b.a = Math.atan2(b.vy, b.vx);
    b.segs[0].x = b.x; b.segs[0].y = b.y;
    for (let i = 1; i < b.segs.length; i++) { const s = b.segs[i], q = b.segs[i - 1], dx = s.x - q.x, dy = s.y - q.y, d = hyp(dx, dy) || 1; s.x = q.x + dx / d * 36; s.y = q.y + dy / d * 36; }
    for (const r of b.rocks) { r.t -= dt; if (r.t <= 0) { r.vy += 1400 * dt; r.y += r.vy * dt; touch(r.x, r.y, r.r, 2); if (r.y > A.bot - r.r) { r.dead = true; burst(r.x, A.bot - 10, 14, '#8a6a7a', 240, 0.6, 5); SFX.crack(); } } }
    b.rocks = b.rocks.filter(r => !r.dead);
    if (!(b.state === 'lunge' && b.sub === 3)) touch(b.x, b.y, 56, 2);
    if (b.state === 'lunge' && b.sub === 2) for (let i = 2; i < b.segs.length; i += 2) touch(b.segs[i].x, b.segs[i].y, 34 * (1 - i / b.segs.length * 0.55), 1);
    b.lights = [{ x: b.x, y: b.y, r: 240 }, ...b.scars.filter(s => !s.dead).map(s => ({ x: b.segs[s.i].x, y: b.segs[s.i].y, r: 120 }))];
    if (b.state === 'beam' && b.sub >= 2) b.lights.push({ x: b.side > 0 ? b.x - 400 : b.x + 400, y: b.beamY, r: 420 });
  };
  b.bite = (mx, my, rr, dmg) => {
    for (const s of b.scars) { if (s.dead) continue; const g = b.segs[s.i]; if (hyp(mx - g.x, my - g.y) < rr + 34) { if (!b.glowOn) { clankBack(g.x, g.y); return true; } s.hp -= dmg; b.flash = 0.4; bossHurt(b, dmg, g.x, g.y); if (s.hp <= 0) { s.dead = true; SFX.roar(); addShake(16); burst(g.x, g.y, 40, '#ff9a5a', 320, 1, 6); if (b.scars.every(q => q.dead)) showToastOnce('levhead', 'Its scars are broken — its head is open when it lunges!'); } return true; } }
    if (hyp(mx - b.x, my - b.y) < rr + 60) { if (b.scars.every(q => q.dead) && b.headOpen) { bossHurt(b, dmg, b.x, b.y); return true; } clankBack(b.x, b.y); showToastOnce('lev', 'Strike the glowing scars along its body'); return true; }
    for (let i = 2; i < b.segs.length; i += 3) { const s = b.segs[i]; if (hyp(mx - s.x, my - s.y) < rr + 28) { clankBack(s.x, s.y); return true; } }
    return false;
  };
  b.draw = a => {
    const t = b.t, n = b.segs.length;
    for (const r of b.rocks) { if (r.t > 0) { ctx.fillStyle = `rgba(255,60,60,${0.2 + 0.15 * Math.sin(t * 20)})`; ctx.beginPath(); ctx.ellipse(r.x, b.A.bot - 6, r.r * 1.4, 10, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,80,0.35)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x, b.A.top); ctx.lineTo(r.x, b.A.bot); ctx.stroke(); ctx.setLineDash([]); } else { ctx.fillStyle = '#5a4050'; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.fill(); } }
    if (b.state === 'beam' && b.sub >= 2) {
      const y = b.beamY, x0 = b.side > 0 ? b.A.x0 : b.x, x1 = b.side > 0 ? b.x : b.A.x1;
      if (b.sub === 2) { ctx.fillStyle = `rgba(255,80,60,${0.18 + 0.12 * Math.sin(t * 24)})`; ctx.fillRect(x0, y - 46, x1 - x0, 92); }
      else { ctx.fillStyle = grad(0, y - 50, 0, y + 50, [[0, 'rgba(255,120,60,0)'], [0.5, 'rgba(255,230,190,0.95)'], [1, 'rgba(255,120,60,0)']]); ctx.fillRect(x0, y - 50, x1 - x0, 100); }
    }
    for (let i = n - 1; i >= 1; i--) {
      const s = b.segs[i], k = i / n, r = 46 * (1 - k * 0.6);
      ctx.fillStyle = i % 2 ? '#2a1c2e' : '#352438'; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a2e3a'; const q = b.segs[i - 1], an = Math.atan2(s.y - q.y, s.x - q.x) - Math.PI / 2; ctx.beginPath(); ctx.moveTo(s.x + Math.cos(an) * r * 0.6, s.y + Math.sin(an) * r * 0.6); ctx.lineTo(s.x + Math.cos(an) * r * 1.6, s.y + Math.sin(an) * r * 1.6); ctx.lineTo(s.x + Math.cos(an + 0.6) * r * 0.7, s.y + Math.sin(an + 0.6) * r * 0.7); ctx.fill();
      const sc = b.scars.find(z => z.i === i && !z.dead);
      if (sc) { ctx.strokeStyle = b.glowOn ? '#ffb070' : '#6a3a2a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s.x - r * 0.5, s.y - r * 0.4); ctx.lineTo(s.x + r * 0.1, s.y + r * 0.1); ctx.lineTo(s.x - r * 0.1, s.y + r * 0.5); ctx.stroke(); }
    }
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); if (Math.cos(b.a) < 0) ctx.scale(1, -1);
    ctx.fillStyle = grad(-60, -50, 60, 50, [[0, '#4a3446'], [1, '#1e1220']]);
    ctx.beginPath(); ctx.ellipse(10, 0, 78, 54, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c8a07a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 16, -44); ctx.lineTo(-56 + i * 16, -100 - i * 4); ctx.lineTo(-18 + i * 16, -48); ctx.fill(); }
    const op = b.headOpen ? 0.7 : 0.2;
    ctx.fillStyle = '#0a0408'; ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(96, -24 - op * 30); ctx.lineTo(96, 30 + op * 36); ctx.fill();
    ctx.fillStyle = '#efe0c8'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(30 + i * 9, -14 - op * 22 * (i / 6)); ctx.lineTo(34 + i * 9, 6); ctx.lineTo(38 + i * 9, -14 - op * 22 * (i / 6)); ctx.fill(); }
    eyeAt(36, -22, 12, '#ff5a2a', 0);
    if (b.flash > 0) { ctx.globalAlpha = b.flash * 0.7; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(10, 0, 78, 54, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    if (b.scars.every(s => s.dead) && b.headOpen) { ctx.strokeStyle = `rgba(255,240,160,${0.5 + 0.4 * Math.sin(t * 10)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, 90, 0, TAU); ctx.stroke(); }
  };
  b.drawGlow = () => { for (const s of b.scars) { if (s.dead) continue; const g = b.segs[s.i]; glow(g.x, g.y, 70, '#ff8a3a', b.glowOn ? 0.9 : 0.25); } glow(b.x, b.y, 50, '#ff5a2a', 0.5); };
  return b;
}
const BOSS_MAKERS = { snapjaw: makeSnapjaw, moray: makeMoray, wyrm: makeWyrm, squid: makeSquid, lurker: makeLurker, leviathan: makeLeviathan };
const BOSS_HOWTO = {
  snapjaw: 'Dodge the claw slams. When a claw is stuck in the sand, bite his face.',
  moray: 'Watch which burrow bubbles. Dodge the lunge, then bite her head while she is stretched out.',
  wyrm: 'Bait its charge into a wall, then bite its head while it is dazed. Fight the current.',
  squid: 'Sever two tentacles to expose her head. Bite rapidly to escape a grab.',
  lurker: 'Only one lure is real. When red eyes open, dodge the lunge — then bite.',
  leviathan: 'Bite the glowing scars. When all three break, strike its head after a lunge.',
};

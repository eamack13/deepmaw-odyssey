'use strict';
// =====================================================================
// night.js — dark dives (docs/worlds/undertow.md §8): the same six stages with the lights out, after Lamp VII. Nothing in here
// runs in an ordinary dive: every hook asks G.night first, and the original stages, records and stars are never touched.
// =====================================================================
const NIGHTS = {
  shallows: { sub: 'nobody has turned it off, it has only stopped', trick: 'What Snapjaw drops, the floor throws back.', how: 'After a claw lands, sparks jump from the sand on both sides. Come in from above, then bite.' },
  reef: { sub: 'the city is still full, it has only stopped answering', trick: 'The Matriarch leaves something behind in every hole she has used.', how: 'A ring of shards opens from the hole she has just left. Never wait where she was.' },
  kelp: { sub: 'the forest breathes out', trick: 'The Wyrm sheds. Its wake hangs in the water and glows.', how: 'Lead it round the edges and keep the middle clean. The wake fades after a few seconds.' },
  trench: { sub: 'the last of the light, and then after that', trick: 'The Pale Mother puts your light out.', how: 'It goes for a breath or two, and she always hums first. Remember where the arms were.' },
  midnight: { sub: 'it was already dark, now it means it', trick: 'The false lights spit. The true one does not.', how: 'Watch which light never fires at you. That is the one with teeth behind it.' },
  leviathan: { sub: 'it has been waiting up', trick: 'Its scars show for half as long, and it burns when it misses.', how: 'Fire fans out where a lunge ends. Go round, not back, and strike while the scars glow.' },
};
const TWISTS = [
  { id: 'glass', n: 'Thin glass', d: 'half your hearts, twice the pearls', pay: 2 },
  { id: 'crowd', n: 'Everybody is home', d: 'far more creatures', pay: 1.7 },
  { id: 'quick', n: 'Wide awake', d: 'every creature is a third quicker', pay: 1.7 },
  { id: 'dim', n: 'Low oil', d: 'your light reaches half as far', pay: 1.6 },
  { id: 'ink', n: 'Ink in the water', d: 'the light goes out now and then, on its own', pay: 1.6 },
];
const nightToday = () => env.hooks.today();
/** the same for everybody on the same day: which stage and which twist */
function dailyDive(day = nightToday()) { const r = mulberry(day * 7919 + 31); r(); return { si: Math.floor(r() * STAGES.length) % STAGES.length, twist: TWISTS[Math.floor(r() * TWISTS.length) % TWISTS.length], day }; }
const nightOpen = () => SAVE.cleared >= STAGES.length && env.hooks.nightOpen();
const nightRec = id => (SAVE.night && SAVE.night[id]) || {};
function startNight(si, daily) { const t = daily ? dailyDive() : null; startStage(si, { night: { twist: t ? t.twist : null, day: t ? t.day : 0 } }); }

/** called by startStage once the ordinary level is built and before the swimmer is made */
function nightLevel() {
  const st = LV.st, tw = G.night.twist && G.night.twist.id, rng = mulberry(st.seed * 31 + 7 + G.night.day);
  LV.st = Object.assign({}, st, { dark: 0.95, rays: 0, sub: NIGHTS[st.id].sub, music: Object.assign({}, st.music, { id: 'n' + st.music.id, root: st.music.root - 5, bpm: Math.round(st.music.bpm * 0.84), scale: 'minor' }) });
  const roam = LV.enemies.filter(e => !e.anchored && !e.walker && !EDEF[e.type].edible), extra = [];
  const every = tw === 'crowd' ? 1 : 3;
  roam.forEach((e, i) => { if (i % every) return; const x = clamp(e.x + (rng() < 0.5 ? -1 : 1) * (150 + rng() * 160), 700, LV.arena.x0 - 260); extra.push(makeEnemy(e.type, x, clamp(e.y + (rng() - 0.5) * 160, LV.ceilAt(x) + 60, LV.floorAt(x) - 60), {})); });
  // something with a lamp of its own every so often, so that there is always somewhere to swim to
  for (let x = 900 + rng() * 300; x < LV.arena.x0 - 500; x += 1100 + rng() * 500) { const y = LV.midAt(x) + (rng() - 0.5) * LV.gapAt(x) * 0.4; for (let k = 0; k < 4; k++) extra.push(makeEnemy('lantern', x + k * 26, y + (k % 2) * 24, { home: { x, y } })); }
  LV.enemies.push(...extra);
  for (const e of LV.enemies) { e.hp *= 1.25; e.maxHp *= 1.25; }
  LV.hints = [];
}
function nightSwimmer() { const tw = G.night.twist && G.night.twist.id; if (tw === 'glass') { PL.maxHp = Math.max(4, Math.ceil(PL.maxHp / 2)); PL.hp = PL.maxHp; } G.night.out = 0; G.night.nextOut = 9; G.night.tick = 0; G.night.mem = {}; }
/** how fast the creatures live */
const nightPace = () => (G.night ? (G.night.twist && G.night.twist.id === 'quick' ? 1.45 : 1.14) : 1);
/** how far your own light reaches, 0..1 */
function nightLight() { const N = G.night, tw = N.twist && N.twist.id; const o = clamp(N.out, 0, 1); return (tw === 'dim' ? 0.62 : 1.05) * (1 - 0.72 * Math.min(1, o * 3)); }
const spark = (x, y, a, v, o = {}) => G.projs.push(Object.assign({ kind: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, dmg: 1, life: 2.4 }, o));
function nightTick(dt) {
  const N = G.night, b = G.boss, m = N.mem, fair = b && !G.bossIntro && !b.dying && !b.dead; N.tick += dt; if (N.out > 0) N.out = Math.max(0, N.out - dt);
  if (N.warn > 0) { N.warn -= dt; if (N.warn <= 0) { N.out = 2.1; SFX.crack(); G.flash = 0.25; G.flashCol = '#000000'; } }
  const dim = () => { N.warn = 0.9; tone(98, 0.9, 'sine', 0.09, 1.02, 0, 500); };
  if (N.twist && N.twist.id === 'ink' && !fair && N.tick > N.nextOut) { N.nextOut = N.tick + 10 + (N.tick % 5); dim(); }
  if (!fair) return;
  const id = LV.st.id, A = b.A;
  if (id === 'shallows') b.claws.forEach((c, i) => { if (c.state === 'stuck' && m['c' + i] !== 'stuck') for (let k = 0; k < 4; k++) { const s = k % 2 ? 1 : -1; spark(c.x + s * 40, A.bot - 40, -Math.PI / 2 + s * (0.35 + 0.3 * (k >> 1)), 330 + 60 * (k >> 1), { life: 1.7, update: (q, d) => { q.x += q.vx * d; q.y += q.vy * d; q.vy += 420 * d; } }); } m['c' + i] = c.state; });
  else if (id === 'reef') { if (m.hole && b.hole !== m.hole) { const h = m.hole; m.rings = (m.rings || []).concat({ x: h.x, y: h.y, a: h.dir, t: 0.55 }); SFX.telegraph(); } m.hole = b.hole; for (const r of m.rings || []) { r.t -= dt; if (Math.random() < 0.5) part(r.x, r.y + Math.sin(r.a) * 20, rand(-60, 60), Math.sin(r.a) * rand(40, 120), 0.5, 4, 'dot', '#ff9ab8'); if (r.t <= 0) for (let i = -2; i <= 2; i++) G.projs.push({ kind: 'shard', x: r.x, y: r.y + Math.sin(r.a) * 44, vx: Math.cos(r.a + i * 0.42) * 260, vy: Math.sin(r.a + i * 0.42) * 260, r: 10, dmg: 1, life: 2.2 }); } m.rings = (m.rings || []).filter(r => r.t > 0); }
  else if (id === 'kelp') { m.t = (m.t || 0) - dt; if (m.t <= 0) { m.t = b.phase === 2 ? 0.34 : 0.46; const s = b.segs[b.segs.length - 1]; if (hyp(s.x - PL.x, s.y - PL.y) > 90) G.projs.push({ kind: 'spore', x: s.x, y: s.y, vx: 0, vy: 0, r: 10, dmg: 1, life: 4.2 }); } }
  else if (id === 'trench') { m.t = (m.t ?? 7) - dt; if (m.t <= 0) { m.t = b.phase === 2 ? 7.5 : 10; dim(); } }
  else if (id === 'midnight') { m.t = (m.t ?? 2.5) - dt; if (m.t <= 0 && b.state === 'idle') { m.t = b.phase === 2 ? 1.5 : 2.1; const f = b.lures.filter(l => !l.real && !l.dead); if (f.length) { const l = f[(m.n = (m.n || 0) + 1) % f.length], a = Math.atan2(PL.y - l.y, PL.x - l.x); if (hyp(PL.x - l.x, PL.y - l.y) > 130) { SFX.telegraph(); G.projs.push({ kind: 'spore', x: l.x, y: l.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 11, dmg: 1, life: 3 }); } } } }
  else if (id === 'leviathan') { b.glowOn = (b.t % 5) < 2; const s = b.state === 'lunge' ? b.sub : 0; if (s === 3 && m.s === 2) { const a = Math.atan2(PL.y - b.y, PL.x - b.x); for (let i = -2; i <= 2; i++) spark(b.x, b.y, a + i * 0.34, 250, { r: 11, life: 2.6 }); SFX.roar(); } m.s = s; }
}
/** lights in the water that an ordinary dive does not need */
function nightLights(L) {
  L[0].r *= nightLight(); if (L[1] && L[1].r === 110) L[1].r *= nightLight();
  for (const q of G.projs) if (!q.dead) L.push({ x: q.x, y: q.y, r: 62, a: 0.9 });
  for (const r of (G.night.mem && G.night.mem.rings) || []) L.push({ x: r.x, y: r.y, r: 120, a: 0.9 });
  const b = G.boss; if (!b || b.dead) return; const id = LV.st.id, tele = (b.claws && b.claws.some(c => c.state === 'raise')) || (b.sub === 1 && (b.state === 'charge' || b.state === 'lunge'));
  if (id === 'shallows') { L.push({ x: b.x, y: b.y - 40, r: tele ? 260 : 190, a: 0.9 }); for (const c of b.claws) L.push({ x: c.x, y: c.y, r: c.state === 'raise' ? 170 : 110, a: 0.9 }); }
  else if (id === 'reef') { for (const h of b.holes) L.push({ x: h.x, y: h.y, r: b.hole === h ? 200 : 80, a: 0.8 }); if (b.hole) L.push({ x: b.hx, y: b.hy, r: 170, a: 0.95 }); }
  else if (id === 'kelp') { L.push({ x: b.x, y: b.y, r: tele ? 230 : 160, a: 0.95 }); for (let i = 4; i < b.segs.length; i += 5) L.push({ x: b.segs[i].x, y: b.segs[i].y, r: 80, a: 0.6 }); }
  else if (id === 'trench') { L.push({ x: b.x, y: b.y, r: b.exposed > 0 ? 260 : 170, a: 0.9 }); for (const t of b.tents) if (t.tip) L.push({ x: t.tip.x, y: t.tip.y, r: t.state.endsWith('Tele') ? 200 : 95, a: 0.85 }); }
}
/** the end of a dark dive: its own records, its own purse */
function finishNight() {
  const N = G.night, id = LV.st.id, clean = !PL.hitThisBoss, all = SAVE.night = SAVE.night || {}, rec = all[id] = all[id] || {}, first = !rec.clear;
  const rows = [{ k: 'Pearls, twice over', v: G.run.pearls * 2 }, { k: first ? 'First time down in the dark' : 'Keeper put back to sleep', v: Math.round(LV.st.reward * (first ? 1.5 : 0.6)) }];
  if (clean) rows.push({ k: 'Not a mark from the keeper', v: 60 });
  if (N.twist) { const sum = rows.reduce((a, r) => a + r.v, 0), d = SAVE.daily = SAVE.daily || { day: 0, streak: 0, n: 0 }; rows.push({ k: N.twist.n, v: Math.round(sum * (N.twist.pay - 1)) }); if (d.day !== N.day) { d.streak = d.day === N.day - 1 ? d.streak + 1 : 1; d.day = N.day; d.n++; rows.push({ k: d.streak > 1 ? `Today’s dive, ${d.streak} days together` : 'Today’s dive', v: 80 + Math.min(6, d.streak - 1) * 20 }); } }
  const total = rows.reduce((a, r) => a + r.v, 0); SAVE.pearls += total; SAVE.stats.pearls += G.run.pearls;
  rec.clear = true; if (clean) rec.clean = true; if (!rec.best || G.run.time < rec.best) rec.best = G.run.time;
  G.pendingEvolve = 0; G.firstClear = false; persist();
  G.results = { t: 0, rows, stars: 1 + (clean ? 1 : 0) + (G.run.hits <= 3 ? 1 : 0), time: G.run.time, night: true }; G.state = 'results'; env.hooks.onNight(id, clean);
}
/** the map's own switch, and the two panels it changes */
function nightMapUnder() { if (G.dark && nightOpen()) { ctx.fillStyle = 'rgba(2,3,12,0.72)'; ctx.fillRect(0, 0, V.w, V.h); } }
function nightMapPanel(px, py, pw, ph) {
  const i = G.mapSel, s = STAGES[i], N = NIGHTS[s.id], r = nightRec(s.id), by = py + ph - 80;
  panel(px, py, pw, ph, 'rgba(6,8,22,0.97)', 'rgba(190,200,255,0.3)');
  txt('DARK DIVE', px + 26, py + 32, 13, '#c9d2ff', 'left', FONT_U, 800); txt(s.name, px + 26, py + 66, 32, '#f2f4ff', 'left', FONT_T, 800); txt(N.sub, px + 26, py + 98, 15, 'rgba(210,216,250,0.75)', 'left', FONT_T, 500);
  let y = wrap('The same water with the lights out. More of everything lives in it, and it is quicker than you remember.', px + 26, py + 136, pw - 52, 16, '#e6eaff');
  txt(s.bossName, px + 26, y + 20, 15, '#ffd6a0', 'left', FONT_U, 700); y = wrap(N.trick, px + 26, y + 46, pw - 52, 15.5, '#f4e6d0'); if (r.clear || G.nightTried === s.id) y = wrap(N.how, px + 26, y + 8, pw - 52, 13.5, 'rgba(210,216,250,0.7)');
  txt(`${r.clear ? '☾ done' : '☾ not yet'}     ${r.clean ? '☾ without a mark' : '☾ keeper without a mark'}${r.best ? '     best ' + fmtTime(r.best) : ''}`, px + 26, y + 18, 13, 'rgba(220,214,255,0.8)');
  if (button(px + 26, by, Math.min(250, pw - 52), 54, r.clear ? 'Go down again' : 'Go down in the dark', { primary: true, key: 'confirm', size: 18 })) startNight(i, false);
  const d = dailyDive(), dn = SAVE.daily && SAVE.daily.day === d.day, dy = by - 74; ctx.strokeStyle = 'rgba(200,206,255,0.2)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px + 26, dy - 28); ctx.lineTo(px + pw - 26, dy - 28); ctx.stroke();
  txt(`Today: ${STAGES[d.si].name}, ${d.twist.n.toLowerCase()}`, px + 26, dy - 4, 15, '#f2f4ff', 'left', FONT_U, 700); txt(dn ? `done${SAVE.daily.streak > 1 ? `, ${SAVE.daily.streak} days together` : ''}` : d.twist.d, px + 26, dy + 18, 13, dn ? '#ffd06a' : 'rgba(210,216,250,0.7)');
  if (button(px + pw - 176, dy - 20, 150, 42, dn ? 'Again' : 'Today’s dive', { size: 15 })) startNight(d.si, true);
}
function nightMapSwitch() { if (!nightOpen()) return; if (button(40, V.h - 108, 190, 38, G.dark ? '☾  Lights: out' : '☾  Lights: on', { size: 14, primary: !!G.dark })) { G.dark = !G.dark; SFX.click(); tone(G.dark ? 110 : 330, 0.4, 'sine', 0.06, G.dark ? 0.5 : 1.5); } if (!SAVE.daily && !G.dark) txt('new: the same dives, in the dark', 242, V.h - 88, 13, '#ffd06a', 'left', FONT_U, 700, 0.6 + 0.4 * Math.sin(G.t * 4)); }

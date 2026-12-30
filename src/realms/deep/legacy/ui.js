'use strict';
// =====================================================================
// ui.js — menus and HUD: title, map, shop, results, evolution, death,
// pause, boss intro, toasts, feats.
// =====================================================================
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function txt(s, x, y, size, col, align = 'left', font = FONT_U, weight = 500, alpha = 1) { ctx.globalAlpha = alpha; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.globalAlpha = 1; }
function wrap(s, x, y, maxW, size, col, lh = 1.4, align = 'left', weight = 400) {
  ctx.font = `${weight} ${size}px ${FONT_U}`; const words = s.split(' '); let line = '', yy = y;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { txt(line, x, yy, size, col, align, FONT_U, weight); line = w; yy += size * lh; } else line = t; }
  if (line) txt(line, x, yy, size, col, align, FONT_U, weight); return yy + size * lh;
}
function panel(x, y, w, h, fill = 'rgba(6,22,38,0.88)', stroke = 'rgba(160,220,255,0.25)', r = 16) { rr(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
const UIK = { focus: 0 };
function button(x, y, w, h, label, o = {}) {
  const hov = hover(x, y, w, h) && !o.disabled;
  const col = o.disabled ? 'rgba(120,140,160,0.25)' : o.primary ? (hov ? '#ffd06a' : '#ffc14a') : (hov ? 'rgba(120,200,240,0.35)' : 'rgba(120,200,240,0.18)');
  ctx.save(); if (hov) { ctx.shadowColor = o.primary ? 'rgba(255,200,80,0.6)' : 'rgba(120,220,255,0.4)'; ctx.shadowBlur = 18; }
  rr(x, y, w, h, Math.min(14, h / 2)); ctx.fillStyle = col; ctx.fill(); ctx.restore();
  if (!o.primary) { rr(x, y, w, h, Math.min(14, h / 2)); ctx.strokeStyle = o.disabled ? 'rgba(160,180,200,0.2)' : 'rgba(160,220,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke(); }
  const tc = o.disabled ? 'rgba(200,215,230,0.45)' : o.primary ? '#1a1206' : '#eaf7ff';
  if (o.icon) { drawIcon(o.icon, x + 24, y + h / 2, h * 0.5, tc); txt(label, x + w / 2 + 12, y + h / 2 + 1, o.size || 17, tc, 'center', FONT_U, 700); }
  else { let z = o.size || 17; ctx.font = `700 ${z}px ${FONT_U}`; const lw = ctx.measureText(label).width; if (lw > w - 14) z *= (w - 14) / lw; txt(label, x + w / 2, y + h / 2 + 1, z, tc, 'center', FONT_U, 700); } // never wider than the button
  if (o.disabled) return false;
  const c = clickIn(x, y, w, h) || (o.key && hit(o.key));
  if (c) SFX.click();
  return c;
}
function pearlCount(x, y, n, size = 22, align = 'left') {
  ctx.font = `800 ${size}px ${FONT_T}`; const w = ctx.measureText(fmt(n)).width;
  const ix = align === 'right' ? x - w - size * 0.9 : x;
  drawPearl(ix + size * 0.4, y, size * 0.36); txt(fmt(n), ix + size * 0.95, y + 1, size, '#fff4d6', 'left', FONT_T, 800);
}
// ---------------- toasts & hints ----------------
const TOASTS = [];
function showToast(s, col = '#fff4d6') { const same = TOASTS.find((q) => q.s === s); if (same) { same.t = Math.max(same.t, 2.9); return; } TOASTS.push({ s, col, t: 3.2 }); if (TOASTS.length > 3) TOASTS.shift(); }
/** the box the messages fill at the top of the screen just now ({ w: 0 } when there are none) */
function toastBox() { ctx.font = `600 17px ${FONT_U}`; return { w: TOASTS.reduce((m, t) => Math.max(m, ctx.measureText(t.s).width + 36), 0), bottom: 118 - 18 + TOASTS.length * 44 }; }
const toastOnce = {}; function showToastOnce(k, s) { if (toastOnce[k]) return; toastOnce[k] = true; showToast(s); }
function drawToasts(dt, low = false) {
  let y = low ? V.h - 26 : 118;
  for (const t of low ? TOASTS.slice(0, 1) : TOASTS) { t.t -= dt; const a = Math.min(1, t.t * 2, (3.2 - t.t) * 5); ctx.font = `600 17px ${FONT_U}`; const w = ctx.measureText(t.s).width + 36; ctx.globalAlpha = a; panel(V.w / 2 - w / 2, y - 18, w, 36, 'rgba(4,16,28,0.85)', 'rgba(255,230,160,0.35)', 18); txt(t.s, V.w / 2, y, 17, t.col, 'center', FONT_U, 600, a); ctx.globalAlpha = 1; y += 44; }
  for (let i = TOASTS.length - 1; i >= 0; i--) if (TOASTS[i].t <= 0) TOASTS.splice(i, 1);
}

// ---------------- upgrade catalogue ----------------
const UPGRADES = [
  { k: 'fins', n: 'Fins', icon: 'fins', col: '#7fe0ff', cost: [30, 80, 180, 380, 700], desc: 'Swim faster and turn sharper.', eff: t => `Speed ${Math.round(100 + 11 * t)}% → ${Math.round(100 + 11 * (t + 1))}%` },
  { k: 'jaws', n: 'Jaws', icon: 'jaws', col: '#ffd27f', cost: [35, 90, 200, 420, 760], desc: 'Bigger teeth: every bite hits harder and reaches further.', eff: t => `Bite ×${(1 + 0.45 * t).toFixed(2)} → ×${(1 + 0.45 * (t + 1)).toFixed(2)}` },
  { k: 'scales', n: 'Scales', icon: 'scales', col: '#ff8a9a', cost: [40, 100, 220, 450, 800], desc: 'Tougher hide. One more heart per tier.', eff: t => `Hearts +${t} → +${t + 1}` },
  { k: 'burst', n: 'Burst Fin', icon: 'burst', col: '#a8ffcf', cost: [45, 90, 190, 400, 720], desc: 'A dash (SHIFT / right-click) that makes you briefly untouchable. Upgrades recharge it faster.', eff: t => t === 0 ? 'Unlocks the dash' : `Recharge ${(2 - 0.28 * (t - 1)).toFixed(1)}s → ${(2 - 0.28 * t).toFixed(1)}s` },
  { k: 'lure', n: 'Pearl Lure', icon: 'lure', col: '#e8f4ff', cost: [20, 60, 140, 300, 560], desc: 'Pearls drift to you from further away.', eff: t => `Pull ${45 + 50 * t} → ${45 + 50 * (t + 1)}` },
];
const ABILITIES = [
  { k: 'ironjaw', n: 'Iron Jaw', icon: 'ironjaw', col: '#c9d3de', cost: 140, need: 1, desc: 'A jaw of living iron. Breaks cracked rock and geodes, cracks armoured shells, and lets you bite urchins.', tag: 'Opens secrets in every stage' },
  { k: 'rudder', n: 'Rudder Fin', icon: 'rudder', col: '#8ff0c8', cost: 200, need: 2, desc: 'A powerful tail that holds steady in torrents. Required to pass the Kelp Cathedral.', tag: 'Swim against strong currents' },
  { k: 'glow', n: 'Glow Gland', icon: 'glow', col: '#fff09a', cost: 240, need: 3, desc: 'A living lantern. Doubles how far you can see in the dark.', tag: 'Light in the deep' },
  { k: 'sonar', n: 'Sonar', icon: 'sonar', col: '#8fffe0', cost: 320, need: 3, desc: 'Press Q to send a pulse that reveals hidden relics and creatures for a few seconds — even the Lurker.', tag: 'Reveal what hides' },
  { k: 'shock', n: 'Shock Organ', icon: 'shock', col: '#9fe4ff', cost: 480, need: 4, desc: 'Press E to release an electric burst that stuns and damages everything around you.', tag: 'Area attack' },
];
const tierCap = () => Math.min(5, 1 + SAVE.cleared);
function stageName(i) { return STAGES[i] ? STAGES[i].name : ''; }

// ---------------- feats ----------------
const FEATS = [
  { id: 'firstbite', n: 'First Bite', d: 'Eat your first fish', r: 5, test: () => SAVE.stats.eaten >= 1 },
  { id: 'glutton', n: 'Glutton', d: 'Eat 100 small fish', r: 60, test: () => SAVE.stats.eaten >= 100 },
  { id: 'hunter', n: 'Hunter', d: 'Defeat 50 creatures', r: 50, test: () => SAVE.stats.kills >= 50 },
  { id: 'apex', n: 'Apex', d: 'Defeat 300 creatures', r: 150, test: () => SAVE.stats.kills >= 300 },
  { id: 'mason', n: 'Stonebreaker', d: 'Break 12 cracked rocks', r: 60, test: () => SAVE.stats.rocks >= 12 },
  { id: 'relic6', n: 'Relic Hunter', d: 'Find 6 relics', r: 80, test: () => totalRelics() >= 6 },
  { id: 'relic18', n: 'Archivist', d: 'Find all 18 relics', r: 300, test: () => totalRelics() >= 18 },
  { id: 'flawless', n: 'Untouchable', d: 'Defeat a boss without being hit', r: 100, test: () => !!SAVE.feats._flawless },
  { id: 'rich', n: 'Pearl Diver', d: 'Collect 1,500 pearls in total', r: 60, test: () => SAVE.stats.pearls >= 1500 },
  { id: 'evo2', n: 'Changing Tides', d: 'Evolve twice', r: 40, test: () => SAVE.form >= 2 },
  { id: 'dark', n: 'Born in the Dark', d: 'Clear Midnight Hollow without the Glow Gland', r: 120, test: () => !!SAVE.feats._dark },
  { id: 'end', n: 'First and Last', d: 'Defeat the Leviathan', r: 200, test: () => SAVE.cleared >= 6 },
];
function totalRelics() { let n = 0; for (const k in SAVE.relics) n += (SAVE.relics[k] || []).filter(Boolean).length; return n; }
function checkFeats() {
  for (const f of FEATS) if (!SAVE.feats[f.id] && f.test()) { SAVE.feats[f.id] = true; SAVE.pearls += f.r; showToast(`Feat: ${f.n}  +${f.r} pearls`, '#ffe28a'); SFX.relic(); persist(); }
}
function starsFor(i) { const s = STAGES[i], st = SAVE.stars[s.id] || {}; return (st.clear ? 1 : 0) + (st.relics ? 1 : 0) + (st.flawless ? 1 : 0); }

// ---------------- shared animated backdrop for menus ----------------
function menuBackdrop(t, depth = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, V.h);
  g.addColorStop(0, mix('#4fbfcf', '#0b1a3a', depth)); g.addColorStop(1, mix('#0d3d5e', '#02040c', depth));
  ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) { const bx = (i * 330 + t * 12) % (V.w + 400) - 200; const gr = ctx.createLinearGradient(0, 0, 0, V.h); gr.addColorStop(0, `rgba(220,255,250,${0.07 * (1 - depth)})`); gr.addColorStop(1, 'rgba(220,255,250,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 90, 0); ctx.lineTo(bx + 300, V.h); ctx.lineTo(bx + 140, V.h); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(220,245,255,0.35)';
  for (let i = 0; i < 60; i++) { const x = (i * 197 + t * (8 + i % 5 * 3)) % V.w, y = (i * 131 - t * (10 + i % 4 * 4)) % V.h; ctx.fillRect(x, (y + V.h) % V.h, 1.5, 1.5); }
}
function heroPreview(x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6) * 6); ctx.rotate(Math.sin(t * 0.8) * 0.06); if (o.flip) ctx.scale(-1, 1);
  if (o.silhouette) { ctx.filter = 'brightness(0) invert(1)'; }
  drawHero(s, { form: o.form ?? SAVE.form, phase: t * 7, speed01: 0.5, bite: o.bite || 0, up: o.up || SAVE.up, ab: o.ab || SAVE.ab, flash: o.flash || 0 });
  ctx.filter = 'none'; ctx.restore();
}

// ---------------- TITLE ----------------
function drawTitle(t) {
  menuBackdrop(t, 0.1);
  heroPreview(V.w / 2 + Math.sin(t * 0.5) * 220, V.h * 0.62, 34, t, { flip: Math.cos(t * 0.5) < 0 });
  txt('DEEPMAW', V.w / 2, V.h * 0.26, Math.min(130, V.w * 0.12), '#f2fbff', 'center', FONT_T, 800);
  // ODYSSEY: a planted hint. Every ~17s the subtitle glitches for two frames.
  const glitch = (t % 17) > 16.92;
  txt(glitch ? `session ${String(env.hooks.sessionNumber()).padStart(4, '0')} — restoring` : 'a deep-sea expedition', V.w / 2 + (glitch ? 3 : 0), V.h * 0.26 + 70, 20, glitch ? 'rgba(255,120,140,0.9)' : 'rgba(225,245,255,0.85)', 'center', glitch ? '"IBM Plex Mono", monospace' : FONT_T, 500);
  const has = SAVE.stats.runs > 0;
  if (button(V.w / 2 - 130, V.h * 0.78, 260, 56, has ? 'Continue' : 'Begin', { primary: true, key: 'confirm', size: 20 })) { if (SAVE.cleared >= STAGES.length && !env.hooks.revealed()) { G.state = 'ending'; G.endT = 0; musicSet(MOODS.menu); } else { G.state = 'map'; G.mapSel = Math.min(SAVE.cleared, STAGES.length - 1); musicSet(MOODS.menu); } }
  if (has && button(V.w / 2 - 90, V.h * 0.78 + 70, 180, 40, 'New game', { size: 15 })) { if (G.confirmNew) { env.hooks.onNewGame(); G.confirmNew = false; showToast('A new ocean awaits'); } else { G.confirmNew = true; showToast('Click New game again to erase your progress'); } }
  txt('WASD / arrows or mouse: swim   ·   SPACE / click: bite (hold to charge a lunge)   ·   SHIFT / right-click: dash', V.w / 2, V.h - 24, 13, 'rgba(210,235,255,0.6)', 'center');
  if (button(V.w - 150, 16, 134, 34, 'Save codes', { size: 13 })) env.hooks.openSaveCodes();
}

// ---------------- MAP ----------------
const NODE = i => { const w = Math.min(V.w * 0.52, 640), x0 = 40; return [x0 + w * (i % 2 ? 0.66 : 0.3), 130 + i * (V.h - (SAVE.cleared >= 6 ? 268 : 230)) / (STAGES.length - 1)]; };
function drawMap(t) {
  menuBackdrop(t, 0.2); nightMapUnder();
  // the descent: a winding route
  const g = ctx.createLinearGradient(0, 0, 0, V.h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,10,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
  ctx.strokeStyle = 'rgba(200,240,255,0.25)'; ctx.lineWidth = 4; ctx.setLineDash([2, 12]); ctx.lineCap = 'round'; ctx.beginPath();
  STAGES.forEach((s, i) => { const [x, y] = NODE(i); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]);
  txt('THE DESCENT', 40, 52, 30, '#f2fbff', 'left', FONT_T, 800);
  txt(`${HERO_FORMS[SAVE.form].name}  ·  ${totalRelics()}/18 relics  ·  ${STAGES.reduce((a, s, i) => a + starsFor(i), 0)}/18 stars`, 40, 84, 14, 'rgba(210,235,255,0.7)');
  pearlCount(V.w - 40, 48, SAVE.pearls, 28, 'right');
  STAGES.forEach((s, i) => {
    const [x, y] = NODE(i), unlocked = i <= SAVE.cleared, sel = G.mapSel === i, cleared = i < SAVE.cleared;
    const hov = hover(x - 38, y - 38, 76, 76);
    if (clickIn(x - 40, y - 40, 80, 80) && unlocked) { G.mapSel = i; SFX.click(); }
    ctx.save();
    if (sel) { ctx.shadowColor = s.pal.top; ctx.shadowBlur = 30; }
    ctx.beginPath(); ctx.arc(x, y, sel ? 40 : 34, 0, TAU);
    ctx.fillStyle = unlocked ? grad(x, y - 40, x, y + 40, [[0, s.pal.top], [1, s.pal.bot]]) : '#16202c'; ctx.fill(); ctx.restore();
    ctx.lineWidth = sel ? 4 : 2.5; ctx.strokeStyle = cleared ? '#ffd06a' : unlocked ? 'rgba(220,245,255,0.8)' : 'rgba(120,140,160,0.4)'; ctx.beginPath(); ctx.arc(x, y, sel ? 40 : 34, 0, TAU); ctx.stroke();
    if (unlocked) txt(String(i + 1), x, y + 1, 26, '#ffffff', 'center', FONT_T, 800); else drawIcon('lock', x, y, 28, 'rgba(160,180,200,0.6)');
    if (G.dark && nightOpen()) txt(nightRec(s.id).clean ? '☾☾' : nightRec(s.id).clear ? '☾' : '·', x, y + 52, 16, '#dfe4ff', 'center');
    else if (cleared || unlocked) for (let k = 0; k < 3; k++) { const on = k < starsFor(i); txt('★', x - 18 + k * 18, y + 52, 16, on ? '#ffd06a' : 'rgba(255,255,255,0.2)', 'center'); }
    txt(unlocked ? s.name : '???', x + (i % 2 ? -56 : 56), y, 16, unlocked ? '#eaf7ff' : 'rgba(160,180,200,0.5)', i % 2 ? 'right' : 'left', FONT_U, 600);
    if (i === SAVE.cleared && unlocked && i < STAGES.length) txt('NEW', x, y - 52, 12, '#ffd06a', 'center', FONT_U, 800, 0.6 + 0.4 * Math.sin(t * 4));
    if (hov && unlocked) cv.style.cursor = 'pointer';
  });
  // the hero swims beside the selected node
  { const [x, y] = NODE(G.mapSel); heroPreview(x + (G.mapSel % 2 ? -110 : 110) + Math.sin(t) * 10, y - 46, 14, t, { flip: G.mapSel % 2 === 1 }); }
  // detail panel
  const px = Math.min(V.w * 0.56, 700) + 20, pw = V.w - px - 30, py = 120, ph = V.h - 150;
  if (G.dark && nightOpen()) nightMapPanel(px, py, pw, ph); else {
  panel(px, py, pw, ph);
  const s = STAGES[G.mapSel], i = G.mapSel, sid = s.id;
  txt(`STAGE ${i + 1}`, px + 26, py + 32, 13, i < 3 ? rgba(s.pal.top, 1) : s.pal.edge, 'left', FONT_U, 800);
  txt(s.name, px + 26, py + 66, 32, '#f2fbff', 'left', FONT_T, 800);
  txt(s.sub, px + 26, py + 98, 15, 'rgba(210,235,255,0.75)', 'left', FONT_T, 500);
  let y = wrap(s.objective, px + 26, py + 136, pw - 52, 16, '#eaf7ff');
  const seen = SAVE.stars[sid] && SAVE.stars[sid].seenBoss;
  txt('Boss', px + 26, y + 16, 12, 'rgba(210,235,255,0.55)', 'left', FONT_U, 700);
  txt(seen || i < SAVE.cleared ? `${s.bossName} — ${s.bossTitle}` : '??? — something waits at the end', px + 80, y + 16, 15, '#ffd6a0', 'left', FONT_U, 600);
  if (seen) y = wrap(BOSS_HOWTO[s.boss], px + 80, y + 42, pw - 110, 13.5, 'rgba(210,235,255,0.7)') - 6; else y += 30;
  txt('Creatures', px + 26, y + 22, 12, 'rgba(210,235,255,0.55)', 'left', FONT_U, 700);
  s.roster.forEach((k, j) => { ctx.save(); ctx.translate(px + 128 + j * 56, y + 24); const e = { r: 11, t: t + j, flash: 0, vx: 0, inflate: 0, ext: 0, vis: 1, tele: 0, state: 'idle', seed: 1 }; if (k === 'eel') { e.ext = 0.35; e.r = 8; ctx.rotate(-0.3); } ART[k === 'pike' ? 'barracuda' : k](k === 'pike' ? Object.assign(e, { variant: 'pike', r: 7 }) : k === 'barracuda' ? Object.assign(e, { r: 7 }) : e); ctx.restore(); });
  y += 56;
  txt('Relics', px + 26, y + 10, 12, 'rgba(210,235,255,0.55)', 'left', FONT_U, 700);
  const rel = SAVE.relics[sid] || [];
  for (let k = 0; k < 3; k++) { if (rel[k]) drawRelic(px + 104 + k * 40, y + 10, 12, t + k); else { ctx.strokeStyle = 'rgba(255,220,160,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(px + 104 + k * 40, y + 10, 12, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
  if (SAVE.best[sid]) txt(`best clear ${fmtTime(SAVE.best[sid])}`, px + pw - 26, y + 10, 13, 'rgba(210,235,255,0.6)', 'right');
  const st = SAVE.stars[sid] || {};
  txt(`★ clear ${st.clear ? '✓' : ''}    ★ all relics ${st.relics ? '✓' : ''}    ★ boss without a scratch ${st.flawless ? '✓' : ''}`, px + 26, y + 46, 13, 'rgba(255,220,140,0.75)');
  // requirement
  const req = s.requires && !SAVE.ab[s.requires];
  const by = py + ph - 80;
  if (req) { const ab = ABILITIES.find(a => a.k === s.requires); txt(`Requires ${ab.n} — the current near the end is too strong without it.`, px + 26, by - 26, 14, '#ff9a8a', 'left', FONT_U, 600); }
  if (button(px + 26, by, Math.min(220, pw * 0.48), 54, i < SAVE.cleared ? 'Dive again' : 'Dive', { primary: true, disabled: req, key: 'confirm', size: 20 })) { startStage(i); }
  const sx = px + 26 + Math.min(220, pw * 0.48) + 14;
  if (button(sx, by, Math.min(170, pw - (sx - px) - 26), 54, 'Shop', { icon: 'jaws', size: 18 })) { G.state = 'shop'; musicSet(MOODS.shop); SAVE.seenShop = true; }
  if (!SAVE.seenShop && SAVE.pearls >= 20) txt('You have pearls to spend — visit the shop!', px + pw - 26, by - 18, 13, '#ffd06a', 'right', FONT_U, 700, 0.6 + 0.4 * Math.sin(t * 4));
  }
  nightMapSwitch();
  // logbook / settings
  if (button(40, V.h - 60, 140, 38, 'Logbook', { size: 15 })) G.logbook = !G.logbook;
  // ODYSSEY: after the Reveal the Deep is one world among many; surface back to the Nexus from here.
  if (env.hooks.revealed() && button(SAVE.cleared >= 6 ? 430 : 190, V.h - 60, 210, 38, '↑  Surface to the Nexus', { size: 14, primary: true })) env.hooks.onToNexus();
  if (button(V.w - 290, 74, 120, 32, 'Save codes', { size: 13 })) env.hooks.openSaveCodes();
  if (SAVE.cleared >= 6) { if (button(190, V.h - 60, 230, 38, SAVE.hard ? 'Abyssal Tides: ON' : 'Abyssal Tides: off', { size: 14 })) { SAVE.hard = !SAVE.hard; persist(); showToast(SAVE.hard ? 'Abyssal Tides: tougher creatures, 1.5× pearls' : 'Abyssal Tides off'); } }
  if (button(V.w - 160, 74, 120, 32, SAVE.muted ? 'Sound: off' : 'Sound: on', { size: 13 })) setMuted(!SAVE.muted);
  if (G.logbook) drawLogbook(t);
  // keyboard selection
  if (hit('up') || hit('left')) G.mapSel = Math.max(0, G.mapSel - 1);
  if ((hit('down') || hit('right')) && G.mapSel < SAVE.cleared && G.mapSel < STAGES.length - 1) G.mapSel++;
}
/** one line, made smaller when it would run past `w` */
function fitTxt(s, x, y, w, size, col, font) { ctx.font = `500 ${size}px ${font}`; txt(s, x, y, Math.min(size, size * w / ctx.measureText(s).width), col, 'left', font, 500); }
function drawLogbook(t) {
  const w = Math.min(620, V.w - 80), h = Math.min(560, V.h - 80), x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
  ctx.fillStyle = 'rgba(0,6,14,0.6)'; ctx.fillRect(0, 0, V.w, V.h); panel(x, y, w, h, 'rgba(8,26,44,0.97)');
  txt('Logbook', x + 28, y + 38, 28, '#f2fbff', 'left', FONT_T, 800);
  txt(`entry ${String(env.hooks.sessionNumber()).padStart(4, '0')}`, x + w - 30, y + 38, 12, 'rgba(210,235,255,0.35)', 'right', '"IBM Plex Mono", monospace', 400);
  const S = SAVE.stats;
  fitTxt(`${fmt(S.eaten)} fish eaten · ${fmt(S.kills)} creatures defeated · ${fmt(S.rocks)} rocks broken · ${fmt(S.pearls)} pearls collected · ${S.deaths} deaths`, x + 28, y + 72, w - 56, 13, 'rgba(210,235,255,0.7)', FONT_U);
  FEATS.forEach((f, i) => { const yy = y + 110 + i * Math.min(36, (h - 170) / FEATS.length); const done = SAVE.feats[f.id]; txt(done ? '★' : '☆', x + 34, yy, 18, done ? '#ffd06a' : 'rgba(255,255,255,0.3)', 'center'); txt(f.n, x + 56, yy, 15, done ? '#fff4d6' : 'rgba(220,235,250,0.75)', 'left', FONT_U, 700); txt(f.d, x + 210, yy, 13.5, 'rgba(210,235,255,0.65)'); txt('+' + f.r, x + w - 30, yy, 13, '#ffd06a', 'right', FONT_U, 600, done ? 0.4 : 1); });
  fitTxt("Field note, in a hand that is not yours: “Don't trust the light at the bottom. — D.”", x + 28, y + h - 37, w - 176, 12.5, 'rgba(255,214,160,0.7)', FONT_T);
  if (button(x + w - 130, y + h - 56, 100, 38, 'Close', { size: 15 }) || hit('pause')) G.logbook = false;
}
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------------- SHOP ----------------
function drawShop(t, dt) {
  menuBackdrop(t, 0.35);
  txt('THE GROTTO', 40, 52, 30, '#f2fbff', 'left', FONT_T, 800);
  txt('spend pearls to grow stronger', 40, 82, 14, 'rgba(210,235,255,0.7)', 'left', FONT_T, 500);
  pearlCount(V.w - 40, 48, SAVE.pearls, 28, 'right');
  // left: the creature and its stats
  const lw = Math.min(340, V.w * 0.3), lx = 30, ly = 110, lh = V.h - 140;
  panel(lx, ly, lw, lh);
  const S = heroStats();
  G.shopBounce = Math.max(0, (G.shopBounce || 0) - dt * 2);
  heroPreview(lx + lw / 2, ly + 130, 44 + G.shopBounce * 10, t, { bite: G.shopBounce > 0.5 ? 1 : 0, flash: G.shopBounce * 0.5 });
  txt(HERO_FORMS[SAVE.form].name, lx + lw / 2, ly + 236, 24, '#f2fbff', 'center', FONT_T, 800);
  const nextEvo = STAGES.findIndex((s, i) => s.evolve > SAVE.form && i >= SAVE.cleared);
  txt(nextEvo >= 0 ? `evolves after defeating ${STAGES[nextEvo].bossName}` : 'fully evolved', lx + lw / 2, ly + 262, 12.5, 'rgba(210,235,255,0.6)', 'center');
  const rows = [['Hearts', null], ['Bite', S.bite.toFixed(2)], ['Speed', Math.round(S.speed)], ['Dash', S.dash ? S.dashCd.toFixed(1) + 's recharge' : '—'], ['Pearl pull', S.magnet]];
  rows.forEach(([k, v], i) => { const yy = ly + 290 + i * 30; txt(k, lx + 24, yy, 14, 'rgba(210,235,255,0.7)'); if (k === 'Hearts') { const gap = Math.min(22, (lw - 110) / S.hearts); for (let h = 0; h < S.hearts; h++) drawHeart(lx + lw - 24 - h * gap, yy, Math.min(9, gap * 0.46), 1); } else txt(String(v), lx + lw - 24, yy, 15, '#f2fbff', 'right', FONT_U, 700); });
  const abl = ABILITIES.filter(a => SAVE.ab[a.k]); txt('Abilities', lx + 24, ly + 448, 14, 'rgba(210,235,255,0.7)');
  abl.forEach((a, i) => drawIcon(a.icon, lx + 36 + i * 44, ly + 482, 26, a.col)); if (!abl.length) txt('none yet', lx + 24, ly + 478, 13, 'rgba(210,235,255,0.4)');
  if (button(lx + 20, ly + lh - 60, lw - 40, 44, 'Back to the map', { key: 'pause', size: 16 })) { G.state = 'map'; musicSet(MOODS.menu); }
  // right: cards
  const rx = lx + lw + 24, rw = V.w - rx - 30, cg = 12, top = 112, room = V.h - 20 - top - 50, rowsOf = (n) => Math.ceil(UPGRADES.length / n) + Math.ceil(ABILITIES.length / n), high = (n) => room / rowsOf(n) - cg;
  // as many columns as the height needs: both lists are always wholly on the screen, with every card tall enough to read
  const cols = rw > 760 || high(2) < 104 ? 3 : 2, cw = (rw - cg * (cols - 1)) / cols, ch = Math.min(132, high(cols));
  let y = top; G.tip = null;
  txt('BODY', rx, y, 14, 'rgba(210,235,255,0.7)', 'left', FONT_U, 800); txt(`upgrades up to tier ${['', 'I', 'II', 'III', 'IV', 'V'][tierCap()]} available`, rx + 60, y, 12.5, 'rgba(210,235,255,0.5)'); y += 18;
  UPGRADES.forEach((u, i) => { const c = i % cols, r = Math.floor(i / cols); upgradeCard(rx + c * (cw + cg), y + r * (ch + cg), cw, ch, u, t); });
  y += Math.ceil(UPGRADES.length / cols) * (ch + cg) + 14;
  txt('ABILITIES', rx, y, 14, 'rgba(210,235,255,0.7)', 'left', FONT_U, 800); y += 18;
  ABILITIES.forEach((a, i) => { const c = i % cols, r = Math.floor(i / cols); abilityCard(rx + c * (cw + cg), y + r * (ch + cg), cw, ch, a, t); });
  if (G.tip) { const { x, y, s } = G.tip; ctx.font = `400 14px ${FONT_U}`; const w = Math.min(320, ctx.measureText(s).width + 30); const tx = clamp(x, 10, V.w - w - 10), ty = clamp(y, 10, V.h - 110); panel(tx, ty, w, 96, 'rgba(2,12,22,0.96)', 'rgba(255,230,160,0.4)', 10); wrap(s, tx + 15, ty + 22, w - 30, 14, '#eaf7ff'); }
}
function cardBase(x, y, w, h, col, state, t) {
  const hov = hover(x, y, w, h);
  ctx.save(); if (hov && state === 'buy') { ctx.shadowColor = col; ctx.shadowBlur = 22; }
  panel(x, y, w, h, state === 'locked' ? 'rgba(10,20,32,0.7)' : hov ? 'rgba(14,40,62,0.95)' : 'rgba(8,28,46,0.9)', state === 'buy' ? rgba(col, 0.75) : 'rgba(160,220,255,0.18)', 14);
  ctx.restore(); return hov;
}
function upgradeCard(x, y, w, h, u, t) {
  const tier = SAVE.up[u.k], max = tier >= 5, capped = !max && tier >= tierCap(), cost = max ? 0 : u.cost[tier], afford = SAVE.pearls >= cost;
  const state = max ? 'max' : capped ? 'locked' : afford ? 'buy' : 'poor';
  const hov = cardBase(x, y, w, h, u.col, state, t);
  drawIcon(u.icon, x + 34, y + 38, 34, state === 'locked' ? 'rgba(160,180,200,0.4)' : u.col);
  txt(u.n, x + 64, y + 28, 18, '#f2fbff', 'left', FONT_U, 700);
  for (let i = 0; i < 5; i++) { rr(x + 64 + i * 20, y + 44, 16, 6, 3); ctx.fillStyle = i < tier ? u.col : i < tierCap() ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)'; ctx.fill(); }
  if (SAVE.newShop.includes(u.k + tier) && state !== 'max') txt('NEW', x + w - 14, y + 20, 11, '#ffd06a', 'right', FONT_U, 800);
  txt(max ? 'Fully upgraded' : u.eff(tier), x + 18, y + Math.min(76, h * 0.6), 13.5, max ? 'rgba(210,235,255,0.6)' : '#bfe9ff', 'left', FONT_U, 500);
  const bh = Math.min(32, h * 0.28), by = y + h - bh - 10;
  if (max) txt('MAX', x + w - 20, by + bh / 2, 15, u.col, 'right', FONT_U, 800);
  else if (capped) txt(`Tier ${['I', 'II', 'III', 'IV', 'V'][tier]} after ${stageName(tier - 1) || 'the next stage'}`, x + 18, by + bh / 2, 12.5, 'rgba(210,235,255,0.5)');
  else { if (cardBuy(x + w - 128, by, 112, bh, cost, afford)) { SAVE.pearls -= cost; SAVE.up[u.k]++; bought(u.k + tier, x + w / 2, y + h / 2, u.col); } if (!afford) txt(`need ${fmt(cost - SAVE.pearls)} more`, x + 18, by + bh / 2, 12.5, '#ff9a8a'); }
  if (hov) G.tip = { x: x + 20, y: y + h + 6, s: u.desc };
}
function abilityCard(x, y, w, h, a, t) {
  const owned = SAVE.ab[a.k], locked = SAVE.cleared < a.need, afford = SAVE.pearls >= a.cost;
  const state = owned ? 'max' : locked ? 'locked' : afford ? 'buy' : 'poor';
  const hov = cardBase(x, y, w, h, a.col, state, t);
  drawIcon(locked ? 'lock' : a.icon, x + 34, y + h / 2 - 8, 34, locked ? 'rgba(160,180,200,0.4)' : a.col);
  txt(locked ? '???' : a.n, x + 64, y + 26, 18, locked ? 'rgba(200,215,230,0.5)' : '#f2fbff', 'left', FONT_U, 700);
  wrap(locked ? `Discovered after ${stageName(a.need - 1)}` : a.tag, x + 64, y + 48, w - 74, 12.5, locked ? 'rgba(210,235,255,0.45)' : '#bfe9ff', 1.2);
  if (!locked && !owned && SAVE.newShop.includes(a.k)) txt('NEW', x + w - 14, y + 20, 11, '#ffd06a', 'right', FONT_U, 800);
  const bh = Math.min(32, h * 0.28), by = y + h - bh - 10;
  if (owned) txt('OWNED', x + w - 20, by + bh / 2, 15, a.col, 'right', FONT_U, 800);
  else if (!locked) { if (cardBuy(x + w - 128, by, 112, bh, a.cost, afford)) { SAVE.pearls -= a.cost; SAVE.ab[a.k] = true; bought(a.k, x + w / 2, y + h / 2, a.col); } if (!afford) txt(`need ${fmt(a.cost - SAVE.pearls)} more`, x + 18, by + bh / 2, 12.5, '#ff9a8a'); }
  if (hov && !locked) G.tip = { x: x + 20, y: y + h + 6, s: a.desc };
}
function cardBuy(x, y, w, h, cost, afford) {
  const hov = hover(x, y, w, h);
  rr(x, y, w, h, 10); ctx.fillStyle = afford ? (hov ? '#ffd06a' : '#ffc14a') : 'rgba(255,255,255,0.08)'; ctx.fill();
  drawPearl(x + 20, y + h / 2, 7); txt(fmt(cost), x + w / 2 + 8, y + h / 2 + 1, 15, afford ? '#1a1206' : 'rgba(220,230,240,0.55)', 'center', FONT_U, 800);
  if (clickIn(x, y, w, h)) { if (afford) return true; SFX.nope(); }
  return false;
}
function bought(k, x, y, col) {
  SFX.buy(); G.shopBounce = 1; SAVE.newShop = SAVE.newShop.filter(q => q !== k); persist();
  for (let i = 0; i < 30; i++) { const a = rand(0, TAU), s = rand(60, 260); G.uiParts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.8, max: 0.8, col }); }
  checkFeats();
}
function drawUIParts(dt) { for (const p of G.uiParts) { p.life -= dt; p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; G.uiParts = G.uiParts.filter(p => p.life > 0); }

// ---------------- HUD ----------------
function drawHUD(dt) {
  const p = PL, R = G.run;
  // hearts
  const hearts = p.maxHp / 2;
  for (let i = 0; i < hearts; i++) { const f = clamp((p.hp - i * 2) / 2, 0, 1); drawHeart(34 + i * 30, 34, 12, f >= 1 ? 1 : f >= 0.5 ? 0.5 : 0); }
  pearlCount(22, 70, R.pearls, 20);
  // relic slots
  for (let k = 0; k < 3; k++) { const x = 30 + k * 30, y = 102; if (R.relics.includes(k) || (SAVE.relics[LV.st.id] || [])[k]) { ctx.globalAlpha = R.relics.includes(k) ? 1 : 0.35; drawRelic(x, y, 9, G.t + k); ctx.globalAlpha = 1; } else { ctx.strokeStyle = 'rgba(255,220,160,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.stroke(); } }
  // progress
  if (!G.boss) {
    const w = Math.min(420, V.w * 0.36), x = V.w / 2 - w / 2, y = 26, k = clamp(p.x / LV.arena.x0, 0, 1); ctx.save(); fxFlip();
    rr(x, y - 3, w, 6, 3); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill(); rr(x, y - 3, w * k, 6, 3); ctx.fillStyle = rgba(LV.st.pal.top, 0.9); ctx.fill();
    for (const m of LV.marks) { const mx = x + w * clamp(m.x / LV.arena.x0, 0, 1); ctx.fillStyle = m.kind === 'ambush' ? '#ff9a8a' : '#ffcf6a'; ctx.beginPath(); ctx.moveTo(mx, y - 9); ctx.lineTo(mx + 5, y - 3); ctx.lineTo(mx, y + 3); ctx.lineTo(mx - 5, y - 3); ctx.fill(); }
    ctx.save(); ctx.translate(x + w * k, y); ctx.scale(0.5, 0.5); drawHero(14, { form: SAVE.form, phase: G.t * 6, speed01: 0.5, bite: 0, up: SAVE.up, ab: SAVE.ab, flash: 0 }); ctx.restore();
    drawIcon('skull', x + w + 18, y, 20, '#ffb0a0');
    ctx.restore(); txt(LV.st.name, V.w / 2, y + 22, 13, 'rgba(230,245,255,0.75)', 'center', FONT_T, 600);
  } else {
    const b = G.boss, w = Math.min(560, V.w * 0.5), x = V.w / 2 - w / 2, y = V.h - 42, k = b.hp / b.maxHp;
    txt(b.name, V.w / 2, y - 20, 17, '#ffe0c0', 'center', FONT_T, 800);
    rr(x, y - 7, w, 14, 7); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill(); rr(x, y - 7, w * k, 14, 7); ctx.fillStyle = grad(x, 0, x + w, 0, [[0, '#ff5a5a'], [1, '#ffb05a']]); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5; rr(x, y - 7, w, 14, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x + w * 0.5 - 1, y - 9, 2, 18);
  }
  fxHud();
  // boss off-screen pointer
  if (G.boss && !G.boss.dead) { const bx = G.boss.x - G.cam.x, by = G.boss.y - G.cam.y; if (bx < -20 || bx > V.w + 20 || by < -20 || by > V.h + 20) { const an = Math.atan2(by - V.h / 2, (bx - V.w / 2) * (fxOn('d-mirror') ? -1 : 1)), ex = clamp(V.w / 2 + Math.cos(an) * V.w, 40, V.w - 40), ey = clamp(V.h / 2 + Math.sin(an) * V.h, 70, V.h - 70); ctx.save(); ctx.translate(ex, ey); ctx.rotate(an); ctx.fillStyle = `rgba(255,90,90,${0.7 + 0.3 * Math.sin(G.t * 8)})`; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -14); ctx.lineTo(-6, 0); ctx.lineTo(-12, 14); ctx.fill(); ctx.restore(); } }
  // abilities
  const ab = [];
  if (p.S.dash) ab.push({ icon: 'burst', key: 'SHIFT', cd: p.dashCd, max: p.S.dashCd, col: '#a8ffcf' });
  if (SAVE.ab.sonar) ab.push({ icon: 'sonar', key: 'Q', cd: p.sonarCd, max: 5.5, col: '#8fffe0' });
  if (SAVE.ab.shock) ab.push({ icon: 'shock', key: 'E', cd: p.shockCd, max: 7, col: '#9fe4ff' });
  ab.forEach((a, i) => { const x = 40 + i * 62, y = V.h - 42; ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.fillStyle = 'rgba(0,15,30,0.6)'; ctx.fill(); const ready = a.cd <= 0; drawIcon(a.icon, x, y, 24, ready ? a.col : 'rgba(180,200,220,0.4)'); if (!ready) { ctx.strokeStyle = a.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - a.cd / a.max)); ctx.stroke(); } txt(a.key, x, y + 32, 10.5, 'rgba(210,235,255,0.6)', 'center', FONT_U, 700); });
  // pause
  if (button(V.w - 58, 14, 44, 40, 'II', { size: 16 })) togglePause();
  // world hints
  if (G.hint) { G.hint.t -= dt; const a = Math.min(1, G.hint.t, (4.5 - G.hint.t) * 3); ctx.font = `600 18px ${FONT_U}`; const w = ctx.measureText(G.hint.s).width + 44; ctx.globalAlpha = a; panel(V.w / 2 - w / 2, V.h - (G.boss ? 120 : 96), w, 44, 'rgba(4,18,30,0.85)', 'rgba(160,230,255,0.35)', 22); txt(G.hint.s, V.w / 2, V.h - (G.boss ? 98 : 74), 18, '#eaf7ff', 'center', FONT_U, 600, a); ctx.globalAlpha = 1; if (G.hint.t <= 0) G.hint = null; }
  // big event banner (ambush, chase, cleared)
  if (G.banner) { const B = G.banner, k = B.t / B.max, a = Math.min(1, (1 - k) * 8, B.t * 2), sc = 1 + Math.max(0, (k - 0.85)) * 2;
    ctx.save(); ctx.translate(V.w / 2, V.h * 0.3); ctx.scale(sc, sc); txt(B.s, 0, 0, 64, B.col, 'center', FONT_T, 800, a); ctx.restore(); txt(B.sub, V.w / 2, V.h * 0.3 + 46, 18, 'rgba(240,248,255,0.9)', 'center', FONT_U, 600, a); }
  // danger edge when a chaser is close behind
  for (const C of LV.chases) if (C.state === 'on') { const gap = PL.x - C.cx, k = clamp(1 - (gap - 150) / 450, 0, 1); if (k > 0) { const g = ctx.createLinearGradient(...(fxOn('d-mirror') ? [V.w, 0, V.w - 220, 0] : [0, 0, 220, 0])); g.addColorStop(0, `rgba(200,20,40,${0.55 * k})`); g.addColorStop(1, 'rgba(200,20,40,0)'); ctx.fillStyle = g; ctx.fillRect(fxOn('d-mirror') ? V.w - 220 : 0, 0, 220, V.h); } }
  // charge meter
  if (p.charge > 0.1) { const [sx, sy] = [fxOn('d-mirror') ? V.w - p.x + G.cam.x : p.x - G.cam.x, p.y - G.cam.y - p.S.size * 2.2], k = clamp(p.charge / 0.5, 0, 1); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(sx, sy, 12, 0, TAU); ctx.stroke(); ctx.strokeStyle = k >= 1 ? '#ffe28a' : '#bff8ee'; ctx.beginPath(); ctx.arc(sx, sy, 12, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); }
  // stage title card
  if (G.introT > 0) { const a = Math.min(1, G.introT, (3.6 - G.introT) * 3); txt(LV.st.name, V.w / 2, V.h * 0.32, 52, '#f2fbff', 'center', FONT_T, 800, a); txt(LV.st.objective, V.w / 2, V.h * 0.32 + 48, 17, 'rgba(230,245,255,0.9)', 'center', FONT_U, 500, a); }
}
function drawBossIntro(b, k) {
  const bar = 80 * Math.min(1, k * 4, (1 - k) * 4 + 0.001);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, V.w, bar); ctx.fillRect(0, V.h - bar, V.w, bar);
  const a = clamp(Math.min((k - 0.25) * 5, (1 - k) * 5), 0, 1);
  const st = LV.st;
  txt(st.bossName.toUpperCase(), V.w / 2, V.h * 0.72, Math.min(64, V.w * 0.06), '#ffe8d0', 'center', FONT_T, 800, a);
  txt(st.bossTitle, V.w / 2, V.h * 0.72 + 46, 18, 'rgba(255,220,190,0.85)', 'center', FONT_T, 500, a);
}

// ---------------- RESULTS / EVOLUTION / DEATH / PAUSE / ENDING ----------------
function drawResults(t, dt) {
  const R = G.results; R.t += dt;
  ctx.fillStyle = `rgba(0,8,16,${Math.min(0.75, R.t * 2)})`; ctx.fillRect(0, 0, V.w, V.h);
  const w = Math.min(560, V.w - 60), h = 470, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
  const k = easeBack(clamp(R.t * 2.5, 0, 1)); ctx.save(); ctx.translate(V.w / 2, V.h / 2); ctx.scale(k, k); ctx.translate(-V.w / 2, -V.h / 2);
  panel(x, y, w, h, 'rgba(8,30,50,0.97)', 'rgba(255,220,140,0.45)', 20);
  txt(R.night ? 'STILL HERE' : 'STAGE CLEAR', V.w / 2, y + 50, 40, '#ffe8a8', 'center', FONT_T, 800);
  txt(`${LV.st.bossName} defeated  ·  ${fmtTime(R.time)}`, V.w / 2, y + 88, 15, 'rgba(230,245,255,0.8)', 'center');
  const rows = R.rows; let yy = y + 130;
  rows.forEach((row, i) => { const show = R.t > 0.6 + i * 0.35; if (!show) return; if (!row.sfx) { row.sfx = true; SFX.pearl(i * 2); } txt(row.k, x + 40, yy, 16, '#eaf7ff'); txt('+' + fmt(row.v), x + w - 40, yy, 18, '#fff4d6', 'right', FONT_U, 700); yy += 34; });
  const tot = rows.reduce((a, r) => a + r.v, 0), allShown = R.t > 0.6 + rows.length * 0.35;
  if (allShown) {
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(x + 40, yy - 12); ctx.lineTo(x + w - 40, yy - 12); ctx.stroke();
    txt('Banked', x + 40, yy + 12, 18, '#ffe8a8', 'left', FONT_U, 800); pearlCount(x + w - 40, yy + 12, tot, 24, 'right');
    for (let s = 0; s < 3; s++) { const on = s < R.stars; txt('★', V.w / 2 - 50 + s * 50, yy + 62, 38, on ? '#ffd06a' : 'rgba(255,255,255,0.15)', 'center'); }
    txt((R.night ? ['', 'out again', 'steady hands', 'did not need the light'] : ['', 'cleared', 'cleared + all relics', 'perfect'])[R.stars] || '', V.w / 2, yy + 92, 13, 'rgba(255,220,150,0.7)', 'center');
  }
  ctx.restore();
  if (allShown && R.t > 1.2 + rows.length * 0.35 && button(V.w / 2 - 110, y + h + 20, 220, 50, 'Continue', { primary: true, key: 'confirm', size: 18 })) afterResults();
}
function drawEvolve(t, dt) {
  const E = G.evo; E.t += dt;
  ctx.fillStyle = '#02060e'; ctx.fillRect(0, 0, V.w, V.h);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.2; ctx.fillStyle = `rgba(120,220,255,${0.04 + 0.03 * Math.sin(t * 2 + i)})`; ctx.beginPath(); ctx.moveTo(V.w / 2, V.h * 0.45); ctx.lineTo(V.w / 2 + Math.cos(a) * 1200, V.h * 0.45 + Math.sin(a) * 1200); ctx.lineTo(V.w / 2 + Math.cos(a + 0.12) * 1200, V.h * 0.45 + Math.sin(a + 0.12) * 1200); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
  const from = E.from, to = E.to, phase = E.t;
  let form = from, sil = false, flash = 0;
  if (phase > 1.2 && phase < 3.6) { const f = Math.floor((phase - 1.2) * (2 + (phase - 1.2) * 4)); form = f % 2 ? to : from; sil = true; }
  if (phase >= 3.6) { form = to; flash = Math.max(0, 1 - (phase - 3.6) * 2); if (!E.burst) { E.burst = true; SFX.victory(); for (let i = 0; i < 80; i++) { const a = rand(0, TAU), s = rand(80, 420); G.uiParts.push({ x: V.w / 2, y: V.h * 0.45, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.4, max: 1.4, col: pick(['#bff8ee', '#ffe8a8', '#8fd8ff']) }); } } }
  heroPreview(V.w / 2, V.h * 0.45, FORMS[form].size * 2.6, t, { form, silhouette: sil, flash });
  txt(phase < 3.6 ? 'Your body is changing...' : `You evolved into a ${HERO_FORMS[to].name.toUpperCase()}!`, V.w / 2, V.h * 0.17, phase < 3.6 ? 26 : 40, phase < 3.6 ? '#bfe9ff' : '#ffe8a8', 'center', FONT_T, 800);
  if (phase > 4) {
    const a = FORMS[from], b = FORMS[to];
    const lines = [`Body: bigger and more imposing`, `Hearts ${a.hearts} → ${b.hearts}`, `Base bite ${a.bite} → ${b.bite}`, `Base speed ${Math.round(a.speed * 100)}% → ${Math.round(b.speed * 100)}%`];
    lines.forEach((l, i) => txt(l, V.w / 2, V.h * 0.72 + i * 28, 17, i ? '#eaf7ff' : 'rgba(210,235,255,0.75)', 'center', FONT_U, i ? 600 : 400, clamp((phase - 4 - i * 0.2) * 3, 0, 1)));
    if (phase > 5 && button(V.w / 2 - 100, V.h - 80, 200, 50, 'Continue', { primary: true, key: 'confirm' })) afterEvolve();
  }
}
function drawDead(t, dt) {
  const D = G.deadInfo; D.t += dt;
  ctx.fillStyle = `rgba(20,0,6,${Math.min(0.78, D.t * 1.5)})`; ctx.fillRect(0, 0, V.w, V.h);
  const a = clamp(D.t * 2, 0, 1);
  txt('DEVOURED', V.w / 2, V.h * 0.25, 64, '#ff8a9a', 'center', FONT_T, 800, a);
  txt(D.cause, V.w / 2, V.h * 0.25 + 52, 18, 'rgba(255,220,225,0.85)', 'center', FONT_T, 500, a);
  if (D.t > 0.5) {
    txt('You salvaged half your pearls', V.w / 2, V.h * 0.45, 16, 'rgba(230,245,255,0.75)', 'center');
    pearlCount(V.w / 2 - 40, V.h * 0.45 + 36, D.salvage, 26);
    if (D.lostRelics) txt('Relics found this dive were lost — finish the stage to keep them', V.w / 2, V.h * 0.45 + 74, 13.5, 'rgba(255,210,160,0.75)', 'center');
    if (D.hitsBy && D.hitsBy.length) txt('Hurt by  ' + D.hitsBy.map(([k, n]) => `${k} ×${n}`).join('   ·   '), V.w / 2, V.h * 0.45 + 104, 14, 'rgba(255,200,205,0.8)', 'center');
    if (D.progress !== undefined && !D.boss) { const w = 300, x = V.w / 2 - w / 2, y = V.h * 0.45 + 134; rr(x, y - 3, w, 6, 3); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fill(); rr(x, y - 3, w * D.progress, 6, 3); ctx.fillStyle = '#ff8a9a'; ctx.fill(); txt(`${Math.round(D.progress * 100)}% of the way to the boss`, V.w / 2, y + 18, 12.5, 'rgba(230,240,255,0.6)', 'center'); }
    if (D.tip) wrap('Tip: ' + D.tip, V.w / 2, V.h * 0.66, Math.min(600, V.w - 80), 15, '#bfe9ff', 1.4, 'center');
  }
  if (D.t > 1.0) {
    const bw = 200, gap = 16, btns = [];
    if (D.boss) btns.push(['Fight the boss again', () => startStage(G.run.si, { bossOnly: true }), true]);
    btns.push(['Shop', () => { G.state = 'shop'; musicSet(MOODS.shop); }, !D.boss]);
    btns.push(['Map', () => { G.state = 'map'; musicSet(MOODS.menu); }, false]);
    const tw = btns.length * bw + (btns.length - 1) * gap; let x = V.w / 2 - tw / 2;
    for (const [l, fn, prim] of btns) { if (button(x, V.h * 0.8, bw, 50, l, { primary: prim, key: prim ? 'confirm' : null, size: 16 })) fn(); x += bw + gap; }
  }
}
function drawPause() {
  ctx.fillStyle = 'rgba(0,8,16,0.65)'; ctx.fillRect(0, 0, V.w, V.h);
  const w = 380, h = 380, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2; panel(x, y, w, h);
  txt('Paused', V.w / 2, y + 46, 32, '#f2fbff', 'center', FONT_T, 800);
  if (button(x + 40, y + 90, w - 80, 48, 'Resume', { primary: true, key: 'confirm' })) togglePause();
  if (button(x + 40, y + 150, w - 80, 44, SAVE.muted ? 'Sound: off' : 'Sound: on')) setMuted(!SAVE.muted);
  if (button(x + 40, y + 206, w - 80, 44, 'Abandon dive (keep half)')) { G.paused = false; abandonRun(); }
  txt('WASD / arrows / mouse  swim', V.w / 2, y + 285, 13, 'rgba(210,235,255,0.7)', 'center');
  txt('SPACE / J / click  bite — hold to charge   ·   SHIFT / K  dash', V.w / 2, y + 307, 13, 'rgba(210,235,255,0.7)', 'center');
  txt('Q  sonar   ·   E  shock   ·   ESC  pause', V.w / 2, y + 329, 13, 'rgba(210,235,255,0.7)', 'center');
}
function drawEnding(t, dt) {
  G.endT += dt; menuBackdrop(t, 0.9);
  heroPreview(V.w / 2, V.h * 0.42, 70, t, { form: SAVE.form });
  const a = k => clamp((G.endT - k) * 1.5, 0, 1);
  txt('The deep is silent.', V.w / 2, V.h * 0.14, 34, '#f2fbff', 'center', FONT_T, 800, a(0.5));
  txt('Once a speck of light in the shallows. Now the oldest thing in the sea bows to you.', V.w / 2, V.h * 0.68, 17, 'rgba(230,245,255,0.85)', 'center', FONT_T, 500, a(1.5));
  txt(`${fmt(SAVE.stats.kills)} creatures · ${totalRelics()}/18 relics · ${SAVE.stats.deaths} deaths along the way`, V.w / 2, V.h * 0.68 + 34, 14, 'rgba(210,235,255,0.65)', 'center', FONT_U, 400, a(2.5));
  txt('Abyssal Tides unlocked: replay any stage with fiercer creatures and 1.5× pearls.', V.w / 2, V.h * 0.68 + 64, 14, '#ffd06a', 'center', FONT_U, 600, a(3.5));
  // ODYSSEY: the first time, the ending never finishes. The glass cracks instead (see realms/reveal).
  if (!env.hooks.revealed()) { if (G.endT > 7.5 || (G.endT > 4 && (Input.clicks.length || hit('confirm')))) { G.endT = -999; env.hooks.onReveal(); } if (G.endT > 5.5) { const k = (G.endT - 5.5) / 2; ctx.fillStyle = `rgba(0,0,0,${k * 0.3})`; ctx.fillRect(0, 0, V.w, V.h); if (Math.random() < k * 0.3) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, Math.random() * V.h, V.w, 2 + Math.random() * 6); } } return; }
  if (G.endT > 4 && button(V.w / 2 - 110, V.h - 90, 220, 50, 'Return to the map', { primary: true, key: 'confirm' })) { G.state = 'map'; musicSet(MOODS.menu); }
}

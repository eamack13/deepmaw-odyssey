'use strict';
// =====================================================================
// art.js — procedural creature art. Everything is drawn facing RIGHT in
// local space; callers translate/rotate/scale(face,1) before drawing.
// =====================================================================

// ---------- generic helpers ----------
function grad(x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function radial(x, y, r0, r1, stops) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
const glowCache = {};
function glowSprite(col) {
  if (glowCache[col]) return glowCache[col];
  const c = document.createElement('canvas'), r = 64; c.width = c.height = r * 2;
  const g = c.getContext('2d'), [R, G, B] = hex2rgb(col), gr = g.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, `rgba(255,255,255,0.95)`); gr.addColorStop(0.12, `rgba(${R},${G},${B},0.85)`); gr.addColorStop(0.4, `rgba(${R},${G},${B},0.25)`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return glowCache[col] = c;
}
function glow(x, y, r, col, a = 1) { if (a <= 0.01 || r <= 0) return; const p = ctx.globalAlpha; ctx.globalAlpha = p * a; ctx.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = p; }
function eyeAt(x, y, r, iris = '#1b2b33', look = 0, white = '#fdfdf5') {
  ctx.fillStyle = white; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = iris; ctx.beginPath(); ctx.arc(x + r * 0.22 + look * r * 0.1, y, r * 0.62, 0, TAU); ctx.fill();
  ctx.fillStyle = '#05080a'; ctx.beginPath(); ctx.arc(x + r * 0.3 + look * r * 0.1, y, r * 0.34, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(x + r * 0.05, y - r * 0.35, r * 0.24, 0, TAU); ctx.fill();
}
// streamlined fish body (nose at +L/2, tail base at -L/2)
function fishPath(L, h, belly = 1, nose = 0.5) {
  ctx.beginPath();
  ctx.moveTo(L * nose, 0);
  ctx.bezierCurveTo(L * 0.44, -h * 0.56, L * 0.06, -h * 0.62, -L * 0.24, -h * 0.4);
  ctx.quadraticCurveTo(-L * 0.42, -h * 0.26, -L * 0.5, -h * 0.1);
  ctx.lineTo(-L * 0.5, h * 0.1);
  ctx.quadraticCurveTo(-L * 0.42, h * 0.27 * belly, -L * 0.24, h * 0.42 * belly);
  ctx.bezierCurveTo(L * 0.06, h * 0.64 * belly, L * 0.44, h * 0.52, L * nose, 0);
  ctx.closePath();
}
function tailFin(L, h, wag, size, kind, col) {
  ctx.save(); ctx.translate(-L * 0.47, 0); ctx.rotate(wag);
  const T = L * 0.36 * size, Hh = h * 0.62 * size;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -h * 0.12);
  if (kind === 'round') { ctx.quadraticCurveTo(-T * 1.1, -Hh * 1.1, -T, 0); ctx.quadraticCurveTo(-T * 1.1, Hh * 1.1, 0, h * 0.12); }
  else if (kind === 'lunate') { ctx.quadraticCurveTo(-T * 0.4, -Hh * 0.3, -T * 1.05, -Hh * 1.05); ctx.quadraticCurveTo(-T * 0.45, 0, -T * 1.05, Hh * 1.05); ctx.quadraticCurveTo(-T * 0.4, Hh * 0.3, 0, h * 0.12); }
  else { ctx.quadraticCurveTo(-T * 0.5, -Hh * 0.35, -T, -Hh); ctx.quadraticCurveTo(-T * 0.55, -Hh * 0.05, -T * 0.62, 0); ctx.quadraticCurveTo(-T * 0.55, Hh * 0.05, -T, Hh); ctx.quadraticCurveTo(-T * 0.5, Hh * 0.35, 0, h * 0.12); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = Math.max(0.6, h * 0.025);
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-T * 0.05, i * h * 0.04); ctx.lineTo(-T * 0.85, i * Hh * 0.38); ctx.stroke(); }
  ctx.restore();
}
function leafFin(x, y, len, wid, ang, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = col; ctx.beginPath();
  ctx.moveTo(0, 0); ctx.quadraticCurveTo(-len * 0.4, -wid, -len, -wid * 0.2); ctx.quadraticCurveTo(-len * 0.55, wid * 0.5, 0, 0); ctx.fill(); ctx.restore();
}
function sail(x0, x1, base, height, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, base);
  ctx.quadraticCurveTo(lerp(x0, x1, 0.25), base - height * 1.1, lerp(x0, x1, 0.7), base - height * 0.85);
  ctx.quadraticCurveTo(x1 - (x1 - x0) * 0.05, base - height * 0.4, x1, base + height * 0.05); ctx.closePath(); ctx.fill();
}

// ---------- the player creature, through five evolutionary forms ----------
const HERO_FORMS = [
  { name: 'Fry', back: '#4fbdb5', body: '#a7ecdf', belly: '#f2fff9', fin: 'rgba(170,240,230,0.85)', L: 2.15, H: 1.6, eye: 0.3, iris: '#2b5e66', tail: 'round' },
  { name: 'Finling', back: '#2a95a0', body: '#6fd8cb', belly: '#ecfff7', fin: 'rgba(140,230,222,0.9)', L: 2.45, H: 1.45, eye: 0.24, iris: '#1f4f63', tail: 'fork', stripes: '#1f7a86' },
  { name: 'Hunter', back: '#1f5d8a', body: '#3fb1c2', belly: '#e6f7f1', fin: 'rgba(110,205,225,0.92)', L: 2.75, H: 1.3, eye: 0.19, iris: '#e3a23a', tail: 'fork', stripes: '#173f63', teeth: true },
  { name: 'Deepmaw', back: '#16324f', body: '#2a8396', belly: '#d8ede5', fin: 'rgba(80,175,200,0.92)', L: 2.9, H: 1.42, eye: 0.16, iris: '#f2c14e', tail: 'lunate', stripes: '#f2c14e', teeth: true, lure: true, bigJaw: true },
  { name: 'Abyssal', back: '#121637', body: '#33459a', belly: '#cbd6f2', fin: 'rgba(90,120,230,0.92)', L: 3.1, H: 1.38, eye: 0.15, iris: '#6ff3ff', tail: 'lunate', stripes: '#6ff3ff', teeth: true, lure: true, bigJaw: true, spines: true, crown: true },
];
// o: {form, phase, speed01, bite, hurt, up, ab, flash, preview}
function drawHero(s, o) {
  const F = HERO_FORMS[o.form], up = o.up, ab = o.ab;
  const L = s * F.L, h = s * F.H;
  const wag = Math.sin(o.phase) * (0.18 + 0.32 * o.speed01);
  const finsT = up.fins || 0, jawT = up.jaws || 0, scaleT = up.scales || 0;
  // tail (bigger with fins; a second rudder lobe with the Rudder Fin)
  tailFin(L, h, wag, 1 + finsT * 0.07 + (ab.rudder ? 0.18 : 0), ab.rudder && F.tail !== 'round' ? 'lunate' : F.tail, F.fin);
  // dorsal fin / sail
  const dorsalH = h * (0.42 + finsT * 0.05 + (o.form >= 2 ? 0.12 : 0));
  sail(-L * 0.3, L * 0.14, -h * 0.4, dorsalH, F.fin);
  if (F.spines) { ctx.fillStyle = '#9fb3ff'; for (let i = 0; i < 5; i++) { const x = lerp(-L * 0.25, L * 0.12, i / 4); ctx.beginPath(); ctx.moveTo(x - s * 0.08, -h * 0.42); ctx.lineTo(x - s * 0.02, -h * 0.42 - dorsalH * (0.9 + 0.2 * Math.sin(i))); ctx.lineTo(x + s * 0.08, -h * 0.45); ctx.fill(); } }
  // far pectoral
  leafFin(L * 0.05, h * 0.18, s * (0.62 + finsT * 0.07), s * 0.22, 0.5 + Math.sin(o.phase * 0.8 + 1) * 0.25, rgba('#000000', 0.12));
  // body
  fishPath(L, h, o.form === 0 ? 1.1 : 1, F.bigJaw ? 0.54 : 0.5);
  ctx.fillStyle = grad(0, -h * 0.6, 0, h * 0.6, [[0, F.back], [0.45, F.body], [0.78, F.belly], [1, F.belly]]); ctx.fill();
  ctx.save(); fishPath(L, h, o.form === 0 ? 1.1 : 1, F.bigJaw ? 0.54 : 0.5); ctx.clip();
  // markings
  if (F.stripes) {
    ctx.fillStyle = rgba(F.stripes, o.form >= 3 ? 0.55 : 0.4);
    if (o.form >= 3) { for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-L * 0.25 + i * L * 0.14, -h * 0.05, s * 0.07, s * 0.07, 0, 0, TAU); ctx.fill(); } ctx.fillRect(-L * 0.5, h * 0.02, L, h * 0.04); }
    else for (let i = 0; i < 3; i++) { ctx.beginPath(); const x = -L * 0.28 + i * L * 0.16; ctx.moveTo(x, -h * 0.6); ctx.quadraticCurveTo(x + s * 0.12, -h * 0.1, x - s * 0.02, h * 0.08); ctx.lineTo(x - s * 0.12, h * 0.08); ctx.quadraticCurveTo(x, -h * 0.1, x - s * 0.12, -h * 0.6); ctx.fill(); }
  }
  // scale armour sheen (Scales upgrades)
  if (scaleT) {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(0.7, s * 0.04);
    for (let r = 0; r < Math.min(3, 1 + scaleT); r++) for (let i = 0; i < 4 + scaleT; i++) { const x = -L * 0.32 + i * L * 0.12 + (r % 2) * L * 0.06, y = -h * 0.28 + r * h * 0.17; ctx.beginPath(); ctx.arc(x, y, s * 0.13, -0.3, Math.PI * 0.8 + 0.3); ctx.stroke(); }
  }
  if (ab.shock) { ctx.strokeStyle = `rgba(140,230,255,${0.55 + 0.35 * Math.sin(o.phase * 3)})`; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.moveTo(-L * 0.4, h * 0.05); for (let i = 1; i <= 6; i++) ctx.lineTo(-L * 0.4 + i * L * 0.11, h * (i % 2 ? -0.08 : 0.08)); ctx.stroke(); }
  // belly shading
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(L * 0.05, h * 0.3, L * 0.32, h * 0.12, 0, 0, TAU); ctx.fill();
  ctx.restore();
  // gill line
  ctx.strokeStyle = rgba('#0b2a33', 0.35); ctx.lineWidth = Math.max(0.8, s * 0.05); ctx.beginPath(); ctx.arc(L * 0.12, 0, h * 0.34, -1.0, 1.0); ctx.stroke();
  // jaw / mouth (opens when biting)
  const open = o.bite;
  const mx = L * (F.bigJaw ? 0.52 : 0.48), my = h * 0.04;
  if (open > 0.02 || F.bigJaw || jawT >= 2) {
    const drop = h * (0.08 + 0.42 * open) * (F.bigJaw ? 1.25 : 1);
    ctx.fillStyle = '#2a0f18'; ctx.beginPath(); ctx.moveTo(mx + s * 0.05, my - h * 0.04); ctx.lineTo(L * 0.18, my + h * 0.05); ctx.lineTo(mx - s * 0.05, my + drop); ctx.closePath(); ctx.fill();
    // lower jaw
    ctx.fillStyle = ab.ironjaw ? '#9aa7b5' : F.belly; ctx.beginPath(); ctx.moveTo(L * 0.16, my + h * 0.08); ctx.quadraticCurveTo(mx * 0.85, my + drop + h * 0.12, mx + s * 0.02, my + drop); ctx.lineTo(mx - s * 0.1, my + drop - h * 0.02); ctx.quadraticCurveTo(mx * 0.7, my + h * 0.12, L * 0.16, my + h * 0.08); ctx.fill();
    if (ab.ironjaw) { ctx.strokeStyle = '#e8eef5'; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.moveTo(L * 0.25, my + drop * 0.6 + h * 0.08); ctx.lineTo(mx, my + drop); ctx.stroke(); }
    const nT = F.teeth || jawT ? 3 + jawT + (F.bigJaw ? 2 : 0) : 0;
    ctx.fillStyle = '#fffdf2';
    for (let i = 0; i < nT; i++) {
      const k = (i + 0.5) / nT, tx = lerp(L * 0.24, mx, k), ty = lerp(my, my - h * 0.03, k), tl = s * (0.09 + 0.03 * jawT) * (F.bigJaw ? 1.3 : 1);
      ctx.beginPath(); ctx.moveTo(tx - tl * 0.4, ty); ctx.lineTo(tx, ty + tl); ctx.lineTo(tx + tl * 0.4, ty); ctx.fill();
      const by = lerp(my + h * 0.08, my + drop, k); ctx.beginPath(); ctx.moveTo(tx - tl * 0.35, by); ctx.lineTo(tx, by - tl * 0.8); ctx.lineTo(tx + tl * 0.35, by); ctx.fill();
    }
  } else { ctx.strokeStyle = rgba('#0b2a33', 0.5); ctx.lineWidth = Math.max(0.8, s * 0.05); ctx.beginPath(); ctx.moveTo(L * 0.47, h * 0.04); ctx.quadraticCurveTo(L * 0.4, h * 0.12, L * 0.33, h * 0.08); ctx.stroke(); }
  // eye
  eyeAt(L * 0.27, -h * 0.13, s * F.eye, F.iris, 0);
  if (o.form >= 2) { ctx.strokeStyle = rgba('#081820', 0.6); ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(L * 0.18, -h * 0.13 - s * F.eye * 1.25); ctx.lineTo(L * 0.36, -h * 0.13 - s * F.eye * 0.7); ctx.stroke(); }
  // near pectoral fin
  leafFin(L * 0.1, h * 0.2, s * (0.66 + finsT * 0.08), s * 0.24, 0.45 + Math.sin(o.phase * 0.8) * 0.28, F.fin);
  // lure antenna (Deepmaw+, or Glow Gland)
  if (F.lure || ab.glow) {
    ctx.strokeStyle = rgba('#0b2a33', 0.85); ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(L * 0.2, -h * 0.45);
    ctx.quadraticCurveTo(L * 0.35, -h * 1.15, L * 0.58, -h * 0.72 + Math.sin(o.phase * 0.5) * s * 0.05); ctx.stroke();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(L * 0.58, -h * 0.72 + Math.sin(o.phase * 0.5) * s * 0.05, s * 0.12, 0, TAU); ctx.fill();
  }
  if (F.crown) { ctx.fillStyle = '#6ff3ff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(L * (0.05 + i * 0.08), -h * 0.5); ctx.lineTo(L * (0.0 + i * 0.08), -h * 0.85); ctx.lineTo(L * (0.12 + i * 0.08), -h * 0.52); ctx.fill(); } }
  if (o.flash > 0) { ctx.globalAlpha = o.flash; ctx.fillStyle = '#ffffff'; fishPath(L, h); ctx.fill(); ctx.globalAlpha = 1; }
}
const heroLurePos = (s, form, phase) => { const F = HERO_FORMS[form]; return [s * F.L * 0.58, -s * F.H * 0.72 + Math.sin(phase * 0.5) * s * 0.05]; };

// ---------- enemies ----------
function drawFish(L, h, o) {
  const wag = Math.sin(o.phase) * (o.wagAmt || 0.25);
  tailFin(L, h, wag, o.tailSize || 1, o.tail || 'fork', o.fin);
  if (o.dorsal !== false) sail(-L * 0.25, L * 0.1, -h * 0.38, h * (o.dorsalH || 0.35), o.fin);
  fishPath(L, h, o.belly || 1, o.nose || 0.5);
  ctx.fillStyle = grad(0, -h * 0.6, 0, h * 0.6, [[0, o.back], [0.5, o.body], [1, o.bellyCol || o.body]]); ctx.fill();
  if (o.bars) { ctx.save(); fishPath(L, h, o.belly || 1, o.nose || 0.5); ctx.clip(); ctx.fillStyle = o.bars; for (let i = 0; i < o.nBars; i++) { const x = -L * 0.35 + i * L * 0.7 / o.nBars; ctx.fillRect(x, -h, L * 0.04, h * 1.2); } ctx.restore(); }
  if (o.spots) { ctx.fillStyle = o.spots; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-L * 0.3 + (i * 37 % 60) / 60 * L * 0.6, -h * 0.25 + (i * 23 % 40) / 40 * h * 0.45, h * 0.06, 0, TAU); ctx.fill(); } }
  leafFin(L * 0.08, h * 0.18, h * 0.5, h * 0.15, 0.5 + Math.sin(o.phase * 0.8) * 0.25, o.fin);
  if (o.teeth) { ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const tx = L * (0.3 + i * 0.045); ctx.beginPath(); ctx.moveTo(tx, h * 0.04); ctx.lineTo(tx + L * 0.012, h * 0.16); ctx.lineTo(tx + L * 0.025, h * 0.04); ctx.fill(); } }
  eyeAt(L * (o.eyeX || 0.3), -h * 0.1, h * (o.eye || 0.16), o.iris || '#222');
  if (o.flash > 0) { ctx.globalAlpha = Math.min(1, o.flash); ctx.fillStyle = '#fff'; fishPath(L, h); ctx.fill(); ctx.globalAlpha = 1; }
}
const ART = {};
ART.minnow = e => drawFish(e.r * 2.6, e.r * 1.1, { phase: e.t * 14, back: '#5f86a3', body: '#c9dde8', bellyCol: '#f1f7fa', fin: 'rgba(200,225,240,0.8)', bars: 'rgba(60,90,120,0.25)', nBars: 1, eye: 0.22, flash: e.flash, dorsalH: 0.25 });
ART.lantern = e => drawFish(e.r * 2.5, e.r * 1.1, { phase: e.t * 12, back: '#18223f', body: '#2c3a68', bellyCol: '#435692', fin: 'rgba(80,110,180,0.7)', eye: 0.24, iris: '#7fe3ff', flash: e.flash, dorsalH: 0.25 });
ART.barracuda = e => {
  const pike = e.variant === 'pike', s = e.tele > 0 ? Math.sin(e.t * 70) * e.r * 0.05 : 0;
  ctx.translate(0, s);
  drawFish(e.r * 4.4, e.r * 0.9, { phase: e.t * (e.state === 'dash' ? 30 : 9), back: pike ? '#3e5a2c' : '#3a5163', body: pike ? '#8fa860' : '#a9bccb', bellyCol: pike ? '#d8e3b8' : '#eef3f6', fin: pike ? 'rgba(120,150,70,0.85)' : 'rgba(140,165,185,0.85)', bars: pike ? 'rgba(40,60,20,0.4)' : 'rgba(40,60,80,0.35)', nBars: 6, teeth: true, eye: 0.24, iris: '#e8c23a', eyeX: 0.32, nose: 0.52, flash: e.flash + (e.tele > 0 ? 0.35 + 0.3 * Math.sin(e.t * 40) : 0), dorsalH: 0.4, wagAmt: 0.15 });
};
ART.crab = e => {
  const r = e.r, t = e.t, snap = e.tele > 0 ? 1 : e.state === 'snap' ? 0.2 : 0.6 + 0.1 * Math.sin(t * 3);
  ctx.strokeStyle = '#a8432a'; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
    const bx = sd * r * (0.3 + i * 0.25), ph = t * 10 * (Math.abs(e.vx) > 5 ? 1 : 0.1) + i * 1.3 + (sd > 0 ? Math.PI : 0);
    ctx.beginPath(); ctx.moveTo(bx, r * 0.2); ctx.lineTo(bx + sd * r * 0.5, r * 0.15 - Math.max(0, Math.sin(ph)) * r * 0.2); ctx.lineTo(bx + sd * r * 0.65, r * 0.75); ctx.stroke();
  }
  ctx.fillStyle = grad(0, -r * 0.6, 0, r * 0.5, [[0, '#f08a5d'], [1, '#b8452c']]);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.62, 0, Math.PI, TAU); ctx.quadraticCurveTo(r * 0.9, r * 0.35, 0, r * 0.35); ctx.quadraticCurveTo(-r * 0.9, r * 0.35, -r * 1.05, 0); ctx.fill();
  ctx.fillStyle = 'rgba(120,40,20,0.35)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-r * 0.6 + i * r * 0.3, -r * 0.25 - (i % 2) * r * 0.12, r * 0.07, 0, TAU); ctx.fill(); }
  for (const sd of [-1, 1]) { // eyes on stalks
    ctx.strokeStyle = '#b8452c'; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(sd * r * 0.25, -r * 0.5); ctx.lineTo(sd * r * 0.3, -r * 0.9); ctx.stroke(); eyeAt(sd * r * 0.3, -r * 0.95, r * 0.13, '#222', 0);
    // claws
    ctx.save(); ctx.translate(sd * r * 1.05, -r * 0.1); ctx.rotate(sd * -0.4 - (e.tele > 0 ? sd * 0.5 : 0));
    ctx.fillStyle = '#d9643f'; ctx.beginPath(); ctx.ellipse(sd * r * 0.35, -r * 0.2, r * 0.38, r * 0.28, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c4502f'; ctx.beginPath(); ctx.moveTo(sd * r * 0.55, -r * 0.3); ctx.lineTo(sd * r * 0.95, -r * (0.35 + snap * 0.35)); ctx.lineTo(sd * r * 0.7, -r * 0.15); ctx.fill();
    ctx.restore();
  }
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.62, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
};
ART.jelly = e => {
  const r = e.r, p = 1 + 0.1 * Math.sin(e.t * 3 + e.seed), deep = e.variant === 'deep';
  ctx.strokeStyle = deep ? 'rgba(120,200,255,0.5)' : 'rgba(255,170,230,0.55)'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const bx = (i / 6 - 0.5) * r * 1.5; ctx.beginPath(); ctx.moveTo(bx, r * 0.1); for (let j = 1; j <= 7; j++) ctx.lineTo(bx + Math.sin(e.t * 3 + j * 0.8 + i) * r * 0.18, r * 0.1 + j * r * 0.33); ctx.stroke(); }
  ctx.fillStyle = deep ? 'rgba(110,190,255,0.5)' : 'rgba(255,150,220,0.55)';
  ctx.beginPath(); ctx.moveTo(-r * p, r * 0.15); ctx.bezierCurveTo(-r * p, -r * 1.2 / p, r * p, -r * 1.2 / p, r * p, r * 0.15);
  for (let i = 0; i <= 8; i++) ctx.lineTo(r * p - i * r * p * 2 / 8, r * 0.15 + (i % 2) * r * 0.14); ctx.fill();
  ctx.fillStyle = deep ? 'rgba(200,240,255,0.5)' : 'rgba(255,220,245,0.6)'; ctx.beginPath(); ctx.ellipse(0, -r * 0.35, r * 0.45, r * 0.3, 0, 0, TAU); ctx.fill();
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -r * 0.2, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
};
ART.puffer = e => {
  const inf = e.inflate, r = e.r * (1 + inf * 0.9);
  if (inf > 0.1) { ctx.fillStyle = '#e9d9a0'; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.1) * r * 0.95, Math.sin(a - 0.1) * r * 0.95); ctx.lineTo(Math.cos(a) * r * (1 + 0.45 * inf), Math.sin(a) * r * (1 + 0.45 * inf)); ctx.lineTo(Math.cos(a + 0.1) * r * 0.95, Math.sin(a + 0.1) * r * 0.95); ctx.fill(); } }
  tailFin(r * 2, r * 1.2, Math.sin(e.t * 10) * 0.3, 0.7, 'round', 'rgba(230,200,110,0.85)');
  ctx.fillStyle = radial(-r * 0.2, -r * 0.3, r * 0.1, r * 1.1, [[0, '#ffe9a8'], [0.6, '#e8c36a'], [1, '#b99140']]);
  ctx.beginPath(); ctx.ellipse(0, 0, r * (1 + 0.1 * (1 - inf)), r * (0.85 + 0.15 * inf), 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(110,80,30,0.4)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(-r * 0.5 + (i * 41 % 100) / 100 * r, -r * 0.5 + (i * 29 % 60) / 100 * r, r * 0.08, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.ellipse(r * 0.1, r * 0.45, r * 0.6, r * 0.28, 0, 0, TAU); ctx.fill();
  eyeAt(r * 0.45, -r * 0.25, r * 0.22, '#3a2a10');
  ctx.fillStyle = '#6b3a20'; ctx.beginPath(); ctx.ellipse(r * 0.95, r * 0.08, r * 0.1, r * 0.08 + inf * r * 0.05, 0, 0, TAU); ctx.fill();
  leafFin(r * 0.1, r * 0.1, r * 0.5, r * 0.2, 0.3 + Math.sin(e.t * 9) * 0.4, 'rgba(240,210,120,0.9)');
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
};
ART.urchin = e => {
  const r = e.r; ctx.strokeStyle = '#2a1238'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + Math.sin(e.t + i) * 0.03, L = r * (1.5 + 0.35 * ((i * 7) % 3)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L); ctx.stroke(); }
  ctx.fillStyle = radial(-r * 0.3, -r * 0.3, 0, r, [[0, '#7a3c8c'], [1, '#2e1240']]); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
};
ART.squidling = e => {
  const r = e.r, jet = e.jet || 0;
  ctx.strokeStyle = '#b8455f'; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) { ctx.lineWidth = r * 0.16; ctx.beginPath(); const o = (i / 5 - 0.5) * r * 0.8; ctx.moveTo(-r * 0.5, o * 0.5); for (let j = 1; j <= 4; j++) { ctx.lineWidth = r * (0.16 - j * 0.03); ctx.lineTo(-r * 0.5 - j * r * 0.35 * (1 - jet * 0.3), o * (0.5 + j * 0.15 * (1 - jet)) + Math.sin(e.t * 8 + i + j) * r * 0.1); } ctx.stroke(); }
  ctx.fillStyle = grad(-r, 0, r * 1.5, 0, [[0, '#c4506a'], [1, '#f08aa0']]);
  ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.45); ctx.quadraticCurveTo(r * 1.1, -r * 0.55 * (1 - jet * 0.2), r * 1.6, 0); ctx.quadraticCurveTo(r * 1.1, r * 0.55 * (1 - jet * 0.2), -r * 0.6, r * 0.45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7a4b4'; ctx.beginPath(); ctx.moveTo(r * 1.2, 0); ctx.lineTo(r * 1.75, -r * 0.5); ctx.lineTo(r * 1.7, r * 0.5); ctx.fill();
  eyeAt(-r * 0.25, -r * 0.18, r * 0.2, '#111');
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(r * 0.4, 0, r * 1.2, r * 0.5, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
};
ART.angler = e => {
  const r = e.r, open = e.state === 'lunge' ? 1 : e.tele > 0 ? 0.6 : 0.12;
  tailFin(r * 2, r * 1.3, Math.sin(e.t * 4) * 0.2, 0.7, 'round', '#2a2338');
  ctx.fillStyle = radial(-r * 0.2, -r * 0.3, r * 0.1, r * 1.2, [[0, '#4a3d5e'], [1, '#1d1626']]);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#0c0710'; ctx.beginPath(); ctx.moveTo(r * 0.1, r * 0.05); ctx.lineTo(r * 1.15, -r * 0.2 - open * r * 0.3); ctx.lineTo(r * 1.15, r * 0.35 + open * r * 0.45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#efe6cf';
  for (let i = 0; i < 7; i++) { const tx = r * (0.45 + i * 0.1); ctx.beginPath(); ctx.moveTo(tx, -r * 0.08 - open * r * 0.25 * (i / 6)); ctx.lineTo(tx + r * 0.04, r * 0.15); ctx.lineTo(tx + r * 0.08, -r * 0.06 - open * r * 0.25 * (i / 6)); ctx.fill(); ctx.beginPath(); ctx.moveTo(tx, r * 0.3 + open * r * 0.4 * (i / 6)); ctx.lineTo(tx + r * 0.04, r * 0.08); ctx.lineTo(tx + r * 0.08, r * 0.3 + open * r * 0.4 * (i / 6)); ctx.fill(); }
  ctx.strokeStyle = '#3d3350'; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(r * 0.1, -r * 0.85); ctx.quadraticCurveTo(r * 0.9, -r * 1.8, r * 1.6, -r * 0.9); ctx.stroke();
  ctx.fillStyle = '#e8ffb0'; ctx.beginPath(); ctx.arc(r * 1.6, -r * 0.9, r * 0.16, 0, TAU); ctx.fill();
  eyeAt(r * 0.35, -r * 0.42, r * 0.12, '#c8f080');
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
};
ART.gulper = e => {
  const r = e.r, open = e.state === 'chase' ? 0.6 + 0.3 * Math.sin(e.t * 6) : 0.2;
  ctx.strokeStyle = '#1a1724'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); for (let i = 1; i <= 10; i++) { ctx.lineWidth = r * 0.5 * (1 - i / 11); ctx.lineTo(-r * 0.5 - i * r * 0.4, Math.sin(e.t * 5 - i * 0.6) * r * 0.25 * (i / 10)); } ctx.stroke();
  ctx.fillStyle = '#ff5f7e'; ctx.beginPath(); ctx.arc(-r * 4.5, Math.sin(e.t * 5 - 6) * r * 0.25, r * 0.12, 0, TAU); ctx.fill();
  ctx.fillStyle = '#231f30'; ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.3); ctx.quadraticCurveTo(r * 0.6, -r * 0.6 - open * r * 0.6, r * 1.4, -r * 0.3 - open * r * 0.8); ctx.lineTo(r * 0.2, 0); ctx.lineTo(r * 1.4, r * 0.3 + open * r * 0.9); ctx.quadraticCurveTo(r * 0.6, r * 0.6 + open * r * 0.6, -r * 0.6, r * 0.3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0b0910'; ctx.beginPath(); ctx.moveTo(r * 0.25, 0); ctx.lineTo(r * 1.3, -r * 0.25 - open * r * 0.75); ctx.lineTo(r * 1.3, r * 0.25 + open * r * 0.85); ctx.closePath(); ctx.fill();
  eyeAt(r * 0.05, -r * 0.25, r * 0.1, '#a8d8ff');
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r * 0.3, 0, r * 0.9, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
};
ART.isopod = e => {
  const r = e.r;
  ctx.strokeStyle = '#4b4a52'; ctx.lineWidth = r * 0.08;
  for (let i = 0; i < 7; i++) { const x = -r * 0.8 + i * r * 0.27; ctx.beginPath(); ctx.moveTo(x, r * 0.3); ctx.lineTo(x + Math.sin(e.t * 8 + i) * r * 0.1, r * 0.62); ctx.stroke(); }
  for (let i = 0; i < 7; i++) { const x = -r * 0.9 + i * r * 0.3; ctx.fillStyle = i % 2 ? '#9a98a6' : '#b5b3bf'; ctx.beginPath(); ctx.ellipse(x, 0, r * 0.22, r * 0.55, 0, Math.PI, TAU); ctx.lineTo(x + r * 0.22, r * 0.3); ctx.lineTo(x - r * 0.22, r * 0.3); ctx.fill(); ctx.strokeStyle = '#5a5866'; ctx.lineWidth = r * 0.04; ctx.stroke(); }
  ctx.fillStyle = '#c8c6d0'; ctx.beginPath(); ctx.ellipse(r * 1.05, r * 0.05, r * 0.32, r * 0.3, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8c8a96'; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.moveTo(r * 1.25, -r * 0.1); ctx.quadraticCurveTo(r * 1.7, -r * 0.6, r * 1.9, -r * 0.2); ctx.stroke();
  ctx.fillStyle = '#20202a'; ctx.beginPath(); ctx.arc(r * 1.15, -r * 0.05, r * 0.07, 0, TAU); ctx.fill();
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.2, r * 0.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
};
ART.shade = e => {
  const a = e.vis; ctx.globalAlpha *= 0.25 + 0.75 * a;
  drawFish(e.r * 3, e.r * 1.2, { phase: e.t * 10, back: '#0b0a14', body: '#241f38', bellyCol: '#3a3256', fin: 'rgba(80,60,130,0.6)', eye: 0.2, iris: '#ff3a6a', teeth: true, flash: e.flash, dorsalH: 0.5 });
};
ART.eel = e => { // moray in a burrow: body from hole along dir
  const ext = e.ext, r = e.r, L = r * 5 * ext;
  if (ext < 0.02) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.9, r * 0.5, 0, 0, TAU); ctx.fill(); if (e.tele > 0) { glow(0, 0, r * 1.2, '#ffe28a', 0.5 + 0.5 * Math.sin(e.t * 30)); } return; }
  ctx.strokeStyle = '#4e6b2e'; ctx.lineCap = 'round'; ctx.lineWidth = r * 1.0;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.5, Math.sin(e.t * 6) * r * 0.4, L, 0); ctx.stroke();
  ctx.fillStyle = 'rgba(230,220,120,0.5)'; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.arc(L * i / 6, Math.sin(e.t * 6) * r * 0.2 * Math.sin(i / 6 * Math.PI), r * 0.12, 0, TAU); ctx.fill(); }
  ctx.save(); ctx.translate(L, 0);
  ctx.fillStyle = '#5c7d36'; ctx.beginPath(); ctx.ellipse(r * 0.3, 0, r * 0.85, r * 0.55, 0, 0, TAU); ctx.fill();
  const op = e.state === 'out' ? 0.45 : 0.2;
  ctx.fillStyle = '#1a0e0e'; ctx.beginPath(); ctx.moveTo(r * 0.1, 0); ctx.lineTo(r * 1.15, -r * op); ctx.lineTo(r * 1.15, r * op * 1.3); ctx.fill();
  ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(r * (0.5 + i * 0.17), -r * op * 0.8); ctx.lineTo(r * (0.55 + i * 0.17), 0); ctx.lineTo(r * (0.6 + i * 0.17), -r * op * 0.8); ctx.fill(); }
  eyeAt(r * 0.55, -r * 0.3, r * 0.13, '#d8c020');
  if (e.flash > 0) { ctx.globalAlpha = e.flash; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(r * 0.3, 0, r * 0.9, r * 0.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.restore();
};

// ---------- pickups & icons ----------
function drawPearl(x, y, r, big) {
  glow(x, y, r * 3.2, big ? '#ffd98a' : '#d8f4ff', 0.55);
  ctx.fillStyle = radial(x - r * 0.35, y - r * 0.35, r * 0.1, r, big ? [[0, '#fffbe8'], [0.6, '#f5d68a'], [1, '#c79b3c']] : [[0, '#ffffff'], [0.6, '#dfeef6'], [1, '#9fb8c8']]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function drawRelic(x, y, s, t) {
  glow(x, y, s * 3, '#ffcf6a', 0.6 + 0.2 * Math.sin(t * 3));
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.5) * 0.15);
  ctx.fillStyle = grad(0, -s, 0, s, [[0, '#ffe7a8'], [1, '#d18c3a']]);
  ctx.beginPath(); ctx.moveTo(0, s); for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s * 0.95); } ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#9a5a20'; ctx.lineWidth = s * 0.08; for (let i = 1; i < 8; i++) { const a = Math.PI + i / 8 * Math.PI; ctx.beginPath(); ctx.moveTo(0, s * 0.85); ctx.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.88); ctx.stroke(); }
  ctx.restore();
}
function drawHeart(x, y, s, fill) { // fill: 0, 0.5 or 1
  const path = () => { ctx.beginPath(); ctx.moveTo(x, y + s * 0.35); ctx.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.5, y - s * 1.05, x, y - s * 0.45); ctx.bezierCurveTo(x + s * 0.5, y - s * 1.05, x + s * 1.1, y - s * 0.35, x, y + s * 0.35); ctx.closePath(); };
  path(); ctx.fillStyle = 'rgba(0,20,30,0.55)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
  if (fill > 0) { ctx.save(); path(); ctx.clip(); ctx.fillStyle = '#ff5d73'; ctx.fillRect(x - s * 1.2, y - s * 1.2, fill >= 1 ? s * 2.4 : s * 1.2, s * 2.4); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(x - s * 0.35, y - s * 0.45, s * 0.18, 0, TAU); ctx.fill(); ctx.restore(); }
}
function drawIcon(k, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(2, s * 0.09); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const b = s / 2;
  switch (k) {
    case 'fins': ctx.beginPath(); ctx.moveTo(-b, b * 0.5); ctx.quadraticCurveTo(-b * 0.3, -b, b, -b * 0.7); ctx.quadraticCurveTo(b * 0.2, -b * 0.1, b * 0.3, b * 0.6); ctx.closePath(); ctx.fill(); break;
    case 'jaws': ctx.beginPath(); ctx.arc(0, b * 0.1, b * 0.9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.beginPath(); for (let i = 0; i < 5; i++) { ctx.lineTo(-b * 0.8 + i * b * 0.4, -b * 0.25); ctx.lineTo(-b * 0.6 + i * b * 0.4, b * 0.35); } ctx.lineTo(b * 0.8, -b * 0.25); ctx.stroke(); break;
    case 'scales': drawHeart(0, b * 0.1, b * 0.95, 1); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-b * 0.35 + i * b * 0.35, -b * 0.15, b * 0.2, 0, Math.PI); ctx.stroke(); } break;
    case 'burst': for (let i = 0; i < 3; i++) { ctx.globalAlpha = 1 - i * 0.3; ctx.beginPath(); ctx.moveTo(b * 0.8 - i * b * 0.55, 0); ctx.lineTo(b * 0.1 - i * b * 0.55, -b * 0.7); ctx.lineTo(b * 0.1 - i * b * 0.55, b * 0.7); ctx.closePath(); ctx.fill(); } break;
    case 'lure': drawPearl(-b * 0.3, b * 0.25, b * 0.4); ctx.beginPath(); ctx.arc(b * 0.15, -b * 0.15, b * 0.75, -1.2, 0.3); ctx.stroke(); ctx.beginPath(); ctx.arc(b * 0.15, -b * 0.15, b * 0.45, -1.2, 0.3); ctx.stroke(); break;
    case 'ironjaw': ctx.fillStyle = '#c9d3de'; ctx.beginPath(); ctx.moveTo(-b, -b * 0.2); ctx.lineTo(b, -b * 0.6); ctx.lineTo(b * 0.6, b * 0.2); ctx.lineTo(-b * 0.8, b * 0.5); ctx.closePath(); ctx.fill(); ctx.fillStyle = col; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-b * 0.6 + i * b * 0.4, -b * 0.25 - i * b * 0.08); ctx.lineTo(-b * 0.45 + i * b * 0.4, b * 0.15); ctx.lineTo(-b * 0.3 + i * b * 0.4, -b * 0.3 - i * b * 0.08); ctx.fill(); } break;
    case 'rudder': ctx.beginPath(); ctx.moveTo(b * 0.6, 0); ctx.quadraticCurveTo(-b * 0.2, -b * 0.2, -b, -b); ctx.quadraticCurveTo(-b * 0.4, 0, -b, b); ctx.quadraticCurveTo(-b * 0.2, b * 0.2, b * 0.6, 0); ctx.fill(); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(b * 0.2, -b * 0.8 + i * b * 0.8); ctx.lineTo(b, -b * 0.8 + i * b * 0.8); ctx.stroke(); } break;
    case 'glow': glow(0, 0, b * 1.6, '#fff09a', 0.8); ctx.beginPath(); ctx.arc(0, 0, b * 0.4, 0, TAU); ctx.fill(); break;
    case 'sonar': for (let i = 1; i <= 3; i++) { ctx.globalAlpha = 1.1 - i * 0.25; ctx.beginPath(); ctx.arc(-b * 0.6, 0, b * 0.45 * i, -0.8, 0.8); ctx.stroke(); } break;
    case 'shock': ctx.beginPath(); ctx.moveTo(b * 0.25, -b); ctx.lineTo(-b * 0.5, b * 0.1); ctx.lineTo(b * 0.05, b * 0.1); ctx.lineTo(-b * 0.25, b); ctx.lineTo(b * 0.6, -b * 0.2); ctx.lineTo(0, -b * 0.2); ctx.closePath(); ctx.fill(); break;
    case 'lock': ctx.beginPath(); ctx.arc(0, -b * 0.2, b * 0.45, Math.PI, 0); ctx.stroke(); ctx.fillRect(-b * 0.65, -b * 0.2, b * 1.3, b * 1.0); break;
    case 'skull': ctx.beginPath(); ctx.arc(0, -b * 0.15, b * 0.7, 0, TAU); ctx.fill(); ctx.fillRect(-b * 0.4, b * 0.3, b * 0.8, b * 0.45); ctx.fillStyle = '#0b1a26'; ctx.beginPath(); ctx.arc(-b * 0.28, -b * 0.15, b * 0.2, 0, TAU); ctx.arc(b * 0.28, -b * 0.15, b * 0.2, 0, TAU); ctx.fill(); break;
  }
  ctx.restore();
}

// ---------- additions: piranha, hearts, gates, chasers ----------
ART.piranha = e => {
  const sh = e.state === 'tele' ? Math.sin(e.t * 80) * e.r * 0.08 : 0; ctx.translate(0, sh);
  drawFish(e.r * 2.3, e.r * 1.55, { phase: e.t * (e.state === 'dart' ? 30 : 14), back: '#5a2a30', body: '#c9573e', bellyCol: '#f0a070', fin: 'rgba(220,110,80,0.9)', teeth: true, eye: 0.2, iris: '#ffd34d', eyeX: 0.28, flash: e.flash + (e.state === 'tele' ? 0.35 : 0), dorsalH: 0.45, tail: 'fork', wagAmt: 0.35 });
};
function drawHeartPickup(h, t) {
  const y = h.y + Math.sin(t * 2.4 + h.t) * 5;
  glow(h.x, y, 40, '#ff8a9a', 0.55 + 0.2 * Math.sin(t * 4));
  drawHeart(h.x, y + 4, 13, 1);
}
function drawGate(g, L, t) {
  if (g.closed < 0.02) return;
  const top = L.ceilAt(g.x), bot = L.floorAt(g.x), h = (bot - top) * g.closed, P = L.st.pal;
  for (let i = -1; i <= 1; i++) {
    const x = g.x + i * 14, hh = h * (0.92 + 0.08 * Math.sin(i * 2 + 1));
    ctx.fillStyle = grad(x - 10, 0, x + 10, 0, [[0, P.rockDark], [0.5, P.rock], [1, P.rockDark]]);
    ctx.beginPath(); ctx.moveTo(x - 11, bot + 10); ctx.lineTo(x - 9, bot - hh / 2 - 6); ctx.lineTo(x, bot - hh / 2 - 22); ctx.lineTo(x + 9, bot - hh / 2 - 6); ctx.lineTo(x + 11, bot + 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 11, top - 10); ctx.lineTo(x - 9, top + hh / 2 + 6); ctx.lineTo(x, top + hh / 2 + 22); ctx.lineTo(x + 9, top + hh / 2 + 6); ctx.lineTo(x + 11, top - 10); ctx.fill();
  }
  if (g.closed > 0.9) { ctx.strokeStyle = `rgba(255,120,100,${0.3 + 0.2 * Math.sin(t * 6)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(g.x, top); ctx.lineTo(g.x, bot); ctx.stroke(); }
}
function drawChaser(C, L, t, camY) {
  const x = C.cx;
  // the water behind the chaser goes dark
  ctx.fillStyle = 'rgba(4,2,10,0.45)'; ctx.fillRect(x - 3000, camY - 100, 3000 - 60, V.h + 200);
  if (C.kind === 'collapse') {
    const top = L.ceilAt(x), bot = L.floorAt(x);
    ctx.fillStyle = grad(x - 200, 0, x + 30, 0, [[0, '#120810'], [1, '#3c2a3a']]);
    ctx.beginPath(); ctx.moveTo(x - 600, top - 60);
    for (let y = top - 60; y <= bot + 60; y += 40) ctx.lineTo(x + Math.sin(y * 0.05 + t * 8) * 18 + ((y * 7) % 30), y);
    ctx.lineTo(x - 600, bot + 60); ctx.fill();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#5a4050'; ctx.beginPath(); ctx.arc(x + ((i * 53 + t * 120) % 120) - 40, top + ((i * 97 + t * 260) % (bot - top)), 10 + i % 3 * 5, 0, TAU); ctx.fill(); }
    for (const r of C.rocks) { if (r.t > 0) { ctx.fillStyle = `rgba(255,60,60,${0.25 + 0.2 * Math.sin(t * 20)})`; ctx.beginPath(); ctx.ellipse(r.x, L.floorAt(r.x) - 6, r.r * 1.4, 10, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,90,90,0.4)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x, L.ceilAt(r.x)); ctx.lineTo(r.x, L.floorAt(r.x)); ctx.stroke(); ctx.setLineDash([]); } else { ctx.fillStyle = '#6a4c5c'; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.fill(); } }
    return;
  }
  const y = clamp(PL.y, L.ceilAt(x) + 120, L.floorAt(x) - 120);
  ctx.save(); ctx.translate(x - (C.kind === 'gulper' ? 60 : 110), y);
  if (C.kind === 'gulper') ART.gulper({ r: 130, t, state: 'chase', flash: 0 });
  else ART.barracuda({ r: 120, t, state: 'dash', tele: 0, flash: 0, variant: '', vis: 1 });
  ctx.restore();
}

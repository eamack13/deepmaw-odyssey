// Painting the drowned city. Grandeur from cheap tricks: gradients, cached glow sprites,
// additive wedges for the Lighthouse beam, a few hundred rain streaks. No per-pixel effects.
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { LANDMARKS, LIGHTHOUSE_X, NEXUS_WIDTH, isOpen, type Landmark } from './layout';
import { mulberry32 } from '../../engine/rng';

const TAU = Math.PI * 2;
export const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];

export interface Scene2D {
  D: DeepAPI;
  s: GameState;
  t: number;
  camX: number;
  lift: number; // how far the world is pushed down to show the top of the Lighthouse
  gy: number; // ground line in screen space (before lift)
  lit: number; // lamps lit, possibly fractional during the kindling cinematic
  flash: number; // lightning
  quality: number; // 0 low .. 2 high
}

// ---------- cached procedural layouts ----------
const R = mulberry32(1414);
const SKYLINE = Array.from({ length: 70 }, (_, i) => ({ x: i * 150 + R() * 80, w: 50 + R() * 90, h: 120 + R() * 260, spire: R() < 0.45, dome: R() < 0.2, seed: R() }));
const MIDROW = Array.from({ length: 48 }, (_, i) => ({ x: i * 180 + R() * 60, w: 110 + R() * 70, h: 150 + R() * 170, roof: R() < 0.5 ? 'gable' : R() < 0.5 ? 'spire' : 'flat', seed: R() }));
const RAIN = Array.from({ length: 260 }, () => ({ x: R(), y: R(), z: 0.4 + R() * 0.8, l: 0.6 + R() * 0.6 }));
const STARS = Array.from({ length: 90 }, () => ({ x: R(), y: R() * 0.5, b: R() }));
const PEOPLE = Array.from({ length: 40 }, () => ({ x: R() * NEXUS_WIDTH, sp: (R() < 0.5 ? -1 : 1) * (14 + R() * 18), h: 0.7 + R() * 0.25, umb: R() < 0.5, seed: R() }));

const hash = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const litFraction = (lit: number) => Math.min(0.92, 0.1 + lit * 0.075 + Math.min(1, lit) * 0.08);

export function drawSky(c: Scene2D) {
  const { D, t } = c, ctx = D.ctx, V = D.V, k = Math.min(1, c.lit / 12);
  const g = ctx.createLinearGradient(0, 0, 0, V.h);
  g.addColorStop(0, D.util.mix('#0d0816', '#1a2a4a', k));
  g.addColorStop(0.55, D.util.mix('#241a36', '#5a4a6a', k));
  g.addColorStop(1, D.util.mix('#3a2a40', '#c08a6a', k * 0.8));
  ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
  // stars show through where the clouds thin (more as the city brightens)
  ctx.fillStyle = '#ffffff';
  for (const st of STARS) { const a = (0.15 + k * 0.5) * (0.5 + 0.5 * Math.sin(t * (0.5 + st.b) + st.b * 20)); if (a < 0.05) continue; ctx.globalAlpha = a; ctx.fillRect(((st.x * V.w * 1.5 - c.camX * 0.02) % V.w + V.w) % V.w, st.y * V.h + c.lift * 0.1, 1.5, 1.5); }
  ctx.globalAlpha = 1;
  // a moon behind cloud
  D.ui.glow(V.w * 0.78 - c.camX * 0.01, V.h * 0.16 + c.lift * 0.1, 140, '#d8d0ff', 0.25 + k * 0.2);
  ctx.fillStyle = `rgba(230,225,255,${0.35 + k * 0.3})`; ctx.beginPath(); ctx.arc(V.w * 0.78 - c.camX * 0.01, V.h * 0.16 + c.lift * 0.1, 26, 0, TAU); ctx.fill();
  // cloud banks
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 330 - c.camX * 0.05 + t * (6 + i)) % (V.w + 600) + V.w + 600) % (V.w + 600) - 300, cy = 60 + (i % 3) * 70 + c.lift * 0.15;
    ctx.fillStyle = `rgba(${40 + k * 60},${30 + k * 50},${60 + k * 50},${0.5 - k * 0.2})`;
    ctx.beginPath(); ctx.ellipse(cx, cy, 260, 50, 0, 0, TAU); ctx.fill();
  }
  // lightning: the whole sky, for a heartbeat
  if (c.flash > 0) { ctx.fillStyle = `rgba(220,220,255,${c.flash * 0.35})`; ctx.fillRect(0, 0, V.w, V.h); }
}

export function drawLightning(c: Scene2D, bolt: { x: number; seed: number; a: number } | null) {
  if (!bolt || bolt.a <= 0) return;
  const ctx = c.D.ctx, r = mulberry32(bolt.seed);
  ctx.strokeStyle = `rgba(240,240,255,${bolt.a})`; ctx.lineWidth = 2.5; ctx.beginPath();
  let x = bolt.x, y = 0; ctx.moveTo(x, y);
  while (y < c.D.V.h * 0.55) { x += (r() - 0.5) * 40; y += 20 + r() * 30; ctx.lineTo(x, y); }
  ctx.stroke();
}

function windowsGrid(c: Scene2D, x: number, y: number, w: number, h: number, cols: number, rows: number, seed: number, frac: number) {
  const ctx = c.D.ctx, ww = w / (cols * 2 + 1), wh = h / (rows * 2 + 1);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const on = hash(seed * 97 + i, j) < frac;
    const wx = x + ww * (1 + i * 2), wy = y + wh * (1 + j * 2);
    if (on) {
      const fl = 0.75 + 0.25 * Math.sin(c.t * (3 + hash(i, j) * 5) + seed * 9);
      ctx.fillStyle = `rgba(255,${170 + 40 * fl | 0},90,${0.85 * fl})`;
    } else ctx.fillStyle = 'rgba(10,8,18,0.7)';
    ctx.fillRect(wx, wy, ww, wh * 1.2);
  }
}

export function drawSkyline(c: Scene2D) {
  const { D } = c, ctx = D.ctx, V = D.V, k = Math.min(1, c.lit / 12);
  // far: spires and domes (parallax 0.15)
  const baseF = c.gy - 140 + c.lift * 0.35;
  ctx.fillStyle = D.util.mix('#1e1630', '#3a3050', k);
  for (const b of SKYLINE) {
    const x = b.x - c.camX * 0.15; if (x < -200 || x > V.w + 200) continue;
    ctx.fillRect(x, baseF - b.h, b.w, b.h + 200);
    if (b.spire) { ctx.beginPath(); ctx.moveTo(x, baseF - b.h); ctx.lineTo(x + b.w / 2, baseF - b.h - b.h * 0.6); ctx.lineTo(x + b.w, baseF - b.h); ctx.fill(); }
    else if (b.dome) { ctx.beginPath(); ctx.arc(x + b.w / 2, baseF - b.h, b.w / 2, Math.PI, TAU); ctx.fill(); }
  }
  // tiny lit windows on the far skyline
  for (const b of SKYLINE) {
    const x = b.x - c.camX * 0.15; if (x < -200 || x > V.w + 200) continue;
    for (let j = 0; j < 6; j++) if (hash(b.seed * 50, j) < litFraction(c.lit) * 0.8) { ctx.fillStyle = 'rgba(255,190,110,0.6)'; ctx.fillRect(x + 8 + hash(j, b.seed) * (b.w - 16), baseF - b.h + 12 + j * 22, 3, 4); }
  }
  // mid: row houses (parallax 0.45)
  const baseM = c.gy - 40 + c.lift * 0.6;
  for (const b of MIDROW) {
    const x = b.x - c.camX * 0.45; if (x < -250 || x > V.w + 250) continue;
    ctx.fillStyle = D.util.mix('#1a1426', '#3a3048', k);
    ctx.fillRect(x, baseM - b.h, b.w, b.h + 100);
    ctx.beginPath();
    if (b.roof === 'gable') { ctx.moveTo(x - 6, baseM - b.h); ctx.lineTo(x + b.w / 2, baseM - b.h - 50); ctx.lineTo(x + b.w + 6, baseM - b.h); }
    else if (b.roof === 'spire') { ctx.moveTo(x + b.w * 0.35, baseM - b.h); ctx.lineTo(x + b.w / 2, baseM - b.h - 110); ctx.lineTo(x + b.w * 0.65, baseM - b.h); }
    ctx.fill();
    windowsGrid(c, x, baseM - b.h + 10, b.w, b.h - 30, 3, 4, b.seed * 100, litFraction(c.lit) * 0.9);
  }
}

/** The Lighthouse: tall enough that you have to look up. Its lantern room holds fourteen lamps. */
export function drawLighthouse(c: Scene2D, x: number) {
  const { D, t } = c, ctx = D.ctx, gy = c.gy, k = c.lit;
  const H = 520, wb = 140, wt = 88;
  // tower
  const tg = D.ui.grad(x - wb, 0, x + wb, 0, [[0, '#1a1622'], [0.35, '#4a4458'], [0.6, '#5a5468'], [1, '#141018']]);
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.moveTo(x - wb, gy); ctx.lineTo(x - wt, gy - H); ctx.lineTo(x + wt, gy - H); ctx.lineTo(x + wb, gy); ctx.closePath(); ctx.fill();
  // stone courses and a spiral of windows
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  for (let y = 60; y < H; y += 60) { const w = wb + (wt - wb) * (y / H); ctx.beginPath(); ctx.moveTo(x - w, gy - y); ctx.lineTo(x + w, gy - y); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const y = 80 + i * 74, w = wb + (wt - wb) * (y / H), wx = x + Math.sin(i * 1.3) * w * 0.5; const on = i < 1 + k * 0.7; ctx.fillStyle = on ? `rgba(255,200,120,${0.7 + 0.2 * Math.sin(t * 3 + i)})` : 'rgba(10,8,16,0.8)'; ctx.beginPath(); ctx.roundRect(wx - 7, gy - y - 14, 14, 24, 7); ctx.fill(); }
  // door
  ctx.fillStyle = '#1a0e0a'; ctx.beginPath(); ctx.moveTo(x - 30, gy); ctx.lineTo(x - 30, gy - 70); ctx.arc(x, gy - 70, 30, Math.PI, TAU); ctx.lineTo(x + 30, gy); ctx.fill();
  D.ui.glow(x, gy - 50, 60, '#ffb35a', 0.25 + k * 0.05);
  // gallery and lantern room
  const ly = gy - H;
  ctx.fillStyle = '#2a2430'; ctx.fillRect(x - wt - 26, ly - 10, (wt + 26) * 2, 14);
  ctx.strokeStyle = '#4a4458'; ctx.lineWidth = 2; for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(x + i * 11, ly - 10); ctx.lineTo(x + i * 11, ly - 34); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x - wt - 26, ly - 34); ctx.lineTo(x + wt + 26, ly - 34); ctx.stroke();
  // the glass room with fourteen lamps
  const lw = 70, lh = 90, lyy = ly - 10 - lh;
  const brightness = beamStrength(c);
  ctx.fillStyle = `rgba(${40 + 200 * brightness | 0},${30 + 180 * brightness | 0},${50 + 100 * brightness | 0},0.9)`;
  ctx.fillRect(x - lw, lyy, lw * 2, lh);
  for (let i = 0; i < 14; i++) {
    const lx = x - lw + 10 + (i % 7) * ((lw * 2 - 20) / 6), lyl = lyy + 26 + Math.floor(i / 7) * 38;
    const on = i < Math.floor(k), part = i === Math.floor(k) ? k - Math.floor(k) : 0, last = i === 13;
    if (on || part > 0) D.ui.glow(lx, lyl, 18, '#fff1c8', on ? 0.9 : part);
    ctx.fillStyle = on ? '#fff6d8' : last ? 'rgba(255,90,110,0.25)' : 'rgba(255,240,200,0.12)';
    ctx.beginPath(); ctx.arc(lx, lyl, 5, 0, TAU); ctx.fill();
  }
  // the last lamp still burning (barely), before any are relit
  if (k < 1) { const f = 0.3 + 0.7 * Math.max(0, Math.sin(t * 7) * Math.sin(t * 3.1)); D.ui.glow(x, lyy + 45, 50, '#ffd890', f * 0.6); }
  ctx.strokeStyle = '#1a1622'; ctx.lineWidth = 3; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * lw / 2.5, lyy); ctx.lineTo(x + i * lw / 2.5, lyy + lh); ctx.stroke(); }
  // roof and finial
  ctx.fillStyle = '#1a1622'; ctx.beginPath(); ctx.moveTo(x - lw - 14, lyy); ctx.quadraticCurveTo(x, lyy - 80, x + lw + 14, lyy); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 4, lyy - 50); ctx.lineTo(x, lyy - 110); ctx.lineTo(x + 4, lyy - 50); ctx.fill();
  return { lampX: x, lampY: lyy + 45 };
}

/** 0..1: how strong the beam is. Below one lamp it stutters; it grows with every lamp. */
export function beamStrength(c: Scene2D) {
  const base = 0.3 + Math.min(1, c.lit / 12) * 0.7 + Math.min(1, c.lit) * 0.15;
  if (c.lit >= 1) return base;
  const st = Math.sin(c.t * 5.3) * Math.sin(c.t * 1.7 + 1) > -0.2 ? 1 : 0.15; // the dying light sputters
  return base * st;
}

/** The beam sweeps the whole scene (additive wedge). Screen-space, drawn over the sky and city. */
export function drawBeam(c: Scene2D, lampX: number, lampY: number) {
  const { D, t } = c, ctx = D.ctx, V = D.V;
  const str = beamStrength(c);
  if (str < 0.02) return;
  const a = t * (0.45 + c.lit * 0.01);
  const side = Math.cos(a), toward = Math.sin(a);
  const len = 3400 * Math.abs(side) + 200, spread = 90 + 60 * (1 - Math.abs(side));
  const sx = lampX - c.camX, sy = lampY + c.lift;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ex = sx + Math.sign(side) * len, ey = sy + 40 + Math.abs(side) * 120;
  const g = ctx.createLinearGradient(sx, sy, ex, ey);
  g.addColorStop(0, `rgba(255,240,200,${0.5 * str})`); g.addColorStop(0.4, `rgba(255,230,180,${0.2 * str})`); g.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy - 8); ctx.lineTo(ex, ey - spread); ctx.lineTo(ex, ey + spread); ctx.lineTo(sx, sy + 8); ctx.closePath(); ctx.fill();
  // when it swings to face you, the lamp flares
  if (toward > 0.7) D.ui.glow(sx, sy, 80 + 260 * (toward - 0.7) / 0.3, '#fff1c8', str * (toward - 0.7) / 0.3);
  D.ui.glow(sx, sy, 60, '#fff1c8', str * 0.6);
  ctx.restore();
  // what the beam touches lights up: a moving pool of light on the street
  if (Math.abs(side) > 0.2) {
    const hitX = sx + Math.sign(side) * Math.min(len * 0.6, V.w), gy = c.gy + c.lift;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; D.ui.glow(hitX, gy - 30, 220, '#fff1c8', 0.12 * str); ctx.restore();
  }
}

/** Facades along the promenade (world layer: caller translates by -camX, +lift). */
export function drawLandmark(c: Scene2D, l: Landmark, hot: boolean) {
  const { D, t, s } = c, ctx = D.ctx, gy = c.gy, x = l.x, open = isOpen(s, l), frac = litFraction(c.lit);
  const L = x - l.w / 2, top = gy - l.h;
  const stone = (a: string, b: string) => D.ui.grad(L, 0, L + l.w, 0, [[0, a], [0.5, b], [1, a]]);
  switch (l.kind) {
    case 'steps': {
      ctx.fillStyle = '#2a2632';
      for (let i = 0; i < 7; i++) { ctx.fillRect(L + i * 26, gy - 4 + i * 0, 26 * (7 - i) + 140, 6); }
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#2a2632' : '#322e3c'; ctx.fillRect(L - 60 + i * 30, gy + 4 + i * 9, 220, 9); }
      break;
    }
    case 'tidegate': {
      // a stone arch standing in the water, the Deep swirling inside it
      const ax = x, aw = 80, ah = 230;
      ctx.save(); ctx.beginPath(); ctx.moveTo(ax - aw, gy); ctx.lineTo(ax - aw, gy - ah + aw); ctx.arc(ax, gy - ah + aw, aw, Math.PI, TAU); ctx.lineTo(ax + aw, gy); ctx.closePath(); ctx.clip();
      const pg = ctx.createLinearGradient(0, gy - ah, 0, gy); pg.addColorStop(0, '#0a3a4a'); pg.addColorStop(1, '#02121a'); ctx.fillStyle = pg; ctx.fillRect(ax - aw, gy - ah, aw * 2, ah);
      for (let i = 0; i < 6; i++) { const fx = ax - aw + ((i * 47 + t * (20 + i * 6)) % (aw * 2 + 40)) - 20, fy = gy - 40 - i * 30; ctx.save(); ctx.translate(fx, fy); ctx.scale(0.7, 0.7); D.ui.drawFish(18, 8, { phase: t * 10 + i, back: '#1f5d8a', body: '#3fb1c2', bellyCol: '#e6f7f1', fin: 'rgba(110,205,225,0.8)', eye: 0.24 }); ctx.restore(); }
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(127,227,255,${0.25 - i * 0.06})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ax, gy - ah * 0.45, 20 + i * 24 + Math.sin(t * 2 + i) * 6, t + i, t + i + 4); ctx.stroke(); }
      ctx.restore();
      ctx.fillStyle = stone('#2a2632', '#4a4458');
      ctx.fillRect(ax - aw - 26, gy - ah + 40, 26, ah - 40); ctx.fillRect(ax + aw, gy - ah + 40, 26, ah - 40);
      ctx.beginPath(); ctx.arc(ax, gy - ah + aw, aw + 26, Math.PI, TAU); ctx.arc(ax, gy - ah + aw, aw, TAU, Math.PI, true); ctx.fill();
      D.ui.glow(ax, gy - ah * 0.45, 120, '#7fe3ff', 0.35 + 0.1 * Math.sin(t * 2));
      ctx.fillStyle = '#c9a24a'; ctx.font = `700 13px "Cormorant Garamond", serif`; ctx.textAlign = 'center'; ctx.fillText('DESCENDE', ax, gy - ah - 6);
      break;
    }
    case 'plaque': {
      ctx.fillStyle = '#2a2420'; ctx.fillRect(x - 3, gy - 50, 6, 50);
      ctx.fillStyle = '#b8913a'; ctx.fillRect(x - 18, gy - 64, 36, 22); ctx.strokeStyle = '#6a5020'; ctx.strokeRect(x - 16, gy - 62, 32, 18);
      break;
    }
    case 'note': {
      const read = !!s.odyssey.flags.readNoteD;
      ctx.fillStyle = '#4a4450'; ctx.beginPath(); ctx.ellipse(x, gy - 6, 14, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = read ? 'rgba(230,220,200,0.5)' : '#f0e6d0'; ctx.save(); ctx.translate(x + 8, gy - 4); ctx.rotate(0.3); ctx.fillRect(-8, -5, 16, 10); ctx.restore();
      if (!read) D.ui.glow(x + 6, gy - 6, 26, '#ff8aa0', 0.4 + 0.3 * Math.sin(t * 3));
      break;
    }
    case 'market': {
      // a rowing boat turned into a stall, under a patched canopy strung with lanterns
      ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.moveTo(L + 20, gy - 70); ctx.quadraticCurveTo(x, gy + 10, L + l.w - 20, gy - 70); ctx.lineTo(L + l.w - 30, gy - 80); ctx.lineTo(L + 30, gy - 80); ctx.fill();
      ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 3; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(L + 30 + i * 2, gy - 80 + i * 14); ctx.quadraticCurveTo(x, gy - 60 + i * 20, L + l.w - 30 - i * 2, gy - 80 + i * 14); ctx.stroke(); }
      ctx.fillStyle = '#2a2018'; ctx.fillRect(L + 24, gy - 200, 8, 130); ctx.fillRect(L + l.w - 32, gy - 200, 8, 130);
      ctx.fillStyle = '#6a2a3a'; ctx.beginPath(); ctx.moveTo(L, gy - 190); for (let i = 0; i <= 8; i++) ctx.lineTo(L + (l.w / 8) * i, gy - 200 - (i % 2) * 18); ctx.lineTo(L + l.w, gy - 170); for (let i = 8; i >= 0; i--) ctx.lineTo(L + (l.w / 8) * i, gy - 170 + (i % 2) * 8); ctx.fill();
      for (let i = 0; i < 5; i++) { const lx = L + 40 + i * (l.w - 80) / 4, ly = gy - 160 + Math.sin(t * 1.5 + i) * 3; ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx, gy - 172); ctx.lineTo(lx, ly); ctx.stroke(); D.ui.glow(lx, ly + 6, 30, i % 2 ? '#ffb35a' : '#9fe0c0', 0.8); ctx.fillStyle = '#ffe0a0'; ctx.fillRect(lx - 3, ly, 6, 10); }
      for (let i = 0; i < 7; i++) { ctx.fillStyle = ['rgba(160,220,180,0.6)', 'rgba(220,180,120,0.6)', 'rgba(180,140,220,0.6)'][i % 3]; ctx.fillRect(L + 50 + i * 30, gy - 100 - (i % 2) * 8, 16, 22); }
      break;
    }
    case 'lighthouse': break; // drawn separately (it is too big to be a facade)
    case 'studio': {
      // a crooked house with a red door and a tall north window
      ctx.save(); ctx.translate(x, gy); ctx.transform(1, 0, -0.06, 1, 0, 0);
      ctx.fillStyle = stone('#2a1a24', '#4a3040'); ctx.fillRect(-l.w / 2, -l.h, l.w, l.h);
      ctx.fillStyle = '#1a0e16'; ctx.beginPath(); ctx.moveTo(-l.w / 2 - 14, -l.h); ctx.lineTo(-20, -l.h - 120); ctx.lineTo(l.w / 2 + 14, -l.h); ctx.fill();
      ctx.fillStyle = `rgba(255,200,150,${0.5 + 0.2 * Math.sin(t)})`; ctx.fillRect(-l.w / 2 + 30, -l.h + 30, 110, 160);
      ctx.strokeStyle = '#1a0e16'; ctx.lineWidth = 4; for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-l.w / 2 + 30 + i * 36, -l.h + 30); ctx.lineTo(-l.w / 2 + 30 + i * 36, -l.h + 190); ctx.stroke(); }
      ctx.fillStyle = 'rgba(40,20,30,0.85)'; ctx.fillRect(-l.w / 2 + 70, -l.h + 90, 30, 50); ctx.fillRect(-l.w / 2 + 82, -l.h + 140, 6, 40); // an easel in the window
      ctx.fillStyle = '#9a1a2a'; ctx.beginPath(); ctx.roundRect(40, -100, 54, 100, [27, 27, 0, 0]); ctx.fill();
      ctx.fillStyle = '#e8c060'; ctx.beginPath(); ctx.arc(84, -50, 3, 0, TAU); ctx.fill();
      ctx.restore();
      D.ui.glow(x - 60, gy - l.h + 100, 120, '#ffc890', 0.3);
      break;
    }
    default: {
      // generic gothic facades: archive, post office, board, forge, wardrobe, trophies, rush
      if (l.kind === 'board') {
        ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 4 - l.w / 2, gy - 150, 8, 150); ctx.fillRect(x - 4 + l.w / 2, gy - 150, 8, 150);
        ctx.fillStyle = '#4a3420'; ctx.fillRect(L, gy - 150, l.w, 90);
        for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(240,230,210,0.85)'; ctx.save(); ctx.translate(L + 18 + i * 21, gy - 120 + (i % 2) * 18); ctx.rotate(hash(i, 3) - 0.5); ctx.fillRect(-8, -10, 16, 20); ctx.restore(); }
        break;
      }
      if (l.kind === 'skystair' || l.kind === 'irongate' || l.kind === 'well' || l.kind === 'pier' || l.kind === 'observatory') { drawPortalLandmark(c, l, open); break; }
      const roof = l.kind === 'archive' ? 'dome' : l.kind === 'trophies' ? 'spire' : 'gable';
      ctx.fillStyle = stone(l.kind === 'forge' ? '#2a1a14' : '#24202e', l.kind === 'forge' ? '#4a3024' : '#46405a');
      ctx.fillRect(L, top, l.w, l.h);
      ctx.beginPath();
      if (roof === 'dome') { ctx.arc(x, top, l.w * 0.38, Math.PI, TAU); ctx.fill(); ctx.fillRect(x - 3, top - l.w * 0.38 - 40, 6, 40); }
      else if (roof === 'spire') { ctx.moveTo(L, top); ctx.lineTo(x, top - 200); ctx.lineTo(L + l.w, top); ctx.fill(); }
      else { ctx.moveTo(L - 12, top); ctx.lineTo(x, top - 90); ctx.lineTo(L + l.w + 12, top); ctx.fill(); }
      if (l.kind === 'archive') {
        for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(80,72,100,0.9)'; ctx.fillRect(L + 20 + i * (l.w - 40) / 5 - 9, top + 60, 18, l.h - 60); }
        D.ui.glow(x, top + 40, 70, '#c8b8ff', 0.5); ctx.fillStyle = 'rgba(200,184,255,0.8)'; ctx.beginPath(); ctx.arc(x, top + 40, 26, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#24202e'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.beginPath(); ctx.moveTo(x, top + 40); ctx.lineTo(x + Math.cos(a) * 26, top + 40 + Math.sin(a) * 26); ctx.stroke(); }
      } else windowsGrid(c, L + 10, top + 20, l.w - 20, l.h - 110, 3, 3, l.x, open ? frac : 0.02);
      // door
      ctx.fillStyle = open ? '#2a1a10' : '#120c0a'; ctx.beginPath(); ctx.roundRect(x - 22, gy - 80, 44, 80, [22, 22, 0, 0]); ctx.fill();
      if (open) D.ui.glow(x, gy - 40, 40, '#ffb35a', 0.35);
      if (l.kind === 'rush') { for (let i = 0; i < 9; i++) { ctx.fillStyle = ['#ff5a6a', '#ffcf6a', '#7fe3ff'][i % 3]; ctx.beginPath(); ctx.moveTo(L + i * l.w / 9, top + 10); ctx.lineTo(L + (i + 0.5) * l.w / 9, top + 30); ctx.lineTo(L + (i + 1) * l.w / 9, top + 10); ctx.fill(); } }
      if (!open) chains(c, x, gy - 40);
    }
  }
  // the lamp sigil on everything still closed: you can see what you're working toward
  if (!open && l.needLamp) {
    ctx.fillStyle = 'rgba(255,241,200,0.12)'; ctx.beginPath(); ctx.arc(x, gy - l.h - 30, 18, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,241,200,0.55)'; ctx.font = '700 14px "Cormorant Garamond", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ROMAN[l.needLamp], x, gy - l.h - 30);
  }
  if (hot) { D.ui.glow(x, gy - Math.min(l.h, 260) / 2, Math.min(260, l.w), '#fff1c8', 0.12 + 0.05 * Math.sin(t * 4)); }
}

function chains(c: Scene2D, x: number, y: number) {
  const ctx = c.D.ctx; ctx.strokeStyle = 'rgba(120,110,100,0.9)'; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(x + i * 7, y + Math.abs(i) * 2, 4, 2.5, 0.4 * (i % 2 ? 1 : -1), 0, TAU); ctx.stroke(); }
}

/** Portals to other worlds show a glimpse of the world beyond, even while locked. */
function drawPortalLandmark(c: Scene2D, l: Landmark, open: boolean) {
  const { D, t } = c, ctx = D.ctx, gy = c.gy, x = l.x;
  const glimpse = (cx: number, cy: number, r: number, kind: string) => {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
    if (kind === 'skyward') {
      const g = ctx.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, '#9fd8ff'); g.addColorStop(1, '#ffe8b0'); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(cx - r + ((i * 40 + t * 12) % (r * 2 + 40)), cy + 10 - i * 14, 22, 9, 0, 0, TAU); ctx.fill(); }
      const px = cx - r + ((t * 30) % (r * 2 + 30)); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(px + 8, cy - 8); ctx.lineTo(px - 6, cy - 12); ctx.lineTo(px - 2, cy - 6); ctx.fill();
    } else if (kind === 'irontide') {
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(120,100,90,${0.5})`; ctx.beginPath(); ctx.arc(cx - r + i * r * 0.5, cy - ((t * 10 + i * 20) % (r * 2)) + r, 14 + i * 3, 0, TAU); ctx.fill(); }
      D.ui.glow(cx, cy + r * 0.6, r, '#ff7a3a', 0.6 + 0.3 * Math.sin(t * 5));
      ctx.fillStyle = '#1a1410'; ctx.fillRect(cx - r * 0.7, cy + r * 0.3, r * 1.4, r * 0.3); ctx.fillRect(cx - r * 0.2, cy + r * 0.15, r * 0.5, r * 0.2); ctx.fillRect(cx + r * 0.2, cy + r * 0.2, r * 0.6, 4);
    } else if (kind === 'grotto') {
      ctx.fillStyle = '#062a26'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      for (let i = 0; i < 10; i++) D.ui.glow(cx + Math.sin(i * 2 + t * 0.4) * r * 0.7, cy + Math.cos(i * 3 + t * 0.3) * r * 0.7, 8, '#7fffe0', 0.8);
    } else if (kind === 'armada') {
      ctx.fillStyle = '#5a646e'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); ctx.fillStyle = '#3a424a'; ctx.fillRect(cx - r, cy + 4, r * 2, r);
      ctx.fillStyle = '#20262c'; ctx.fillRect(cx - r * 0.6 + Math.sin(t * 0.2) * 6, cy - 4, r * 0.9, 8); ctx.fillRect(cx - r * 0.3 + Math.sin(t * 0.2) * 6, cy - 14, 10, 10);
    } else {
      ctx.fillStyle = '#0b1230'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 12; i++) ctx.fillRect(cx - r + hash(i, 1) * r * 2, cy - r + hash(i, 2) * r * 2, 1.5, 1.5);
      ctx.fillStyle = '#4a8adf'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#6ac86a'; ctx.beginPath(); ctx.ellipse(cx - 4 + ((t * 6) % 20) - 10, cy - 3, 7, 5, 0, 0, TAU); ctx.fill();
    }
    if (!open) { ctx.fillStyle = 'rgba(10,8,18,0.45)'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); }
    ctx.restore();
    ctx.strokeStyle = open ? '#fff1c8' : '#6a6070'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    if (open) D.ui.glow(cx, cy, r * 1.6, '#fff1c8', 0.25 + 0.1 * Math.sin(t * 3));
  };
  switch (l.kind) {
    case 'skystair': {
      // a spiral stair winding up into cloud
      ctx.fillStyle = '#2a2632'; ctx.fillRect(x - 10, gy - l.h, 20, l.h);
      for (let i = 0; i < 22; i++) { const y = gy - 20 - i * 22, side = Math.sin(i * 0.8); ctx.fillStyle = i % 2 ? '#3a3448' : '#443e54'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * 60, y - 6); ctx.lineTo(x + side * 60, y + 4); ctx.lineTo(x, y + 10); ctx.fill(); }
      ctx.fillStyle = 'rgba(200,190,220,0.25)'; ctx.beginPath(); ctx.ellipse(x, gy - l.h, 120, 40, 0, 0, TAU); ctx.fill();
      glimpse(x, gy - l.h + 10, 46, 'skyward');
      if (open) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const y = gy - 100 - i * 60, ph = (t * 80 + i * 50) % 200; ctx.beginPath(); ctx.moveTo(x - 100 + ph, y); ctx.quadraticCurveTo(x - 60 + ph, y - 10, x - 20 + ph, y); ctx.stroke(); } }
      break;
    }
    case 'irongate': {
      ctx.fillStyle = '#2a2420'; ctx.fillRect(x - l.w / 2, gy - l.h, l.w, l.h);
      glimpse(x, gy - l.h * 0.55, 70, 'irontide');
      ctx.strokeStyle = '#6a3a20'; ctx.lineWidth = 6; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 20, gy); ctx.lineTo(x + i * 20, gy - l.h * 0.85); ctx.stroke(); }
      ctx.fillStyle = '#8a4a26'; ctx.fillRect(x - l.w / 2, gy - l.h * 0.85, l.w, 14);
      break;
    }
    case 'well': {
      ctx.fillStyle = '#3a3a40'; ctx.beginPath(); ctx.ellipse(x, gy - 40, 60, 18, 0, 0, TAU); ctx.fill(); ctx.fillRect(x - 60, gy - 40, 120, 40);
      ctx.fillStyle = '#2a2a30'; ctx.fillRect(x - 50, gy - 150, 8, 110); ctx.fillRect(x + 42, gy - 150, 8, 110); ctx.fillRect(x - 56, gy - 156, 112, 10);
      glimpse(x, gy - 95, 34, 'grotto');
      break;
    }
    case 'pier': {
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - l.w / 2, gy - 10, l.w + 200, 10); for (let i = 0; i < 6; i++) ctx.fillRect(x - l.w / 2 + i * 50, gy - 10, 8, 40);
      glimpse(x, gy - 110, 50, 'armada');
      break;
    }
    case 'observatory': {
      ctx.fillStyle = '#24202e'; ctx.fillRect(x - 40, gy - l.h + 60, 80, l.h - 60);
      ctx.beginPath(); ctx.arc(x, gy - l.h + 60, 50, Math.PI, TAU); ctx.fill();
      ctx.strokeStyle = '#46405a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, gy - l.h + 40); ctx.lineTo(x + 60, gy - l.h - 10); ctx.stroke();
      glimpse(x + 40, gy - l.h - 90, 40, 'smallworld');
      break;
    }
  }
}

/** Ankle-deep water over the promenade: shimmering reflections of every light. */
export function drawWater(c: Scene2D, lights: { x: number; col: string; a: number }[]) {
  const { D, t } = c, ctx = D.ctx, V = D.V, gy = c.gy + c.lift;
  const g = ctx.createLinearGradient(0, gy, 0, V.h);
  g.addColorStop(0, 'rgba(20,16,34,0.55)'); g.addColorStop(1, 'rgba(6,4,12,0.95)');
  ctx.fillStyle = g; ctx.fillRect(0, gy, V.w, V.h - gy);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const L of lights) {
    const sx = L.x - c.camX; if (sx < -80 || sx > V.w + 80) continue;
    for (let i = 0; i < 6; i++) { const y = gy + 6 + i * 9, w = 14 + i * 5 + Math.sin(t * 3 + i + L.x) * 6; ctx.fillStyle = hexA(L.col, L.a * (0.35 - i * 0.05)); ctx.fillRect(sx - w / 2 + Math.sin(t * 2 + i * 1.7) * 4, y, w, 2); }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(200,210,255,0.12)'; ctx.lineWidth = 1;
  for (let i = 0; i < 18; i++) { const x = ((i * 173 - c.camX) % V.w + V.w) % V.w, y = gy + 8 + (i % 5) * 12; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30, y); ctx.stroke(); }
}

export function drawRain(c: Scene2D, dt: number) {
  const { D, t } = c, ctx = D.ctx, V = D.V;
  const n = Math.round((RAIN.length - c.lit * 16) * (c.quality === 0 ? 0.5 : 1));
  if (n <= 0) return;
  ctx.strokeStyle = 'rgba(190,200,230,0.28)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const r = RAIN[i], sp = 900 * r.z;
    const x = ((r.x * V.w * 1.2 - c.camX * r.z * 0.6 - t * 120 * r.z) % (V.w * 1.2) + V.w * 1.2) % (V.w * 1.2) - V.w * 0.1;
    const y = ((r.y * V.h + t * sp) % (V.h + 40)) - 20;
    ctx.moveTo(x, y); ctx.lineTo(x - 4 * r.z, y + 18 * r.l * r.z);
  }
  ctx.stroke();
  void dt;
}

/** Background townsfolk: more of them on the streets with every lamp. */
export function drawTownsfolk(c: Scene2D) {
  const { D, t } = c, ctx = D.ctx, n = Math.min(PEOPLE.length, 3 + Math.floor(c.lit * 3)), gy = c.gy - 6;
  for (let i = 0; i < n; i++) {
    const p = PEOPLE[i];
    const x = ((p.x + t * p.sp) % NEXUS_WIDTH + NEXUS_WIDTH) % NEXUS_WIDTH;
    if (x - c.camX < -60 || x - c.camX > D.V.w + 60) continue;
    if (Math.abs(x - LIGHTHOUSE_X) < 160) continue;
    ctx.save(); ctx.translate(x, gy); ctx.scale(Math.sign(p.sp) * p.h, p.h); ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#0e0a16';
    const w = Math.sin(t * 5 + p.seed * 20) * 4;
    ctx.fillRect(-7, -40, 14, 30); ctx.fillRect(-6 + w, -12, 5, 12); ctx.fillRect(1 - w, -12, 5, 12);
    ctx.beginPath(); ctx.arc(0, -48, 7, 0, TAU); ctx.fill();
    if (p.umb) { ctx.beginPath(); ctx.arc(0, -62, 20, Math.PI, TAU); ctx.fill(); ctx.fillRect(-1, -62, 2, 16); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawFog(c: Scene2D) {
  const { D, t } = c, ctx = D.ctx, V = D.V, gy = c.gy + c.lift;
  for (let i = 0; i < 4; i++) {
    const x = ((i * 520 - c.camX * 1.2 + t * 14) % (V.w + 800) + V.w + 800) % (V.w + 800) - 400;
    const g = ctx.createRadialGradient(x, gy, 0, x, gy, 420);
    g.addColorStop(0, 'rgba(120,110,150,0.16)'); g.addColorStop(1, 'rgba(120,110,150,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 420, gy - 300, 840, 600);
  }
}

/** Lamp posts along the promenade: they relight with the city. */
export function drawLampPosts(c: Scene2D, lights: { x: number; col: string; a: number }[]) {
  const { D, t } = c, ctx = D.ctx, gy = c.gy;
  for (let x = 180; x < NEXUS_WIDTH; x += 460) {
    if (x - c.camX < -60 || x - c.camX > D.V.w + 60) continue;
    if (LANDMARKS.some((l) => Math.abs(l.x - x) < l.w / 2 + 20)) continue;
    const on = hash(x, 7) < litFraction(c.lit) + 0.1 + Math.min(1, c.lit) * 0.35;
    ctx.fillStyle = '#16121e'; ctx.fillRect(x - 3, gy - 120, 6, 120); ctx.fillRect(x - 10, gy - 6, 20, 6);
    ctx.beginPath(); ctx.moveTo(x - 9, gy - 120); ctx.lineTo(x + 9, gy - 120); ctx.lineTo(x + 5, gy - 140); ctx.lineTo(x - 5, gy - 140); ctx.fill();
    if (on) { const f = 0.8 + 0.2 * Math.sin(t * 9 + x); D.ui.glow(x, gy - 130, 60, '#ffb35a', f * 0.8); ctx.fillStyle = `rgba(255,220,150,${f})`; ctx.fillRect(x - 4, gy - 136, 8, 12); lights.push({ x, col: '#ffb35a', a: f }); }
  }
}

function hexA(h: string, a: number) { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, a)})`; }

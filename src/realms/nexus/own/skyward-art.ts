// Skyward's art: puffy, felt-stitched, cartoon-bright. Penguins are an original design: round, slate-blue
// backs (never pure black), cream bellies, coral beaks, a single curl of a crest.
import type { DeepAPI } from '../../deep/types';

const TAU = Math.PI * 2;

export type PenguinKind = 'pip' | 'bramble' | 'fennimore' | 'hero' | 'grey' | 'crowd' | 'chick';
export interface PenguinOpts { face?: number; t: number; scale?: number; walk?: number; talk?: number; tint?: string; flap?: number; morph?: number; hurt?: number }

/** Feet at (0,0); about 64px tall at scale 1. */
export function drawPenguin(D: DeepAPI, kind: PenguinKind, x: number, y: number, o: PenguinOpts) {
  const ctx = D.ctx, s = o.scale ?? 1, t = o.t;
  const grey = kind === 'grey';
  ctx.save(); ctx.translate(x, y); ctx.scale((o.face ?? 1) * s, s);
  const waddle = o.walk ? Math.sin(o.walk) * 0.12 : Math.sin(t * 1.7 + x * 0.01) * 0.03;
  const hop = o.walk ? Math.abs(Math.sin(o.walk)) * 3 : 0;
  ctx.rotate(waddle); ctx.translate(0, -hop);
  const back = grey ? '#9a9aa0' : o.tint ?? (kind === 'bramble' ? '#3a4568' : kind === 'pip' ? '#2e3a5a' : kind === 'fennimore' ? '#34405e' : '#2a3550');
  const belly = grey ? '#c8c8cc' : '#fff4dc';
  // feet
  ctx.fillStyle = grey ? '#b0b0b4' : '#ff9a6a';
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 8 + 2, -2, 8, 4, 0, 0, TAU); ctx.fill(); }
  // body
  ctx.fillStyle = back;
  ctx.beginPath(); ctx.ellipse(0, -28, 21, 27, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(4, -24, 15, 21, 0, 0, TAU); ctx.fill();
  // felt stitches along the belly edge
  if (!grey && s > 0.6) {
    ctx.strokeStyle = 'rgba(200,150,110,0.45)'; ctx.lineWidth = 1; ctx.setLineDash([2.5, 3]);
    ctx.beginPath(); ctx.ellipse(4, -24, 13, 19, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
  // flippers
  const flap = o.flap ?? Math.sin(t * 2.3 + x) * 0.15;
  ctx.fillStyle = back;
  ctx.save(); ctx.translate(-16, -36); ctx.rotate(0.35 + flap); ctx.beginPath(); ctx.ellipse(0, 12, 6, 15, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(14, -36); ctx.rotate(-0.35 - flap * 0.7); ctx.beginPath(); ctx.ellipse(0, 12, 5, 13, 0, 0, TAU); ctx.fill(); ctx.restore();
  // head
  ctx.fillStyle = back; ctx.beginPath(); ctx.arc(2, -52, 15, 0, TAU); ctx.fill();
  if (!grey) {
    ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(7, -50, 9, 8, 0, 0, TAU); ctx.fill();
    // the crest curl
    ctx.strokeStyle = back; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -66); ctx.quadraticCurveTo(-4, -74, 3, -73); ctx.stroke();
    // cheeks
    ctx.fillStyle = 'rgba(255,140,150,0.55)'; ctx.beginPath(); ctx.arc(12, -46, 3, 0, TAU); ctx.fill();
    // beak
    const m = o.talk ? Math.abs(Math.sin(t * 14)) * 2.5 : 0;
    ctx.fillStyle = '#ff8a5a';
    ctx.beginPath(); ctx.moveTo(14, -53); ctx.lineTo(24, -50 + m * 0.2); ctx.lineTo(14, -48); ctx.fill();
    ctx.fillStyle = '#e8703e'; ctx.beginPath(); ctx.moveTo(14, -48 + m * 0.3); ctx.lineTo(21, -47 + m); ctx.lineTo(14, -46 + m); ctx.fill();
    // eye
    const blink = (t + x * 0.13) % 3.7 < 0.12;
    ctx.fillStyle = '#141420';
    if (blink) ctx.fillRect(6, -55, 6, 1.5);
    else { ctx.beginPath(); ctx.arc(9, -55, 2.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(10, -56, 0.9, 0, TAU); ctx.fill(); }
  } else {
    // the grey ones have no faces. That's all. That's fine.
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.ellipse(7, -50, 9, 8, 0, 0, TAU); ctx.fill();
  }
  // costume
  switch (kind) {
    case 'pip': // round spectacles and a knitted scarf; leans on a cane
      ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(9, -55, 4.5, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(4.5, -55); ctx.lineTo(-4, -57); ctx.stroke();
      ctx.fillStyle = '#d8584a'; ctx.beginPath(); ctx.ellipse(3, -39, 16, 5, 0.05, 0, TAU); ctx.fill();
      ctx.fillRect(-12, -40, 6, 16); ctx.fillStyle = '#f0e0c0'; for (let i = 0; i < 3; i++) ctx.fillRect(-12, -36 + i * 5, 6, 1.5);
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(22, -26); ctx.lineTo(26, 0); ctx.stroke();
      break;
    case 'bramble': // a flowered bonnet and a shawl
      ctx.fillStyle = '#f4d0e0'; ctx.beginPath(); ctx.arc(1, -58, 15, Math.PI * 0.95, Math.PI * 2.1); ctx.fill();
      for (const [fx, fy, c] of [[-8, -66, '#ff8aa8'], [0, -70, '#ffe27a'], [8, -67, '#9fd8ff']] as [number, number, string][]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(fx, fy, 3.2, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(180,140,200,0.85)'; ctx.beginPath(); ctx.moveTo(-20, -40); ctx.quadraticCurveTo(2, -30, 20, -40); ctx.lineTo(16, -22); ctx.quadraticCurveTo(2, -16, -16, -22); ctx.fill();
      break;
    case 'fennimore': { // chef's hat, sweat
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-8, -78, 20, 10); for (const k of [-6, 2, 10]) { ctx.beginPath(); ctx.arc(k, -80, 7, 0, TAU); ctx.fill(); }
      const sw = (t * 1.3) % 1;
      ctx.fillStyle = `rgba(140,210,255,${1 - sw})`; ctx.beginPath(); ctx.ellipse(-8, -58 + sw * 14, 2, 3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-6, -36); ctx.lineTo(16, -36); ctx.lineTo(14, -8); ctx.lineTo(-4, -8); ctx.fill(); // apron
      break;
    }
    case 'hero': // the Diver's scarf of sea-green (the helmet comes off in Skyward; the scarf is what's left)
      ctx.fillStyle = '#3db8a8'; ctx.beginPath(); ctx.ellipse(3, -39, 16, 4.5, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12, -40); ctx.quadraticCurveTo(-24, -36 + Math.sin(t * 6) * 3, -30, -30 + Math.sin(t * 6 + 1) * 4); ctx.lineTo(-12, -35); ctx.fill();
      if ((o.morph ?? 5) < 5) { // waddling stage: a fish tail still
        ctx.fillStyle = '#ff9a5a'; ctx.beginPath(); ctx.moveTo(-18, -12); ctx.lineTo(-32, -22 + Math.sin(t * 5) * 3); ctx.lineTo(-30, -4 + Math.sin(t * 5) * 3); ctx.fill();
      }
      break;
    case 'chick':
      break;
  }
  if (o.hurt && o.hurt > 0) { ctx.globalAlpha = Math.min(1, o.hurt); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -36, 22, 36, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.restore();
}

/** The pilot: you, at whatever stage of the metamorphosis. Centred on (0,0), facing right, about `s*2` long. */
export function drawPilot(D: DeepAPI, morph: number, t: number, s: number) {
  const ctx = D.ctx;
  if (morph >= 4) {
    ctx.save(); ctx.translate(0, s * 0.9); drawPenguin(D, 'hero', 0, 0, { t, scale: s / 30, morph, flap: -0.6 }); ctx.restore();
    return;
  }
  ctx.save();
  if (morph >= 3) ctx.filter = 'saturate(0.35) brightness(0.8)';
  D.ui.drawHero(s, { form: D.SAVE.form, phase: t * 6, speed01: 0.6, bite: 0, up: D.SAVE.up, ab: D.SAVE.ab, flash: 0 });
  ctx.filter = 'none';
  ctx.restore();
  if (morph >= 1) { // a feather on the dorsal fin
    ctx.fillStyle = '#fffaf0'; ctx.save(); ctx.translate(-s * 0.1, -s * 0.75); ctx.rotate(-0.5 + Math.sin(t * 4) * 0.1);
    ctx.beginPath(); ctx.ellipse(0, -s * 0.25, s * 0.09, s * 0.3, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#d8c8b0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.5); ctx.stroke(); ctx.restore();
  }
  if (morph >= 2) { // the beginning of a beak
    ctx.fillStyle = '#ff8a5a'; ctx.beginPath(); ctx.moveTo(s * 0.95, -s * 0.12); ctx.lineTo(s * 1.35, s * 0.02); ctx.lineTo(s * 0.95, s * 0.12); ctx.fill();
  }
  if (morph >= 3) { // fins become flippers; a cream belly
    ctx.fillStyle = 'rgba(255,244,220,0.85)'; ctx.beginPath(); ctx.ellipse(s * 0.2, s * 0.25, s * 0.55, s * 0.22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a3550'; ctx.save(); ctx.translate(s * 0.1, 0); ctx.rotate(0.6 + Math.sin(t * 8) * 0.3); ctx.beginPath(); ctx.ellipse(0, s * 0.35, s * 0.14, s * 0.45, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
}

/** The craft, centred on (0,0), nose pointing right (callers rotate by -pitch). Tier 0..4. */
export function drawCraft(D: DeepAPI, tier: number, t: number, o: { morph: number; burning?: boolean; ink?: string; rival?: boolean }) {
  const ctx = D.ctx;
  const paper = o.rival ? '#dfe6f4' : '#fffdf6', fold = o.rival ? '#a8b4cc' : '#e4dccb', line = o.ink ?? (o.rival ? '#5a6a8a' : '#3a4a6a');
  const flutter = Math.sin(t * 22) * 1.2;
  if (o.burning) {
    const L = 26 + Math.random() * 14;
    const g = ctx.createLinearGradient(-30, 0, -30 - L, 0); g.addColorStop(0, '#fff6c0'); g.addColorStop(0.4, '#ffb04a'); g.addColorStop(1, 'rgba(255,90,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-26, -5); ctx.lineTo(-30 - L, 0); ctx.lineTo(-26, 5); ctx.fill();
  }
  switch (tier) {
    case 0: default: { // a paper plane folded from a torn page (with lines of writing on it)
      ctx.fillStyle = fold; ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(-30, 14 + flutter); ctx.lineTo(-18, 2); ctx.fill();
      ctx.fillStyle = paper; ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(-30, -18 - flutter); ctx.lineTo(-20, 0); ctx.lineTo(-30, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(60,70,110,0.35)'; ctx.lineWidth = 0.8;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-22 + i * 9, -12 + i * 2.6); ctx.lineTo(-8 + i * 9, -9 + i * 2.2); ctx.stroke(); }
      ctx.strokeStyle = line; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(-20, 0); ctx.stroke();
      break;
    }
    case 1: { // kite-wing: a diamond kite with a ribbon tail
      ctx.strokeStyle = '#ff8aa8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-26, 4);
      for (let i = 1; i <= 5; i++) ctx.lineTo(-26 - i * 9, 4 + Math.sin(t * 9 + i) * 5); ctx.stroke();
      ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(0, -24 - flutter); ctx.lineTo(-26, 0); ctx.lineTo(0, 12); ctx.fill();
      ctx.fillStyle = '#ff9a6a'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(0, -24 - flutter); ctx.lineTo(0, 12); ctx.fill();
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-26, 0); ctx.moveTo(0, -24 - flutter); ctx.lineTo(0, 12); ctx.stroke();
      break;
    }
    case 2: { // sail-glider: a long bamboo spar and a striped sail
      ctx.fillStyle = '#7ad0ff'; ctx.beginPath(); ctx.moveTo(38, -2); ctx.quadraticCurveTo(0, -40 - flutter, -36, -6); ctx.lineTo(-30, 0); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#ffffff'; for (let i = -3; i < 4; i++) ctx.fillRect(i * 12, -40, 6, 40); ctx.restore();
      ctx.strokeStyle = '#a07a40'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(-36, 0); ctx.stroke();
      ctx.fillStyle = '#ff8a5a'; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-44, -12); ctx.lineTo(-40, 2); ctx.fill();
      break;
    }
    case 3: { // rocket-wing: swept wings, a brass rocket can
      ctx.fillStyle = '#c9b8f0'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-18, -26 - flutter); ctx.lineTo(-10, 0); ctx.fill();
      ctx.fillStyle = '#a898d8'; ctx.beginPath(); ctx.moveTo(26, 2); ctx.lineTo(-16, 18 + flutter); ctx.lineTo(-10, 2); ctx.fill();
      ctx.fillStyle = D.ui.grad(0, -6, 0, 6, [[0, '#f4d890'], [0.5, '#c9a24a'], [1, '#8a6a2a']]) as unknown as string;
      ctx.beginPath(); ctx.roundRect(-28, -5, 54, 10, 5); ctx.fill();
      ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.moveTo(26, -5); ctx.lineTo(38, 0); ctx.lineTo(26, 5); ctx.fill();
      break;
    }
    case 4: { // the Moth: wings of pages, powdery, with eye-spots that look back
      for (const k of [-1, 1]) {
        ctx.save(); ctx.scale(1, k); ctx.rotate(Math.sin(t * 7) * 0.15 * k);
        const g = ctx.createRadialGradient(-6, -22, 2, -6, -22, 34); g.addColorStop(0, '#fff8e8'); g.addColorStop(1, '#d8c8f0');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(14, -2); ctx.bezierCurveTo(24, -44, -36, -50, -26, -4); ctx.fill();
        ctx.fillStyle = '#3a2a5a'; ctx.beginPath(); ctx.arc(-6, -24, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(-6, -24, 3, 0, TAU); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#5a4a7a'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 5, 0, 0, TAU); ctx.fill();
      break;
    }
  }
  // the pilot rides on top
  ctx.save(); ctx.translate(2, tier === 3 ? -12 : tier === 4 ? -10 : -9); drawPilot(D, o.morph, t, 10); ctx.restore();
}

/** A puffy felt cloud. */
export function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col = '#ffffff', shade = 'rgba(200,190,230,0.45)') {
  ctx.fillStyle = shade;
  for (const [dx, dy, k] of [[-1.1, 0.25, 0.75], [0, 0.2, 1], [1.1, 0.3, 0.7]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r + r * 0.18, r * k, 0, TAU); ctx.fill(); }
  ctx.fillStyle = col;
  for (const [dx, dy, k] of [[-1.1, 0.25, 0.75], [-0.4, -0.2, 0.9], [0.45, -0.35, 1], [1.1, 0.3, 0.7], [0, 0.2, 1]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * k, 0, TAU); ctx.fill(); }
}

/** A dark silhouette of an old boss moving below the surface. */
export function bossShadow(D: DeepAPI, kind: string, x: number, y: number, s: number, t: number, a: number) {
  const ctx = D.ctx;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a; ctx.fillStyle = '#04101c';
  switch (kind) {
    case 'snapjaw': // a crab with one enormous claw
      ctx.beginPath(); ctx.ellipse(0, 0, 60, 30, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(80, -20 + Math.sin(t) * 6, 40, 22, -0.3, 0, TAU); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.fillRect(-50 + i * 30, 20, 8, 30 + Math.sin(t * 3 + i) * 6); }
      break;
    case 'moray':
      ctx.lineWidth = 34; ctx.strokeStyle = '#04101c'; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i <= 12; i++) { const px = -160 + i * 26, py = Math.sin(t * 1.5 + i * 0.6) * 22; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke();
      break;
    case 'wyrm':
      ctx.lineWidth = 26; ctx.strokeStyle = '#04101c'; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const a2 = i * 0.5 + t; const px = -200 + i * 20, py = Math.sin(a2) * 40; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke();
      break;
    case 'squid':
      ctx.beginPath(); ctx.ellipse(0, 0, 50, 90, 0, 0, TAU); ctx.fill();
      ctx.lineWidth = 12; ctx.strokeStyle = '#04101c';
      for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-30 + i * 9, 70); ctx.quadraticCurveTo(-60 + i * 18 + Math.sin(t * 2 + i) * 30, 160, -40 + i * 12, 230); ctx.stroke(); }
      break;
    case 'lurker':
      ctx.beginPath(); ctx.ellipse(0, 0, 90, 60, 0, 0, TAU); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#04101c'; ctx.beginPath(); ctx.moveTo(40, -50); ctx.quadraticCurveTo(80, -130, 120, -90); ctx.stroke();
      break;
    case 'leviathan':
      ctx.beginPath(); ctx.ellipse(0, 0, 900, 120, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(800, -40); ctx.lineTo(1100, -160 + Math.sin(t * 0.5) * 40); ctx.lineTo(1050, 60); ctx.fill();
      break;
  }
  ctx.restore();
}

/** Felt-stitched panel for Skyward's UI. */
export function feltPanel(D: DeepAPI, x: number, y: number, w: number, h: number, fill = 'rgba(255,250,240,0.96)', edge = '#ffb36a') {
  const ctx = D.ctx;
  ctx.fillStyle = 'rgba(80,60,120,0.18)'; D.ui.rr(x + 3, y + 6, w, h, 22); ctx.fill();
  D.ui.rr(x, y, w, h, 22); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = edge; ctx.stroke();
  ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(200,140,90,0.55)';
  D.ui.rr(x + 7, y + 7, w - 14, h - 14, 16); ctx.stroke(); ctx.setLineDash([]);
}

/** A round, puffy button in Skyward style. Returns true when clicked. */
export function puffButton(D: DeepAPI, x: number, y: number, w: number, h: number, label: string, o: { col?: string; disabled?: boolean; size?: number; sub?: string } = {}): boolean {
  const ctx = D.ctx, hov = !o.disabled && D.hover(x, y, w, h);
  const col = o.disabled ? '#d8d0d8' : o.col ?? '#ffb36a';
  ctx.fillStyle = 'rgba(80,60,120,0.2)'; D.ui.rr(x, y + 4, w, h, h / 2); ctx.fill();
  D.ui.rr(x, y - (hov ? 2 : 0), w, h, h / 2); ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; D.ui.rr(x + 6, y + 3 - (hov ? 2 : 0), w - 12, h * 0.38, h * 0.2); ctx.fill();
  const tc = o.disabled ? '#8a8090' : '#3a2a4a';
  D.ui.txt(label, x + w / 2, y + (o.sub ? h * 0.4 : h / 2) - (hov ? 2 : 0), o.size ?? 17, tc, 'center', D.util.FONT_U, 700);
  if (o.sub) D.ui.txt(o.sub, x + w / 2, y + h * 0.72 - (hov ? 2 : 0), 12, tc, 'center', D.util.FONT_U, 500, 0.8);
  if (!o.disabled && D.clickIn(x, y, w, h)) { D.audio.SFX.click?.(); return true; }
  return false;
}

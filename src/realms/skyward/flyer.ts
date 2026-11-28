// Skyward's shared art: the pilot (a fish slowly becoming a penguin) and the craft (a paper plane
// folded from the First Page, growing into stranger things). Drawn facing right, centred on (0,0)
// after the caller translates; `s` is the pilot's body length in pixels.
//
// The penguin is an original design: the "spray-browed tern-penguin". Slate-blue back (never pure
// black), a cream belly, a coral beak, a white spray-mark sweeping back from the eye, a three-feather
// crest, and — always — a small fish tail, the one part of the water you keep.
import type { DeepAPI } from '../deep/types';

const TAU = Math.PI * 2;
export const STAGE_NAMES = ['Fish', 'Downy Fish', 'Finwinged', 'Halfling', 'Nearly a Bird', 'Penguin'];

export function drawPilot(D: DeepAPI, x: number, y: number, o: { stage: number; s: number; t: number; flap?: number; scared?: number }) {
  const ctx = D.ctx, st = Math.max(0, Math.min(5, o.stage)), s = o.s, t = o.t;
  ctx.save(); ctx.translate(x, y);
  if (st <= 1) {
    // still a fish (stage 1: patches of down)
    ctx.save(); ctx.scale(s / 40, s / 40); D.ui.drawHero(14, { form: Math.min(4, D.SAVE.form), phase: t * 8, speed01: 0.4, bite: 0, up: D.SAVE.up, ab: D.SAVE.ab, flash: 0 }); ctx.restore();
    if (st === 1) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-s * 0.2 + i * s * 0.08, -s * 0.12 + Math.sin(i * 2) * s * 0.06, s * 0.05, 0, TAU); ctx.fill(); } }
    ctx.restore(); return;
  }
  const k = (st - 2) / 3; // 0 at Finwinged .. 1 at Penguin
  const back = D.util.mix('#2a95a0', '#34475c', k), belly = D.util.mix('#ecfff7', '#fff4dc', k);
  const L = s, H = s * (0.55 + k * 0.35);
  // the fish tail you keep (shrinks, never vanishes)
  const ts = 0.5 - k * 0.32, wag = Math.sin(t * 9) * 0.25;
  ctx.fillStyle = D.util.mix('#2a95a0', '#3fb1c2', 0.5);
  ctx.beginPath(); ctx.moveTo(-L * 0.42, 0); ctx.lineTo(-L * (0.42 + ts), -H * (0.45 + wag) * ts * 2); ctx.lineTo(-L * (0.42 + ts * 0.7), 0); ctx.lineTo(-L * (0.42 + ts), H * (0.45 - wag) * ts * 2); ctx.closePath(); ctx.fill();
  // body: a fish ellipse rounding into a penguin's egg shape
  const bg = D.ui.grad(0, -H / 2, 0, H / 2, [[0, back], [0.55, back], [0.56, belly], [1, belly]]);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, L * (0.5 - k * 0.08), H / 2, 0, 0, TAU); ctx.fill();
  // flipper-wing: a fin sprouting feathers
  const flap = (o.flap ?? Math.sin(t * 6)) * 0.5;
  ctx.save(); ctx.translate(-L * 0.02, -H * 0.05); ctx.rotate(0.5 + flap);
  ctx.fillStyle = back; ctx.beginPath(); ctx.ellipse(-L * 0.12, 0, L * (0.18 + k * 0.08), H * 0.14, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 3 + Math.round(k * 3); i++) { ctx.beginPath(); ctx.ellipse(-L * (0.2 + i * 0.05), H * 0.06, L * 0.05, H * 0.04, 0.4, 0, TAU); ctx.fill(); }
  ctx.restore();
  // head: grows forward and up into a bird head
  const hx = L * (0.34 - k * 0.06), hy = -H * (0.1 + k * 0.32), hr = H * (0.26 + k * 0.06);
  ctx.fillStyle = back; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
  ctx.fillStyle = belly; ctx.beginPath(); ctx.arc(hx + hr * 0.25, hy + hr * 0.35, hr * 0.62, 0, TAU); ctx.fill();
  // the spray-mark behind the eye
  if (k > 0.3) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.moveTo(hx + hr * 0.35, hy - hr * 0.35); ctx.quadraticCurveTo(hx - hr * 0.4, hy - hr * 0.55, hx - hr * 0.95, hy - hr * 0.05); ctx.quadraticCurveTo(hx - hr * 0.3, hy - hr * 0.2, hx + hr * 0.3, hy - hr * 0.15); ctx.fill(); }
  // crest of three feathers
  if (k > 0.5) { ctx.strokeStyle = back; ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(hx - hr * 0.2, hy - hr * 0.8); ctx.quadraticCurveTo(hx - hr * (0.5 + i * 0.2), hy - hr * (1.4 + i * 0.1), hx - hr * (0.9 + i * 0.25), hy - hr * (1.2 + Math.sin(t * 3 + i) * 0.1)); ctx.stroke(); } }
  // beak: a fish mouth stretching into a coral beak
  ctx.fillStyle = D.util.mix('#2a95a0', '#ff8a5c', Math.min(1, k * 1.4));
  ctx.beginPath(); ctx.moveTo(hx + hr * 0.85, hy - hr * 0.1); ctx.lineTo(hx + hr * (1.1 + k * 0.6), hy + hr * 0.1); ctx.lineTo(hx + hr * 0.8, hy + hr * 0.3); ctx.fill();
  // eye
  D.ui.eyeAt(hx + hr * 0.35, hy - hr * 0.12, hr * 0.26, '#1b2b33', 1);
  if (o.scared) { ctx.fillStyle = 'rgba(160,220,255,0.8)'; ctx.beginPath(); ctx.arc(hx + hr * 0.1, hy - hr * 0.9, hr * 0.15, 0, TAU); ctx.fill(); }
  // feet (tucked when flying)
  ctx.fillStyle = '#ff8a5c'; ctx.beginPath(); ctx.ellipse(-L * 0.05, H * 0.48, L * 0.08, H * 0.06, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

export const CRAFT_NAMES = ['Paper Plane', 'Kite-Wing', 'Sail-Glider', 'Rocket-Wing', 'Lantern Moth'];

/** The craft. tier 0..4. Size ~ s*3 wingspan. */
export function drawCraft(D: DeepAPI, x: number, y: number, o: { tier: number; s: number; t: number; angle: number; boost: number; glider: boolean }) {
  const ctx = D.ctx, s = o.s, t = o.t;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.angle);
  switch (Math.max(0, Math.min(4, o.tier))) {
    case 0: { // a paper plane folded from a torn page: faint lines of handwriting on it
      ctx.fillStyle = '#fbf7ec'; ctx.beginPath(); ctx.moveTo(s * 1.6, 0); ctx.lineTo(-s * 1.2, -s * 0.9); ctx.lineTo(-s * 0.7, 0); ctx.lineTo(-s * 1.2, s * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8e0cc'; ctx.beginPath(); ctx.moveTo(s * 1.6, 0); ctx.lineTo(-s * 0.7, 0); ctx.lineTo(-s * 1.2, s * 0.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(80,60,40,0.35)'; ctx.lineWidth = 1; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.9 + i * s * 0.35, -s * 0.5 + i * s * 0.1); ctx.lineTo(-s * 0.3 + i * s * 0.35, -s * 0.3 + i * s * 0.08); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(120,90,60,0.4)'; ctx.beginPath(); ctx.moveTo(-s * 1.2, -s * 0.9); ctx.lineTo(-s * 1.05, -s * 0.6); ctx.lineTo(-s * 1.2, -s * 0.5); ctx.stroke(); // torn edge
      break;
    }
    case 1: { // kite-wing: a diamond of patched cloth on a cross of sticks
      ctx.fillStyle = '#ff9a6a'; ctx.beginPath(); ctx.moveTo(s * 1.4, 0); ctx.lineTo(0, -s * 1.1); ctx.lineTo(-s * 1.2, 0); ctx.lineTo(0, s * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.moveTo(0, -s * 1.1); ctx.lineTo(-s * 1.2, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s * 1.4, 0); ctx.lineTo(-s * 1.2, 0); ctx.moveTo(0, -s * 1.1); ctx.lineTo(0, s * 0.5); ctx.stroke();
      ctx.strokeStyle = '#ff5a6a'; ctx.beginPath(); ctx.moveTo(-s * 1.2, 0); for (let i = 1; i < 6; i++) ctx.lineTo(-s * 1.2 - i * s * 0.25, Math.sin(t * 8 + i) * s * 0.15); ctx.stroke();
      break;
    }
    case 2: { // sail-glider: wooden ribs and a canvas sail
      ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.moveTo(s * 0.8, -s * 0.1); ctx.quadraticCurveTo(0, -s * 1.6, -s * 1.4, -s * 0.4); ctx.lineTo(-s * 1.1, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.2, 0); ctx.lineTo(s * 0.7 - i * s * 0.6, -s * (1 - Math.abs(i - 1.5) * 0.25)); ctx.stroke(); }
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(-s * 1.2, -s * 0.08, s * 2.2, s * 0.16);
      break;
    }
    case 3: { // rocket-wing: riveted tin wings and a brass rocket
      ctx.fillStyle = '#b8c4cc'; ctx.beginPath(); ctx.moveTo(s * 1.2, 0); ctx.lineTo(-s * 0.4, -s * 1.2); ctx.lineTo(-s * 0.9, -s * 1.2); ctx.lineTo(-s * 0.4, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.roundRect(-s * 1.3, -s * 0.18, s * 2.4, s * 0.36, s * 0.18); ctx.fill();
      ctx.fillStyle = '#7a8a94'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-s * 0.6 + i * s * 0.25, -s * 0.5 - i * s * 0.08, 1.5, 0, TAU); ctx.fill(); }
      break;
    }
    case 4: { // the Lantern Moth: wings of glowing stained-glass pages
      const fl = Math.sin(t * 7) * 0.25;
      for (const side of [-1, 1]) {
        ctx.save(); ctx.scale(1, side); ctx.rotate(fl * side * 0.5);
        const g = D.ui.grad(0, 0, -s * 1.2, -s * 1.3, [[0, 'rgba(255,240,200,0.95)'], [1, 'rgba(255,170,110,0.6)']]);
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s * 0.4, 0); ctx.quadraticCurveTo(s * 0.2, -s * 1.5, -s * 1.3, -s * 1.1); ctx.quadraticCurveTo(-s * 0.8, -s * 0.3, -s * 0.6, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(120,70,40,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * 0.9, -s * 1.0); ctx.moveTo(-s * 0.2, 0); ctx.lineTo(-s * 0.4, -s * 1.2); ctx.stroke();
        ctx.restore();
      }
      D.ui.glow(0, 0, s * 2, '#ffe0a0', 0.4);
      ctx.fillStyle = '#5a3a2a'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.9, s * 0.16, 0, 0, TAU); ctx.fill();
      break;
    }
  }
  if (o.glider) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.2); ctx.lineTo(-s * 0.2, -s * 1.6); ctx.lineTo(s * 0.4, -s * 0.2); ctx.stroke(); ctx.fillStyle = 'rgba(160,220,255,0.55)'; ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 1.7, s * 1.3, s * 0.35, 0, Math.PI, TAU); ctx.fill(); }
  if (o.boost > 0) { // rocket flame
    const L = s * (0.8 + o.boost * 0.8 + Math.random() * 0.3);
    D.ui.glow(-s * 1.4, 0, L, '#ffb060', 0.8);
    ctx.fillStyle = '#fff2c0'; ctx.beginPath(); ctx.moveTo(-s * 1.2, -s * 0.12); ctx.lineTo(-s * 1.2 - L, 0); ctx.lineTo(-s * 1.2, s * 0.12); ctx.fill();
  }
  ctx.restore();
}

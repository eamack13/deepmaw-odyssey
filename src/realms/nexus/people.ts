// Drawing the Diver and the people of the Nexus. Everything faces right in local space;
// callers flip with scale(face, 1). Feet are at (0, 0). Heights are in pixels at scale 1 (~ 96px).
import type { DeepAPI } from '../deep/types';
import type { CharDef } from '../../story/characters';
import { drawPilot } from '../skyward/flyer';

const TAU = Math.PI * 2;

/** The Diver: a fish in a water-filled glass helmet, wearing an old brass-and-canvas diving suit. */
export function drawDiver(D: DeepAPI, x: number, y: number, o: { face: number; walk: number; moving: boolean; form: number; t: number; scale?: number; tint?: number; lantern?: boolean; stage?: number }) {
  const ctx = D.ctx, s = o.scale ?? 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(o.face * s, s);
  const step = o.moving ? Math.sin(o.walk) : 0, bob = o.moving ? Math.abs(Math.cos(o.walk)) * 2.5 : Math.sin(o.t * 1.6) * 0.8;
  // boots and legs
  for (const k of [-1, 1]) {
    const lx = k * 9 + step * k * 7;
    ctx.strokeStyle = '#2a3e42'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(k * 7, -38 - bob); ctx.lineTo(lx, -8); ctx.stroke();
    ctx.fillStyle = '#4a3420'; ctx.beginPath(); ctx.ellipse(lx + 3, -4, 9, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a6a3a'; ctx.fillRect(lx - 5, -9, 14, 2);
  }
  // torso
  const tg = D.ui.grad(-18, 0, 18, 0, [[0, '#1f3a40'], [0.5, '#3d6a6e'], [1, '#1a3034']]);
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.moveTo(-17, -36 - bob); ctx.quadraticCurveTo(-20, -60 - bob, -14, -72 - bob); ctx.lineTo(14, -72 - bob); ctx.quadraticCurveTo(20, -60 - bob, 17, -36 - bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6a5428'; ctx.fillRect(-17, -42 - bob, 34, 5); // belt
  ctx.fillStyle = '#c9a24a'; ctx.fillRect(-3, -42 - bob, 6, 5);
  // back tank
  ctx.fillStyle = '#8a7a50'; ctx.beginPath(); ctx.roundRect(-26, -70 - bob, 10, 26, 4); ctx.fill();
  // arm (swinging)
  ctx.strokeStyle = '#2f5257'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(6, -66 - bob); ctx.lineTo(10 - step * 6, -46 - bob); ctx.stroke();
  ctx.fillStyle = '#4a3420'; ctx.beginPath(); ctx.arc(10 - step * 6, -44 - bob, 5, 0, TAU); ctx.fill();
  if (o.lantern) { ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(10 - step * 6, -42 - bob); ctx.lineTo(10 - step * 6, -36 - bob); ctx.stroke(); D.ui.glow(10 - step * 6, -32 - bob, 26, '#ffb35a', 0.9); ctx.fillStyle = '#ffe0a0'; ctx.fillRect(7 - step * 6, -36 - bob, 6, 8); }
  // collar
  ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.ellipse(0, -73 - bob, 17, 5, 0, 0, TAU); ctx.fill();
  // helmet: glass sphere full of water, the fish inside
  const hy = -92 - bob;
  const wg = D.ui.radial(-5, hy - 6, 2, 21, [[0, 'rgba(170,235,255,0.55)'], [1, 'rgba(30,110,140,0.75)']]);
  ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(0, hy, 20, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, hy, 19, 0, TAU); ctx.clip();
  ctx.translate(1, hy + 1 + Math.sin(o.t * 2.2) * 1.2);
  if ((o.stage ?? 0) >= 2) drawPilot(D, 0, 2, { stage: o.stage!, s: 22, t: o.t }); // the metamorphosis shows through the glass
  else D.ui.drawHero(6.2, { form: o.form, phase: o.t * 6, speed01: 0.3, bite: 0, up: D.SAVE.up, ab: D.SAVE.ab, flash: 0 });
  ctx.restore();
  ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, hy, 20, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#e8c46a'; for (const a of [-2.4, -0.7, 0.9]) { ctx.beginPath(); ctx.arc(Math.cos(a) * 20, hy + Math.sin(a) * 20, 2.2, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, hy, 15, -2.5, -1.8); ctx.stroke();
  ctx.restore();
}

/** People of the Nexus: tall gothic silhouettes with porcelain faces and one bright accent each. */
export function drawPerson(D: DeepAPI, c: CharDef, x: number, y: number, o: { face: number; t: number; scale?: number; talk?: number; walk?: number }) {
  const ctx = D.ctx, L = c.look, s = (o.scale ?? 1) * L.h, t = o.t;
  ctx.save(); ctx.translate(x, y); ctx.scale(o.face * s, s);
  const breathe = Math.sin(t * 1.4 + x) * 1.2, sway = o.walk ? Math.sin(o.walk) * 4 : 0;
  switch (L.kind) {
    case 'wren': {
      // long black coat, short cape, lantern
      ctx.fillStyle = L.coat;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-11, -58); ctx.quadraticCurveTo(0, -66 - breathe, 11, -58); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2c2638'; ctx.beginPath(); ctx.moveTo(-15, -50); ctx.quadraticCurveTo(0, -70 - breathe, 15, -50); ctx.lineTo(13, -38); ctx.quadraticCurveTo(0, -44, -13, -38); ctx.fill();
      head(ctx, 0, -76 - breathe, 11, L.skin);
      // black bob with a fringe
      ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(0, -79 - breathe, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(13, -68 - breathe); ctx.lineTo(8, -74 - breathe); ctx.lineTo(-12, -74 - breathe); ctx.lineTo(-13, -68 - breathe); ctx.fill();
      eyes(ctx, 4, -76 - breathe, t, o.talk);
      // lantern in hand
      ctx.strokeStyle = '#3a3040'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(9, -54); ctx.lineTo(17, -38); ctx.stroke();
      ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(17, -36); ctx.lineTo(17, -31); ctx.stroke();
      const fl = 0.8 + 0.2 * Math.sin(t * 13 + 1) * Math.sin(t * 7);
      D.ui.glow(17, -25, 34, L.accent, fl);
      ctx.fillStyle = '#2a2018'; ctx.fillRect(13, -31, 8, 12); ctx.fillStyle = `rgba(255,214,140,${fl})`; ctx.fillRect(14.5, -29, 5, 8);
      break;
    }
    case 'cassius': {
      // sleek silver-black diving suit, scarf, helmet under the arm
      ctx.fillStyle = L.coat;
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-14, -60); ctx.quadraticCurveTo(0, -68 - breathe, 14, -60); ctx.lineTo(13, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#596270'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, -4); ctx.stroke();
      ctx.fillStyle = '#7a1f2a'; ctx.beginPath(); ctx.moveTo(-10, -62); ctx.quadraticCurveTo(0, -56, 10, -62); ctx.lineTo(-16 - sway, -40); ctx.lineTo(-12, -58); ctx.fill(); // scarf
      head(ctx, 0, -76 - breathe, 11, L.skin);
      ctx.fillStyle = L.hair; ctx.beginPath(); ctx.moveTo(-12, -78 - breathe); ctx.quadraticCurveTo(-2, -96 - breathe, 14, -84 - breathe); ctx.quadraticCurveTo(4, -86 - breathe, -12, -74 - breathe); ctx.fill();
      eyes(ctx, 4, -76 - breathe, t, o.talk, true);
      // the helmet under his arm, silver and polished
      ctx.fillStyle = 'rgba(160,190,220,0.55)'; ctx.beginPath(); ctx.arc(14, -38, 12, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#c0c8d8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(14, -38, 12, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(14, -38, 8, -2.5, -1.7); ctx.stroke();
      break;
    }
    case 'painter': {
      // tall, a long paint-stained coat, a wide hat; the face is never quite visible
      ctx.fillStyle = L.coat;
      ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(-18, -40, -12, -66); ctx.quadraticCurveTo(0, -72 - breathe, 12, -66); ctx.quadraticCurveTo(18, -40, 15, 0); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#e86aa0', '#6ac8e8', '#e8c86a', '#8ae86a'][i % 4]; ctx.beginPath(); ctx.arc(-8 + (i * 7) % 16, -10 - i * 8, 2 + (i % 2), 0, TAU); ctx.fill(); }
      ctx.fillStyle = L.skin; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(0, -80 - breathe, 10, 12, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(232,106,160,0.55)'; ctx.beginPath(); ctx.ellipse(2, -80 - breathe, 9, 5, -0.4, 0, TAU); ctx.fill(); // the smudge where a face should be
      ctx.fillStyle = L.hair; ctx.beginPath(); ctx.ellipse(0, -90 - breathe, 24, 5, 0, 0, TAU); ctx.fill(); ctx.fillRect(-11, -104 - breathe, 22, 14);
      ctx.fillStyle = L.accent; ctx.fillRect(-11, -93 - breathe, 22, 3);
      // a brush
      ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(12, -46); ctx.lineTo(26, -64 + Math.sin(t * 2) * 3); ctx.stroke();
      ctx.fillStyle = L.accent; ctx.beginPath(); ctx.arc(26, -65 + Math.sin(t * 2) * 3, 3, 0, TAU); ctx.fill();
      break;
    }
    case 'brine': {
      // stout, many shawls, a crab on her shoulder
      const shawls = ['#3a4a3a', '#5a3a4a', '#4a5a6a', '#6a5a3a'];
      ctx.fillStyle = L.coat; ctx.beginPath(); ctx.ellipse(0, -28, 22, 30, 0, 0, TAU); ctx.fill();
      shawls.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-22 + i * 2, -44 + i * 8); ctx.quadraticCurveTo(0, -36 + i * 8 - breathe, 22 - i * 2, -44 + i * 8); ctx.lineTo(18 - i * 2, -36 + i * 8); ctx.quadraticCurveTo(0, -28 + i * 8, -18 + i * 2, -36 + i * 8); ctx.fill(); });
      head(ctx, 0, -64 - breathe, 12, L.skin);
      ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(0, -68 - breathe, 12, Math.PI, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, -80 - breathe, 6, 0, TAU); ctx.fill();
      eyes(ctx, 4, -64 - breathe, t, o.talk);
      ctx.fillStyle = 'rgba(200,90,90,0.35)'; ctx.beginPath(); ctx.arc(8, -59 - breathe, 3.5, 0, TAU); ctx.fill();
      // Mortimer
      ctx.save(); ctx.translate(-14, -54 - breathe); ctx.scale(-1, 1); D.ui.ART.crab({ r: 7, t, tele: 0, state: 'idle', vx: 0, flash: 0 }); ctx.restore();
      break;
    }
    case 'keeper': {
      ctx.fillStyle = L.coat; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-13, -62); ctx.quadraticCurveTo(0, -70, 13, -62); ctx.lineTo(14, 0); ctx.fill();
      head(ctx, 0, -78, 11, L.skin);
      ctx.fillStyle = L.hair; ctx.beginPath(); ctx.ellipse(0, -66, 9, 7, 0, 0, Math.PI); ctx.fill();
      eyes(ctx, 4, -78, t);
      break;
    }
    case 'penguin': {
      // a standing spray-browed tern-penguin (Skyward's own breed), with a small fish tail
      const bob = Math.sin(t * 2 + x) * 1.5;
      ctx.fillStyle = '#3fb1c2'; ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(-26, -2); ctx.lineTo(-24, -16); ctx.closePath(); ctx.fill(); // the tail you keep
      ctx.fillStyle = L.coat; ctx.beginPath(); ctx.ellipse(0, -44 - bob, 26, 44, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(6, -38 - bob, 17, 34, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = L.coat; ctx.beginPath(); ctx.ellipse(-16, -46 - bob, 8, 24, 0.25 + Math.sin(t * 3) * 0.1, 0, TAU); ctx.fill(); // flipper
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.moveTo(14, -78 - bob); ctx.quadraticCurveTo(-2, -84 - bob, -14, -74 - bob); ctx.quadraticCurveTo(-2, -78 - bob, 12, -74 - bob); ctx.fill(); // spray-mark
      ctx.strokeStyle = L.coat; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-2, -86 - bob); ctx.quadraticCurveTo(-8 - i * 4, -100 - bob, -16 - i * 5, -96 - bob + Math.sin(t * 3 + i) * 2); ctx.stroke(); }
      ctx.fillStyle = L.hair; ctx.beginPath(); ctx.moveTo(18, -74 - bob); ctx.lineTo(34, -70 - bob); ctx.lineTo(18, -66 - bob); ctx.fill(); // beak
      eyes(ctx, 12, -76 - bob, t, o.talk);
      ctx.fillStyle = L.hair; ctx.beginPath(); ctx.ellipse(-6, -1, 9, 4, 0, 0, TAU); ctx.ellipse(10, -1, 9, 4, 0, 0, TAU); ctx.fill(); // feet
      if (c.id === 'pip') { // flying goggles and a long scarf
        ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, -86 - bob); ctx.lineTo(20, -84 - bob); ctx.stroke();
        ctx.fillStyle = 'rgba(160,220,255,0.8)'; ctx.strokeStyle = L.accent; ctx.lineWidth = 2; for (const gx of [2, 14]) { ctx.beginPath(); ctx.arc(gx, -86 - bob, 5, 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = '#c84a3a'; ctx.beginPath(); ctx.moveTo(-14, -66 - bob); ctx.quadraticCurveTo(4, -60 - bob, 18, -66 - bob); ctx.lineTo(14, -58 - bob); ctx.quadraticCurveTo(0, -54 - bob, -14, -58 - bob); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-12, -60 - bob); ctx.quadraticCurveTo(-30 - Math.sin(t * 4) * 4, -50, -34, -30); ctx.lineTo(-28, -30); ctx.quadraticCurveTo(-24, -48, -6, -58 - bob); ctx.fill();
      } else { // a knitted hat and round spectacles
        ctx.fillStyle = L.accent; ctx.beginPath(); ctx.arc(2, -84 - bob, 17, Math.PI, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(2, -102 - bob, 5, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(14, -76 - bob, 5, 0, TAU); ctx.stroke();
      }
      break;
    }
    case 'echo': {
      ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 3);
      drawDiverGhost(ctx, t);
      ctx.globalAlpha = 1;
      break;
    }
  }
  ctx.restore();
}

function drawDiverGhost(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = 'rgba(255,138,160,0.6)'; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-16, -70); ctx.lineTo(16, -70); ctx.lineTo(16, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,210,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -90 + Math.sin(t) * 2, 20, 0, TAU); ctx.stroke();
}

function head(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, skin: string) {
  ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(x, y, r * 0.92, r, 0, 0, TAU); ctx.fill();
}
function eyes(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, talk = 0, smug = false) {
  const blink = (t % 4.3) < 0.12;
  ctx.fillStyle = '#1a1420';
  if (blink) { ctx.fillRect(x - 1, y - 1, 6, 1.5); ctx.fillRect(x - 8, y - 1, 5, 1.5); }
  else { ctx.beginPath(); ctx.arc(x + 2, y - 1, 1.7, 0, TAU); ctx.arc(x - 5, y - 1, 1.6, 0, TAU); ctx.fill(); }
  if (smug) { ctx.strokeStyle = '#1a1420'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 1, y - 5); ctx.lineTo(x + 5, y - 6); ctx.stroke(); }
  ctx.strokeStyle = '#5a3a3a'; ctx.lineWidth = 1.3; ctx.beginPath();
  const m = talk ? Math.abs(Math.sin(t * 14)) * 2 : 0;
  ctx.ellipse(x - 1, y + 5, 2.5, 0.6 + m, 0, 0, TAU); ctx.stroke();
}

// The Diver's forms, drawn as silhouettes for the Seams (Owner Playtest Feedback #1, item 4): in every crossing the
// same character holds on screen while the world rebuilds around it, and visibly transforms at the crossing's heart.
// Each form is drawn centred on (0,0), about 1 unit tall, filled with the current fillStyle.
export type Form = 'diver' | 'fish' | 'plane' | 'tank' | 'shell';

export function drawForm(ctx: CanvasRenderingContext2D, form: Form, t: number) {
  ctx.beginPath();
  switch (form) {
    case 'diver': {
      // the brass-and-canvas suit: a round helmet full of water, shoulders, an air tank, boots
      ctx.arc(0, -0.32, 0.17, 0, Math.PI * 2);
      ctx.moveTo(-0.2, -0.16); ctx.lineTo(0.2, -0.16); ctx.lineTo(0.24, 0.12); ctx.lineTo(0.15, 0.14); ctx.lineTo(0.14, 0.46); ctx.lineTo(0.03, 0.46); ctx.lineTo(0.01, 0.18);
      ctx.lineTo(-0.01, 0.18); ctx.lineTo(-0.03, 0.46); ctx.lineTo(-0.14, 0.46); ctx.lineTo(-0.15, 0.14); ctx.lineTo(-0.24, 0.12); ctx.closePath();
      ctx.rect(-0.3, -0.13, 0.08, 0.26); // the air tank, behind one shoulder
      ctx.fill();
      // the fish inside the helmet, cut out
      ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.ellipse(Math.sin(t * 2) * 0.03, -0.32, 0.06, 0.035, 0, 0, Math.PI * 2); ctx.moveTo(0.06 + Math.sin(t * 2) * 0.03, -0.32); ctx.lineTo(0.1, -0.35); ctx.lineTo(0.1, -0.29); ctx.fill();
      ctx.restore();
      return;
    }
    case 'fish': {
      ctx.ellipse(0, 0, 0.36, 0.2, 0, 0, Math.PI * 2);
      const w = Math.sin(t * 6) * 0.06;
      ctx.moveTo(0.3, 0); ctx.lineTo(0.52, -0.18 + w); ctx.lineTo(0.47, 0); ctx.lineTo(0.52, 0.18 + w); ctx.closePath();
      ctx.moveTo(-0.05, -0.18); ctx.lineTo(0.12, -0.32); ctx.lineTo(0.14, -0.16); ctx.closePath();
      ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(-0.2, -0.05, 0.04, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      return;
    }
    case 'plane': {
      // the fish, riding a folded paper plane
      ctx.moveTo(-0.55, 0.05); ctx.lineTo(0.5, -0.05); ctx.lineTo(0.3, 0.12); ctx.closePath();
      ctx.moveTo(-0.3, 0.06); ctx.lineTo(0.35, 0.02); ctx.lineTo(0.1, 0.3); ctx.closePath();
      ctx.ellipse(-0.05, -0.12, 0.16, 0.09, -0.1, 0, Math.PI * 2);
      ctx.moveTo(0.09, -0.13); ctx.lineTo(0.2, -0.22); ctx.lineTo(0.19, -0.06); ctx.closePath();
      ctx.fill();
      return;
    }
    case 'tank': {
      // the rusted giant: tracks, hull, turret, a long barrel, and the small fish in the open hatch
      ctx.moveTo(-0.55, 0.3); ctx.quadraticCurveTo(-0.62, 0.18, -0.5, 0.08); ctx.lineTo(0.5, 0.08); ctx.quadraticCurveTo(0.62, 0.18, 0.55, 0.3); ctx.closePath();
      ctx.rect(-0.45, -0.06, 0.9, 0.16);
      ctx.moveTo(-0.22, -0.06); ctx.lineTo(-0.16, -0.24); ctx.lineTo(0.2, -0.24); ctx.lineTo(0.26, -0.06); ctx.closePath();
      ctx.rect(0.2, -0.19, 0.48, 0.05);
      ctx.ellipse(-0.04, -0.29, 0.07, 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    case 'shell': {
      // small, soft-shelled and very old: a spiral shell, a soft body, two eye-stalks
      ctx.arc(0.05, -0.05, 0.25, 0, Math.PI * 2);
      ctx.moveTo(-0.45, 0.2); ctx.quadraticCurveTo(-0.2, 0.08, 0.3, 0.16); ctx.quadraticCurveTo(0.35, 0.24, 0.2, 0.26); ctx.lineTo(-0.45, 0.26); ctx.closePath();
      ctx.rect(-0.38, 0.02, 0.025, 0.2); ctx.rect(-0.3, 0.0, 0.025, 0.2);
      ctx.arc(-0.37, 0.02, 0.035, 0, Math.PI * 2); ctx.arc(-0.29, 0.0, 0.035, 0, Math.PI * 2);
      ctx.fill();
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = 0.03; ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.2) { const r = 0.22 * (1 - a / (Math.PI * 5.4)); const x = 0.05 + Math.cos(a + t * 0.3) * r, y = -0.05 + Math.sin(a + t * 0.3) * r; if (a) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
      return;
    }
  }
}

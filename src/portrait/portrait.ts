// The Portrait, part 2: painting the spec onto a canvas. Dorian Gray, made into a game.
import type { GameState } from '../state/gamestate';
import { portraitSpec, type PortraitSpec } from './spec';

const TAU = Math.PI * 2;

export function drawPortrait(ctx: CanvasRenderingContext2D, w: number, h: number, s: GameState, t = 0) {
  paintSpec(ctx, w, h, portraitSpec(s), t);
}

let cache: { key: string; cv: HTMLCanvasElement } | null = null;
/** A cached high-resolution render of the current portrait (redrawn only when the spec changes). */
export function portraitCanvas(s: GameState, w = 440, h = 560): HTMLCanvasElement {
  // once you've been finished (src/story/sitting.ts) it's the picture of whoever you were that day, whatever you do since
  const done = s.odyssey.flags.painterDone, thumb = !!s.odyssey.flags.painterThumb; let spec = portraitSpec(s); if (typeof done === 'string') try { spec = JSON.parse(done) as PortraitSpec; } catch { /* a spoiled snapshot: the living one will do */ }
  const key = JSON.stringify([done ? 1 : 0, thumb, spec.seed, spec.weights, spec.traits, spec.cracks.length, spec.form, spec.pal.accent, w, h, spec.name]);
  if (cache && cache.key === key) return cache.cv;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const pc = cv.getContext('2d')!; paintSpec(pc, w, h, spec, 0); if (done) varnish(pc, w, h); else if (thumb) thumbMark(pc, w * 0.82, h * 0.86, w * 0.045);
  cache = { key, cv };
  return cv;
}

export function paintSpec(ctx: CanvasRenderingContext2D, w: number, h: number, p: PortraitSpec, t: number) {
  const P = p.pal, E = p.expr;
  ctx.save();
  const fw = Math.round(w * 0.06);
  // ---------- frame ----------
  const fg = ctx.createLinearGradient(0, 0, w, h);
  fg.addColorStop(0, '#5a4214'); fg.addColorStop(0.3, P.frame); fg.addColorStop(0.5, '#f0d68a'); fg.addColorStop(0.7, P.frame); fg.addColorStop(1, '#4a3410');
  ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(fw * 0.35, fw * 0.35, w - fw * 0.7, h - fw * 0.7);
  // ornaments: little gilt beads, placed by the seed
  ctx.fillStyle = 'rgba(255,240,190,0.55)';
  const nb = 18 + (p.frameSeed % 9);
  for (let i = 0; i < nb; i++) {
    const k = i / nb, per = 2 * (w + h), d = k * per;
    let x: number, y: number;
    if (d < w) { x = d; y = fw * 0.5; } else if (d < w + h) { x = w - fw * 0.5; y = d - w; } else if (d < 2 * w + h) { x = w - (d - w - h); y = h - fw * 0.5; } else { x = fw * 0.5; y = h - (d - 2 * w - h); }
    ctx.beginPath(); ctx.arc(x, y, fw * 0.16, 0, TAU); ctx.fill();
  }
  // ---------- canvas ----------
  const ix = fw, iy = fw, iw = w - fw * 2, ih = h - fw * 2;
  ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
  const X = (u: number) => ix + u * iw, Y = (v: number) => iy + v * ih, S = (u: number) => u * iw;
  const bg = ctx.createLinearGradient(0, iy, 0, iy + ih);
  bg.addColorStop(0, P.bg1); bg.addColorStop(0.65, P.bg0); bg.addColorStop(1, P.bg0);
  ctx.fillStyle = bg; ctx.fillRect(ix, iy, iw, ih);
  // brushwork
  ctx.lineCap = 'round';
  for (const st of p.strokes) {
    ctx.globalAlpha = st.a; ctx.strokeStyle = st.col; ctx.lineWidth = Math.max(1, S(st.w));
    const x = X(st.x), y = Y(st.y), dx = Math.cos(st.ang) * S(st.len) / 2, dy = Math.sin(st.ang) * S(st.len) / 2;
    ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.quadraticCurveTo(x, y - S(0.01), x + dx, y + dy); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // a halo of light behind the head
  const hg = ctx.createRadialGradient(X(0.5), Y(0.4), 0, X(0.5), Y(0.4), S(0.55));
  hg.addColorStop(0, hexA(P.glow, 0.45)); hg.addColorStop(1, hexA(P.glow, 0));
  ctx.fillStyle = hg; ctx.fillRect(ix, iy, iw, ih);
  // stars of the Small World sit behind the head
  for (const m of p.marks) if (m.kind === 'star') { star(ctx, X(m.x), Y(m.y), S(0.012) * m.s, m.col, 0.9); }

  // ---------- the suit ----------
  ctx.save(); ctx.translate(X(0.5), Y(0.42)); ctx.rotate(E.tilt * 0.4); ctx.translate(-X(0.5), -Y(0.42));
  const sg = ctx.createLinearGradient(X(0.15), 0, X(0.85), 0);
  sg.addColorStop(0, P.suitDark); sg.addColorStop(0.45, P.suit); sg.addColorStop(1, P.suitDark);
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.moveTo(X(0.04), Y(1.02)); ctx.quadraticCurveTo(X(0.08), Y(0.74), X(0.3), Y(0.68)); ctx.lineTo(X(0.7), Y(0.68)); ctx.quadraticCurveTo(X(0.92), Y(0.74), X(0.96), Y(1.02)); ctx.closePath(); ctx.fill();
  // chest plate and seams
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = S(0.006);
  ctx.beginPath(); ctx.moveTo(X(0.5), Y(0.74)); ctx.lineTo(X(0.5), Y(1)); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(X(0.5), Y(0.86), S(0.16), S(0.09), 0, 0, TAU); ctx.stroke();
  // brass collar (breastplate ring)
  ctx.fillStyle = P.brass; ctx.beginPath(); ctx.ellipse(X(0.5), Y(0.685), S(0.25), S(0.06), 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(X(0.5), Y(0.695), S(0.21), S(0.035), 0, 0, TAU); ctx.fill();
  ctx.fillStyle = shade(P.brass, 1.3);
  for (let i = 0; i < 8; i++) { const a = Math.PI * (0.08 + i * 0.12); ctx.beginPath(); ctx.arc(X(0.5) - Math.cos(a) * S(0.23), Y(0.69) + Math.sin(a) * S(0.045), S(0.008), 0, TAU); ctx.fill(); }

  // ---------- the helmet: glass full of seawater, with the fish inside ----------
  const hx = X(0.5), hy = Y(0.42), hr = S(0.27);
  ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.clip();
  const wg = ctx.createRadialGradient(hx - hr * 0.3, hy - hr * 0.4, hr * 0.1, hx, hy, hr);
  wg.addColorStop(0, hexA(mix(P.glow, '#9fe8ff', 0.5), 0.5)); wg.addColorStop(1, hexA(mix(P.bg0, '#0a3a4a', 0.5), 0.9));
  ctx.fillStyle = wg; ctx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
  // bubbles
  ctx.strokeStyle = 'rgba(220,250,255,0.5)'; ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) { const bx = hx + Math.sin(i * 2.3 + p.seed) * hr * 0.6, by = hy + hr * 0.7 - ((i * 0.27 + t * 0.15) % 1) * hr * 1.5; ctx.beginPath(); ctx.arc(bx, by, S(0.006) + (i % 3) * S(0.004), 0, TAU); ctx.stroke(); }
  drawFish(ctx, hx, hy + S(0.01), S(0.36), p, t);
  // helmet marks: rust, salt
  for (const m of p.marks) if ((m.kind === 'rust' || m.kind === 'salt') && Math.hypot(X(m.x) - hx, Y(m.y) - hy) < hr) blot(ctx, X(m.x), Y(m.y), S(0.012) * m.s, m.col, m.kind === 'salt' ? 0.55 : 0.4);
  ctx.restore();
  // rim, bolts and glass highlight
  ctx.strokeStyle = P.brass; ctx.lineWidth = S(0.03); ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = S(0.006); ctx.beginPath(); ctx.arc(hx, hy, hr - S(0.016), 0, TAU); ctx.stroke();
  ctx.fillStyle = shade(P.brass, 1.35);
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * (TAU / 6); ctx.beginPath(); ctx.arc(hx + Math.cos(a) * hr, hy + Math.sin(a) * hr, S(0.012), 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = S(0.012); ctx.beginPath(); ctx.arc(hx, hy, hr * 0.82, -2.6, -1.9); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = S(0.02); ctx.beginPath(); ctx.arc(hx, hy, hr * 0.7, 0.4, 0.9); ctx.stroke();

  // ---------- body marks ----------
  for (const m of p.marks) {
    const x = X(m.x), y = Y(m.y), sz = S(0.012) * m.s;
    if (Math.hypot(x - hx, y - hy) < hr * 1.02 && m.kind !== 'medal' && m.kind !== 'ribbon') continue; // helmet/fish marks drawn inside
    switch (m.kind) {
      case 'feather': feather(ctx, x, y, sz * 2.2, m.r, m.col); break;
      case 'rivet': ctx.fillStyle = m.col; ctx.beginPath(); ctx.arc(x, y, sz * 0.5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(x + sz * 0.15, y + sz * 0.15, sz * 0.3, 0, TAU); ctx.fill(); break;
      case 'rust': blot(ctx, x, y, sz * 1.4, m.col, 0.55); break;
      case 'moss': blot(ctx, x, y, sz * 1.3, m.col, 0.7); blot(ctx, x + sz * 0.6, y - sz * 0.3, sz * 0.7, shade(m.col, 1.3), 0.6); break;
      case 'lichen': ctx.strokeStyle = m.col; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, sz * 0.8, 0, TAU); ctx.stroke(); break;
      case 'salt': blot(ctx, x, y, sz * 0.6, m.col, 0.7); break;
      case 'medal': ctx.fillStyle = '#7a1f2a'; ctx.fillRect(x - sz * 0.5, y - sz * 2.2, sz, sz * 1.6); ctx.fillStyle = m.col; star(ctx, x, y, sz * 1.1, m.col, 1); break;
      case 'ribbon': ctx.fillStyle = 'rgba(10,10,12,0.9)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + S(0.04), y + S(0.08)); ctx.lineTo(x + S(0.015), y + S(0.07)); ctx.lineTo(x - S(0.01), y + S(0.09)); ctx.closePath(); ctx.fill(); break;
    }
  }
  ctx.restore(); // tilt

  // ---------- cracks of refracted light (one per loop) ----------
  ctx.globalCompositeOperation = 'lighter';
  for (const c of p.cracks) {
    for (const [lw, a] of [[S(c.w) * 4, 0.12], [S(c.w), 0.9]] as [number, number][]) {
      ctx.strokeStyle = `hsla(${c.hue},90%,75%,${a})`; ctx.lineWidth = lw; ctx.beginPath();
      c.pts.forEach(([u, v], i) => (i ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v)))); ctx.stroke();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  // ---------- hidden letters in the brushwork (ARG) ----------
  ctx.font = `600 ${Math.max(7, S(0.024))}px "IBM Plex Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of p.hidden) { ctx.fillStyle = hexA(P.glow, l.a); ctx.fillText(l.ch, X(l.x), Y(l.y)); }
  // varnish vignette
  const vg = ctx.createRadialGradient(X(0.5), Y(0.45), S(0.3), X(0.5), Y(0.5), S(0.85));
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,5,0,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(ix, iy, iw, ih);
  ctx.restore();
  // name plate
  if (p.name) {
    const pw = Math.min(w * 0.5, 30 + p.name.length * w * 0.03), ph = fw * 0.75;
    ctx.fillStyle = '#d8b860'; ctx.fillRect(w / 2 - pw / 2, h - fw * 0.9, pw, ph);
    ctx.strokeStyle = 'rgba(60,40,10,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(w / 2 - pw / 2 + 1.5, h - fw * 0.9 + 1.5, pw - 3, ph - 3);
    ctx.fillStyle = '#3a2808'; ctx.font = `700 ${Math.round(ph * 0.62)}px "Cormorant Garamond", Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.name.toUpperCase(), w / 2, h - fw * 0.9 + ph / 2 + 1);
  }
}

// ---- the fish in the helmet, facing left, with a face that shows the traits ----
function drawFish(ctx: CanvasRenderingContext2D, cx: number, cy: number, L: number, p: PortraitSpec, t: number) {
  const P = p.pal, E = p.expr, H = L * 0.5;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(E.tilt);
  const sway = Math.sin(t * 1.5) * 0.05;
  // tail
  ctx.fillStyle = P.fishDark;
  ctx.beginPath(); ctx.moveTo(L * 0.38, 0); ctx.quadraticCurveTo(L * 0.55, -H * 0.2, L * 0.62, -H * (0.55 + sway)); ctx.quadraticCurveTo(L * 0.56, 0, L * 0.62, H * (0.55 - sway)); ctx.quadraticCurveTo(L * 0.55, H * 0.2, L * 0.38, 0); ctx.fill();
  // dorsal fin (feathered when Skyward dominates)
  const feathery = p.weights.skyward > 0.25;
  ctx.fillStyle = hexA(P.fishDark, 0.9);
  ctx.beginPath(); ctx.moveTo(-L * 0.12, -H * 0.42); ctx.quadraticCurveTo(L * 0.05, -H * (feathery ? 1.05 : 0.85), L * 0.24, -H * 0.36); ctx.closePath(); ctx.fill();
  if (feathery) for (let i = 0; i < 5; i++) feather(ctx, -L * 0.08 + i * L * 0.07, -H * (0.6 + Math.sin(i) * 0.1), H * 0.22, -1.2 - i * 0.12, '#f4f4f0');
  // body
  const bg = ctx.createLinearGradient(0, -H * 0.5, 0, H * 0.5);
  bg.addColorStop(0, P.fishDark); bg.addColorStop(0.45, P.fish); bg.addColorStop(1, P.belly);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-L * 0.42, 0); ctx.bezierCurveTo(-L * 0.4, -H * 0.55, L * 0.25, -H * 0.55, L * 0.4, 0); ctx.bezierCurveTo(L * 0.25, H * 0.5, -L * 0.4, H * 0.5, -L * 0.42, 0); ctx.fill();
  // fish marks (scales, freckles, down, scars) are placed in portrait space around the fish
  const toLocal = (u: number, v: number): [number, number] => [(u - 0.51) * L * 2.6, (v - 0.42) * L * 2.6];
  for (const m of p.marks) {
    if (!['scale', 'freckle', 'down', 'scar'].includes(m.kind)) continue;
    const [x, y] = toLocal(m.x, m.y), s = L * 0.03 * m.s;
    if (m.kind === 'scale') { ctx.strokeStyle = hexA(m.col, 0.55); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, s, 0.2, Math.PI - 0.2); ctx.stroke(); }
    else if (m.kind === 'freckle') { ctx.fillStyle = hexA(m.col, 0.8); ctx.beginPath(); ctx.arc(x, y, s * 0.35, 0, TAU); ctx.fill(); }
    else if (m.kind === 'down') { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, TAU); ctx.fill(); }
    else if (m.kind === 'scar') { ctx.strokeStyle = hexA(m.col, 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - s, y - s * 0.6); ctx.lineTo(x + s, y + s * 0.6); ctx.stroke(); for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * s * 0.6 - s * 0.2, y + k * s * 0.36 + s * 0.3); ctx.lineTo(x + k * s * 0.6 + s * 0.2, y + k * s * 0.36 - s * 0.3); ctx.stroke(); } }
  }
  // pectoral fin
  ctx.fillStyle = hexA(P.fishDark, 0.7);
  ctx.beginPath(); ctx.ellipse(-L * 0.02, H * 0.15, L * 0.1, H * 0.12, 0.6 + Math.sin(t * 2) * 0.15, 0, TAU); ctx.fill();
  // ---- the face ----
  const ex = -L * 0.22, ey = -H * 0.08, er = L * 0.075;
  ctx.fillStyle = '#fdfdf5'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fill();
  const pr = er * (0.45 + E.pupil * 0.4);
  ctx.fillStyle = P.iris; ctx.beginPath(); ctx.arc(ex + E.gazeX * er * 0.35 - er * 0.1, ey + E.gazeY * er * 0.35, pr, 0, TAU); ctx.fill();
  ctx.fillStyle = '#0a0a10'; ctx.beginPath(); ctx.arc(ex + E.gazeX * er * 0.35 - er * 0.1, ey + E.gazeY * er * 0.35, pr * 0.55, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(ex - er * 0.3, ey - er * 0.35, er * (0.14 + E.sparkle * 0.1), 0, TAU); ctx.fill();
  // eyelid: guardedness lowers it
  if (E.lid > 0.02) { ctx.fillStyle = P.fishDark; ctx.beginPath(); ctx.rect(ex - er * 1.1, ey - er * 1.1, er * 2.2, er * 2.2 * E.lid * 0.9); ctx.save(); ctx.clip(); ctx.beginPath(); ctx.arc(ex, ey, er * 1.02, 0, TAU); ctx.fill(); ctx.restore(); }
  // brow: courage and guard lower it, sorrow raises the inner end
  ctx.strokeStyle = P.fishDark; ctx.lineWidth = er * 0.3; ctx.lineCap = 'round';
  const bIn = ey - er * (1.35 + E.browInner * 0.6 - E.brow * 0.5), bOut = ey - er * (1.3 - E.brow * 0.2 - E.browInner * 0.2);
  ctx.beginPath(); ctx.moveTo(ex - er * 1.1, bIn); ctx.quadraticCurveTo(ex, Math.min(bIn, bOut) - er * 0.25, ex + er * 1.1, bOut); ctx.stroke();
  // mouth at the nose
  const mx = -L * 0.38, my = H * 0.08;
  ctx.strokeStyle = shade(P.fishDark, 0.6); ctx.lineWidth = er * 0.22;
  ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + L * 0.06, my - E.mouth * H * 0.18, mx + L * 0.12, my - E.mouth * H * 0.05); ctx.stroke();
  if (E.mouthOpen > 0.1) { ctx.fillStyle = 'rgba(20,10,20,0.7)'; ctx.beginPath(); ctx.ellipse(mx + L * 0.03, my + H * 0.02, L * 0.025, H * 0.05 * E.mouthOpen, 0, 0, TAU); ctx.fill(); }
  // the lure of the deeper forms
  if (p.form >= 3) { ctx.strokeStyle = P.fishDark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-L * 0.15, -H * 0.4); ctx.quadraticCurveTo(-L * 0.3, -H * 0.95, -L * 0.42, -H * 0.62); ctx.stroke(); const g = ctx.createRadialGradient(-L * 0.42, -H * 0.6, 0, -L * 0.42, -H * 0.6, L * 0.08); g.addColorStop(0, 'rgba(255,243,176,1)'); g.addColorStop(1, 'rgba(255,243,176,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-L * 0.42, -H * 0.6, L * 0.08, 0, TAU); ctx.fill(); }
  // a tear, held in the water as a bright bead
  if (E.tear > 0) { ctx.fillStyle = `rgba(200,240,255,${0.5 + E.tear})`; ctx.beginPath(); ctx.arc(ex - er * 0.2, ey + er * 1.5 + ((t * 0.3) % 1) * er, er * 0.25, 0, TAU); ctx.fill(); }
  ctx.restore();
}

function feather(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, ang: number, col: string) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = col; ctx.globalAlpha *= 0.9;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
  ctx.restore();
}
function blot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a: number) {
  ctx.fillStyle = hexA(col, a); ctx.beginPath();
  for (let i = 0; i <= 8; i++) { const an = (i / 8) * TAU, rr = r * (0.75 + 0.25 * Math.sin(i * 2.7 + x)); ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
  ctx.fill();
}
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a: number) {
  ctx.fillStyle = hexA(col, a); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const an = (i / 10) * TAU - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
  ctx.fill();
}
function hexA(h: string, a: number) { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
function mix(a: string, b: string, t: number) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = (s: number) => Math.round(((A >> s) & 255) + (((B >> s) & 255) - ((A >> s) & 255)) * t); return '#' + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join(''); }
function shade(h: string, k: number) { const n = parseInt(h.slice(1), 16); const c = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))); return `rgb(${c(16)},${c(8)},${c(0)})`; }

/** Save the portrait as a PNG (works from a double-clicked file). */
export function exportPortraitPNG(s: GameState) {
  const cv = portraitCanvas(s, 880, 1120);
  const a = document.createElement('a');
  a.download = `portrait-${(s.odyssey.name || 'diver').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
  a.href = cv.toDataURL('image/png');
  document.body.appendChild(a); a.click(); a.remove();
}

/** finished: browner, stiller, with a shine across it and a net of fine cracks */
export function varnish(c: CanvasRenderingContext2D, w: number, h: number) {
  let q = 11; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, k = w / 440; c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = 'rgba(120,110,90,0.55)'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ecd8a8'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0.2, 'rgba(255,250,230,0)'); g.addColorStop(0.42, 'rgba(255,250,230,0.2)'); g.addColorStop(0.5, 'rgba(255,250,230,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(40,24,10,0.3)'; c.lineWidth = 0.8 * k; for (let i = 0; i < 90; i++) { let x = rnd() * w, y = rnd() * h, a = rnd() * 6.3; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { a += (rnd() - 0.5) * 1.6; x += Math.cos(a) * 11 * k; y += Math.sin(a) * 11 * k; c.lineTo(x, y); } c.stroke(); } c.restore();
}
/** where a signature goes */
export function thumbMark(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.save(); c.translate(x, y); c.rotate(0.3); c.fillStyle = 'rgba(232,160,200,0.55)'; c.beginPath(); c.ellipse(0, 0, r * 0.74, r, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(120,40,80,0.75)'; c.lineWidth = r * 0.075; for (let i = 1; i < 6; i++) { c.beginPath(); c.ellipse(0, r * 0.12, r * 0.12 * i, r * 0.155 * i, 0, i * 0.4, 5.6 + i * 0.3); c.stroke(); } c.restore();
}

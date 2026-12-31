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
  const key = JSON.stringify([spec.dust, done ? 1 : 0, thumb, spec.seed, spec.weights, spec.traits, spec.cracks.length, spec.form, spec.pal.accent, w, h, spec.name]);
  if (cache && cache.key === key) return cache.cv;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const pc = cv.getContext('2d')!; paintSpec(pc, w, h, spec, 0); if (done) varnish(pc, w, h); else if (thumb) thumbMark(pc, w * 0.82, h * 0.86, w * 0.045);
  cache = { key, cv };
  return cv;
}

export function paintSpec(ctx: CanvasRenderingContext2D, w: number, h: number, p: PortraitSpec, t: number, look?: readonly [number, number]) {
  const D = p.dust ?? 0; if (D > 1) p = { ...p, pal: { ...p.pal, brass: mix(p.pal.brass, '#15100d', D > 3 ? 0.82 : D > 2 ? 0.62 : 0.12), frame: mix(p.pal.frame, '#15100d', D > 3 ? 0.7 : D > 2 ? 0.45 : 0), bg0: mix(p.pal.bg0, '#060406', D > 2 ? 0.6 : 0.15), bg1: mix(p.pal.bg1, '#0a0507', D > 2 ? 0.7 : 0.15), suit: mix(p.pal.suit, '#1a1214', D > 4 ? 0.65 : D > 2 ? 0.3 : 0), suitDark: mix(p.pal.suitDark, '#0a0608', D > 2 ? 0.5 : 0), glow: mix(p.pal.glow, '#5a1410', D > 2 ? 0.65 : 0.1), fish: mix(p.pal.fish, '#8d8a80', D > 3 ? 0.75 : 0), fishDark: mix(p.pal.fishDark, '#1c1a1c', D > 3 ? 0.8 : 0), belly: mix(p.pal.belly, '#b9b2a2', D > 3 ? 0.7 : 0) }, expr: { ...p.expr, lid: 0, tear: 0, sparkle: 0, gazeX: p.expr.gazeX * (D > 1 ? 0 : 1), gazeY: 0, pupil: D > 3 ? -0.6 : 0.1, tilt: D > 4 ? 0.34 : p.expr.tilt } };
  const P = p.pal, E = { ...p.expr, ...(D > 1 && look ? { gazeX: look[0], gazeY: look[1] } : {}) }; p = { ...p, expr: E };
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
  if (D > 2) behind(ctx, X, Y, S, p.seed);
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
  if (D > 4) tenant(ctx, hx, hy, hr, E, t); else drawFish(ctx, hx, hy + S(0.01), S(0.36), p, t);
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

  if (D > 4) fingers(ctx, hx, hy, hr);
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
  if (D > 0) { ctx.fillStyle = '#7d0d12'; for (const [u, v, r] of D > 2 ? [[0.655, 0.7, 0.013], [0.64, 0.722, 0.006], [0.69, 0.69, 0.008], [0.37, 0.71, 0.01], [0.42, 0.78, 0.007], [0.6, 0.83, 0.012]] : [[0.655, 0.7, 0.0105]]) { blot(ctx, X(u), Y(v), S(r), '#7d0d12', 0.95); if (D > 2) ctx.fillRect(X(u) - S(r * 0.22), Y(v), S(r * 0.44), S(r * 6)); } ctx.fillStyle = 'rgba(255,170,150,0.6)'; ctx.beginPath(); ctx.arc(X(0.652), Y(0.698), S(0.0025), 0, TAU); ctx.fill(); }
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
  if (D > 2) seep(ctx, X, Y, S, p.seed, D);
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
  const mx = -L * 0.38, my = H * 0.08, D = p.dust ?? 0;
  if (D > 1) grin(ctx, mx, my, L, H, er, D, shade(P.fishDark, 0.6)); else {
  ctx.strokeStyle = shade(P.fishDark, 0.6); ctx.lineWidth = er * 0.22;
  ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + L * 0.06, my - E.mouth * H * 0.18, mx + L * 0.12, my - E.mouth * H * 0.05); ctx.stroke();
  if (E.mouthOpen > 0.1) { ctx.fillStyle = 'rgba(20,10,20,0.7)'; ctx.beginPath(); ctx.ellipse(mx + L * 0.03, my + H * 0.02, L * 0.025, H * 0.05 * E.mouthOpen, 0, 0, TAU); ctx.fill(); }
  }
  // the lure of the deeper forms
  if (p.form >= 3) { ctx.strokeStyle = P.fishDark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-L * 0.15, -H * 0.4); ctx.quadraticCurveTo(-L * 0.3, -H * 0.95, -L * 0.42, -H * 0.62); ctx.stroke(); const g = ctx.createRadialGradient(-L * 0.42, -H * 0.6, 0, -L * 0.42, -H * 0.6, L * 0.08); g.addColorStop(0, 'rgba(255,243,176,1)'); g.addColorStop(1, 'rgba(255,243,176,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-L * 0.42, -H * 0.6, L * 0.08, 0, TAU); ctx.fill(); }
  // a tear, held in the water as a bright bead
  if (E.tear > 0) { ctx.fillStyle = `rgba(200,240,255,${0.5 + E.tear})`; ctx.beginPath(); ctx.arc(ex - er * 0.2, ey + er * 1.5 + ((t * 0.3) % 1) * er, er * 0.25, 0, TAU); ctx.fill(); }
  ctx.restore();
}

/** a smile that goes on past where it should have stopped. Later, what it was keeping in */
function grin(ctx: CanvasRenderingContext2D, x: number, y: number, L: number, H: number, er: number, D: number, col: string) {
  const at = (k: number, open: number): [number, number] => [x + L * (D > 3 ? 0.5 : 0.36) * k, y + H * (0.05 + open * Math.sin(k * Math.PI) * 0.34) - H * 0.34 * k * k * (D > 3 ? 1.1 : 1)], line = (open: number, go = true) => { for (let i = 0; i <= 16; i++) { const [a, b] = at(i / 16, open); if (go && !i) ctx.moveTo(a, b); else ctx.lineTo(a, b); } };
  if (D > 3) { ctx.fillStyle = '#12060a'; ctx.beginPath(); line(0); for (let i = 16; i >= 0; i--) ctx.lineTo(...at(i / 16, 1)); ctx.fill(); const n = 15; for (const [from, to] of [[0, 1], [1, 0]] as const) for (let i = 1; i < n; i++) { const k = i / n, w = 0.026, [ax, ay] = at(k - w, from), [bx, by] = at(k + w, from), [cx, cy] = at(k + 0.012, from + (to - from) * (0.72 + 0.26 * Math.sin(i * 5.3))); ctx.fillStyle = i % 3 ? '#e6dcc0' : '#cdbb92'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx, cy); ctx.lineTo(bx, by); ctx.fill(); } }
  ctx.strokeStyle = col; ctx.lineWidth = er * 0.22; ctx.beginPath(); line(0); if (D > 3) line(1); ctx.stroke(); const [ex, ey] = at(1, 0); ctx.beginPath(); ctx.arc(ex, ey, er * 0.45, -0.5, 1.6); ctx.stroke();
}
/** it's darker behind him than it was. Something tall has been painted out, and hasn't gone */
function behind(ctx: CanvasRenderingContext2D, X: (u: number) => number, Y: (v: number) => number, S: (u: number) => number, seed: number) {
  const g = ctx.createRadialGradient(X(0.5), Y(0.4), S(0.12), X(0.5), Y(0.42), S(0.75)); g.addColorStop(0, 'rgba(4,2,4,0.2)'); g.addColorStop(0.5, 'rgba(4,2,4,0.82)'); g.addColorStop(1, 'rgba(4,2,4,0.5)'); ctx.fillStyle = g; ctx.fillRect(X(0), Y(0), S(1), Y(1) - Y(0));
  const k = seed % 2 ? 1 : -1, c = 0.5 + 0.31 * k; ctx.fillStyle = 'rgba(38,14,16,0.75)'; ctx.beginPath(); ctx.ellipse(X(c), Y(0.15), S(0.055), S(0.085), 0.2 * k, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(X(c - 0.03), Y(0.2)); ctx.quadraticCurveTo(X(c - 0.15), Y(0.3), X(c - 0.12), Y(1)); ctx.lineTo(X(c + 0.12), Y(1)); ctx.quadraticCurveTo(X(c + 0.13), Y(0.3), X(c + 0.03), Y(0.2)); ctx.fill();
}
/** red, coming up through the varnish */
function seep(ctx: CanvasRenderingContext2D, X: (u: number) => number, Y: (v: number) => number, S: (u: number) => number, seed: number, D: number) {
  let q = (seed % 9973) + 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; ctx.save(); ctx.globalCompositeOperation = 'multiply'; for (let i = 0; i < 5 + D * 3; i++) { const u = r(), l = 0.12 + r() * (D > 3 ? 0.7 : 0.4), w = S(0.004 + r() * 0.012), g = ctx.createLinearGradient(0, Y(0), 0, Y(l)); g.addColorStop(0, 'rgba(110,8,12,0.85)'); g.addColorStop(1, 'rgba(130,16,16,0.5)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X(u) - w * 2, Y(0)); ctx.quadraticCurveTo(X(u) - w * 0.5, Y(l * 0.3), X(u) - w * 0.5, Y(l)); ctx.arc(X(u), Y(l), w, Math.PI, 0, true); ctx.quadraticCurveTo(X(u) + w * 0.5, Y(l * 0.3), X(u) + w * 2, Y(0)); ctx.fill(); }
  for (let i = 0; i < 4 + D * 2; i++) { const x = X(r()), y = Y(0.1 + r() * 0.9), z = S(0.02 + r() * 0.07), g = ctx.createRadialGradient(x, y, 0, x, y, z); g.addColorStop(0, 'rgba(120,20,20,0.55)'); g.addColorStop(1, 'rgba(120,20,20,0)'); ctx.fillStyle = g; ctx.fillRect(x - z, y - z, z * 2, z * 2); } ctx.restore();
}
/** no water, no fish. Whoever's in there now has had to fold up to do it */
function tenant(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, E: PortraitSpec['expr'], t: number) {
  const g = ctx.createRadialGradient(x, y - r * 0.1, r * 0.1, x, y, r); g.addColorStop(0, '#1c1013'); g.addColorStop(1, '#030203'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  const f = ctx.createRadialGradient(x - r * 0.1, y + r * 0.05, r * 0.1, x, y + r * 0.1, r * 0.85); f.addColorStop(0, 'rgba(196,184,160,0.95)'); f.addColorStop(0.65, 'rgba(120,104,90,0.75)'); f.addColorStop(1, 'rgba(20,10,12,0)'); ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5); ctx.translate(-x, -y); ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(x, y + r * 0.12, r * 0.62, r * 0.98, 0, 0, TAU); ctx.fill();
  for (const [ex, ey, er] of [[-0.24, -0.2, 0.17], [0.26, -0.27, 0.13], [0.05, -0.56, 0.06]] as const) { const cx = x + ex * r, cy = y + ey * r; const h = ctx.createRadialGradient(cx, cy, 0, cx, cy, er * r * 1.9); h.addColorStop(0, 'rgba(10,3,5,1)'); h.addColorStop(0.55, 'rgba(10,3,5,0.9)'); h.addColorStop(1, 'rgba(10,3,5,0)'); ctx.fillStyle = h; ctx.beginPath(); ctx.arc(cx, cy, er * r * 1.9, 0, TAU); ctx.fill(); ctx.fillStyle = '#f0e8d2'; ctx.beginPath(); ctx.arc(cx + E.gazeX * er * r * 0.5, cy + E.gazeY * er * r * 0.5, er * r * 0.34, 0, TAU); ctx.fill(); ctx.fillStyle = '#100406'; ctx.beginPath(); ctx.arc(cx + E.gazeX * er * r * 0.66, cy + E.gazeY * er * r * 0.66, er * r * 0.13, 0, TAU); ctx.fill(); }
  const w = r * 0.92, top = (k: number) => y + r * (0.3 + 0.1 * Math.sin(k * 6)) - Math.abs(k) ** 2.4 * r * 0.5, low = (k: number) => top(k) + r * 0.3 * (1 - k * k) + r * 0.02 * Math.sin(t); ctx.fillStyle = '#0c0305'; ctx.beginPath(); for (let i = -20; i <= 20; i++) ctx.lineTo(x + (i / 20) * w * 0.62, top(i / 20)); for (let i = 20; i >= -20; i--) ctx.lineTo(x + (i / 20) * w * 0.62, low(i / 20)); ctx.fill();
  for (let i = -9; i <= 9; i++) { const k = i / 10, a = x + k * w * 0.62, q = r * 0.028, tall = low(k) - top(k); ctx.fillStyle = i % 4 ? '#ded3b6' : '#b9a67c'; ctx.beginPath(); ctx.roundRect(a - q, top(k), q * 1.8, tall * 0.5, q * 0.6); ctx.roundRect(a - q * 0.7, top(k) + tall * 0.53, q * 1.6, tall * 0.45, q * 0.6); ctx.fill(); } ctx.restore();
}
/** holding on to the rim, from inside */
function fingers(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) { ctx.lineCap = 'round'; for (const [a0, n] of [[0.62, 4], [2.35, 5]] as const) for (let i = 0; i < n; i++) { const a = a0 + i * 0.13, c = Math.cos(a), s = Math.sin(a), k = 0.76 - 0.05 * Math.sin(i * 1.7); for (const [w, col] of [[0.1, '#0a0405'], [0.075, '#b8ab92']] as const) { ctx.strokeStyle = col; ctx.lineWidth = r * w; ctx.beginPath(); ctx.moveTo(x + c * r * k, y + s * r * k); ctx.lineTo(x + c * r * 1.1, y + s * r * 1.08); ctx.stroke(); } ctx.fillStyle = '#4a1d1c'; ctx.beginPath(); ctx.ellipse(x + c * r * 1.1, y + s * r * 1.08, r * 0.03, r * 0.022, a, 0, TAU); ctx.fill(); } }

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

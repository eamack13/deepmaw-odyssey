// The Sitting: PAINT. The Painter shows you a thing for six seconds and takes it away. Then you have fifty, and a very wide brush.
import { type MiniGame, type Round, SKILLS, type Skill, clamp, edges, places, round } from './game';

export const N = 48;
export const ST = { show: 6, paint: 50, judge: 4, brush: 2.3, keys: 21 };
/** [kind, colour 1-4, numbers…]: e = ellipse (cx, cy, rx, ry, turn), p = polygon (x, y, …), l = a line (width, x, y, …) */
type Shape = ['e' | 'p' | 'l', number, ...number[]];
export interface Subject { id: string; name: string; pal: [string, string, string, string]; shapes: Shape[] }
/** linen, under everything */
export const LINEN = '#e9dcc3';
export const SUBJECTS: Subject[] = [
  { id: 'hat', name: 'Sergeant Gallow’s hat', pal: ['#5a6a46', '#2f3a2c', '#c8584a', '#c9a24a'], shapes: [['e', 2, 24, 35, 21, 6], ['e', 1, 24, 24, 16, 14], ['p', 1, 8, 24, 40, 24, 41, 34, 7, 34], ['l', 3, 3.4, 8, 31, 40, 31], ['e', 4, 24, 20, 4, 4], ['l', 2, 2, 15, 15, 20, 11]] },
  { id: 'kettle', name: 'a kettle', pal: ['#4a7a8a', '#23323e', '#e8d8a8', '#d87a4a'], shapes: [['l', 2, 3, 13, 18, 14, 8, 24, 4, 34, 8, 35, 18], ['p', 1, 34, 26, 45, 14, 47, 17, 38, 34], ['e', 1, 24, 29, 16, 14], ['e', 2, 24, 17, 9, 3], ['e', 2, 24, 13.6, 2.4, 2.4], ['e', 3, 18, 25, 3.4, 5, 0.4], ['p', 4, 10, 42, 38, 42, 34, 47, 14, 47]] },
  { id: 'regret', name: 'regret', pal: ['#3a3f66', '#7a86a8', '#b87aa8', '#e8b04a'], shapes: [['e', 1, 23, 25, 20, 18], ['e', 2, 26, 22, 13, 11, 0.5], ['e', 1, 29, 19, 8, 7], ['l', 3, 2.6, 22, 30, 20, 38, 23, 46], ['l', 3, 2.6, 31, 28, 33, 36, 31, 43], ['e', 4, 31, 17, 3, 3]] },
  { id: 'lighthouse', name: 'the Lighthouse, from memory', pal: ['#d8d0c4', '#33506a', '#c8584a', '#ffd27a'], shapes: [['p', 2, 2, 36, 46, 36, 46, 47, 2, 47], ['p', 4, 26, 9, 46, 2, 46, 20], ['p', 1, 18, 13, 30, 13, 34, 40, 14, 40], ['p', 3, 17, 20, 31, 20, 32, 27, 16, 27], ['p', 4, 19, 6, 29, 6, 29, 13, 19, 13], ['p', 3, 17, 7, 24, 0, 31, 7]] },
  { id: 'sardines', name: 'a tin of sardines (they were volunteers)', pal: ['#8fa0ac', '#3a4a58', '#e8a868', '#f4ecd8'], shapes: [['p', 1, 4, 16, 44, 16, 44, 41, 4, 41], ['p', 2, 7, 19, 41, 19, 41, 38, 7, 38], ['e', 3, 24, 23, 15, 3], ['e', 3, 24, 29, 15, 3], ['e', 3, 24, 35, 15, 2.6], ['p', 4, 4, 16, 10, 5, 46, 5, 44, 16]] },
  { id: 'biscuit', name: 'the last biscuit', pal: ['#c98a48', '#8a5428', '#f0d8a0', '#5a7ab8'], shapes: [['e', 4, 24, 34, 22, 11], ['e', 3, 24, 32, 18, 8], ['e', 1, 24, 22, 15, 14], ['e', 2, 18, 17, 2.4, 2.4], ['e', 2, 29, 20, 2.6, 2.6], ['e', 2, 21, 27, 2.4, 2.4], ['e', 3, 36, 11, 5, 5]] },
  { id: 'umbrella', name: 'an umbrella that won', pal: ['#b83a4a', '#f0e0c0', '#2a2438', '#5a9a8a'], shapes: [['e', 1, 24, 22, 21, 17], ['p', 4, 12, 24, 36, 24, 39, 47, 9, 47], ['p', 2, 17, 22, 21, 6, 27, 6, 31, 22], ['l', 3, 2.6, 24, 22, 24, 42, 28, 45, 32, 42]] },
  { id: 'boot', name: 'one boot', pal: ['#6a4630', '#2e2018', '#c9a24a', '#7a9a6a'], shapes: [['p', 4, 1, 40, 47, 40, 47, 47, 1, 47], ['p', 1, 14, 4, 30, 4, 30, 24, 42, 29, 44, 38, 13, 38], ['p', 2, 12, 37, 45, 37, 45, 42, 12, 42], ['p', 2, 13, 4, 31, 4, 31, 9, 13, 9], ['l', 3, 2, 22, 14, 29, 13], ['l', 3, 2, 22, 20, 30, 19], ['l', 3, 2, 24, 26, 33, 23]] },
  { id: 'tuesday', name: 'Tuesday', pal: ['#8a93a0', '#5a9a8a', '#e8b04a', '#c86a5a'], shapes: [['p', 1, 3, 6, 45, 6, 45, 27, 3, 27], ['p', 2, 8, 27, 40, 27, 34, 43, 14, 43], ['e', 3, 34, 15, 6, 6], ['p', 4, 9, 12, 21, 12, 21, 22, 9, 22]] },
  { id: 'mayor', name: 'the candidate', pal: ['#d8552e', '#8a2c18', '#f4ecd8', '#33506a'], shapes: [['p', 4, 8, 6, 40, 6, 40, 42, 8, 42], ['e', 1, 24, 30, 14, 9], ['e', 1, 8, 24, 5, 6, 0.4], ['e', 1, 40, 24, 5, 6, -0.4], ['l', 1, 2.4, 19, 24, 18, 14], ['l', 1, 2.4, 29, 24, 30, 14], ['e', 3, 18, 13, 3.6, 3.6], ['e', 3, 30, 13, 3.6, 3.6], ['l', 2, 2.4, 18, 34, 24, 32, 30, 34]] },
];
/** you, as the Painter sees you: only after ten sittings */
export const YOU: Subject = { id: 'you', name: 'you', pal: ['#c9a24a', '#5a6a5e', '#1f5d8a', '#3fb1c2'], shapes: [['p', 2, 6, 38, 14, 32, 34, 32, 42, 38, 44, 47, 4, 47], ['e', 1, 24, 19, 17, 17], ['e', 3, 24, 19, 11.5, 11.5], ['e', 4, 23, 19, 6.5, 4.2], ['p', 4, 28, 19, 34, 14, 34, 24], ['e', 1, 24, 34, 13, 4]] };

function inside(q: Shape, x: number, y: number): boolean {
  const n = q.slice(2) as number[];
  if (q[0] === 'e') { const [cx, cy, a, b, t = 0] = n, dx = x - cx, dy = y - cy, c = Math.cos(t), s = Math.sin(t), u = (dx * c + dy * s) / a, v = (-dx * s + dy * c) / b; return u * u + v * v <= 1; }
  if (q[0] === 'l') { const w = n[0] / 2; for (let i = 1; i + 3 < n.length; i += 2) { const [ax, ay, bx, by] = [n[i], n[i + 1], n[i + 2], n[i + 3]], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1, k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L, 0, 1); if (Math.hypot(ax + (bx - ax) * k - x, ay + (by - ay) * k - y) <= w) return true; } return false; }
  let c = false; for (let i = 0, j = n.length - 2; i < n.length; j = i, i += 2) if (n[i + 1] > y !== n[j + 1] > y && x < ((n[j] - n[i]) * (y - n[i + 1])) / (n[j + 1] - n[i + 1]) + n[i]) c = !c; return c;
}
export const colourAt = (sh: Shape[], x: number, y: number) => { for (let i = sh.length - 1; i >= 0; i--) if (inside(sh[i], x, y)) return sh[i][1]; return 0; };
const rasters = new Map<string, Uint8Array>();
export function raster(sub: Subject): Uint8Array {
  let a = rasters.get(sub.id); if (!a) { a = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] = colourAt(sub.shapes, x + 0.5, y + 0.5); rasters.set(sub.id, a); } return a;
}

export interface Marks { shape: number; colour: number; daring: number; total: number }
/** half for the shape, a third for the colours, a fifth for daring to fill the canvas */
export function judge(cv: Uint8Array, want: Uint8Array): Marks {
  let and = 0, or = 0, n = 0, m = 0; const p = [0, 0, 0, 0, 0], q = [0, 0, 0, 0, 0];
  for (let i = 0; i < cv.length; i++) { const a = cv[i], b = want[i]; if (a) { n++; p[a]++; } if (b) { m++; q[b]++; } if (a && b) and++; if (a || b) or++; }
  let hist = 0; if (n) for (let c = 1; c < 5; c++) hist += Math.min(p[c] / n, q[c] / m);
  const cover = n / cv.length, daring = clamp(1 - Math.max(0, Math.abs(cover - 0.45) - 0.17) / 0.28, 0, 1), shape = or ? and / or : 0;
  return { shape, colour: hist, daring, total: 50 * shape + 30 * hist + 20 * daring };
}
/** a painting in under 1.2 kB: three cells to a byte */
export function packArt(sub: string, cv: Uint8Array): string { let b = ''; for (let i = 0; i < cv.length; i += 3) b += String.fromCharCode(cv[i] + cv[i + 1] * 5 + cv[i + 2] * 25); return sub + ':' + btoa(b); }
export function unpackArt(s: string): { sub: Subject; cv: Uint8Array } | null {
  try { const [id, b64] = s.split(':'), sub = [...SUBJECTS, YOU].find((q) => q.id === id); if (!sub) return null; const b = atob(b64), cv = new Uint8Array(N * N); if (b.length !== (N * N) / 3) return null; for (let i = 0; i < b.length; i++) { const v = b.charCodeAt(i); cv[i * 3] = v % 5; cv[i * 3 + 1] = Math.floor(v / 5) % 5; cv[i * 3 + 2] = Math.floor(v / 25) % 5; } return { sub, cv }; } catch { return null; }
}

export interface Easel { cv: Uint8Array; x: number; y: number; col: number; down: boolean; /** counts strokes, so the view knows to repaint */ dirty: number }
interface Plan { want: Uint8Array; cols: number[]; k: number; tx: number; ty: number; have: boolean; speed: number }
export interface SittingState extends Round { sub: Subject; want: Uint8Array; easels: Easel[]; plans: (Plan | null)[]; marks: Marks[] }
export const phaseOf = (s: SittingState) => (s.t < 0 ? 'count' : s.t < ST.show ? 'show' : s.t < ST.show + ST.paint ? 'paint' : 'judge');

/** the wide brush, dragged from one place to another */
export function stroke(e: Easel, x0: number, y0: number, x1: number, y1: number, r = ST.brush) {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(L / 0.8)); let hit = false;
  for (let k = 0; k <= n; k++) { const cx = x0 + ((x1 - x0) * k) / n, cy = y0 + ((y1 - y0) * k) / n; for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(N - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(N - 1, cx + r); x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r && e.cv[y * N + x] !== e.col) { e.cv[y * N + x] = e.col; hit = true; } }
  if (hit) e.dirty++;
}

/** what a bot thinks it saw: the subject, through their own hands */
function recall(s: SittingState, i: number, skill: Skill, r: () => number): Plan {
  const id = s.players[i].id, e = { gentle: 1, even: 0.62, sharp: 0.34 }[skill] * (id === 'painter' ? 0.4 : 1), g = () => r() + r() - 1, dx = g() * 6 * e, dy = g() * 5 * e, sx = 1 + g() * 0.3 * e, sy = 1 + g() * 0.3 * e, a = id === 'pip' ? 0 : g() * 0.3 * e, w1 = r() * 6, w2 = r() * 6, wob = 2.4 * e, c = Math.cos(a), q = Math.sin(a);
  let shapes = s.sub.shapes.slice(); if (r() < 0.32 * e + (id === 'bramble' ? 0.6 : 0) && shapes.length > 3) shapes.splice(1 + Math.floor(r() * (shapes.length - 1)), 1); // forgets a part
  if (id === 'bramble') shapes = [...shapes, ['e', 2, 39, 41, 8, 3.6], ['e', 4, 40, 38, 4, 3.4]]; // and there's the island
  const want = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let u = (x + 0.5 - 24 - dx) / sx, v = (y + 0.5 - 24 - dy) / sy; if (id === 'pip') { u = Math.round(u / 3) * 3; v = Math.round(v / 3) * 3; } else { u += Math.sin(v * 0.3 + w1) * wob; v += Math.sin(u * 0.27 + w2) * wob; } want[y * N + x] = colourAt(shapes, 24 + u * c - v * q, 24 + u * q + v * c); }
  const cnt = [0, 0, 0, 0, 0]; want.forEach((k) => cnt[k]++);
  return { want, cols: [1, 2, 3, 4].filter((k) => cnt[k] > 5).sort((m, n) => cnt[n] - cnt[m]), k: 0, tx: 24, ty: 24, have: false, speed: { gentle: 21, even: 26, sharp: 31 }[skill] * (0.9 + r() * 0.2) };
}

export const sitting: MiniGame<SittingState> = {
  id: 'sitting', name: 'The Sitting', verb: 'PAINT', secs: ST.show + ST.paint + ST.judge, layouts: SUBJECTS.map((q) => q.id), keys: [['Mouse or W A S D', 'move the brush'], ['Click or Space', 'paint'], ['E or 1–5', 'colour']],
  trick: 'Paint one better than the Painter’s own.',
  create(seed, layout, players) {
    const sub = layout === 'you' ? YOU : SUBJECTS.find((q) => q.id === layout) ?? SUBJECTS[0], s = { ...round(seed, layout, players), sub, want: raster(sub), marks: [], plans: players.map(() => null) } as unknown as SittingState;
    s.easels = players.map(() => ({ cv: new Uint8Array(N * N), x: 24, y: 24, col: 1, down: false, dirty: 1 })); return s;
  },
  step(s, dt, input) {
    if (s.over) return; const was = phaseOf(s), E = edges(s, input); s.t += dt; const now = phaseOf(s);
    if (now !== was) s.ev.push({ k: now, i: -1 });
    s.easels.forEach((e, i) => {
      const p = input[i]; if (p.pick) { e.col = p.pick % 5; } else if (E[i].alt) { e.col = (e.col + 1) % 5; s.ev.push({ k: 'colour', i }); }
      let x = e.x, y = e.y; if (p.px !== undefined && p.py !== undefined) { x = clamp(p.px, 0, 1) * N; y = clamp(p.py, 0, 1) * N; } else { x = clamp(x + p.x * ST.keys * dt, 0, N); y = clamp(y + p.y * ST.keys * dt, 0, N); }
      const down = now === 'paint' && p.act; if (down) { if (!e.down) s.ev.push({ k: 'dab', i }); stroke(e, e.down ? e.x : x, e.down ? e.y : y, x, y); }
      e.down = down; e.x = x; e.y = y;
    });
    if (now === 'judge' && !s.marks.length) s.marks = s.easels.map((e) => judge(e.cv, s.want));
    if (s.t >= this.secs) s.over = true;
  },
  bot(s, i, skill, r) {
    const ph = phaseOf(s), e = s.easels[i], none = { x: 0, y: 0, act: false, alt: false }; if (ph === 'count' || ph === 'show') return none; if (ph === 'judge') return none;
    const p = (s.plans[i] ??= recall(s, i, skill, r)), M = s.mind[i].m; if (s.t < ST.show + SKILLS[skill].react * 2) return none;
    const col = p.cols[p.k]; if (col === undefined) return none;
    if (!p.have) { // the nearest place that still wants this colour
      let bd = 1e9; for (let y = 0; y < N; y += 1) for (let x = (y & 1); x < N; x += 2) { const q = y * N + x; if (p.want[q] !== col || e.cv[q] === col) continue; const inn = (p.want[Math.max(0, q - 2)] === col ? 1 : 0) + (p.want[Math.min(N * N - 1, q + 2)] === col ? 1 : 0) + (p.want[Math.max(0, q - 2 * N)] === col ? 1 : 0) + (p.want[Math.min(N * N - 1, q + 2 * N)] === col ? 1 : 0); const d = Math.hypot(x + 0.5 - e.x, y + 0.5 - e.y) + (4 - inn) * 2.2; if (d < bd) { bd = d; p.tx = x + 0.5; p.ty = y + 0.5; } }
      if (bd > 1e8) { p.k++; M.lift = 1; return { ...none, pick: p.cols[p.k] }; } p.have = true;
    }
    const dx = p.tx - e.x, dy = p.ty - e.y, d = Math.hypot(dx, dy), st = Math.min(d, p.speed / 60); if (d < 1.1) { p.have = false; M.lift = 0; }
    const x = e.x + (d ? (dx / d) * st : 0), y = e.y + (d ? (dy / d) * st : 0); if (d > 7) M.lift = 1; // lift the brush for a long way
    return { ...none, act: !M.lift, pick: col, px: x / N, py: y / N };
  },
  lead: (s) => (s.marks.length ? s.marks : s.easels.map((e) => judge(e.cv, s.want))).map((m) => m.total),
  done(s) { return s.over ? places(s.marks.map((m) => m.total), s.seed) : null; },
  cause(s, i) { const m = s.marks[i]; if (!m || m.shape + m.colour === 0) return 'You left it blank. Bold.'; if (m.shape < 0.45) return 'The shape wandered off.'; if (m.colour < 0.6) return 'The colours were your own.'; if (m.daring < 0.5) return 'Too timid with the paint.'; return 'Close. Theirs was closer.'; },
  tricked: (s, i) => s.over && s.players.some((p, j) => p.id === 'painter' && j !== i && s.marks[i].total > s.marks[j].total),
};

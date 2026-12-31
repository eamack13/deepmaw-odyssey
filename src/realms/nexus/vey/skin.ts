// How every screen in Vey is dressed: black lacquer, a thin brass line, cream letters. Two typefaces, five sizes, one button.
// The basic drawing belongs to the shared engine; this wraps it, so a panel written for the engine comes out looking like Vey.
import type { DeepAPI } from '../../deep/types';

export const CREAM = '#f1e6d0', SOFT = 'rgba(241,230,208,0.74)', BRASSY = '#d9b25c', GOLDEN = '#ffe28a', GREEN = '#9fe0c0', INK = '#17130d';
export const SIZES = [14, 16, 18, 22, 34] as const;
/** the nearest of the five sizes. Only a title card over the whole screen is bigger */
export const size = (z: number) => (z < 15 ? 14 : z < 17 ? 16 : z < 20 ? 18 : z < 28 ? 22 : z < 45 ? 34 : z);

export interface Rect { x: number; y: number; w: number; h: number }
export interface Nav { /** draw the ring, and let the arrow keys and Enter work the buttons */ on: boolean; at: number; /** the button the keys start from */ first: number; list: Rect[]; last: Rect[]; press: boolean }
/** which button is next in that direction */
export function step(list: Rect[], at: number, dx: number, dy: number): number {
  if (!list.length) return -1; const a = list[at]; if (!a) return 0; const ax = a.x + a.w / 2, ay = a.y + a.h / 2; let best = at, bd = 1e9;
  list.forEach((b, i) => { if (i === at) return; const x = b.x + b.w / 2 - ax, y = b.y + b.h / 2 - ay, along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (along < 4) return; const d = along + off * 2.2; if (d < bd) { bd = d; best = i; } }); return best;
}

type Btn = (x: number, y: number, w: number, h: number, label: string, o?: { primary?: boolean; disabled?: boolean; size?: number; key?: string | null; left?: boolean; note?: string }) => boolean;
export type Skinned = Omit<DeepAPI, 'ui'> & { ui: Omit<DeepAPI['ui'], 'button'> & { button: Btn } } & { nav: Nav; /** at the start of every drawn frame */ begin(): void; /** text that is cut off with … rather than shrunk or spilt */ fit(t: string, x: number, y: number, w: number, z: number, col: string, font?: string, weight?: number, align?: CanvasTextAlign): void };

export function skin(D: DeepAPI): Skinned {
  const S = Object.create(D) as Skinned, U = Object.create(D.ui) as DeepAPI['ui'], ctx = D.ctx, F = D.util.FONT_U, nav: Nav = { on: false, at: -1, first: 0, list: [], last: [], press: false };
  Object.defineProperty(S, 'ui', { value: U }); S.nav = nav;
  U.txt = ((s: string, x: number, y: number, z: number, ...r: unknown[]) => (D.ui.txt as (...a: unknown[]) => void)(s, x, y, size(z), ...r)) as typeof U.txt;
  U.wrap = ((s: string, x: number, y: number, w: number, z: number, ...r: unknown[]) => (D.ui.wrap as (...a: unknown[]) => number)(s, x, y, w, size(z), ...r)) as typeof U.wrap;
  U.button = ((x: number, y: number, w: number, h: number, label: string, o: { primary?: boolean; disabled?: boolean; size?: number; key?: string | null; left?: boolean; note?: string } = {}) => {
    const I = D.Input, i = nav.list.length, off = !!o.disabled; if (!off) { if (o.primary) nav.first = i; nav.list.push({ x, y, w, h }); }
    const hot = !off && ((!I.touch && I.mx >= x && I.mx <= x + w && I.my >= y && I.my <= y + h) || (nav.on && nav.at === i)), p = !!o.primary && !off;
    U.rr(x, y, w, h, 5); ctx.fillStyle = p ? (hot ? '#f0cb78' : '#cfa552') : hot ? '#4a3a22' : off ? 'rgba(30,27,32,0.7)' : '#241f22'; ctx.fill();
    U.rr(x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.lineWidth = hot ? 2 : 1.2; ctx.strokeStyle = p ? '#fbe4a8' : off ? 'rgba(201,162,74,0.22)' : hot ? '#f0cb78' : 'rgba(201,162,74,0.62)'; ctx.stroke();
    let z = Math.max(14, size(o.size ?? 16)); ctx.font = `500 ${z}px ${F}`; const room = w - 20; let m = ctx.measureText(label).width; if (m > room && z > 14) { z = 14; ctx.font = `500 ${z}px ${F}`; m = ctx.measureText(label).width; }
    const col = p ? INK : off ? 'rgba(241,230,208,0.42)' : CREAM; if (m > room) S.fit(label, x + w / 2, y + h / 2 + 1, room, z, col, F, 500, 'center'); else if (o.left) { U.txt(label, x + 16, y + h / 2 + 1, z, col, 'left', F, 500); if (o.note) S.fit(o.note, x + w - 16, y + h / 2 + 1, room - m - 24, 14, p ? INK : SOFT, F, 400, 'right'); } else U.txt(label, x + w / 2, y + h / 2 + 1, z, col, 'center', F, 500);
    if (off) return false; const c = D.clickIn(x, y, w, h) || (nav.on && nav.press && nav.at === i); if (c) { nav.press = false; D.audio.SFX.click(); } return c;
  }) as typeof U.button;
  S.fit = (t, x, y, w, z, col, font = F, weight = 500, align = 'left') => { z = size(z); ctx.font = `${weight} ${z}px ${font}`; if (ctx.measureText(t).width > w) { while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); t = t.trimEnd() + '…'; } U.txt(t, x, y, z, col, align, font, weight); };
  S.begin = () => {
    const P = D.Input.pressed; nav.last = nav.list; nav.list = []; nav.press = false; if (!nav.on) { nav.at = -1; return; }
    const d = P['ArrowDown'] ? [0, 1] : P['ArrowUp'] ? [0, -1] : P['ArrowRight'] ? [1, 0] : P['ArrowLeft'] ? [-1, 0] : null; if (d) nav.at = nav.at < 0 ? Math.min(nav.first, nav.last.length - 1) : step(nav.last, nav.at, d[0], d[1]); nav.first = 0; if (nav.at >= nav.last.length) nav.at = nav.last.length - 1; nav.press = nav.at >= 0 && !!(P['Enter'] || P['Space'] || P['KeyE']); if (nav.press) P['Enter'] = P['Space'] = P['KeyE'] = false; nav.on = false;
  };
  return S;
}
/** where a full panel sits: always the same place and the same size */
export const FRAME = (V: { w: number; h: number }): Rect => { const w = Math.min(960, V.w - 48), h = Math.min(620, V.h - 64); return { x: (V.w - w) / 2, y: (V.h - h) / 2, w, h }; };
/** a card at the side, when there's something to look at beside it */
export const CARD = (V: { w: number; h: number }): Rect => { const w = Math.min(480, V.w * 0.46), h = Math.min(656, V.h - 64); return { x: V.w - w - 32, y: (V.h - h) / 2, w, h }; };

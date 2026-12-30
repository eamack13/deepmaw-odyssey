// What makes the game easier to see and to hold, done once underneath every world: larger small print, keys that can be moved,
// and colours pulled apart for people who can't tell some of them from others. Set in src/engine/settings.ts.
import type { GameState } from '../state/gamestate';

type Settings = GameState['settings'];
/** the keys the worlds use, and what they mostly do there */
export const KEYS: [code: string, label: string, does: string][] = [
  ['KeyW', 'W', 'Forward, up'], ['KeyS', 'S', 'Back, down'], ['KeyA', 'A', 'Left'], ['KeyD', 'D', 'Right'], ['KeyE', 'E', 'Use, talk, go in'], ['Space', 'Space', 'Bite, fire, jump, next line'],
  ['ShiftLeft', 'Shift', 'Hurry, dash'], ['KeyQ', 'Q', 'Second button, go back'], ['KeyR', 'R', 'Borrowed ability, reload'], ['KeyF', 'F', 'Third button'], ['KeyC', 'C', 'Fourth button'], ['KeyV', 'V', 'Fifth button'], ['KeyB', 'B', 'Bombs, building'], ['KeyT', 'T', 'Signal your wing'], ['KeyH', 'H', 'Horn, hangar'], ['KeyM', 'M', 'Sound off'],
];
const LABEL: Record<string, string> = Object.fromEntries(KEYS.map(([c, l]) => [c, l]));
export const keyName = (code: string) => LABEL[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Pad ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^(\w+) (Left|Right)$/, '$2 $1');
/** keys that can't be moved, so that nobody can lock themselves out */
export const FIXED = /^(Escape|Enter|Tab|Arrow|F\d|Meta|Control|Alt|ContextMenu|CapsLock)/;
/** which key you press for one that the worlds ask for */
export const pressFor = (keys: Record<string, string>, code: string) => Object.keys(keys).find((p) => keys[p] === code) ?? (keys[code] ? '' : code);
/** `press` now does `code`; and whatever `press` used to do goes where `code` was, so nothing's ever lost */
export function moveKey(keys: Record<string, string>, code: string, press: string): Record<string, string> {
  if (FIXED.test(press)) return keys; const out = { ...keys }, was = pressFor(keys, code), did = keys[press] ?? press; if (was === press) return out; out[press] = code; out[was] = did; for (const k of Object.keys(out)) if (out[k] === k) delete out[k]; return out;
}
const NAMES = 'W|S|A|D|E|Space|Shift|Q|R|F|C|V|B|M|T|H', ALONE = new RegExp(`^(?:${NAMES})(?: +(?:${NAMES}))*$`), LEAD = new RegExp(`(^|\\s{2,})((?:${NAMES})(?: (?:${NAMES}))*)(?=\\s{2,})`, 'g'), ONE = new RegExp(`\\b(?:${NAMES})\\b`, 'g'), LIST = new RegExp(`(^|· +)(${NAMES})(?=:| or )`, 'g');
/** the same prompt, with the player's own keys in it: "E  talk to Wren" */
export function relabel(t: string, keys: Record<string, string>): string {
  const own = (l: string) => { const k = KEYS.find((q) => q[1] === l)!; return keyName(pressFor(keys, k[0])); }; if (ALONE.test(t)) return t.replace(ONE, own); t = t.replace(/\bWASD\b/, () => { const k = ['W', 'A', 'S', 'D'].map(own); return k.join(k.every((q) => q.length === 1) ? '' : ' '); }).replace(LIST, (_m, a: string, b: string) => a + own(b)); return t.replace(LEAD, (_m, a: string, b: string) => a + b.replace(ONE, own));
}
/** small print grows, and headlines don't: they're big enough, and there's no room */
export const grow = (px: number, big: number) => (big <= 0 || px >= 30 ? px : px + Math.min(1, Math.max(0, (30 - px) / 14)) * 2.6 * big);

type M3 = number[]; const mul = (a: M3, b: M3) => a.map((_, i) => [0, 1, 2].reduce((n, k) => n + a[Math.floor(i / 3) * 3 + k] * b[k * 3 + (i % 3)], 0));
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], RG = [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], BY = [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039];
/** what an eye like that loses is worked out, and put back into the colours it does see. Greys stay grey */
export const matrix = (kind: 'redgreen' | 'blueyellow') => { const sim = kind === 'redgreen' ? RG : BY, lost = I3.map((v, i) => v - sim[i]), put = kind === 'redgreen' ? [0, 0, 0, 0.7, 1, 0, 0.7, 0, 1] : [1, 0, 0.7, 0, 1, 0.7, 0, 0, 0]; return mul(put, lost).map((v, i) => v + I3[i]); };

let get: () => Settings | null = () => null;
export function applyAccess() {
  const s = get(); if (!s) return; const c = s.colours; if (c === 'full') { document.body.style.filter = ''; return; }
  let el = document.getElementById('see'); if (!el) { el = document.createElement('div'); el.id = 'see'; el.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(el); }
  const m = matrix(c), v = [0, 3, 6].map((i) => `${m.slice(i, i + 3).map((n) => n.toFixed(4)).join(' ')} 0 0`).join(' ') + ' 0 0 0 1 0'; el.innerHTML = `<svg width="0" height="0" aria-hidden="true"><filter id="see-${c}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${v}"/></filter></svg>`; document.body.style.filter = `url(#see-${c})`;
}
/** once, before anything else listens for a key */
export function installKeys() {
  const f = (e: KeyboardEvent) => { const k = get()?.keys, to = k?.[e.code]; if (to && !document.getElementById('overlay')?.classList.contains('on')) Object.defineProperty(e, 'code', { value: to }); };
  addEventListener('keydown', f, true); addEventListener('keyup', f, true);
}
export function installAccess(ctx: CanvasRenderingContext2D, settings: () => Settings) {
  get = settings; const proto = Object.getPrototypeOf(ctx) as object, font = Object.getOwnPropertyDescriptor(proto, 'font')!, seen = new Map<string, string>(); let at = -1;
  Object.defineProperty(ctx, 'font', { configurable: true, get() { return font.get!.call(ctx); }, set(v: string) { const b = settings().textSize; if (!b) { font.set!.call(ctx, v); return; } if (b !== at) { at = b; seen.clear(); } let q = seen.get(v); if (!q) { q = v.replace(/([\d.]+)px/, (_m, n) => `${grow(+n, b).toFixed(1)}px`); if (seen.size > 600) seen.clear(); seen.set(v, q); } font.set!.call(ctx, q); } });
  const fill = ctx.fillText; ctx.fillText = function (t: string, x: number, y: number, w?: number) { const k = settings().keys; for (const _ in k) { t = relabel(String(t), k); break; } if (w === undefined) fill.call(ctx, t, x, y); else fill.call(ctx, t, x, y, w); };
  applyAccess();
}

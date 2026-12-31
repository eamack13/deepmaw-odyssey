// Dust (docs/hub-canals.md, "It changes you"). One for every head. It can't be given back, but it can be outweighed, nearly: whatever
// kindness you do afterwards takes some of it off the Portrait. Never the last speck.
export const STEPS = [1, 5, 15, 40, 100] as const;
type Flags = Record<string, unknown>;
const num = (v: unknown) => Math.max(0, Number(v) || 0);
/** how many heads, ever */ export const dustOf = (f: Flags) => num(f.dust);
/** how much of it still shows */ export const weight = (f: Flags) => { const d = dustOf(f); return d ? Math.max(1, d - num(f.dustOff)) : 0; };
/** 0: nothing. 1: a speck. 2: the eyes. 3: the dark. 4: the teeth. 5: the empty helmet */ export const stepOf = (f: Flags) => { const w = weight(f); return STEPS.filter((n) => w >= n).length; };
/** one more. Gives back the step it brought you to, if it brought you to a new one */
export function sin(f: Flags): number { const was = stepOf(f); f.dust = dustOf(f) + 1; const now = stepOf(f); return now > was ? now : 0; }
/** something good, worth `n` */
export function kind(f: Flags, n: number): boolean { const d = dustOf(f); if (d < 2) return false; const off = Math.min(d - 1, num(f.dustOff) + n); if (off === num(f.dustOff)) return false; f.dustOff = off; return true; }

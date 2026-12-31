// The camera behind the Diver in Vey. Nearly level, close enough to see his boots, and solid: it can't go inside anything
// that has a wall. It comes in at once and goes back out slowly, so a corner never makes it pump.
import { OrbitCam, type World } from '../../../engine/thirdPerson';
import { inside, type Solid } from './walk';

export const LEVEL = 0.14, FAR = 5.8, FOV = 58; // 8 degrees down
const EYE = 1.5, SKIN = 0.28;

/** how far along from→to (0..1) a ball of radius `r` gets before it touches a wall, a ceiling or the ground */
export function reach(W: World, a: [number, number, number], b: [number, number, number], r = SKIN): number {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.ceil(d / 0.14)); if (d < 1e-6) return 1;
  for (let i = 1; i <= n; i++) { const k = i / n; if (!clearAt(W, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, r)) return Math.max(0, (i - 1) / n); }
  return 1;
}
/** is there room for the camera here? */
export function clearAt(W: World, x: number, y: number, z: number, r = SKIN) {
  for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) for (const b of W.near(x + ox, z + oz) as Solid[]) if (b.tag !== 'barrier' && !b.thin && y + r > b.y0 && y - r < b.y1 && inside(b, x + ox, z + oz)) return false;
  const g = W.base(x, z); return g === null || y - r * 0.8 > g || y < g - 3;
}

export class FollowCam extends OrbitCam {
  /** how far out it is allowed to be just now (after walls) */ private out = FAR; private held = 0;
  /** what the place asks for: 1 in the open, less in lanes, less again indoors */ room = 1; private roomNow = 1;
  constructor() { super(); this.pitch = LEVEL; this.dist = FAR; }
  /** the player has just touched the camera: nothing moves it but them, for two seconds */ touch() { this.held = 2; }
  get free() { return this.held <= 0 && !this.dragging; }
  override move(x: number, y: number) { const a = this.yaw, b = this.pitch; super.move(x, y); if (a !== this.yaw || b !== this.pitch) this.touch(); }
  override zoom(d: number) { super.zoom(d); if (d) this.touch(); }
  override keys(dt: number, k: Record<string, boolean>) { const y = super.keys(dt, k); if (y) this.touch(); return y; }
  tick(dt: number) { this.held = Math.max(0, this.held - dt); this.roomNow += (this.room - this.roomNow) * (1 - Math.exp(-dt * 1.6)); }
  /** drift round behind where he's going, unless the player has a hand on it */
  trail(dt: number, heading: number, rate: number) { if (!this.free) return; let d = heading + Math.PI - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; this.yaw += d * (1 - Math.exp(-dt * rate)); }
  /** behind him the way he's facing, level, at once */
  behind(heading: number) { this.yaw = heading + Math.PI; this.pitch = LEVEL; this.dist = FAR; this.held = 0; this.out = 99; this.roomNow = this.room; }
  override position(tx: number, ty: number, tz: number): [number, number, number] {
    const low = this.pitch < 0.06, p = Math.max(0.06, this.pitch), k = low ? Math.min(1, (0.06 - this.pitch) / 1.2) : 0, d = this.dist * this.roomNow * (low ? 1 - 0.4 * k : 1), h = Math.cos(p) * d;
    return [tx + Math.sin(this.yaw) * h, ty + EYE + Math.sin(p) * d - k * 1.05, tz + Math.cos(this.yaw) * h];
  }
  /** where the camera really stands: pulled in by whatever is behind him */
  stand(W: World, dt: number, x: number, y: number, z: number): [number, number, number] {
    const w = this.position(x, y, z), a: [number, number, number] = [x, y + EYE, z], d = Math.hypot(w[0] - a[0], w[1] - a[1], w[2] - a[2]), hit = reach(W, a, w) * d;
    // a look to either side: near a corner it starts to come in before it has to
    let soft = hit; if (dt > 0) for (const s of [-0.3, 0.3]) { const yaw = this.yaw + s, h = Math.hypot(w[0] - x, w[2] - z), q = reach(W, a, [x + Math.sin(yaw) * h, w[1], z + Math.cos(yaw) * h], 0.1) * d; if (q > 1.6) soft = Math.min(soft, Math.max(q + 0.9, 2.2)); }
    const to = Math.min(hit, soft); if (hit < this.out) this.out = hit; this.out += (to - this.out) * (1 - Math.exp(-dt * (to < this.out ? 7 : 1.9))); this.out = Math.max(0.35, Math.min(this.out, hit, d)); const k = this.out / d;
    return [a[0] + (w[0] - a[0]) * k, a[1] + (w[1] - a[1]) * k, a[2] + (w[2] - a[2]) * k];
  }
  snap() { this.out = 99; this.roomNow = this.room; }
}

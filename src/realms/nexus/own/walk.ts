// How the Diver walks in Vey. Same shape as the shared Body, so every scene that places or reads it still works, but he has
// weight: he takes a fifth of a second to get going and a quarter to stop, he can run, and he slides round corners.
import { moving, to, up } from './move';
import { Body, BODY_H, STEP_UP, World, type Block } from '../../../engine/thirdPerson';

export const WALK = 4.4, RUN = 7;
/** how wide he is for walls (his real collision radius) */
export const GIRTH = 0.43;
const GRAV = 24, JUMP_V = 7.6, HANG = 0.45;

/** a block that isn't square to the map: `hull` is its outline, anticlockwise or clockwise, and it must be convex */
export interface Solid extends Block { hull?: [number, number][]; round?: [number, number, number]; thin?: boolean }
const inHull = (h: [number, number][], x: number, z: number) => { let s = 0; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], c = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c === 0) continue; if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; } return true; };
export const inside = (b: Solid, x: number, z: number) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && (b.round ? (x - b.round[0]) ** 2 + (z - b.round[1]) ** 2 < b.round[2] ** 2 : b.hull ? inHull(b.hull, x, z) : true);

/** a world whose solids can also be round or slanted */
export class CityWorld extends World {
  /** a convex outline, from y0 to y1 */
  poly(hull: [number, number][], y0: number, y1: number, tag?: string): Solid { const X = hull.map((p) => p[0]), Z = hull.map((p) => p[1]); return this.add({ x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), y0, y1, tag, hull } as Solid); }
  /** a round pillar */
  disc(x: number, z: number, r: number, y0: number, y1: number, tag?: string): Solid { return this.add({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, tag, round: [x, z, r] } as Solid); }
  /** a box turned by `ry` about its middle */
  turned(cx: number, cz: number, w: number, d: number, ry: number, y0: number, y1: number, tag?: string): Solid { const c = Math.cos(ry), s = Math.sin(ry); return this.poly(([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as [number, number][]).map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]), y0, y1, tag); }
  /** a piece of the city being put down somewhere new takes its walls with it */
  override add(b: Block): Solid {
    if (moving()) { const s = b as Solid, h = s.hull ?? ([[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]] as [number, number][]); if (s.round) { const [x, z] = to(s.round[0], s.round[1]); s.round = [x, z, s.round[2]]; } if (s.hull) s.hull = s.hull.map((p) => to(...p)); const q = h.map((p) => to(...p)), X = q.map((p) => p[0]), Z = q.map((p) => p[1]); b.x0 = Math.min(...X); b.x1 = Math.max(...X); b.z0 = Math.min(...Z); b.z1 = Math.max(...Z); b.y0 = up(b.y0); b.y1 = up(b.y1); }
    return super.add(b) as Solid;
  }
  override groundAt(x: number, z: number, maxY: number) {
    let best: number | null = null; const b0 = this.base(x, z); if (b0 !== null && b0 <= maxY) best = b0;
    for (const b of this.near(x, z) as Solid[]) if (b.y1 <= maxY && (best === null || b.y1 > best) && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && (!b.hull && !b.round || inside(b, x, z))) best = b.y1;
    return best;
  }
  override floorAt(x: number, z: number) { let top = 99; for (const b of this.near(x, z) as Solid[]) if (b.tag === 'barrier' && inside(b, x, z)) top = Math.min(top, b.y0); return this.groundAt(x, z, top); }
  override blocked(x: number, z: number, y: number, stepUp = STEP_UP, skipTag?: string) { for (const b of this.near(x, z) as Solid[]) if ((!skipTag || b.tag !== skipTag) && b.y1 > y + stepUp && b.y0 < y + BODY_H && inside(b, x, z)) return true; return false; }
  override ceilingAt(x: number, z: number, y0: number, y1: number) { for (const b of this.near(x, z) as Solid[]) if (b.y0 > y0 + 0.5 && b.y0 < y1 && inside(b, x, z)) return true; return false; }
}

/** how far, and which way, a circle must move to be out of a solid; null if it's clear of it */
export function pushOut(b: Solid, x: number, z: number, r: number): [number, number] | null {
  if (x <= b.x0 - r || x >= b.x1 + r || z <= b.z0 - r || z >= b.z1 + r) return null;
  if (b.round) { const dx = x - b.round[0], dz = z - b.round[1], d = Math.hypot(dx, dz), k = b.round[2] + r - d; if (k <= 0) return null; return d < 1e-6 ? [k, 0] : [(dx / d) * k, (dz / d) * k]; }
  const h: [number, number][] = b.hull ?? [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]];
  let bd = Infinity, bx = 0, bz = 0; for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length], ex = q[0] - p[0], ez = q[1] - p[1], l = ex * ex + ez * ez, t = l ? Math.max(0, Math.min(1, ((x - p[0]) * ex + (z - p[1]) * ez) / l)) : 0, cx = p[0] + ex * t, cz = p[1] + ez * t, d = (x - cx) ** 2 + (z - cz) ** 2; if (d < bd) { bd = d; bx = cx; bz = cz; } }
  const d = Math.sqrt(bd), within = x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && (!b.hull || inHull(b.hull, x, z));
  if (within) { const k = d + r; return d < 1e-6 ? null : [((bx - x) / d) * k, ((bz - z) / d) * k]; }
  if (d >= r) return null; if (d < 1e-6) { const mx = x - (b.x0 + b.x1) / 2, mz = z - (b.z0 + b.z1) / 2, l = Math.hypot(mx, mz) || 1; return [(mx / l) * r, (mz / l) * r]; }
  return [((x - bx) / d) * (r - d), ((z - bz) / d) * (r - d)];
}

export class Walker extends Body {
  /** metres a second, across the ground */ vx = 0; vz = 0;
  /** his height as it's drawn: stairs are smoothed into a slope */ shown = 0;
  /** where he was properly placed last, so a test or a scene that moves him doesn't look like speed */
  private okT = 0; private inT = 0; private pushedT = 0; private at: [number, number] = [NaN, NaN]; private list: Solid[] = [];
  get pace() { return Math.hypot(this.vx, this.vz); }
  override place(x: number, z: number, y?: number) { super.place(x, z, y); this.vx = this.vz = 0; this.shown = this.y; this.at = [x, z]; this.okT = this.inT = this.pushedT = 0; }
  override recover() { super.recover(); this.vx = this.vz = 0; this.shown = this.y; this.at = [this.x, this.z]; }
  /** stop dead, for a scene */ halt() { this.vx = this.vz = 0; this.moving = false; }

  private around(x: number, z: number) { const W = this.world, L = this.list; L.length = 0; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const q of W.near(x + a * GIRTH, z + b * GIRTH) as Solid[]) if (!L.includes(q)) L.push(q); return L; }
  /** the nearest place to x,z that isn't inside a wall */
  private free(x: number, z: number, up: number): [number, number] | null {
    for (let i = 0; i < 5; i++) { let hit = false; for (const b of this.around(x, z)) { if (b.y1 <= this.y + up || b.y0 >= this.y + BODY_H) continue; const p = pushOut(b, x, z, GIRTH); if (p && Math.abs(p[0]) + Math.abs(p[1]) > 1e-6) { x += p[0]; z += p[1]; hit = true; } } if (!hit) return [x, z]; }
    for (const b of this.around(x, z)) if (b.y1 > this.y + up && b.y0 < this.y + BODY_H) { const p = pushOut(b, x, z, GIRTH); if (p && Math.hypot(...p) > 0.02) return null; } return [x, z];
  }
  /** is there floor to walk on there, or would he be standing on air? */
  private floor(x: number, z: number) { if (!this.grounded) return true; const top = this.y + STEP_UP; return this.footGround(x, z, top, 0.18) !== null || this.footGround(this.x, this.z, top, 0.18) === null; }
  override canStand(x: number, z: number) {
    const up = this.grounded ? STEP_UP : 0.02; for (const b of this.around(x, z)) if (b.y1 > this.y + up && b.y0 < this.y + BODY_H) { const p = pushOut(b, x, z, GIRTH); if (p && Math.hypot(...p) > 0.03) return false; }
    return !this.grounded || (this.footGround(x, z, this.y + STEP_UP) !== null && this.floor(x, z));
  }
  /** one small move: walls push him aside, and an edge turns him along it */
  private go(dx: number, dz: number): boolean {
    const up = this.grounded ? STEP_UP : 0.02, want = Math.hypot(dx, dz); if (want < 1e-7) return true;
    for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) { const k = Math.cos(a), t = Math.sin(a), p = this.free(this.x + (dx * k - dz * t) * k, this.z + (dx * t + dz * k) * k, up); if (!p) continue; // straight on, or (at an edge) along it
      if (Math.hypot(p[0] - this.x, p[1] - this.z) > want * 1.6 + 0.02 || !this.floor(p[0], p[1]) || (this.grounded && this.footGround(p[0], p[1], this.y + STEP_UP) === null)) continue; this.x = p[0]; this.z = p[1]; return true; }
    return false;
  }

  override step(dt: number, mx: number, mz: number, jumpPressed: boolean, speed = WALK) {
    const ev = { jumped: false, landed: 0, recovered: '' as '' | 'fell' | 'stuck' };
    if (Math.hypot(this.x - this.at[0], this.z - this.at[1]) > 0.01) { this.vx = this.vz = 0; this.shown = this.y; } // something else moved him
    // speed: up to full in a fifth of a second, down to nothing in a quarter, and turning keeps the pace
    const len = Math.hypot(mx, mz), wish = len > 0.01, tx = wish ? (mx / Math.max(1, len)) * speed : 0, tz = wish ? (mz / Math.max(1, len)) * speed : 0, ax = tx - this.vx, az = tz - this.vz, a = Math.hypot(ax, az), rate = (wish ? Math.max(speed, this.pace) / 0.2 : Math.max(WALK, this.top) / 0.25) * (this.grounded ? 1 : 0.45) * dt;
    if (wish) this.top = Math.max(speed, this.pace); if (a <= rate) { this.vx = tx; this.vz = tz; } else { this.vx += (ax / a) * rate; this.vz += (az / a) * rate; }
    const x0 = this.x, z0 = this.z, dist = this.pace * dt, n = Math.max(1, Math.ceil(dist / 0.12)); let ran = 0;
    if (dist > 1e-6) for (let i = 0; i < n; i++) { const px = this.x, pz = this.z; if (!this.go((this.vx * dt) / n, (this.vz * dt) / n)) break; ran += Math.hypot(this.x - px, this.z - pz); if (this.grounded) { const g = this.footGround(this.x, this.z, this.y + STEP_UP); if (g !== null && g > this.y) this.y = g; } }
    // running into a wall costs him his speed; brushing one doesn't
    if (dist > 1e-4 && ran < dist * 0.85) { const k = Math.max(0.25, ran / dist), f = k + (1 - k) * Math.max(0, 1 - dt * 10); this.vx *= f; this.vz *= f; if (ran < dist * 0.05) { this.vx *= 0.5; this.vz *= 0.5; } }
    this.moving = ran > dt * 0.25;
    if (wish) { const w = Math.atan2(mx, mz); let dh = w - this.heading; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2; this.heading += dh * (1 - Math.exp(-dt * 13)); }
    if (this.grounded) this.walk += ran * 1.95;
    // jumping: a press a little early or a little late still counts
    this.buffer = jumpPressed ? 0.14 : Math.max(0, this.buffer - dt); this.coyote = this.grounded ? 0.1 : Math.max(0, this.coyote - dt);
    if (this.buffer > 0 && this.coyote > 0) { this.vy = JUMP_V; this.grounded = false; this.coyote = 0; this.buffer = 0; ev.jumped = true; }
    const ground = this.footGround(this.x, this.z, this.y + STEP_UP);
    if (this.grounded && ground !== null && ground < this.y - 0.02 && this.y - ground <= STEP_UP + 0.06) { this.y = ground; this.airT = 0; } // down a step: walk it, don't fall off it
    else if (!this.grounded || ground === null || ground < this.y - 0.02) {
      const g = Math.abs(this.vy) < 2.2 && !this.grounded ? GRAV * HANG : GRAV, was = this.y; this.vy = Math.max(-30, this.vy - g * dt); this.y += this.vy * dt; this.airT += dt;
      if (this.vy > 0 && this.world.ceilingAt(this.x, this.z, this.y, this.y + BODY_H)) this.vy = 0;
      const gr = this.footGround(this.x, this.z, Math.max(this.y, was) + 0.05);
      if (gr !== null && this.vy <= 0 && this.y <= gr) { ev.landed = this.airT > 0.18 ? Math.min(1, -this.vy / 14 + 0.3) : 0; this.y = gr; this.vy = 0; this.grounded = true; this.airT = 0; } else this.grounded = false;
    } else { this.y = ground; this.grounded = true; this.airT = 0; }
    if (this.grounded && !this.canStand(this.x, this.z)) { const p = this.free(this.x, this.z, STEP_UP); if (p && Math.hypot(p[0] - this.x, p[1] - this.z) < 0.5 && this.footGround(p[0], p[1], this.y + STEP_UP) !== null) { this.x = p[0]; this.z = p[1]; } else this.depenetrate(); }
    const base = this.world.base(this.x, this.z); if (base !== null && this.y < base - 0.25 && !this.world.blocked(this.x, this.z, base)) { this.y = base; this.vy = 0; this.grounded = true; }
    // drawn height: follows stairs smoothly, and never lags a jump
    { const d = this.y - this.shown; this.shown = !this.grounded || Math.abs(d) > 0.75 ? this.y : this.shown + d * (1 - Math.exp(-dt * 16)); if (Math.abs(this.y - this.shown) < 0.002) this.shown = this.y; }
    // the safety net
    const saved = (why: 'fell' | 'stuck') => { this.recover(); ev.recovered = why; this.okT = this.inT = this.pushedT = 0; return ev; };
    if (this.y < this.world.killY) return saved('fell');
    if (this.world.blocked(this.x, this.z, this.y)) { this.inT += dt; if (this.inT > 0.3) return saved('stuck'); } else this.inT = 0;
    if (wish && Math.hypot(this.x - x0, this.z - z0) < 1e-4 && this.grounded && !this.canMoveAnywhere()) { this.pushedT += dt; if (this.pushedT > 1.5) return saved('stuck'); } else this.pushedT = 0;
    if (this.grounded && this.canMoveAnywhere()) { this.okT += dt; if (this.okT > 0.4) { this.lastSafe = [this.x, this.y, this.z]; this.okT = 0; } }
    this.at = [this.x, this.z]; return ev;
  }
  private top = WALK;
}

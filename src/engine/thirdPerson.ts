// The shared third-person controller for every 3D area (docs/design.md §12):
// - WASD moves relative to the camera; arrow keys spin (←/→) and tilt (↑/↓) the camera;
//   click-and-drag also rotates it (optional, never required).
// - Space jumps, with coyote time, a jump buffer, a floaty apex ("hang time"), and landing events.
// - Collision against axis-aligned "blocks": anything you can stand on, walk under, or bump into.
//   That's enough for stairs, ledges, balconies, rooftops and alleys.

const EMPTY: Block[] = [];
export interface Block { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; tag?: string }

export const STEP_UP = 0.46; // you walk up anything lower than this (stairs); higher needs a jump
/** The Diver's collision capsule, measured from the model (2.09 m tall with the helmet, 0.89 m wide with the tank and
 *  arms): a little generous, so no part of the model can poke through a wall or a ceiling. */
export const BODY_H = 2.1;
export const RADIUS = 0.44;
const GRAV = 24, JUMP_V = 7.6, HANG = 0.45; // hang: gravity is reduced near the top of a jump

export class Body {
  x = 0; y = 0; z = 0; vy = 0;
  grounded = true; coyote = 0; buffer = 0; airT = 0;
  heading = Math.PI; walk = 0; moving = false;
  /** the safety net: the last place the Diver stood safely, and how long it has been stuck */
  lastSafe: [number, number, number] = [0, 0, 0];
  private safeT = 0; private stuckT = 0; private pushT = 0;
  constructor(public world: World) {}

  place(x: number, z: number, y?: number) {
    this.x = x; this.z = z; this.y = y ?? this.world.floorAt(x, z) ?? 0; this.vy = 0; this.grounded = true;
    this.lastSafe = [this.x, this.y, this.z]; this.safeT = 0; this.stuckT = 0; this.pushT = 0;
  }
  /** back to the last safe spot (after a fall into the sea, or if wedged somewhere) */
  recover() { const [x, y, z] = this.lastSafe; this.x = x; this.y = y; this.z = z; this.vy = 0; this.grounded = true; this.stuckT = 0; this.pushT = 0; }

  /** mx/mz: desired horizontal direction (world space, length ≤ 1). Returns events for sound and dust. */
  step(dt: number, mx: number, mz: number, jumpPressed: boolean, speed = 4.4): { jumped: boolean; landed: number; recovered: '' | 'fell' | 'stuck' } {
    const ev = { jumped: false, landed: 0, recovered: '' as '' | 'fell' | 'stuck' };
    const x0 = this.x, z0 = this.z;
    // horizontal: try the full move, then each axis (sliding along walls)
    const len = Math.hypot(mx, mz);
    this.moving = len > 0.01;
    if (this.moving) {
      const sp = speed * (this.grounded ? 1 : 0.92) * dt;
      const nx = this.x + (mx / Math.max(1, len)) * sp, nz = this.z + (mz / Math.max(1, len)) * sp;
      if (this.canStand(nx, nz)) { this.x = nx; this.z = nz; }
      else if (this.canStand(nx, this.z)) this.x = nx;
      else if (this.canStand(this.x, nz)) this.z = nz;
      else this.moving = false;
      const want = Math.atan2(mx, mz); let dh = want - this.heading; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
      this.heading += dh * Math.min(1, dt * 12);
      if (this.grounded) this.walk += dt * 8.5;
    }
    // jumping: buffered presses and a little coyote time make it forgiving
    this.buffer = jumpPressed ? 0.14 : Math.max(0, this.buffer - dt);
    this.coyote = this.grounded ? 0.1 : Math.max(0, this.coyote - dt);
    if (this.buffer > 0 && this.coyote > 0) { this.vy = JUMP_V; this.grounded = false; this.coyote = 0; this.buffer = 0; ev.jumped = true; }
    // vertical: you stand on the highest surface anywhere under your footprint (a capsule, not a point), so landing
    // beside a rim or a ledge puts you on its edge instead of wedged into it
    const ground = this.footGround(this.x, this.z, this.y + STEP_UP);
    if (!this.grounded || ground === null || ground < this.y - 0.02) {
      const g = Math.abs(this.vy) < 2.2 ? GRAV * HANG : GRAV;
      const yPrev = this.y;
      this.vy = Math.max(-30, this.vy - g * dt); this.y += this.vy * dt; this.airT += dt;
      // bump heads on overhangs
      if (this.vy > 0 && this.world.ceilingAt(this.x, this.z, this.y, this.y + BODY_H)) { this.vy = 0; }
      const gr = this.footGround(this.x, this.z, Math.max(this.y, yPrev) + 0.05); // any floor passed this frame: no tunnelling
      if (gr !== null && this.vy <= 0 && this.y <= gr) { ev.landed = this.airT > 0.18 ? Math.min(1, -this.vy / 14 + 0.3) : 0; this.y = gr; this.vy = 0; this.grounded = true; this.airT = 0; }
      else this.grounded = false;
    } else { this.y = ground; this.grounded = true; this.airT = 0; }
    // a landing that leaves the body overlapping something (a post beside a crate): nudge to the nearest free spot
    if (this.grounded && !this.canStand(this.x, this.z)) this.depenetrate();
    // never below the floor: if the base ground is above us (a seam in the geometry), step back up onto it
    const base = this.world.base(this.x, this.z);
    if (base !== null && this.y < base - 0.25 && !this.world.blocked(this.x, this.z, base)) { this.y = base; this.vy = 0; this.grounded = true; }
    // the safety net
    if (this.y < this.world.killY) { this.recover(); ev.recovered = 'fell'; return ev; }
    if (this.world.blocked(this.x, this.z, this.y)) { this.stuckT += dt; if (this.stuckT > 0.3) { this.recover(); ev.recovered = 'stuck'; return ev; } } else this.stuckT = 0;
    // pushing against something with nowhere at all to go, for a long time: wedged
    if (len > 0.01 && Math.hypot(this.x - x0, this.z - z0) < 1e-4 && this.grounded && !this.canMoveAnywhere()) { this.pushT += dt; if (this.pushT > 1.5) { this.recover(); ev.recovered = 'stuck'; return ev; } } else this.pushT = 0;
    if (this.grounded && this.world.base(this.x, this.z) !== null || (this.grounded && this.world.groundAt(this.x, this.z, this.y + 0.05) !== null)) {
      if (this.canMoveAnywhere()) { this.safeT += dt; if (this.safeT > 0.4) { this.lastSafe = [this.x, this.y, this.z]; this.safeT = 0; } }
    }
    return ev;
  }

  /** move the smallest distance that frees the body (up to 0.9 m); false if there is none */
  depenetrate(): boolean {
    for (let r = 0.08; r <= 0.9; r += 0.08) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, nx = this.x + Math.cos(a) * r, nz = this.z + Math.sin(a) * r;
      const g = this.footGround(nx, nz, this.y + STEP_UP);
      if (g !== null && Math.abs(g - this.y) <= STEP_UP && this.canStand(nx, nz)) { this.x = nx; this.z = nz; this.y = g; return true; }
    }
    return false;
  }
  /** the highest floor at or below maxY under the body's footprint (its centre and eight points around its rim) */
  footGround(x: number, z: number, maxY: number, r = RADIUS * 0.92): number | null {
    let best = this.world.groundAt(x, z, maxY);
    const d = r * 0.7071;
    for (const [ox, oz] of [[r, 0], [-r, 0], [0, r], [0, -r], [d, d], [-d, d], [d, -d], [-d, -d]]) { const g = this.world.groundAt(x + ox, z + oz, maxY); if (g !== null && (best === null || g > best)) best = g; }
    return best;
  }
  /** can the body take a small step in at least one of eight directions? */
  canMoveAnywhere() {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; if (this.canStand(this.x + Math.cos(a) * 0.15, this.z + Math.sin(a) * 0.15)) return true; }
    return false;
  }

  /** Is there room for the body at x,z (a floor within reach, and no wall in the way)? */
  canStand(x: number, z: number) {
    const W = this.world;
    const d = RADIUS * 0.7071;
    // on the ground you can walk up a step; in the air nothing above your feet lets you through (no drifting into a ledge)
    const up = this.grounded ? STEP_UP : 0.02;
    for (const [ox, oz] of [[0, 0], [RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS], [d, d], [-d, d], [d, -d], [-d, -d]]) if (W.blocked(x + ox, z + oz, this.y, up)) return false;
    if (this.grounded && this.footGround(x, z, this.y + STEP_UP) === null) return false; // don't walk off into the sea (the same footprint rule as landing)
    // and don't step out until only the rim of the footprint is over the ground: that reads as standing on air
    if (this.grounded && this.footGround(x, z, this.y + STEP_UP, 0.18) === null && this.footGround(this.x, this.z, this.y + STEP_UP, 0.18) !== null) return false;
    return true;
  }
}

export class World {
  blocks: Block[] = [];
  respawn: [number, number] = [0, 0];
  /** below this height you have fallen out of the world (into the sea): the safety net returns you */
  killY = -6;
  private grid = new Map<number, Block[]>();
  private static C = 4;
  /** base ground (the island, slopes); returns null where there is none */
  constructor(public base: (x: number, z: number) => number | null) {}
  add(b: Block) {
    this.blocks.push(b);
    const C = World.C;
    for (let cx = Math.floor(b.x0 / C); cx <= Math.floor(b.x1 / C); cx++) for (let cz = Math.floor(b.z0 / C); cz <= Math.floor(b.z1 / C); cz++) {
      const k = cx * 100003 + cz; let l = this.grid.get(k); if (!l) { l = []; this.grid.set(k, l); } l.push(b);
    }
    return b;
  }
  /** the blocks that might contain the point x,z (a 4 m spatial index: collision stays cheap however dense the city gets) */
  near(x: number, z: number): Block[] { return this.grid.get(Math.floor(x / World.C) * 100003 + Math.floor(z / World.C)) ?? EMPTY; }
  /** box helper from a centre and size */
  box(cx: number, cz: number, w: number, d: number, y0: number, y1: number, tag?: string) { return this.add({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y0, y1, tag }); }
  /** the highest floor at x,z that is at or below `maxY` */
  groundAt(x: number, z: number, maxY: number): number | null {
    let best: number | null = null;
    const b0 = this.base(x, z);
    if (b0 !== null && b0 <= maxY) best = b0;
    for (const b of this.near(x, z)) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= maxY && (best === null || b.y1 > best)) best = b.y1;
    return best;
  }
  /** where someone put down at x,z would stand: the highest floor under any 'barrier' column (the closed space over roofs and halls) */
  floorAt(x: number, z: number) { let top = 99; for (const b of this.near(x, z)) if (b.tag === 'barrier' && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) top = Math.min(top, b.y0); return this.groundAt(x, z, top); }
  /** a block in the way of a body standing at height y */
  /** skipTag: ignore blocks with this tag (the camera ignores the invisible 'barrier' columns above roofs) */
  blocked(x: number, z: number, y: number, stepUp = STEP_UP, skipTag?: string) {
    for (const b of this.near(x, z)) if ((!skipTag || b.tag !== skipTag) && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 > y + stepUp && b.y0 < y + BODY_H) return true;
    return false;
  }
  ceilingAt(x: number, z: number, y0: number, y1: number) {
    for (const b of this.near(x, z)) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y0 > y0 + 0.5 && b.y0 < y1) return true;
    return false;
  }
}

/**
 * The orbit camera: yaw (around the player), pitch (tilt) and zoom, with keyboard, drag and wheel input.
 * pitch > 0: the camera is above, looking down at the Diver. pitch < 0: the camera drops low behind the Diver and
 * the view tilts up toward the sky (up to ~80°), so you can look at the top of the Lighthouse and its beam.
 */
export const PITCH_MIN = -1.35, PITCH_MAX = 1.25, DIST_MIN = 3, DIST_MAX = 18;
export class OrbitCam {
  yaw = 0; pitch = 0.42; dist = 7.6;
  private drag: { x: number; y: number; moved: boolean } | null = null;
  /** ←/→ spin, ↑ looks up, ↓ looks down, +/− zoom; returns true while the player is actively steering the camera */
  keys(dt: number, keys: Record<string, boolean>) {
    let k = false;
    if (keys['ArrowLeft']) { this.yaw -= 1.9 * dt; k = true; }
    if (keys['ArrowRight']) { this.yaw += 1.9 * dt; k = true; }
    if (keys['ArrowUp']) { this.pitch = Math.max(PITCH_MIN, this.pitch - 1.2 * dt); k = true; }
    if (keys['ArrowDown']) { this.pitch = Math.min(PITCH_MAX, this.pitch + 1.2 * dt); k = true; }
    if (keys['Equal'] || keys['NumpadAdd']) { this.zoom(-8 * dt); k = true; }
    if (keys['Minus'] || keys['NumpadSubtract']) { this.zoom(8 * dt); k = true; }
    return k;
  }
  /** positive = further away */
  zoom(d: number) { this.dist = Math.max(DIST_MIN, Math.min(DIST_MAX, this.dist + d)); }
  /** pointer drag (optional): call on down / move / up with CSS pixels. Dragging up looks up. */
  down(x: number, y: number) { this.drag = { x, y, moved: false }; }
  move(x: number, y: number) {
    const d = this.drag; if (!d) return;
    const dx = x - d.x, dy = y - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 7) return;
    d.moved = true; this.yaw -= dx * 0.0065; this.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, this.pitch + dy * 0.004)); d.x = x; d.y = y;
  }
  up(): boolean { const was = !!this.drag?.moved; this.drag = null; return was; }
  get dragging() { return !!this.drag?.moved; }
  /** world-space movement direction for WASD (forward = away from the camera) */
  moveDir(f: number, r: number): [number, number] {
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    return [fx * f + rx * r, fz * f + rz * r];
  }
  /** camera position for a target (the Diver's feet) */
  position(tx: number, ty: number, tz: number): [number, number, number] {
    const p = Math.max(0.06, this.pitch), d = this.pitch < 0.06 ? this.dist * (0.78 - 0.18 * Math.min(1, (0.06 - this.pitch) / 1.2)) : this.dist;
    const h = Math.cos(p) * d;
    return [tx + Math.sin(this.yaw) * h, ty + 1.4 + Math.sin(p) * d - (this.pitch < 0.06 ? Math.min(1, (0.06 - this.pitch)) * 0.9 : 0), tz + Math.cos(this.yaw) * h];
  }
  /** where the camera looks: the Diver's head, or, when looking up, a point up the sky beyond them */
  lookAt(tx: number, ty: number, tz: number): [number, number, number] {
    const head: [number, number, number] = [tx, ty + 1.5, tz];
    if (this.pitch >= 0.06) return head;
    const [cx, cy, cz] = this.position(tx, ty, tz), dx = head[0] - cx, dz = head[2] - cz, h = Math.hypot(dx, dz) || 1;
    const E = Math.atan2(head[1] - cy, h) + (0.06 - this.pitch) * 1.05, L = 20;
    return [cx + (dx / h) * Math.cos(E) * L, cy + Math.sin(E) * L, cz + (dz / h) * Math.cos(E) * L];
  }
}

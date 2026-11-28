// The shared third-person controller for every 3D area (docs/design.md §12):
// - WASD moves relative to the camera; arrow keys spin (←/→) and tilt (↑/↓) the camera;
//   click-and-drag also rotates it (optional, never required).
// - Space jumps, with coyote time, a jump buffer, a floaty apex ("hang time"), and landing events.
// - Collision against axis-aligned "blocks": anything you can stand on, walk under, or bump into.
//   That's enough for stairs, ledges, balconies, rooftops and alleys.

export interface Block { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number; tag?: string }

export const STEP_UP = 0.46; // you walk up anything lower than this (stairs); higher needs a jump
export const BODY_H = 1.75;
const RADIUS = 0.32;
const GRAV = 24, JUMP_V = 7.6, HANG = 0.45; // hang: gravity is reduced near the top of a jump

export class Body {
  x = 0; y = 0; z = 0; vy = 0;
  grounded = true; coyote = 0; buffer = 0; airT = 0;
  heading = Math.PI; walk = 0; moving = false;
  constructor(public world: World) {}

  place(x: number, z: number, y?: number) { this.x = x; this.z = z; this.y = y ?? this.world.groundAt(x, z, 99) ?? 0; this.vy = 0; this.grounded = true; }

  /** mx/mz: desired horizontal direction (world space, length ≤ 1). Returns events for sound and dust. */
  step(dt: number, mx: number, mz: number, jumpPressed: boolean, speed = 4.4): { jumped: boolean; landed: number } {
    const ev = { jumped: false, landed: 0 };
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
    // vertical
    const ground = this.world.groundAt(this.x, this.z, this.y + STEP_UP);
    if (!this.grounded || ground === null || ground < this.y - 0.02) {
      const g = Math.abs(this.vy) < 2.2 ? GRAV * HANG : GRAV;
      const yPrev = this.y;
      this.vy = Math.max(-30, this.vy - g * dt); this.y += this.vy * dt; this.airT += dt;
      // bump heads on overhangs
      if (this.vy > 0 && this.world.ceilingAt(this.x, this.z, this.y, this.y + BODY_H)) { this.vy = 0; }
      const gr = this.world.groundAt(this.x, this.z, Math.max(this.y, yPrev) + 0.05); // any floor passed this frame: no tunnelling
      if (gr !== null && this.vy <= 0 && this.y <= gr) { ev.landed = this.airT > 0.18 ? Math.min(1, -this.vy / 14 + 0.3) : 0; this.y = gr; this.vy = 0; this.grounded = true; this.airT = 0; }
      else this.grounded = false;
      if (this.y < -6) { const r = this.world.respawn; this.place(r[0], r[1]); }
    } else { this.y = ground; this.grounded = true; this.airT = 0; }
    return ev;
  }

  /** Is there room for the body at x,z (a floor within reach, and no wall in the way)? */
  canStand(x: number, z: number) {
    const W = this.world;
    for (const [ox, oz] of [[0, 0], [RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS]]) if (W.blocked(x + ox, z + oz, this.y)) return false;
    if (W.groundAt(x, z, this.y + STEP_UP) === null && this.grounded) return false; // don't walk off into the sea
    return true;
  }
}

export class World {
  blocks: Block[] = [];
  respawn: [number, number] = [0, 0];
  /** base ground (the island, slopes); returns null where there is none */
  constructor(public base: (x: number, z: number) => number | null) {}
  add(b: Block) { this.blocks.push(b); return b; }
  /** box helper from a centre and size */
  box(cx: number, cz: number, w: number, d: number, y0: number, y1: number, tag?: string) { return this.add({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y0, y1, tag }); }
  /** the highest floor at x,z that is at or below `maxY` */
  groundAt(x: number, z: number, maxY: number): number | null {
    let best: number | null = null;
    const b0 = this.base(x, z);
    if (b0 !== null && b0 <= maxY) best = b0;
    for (const b of this.blocks) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= maxY && (best === null || b.y1 > best)) best = b.y1;
    return best;
  }
  /** a block in the way of a body standing at height y */
  blocked(x: number, z: number, y: number) {
    for (const b of this.blocks) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 > y + STEP_UP && b.y0 < y + BODY_H) return true;
    return false;
  }
  ceilingAt(x: number, z: number, y0: number, y1: number) {
    for (const b of this.blocks) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y0 > y0 + 0.5 && b.y0 < y1) return true;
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

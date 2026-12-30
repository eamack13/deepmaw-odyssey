// Everything that flies, and what armour does to it. This is the only file that moves a projectile or knows gravity and
// drag: shells, bullets, flak, bombs, the sight's marks, the gun mark, the bomb marker, the lead circle and every enemy
// gunner call it, so what is drawn and what happens cannot disagree (docs/iron-tide-combat.md, section 2).
import * as THREE from 'three';

export const G = 9.82, H = 1 / 120;
/** one row per kind of thing that flies; `speed` where every gun of that kind shares it */
export type ProjKind = 'ap' | 'he' | 'flak' | 'bullet' | 'bomb';
export const PROJ: Record<ProjKind, { drag: number }> & { bullet: { drag: number; speed: number } } = { ap: { drag: 0.01 }, he: { drag: 0.01 }, flak: { drag: 0.01 }, bullet: { drag: 0.25, speed: 820 }, bomb: { drag: 0.01 } };

/** The only place a projectile moves. */
export function stepBallistic(p: THREE.Vector3, v: THREE.Vector3, drag: number, h = H) { v.y -= G * h; v.multiplyScalar(1 - drag * h); p.addScaledVector(v, h); }
/** Height and time of flight when a shell has gone R metres. */
export function heightAtRange(R: number, elev: number, speed: number, drag: number) {
  let x = 0, y = 0, vx = speed * Math.cos(elev), vy = speed * Math.sin(elev), t = 0;
  while (t < 40) {
    vy -= G * H; vx *= 1 - drag * H; vy *= 1 - drag * H; const nx = x + vx * H, ny = y + vy * H;
    if (nx >= R) { const k = (R - x) / (nx - x); return { y: y + (ny - y) * k, t: t + H * k }; }
    x = nx; y = ny; t += H;
  }
  return null;
}
/** Barrel elevation that hits a point R away and dy above: closed form, then corrected against the real flight. */
export function solveElevation(R: number, dy: number, speed: number, drag: number): number | null {
  const d = speed ** 4 - G * (G * R * R + 2 * dy * speed * speed); if (d < 0 || R <= 0) return null;
  let e = Math.atan((speed * speed - Math.sqrt(d)) / (G * R));
  for (let i = 0; i < 4; i++) { const r = heightAtRange(R, e, speed, drag); if (!r) return null; e += Math.atan2(dy - r.y, R) * Math.cos(e) ** 2; if (Math.abs(dy - r.y) < 1e-3) break; }
  return e;
}
/** A howitzer fires at one steep angle and picks its charge: the speed that lands a shell R away and dy above, and how long it flies. */
export function solveCharge(R: number, dy: number, angle: number, drag: number): { v: number; t: number } {
  const c = Math.cos(angle); let v = Math.min(400, Math.sqrt((G * R * R) / (2 * c * c * Math.max(1, R * Math.tan(angle) - dy)))), t = R / (v * c);
  for (let i = 0; i < 6; i++) { const r = heightAtRange(R, angle, v, drag); if (!r) { v *= 1.08; continue; } t = r.t; if (Math.abs(dy - r.y) < 0.01) break; v = Math.min(400, v + ((dy - r.y) * c * c * v ** 3) / (G * R * R)); }
  return { v, t };
}
/** Turret yaw and gun pitch for a WORLD direction, whatever slope the hull is on. */
export function gunAngles(dir: THREE.Vector3, hull: THREE.Quaternion) { const l = dir.clone().applyQuaternion(hull.clone().invert()); return { yaw: Math.atan2(l.x, l.z), pitch: Math.atan2(l.y, Math.hypot(l.x, l.z)) }; }
/** The world direction to point a gun so its shell lands on `at`; null when that is out of reach. */
export function layOn(muzzle: THREE.Vector3, at: THREE.Vector3, speed: number, drag: number): THREE.Vector3 | null {
  const dx = at.x - muzzle.x, dz = at.z - muzzle.z, R = Math.hypot(dx, dz), e = solveElevation(R, at.y - muzzle.y, speed, drag); return e === null ? null : toward(dx, dz, e);
}
/** a direction from a bearing (dx, dz) and an elevation */
export const toward = (dx: number, dz: number, e: number) => { const R = Math.hypot(dx, dz) || 1, c = Math.cos(e); return new THREE.Vector3((dx / R) * c, Math.sin(e), (dz / R) * c); };
/** Direction to point a gun so it meets a moving target. Pass both velocities in world space, not relative. */
export function intercept(muzzle: THREE.Vector3, shooterVel: THREE.Vector3, target: THREE.Vector3, targetVel: THREE.Vector3, speed: number, drag: number) {
  let t = muzzle.distanceTo(target) / speed; const aim = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = 0; i < 6; i++) {
    const f = drag > 1e-6 ? (1 - Math.exp(-drag * t)) / drag : t, fall = drag > 1e-6 ? (G * (t - f)) / drag : 0.5 * G * t * t;
    aim.copy(target).addScaledVector(targetVel, t).sub(muzzle).addScaledVector(shooterVel, -f); aim.y += fall;
    const L = aim.length(); dir.copy(aim).divideScalar(L); const k = (drag * L) / speed; if (k >= 1) return null;
    t = drag > 1e-6 ? -Math.log(1 - k) / drag : L / speed;
  }
  return { dir, t };
}
/** Where a shell leaving `from` along `dir` is once it is `dist` metres from `eye`, or where it meets the ground before that. */
export function alongPath(from: THREE.Vector3, dir: THREE.Vector3, speed: number, drag: number, dist: number, eye = from, ground?: (x: number, z: number) => number): THREE.Vector3 {
  const p = from.clone(), v = dir.clone().multiplyScalar(speed), q = p.clone();
  for (let i = 0; i < 3600; i++) {
    q.copy(p); stepBallistic(p, v, drag); const a = q.distanceTo(eye), b = p.distanceTo(eye); if (b >= dist) return q.lerp(p, Math.max(0, Math.min(1, (dist - a) / Math.max(1e-6, b - a))));
    if (ground && p.y < ground(p.x, p.z)) return p;
  }
  return p;
}
/** Where something let go at `pos` with `vel` comes down: the bomb marker. */
export function fallTo(pos: THREE.Vector3, vel: THREE.Vector3, drag: number, ground: (x: number, z: number) => number, solid?: (a: THREE.Vector3, b: THREE.Vector3) => THREE.Vector3 | null, out?: { t: number }): THREE.Vector3 | null {
  const w = pos.clone();
  const p = pos.clone(), v = vel.clone(), q = p.clone();
  for (let i = 0; i < 7200; i++) { q.copy(p); stepBallistic(p, v, drag); if (out) out.t = (i + 1) * H; const g = ground(p.x, p.z); if (solid && (i % 8 === 7 || p.y <= g)) { const s = solid(w, p); if (s) return s; w.copy(p); } if (p.y <= g) { const over = q.y - ground(q.x, q.z); return q.lerp(p, Math.max(0, Math.min(1, over / Math.max(1e-6, over + g - p.y)))); } }
  return null;
}

/** steeper than this (from square on) and an armour-piercing shell skates off, unless it is far wider than the plate is thick */
export const SKATE = (70 * Math.PI) / 180;
/** a shell as armour sees it: how much steel it goes through at the muzzle (mm), how wide it is (mm) */
export interface Round { pen: number; cal: number; kind: ProjKind }
export interface Result { what: 'penetrated' | 'stopped' | 'bounced' | 'broke'; /** why, in four words or fewer */ why: string; /** the plate's worth at this lean, and the shell's at this distance */ eff: number; pen: number; left: number; /** so close a thing that a metre either way could change it */ near: boolean }
/** what a shell can still go through after `dist` metres: solid shot tires, a burst does not */
export const penAt = (r: Round, dist: number) => r.pen * (r.kind === 'he' || r.kind === 'bomb' ? 1 : Math.max(0.7, 1 - dist * 0.00012));
/** What one shell does to one plate. The only place it is decided. `ang` is radians away from square on. */
export function shotResult(shell: Round, mm: number, ang: number, dist: number): Result {
  const pen = penAt(shell, dist), burst = shell.kind === 'he' || shell.kind === 'bomb', wide = shell.cal > mm * 3;
  const turned = burst ? ang : Math.max(0, ang - (5 * Math.PI) / 180), eff = mm / Math.max(0.05, Math.cos(turned)), near = pen > eff * 0.92 && pen < eff * 1.1;
  if (!burst && !wide && ang > SKATE) return { what: 'bounced', why: 'Too steep', eff, pen, left: 0, near: false };
  return pen >= eff ? { what: 'penetrated', why: 'Went through', eff, pen, left: pen - eff, near } : { what: 'stopped', why: 'Plate too thick', eff, pen, left: 0, near };
}

// ---------------------------------------------------------------- how true the gun lies
/** a gun at rest: how wide its shells can go (radians), and how fast it steadies (seconds). `min` for the Maus is 0.8 m at 800 m */
export interface Steady { min: number; tau: number }
export const steadyOf = (mass: number): Steady => (mass > 45000 ? { min: 0.001, tau: 0.7 } : mass > 26000 ? { min: 0.0013, tau: 0.55 } : { min: 0.0016, tau: 0.4 });
/** the widest the circle ever gets, in times its smallest */
export const LOOSE = 5;
/** what the tank is doing, each 0 to 1: hull speed, hull turning, turret turning */
export const looseness = (S: Steady, speed: number, turning: number, slewing: number) => S.min * Math.min(LOOSE, 1 + 2.4 * Math.min(1, speed) + 1.4 * Math.min(1, turning) + 1.6 * Math.min(1, slewing));
/** the circle opens at once and closes smoothly: spread = min + (spread - min) * exp(-dt / tau) */
export const steady = (spread: number, want: number, S: Steady, dt: number) => (want > spread ? spread + (want - spread) * (1 - Math.exp(-dt / 0.08)) : want + (spread - want) * Math.exp(-dt / S.tau));
/** where in the circle this shell goes: `a` and `b` are even random numbers from 0 to 1; never outside, and more often near the middle */
export const stray = (dir: THREE.Vector3, spread: number, a: number, b: number) => { const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right), r = Math.tan(spread) * a ** 0.7, t = b * Math.PI * 2; return dir.clone().addScaledVector(right, Math.cos(t) * r).addScaledVector(up, Math.sin(t) * r).normalize(); };

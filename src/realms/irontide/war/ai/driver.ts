// The driver: follows a way across the map like a person would. Looks a tank's length or two ahead, slows for corners,
// turns on the spot only when nearly stopped, keeps off its friends, backs up rather than turn its tail to the enemy, and
// when it is stuck backs away from what it touched, remembers the place and goes another way. No drawing; no physics.
import type { Nav } from './nav';

export interface Drive { path: [number, number][]; to: [number, number] | null; plan: number; stuck: number; turning: number; tries: number; free: number; out: number; thr: number; str: number; wait: number; back: boolean; /** what it is doing, for the F4 view */ why: string }
export const newDrive = (): Drive => ({ path: [], to: null, plan: 0, stuck: 0, turning: 0, tries: 0, free: 0, out: 0, thr: 0, str: 0, wait: 0, back: false, why: '' });
export interface Me { id: number; x: number; y: number; z: number; fx: number; fz: number; speed: number; mass: number; lane: number; team: 0 | 1; /** metres more to keep behind the one in front (trucks on the road) */ gap?: number }
export interface Other { id: number; x: number; z: number; vx: number; vz: number; mass: number; team: 0 | 1; mate: boolean; dead: boolean }
const turnTo = (fx: number, fz: number, x: number, z: number) => { let d = Math.atan2(x, z) - Math.atan2(fx, fz); d -= Math.round(d / 6.28318) * 6.28318; return d; }, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/**
 * One step at the levers. `keep` is an enemy to keep the bows toward when backing a short way; `touch` says which way
 * leads away from whatever the hull is against. Returns `lost` when it has got stuck twice and needs somewhere else to go.
 */
export function drive(D: Drive, me: Me, goal: { x: number; z: number } | null, nav: Nav, others: Other[], now: number, dt: number, keep: { x: number; z: number } | null, touch: () => [number, number] | null, arrive = 9): { throttle: number; steer: number; lost: boolean } {
  const still = (why: string) => { D.why = why; D.stuck = 0; return { throttle: 0, steer: 0, lost: false }; };
  if (D.out > 0) { D.out -= dt; D.why = 'unstick'; return { throttle: D.thr, steer: D.str, lost: false }; }
  if (!goal) { D.path.length = 0; D.to = null; return still('stand'); }
  const gx = goal.x - me.x, gz = goal.z - me.z, far = Math.hypot(gx, gz); if (far < arrive) { D.path.length = 0; D.to = null; return still('there'); }
  // the plan: straight over good ground, otherwise by the map
  const out = nav.under(me.x, me.y, me.z); if (out) { D.path = [[out.x, out.z]]; D.to = [goal.x, goal.z]; D.plan = now + 1; }
  const moved = D.to ? Math.hypot(D.to[0] - goal.x, D.to[1] - goal.z) : Infinity;
  if (!D.path.length || moved > Math.max(18, far * 0.12) || now > D.plan) {
    if (far < 70 && nav.straight(me.x, me.z, goal.x, goal.z)) { D.path = [[goal.x, goal.z]]; D.to = [goal.x, goal.z]; D.plan = now + 2; }
    else if (nav.ticket(now)) { D.path = nav.path(me.x, me.z, goal.x, goal.z, me.lane, me.team); D.to = [goal.x, goal.z]; D.plan = now + 4 + (me.id % 5) * 0.4; }
    else if (!D.path.length) D.path = [[goal.x, goal.z]];
  }
  // a point on the way 12 to 20 metres on
  const see = clamp(9 + Math.abs(me.speed), 12, 20); let px = me.x, pz = me.z, left = see, bend = 0;
  while (D.path.length > 1) { const [a, b] = D.path, d = Math.hypot(a[0] - me.x, a[1] - me.z), past = (b[0] - a[0]) * (me.x - a[0]) + (b[1] - a[1]) * (me.z - a[1]) > 0; if (d < 8 || (past && d < 24)) D.path.shift(); else break; }
  for (let i = 0; i < D.path.length && left > 0; i++) { const [qx, qz] = D.path[i], d = Math.hypot(qx - px, qz - pz) || 0.01, k = Math.min(1, left / d); if (i && nav.shut(px + (qx - px) * k, pz + (qz - pz) * k)) break; px += (qx - px) * k; pz += (qz - pz) * k; left -= d; }
  if (D.path.length > 1) { const [a, b] = D.path, d = Math.hypot(a[0] - me.x, a[1] - me.z); if (d < 22) bend = Math.abs(turnTo(a[0] - me.x, a[1] - me.z, b[0] - a[0], b[1] - a[1])) * (1 - d / 30); }
  // in the open every crew keeps its own line, a few lengths to one side of the way, so a group comes on abreast and not in a queue
  if (far > 60 && !nav.onBridge(me.x, me.z) && !nav.onBridge(px, pz)) { const o = ((me.id % 5) - 2) * 9, l = Math.hypot(px - me.x, pz - me.z) || 1, ox = px + ((pz - me.z) / l) * o * 0.45, oz = pz - ((px - me.x) / l) * o * 0.45; if (nav.straight(me.x, me.z, ox, oz, 5)) { px = ox; pz = oz; } }
  // room for the others: slide past what is ahead, keep a little off a friend alongside, give way to the heavier
  let dx = px - me.x, dz = pz - me.z; const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; let side = 0, cap = 1, block = false;
  for (const o of others) {
    const rx = o.x - me.x, rz = o.z - me.z, d = Math.hypot(rx, rz); if (d > 26 || d < 0.1) continue; const on = rx * ux + rz * uz, off = rx * uz - rz * ux; // off > 0: it is on the side +heading turns to
    if (on > 1 && on < 24 && Math.abs(off) < 6.5) { side -= (off === 0 || Math.abs(off) < 0.6 ? (me.id > o.id ? 1 : -1) : Math.sign(off)) * (6.5 - Math.abs(off)) * (1 - on / 32); if (!o.dead && o.mate && on < 19 + (me.gap ?? 0) && Math.abs(off) < 4.6) { const slow = o.vx * ux + o.vz * uz; if (o.mass > me.mass || (o.mass === me.mass && o.id < me.id) || slow > 1) { cap = Math.min(cap, on < 11 + (me.gap ?? 0) ? 0 : 0.45); block = true; } } }
    else if (o.mate && !o.dead && d < 20) side -= Math.sign(off || 1) * (20 - d) * 0.6;
  }
  if (block && cap === 0) { D.wait += dt; if (D.wait > 2.2) { cap = 0.6; if (D.wait > 4.5) D.wait = 0; } } else if (!block) D.wait = Math.max(0, D.wait - dt);
  side = nav.onBridge(me.x, me.z) ? 0 : clamp(side, -9, 9); // (no room to swing out on a bridge)
  dx += uz * side; dz -= ux * side;
  let d = turnTo(me.fx, me.fz, dx, dz), throttle: number, steer: number; const back = !!keep && far < 32 && Math.abs(d) > 1.7 && turnTo(me.fx, me.fz, keep.x - me.x, keep.z - me.z) ** 2 < 1.7;
  if (back) { d = turnTo(-me.fx, -me.fz, dx, dz); steer = clamp(me.speed < -0.5 ? d * 2 : -d * 2, -1, 1); throttle = Math.abs(d) > 0.9 ? -0.15 : -1; }
  else { steer = clamp(-d * 2.2, -1, 1); const a = Math.abs(d); throttle = a > 1 ? (Math.abs(me.speed) > 2 ? 0 : 0.08) : clamp(1.1 - a * 0.9 - bend * 0.6, 0.25, 1); }
  throttle = clamp(throttle, -1, Math.min(cap, far < 24 ? Math.max(0.3, far / 28) : 1)); D.back = back; D.why = back ? 'back up' : cap === 0 ? 'give way' : 'drive';
  // stuck: away from what it touched, another lean each time, and somewhere else to go after the second
  let lost = false; if (Math.abs(throttle) > 0.2 && Math.abs(me.speed) < 0.5) D.stuck += dt; else D.stuck = Math.max(0, D.stuck - dt * 2);
  // turning on the spot and getting nowhere (a track against a wall) is being stuck as well
  if (cap > 0 && Math.abs(d) > 0.9 && Math.abs(me.speed) < 0.5) { D.turning += dt; if (D.turning > 4) { D.turning = 0; D.stuck = 2; } } else D.turning = 0;
  if (Math.abs(me.speed) > 2) { D.free += dt; if (D.free > 8) D.tries = 0; } else D.free = 0;
  if (D.stuck > 1.5) {
    const t = touch(), w = t ? t[0] * me.fx + t[1] * me.fz : -Math.sign(throttle); D.tries++; D.stuck = 0; let s = w >= 0.15 ? 1 : w <= -0.15 ? -1 : -Math.sign(throttle); if (D.tries > 2 && D.tries % 2) s = -s;
    D.thr = s; D.str = (D.tries % 2 ? 1 : -1) * (D.tries > 2 ? 1 : 0.65) * (d >= 0 ? -1 : 1) * s; D.out = 1.1 + (D.tries % 3) * 0.6; nav.avoid(me.x + me.fx * Math.sign(throttle) * 7, me.z + me.fz * Math.sign(throttle) * 7, now + 25); D.path.length = 0; lost = D.tries >= 2;
  }
  return { throttle, steer, lost };
}

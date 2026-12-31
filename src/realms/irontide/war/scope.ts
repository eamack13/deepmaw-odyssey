// The gunner's sight, as sums (overhaul §6, docs/iron-tide-combat.md section 4). No drawing here, so tests can fire
// shells through it.
import * as THREE from 'three';
import { layOn, stepBallistic } from './ballistics';

export const PLAIN_FOV = 58, MARKS = [200, 400, 600, 800, 1000, 1200, 1500, 2000];
/** the four steps of the sight's zoom */
export const ZOOMS = [3, 5, 7, 10];
/** the range the middle of the sight is set for until the gunner sets another */
export const BATTLE_SIGHT = 200;
/** where round the screen a blow came from: 0 is ahead (up), a quarter turn is to the right, half a turn is behind */
export function bearing(look: { x: number; z: number }, me: { x: number; z: number }, from: { x: number; z: number }) {
  const dx = from.x - me.x, dz = from.z - me.z; return Math.atan2(look.x * dz - look.z * dx, look.x * dx + look.z * dz);
}
/** the field of view that makes things look `mag` times closer than with the naked eye */
export const sightFov = (mag: number) => Math.atan(Math.tan((PLAIN_FOV * Math.PI) / 360) / mag) * 360 / Math.PI;
/** the point the gun is laid on: along the line of sight, at the range the sight is set for */
export const sightPoint = (eye: THREE.Vector3, look: THREE.Vector3, sight = BATTLE_SIGHT) => eye.clone().addScaledVector(look, sight);
/**
 * Where each range mark sits below (or above) the middle of the glass, in pixels; put it on a target that far away. It flies
 * the shell of a gun laid on the middle and looks back at it from the eye, so the sight's height over the gun is in it too.
 */
export function dropMarks(eye: THREE.Vector3, look: THREE.Vector3, muzzle: THREE.Vector3, v: number, drag: number, sight: number, fov: number, viewH: number, maxY: number, gap = 14, marks = MARKS) {
  const out: { r: number; y: number }[] = [], dir = layOn(muzzle, sightPoint(eye, look, sight), v, drag); if (!dir) return out;
  const px = viewH / 2 / Math.tan((fov * Math.PI) / 360), right = new THREE.Vector3(0, 1, 0).cross(look).normalize(), up = look.clone().cross(right).normalize();
  const p = muzzle.clone(), w = dir.multiplyScalar(v), q = p.clone(), d = p.clone(); let k = 0;
  for (let i = 0; i < 1600 && k < marks.length; i++) {
    q.copy(p); stepBallistic(p, w, drag); const a = q.distanceTo(eye), b = p.distanceTo(eye); if (b < marks[k]) continue;
    d.copy(q).lerp(p, (marks[k] - a) / Math.max(1e-6, b - a)).sub(eye); const y = (-d.dot(up) / d.dot(look)) * px, r = marks[k++]; if (y > maxY) break;
    if (Math.abs(y) < gap || y < -maxY || (out.length && y - out[out.length - 1].y < gap)) continue; out.push({ r, y });
  }
  return out;
}

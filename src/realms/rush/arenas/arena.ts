// What every game's stage has in common: it's built once, told what the rules did, and drawn between two steps of them.
import * as THREE from 'three';
import type { Ev, Round } from '../../../systems/rush/game';
import type { Fair, Shot } from '../fair';

export interface Arena<S extends Round = Round> {
  group: THREE.Group;
  /** before each step of the rules: remember where everybody is */
  pre(s: S): void;
  /** a: how far between the last step and the next, 0..1 */
  update(s: S, a: number, t: number, dt: number): void;
  ev(s: S, e: Ev): void;
  shot(s: S): Shot;
  cheer(k: number): void;
  /** over each player's head, for the name tags */
  head(i: number): THREE.Vector3;
}
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixA = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
export const shot = (x: number, y: number, z: number, lx: number, ly: number, lz: number, fov = 42): Shot => ({ pos: new THREE.Vector3(x, y, z), look: new THREE.Vector3(lx, ly, lz), fov });
/** the big lamp over the game */
export function light(F: Fair, x: number, y: number, z: number, tx: number, ty: number, tz: number, power: number, angle = 0.62) { F.key.position.set(x, y, z); F.key.target.position.set(tx, ty, tz); F.key.intensity = power; F.key.angle = angle; F.key.shadow.camera.near = 2; F.key.shadow.camera.far = 60; F.key.target.updateMatrixWorld(); }
/** soft-edged darkness on the ground, under things the lamp doesn't reach */
export function blob(r: number, a = 0.4) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.renderOrder = 1; return m; }

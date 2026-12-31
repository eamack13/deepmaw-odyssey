// Picking a finished piece of the city up and putting it down somewhere else. Whatever is built inside `moved` (stone, solids, lamplight,
// things you can touch) lands in its new place, so a builder can go on thinking in the metres it was first drawn in.
import type * as THREE from 'three';

/** quarter turns first (each takes west to south), then so far east, up and south */
export interface Shift { dx: number; dz: number; dy?: number; q?: number }
let now: { dx: number; dz: number; dy: number; c: number; s: number } | null = null;
const near = (v: number) => Math.round(v);
export function moved<T>(m: Shift, f: () => T, S?: THREE.Object3D): T {
  const was = now, a = ((m.q ?? 0) * Math.PI) / 2, n = S?.children.length ?? 0, k = { dx: m.dx, dz: m.dz, dy: m.dy ?? 0, c: near(Math.cos(a)), s: near(Math.sin(a)) };
  if (was) { const [x, z] = [was.c * k.dx + was.s * k.dz + was.dx, -was.s * k.dx + was.c * k.dz + was.dz]; now = { dx: x, dz: z, dy: was.dy + k.dy, c: was.c * k.c - was.s * k.s, s: was.s * k.c + was.c * k.s }; } else now = k;
  try { const r = f(); if (S) for (const o of S.children.slice(n)) { const [x, z] = to(o.position.x, o.position.z); o.position.set(x, o.position.y + now!.dy, z); o.rotation.y += a; o.updateMatrix(); } return r; } finally { now = was; }
}
/** where that place is now */
export const to = (x: number, z: number): [number, number] => (now ? [now.c * x + now.s * z + now.dx, -now.s * x + now.c * z + now.dz] : [x, z]);
export const up = (y: number) => (now ? y + now.dy : y);
export const lifted = () => now?.dy ?? 0;
export function carry(v: THREE.Vector3) { if (now) { const { x, z } = v; v.x = now.c * x + now.s * z + now.dx; v.z = -now.s * x + now.c * z + now.dz; v.y += now.dy; } return v; }
export function aim(v: THREE.Vector3) { if (now && now.s + 1 - now.c) { const { x, z } = v; v.x = now.c * x + now.s * z; v.z = -now.s * x + now.c * z; } return v; }
export function carryAll(m: THREE.Matrix4) { if (now) { const k = now, e = m.elements; for (let i = 0; i < 16; i += 4) { const x = e[i], z = e[i + 2]; e[i] = k.c * x + k.s * z; e[i + 2] = -k.s * x + k.c * z; } e[12] += k.dx; e[13] += k.dy; e[14] += k.dz; } return m; }
export const moving = () => now !== null;

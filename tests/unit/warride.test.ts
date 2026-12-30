import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(() => new THREE.Texture());
import { makeTank } from '../../src/realms/irontide/war/tankModel';

describe('the running gear follows the ground', () => {
  const wheels = (m: ReturnType<typeof makeTank>) => { let a: number[] = []; m.group.traverse((o) => { const i = o as THREE.InstancedMesh; if (i.isInstancedMesh && i.count < 40) a = Array.from({ length: i.count }, (_, k) => i.instanceMatrix.array[k * 16 + 13]); }); return a; };
  it('stays level on the flat, bends over a hump, and never leaves its springs', () => {
    const m = makeTank('maus'); m.roll(); const flat = wheels(m); for (let i = 0; i < 60; i++) m.ride(() => 0, 0, 1 / 60); m.roll(); wheels(m).forEach((y, i) => expect(Math.abs(y - flat[i])).toBeLessThan(0.02));
    for (let i = 0; i < 60; i++) m.ride((_, z) => (Math.abs(z) < 1 ? 0.4 : 0), 0, 1 / 60); m.roll(); const d = wheels(m).map((y, i) => y - flat[i]); expect(Math.max(...d)).toBeGreaterThan(0.08); expect(Math.max(...d)).toBeLessThan(0.125);
    for (let i = 0; i < 90; i++) m.ride(() => -5, 0, 1 / 60); m.roll(); wheels(m).forEach((y, i) => expect(Math.abs(y - flat[i])).toBeLessThan(0.02)); // on a bridge the ground far below is not its ground
  });
  it('makes every kind of tank as one drawing', () => { for (const k of ['maus', 'minnow', 'crab', 'eel', 'octopus', 'puffer', 'squid', 'gallow'] as const) { let n = 0; makeTank(k).group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh) n++; }); expect(n, k).toBe(1); } });
});

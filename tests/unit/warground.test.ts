// Iron Tide's ground and tanks (overhaul §6): grass where grass should be, tracks that press it flat, tanks built right.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { generate, groundHit, N, CELL, HALF, SIZE, heightAt } from '../../src/realms/irontide/war/terrain';
import { Marks, ROAD, grassAt, groundAt, roadMap } from '../../src/realms/irontide/war/ground';
import { makeTank, tankSize, tankTracks, type TankKind } from '../../src/realms/irontide/war/tankModel';

const T = generate(3), KINDS: TankKind[] = ['maus', 'minnow', 'crab', 'eel', 'octopus', 'puffer', 'squid', 'gallow'];
beforeAll(() => { THREE.TextureLoader.prototype.load = () => new THREE.Texture(); });

describe('the ground', () => {
  it('groundAt meets the drawn mesh at its corners and stays close to the physics height between them', () => {
    for (let i = 0; i < 400; i++) {
      const a = 20 + ((i * 37) % 210), b = 20 + ((i * 91) % 210), x = -HALF + a * CELL, z = -HALF + b * CELL;
      expect(groundAt(T, x, z)).toBeCloseTo(T.h[b * N + a], 2); expect(Math.abs(groundAt(T, x + 3, z + 4) - heightAt(T, x + 3, z + 4))).toBeLessThan(4);
    }
  });
  it('grows no grass in the river or on bare rock, and plenty elsewhere', () => {
    let grass = 0; for (let k = 0; k < N * N; k++) { const g = grassAt(T, k); if (T.splat[k * 4 + 1] > 0.8 || T.h[k] < T.waterY) expect(g).toBe(0); if (g > 0.5) grass++; }
    expect(grass / (N * N)).toBeGreaterThan(0.3);
  });
  it('the road runs smoothly: solid along its whole line, gone 10 m to the side', () => {
    const M = roadMap(T), at = (x: number, z: number) => M[Math.floor((z + HALF) / SIZE * ROAD) * ROAD + Math.floor((x + HALF) / SIZE * ROAD)];
    for (let i = 0; i < T.road.length - 1; i++) for (let k = 0; k < 10; k++) { const [a, b] = [T.road[i], T.road[i + 1]], x = a[0] + (b[0] - a[0]) * k / 10, z = a[1] + (b[1] - a[1]) * k / 10; expect(at(x, z)).toBeGreaterThan(200); }
    let n = 0; for (const v of M) if (v) n++; expect(n * (SIZE / ROAD) ** 2).toBeLessThan(T.road.length * 60 * 22);
  });
  it('a tank leaves a print every 0.6 m and flattens the grass under it only; the marks are still there when you come back', () => {
    const M = new Marks(T); M.follow(0, 0); const [tx, tw] = tankTracks('maus');
    for (let i = 0; i < 200; i++) for (const s of [-1, 1]) M.roll('m' + s, s * tx, i * 0.1, 0, 1, tw);
    expect(M.prints).toBeGreaterThan(50); expect(M.prints).toBeLessThan(70);
    expect(M.flatAt(tx, 10)).toBeGreaterThan(0.6); expect(M.flatAt(0, 10)).toBe(0); expect(M.flatAt(tx + 3, 10)).toBe(0);
    M.follow(500, 500); expect(M.flatAt(tx, 10)).toBe(0); M.follow(1, 1); expect(M.flatAt(tx, 10)).toBeGreaterThan(0.6);
  });
  it('a strip of prints tapers in, runs on without steps, and thins out where the tank was lifted away', () => {
    const M = new Marks(T); for (let i = 0; i < 40; i++) M.roll('a', 0, i * 0.7, 0, 1, 1); const n = M.prints;
    expect(M.strength(0)[0]).toBe(0); for (let i = 1; i < n; i++) expect(M.strength(i)[0]).toBeCloseTo(M.strength(i - 1)[1], 2);
    expect(M.strength(n - 1)[1]).toBeGreaterThan(0.5); M.roll('a', 80, 80, 0, 1, 1); expect(M.strength(n - 1)[1]).toBe(0); for (let i = 1; i < n; i++) expect(Math.abs(M.strength(i)[0] - M.strength(i - 1)[1])).toBeLessThan(0.02);
  });
  it('a jump (a respawn) draws no strip across the map; a floor stays bare', () => {
    const M = new Marks(T); M.follow(0, 0); for (let i = 0; i < 20; i++) M.roll('a', 0, i * 0.7, 0, 1, 1); const n = M.prints; M.roll('a', 60, 60, 0, 1, 1); expect(M.prints).toBe(n);
    M.floor(20, 20, 9, 7, 0.4); M.follow(200, 0); M.follow(0, 0); expect(M.flatAt(20, 20)).toBeGreaterThan(0.95);
  });
});

describe('the tanks', () => {
  it.each(KINDS)('%s: solid, outward-facing, on its tracks, with the muzzle ahead of the hull', (k) => {
    const m = makeTank(k), [len, wid] = tankSize(k); m.group.updateMatrixWorld(true);
    const box = new THREE.Box3(); m.hull.children.slice(0, 1).forEach((c) => box.expandByObject(c)); expect(box.max.x - box.min.x).toBeLessThan(wid + 0.6); expect(box.max.z - box.min.z).toBeLessThan(len + 1.6);
    // the whole hull and turret enclose positive volume: no part is inside out enough to show its insides
    m.group.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (!g || (o as THREE.InstancedMesh).isInstancedMesh) return; const p = g.getAttribute('position'); let v = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) v += a.fromBufferAttribute(p, i).dot(b.fromBufferAttribute(p, i + 1).cross(c.fromBufferAttribute(p, i + 2))); expect(v).toBeGreaterThan(0); expect(Number.isFinite(v)).toBe(true); });
    expect(m.muzzle.getWorldPosition(new THREE.Vector3()).z).toBeGreaterThan(len * 0.25);
  });
  it('links on the ground stay where they were laid while the hull rolls over them, and wheels turn the same way', () => {
    const m = makeTank('maus'), L = m.hull.children.find((c) => (c as THREE.InstancedMesh).isInstancedMesh) as THREE.InstancedMesh, W = m.hull.children.filter((c) => (c as THREE.InstancedMesh).isInstancedMesh)[1] as THREE.InstancedMesh, M4 = new THREE.Matrix4(), read = () => { const o: number[][] = []; for (let i = 0; i < L.count / 2; i++) { L.getMatrixAt(i, M4); o.push([M4.elements[13], M4.elements[14]]); } return o; };
    m.run[0] = m.run[1] = 5; m.roll(); const a = read(); W.getMatrixAt(3, M4); const y0 = new THREE.Vector3(0, 0, 1).transformDirection(M4).y; m.run[0] = m.run[1] = 5.1; m.roll(); const b = read(); W.getMatrixAt(3, M4); const y1 = new THREE.Vector3(0, 0, 1).transformDirection(M4).y;
    let n = 0; a.forEach(([y, z], i) => { if (y < 0.08 && Math.abs(z) < 3) { expect(b[i][1] - z).toBeCloseTo(-0.1, 1); n++; } }); expect(n).toBeGreaterThan(8);
    // rolling forward, the front of a wheel goes down
    m.run[0] = m.run[1] = 0.001; m.roll(); W.getMatrixAt(3, M4); const f0 = new THREE.Vector3(0, 0, 1).transformDirection(M4).y; m.run[0] = m.run[1] = 0.1; m.roll(); W.getMatrixAt(3, M4); expect(new THREE.Vector3(0, 0, 1).transformDirection(M4).y).toBeLessThan(f0); void y0; void y1;
  });
});

describe('the crosshair on open ground', () => {
  it('always finds the ground it is looking at, at shallow angles too', () => {
    for (let i = 0; i < 60; i++) {
      const x = -300 + (i * 97) % 600, z = -300 + (i * 53) % 600, a = i * 0.7, o = new THREE.Vector3(x, heightAt(T, x, z) + 3.4, z);
      const d = new THREE.Vector3(Math.cos(a), -0.02 - (i % 5) * 0.05, Math.sin(a)).normalize(), p = groundHit(T, o, d, 1, 2800);
      if (!p) { const e = o.clone().addScaledVector(d, 2800); expect(Math.abs(e.x) > HALF || Math.abs(e.z) > HALF).toBe(true); continue; }
      expect(Math.abs(p.y - heightAt(T, p.x, p.z))).toBeLessThan(0.05);
      for (let q = 1; q < p.distanceTo(o) - 0.5; q += 1) { const m = o.clone().addScaledVector(d, q); expect(m.y).toBeGreaterThan(heightAt(T, m.x, m.z) - 0.6); }
    }
  });
  it('looking up at the sky meets nothing', () => { expect(groundHit(T, new THREE.Vector3(0, heightAt(T, 0, 0) + 300, 0), new THREE.Vector3(0, 0.6, 0.8), 1, 2800)).toBe(null); });
});

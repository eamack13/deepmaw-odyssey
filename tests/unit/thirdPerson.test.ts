import { describe, it, expect } from 'vitest';
import { Body, World, OrbitCam } from '../../src/engine/thirdPerson';

const flat = () => new World((x, z) => (Math.abs(x) < 50 && Math.abs(z) < 50 ? 0 : null));
const run = (b: Body, secs: number, mx = 0, mz = 0, jumpFirst = false) => {
  let top = b.y, landed = 0;
  for (let i = 0; i < Math.round(secs * 60); i++) { const ev = b.step(1 / 60, mx, mz, jumpFirst && i === 0); top = Math.max(top, b.y); if (ev.landed) landed = ev.landed; }
  return { top, landed };
};

describe('third-person controller', () => {
  it('jumps about 1.25 m with hang time, and lands', () => {
    const b = new Body(flat()); b.place(0, 0);
    let air = 0; const r0 = { top: 0 };
    b.step(1 / 60, 0, 0, true);
    for (let i = 0; i < 120; i++) { b.step(1 / 60, 0, 0, false); r0.top = Math.max(r0.top, b.y); if (!b.grounded) air++; }
    expect(r0.top).toBeGreaterThan(1.1); expect(r0.top).toBeLessThan(1.5);
    expect(air / 60).toBeGreaterThan(0.6);
    expect(b.grounded).toBe(true); expect(b.y).toBe(0);
  });
  it('is put down inside a hall, not on its roof (the Bureau of Arrivals)', () => {
    const w = flat(); w.box(0, 0, 10, 10, 8, 60, 'barrier'); w.box(20, 0, 10, 10, 0, 8); w.box(20, 0, 10, 10, 8, 60, 'barrier');
    const b = new Body(w); b.place(0, 0); expect(b.y).toBe(0);
    b.place(20, 0); expect(b.y).toBe(8); // on a roof you can stand on, under its closed column
  });
  it('walks up steps lower than 0.46 m, but not up a wall', () => {
    const w = flat(); for (let i = 0; i < 5; i++) w.box(2 + i, 0, 1, 2, 0, 0.4 * (i + 1));
    const b = new Body(w); b.place(0, 0);
    expect(run(b, 2, 1, 0).top).toBeCloseTo(2, 5);
    const w2 = flat(); w2.box(2, 0, 1, 4, 0, 1.2);
    const c = new Body(w2); c.place(0, 0); run(c, 2, 1, 0);
    expect(c.x).toBeLessThan(1.5 - 0.3 + 0.01);
  });
  it('reaches a ledge by jumping', () => {
    const w = flat(); w.box(6, 0, 8, 4, 0, 1.0);
    const b = new Body(w); b.place(0, 0);
    run(b, 0.25, 1, 0); run(b, 1.2, 1, 0, true);
    expect(b.y).toBeCloseTo(1.0, 5);
  });
  it('never falls through a thin floor, however fast', () => {
    const w = new World(() => null); w.box(0, 0, 4, 4, -0.1, 0); w.box(0, 0, 4, 4, 9.9, 10);
    const b = new Body(w); b.place(0, 0, 40); b.grounded = false;
    run(b, 4);
    expect(b.y).toBeCloseTo(10, 5);
  });
  it('slides along walls instead of stopping dead', () => {
    const w = flat(); w.box(1, 0, 0.4, 10, 0, 3);
    const b = new Body(w); b.place(0, 0); run(b, 1, 1, 1);
    expect(b.z).toBeGreaterThan(2); expect(b.x).toBeLessThan(0.8);
  });
  it('moves relative to the camera', () => {
    const c = new OrbitCam();
    c.yaw = 0; let [x, z] = c.moveDir(1, 0); expect(x).toBeCloseTo(0); expect(z).toBeCloseTo(-1);
    c.yaw = Math.PI / 2; [x, z] = c.moveDir(1, 0); expect(x).toBeCloseTo(-1); expect(z).toBeCloseTo(0);
    [x, z] = c.moveDir(0, 1); expect(x).toBeCloseTo(0); expect(z).toBeCloseTo(-1);
    // the camera sits behind the direction "forward" walks
    const [cx, , cz] = c.position(0, 0, 0); expect(cx).toBeGreaterThan(0); expect(Math.abs(cz)).toBeLessThan(1e-6);
  });
  it('looks up far enough to see the top of the Lighthouse, and zooms', () => {
    const c = new OrbitCam(); c.keys(1, { ArrowUp: true }); const [, lyHalf] = c.lookAt(0, 0, 10); c.keys(3, { ArrowUp: true });
    const [cx, cy, cz] = c.position(0, 0, 10), [lx, ly, lz] = c.lookAt(0, 0, 10);
    const elev = Math.atan2(ly - cy, Math.hypot(lx - cx, lz - cz));
    expect(elev).toBeGreaterThan(1.0); // > 57° up: the Lighthouse top (36 m) from 20 m away is ~61°, reached with a little more
    expect(cy).toBeGreaterThan(0.3); // the camera stays above the floor
    expect(ly).toBeGreaterThan(lyHalf);
    const d0 = c.dist; c.keys(0.5, { Equal: true }); expect(c.dist).toBeLessThan(d0); c.zoom(100); expect(c.dist).toBe(18);
  });
  it('arrows turn the camera; a short click is not a drag', () => {
    const c = new OrbitCam(); const y0 = c.yaw, p0 = c.pitch;
    c.keys(0.5, { ArrowRight: true, ArrowUp: true }); expect(c.yaw).toBeGreaterThan(y0); expect(c.pitch).toBeLessThan(p0);
    c.down(100, 100); c.move(103, 101); expect(c.up()).toBe(false);
    c.down(100, 100); c.move(160, 100); expect(c.up()).toBe(true);
  });
});

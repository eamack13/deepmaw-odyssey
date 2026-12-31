import { describe, expect, it } from 'vitest';
import { DUCKS, KNOWN, WHO, someone } from '../../src/realms/nexus/look/cast';
import { COURSE } from '../../src/realms/nexus/look/life';
import * as THREE from 'three';
import { Figure } from '../../src/realms/nexus/look/figure';
import { NOTES2, SHRINE, KEYS2 } from '../../src/realms/nexus/vey/map';
import { Body, World } from '../../src/engine/thirdPerson';
import { free } from '../../src/realms/nexus/look/free';
import { plainer } from '../../src/realms/nexus/vey/mason';
import { bySize } from '../../src/realms/nexus/look/crumbs';
import { dustOf, kind, sin, stepOf, weight } from '../../src/realms/nexus/look/dust';
import { veyGround } from '../../src/realms/nexus/vey/map';

describe('the people of Vey', () => {
  it('are a handful of particular strangers, not a crowd', () => { expect(WHO.length).toBeGreaterThanOrEqual(14); expect(WHO.length).toBeLessThanOrEqual(18); expect(new Set(WHO.map((w) => w.id)).size).toBe(WHO.length); for (const w of WHO) { expect(w.says.length).toBeGreaterThan(1); expect(w.scared.length).toBeGreaterThan(3); expect(w.last.length).toBeGreaterThan(3); expect(w.back.length).toBeGreaterThan(3); } });
  it('walk only where there is ground', () => { for (const w of WHO) for (const [x, z] of w.round) expect(veyGround(x, z), `${w.id} at ${x},${z}`).not.toBeNull(); });
  it('are nobody you know: everyone with a name has an answer to J instead', () => { for (const id of ['wren', 'cassius', 'painter', 'brine', 'mara', 'r_bess', 'r_nib', 'r_tuppence', 'r_oat', 'r_fathom', 'stall']) expect(DUCKS[id]?.length, id).toBeGreaterThan(0); for (const id of ['r_bess', 'r_nib', 'r_tuppence', 'r_oat', 'r_fathom']) expect(KNOWN[id], id).toBeTruthy(); });
  it('are the same people every evening', () => { expect(JSON.stringify(someone(41)[0])).toBe(JSON.stringify(someone(41)[0])); });
  it('have boats whose way is all water', () => { for (const [x, z] of COURSE) { const h = veyGround(x, z, false); expect(h === null || h < -0.65, `${x},${z}`).toBe(true); } });
});
describe('a figure', () => {
  it('is in one piece: every bone starts exactly where the body expects it', () => { // bound a moment too early, they came apart
    const f = new Figure(...someone(7)), m = new THREE.Matrix4(); f.group.updateMatrixWorld(true); let sk: THREE.SkinnedMesh | null = null; f.group.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) sk ??= o as THREE.SkinnedMesh; }); const S = sk!.skeleton;
    expect(S.boneInverses.some((q) => Math.abs(q.elements[13]) > 0.3)).toBe(true); S.bones.forEach((b, i) => { m.multiplyMatrices(b.matrixWorld, S.boneInverses[i]); expect(Math.hypot(m.elements[12], m.elements[13], m.elements[14])).toBeLessThan(0.35); });
  });
});
describe('things from the store', () => {
  it('are made plainer, and stay the size and the number of parts they were', () => {
    const ball = (x: number) => new THREE.IcosahedronGeometry(1, 12).translate(x, 0, 0), a = ball(0), b = ball(1.9), p = [...a.getAttribute('position').array, ...b.getAttribute('position').array], n = p.length / 3, q = { p: Float32Array.from(p), n: Float32Array.from([...a.getAttribute('normal').array, ...b.getAttribute('normal').array]), u: new Float32Array(n * 2), l: new Uint8Array(n * 2), i: Uint16Array.from({ length: n }, (_, i) => i), size: [3.9, 2, 2] as [number, number, number] };
    const r = plainer(q), w = (g: Float32Array, k: number) => { let lo = 9, hi = -9; for (let i = k; i < g.length; i += 3) { lo = Math.min(lo, g[i]); hi = Math.max(hi, g[i]); } return hi - lo; }; expect(r.i.length).toBeLessThan(q.i.length / 2); expect(r.i.length).toBeGreaterThan(300); for (const k of [0, 1, 2]) expect(Math.abs(w(r.p, k) - w(q.p, k))).toBeLessThan(0.15);
  });
});
describe('a wicker basket', () => {
  it('keeps its strands', () => {
    const p: number[] = [], n: number[] = []; for (let k = 0; k < 24; k++) { const g = new THREE.CylinderGeometry(0.008, 0.008, 1, 6, 8).toNonIndexed().translate(Math.cos(k), 0, Math.sin(k)); p.push(...g.getAttribute('position').array); n.push(...g.getAttribute('normal').array); }
    const c = p.length / 3, r = plainer({ p: Float32Array.from(p), n: Float32Array.from(n), u: new Float32Array(c * 2), l: new Uint8Array(c * 2), i: Uint16Array.from({ length: c }, (_, i) => i), size: [2, 1, 2] }); let wide = 0; for (let i = 0; i < r.p.length; i += 3) if (Math.hypot(r.p[i] - 1, r.p[i + 2]) < 0.02) wide = Math.max(wide, Math.hypot(r.p[i] - 1, r.p[i + 2])); expect(wide).toBeGreaterThan(0.005);
  });
});
describe('a corner that fits him exactly', () => {
  it('lets go of him', () => { const W = new World(() => 0); for (const [x, z, w, d] of [[-0.55, 0, 0.3, 2], [0.55, 0, 0.3, 2], [0, 0.55, 1.4, 0.3], [0, -0.55, 1.4, 0.3]]) W.box(x, z, w, d, 0, 1.2); const b = new Body(W); b.place(0, 0, 0); if (!b.canMoveAnywhere()) expect(free(b)).toBe(true); expect(b.canMoveAnywhere()).toBe(true); });
  it('and leaves him be everywhere else', () => { const b = new Body(new World(() => 0)); b.place(3, 3, 0); expect(free(b)).toBe(false); expect(b.x).toBe(3); });
});
describe('what is hidden', () => {
  it('has ground under it', () => { for (const [id, [x, , z]] of Object.entries(NOTES2)) expect(veyGround(x, z), id).not.toBeNull(); for (const id of ['k1', 'k3', 'k4', 'k6']) expect(veyGround(KEYS2[id].at[0], KEYS2[id].at[2]), id).not.toBeNull(); });
  it('has a shrine with the note in front of it', () => { const [x, , z] = NOTES2['note:lane']; expect(Math.hypot(x - SHRINE[0], z - SHRINE[1])).toBeLessThan(1); });
});
describe('dust', () => {
  it('starts at nothing in any save', () => { expect(dustOf({})).toBe(0); expect(stepOf({})).toBe(0); expect(dustOf({ dust: 'x' })).toBe(0); });
  it('says so at 1, 5, 15, 40 and 100, once each', () => { const f: Record<string, unknown> = {}, at: number[] = []; for (let i = 1; i <= 120; i++) if (sin(f)) at.push(i); expect(at).toEqual([1, 5, 15, 40, 100]); });
  it('kindness brings the picture back, but never the last speck, and never the count', () => { const f: Record<string, unknown> = { dust: 40 }; expect(stepOf(f)).toBe(4); for (let i = 0; i < 90; i++) kind(f, 1); expect(weight(f)).toBe(1); expect(stepOf(f)).toBe(1); expect(dustOf(f)).toBe(40); expect(kind(f, 1)).toBe(false); });
});
describe('what is drawn', () => {
  it('puts big things first and loses nothing', () => { // two triangles: one the size of a button, one the size of a wall
    const p = [0, 0, 0, 0.05, 0, 0, 0, 0.05, 0, 9, 0, 0, 14, 0, 0, 9, 5, 0], r = bySize(p, [0, 1, 2, 3, 4, 5]); expect([...r.index]).toEqual([3, 4, 5, 0, 1, 2]); expect(r.upto[0]).toBe(6); expect(r.upto[r.upto.length - 1]).toBe(3); });
});

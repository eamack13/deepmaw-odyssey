import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ENDS, fate, sift } from '../../src/realms/nexus/look/deaths';

describe('J is a little different each time', () => {
  it('never the same way twice running, and every way comes up', () => { let was = ''; const seen = new Set<string>(); for (let i = 0; i < 400; i++) { const e = fate.draw(); expect(e).not.toBe(was); was = e; if (i < ENDS.length * 2) seen.add(e); } expect(seen.size).toBe(ENDS.length); });
  it('cuts a body where it is told to', () => { const g = new THREE.BoxGeometry(1, 2, 1).toNonIndexed(), a = sift(g, (_, y) => y >= 0.5), b = sift(g, (_, y) => y < 0.5); expect(a.getAttribute('position').count + b.getAttribute('position').count).toBe(g.getAttribute('position').count); expect(a.getAttribute('position').count).toBeGreaterThan(0); });
});

// The commander's list of who may fire at you: it must fill from crews that have seen you, not only from those already aiming.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Commander } from '../../src/realms/irontide/war/ai/commander';

const unit = (id: number, team: 0 | 1, z: number, over = {}) => ({ id, team, kind: 'crab', alive: true, hp: 100, maxHp: 100, st: { role: 'medium' }, z, ai: { target: null, state: 'travel', job: 'base', mem: new Map(), hold: undefined }, ...over });
describe('who may fire at you', () => {
  const me = unit(0, 0, 0, { player: true }), foes = [1, 2, 3, 4, 5].map((i) => unit(i, 1, 200 + i * 50));
  const b = (grade: number) => ({ t: 10, units: [me, ...foes], player: me, grade: () => grade, unitPos: (u: { z: number }) => new THREE.Vector3(0, 0, u.z), shout: () => {} }) as never;
  it('fills with the nearest that saw you lately, though none is aiming yet', () => {
    foes.forEach((f) => f.ai.mem.clear()); foes.slice(1).forEach((f) => f.ai.mem.set(0, { t: 9, note: 1 }));
    const c = new Commander(1); c.tick(b(1)); const may = foes.filter((f) => c.may(f as never, 300)).map((f) => f.id); expect(may).toEqual([2, 3, 4]);
  });
  it('stays empty while nobody knows where you are', () => { foes.forEach((f) => f.ai.mem.clear()); const c = new Commander(1); c.tick(b(1)); expect(foes.some((f) => c.may(f as never, 300))).toBe(false); });
  it('two at most in the first missions', () => { foes.forEach((f) => f.ai.mem.set(0, { t: 9, note: 1 })); const c = new Commander(1); c.tick(b(0)); expect(foes.filter((f) => c.may(f as never, 300)).length).toBe(2); });
});

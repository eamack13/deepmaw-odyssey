import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { causeOf, fromSide, tipFor, tossStep, type Blow, type Toss } from '../../src/realms/irontide/war/death';

const blow = (o: Partial<Blow>): Blow => ({ plate: 'upper front', inside: [], through: true, kind: 'shell', from: null, far: 300, ...o });
describe('how a tank dies', () => {
  it('the cause is what was hit', () => {
    expect(causeOf(blow({ inside: ['driver', 'ammo'] }))).toBe('ammo');
    expect(causeOf(blow({ inside: ['fuel'] }))).toBe('fire'); expect(causeOf(blow({ kind: 'fire', through: false }))).toBe('fire');
    expect(causeOf(blow({ inside: ['gunner'] }))).toBe('crew'); expect(causeOf(blow({}))).toBe('blast'); expect(causeOf(null)).toBe('blast');
    expect(causeOf(blow({ through: false, inside: ['ammo'] }))).toBe('blast');
  });
  it('says which side it came from', () => {
    const me = new THREE.Vector3(10, 0, 10), north = new THREE.Vector3(0, 0, 1);
    expect(fromSide(me, north, new THREE.Vector3(10, 0, 90))).toBe('in front'); expect(fromSide(me, north, new THREE.Vector3(12, 0, -90))).toBe('behind you');
    // facing +z, the driver's right is -x
    expect(fromSide(me, north, new THREE.Vector3(-90, 0, 10))).toBe('your right'); expect(fromSide(me, north, new THREE.Vector3(90, 0, 10))).toBe('your left');
  });
  it('gives a tip for every plate and every kind of blow', () => {
    for (const plate of ['upper front', 'lower front', 'turret front', 'turret side', 'side', 'rear', 'deck', 'belly', 'tracks', '']) for (const kind of ['shell', 'burst', 'fire', 'ram', 'mine'] as const) expect(tipFor(blow({ plate, kind }), true).length).toBeGreaterThan(20);
    expect(tipFor(blow({ plate: 'rear' }), false)).not.toBe(tipFor(blow({ plate: 'side' }), false));
  });
  it('a thrown turret goes up, comes down 5 to 12 m off or nearer, and lies still, flat', () => {
    const g = { position: new THREE.Vector3(0, 2, 0), quaternion: new THREE.Quaternion() }, s: Toss = { v: new THREE.Vector3(4.4, 11, 0), w: new THREE.Vector3(3, 1, 2), rest: 0 }, up = new THREE.Vector3(0, 1, 0); let top = 0, hits = 0;
    for (let i = 0; i < 60 * 8; i++) { if (tossStep(g, s, 1 / 60, 0, up, 0.5)) hits++; top = Math.max(top, g.position.y); }
    const at = g.position.clone(); for (let i = 0; i < 60; i++) tossStep(g, s, 1 / 60, 0, up, 0.5);
    expect(top).toBeGreaterThan(6); expect(hits).toBeGreaterThan(0); expect(Math.hypot(at.x, at.z)).toBeGreaterThan(5); expect(Math.hypot(at.x, at.z)).toBeLessThan(14); expect(g.position.distanceTo(at)).toBeLessThan(0.01);
    expect(Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion).y)).toBeGreaterThan(0.95);
  });
});

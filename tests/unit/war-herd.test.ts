import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Eye, Herd } from '../../src/realms/irontide/war/herd';

const setup = () => {
  const g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.MeshBasicMaterial(), at = [20, 200, 900], near = new THREE.InstancedMesh(g, m, 6), far = new THREE.InstancedMesh(g, m, 6), M = new THREE.Matrix4();
  at.forEach((d, i) => { near.setMatrixAt(i, M.makeTranslation(0, 0, -d)); near.setMatrixAt(i + 3, M.makeTranslation(0, 0, d)); });
  const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 2000); cam.updateMatrixWorld(); return { near, far, cam, herd: new Herd([near], far, 80, 500), eye: new Eye() };
};
describe('many copies of one thing', () => {
  it('draws the near ones in full, the far ones simply, and nothing out of reach or out of sight', () => {
    const { near, far, cam, herd, eye } = setup(); herd.update(eye, eye.look(cam));
    expect(near.count).toBe(2); // the one ahead, and the one just behind you, whose shadow may fall into view
    expect(far.count).toBe(1); expect(far.instanceMatrix.array[14]).toBe(-200);
  });
  it('chooses again when you turn round, and draws less when the machine cannot keep up', () => {
    const { near, far, cam, herd, eye } = setup(); herd.update(eye, eye.look(cam)); expect(eye.look(cam)).toBe(false);
    cam.rotation.y = Math.PI; cam.updateMatrixWorld(); expect(eye.look(cam)).toBe(true); herd.update(eye, true); expect(far.instanceMatrix.array[14]).toBe(200);
    expect(eye.look(cam, 0.3)).toBe(true); herd.update(eye, true); expect([near.count, far.count]).toEqual([2, 0]);
  });
  it('a piece that has been knocked over is drawn where it now lies', () => {
    const { near, cam, herd, eye } = setup(); herd.update(eye, eye.look(cam)); herd.set(0, new THREE.Matrix4().makeTranslation(3, 0, -20)); herd.update(eye, false); expect(near.instanceMatrix.array[12]).toBe(3);
  });
});

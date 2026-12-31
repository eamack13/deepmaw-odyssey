// Every house on the field in a handful of draws: one batch per material, with each house a piece of it that can be swapped
// for its broken shape at any moment. Houses out of view are left out one by one.
import * as THREE from 'three';

interface Batch { mesh: THREE.BatchedMesh; verts: number; ids: Map<number, { geo: number; inst: number }>; spare: number }
export class Row {
  readonly group = new THREE.Group(); private by = new Map<string, Batch>(); private next = 1;
  constructor(private houses: number) { this.group.name = 'houses'; }
  /** a new house's number */
  key() { return this.next++; }
  /** set what one house shows of one material (null: nothing any more) */
  put(key: number, mat: string, material: THREE.Material, g: THREE.BufferGeometry | null, at: THREE.Matrix4, casts: boolean) {
    let B = this.by.get(mat); if (!B) { if (!g) return; const n = g.getAttribute('position').count; const mesh = new THREE.BatchedMesh(this.houses + 4, Math.max(1500, n * this.houses), 0, material); mesh.castShadow = casts; mesh.receiveShadow = true; mesh.sortObjects = false; mesh.frustumCulled = false; mesh.name = `houses:${mat}`; B = { mesh, verts: Math.max(1500, n * this.houses), ids: new Map(), spare: 0 }; this.by.set(mat, B); this.group.add(mesh); }
    const M = B.mesh, old = B.ids.get(key); if (old) { M.deleteGeometry(old.geo); B.ids.delete(key); }
    if (!g) return; const n = g.getAttribute('position').count;
    if (M.unusedVertexCount < n) { M.optimize(); if (M.unusedVertexCount < n) { const want = Math.ceil((B.verts + n) * 1.5); M.setGeometrySize(want, 0); B.verts = want; } }
    const geo = M.addGeometry(g), inst = M.addInstance(geo); M.setMatrixAt(inst, at); B.ids.set(key, { geo, inst });
  }
  /** (tests) how many houses show this material, and how many draws the lot takes */
  count(mat: string) { return this.by.get(mat)?.ids.size ?? 0; }
  get draws() { return this.by.size; }
  dispose() { for (const b of this.by.values()) b.mesh.dispose(); }
}

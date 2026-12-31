// Many copies of a few things over a whole valley (walls, hedges, boulders), of which only a few matter at any moment: those near
// you and in view are drawn in full, those further off as a simple stand-in, and the rest not at all. Before this, every one of
// them was drawn every frame, and again for each shadow map.
import * as THREE from 'three';

export class Eye {
  readonly p = new THREE.Vector3(1e9); readonly d = new THREE.Vector3(); cos = -1; zoom = 1; /** 1, or less on a machine that cannot keep up */ ease = 1;
  /** true when it has moved or turned far enough to choose again */
  look(cam: THREE.Camera, ease = 1): boolean {
    const c = cam as THREE.PerspectiveCamera, tan = Math.max(0.03, Math.tan(((c.fov ?? 60) * Math.PI) / 360)), zoom = Math.min(3, Math.max(1, 0.6 / tan)), d = cam.getWorldDirection(new THREE.Vector3());
    if (cam.position.distanceToSquared(this.p) < 16 && d.dot(this.d) > 0.9985 && zoom === this.zoom && ease === this.ease) return false;
    this.p.copy(cam.position); this.d.copy(d); this.zoom = zoom; this.ease = ease; this.cos = Math.cos(Math.min(3.1, Math.atan(Math.hypot(1, c.aspect ?? 1.8) * tan) + 0.12)); return true;
  }
}

export class Herd {
  private m: Float32Array; private c: Float32Array | null; private n: number; dirty = true;
  /** near: the full things, already holding every copy; far: the stand-in for the same copies; split and reach in metres; around: how far things behind you still throw shadows into view */
  constructor(private near: THREE.InstancedMesh[], private far: THREE.InstancedMesh | null, private split: number, private reach: number, private around = 42, private bulk = 3) {
    const a = near[0]; this.n = a.count; this.m = new Float32Array(a.instanceMatrix.array as Float32Array).slice(0, this.n * 16); this.c = a.instanceColor ? new Float32Array(a.instanceColor.array as Float32Array) : null;
    for (const q of [...near, ...(far ? [far] : [])]) { q.frustumCulled = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (this.c) q.setColorAt(0, new THREE.Color(1, 1, 1)); }
    if (far) far.castShadow = false;
  }
  get size() { return this.n; }
  set(i: number, m: THREE.Matrix4) { m.toArray(this.m, i * 16); this.dirty = true; }
  update(eye: Eye, moved: boolean) {
    if (!moved && !this.dirty) return; this.dirty = false; const { p, d, cos } = eye, z = eye.zoom * eye.ease, split = this.split * z, reach = this.reach * z, M = this.m, C = this.c, N = this.near, F = this.far; let a = 0, b = 0;
    const put = (to: THREE.InstancedMesh, k: number, i: number) => { const T = to.instanceMatrix.array as Float32Array; for (let q = 0; q < 16; q++) T[k * 16 + q] = M[i * 16 + q]; if (C) { const T2 = to.instanceColor!.array as Float32Array; T2[k * 3] = C[i * 3]; T2[k * 3 + 1] = C[i * 3 + 1]; T2[k * 3 + 2] = C[i * 3 + 2]; } };
    for (let i = 0; i < this.n; i++) {
      const o = i * 16, x = M[o + 12] - p.x, y = M[o + 13] - p.y, w = M[o + 14] - p.z, r = Math.sqrt(x * x + y * y + w * w), big = Math.max(1, Math.hypot(M[o], M[o + 1], M[o + 2])) * this.bulk; // a big rock is worth drawing further off than a small one
      if (r > reach * Math.max(1, big / 6)) continue; if (r > this.around + big && (x * d.x + y * d.y + w * d.z) / r < cos - big / r) continue;
      if (!F || r < split * Math.max(1, big / 6)) { for (const q of N) put(q, a, i); a++; } else put(F, b++, i);
    }
    for (const q of N) { q.count = a; q.visible = a > 0; q.instanceMatrix.needsUpdate = true; if (q.instanceColor) q.instanceColor.needsUpdate = true; }
    if (F) { F.count = b; F.visible = b > 0; F.instanceMatrix.needsUpdate = true; if (F.instanceColor) F.instanceColor.needsUpdate = true; }
  }
}

// The hit camera: when a shell of yours goes through, a small window shows the tank with its sides taken off for a moment:
// the way the shell went, the fragments, and what they broke. It is how you learn where to aim (docs/iron-tide-combat.md, 5).
import * as THREE from 'three';
import type { Battle3D, TankShape } from './battle';

const LIFE = 1.5;
export class HitCam {
  private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 1.4, 0.5, 80); private shape: TankShape | null = null; private seen = -1; private t = 0; private path: THREE.Line | null = null; private frags: THREE.LineSegments | null = null; private hot: THREE.Mesh[] = []; private ends: THREE.Vector3[] = []; private from = new THREE.Vector3(); private to = new THREE.Vector3(); private in = new THREE.Vector3(); private spin = 0;
  /** what it hit and broke, for the caption */
  words = ''; on = true;
  get open() { return this.on && this.t > 0; }
  /** a new hit? take the tank apart */
  watch(b: Battle3D) {
    if (b.xray && b.xray.t === this.seen) this.t = Math.max(0, LIFE - (b.t - this.seen)); if (this.t <= 0 && this.shape) this.clear(); const x = b.xray; if (!x || x.t === this.seen) return; this.seen = x.t; if (!this.on || b.t - x.t > 1) return;
    this.clear(); this.t = LIFE - (b.t - x.t); const S = (this.shape = b.armourShape(x.u)); S.turret.rotation.y = x.pose.yaw; S.gun.rotation.x = -x.pose.pitch; const inv = x.pose.q.clone().invert(), local = (p: THREE.Vector3) => p.clone().sub(x.pose.pos).applyQuaternion(inv), dir = (d: THREE.Vector3) => d.clone().applyQuaternion(inv);
    S.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (!m) return; if (o.name) { const broke = x.s.inside.includes(o.name as never); m.color.set(broke ? 0xff5a2a : 0x5a7a88); m.opacity = broke ? 0.15 : 0.4; if (broke) this.hot.push(o as THREE.Mesh); } else if ((o as THREE.LineSegments).isLineSegments) { m.color.set(0xbfd8d8); m.opacity = 0.5; } else { m.vertexColors = false; m.color.set(0x7fa8a8); m.opacity = 0.1; m.needsUpdate = true; } });
    const d = dir(x.s.res.what === 'penetrated' ? x.s.frags.reduce((a, f) => a.add(f.dir), new THREE.Vector3()).normalize() : new THREE.Vector3(0, 0, 1)); this.in = local(x.s.enter!); this.from = this.in.clone().addScaledVector(d, -7); this.to = this.in.clone().addScaledVector(d, x.s.deep);
    this.path = new THREE.Line(new THREE.BufferGeometry().setFromPoints([this.from, this.from]), new THREE.LineBasicMaterial({ color: 0xffe9a0, toneMapped: false, depthTest: false })); this.path.renderOrder = 4; this.path.frustumCulled = false;
    this.ends = x.s.frags.map((f) => this.in.clone().addScaledVector(dir(f.dir), f.len)); this.frags = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(this.ends.flatMap(() => [this.in, this.in])), new THREE.LineBasicMaterial({ color: 0xffa050, transparent: true, opacity: 0.8, toneMapped: false, depthTest: false })); this.frags.renderOrder = 3; this.frags.frustumCulled = false;
    this.scene.add(S.root, this.path, this.frags); this.spin = Math.atan2(-d.x, -d.z) + (d.x * d.z > 0 ? 0.95 : -0.95); const c = x.s.inside, NAMES: Record<string, string> = { ammo: 'ammunition', ring: 'turret ring', breech: 'gun', fuel: 'fuel', engine: 'engine', driver: 'driver', gunner: 'gunner', loader: 'loader' }; this.words = c.length ? c.map((m) => NAMES[m]).join(', ') : x.s.plate; this.cam.userData.len = x.u.st.spec.len;
  }
  /** drawn over the finished picture, into its own corner (all in screen pixels from the top left) */
  draw(R: THREE.WebGLRenderer, x: number, y: number, w: number, h: number, sw: number, sh: number) {
    if (!this.open || !this.path || !this.frags) return; const a = LIFE - this.t, fly = Math.min(1, a / 0.16), burst = Math.min(1, Math.max(0, (a - 0.16) / 0.18)), tip = this.from.clone().lerp(this.to, fly), P = this.path.geometry.getAttribute('position') as THREE.BufferAttribute; P.setXYZ(1, tip.x, tip.y, tip.z); P.needsUpdate = true;
    const F = this.frags.geometry.getAttribute('position') as THREE.BufferAttribute; this.ends.forEach((e, i) => { const q = this.in.clone().lerp(e, burst); F.setXYZ(i * 2 + 1, q.x, q.y, q.z); }); F.needsUpdate = true; for (const m of this.hot) (m.material as THREE.MeshBasicMaterial).opacity = 0.2 + burst * (0.65 + 0.2 * Math.sin(a * 22));
    const s = this.spin + a * 0.12, r = this.cam.userData.len * 1.75; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.cam.position.set(Math.sin(s) * r, r * 0.42, Math.cos(s) * r); this.cam.lookAt(0, 1.1, 0);
    const W = R.domElement.clientWidth || R.domElement.width, H = R.domElement.clientHeight || R.domElement.height, k = W / sw, q = H / sh, auto = R.autoClear; R.setRenderTarget(null); R.autoClear = false; R.setScissorTest(true); R.setScissor(x * k, H - (y + h) * q, w * k, h * q); R.setViewport(x * k, H - (y + h) * q, w * k, h * q); const col = new THREE.Color(), al = R.getClearAlpha(); R.getClearColor(col); R.setClearColor(0x0c1012, 1); R.clear(true, true, false); R.setClearColor(col, al); R.render(this.scene, this.cam); R.setScissorTest(false); R.setViewport(0, 0, W, H); R.autoClear = auto;
  }
  private clear() { this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); }); this.scene.clear(); this.shape = null; this.path = this.frags = null; this.hot = []; this.words = ''; }
  dispose() { this.clear(); }
}

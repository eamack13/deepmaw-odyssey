// The football. It stays where you left it, it's never mentioned anywhere, and it gives you nothing.
import * as THREE from 'three';
import { inside, pushOut, type CityWorld, type Solid } from '../own/walk';
import { GROUND } from '../places';
import { GOAL } from './square';

const R = 0.17, HOME: [number, number] = [16.9, 18.5];
export class Ball {
  x = HOME[0]; y = GROUND + R; z = HOME[1]; vx = 0; vy = 0; vz = 0; goals = 0; mesh: THREE.Mesh | null = null; private spin = new THREE.Quaternion(); private scored = 0; private last: [number, number] = [NaN, NaN]; private kicked = 0;
  /** what just happened, for whoever makes the noises: how hard */ on: (what: 'kick' | 'bounce' | 'goal' | 'splash' | 'rest', hard: number) => void = () => { /* nobody's listening */ };
  constructor(private W: CityWorld) { /* it can be kicked before anybody has drawn it */ }
  draw(S: THREE.Object3D) {
    if (this.mesh) { this.mesh.position.set(this.x, this.y, this.z); this.mesh.quaternion.copy(this.spin); return this.mesh; }
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!; g.fillStyle = '#a8763e'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${60 + (i % 3) * 40},${30 + (i % 5) * 12},10,0.09)`; g.fillRect((i * 97) % 256, (i * 53) % 128, 5, 3); } g.strokeStyle = '#3a2210'; g.lineWidth = 2.2; for (let i = 0; i < 6; i++) { g.strokeRect(i * 43 + 1, 0, 41, 40); g.strokeRect(i * 43 + 21, 40, 41, 48); g.strokeRect(i * 43 + 1, 88, 41, 40); } g.strokeStyle = '#e8d8b0'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(66, 48 + i * 7); g.lineTo(76, 48 + i * 7); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 18, 12), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); this.mesh.name = 'ball'; this.mesh.userData.vey = true; S.add(this.mesh); return this.mesh;
  }
  place(x: number, z: number) { const y = this.W.groundAt(x, z, GROUND + 6); if (y === null) return this.home(); this.x = x; this.z = z; this.y = y + R; this.vx = this.vy = this.vz = 0; }
  home() { this.x = HOME[0]; this.z = HOME[1]; this.y = GROUND + 1.6; this.vx = this.vz = 0; this.vy = -0.5; }
  get still() { return Math.hypot(this.vx, this.vy, this.vz) < 0.02; }
  /** a foot, a step, or anybody else's shin */
  private touch(px: number, py: number, pz: number, dt: number) {
    const ux = Number.isNaN(this.last[0]) ? 0 : (px - this.last[0]) / Math.max(dt, 0.004), uz = Number.isNaN(this.last[1]) ? 0 : (pz - this.last[1]) / Math.max(dt, 0.004); this.last = [px, pz]; this.kicked -= dt; const sp = Math.hypot(ux, uz); if (sp > 14) return; // (that wasn't walking)
    const dx = this.x - px, dz = this.z - pz, d = Math.hypot(dx, dz) || 0.01; if (d > 0.5 || Math.abs(this.y - R - py) > 0.9 || this.kicked > 0) return;
    const nx = dx / d, nz = dz / d, into = ux * nx + uz * nz - (this.vx * nx + this.vz * nz); this.x = px + nx * 0.5; this.z = pz + nz * 0.5; if (into < 0.2) return; const hard = 0.55 * into + sp * 0.75, fx = sp > 0.5 ? ux / sp : nx, fz = sp > 0.5 ? uz / sp : nz; // mostly the way he's going, a little off his toe
    this.vx = (fx * 0.72 + nx * 0.28) * hard; this.vz = (fz * 0.72 + nz * 0.28) * hard; this.vy = Math.max(this.vy, sp > 5 ? 2.5 + sp * 0.18 : 0.5); this.kicked = 0.16; this.on('kick', Math.min(1, hard / 9));
  }
  update(dt: number, px: number, py: number, pz: number) {
    if (dt <= 0) return; dt = Math.min(dt, 0.1); this.touch(px, py, pz, dt); this.scored -= dt; if (this.still && this.kicked < -1) return; const n = Math.max(1, Math.ceil((Math.hypot(this.vx, this.vy, this.vz) * dt) / 0.08)), h = dt / n; const x0 = this.x, z0 = this.z;
    for (let i = 0; i < n; i++) {
      const wx = this.x, wz = this.z; this.vy -= 13 * h; this.x += this.vx * h; this.z += this.vz * h; this.y += this.vy * h;
      for (const b of this.W.near(this.x, this.z) as Solid[]) { if (b.y1 <= this.y - R * 0.4 || b.y0 >= this.y + R || b.tag === 'barrier') continue; const p = pushOut(b, this.x, this.z, R); if (!p) continue; const l = Math.hypot(...p); if (l < 1e-5 || l > 0.6) { if (inside(b, this.x, this.z)) { this.x = wx; this.z = wz; this.vx *= -0.5; this.vz *= -0.5; } continue; } const a = p[0] / l, c = p[1] / l, v = this.vx * a + this.vz * c; this.x += p[0]; this.z += p[1]; if (v < 0) { this.vx -= a * v * 1.55; this.vz -= c * v * 1.55; if (v < -0.8) this.on('bounce', Math.min(1, -v / 8)); } }
      const g = this.W.groundAt(this.x, this.z, this.y + 0.12); if (g !== null && this.y < g + R) { this.y = g + R; if (this.vy < -1.1) { this.on('bounce', Math.min(1, -this.vy / 8)); this.vy *= -0.52; } else this.vy = 0; const f = Math.exp(-h * 0.85), sp = Math.hypot(this.vx, this.vz), k = Math.max(0, sp - 0.35 * h) / Math.max(sp, 1e-6); this.vx *= f * k; this.vz *= f * k; if (sp < 0.12 && Math.abs(this.vy) < 0.2) { this.vx = this.vz = this.vy = 0; } }
      if (this.y < GROUND - 1.2) { this.on('splash', 1); this.home(); break; } // somebody always fishes it out
      const side = (x: number, z: number) => (x - GOAL.x) * GOAL.nx + (z - GOAL.z) * GOAL.nz, a = side(wx, wz), b = side(this.x, this.z), along = Math.abs((this.x - GOAL.x) * GOAL.nz - (this.z - GOAL.z) * GOAL.nx); if (a > 0 && b <= 0 && along < GOAL.half - R && this.y < GROUND + GOAL.y && this.scored <= 0) { this.scored = 2; this.goals++; this.on('goal', 1); }
    }
    const dx = this.x - x0, dz = this.z - z0, l = Math.hypot(dx, dz); if (l > 1e-5) { this.spin.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz / l, 0, -dx / l), l / R)); if (this.still) this.on('rest', 0); }
  }
}

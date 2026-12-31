// The drain in Lantern Court. Shut, it is an iron lid with a keyhole. Once Wren's key has turned it stands open against the kerb and
// a sea-green light comes up out of it, with bubbles that have no business in air.
import * as THREE from 'three';
import { HERE } from './places';
export class Drain {
  private lid = new THREE.Group(); private light: THREE.Mesh; private beam: THREE.Mesh; private bubbles: THREE.InstancedMesh; private k = 0; private M = new THREE.Matrix4(); open = false;
  constructor(scene: THREE.Scene, Y: number, iron: THREE.Material) {
    const g = new THREE.Group(); g.position.set(HERE.drain.x, Y + 0.02, HERE.drain.z); g.name = 'drain'; scene.add(g); this.lid.position.set(-0.27, 0.02, 0); g.add(this.lid);
    const bar = (w: number, h: number, d: number, x: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), iron); m.position.set(x + 0.27, 0, z); m.castShadow = true; this.lid.add(m); };
    for (let i = 0; i < 6; i++) bar(0.5, 0.035, 0.04, 0, -0.25 + i * 0.1); for (const x of [-0.27, 0.27]) bar(0.05, 0.04, 0.64, x, 0); bar(0.16, 0.045, 0.16, 0, 0);
    const glowTex = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, '#d8fff4'); r.addColorStop(0.35, '#49c9b4'); r.addColorStop(0.8, '#0d4a50'); r.addColorStop(1, '#021014'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    this.light = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0 })); this.light.position.y = 0.012; g.add(this.light);
    // the shaft of light: a four-sided column that fades out upward
    const col = new THREE.CylinderGeometry(0.4, 0.27, 1.7, 20, 8, true), n = col.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = Math.pow(Math.max(0, 0.5 - col.attributes.position.getY(i) / 1.7), 1.6); a.set([0.16 * q, 0.62 * q, 0.55 * q], i * 3); } col.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.beam = new THREE.Mesh(col, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.beam.position.y = 0.86; g.add(this.beam);
    this.bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xbff4ea, emissive: 0x2c8f86, emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.65 }), 9); this.bubbles.frustumCulled = false; this.bubbles.visible = false; g.add(this.bubbles);
  }
  update(dt: number, t: number) {
    this.k += ((this.open ? 1 : 0) - this.k) * Math.min(1, dt * 3); const k = this.k; this.lid.rotation.z = k * 1.72; (this.light.material as THREE.MeshBasicMaterial).opacity = Math.min(0.8, k); (this.beam.material as THREE.MeshBasicMaterial).opacity = k * (0.17 + 0.03 * Math.sin(t * 1.3)); this.beam.visible = this.light.visible = this.bubbles.visible = k > 0.02; if (k <= 0.02) return;
    for (let i = 0; i < 9; i++) { const p = (t * (0.16 + (i % 3) * 0.05) + i * 0.37) % 1, s = (0.012 + (i % 4) * 0.007) * k * Math.min(1, p * 8) * (p > 0.94 ? (1 - p) / 0.06 : 1); this.M.makeScale(s, s, s).setPosition(Math.sin(i * 2.4 + t * 0.9) * 0.13, p * 1.7, Math.cos(i * 1.7 + t * 0.7) * 0.17); this.bubbles.setMatrixAt(i, this.M); } this.bubbles.instanceMatrix.needsUpdate = true;
  }
}

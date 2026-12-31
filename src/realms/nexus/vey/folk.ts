// The people of the new city who belong somewhere: whoever is behind a stall, and the five you know by name. They're made the same way
// as the strangers in the street (look/figure.ts). The old walk and the old manners (crowd.ts), in new bodies.
import * as THREE from 'three';
import { Crowd, soul, type Soul } from '../crowd';
import { inTheWay } from '../own/twoshot';
import { KNOWN, someone } from '../look/cast';
import { Figure, type Pose } from '../look/figure';
import { C } from '../look/palette';

export const person = (x: number, y: number, z: number, h: number, seed: number, path?: [number, number][]): Soul => ({ ...soul(x, y, z, h, seed, path), look: seed });
export interface Shade { x: number; y: number; z: number; r: number }
export class Folk extends Crowd {
  private bodies = new Map<Soul, { f: Figure; p: Pose; duck: number }>(); private root = new THREE.Group(); private names = new Map<Soul, string>(); private shades: THREE.InstancedMesh | null = null; /** what the water needn't bother with */ get shade() { return this.shades; }
  constructor() { super(64); this.root.name = 'folk'; }
  /** this one's somebody */ as(s: Soul, id: string) { this.names.set(s, id); }
  async load(scene: THREE.Scene) {
    scene.add(this.root); for (const s of this.souls) this.body(s);
    this.shades = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ name: 'shade', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3, uniforms: { uC: { value: new THREE.Color(C.skyHigh).multiplyScalar(0.12) } }, vertexShader: 'varying vec2 vQ; void main() { vQ = position.xz * 2.; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uC; varying vec2 vQ; void main() { float k = smoothstep(1., .1, length(vQ)); gl_FragColor = vec4(uC, k * k * .62); }' }), 72); this.shades.frustumCulled = false; this.shades.renderOrder = 1; this.shades.count = 0; this.shades.name = 'shade'; scene.add(this.shades);
  }
  private body(s: Soul) { let b = this.bodies.get(s); if (!b) { const [shape, gait] = KNOWN[this.names.get(s) ?? ''] ?? someone(s.look ?? 1), f = new Figure(shape, gait); this.root.add(f.group); this.bodies.set(s, (b = { f, p: { phase: 0, go: 0, t: (s.look ?? 0) % 9, act: 'swing', k: 0 }, duck: 0 })); } return b; }
  /** somebody's fist went by */ duck(s: Soul) { this.body(s).duck = 1.5; }
  /** how tall they are, for whatever's said over their heads */ tall(s: Soul) { return this.body(s).f.tallest; }
  /** everyone else's soft shade as well */ more: () => Shade[] = () => [];
  private dt = 0;
  override update(...a: Parameters<Crowd['update']>) { this.dt = a[0]; super.update(...a); this.after?.(a[0]); }
  /** when everybody's in their place, and just before the picture's taken */ after: ((dt: number) => void) | null = null;
  override paint(cam: THREE.Camera, others: Shade[] = []) {
    const f = new THREE.Vector3(), c = cam.position; cam.getWorldDirection(f); const all: Shade[] = [...others];
    for (const s of this.souls) {
      const b = this.body(s), dx = s.x - c.x, dz = s.z - c.z, d = Math.hypot(dx, dz), on = d < 40 && (d < 8 || dx * f.x + dz * f.z > d * 0.47 * Math.hypot(f.x, f.z)) && !(this.hush && Math.hypot(s.x - this.hush.x, s.z - this.hush.z) < this.hush.r) && !(this.talk && inTheWay(s.x, s.z, this.talk.cam, this.talk.me, this.talk.them)); b.f.group.visible = on; b.duck = Math.max(0, b.duck - this.dt); if (!on) continue;
      const p = b.p; p.t += this.dt; p.phase = s.phase * Math.PI * 2; p.go = s.walk < 0.02 ? 0 : s.walk; p.act = b.duck > 0 ? 'duck' : 'swing'; p.k = Math.min(1, b.duck * 3, (1.5 - b.duck) * 12); b.f.pose(p); b.f.group.position.set(s.x, s.y, s.z); b.f.group.rotation.y = s.h; b.f.group.scale.setScalar(1); all.push({ x: s.x, y: s.y, z: s.z, r: 1.25 });
    }
    all.push(...this.more()); if (this.shades) { const m = new THREE.Matrix4(); let n = 0; for (const o of all) { if (n >= 72) break; this.shades.setMatrixAt(n++, m.makeScale(o.r, 1, o.r).setPosition(o.x, o.y + 0.022, o.z)); } this.shades.count = n; this.shades.instanceMatrix.needsUpdate = true; }
  }
  /** the ground rises and falls, over bridges and up the Hill, and they go with it */ floor: ((x: number, z: number) => number) | null = null;
  protected override step(dt: number, px: number, pz: number, free?: (x: number, z: number) => boolean) { super.step(dt, px, pz, free); if (this.floor) for (const s of this.souls) if (s.path) { const y = this.floor(s.x, s.z); s.y += Math.abs(y - s.y) > 1.5 ? y - s.y : (y - s.y) * Math.min(1, dt * 12); } }
}

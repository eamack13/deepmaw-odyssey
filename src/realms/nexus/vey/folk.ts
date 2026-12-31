// The people of the new city: seven kinds of coat and hat, no two dressed alike, and umbrellas over a good half of them.
import * as THREE from 'three';
import { Crowd, IDLE_F, soul, WALK_F, type Soul } from '../crowd';
import { LOOKS } from '../personModel';

const KINDS = [LOOKS.clerk, LOOKS.shawl, LOOKS.oilskin, LOOKS.lad, LOOKS.tall, LOOKS.long, LOOKS.caped];
export const LOOK = { clerk: 0, shawl: 1, oilskin: 2, lad: 3, tall: 4, long: 5, caped: 6 };
/** what each kind has in the wardrobe */
const DYES = [[0x4a4c5a, 0x3e4554, 0x524c50], [0x94584a, 0x54706e, 0x84683e, 0x64587c, 0x6e7852], [0xf0b838, 0xe0a030, 0xd8c060, 0xc8743a], [0x8a7a5c, 0x6a7a8a, 0x9a5a44], [0x7a4450, 0x5a6a84, 0x6a705a, 0x8a7458], [0x94503c, 0x3e656c, 0x8c7038, 0x584a72, 0x466446], [0x803c4a, 0x3a5674, 0x645680]];
const BROLLY = [0x3a5a78, 0x8a3a3c, 0x3f6a54, 0xb88a3a, 0x6a4a72, 0xc8b898, 0x2e3a4c, 0xa85a34];
const h1 = (n: number) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
export const person = (x: number, y: number, z: number, h: number, seed: number, look?: number, path?: [number, number][]): Soul => { const k = look ?? 1 + (Math.abs(Math.round(seed)) % 6), d = DYES[k], s = soul(x, y, z, h, seed, path); s.look = k; s.tint = d[Math.floor(h1(seed) * d.length)]; s.size = 0.94 + h1(seed + 0.5) * 0.12; return s; };

/** eight panels, a point on top, a crook in the hand: its hand is at 0,0,0 */
function umbrella() {
  const p: number[] = [], c: number[] = [], ix: number[] = [], N = 8, R = 0.56, TOP = 0.98, put = (x: number, y: number, z: number, k: number) => { p.push(x, y, z); c.push(k, k, k); return p.length / 3 - 1; };
  for (let i = 0; i < N; i++) for (const under of [0, 1]) { const at = (t: number, r: number) => { const a = ((i + t) / N) * Math.PI * 2, sag = 1 - 0.09 * Math.sin(t * Math.PI) * r; return put(Math.sin(a) * R * r * sag, TOP - 0.26 * r * r - under * 0.004 + 0.02 * Math.sin(t * Math.PI) * r, Math.cos(a) * R * r * sag, under ? 0.45 : 1 - 0.18 * (i % 2)); }; const g: number[][] = []; for (let j = 0; j <= 4; j++) g.push([0, 0.5, 1].map((t) => at(t, j / 4 + 0.001))); for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) { const [a, b, d, e] = [g[j][k], g[j][k + 1], g[j + 1][k + 1], g[j + 1][k]]; if (under) ix.push(a, b, d, a, d, e); else ix.push(a, d, b, a, e, d); } }
  const pole = (y0: number, y1: number, r: number) => { const b = p.length / 3; for (let i = 0; i < 5; i++) for (const y of [y0, y1]) { const a = (i / 5) * Math.PI * 2; put(Math.sin(a) * r, y, Math.cos(a) * r, -1); } for (let i = 0; i < 5; i++) { const a = b + i * 2, d = b + ((i + 1) % 5) * 2; ix.push(a, d, a + 1, d, d + 1, a + 1); } }; pole(-0.1, TOP + 0.07, 0.009); pole(-0.14, -0.04, 0.016);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(c.filter((_, i) => i % 3 === 0), 1)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export class Folk extends Crowd {
  private kinds: Crowd[] = []; private tops: THREE.InstancedMesh | null = null;
  constructor() { super(80); }
  async load(scene: THREE.Scene) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.55, color: 0xffffff }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vKK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKK = aK;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vKK < 0. ? vec3(.09, .06, .04) : diffuseColor.rgb * vKK;'); };
    this.tops = new THREE.InstancedMesh(umbrella(), m, 48); this.tops.name = 'umbrellas'; this.tops.frustumCulled = false; this.tops.count = 0; this.tops.setColorAt(0, new THREE.Color()); scene.add(this.tops);
    this.kinds = KINDS.map((k) => new Crowd(48, k)); for (const k of this.kinds) { await k.load(scene); await new Promise((r) => setTimeout(r)); }
    this.mesh = this.kinds[0].mesh; this.far = this.kinds[0].far; this.blobs = this.kinds[0].blobs;
  }
  override paint(cam: THREE.Camera, others: { x: number; y: number; z: number; r: number }[] = []) {
    if (!this.tops || !this.mesh) return; const f = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color(); cam.getWorldDirection(f); let n = 0;
    this.kinds.forEach((k, i) => { k.hush = this.hush; k.talk = this.talk; k.souls.length = 0; for (const s of this.souls) if ((s.look ?? 0) === i) k.souls.push(s); k.paint(cam, i ? [] : others); if (!k.hand.length) return;
      for (const s of k.souls) { if (n >= 48 || this.dry(s.x, s.y + 1.9, s.z)) continue; const dx = s.x - cam.position.x, dz = s.z - cam.position.z, d = Math.hypot(dx, dz); if (d > 62 || (d > 5 && dx * f.x + dz * f.z < 0) || (this.hush && Math.hypot(s.x - this.hush.x, s.z - this.hush.z) < this.hush.r)) continue; const w = s.walk > 0.5, F = w ? IDLE_F + (Math.floor(s.phase * WALK_F) % WALK_F) : Math.floor(s.phase * IDLE_F) % IDLE_F, G = w ? IDLE_F + ((Math.floor(s.phase * WALK_F) + 1) % WALK_F) : (Math.floor(s.phase * IDLE_F) + 1) % IDLE_F, t = (s.phase * (w ? WALK_F : IDLE_F)) % 1, H = (o: number) => (k.hand[F * 3 + o] + (k.hand[G * 3 + o] - k.hand[F * 3 + o]) * t) * s.size, a = H(0), c = H(2), C = Math.cos(s.h), S = Math.sin(s.h); q.setFromEuler(e.set(0.05, s.h, 0.09, 'YXZ')); m.compose(v.set(s.x + a * C + c * S, s.y + H(1), s.z + c * C - a * S), q, one); this.tops!.setMatrixAt(n, m); this.tops!.setColorAt(n, col.setHex(BROLLY[Math.floor(s.phase * 0 + h1(s.tint % 997 + s.size * 1000) * BROLLY.length)])); n++; } });
    this.tops.count = n; this.tops.instanceMatrix.needsUpdate = true; this.tops.instanceColor!.needsUpdate = true;
  }
  /** the ground rises and falls, over bridges and up the Hill, and they go with it */ floor: ((x: number, z: number) => number) | null = null;
  protected override step(dt: number, px: number, pz: number, free?: (x: number, z: number) => boolean) { super.step(dt, px, pz, free); if (this.floor) for (const s of this.souls) if (s.path) { const y = this.floor(s.x, s.z); s.y += Math.abs(y - s.y) > 1.5 ? y - s.y : (y - s.y) * Math.min(1, dt * 12); } }
  /** nobody holds an umbrella up under a roof */
  dry: (x: number, y: number, z: number) => boolean = () => false;
}

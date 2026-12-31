// The people of the Nestward Coast, close enough to talk to: the sculpted penguins of tools/assets/nest_models.py,
// moved by hand (breath, blinks, a glance about, a beak that opens as they speak). Same handles as a Rig.
import * as THREE from 'three';
import { buildNest, loadNest, type NestModel } from './skyward-nestModels';

export class Folk {
  readonly group = new THREE.Group(); readonly body = new THREE.Group();
  /** 0..1: speaking */ talk = 0;
  /** 0..1: the wind in their face (the pilot) */ wind = 0;
  private p: Record<string, THREE.Object3D>; private rest = new Map<THREE.Object3D, THREE.Vector3>();
  private t = 0; private open = 0; private walk = 0; private clip = 'idle'; private glance = 0; private want = 0; private next = 1;
  private seed: number;
  constructor(m: NestModel, size: number, seed = Math.random() * 40) {
    const { obj, parts } = buildNest(m), top = m.height; this.p = parts; this.seed = this.t = seed; obj.scale.setScalar(size / top); this.body.add(obj); this.group.add(this.body);
    for (const o of Object.values(parts)) this.rest.set(o, o.position.clone());
  }
  play(k: string, _speed = 1) { this.clip = k; }
  update(dt: number) {
    const t = (this.t += dt), p = this.p, e = (k: number) => Math.min(1, dt * k); this.walk += ((this.clip === 'walk' ? 1 : 0) - this.walk) * e(8);
    // a glance somewhere else now and then; people who are speaking look at you
    if ((this.next -= dt) < 0) { this.next = 1.6 + ((t * 7.13) % 1) * 3.4; this.want = this.talk > 0.5 ? 0 : (((t * 3.71) % 1) - 0.5) * 0.9; } this.glance += (this.want - this.glance) * e(6);
    const syll = Math.max(0, Math.sin(t * 17 + Math.sin(t * 5.3) * 2)) * (0.55 + 0.45 * Math.sin(t * 3.1)); this.open += (this.talk * syll - this.open) * e(24);
    const w = t * 9, S = Math.sin(w) * this.walk, C = Math.abs(Math.cos(w)) * this.walk, br = Math.sin(t * 1.9 + this.seed), sway = Math.sin(t * 0.9 + this.seed) * 0.02, at = (n: string, y = 0) => { const o = p[n]; if (o) o.position.y = this.rest.get(o)!.y + y; return o; };
    const b = at('body', C * 1.6), hd = at('head', C * 1.6 + br * 0.22 + this.open * 0.5), j = p.jaw ?? p['head/jaw'], ey = p.eyes, fl = at('flipL', C * 1.6 + br * 0.15), fr = at('flipR', C * 1.6 + br * 0.15), L = p.footL, R = p.footR, sc = at('scarf', C * 1.6);
    if (b) { b.scale.set(1 + br * 0.008, 1 + br * 0.006, 1 + br * 0.014); b.rotation.z = S * 0.09 + sway; }
    if (hd) { hd.rotation.set(-0.02 + this.talk * Math.sin(t * 6.1) * 0.05 - this.open * 0.05, this.glance * (1 - this.wind), S * 0.07 + sway * 1.6 + this.talk * Math.sin(t * 2.7) * 0.05); }
    if (j) j.rotation.x = this.open * 0.42; if (ey) ey.scale.y = (t * 0.31 + this.seed) % 1 < 0.03 ? 0.1 : 1;
    const hand = this.talk * (0.35 + 0.35 * Math.sin(t * 2.3)), flap = this.wind * Math.sin(t * 24) * 0.06; if (fl) { fl.rotation.z = -0.1 - br * 0.03 - C * 0.35 - hand * (Math.sin(t * 1.3) > 0 ? 1.1 : 0.2) - this.wind * 0.9 + flap; fl.rotation.x = -hand * 0.8; } if (fr) { fr.rotation.z = 0.1 + br * 0.03 + C * 0.35 + hand * (Math.sin(t * 1.3) > 0 ? 0.2 : 1.1) + this.wind * 0.9 - flap; fr.rotation.x = -hand * 0.8; }
    if (L && R) { L.position.y = this.rest.get(L)!.y + Math.max(0, S) * 3; R.position.y = this.rest.get(R)!.y + Math.max(0, -S) * 3; L.rotation.x = -Math.max(0, S) * 0.4; R.rotation.x = -Math.max(0, -S) * 0.4; }
    if (sc) sc.rotation.set(Math.sin(t * 1.6 + this.seed) * 0.05 - S * 0.05, 0, Math.sin(t * 1.1 + this.seed) * 0.05);
  }
}
export const makeFolk = async (name: string, size: number) => new Folk(await loadNest(name), size);

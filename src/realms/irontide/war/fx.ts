// Iron Tide effects: smoke, fire, dust, sparks, muzzle flashes, explosions with debris, tracers and craters.
// Pooled sprites and instanced debris, so a heavy firefight stays cheap on a MacBook.
import * as THREE from 'three';
import { heightAt, type Terrain } from './terrain';

function soft(kind: 'puff' | 'flash' | 'spark') {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (kind === 'puff') { g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  else if (kind === 'flash') { g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.25, 'rgba(255,220,140,0.9)'); g.addColorStop(1, 'rgba(255,120,40,0)'); }
  else { g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(255,160,60,0)'); }
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  if (kind === 'puff') for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; x.beginPath(); x.arc(Math.random() * 64, Math.random() * 64, 3 + Math.random() * 8, 0, 6.3); x.fill(); }
  const t = new THREE.CanvasTexture(c); return t;
}

interface P { s: THREE.Sprite; v: THREE.Vector3; life: number; max: number; grow: number; fade: number; rise: number; col0: THREE.Color; col1: THREE.Color }
export class Fx {
  private pool: P[] = [];
  private active: P[] = [];
  private tPuff = soft('puff'); private tFlash = soft('flash'); private tSpark = soft('spark');
  private debris: { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; life: number }[] = [];
  private debrisGeo = new THREE.BoxGeometry(0.4, 0.25, 0.3); private debrisMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.9 });
  private craters: THREE.Mesh[] = []; private craterMat: THREE.MeshBasicMaterial;
  private lights: { l: THREE.PointLight; life: number }[] = [];
  private tracers: { line: THREE.Line; life: number }[] = [];
  constructor(public scene: THREE.Scene, public T: Terrain) {
    const cc = document.createElement('canvas'); cc.width = cc.height = 64; const x = cc.getContext('2d')!; const g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(20,14,8,0.85)'); g.addColorStop(0.6, 'rgba(40,30,20,0.5)'); g.addColorStop(1, 'rgba(40,30,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.craterMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffc080, 0, 40, 2); scene.add(l); this.lights.push({ l, life: 0 }); }
  }
  private spawn(tex: THREE.Texture, pos: THREE.Vector3, v: THREE.Vector3, life: number, size: number, grow: number, col0: number, col1: number, additive: boolean, rise = 0) {
    let p = this.pool.pop();
    if (!p) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); p = { s, v: new THREE.Vector3(), life: 0, max: 0, grow: 0, fade: 1, rise: 0, col0: new THREE.Color(), col1: new THREE.Color() }; }
    const m = p.s.material as THREE.SpriteMaterial; m.map = tex; m.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending; m.needsUpdate = true;
    p.s.position.copy(pos); p.s.scale.setScalar(size); p.v.copy(v); p.life = p.max = life; p.grow = grow; p.rise = rise; p.col0.setHex(col0); p.col1.setHex(col1); m.color.setHex(col0); m.opacity = 1;
    p.s.material.rotation = Math.random() * 6.28;
    this.scene.add(p.s); this.active.push(p);
  }
  flashLight(pos: THREE.Vector3, power: number) { const L = this.lights.reduce((a, b) => (a.life < b.life ? a : b)); L.l.position.copy(pos); L.l.intensity = power; L.life = 0.12; }
  muzzle(pos: THREE.Vector3, dir: THREE.Vector3, big: number) {
    this.spawn(this.tFlash, pos.clone().addScaledVector(dir, 0.6 * big), dir.clone().multiplyScalar(4), 0.09, 2.2 * big, 8, 0xffffff, 0xff9040, true);
    for (let i = 0; i < 6; i++) this.spawn(this.tPuff, pos.clone().addScaledVector(dir, 1 + i * 0.4), dir.clone().multiplyScalar(6 + i * 2).add(new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random(), (Math.random() - 0.5) * 3)), 1.6 + Math.random(), 1.5 * big, 3 * big, 0xd8d0c0, 0x8a8478, false, 0.6);
    this.flashLight(pos, 60 * big);
  }
  explosion(pos: THREE.Vector3, size: number, dirt = true) {
    this.spawn(this.tFlash, pos.clone().setY(pos.y + 0.5), new THREE.Vector3(), 0.2, 4 * size, 10 * size, 0xffffff, 0xff6020, true);
    for (let i = 0; i < 8 + size * 4; i++) { const a = Math.random() * 6.28, sp = 2 + Math.random() * 6 * size; this.spawn(this.tSpark, pos, new THREE.Vector3(Math.cos(a) * sp, 4 + Math.random() * 10 * size, Math.sin(a) * sp), 0.5 + Math.random() * 0.5, 0.5, 0, 0xffe0a0, 0xff6020, true); }
    for (let i = 0; i < 10 + size * 4; i++) { const a = Math.random() * 6.28, sp = 1 + Math.random() * 3; this.spawn(this.tPuff, pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * size, Math.random() * size, (Math.random() - 0.5) * size)), new THREE.Vector3(Math.cos(a) * sp, 2 + Math.random() * 4, Math.sin(a) * sp), 2.5 + Math.random() * 3, 2.5 * size, 4 * size, dirt ? 0x6a5a48 : 0x3a3430, 0x9a948a, false, 0.8); }
    if (dirt) for (let i = 0; i < 8 + size * 3; i++) {
      const m = new THREE.Mesh(this.debrisGeo, this.debrisMat); m.position.copy(pos); m.scale.setScalar(0.5 + Math.random() * size * 0.6); this.scene.add(m);
      const a = Math.random() * 6.28, sp = 3 + Math.random() * 7; this.debris.push({ m, v: new THREE.Vector3(Math.cos(a) * sp, 6 + Math.random() * 10, Math.sin(a) * sp), w: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9), life: 3 });
    }
    this.flashLight(pos, 200 * size);
    if (dirt && pos.y - heightAt(this.T, pos.x, pos.z) < 1.5) this.crater(pos.x, pos.z, 1.5 + size * 1.2);
  }
  crater(x: number, z: number, r: number) {
    let c = this.craters.length > 120 ? this.craters.shift()! : null;
    if (!c) { c = new THREE.Mesh(new THREE.CircleGeometry(1, 16), this.craterMat); c.rotation.x = -Math.PI / 2; this.scene.add(c); }
    c.position.set(x, heightAt(this.T, x, z) + 0.08, z); c.scale.setScalar(r); this.craters.push(c);
  }
  dust(pos: THREE.Vector3, amount: number) { if (Math.random() < amount) this.spawn(this.tPuff, pos, new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2), 2 + Math.random() * 2, 1.5, 3, 0x8a7a62, 0xa89c88, false, 0.3); }
  smoke(pos: THREE.Vector3, dark: boolean, size = 1) { this.spawn(this.tPuff, pos, new THREE.Vector3((Math.random() - 0.5) * 1.5, 3 + Math.random() * 2, (Math.random() - 0.5) * 1.5), 5 + Math.random() * 4, 2 * size, 5 * size, dark ? 0x2a2622 : 0xb8b0a4, dark ? 0x5a5650 : 0xd8d0c8, false, 1.2); }
  fire(pos: THREE.Vector3) { this.spawn(this.tFlash, pos.clone().add(new THREE.Vector3((Math.random() - 0.5), Math.random(), (Math.random() - 0.5))), new THREE.Vector3(0, 2.5, 0), 0.5, 1.4, 1.5, 0xffb060, 0xff4010, true); }
  flare(pos: THREE.Vector3, v: THREE.Vector3) { this.spawn(this.tFlash, pos, v, 3.2, 3, 0, 0xffffff, 0xffa040, true); }
  spark(pos: THREE.Vector3, n = 8) { for (let i = 0; i < n; i++) { const d = new THREE.Vector3(Math.random() - 0.5, Math.random(), Math.random() - 0.5).normalize().multiplyScalar(8 + Math.random() * 10); this.spawn(this.tSpark, pos, d, 0.3 + Math.random() * 0.3, 0.35, 0, 0xffffff, 0xffa040, true); } }
  tracer(a: THREE.Vector3, b: THREE.Vector3, col = 0xffd890) {
    const g = new THREE.BufferGeometry().setFromPoints([a, b]); const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.9 }));
    this.scene.add(line); this.tracers.push({ line, life: 0.06 });
  }
  update(dt: number) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i]; p.life -= dt;
      if (p.life <= 0) { this.scene.remove(p.s); this.active.splice(i, 1); this.pool.push(p); continue; }
      const k = 1 - p.life / p.max;
      p.v.y += p.rise * dt; p.v.multiplyScalar(1 - dt * 0.8);
      p.s.position.addScaledVector(p.v, dt); p.s.scale.addScalar(p.grow * dt);
      const m = p.s.material as THREE.SpriteMaterial; m.color.copy(p.col0).lerp(p.col1, k); m.opacity = Math.min(1, (1 - k) * 1.6);
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.life -= dt; d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt;
      const gy = heightAt(this.T, d.m.position.x, d.m.position.z); if (d.m.position.y < gy) { d.m.position.y = gy; d.v.multiplyScalar(0.3); d.v.y = Math.abs(d.v.y) * 0.3; d.w.multiplyScalar(0.5); }
      if (d.life <= 0) { this.scene.remove(d.m); this.debris.splice(i, 1); }
    }
    for (const L of this.lights) { L.life -= dt; if (L.life <= 0) L.l.intensity = 0; }
    for (let i = this.tracers.length - 1; i >= 0; i--) { const t = this.tracers[i]; t.life -= dt; if (t.life <= 0) { this.scene.remove(t.line); t.line.geometry.dispose(); this.tracers.splice(i, 1); } }
  }
}

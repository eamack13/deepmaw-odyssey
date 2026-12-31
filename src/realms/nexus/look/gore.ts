// What J does, in the manner of an old samurai film: one pool of drops, one pool of stains, and heads that bounce.
// With the setting on, all of it is rainbow dust instead.
import * as THREE from 'three';
import { GROUND } from '../places';
import { HEAD, U } from '../vey/stuff';
import { dab, painted, Q, WATER } from './draw';
import { C, RAINBOW } from './palette';

const N = 1100, S = 240, WASH = 30;
interface Drop { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; on: boolean; c: number }
export type Floor = (x: number, z: number, y: number) => number | null;
export class Gore {
  private d: Drop[] = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, on: false, c: 0 })); private at = 0; private sAt = 0; readonly drops: THREE.InstancedMesh; readonly stains: THREE.InstancedMesh; private born: THREE.InstancedBufferAttribute; private kind: THREE.InstancedBufferAttribute; private mat: THREE.ShaderMaterial; private T = 0; private jets: { from: () => THREE.Vector3; t: number; due: number }[] = []; rainbow = false; private wetAt: { i: number; x: number; z: number; r: number; a: number; t: number }[] = []; count = 0;
  constructor(scene: THREE.Scene) {
    this.drops = new THREE.InstancedMesh(dab(new THREE.SphereGeometry(1, 7, 5), Q('paint', C.plain, { glow: 0 })), painted(), N); this.drops.frustumCulled = false; this.drops.count = 0; this.drops.setColorAt(0, new THREE.Color()); this.drops.name = 'drops'; scene.add(this.drops);
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.born = new THREE.InstancedBufferAttribute(new Float32Array(S).fill(-999), 1); this.kind = new THREE.InstancedBufferAttribute(new Float32Array(S), 1); g.setAttribute('aBorn', this.born); g.setAttribute('aWater', this.kind);
    this.mat = new THREE.ShaderMaterial({ name: 'stains', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { ...U, uNow: { value: 0 }, uDark: { value: new THREE.Color(C.bloodDark) } }, vertexShader: 'attribute float aBorn, aWater; uniform float uNow; varying float vA, vS, vW; varying vec2 vQ; varying vec3 vWP, vI; void main() { vQ = position.xz; vA = (uNow - aBorn) / ' + WASH.toFixed(1) + '; vW = aWater; vS = fract(aBorn * 7.13 + instanceMatrix[3].x); vI = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = vA > 1. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying float vA, vS, vW; varying vec2 vQ; varying vec3 vI; uniform vec3 uDark; ${HEAD} void main() { float a = atan(vQ.y, vQ.x), r = length(vQ); float e = .56 + .22 * sin(a * 3. + vS * 40.) * vS + .16 * ns(vec2(a * 2.2 + vS * 20., vS * 9.)) + .10 * sin(a * 7. + vS * 90.); float grow = min(1., .55 + vA * 14.); float k = smoothstep(e * grow, e * grow - mix(.07, .35, vW), r); float wash = smoothstep(1., .35, vA + (ns(vWP.xz * 7.) - .5) * .5 * vA); float al = k * wash * mix(.94, .62, vW); if (al < .01) discard; vec3 E, Dv; float op; lampAt(vWP + vec3(0., .3, 0.), E, Dv, op); vec3 b = mix(vI, vI * .45, smoothstep(.0, .3, vA)); vec3 v = normalize(cameraPosition - vWP), h = normalize(normalize(Dv + vec3(0., .4, 0.)) + v); vec3 c = b * (vec3(.32, .34, .44) + E * .9) + E * pow(max(h.y, 0.), 40.) * .5 * (1. - vW); gl_FragColor = vec4(c, al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.stains = new THREE.InstancedMesh(g, this.mat, S); this.stains.frustumCulled = false; this.stains.setColorAt(0, new THREE.Color()); this.stains.name = 'stains'; this.stains.renderOrder = 2; scene.add(this.stains);
  }
  private hue(i: number): number { return this.rainbow ? RAINBOW[i % RAINBOW.length] : i % 5 ? C.blood : C.bloodDark; }
  private one(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, c: number = this.hue(this.at)) { const q = this.d[this.at = (this.at + 1) % N]; Object.assign(q, { x, y, z, vx, vy, vz, r, c, on: true }); }
  /** three pulses from the shoulders */
  fountain(from: () => THREE.Vector3) { this.jets.push({ from, t: 0, due: 0 }); }
  burst(p: THREE.Vector3, n: number, v: number, c?: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = Math.random(); this.one(p.x, p.y, p.z, Math.cos(a) * v * k, v * (0.5 + Math.random() * 0.8), Math.sin(a) * v * k, 0.02 + Math.random() * 0.035, c); } }
  /** water, thrown up */ wet(x: number, z: number, n = 26, v = 3) { this.burst(new THREE.Vector3(x, WATER + 0.05, z), n, v, C.foam); }
  stain(x: number, y: number, z: number, r: number, water: boolean, c: number, slope: [number, number] = [0, 0]) { const i = (this.sAt = (this.sAt + 1) % S), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-slope[0], 1, -slope[1]).normalize()), a = Math.random() * 6.28; m.compose(new THREE.Vector3(x, y + 0.012 + (i % 20) * 0.0006, z), q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a)), new THREE.Vector3(r, 1, r * (0.7 + Math.random() * 0.5))); this.stains.setMatrixAt(i, m); this.stains.setColorAt(i, new THREE.Color(c)); this.born.setX(i, this.T); this.kind.setX(i, water ? 1 : 0); this.wetAt = this.wetAt.filter((w) => w.i !== i); if (water) this.wetAt.push({ i, x, z, r, a, t: 0 }); this.stains.instanceMatrix.needsUpdate = this.stains.instanceColor!.needsUpdate = this.born.needsUpdate = this.kind.needsUpdate = true; }
  /** `hit` is told when a drop lands on the Diver */
  update(dt: number, floor: Floor, me: THREE.Vector3, hit: () => void) {
    this.T += dt; this.mat.uniforms.uNow.value = this.T;
    for (const j of this.jets) { j.t += dt; const pulse = [0, 0.52, 1.04].findIndex((s) => j.t >= s && j.t < s + 0.34); if (pulse < 0) continue; j.due += dt * [1150, 850, 600][pulse]; const p = j.from(), up = [7.6, 6.2, 4.4][pulse] * (1 - 0.35 * ((j.t - pulse * 0.52) / 0.34)), a0 = j.t * 5; while (j.due > 1) { j.due--; const w = Math.random(), a = a0 + (Math.random() - 0.5) * 6.3, s = (0.25 + 1.9 * w * w) * (Math.random() < 0.12 ? 1.8 : 1); this.one(p.x + Math.cos(a) * 0.03, p.y, p.z + Math.sin(a) * 0.03, Math.cos(a) * s, up * (0.72 + 0.36 * Math.random()), Math.sin(a) * s, 0.018 + 0.05 * Math.random() ** 3); } }
    this.jets = this.jets.filter((j) => j.t < 1.5); let n = 0; const m = new THREE.Matrix4(), v = new THREE.Vector3(), u = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), c = new THREE.Color(), fall = this.rainbow ? 4 : 11.5;
    for (const o of this.d) { if (!o.on) continue; o.vy -= (o.c === C.foam ? 11.5 : fall) * dt; if (this.rainbow) { o.vx *= 1 - dt; o.vz *= 1 - dt; } o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.c !== C.foam && Math.hypot(o.x - me.x, o.z - me.z) < 0.42 && o.y > me.y + 0.2 && o.y < me.y + 1.85) { o.on = false; hit(); continue; }
      const g = floor(o.x, o.z, o.y + 0.3), f = g ?? WATER; if (o.y <= f) { o.on = false; if (o.c !== C.foam && Math.random() < (g === null ? 0.2 : 0.3)) { const e = 0.25, a = floor(o.x + e, o.z, f + 0.4), b = floor(o.x, o.z + e, f + 0.4); this.stain(o.x, f, o.z, (g === null ? 3.2 : 2.6) * o.r + Math.random() * 0.16 + 0.05, g === null, o.c, g === null ? [0, 0] : [((a ?? f) - f) / e, ((b ?? f) - f) / e]); } continue; }
      v.set(o.vx, o.vy, o.vz); const s = v.length(); q.setFromUnitVectors(u, v.divideScalar(s || 1)); this.drops.setMatrixAt(n, m.compose(new THREE.Vector3(o.x, o.y, o.z), q, new THREE.Vector3(o.r, o.r * (1 + s * 0.22), o.r))); this.drops.setColorAt(n++, c.set(o.c)); }
    this.drops.count = this.count = n; this.drops.instanceMatrix.needsUpdate = true; this.drops.instanceColor!.needsUpdate = true;
    // on the water it spreads and drifts
    if (this.wetAt.length) { for (const w of this.wetAt) { w.t += dt; const r = w.r * (1 + w.t * 0.16); m.compose(new THREE.Vector3(w.x + Math.sin(w.t * 0.3 + w.a) * 0.1, WATER + 0.02, w.z + w.t * 0.11), q.setFromAxisAngle(u, w.a + w.t * 0.05), new THREE.Vector3(r, 1, r)); this.stains.setMatrixAt(w.i, m); } this.wetAt = this.wetAt.filter((w) => w.t < WASH); this.stains.instanceMatrix.needsUpdate = true; }
  }
}
/** something knocked off or over: it flies, bounces, rolls, and floats if it goes in the canal */
export class Loose {
  v = new THREE.Vector3(); w = new THREE.Vector3(); wet = false; still = 0; private age = 0;
  constructor(readonly o: THREE.Object3D, readonly r: number, v: [number, number, number], w: [number, number, number], private on: (e: 'bounce' | 'splash', k: number) => void, readonly trail = false) { this.v.set(...v); this.w.set(...w); }
  step(dt: number, floor: Floor, blocked: (x: number, z: number, y: number) => boolean) {
    const p = this.o.position; this.age += dt; if (this.wet) { p.y += (WATER + this.r * 0.25 + Math.sin(this.age * 1.7) * 0.03 - p.y) * (1 - Math.exp(-dt * 4)); const k = Math.exp(-dt * 1.2); this.v.x *= k; this.v.z = this.v.z * k + 0.1 * dt; for (const [a, b] of [['x', 1], ['z', 0]] as const) { void b; const n = p[a] + this.v[a] * dt, t = a === 'x' ? floor(n + Math.sign(this.v.x) * this.r, p.z, GROUND + 3) : floor(p.x, n + Math.sign(this.v.z) * this.r, GROUND + 3); if (t !== null && t < GROUND + 0.1) this.v[a] *= -0.4; else p[a] = n; } this.w.multiplyScalar(Math.exp(-dt * 1.5)); this.spin(dt); return; }
    this.v.y -= 11 * dt; const nx = p.x + this.v.x * dt, nz = p.z + this.v.z * dt; if (blocked(nx, nz, p.y - this.r * 0.5)) { this.v.x *= -0.5; this.v.z *= -0.5; } else { p.x = nx; p.z = nz; } p.y += this.v.y * dt; const f = floor(p.x, p.z, p.y + 0.35);
    if (f !== null && p.y - this.r < f) { p.y = f + this.r; if (this.v.y < -1) { this.on('bounce', Math.min(1, -this.v.y / 6)); this.v.y *= -0.48; this.v.x *= 0.78; this.v.z *= 0.78; } else this.v.y = 0; const k = Math.exp(-dt * 1.1); this.v.x *= k; this.v.z *= k; this.w.set(this.v.z / this.r, this.w.y * k, -this.v.x / this.r); } else if (f === null && p.y < WATER) { this.wet = true; this.on('splash', 1); this.v.multiplyScalar(0.3); this.v.y = 0; } this.still = this.v.lengthSq() < 0.02 ? this.still + dt : 0; this.spin(dt);
  }
  private spin(dt: number) { const a = this.w.length() * dt; if (a > 1e-5) this.o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(this.w.clone().normalize(), a)); }
}

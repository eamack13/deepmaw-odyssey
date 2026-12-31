// The sky and the lagoon, in the shape the city asks for them (it was written for an older sea).
import * as THREE from 'three';
import type { SeaLight } from '../sky';
import { dome, Lagoon } from './draw';

export class Heaven {
  readonly group = new THREE.Group(); private m: THREE.Mesh;
  constructor() { this.m = dome(this.group as unknown as THREE.Scene); this.group.name = 'heaven'; }
  /** how much of the cloud has gone */ clear(k: number) { ((this.m.material as THREE.ShaderMaterial).uniforms.uClear as { value: number }).value = k; }
  update(_t: number, _f: number, _c: THREE.Vector3) { /* it goes where you go */ }
}
export class Sound {
  readonly mesh: THREE.Mesh; private w: Lagoon; private busy = false; quality = 'medium';
  constructor(scene: THREE.Scene, land: [number, number][][], calm: boolean, private hide: () => THREE.Object3D[]) {
    this.w = new Lagoon(scene, land, calm); this.mesh = this.w.mesh;
    this.mesh.onBeforeRender = (R, s, c) => { if (this.busy || !(c as THREE.PerspectiveCamera).isPerspectiveCamera || R.getRenderTarget()) return; this.busy = true; this.w.reflect(R, s as THREE.Scene, c as THREE.PerspectiveCamera, this.quality, this.hide()); this.busy = false; };
  }
  puddles() { return new THREE.Group(); } setPoolLights() { /* the slabs hold their own */ } setLights(_l: SeaLight[]) { /* and the lagoon holds the city itself */ } update() { /* the shader has the time */ }
  dispose() { this.w.dispose(); }
}

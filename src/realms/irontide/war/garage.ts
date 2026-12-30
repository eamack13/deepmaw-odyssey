// The Garage: the tank you have chosen, turning slowly on a wet concrete floor under two work lamps. One scene, about
// thirty draw calls; it is built when the tab opens and thrown away when it closes.
import * as THREE from 'three';
import { getGL, sizeGL } from '../../../engine/gl';
import { makeTank, tankSize, type TankKind, type TankModel } from './tankModel';
import concreteC from '../../../assets/textures/iron/concrete_color.jpg?url';
import concreteN from '../../../assets/textures/iron/concrete_normal.jpg?url';
import brickC from '../../../assets/textures/iron/bricks_color.jpg?url';
import brickN from '../../../assets/textures/iron/bricks_normal.jpg?url';
import timberC from '../../../assets/textures/iron/timber_color.jpg?url';

const L = new THREE.TextureLoader();
export class Garage {
  private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(34, 1, 0.1, 80); private table = new THREE.Group(); private tank: TankModel | null = null; private kind = ''; private t = 0; private loaded: THREE.Texture[] = [];
  constructor(private quality: 'low' | 'medium' | 'high') {
    const S = this.scene, tx = (u: string, n: number, m: number, srgb = true) => { const t = L.load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, m); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; this.loaded.push(t); return t; };
    S.background = new THREE.Color(0x0d0b09); S.fog = new THREE.Fog(0x0d0b09, 16, 46);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx(concreteC, 10, 7), normalMap: tx(concreteN, 10, 7, false), color: 0x8a847a, roughness: 0.55 })); floor.receiveShadow = true; S.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 12), new THREE.MeshStandardMaterial({ map: tx(brickC, 14, 3), normalMap: tx(brickN, 14, 3, false), color: 0x8a7a6c, roughness: 0.95 })); wall.position.set(0, 6, -9.5); wall.receiveShadow = true; S.add(wall);
    const wood = new THREE.MeshStandardMaterial({ map: tx(timberC, 1, 3), color: 0x8a7458, roughness: 0.95 }), steel = new THREE.MeshStandardMaterial({ color: 0x3a3530, roughness: 0.6, metalness: 0.6 }), brass = new THREE.MeshStandardMaterial({ color: 0xa8843a, roughness: 0.35, metalness: 0.9 });
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(0, ry, rz); q.castShadow = q.receiveShadow = true; S.add(q); return q; };
    for (let x = -18; x <= 18; x += 6) { add(new THREE.BoxGeometry(0.4, 12, 0.4), wood, x, 6, -9); } add(new THREE.BoxGeometry(40, 0.5, 0.5), wood, 0, 7.6, -9);
    // a bench with shells standing on it, a chain hoist, crates, drums
    add(new THREE.BoxGeometry(6, 0.16, 1.3), wood, 6.5, 1.1, -8); for (const x of [3.8, 9.2]) add(new THREE.BoxGeometry(0.2, 1.1, 1.1), wood, x, 0.55, -8);
    const shell = new THREE.LatheGeometry([[0, 0], [0.11, 0], [0.11, 0.55], [0.095, 0.6], [0.09, 0.78], [0.05, 0.95], [0, 1.02]].map(([a, b]) => new THREE.Vector2(a, b)), 14); for (let i = 0; i < 9; i++) add(shell, i % 3 ? brass : steel, 4.1 + i * 0.42, 1.18, -8.1 + (i % 2) * 0.35);
    for (const [x, z, s] of [[-9, -7.6, 1.3], [-7.6, -7.9, 1.1], [-8.4, -7.7, 0.9]] as const) add(new THREE.BoxGeometry(s, s, s), wood, x, s / 2 + (s === 0.9 ? 1.25 : 0), z, x);
    for (const [x, z] of [[-11.2, -7.8], [-12.1, -7.2], [11.4, -7.6]]) add(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 18), steel, x, 0.6, z);
    add(new THREE.CylinderGeometry(0.03, 0.03, 5, 6), steel, -3.4, 7.8, -5); add(new THREE.TorusGeometry(0.24, 0.06, 8, 16, 4.6), steel, -3.4, 5.1, -5);
    this.table.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.5, 0.12, 48), steel), { receiveShadow: true })); this.table.position.y = 0.06; S.add(this.table);
    S.add(new THREE.HemisphereLight(0x8a98a8, 0x2a2018, 0.55));
    for (const [x, z, c, i] of [[-6, 6, 0xffc88a, 420], [8, 3, 0xffe2b8, 300], [1, -6.5, 0x8ab0d8, 90]] as const) { const l = new THREE.SpotLight(c, i, 40, 0.75, 0.6, 2); l.position.set(x, 8.5, z); l.target.position.set(0, 1, z < 0 ? -9 : 0); if (x === -6 && quality !== 'low') { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0008; } S.add(l, l.target); }
  }
  render(dt: number, kind: TankKind, owned: boolean, still: boolean) {
    const R = getGL().renderer, aspect = sizeGL(this.quality); this.t += still ? 0 : dt;
    if (kind !== this.kind) { if (this.tank) { this.table.remove(this.tank.group); this.tank.dispose(); } this.kind = kind; this.tank = makeTank(kind); this.tank.group.position.y = 0.06; this.tank.far(10); this.tank.roll(); this.table.add(this.tank.group); }
    const [len] = tankSize(kind), d = 8 + len * 1.75; this.table.rotation.y = 0.75 + this.t * 0.22; if (this.tank) this.tank.turret.rotation.y = Math.sin(this.t * 0.31) * 0.35; this.tank!.burn(0);
    this.cam.aspect = aspect; this.cam.position.set(-1.2, 3.1 + len * 0.12, d); this.cam.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.235, innerHeight * 0.03, innerWidth, innerHeight); this.cam.lookAt(0, 1.5, 0); this.cam.updateProjectionMatrix();
    R.toneMappingExposure = owned ? 1.05 : 0.4; R.render(this.scene, this.cam); R.toneMappingExposure = 1.05;
  }
  dispose() { this.tank?.dispose(); for (const t of this.loaded) t.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); }
}

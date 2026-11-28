// The first Nexus vertical slice: the Lighthouse Plaza of Vey. Small, dense and beautiful; built only from
// the kits in kit3d.ts so it can be extended district by district later (docs/art-direction.md).
// Axes: +x east, -z north (toward the Lighthouse), y up. Plaza surface at y = 0.6.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { getGL, showGL, sizeGL } from '../../engine/gl';
import { mulberry32 } from '../../engine/rng';
import * as K from './kit3d';

export const GROUND_Y = 0.6;
/** The walkable island (a polygon in x/z) plus the Salt Steps running down into the water. */
const ISLAND: [number, number][] = [[-14, -9], [-9, -14], [-5, -12.5], [5, -12.5], [9, -14], [15, -9], [16, 2], [12, 9], [3.6, 11], [3.6, 17.8], [-3.6, 17.8], [-3.6, 11], [-12, 9], [-16, 2]];
export interface Spot { id: string; kind: 'npc' | 'lm'; pos: THREE.Vector3; r: number; label: string; obj?: THREE.Object3D }

function inPoly(x: number, z: number, poly: [number, number][]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; }
  return c;
}
/** Ground height: the plaza is flat; the Salt Steps descend toward the Tide Gate. */
export function groundY(x: number, z: number) { if (z > 11 && Math.abs(x) < 3.6) { const k = Math.min(1, (z - 11) / 6.8); return GROUND_Y - Math.floor(k * 7) * 0.16; } return GROUND_Y; }

export class Plaza {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(55, 1, 0.2, 700);
  readonly renderer: THREE.WebGLRenderer;
  private D: DeepAPI;
  lh!: K.LighthouseParts;
  wren!: K.Figure; painter!: K.Figure; cassius!: K.Figure;
  diver!: ReturnType<typeof K.diver>;
  studio!: ReturnType<typeof K.studio>;
  gate!: THREE.Group;
  spots: Spot[] = [];
  obstacles: { x: number; z: number; r: number }[] = [];
  private pickables: THREE.Object3D[] = [];
  private ground!: THREE.Mesh;
  private signs: THREE.Object3D[] = [];
  private flames: THREE.Sprite[] = [];
  private seaweeds: THREE.Object3D[] = [];
  private mist: THREE.Mesh[] = [];
  private ripples!: THREE.InstancedMesh;
  private rippleState: { x: number; z: number; t: number }[] = [];
  private rain!: THREE.LineSegments; private rainMat!: THREE.ShaderMaterial;
  private hemi!: THREE.HemisphereLight; private moon!: THREE.DirectionalLight;
  private puddles: THREE.Mesh[] = [];
  private lampPosts: THREE.Group[] = [];
  private beamPool!: THREE.Mesh;
  private skyStairOpen = false; private skyStair!: THREE.Group;
  private lampsShown = -1;
  private camPos = new THREE.Vector3(); private camLook = new THREE.Vector3();
  quality: 'low' | 'medium' | 'high' = 'medium';
  private built = false;

  constructor(D: DeepAPI) {
    this.D = D;
    this.renderer = getGL().renderer;
  }
  show(on: boolean) { showGL(on); }

  build(s: GameState) {
    if (this.built) return;
    this.built = true;
    const S = this.scene, R = mulberry32(1414);
    S.background = new THREE.Color(0x120c1c);
    S.fog = new THREE.FogExp2(0x2a2040, 0.016);
    // reflections for wet stone and brass: a neutral room environment, dimmed
    const pm = new THREE.PMREMGenerator(this.renderer);
    S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    S.environmentIntensity = 0.35;
    // light: violet sky over near-black ground, a cool moon, warm practicals
    this.hemi = new THREE.HemisphereLight(0x6a5a9a, 0x0c0814, 0.9); S.add(this.hemi);
    this.moon = new THREE.DirectionalLight(0xa0a8ff, 0.55); this.moon.position.set(-30, 50, 20);
    if (this.quality !== 'low') { this.moon.castShadow = true; this.moon.shadow.mapSize.set(1024, 1024); const c = this.moon.shadow.camera; c.left = -24; c.right = 24; c.top = 24; c.bottom = -24; c.far = 120; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
    S.add(this.moon);
    // sky dome with a low moon
    const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256; const sg = skyC.getContext('2d')!, gr = sg.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#07050e'); gr.addColorStop(0.45, '#1e1430'); gr.addColorStop(0.62, '#3a2440'); gr.addColorStop(0.7, '#1a1222'); gr.addColorStop(1, '#0a0810');
    sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256); const skyT = new THREE.CanvasTexture(skyC); skyT.colorSpace = THREE.SRGBColorSpace;
    S.add(new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
    const moonD = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex('glow'), color: 0xd8d0ff, fog: false, transparent: true, opacity: 0.8 })); moonD.scale.set(70, 70, 1); moonD.position.set(-180, 120, -300); S.add(moonD);
    // the lagoon: dark, glossy, with a slow swell
    const wg = new THREE.PlaneGeometry(900, 900, 60, 60);
    const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x1a1630, roughness: 0.22, metalness: 0.55, flatShading: true }));
    water.rotation.x = -Math.PI / 2; water.position.y = -0.2; water.receiveShadow = true; water.name = 'water'; S.add(water);
    // the island: a stone slab, its cobbled top, a waterline rim, seaweed hanging at the edge
    const shape = new THREE.Shape(); ISLAND.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.2, bevelSegments: 1 }), K.M.darkStone());
    slab.rotation.x = -Math.PI / 2; slab.position.y = GROUND_Y - 2.4; slab.receiveShadow = true; S.add(slab);
    const cob = K.cobbleMaps();
    const topG = new THREE.ShapeGeometry(shape); const uv = topG.getAttribute('uv') as THREE.BufferAttribute, pp = topG.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 6, pp.getY(i) / 6);
    cob.map.repeat.set(1, 1); cob.rough.repeat.set(1, 1);
    this.ground = new THREE.Mesh(topG, new THREE.MeshStandardMaterial({ map: cob.map, roughnessMap: cob.rough, roughness: 0.55, metalness: 0.18, color: 0xb8b0c8 }));
    this.ground.rotation.x = -Math.PI / 2; this.ground.position.y = GROUND_Y + 0.01; this.ground.receiveShadow = true; this.ground.userData = { kind: 'ground' };
    S.add(this.ground); this.pickables.push(this.ground);
    // the Salt Steps, descending into the water toward the Tide Gate
    for (let k = 0; k < 8; k++) { const st = K.box(7.2, 0.5, 0.95, K.M.darkStone(), 1.5); st.position.set(0, GROUND_Y - 0.25 - k * 0.16, 11.5 + k * 0.85); st.receiveShadow = true; st.userData = { kind: 'ground' }; S.add(st); this.pickables.push(st); }
    for (const x of [-3.9, 3.9]) { const wall = K.box(0.6, 1.1, 8.5, K.M.darkStone()); wall.position.set(x, GROUND_Y - 0.3, 14.6); S.add(wall); }
    // puddles: mirror-dark, catching the beam and the lanterns
    const pudMat = new THREE.MeshStandardMaterial({ color: 0x07060c, roughness: 0.02, metalness: 1, envMapIntensity: 1.6 });
    for (const [x, z, sx, sz] of [[-4, 4, 3.2, 2], [5.5, -3, 2.4, 1.6], [-8.5, -4, 2, 1.4], [2, 7.5, 1.8, 1.2], [9, 5, 2.6, 1.5], [-1.5, -8, 2, 1.1]] as [number, number, number, number][]) {
      const p = new THREE.Mesh(new THREE.CircleGeometry(1, 10), pudMat); p.scale.set(sx, sz, 1); p.rotation.x = -Math.PI / 2; p.position.set(x, GROUND_Y + 0.02, z); p.receiveShadow = true; S.add(p); this.puddles.push(p);
    }
    // seaweed along the waterline
    for (let i = 0; i < 16; i++) { const [x, z] = ISLAND[i % ISLAND.length]; const w = K.seaweed(6, i); w.position.set(x * 0.98, GROUND_Y - 0.2, z * 0.98); S.add(w); this.seaweeds.push(w); }

    // ---- the Lighthouse of Vey, on its plinth at the north end
    this.lh = K.lighthouse(); this.lh.group.position.set(0, GROUND_Y - 2.1 + 0.0, -19.5); S.add(this.lh.group);
    this.obstacles.push({ x: 0, z: -19.5, r: 7.2 });
    this.lh.door.userData = { kind: 'lm', id: 'lighthouse' };
    this.lh.door.traverse((o: THREE.Object3D) => { Object.assign(o.userData, { kind: 'lm', id: 'lighthouse' }); this.pickables.push(o); });
    const lhSign = K.hangingSign('keeper'); lhSign.position.set(2.2, GROUND_Y + 3.9, -14.3); lhSign.rotation.y = 0; S.add(lhSign); this.signs.push(lhSign);
    const c1 = K.candles(5, 3); c1.position.set(-2.1, GROUND_Y + 0.02, -14.2); S.add(c1); this.flames.push(...c1.userData.flames);
    this.spots.push({ id: 'lighthouse', kind: 'lm', pos: new THREE.Vector3(0, GROUND_Y, -13), r: 2.6, label: 'The Lighthouse', obj: this.lh.door });

    // ---- the Painter's Studio, leaning on the east side, facing the plaza
    this.studio = K.studio(); this.studio.group.position.set(13.2, GROUND_Y - 0.9, -1.5); this.studio.group.rotation.y = -Math.PI / 2; S.add(this.studio.group);
    this.obstacles.push({ x: 13.5, z: -1.5, r: 4 });
    this.studio.group.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) { Object.assign(o.userData, { kind: 'lm', id: 'studio' }); this.pickables.push(o); } });
    const stSign = K.hangingSign('studio'); stSign.position.set(10, GROUND_Y + 4.2, -4.2); stSign.rotation.y = -Math.PI / 2; S.add(stSign); this.signs.push(stSign);
    const c2 = K.candles(3, 7); c2.position.set(9.9, GROUND_Y + 1.4, -2.6); S.add(c2); this.flames.push(...c2.userData.flames);
    const studioLight = new THREE.PointLight(0xffa060, 18, 14, 1.6); studioLight.position.set(8.8, GROUND_Y + 3, -2.5); S.add(studioLight);
    this.spots.push({ id: 'studio', kind: 'lm', pos: new THREE.Vector3(9.2, GROUND_Y, 0.3), r: 2.4, label: 'The Painter’s Studio' });

    // ---- the west terrace: a row of narrow drowned houses
    const houses: K.FacadeOpts[] = [
      { w: 4.6, d: 5, storeys: 3, roof: 'gable', seed: 1, lit: 0, door: 0, balcony: true, tilt: 0.02 },
      { w: 3.6, d: 5, storeys: 4, roof: 'spire', seed: 2, lit: 0, tilt: -0.025 },
      { w: 5, d: 5, storeys: 2, roof: 'gable', seed: 3, lit: 0, door: 1 },
    ];
    let zz = -9.5;
    houses.forEach((o, i) => { const hse = K.facadeHouse(o); hse.position.set(-16.2, GROUND_Y - 0.9, zz + o.w / 2); hse.rotation.y = Math.PI / 2; S.add(hse); this.obstacles.push({ x: -16.2, z: zz + o.w / 2, r: o.w / 2 + 0.6 }); zz += o.w + 0.3; void i; });
    // a back row and the north-west houses behind the Lighthouse, for depth
    for (let i = 0; i < 5; i++) { const hse = K.facadeHouse({ w: 4 + R() * 2, d: 5, storeys: 3 + (i % 2), roof: i % 2 ? 'spire' : 'gable', seed: 10 + i, lit: 0, tilt: (R() - 0.5) * 0.05 }); hse.position.set(-22 - (i % 2) * 6, -0.9, -18 + i * 7); hse.rotation.y = Math.PI / 2; S.add(hse); }
    for (let i = 0; i < 4; i++) { const hse = K.facadeHouse({ w: 4.5, d: 5, storeys: 3, roof: i % 2 ? 'gable' : 'spire', seed: 20 + i, lit: 0, tilt: (R() - 0.5) * 0.05 }); hse.position.set(20 + (i % 2) * 5, -0.9, -16 + i * 9); hse.rotation.y = -Math.PI / 2; S.add(hse); }
    // the far drowned city, standing in the lagoon all around (glimpses of districts not yet reachable)
    S.add(K.distantCity(this.quality === 'low' ? 26 : 48, 60, 170, 7));

    // ---- the Tide Gate, in the water at the foot of the Salt Steps
    this.gate = K.tideGate(); this.gate.position.set(0, -0.4, 21.6); S.add(this.gate);
    this.spots.push({ id: 'tidegate', kind: 'lm', pos: new THREE.Vector3(0, GROUND_Y, 16.8), r: 2.2, label: 'The Tide Gate — down into the Deep' });
    this.gate.traverse((o: THREE.Object3D) => { Object.assign(o.userData, { kind: 'lm', id: 'tidegate' }); this.pickables.push(o); });

    // ---- the Sky Stair, rising from the north-east corner into a cloud bank
    this.skyStair = K.skyStair(false); this.skyStair.position.set(12.4, GROUND_Y, -10.6); S.add(this.skyStair); this.obstacles.push({ x: 12.4, z: -10.6, r: 2.2 });
    this.spots.push({ id: 'skystair', kind: 'lm', pos: new THREE.Vector3(10.4, GROUND_Y, -8.6), r: 2.2, label: 'The Sky Stair' });

    // ---- the street kit: lamp posts, bollards, clutter, a note under a stone
    for (const [x, z, rot] of [[-6.5, -10.5, 0], [6.5, -10.5, Math.PI], [-11, 4, 0.5], [7, 9.5, Math.PI + 0.4], [-3.9, 10.6, -0.3], [3.9, 10.6, Math.PI + 0.3]] as [number, number, number][]) {
      const p = K.lampPost(false); p.position.set(x, GROUND_Y, z); p.rotation.y = rot; S.add(p); this.lampPosts.push(p); this.obstacles.push({ x, z, r: 0.4 });
    }
    for (const [x, z] of [[-12, 7.5], [11.5, 7.4], [-14, -6], [14.2, 5]] as [number, number][]) { const b = K.bollard(); b.position.set(x, GROUND_Y, z); S.add(b); }
    const cr = K.crate(); cr.position.set(-12.6, GROUND_Y, -1.5); cr.rotation.y = 0.3; S.add(cr); const cr2 = K.crate(); cr2.position.set(-12.2, GROUND_Y + 0.8, -1.2); cr2.rotation.y = 0.9; cr2.scale.setScalar(0.8); S.add(cr2);
    const br = K.barrel(); br.position.set(-11.4, GROUND_Y, -2.8); S.add(br); const rc = K.ropeCoil(); rc.position.set(2.6, GROUND_Y - 0.48, 13.8); S.add(rc);
    this.obstacles.push({ x: -12.3, z: -1.8, r: 1.2 });
    const note = new THREE.Group(); const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), K.M.darkStone()); stone.scale.y = 0.6; note.add(stone); const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ color: 0xf0e6d0, emissive: 0x3a2a20, emissiveIntensity: 0.3, side: THREE.DoubleSide })); paper.rotation.set(-Math.PI / 2, 0, 0.4); paper.position.set(0.12, -0.05, 0.05); note.add(paper);
    const ng = new THREE.Sprite(K.M.glow(0xff8aa0, 0.5)); ng.scale.set(1.2, 1.2, 1); ng.name = 'noteglow'; note.add(ng);
    note.position.set(1.8, GROUND_Y + 0.1, 9.6); S.add(note); note.name = 'note';
    this.spots.push({ id: 'note', kind: 'lm', pos: new THREE.Vector3(1.8, GROUND_Y, 9.6), r: 1.4, label: 'A note under a stone', obj: note });

    // ---- people (the Character Kit)
    this.wren = K.figure({ coat: 0x1e1a2a, skin: 0xe9ddd2, hair: 0x100c14, accent: 0xffb35a, height: 1.62, coatShape: 'long', hairStyle: 'bob', cape: true, lantern: true });
    this.wren.group.position.set(-2.8, GROUND_Y, -11.8); this.wren.group.rotation.y = 0.5; S.add(this.wren.group);
    this.spots.push({ id: 'wren', kind: 'npc', pos: this.wren.group.position, r: 1.6, label: 'Wren Vane', obj: this.wren.group });
    const wl = new THREE.PointLight(0xffb35a, this.quality === 'low' ? 0 : 6, 8, 1.8); this.wren.parts.lantern!.add(wl);
    this.painter = K.figure({ coat: 0x2a1420, skin: 0xd0c0d0, hair: 0x0a0608, accent: 0xe86aa0, height: 1.92, coatShape: 'robe', hairStyle: 'none', hat: 'wide', brush: true, smudge: true });
    this.painter.group.position.set(9.4, GROUND_Y, 1.8); this.painter.group.rotation.y = -1.2; S.add(this.painter.group);
    this.spots.push({ id: 'painter', kind: 'npc', pos: this.painter.group.position, r: 1.5, label: 'The Painter', obj: this.painter.group });
    this.cassius = K.figure({ coat: 0x22262e, skin: 0xd8c8b8, hair: 0xc8c2b8, accent: 0x9fb4ff, height: 1.86, coatShape: 'suit', hairStyle: 'swept', scarf: 0x7a1f2a, helmetUnderArm: true });
    this.cassius.group.position.set(-2.6, GROUND_Y, 9.8); this.cassius.group.rotation.y = 0.4; S.add(this.cassius.group);
    this.spots.push({ id: 'cassius', kind: 'npc', pos: this.cassius.group.position, r: 1.5, label: 'Cassius Thorne', obj: this.cassius.group });
    for (const f of [this.wren, this.painter, this.cassius]) f.group.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) this.pickables.push(o); });
    this.wren.group.traverse((o: THREE.Object3D) => Object.assign(o.userData, { kind: 'npc', id: 'wren' }));
    this.painter.group.traverse((o: THREE.Object3D) => Object.assign(o.userData, { kind: 'npc', id: 'painter' }));
    this.cassius.group.traverse((o: THREE.Object3D) => Object.assign(o.userData, { kind: 'npc', id: 'cassius' }));
    // the Diver
    this.diver = K.diver(); S.add(this.diver.group);

    // ---- weather: rain (one shader-driven buffer), splash ripples in puddles, drifting mist
    this.buildRain();
    const ripMat = new THREE.MeshBasicMaterial({ map: K.softTex('ripple'), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xb0a8d8 });
    this.ripples = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ripMat, 40); this.ripples.frustumCulled = false; S.add(this.ripples);
    for (let i = 0; i < 40; i++) this.rippleState.push({ x: 0, z: 0, t: R() });
    const mistMat = new THREE.MeshBasicMaterial({ map: K.softTex('mist'), color: 0x8a80b0, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
    const nm = this.quality === 'low' ? 2 : this.quality === 'high' ? 5 : 3;
    for (let i = 0; i < nm; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), mistMat); m.position.set((R() - 0.5) * 30, 1.5 + i * 0.8, -6 + i * 7); m.userData.speed = 0.8 + R() * 1.4; this.mist.push(m); S.add(m); }
    // where the beam touches the plaza: a moving pool of light
    this.beamPool = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ map: K.softTex('glow'), color: 0xfff1c8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.beamPool.rotation.x = -Math.PI / 2; this.beamPool.position.y = GROUND_Y + 0.04; S.add(this.beamPool);
  }

  private buildRain() {
    const n = this.quality === 'low' ? 900 : this.quality === 'high' ? 3200 : 1800;
    const pos = new Float32Array(n * 6), R = mulberry32(99);
    for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 70, y = R() * 40, z = (R() - 0.5) * 70; pos.set([x, y, z, x - 0.06, y - 0.9, z + 0.02], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uA: { value: 1 } },
      vertexShader: `uniform float uT; uniform vec3 uC; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y - uT * 26.0, 40.0) - 2.0; p.x = mod(p.x - uC.x + 35.0, 70.0) - 35.0 + uC.x; p.z = mod(p.z - uC.z + 35.0, 70.0) - 35.0 + uC.z;
        vA = clamp(1.0 - length(p.xz - uC.xz) / 34.0, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uA; varying float vA; void main(){ gl_FragColor = vec4(0.72, 0.72, 0.9, 0.34 * vA * uA); }`,
    });
    this.rain = new THREE.LineSegments(g, this.rainMat); this.rain.frustumCulled = false; this.scene.add(this.rain);
  }

  /** Light the city to match the lamps (the palette is a progress bar). */
  setLamps(lit: number) {
    if (this.lampsShown === lit) return;
    this.lampsShown = lit;
    this.lh.lampMat.forEach((m, i) => { m.emissiveIntensity = i < Math.floor(lit) ? 2.4 : i === 13 ? 0.15 : 0; m.emissive.setHex(i === 13 ? 0xff5a6a : 0xfff1c8); });
    this.lampPosts.forEach((p, i) => {
      const on = i < 1 + Math.floor(lit) * 2;
      const { glass } = p.userData as { glass: THREE.Mesh }; const gm = glass.material as THREE.MeshStandardMaterial;
      gm.emissive.setHex(on ? 0xffb060 : 0x000000); gm.emissiveIntensity = on ? 1.6 : 0; gm.color.setHex(on ? 0xffe0a0 : 0x2a2030);
      let gl = p.userData.glow as THREE.Sprite | null; if (on && !gl) { gl = new THREE.Sprite(K.M.glow(0xffb060, 0.75)); gl.scale.set(2.4, 2.4, 1); gl.position.copy((p.userData.head as THREE.Object3D).position); p.add(gl); p.userData.glow = gl; }
      if (gl) gl.visible = on;
      if (on && i < 3 && this.quality !== 'low' && !p.userData.light) { const L = new THREE.PointLight(0xffa050, 10, 10, 1.8); L.position.copy((p.userData.head as THREE.Object3D).position); p.add(L); p.userData.light = L; }
    });
    this.hemi.color.setHex(lit >= 1 ? 0x7a6aa8 : 0x6a5a9a);
    const fogCol = new THREE.Color(0x2a2040).lerp(new THREE.Color(0x3a2a3a), Math.min(1, lit / 6));
    (this.scene.fog as THREE.FogExp2).color.copy(fogCol);
    const open = lit >= 1;
    if (open !== this.skyStairOpen) { this.skyStairOpen = open; this.scene.remove(this.skyStair); this.skyStair = K.skyStair(open); this.skyStair.position.set(12.4, GROUND_Y, -10.6); this.scene.add(this.skyStair); }
  }

  /** Can the Diver stand here? */
  walkable(x: number, z: number) {
    if (!inPoly(x, z, ISLAND)) return false;
    for (const o of this.obstacles) if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return false;
    return true;
  }

  pick(cx: number, cy: number): { kind: 'npc' | 'lm' | 'ground'; id?: string; point?: THREE.Vector3 } | null {
    const v = new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.camera);
    for (const h of rc.intersectObjects(this.pickables, false)) {
      const u = h.object.userData as { kind?: string; id?: string };
      if (u.kind === 'npc' || u.kind === 'lm') return { kind: u.kind, id: u.id };
      if (u.kind === 'ground') return { kind: 'ground', point: h.point };
    }
    return null;
  }
  /** Screen position (virtual view units) of a world point, for labels. */
  project(p: THREE.Vector3): { x: number; y: number; vis: boolean } {
    const q = p.clone().project(this.camera), V = this.D.V;
    return { x: (q.x * 0.5 + 0.5) * V.w, y: (-q.y * 0.5 + 0.5) * V.h, vis: q.z < 1 && q.z > -1 };
  }

  /** Animate and draw one frame. */
  render(o: { camMode?: 'talk' | 'kindle'; t: number; dt: number; lit: number; px: number; pz: number; heading: number; walk: number; moving: boolean; look: THREE.Vector3 | null; camHigh: number; flash: number; stage: number; noteRead: boolean; npcs: { wren: boolean; painter: boolean; cassius: boolean }; face?: Record<string, THREE.Vector3> }) {
    const aspect = sizeGL(this.quality);
    if (this.camera.aspect !== aspect) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
    const t = o.t;
    this.setLamps(o.lit);
    // --- the Lighthouse: the beam turns (and stutters while only the last lamp burns)
    const steady = o.lit >= 1 ? 1 : (Math.sin(t * 5.3) * Math.sin(t * 1.7 + 1) > -0.2 ? 1 : 0.2);
    this.lh.beam.rotation.y = t * (Math.PI * 2 / 12);
    const bm = (this.lh.beam.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    bm.opacity = (0.1 + Math.min(1, o.lit / 6) * 0.22) * steady;
    this.lh.light.intensity = (90 + o.lit * 50) * steady;
    (this.lh.lantern.material as THREE.MeshStandardMaterial).emissiveIntensity = (0.45 + o.lit * 0.18) * steady;
    const halo = this.lh.group.getObjectByName('halo') as THREE.Sprite; (halo.material as THREE.SpriteMaterial).opacity = (0.55 + Math.min(0.4, o.lit * 0.1)) * steady;
    const vane = this.lh.group.getObjectByName('vane'); if (vane) vane.rotation.y = Math.sin(t * 0.3) * 0.8;
    // the pool of light where the beam sweeps across the plaza
    const ba = this.lh.beam.rotation.y, bd = 9 + Math.abs(Math.sin(t * 0.21)) * 6;
    this.beamPool.position.set(Math.cos(ba) * bd, GROUND_Y + 0.04, -19.5 + Math.abs(Math.sin(ba)) * bd);
    this.beamPool.scale.setScalar(4.5); (this.beamPool.material as THREE.MeshBasicMaterial).opacity = 0.18 * steady * (0.5 + Math.min(1, o.lit / 4) * 0.5);
    // --- lightning: the whole sky, for a heartbeat
    this.hemi.intensity = 0.9 + o.flash * 2.5; this.moon.intensity = 0.55 + o.flash * 1.6;
    // --- ambient motion: signs swing, candles flicker, seaweed sways, mist drifts
    this.signs.forEach((sg, i) => { const sw = sg.userData.swing as THREE.Object3D; sw.rotation.x = Math.sin(t * 1.3 + i) * 0.12 + Math.sin(t * 3.1 + i) * 0.03; });
    this.flames.forEach((f, i) => { const k = 0.75 + 0.25 * Math.sin(t * 11 + i * 2.3) * Math.sin(t * 7.3 + i); f.scale.set(0.22 * k, 0.36 * k, 1); (f.material as THREE.SpriteMaterial).opacity = 0.7 + 0.3 * k; });
    this.seaweeds.forEach((w, i) => w.children.forEach((c, k) => { c.rotation.x = Math.sin(t * 1.1 + i + k) * 0.25; }));
    this.mist.forEach((m) => { m.position.x += (m.userData.speed as number) * o.dt; if (m.position.x > 40) m.position.x = -40; m.lookAt(this.camera.position.x, m.position.y, this.camera.position.z); });
    (this.gate.userData.portal as THREE.Mesh).rotation.z = Math.sin(t * 0.4) * 0.02;
    ((this.gate.userData.portal as THREE.Mesh).material as THREE.MeshBasicMaterial).map!.rotation = t * 0.2;
    ((this.gate.userData.portal as THREE.Mesh).material as THREE.MeshBasicMaterial).map!.center.set(0.5, 0.5);
    const water = this.scene.getObjectByName('water') as THREE.Mesh; water.position.y = -0.2 + Math.sin(t * 0.6) * 0.05;
    const note = this.scene.getObjectByName('note')!; const ng = note.getObjectByName('noteglow') as THREE.Sprite; ng.visible = !o.noteRead; (ng.material as THREE.SpriteMaterial).opacity = 0.35 + 0.25 * Math.sin(t * 3);
    // --- rain ripples in the puddles
    const m4 = new THREE.Matrix4();
    this.rippleState.forEach((r, i) => {
      r.t += o.dt * 1.4;
      if (r.t > 1) { r.t = 0; const p = this.puddles[i % this.puddles.length]; const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.85; r.x = p.position.x + Math.cos(a) * d * p.scale.x; r.z = p.position.z + Math.sin(a) * d * p.scale.y; }
      const sc = 0.1 + r.t * 0.7; m4.makeScale(sc, 1, sc).setPosition(r.x, GROUND_Y + 0.05, r.z); this.ripples.setMatrixAt(i, m4);
    });
    this.ripples.instanceMatrix.needsUpdate = true; (this.ripples.material as THREE.MeshBasicMaterial).opacity = 0.45;
    // --- people breathe, look, and swing their lanterns
    const lookAt = (f: K.Figure, target: THREE.Vector3, base: number) => { const p = f.group.position; const want = Math.atan2(target.x - p.x, target.z - p.z); const d = Math.hypot(target.x - p.x, target.z - p.z); f.group.rotation.y += (((d < 7 ? want : base) - f.group.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, o.dt * 3); };
    const me = new THREE.Vector3(o.px, GROUND_Y, o.pz);
    for (const [f, base, i] of [[this.wren, 0.5, 0], [this.painter, -1.2, 1], [this.cassius, 0.4, 2]] as [K.Figure, number, number][]) {
      f.parts.coat.scale.y = 1 + Math.sin(t * 1.4 + i) * 0.012; f.parts.head.rotation.z = Math.sin(t * 0.7 + i) * 0.05;
      f.parts.armL.rotation.x = Math.sin(t * 1.1 + i) * 0.05; lookAt(f, me, base);
    }
    this.wren.group.visible = o.npcs.wren; this.painter.group.visible = o.npcs.painter; this.cassius.group.visible = o.npcs.cassius;
    if (this.wren.parts.lantern) { this.wren.parts.lantern.rotation.z = Math.sin(t * 1.6) * 0.12; const k = 0.8 + 0.2 * Math.sin(t * 13) * Math.sin(t * 7); this.wren.parts.flame!.scale.set(0.9 * k, 0.9 * k, 1); }
    // --- the Diver
    const dv = this.diver;
    dv.group.position.set(o.px, groundY(o.px, o.pz), o.pz); dv.group.rotation.y = o.heading;
    const sw = o.moving ? Math.sin(o.walk) * 0.6 : 0;
    dv.parts.legL.rotation.x = sw; dv.parts.legR.rotation.x = -sw; dv.parts.armL.rotation.x = -sw * 0.7; dv.parts.armR.rotation.x = sw * 0.7;
    dv.parts.body.position.y = o.moving ? Math.abs(Math.cos(o.walk)) * 0.05 : Math.sin(t * 1.6) * 0.01;
    dv.parts.fish.position.set(Math.sin(t * 0.9) * 0.05, Math.sin(t * 1.7) * 0.03, 0); dv.parts.fish.rotation.y = Math.PI / 2 + Math.sin(t * 0.9) * 0.4;
    // --- camera: third person, follows automatically; looks up toward the Lighthouse near it
    const nearLH = Math.max(0, 1 - Math.hypot(o.px, o.pz + 19.5) / 18);
    const high = Math.max(o.camHigh, 0);
    const onSteps = Math.max(0, Math.min(1, (o.pz - 8) / 6));
    const want = new THREE.Vector3(o.px * 0.85, 4.6 + nearLH * 1.5 + onSteps * 2.5 + high * 16, Math.min(o.pz + 10.5 - nearLH * 1.5, 19) - onSteps * 1.5 + high * 22);
    const look = o.look ? o.look.clone() : new THREE.Vector3(o.px, 1.6 + nearLH * 6, o.pz - 4 - nearLH * 4);
    if (high > 0) look.lerp(new THREE.Vector3(0, 14, -12), high);
    if (o.camMode === 'talk' && o.look) want.set(o.look.x + 1.4, 2.3, o.look.z + 3.9);
    if (o.camMode === 'kindle') want.set(-9, 6, 0);
    if (this.camPos.lengthSq() === 0) { this.camPos.copy(want); this.camLook.copy(look); }
    this.camPos.lerp(want, Math.min(1, o.dt * 3)); this.camLook.lerp(look, Math.min(1, o.dt * 3.5));
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
    this.rainMat.uniforms.uT.value = t; this.rainMat.uniforms.uC.value.copy(this.camPos);
    this.renderer.render(this.scene, this.camera);
  }
  snapCamera() { this.camPos.set(0, 0, 0); }
}

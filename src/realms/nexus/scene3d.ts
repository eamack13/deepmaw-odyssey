// The Nexus in 3D (spec 2.5, M4). The same promenade as the 2D view, bent into a ring around the Lighthouse:
// position x along the promenade becomes an angle on the ring. The facades and the people are the very same
// 2D paintings, captured once into textures and stood up in a low-poly, rain-soaked, candle-lit city
// ("the same landmarks and NPCs in both"). Camera: third-person, follows automatically (Ocarina-style),
// no mouse-look needed. Few draw calls: the skyline is one instanced mesh; rain is one shader-driven mesh.
import * as THREE from 'three';
import type { DeepAPI } from '../deep/types';
import type { CharId, GameState } from '../../state/gamestate';
import { LANDMARKS, LIGHTHOUSE_X, NEXUS_WIDTH, npcPlacements, isOpen, type Landmark } from './layout';
import { drawLandmark, litFraction, type Scene2D } from './draw';
import { drawDiver, drawPerson } from './people';
import { CHARS } from '../../story/characters';
import { mulberry32 } from '../../engine/rng';

export const RING_R = 46; // street radius
const SPAN = 0.9; // the promenade covers 90% of the circle; the gap opens onto the sea
const PX = (2 * Math.PI * RING_R * SPAN) / NEXUS_WIDTH; // world units per promenade pixel (~0.04)
export const angleOf = (x: number) => -Math.PI / 2 + (x / NEXUS_WIDTH) * Math.PI * 2 * SPAN + Math.PI * (1 - SPAN);
export const xOfAngle = (a: number) => {
  let k = (a + Math.PI / 2 - Math.PI * (1 - SPAN)) / (Math.PI * 2 * SPAN);
  k = ((k % (1 / SPAN)) + 1 / SPAN) % (1 / SPAN);
  return k * NEXUS_WIDTH;
};
const ringPos = (x: number, r: number, y = 0) => { const a = angleOf(x); return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); };

export interface Pick { kind: 'npc' | 'lm' | 'ground'; id?: string; x: number }

export class Nexus3D {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.3, 600);
  private D: DeepAPI;
  private raycaster = new THREE.Raycaster();
  private pickables: THREE.Object3D[] = [];
  private facades = new Map<string, { mesh: THREE.Mesh; open: boolean; tex: THREE.CanvasTexture }>();
  private npcs = new Map<string, THREE.Sprite>();
  private diverTex: { face: number; tex: THREE.CanvasTexture }[] = [];
  private diver!: THREE.Sprite;
  private beam!: THREE.Mesh;
  private lamp!: THREE.PointLight;
  private lampGlow!: THREE.Mesh;
  private windows!: THREE.MeshBasicMaterial;
  private rain!: THREE.LineSegments;
  private rainMat!: THREE.ShaderMaterial;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private camA = 0; // the camera's angle around the ring (damped, so it swings smoothly)
  private builtFor = '';
  quality: 'low' | 'medium' | 'high' = 'medium';
  private litShown = -1;
  private morphShown = -1;

  constructor(D: DeepAPI) {
    this.D = D;
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'gl';
    this.canvas.style.cssText = 'display:none;position:fixed;inset:0;width:100vw;height:100vh;';
    document.body.insertBefore(this.canvas, document.body.firstChild);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene.fog = new THREE.FogExp2(0x1a1428, 0.012);
    this.scene.background = new THREE.Color(0x120e1e);
  }

  show(on: boolean) { this.canvas.style.display = on ? 'block' : 'none'; }

  /** Build (or rebuild, when lamps change what's open) the city. */
  build(s: GameState) {
    const key = `${s.odyssey.lampsLit}`;
    if (this.builtFor === key) return;
    this.builtFor = key;
    const S = this.scene;
    while (S.children.length) S.remove(S.children[0]);
    this.pickables = []; this.facades.clear(); this.npcs.clear();
    const R = mulberry32(2026);
    // light
    S.add(new THREE.HemisphereLight(0x6a5a9a, 0x140e1e, 1.15));
    const moon = new THREE.DirectionalLight(0x9aa0e0, 0.5); moon.position.set(-40, 80, -30); S.add(moon);
    // the sky: a dome with a gradient and a low moon
    const skyGeo = new THREE.SphereGeometry(400, 24, 12);
    const skyTex = gradientTexture(['#0e0a1a', '#2a1a3a', '#4a2a4a']);
    S.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })));
    const moonM = new THREE.Mesh(new THREE.CircleGeometry(9, 24), new THREE.MeshBasicMaterial({ color: 0xd8d0f0, fog: false, transparent: true, opacity: 0.7 }));
    moonM.position.set(150, 120, -260); moonM.lookAt(0, 0, 0); S.add(moonM);
    // the drowned water everywhere
    const water = new THREE.Mesh(new THREE.CircleGeometry(420, 48), new THREE.MeshStandardMaterial({ color: 0x0c0a18, roughness: 0.18, metalness: 0.75 }));
    water.rotation.x = -Math.PI / 2; water.position.y = -0.6; S.add(water);
    // the street: a ring of wet cobbles (with the gap open to the sea), and a low wall on the lagoon side
    const a0 = angleOf(0), a1 = angleOf(NEXUS_WIDTH);
    const street = new THREE.Mesh(new THREE.RingGeometry(RING_R - 6, RING_R + 7, 96, 1, a0, a1 - a0), new THREE.MeshStandardMaterial({ color: 0x2a2434, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }));
    street.rotation.x = Math.PI / 2; street.position.y = 0; street.scale.set(1, 1, 1); street.userData = { kind: 'ground' };
    // RingGeometry lies in XY with angle measured from +X toward +Y; rotating by +90° about X maps +Y to +Z, matching angleOf
    S.add(street); this.pickables.push(street);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(RING_R - 6, RING_R - 6, 1.1, 96, 1, true, Math.PI / 2 - a1, a1 - a0), new THREE.MeshStandardMaterial({ color: 0x3a3244, roughness: 0.8, side: THREE.DoubleSide }));
    wall.position.y = 0.2; S.add(wall);
    // the Lighthouse on its island in the lagoon
    const lit = s.odyssey.lampsLit;
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(14, 17, 2, 20), new THREE.MeshStandardMaterial({ color: 0x2a2632, roughness: 0.9 })); isl.position.y = -0.4; S.add(isl);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x6a6070, roughness: 0.7, emissive: 0x241c30, emissiveIntensity: 1 });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 7, 44, 16), towerMat); tower.position.y = 22; tower.userData = { kind: 'lm', id: 'lighthouse', x: LIGHTHOUSE_X }; S.add(tower); this.pickables.push(tower);
    for (let i = 0; i < 4; i++) { const band = new THREE.Mesh(new THREE.CylinderGeometry(6.6 - i * 0.65, 6.8 - i * 0.65, 1, 16), new THREE.MeshStandardMaterial({ color: 0x2a2432 })); band.position.y = 6 + i * 10; S.add(band); }
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.8, 16), new THREE.MeshStandardMaterial({ color: 0x1a1620 })); gallery.position.y = 44.4; S.add(gallery);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffc070, emissiveIntensity: 0.4 + lit * 0.25, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); lantern.position.y = 47.6; S.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.4, 4, 12), new THREE.MeshStandardMaterial({ color: 0x1a1620 })); cap.position.y = 52; S.add(cap);
    this.lampGlow = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.6 + lit * 0.03 })); this.lampGlow.position.y = 47.6; S.add(this.lampGlow);
    this.lamp = new THREE.PointLight(0xffc070, 400 + lit * 220, 160, 1.6); this.lamp.position.y = 47; S.add(this.lamp);
    // the beam: a long additive cone that sweeps the city
    const beamGeo = new THREE.ConeGeometry(9, 160, 20, 1, true); beamGeo.translate(0, -80, 0); beamGeo.rotateZ(Math.PI / 2);
    this.beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.05 + lit * 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.beam.position.y = 47.6; this.beam.rotation.z = -0.12; S.add(this.beam);
    // the skyline behind the facades: one instanced mesh of tall gothic houses with lit windows
    this.windows = new THREE.MeshBasicMaterial({ map: windowTexture(litFraction(lit)), fog: true });
    const houseGeo = new THREE.BoxGeometry(1, 1, 1); houseGeo.translate(0, 0.5, 0);
    const N = this.quality === 'low' ? 70 : 130;
    const houses = new THREE.InstancedMesh(houseGeo, [new THREE.MeshStandardMaterial({ color: 0x2a2236, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0x2a2236 }), new THREE.MeshStandardMaterial({ color: 0x1e1828 }), new THREE.MeshStandardMaterial({ color: 0x1e1828 }), this.windows, this.windows] as unknown as THREE.Material, N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < N; i++) {
      const x = R() * NEXUS_WIDTH, r = RING_R + 16 + R() * 40, h = 10 + R() * 26, w = 5 + R() * 7, d = 5 + R() * 6;
      const p = ringPos(x, r); e.set(0, -angleOf(x) - Math.PI / 2, 0); q.setFromEuler(e);
      m4.compose(p, q, new THREE.Vector3(w, h, d)); houses.setMatrixAt(i, m4);
    }
    S.add(houses);
    // spires and roofs on some of them
    const spireGeo = new THREE.ConeGeometry(1, 1, 4);
    const spires = new THREE.InstancedMesh(spireGeo, new THREE.MeshStandardMaterial({ color: 0x1a1422 }), 40);
    for (let i = 0; i < 40; i++) { const x = R() * NEXUS_WIDTH, r = RING_R + 20 + R() * 34, h = 30 + R() * 18; const p = ringPos(x, r, h); m4.compose(p, q.identity(), new THREE.Vector3(2.5, 8 + R() * 10, 2.5)); spires.setMatrixAt(i, m4); }
    S.add(spires);
    // landmarks: a solid block, a gothic roof, and the 2D facade painting on the front
    for (const l of LANDMARKS) {
      if (l.kind === 'lighthouse' || l.kind === 'steps') continue;
      this.addLandmark(s, l);
    }
    // lamp posts along the street, with a few real lights (the rest glow)
    const postGeo = new THREE.CylinderGeometry(0.12, 0.16, 5, 6); postGeo.translate(0, 2.5, 0);
    const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: 0x1a1620 }), 24);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc070 }), 24);
    for (let i = 0; i < 24; i++) {
      const x = (i + 0.5) * (NEXUS_WIDTH / 24), p = ringPos(x, RING_R - 5.2);
      m4.compose(p, q.identity(), new THREE.Vector3(1, 1, 1)); posts.setMatrixAt(i, m4);
      const on = i / 24 < 0.25 + lit * 0.07;
      m4.compose(ringPos(x, RING_R - 5.2, 5.2), q.identity(), new THREE.Vector3(on ? 1 : 0.6, on ? 1 : 0.6, on ? 1 : 0.6)); bulbs.setMatrixAt(i, m4);
      bulbs.setColorAt(i, new THREE.Color(on ? 0xffc070 : 0x3a3040));
      if (on && i % 6 === 0 && this.quality !== 'low') { const pl = new THREE.PointLight(0xffb060, 40, 22, 1.5); pl.position.copy(ringPos(x, RING_R - 5.2, 5)); S.add(pl); }
    }
    S.add(posts, bulbs);
    // people
    for (const n of npcPlacements(s)) this.addNpc(n.id, n.x);
    // the Diver
    this.diverTex = [];
    this.diver = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.1 }));
    this.diver.center.set(0.5, 0.02);
    S.add(this.diver);
    this.morphShown = -1;
    // rain
    this.buildRain();
    this.litShown = lit;
  }

  private addLandmark(s: GameState, l: Landmark) {
    const S = this.scene, open = isOpen(s, l);
    const w = Math.max(3, l.w * PX), h = Math.max(2, l.h * PX), d = Math.max(2, w * 0.7);
    const a = angleOf(l.x), back = RING_R + 8.2 + d / 2;
    const grp = new THREE.Group();
    grp.position.copy(ringPos(l.x, back)); grp.rotation.y = -a - Math.PI / 2;
    if (l.kind !== 'note' && l.kind !== 'plaque' && l.kind !== 'board' && l.kind !== 'tidegate' && l.kind !== 'well' && l.kind !== 'skystair') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h * 0.9, d), new THREE.MeshStandardMaterial({ color: 0x2c2638, roughness: 0.85 }));
      body.position.y = h * 0.45; grp.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, h * 0.45, 4), new THREE.MeshStandardMaterial({ color: 0x1a1622, roughness: 0.9 }));
      roof.position.y = h * 0.9 + h * 0.2; roof.rotation.y = Math.PI / 4; grp.add(roof);
    }
    // the facade painting
    const tex = this.capture(s, l);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(tex.image.width * PX, tex.image.height * PX), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.08, roughness: 0.8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: open ? 0.25 : 0.12 }));
    fm.position.set(0, (tex.image.height * PX) / 2 - 0.35, d / 2 + 0.06);
    fm.userData = { kind: 'lm', id: l.id, x: l.x };
    grp.add(fm); this.pickables.push(fm);
    if (l.kind === 'skystair') { // a spiral of steps climbing into a cloud
      for (let i = 0; i < 28; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 1), new THREE.MeshStandardMaterial({ color: open ? 0xd8d0e8 : 0x4a4458 })); const ang = i * 0.5; st.position.set(Math.cos(ang) * 1.8, i * 0.8, Math.sin(ang) * 1.8 - 1); st.rotation.y = -ang; grp.add(st); }
      const cl = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshStandardMaterial({ color: open ? 0xf4f0ff : 0x5a5468, emissive: open ? 0xffe8b0 : 0x000000, emissiveIntensity: 0.4 })); cl.scale.y = 0.45; cl.position.y = 23; grp.add(cl);
    }
    S.add(grp);
    this.facades.set(l.id, { mesh: fm, open, tex });
  }

  /** Paint a 2D landmark on the main canvas (it's redrawn every frame anyway) and lift it into a texture. */
  private capture(s: GameState, l: Landmark): THREE.CanvasTexture {
    const D = this.D, ctx = D.ctx, cv = D.cv;
    const pad = 60, W = Math.min(cv.width, Math.ceil(l.w + pad * 2)), H = Math.min(cv.height, Math.ceil(l.h + pad + 30));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.translate(W / 2 - l.x, 0);
    const c: Scene2D = { D, s, t: 1, camX: 0, lift: 0, gy: H - 30, lit: s.odyssey.lampsLit, flash: 0, quality: 1 };
    try { drawLandmark(c, l, false); } catch { /* a landmark that can't draw just stays a block */ }
    ctx.restore();
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    out.getContext('2d')!.drawImage(cv, 0, 0, W, H, 0, 0, W, H);
    const tex = new THREE.CanvasTexture(out); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return tex;
  }
  private spriteOf(draw: () => void, W: number, H: number): THREE.CanvasTexture {
    const D = this.D, ctx = D.ctx, cv = D.cv;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.translate(W / 2, H - 4); draw(); ctx.restore();
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    out.getContext('2d')!.drawImage(cv, 0, 0, W, H, 0, 0, W, H);
    const tex = new THREE.CanvasTexture(out); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  private addNpc(id: CharId, x: number) {
    const D = this.D;
    const tex = this.spriteOf(() => drawPerson(D, CHARS[id], 0, 0, { face: 1, t: 0.6, scale: 1.4 }), 120, 190);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.1 }));
    sp.center.set(0.5, 0.02); sp.scale.set(120 * PX * 1.0, 190 * PX * 1.0, 1);
    sp.position.copy(ringPos(x, RING_R + 2.5, 0.02));
    sp.userData = { kind: 'npc', id, x };
    this.scene.add(sp); this.pickables.push(sp); this.npcs.set(id, sp);
  }
  private diverFrames(s: GameState) {
    const D = this.D, morph = s.sky.morphSeen;
    if (this.morphShown === morph && this.diverTex.length) return;
    this.morphShown = morph;
    this.diverTex = [];
    for (const face of [1, -1]) for (let k = 0; k < 4; k++) {
      const tex = this.spriteOf(() => drawDiver(D, 0, 0, { face, walk: k * (Math.PI / 2), moving: k > 0, form: s.deep.form, t: 0.4, scale: 1.4, lantern: !!s.odyssey.flags.cos_lantern, morph }), 110, 180);
      this.diverTex.push({ face, tex });
    }
  }

  private buildRain() {
    const n = this.quality === 'low' ? 1200 : this.quality === 'high' ? 5000 : 2600;
    const pos = new Float32Array(n * 6), seed = new Float32Array(n * 2);
    const R = mulberry32(99);
    for (let i = 0; i < n; i++) {
      const x = (R() - 0.5) * 120, y = R() * 60, z = (R() - 0.5) * 120;
      pos.set([x, y, z, x - 0.15, y - 1.6, z], i * 6);
      seed[i * 2] = R(); seed[i * 2 + 1] = R();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() } },
      vertexShader: `uniform float uT; uniform vec3 uC; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y - uT * 38.0, 60.0) - 6.0; p.x = mod(p.x - uC.x + 60.0, 120.0) - 60.0 + uC.x; p.z = mod(p.z - uC.z + 60.0, 120.0) - 60.0 + uC.z;
          vA = clamp(1.0 - length(p.xz - uC.xz) / 60.0, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(0.62, 0.62, 0.82, 0.38 * vA); }`,
    });
    this.rain = new THREE.LineSegments(g, this.rainMat);
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);
  }

  // ---------------------------------------------------------------- per frame
  /** Draw the city. `px` = the Diver's position along the promenade; `focusLH` (0..1) turns the camera to the Lighthouse. */
  render(s: GameState, o: { px: number; face: number; walk: number; moving: boolean; t: number; lit: number; focusLH: number; hot: string | null; npcFace?: Record<string, number> }) {
    const V = this.D.V;
    const pr = this.quality === 'low' ? 0.6 : this.quality === 'high' ? Math.min(2, devicePixelRatio || 1) : Math.min(1.25, devicePixelRatio || 1);
    if (this.renderer.getPixelRatio() !== pr) this.renderer.setPixelRatio(pr);
    const w = innerWidth, h = innerHeight;
    const size = this.renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) { this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    void V;
    this.build(s);
    // npcs follow the story (positions change between chapters)
    for (const n of npcPlacements(s)) { const sp = this.npcs.get(n.id); if (!sp) this.addNpc(n.id, n.x); else if (sp.userData.x !== n.x) { sp.position.copy(ringPos(n.x, RING_R + 2.5, 0.02)); sp.userData.x = n.x; } }
    // the Diver
    this.diverFrames(s);
    const fi = (o.face > 0 ? 0 : 4) + (o.moving ? 1 + (Math.floor(o.walk / (Math.PI / 2)) % 3 + 3) % 3 : 0);
    const dt = this.diverTex[fi]?.tex;
    if (dt && this.diver.material.map !== dt) { this.diver.material.map = dt; this.diver.material.needsUpdate = true; }
    this.diver.scale.set(110 * PX, 180 * PX, 1);
    const dp = ringPos(o.px, RING_R + 0.5, 0.02);
    this.diver.position.copy(dp);
    // highlight the thing you'd interact with
    for (const [id, f] of this.facades) (f.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = (f.open ? 0.25 : 0.12) + (o.hot === id ? 0.35 + 0.15 * Math.sin(o.t * 6) : 0);
    for (const [id, sp] of this.npcs) sp.material.color.setScalar(o.hot === id ? 1.25 : 1);
    // the Lighthouse
    const lit = o.lit;
    this.beam.rotation.y = o.t * 0.35;
    (this.beam.material as THREE.MeshBasicMaterial).opacity = 0.04 + Math.min(14, lit) * 0.025;
    this.lamp.intensity = 300 + lit * 240 + Math.sin(o.t * 9) * 20;
    (this.lampGlow.material as THREE.MeshBasicMaterial).opacity = Math.min(0.95, 0.5 + lit * 0.08);
    // camera: behind the Diver along the street, a little inside the ring, looking ahead and at the Lighthouse
    const aP = angleOf(o.px);
    const targetA = aP - o.face * 0.42;
    if (this.camPos.lengthSq() === 0) this.camA = targetA;
    let dA = targetA - this.camA; while (dA > Math.PI) dA -= Math.PI * 2; while (dA < -Math.PI) dA += Math.PI * 2;
    this.camA += dA * Math.min(1, 0.06 + 0.0);
    // trail the Diver along the curving street: the facades rise on one side, the lagoon and the Lighthouse on the other
    const cr = RING_R - 3.5;
    const want = new THREE.Vector3(Math.cos(this.camA) * cr, 8.5, Math.sin(this.camA) * cr);
    const lookAhead = ringPos(o.px + o.face * 150, RING_R - 1, 4.5);
    const lh = new THREE.Vector3(0, 30, 0);
    const look = lookAhead.clone().lerp(lh, 0.26 + o.focusLH * 0.6);
    const pos = want.clone().lerp(new THREE.Vector3(Math.cos(aP) * (RING_R - 2), 4, Math.sin(aP) * (RING_R - 2)), o.focusLH * 0.85);
    if (o.focusLH > 0) look.lerp(new THREE.Vector3(0, 40, 0), o.focusLH * 0.6);
    if (this.camPos.lengthSq() === 0) { this.camPos.copy(pos); this.camLook.copy(look); }
    this.camPos.lerp(pos, 0.08); this.camLook.lerp(look, 0.1);
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
    // rain follows the camera
    this.rainMat.uniforms.uT.value = o.t; this.rainMat.uniforms.uC.value.copy(this.camPos);
    this.renderer.render(this.scene, this.camera);
  }
  snapCamera() { this.camPos.set(0, 0, 0); }

  /** What's under a click (screen pixels in CSS units)? */
  pick(cx: number, cy: number): Pick | null {
    const v = new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(v, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    for (const h of hits) {
      const u = h.object.userData as { kind: string; id?: string; x?: number };
      if (u.kind === 'npc' || u.kind === 'lm') return { kind: u.kind, id: u.id, x: u.x ?? 0 };
      if (u.kind === 'ground') { const a = Math.atan2(h.point.z, h.point.x); return { kind: 'ground', x: Math.max(140, Math.min(NEXUS_WIDTH - 60, xOfAngle(a))) }; }
    }
    return null;
  }
  /** Where a promenade position at a height (px) appears on screen, in the 2D view's virtual units. */
  project(x: number, heightPx: number, out: 'npc' | 'lm' = 'lm'): { x: number; y: number; vis: boolean } {
    const p = ringPos(x, out === 'npc' ? RING_R + 2.5 : RING_R + 7, heightPx * PX).project(this.camera);
    const V = this.D.V;
    return { x: (p.x * 0.5 + 0.5) * V.w, y: (-p.y * 0.5 + 0.5) * V.h, vis: p.z < 1 && p.z > -1 };
  }
  get lighthouseX() { return LIGHTHOUSE_X; }
}

function gradientTexture(stops: string[]): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128;
  const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 128);
  stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function windowTexture(frac: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d')!, R = mulberry32(7);
  g.fillStyle = '#1e1828'; g.fillRect(0, 0, 64, 128);
  for (let y = 8; y < 120; y += 16) for (let x = 6; x < 60; x += 14) { const on = R() < frac; g.fillStyle = on ? (R() < 0.5 ? '#ffc070' : '#ff9a50') : '#120e1a'; g.fillRect(x, y, 6, 9); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

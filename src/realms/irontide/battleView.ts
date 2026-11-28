// Iron Tide in 3D: mud, rust, smoke and steel under a low grey sky (spec 2.8). Draws a Battle from
// systems/irontide.ts. Low-poly tanks built from boxes and cylinders; no insignia of any kind, anywhere.
import * as THREE from 'three';
import type { DeepAPI } from '../deep/types';
import { getGL, sizeGL } from '../../engine/gl';
import { mulberry32 } from '../../engine/rng';
import { POINTS, FIELD, type Battle, type Kind, type Tank } from '../../systems/irontide';
import { drawPilot } from '../skyward/art';

const std = (color: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.2, flatShading: true, ...o });
const box = (w: number, h: number, d: number, m: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (r1: number, r2: number, h: number, m: THREE.Material, seg = 8) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);

export class BattleView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.5, 900);
  private tanks = new Map<number, THREE.Group>();
  private shellPool: THREE.Mesh[] = [];
  private fx: { m: THREE.Mesh; t: number; dur: number; grow: number }[] = [];
  private smokes = new Map<object, THREE.Mesh>();
  private plane!: THREE.Group;
  private caps: THREE.Mesh[] = [];
  private ground!: THREE.Mesh;
  private raycaster = new THREE.Raycaster();
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private seenEvents = new WeakSet<object>();
  private pilotTex: THREE.CanvasTexture | null = null;
  quality: 'low' | 'medium' | 'high' = 'medium';

  constructor(private D: DeepAPI, battleIndex: number, morph: number) {
    const S = this.scene, R = mulberry32(31 + battleIndex);
    S.background = new THREE.Color(0x6a6a66);
    S.fog = new THREE.Fog(0x6a6a66, 60, 260);
    S.add(new THREE.HemisphereLight(0xb8b8b0, 0x3a3020, 1.6));
    const sun = new THREE.DirectionalLight(0xfff0d8, 1.4); sun.position.set(60, 120, 30); S.add(sun);
    // mud, with puddles and tread marks
    const tex = mudTexture(R);
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(FIELD * 2 + 200, FIELD * 2 + 200, 40, 40), std(0xffffff, { map: tex, roughness: 0.95, metalness: 0 }));
    this.ground.rotation.x = -Math.PI / 2;
    const pos = this.ground.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); if (Math.abs(x) > FIELD + 10 || Math.abs(y) > FIELD + 10) pos.setZ(i, 4 + R() * 14); else pos.setZ(i, (R() - 0.5) * 0.6); }
    this.ground.geometry.computeVertexNormals();
    S.add(this.ground);
    // ruins of a town: broken walls (instanced), a church stump, dead trees, crater rims
    const wallM = std(0x8a8072), N = 46;
    const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wallM, N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < N; i++) {
      let x = (R() - 0.5) * FIELD * 1.8, z = (R() - 0.5) * FIELD * 1.6;
      if (POINTS.some(([px, pz]) => Math.hypot(px - x, pz - z) < 20) || Math.abs(z) > FIELD - 26) { x = x * 0.3 + (x > 0 ? FIELD * 0.7 : -FIELD * 0.7); }
      e.set(0, R() * Math.PI, 0); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x, 1.5, z), q, new THREE.Vector3(4 + R() * 10, 2 + R() * 6, 0.8 + R() * 1.2)); walls.setMatrixAt(i, m4);
    }
    S.add(walls);
    const trunk = std(0x3a3028);
    for (let i = 0; i < 24; i++) { const t = cyl(0.25, 0.5, 6 + R() * 6, trunk, 5); t.position.set((R() - 0.5) * FIELD * 2, 3, (R() - 0.5) * FIELD * 2); t.rotation.z = (R() - 0.5) * 0.4; S.add(t); }
    const rim = std(0x4a3c2a);
    for (let i = 0; i < 30; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(2 + R() * 3, 0.5, 4, 10), rim); c.rotation.x = Math.PI / 2; c.position.set((R() - 0.5) * FIELD * 1.8, 0.1, (R() - 0.5) * FIELD * 1.8); S.add(c); }
    // capture points: a ring and a pole with a plain cloth (no symbols)
    POINTS.forEach(([x, z]) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(14.5, 16, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.2, z); S.add(ring); this.caps.push(ring);
      const pole = cyl(0.15, 0.15, 9, std(0x2a2a2a)); pole.position.set(x, 4.5, z); S.add(pole);
    });
    // shells
    for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbfefff })); m.visible = false; S.add(m); this.shellPool.push(m); }
    // the paper plane (crosses into 3D)
    this.plane = new THREE.Group();
    const paper = new THREE.MeshStandardMaterial({ color: 0xfffdf6, side: THREE.DoubleSide, roughness: 0.9 });
    const wingGeo = new THREE.BufferGeometry(); wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([3, 0, 0, -2.4, 0, 2.2, -1.6, 0.2, 0, 3, 0, 0, -1.6, 0.2, 0, -2.4, 0, -2.2], 3)); wingGeo.computeVertexNormals();
    this.plane.add(new THREE.Mesh(wingGeo, paper));
    const keel = new THREE.BufferGeometry(); keel.setAttribute('position', new THREE.Float32BufferAttribute([3, 0, 0, -2.4, 0.1, 0, -1.6, -0.8, 0], 3)); keel.computeVertexNormals();
    this.plane.add(new THREE.Mesh(keel, std(0xe4dccb, { side: THREE.DoubleSide })));
    this.plane.visible = false; S.add(this.plane);
    this.pilotTex = this.capturePilot(morph);
  }

  private capturePilot(morph: number): THREE.CanvasTexture {
    const D = this.D, ctx = D.ctx, W = 96, H = 96;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.translate(W / 2, H / 2 + 8); drawPilot(D, morph, 0.5, 26); ctx.restore();
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.drawImage(D.cv, 0, 0, W, H, 0, 0, W, H);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  private makeTank(t: Tank): THREE.Group {
    const g = new THREE.Group(), turret = new THREE.Group(); turret.name = 'turret';
    const k: Kind = t.kind;
    const tread = std(0x2a2622);
    const add = (o: THREE.Object3D, x: number, y: number, z: number, parent: THREE.Object3D = g) => { o.position.set(x, y, z); parent.add(o); return o; };
    const barrel = (len: number, r: number, col: number, y = 0, z = 0) => { const b = cyl(r, r, len, std(col)); b.rotation.z = Math.PI / 2; add(b, len / 2 + 1, y, z, turret); };
    switch (k) {
      case 'maus': { // colossal, rusted, waterlogged; a glass dome on the turret full of water, with you inside
        const rust = std(0x6a5040), dark = std(0x4a3a30);
        add(box(8.4, 2.4, 4.6, rust), 0, 1.8, 0); add(box(8.8, 1.4, 1.2, tread), 0, 0.8, 2.6); add(box(8.8, 1.4, 1.2, tread), 0, 0.8, -2.6);
        add(box(2, 0.6, 4.4, dark), 3.4, 3.1, 0);
        for (let i = 0; i < 6; i++) add(box(0.5, 0.5, 0.2, std(0x8a5a3a)), -3 + i * 1.3, 2.1, 2.36);
        add(box(4.2, 1.8, 3.6, rust), 0, 0, 0, turret); turret.position.set(-0.6, 3.6, 0);
        barrel(6.5, 0.32, 0x5a4434);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.3 }));
        add(dome, -0.6, 0.9, 0, turret);
        if (this.pilotTex) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.pilotTex, transparent: true })); sp.scale.set(1.6, 1.6, 1); add(sp, -0.6, 1.5, 0, turret); }
        break;
      }
      case 'minnow': add(box(3.6, 1.4, 2.4, std(0x3a9a9a)), 0, 1.1, 0); add(box(3.8, 0.9, 0.6, tread), 0, 0.5, 1.3); add(box(3.8, 0.9, 0.6, tread), 0, 0.5, -1.3); add(box(1.6, 0.8, 1.4, std(0x4ab8b0)), 0, 0, 0, turret); turret.position.y = 2.1; barrel(2.4, 0.15, 0x2a5a5a); break;
      case 'crab': case 'gallow': {
        const big = k === 'gallow' ? 1.35 : 1, shell = std(k === 'gallow' ? 0x9a2a1a : 0xd8582a);
        g.scale.setScalar(big);
        add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), shell), 0, 0.9, 0).scale.set(1, 0.7, 1.3);
        for (let i = 0; i < 3; i++) for (const sgn of [-1, 1]) { const leg = cyl(0.14, 0.1, 2.2, std(0xb8482a)); leg.rotation.x = sgn * 0.9; add(leg, -1 + i, 0.6, sgn * 2.2); }
        add(box(1.2, 0.8, 1.6, shell), 0, 0, 0, turret); turret.position.y = 2;
        barrel(1.8, 0.2, 0xe8a070, 0, 0.6); barrel(1.8, 0.2, 0xe8a070, 0, -0.6); // two claws
        break;
      }
      case 'eel': add(box(9, 1.3, 2.4, std(0x4a6a3a)), 0, 0.9, 0); add(box(9.2, 0.8, 0.5, tread), 0, 0.4, 1.3); add(box(9.2, 0.8, 0.5, tread), 0, 0.4, -1.3); turret.position.y = 1.6; barrel(7, 0.22, 0x2a3a20); break;
      case 'octopus': {
        add(box(4, 1.4, 3.4, std(0x6a3a7a)), 0, 1, 0);
        for (let i = 0; i < 6; i++) { const ten = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.22, 5, 8, Math.PI), std(0x8a4a9a)); ten.rotation.y = (i / 6) * Math.PI * 2; add(ten, Math.cos(i) * 1.6, 0.4, Math.sin(i) * 1.4); }
        add(new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), std(0x8a4a9a)), 0, 0, 0, turret); turret.position.y = 2.6;
        const tube = cyl(0.45, 0.55, 3, std(0x3a2040)); tube.rotation.z = -0.9; add(tube, 1, 1.1, 0, turret);
        break;
      }
      case 'puffer': {
        add(box(3.6, 1.2, 3, std(0x8a7a3a)), 0, 0.9, 0);
        const ball = add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), std(0xe8c84a)), 0, 0, 0, turret);
        for (let i = 0; i < 14; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 4), std(0xc8a83a)); const a = i * 2.4, b = (i / 14) * Math.PI; sp.position.set(Math.cos(a) * Math.sin(b) * 1.7, Math.cos(b) * 1.7, Math.sin(a) * Math.sin(b) * 1.7); sp.lookAt(sp.position.clone().multiplyScalar(2)); sp.rotateX(Math.PI / 2); ball.add(sp); }
        turret.position.y = 2.6;
        for (const z of [-0.5, 0.5]) { const fl = cyl(0.14, 0.14, 2.6, std(0x5a4a2a)); fl.rotation.z = -0.8; add(fl, 1, 1, z, turret); }
        break;
      }
      case 'squid': {
        add(box(4, 1.2, 2.6, std(0xd8d4e8)), 0, 0.9, 0);
        add(new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.4, 8), std(0xeae6f8)), 0, 0.9, 0, turret); turret.position.y = 2;
        for (const z of [-0.8, 0.8]) add(cyl(0.3, 0.3, 1.8, std(0x5a5a6a)), -1.2, 1.4, z);
        barrel(1.8, 0.16, 0x8a8aa0);
        break;
      }
    }
    g.add(turret);
    // a ring under every tank, teal for yours, orange for theirs
    const ring = new THREE.Mesh(new THREE.RingGeometry(t.def.r + 0.4, t.def.r + 0.9, 24), new THREE.MeshBasicMaterial({ color: t.team === 0 ? 0x5ae8d0 : 0xff8a4a, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; g.add(ring);
    this.scene.add(g);
    return g;
  }

  render(b: Battle, t: number, aimPt: { x: number; z: number } | null) {
    sizeGL(this.quality);
    const aspect = innerWidth / innerHeight;
    if (this.camera.aspect !== aspect) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
    // tanks
    for (const tk of b.tanks) {
      let g = this.tanks.get(tk.id);
      if (!g) { g = this.makeTank(tk); this.tanks.set(tk.id, g); }
      g.visible = tk.alive || tk.respawn > 0 || !tk.player;
      g.position.set(tk.x, 0, tk.z);
      g.rotation.y = -tk.a;
      const tur = g.getObjectByName('turret');
      if (tur) tur.rotation.y = -(tk.ta - tk.a);
      g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && 'emissive' in m && m.emissive) { m.emissive.setHex(tk.hitT > 0 ? 0x803020 : 0x000000); } });
      if (!tk.alive) { g.rotation.z = 0.12; g.position.y = -0.4; }
    }
    // shells
    let i = 0;
    for (const s of b.shells) {
      const m = this.shellPool[i++]; if (!m) break;
      m.visible = true; m.position.set(s.x, s.y, s.z);
      (m.material as THREE.MeshBasicMaterial).color.setHex(s.team === 0 ? (s.arc ? 0xffffff : 0x9fe8ff) : 0xffa040);
      m.scale.setScalar(s.arc ? 1.6 : 1);
    }
    for (; i < this.shellPool.length; i++) this.shellPool[i].visible = false;
    // events → flashes
    for (const ev of b.events) {
      if (this.seenEvents.has(ev)) continue; this.seenEvents.add(ev);
      const col = ev.kind === 'kill' ? 0xff6a2a : ev.kind === 'boom' ? 0xffc080 : ev.kind === 'ricochet' ? 0xfff0a0 : ev.kind === 'hit' ? 0xffd0a0 : ev.kind === 'fire' ? (ev.team === 0 ? 0xbff8ff : 0xffb060) : 0;
      if (!col) continue;
      const big = ev.kind === 'kill' ? 7 : ev.kind === 'boom' ? 5 : ev.kind === 'fire' ? 1.2 : 1.6;
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 }));
      m.position.set(ev.x, ev.kind === 'fire' ? 2.5 : 1.5, ev.z); this.scene.add(m);
      this.fx.push({ m, t: 0, dur: ev.kind === 'kill' ? 0.9 : 0.35, grow: big });
    }
    for (const f of this.fx) { f.t += 1 / 60; const k = f.t / f.dur; f.m.scale.setScalar(0.3 + k * f.grow); (f.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.9 * (1 - k)); }
    for (const f of this.fx.filter((x) => x.t >= x.dur)) { this.scene.remove(f.m); f.m.geometry.dispose(); }
    this.fx = this.fx.filter((x) => x.t < x.dur);
    // smoke
    for (const sm of b.smokes) { let m = this.smokes.get(sm); if (!m) { m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd8d8e0, transparent: true, opacity: 0.6, depthWrite: false })); this.scene.add(m); this.smokes.set(sm, m); } m.position.set(sm.x, 3, sm.z); m.scale.set(sm.r, sm.r * 0.5, sm.r); (m.material as THREE.MeshStandardMaterial).opacity = Math.min(0.6, sm.t * 0.2); }
    for (const [k, m] of this.smokes) if (!b.smokes.includes(k as never)) { this.scene.remove(m); this.smokes.delete(k); }
    // capture rings colour by owner
    b.caps.forEach((c, j) => (this.caps[j].material as THREE.MeshBasicMaterial).color.setHex(c <= -0.99 ? 0x5ae8d0 : c >= 0.99 ? 0xff8a4a : 0xffffff));
    // camera: behind the Maus, or high behind the paper plane
    const p = b.player;
    let want: THREE.Vector3, look: THREE.Vector3;
    if (b.plane) {
      const pl = b.plane;
      this.plane.visible = true; this.plane.position.set(pl.x, 30, pl.z); this.plane.rotation.set(0, -pl.a, Math.sin(t * 3) * 0.15);
      want = new THREE.Vector3(pl.x - Math.cos(pl.a) * 26, 44, pl.z - Math.sin(pl.a) * 26);
      look = new THREE.Vector3(pl.x + Math.cos(pl.a) * 30, 0, pl.z + Math.sin(pl.a) * 30);
    } else {
      this.plane.visible = false;
      const ca = p.ta * 0.6 + p.a * 0.4;
      want = new THREE.Vector3(p.x - Math.cos(ca) * 22, 12, p.z - Math.sin(ca) * 22);
      look = new THREE.Vector3(p.x + Math.cos(ca) * 18, 2, p.z + Math.sin(ca) * 18);
      if (aimPt) look.lerp(new THREE.Vector3(aimPt.x, 1, aimPt.z), 0.15);
    }
    if (this.camPos.lengthSq() === 0) { this.camPos.copy(want); this.camLook.copy(look); }
    this.camPos.lerp(want, 0.08); this.camLook.lerp(look, 0.12);
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
    getGL().renderer.render(this.scene, this.camera);
  }

  /** The ground point under a pointer (CSS pixels). */
  groundAt(cx: number, cy: number): { x: number; z: number } | null {
    this.raycaster.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return null;
    return { x: hit.x, z: hit.z };
  }
  project(x: number, y: number, z: number): { x: number; y: number; vis: boolean } {
    const v = new THREE.Vector3(x, y, z).project(this.camera), V = this.D.V;
    return { x: (v.x * 0.5 + 0.5) * V.w, y: (-v.y * 0.5 + 0.5) * V.h, vis: v.z > -1 && v.z < 1 };
  }
  dispose() { this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); }); }
}

function mudTexture(R: () => number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5a4a36'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = ['#4a3c2a', '#6a5840', '#3a3022', '#5a5038'][i % 4]; g.globalAlpha = 0.25 + R() * 0.3; g.beginPath(); g.arc(R() * 512, R() * 512, 2 + R() * 18, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 0.5; g.fillStyle = '#4a5a5a';
  for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(R() * 512, R() * 512, 8 + R() * 30, 4 + R() * 12, R() * 3, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = 'rgba(30,24,16,0.5)'; g.lineWidth = 3;
  for (let i = 0; i < 10; i++) { const y = R() * 512; g.beginPath(); for (let x = 0; x < 512; x += 16) { if (x) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 20); else g.moveTo(x, y); } g.stroke(); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

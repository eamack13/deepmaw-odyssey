// Skyward's flight in 3D (overhaul §4: "a beautiful 2.5D or 3D presentation"): sky, sun, a sea that runs to the
// horizon, clouds at every depth, the cliff and ramp, the Lighthouse far behind you, and the craft as a model.
// The gameplay plane is z = 0 and the camera is set so that plane maps exactly onto the 2D layer's
// sx(x) = (x − camX)·ppm, sy(y) = waterY − y·ppm. Rings, pickups, pops and the HUD stay on the 2D canvas on top.
import * as THREE from 'three';
import { getGL, showGL, sizeGL } from '../../engine/gl';
import type { ZoneDef } from '../../systems/skyward';
import { mulberry32 } from '../../engine/rng';

const FOV = 38;
const col = (c: string) => new THREE.Color(c);

/** a soft cloud puff, drawn once into a canvas */
function cloudTexture(seed: number) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d')!, R = mulberry32(seed);
  for (let i = 0; i < 26; i++) {
    const x = 40 + R() * 176, y = 70 + (R() - 0.5) * 34 - Math.sin(((x - 40) / 176) * Math.PI) * 24, r = 18 + R() * 30;
    const rg = g.createRadialGradient(x, y, r * 0.1, x, y, r);
    const shade = 235 + Math.floor(R() * 20);
    rg.addColorStop(0, `rgba(${shade},${shade},255,0.95)`); rg.addColorStop(0.6, `rgba(${shade - 10},${shade - 12},${shade + 5},0.55)`); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // a cool shadow underneath
  const sh = g.createLinearGradient(0, 70, 0, 128); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(120,110,170,0.35)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** paper, with faint ruled lines (the First Page) */
function paperTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d')!; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(90,110,170,0.35)'; g.lineWidth = 1; for (let y = 12; y < 128; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  g.strokeStyle = 'rgba(220,90,90,0.35)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(20, 128); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

const tri = (a: number[], b: number[], c: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); g.computeVertexNormals(); return g; };

/** The craft, nose along +x, about 1 unit long; the pilot sits on top. Five tiers (CRAFTS in systems/skyward). */
function buildCraft(tier: number, morph: number): { g: THREE.Group; flame: THREE.Sprite } {
  const g = new THREE.Group(), side = THREE.DoubleSide;
  const paper = new THREE.MeshStandardMaterial({ map: paperTexture(), roughness: 0.85, side, flatShading: true });
  const wood = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.7 });
  const cloth = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side, flatShading: true });
  if (tier === 0) { // a folded paper plane: two wings and a keel
    g.add(new THREE.Mesh(tri([0.55, 0, 0], [-0.45, 0.02, 0.36], [-0.45, 0, 0.02]), paper));
    g.add(new THREE.Mesh(tri([0.55, 0, 0], [-0.45, 0, -0.02], [-0.45, 0.02, -0.36]), paper));
    g.add(new THREE.Mesh(tri([0.55, 0, 0], [-0.45, -0.14, 0], [-0.45, 0, 0]), paper));
  } else {
    const span = [0, 0.9, 1.2, 1.3, 1.5][tier], wc = [0, 0xff8a5a, 0xf2e4c4, 0xe8d8b8, 0x5a4a7a][tier];
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.75, 4, 10), tier === 4 ? cloth(0x3a2e4a) : wood); body.rotation.z = Math.PI / 2; g.add(body);
    const wingShape = new THREE.Shape(); // a swept wing, root to tip
    wingShape.moveTo(0.18, 0); wingShape.quadraticCurveTo(0.05, span * 0.5, -0.12, span * 0.5); wingShape.lineTo(-0.26, span * 0.46); wingShape.quadraticCurveTo(-0.2, 0.1, -0.22, 0); wingShape.closePath();
    const wingGeo = new THREE.ShapeGeometry(wingShape, 12); wingGeo.rotateX(Math.PI / 2);
    const wm = tier === 4 ? new THREE.MeshStandardMaterial({ color: wc, roughness: 0.6, side, emissive: 0x2a1a4a, emissiveIntensity: 0.4 }) : cloth(wc);
    for (const s of [1, -1]) { const w = new THREE.Mesh(wingGeo, wm); w.scale.z = s; w.position.y = 0.05; w.rotation.x = s * 0.06; g.add(w); }
    // ribs and spars
    for (const s of [1, -1]) for (let k = 1; k <= 3; k++) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.012, 0.012), wood); rib.position.set(0.02, 0.055, s * span * 0.14 * k); g.add(rib); }
    // tail
    const fin = new THREE.Mesh(tri([-0.3, 0.04, 0], [-0.5, 0.26, 0], [-0.5, 0.02, 0]), cloth(tier === 4 ? 0x2a2040 : 0xd8584a)); g.add(fin);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.34), cloth(wc)); tp.position.set(-0.45, 0.03, 0); g.add(tp);
    if (tier === 1) { // a kite's ribbon tail
      const pts = [0, 1, 2, 3, 4, 5].map((i) => new THREE.Vector3(-0.5 - i * 0.12, Math.sin(i) * 0.04, 0));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 4), cloth(0xffcf4a)));
    }
    if (tier >= 3) { // the rocket slung underneath
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0xc8783a, metalness: 0.8, roughness: 0.35 })); tube.rotation.z = Math.PI / 2; tube.position.set(-0.08, -0.1, 0); g.add(tube);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xd8584a, roughness: 0.5 })); cone.rotation.z = -Math.PI / 2; cone.position.set(0.19, -0.1, 0); g.add(cone);
    }
    if (tier === 4) { // the Moth: eye-spots and feathered antennae
      for (const s of [1, -1]) { const eye = new THREE.Mesh(new THREE.CircleGeometry(0.07, 18), new THREE.MeshBasicMaterial({ color: 0xffd27a, side })); eye.rotation.x = -Math.PI / 2; eye.position.set(-0.08, 0.062, s * span * 0.3); g.add(eye);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.3, 4), wood); ant.position.set(0.5, 0.12, s * 0.05); ant.rotation.set(s * 0.3, 0, -0.9); g.add(ant); }
    }
  }
  // the pilot: a fish becoming a penguin (MORPH stages 0..5)
  const m = Math.min(5, Math.max(0, morph)) / 5;
  const pilot = new THREE.Group();
  const bodyCol = new THREE.Color(0x3fb8c8).lerp(new THREE.Color(0x1a1a22), m);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.5 })); torso.scale.set(1.15 - m * 0.25, 0.85 + m * 0.45, 0.85); pilot.add(torso);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), new THREE.MeshStandardMaterial({ color: new THREE.Color(0xe8f4f0).lerp(new THREE.Color(0xffffff), m), roughness: 0.6 })); belly.scale.set(0.9, 0.85 + m * 0.4, 0.75); belly.position.set(0.035, -0.01, 0); pilot.add(belly);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02 + m * 0.012, 0.04 + m * 0.06, 8), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x3fb8c8).lerp(new THREE.Color(0xffa030), m), roughness: 0.5 })); beak.rotation.z = -Math.PI / 2; beak.position.set(0.12 - m * 0.01, 0.02 + m * 0.05, 0); pilot.add(beak);
  for (const s of [1, -1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })); eye.position.set(0.09, 0.04 + m * 0.05, s * 0.05); pilot.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: 0x101018 })); pupil.position.set(0.105, 0.04 + m * 0.05, s * 0.055); pilot.add(pupil);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.5 })); fl.scale.set(0.35, 1, 0.25); fl.position.set(-0.02, 0, s * 0.1); fl.rotation.x = s * 0.5; pilot.add(fl);
  }
  if (m < 0.5) { const tail = new THREE.Mesh(tri([-0.1, 0, 0], [-0.2, 0.07, 0], [-0.2, -0.07, 0]), new THREE.MeshStandardMaterial({ color: bodyCol, side })); pilot.add(tail); }
  pilot.position.set(0.02, tier === 0 ? 0.1 : 0.15, 0); g.add(pilot);
  g.userData.pilot = pilot;
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  flame.position.set(-0.36, tier >= 3 ? -0.1 : 0, 0); flame.scale.set(0.3, 0.16, 1); flame.visible = false; g.add(flame);
  g.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh) mm.castShadow = false; });
  return { g, flame };
}

export class FlightScene3D {
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(FOV, 1.6, 1, 60000);
  private sky: THREE.Mesh; private sea: THREE.Mesh; private seaU: Record<string, THREE.IUniform>;
  private clouds: { s: THREE.Sprite; x: number; y: number; z: number; span: number }[] = [];
  private craft: { g: THREE.Group; flame: THREE.Sprite } | null = null; private craftKey = '';
  private shadow: THREE.Mesh; private buoys: THREE.Group[] = []; private sunDir: THREE.Vector3;
  private beam: THREE.Mesh;
  constructor(readonly Z: ZoneDef, rampH: number, goals: number[]) {
    const S = this.scene, night = Z.idea === 'night';
    this.sunDir = new THREE.Vector3(0.45, night ? 0.35 : 0.22, -1).normalize();
    // the sky: a gradient dome with the sun (or the moon) painted in
    const skyU = { top: { value: col(Z.sky[0]) }, mid: { value: col(Z.sky[1]) }, hor: { value: col(Z.sky[2]) }, sun: { value: this.sunDir }, night: { value: night ? 1 : 0 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU,
      vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top, mid, hor, sun; uniform float night; varying vec3 vd;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
        void main(){ float e = clamp(vd.y, -0.2, 1.0);
          vec3 c = e < 0.18 ? mix(hor, mid, smoothstep(0.0, 0.18, e)) : mix(mid, top, smoothstep(0.18, 0.75, e));
          float d = max(dot(normalize(vd), sun), 0.0);
          c += (night > 0.5 ? vec3(0.55,0.6,0.8) : vec3(1.0,0.92,0.7)) * (pow(d, 600.0) * 3.0 + pow(d, 24.0) * 0.35);
          if (night > 0.5) { vec3 q = floor(vd * 420.0); float s = step(0.9975, h(q)); c += vec3(s) * smoothstep(0.05, 0.3, e); }
          gl_FragColor = vec4(c, 1.0); }` }));
    this.sky.renderOrder = -10; S.add(this.sky);
    // the sea: waves, a fresnel sheen, the sun's glitter, and haze toward the horizon
    this.seaU = { t: { value: 0 }, shallow: { value: col(Z.sea[0]) }, deep: { value: col(Z.sea[1]) }, hor: { value: col(Z.sky[2]) }, sun: { value: this.sunDir }, camPos: { value: new THREE.Vector3() }, night: { value: night ? 1 : 0 } };
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000, 1, 1), new THREE.ShaderMaterial({ uniforms: this.seaU,
      vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float t, night; uniform vec3 shallow, deep, hor, sun, camPos; varying vec3 wp;
        vec2 wave(vec2 p, vec2 d, float k, float s){ float ph = dot(p, d) * k + t * s; return d * cos(ph) * k; }
        void main(){
          vec3 v = normalize(camPos - wp); float dist = length(camPos - wp);
          // fine ripples fade out with distance (they alias into moiré far away); broad swells stay
          float f1 = 1.0 - smoothstep(40.0, 260.0, dist), f2 = 1.0 - smoothstep(150.0, 900.0, dist), f3 = 1.0 - smoothstep(600.0, 4000.0, dist);
          vec2 p = wp.xz; vec2 g = wave(p, normalize(vec2(1.0,0.3)), 0.21, 1.6) * 0.5 * f3 + wave(p, normalize(vec2(-0.4,1.0)), 0.37, 2.1) * 0.3 * f2 + wave(p, normalize(vec2(0.8,-0.7)), 0.9, 3.3) * 0.12 * f1 + wave(p, normalize(vec2(-1.0,-0.2)), 2.3, 4.7) * 0.05 * f1;
          g += wave(p * 0.03, normalize(vec2(0.6,0.8)), 0.21, 0.4) * 0.4 * (1.0 - f2) * f3; // long, slow swell at middle distance
          vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
          float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
          vec3 c = mix(shallow, deep, smoothstep(30.0, 3000.0, dist));
          c = mix(c, hor * (night > 0.5 ? 0.6 : 1.0), fres * 0.65);
          vec3 r = reflect(-v, n); float sp = pow(max(dot(r, sun), 0.0), 220.0);
          c += (night > 0.5 ? vec3(0.5,0.55,0.8) : vec3(1.0,0.95,0.8)) * sp * 1.6;
          c = mix(c, hor, smoothstep(2500.0, 26000.0, dist) * 0.92);
          gl_FragColor = vec4(c, 1.0); }` }));
    this.sea.rotation.x = -Math.PI / 2; S.add(this.sea);
    // light
    S.add(new THREE.HemisphereLight(col(Z.sky[0]), col(Z.sea[1]), night ? 0.5 : 1.25));
    // the visible sun hangs ahead in the sky; the light on the craft comes from over your shoulder, so it never reads as a silhouette
    const sunL = new THREE.DirectionalLight(night ? 0x9fb0ff : 0xfff0d8, night ? 0.9 : 2.4); sunL.position.set(30, 80, 90); S.add(sunL);
    const rim = new THREE.DirectionalLight(night ? 0x8090ff : 0xffe0b0, night ? 0.4 : 1.0); rim.position.copy(this.sunDir).multiplyScalar(100); S.add(rim);
    // clouds at every depth (the near ones are faint: haze between you and the craft)
    const R = mulberry32(Z.i * 977 + 3), tex = [cloudTexture(11), cloudTexture(23), cloudTexture(37)];
    for (let i = 0; i < 46; i++) {
      const z = -300 - R() * 5200, sc = 160 + R() * 520 * (1 + -z / 4000);
      const m = new THREE.SpriteMaterial({ map: tex[i % 3], transparent: true, depthWrite: false, opacity: night ? 0.35 : 0.92, color: night ? 0x6a74a8 : Z.idea === 'storm' ? 0xa8a8c8 : 0xffffff, fog: false });
      const s = new THREE.Sprite(m); s.scale.set(sc, sc * 0.5, 1);
      this.clouds.push({ s, x: R() * 9000, y: 40 + R() * (z < -2000 ? 900 : 500), z, span: 9000 }); S.add(s);
    }
    // the cliff and the ramp (x ≤ 0), then the island behind it running off-screen
    const grass = new THREE.MeshStandardMaterial({ color: 0x9ad07a, roughness: 0.9, flatShading: true }), rock = new THREE.MeshStandardMaterial({ color: 0xb89a7a, roughness: 0.95, flatShading: true });
    const cliffH = rampH - 3;
    const cliff = new THREE.Mesh(new THREE.BoxGeometry(420, cliffH + 8, 160, 24, 6, 8), rock); cliff.position.set(-210, (cliffH - 8) / 2, -50);
    const cp = cliff.geometry.getAttribute('position') as THREE.BufferAttribute, RR = mulberry32(5);
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i); if (x > 205) cp.setX(i, x - RR() * 6 * (1 - (y + cliffH / 2) / cliffH)); if (Math.abs(cp.getZ(i)) < 79) cp.setZ(i, cp.getZ(i) + (RR() - 0.5) * 4); }
    cliff.geometry.computeVertexNormals(); S.add(cliff);
    const top = new THREE.Mesh(new THREE.BoxGeometry(420, 1.6, 162), grass); top.position.set(-210, cliffH, -50); S.add(top);
    const plank = new THREE.MeshStandardMaterial({ color: 0xb07a44, roughness: 0.8 });
    for (let i = 0; i < 14; i++) { // the ramp: a curved run of planks from the lip back up the slope
      const u = i / 13, x = -26 + 26 * u, y = rampH + 7 * (1 - u) * (1 - u) - 1 * u * (1 - u) * 2;
      const pl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 5), plank); pl.position.set(x, y, 0); pl.rotation.z = -Math.atan2(14 * (1 - u) + 2 * (1 - 2 * u), 26) * 0.9; S.add(pl);
    }
    for (const z of [-2.6, 2.6]) for (let i = 0; i < 4; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 8, 6), plank); leg.position.set(-24 + i * 7, cliffH + 1, z); S.add(leg); }
    // home: the Lighthouse, far behind you across the water, its beam turning
    const lh = new THREE.Group(); const tower = new THREE.Mesh(new THREE.CylinderGeometry(14, 22, 140, 10), new THREE.MeshStandardMaterial({ color: 0x5a5c7a, roughness: 0.9 })); tower.position.y = 70; lh.add(tower);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c8 })); lamp.position.y = 148; lh.add(lamp);
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(40, 900, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: night ? 0.22 : 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.geometry.translate(0, -450, 0); this.beam.position.y = 148; lh.add(this.beam);
    lh.position.set(-1600, 0, -2600); S.add(lh);
    // distant islands on the horizon
    for (let i = 0; i < 9; i++) { const R2 = mulberry32(100 + i); const isl = new THREE.Mesh(new THREE.ConeGeometry(300 + R2() * 500, 120 + R2() * 260, 7), new THREE.MeshStandardMaterial({ color: 0x8a9ab8, roughness: 1, flatShading: true })); isl.position.set(-2000 + i * 2400 + R2() * 800, 20, -6000 - R2() * 6000); isl.scale.y = 0.6; S.add(isl); }
    // buoys at the goal and the far mark
    goals.forEach((gx, k) => {
      const b = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: k ? 0xc9a24a : 0xd8584a, roughness: 0.5 });
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 3, 12), red); hull.position.y = 1; b.add(hull);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.7, 12), new THREE.MeshStandardMaterial({ color: 0xffffff })); band.position.y = 1.6; b.add(band);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 7, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a4a })); mast.position.y = 6; b.add(mast);
      const flag = new THREE.Mesh(tri([0, 9.5, 0], [3.5, 8.7, 0], [0, 7.9, 0]), new THREE.MeshStandardMaterial({ color: k ? 0xc9a24a : 0xd8584a, side: THREE.DoubleSide })); b.add(flag);
      b.position.set(gx, 0, 0); S.add(b); this.buoys.push(b);
    });
    // the craft's shadow on the water (a soft dark ellipse)
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sg = sc.getContext('2d')!; const rg = sg.createRadialGradient(32, 32, 2, 32, 32, 30); rg.addColorStop(0, 'rgba(0,10,30,0.55)'); rg.addColorStop(1, 'rgba(0,10,30,0)'); sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; S.add(this.shadow);
  }

  /** Draw the 3D layer for this frame. `px*` are the 2D layer's mapping, so both layers line up exactly. */
  render(o: { camX: number; ppm: number; Vw: number; Vh: number; wy: number; x: number; y: number; pitch: number; t: number; tier: number; morph: number; burning: boolean; warn: number; flying: boolean; quality: 'low' | 'medium' | 'high'; craftPx: number }) {
    const { renderer } = getGL(); showGL(true);
    const aspect = sizeGL(o.quality);
    const Hm = o.Vh / o.ppm, D = (Hm / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const cx = o.camX + (o.Vw / 2) / o.ppm, cy = (o.wy - o.Vh / 2) / o.ppm;
    this.cam.aspect = aspect; this.cam.near = Math.max(0.5, D * 0.02); this.cam.far = D + 60000; this.cam.updateProjectionMatrix();
    this.cam.position.set(cx, cy, D); this.cam.lookAt(cx, cy, 0);
    this.sky.position.copy(this.cam.position);
    this.sea.position.set(cx, 0, 0);
    this.seaU.t.value = o.t; (this.seaU.camPos.value as THREE.Vector3).copy(this.cam.position);
    for (const c of this.clouds) { // wrap each cloud round the camera so the sky never runs out
      const k = Math.round((cx - c.x) / c.span); c.s.position.set(c.x + k * c.span, c.y, c.z);
    }
    this.beam.rotation.z = Math.PI / 2 + Math.sin(o.t * 0.5) * 1.2;
    for (const b of this.buoys) { b.position.y = Math.sin(o.t * 2 + b.position.x) * 0.4; b.rotation.z = Math.sin(o.t * 1.3 + b.position.x) * 0.06; }
    // the craft: a constant size on screen (like the 2D sprite), turned by pitch, wobbling near a stall
    const key = o.tier + ':' + o.morph;
    if (key !== this.craftKey) { if (this.craft) this.scene.remove(this.craft.g); this.craft = buildCraft(o.tier, o.morph); this.scene.add(this.craft.g); this.craftKey = key; }
    const cr = this.craft!, s = o.craftPx / o.ppm;
    cr.g.visible = o.flying; cr.g.scale.setScalar(s); cr.g.position.set(o.x, o.y + s * 0.05, 0);
    cr.g.rotation.set(Math.sin(o.t * 1.7) * 0.08 + Math.sin(o.t * 38) * 0.08 * o.warn, -0.18, o.pitch);
    const pilot = cr.g.userData.pilot as THREE.Object3D; pilot.rotation.z = Math.sin(o.t * 3) * 0.05;
    cr.flame.visible = o.burning; if (o.burning) { const f = 0.8 + Math.random() * 0.4; cr.flame.scale.set(0.34 * f, 0.18 * f, 1); }
    const h = Math.max(0, o.y); this.shadow.visible = o.flying && h < 90; this.shadow.position.set(o.x, 0.05, 0); this.shadow.scale.setScalar(s * (1 + h * 0.02)); (this.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - h / 90);
    renderer.render(this.scene, this.cam);
  }
  hide() { showGL(false); }
  dispose() {
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => { const mm = x as THREE.MeshStandardMaterial; mm.map?.dispose(); x.dispose(); }); });
  }
}

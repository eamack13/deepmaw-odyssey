// The Lens Chamber, at the top: the crystal on its stand, the Fourteenfold Window, and the wheel that turns the beam.
import * as THREE from 'three';
import { softTex } from '../nexus/kit3d';
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import type { FacetPlan } from '../../refraction/plan';
import { HEIRLOOMS } from '../../refraction/frames';
import { canvasTex } from '../nexus/diverModel';
import { Sky } from '../nexus/sky';
import { M4, dye, fuse, paint } from './own/rush-fair';
import { Place } from './place';
import { Street, WAYS, dressFor } from './street';

const TAU = Math.PI * 2, WR = 6.95, HOLE = 0.72, RIM = 3.0, WY = 3.75, WZ = -6.55; // the window: its radii, its middle
export const FLOOR = 6.2;
/** where pane `i` stands round the ring, clockwise from the top */
export const angleOf = (i: number) => Math.PI / 2 - ((i + 0.5) / 14) * TAU;
/** which three panes the offers appear in */
export const OFFERS = [1, 5, 9];
const sector = (i: number, r0: number, r1: number) => {
  const a = angleOf(i), h = TAU / 28 - 0.012, n = 6, P: number[] = [], U: number[] = [], mx = Math.cos(a) * (r0 + r1) * 0.53, my = Math.sin(a) * (r0 + r1) * 0.53, S = 2.42; const v = (q: number, r: number) => { const x = Math.cos(q) * r, y = Math.sin(q) * r; P.push(x, y, 0); U.push((x - mx) / S + 0.5, (y - my) / S + 0.5); };
  for (let k = 0; k < n; k++) { const q0 = a - h + (2 * h * k) / n, q1 = a - h + (2 * h * (k + 1)) / n; v(q0, r0); v(q0, r1); v(q1, r1); v(q0, r0); v(q1, r1); v(q1, r0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
};
/** light that has been through a prism */
const SPECTRUM = `vec3 spectrum(float x) { x = fract(x); return clamp(vec3(1.5 - abs(x * 4.0 - 1.1), 1.5 - abs(x * 4.0 - 2.0), 1.5 - abs(x * 4.0 - 3.0)), 0.0, 1.0); }`;
export function crystal(r = 0.62): THREE.Mesh {
  // two seven-sided points, set head to head: fourteen faces
  const up = new THREE.ConeGeometry(r, r * 2.1, 7, 1, true).translate(0, r * 1.05, 0), dn = new THREE.ConeGeometry(r, r * 1.5, 7, 1, true).rotateX(Math.PI).translate(0, -r * 0.75, 0), a = up.toNonIndexed(), b = dn.toNonIndexed(), P = new Float32Array(a.getAttribute('position').count * 3 + b.getAttribute('position').count * 3); P.set(a.getAttribute('position').array as Float32Array); P.set(b.getAttribute('position').array as Float32Array, a.getAttribute('position').count * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uT: { value: 0 }, uHot: { value: 0 } }, vertexShader: 'varying vec3 vN, vV, vP; void main(){ vec4 w = modelMatrix * vec4(position,1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vP = position; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN, vV, vP; uniform float uT, uHot; ${SPECTRUM} void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float f = 1.0 - abs(dot(n, vV)); vec3 r = refract(-vV, n, 0.66); float s = r.x * 1.7 + r.y * 2.3 + r.z * 1.1; vec3 c = mix(vec3(0.60, 0.72, 0.86), spectrum(s + uT * 0.03), 0.42 + 0.3 * f); float glint = pow(max(0.0, sin(s * 9.0 + uT * 0.4)), 18.0); c = c * (0.35 + 0.9 * f) + glint * 0.9 + vec3(1.0, 0.93, 0.78) * uHot; gl_FragColor = vec4(c, clamp(0.34 + f * 0.55 + glint * 0.5 + uHot, 0.0, 1.0));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
}

export class Lens extends Place {
  private rt: THREE.WebGLRenderTarget[] = []; panes: THREE.Mesh[] = []; private pool: THREE.Mesh[] = []; private street: Street; private snapped = 0; readonly gem: THREE.Mesh; private wheel = new THREE.Group(); private sky = new Sky(); private rays: THREE.Mesh[] = []; private dust: THREE.Points; private hung: THREE.Group = new THREE.Group(); private tex: THREE.Texture[] = []; private glowed = -1; private rayK = 1; private gemLight = new THREE.PointLight('#fff0d0', 16, 14, 1.5);
  constructor(D: DeepAPI, s: GameState, private plans: FacetPlan[] | null, private low = false) {
    super(D, s, (x, z) => (Math.hypot(x, z) < FLOOR ? 0 : null)); const S = this.scene, G: THREE.BufferGeometry[] = [], iron = '#2a2d38', iron2 = '#1e2029', brass = '#a8874a'; S.background = new THREE.Color('#0b0a14'); S.fog = new THREE.FogExp2('#0b0a14', 0.01); this.sky.group.position.y = -40; S.add(this.sky.group);
    this.street = new Street(s); S.add(new THREE.HemisphereLight('#8088b8', '#4a3a34', 0.8));
    // floor: iron plates, with fourteen brass lines running in to the stand
    const floor = new THREE.Mesh(new THREE.CircleGeometry(WR, 56).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(1024, 1024, (g, R) => { g.fillStyle = '#34343f'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '10,10,18' : '150,150,170'},${R() * 0.07})`; g.fillRect(R() * 1024, R() * 1024, 4 + R() * 60, 1 + R() * 3); } g.translate(512, 512); for (const r of [150, 300, 420, 492]) { g.strokeStyle = r === 300 ? '#8a6e3c' : '#1c1c26'; g.lineWidth = r === 300 ? 7 : 5; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; g.strokeStyle = '#8a6e3c'; g.lineWidth = 5; g.beginPath(); g.moveTo(Math.cos(a) * 150, Math.sin(a) * 150); g.lineTo(Math.cos(a) * 492, Math.sin(a) * 492); g.stroke(); for (const r of [190, 262, 340, 386, 462]) { g.fillStyle = '#5a5a68'; g.beginPath(); g.arc(Math.cos(a + 0.09) * r, Math.sin(a + 0.09) * r, 5, 0, 7); g.fill(); } } }, 5), roughness: 0.42, metalness: 0.35 })); floor.receiveShadow = true; S.add(floor);
    // sixteen ribs up into a dome, rings of the great lens between them, open where the window and the beam are
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU, x = Math.cos(a) * WR, z = Math.sin(a) * WR; const c = new THREE.CatmullRomCurve3((i === 11 || i === 12 ? [[0.72, 7.2], [0.36, 8.3], [0.08, 8.7]] : [[1, 0], [1, 3.4], [0.93, 5.6], [0.7, 7.3], [0.36, 8.3], [0.08, 8.7]]).map(([k, y]) => new THREE.Vector3(x * k, y, z * k))); /* the two in front of the window stop above it */ G.push(dye(new THREE.TubeGeometry(c, 26, 0.13, 6), iron)); G.push(dye(new THREE.BoxGeometry(0.5, 0.4, 0.5), iron2, M4(x, 0.2, z, 0, -a, 0))); }
    for (const [r, y, w] of [[WR, 0.12, 0.09], [WR, 1.15, 0.06], [WR * 0.7, 7.3, 0.08], [WR * 0.36, 8.3, 0.08]]) G.push(dye(new THREE.TorusGeometry(r, w, 6, 64), brass, M4(0, y, 0, Math.PI / 2)));
    G.push(dye(new THREE.TorusGeometry(WR * 0.965, 0.07, 6, 60, TAU - 1.34).rotateZ(TAU * 0.75 + 0.67), brass, M4(0, 5.25, 0, Math.PI / 2)));
    const prism = canvasTex(32, 512, (g) => { const l = g.createLinearGradient(0, 0, 0, 512); for (let i = 0; i < 16; i++) { l.addColorStop(i / 16, '#0f1320'); l.addColorStop(i / 16 + 0.026, '#6a80a6'); l.addColorStop(i / 16 + 0.042, '#1f2a40'); l.addColorStop(i / 16 + 0.061, '#131828'); } g.fillStyle = l; g.fillRect(0, 0, 32, 512); }, 4); prism.wrapS = THREE.RepeatWrapping; this.tex.push(prism);
    const pm = new THREE.MeshStandardMaterial({ map: prism, emissive: '#ffffff', emissiveMap: prism, emissiveIntensity: 0.3, side: THREE.DoubleSide, roughness: 0.62, metalness: 0.1, transparent: true, opacity: 0.93 }); const prof = [[1, 0], [1, 3.4], [0.93, 5.6], [0.7, 7.3], [0.36, 8.3], [0.08, 8.7]].map(([k, y]) => new THREE.Vector2(k * (WR + 0.03), y)), sp = new THREE.SplineCurve(prof).getPoints(24);
    // (a lathe starts at +z and turns towards +x) leave a gap round +z for the beam, and one round -z behind the window
    const gap = 0.62; for (const s0 of [gap, Math.PI + gap]) S.add(new THREE.Mesh(new THREE.LatheGeometry(sp, 28, s0, Math.PI - gap * 2), pm)); const cap = new THREE.LatheGeometry(sp.filter((p) => p.y > 6.6), 48); S.add(new THREE.Mesh(cap, pm));
    // the wall the window is set in
    const sh = new THREE.Shape(); sh.moveTo(-4.3, 0); sh.lineTo(4.3, 0); sh.lineTo(4.3, 4.6); sh.quadraticCurveTo(4.0, 7.0, 0, 7.6); sh.quadraticCurveTo(-4.0, 7.0, -4.3, 4.6); sh.closePath(); const ho = new THREE.Path(); ho.absarc(0, WY, RIM + 0.1, 0, TAU, true); sh.holes.push(ho); const wall = new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false, curveSegments: 40 }); G.push(dye(wall, '#33333f', M4(0, 0, WZ - 0.42)));
    for (const [r, w, c] of [[RIM + 0.08, 0.13, brass], [RIM + 0.32, 0.06, iron], [HOLE, 0.09, brass], [1.95, 0.035, iron]] as [number, number, string][]) G.push(dye(new THREE.TorusGeometry(r, w, 8, 70), c, M4(0, WY, WZ)));
    for (let i = 0; i < 14; i++) { const a = angleOf(i) + TAU / 28; G.push(dye(new THREE.CylinderGeometry(0.035, 0.055, RIM - HOLE, 6), iron, M4(Math.cos(a) * (HOLE + RIM) / 2, WY + (Math.sin(a) * (HOLE + RIM)) / 2, WZ + 0.02, 0, 0, a - Math.PI / 2))); G.push(dye(new THREE.SphereGeometry(0.1, 10, 8), brass, M4(Math.cos(a) * (RIM + 0.08), WY + Math.sin(a) * (RIM + 0.08), WZ + 0.08))); }
    G.push(dye(new THREE.SphereGeometry(HOLE * 0.82, 20, 12), brass, M4(0, WY, WZ - 0.1, 0, 0, 0, [1, 1, 0.3]))); G.push(dye(new THREE.BoxGeometry(6.6, 0.2, 1.0), '#3a3a48', M4(0, 0.1, WZ + 0.75)));
    // fourteen panes, and what they throw on the floor
    for (let i = 0; i < 14; i++) {
      const rt = new THREE.WebGLRenderTarget(low ? 160 : 288, low ? 160 : 288, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.rt.push(rt); const g = sector(i, HOLE, RIM), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: rt.texture, side: THREE.DoubleSide })); m.position.set(0, WY, WZ); m.visible = false; S.add(m); this.panes.push(m);
      const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: rt.texture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.13, side: THREE.DoubleSide })); f.rotation.x = -Math.PI / 2; f.scale.set(1.12, 1.45, 1); f.position.set(0, 0.012, -1.4); f.visible = false; S.add(f); this.pool.push(f);
    }
    // the stand, its three hooks of anchor-iron, and the crystal hanging over it
    G.push(dye(new THREE.CylinderGeometry(0.95, 1.1, 0.24, 28), iron, M4(0, 0.12, 0)), dye(new THREE.CylinderGeometry(0.2, 0.42, 0.95, 14), iron2, M4(0, 0.68, 0)), dye(new THREE.CylinderGeometry(0.56, 0.24, 0.16, 28), brass, M4(0, 1.2, 0)), dye(new THREE.TorusGeometry(0.98, 0.035, 8, 44), brass, M4(0, 2.35, 0)), dye(new THREE.TorusGeometry(1.04, 0.035, 8, 44), brass, M4(0, 2.35, 0, Math.PI / 2)));
    for (const q of [-1, 1]) G.push(dye(new THREE.CylinderGeometry(0.045, 0.06, 2.3, 8), iron, M4(q * 1.05, 1.25, 0)));
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (i - 1) * 0.62; G.push(dye(new THREE.TorusGeometry(0.09, 0.022, 6, 12, 4.4), '#5a6270', M4(Math.cos(a) * 0.66, 1.06, Math.sin(a) * 0.66, 0, -a + Math.PI / 2, 2.4)), dye(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 6), '#5a6270', M4(Math.cos(a) * 0.6, 1.17, Math.sin(a) * 0.6))); }
    this.world.box(0, 0, 1.9, 1.9, 0, 3); this.gem = crystal(); this.gem.position.y = 2.2; S.add(this.gem, this.hung); this.gemLight.position.set(0, 2.5, 0); S.add(this.gemLight); this.world.box(0, WZ + 0.6, 6.6, 1.2, 0, 3);
    // the beam's own wheel, at the open side
    G.push(dye(new THREE.CylinderGeometry(0.1, 0.24, 1.15, 12), iron, M4(0, 0.57, 5.5)), dye(new THREE.BoxGeometry(0.9, 0.12, 0.7), iron2, M4(0, 0.06, 5.5)), dye(new THREE.TorusGeometry(WR - 0.25, 0.04, 6, 30, 1.24), brass, M4(0, 1.05, 0, Math.PI / 2, 0, 0.95)));
    const W: THREE.BufferGeometry[] = [dye(new THREE.TorusGeometry(0.44, 0.04, 8, 32), '#7a5232'), dye(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12), brass, M4(0, 0, 0, Math.PI / 2))]; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; W.push(dye(new THREE.CylinderGeometry(0.022, 0.03, 0.66, 6), '#8a6240', M4(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0, 0, 0, a - Math.PI / 2))); } this.wheel.add(fuse(W, { roughness: 0.5 })); this.wheel.position.set(0, 1.35, 5.42); this.wheel.rotation.x = -0.35; S.add(this.wheel); this.world.box(0, 5.5, 1, 0.8, 0, 1.8);
    // the way down
    G.push(dye(new THREE.TorusGeometry(0.82, 0.05, 6, 28), brass, M4(-4.9, 0.05, 1.8, Math.PI / 2))); const hole = new THREE.Mesh(new THREE.CircleGeometry(0.8, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#05040a' })); hole.position.set(-4.9, 0.02, 1.8); S.add(hole); for (let i = 0; i < 4; i++) G.push(dye(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), iron, M4(-4.9 + Math.cos(2 + i * 0.75) * 0.86, 0.5, 1.8 + Math.sin(2 + i * 0.75) * 0.86))); this.world.box(-4.9, 1.8, 1.3, 1.3, 0, 1.3);
    const all = fuse(G, { roughness: 0.45, metalness: 0.45, side: THREE.DoubleSide }); all.castShadow = false; S.add(all);
    // shafts from the window down through the dust
    const ray = canvasTex(64, 128, (g) => { const l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(255,255,255,0.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 128); const e = g.createLinearGradient(0, 0, 64, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.5, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = e; g.fillRect(0, 0, 64, 128); }, 1); this.tex.push(ray);
    if (!low) for (const [x, c] of [[-2, '#a8c0ff'], [-0.6, '#ffd8a0'], [0.9, '#c8ffe0'], [2.2, '#ffb0b8']] as [number, string][]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 7.4), new THREE.MeshBasicMaterial({ map: ray, color: c, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, 2.5, -3.6); m.rotation.x = 0.98; S.add(m); this.rays.push(m); }
    const dp = new Float32Array(240 * 3); for (let i = 0; i < 240; i++) dp.set([Math.cos(i * 2.4) * ((i * 0.618) % 1) * 6, ((i * 0.377) % 1) * 7, Math.sin(i * 2.4) * ((i * 0.618) % 1) * 6], i * 3); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: softTex('glow'), size: 0.045, color: '#ffeccc', transparent: true, opacity: 0.6, depthWrite: false })); S.add(this.dust);
    const l = new THREE.DirectionalLight('#cfd8ff', 1.5); l.position.set(1, 6, -7); S.add(l);
    this.spots.push({ id: 'window', label: 'The Fourteenfold Window', verb: 'look closely', x: 0, z: -4.7, r: 1.9, top: 2.6 }, { id: 'wheel', label: 'The beam’s wheel', verb: 'turn the beam', x: 0, z: 4.7, r: 1.5, top: 2.3 }, { id: 'crystal', label: 'The crystal', verb: 'look', x: 0, z: 1.5, r: 1.2, top: 3.6 }, { id: 'down', label: 'The stair', verb: 'go down', x: -4.0, z: 1.5, r: 1.1, top: 1.6 });
    this.round = WR - 0.75; this.start(-2.4, 1.6, 2.85); this.cam.pitch = 0.12; this.cam.dist = 6.2; this.hang(s.refraction.hung);
  }
  ready() { return Promise.all([super.ready(), this.street.loaded]); }
  setPlans(p: FacetPlan[] | null) { this.plans = p; this.snapped = 0; }
  /** the offer that pane `i` holds, if any */
  offer(i: number) { const k = OFFERS.indexOf(i); return k >= 0 && this.plans ? this.plans[k] ?? null : null; }
  /** the three things you have hung on the hooks, as labels on string */
  hang(ids: string[]) { this.hung.clear(); ids.slice(0, 3).forEach((id, i) => { const a = Math.PI / 2 + (i - 1) * 0.62, m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2), new THREE.MeshBasicMaterial({ map: paint(256, 122, (g) => { g.fillStyle = '#e8dcc0'; g.beginPath(); g.moveTo(30, 4); g.lineTo(226, 4); g.lineTo(252, 61); g.lineTo(226, 118); g.lineTo(30, 118); g.lineTo(4, 61); g.fill(); g.fillStyle = '#2a2028'; g.font = '600 25px Georgia, serif'; g.textAlign = 'center'; const w = (HEIRLOOMS[id]?.name ?? id).split(' '), k = Math.ceil(w.length / 2); g.fillText(w.slice(0, k).join(' '), 128, 54, 210); g.fillText(w.slice(k).join(' '), 128, 88, 210); }), side: THREE.DoubleSide })); m.position.set(Math.cos(a) * 0.72, 0.9, Math.sin(a) * 0.72); m.rotation.y = -a + Math.PI / 2; this.hung.add(m); }); }
  /** the camera square on to the window */
  readonly atWindow = { pos: new THREE.Vector3(0, 3.3, -1.5), look: new THREE.Vector3(0, WY - 0.42, WZ), fov: 76, k: 3.2 };
  /** the middle of pane `i`, in the world */
  mid(i: number) { const a = angleOf(i), r = (HOLE + RIM) * 0.53; return new THREE.Vector3(Math.cos(a) * r, WY + Math.sin(a) * r, WZ); }
  pick(i: number) { this.glowed = i; if (!this.edge) { this.edge = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: new THREE.Color(2, 1.5, 0.7) })); this.scene.add(this.edge); } this.edge.visible = i >= 0; if (i >= 0) { this.edge.geometry.dispose(); const q = this.panes[i]; this.edge.geometry = new THREE.EdgesGeometry(q.geometry, 20); this.edge.position.copy(q.position).setZ(q.position.z + 0.05); } }
  private edge: THREE.LineSegments | null = null;
  tick(dt: number, t: number, r: THREE.WebGLRenderer, o: { calm: boolean; hot?: number; spin?: number }) {
    if (this.street.ok && this.snapped < 14) { const i = this.snapped++, p = this.offer(i); this.street.snap(r, this.rt[i], p ? dressFor(p) : WAYS[i].d); this.panes[i].visible = this.pool[i].visible = true; } // one a frame
    this.panes.forEach((m, i) => { const mat = m.material as THREE.MeshBasicMaterial, off = this.plans && this.offer(i), sel = i === this.glowed; const k = i === 13 ? 1 : sel ? 1.9 : this.glowed >= 0 ? (off ? 0.6 : 0.34) : off ? 1.1 + (o.calm ? 0 : Math.sin(t * 1.4 + i) * 0.1) : 0.85; mat.color.setScalar(mat.color.r + (k - mat.color.r) * Math.min(1, dt * 7)); if (i === 13) mat.color.setRGB(1.25, 0.95, 0.85); });
    const u = (this.gem.material as THREE.ShaderMaterial).uniforms; u.uT.value = o.calm ? 0 : t; u.uHot.value = o.hot ?? 0; this.gem.rotation.y = (o.calm ? 0 : t * 0.09) + (o.spin ?? 0); this.gem.position.y = 2.2 + (o.calm ? 0 : Math.sin(t * 0.7) * 0.03); this.gemLight.intensity = 16 + (o.hot ?? 0) * 60; if (!o.calm) { this.dust.position.y = Math.sin(t * 0.11) * 0.3; this.dust.rotation.y = t * 0.006; } this.rayK += ((this.shot ? 0 : 1) - this.rayK) * Math.min(1, dt * 3); this.rays.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = (0.055 + (o.calm ? 0 : Math.sin(t * 0.3 + i * 1.7) * 0.02)) * this.rayK; }); this.sky.update(t, 0, this.eye3.position); void this.low;
  }
  turnWheel(a: number) { this.wheel.rotation.z = a; }
  dispose() { this.rt.forEach((r) => r.dispose()); this.tex.forEach((x) => x.dispose()); this.street.dispose(); super.dispose(); }
}

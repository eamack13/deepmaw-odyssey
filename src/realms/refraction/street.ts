// One street, fourteen times. A small copy of a Nexus street that can be dressed as any of the ways it might have gone,
// and photographed once for each pane of the Fourteenfold Window.
import * as THREE from 'three';
import { softTex } from '../nexus/kit3d';
import type { GameState } from '../../state/gamestate';
import type { FacetPlan } from '../../refraction/plan';
import { PALETTES } from '../../refraction/frames';
import { at, mergeKit, type KitPart } from '../../engine/kit';
import { mulberry32 } from '../../engine/rng';
import { A } from '../nexus/assets3d';
import { lampPost, lighthouse } from '../nexus/kit3d';
import { townhouse } from '../nexus/districts';
import { DiverModel, diverLook } from '../nexus/diverModel';

export interface Dress { top: string; low: string; sun: string; sunAt: [number, number, number]; power: number; sky: number; fog: number; fall?: 'snow' | 'paper' | 'ash' | 'leaf' | 'rain'; no?: boolean; two?: boolean; you?: boolean; sea?: number; seaCol?: string; lamps?: boolean; over?: boolean; lean?: number; green?: boolean }
const N = (o: Partial<Dress>): Dress => ({ top: '#1c1a34', low: '#4a3a5a', sun: '#8a90e0', sunAt: [-4, 6, 3], power: 1.6, sky: 1.1, fog: 0.018, ...o });
/** what each pane shows, and what is said if you look closely */
export const WAYS: { d: Dress; say: string }[] = [
  { d: N({ top: '#8a98b0', low: '#dfe6f0', sun: '#ffffff', power: 1.6, sky: 2.4, fog: 0.04, fall: 'snow' }), say: 'It’s snowing. Nobody’s swept. There’s one line of footprints, and they stop.' },
  { d: N({ no: true, low: '#5a4a6a' }), say: 'There’s no Lighthouse. Nobody in the street is looking up. Nobody seems to know that they might.' },
  { d: N({ you: true, low: '#7a5a5a', lamps: true }), say: 'It’s you, from behind. You look round. You were both a little late.' },
  { d: N({ top: '#d8b070', low: '#ffe8b8', sun: '#ffd890', sunAt: [-7, 4, 2], power: 4.4, sky: 2, fog: 0.014 }), say: 'Noon, and dry, and warm. Somebody’s hung out washing. It looks as if it’s for ever.' },
  { d: N({ sea: 1.9, seaCol: '#1c5a6a', top: '#16304a', low: '#4a8a94', lamps: true }), say: 'The water’s up to the sills. There’s a kettle on in one of the windows, all the same.' },
  { d: N({ top: '#04040c', low: '#14102a', power: 0.4, sky: 0.45, lamps: true, fog: 0.03 }), say: 'It’s night here. It has been for some time. Someone’s left all the lamps on, in case.' },
  { d: N({ top: '#5a8a6a', low: '#cfe0a0', sun: '#fff0b0', sunAt: [5, 6, 2], power: 3, sky: 1.8, green: true, fall: 'leaf' }), say: 'It’s all gone to leaves. A deer looks in at the baker’s. You’re fairly sure it’s a deer.' },
  { d: N({ top: '#3a1a18', low: '#d06a3a', sun: '#ff9a50', sunAt: [3, 2, -6], power: 3, sky: 1, fog: 0.05, fall: 'ash' }), say: 'The war came down this street, and went the other way. The doors are open. The tea’s still out.' },
  { d: N({ over: true, top: '#2a3458', low: '#b8a0c8', sky: 1.6 }), say: 'It’s the right way up. You’re the one who isn’t.' },
  { d: N({ top: '#b8a888', low: '#f4e8cc', sun: '#fff4d8', power: 2.2, sky: 2.2, fall: 'paper', fog: 0.03 }), say: 'It’s raining letters. People have put up umbrellas. Nobody’s reading any.' },
  { d: N({ top: '#0a4a5a', low: '#2a9a9a', sun: '#a0fff0', sunAt: [0, 9, 0], power: 2.4, sky: 1.4, fog: 0.05, seaCol: '#0a4a5a' }), say: 'This one’s under the sea. It’s doing very well. A small shoal waits to cross.' },
  { d: N({ two: true, low: '#8a6a9a', top: '#2a2050', lamps: true }), say: 'There are two Lighthouses. They’re keeping quite different time.' },
  { d: N({ lamps: true }), say: 'This one’s only the street. It’s the one you walked down, to get here.' },
  { d: N({ top: '#050308', low: '#0c0810', power: 0, sky: 0.05, fog: 0.09 }), say: 'No.' },
];
/** a street as one of the offered Facets would have it */
export function dressFor(p: FacetPlan): Dress {
  const c = PALETTES[p.atmos.palette] ?? PALETTES.ash, night = p.atmos.hour === 'long night', w = p.atmos.weather; const fall = w === 'snow' || w === 'storm' ? (w === 'snow' ? 'snow' : 'rain') : w === 'warm rain' ? 'rain' : w === 'falling paper' ? 'paper' : w === 'ash' ? 'ash' : w === 'leaves' ? 'leaf' : undefined;
  return N({ top: c.bg, low: c.warm, sun: c.warm, sunAt: p.atmos.hour === 'dawn' ? [6, 2, -5] : p.atmos.hour.startsWith('noon') ? [2, 9, 2] : [-6, 3, 1], power: night ? 0.6 : 3, sky: night ? 0.7 : 1.7, lamps: night || p.atmos.light.startsWith('lantern') || p.atmos.light === 'candle', fog: w === 'fog' ? 0.07 : 0.022, fall });
}

export class Street {
  readonly scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(56, 1, 0.1, 160); private house = new THREE.Group(); private light1: THREE.DirectionalLight; private hemi: THREE.HemisphereLight; private sky: THREE.Mesh; private tower: THREE.Group; private tower2: THREE.Group; private fall: THREE.Points; private lamps: { on: THREE.Object3D; off: THREE.Object3D }[] = []; private sea: THREE.Mesh; private you: DiverModel; private moss: THREE.Mesh; ok = false; readonly loaded: Promise<void>;
  constructor(s: GameState) {
    const S = this.scene; this.light1 = new THREE.DirectionalLight('#ffffff', 2); this.hemi = new THREE.HemisphereLight('#ffffff', '#4a4050', 1); S.add(this.light1, this.hemi); S.fog = new THREE.FogExp2('#ffffff', 0.02);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec3 v; uniform vec3 a, b; void main(){ float y = normalize(v).y; gl_FragColor = vec4(mix(b, a, smoothstep(-0.02, 0.55, y)), 1.); }' })); S.add(this.sky);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(9, 70).rotateX(-Math.PI / 2), A.plazaCobble()); const uv = g.geometry.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3.6, uv.getY(i) * 28); g.position.z = -28; S.add(g, this.house);
    this.tower = lighthouse().group; this.tower.scale.setScalar(0.8); this.tower.position.set(1.5, -1.5, -58); this.tower2 = this.tower.clone(); this.tower2.position.set(-9, -1.5, -70); S.add(this.tower, this.tower2);
    for (const [x, z] of [[-3, -8], [3, -17], [-3, -27]]) { const on = lampPost(true), off = lampPost(false); for (const o of [on, off]) { o.position.set(x, 0, z); S.add(o); } this.lamps.push({ on, off }); }
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 90).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1c5a6a', roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.88 })); this.sea.position.z = -30; S.add(this.sea);
    const R = mulberry32(8), p = new Float32Array(700 * 3); for (let i = 0; i < 700; i++) p.set([(R() - 0.5) * 12, R() * 9, -1.5 - R() * 24], i * 3); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.fall = new THREE.Points(pg, new THREE.PointsMaterial({ map: softTex('glow'), depthWrite: false, size: 0.09, color: '#fff', transparent: true, opacity: 0.95 })); S.add(this.fall);
    const mg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#4a7a3a', roughness: 1, flatShading: true }), 90), m = new THREE.Matrix4(); for (let i = 0; i < 90; i++) { const q = i % 2 ? 1 : -1, r = 0.35 + R() * 0.9; m.makeScale(r, r * (0.6 + R() * 0.7), r); m.setPosition(q * (3.2 + R() * 1.6), R() < 0.4 ? R() * 0.4 : R() * 7, -4 - R() * 40); mg.setMatrixAt(i, m); } this.moss = mg; S.add(mg);
    this.you = new DiverModel(diverLook(s)); this.you.group.position.set(0.7, 0, -4.4); this.you.group.rotation.y = Math.PI; S.add(this.you.group);
    const parts: KitPart[] = []; for (const [x, z, n, st, seed] of [[-6.9, -6, 3, 3, 21], [-6.9, -12.4, 3, 4, 22], [-6.9, -18.8, 3, 3, 23], [-6.9, -25.2, 3, 4, 24], [-6.9, -31.6, 3, 3, 25], [6.9, -4.6, 3, 4, 31], [6.9, -11, 3, 3, 32], [6.9, -17.4, 3, 3, 33], [6.9, -23.8, 3, 4, 34], [6.9, -30.2, 3, 3, 35]] as number[][]) townhouse(parts, x, 0, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, n, st, seed);
    parts.push({ pack: 'qp', name: 'Bench', m: at(-3.1, 0, -5, Math.PI / 2) }, { pack: 'qv', name: 'Prop_Crate', m: at(3.2, 0, -9.4, 0.3) }, { pack: 'qp', name: 'Barrel', m: at(3.2, 0, -7.8) });
    this.loaded = Promise.all([mergeKit(parts, 'nexus', { shadows: false }).then((h) => this.house.add(h)), this.you.loaded]).then(() => { this.ok = true; });
  }
  dress(d: Dress) {
    const u = (this.sky.material as THREE.ShaderMaterial).uniforms; u.a.value.set(d.top); u.b.value.set(d.low); (this.scene.fog as THREE.FogExp2).color.set(d.low); (this.scene.fog as THREE.FogExp2).density = d.fog; this.light1.color.set(d.sun); this.light1.intensity = d.power; this.light1.position.set(...d.sunAt).multiplyScalar(10); this.hemi.intensity = d.sky; this.hemi.color.set(d.low).lerp(new THREE.Color('#ffffff'), 0.45); this.tower.visible = !d.no; this.tower2.visible = !!d.two; this.you.group.visible = !!d.you; this.moss.visible = !!d.green;
    for (const l of this.lamps) { l.on.visible = !!d.lamps; l.off.visible = !d.lamps; } this.sea.visible = d.sea != null; if (d.sea != null) { this.sea.position.y = d.sea - 0.5; (this.sea.material as THREE.MeshStandardMaterial).color.set(d.seaCol!); }
    this.fall.visible = !!d.fall; const m = this.fall.material as THREE.PointsMaterial; m.color.set({ snow: '#ffffff', paper: '#fff8e4', ash: '#2a1c18', leaf: '#e0a83a', rain: '#c8d8f0' }[d.fall ?? 'snow']); m.size = { snow: 0.13, paper: 0.26, ash: 0.12, leaf: 0.2, rain: 0.08 }[d.fall ?? 'snow'];
    this.cam.position.set(-0.3, d.sea != null ? 2.5 : 1.75, 1.2); this.cam.up.set(0, d.over ? -1 : 1, 0); this.cam.lookAt(0.55, 3.6, -20);
  }
  /** one photograph */
  snap(r: THREE.WebGLRenderer, to: THREE.WebGLRenderTarget, d: Dress) { this.dress(d); const was = r.getRenderTarget(), sh = r.shadowMap.enabled; r.shadowMap.enabled = false; r.setRenderTarget(to); r.clear(); r.render(this.scene, this.cam); r.setRenderTarget(was); r.shadowMap.enabled = sh; }
  dispose() { this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); }); this.scene.clear(); }
}

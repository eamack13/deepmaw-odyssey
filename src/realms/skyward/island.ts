// The way home (docs/story.md: Pip and Bramble's best ending). Two seats, nine-metre span, and you flying beside it.
// There's no score, no fuel and no way to lose. Their glider is heavy and a bit tired: near you it lifts, on its own it sinks,
// and if it gets down to the water it bounces, and they tell you about it. Then there's an island.
import * as THREE from 'three';
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { ZONES, craftTier, morphStage } from '../../systems/skyward';
import { FlightScene3D, FOV } from './flight3d';
import { clear2D } from '../../engine/gl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildCraft } from './craft';
import { Folk } from './nestFolk';
import { loadNest } from './nestModels';
import { HOME, homeIsland, rockMat, stack } from './rock';
import { makeProp } from './skyModels';
import { label } from './hud';
import { ISLAND_TALK, type Said } from '../../story/island';

export const ROCK = 760, WARM: [number, number][] = [[900, 40], [1010, 44], [1120, 48], [1240, 52], [1360, 60]], ISLAND = 1560, TOP = 15, SPEED = 25, NEAR = 26;
/** the numbers of it, apart from the picture: where the two of you are, and how far there is to go */
export interface Pair { x: number; y: number; vy: number; hx: number; hy: number; hv: number; near: number; bounces: number; held: number }
export const startPair = (): Pair => ({ x: 0, y: 34, vy: 0, hx: 25, hy: 30, hv: 0, near: 1, bounces: 0, held: 0 });
export function warmAt(x: number): number { for (const [w, r] of WARM) { const d = Math.abs(x - w); if (d < r / 2) return 1 - d / r; } return 0; }
export function stepPair(p: Pair, stick: number, dt: number): void {
  p.x += SPEED * dt; const lift = warmAt(p.x) * 26; p.vy += ((stick * 17 + lift * 0.6) - p.vy) * Math.min(1, dt * 2.6); p.y = Math.max(5, Math.min(96, p.y + p.vy * dt)); if (p.y >= 96 || p.y <= 5) p.vy = 0;
  const d = Math.hypot(p.x + 25 - p.hx, p.y - p.hy), close = d < NEAR ? 1 : 0; p.near += (close - p.near) * Math.min(1, dt * 2.4); if (close) p.held += dt;
  // near you they follow your height; alone they sink, quite slowly, telling each other it's fine
  const want = close ? Math.max(-9, Math.min(12, (p.y - 3 - p.hy) * 0.9)) : -5.2; p.hv += (want + warmAt(p.hx) * 14 - p.hv) * Math.min(1, dt * 1.8); p.hy = Math.min(92, p.hy + p.hv * dt); p.hx = p.x + 25 + Math.sin(p.x * 0.013) * 5;
  if (p.hy < 3.4) { p.hy = 3.4; p.hv = 15; p.bounces++; }
}

export class IslandFlight {
  p = startPair(); t = 0; done = false; speaker = ''; /** 0..1: coming down on the grass */ land = 0; private from = { y: 0, hy: 0 };
  private s3: FlightScene3D; private pair = new THREE.Group(); private folk: Folk[] = []; private ppm = 5; private camY = 0; private camX = 0; private stick = 0; private last = 0; private said: { l: Said; t: number } | null = null; private at = 0; private mouse = { x: -1, y: -1, on: false }; private bounced = 0; private lit = 0; private stand = new THREE.Group();
  constructor(private D: DeepAPI, private s: GameState) {
    this.s3 = new FlightScene3D({ ...ZONES[5], boss: 'snapjaw' }, 18, [], s.settings.quality); const S = this.s3.scene, L = this.s3.L; this.s3.bare = [ISLAND - 150, ISLAND + 520]; this.s3.weather([], WARM.map(([x, w]) => ({ x: x - w / 2, w, h: 90 })));
    const c = buildCraft(3, -1, { dye: [0xd8584a, 0xfff0d0], up: { wings: 4, body: 4, glider: 3 } }).g; this.pair.add(c); S.add(this.pair);
    void Promise.all([loadNest('nestA'), loadNest('nestB')]).then(([a, b]) => { [a, b].forEach((m, i) => { const f = new Folk(m, 0.3, i * 8 + 3); f.group.position.set(i ? -0.17 : 0.1, 0.07, 0); f.group.rotation.y = Math.PI / 2 - 0.45; f.wind = 1; this.pair.add(f.group); this.folk.push(f);
      const g = new Folk(m, 6.4, i * 5 + 2); g.group.position.set(ISLAND + (i ? 101 : 91), TOP + (i ? 1.4 : 0.9), i ? -3.4 : 2); g.group.rotation.y = i ? -0.5 : 0.9; this.stand.add(g.group); this.folk.push(g); }); });
    // the split rock: one stack that isn't one any more, and the gap you go through
    for (const [i, x, z, h, lean] of [[0, ROCK - 26, -26, 74, -0.1], [1, ROCK + 22, -20, 60, 0.12]] as number[][]) { const m = new THREE.Mesh(stack(31 + i, [[23, -10], [19, 4], [13, h * 0.5], [14.5, h * 0.78], [7, h]], { rough: 0.55, lean, top: true }), rockMat(L, 24, { mossy: 0.6 })); m.position.set(x, 0, z); S.add(m); }
    const isle = homeIsland(L, TOP); isle.position.x = ISLAND - (HOME.cx - HOME.rx); S.add(isle);
    const put = (n: string, size: number, x: number, z: number, r = 0) => void makeProp(n, size).then((o) => { o.position.set(ISLAND + x, TOP + 0.6, z); o.rotation.y = r; S.add(o); });
    for (const [x, z, h, r] of [[44, -26, 22, 1], [66, -40, 26, 2.6], [118, -22, 24, 4], [138, -40, 21, 0.4], [88, -52, 25, 5]]) put(['palm1', 'palm2', 'palm3'][Math.round(x) % 3], h, x, z, r); put('barrel', 2.8, 70, -4); put('chest', 3, 124, -4, 0.5);
    // the ladder in her picture. It goes up the tallest palm, and stops
    const wood = new THREE.MeshStandardMaterial({ color: 0xa87848, roughness: 0.8 }), lad = new THREE.Group(), bar = (w: number, h: number, x: number, y: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), wood); m.position.set(x, y, 0); lad.add(m); }; for (const x of [-1.3, 1.3]) bar(0.36, 17, x, 8.5); for (let i = 0; i < 8; i++) bar(2.6, 0.3, 0, 1.6 + i * 2); lad.position.set(ISLAND + 118, TOP + 0.6, -19); lad.rotation.x = -0.14; S.add(lad);
    // the nest, kept very clean, and its plate
    const nest = new THREE.Group(), twig = new THREE.MeshStandardMaterial({ color: 0x9a7448, roughness: 0.95 }), P: THREE.BufferGeometry[] = []; for (let i = 0; i < 70; i++) { const a = i * 2.399, k = (i % 5) / 5, g = new THREE.CylinderGeometry(0.16, 0.12, 5 + (i % 3), 5); g.rotateZ(Math.PI / 2); g.rotateY(-a + Math.PI / 2 + ((i % 7) - 3) * 0.1); g.rotateX(((i % 3) - 1) * 0.12); g.translate(Math.cos(a) * (4 + k * 1.1), 0.4 + k * 1.9, Math.sin(a) * (4 + k * 1.1)); P.push(g); } nest.add(new THREE.Mesh(mergeGeometries(P, false)!, twig)); const floor = new THREE.Mesh(new THREE.CylinderGeometry(4, 3.6, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0xd8bc84, roughness: 1 })); floor.position.y = 0.4; nest.add(floor);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c2 = cv.getContext('2d')!; c2.fillStyle = '#d8a94a'; c2.fillRect(0, 0, 256, 96); c2.strokeStyle = '#7a5418'; c2.lineWidth = 6; c2.strokeRect(8, 8, 240, 80); c2.fillStyle = '#4a3008'; c2.font = 'bold 54px Georgia, serif'; c2.textAlign = 'center'; c2.fillText('P + B', 128, 66); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const plate = new THREE.Mesh(new THREE.BoxGeometry(4, 1.5, 0.15), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4, metalness: 0.3 })); plate.position.set(0, 1.6, 6.35); plate.rotation.x = -0.25; nest.add(plate); nest.position.set(ISLAND + 100, TOP + 0.6, -4); S.add(nest);
    this.stand.visible = false; S.add(this.stand); this.frame(0);
  }
  private talk(id: string) { const l = ISLAND_TALK.find((q) => q.id === id); if (l) { this.said = { l, t: 0 }; this.D.audio.tone(this.D.audio.midi(l.who === 'pip' ? 64 : 71), 0.14, 'triangle', 0.03, 40, 0); } }
  update(dt: number) {
    const D = this.D, I = D.Input, p = this.p; this.t += dt; if (this.said) this.said.t += dt;
    if (I.mx !== this.mouse.x || I.my !== this.mouse.y) { this.mouse.on = this.mouse.x >= 0; this.mouse.x = I.mx; this.mouse.y = I.my; } I.clicks.length = 0;
    const up = D.held('up'), down = D.held('down'); if (up || down) this.mouse.on = false; let want = up ? 1 : down ? -1 : 0; if (this.mouse.on) want = Math.max(-1, Math.min(1, (this.sy(p.y) - I.my) / (D.V.h * 0.2))); this.stick += (want - this.stick) * Math.min(1, dt * 6);
    if (p.x < ISLAND + 8) { stepPair(p, this.stick, dt); this.from = { y: p.y, hy: p.hy }; if (p.x > ISLAND - 90) { const k = Math.min(1, dt * 1.6); p.y += Math.max(0, TOP + 16 - p.y) * k; p.hy += Math.max(0, TOP + 13 - p.hy) * k; } }
    else { // the last bit flies itself: down on the grass, side by side
      this.land = Math.min(1, this.land + dt / 5.2); const e = this.land, q = 1 - (1 - e) * (1 - e); p.x = ISLAND + 8 + q * 62; p.hx = p.x + 25 + q * 3; p.y = this.from.y + (TOP + 3.4 - this.from.y) * Math.min(1, e * 1.5) ** 1.4; p.hy = this.from.hy + (TOP + 3.8 - this.from.hy) * Math.min(1, e * 1.35) ** 1.4; p.vy = p.hv = -3 * (1 - e); this.stick = 0;
      if (this.land >= 1) { this.stand.visible = true; this.lit += dt; if (this.lit > 1.4) this.done = true; } }
    if (p.bounces > this.bounced) { this.bounced = p.bounces; this.s3.event('skip', p.hx, 2, 10, this.s.settings.reducedMotion); D.audio.noise(0.4, 0.14, 700, 0.7, 'lowpass'); if (p.bounces <= 2) this.talk('bounce' + p.bounces); }
    // what they say, in order, by how far along you are
    while (this.at < ISLAND_TALK.length && ISLAND_TALK[this.at].x >= 0 && p.x >= ISLAND_TALK[this.at].x) { const l = ISLAND_TALK[this.at++]; if (!l.when || l.when(this.s)) this.talk(l.id); }
    this.frame(dt);
  }
  /** once you're down: close in on the nest, with the talk underneath */ private arrived = 0;
  private frame(dt: number) { const { D, p } = this, V = D.V; if (this.arrived) { this.ppm = (V.h / 34) * (1 + (this.s.settings.reducedMotion ? 0 : Math.min(0.12, this.arrived * 0.004))); this.camX = ISLAND + 97 - V.w / 2 / this.ppm; this.camY = TOP + 8 - (V.h * 0.6 - 150) / this.ppm; return; } const e = (k: number) => (dt ? Math.min(1, dt * k) : 1), mid = Math.max(p.y, p.hy); this.ppm += (Math.max(4.2, Math.min(7.4, (V.h * 0.5) / (Math.max(mid, 12) + 24))) - this.ppm) * e(1.6); const rise = Math.max(0, mid - (V.h * 0.5) / this.ppm); this.camY += (rise - this.camY) * e(2.4); this.camX = p.x - (V.w * 0.34) / this.ppm; }
  private waterY() { return this.D.V.h - 150 + this.camY * this.ppm; } private sx(x: number) { return (x - this.camX) * this.ppm; } private sy(y: number) { return this.waterY() - y * this.ppm; }
  render() {
    const { D, p, t, ppm } = this, V = D.V, set = this.s.settings, dt = Math.max(0, Math.min(0.1, t - this.last)); this.last = t; if (this.done) { this.arrived += dt || 1e-3; this.t += dt; this.frame(0); } const px = 84 + 7 * (ppm - 3), s = px / ppm, wy = this.waterY();
    this.pair.scale.setScalar(this.done ? 11 : s * 1.35); this.pair.position.set(this.done ? ISLAND + 126 : p.hx, this.done ? TOP + 3 : p.hy + s * 0.05, this.done ? -8 : -6); if (this.done) this.folk.forEach((f, i) => { if (f.group.parent === this.pair) f.group.visible = false; void i; }); this.pair.rotation.set(0.3 + Math.sin(t * 1.1) * 0.05, -0.14, Math.max(-0.5, Math.min(0.5, p.hv * 0.03)) + Math.sin(t * 0.8) * 0.03);
    const who = this.done ? this.speaker : this.said && this.said.t < 3 ? this.said.l.who : ''; this.folk.forEach((f, i) => { f.talk = who === (i % 2 === 0 ? 'pip' : 'bramble') ? 1 : 0; f.update(dt); });
    this.s3.render({ camX: this.camX, ppm, Vw: V.w, Vh: V.h, wy, horizon: Math.min(V.h * 1.15, wy - V.h * 0.05 - this.camY * ppm * 0.5), x: p.x, y: p.y, vx: SPEED * (1 - this.land), vy: p.vy, pitch: p.vy * 0.03, stick: this.stick, t, dt, tier: craftTier(this.s.sky), morph: morphStage(this.s.sky), up: this.s.sky.up, boosts: 0, burning: false, warn: 0, flying: !this.done, phase: this.land > 0.9 ? 'ready' : 'fly', ride: 0, quality: set.quality, reduced: set.reducedMotion, craftPx: px });
    clear2D(D.ctx); void FOV; const ctx = D.ctx;
    const glow = p.near * (1 - this.land); if (glow > 0.05) D.ui.glow(this.sx(p.hx), this.sy(p.hy), 90, '#ffd890', 0.28 * glow);
    if (this.t < 7 && this.land === 0) label(D, 'Stay near them. They fly better.', V.w / 2, V.h * 0.16, 20, '#fff0c8', 'center', Math.min(1, this.t, (7 - this.t)));
    else if (p.near < 0.4 && this.land === 0) label(D, p.hy < p.y ? 'They’re sinking. Go down to them.' : 'Go up to them.', V.w / 2, V.h * 0.16, 18, '#ffd8b0', 'center', 0.9);
    const q = this.done ? null : this.said; if (q) { const life = 2.4 + q.l.t.length * 0.045, a = Math.min(1, q.t * 5, (life - q.t) * 3); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.font = `600 21px ${D.util.FONT_U}`; const w = Math.min(V.w - 60, ctx.measureText(q.l.t).width + 56), y = V.h - 92; ctx.fillStyle = 'rgba(30,22,44,0.82)'; ctx.beginPath(); ctx.roundRect(V.w / 2 - w / 2, y - 34, w, 68, 14); ctx.fill(); ctx.restore();
      D.ui.txt(q.l.who === 'pip' ? 'Pip' : 'Bramble', V.w / 2, y - 14, 14, q.l.who === 'pip' ? '#ffb36a' : '#f4a0c8', 'center', D.util.FONT_U, 800, a); D.ui.txt(q.l.t, V.w / 2, y + 12, 20, '#fff6e6', 'center', D.util.FONT_U, 600, a); } else this.said = null; }
    const veil = this.done ? 1 - this.arrived * 0.8 : (this.lit - 0.5) * 1.1; if (veil > 0) { ctx.fillStyle = `rgba(255,244,220,${Math.min(1, veil)})`; ctx.fillRect(0, 0, V.w, V.h); }
  }
  dispose() { this.s3.dispose(); }
}

// The Evening Tide: the paper pinned up by the Lighthouse (docs/worlds/refraction.md, 8.5 and 8.6), and what goes quietly wrong
// in a town that's been turned (8.7): thirteen strokes, snow in one place, a third mug, and you, walking your old way (8.8).
import * as THREE from 'three';
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { BEND } from '../../refraction/bends';
import { slipsFor } from '../../refraction/gossip';
import { UNIT, echoAt, echoFor, keepEcho, Recorder, type Pt } from '../../refraction/echo';
import { MISSING } from '../../refraction/frames';
import { M4, dye, fuse } from './own/rush-fair';
import { DiverModel, canvasTex, diverLook } from './diverModel';
import { softTex } from './kit3d';
import type { Plaza } from './plaza';
import { HERE } from './places';

export const PAPER = HERE.paper;
const SNOW = HERE.snow;

const WEATHER: Record<string, string> = { still: 'None. It’s been cancelled.', storm: 'Storm, and then the storm’s friends.', snow: 'Snow. It’s not staying, it says.', 'warm rain': 'Rain, warm, from the usual direction.', fog: 'Fog. If you can read this, it’s lifted.', 'falling paper': 'Paper, falling. Please return any with writing on.', ash: 'Ash, from something that’s already over.', leaves: 'Leaves. There are no trees. Don’t write in.' };

const ADS = ['For sale: ladder, one side only. Would suit somebody patient.', 'Lost: Tuesday. Reward.', 'Room to let above the clockmaker’s. Quiet except on the hour, and the hour’s negotiable.', 'Will the gentleman who left his shadow at the Tin Whistle please collect it. It’s started ordering.', 'Lessons in whistling. No results, no fee. No whistling either, so far.', 'Wanted: second oar.', 'The Queue meets as usual. New members should join at the back and work up.'];

/** a board on two posts with a small tiled roof, and the paper pinned to it */
export class NoticeBoard {
  readonly group = new THREE.Group(); private boxed = false;
  constructor(scene: THREE.Scene, y: number) {
    const w = '#5a4028', d = '#46321f', P = [-0.62, 0.62].flatMap((x) => [dye(new THREE.BoxGeometry(0.11, 2.05, 0.11), d, M4(x, 1.02, 0)), dye(new THREE.CylinderGeometry(0.13, 0.17, 0.12, 8), '#6a6474', M4(x, 0.06, 0))]);
    P.push(dye(new THREE.BoxGeometry(1.34, 0.96, 0.06), w, M4(0, 1.42, 0))); for (const e of [-1, 1]) P.push(dye(new THREE.BoxGeometry(1.42, 0.07, 0.1), d, M4(0, 1.42 + e * 0.49, 0.01)));
    for (const e of [-1, 1]) P.push(dye(new THREE.BoxGeometry(1.76, 0.05, 0.42), '#6e3a34', M4(0, 2.14, e * 0.17, e * 0.5))); P.push(dye(new THREE.BoxGeometry(1.8, 0.07, 0.09), '#8a4a40', M4(0, 2.24, 0)));
    const T = canvasTex(256, 320, (g) => { g.fillStyle = '#e9dfc6'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#2a241e'; g.textAlign = 'center'; g.font = '700 31px Georgia, serif'; g.fillText('The Evening Tide', 128, 40); g.fillRect(14, 52, 228, 3); for (let c = 0; c < 2; c++) for (let i = 0; i < 17; i++) { g.globalAlpha = i % 6 === 0 ? 0.85 : 0.42; g.fillRect(16 + c * 118, 70 + i * 14, i % 5 === 4 ? 62 : 104, i % 6 === 0 ? 7 : 4); } }, 2);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.76), new THREE.MeshStandardMaterial({ map: T, roughness: 0.95, emissive: '#ffffff', emissiveMap: T, emissiveIntensity: 0.16 })); p.position.set(-0.24, 1.42, 0.036); p.rotation.z = 0.025;
    const S: THREE.BufferGeometry[] = []; ([[0.34, 1.62, 0.3, 0.2, '#d8c9a0', -0.07], [0.42, 1.33, 0.24, 0.3, '#c9d2c4', 0.05], [0.17, 1.19, 0.18, 0.14, '#e4c0a8', 0.1]] as [number, number, number, number, string, number][]).forEach(([x, Y, a, b, c, r]) => { S.push(dye(new THREE.PlaneGeometry(a, b), c, M4(x, Y, 0.036, 0, 0, r)), dye(new THREE.SphereGeometry(0.014, 8, 6), '#b8443a', M4(x, Y + b * 0.4, 0.045))); }); S.push(dye(new THREE.SphereGeometry(0.016, 8, 6), '#d9b45a', M4(-0.24, 1.77, 0.05)));
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.25, 0.6) })); l.position.set(0, 1.99, 0.16); this.group.add(fuse(P, { roughness: 0.85 }), fuse(S, { roughness: 0.95 }), p, l); this.group.position.set(PAPER.x, y, PAPER.z); this.group.rotation.y = PAPER.face; this.group.visible = false; scene.add(this.group);
  }
  update(on: boolean, box: () => void) { this.group.visible = on; if (on && !this.boxed) { this.boxed = true; box(); } }
}

/** the page itself. `side` 0: the news; 1: what the Archive's found */
export function drawPaper(D: DeepAPI, s: GameState, side: number, serif: string): { x: number; y: number; w: number; h: number } {
  const { ctx, V } = D, big = V.h > 640 ? 1.18 : 1, p = s.refraction.plan!, w = Math.min(700, V.w - 24), h = Math.min(620, V.h - 16), x = V.w / 2 - w / 2, y = V.h / 2 - h / 2, INK = '#2a241e', soft = 'rgba(42,36,30,0.72)';
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 26; ctx.fillStyle = '#e9dfc6'; ctx.fillRect(x, y, w, h); ctx.restore(); ctx.fillStyle = 'rgba(120,96,58,0.1)'; ctx.fillRect(x, y + h / 2 - 1, w, 2); ctx.fillStyle = INK;
  const txt = (t: string, X: number, Y: number, z: number, c = INK, al: CanvasTextAlign = 'left', b = 500) => D.ui.txt(t, X, Y, z, c, al, serif, b);
  txt(side ? 'Found this week' : 'The Evening Tide', V.w / 2, y + 44, 36, INK, 'center', 700); txt(side ? 'Handed in to the Archive. If one’s yours, say nothing' : `Vey, and what’s under it  ·  edition ${p.n}  ·  one pearl, or read it here`, V.w / 2, y + 74, 14, soft, 'center'); ctx.fillStyle = INK; ctx.fillRect(x + 28, y + 90, w - 56, 2.5); ctx.fillRect(x + 28, y + 95, w - 56, 1);
  let Y = y + 118; const X = x + 34, W = w - 68, put = (t: string, z0: number, c = INK, b = 500) => { const z = z0 * big; ctx.font = `${b} ${z}px ${serif}`; let l = ''; const line = () => { D.ui.txt(l, X, Y, z, c, 'left', serif, b); Y += z * 1.32; ctx.font = `${b} ${z}px ${serif}`; }; for (const k of t.split(' ')) { if (l && ctx.measureText(l + ' ' + k).width > W) { line(); l = k; } else l = l ? l + ' ' + k : k; } line(); };
  if (side) { for (const q of slipsFor(s.created, p.n)) { put(q.open, 14, soft); put(q.mid, 18, INK, 600); put(q.end, 14, soft); if (q.note) { ctx.save(); ctx.translate(x + w - 44, Y + 2); ctx.rotate(-0.025); D.ui.txt(q.note, 0, 0, 16, '#8a3a34', 'right', serif, 600); ctx.restore(); Y += 14; } Y += 12; } }
  else {
    p.bends.forEach((b, i) => { const t = BEND[b]?.news; if (t) { put(t, i ? 17 : 22, INK, i ? 500 : 700); Y += 10; } }); ctx.fillStyle = 'rgba(42,36,30,0.4)'; ctx.fillRect(X, Y, W, 1); Y += 20; txt('Weather', X, Y, 15, INK, 'left', 700); Y += 22; put(WEATHER[p.atmos.weather] ?? 'Some.', 16); Y += 10;
    txt('Lost', X, Y, 15, INK, 'left', 700); Y += 22; put(MISSING[p.missing] ? `Last week we had ${MISSING[p.missing].is}. Anyone with information should keep it.` : 'Something. We’ll know it when it’s back.', 16); Y += 10; txt('Small ads', X, Y, 15, INK, 'left', 700); Y += 22; put(ADS[(Math.floor(s.created) + p.n) % ADS.length], 16); Y += 10; txt('Correction', X, Y, 15, INK, 'left', 700); Y += 22; put(s.loops % 3 === 1 ? 'Yesterday’s paper said that there’d be no paper today. We regret this.' : s.loops % 3 === 2 ? 'The tide tables were printed upside down. Readers in boats have written in.' : 'We said a Diver had died. The Diver has been in to complain.', 16);
  }
  return { x, y, w, h };
}

const WITHOUT = new THREE.MeshBasicMaterial({ color: '#ffdf9a', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });

/** a button printed on the paper itself */
export function inkButton(D: DeepAPI, x: number, y: number, w: number, label: string, serif: string): boolean {
  const { ctx, Input: I } = D, hot = I.mx > x && I.mx < x + w && I.my > y && I.my < y + 40; ctx.fillStyle = hot ? '#2a241e' : 'rgba(42,36,30,0.08)'; ctx.fillRect(x, y, w, 40); ctx.strokeStyle = '#2a241e'; ctx.lineWidth = 1.6; ctx.strokeRect(x, y, w, 40); D.ui.txt(label, x + w / 2, y + 21, 17, hot ? '#f4ecd8' : '#2a241e', 'center', serif, 700); const i = I.clicks.findIndex((c) => c.x > x && c.x < x + w && c.y > y && c.y < y + 40); if (i < 0) return false; I.clicks.splice(i, 1); return true;
}

export interface OddHost { D: DeepAPI; save(): GameState; plaza(): Plaza; at(): { x: number; y: number; z: number }; bark(id: 'wren', text: string): void; toll(n: number): void; dirty(): void; low(): boolean }
/** the small wrong things, and the one that's you. Never explained, and each only once in a save (the echo, once an evening) */
export class Oddities {
  private t = 0; private rec = new Recorder(); private snow: THREE.Points | null = null; private flakes: Float32Array | null = null; private mug: THREE.Mesh | null = null; private mark = '';
  private echo: { pts: Pt[]; t: number; model: DiverModel; ready: boolean; wave: number; hd: number } | null = null; private echoAt = 40; private ended = false;
  constructor(private h: OddHost) {}
  /** which one is due, if it hasn't happened */
  get due(): string { const r = this.h.save().refraction, a = r.plan?.anomaly ?? ''; return a && this.h.save().loops > 0 && r.recognised === this.h.save().loops && !r.anomalies.includes(a) ? a : ''; }
  private seen(id: string) { const r = this.h.save().refraction; if (!r.anomalies.includes(id)) { r.anomalies.push(id); this.h.dirty(); } }
  enter() { this.t = 0; this.mark = ''; this.ended = false; this.echoAt = 40 + Math.random() * 30; this.rec = new Recorder(); }
  get ghost() { return this.echo; }
  step(dt: number, busy: boolean) {
    const s = this.h.save(), P = this.h.at(), A = this.h.D.audio; this.t += dt; if (!busy) this.rec.step(dt, P.x, P.z, 3); const d = this.due;
    if (!busy && d === 'thirteen' && this.t > 45) { this.seen(d); this.h.toll(13); } if (!busy && d === 'laugh' && Math.hypot(P.x - HERE.wren.x, P.z - HERE.wren.z) < 14 && this.t > 25) { this.seen(d); [0, 0.13, 0.26, 0.4, 0.62].forEach((k, i) => A.tone(A.midi([74, 77, 74, 71, 69][i]), 0.12, 'triangle', 0.035, -2, k)); this.h.bark('wren', 'Ha! Oh. Oh, that’s — no. It’s nothing. Go on, go away.'); }
    if (d === 'snowroom' || this.snow) this.snowing(dt, d === 'snowroom', P); if (d === 'thirdmug' || this.mug) this.third(dt, d === 'thirdmug', P); if (s.loops > 0) this.echoes(dt, busy, P);
  }
  private snowing(dt: number, on: boolean, P: { x: number; z: number }) {
    const S = this.h.plaza().scene, y = 0.6; if (!this.snow && on) { const n = this.h.low() ? 160 : 420, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = Math.sqrt((i + 0.5) / n) * 2.5, q = i * 2.4; a.set([Math.cos(q) * r, ((i * 0.618) % 1) * 5, Math.sin(q) * r], i * 3); } this.flakes = a; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.snow = new THREE.Points(g, new THREE.PointsMaterial({ map: softTex('glow'), color: '#f4f8ff', size: 0.19, transparent: true, depthWrite: false, opacity: 1 })); this.snow.position.set(SNOW.x, y, SNOW.z); this.snow.frustumCulled = false; const lie = new THREE.Mesh(new THREE.CircleGeometry(3.6, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: softTex('glow'), color: '#e8f0fc', emissive: '#6a7a9a', emissiveIntensity: 0.9, transparent: true, roughness: 0.9, depthWrite: false })); lie.position.y = 0.035; this.snow.add(lie); S.add(this.snow); }
    if (!this.snow || !this.flakes) return; const a = this.flakes; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (0.55 + (i % 7) * 0.05); if (a[i + 1] < 0) a[i + 1] += 5; a[i] += Math.sin(this.t * 0.7 + i) * dt * 0.05; } this.snow.geometry.getAttribute('position').needsUpdate = true; if (Math.hypot(P.x - SNOW.x, P.z - SNOW.z) < 2.6 ) this.mark = 'snowroom'; // seen once you've stood in it; it's still there until you go
  }
  private third(_dt: number, on: boolean, P: { x: number; z: number }) { if (!this.mug && on) { this.mug = fuse([dye(new THREE.CylinderGeometry(0.055, 0.048, 0.12, 14), '#5a8a86', M4(0, 0, 0)), dye(new THREE.TorusGeometry(0.033, 0.009, 6, 12), '#5a8a86', M4(0.06, 0, 0)), dye(new THREE.CylinderGeometry(0.046, 0.046, 0.01, 12), '#5a3018', M4(0, 0.055, 0))]); this.mug.position.set(HERE.mug.x, HERE.mug.y, HERE.mug.z); this.h.plaza().scene.add(this.mug); } if (this.mug && Math.hypot(P.x - HERE.mug.x, P.z - HERE.mug.z) < 3.5) this.mark = 'thirdmug'; }
  /** you, on another evening, going the way you went. It waves, if you're near, and it doesn't stop for long */
  private echoes(dt: number, busy: boolean, P: { x: number; y: number; z: number }) {
    const s = this.h.save(); if (!this.echo && !this.ended && !busy && this.t > this.echoAt && s.refraction.recognised === s.loops) { const e = echoFor(s, 'nexus', UNIT.nexus!); this.ended = true; if (!e || e.pts.length < 40) return; const m = new DiverModel(diverLook(s)), E: NonNullable<Oddities['echo']> = { pts: e.pts, t: 0, model: m, ready: false, wave: 0, hd: 0 }; this.echo = E; m.group.visible = false; this.h.plaza().scene.add(m.group); void m.loaded.then(() => { m.group.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.material = WITHOUT; q.castShadow = false; q.renderOrder = 6; } const l = o as THREE.PointLight; if (l.isPointLight) l.visible = false; }); E.ready = true; }); }
    const E = this.echo; if (!E || !E.ready) return; const g = E.model.group, d = Math.hypot(P.x - g.position.x, P.z - g.position.z), end = E.pts.length / 5; if (d < 6 && g.visible && E.wave === 0 && E.t > 3) { E.wave = 0.01; this.h.D.audio.tone(this.h.D.audio.midi(81), 1.8, 'sine', 0.03, 0, 0); }
    const still = E.wave > 0 && E.wave < 3; if (still) E.wave += dt; else E.t += dt; const p = echoAt(E.pts, Math.min(E.t, end - 0.3)); if (!p) { this.drop(); return; } const v = Math.hypot(p.vx, p.vy), y = this.h.plaza().world.groundAt(p.x, p.y, 1.4) ?? 0.6;
    g.position.set(p.x, y, p.y); const want = still ? Math.atan2(P.x - p.x, P.z - p.y) : v > 0.4 ? Math.atan2(p.vx, p.vy) : E.hd; const q = Math.atan2(Math.sin(want - E.hd), Math.cos(want - E.hd)); E.hd += q * Math.min(1, dt * 7); g.rotation.y = E.hd; g.visible = true; WITHOUT.opacity = 0.3 * Math.max(0, Math.min(1, E.t / 2, (end - E.t) / 2.5)); E.model.update(dt, { moving: !still && v > 0.4, speed: v, air: false, talking: still }); if (E.t >= end - 0.35) this.drop();
  }
  private drop() { if (this.echo) { this.echo.model.group.removeFromParent(); this.echo = null; } }
  exit() { const s = this.h.save(); if (this.mark && this.due === this.mark) this.seen(this.mark); keepEcho(s, 'nexus', this.rec.best, UNIT.nexus!); this.drop(); for (const o of [this.snow, this.mug]) if (o) { o.removeFromParent(); o.geometry.dispose(); } this.snow = this.mug = null; this.flakes = null; }
}

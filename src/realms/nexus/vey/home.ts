// What there is to do in the city that isn't an errand: the inn, its dog and its piano, the room upstairs, and people to nod to.
// None of it is ever asked for, or counted.
import { kind } from '../look/dust';
import * as THREE from 'three';
import type { GameState } from '../../../state/gamestate';
import { worldLight } from '../../../systems/light';
import type { Scene } from '../../../story/dialogue';
import { GROUND } from '../places';
import type { Skinned } from './skin';
import { fileScene } from './file';
import { AT, INN } from './inn';
import { lit } from './stuff';
import { BACK, DRINKS, HEARD, HYMN, LAMP, LINES, NODS, REGULARS, heardKey, type RegId } from './regulars';

export interface HomeHost { /** get on something: false if it isn't running */ ride(id: 'wheel' | 'up' | 'down' | 'flume'): void; lit(): number; D: Skinned; save(): GameState; at(): { x: number; y: number; z: number }; free(): boolean; float(id: string, text: string, at?: THREE.Vector3): boolean; busy(): boolean; spot(id: string): THREE.Vector3 | null; scenes: Record<string, Scene>; scene(id: string): void; wardrobe(): void; /** sit down: where, facing which way, and where he gets up to */ sit(at: [number, number], face: number, up: [number, number]): void; dirty(): void; root(): THREE.Object3D; mains(): { id: string; lines: string[] }[] }

/** one thing for each big thing you've done */
export const DEEDS: { id: string; done(s: GameState): boolean; say: string; make(): THREE.Object3D }[] = [
  { id: 'wick', done: (s) => s.odyssey.lampsLit >= 1, say: 'The end of the first wick. It’s still warm, if you ask it nicely.', make: () => pile([[new THREE.CylinderGeometry(0.05, 0.055, 0.13, 12), 0xe8dcc0, 0, 0.065, 0], [new THREE.CylinderGeometry(0.004, 0.004, 0.04, 5), 0x2a2018, 0, 0.15, 0], [new THREE.CylinderGeometry(0.09, 0.075, 0.02, 14), 0xb88a3a, 0, 0.01, 0, 0.8]]) },
  { id: 'deep', done: (s) => s.deep.cleared >= 1, say: 'A shell out of the Deep. Hold it to your ear and it tells you to put it down.', make: () => pile([0, 1, 2, 3, 4, 5].map((i) => [new THREE.SphereGeometry(0.075 - i * 0.011, 14, 10), i % 2 ? 0xe8a890 : 0xf0d8c0, -0.05 + i * 0.03, 0.07 + i * 0.022, i * 0.006] as Bit)) },
  { id: 'sky', done: (s) => worldLight(s, 'skyward') > 0, say: 'A paper aeroplane. You folded it. You don’t fold. It flies anyway.', make: () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0.16, 0.1, 0, -0.12, 0.13, 0.1, -0.12, 0.11, 0.012, 0.16, 0.1, 0, -0.12, 0.11, -0.012, -0.12, 0.13, -0.1, 0.16, 0.1, 0, -0.12, 0.11, 0.012, -0.12, 0.05, 0, 0.16, 0.1, 0, -0.12, 0.05, 0, -0.12, 0.11, -0.012], 3)); g.computeVertexNormals(); return pile([[g, 0xf4ecd8, 0, 0, 0], [new THREE.CylinderGeometry(0.004, 0.004, 0.07, 5), 0x4a4038, 0, 0.035, 0], [new THREE.CylinderGeometry(0.05, 0.06, 0.012, 14), 0x5a4030, 0, 0.006, 0]]); } },
  { id: 'iron', done: (s) => worldLight(s, 'irontide') > 0, say: 'A rivet the size of an apple. Somewhere there’s a tank that rattles.', make: () => pile([[new THREE.CylinderGeometry(0.035, 0.035, 0.1, 14), 0x7a5a48, 0, 0.05, 0, 0.7], [new THREE.SphereGeometry(0.075, 16, 8, 0, 6.3, 0, 1.57), 0x8a6450, 0, 0.1, 0, 0.7]]) },
  { id: 'moss', done: (s) => worldLight(s, 'grotto') > 0, say: 'Moss from the Grotto, in a jar. It’s breathing. It’s fine. You’re both fine.', make: () => pile([[new THREE.CylinderGeometry(0.06, 0.06, 0.15, 16, 1, true), 0x9ac8b8, 0, 0.075, 0, 0.1, 0, 0.3], [new THREE.SphereGeometry(0.052, 12, 8), 0x3a9a70, 0, 0.05, 0, 0, 0x1a8a60], [new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), 0xa8805a, 0, 0.165, 0]]) },
  { id: 'rush', done: (s) => rode(s), say: 'A small tin wheel from the Rush. You didn’t win it. It won’t say how it got here.', make: () => pile([[new THREE.TorusGeometry(0.09, 0.008, 6, 28), 0xd84a3a, 0, 0.12, 0, 0.5], ...[0, 1, 2, 3].map((i) => [new THREE.CylinderGeometry(0.004, 0.004, 0.18, 5).rotateZ((i * Math.PI) / 4), 0xe8c060, 0, 0.12, 0, 0.5] as Bit), [new THREE.BoxGeometry(0.02, 0.12, 0.05), 0x3a5a78, 0, 0.06, 0]]) },
  { id: 'key', done: (s) => !!s.odyssey.flags.drainOpen, say: 'The key to a drain. It’s nicer than the key to your house. You haven’t got a house. It’s nicer than this room’s, then.', make: () => pile([[new THREE.TorusGeometry(0.035, 0.009, 8, 20), 0xc89a48, -0.08, 0.05, 0, 0.8], [new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8).rotateZ(1.571), 0xc89a48, 0.02, 0.05, 0, 0.8], [new THREE.BoxGeometry(0.02, 0.04, 0.01), 0xc89a48, 0.075, 0.03, 0, 0.8], [new THREE.BoxGeometry(0.2, 0.012, 0.09), 0x5a2a32, 0, 0.006, 0]]) },
  { id: 'lamp', done: (s) => worldLight(s, 'armada') > 0, say: 'A ship’s signal lamp. It says one word, over and over. You’ve decided it’s “hello”.', make: () => pile([[new THREE.CylinderGeometry(0.06, 0.07, 0.1, 14).rotateX(1.571), 0x5a6a74, 0, 0.1, 0, 0.6], [new THREE.CircleGeometry(0.052, 16), 0xfff0c0, 0, 0.1, 0.052, 0, 0xffd890], [new THREE.BoxGeometry(0.1, 0.03, 0.07), 0x3a444c, 0, 0.015, 0, 0.5]]) },
  { id: 'small', done: (s) => worldLight(s, 'smallworld') > 0, say: 'A very small planet. It goes round when you’re not looking. There’s somebody on it who waves.', make: () => pile([[new THREE.SphereGeometry(0.065, 18, 14), 0x4a90a8, 0, 0.13, 0, 0, 0x0a2a38], [new THREE.SphereGeometry(0.04, 10, 8), 0x7ab070, 0.035, 0.15, 0.03], [new THREE.TorusGeometry(0.1, 0.004, 5, 30).rotateX(1.3), 0xe8d8a0, 0, 0.13, 0, 0.4], [new THREE.CylinderGeometry(0.02, 0.05, 0.05, 12), 0x5a4030, 0, 0.025, 0]]) },
  { id: 'paint', done: (s) => !!s.odyssey.flags.metPainter, say: 'A dab of paint on a card, in a frame. The label says: “Study for the thumb.”', make: () => pile([[new THREE.BoxGeometry(0.15, 0.19, 0.02), 0xb8893a, 0, 0.1, 0, 0.6], [new THREE.BoxGeometry(0.11, 0.15, 0.022), 0xe8dcc4, 0, 0.1, 0.001], [new THREE.CircleGeometry(0.03, 14), 0x3a7a8a, 0.005, 0.105, 0.0135]]) },
];
const rode = (s: GameState) => Object.values(s.rush.rounds).some((n) => n > 0);
type Bit = [THREE.BufferGeometry, number, number, number, number, number?, number?, number?];
function pile(l: Bit[]) { const g = new THREE.Group(); for (const [q, c, x, y, z, m = 0, e = 0, o] of l) { const k = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: m ? 0.35 : 0.7, emissive: e, side: THREE.DoubleSide, transparent: o !== undefined, opacity: o ?? 1 })); k.position.set(x, y, z); g.add(k); } return g; }

export class Home {
  /** where he's just come from, this once */ private from = ''; private gap = 8; private nod = 0; private keys = ''; private ledge: THREE.Group | null = null; private shown = ''; private told = new Set<string>();
  constructor(private h: HomeHost) {}
  enter(from: string | null) { this.from = from && BACK[from] ? from : ''; this.told.clear(); this.gap = 6; this.keys = ''; }
  /** let whatever's just happened have the room to itself */ quiet() { this.gap = Math.max(this.gap, 14); }
  private known(t: string) { return String(this.h.save().odyssey.flags.heard ?? '').split(',').includes(heardKey(t)); }
  private hear(t: string) { const f = this.h.save().odyssey.flags; f.heard = [f.heard, heardKey(t)].filter(Boolean).join(','); this.h.dirty(); }
  /** the next thing that person has for you, if there is one */
  private next(id: RegId): string | null {
    const s = this.h.save(), b = this.from && BACK[this.from][id]; if (b && !this.told.has(id)) return b; const l = id === 'nib' ? LAMP[Math.min(13, s.odyssey.lampsLit)] : ''; if (l && !this.known(l)) return l; return LINES[id].find((q) => !this.known(q)) ?? null;
  }
  private spoke(id: string, t: string) { if (this.from && BACK[this.from][id as RegId] === t) this.told.add(id); else this.hear(t); }
  /** things caught in passing: never twice, never two within twenty seconds */
  step(dt: number) {
    this.gap -= dt; this.piano(); this.shelf(); if (this.gap > 0 || this.h.busy() || !this.h.free()) return; const p = this.h.at(), near = (v: { x: number; y?: number; z: number }, a: number, b: number) => { const d = Math.hypot(v.x - p.x, v.z - p.z); return d > a && d < b && Math.abs((v.y ?? p.y) - p.y) < 2.4; };
    for (const { id, lines } of this.h.mains()) { const at = this.h.spot(id); if (!at || !near(at, 2.6, 6.5)) continue; const t = lines.find((q) => !this.known(q)); if (t && this.h.float(id, t)) { this.hear(t); this.gap = 22; return; } }
    for (const id of Object.keys(REGULARS) as RegId[]) { const at = this.h.spot('r_' + id); if (!at || !near(at, 1.4, 6)) continue; const t = this.next(id); if (t && this.h.float('r_' + id, t)) { this.spoke(id, t); this.gap = 22; return; } }
    for (const q of HEARD) { if (!near({ x: q.at[0], z: q.at[1] }, 0, 5)) continue; const t = q.lines.find((k) => !this.known(k)); if (t && this.h.float('', t, new THREE.Vector3(q.at[0], p.y, q.at[1]))) { this.hear(t); this.gap = 26; return; } }
  }
  /** E, on something that belongs to the city. True if it was */
  use(id: string): boolean {
    const D = this.h.D, s = this.h.save(), f = s.odyssey.flags, A = D.audio, S = this.h.scenes;
    if (id === 'r_bess') { this.bar(); return true; }
    if (id.startsWith('r_')) { const k = id.slice(2) as RegId, t = this.next(k); if (t) { if (this.h.float(id, t)) this.spoke(k, t); } else this.h.float(id, NODS[k][this.nod++ % 2]); this.gap = Math.max(this.gap, 12); return true; }
    if (id === 'dog') { const n = Number(f.dogPats ?? 0) + 1; f.dogPats = n; kind(f, 1); this.h.dirty(); A.tone(A.midi(38), 0.28, 'triangle', 0.05, -30, 0); A.noise(0.5, 0.02, 240, 0.8, 'lowpass', 0, 0.2); this.h.float('dog', ['The tail goes once.', 'It sighs, the way people do in the bath.', 'It opens one eye. You’ve passed.', 'It moves over about an inch. That’s a lot.', 'It was asleep. It’s decided it doesn’t mind.'][n % 5]); return true; }
    if (id === 'piano') { this.note(Math.floor(Math.random() * 8)); return true; }
    if (id === 'mirror') { this.h.wardrobe(); return true; }
    if (id === 'windowseat') { this.h.sit([-16.22 + AT.dx, 23.4 + AT.dz], -Math.PI / 2, [-17 + AT.dx, 23.4 + AT.dz]); return true; } if (id === 'upwindow') { this.h.sit([-17.05 + AT.dx, 22 + AT.dz], Math.PI / 2, [-17.05 + AT.dx, 22 + AT.dz]); return true; } if (id === 'yourbed') { this.h.float('yourbed', ['You lie down in the helmet. It clonks. You get up.', 'It’s been made. You didn’t make it.', 'You’re not tired. The bed says that’s what they all say.'][this.nod++ % 3]); return true; }
    if (id === 'deeds') { const l = DEEDS.filter((q) => q.done(s)); S.deeds = { id: 'deeds', lines: l.length ? l.map((q) => ({ s: 'narr' as const, t: q.say })) : [{ s: 'narr', t: 'A shelf. There’s nothing on it. There’s a card that says RESERVED.' }] }; this.h.scene('deeds'); return true; }
    const rd = ({ wheel: ['wheel', 5, 'It’s dark, and it isn’t going round. There’s a card: AFTER THE FIFTH.'], lift_up: ['up', 3, 'It isn’t running. There’s a card: BACK WHEN THERE’S LIGHT.'], lift_down: ['down', 3, 'It isn’t running. There’s a card: BACK WHEN THERE’S LIGHT.'], flume: ['flume', 6, 'It’s dry. Something large is stuck in it, further down. You can hear it being polite.'] } as const)[id as 'wheel'];
    if (rd) { if (this.h.lit() < rd[1]) this.h.float(id, rd[2]); else this.h.ride(rd[0]); return true; }
    if (id === 'b_file') { S.bureau_file = fileScene(s); this.h.scene('bureau_file'); return true; }
    if (id === 'spyglass') { this.h.float('spyglass', ['It’s trained on the Bureau’s clock. The clock’s slow. So’s the Bureau.', 'You look through it with the helmet on. It’s very good at showing you the helmet.', 'A long way out there’s a buoy, doing its job. Nobody’s ever told it well done.'][this.nod++ % 3]); return true; }
    return false;
  }
  private bar() {
    const f = this.h.save().odyssey.flags, S = this.h.scenes, was = DRINKS[String(f.drink ?? '')], t = this.next('bess'); const pour = (k: string) => { S['bess_' + k] = { id: 'bess_' + k, lines: [{ s: 'narr', t: DRINKS[k].line }], fx: { flags: { drink: k, bessMet: true } } }; }; Object.keys(DRINKS).forEach(pour); S.bess_no = { id: 'bess_no', lines: [{ s: 'narr', t: '“Then lean on something. It’s free.”' }], fx: { flags: { bessMet: true } } };
    const all = (Object.keys(DRINKS)).map((k) => ({ t: k === String(f.drink) ? `The usual: ${DRINKS[k].name}` : k === 'ale' ? 'A half of the brown' : k === 'milk' ? 'Hot milk' : 'Whatever’s open', to: 'bess_' + k })); if (was) all.sort((a, b) => +b.t.startsWith('The usual') - +a.t.startsWith('The usual'));
    S.bess = { id: 'bess', lines: [{ s: 'narr', t: f.bessMet ? (t ? `“${t}”` : `“Evening, love.”`) : 'There’s a woman behind half a boat, drying a glass that’s dry. “I’m Bess. You’ll be wanting something wet,” she says. “Something else wet.”' }, ...(was ? [{ s: 'narr' as const, t: `She’s already got a hand on ${was.name}. She raises an eyebrow at you.` }] : [])], choices: [...all, { t: 'Just passing', to: 'bess_no' }] };
    if (t && f.bessMet) this.spoke('bess', t); this.h.scene('bess');
  }
  // ---- eight keys, one octave, slightly out
  private piano() { const p = this.h.at(), P = this.h.D.Input.pressed; if (!this.h.free() || Math.hypot(p.x - INN.piano[0], p.z - INN.piano[1]) > 2.4 || p.y > GROUND + 2) return; for (let i = 0; i < 8; i++) if (P['Digit' + (i + 1)]) { P['Digit' + (i + 1)] = false; this.note(i); } }
  private note(i: number) {
    const A = this.h.D.audio, m = A.midi([60, 62, 64, 65, 67, 69, 71, 72][i]) * (1 + [0, 0.002, -0.003, 0.004, 0, -0.002, 0.007, 0.001][i]); A.tone(m, 1.5, 'triangle', 0.1, 0, 0); A.tone(m * 2, 0.7, 'sine', 0.03, 0, 0); A.tone(m * 3.01, 0.25, 'sine', 0.012, 0, 0); A.noise(0.02, 0.02, 1800, 1, 'bandpass');
    this.keys = (this.keys + (i + 1)).slice(-8); if (this.keys === HYMN) { this.keys = ''; this.gap = Math.max(this.gap, 10); setTimeout(() => this.h.float('dog', 'The dog lifts its head. Somebody at the bar has stopped talking, and then hasn’t.'), 500); }
  }
  /** the shelf upstairs: what's on it is what you've done */
  private shelf() {
    const s = this.h.save(), l = DEEDS.filter((q) => q.done(s)), k = l.map((q) => q.id).join(); if (this.ledge?.parent === this.h.root() && k === this.shown) return; this.shown = k; this.ledge?.removeFromParent(); const g = (this.ledge = new THREE.Group());
    l.forEach((q) => { const i = DEEDS.indexOf(q), o = q.make(); o.position.set(-15.96 + AT.dx, GROUND + INN.up + (i < 5 ? 1.105 : 1.605), 18.32 + AT.dz + (i % 5) * 0.34); o.rotation.y = -Math.PI / 2; o.traverse((m) => { const t = (m as THREE.Mesh).material; if (t) lit(t as THREE.Material); m.userData.vey = true; }); g.add(o); }); this.h.root().add(g);
  }
}

// Skyward flight: launch off a ramp, glide as far and high as you can (the Learn to Fly feel).
// A pure simulation — no DOM — so it can be unit-tested and replayed.
// Coordinates: x forward (px), y down (px), sea level at y = 0. 10 px = 1 m.
import { mulberry32 } from '../../engine/rng';

export interface FlightStats { ramp: number; wings: number; body: number; rockets: number; glider: number; boosters: number }
export interface FlightInput { pitch: number | null; pitchDir: number; boost: boolean; burst: boolean }

export interface Zone {
  id: string; name: string; stage: number; // which Deepmaw stage you fly over (palette, boss below)
  idea: string; // the new thing this zone adds
  updrafts: number; rings: number; flocks: number; grabbers: number; storms: number; night: boolean; tides: boolean; rival: boolean;
}

export const ZONES: Zone[] = [
  { id: 'shallows', name: 'Over the Sunlit Shallows', stage: 0, idea: 'Rings and gentle updrafts. Snapjaw sulks below.', updrafts: 6, rings: 14, flocks: 0, grabbers: 0, storms: 0, night: false, tides: false, rival: false },
  { id: 'reef', name: 'Over the Coral Kingdom', stage: 1, idea: 'Flocks of gulls to ride. Touch one and it carries you up.', updrafts: 4, rings: 10, flocks: 8, grabbers: 0, storms: 0, night: false, tides: false, rival: false },
  { id: 'kelp', name: 'Over the Kelp Cathedral', stage: 2, idea: 'Things reach up out of the water to grab you.', updrafts: 6, rings: 10, flocks: 3, grabbers: 10, storms: 0, night: false, tides: false, rival: false },
  { id: 'twilight', name: 'Over the Twilight Drop', stage: 3, idea: 'A night flight. Only the Lighthouse beam shows the rings. Storm fronts push you down.', updrafts: 5, rings: 12, flocks: 2, grabbers: 4, storms: 4, night: true, tides: false, rival: false },
  { id: 'midnight', name: 'Over Midnight Hollow', stage: 4, idea: 'A race. Cassius has a paper plane too, and he says his is older.', updrafts: 6, rings: 8, flocks: 4, grabbers: 6, storms: 2, night: false, tides: false, rival: true },
  { id: 'ancient', name: 'Over the Ancient Deep', stage: 5, idea: 'Gravity tides: the weather itself changes how you fall.', updrafts: 5, rings: 12, flocks: 3, grabbers: 8, storms: 5, night: false, tides: true, rival: false },
];

export interface Ring { x: number; y: number; r: number; hit: boolean }
export interface Updraft { x: number; w: number; str: number }
export interface Flock { x: number; y: number; ph: number; used: boolean }
export interface Grabber { x: number; t: number; state: 'wait' | 'tele' | 'up' | 'down'; h: number; hit: boolean }
export interface Storm { x: number; w: number; strike: number; flash: number }
export interface Pickup { x: number; y: number; kind: 'pearl' | 'paper' | 'part'; taken: boolean }
export type FlightEvent = { kind: 'ring' | 'skip' | 'flock' | 'grab' | 'pearl' | 'paper' | 'part' | 'splash' | 'updraft' | 'strike' | 'burst' | 'record' | 'pass-rival' | 'launch'; x: number; y: number };

export const SEA = 0;
export const RAMP_TOP = -260;

export function craftTier(st: FlightStats) { return Math.min(4, Math.floor((st.wings + st.body) / 2.2)); }

export class FlightSim {
  readonly zone: Zone;
  readonly st: FlightStats;
  x = 0; y = RAMP_TOP; v: number; th = -0.35; pitch = -0.35;
  t = 0; fuel: number; bursts: number; skips = 0; done = false; launched = false;
  maxH = 0; topV = 0; ringsHit = 0; flocksRidden = 0; grabbed = 0; pearls = 0; paper = 0; parts = 0;
  rings: Ring[] = []; updrafts: Updraft[] = []; flocks: Flock[] = []; grabbers: Grabber[] = []; storms: Storm[] = []; pickups: Pickup[] = [];
  rival: { x: number; y: number; v: number; done: boolean } | null = null;
  events: FlightEvent[] = [];
  private acc = 0;
  private R: () => number;
  boosting = false;
  inUpdraft = false;
  gMul = 1;
  sinking = 0;

  constructor(zoneIndex: number, st: FlightStats, seed: number) {
    this.zone = ZONES[zoneIndex];
    this.st = st;
    this.v = 340 + st.ramp * 66;
    this.fuel = st.rockets * 1.4;
    this.bursts = st.boosters;
    this.R = mulberry32(seed ^ (zoneIndex * 7919));
    this.generate();
    if (this.zone.rival) this.rival = { x: 0, y: RAMP_TOP, v: 520, done: false };
  }

  private generate() {
    const R = this.R, Z = this.zone, span = 60000;
    const rnd = (a: number, b: number) => a + R() * (b - a);
    for (let i = 0; i < Z.updrafts; i++) this.updrafts.push({ x: rnd(1500, span * 0.6) * (0.4 + i / Z.updrafts), w: rnd(160, 300), str: rnd(380, 560) });
    for (let i = 0; i < Z.rings; i++) { const x = 900 + i * rnd(700, 1500); this.rings.push({ x, y: -rnd(150, 1100) * (1 - Math.min(0.6, x / span)), r: 46, hit: false }); }
    for (let i = 0; i < Z.flocks; i++) this.flocks.push({ x: rnd(1200, span * 0.5), y: -rnd(200, 900), ph: rnd(0, 6), used: false });
    for (let i = 0; i < Z.grabbers; i++) this.grabbers.push({ x: rnd(1600, span * 0.55), t: 0, state: 'wait', h: 0, hit: false });
    for (let i = 0; i < Z.storms; i++) this.storms.push({ x: rnd(3000, span * 0.6), w: rnd(700, 1200), strike: rnd(1, 3), flash: 0 });
    for (let i = 0; i < 60; i++) { const x = rnd(600, span * 0.7); this.pickups.push({ x, y: -rnd(60, 1200), kind: R() < 0.2 ? 'paper' : 'pearl', taken: false }); }
    for (let i = 0; i < 3; i++) this.pickups.push({ x: 4000 + i * 6000 + rnd(0, 1500), y: -rnd(300, 1400), kind: 'part', taken: false });
  }

  get dist() { return Math.max(0, this.x) / 10; } // metres
  get height() { return Math.max(0, -this.y) / 10; }

  /** Advance by dt seconds of real time (fixed internal step). */
  step(dt: number, inp: FlightInput) {
    this.acc += Math.min(0.1, dt);
    const h = 1 / 120;
    while (this.acc >= h && !this.done) { this.tick(h, inp); this.acc -= h; inp = { ...inp, burst: false }; }
  }

  private tick(dt: number, inp: FlightInput) {
    const S = this.st;
    this.t += dt;
    // ---- pitch control: a target angle (pointer) or up/down (keys) ----
    if (inp.pitch !== null) this.pitch += (Math.max(-1.25, Math.min(1.25, inp.pitch)) - this.pitch) * Math.min(1, dt * 6);
    if (inp.pitchDir) this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch + inp.pitchDir * dt * 2.4));
    if (!this.launched) {
      // the ramp: rolling down and off the edge
      this.x += this.v * dt; this.y = RAMP_TOP + Math.max(0, -this.x) * 0; this.th = -0.35; this.pitch = -0.35;
      if (this.x > 40) { this.launched = true; this.events.push({ kind: 'launch', x: this.x, y: this.y }); }
      return;
    }
    // ---- weather ----
    this.gMul = this.zone.tides ? 1 + 0.45 * Math.sin(this.x / 2600) : 1;
    let g = 520 * this.gMul;
    // ---- aerodynamics (arcade): the flight path turns toward the nose, faster with more speed and wing ----
    const vs = Math.max(0, Math.min(1.6, this.v / 360));
    const L = (0.55 + S.wings * 0.22) * vs;
    this.th += (this.pitch - this.th) * L * dt * 2.2;
    const aoa = Math.abs(this.pitch - this.th);
    // stall: too slow and the nose drops
    const stall = 120 - S.wings * 8;
    if (this.v < stall) this.th += (1.1 - this.th) * dt * 1.5;
    const cd = 0.0011 * (1 - S.body * 0.1);
    this.v += g * Math.sin(this.th) * dt - cd * this.v * this.v * dt - aoa * aoa * 0.9 * this.v * dt;
    // rockets
    this.boosting = inp.boost && this.fuel > 0;
    if (this.boosting) { this.fuel = Math.max(0, this.fuel - dt); this.v += (620 + S.rockets * 40) * dt; this.th += (this.pitch - this.th) * dt * 3; }
    if (inp.burst && this.bursts > 0) { this.bursts--; this.v += 320; this.th = Math.min(this.th, this.pitch); this.events.push({ kind: 'burst', x: this.x, y: this.y }); }
    // updrafts
    this.inUpdraft = false;
    for (const u of this.updrafts) if (Math.abs(this.x - u.x) < u.w / 2 && this.y > -1600) { this.inUpdraft = true; this.y -= u.str * dt; this.th -= 0.5 * dt; }
    // storm fronts push you down; lightning, telegraphed
    for (const s of this.storms) {
      s.flash = Math.max(0, s.flash - dt * 2);
      if (Math.abs(this.x - s.x) < s.w / 2) {
        this.y += 160 * dt; s.strike -= dt;
        if (s.strike <= 0) { s.strike = 1.6 + this.R() * 1.4; s.flash = 1; if (this.R() < 0.35) { this.v *= 0.82; this.events.push({ kind: 'strike', x: this.x, y: this.y }); } }
      }
    }
    this.v = Math.max(40, Math.min(1500, this.v));
    void g;
    this.x += Math.cos(this.th) * this.v * dt;
    this.y += Math.sin(this.th) * this.v * dt;
    // sink: below the speed your wings need, you drop (the glider softens it)
    const vLift = 430 - S.wings * 26, short = 1 - Math.max(0, Math.min(1, this.v / vLift));
    this.y += short * short * (330 - S.glider * 42) * dt * (this.inUpdraft ? 0.3 : 1) * this.gMul;
    this.sinking = short;
    this.maxH = Math.max(this.maxH, this.height); this.topV = Math.max(this.topV, this.v);
    // ---- the things in the sky ----
    for (const r of this.rings) if (!r.hit && Math.hypot(this.x - r.x, this.y - r.y) < r.r) { r.hit = true; this.ringsHit++; this.pearls += 6; this.v += 60; this.events.push({ kind: 'ring', x: r.x, y: r.y }); }
    for (const f of this.flocks) {
      const fy = f.y + Math.sin(this.t * 2 + f.ph) * 30;
      if (!f.used && Math.abs(this.x - f.x) < 70 && Math.abs(this.y - fy) < 50) { f.used = true; this.flocksRidden++; this.y -= 40; this.th = Math.min(this.th, -0.5); this.v += 120; this.pearls += 4; this.events.push({ kind: 'flock', x: f.x, y: fy }); }
    }
    for (const gb of this.grabbers) {
      const d = gb.x - this.x;
      if (gb.state === 'wait' && d < 900 && d > 0 && this.y > -700) { gb.state = 'tele'; gb.t = 1.1; }
      if (gb.state === 'tele') { gb.t -= dt; if (gb.t <= 0) { gb.state = 'up'; gb.t = 1.2; } }
      if (gb.state === 'up') { gb.h = Math.min(520, gb.h + 1100 * dt); gb.t -= dt; if (gb.t <= 0) gb.state = 'down'; }
      if (gb.state === 'down') gb.h = Math.max(0, gb.h - 500 * dt);
      if (!gb.hit && gb.h > 0 && Math.abs(this.x - gb.x) < 40 && this.y > -gb.h) { gb.hit = true; this.grabbed++; this.v *= 0.55; this.th = Math.max(this.th, 0.4); this.events.push({ kind: 'grab', x: this.x, y: this.y }); }
    }
    for (const p of this.pickups) if (!p.taken && Math.hypot(this.x - p.x, this.y - p.y) < 36) {
      p.taken = true;
      if (p.kind === 'pearl') { this.pearls += 2; this.events.push({ kind: 'pearl', x: p.x, y: p.y }); }
      else if (p.kind === 'paper') { this.paper += 1; this.events.push({ kind: 'paper', x: p.x, y: p.y }); }
      else { this.parts += 1; this.events.push({ kind: 'part', x: p.x, y: p.y }); }
    }
    // the rival (Cassius): flies a fixed, good line
    if (this.rival && !this.rival.done) {
      const r = this.rival; r.x += r.v * dt; r.y = RAMP_TOP + Math.sin(r.x / 2200) * 300 + r.x * 0.012; r.v = Math.max(200, r.v - 4 * dt);
      if (r.y >= SEA) r.done = true;
    }
    // ---- the sea: skim it like a stone, or splash ----
    if (this.y >= SEA) {
      if (this.th < 0.38 && this.v > 300 && this.skips < 3) { this.y = SEA - 1; this.th = -Math.abs(this.th) * 0.6 - 0.08; this.v *= 0.78; this.skips++; this.pearls += 5; this.events.push({ kind: 'skip', x: this.x, y: SEA }); }
      else { this.y = SEA; this.done = true; this.events.push({ kind: 'splash', x: this.x, y: SEA }); }
    }
    if (this.t > 240) this.done = true;
  }

  /** The run's earnings, broken down for the results screen. */
  results() {
    const z = ZONES.indexOf(this.zone);
    const mult = 1 + z * 0.15;
    const rows: { k: string; v: number }[] = [
      { k: `Distance ${Math.round(this.dist)} m`, v: Math.round(this.dist * 0.12 * mult) },
      { k: `Height ${Math.round(this.maxH)} m`, v: Math.round(this.maxH * 0.22 * mult) },
      { k: `Top speed ${Math.round(this.topV / 10 * 3.6)} km/h`, v: Math.round(this.topV / 45) },
    ];
    if (this.ringsHit) rows.push({ k: `Rings ×${this.ringsHit}`, v: this.ringsHit * 6 });
    if (this.skips) rows.push({ k: `Skips ×${this.skips}`, v: this.skips * 5 });
    if (this.flocksRidden) rows.push({ k: `Flocks ridden ×${this.flocksRidden}`, v: this.flocksRidden * 4 });
    const pick = this.pearls - this.ringsHit * 6 - this.skips * 5 - this.flocksRidden * 4;
    if (pick > 0) rows.push({ k: 'Pearls caught', v: pick });
    const rivalBeaten = !!this.rival && this.x > this.rival.x;
    if (rivalBeaten) rows.push({ k: 'Beat Cassius', v: 80 });
    return { rows, total: rows.reduce((a, r) => a + r.v, 0), paper: this.paper, parts: this.parts, rivalBeaten };
  }
}

// ---------------- upgrades ----------------
export interface UpgradeDef { k: keyof FlightStats; n: string; desc: string; eff: (t: number) => string; mult: number }
export const UPGRADES: UpgradeDef[] = [
  { k: 'ramp', n: 'Ramp', desc: 'A taller, steeper ramp off the cliff. Faster launch.', eff: (t) => `Launch ${30 + t * 7} m/s`, mult: 1 },
  { k: 'wings', n: 'Wings', desc: 'Bigger wings turn speed into lift. Your craft changes shape as wings and body grow.', eff: (t) => `Lift ×${(1 + t * 0.4).toFixed(1)}`, mult: 1.15 },
  { k: 'body', n: 'Body', desc: 'A sleeker body: less drag, more distance.', eff: (t) => `Drag −${t * 11}%`, mult: 1.1 },
  { k: 'rockets', n: 'Rockets', desc: 'Hold Space (or hold the pointer button) to burn rocket fuel.', eff: (t) => (t ? `${(t * 1.4).toFixed(1)} s of fuel` : 'none yet'), mult: 1.3 },
  { k: 'glider', n: 'Glider', desc: 'A sail that softens your fall when you are flying slowly.', eff: (t) => (t ? `Sink −${Math.round(t * 42 / 3.3)}%` : 'none yet'), mult: 1.2 },
  { k: 'boosters', n: 'Boosters', desc: 'One-shot bursts of speed. Press B or tap the burst button.', eff: (t) => `${t} burst${t === 1 ? '' : 's'}`, mult: 1.25 },
];
export const MAX_TIER = 5;
export function upgradeCost(u: UpgradeDef, tier: number) { return { pearls: Math.round([40, 110, 240, 480, 860][tier] * u.mult), paper: [0, 2, 5, 10, 18][tier] }; }
/** The metamorphosis: every five upgrade levels, the fish becomes a little more penguin. */
export function metamorphStage(up: Record<string, number>) { const total = Object.values(up).reduce((a, b) => a + b, 0); return Math.min(5, Math.floor(total / 5)); }

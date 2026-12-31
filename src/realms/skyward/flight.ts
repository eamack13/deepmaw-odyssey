// Skyward's flight: launch off the ramp, glide as far and as high as you can over the old sea (spec 2.7).
// Steering is by pointer position (no clicking or dragging needed) or W/S, ↑/↓. Rockets: hold Space or
// press and hold. Boosters: B or the BOOST button. Every zone adds a new idea (see ZONES in systems/skyward).
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { VERBS } from '../../refraction/frames';
import { HZ, LONG, UNIT, echoAt, echoFor, keepEcho, type Pt } from '../../refraction/echo';
import { ZONES, FAR_MULT, planeStats, launchPlane, stepPlane, boostPlane, waterContact, craftTier, morphStage, autopilotPitch, angleOfAttack, type Plane, type PlaneStats, type FlightEnv, type RunStats } from '../../systems/skyward';
import { mulberry32, hashString } from '../../engine/rng';
import { totalRelics } from '../../systems/light';
import { feltPanel } from './art';
import { label } from './hud';
import { FlightScene3D, FOV, type FlightFx } from './flight3d';
import { clear2D } from '../../engine/gl';

const TS = 2.6; // physics seconds per real second: flights last tens of seconds, not minutes
const TAU = Math.PI * 2;
/** the furthest the camera pulls back: past this it climbs with you instead, so the craft never shrinks to a speck */
const MIN_PPM = 3, SEA = 150; // SEA: how much of the sea cut open shows under the waterline, in pixels, when you are low

interface Ring { x: number; y: number; taken: boolean; lure?: boolean }
interface Scrap { x: number; y: number; taken: boolean; ph: number }
interface Draft { x: number; w: number; h: number; str: number }
/** `ox`,`oy`: how far the birds have left their own path to carry you; `k` 0..1: carrying */
interface Flock { x: number; y: number; vx: number; ph: number; used: boolean; ox: number; oy: number; k: number }
interface Reach { x: number; h: number; ph: number; kind: 'kelp' | 'arm'; cd: number; rise: number }
interface Storm { x0: number; x1: number; wind: number; heavy: number }
/** a word on screen: small ones ride beside the craft, big ones hold the middle for a moment */
interface Pop { text: string; t: number; col: string; row: number }
const POP = { small: 0.85, big: 1.15 };

export interface FlightOutcome { stats: RunStats; beatRival: boolean; rival: boolean; quit: boolean }

export class FlightRun {
  phase: 'ready' | 'fly' | 'splash' | 'done' = 'ready';
  readonly zone: number;
  readonly st: PlaneStats;
  p: Plane;
  target = 0.38;
  private t = 0; private endT = 0;
  private camX = 0; private camY = 0; private ppm = 6; private drawnT = 0;
  private rings: Ring[] = []; private scraps: Scrap[] = []; private drafts: Draft[] = []; private flocks: Flock[] = []; private reaches: Reach[] = []; private storms: Storm[] = [];
  /** at most three small words and one big one, never two in the same place */
  readonly pops: Pop[] = []; banner: Pop | null = null;
  private maxH = 0; private top = 0; private style = 0; private pickups = 0; private pearls = 0;
  private chain = 0; private chainT = 0; private spin = 0; private skimT = 0; private ride = 0; private grab = 0; private burning = false; private stalled = false;
  /** the first minute of this flight, and of your longest one in a Facet that's over: it flies beside you */ private mine: Pt[] = []; private past: Pt[] | null = null;
  private rivalP: { x: number; y: number } | null = null; private rivalDone = -1; private youDone = -1;
  private goalShown = false; private farShown = false;
  private lastMouse = { x: 0, y: 0 }; private mouseSteer = false;
  /** the pilot's stick (-1..1): ramps up over 0.25 s and back over 0.15 s (docs/research/launch-upgrade.md rule 4) */
  stick = 0;
  /** assist: with no input the nose eases toward the best glide angle (on by default) */
  assist = true;
  /** stall warning, 0..1 (rises as the angle of attack nears the stall), and how long the craft has been still */
  warn = 0; private stillT = 0; private lastX = 0; private stallHint = false;
  outcome: FlightOutcome | null = null;
  private s3: FlightScene3D | null = null;
  dispose() { this.s3?.hide(); this.s3?.dispose(); this.s3 = null; }
  readonly tier: number; readonly morph: number;

  constructor(private D: DeepAPI, private s: GameState, zone: number) {
    this.zone = zone;
    this.st = planeStats(s.sky, totalRelics(s), !!s.small.days.walls);
    this.p = launchPlane(this.st);
    this.tier = craftTier(s.sky);
    this.morph = morphStage(s.sky);
    this.generate();
    this.past = this.s.loops > 0 ? echoFor(this.s, 'skyward', UNIT.skyward!)?.pts ?? null : null;
    if (ZONES[zone].idea === 'rival') this.rivalP = { x: 0, y: this.st.rampH + 4 };
    this.lastMouse = { x: D.Input.mx, y: D.Input.my };
    this.frame(0);
  }

  private generate() {
    const Z = ZONES[this.zone], R = mulberry32(hashString(`${Z.id}:${this.s.sky.runs}:${this.s.portrait.seed}`));
    const end = Z.goal * FAR_MULT * 1.35;
    const idea = Z.idea;
    // rings in little trick lines (more of them early, so the first zone is about joy)
    for (let x = 60 + R() * 40; x < end; x += (idea === 'rings' ? 55 : 110) + R() * 90) {
      const y = 12 + R() * Math.min(110, 30 + x * 0.12), n = 1 + Math.floor(R() * (idea === 'rings' ? 4 : 3)), dy = (R() - 0.5) * 10;
      for (let k = 0; k < n; k++) this.rings.push({ x: x + k * 16, y: Math.max(6, y + k * dy), taken: false });
    }
    for (let x = 40 + R() * 60; x < end; x += 45 + R() * 70) this.scraps.push({ x, y: 4 + R() * Math.min(140, 20 + x * 0.1), taken: false, ph: R() * TAU });
    if (idea === 'updrafts' || this.zone >= 2) for (let x = 120 + R() * 80; x < end; x += (idea === 'updrafts' ? 140 : 320) + R() * 160) this.drafts.push({ x, w: 22 + R() * 18, h: 60 + R() * 90, str: 13 + R() * 7 });
    if (idea === 'flocks' || this.zone >= 3) for (let x = 200 + R() * 100; x < end; x += (idea === 'flocks' ? 180 : 420) + R() * 200) this.flocks.push({ x, y: 20 + R() * 70, vx: 12 + R() * 6, ph: R() * TAU, used: false, ox: 0, oy: 0, k: 0 });
    if (idea === 'flocks') for (let x = 160 + R() * 100; x < end; x += 120 + R() * 140) this.reaches.push({ x, h: 14 + R() * 18, ph: R() * TAU, kind: 'kelp', cd: 0, rise: 0 });
    if (idea === 'storm') {
      for (let x = 150 + R() * 100; x < end; x += 300 + R() * 250) this.storms.push({ x0: x, x1: x + 120 + R() * 160, wind: (R() < 0.55 ? -1 : 1) * (7 + R() * 7), heavy: 0.2 + R() * 0.25 });
      for (let x = 220 + R() * 100; x < end; x += 170 + R() * 150) this.reaches.push({ x, h: 26 + R() * 26, ph: R() * TAU, kind: 'arm', cd: 0, rise: 0 });
    }
    if (idea === 'night') for (let x = 120 + R() * 80; x < end; x += 120 + R() * 120) this.rings.push({ x, y: 3 + R() * 6, taken: false, lure: true });
    for (const r of this.rings) r.taken = false;
  }

  private pop(text: string, col = '#fff6e0', big = false) {
    if (big) { this.banner = { text, col, t: 0, row: 0 }; return; }
    const same = this.pops.find((q) => q.text === text); if (same) { same.t = 0; return; }
    if (this.pops.length >= 3) this.pops.shift(); let row = 0; while (this.pops.some((q) => q.row === row)) row++; this.pops.push({ text, col, t: 0, row });
  }
  private fx(kind: FlightFx, x = this.p.x, y = this.p.y) { this.s3?.event(kind, x, y, this.craftPx() / this.ppm, this.s.settings.reducedMotion); }

  // ---------------------------------------------------------------- update
  /** the first-flight tutorial (docs/research/launch-upgrade.md rule 13): one prompt at a time, beside the craft;
   *  the world slows while it waits, and moves on as soon as you do it (or after a few seconds) */
  tut: { steps: { text: string; done: () => boolean; at: number }[]; i: number; t: number } | null = null;
  private tutorial(dt: number): number {
    const T = this.tut; if (!T || this.phase !== 'fly') return 1;
    const st = T.steps[T.i]; if (!st) { this.tut = null; this.s.odyssey.flags.flyTutorial = true; return 1; }
    if (this.p.t < st.at) return 1;
    T.t += dt;
    if (st.done() || T.t > 5) { T.i++; T.t = 0; this.D.audio.tone(this.D.audio.midi(79), 0.12, 'triangle', 0.05, 0, 0); return 1; }
    return 0.3;
  }
  update(dt: number) {
    const D = this.D, I = D.Input, p = this.p;
    if (this.phase === 'fly' && !this.tut && !this.s.odyssey.flags.flyTutorial && this.s.sky.runs === 0) {
      const K = () => D.Input.keys as Record<string, boolean>, up = () => !!(K()['ArrowUp'] || K()['KeyW']), down = () => !!(K()['ArrowDown'] || K()['KeyS']);
      let glide = 0;
      this.tut = { i: 0, t: 0, steps: [
        { text: 'Hold ↑ to climb', at: 0.8, done: () => up() || this.mouseSteer },
        { text: 'Let go to glide', at: 2.2, done: () => (glide = !up() && !down() ? glide + 1 : 0) > 40 },
        { text: '↓ dives. Diving is speed', at: 5, done: () => down() || this.mouseSteer },
      ] };
    }
    dt *= this.tutorial(dt);
    this.t += dt;
    for (const q of this.pops) q.t += dt; for (let i = this.pops.length - 1; i >= 0; i--) if (this.pops[i].t >= POP.small) this.pops.splice(i, 1);
    if (this.banner && (this.banner.t += dt) >= POP.big) this.banner = null;
    if (I.mx !== this.lastMouse.x || I.my !== this.lastMouse.y) { this.mouseSteer = true; this.lastMouse = { x: I.mx, y: I.my }; }
    if (this.phase === 'ready') {
      if (D.Input.clicks.length || D.hit('confirm') || D.held('up') || D.held('right')) { D.Input.clicks.length = 0; this.phase = 'fly'; D.audio.SFX.dash(); this.pop('WHEEE', '#ffb36a', true); this.fx('launch'); this.camKick = 1; }
      return;
    }
    if (this.phase === 'splash' || this.phase === 'done') {
      this.endT += dt;
      if (this.phase === 'splash' && this.endT > 1.4) this.finish(false);
      return;
    }
    if (D.hit('pause')) { this.finish(true); return; }
    // --- pilot input
    let key = 0;
    if (D.held('up')) key += 1;
    if (D.held('down')) key -= 1;
    // the stick ramps toward the key (no snapping), and the turn rate falls as the craft slows
    const rampRate = key ? 4 : 6.7;
    this.stick += Math.max(-rampRate * dt, Math.min(rampRate * dt, key - this.stick));
    const speed = Math.hypot(p.vx, p.vy), speedK = D.util.clamp(speed / 22, 0.4, 1);
    const maxW = 0.65 * speedK * (this.st.pitchRate / 1.9); // physics rad/s: about 97°/s on screen at full stick
    const hPhys = dt * TS;
    if (key || Math.abs(this.stick) > 0.02) { this.target = p.pitch + this.stick * maxW * hPhys; if (key) this.mouseSteer = false; }
    else if (this.mouseSteer && I.mouseMode !== false) {
      const sx = this.sx(p.x), sy = this.sy(p.y), dx = I.mx - sx, dy = -(I.my - sy);
      if (Math.hypot(dx, dy) > 34) {
        let d = Math.atan2(dy, dx) - p.pitch;
        while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
        if (Math.abs(d) < 2.6) { const w = D.util.clamp(d * 3, -maxW, maxW); this.target = p.pitch + w * hPhys; }
      }
    } else if (this.assist) {
      // assist: drift toward the best lift-to-drag angle, gently, never fighting the pilot
      const best = autopilotPitch(p, this.st), d = best - this.target;
      this.target += D.util.clamp(d, -0.35 * hPhys, 0.35 * hPhys);
    }
    // launch assist: for the first 3 seconds the wing is held just short of the stall, so holding ↑ off the ramp climbs
    if (p.t < 3 * TS) { const gm = Math.atan2(p.vy, p.vx), lim = this.st.stall * 0.72; this.target = D.util.clamp(this.target, gm - lim, gm + lim); }
    // the stall warning: rises as the wing nears the stall, before it happens (rule 5)
    const aoa = angleOfAttack(p), near = Math.abs(aoa) / this.st.stall;
    this.warn = D.util.damp(this.warn, near > 0.8 ? Math.min(1, (near - 0.8) / 0.2) : 0, 8, dt);
    if (this.warn > 0.6 && !this.stallHint) { this.stallHint = true; this.pop(aoa > 0 ? 'nose down!' : 'nose up!', '#ff9a8a'); D.audio.tone(D.audio.midi(50), 0.25, 'sawtooth', 0.04, -10, 0); }
    if (this.warn < 0.2) this.stallHint = false;
    const V = D.V;
    const inBoostBtn = I.mx > V.w - 190 && I.my > V.h - 96;
    const rocket = D.held('bite') || (I.mdown && !inBoostBtn);
    if ((D.Input.pressed['KeyB'] || D.clickIn(V.w - 180, V.h - 88, 160, 64)) && this.grab <= 0) {
      if (boostPlane(p, this.st)) { D.audio.SFX.dash(); this.pop('BOOST!', '#ff9ab0', true); this.fx('boost'); this.camKick = 1; this.style += 2; }
      else if (this.st.boosts === 0) this.pop('no boosters yet', '#e0d4ec');
    }
    this.useVerb(dt);
    I.clicks.length = 0;
    // --- physics in small steps
    let steps = Math.ceil(dt * TS * 120);
    const h = (dt * TS) / Math.max(1, steps);
    const before = p.pitch;
    while (steps-- > 0 && p.alive) {
      const env = this.envAt(h);
      if (this.grab > 0) { this.grab -= h; p.vx *= 1 - 1.5 * h; p.vy -= 18 * h; }
      const r = stepPlane(p, this.st, this.target, rocket, env, h);
      this.burning = r.burning; this.stalled = r.stall;
      if (p.y <= 0) {
        const c = waterContact(p);
        if (c === 'skip') { this.style += 6; this.pop(p.skips > 1 ? 'DOUBLE SKIP!' : 'SKIP!', '#8fe4f4', true); D.audio.SFX.splash(); this.fx('skip', p.x, 0); }
        else { this.phase = 'splash'; this.endT = 0; D.audio.SFX.splash(); this.fx('splash', p.x, 0); break; }
      }
      this.collide(dt);
    }
    // --- style: loops, skims
    let dp = p.pitch - before;
    this.spin += dp;
    if (Math.abs(this.spin) >= TAU) { this.spin = 0; this.style += 15; this.pop('LOOP!', '#ffcf6a', true); this.fx('loop'); D.audio.SFX.evolve?.(); }
    if (Math.abs(p.pitch) < 0.6 && Math.abs(dp) < 0.002) this.spin *= 0.98;
    if (p.y < 4 && p.y > 0 && p.vx > 12) { this.skimT += dt; if (this.skimT > 0.7) { this.skimT = 0; this.style += 3; this.pop('skim', '#a8ecf8'); } } else this.skimT = 0;
    if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) this.chain = 0; }
    this.maxH = Math.max(this.maxH, p.y); this.top = Math.max(this.top, Math.hypot(p.vx, p.vy));
    // --- milestones
    const Z = ZONES[this.zone];
    if (!this.goalShown && p.x >= Z.goal) { this.goalShown = true; this.pop(this.s.sky.goal[this.zone] ? 'THE BUOY!' : 'THE BUOY! A new launch site opens', '#ffa890', true); this.fx('goal'); D.audio.SFX.relic(); if (this.youDone < 0) this.youDone = p.t; }
    if (!this.farShown && p.x >= Z.goal * FAR_MULT) { this.farShown = true; this.pop('THE FAR MARK!', '#ffd86a', true); this.fx('goal'); D.audio.SFX.relic(); }
    if (this.mine.length < LONG && p.t * HZ >= this.mine.length) this.mine.push([p.x, p.y]);
    // --- the rival
    if (this.rivalP) {
      const rt = p.t, sp = 19.5;
      this.rivalP.x = rt * sp; this.rivalP.y = Math.max(6, 46 + 30 * Math.sin(rt / 7) - rt * 0.1);
      if (this.rivalDone < 0 && this.rivalP.x >= Z.goal) this.rivalDone = rt;
    }
    // no stuck state: a run always ends if the craft stops getting anywhere (rule 8)
    if (p.x - this.lastX > 2) { this.lastX = p.x; this.stillT = 0; } else this.stillT += dt;
    if (p.t > 230 || this.stillT > 4) { this.pop('the wind gives out'); this.phase = 'splash'; this.endT = 0; p.alive = false; }
    // the birds: the flock that has you leaves its path to fly under your wings, then drifts back to it
    for (const f of this.flocks) { const on = f === this.riding && this.flockRide > 0; f.k += ((on ? 1 : 0) - f.k) * Math.min(1, dt * 4); const bx = f.x + f.vx * p.t, by = f.y + Math.sin(p.t * 0.8 + f.ph) * 6; if (on) { const q = Math.min(1, dt * 7); f.ox += (p.x - bx - f.ox) * q; f.oy += (p.y - by - f.oy) * q; } else if (f.used) f.oy += dt * 5; }
    // the wind in your ears: higher and louder the faster you go (rule 6)
    if ((this.windT -= dt) <= 0) { this.windT = 0.3; const v = Math.hypot(p.vx, p.vy); D.audio.noise(0.5, Math.min(0.05, 0.006 + v * 0.0011), 260 + v * 32, 0.7, 'bandpass'); }
    this.frame(dt);
  }
  private windT = 0; private camKick = 0;
  /** where the camera is (docs/research/launch-upgrade.md rule 7): zoom to fit height and speed, look ahead of the craft, climb
   *  with it, and never let it leave the middle 70% of the screen */
  private frame(dt: number) {
    const { D, p } = this, V = D.V, lead = D.util.clamp(p.vx * 0.6, 0, 60), base = V.h - SEA;
    this.camKick = Math.max(0, this.camKick - dt * 1.4); const kick = this.s.settings.reducedMotion ? 0 : this.camKick * this.camKick;
    const want = D.util.clamp((V.h * 0.5) / (Math.max(p.y, 10) + 22 + lead * 0.3), MIN_PPM, 7) * (1 - kick * 0.12);
    this.ppm = dt ? D.util.damp(this.ppm, want, 2.2, dt) : want;
    // the craft rides a little above the middle; low down, the camera settles so the water it might touch is in view
    const rise = Math.max(0, p.y - (base - V.h * 0.34) / this.ppm); this.camY = dt ? D.util.damp(this.camY, rise, 3, dt) : rise;
    this.camY = D.util.clamp(this.camY, Math.max(0, p.y - (base - V.h * 0.17) / this.ppm), Math.max(0, p.y - (base - V.h * 0.74) / this.ppm));
    this.camX = p.x - (V.w * D.util.clamp(0.32 - (lead / 60) * 0.12 - kick * 0.04, 0.18, 0.32)) / this.ppm; // faster → more room ahead
  }
  private craftPx() { return 84 + 7 * (this.ppm - MIN_PPM); }

  private envAt(h: number): FlightEnv {
    const p = this.p, env: FlightEnv = { windX: 0, lift: 0, heavy: 0 };
    for (const d of this.drafts) if (p.x > d.x && p.x < d.x + d.w && p.y < d.h) { env.lift += d.str * (1 - p.y / d.h * 0.6); if (this.ride <= 0) { this.style += 2; this.pop('updraft', '#ffd8a0'); this.ride = 1.5; } }
    for (const s of this.storms) if (p.x > s.x0 && p.x < s.x1) { env.windX += s.wind; env.heavy += s.heavy; }
    if (this.ride > 0) this.ride -= h;
    if (this.flockRide > 0) { this.flockRide -= h; env.windX += 13; env.lift += 5; }
    if (this.helped > 0) { const v = this.verb; if (v === 'taunt') env.windX += 16; else if (v === 'carry') env.lift += 9; else if (v === 'hush') { env.windX = Math.max(0, env.windX); env.heavy = 0; env.lift += 4; } else if (v === 'sit') env.lift += 6; else if (v === 'whistle') { env.windX += 10; env.lift += 5; } }
    return env;
  }
  /** what the crystal gave you works up here too, once a flight (R) */
  get verb() { const s = this.s; return s.loops > 0 && s.refraction.plan ? s.refraction.plan.verb : ''; }
  verbUsed = false; helped = 0; private was: { y: number; v: number }[] = []; private wasT = 0;
  private useVerb(dt: number) {
    const v = this.verb, p = this.p, D = this.D; this.helped = Math.max(0, this.helped - dt); if (!v || !p.alive) return; if ((this.wasT -= dt) <= 0) { this.wasT = 0.25; this.was.push({ y: p.y, v: Math.hypot(p.vx, p.vy) }); if (this.was.length > 32) this.was.shift(); }
    if (this.verbUsed || p.t < 1 || !(D.Input.pressed['KeyR'] || D.clickIn(24, D.V.h - 140, 170, 46))) return; const say = (t: string) => this.pop(t, '#ffd890', true);
    if (v === 'recall') { const q = this.was[0]; if (this.was.length < 12) return; const k = Math.max(q.v, Math.hypot(p.vx, p.vy)); p.y = Math.max(p.y, q.y); p.vx = k * 0.98; p.vy = k * 0.2; p.pitch = this.target = 0.2; say('AS IT WAS'); }
    else if (v === 'swap') { const f = this.flocks.filter((o) => o.x + o.vx * p.t > p.x + 20).sort((a, b) => a.x + a.vx * p.t - b.x - b.vx * p.t)[0]; const to = f ? { x: Math.min(p.x + 160, f.x + f.vx * p.t), y: f.y } : { x: p.x + 80, y: p.y + 12 }; p.x = to.x; p.y = Math.max(p.y, to.y); say(f ? 'YOU’RE THE BIRD NOW' : 'YOU’RE THAT CLOUD NOW'); }
    else { this.helped = v === 'taunt' || v === 'whistle' ? 4 : 6; say(({ whistle: 'SOMEBODY’S PUSHING', taunt: 'EVEN THE WIND TURNS ROUND', carry: 'WARM AIR', hush: 'SHH', sit: 'SIT BACK' } as Record<string, string>)[v] ?? 'OH!'); }
    this.verbUsed = true; D.audio.tone(523, 0.5, 'triangle', 0.07, 260, 0); this.fx('boost');
  }
  private flockRide = 0; private riding: Flock | null = null;

  private collide(dt: number) {
    const p = this.p, D = this.D;
    for (const r of this.rings) {
      if (r.taken || Math.abs(r.x - p.x) > 7 || Math.abs(r.y - p.y) > 7) continue;
      r.taken = true;
      if (r.lure) { this.grab = 0.6; this.pop('the light lies!', '#a8c8ff', true); this.fx('lure', r.x, r.y); D.audio.SFX.hurt(); continue; }
      this.chain++; this.chainT = 1.6;
      const night = ZONES[this.zone].idea === 'night' ? 2 : 1;
      this.pearls += night * (1 + Math.floor(this.chain / 3)); this.style += 2 * this.chain;
      if (this.chain > 1) this.pop(`ring ×${this.chain}`, '#ffd86a'); this.fx('ring', r.x, r.y); D.audio.SFX.pearl(); D.audio.tone(D.audio.midi(72 + Math.min(12, this.chain * 2)), 0.25, 'triangle', 0.05, 0, 0.03);
    }
    for (const s of this.scraps) if (!s.taken && Math.abs(s.x - p.x) < 6 && Math.abs(s.y - p.y) < 6) { s.taken = true; this.pickups += 3 + this.zone; this.pop('+paper'); this.fx('paper', s.x, s.y); D.audio.SFX.gulp(); }
    for (const f of this.flocks) {
      const fx = f.x + f.vx * p.t, fy = f.y + Math.sin(p.t * 0.8 + f.ph) * 6;
      if (!f.used && Math.abs(fx - p.x) < 14 && Math.abs(fy - p.y) < 10) { f.used = true; this.riding = f; this.flockRide = 3.2; this.style += 5; this.pop('riding the flock!', '#ffe0b0', true); this.fx('flock'); D.audio.SFX.evolve?.(); }
    }
    for (const r of this.reaches) {
      r.cd = Math.max(0, r.cd - 1 / 120);
      const near = r.x - p.x;
      if (r.kind === 'arm') r.rise = near < 70 && near > -20 ? Math.min(1, r.rise + dt) : Math.max(0, r.rise - dt / 2);
      const top = r.kind === 'kelp' ? r.h * (0.55 + 0.45 * Math.sin(p.t * 0.9 + r.ph)) : r.h * r.rise;
      if (r.cd <= 0 && Math.abs(near) < 4 && p.y < top) {
        r.cd = 3; this.grab = r.kind === 'arm' ? 0.9 : 0.35; p.vx *= 0.75;
        this.pop(r.kind === 'arm' ? 'something has you! BOOST!' : 'the kelp grabs you!', r.kind === 'arm' ? '#e4d8ff' : '#c8f08a', true); this.fx('grab'); D.audio.SFX.hurt();
      }
    }
  }
  finish(quit: boolean) {
    if (this.phase === 'done') return;
    this.phase = 'done'; keepEcho(this.s, 'skyward', this.mine, UNIT.skyward!);
    const Z = ZONES[this.zone];
    const beat = !!this.rivalP && this.youDone >= 0 && (this.rivalDone < 0 || this.youDone < this.rivalDone);
    this.outcome = {
      stats: { dist: Math.max(0, this.p.x), maxH: this.maxH, topSpeed: this.top, style: this.style, pickups: this.pickups, pearls: this.pearls, zone: this.zone },
      beatRival: beat && this.p.x >= Z.goal, rival: !!this.rivalP, quit,
    };
  }

  // ---------------------------------------------------------------- drawing
  sx(x: number) { return (x - this.camX) * this.ppm; }
  sy(y: number) { return this.waterY() - y * this.ppm; }
  waterY() { return this.D.V.h - SEA + this.camY * this.ppm; }

  render() {
    const { D, p, t, ppm } = this, V = D.V, ctx = D.ctx, Z = ZONES[this.zone], wy = this.waterY(), dt = Math.max(0, t - this.drawnT), set = this.s.settings; this.drawnT = t;
    if (!this.s3) { this.s3 = new FlightScene3D(Z, this.st.rampH, [Z.goal, Z.goal * FAR_MULT], set.quality); this.s3.weather(this.storms, this.drafts); }
    const s3 = this.s3, cx = this.camX + V.w / 2 / ppm, next = this.rings.reduce((m, r) => (!r.taken && !r.lure && r.x > p.x && r.x < m ? r.x : m), Infinity);
    s3.reach(this.reaches, this.reaches.map((r) => (r.kind === 'kelp' ? r.h * (0.55 + 0.45 * Math.sin(p.t * 0.9 + r.ph)) : r.h * r.rise)));
    s3.pickups(this.rings, this.scraps, t, cx, V.h / ppm / 2 / Math.tan((FOV * Math.PI) / 360), next); // half the 38° view
    s3.birds(this.flocks.map((f) => ({ x: f.x + f.vx * p.t + f.ox, y: f.y + Math.sin(p.t * 0.8 + f.ph) * 6 + f.oy, ph: f.ph, k: f.k })), t, cx, V.w / ppm);
    if (this.past) { const e = this.phase === 'ready' ? null : echoAt(this.past, this.p.t); s3.echo(e, this.craftPx() / ppm, e ? Math.min(1, this.p.t / 2, (this.past.length / HZ - this.p.t) / 3) : 0); }
    if (this.rivalP) s3.rival(this.rivalP.x, this.rivalP.y, this.craftPx() / ppm, t, dt);
    s3.render({ camX: this.camX, ppm, Vw: V.w, Vh: V.h, wy, horizon: Math.min(V.h * 1.15, wy - V.h * 0.05 - this.camY * ppm * 0.5), x: p.x, y: p.y, vx: p.vx, vy: p.vy, pitch: p.pitch, stick: this.stick, t, dt, tier: this.tier, morph: this.morph, up: this.s.sky.up, boosts: p.boosts, burning: this.burning, warn: this.warn, flying: this.phase === 'ready' || this.phase === 'fly', phase: this.phase, ride: this.flockRide, quality: set.quality, reduced: set.reducedMotion, craftPx: this.craftPx() });
    clear2D(ctx);
    // the edges: something slightly off. A faint wrong grey creeps in from the corners; at night, the dark does.
    const night = Z.idea === 'night', vg = ctx.createRadialGradient(V.w * 0.45, V.h * 0.45, V.h * 0.45, V.w / 2, V.h / 2, V.w * 0.72), c = night ? '2,4,16' : '110,108,126';
    vg.addColorStop(0, `rgba(${c},0)`); vg.addColorStop(1, `rgba(${c},${(night ? 0.6 : 0.2) + 0.03 * Math.sin(t * 0.7)})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, V.w, V.h);
    // names that belong to places: the buoys, your best, Cass
    for (const [m, col, name] of [[Z.goal, '#ffb8a4', `the buoy  ${Z.goal} m`], [Z.goal * FAR_MULT, '#ffe08a', `the far mark  ${Z.goal * FAR_MULT} m`]] as [number, string, string][]) { const x = this.sx(m), y = Math.min(V.h - 30, wy + 34); if (x > -80 && x < V.w + 80) label(D, name, x, y, 15, col); }
    const best = this.s.sky.best[this.zone], bx = this.sx(best);
    if (best > 0 && bx > 0 && bx < V.w && Math.abs(best - Z.goal) > 14) { const y = Math.min(wy, V.h); const g = ctx.createLinearGradient(0, y - 190, 0, y); g.addColorStop(0, 'rgba(255,190,130,0)'); g.addColorStop(1, 'rgba(255,190,130,0.85)'); ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.setLineDash([9, 8]); ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx, y - 190); ctx.stroke(); ctx.setLineDash([]); label(D, `your best  ${Math.floor(best)} m`, bx, y - 200, 13, '#ffd0a0'); }
    if (this.rivalP && this.phase !== 'ready') { const x = this.sx(this.rivalP.x), y = this.sy(this.rivalP.y) - 74; if (x > V.w - 30 || x < 30) label(D, x > 30 ? 'Cass  ▸' : '◂  Cass', D.util.clamp(x, 60, V.w - 60), D.util.clamp(y, 130, V.h - 130), 15, '#cfd8ff'); else label(D, 'Cass', x, y, 14, '#cfd8ff'); }
    // words beside the craft, each in its own row; one big one in the open sky
    if (this.phase === 'fly' || this.phase === 'splash') {
      const x = this.sx(p.x), y = this.sy(p.y) - 62; if (this.stalled && this.phase === 'fly') label(D, 'STALL', x, y, 17, '#ff9a8a', 'center', 0.65 + 0.35 * Math.sin(t * 20));
      else for (const q of this.pops) label(D, q.text, x, y - q.row * 22 - (set.reducedMotion ? 0 : q.t * 14), 16, q.col, 'center', Math.min(1, q.t * 12, (POP.small - q.t) * 5));
      const b = this.banner; if (b) { const u = b.t / POP.big, k = set.reducedMotion ? 1 : 1 + 0.35 * Math.pow(1 - Math.min(1, u * 5), 2); label(D, b.text, V.w / 2, V.h * 0.2, 34 * k, b.col, 'center', Math.min(1, u * 9, (1 - u) * 5)); }
    }
    this.hud();
    // the tutorial prompt, beside the craft
    const T = this.tut, st = T && T.steps[T.i];
    if (st && this.phase === 'fly' && p.t >= st.at) {
      const x = this.sx(p.x) + 80, y = this.sy(p.y) - 96, a = Math.min(1, T!.t * 4);
      ctx.font = `800 20px ${D.util.FONT_U}`; const w = ctx.measureText(st.text).width + 40;
      ctx.globalAlpha = a; feltPanel(D, x, y - 26, w, 52); ctx.globalAlpha = 1;
      D.ui.txt(st.text, x + w / 2, y, 20, '#3a2a4a', 'center', D.util.FONT_U, 800, a);
    }
  }

  private hud() {
    const D = this.D, ctx = D.ctx, V = D.V, p = this.p, Z = ZONES[this.zone], sky = this.s.sky, fly = this.phase === 'fly';
    label(D, `${Math.max(0, Math.floor(p.x))}`, 28, 44, 42, '#ffffff', 'left'); ctx.font = `800 42px ${D.util.FONT_U}`; label(D, 'm', 34 + ctx.measureText(`${Math.max(0, Math.floor(p.x))}`).width, 52, 20, '#ffe6c0', 'left');
    label(D, `${Math.max(0, Math.floor(p.y))} m up    ${Math.floor(Math.hypot(p.vx, p.vy))} m/s`, 30, 80, 15, '#fff6e6', 'left');
    // the way to the buoy, and to the mark beyond it
    const bw = Math.min(460, V.w * 0.4), bx = V.w / 2 - bw / 2, by = 50, far = Z.goal * FAR_MULT, at = (m: number) => bx + bw * Math.min(1, Math.max(0, m) / far);
    label(D, Z.name, V.w / 2, 26, 16, '#ffffff');
    ctx.fillStyle = 'rgba(40,26,58,0.42)'; D.ui.rr(bx - 4, by - 4, bw + 8, 16, 8); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.3)'; D.ui.rr(bx, by, bw, 8, 4); ctx.fill();
    ctx.fillStyle = D.ui.grad(bx, 0, bx + bw, 0, [[0, '#ff8a6a'], [1, '#ffd060']]); D.ui.rr(bx, by, Math.max(8, at(p.x) - bx), 8, 4); ctx.fill();
    for (const [m, c, on] of [[Z.goal, '#ff7a64', p.x >= Z.goal], [far, '#ffcf4a', p.x >= far]] as [number, string, boolean][]) { const x = at(m); ctx.fillStyle = '#fff8ec'; ctx.beginPath(); ctx.arc(x, by + 4, 9, 0, TAU); ctx.fill(); ctx.fillStyle = on ? c : '#d8ccd8'; ctx.beginPath(); ctx.arc(x, by + 4, 6, 0, TAU); ctx.fill(); }
    if (sky.best[this.zone] > 0) { const x = at(sky.best[this.zone]); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x, by - 3); ctx.lineTo(x - 5, by - 12); ctx.lineTo(x + 5, by - 12); ctx.fill(); }
    { const x = at(p.x); ctx.save(); ctx.translate(x, by + 4); ctx.rotate(-p.pitch * 0.6); ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(40,26,58,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-5, 0); ctx.lineTo(-9, 8); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); }
    // the weather you are in, or about to be
    const w = this.storms.find((s) => p.x > s.x0 - 110 && p.x < s.x1); if (w && fly) { const inside = p.x > w.x0, head = w.wind < 0; label(D, `${head ? '◂ ◂' : '▸ ▸'}  ${head ? 'headwind' : 'tailwind'}${inside ? '' : ' ahead'}`, V.w / 2, 92, 16, head ? '#ffc0b0' : '#c0f0d0', 'center', inside ? 1 : 0.6 + 0.4 * Math.sin(this.t * 8)); }
    // rockets and boosters
    if (this.st.fuel > 0) {
      const x = 30, y = V.h - 52, k = p.fuel / this.st.fuel; ctx.fillStyle = 'rgba(40,26,58,0.42)'; D.ui.rr(x - 5, y - 5, 190, 24, 12); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.22)'; D.ui.rr(x, y, 180, 14, 7); ctx.fill();
      if (k > 0.01) { ctx.fillStyle = D.ui.grad(x, 0, x + 180, 0, [[0, '#ff5a3a'], [1, '#ffc24a']]); D.ui.rr(x, y, Math.max(14, 180 * k), 14, 7); ctx.fill(); }
      label(D, 'rocket', x, y - 18, 15, '#ffe0c0', 'left'); label(D, 'hold Space', x + 180, y - 18, 12, '#ffffff', 'right', 0.85);
    }
    if (this.st.boosts > 0 && fly) {
      const x = V.w - 180, y = V.h - 88, on = p.boosts > 0, hov = on && D.hover(x, y, 160, 64);
      ctx.fillStyle = 'rgba(40,26,58,0.35)'; D.ui.rr(x, y + 5, 160, 64, 32); ctx.fill(); ctx.fillStyle = on ? D.ui.grad(0, y, 0, y + 64, hov ? [[0, '#ffc0cc'], [1, '#ff8098']] : [[0, '#ffaebc'], [1, '#f86a86']]) : 'rgba(150,140,160,0.75)'; D.ui.rr(x, y, 160, 64, 32); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; D.ui.rr(x + 3, y + 3, 154, 58, 29); ctx.stroke();
      label(D, 'BOOST', x + 80, y + 22, 19, '#ffffff'); for (let i = 0; i < this.st.boosts; i++) { const q = x + 80 + (i - (this.st.boosts - 1) / 2) * 20; ctx.fillStyle = i < p.boosts ? '#fff2b0' : 'rgba(60,40,70,0.45)'; ctx.beginPath(); ctx.arc(q, y + 45, 6, 0, TAU); ctx.fill(); }
      label(D, 'B', x - 16, y + 34, 15, '#ffffff', 'center', 0.8);
    }
    if (this.verb && fly) { const x = 24, y = V.h - 140, on = !this.verbUsed; ctx.fillStyle = on ? 'rgba(255,216,144,0.92)' : 'rgba(40,26,58,0.35)'; D.ui.rr(x, y, 170, 46, 23); ctx.fill(); if (on) D.ui.txt(`R   ${VERBS[this.verb]?.name ?? this.verb}`, x + 85, y + 24, 17, '#3a2416', 'center', undefined, 700); else label(D, this.helped > 0 ? `${Math.ceil(this.helped)}` : 'once a flight', x + 85, y + 24, 14, '#ffffff', 'center', 0.8); }
    if (this.style > 0) label(D, `style ${Math.floor(this.style)}`, V.w - 28, 40, 20, '#ffffff', 'right');
    if (this.pearls > 0) { D.ui.drawPearl(V.w - 36, 70, 8, false); label(D, `${this.pearls}`, V.w - 52, 70, 18, '#ffffff', 'right'); }
    if (this.phase === 'ready') {
      const w = 560, x = V.w / 2 - w / 2 + Math.min(120, V.w * 0.06), y = V.h * 0.14; feltPanel(D, x, y, w, 164);
      D.ui.txt(Z.name, x + w / 2, y + 36, 25, '#3a2a4a', 'center', D.util.FONT_U, 800);
      D.ui.wrap(Z.ideaText, x + w / 2, y + 70, w - 70, 16, '#5a4a6a', 1.4, 'center');
      D.ui.txt('click, tap or press Space to launch', x + w / 2, y + 138, 16, '#d85a3a', 'center', D.util.FONT_U, 800, 0.75 + 0.25 * Math.sin(this.t * 4));
    }
    if (fly && this.t < 7 && !this.tut) label(D, 'steer with ↑ ↓, or point above or below the craft', V.w / 2, V.h - 26, 14, '#ffffff', 'center', Math.min(1, 7 - this.t) * 0.9);
  }
}

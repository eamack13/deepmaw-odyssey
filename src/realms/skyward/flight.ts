// Skyward's flight: launch off the ramp, glide as far and as high as you can over the old sea (spec 2.7).
// Steering is by pointer position (no clicking or dragging needed) or W/S, ↑/↓. Rockets: hold Space or
// press and hold. Boosters: B or the BOOST button. Every zone adds a new idea (see ZONES in systems/skyward).
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { ZONES, FAR_MULT, planeStats, launchPlane, stepPlane, boostPlane, waterContact, craftTier, morphStage, autopilotPitch, angleOfAttack, type Plane, type PlaneStats, type FlightEnv, type RunStats } from '../../systems/skyward';
import { mulberry32, hashString } from '../../engine/rng';
import { totalRelics } from '../../systems/light';
import { drawCraft, cloud, bossShadow, feltPanel } from './art';
import { FlightScene3D } from './flight3d';
import { clear2D } from '../../engine/gl';

const TS = 2.6; // physics seconds per real second: flights last tens of seconds, not minutes
const TAU = Math.PI * 2;

interface Ring { x: number; y: number; taken: boolean; lure?: boolean }
interface Scrap { x: number; y: number; taken: boolean; ph: number }
interface Draft { x: number; w: number; h: number; str: number }
interface Flock { x: number; y: number; vx: number; ph: number; used: boolean }
interface Reach { x: number; h: number; ph: number; kind: 'kelp' | 'arm'; cd: number; rise: number }
interface Storm { x0: number; x1: number; wind: number; heavy: number }
interface Pop { text: string; x: number; y: number; t: number; col: string; big?: boolean }

export interface FlightOutcome { stats: RunStats; beatRival: boolean; rival: boolean; quit: boolean }

export class FlightRun {
  phase: 'ready' | 'fly' | 'splash' | 'done' = 'ready';
  readonly zone: number;
  readonly st: PlaneStats;
  p: Plane;
  target = 0.38;
  private t = 0; private endT = 0;
  private camX = 0; private ppm = 6;
  private rings: Ring[] = []; private scraps: Scrap[] = []; private drafts: Draft[] = []; private flocks: Flock[] = []; private reaches: Reach[] = []; private storms: Storm[] = [];
  private clouds: { x: number; y: number; r: number; k: number }[] = [];
  private pops: Pop[] = [];
  private drops: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
  private trail: { x: number; y: number }[] = [];
  private maxH = 0; private top = 0; private style = 0; private pickups = 0; private pearls = 0;
  private chain = 0; private chainT = 0; private spin = 0; private skimT = 0; private ride = 0; private grab = 0; private burning = false; private stalled = false;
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
  /** draw the world in 3D (flight3d.ts); the 2D painting stays as the fallback */
  use3d = true; private s3: FlightScene3D | null = null;
  dispose() { this.s3?.hide(); this.s3?.dispose(); this.s3 = null; }
  readonly tier: number; readonly morph: number;

  constructor(private D: DeepAPI, private s: GameState, zone: number) {
    this.zone = zone;
    this.st = planeStats(s.sky, totalRelics(s));
    this.p = launchPlane(this.st);
    this.tier = craftTier(s.sky);
    this.morph = morphStage(s.sky);
    this.generate();
    if (ZONES[zone].idea === 'rival') this.rivalP = { x: 0, y: this.st.rampH + 4 };
    this.lastMouse = { x: D.Input.mx, y: D.Input.my };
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
    if (idea === 'flocks' || this.zone >= 3) for (let x = 200 + R() * 100; x < end; x += (idea === 'flocks' ? 180 : 420) + R() * 200) this.flocks.push({ x, y: 20 + R() * 70, vx: 12 + R() * 6, ph: R() * TAU, used: false });
    if (idea === 'flocks') for (let x = 160 + R() * 100; x < end; x += 120 + R() * 140) this.reaches.push({ x, h: 14 + R() * 18, ph: R() * TAU, kind: 'kelp', cd: 0, rise: 0 });
    if (idea === 'storm') {
      for (let x = 150 + R() * 100; x < end; x += 300 + R() * 250) this.storms.push({ x0: x, x1: x + 120 + R() * 160, wind: (R() < 0.55 ? -1 : 1) * (7 + R() * 7), heavy: 0.2 + R() * 0.25 });
      for (let x = 220 + R() * 100; x < end; x += 170 + R() * 150) this.reaches.push({ x, h: 26 + R() * 26, ph: R() * TAU, kind: 'arm', cd: 0, rise: 0 });
    }
    if (idea === 'night') for (let x = 120 + R() * 80; x < end; x += 120 + R() * 120) this.rings.push({ x, y: 3 + R() * 6, taken: false, lure: true });
    for (const r of this.rings) r.taken = false;
    for (let i = 0; i < 14; i++) this.clouds.push({ x: R() * 4000, y: 20 + R() * 200, r: 16 + R() * 30, k: 0.08 + R() * 0.35 });
  }

  private pop(text: string, col = '#3a2a4a', big = false) { this.pops.push({ text, x: this.p.x, y: this.p.y + 6, t: 0, col, big }); }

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
    for (const q of this.pops) q.t += dt;
    this.pops = this.pops.filter((q) => q.t < 1.4);
    for (const d of this.drops) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy -= 30 * dt; }
    this.drops = this.drops.filter((d) => d.t < 1.2);
    if (I.mx !== this.lastMouse.x || I.my !== this.lastMouse.y) { this.mouseSteer = true; this.lastMouse = { x: I.mx, y: I.my }; }
    if (this.phase === 'ready') {
      this.camX = -20;
      if (D.Input.clicks.length || D.hit('confirm') || D.held('up') || D.held('right')) { D.Input.clicks.length = 0; this.phase = 'fly'; D.audio.SFX.dash(); this.pop('WHEEE', '#ff8a5a', true); }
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
    if (this.warn > 0.6 && !this.stallHint) { this.stallHint = true; this.pop(aoa > 0 ? 'nose down!' : 'nose up!', '#d8584a'); D.audio.tone(D.audio.midi(50), 0.25, 'sawtooth', 0.04, -10, 0); }
    if (this.warn < 0.2) this.stallHint = false;
    const V = D.V;
    const inBoostBtn = I.mx > V.w - 190 && I.my > V.h - 96;
    const rocket = D.held('bite') || (I.mdown && !inBoostBtn);
    if ((D.Input.pressed['KeyB'] || D.clickIn(V.w - 180, V.h - 88, 160, 64)) && this.grab <= 0) {
      if (boostPlane(p, this.st)) { D.audio.SFX.dash(); this.pop('BOOST!', '#ff6a8a', true); this.style += 2; }
      else if (this.st.boosts === 0) this.pop('no boosters yet', '#8a7a9a');
    }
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
        if (c === 'skip') { this.style += 6; this.pop(p.skips > 1 ? 'DOUBLE SKIP!' : 'SKIP!', '#2a8ab0', true); D.audio.SFX.splash(); this.splashFx(0.6); }
        else { this.phase = 'splash'; this.endT = 0; D.audio.SFX.splash(); this.splashFx(1.4); break; }
      }
      this.collide();
    }
    // --- style: loops, skims
    let dp = p.pitch - before;
    this.spin += dp;
    if (Math.abs(this.spin) >= TAU) { this.spin = 0; this.style += 15; this.pop('LOOP!', '#ff8a5a', true); D.audio.SFX.evolve?.(); }
    if (Math.abs(p.pitch) < 0.6 && Math.abs(dp) < 0.002) this.spin *= 0.98;
    if (p.y < 4 && p.y > 0 && p.vx > 12) { this.skimT += dt; if (this.skimT > 0.7) { this.skimT = 0; this.style += 3; this.pop('skim', '#2a8ab0'); } } else this.skimT = 0;
    if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) this.chain = 0; }
    this.maxH = Math.max(this.maxH, p.y); this.top = Math.max(this.top, Math.hypot(p.vx, p.vy));
    // --- milestones
    const Z = ZONES[this.zone];
    if (!this.goalShown && p.x >= Z.goal) { this.goalShown = true; this.pop(this.s.sky.goal[this.zone] ? 'BUOY' : 'BUOY! A new launch site opens', '#d8584a', true); D.audio.SFX.relic(); if (this.youDone < 0) this.youDone = p.t; }
    if (!this.farShown && p.x >= Z.goal * FAR_MULT) { this.farShown = true; this.pop('THE FAR MARK!', '#c9a24a', true); D.audio.SFX.relic(); }
    // --- the rival
    if (this.rivalP) {
      const rt = p.t, sp = 19.5;
      this.rivalP.x = rt * sp; this.rivalP.y = Math.max(6, 46 + 30 * Math.sin(rt / 7) - rt * 0.1);
      if (this.rivalDone < 0 && this.rivalP.x >= Z.goal) this.rivalDone = rt;
    }
    // no stuck state: a run always ends if the craft stops getting anywhere (rule 8)
    if (p.x - this.lastX > 2) { this.lastX = p.x; this.stillT = 0; } else this.stillT += dt;
    if (p.t > 230 || this.stillT > 4) { this.pop('the wind gives out', '#8a7a9a'); this.phase = 'splash'; this.endT = 0; p.alive = false; }
    // trail and camera
    this.trail.push({ x: p.x, y: p.y }); if (this.trail.length > 40) this.trail.shift();
    // the camera (docs/research/launch-upgrade.md rule 7): zoom-to-fit with height and speed, projected focus ahead,
    // and a hard limit so the craft never leaves the middle 70% of the screen
    const wy = this.waterY(), lead = D.util.clamp(p.vx * 0.6, 0, 60);
    const wantPpm = D.util.clamp((V.h * 0.5) / (Math.max(p.y, 10) + 22 + lead * 0.3), 0.12, 7);
    this.ppm = D.util.damp(this.ppm, wantPpm, 2.2, dt);
    const maxPpm = (wy - V.h * 0.15) / Math.max(1, p.y); // the craft's height must fit below the top 15%
    if (this.ppm > maxPpm) this.ppm = Math.max(0.05, maxPpm);
    const fx = D.util.clamp(0.32 - (lead / 60) * 0.12, 0.18, 0.32); // faster → more room ahead
    this.camX = p.x - (V.w * fx) / this.ppm;
  }

  private envAt(h: number): FlightEnv {
    const p = this.p, env: FlightEnv = { windX: 0, lift: 0, heavy: 0 };
    for (const d of this.drafts) if (p.x > d.x && p.x < d.x + d.w && p.y < d.h) { env.lift += d.str * (1 - p.y / d.h * 0.6); if (this.ride <= 0) { this.style += 2; this.pop('updraft', '#ff8a5a'); this.ride = 1.5; } }
    for (const s of this.storms) if (p.x > s.x0 && p.x < s.x1) { env.windX += s.wind; env.heavy += s.heavy; }
    if (this.ride > 0) this.ride -= h;
    if (this.flockRide > 0) { this.flockRide -= h; env.windX += 13; env.lift += 5; }
    return env;
  }
  private flockRide = 0;

  private collide() {
    const p = this.p, D = this.D;
    for (const r of this.rings) {
      if (r.taken || Math.abs(r.x - p.x) > 7 || Math.abs(r.y - p.y) > 7) continue;
      r.taken = true;
      if (r.lure) { this.grab = 0.6; this.pop('the light lies!', '#8fb8ff', true); D.audio.SFX.hurt(); continue; }
      this.chain++; this.chainT = 1.6;
      const night = ZONES[this.zone].idea === 'night' ? 2 : 1;
      this.pearls += night * (1 + Math.floor(this.chain / 3)); this.style += 2 * this.chain;
      this.pop(this.chain > 1 ? `ring ×${this.chain}` : 'ring', '#c9a24a'); D.audio.SFX.pearl();
    }
    for (const s of this.scraps) if (!s.taken && Math.abs(s.x - p.x) < 6 && Math.abs(s.y - p.y) < 6) { s.taken = true; this.pickups += 3 + this.zone; this.pop('+paper', '#5a6a8a'); D.audio.SFX.gulp(); }
    for (const f of this.flocks) {
      const fx = f.x + f.vx * p.t, fy = f.y + Math.sin(p.t * 0.8 + f.ph) * 6;
      if (!f.used && Math.abs(fx - p.x) < 14 && Math.abs(fy - p.y) < 10) { f.used = true; this.flockRide = 3.2; this.style += 5; this.pop('riding the flock!', '#ff8a5a', true); D.audio.SFX.evolve?.(); }
    }
    for (const r of this.reaches) {
      r.cd = Math.max(0, r.cd - 1 / 120);
      const near = r.x - p.x;
      if (r.kind === 'arm') r.rise = near < 70 && near > -20 ? Math.min(1, r.rise + 1 / 60) : Math.max(0, r.rise - 1 / 120);
      const top = r.kind === 'kelp' ? r.h * (0.55 + 0.45 * Math.sin(p.t * 0.9 + r.ph)) : r.h * r.rise;
      if (r.cd <= 0 && Math.abs(near) < 4 && p.y < top) {
        r.cd = 3; this.grab = r.kind === 'arm' ? 0.9 : 0.35; p.vx *= 0.75;
        this.pop(r.kind === 'arm' ? 'something has you! BOOST!' : 'the kelp grabs you!', r.kind === 'arm' ? '#d8d0f0' : '#2f6e4a', true); D.audio.SFX.hurt();
      }
    }
  }
  private splashFx(k: number) { for (let i = 0; i < 26 * k; i++) this.drops.push({ x: this.p.x, y: 0, vx: (Math.random() - 0.3) * 18 * k, vy: 8 + Math.random() * 16 * k, t: 0 }); }

  finish(quit: boolean) {
    if (this.phase === 'done') return;
    this.phase = 'done';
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
  waterY() { return this.D.V.h - 96; }

  render() {
    const D = this.D, ctx = D.ctx, V = D.V, Z = ZONES[this.zone], p = this.p, t = this.t, ppm = this.ppm, wy = this.waterY();
    const night = Z.idea === 'night';
    // the 3D layer (overhaul §4): sky, sea, clouds, the cliff and ramp, the Lighthouse, buoys and the craft; the 2D layer
    // keeps the gameplay pieces, pops and the HUD, mapped onto the same plane (flight3d.ts)
    const gl = this.use3d;
    if (gl) {
      if (!this.s3) { this.s3 = new FlightScene3D(Z, this.st.rampH, [Z.goal, Z.goal * FAR_MULT]); this.s3.weather(this.storms, this.drafts, night); }
      const reachTop = (r: Reach) => (r.kind === 'kelp' ? r.h * (0.55 + 0.45 * Math.sin(p.t * 0.9 + r.ph)) : r.h * r.rise);
      this.s3.reach(this.reaches, this.reaches.map(reachTop));
      this.s3.pickups(this.rings, this.scraps, t, this.camX + V.w / 2 / ppm, V.h / ppm / 2 / Math.tan(0.3316)); // half the 38° view
      if (this.rivalP) this.s3.rival(this.rivalP.x, this.rivalP.y, 104 / ppm, t, 1 / 60);
      this.s3.render({ camX: this.camX, ppm, Vw: V.w, Vh: V.h, wy, x: p.x, y: p.y, pitch: p.pitch, t, tier: this.tier, morph: this.morph, burning: this.burning, warn: this.warn, flying: this.phase !== 'splash' && this.phase !== 'done', quality: this.s.settings.quality, craftPx: 108 });
      clear2D(ctx);
    }
    if (!gl) {
    // sky
    ctx.fillStyle = D.ui.grad(0, 0, 0, wy, [[0, Z.sky[0]], [0.7, Z.sky[1]], [1, Z.sky[2]]]); ctx.fillRect(0, 0, V.w, wy + 2);
    // the sun (or the moon)
    const sunX = V.w * 0.78, sunY = 110;
    D.ui.glow(sunX, sunY, 180, night ? '#c8d8ff' : '#fff3c0', night ? 0.25 : 0.7);
    ctx.fillStyle = night ? '#e8eeff' : '#fff6d0'; ctx.beginPath(); ctx.arc(sunX, sunY, night ? 26 : 46, 0, TAU); ctx.fill();
    if (night) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) { const x = (i * 137.5) % V.w, y = (i * 71.3) % (wy * 0.8); ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t + i)); ctx.fillRect(x, y, 1.6, 1.6); } ctx.globalAlpha = 1; }
    // grandeur, cheaply: god rays by day, a far range of cloud cliffs on the horizon (barely moving: they are huge and
    // far), and home on the horizon behind you, the Lighthouse and its beam, shrinking as you fly away
    if (!night) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * 0.6 + i * 0.34 + Math.sin(t * 0.05 + i) * 0.04, w = 0.025 + (i % 3) * 0.015, L = V.w * 0.8;
        ctx.fillStyle = D.ui.grad(sunX, sunY, sunX + Math.cos(a) * L, sunY + Math.sin(a) * L, [[0, `rgba(255,246,210,${0.08 + (i % 2) * 0.04})`], [1, 'rgba(255,246,210,0)']]);
        ctx.beginPath(); ctx.moveTo(sunX, sunY); ctx.lineTo(sunX + Math.cos(a - w) * L, sunY + Math.sin(a - w) * L); ctx.lineTo(sunX + Math.cos(a + w) * L, sunY + Math.sin(a + w) * L); ctx.fill();
      }
      ctx.restore();
    }
    for (let i = 0; i < 5; i++) {
      const span = V.w + 600, cx = (((i * 0.27 * V.w + 140) - this.camX * ppm * 0.03) % span + span) % span - 300, hgt = 90 + ((i * 41) % 80);
      for (let k = 0; k < 5; k++) cloud(ctx, cx + Math.sin(k * 1.9 + i) * 24, wy - (k / 4) * hgt, 46 - k * 5, night ? 'rgba(70,80,130,0.55)' : (k > 2 ? '#fffaf0' : '#f2eef8'), night ? 'rgba(20,24,60,0.35)' : 'rgba(170,160,210,0.32)');
    }
    ctx.fillStyle = D.ui.grad(0, wy - 40, 0, wy + 2, [[0, 'rgba(255,255,255,0)'], [1, night ? 'rgba(60,70,120,0.5)' : 'rgba(255,245,225,0.7)']]); ctx.fillRect(0, wy - 40, V.w, 42);
    {
      const lx = 70 - this.camX * ppm * 0.02, ly = wy - 1, k = Math.max(0.35, 1 - this.camX / 3000), lit = this.s.odyssey.lampsLit;
      if (lx > -60) {
        ctx.fillStyle = night ? 'rgba(30,34,60,0.9)' : 'rgba(70,74,110,0.7)';
        ctx.beginPath(); ctx.moveTo(lx - 6 * k, ly); ctx.lineTo(lx - 3 * k, ly - 36 * k); ctx.lineTo(lx + 3 * k, ly - 36 * k); ctx.lineTo(lx + 6 * k, ly); ctx.fill();
        const bc = Math.cos(t * 0.52), bl = (80 + lit * 16) * k;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = D.ui.grad(lx, ly - 40 * k, lx + bc * bl, ly - 40 * k, [[0, `rgba(255,241,200,${(night ? 0.6 : 0.3) + lit * 0.05})`], [1, 'rgba(255,241,200,0)']]);
        ctx.beginPath(); ctx.moveTo(lx, ly - 40 * k); ctx.lineTo(lx + bc * bl, ly - 40 * k - 8 * k); ctx.lineTo(lx + bc * bl, ly - 40 * k + 8 * k); ctx.fill(); ctx.restore();
        D.ui.glow(lx, ly - 40 * k, (14 + lit * 3) * k, '#fff1c8', night ? 0.85 : 0.55);
      }
    }
    if (Z.idea === 'rival') { ctx.fillStyle = 'rgba(255,200,150,0.25)'; for (let i = 0; i < 5; i++) ctx.fillRect(0, wy - 60 - i * 34, V.w, 6); }
    // parallax clouds
    for (const c of this.clouds) {
      const x = ((c.x - this.camX * c.k * ppm * 0.4) % (V.w + 400) + V.w + 400) % (V.w + 400) - 200;
      cloud(ctx, x, c.y * (wy / 600), c.r * (0.6 + c.k), night ? 'rgba(80,90,140,0.6)' : '#ffffff', night ? 'rgba(20,24,60,0.4)' : 'rgba(200,190,230,0.45)');
    }
    } // (end of the 2D-only background)
    // storm clouds
    for (const s of this.storms) {
      const x0 = this.sx(s.x0), x1 = this.sx(s.x1);
      if (x1 < -50 || x0 > V.w + 50) continue;
      ctx.fillStyle = D.ui.grad(x0, 0, x1, 0, [[0, 'rgba(70,70,110,0)'], [0.25, 'rgba(70,70,110,0.3)'], [0.75, 'rgba(70,70,110,0.3)'], [1, 'rgba(70,70,110,0)']]); ctx.fillRect(x0, 0, x1 - x0, wy);
      if (!gl) for (let x = x0; x < x1; x += 60) cloud(ctx, x + 20, 70 + Math.sin(x) * 14, 34, '#8a8ab0', 'rgba(40,40,80,0.4)');
      ctx.strokeStyle = 'rgba(200,210,255,0.5)'; ctx.lineWidth = 1.2;
      for (let i = 0; i < (x1 - x0) / 8; i++) { const rx = x0 + ((i * 53 + t * 300) % (x1 - x0)), ry = ((i * 97 + t * 520) % wy); ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - s.wind * 0.6, ry + 12); ctx.stroke(); }
      D.ui.txt(s.wind < 0 ? '← headwind' : 'tailwind →', (x0 + x1) / 2, 120, 15, '#ffffff', 'center', D.util.FONT_U, 700, 0.8);
    }
    // the sea, and what moves below it
    if (!gl) { ctx.fillStyle = D.ui.grad(0, wy, 0, V.h, [[0, Z.sea[0]], [1, Z.sea[1]]]); ctx.fillRect(0, wy, V.w, V.h - wy); }
    ctx.save(); ctx.beginPath(); ctx.rect(0, wy + 4, V.w, V.h); ctx.clip();
    const bx = ((600 - this.camX * 0.5 * ppm) % (V.w + 1200) + V.w + 1200) % (V.w + 1200) - 300;
    bossShadow(D, Z.boss, bx, wy + 70 + (gl ? 60 : 0), Z.boss === 'leviathan' ? 0.5 : 0.45, t, gl ? 0.18 : 0.55); // deeper and fainter under the 3D sea
    ctx.restore();
    if (!gl) { ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); }
    if (!gl) for (let x = 0; x <= V.w; x += 12) { const wx = x / ppm + this.camX; const yy = wy + Math.sin(wx * 0.35 + t * 2) * 1.6; if (x) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); } if (!gl) ctx.stroke();
    // the cliff and the ramp
    const cx = this.sx(0);
    if (!gl && cx > -400) {
      ctx.fillStyle = '#c8e8a0'; ctx.beginPath(); ctx.moveTo(cx - 6, this.sy(this.st.rampH - 3)); ctx.lineTo(cx - 900, this.sy(this.st.rampH - 3)); ctx.lineTo(cx - 900, wy + 4); ctx.lineTo(cx + 4, wy + 4); ctx.fill();
      ctx.fillStyle = '#e8c890'; ctx.fillRect(cx - 900, this.sy(this.st.rampH - 3), 900, 4);
      ctx.strokeStyle = '#a07a40'; ctx.lineWidth = Math.max(2, 0.8 * ppm); ctx.beginPath(); ctx.moveTo(this.sx(-26), this.sy(this.st.rampH + 7)); ctx.quadraticCurveTo(this.sx(-6), this.sy(this.st.rampH - 1), cx, this.sy(this.st.rampH)); ctx.stroke();
      ctx.fillStyle = '#ff8a5a'; ctx.beginPath(); ctx.moveTo(this.sx(-24), this.sy(this.st.rampH + 7)); ctx.lineTo(this.sx(-24), this.sy(this.st.rampH + 16)); ctx.lineTo(this.sx(-18), this.sy(this.st.rampH + 13)); ctx.fill();
    }
    // buoys
    for (const [m, col, label] of [[Z.goal, '#d8584a', `BUOY  ${Z.goal} m`], [Z.goal * FAR_MULT, '#c9a24a', `FAR MARK  ${Z.goal * FAR_MULT} m`]] as [number, string, string][]) {
      const x = this.sx(m);
      if (x < -60 || x > V.w + 60) continue;
      const by = wy + Math.sin(t * 2) * 2;
      if (gl) { D.ui.txt(label, x, by - 74 * Math.min(1, ppm / 3 + 0.4), 13, night ? '#ffffff' : '#3a2a4a', 'center', D.util.FONT_U, 700); continue; } // the buoy itself is 3D
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 10, by); ctx.lineTo(x + 10, by); ctx.lineTo(x + 5, by - 26); ctx.lineTo(x - 5, by - 26); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 7, by - 16, 14, 5);
      ctx.strokeStyle = '#3a2a4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, by - 26); ctx.lineTo(x, by - 60); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, by - 60); ctx.lineTo(x + 22 + Math.sin(t * 6) * 2, by - 53); ctx.lineTo(x, by - 46); ctx.fill();
      D.ui.txt(label, x, by - 74, 13, night ? '#ffffff' : '#3a2a4a', 'center', D.util.FONT_U, 700);
    }
    // best-distance marker
    const best = this.s.sky.best[this.zone];
    if (best > 0) { const x = this.sx(best); if (x > 0 && x < V.w) { ctx.strokeStyle = 'rgba(255,138,90,0.5)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, wy); ctx.lineTo(x, wy - 160); ctx.stroke(); ctx.setLineDash([]); D.ui.txt(`best ${Math.floor(best)} m`, x, wy - 170, 12, '#ff8a5a', 'center', D.util.FONT_U, 700); } }
    // updrafts
    for (const d of this.drafts) {
      const x = this.sx(d.x), w = d.w * ppm; if (gl || x + w < 0 || x > V.w) continue;
      const g = ctx.createLinearGradient(0, this.sy(d.h), 0, wy); g.addColorStop(0, 'rgba(255,200,150,0)'); g.addColorStop(1, 'rgba(255,190,150,0.16)');
      ctx.fillStyle = g; for (let k = 0; k < 4; k++) ctx.fillRect(x + w * 0.1 * k, this.sy(d.h), w * (1 - 0.2 * k), wy - this.sy(d.h)); // soft edges
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) { const yy = ((t * 70 + i * 37) % (wy - this.sy(d.h))); ctx.beginPath(); ctx.moveTo(x + w * (0.2 + i * 0.2), wy - yy); ctx.quadraticCurveTo(x + w * (0.3 + i * 0.2), wy - yy - 14, x + w * (0.2 + i * 0.2), wy - yy - 28); ctx.stroke(); }
    }
    // reaching things
    if (!gl) for (const r of this.reaches) {
      const x = this.sx(r.x); if (x < -40 || x > V.w + 40) continue;
      const top = r.kind === 'kelp' ? r.h * (0.55 + 0.45 * Math.sin(p.t * 0.9 + r.ph)) : r.h * r.rise;
      if (top <= 0.5) { if (r.kind === 'arm') { ctx.fillStyle = 'rgba(230,220,255,0.3)'; ctx.beginPath(); ctx.ellipse(x, wy + 8, 20, 5, 0, 0, TAU); ctx.fill(); } continue; }
      ctx.strokeStyle = r.kind === 'kelp' ? '#3f8a4a' : '#e8e0f4'; ctx.lineWidth = r.kind === 'kelp' ? Math.max(3, 1.4 * ppm) : Math.max(4, 2.2 * ppm); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, wy + 6);
      for (let k = 1; k <= 10; k++) { const yy = top * (k / 10); ctx.lineTo(x + Math.sin(t * 2 + k * 0.7 + r.ph) * (r.kind === 'kelp' ? 6 : 10) * (k / 10), this.sy(yy)); }
      ctx.stroke();
      if (r.kind === 'kelp') { ctx.fillStyle = '#6ab86a'; for (let k = 2; k < 10; k += 2) { ctx.beginPath(); ctx.ellipse(x + 6, this.sy(top * k / 10), 5, 2.5, 0.6, 0, TAU); ctx.fill(); } }
      else { ctx.fillStyle = '#c8b8e8'; for (let k = 1; k < 10; k++) { ctx.beginPath(); ctx.arc(x + 4 + Math.sin(t * 2 + k * 0.7 + r.ph) * 10 * (k / 10), this.sy(top * k / 10), 2, 0, TAU); ctx.fill(); } }
    }
    // rings and scraps (3D models when the 3D layer is on)
    for (const r of this.rings) {
      if (r.taken || (gl && !r.lure && !night)) continue;
      const x = this.sx(r.x), y = this.sy(r.y); if (x < -30 || x > V.w + 30) continue;
      const rr = 7 * ppm;
      if (r.lure) { D.ui.glow(x, y, rr * 1.6, '#8fb8ff', 0.6 + 0.3 * Math.sin(t * 5 + r.x)); ctx.strokeStyle = 'rgba(200,220,255,0.8)'; }
      else { if (night) D.ui.glow(x, y, rr * 1.4, '#ffe27a', 0.4); ctx.strokeStyle = '#ffcf4a'; }
      if (gl) continue;
      ctx.lineWidth = Math.max(2.5, ppm * 0.9); ctx.beginPath(); ctx.ellipse(x, y, rr * 0.45, rr, 0, 0, TAU); ctx.stroke();
      if (!r.lure) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x - 1, y, rr * 0.35, rr * 0.85, 0, -2, -0.6); ctx.stroke(); }
    }
    for (const s of this.scraps) {
      if (s.taken || gl) continue;
      const x = this.sx(s.x), y = this.sy(s.y + Math.sin(t * 2 + s.ph)); if (x < -20 || x > V.w + 20) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3 + s.ph) * 0.5); ctx.fillStyle = '#fffdf6'; ctx.fillRect(-6, -4, 12, 8); ctx.strokeStyle = 'rgba(60,70,110,0.4)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(4, -1); ctx.moveTo(-4, 2); ctx.lineTo(3, 2); ctx.stroke(); ctx.restore();
    }
    // flocks
    for (const f of this.flocks) {
      const fx = f.x + f.vx * p.t, fy = f.y + Math.sin(p.t * 0.8 + f.ph) * 6;
      const x = this.sx(fx), y = this.sy(fy); if (x < -80 || x > V.w + 80) continue;
      ctx.strokeStyle = f.used ? 'rgba(58,42,74,0.5)' : '#3a2a4a'; ctx.lineWidth = 2;
      for (let k = 0; k < 9; k++) { const bx2 = x + ((k * 23) % 60) - 30, by2 = y + ((k * 17) % 30) - 15, w = Math.sin(t * 9 + k) * 4; ctx.beginPath(); ctx.moveTo(bx2 - 6, by2 - w); ctx.quadraticCurveTo(bx2 - 2, by2 - 3, bx2, by2); ctx.quadraticCurveTo(bx2 + 2, by2 - 3, bx2 + 6, by2 - w); ctx.stroke(); }
    }
    // the rival
    if (this.rivalP) {
      const x = this.sx(this.rivalP.x), y = this.sy(this.rivalP.y);
      if (!gl) { ctx.save(); ctx.translate(x, y); ctx.rotate(-0.05); ctx.scale(0.9, 0.9); drawCraft(D, 2, t, { morph: 0, rival: true }); ctx.restore(); }
      D.ui.txt('Cass', x, y - (gl ? 74 : 34), 13, '#5a6a8a', 'center', D.util.FONT_U, 700);
    }
    // splash droplets
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const d of this.drops) { ctx.beginPath(); ctx.arc(this.sx(d.x), this.sy(d.y), 3, 0, TAU); ctx.fill(); }
    // trail and plane
    if (this.phase !== 'splash' && this.phase !== 'done') {
      ctx.strokeStyle = night ? 'rgba(255,230,160,0.4)' : 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath();
      this.trail.forEach((q, i) => { const x = this.sx(q.x) - 20, y = this.sy(q.y); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke();
      const x = this.sx(p.x), y = this.sy(p.y);
      // speed you can see: wind streaks thicken as you dive and thin as you climb (rule 6)
      const spd = Math.hypot(p.vx, p.vy), streaks = Math.floor(D.util.clamp((spd - 16) / 4, 0, 10));
      if (streaks) { ctx.strokeStyle = night ? 'rgba(255,240,210,0.35)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; const ang = Math.atan2(p.vy, p.vx);
        for (let i = 0; i < streaks; i++) { const ph = (t * (2 + spd / 20) + i * 0.37) % 1, off = ((i * 53) % 70) - 35, L = 20 + spd * 0.8; const bx = x - Math.cos(ang) * (40 + ph * 120) - Math.sin(ang) * off, by = y + Math.sin(ang) * (40 + ph * 120) - Math.cos(ang) * off; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - Math.cos(ang) * L, by + Math.sin(ang) * L); ctx.stroke(); }
        ctx.globalAlpha = 1; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(-p.pitch + Math.sin(t * 38) * 0.06 * this.warn); ctx.scale(1.15, 1.15);
      if (this.grab > 0) ctx.translate(Math.sin(t * 60) * 2, 0);
      if (!gl) drawCraft(D, this.tier, t, { morph: this.morph, burning: this.burning });
      ctx.restore();
      if (this.stalled && this.phase === 'fly') D.ui.txt('STALL', x, y - 40, 14, '#d8584a', 'center', D.util.FONT_U, 800, 0.6 + 0.4 * Math.sin(t * 20));
    }
    // night: darkness with the Lighthouse beam cut out of it
    if (night) this.nightOverlay();
    // pops
    for (const q of this.pops) D.ui.txt(q.text, this.sx(q.x), this.sy(q.y) - 30 - q.t * 50, q.big ? 22 : 15, q.col, 'center', D.util.FONT_U, 800, Math.min(1, (1.4 - q.t) * 2));
    // edges: something slightly off. A faint wrong grey creeps in from the corners.
    const vg = ctx.createRadialGradient(V.w / 2, V.h / 2, V.h * 0.55, V.w / 2, V.h / 2, V.w * 0.75);
    vg.addColorStop(0, 'rgba(128,128,136,0)'); vg.addColorStop(1, `rgba(128,128,136,${0.16 + 0.04 * Math.sin(t * 0.7)})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, V.w, V.h);
    this.hud();
    // the tutorial prompt, beside the craft
    const T = this.tut, st = T && T.steps[T.i];
    if (st && this.phase === 'fly' && p.t >= st.at) {
      const x = this.sx(p.x) + 70, y = this.sy(p.y) - 70, a = Math.min(1, T!.t * 4);
      ctx.font = `800 20px ${D.util.FONT_U}`; const w = ctx.measureText(st.text).width + 36;
      ctx.globalAlpha = a; feltPanel(D, x, y - 24, w, 48); ctx.globalAlpha = 1;
      D.ui.txt(st.text, x + w / 2, y, 20, '#3a2a4a', 'center', D.util.FONT_U, 800, a);
    }
  }

  private nightCv: HTMLCanvasElement | null = null;
  private nightOverlay() {
    const D = this.D, ctx = D.ctx, V = D.V, cv = (this.nightCv ??= document.createElement('canvas'));
    const W = Math.ceil(V.w / 2), H = Math.ceil(V.h / 2);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const n = cv.getContext('2d')!;
    n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, W, H);
    n.fillStyle = 'rgba(3,4,18,0.86)'; n.fillRect(0, 0, W, H);
    n.globalCompositeOperation = 'destination-out';
    // the beam, sweeping from the Lighthouse far behind you
    const a = 0.15 + 0.55 * (0.5 + 0.5 * Math.sin(this.t * 0.55)), ox = -40, oy = 30, L = W * 1.6;
    const g = n.createLinearGradient(ox, oy, ox + Math.cos(a) * L, oy + Math.sin(a) * L); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
    n.fillStyle = g; n.beginPath(); n.moveTo(ox, oy); n.lineTo(ox + Math.cos(a - 0.09) * L, oy + Math.sin(a - 0.09) * L); n.lineTo(ox + Math.cos(a + 0.09) * L, oy + Math.sin(a + 0.09) * L); n.fill();
    const px = this.sx(this.p.x) / 2, py = this.sy(this.p.y) / 2;
    const rg = n.createRadialGradient(px, py, 4, px, py, 70); rg.addColorStop(0, 'rgba(0,0,0,0.95)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    n.fillStyle = rg; n.beginPath(); n.arc(px, py, 70, 0, TAU); n.fill();
    for (const r of this.rings) if (!r.taken) { const x = this.sx(r.x) / 2, y = this.sy(r.y) / 2; if (x > -20 && x < W + 20) { const lg = n.createRadialGradient(x, y, 1, x, y, 14); lg.addColorStop(0, 'rgba(0,0,0,0.8)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = lg; n.beginPath(); n.arc(x, y, 14, 0, TAU); n.fill(); } }
    ctx.drawImage(cv, 0, 0, V.w, V.h);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff1c8';
    ctx.beginPath(); ctx.moveTo(ox * 2, oy * 2); ctx.lineTo(ox * 2 + Math.cos(a - 0.09) * L * 2, oy * 2 + Math.sin(a - 0.09) * L * 2); ctx.lineTo(ox * 2 + Math.cos(a + 0.09) * L * 2, oy * 2 + Math.sin(a + 0.09) * L * 2); ctx.fill();
    ctx.restore();
  }

  private hud() {
    const D = this.D, ctx = D.ctx, V = D.V, p = this.p, Z = ZONES[this.zone];
    const night = Z.idea === 'night', ink = night ? '#fff6e0' : '#3a2a4a';
    D.ui.txt(`${Math.max(0, Math.floor(p.x))} m`, 28, 40, 34, ink, 'left', D.util.FONT_U, 800);
    D.ui.txt(`altitude ${Math.max(0, Math.floor(p.y))} m   ·   speed ${Math.floor(Math.hypot(p.vx, p.vy))} m/s`, 30, 72, 14, ink, 'left', D.util.FONT_U, 600, 0.8);
    D.ui.txt(Z.name, V.w / 2, 30, 16, ink, 'center', D.util.FONT_U, 700, 0.8);
    // progress to the buoy
    const bw = Math.min(460, V.w * 0.4), bx = V.w / 2 - bw / 2, k = Math.min(1, Math.max(0, p.x) / (Z.goal * FAR_MULT));
    D.ui.rr(bx, 46, bw, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
    D.ui.rr(bx, 46, Math.max(10, bw * k), 10, 5); ctx.fillStyle = '#ff8a5a'; ctx.fill();
    ctx.fillStyle = '#d8584a'; ctx.fillRect(bx + bw / FAR_MULT - 2, 40, 4, 22);
    ctx.fillStyle = '#c9a24a'; ctx.fillRect(bx + bw - 2, 40, 4, 22);
    if (this.s.sky.best[this.zone] > 0) { ctx.fillStyle = '#3a2a4a'; ctx.fillRect(bx + bw * Math.min(1, this.s.sky.best[this.zone] / (Z.goal * FAR_MULT)) - 1, 42, 2, 18); }
    // rockets and boosters
    if (this.st.fuel > 0) {
      D.ui.txt('ROCKET', 30, V.h - 60, 12, '#ffffff', 'left', D.util.FONT_U, 800, 0.8);
      D.ui.rr(30, V.h - 48, 160, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
      D.ui.rr(30, V.h - 48, 160 * (p.fuel / this.st.fuel), 12, 6); ctx.fillStyle = '#ff6a4a'; ctx.fill();
      D.ui.txt('hold Space / press and hold', 30, V.h - 22, 11, '#ffffff', 'left', D.util.FONT_U, 500, 0.6);
    }
    if (this.st.boosts > 0 && this.phase === 'fly') {
      const x = V.w - 180, y = V.h - 88, hov = D.hover(x, y, 160, 64);
      D.ui.rr(x, y, 160, 64, 32); ctx.fillStyle = p.boosts > 0 ? (hov ? '#ff9aa8' : '#ff8a9a') : 'rgba(200,190,200,0.6)'; ctx.fill();
      D.ui.txt(`BOOST ×${p.boosts}`, x + 80, y + 26, 18, '#3a2a4a', 'center', D.util.FONT_U, 800);
      D.ui.txt('B or tap', x + 80, y + 46, 11, '#3a2a4a', 'center', D.util.FONT_U, 600, 0.7);
    }
    if (this.style > 0) D.ui.txt(`style ${Math.floor(this.style)}`, V.w - 28, 40, 18, ink, 'right', D.util.FONT_U, 800);
    if (this.pearls > 0) { D.ui.drawPearl(V.w - 34, 68, 8, false); D.ui.txt(`${this.pearls}`, V.w - 50, 68, 18, ink, 'right', D.util.FONT_U, 800); }
    if (this.phase === 'ready') {
      feltPanel(D, V.w / 2 - 280, V.h * 0.3, 560, 170);
      D.ui.txt(Z.name, V.w / 2, V.h * 0.3 + 40, 24, '#3a2a4a', 'center', D.util.FONT_U, 800);
      D.ui.wrap(Z.ideaText, V.w / 2, V.h * 0.3 + 74, 500, 15, '#5a4a6a', 1.4, 'center');
      D.ui.txt('click, tap or press Space to launch', V.w / 2, V.h * 0.3 + 146, 15, '#ff8a5a', 'center', D.util.FONT_U, 800, 0.7 + 0.3 * Math.sin(this.t * 4));
    }
    if (this.phase === 'fly' && this.t < 7) D.ui.txt('point above or below the plane to steer  ·  circle around it to loop  ·  Esc to bail out', V.w / 2, V.h - 24, 13, '#ffffff', 'center', D.util.FONT_U, 600, Math.min(1, 7 - this.t) * 0.75);
  }
}

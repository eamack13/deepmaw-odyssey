// Skyward tower defense: the glue. Owns a DefenseSim and a DefenseRenderer, draws the HUD and menus,
// and handles input immediate-mode (left-click/tap + keyboard only: no right-click, wheel or drag).
import type { DeepAPI } from '../../deep/types';
import { drawPilot } from '../flyer';
import { ANNOUNCER, ENEMIES, MAPS, MODES, TOWERS, type Mode, type TowerId } from './data';
import { DefenseSim, HERO } from './sim';
import { BUTTER, CREAM, DefenseRenderer, HUD_H, MAP_H, MAP_W, computeView, type View } from './render';

export interface DefenseResult { mapId: string; mode: 'normal' | 'heroic' | 'iron'; won: boolean; stars: number; livesLeft: number; wavesCleared: number }

export function mapList(): { id: string; name: string; desc: string }[] { return MAPS.map((m) => ({ id: m.id, name: m.name, desc: m.desc })); }

const TAU = Math.PI * 2;
const PANEL = 'rgba(44,62,82,0.93)', PANEL_EDGE = 'rgba(255,246,228,0.55)', INK = '#fff6e4', DIM = 'rgba(255,246,228,0.65)';
const TAGLINES = ['Everyone is having a wonderful time.', 'The eggs are listening.', 'Nobody has left. Nobody wants to.', 'Smile! It helps.'];

export class DefenseGame {
  private sim: DefenseSim;
  private R: DefenseRenderer;
  private t = 0;
  private paused = false;
  private speed: 1 | 2 = 1;
  private sel = -1;
  private preview: TowerId | null = null;
  private aiming = false;
  private line = { s: '', t: 0, dur: 0 };
  private endT = -1;
  private exited = false;
  private restarts = 0;
  private leaks = 0;
  private sfxAt: Record<string, number> = {};
  private view: View = { ox: 0, oy: 0, sc: 1 };

  constructor(private D: DeepAPI, private mapId: string, private mode: Mode, private unlocked: string[], private heroStage: number, private seed: number, private onExit: (r: DefenseResult) => void) {
    this.R = new DefenseRenderer(D);
    this.sim = this.fresh();
  }

  private fresh(): DefenseSim {
    const s = new DefenseSim(this.mapId, this.mode, this.unlocked, (this.seed + this.restarts * 7919) >>> 0, this.heroStage);
    this.sel = -1; this.preview = null; this.aiming = false; this.paused = false; this.endT = -1; this.leaks = 0;
    this.R.floaters = [];
    this.say(s.map.intro, 999);
    return s;
  }
  private say(s: string, dur = 5): void { this.line = { s, t: 0, dur }; }
  private result(): DefenseResult {
    const s = this.sim;
    return { mapId: s.map.id, mode: this.mode, won: s.state === 'won', stars: s.stars, livesLeft: s.lives, wavesCleared: s.wavesCleared };
  }
  private exit(): void { if (this.exited) return; this.exited = true; this.onExit(this.result()); }
  private sfx(key: string, gap: number, fn: () => void): void {
    if ((this.sfxAt[key] ?? -1) > this.t - gap) return;
    this.sfxAt[key] = this.t; fn();
  }

  // ------------------------------------------------------------ update
  update(dt: number): void {
    dt = Math.min(dt, 0.1);
    this.t += dt; this.line.t += dt;
    this.R.update(dt);
    const s = this.sim;
    if (!this.paused && (s.state === 'ready' || s.state === 'running')) for (let i = 0; i < this.speed; i++) s.step(dt);
    if (this.endT >= 0) this.endT += dt;
    this.drain();
  }

  private drain(): void {
    const D = this.D, A = D.audio, s = this.sim;
    for (const e of s.events) {
      switch (e.kind) {
        case 'hit':
          if (e.immune) { this.sfx('imm', 0.3, () => A.tone(1400, 0.05, 'square', 0.02)); this.R.float(e.x, e.y, 'puffed', '#dfe8ee', 10, 0.5); }
          else if (e.dmg >= 6) this.R.float(e.x + ((e.dmg * 7) % 10) - 5, e.y, Math.round(e.dmg) + '', e.dmg >= 100 ? BUTTER : '#ffffff', e.dmg >= 100 ? 16 : 11, 0.6);
          break;
        case 'kill':
          this.R.float(e.x, e.y - 10, '+' + e.bounty, BUTTER, 13, 0.9);
          if (ENEMIES[e.id].boss) A.SFX.bossHit(); else this.sfx('kill', 0.07, () => A.SFX.kill());
          break;
        case 'leak':
          this.R.wobble = 1.2; this.leaks++;
          this.sfx('leak', 0.2, () => A.SFX.hurt());
          if (this.leaks % 3 === 1) this.say(ANNOUNCER.leak[Math.floor(this.leaks / 3) % ANNOUNCER.leak.length], 3.5);
          break;
        case 'fire':
          if (e.tower === 'coral') this.sfx('coral', 0.06, () => A.tone(1300, 0.04, 'triangle', 0.025, 0.6));
          else if (e.tower === 'pearl') this.sfx('pearl', 0.1, () => A.tone(240, 0.12, 'sine', 0.08, 0.6));
          else if (e.tower === 'jelly') this.sfx('jelly', 0.15, () => A.SFX.zap());
          else if (e.tower === 'kelp') this.sfx('kelp', 0.2, () => A.noise(0.25, 0.08, 900, 2, 'bandpass', 0, 0.4));
          else this.sfx('beam', 0.15, () => { A.tone(660, 0.35, 'sine', 0.07, 1.6); A.tone(990, 0.25, 'triangle', 0.03, 1.3); });
          break;
        case 'boom': this.sfx('boom', 0.08, () => A.noise(0.18, 0.14, 420, 0.8, 'lowpass')); break;
        case 'wave': {
          const boss = s.waveGroups(e.n - 1).some(([id]) => ENEMIES[id].boss);
          if (boss) { this.say(ANNOUNCER.boss, 6); A.SFX.roar(); }
          else if (e.n === s.totalWaves) { this.say(ANNOUNCER.last, 5); A.SFX.warn(); }
          else { this.say(ANNOUNCER.wave[(e.n - 1) % ANNOUNCER.wave.length].replace('{n}', String(e.n)), 4.5); A.SFX.telegraph(); }
          break;
        }
        case 'bonus': A.SFX.bigpearl(); this.R.float(MAP_W - 160, 30, `+${e.shells} early!`, BUTTER, 16, 1.4); break;
        case 'blind': this.sfx('blind', 0.3, () => (e.lamp ? A.SFX.sonar() : A.SFX.splash())); break;
        case 'heroDown': A.SFX.hurt(); this.say('Oh! Our penguin is having a little lie-down. Back in a moment!', 3.5); break;
        case 'heroUp': A.SFX.pearl(4); break;
        case 'peck': this.sfx('peck', 0.1, () => A.SFX.bite()); break;
        case 'slide': A.SFX.dash(); break;
        case 'won': this.endT = 0; A.SFX.victory(); this.say(ANNOUNCER.win, 999); break;
        case 'lost': this.endT = 0; A.SFX.death(); this.say(ANNOUNCER.lose, 999); break;
      }
    }
    s.events.length = 0;
  }

  // ------------------------------------------------------------ render + input
  render(): void {
    const D = this.D, V = D.V, s = this.sim, I = D.Input;
    const view = (this.view = computeView(V));
    const mx = (I.mx - view.ox) / view.sc, my = (I.my - view.oy) / view.sc;
    const hoverSpot = I.touch ? -1 : this.spotAt(mx, my);
    this.R.drawSky(this.t);
    this.R.drawWorld(s, view, this.t, { spot: this.sel, preview: this.preview, hoverSpot, aiming: this.aiming, mx, my });
    this.R.drawBossBar(s, view);
    this.drawLine();
    this.preview = null;
    const ended = s.state === 'won' || s.state === 'lost';
    this.hud(ended);
    if (this.paused) { this.pauseMenu(); I.clicks.length = 0; return; }
    if (ended) { if (this.endT > 1.1) this.results(); I.clicks.length = 0; return; }
    if (s.state === 'ready') this.readyPanel();
    if (this.sel >= 0) this.towerMenu();
    this.keys();
    // world clicks
    for (const c of I.clicks.splice(0)) {
      const lx = (c.x - view.ox) / view.sc, ly = (c.y - view.oy) / view.sc;
      if (lx < 0 || ly < 0 || lx > MAP_W || ly > MAP_H) { this.sel = -1; this.aiming = false; continue; }
      if (this.aiming) { this.aiming = false; if (!s.heroAbility(lx, ly)) D.audio.SFX.nope(); continue; }
      const sp = this.spotAt(lx, ly);
      if (sp >= 0) { this.sel = this.sel === sp ? -1 : sp; D.audio.SFX.click(); continue; }
      if (this.sel >= 0) { this.sel = -1; continue; }
      if (s.hero.alive) { s.moveHero(lx, ly); D.audio.tone(700, 0.05, 'sine', 0.04, 1.3); }
    }
  }

  private spotAt(x: number, y: number): number {
    let best = -1, bd = Infinity;
    this.sim.map.spots.forEach((p, i) => {
      const dx = x - p.x, dy = y - p.y;
      if (Math.abs(dx) < 30 && dy > -52 && dy < 18) { const d = Math.hypot(dx, dy + 14); if (d < bd) { bd = d; best = i; } }
    });
    return best;
  }
  private toScreen(x: number, y: number): [number, number] { return [this.view.ox + x * this.view.sc, this.view.oy + y * this.view.sc]; }

  private keys(): void {
    const P = this.D.Input.pressed, s = this.sim;
    if (P['Escape'] || P['KeyP']) {
      if (this.aiming) this.aiming = false; else if (this.sel >= 0 && P['Escape']) this.sel = -1; else this.paused = true;
    }
    if (P['KeyQ']) this.toggleAim();
    if (P['Space'] || P['KeyN']) this.callWave();
    if (P['KeyF']) this.speed = this.speed === 1 ? 2 : 1;
  }
  private toggleAim(): void {
    const h = this.sim.hero;
    if (!h.alive || h.abilityCd > 0) { this.D.audio.SFX.nope(); return; }
    this.aiming = !this.aiming; this.sel = -1; this.D.audio.SFX.click();
  }
  private callWave(): void { if (this.sim.canCallWave()) { this.sim.callNextWave(); this.sel = -1; } }

  // ------------------------------------------------------------ HUD
  private icon(kind: 'egg' | 'shell', x: number, y: number, r: number): void {
    const ctx = this.D.ctx;
    if (kind === 'egg') {
      ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(x, y, r * 0.75, r, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(120,170,200,0.5)'; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.3, r * 0.16, 0, TAU); ctx.arc(x + r * 0.25, y + r * 0.1, r * 0.12, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#ffc8a8'; ctx.beginPath(); ctx.moveTo(x, y + r * 0.8);
      for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.quadraticCurveTo(x + Math.cos(a - 0.26) * r * 1.15, y + Math.sin(a - 0.26) * r * 1.15, x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e39a78'; ctx.lineWidth = 1.2; for (let i = 1; i < 6; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.beginPath(); ctx.moveTo(x, y + r * 0.7); ctx.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85); ctx.stroke(); }
    }
  }

  private hud(ended: boolean): void {
    const D = this.D, V = D.V, ctx = D.ctx, s = this.sim, txt = D.ui.txt, F = D.util.FONT_U;
    D.ui.panel(10, 8, V.w - 20, HUD_H - 16, PANEL, PANEL_EDGE, 16);
    const cy = 8 + (HUD_H - 16) / 2;
    // lives, shells, wave
    const wob = this.R.wobble > 0 ? Math.sin(this.t * 40) * 3 * this.R.wobble : 0;
    this.icon('egg', 36 + wob, cy, 13); txt(String(s.lives), 56, cy + 1, 22, s.lives <= 5 ? '#ff9a8a' : INK, 'left', F, 800);
    this.icon('shell', 120, cy, 13); txt(String(s.shells), 140, cy + 1, 22, BUTTER, 'left', F, 800);
    txt(`Wave ${Math.max(1, s.wave)}/${s.totalWaves}`, 215, cy - 9, 18, INK, 'left', F, 800);
    txt(`${s.map.name}${this.mode !== 'normal' ? ' · ' + MODES[this.mode].name : ''}`, 215, cy + 13, 12, DIM, 'left', F, 600);
    if (ended) return;
    // right side buttons
    let x = V.w - 20;
    x -= 46; if (D.ui.button(x, cy - 20, 40, 40, 'II', { size: 15 })) this.paused = true;
    x -= 58; if (D.ui.button(x, cy - 20, 52, 40, this.speed + 'x', { size: 15, primary: this.speed === 2 })) this.speed = this.speed === 1 ? 2 : 1;
    // call next wave, with the incoming creatures shown on it
    const groups = s.nextWaveGroups(), can = s.canCallWave() && groups.length > 0, bw = 214;
    x -= bw + 6;
    if (D.ui.button(x, cy - 26, bw, 52, '', { primary: s.state === 'ready', disabled: !can })) this.callWave();
    const tc = s.state === 'ready' ? '#1a1206' : can ? INK : DIM;
    if (s.state === 'ready') txt('Start!  (Space)', x + 12, cy - 11, 15, tc, 'left', F, 800);
    else if (!groups.length) txt('Last wave!', x + 12, cy - 11, 14, tc, 'left', F, 800);
    else if (s.nextIn !== null) txt(`Next wave ${Math.ceil(s.nextIn)}s  +${s.earlyBonus()}`, x + 12, cy - 11, 14, tc, 'left', F, 800);
    else txt('Wave incoming...', x + 12, cy - 11, 14, tc, 'left', F, 800);
    let ix = x + 18;
    for (const [id, n] of groups.slice(0, 5)) {
      const def = ENEMIES[id];
      ctx.save(); ctx.beginPath(); ctx.rect(ix - 13, cy + 2, 26, 22); ctx.clip();
      this.R.drawEnemyArt(id, ix - (id === 'eel' || id === 'squid' ? 6 : 0), cy + 14, def.boss ? 9 : Math.min(8, def.r * 0.7), this.t, 0);
      ctx.restore();
      txt('×' + n, ix + 12, cy + 15, 11, tc, 'left', F, 700);
      ix += 40;
    }
    // belly slide
    const h = s.hero, sw = 118;
    x -= sw + 6;
    const ready = h.alive && h.abilityCd <= 0;
    if (D.ui.button(x, cy - 20, sw, 40, this.aiming ? 'Aim... (Q)' : ready ? 'Belly Slide (Q)' : '', { size: 12, disabled: !ready && !this.aiming, primary: this.aiming })) this.toggleAim();
    if (!ready && !this.aiming) {
      const k = h.alive ? 1 - h.abilityCd / HERO.slideCd : 0;
      ctx.fillStyle = 'rgba(255,226,122,0.25)'; D.ui.rr(x, cy - 20, sw * k, 40, 12); ctx.fill();
      txt(h.alive ? `Slide ${Math.ceil(h.abilityCd)}s` : `Penguin ${Math.ceil(h.respawnT)}s`, x + sw / 2, cy + 1, 12, DIM, 'center', F, 700);
    }
    D.clickIn(10, 8, V.w - 20, HUD_H - 16); // the bar itself swallows stray clicks
  }

  /** The penguin announcer's bubble, top-left of the map. */
  private drawLine(): void {
    const D = this.D, ctx = D.ctx, L = this.line;
    if (!L.s || L.t > L.dur || this.sel >= 0) return;
    const a = Math.min(1, L.t * 5, (L.dur - L.t) * 2);
    const [x, y] = this.toScreen(16, 14), w = Math.min(460, MAP_W * this.view.sc - 40);
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = `600 14px ${D.util.FONT_U}`;
    const lines = wrap(ctx, L.s, w - 80);
    const h = 26 + lines.length * 19;
    D.ui.panel(x, y, w, h, 'rgba(255,250,238,0.95)', 'rgba(52,71,92,0.4)', 16);
    // tiny announcer, smiling a little too wide
    ctx.save(); ctx.translate(x + 34, y + h / 2 + 4); ctx.rotate(-0.4); drawPilot(D, 0, 0, { stage: 5, s: 30, t: this.t, flap: Math.sin(this.t * 8) * 0.6 }); ctx.restore();
    ctx.strokeStyle = '#34475c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + 44, y + h / 2 - 6, 5, 0.25, Math.PI - 0.25); ctx.stroke();
    lines.forEach((ln, i) => D.ui.txt(ln, x + 66, y + 22 + i * 19, 14, '#34475c', 'left', D.util.FONT_U, 600, a));
    ctx.restore();
  }

  private readyPanel(): void {
    const D = this.D, [x, y] = this.toScreen(MAP_W / 2, MAP_H - 40);
    D.ui.panel(x - 190, y - 34, 380, 68, PANEL, PANEL_EDGE, 16);
    D.ui.txt('Build on the flags, click the ground to move your penguin.', x, y - 18, 12, DIM, 'center', D.util.FONT_U, 600);
    if (D.ui.button(x - 80, y - 6, 160, 34, 'Start the day!', { primary: true, size: 15 })) this.callWave();
    D.clickIn(x - 190, y - 34, 380, 68);
  }

  // ------------------------------------------------------------ tower menu
  private towerMenu(): void {
    const D = this.D, V = D.V, s = this.sim, ctx = D.ctx, F = D.util.FONT_U, txt = D.ui.txt;
    const spot = s.map.spots[this.sel], tw = s.towers[this.sel], P = D.Input.pressed;
    const [sx, sy] = this.toScreen(spot.x, spot.y);
    const place = (w: number, h: number): [number, number] => {
      const x = Math.max(14, Math.min(V.w - w - 14, sx - w / 2));
      const y = sy - 60 - h > HUD_H ? sy - 60 - h : Math.min(V.h - h - 10, sy + 34);
      return [x, y];
    };
    if (!tw) {
      const ids = s.allowed, cw = 100, w = ids.length * (cw + 6) + 14, h = 132;
      const [x, y] = place(w, h);
      D.ui.panel(x, y, w, h, PANEL, PANEL_EDGE, 14);
      let desc = 'Pick something to build. Everyone will love it.';
      ids.forEach((id, i) => {
        const def = TOWERS[id], cx = x + 10 + i * (cw + 6), afford = s.shells >= def.cost;
        const hov = D.hover(cx, y + 10, cw, 92);
        if (hov) { this.preview = id; desc = def.desc; }
        if (D.ui.button(cx, y + 10, cw, 92, '', { disabled: !afford }) || (P['Digit' + (i + 1)] && afford)) {
          if (s.build(this.sel, id)) { D.audio.SFX.buy(); this.sel = -1; }
        }
        ctx.save(); ctx.globalAlpha = afford ? 1 : 0.45;
        this.R.drawTowerIcon(id, cx + cw / 2, y + 56, 0.85, this.t);
        txt(def.name, cx + cw / 2, y + 74, 11, INK, 'center', F, 700);
        this.icon('shell', cx + cw / 2 - 16, y + 90, 6); txt(String(def.cost), cx + cw / 2 - 7, y + 91, 13, afford ? BUTTER : '#ff9a8a', 'left', F, 800);
        txt(String(i + 1), cx + 10, y + 20, 10, DIM, 'center', F, 700);
        ctx.restore();
      });
      ctx.font = `500 11px ${F}`;
      wrap(ctx, desc, w - 20).slice(0, 2).forEach((ln, i) => txt(ln, x + 10, y + 112 + i * 13, 11, DIM, 'left', F, 500));
      D.clickIn(x, y, w, h);
      return;
    }
    // built tower: upgrades, targeting, sell
    const def = tw.def, w = 340, h = tw.tier === 2 ? 230 : 184;
    const [x, y] = place(w, h);
    D.ui.panel(x, y, w, h, PANEL, PANEL_EDGE, 14);
    const tname = tw.tier === 3 ? def.branches[tw.branch === 'b' ? 1 : 0].name : tw.tier > 0 ? def.ups[tw.tier - 1].name : def.name;
    txt(tname, x + 14, y + 18, 16, INK, 'left', F, 800);
    txt(`${def.name} · tier ${tw.tier + 1}/4${tw.blindT > 0 ? ' · blinded!' : ''}`, x + 14, y + 38, 11, BUTTER, 'left', F, 700);
    const st = tw.st, extra = st.splash ? ` · splash ${st.splash}` : st.chains ? ` · ${st.chains} jumps` : st.targets ? ` · roots ${st.targets}` : st.pierce && st.pierce > 1 ? ` · pierce ${st.pierce}` : '';
    txt(`dmg ${st.dmg} · every ${st.rate}s · range ${st.range}${extra}`, x + 14, y + 55, 11, DIM, 'left', F, 600);
    let yy = y + 70;
    if (tw.tier < 2) {
      const up = def.ups[tw.tier], afford = s.shells >= up.cost;
      if (D.ui.button(x + 12, yy, w - 24, 40, `${up.name}  —  ${up.cost}`, { primary: afford, disabled: !afford, size: 14 }) || (P['Digit1'] && afford)) { if (s.upgrade(this.sel)) D.audio.SFX.buy(); }
      ctx.font = `500 11px ${F}`; wrap(ctx, up.desc, w - 28).slice(0, 2).forEach((ln, i) => txt(ln, x + 14, yy + 52 + i * 13, 11, DIM, 'left', F, 500));
      yy += 78;
    } else if (tw.tier === 2) {
      const bw = (w - 32) / 2;
      def.branches.forEach((b, i) => {
        const bx = x + 12 + i * (bw + 8), afford = s.shells >= b.cost, key: 'a' | 'b' = i === 0 ? 'a' : 'b';
        if (D.ui.button(bx, yy, bw, 40, `${b.name}`, { primary: afford, disabled: !afford, size: b.name.length > 16 ? 11 : 13 }) || (P['Digit' + (i + 1)] && afford)) { if (s.upgrade(this.sel, key)) D.audio.SFX.bigpearl(); }
        this.icon('shell', bx + 10, yy + 54, 6); txt(String(b.cost), bx + 19, yy + 55, 12, afford ? BUTTER : '#ff9a8a', 'left', F, 800);
        ctx.font = `500 10px ${F}`; wrap(ctx, b.desc, bw - 4).slice(0, 5).forEach((ln, j) => txt(ln, bx + 2, yy + 72 + j * 12, 10, DIM, 'left', F, 500));
      });
      yy += 126;
    } else {
      ctx.font = `500 11px ${F}`;
      wrap(ctx, def.branches[tw.branch === 'b' ? 1 : 0].desc, w - 28).slice(0, 2).forEach((ln, i) => txt(ln, x + 14, yy + 12 + i * 13, 11, DIM, 'left', F, 500));
      txt('Fully grown. It is so proud.', x + 14, yy + 46, 11, BUTTER, 'left', F, 700);
      yy += 78;
    }
    const tg = tw.targeting;
    if (D.ui.button(x + 12, yy, 150, 32, `Target: ${tg === 'first' ? 'First' : 'Strongest'}`, { size: 12 }) || P['KeyT']) s.setTargeting(this.sel, tg === 'first' ? 'strong' : 'first');
    if (D.ui.button(x + w - 162, yy, 150, 32, `Sell  +${s.sellValue(this.sel)}`, { size: 12 }) || P['Backspace'] || P['Delete']) { s.sell(this.sel); D.audio.SFX.pearl(2); this.sel = -1; }
    D.clickIn(x, y, w, h);
  }

  // ------------------------------------------------------------ overlays
  private dim(): void { const { ctx, V } = this.D; ctx.fillStyle = 'rgba(40,60,90,0.45)'; ctx.fillRect(0, 0, V.w, V.h); }

  private pauseMenu(): void {
    const D = this.D, V = D.V, F = D.util.FONT_U;
    this.dim();
    const w = 340, h = 270, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
    D.ui.panel(x, y, w, h, PANEL, PANEL_EDGE, 18);
    D.ui.txt('Paused', V.w / 2, y + 36, 28, INK, 'center', D.util.FONT_T, 800);
    D.ui.txt(TAGLINES[Math.floor(this.t / 6) % TAGLINES.length], V.w / 2, y + 66, 13, DIM, 'center', F, 600);
    if (D.ui.button(x + 40, y + 92, w - 80, 42, 'Resume', { primary: true }) || D.Input.pressed['Escape'] || D.Input.pressed['KeyP']) this.paused = false;
    else if (D.ui.button(x + 40, y + 144, w - 80, 42, 'Restart')) { this.restarts++; this.sim = this.fresh(); }
    else if (D.ui.button(x + 40, y + 196, w - 80, 42, 'Leave')) this.exit();
  }

  private star(x: number, y: number, r: number, on: boolean): void {
    const ctx = this.D.ctx;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = on ? BUTTER : 'rgba(255,255,255,0.12)'; ctx.fill();
    ctx.strokeStyle = on ? '#d9a93a' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  }

  private results(): void {
    const D = this.D, V = D.V, s = this.sim, F = D.util.FONT_U, won = s.state === 'won', k = this.endT - 1.1;
    this.dim();
    const w = 420, h = 300, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
    D.ui.panel(x, y, w, h, PANEL, PANEL_EDGE, 20);
    D.ui.txt(won ? 'The nests are safe!' : 'The nests are... resting', V.w / 2, y + 40, 26, INK, 'center', D.util.FONT_T, 800);
    if (won) {
      for (let i = 0; i < 3; i++) {
        const p = Math.max(0, Math.min(1, (k - i * 0.25) * 4)), sc = p < 1 ? p * 1.25 : 1;
        if (p > 0 && p < 0.3 && i < s.stars) this.sfx('star' + i, 5, () => D.audio.SFX.pearl(i * 2));
        this.star(V.w / 2 - 70 + i * 70, y + 104, 26 * Math.max(0.01, sc), i < s.stars);
      }
      if (this.mode !== 'normal') {
        const badge = this.mode === 'heroic' ? 'HEROIC' : 'IRON', col = this.mode === 'heroic' ? '#ff9ec7' : '#c9d3de';
        D.ui.panel(V.w / 2 - 60, y + 140, 120, 26, col, 'rgba(255,255,255,0.7)', 13);
        D.ui.txt(badge + ' badge', V.w / 2, y + 154, 13, '#2c3e52', 'center', F, 800);
      }
      D.ui.txt(`${s.lives} of ${s.maxLives} lives left · ${s.totalWaves} waves`, V.w / 2, y + 186, 13, DIM, 'center', F, 600);
      D.ui.txt('Everyone is still smiling. Everyone.', V.w / 2, y + 206, 12, DIM, 'center', F, 500);
      if (D.ui.button(x + 110, y + 230, w - 220, 44, 'Continue', { primary: true }) || D.Input.pressed['Enter']) this.exit();
    } else {
      D.ui.txt(`You held ${s.wavesCleared} of ${s.totalWaves} waves.`, V.w / 2, y + 96, 15, INK, 'center', F, 700);
      D.ui.txt('That is fine! We will try again. We always try again.', V.w / 2, y + 124, 13, DIM, 'center', F, 500);
      if (D.ui.button(x + 50, y + 170, w - 100, 44, 'Try again', { primary: true }) || D.Input.pressed['Enter']) { this.restarts++; this.sim = this.fresh(); }
      else if (D.ui.button(x + 50, y + 226, w - 100, 44, 'Leave')) this.exit();
    }
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line);
  return out;
}

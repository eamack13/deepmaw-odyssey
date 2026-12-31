// The shell: owns the loop, the GameState, the realms, saving and the Seams between realms.
import { common } from './pace';
import { loosePage } from '../systems/pages';
import { perk } from '../systems/account';
import { createDeepLegacy } from '../realms/deep/legacy';
import type { DeepAPI } from '../realms/deep/types';
import type { Realm, RealmId } from './realm';
import type { CharId, GameState, WorldId } from '../state/gamestate';
import { loadState, storeState, exportCode, importCode } from '../state/save';
import { freshState } from '../state/gamestate';
import { giftFor, tideAt } from '../refraction/rules';
import { Seam, type SeamStyle } from './seam';
import { applyVolumes, flashOf, openSettings, shakeOf } from './settings';

export type RealmFactory = (game: Game) => Realm;

export class Game {
  readonly canvas: HTMLCanvasElement;
  readonly deep: DeepAPI;
  state: GameState;
  loadSource: string;
  realms = new Map<RealmId, Realm>();
  current: Realm | null = null;
  seam: Seam | null = null;
  t = 0;
  private last = 0;
  private saveT = 0;
  private dirty = false;
  private listeners: { [k: string]: ((d?: unknown) => void)[] } = {};
  /** set by tests to read errors */
  errors: string[] = [];
  /** tests switch this off and drive frame() themselves */
  autoLoop = true;
  /** tests only: draw one frame in N (3D in a software-rendered test browser is slow). Input is consumed only on drawn frames. */
  renderEvery = 1;
  private fc = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const loaded = loadState(localStorage);
    this.state = loaded.state;
    this.loadSource = loaded.source;
    if (loaded.source === 'fresh' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) this.state.settings.reducedMotion = true;
    const game = this;
    this.deep = createDeepLegacy({
      canvas,
      loadSave: () => game.state.deep,
      persist: (save) => { game.state.deep = save; game.save(); },
      hooks: {
        revealed: () => game.state.odyssey.revealed,
        onReveal: () => game.emit('reveal'),
        onNewGame: () => game.newGame(),
        onToNexus: () => game.emit('toNexus'),
        onStageClear: (si, first) => game.emit('stageClear', { si, first }),
        onEvent: (kind, data) => game.emit('deep:' + kind, data),
        openSaveCodes: () => game.openSaveCodes(),
        sessionNumber: () => game.state.odyssey.session,
        feel: () => game.feel(),
        kept: (k: string) => !!game.state.odyssey.flags[k],
        rules: () => game.state.refraction.plan?.muts ?? [], verb: () => game.state.refraction.plan?.verb ?? '', tideAt, giftFor, odd: (seen) => { const r = game.state.refraction; if (r.plan?.anomaly !== 'chair' || r.anomalies.includes('chair')) return false; if (seen) { r.anomalies.push('chair'); game.markDirty(); } return true; },
        bestFriend: () => { const r = game.state.rel, by = (Object.keys(r) as CharId[]).filter((c) => r[c].met).sort((a, b) => r[b].aff - r[a].aff); return by[0] ? by[0][0].toUpperCase() + by[0].slice(1) : 'Anybody'; },
        nightOpen: () => game.state.odyssey.revealed && game.state.odyssey.lampsLit >= 7,
        today: () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); },
        onNight: (id, clean) => { const n = game.state.under.night; for (const k of clean ? [id, id + ':clean'] : [id]) if (!n.includes(k)) n.push(k); game.save(); },
        swimPerk: (n: number) => (game.state.odyssey.revealed ? Math.round(perk(game.state, 'swimming', n)) - n : 0),
      },
    });
    if (this.loadSource !== 'odyssey') this.save(true);
    addEventListener('pagehide', () => this.save(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(true); });
  }

  // ---------------- events ----------------
  on(ev: string, fn: (d?: any) => void) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev: string, d?: unknown) { for (const fn of this.listeners[ev] || []) fn(d); }

  // ---------------- realms ----------------
  register(f: RealmFactory) { const r = f(this); this.realms.set(r.id, r); }

  /** Move to another realm. With a seam style, the crossing is a crafted transition, not a cut. */
  travel(to: RealmId, data?: Record<string, unknown>, style: SeamStyle | null = null) {
    if (to === 'nexus2d') to = 'nexus3d'; // the Nexus is always 3D now; old routes land in the 3D city
    const next = this.realms.get(to);
    if (!next) throw new Error('Unknown realm ' + to);
    const from = this.current;
    const fromId = from ? from.id : null;
    if (style && from) this.seam = new Seam(this, from, next, style);
    if (from) {
      const res = from.exit();
      if (res.data) this.emit('realmResult', { from: from.id, ...res.data });
    }
    this.current = next;
    this.state.odyssey.lastRealm = to;
    this.deep.Input.keys = {};
    this.deep.endInputFrame();
    next.enter(this.state, fromId, data);
    this.markDirty();
  }

  // ---------------- saving ----------------
  markDirty() { this.dirty = true; }
  save(force = false) {
    if (!force && !this.dirty) return;
    this.dirty = false; let ok = false;
    try { ok = storeState(localStorage, this.state); } catch { /* storage switched off altogether */ }
    this.saveWarning(ok);
  }
  private saveFails = 0; private warnOff = false;
  /** a failed save is never silent: say so, once, with a way to keep the progress; it goes when saving works again */
  private saveWarning(ok: boolean) {
    if (ok) { if (this.saveFails) { this.saveFails = 0; this.warnOff = false; document.getElementById('savewarn')?.remove(); } return; }
    this.dirty = true; if (++this.saveFails < 2 || this.warnOff || document.getElementById('savewarn')) return; // one miss may be a hiccup
    const el = document.createElement('div'); el.id = 'savewarn'; el.setAttribute('role', 'alert');
    el.innerHTML = '<span><b>Your progress isn’t being saved.</b> This browser is full or blocking storage. Copy a save code to keep it.</span><button class="primary">Get save code</button><button aria-label="Dismiss">Not now</button>';
    const [code, no] = Array.from(el.querySelectorAll('button')); code.onclick = () => this.openSaveCodes(); no.onclick = () => { this.warnOff = true; el.remove(); }; document.body.appendChild(el);
  }
  newGame() {
    const keepSettings = this.state.settings;
    this.state = freshState();
    this.state.settings = keepSettings;
    this.deep.SAVE = this.state.deep;
    this.save(true);
    this.emit('newGame');
  }
  replaceState(s: GameState) {
    this.state = s;
    this.deep.SAVE = s.deep;
    this.save(true);
  }

  /** how much shake and flash the player wants, 0..1 */
  feel() { return { shake: shakeOf(this), flash: flashOf(this) }; }
  openSettings(done?: () => void) { openSettings(this, done); }

  // ---------------- save codes (DOM overlay: real copy and paste) ----------------
  openSaveCodes() {
    const ov = document.getElementById('overlay')!;
    this.save(true);
    const code = exportCode(this.state);
    ov.innerHTML = `<div class="box">
      <h2>Save codes</h2>
      <p>Your progress is saved automatically in this browser. To carry it to a new build or another computer, copy this code and paste it into <b>Import</b> there.</p>
      <textarea id="sc-text" spellcheck="false" aria-label="Save code">${code}</textarea>
      <div class="row">
        <button class="primary" id="sc-copy">Copy code</button>
        <button id="sc-import">Import code</button>
        <button id="sc-close">Close</button>
      </div>
      <div class="msg" id="sc-msg"></div></div>`;
    ov.classList.add('on');
    const ta = document.getElementById('sc-text') as HTMLTextAreaElement;
    const msg = document.getElementById('sc-msg')!;
    const close = () => { ov.classList.remove('on'); ov.innerHTML = ''; this.canvas.focus?.(); };
    document.getElementById('sc-copy')!.onclick = async () => {
      ta.select();
      try { await navigator.clipboard.writeText(ta.value); msg.textContent = 'Copied. Keep it somewhere safe.'; }
      catch { document.execCommand?.('copy'); msg.textContent = 'Selected — press Cmd+C to copy.'; }
    };
    document.getElementById('sc-import')!.onclick = () => {
      if (ta.value === code) { ta.value = ''; ta.focus(); msg.textContent = 'Paste a save code into the box, then press Import again.'; return; }
      try {
        const s = importCode(ta.value);
        this.replaceState(s);
        msg.textContent = 'Imported. Reloading…';
        setTimeout(() => location.reload(), 500);
      } catch (e) { msg.textContent = (e as Error).message; }
    };
    document.getElementById('sc-close')!.onclick = close;
  }

  // ---------------- loop ----------------
  start(first: RealmId, data?: Record<string, unknown>) {
    this.travel(first, data);
    this.last = performance.now();
    const loop = (now: number) => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000)); if (this.autoLoop && !document.hidden) common.tick(now - this.last);
      this.last = now;
      if (!this.autoLoop) return;
      try { this.frame(dt); } catch (e) { this.errors.push(String((e as Error).stack || e)); console.error(e); }
    };
    requestAnimationFrame(loop);
  }

  /** seconds until somebody looks for a loose page (src/systems/pages.ts) */ private pageDue = 5;
  frame(dt: number) {
    this.t += dt;
    const D = this.deep;
    applyVolumes(this); D.audio.musicTick();
    const r = this.current!;
    // playtime per world feeds the Portrait
    const w: WorldId = r.world;
    if (!document.hidden) { this.state.time.total += dt; this.state.time.byWorld[w] = (this.state.time.byWorld[w] || 0) + dt; }
    if (!document.hidden && (this.pageDue -= dt) < 0) { this.pageDue = 5; const p = loosePage(this.state, w); if (p) { this.markDirty(); D.ui.showToast(`A loose page: ${p}`, '#c8b8ff'); } }
    if (!r.ownsInputFrame && !r.capturesText && D.hit('mute')) D.audio.setMuted(!D.SAVE.muted);
    this.emit('frame', dt);
    r.update(dt);
    const draw = this.renderEvery <= 1 || r.ownsInputFrame || ++this.fc % this.renderEvery === 0;
    if (draw) r.render();
    if (this.seam) { if (this.seam.draw(dt)) this.seam = null; }
    if (!r.ownsInputFrame) {
      D.setView();
      D.ui.drawUIParts(dt);
      if (!r.holdToasts) D.ui.drawToasts(dt, r.panelOpen);
      if (draw) D.endInputFrame();
    }
    this.saveT += dt;
    if (this.saveT > 8) { this.saveT = 0; this.markDirty(); this.save(); }
  }
}

// Between battles: three sheets on one table. The Front (the surveyor's map and its orders), the Garage (the tank on its
// turntable, and what scrap can build), the Crew (four fish and what stripes have taught them).
import { cast } from '../../story/cast';
import type { Game } from '../../engine/game';
import type { GameState } from '../../state/gamestate';
import { showGL, clear2D } from '../../engine/gl';
import { LAMPS } from '../../systems/light';
import { questName } from '../../story/dialogue';
import { CREW, FRONT, OPENS, TANKS, TREE, battleOpen, buyNode, ironLight, levelOf, node, nodeCost, nodeLocked, rankCost, tankDef, trainCrew } from '../../systems/irontide';
import { drawMap, MAP_H, MAP_W } from './war/campmap';
import { MISSIONS } from './war/missions';
import { RANGE_I } from './war/range';
import type { Garage } from './war/garage';
import type { TankKind } from './war/tankModel';
import { drawCrew } from './crewArt';

export type Tab = 'front' | 'garage' | 'crew';
const INK = '#2a2018', PAPER = '#dccfae', CREAM = '#ece0c4', RUST = '#a2412a', BRASS = '#d2a548';
const roman = (n: number) => (n === 5 ? 'V' : 'VII');
const TABS: [Tab, string][] = [['front', 'The Front'], ['garage', 'The Garage'], ['crew', 'The Crew']];

export class Campaign {
  tab: Tab = 'front'; sel = 0; heroic = false; look = ''; private t = 0; private last = 0;
  private map: HTMLCanvasElement | null = null; private garage: Garage | null = null;
  constructor(private game: Game, private s: () => GameState, private roll: (i: number, heroic: boolean) => void, private home: () => void) {}

  /** put the pencil on the battle you would fight next */
  open() { const s = this.s().iron; let n = 0; for (let i = 0; i < FRONT; i++) if (battleOpen(s, i)) { n = i; if (!s.won[i]) break; } this.sel = n; this.heroic = false; this.tab = 'front'; this.look = s.tank; }
  close() { this.garage?.dispose(); this.garage = null; showGL(false); }
  private go(t: Tab) { if (t === this.tab) return; this.tab = t; this.game.deep.audio.SFX.click(); if (t !== 'garage') { this.garage?.dispose(); this.garage = null; showGL(false); } else this.look = this.s().iron.tank; }

  draw(t: number, busy: boolean) {
    const D = this.game.deep, V = D.V, ctx = D.ctx, P = D.Input.pressed; this.t = t; const dt = Math.max(0, Math.min(0.1, t - this.last)); this.last = t;
    if (this.tab === 'garage') this.stage(dt); else { D.setView(); this.table(); }
    D.setView(); ctx.textBaseline = 'middle';
    // the header: name, tabs, light
    ctx.fillStyle = D.ui.grad(0, 0, 0, 74, [[0, 'rgba(14,11,8,0.94)'], [0.8, 'rgba(14,11,8,0.8)'], [1, 'rgba(14,11,8,0)']]); ctx.fillRect(0, 0, V.w, 78);
    D.ui.txt('IRON TIDE', 28, 32, 27, CREAM, 'left', D.util.FONT_T, 800);
    ctx.fillStyle = D.ui.grad(0, V.h - 84, 0, V.h, [[0, 'rgba(14,11,8,0)'], [0.35, 'rgba(14,11,8,0.82)'], [1, 'rgba(14,11,8,0.95)']]); ctx.fillRect(0, V.h - 84, V.w, 84);
    TABS.forEach(([id, name], i) => {
      const w = 132, x = V.w / 2 - (TABS.length * w) / 2 + i * w, on = this.tab === id, hov = D.hover(x, 10, w, 44);
      D.ui.txt(name, x + w / 2, 31, 16, on ? '#fff3d4' : hov ? CREAM : 'rgba(236,224,196,0.6)', 'center', D.util.FONT_T, 800); if (on) { ctx.fillStyle = BRASS; ctx.fillRect(x + 24, 48, w - 48, 3); }
      if (!busy && (D.clickIn(x, 10, w, 44) || P['Digit' + (i + 1)])) this.go(id);
    });
    const S = this.s(), L = ironLight(S.iron), lamp = LAMPS.find((q) => q.world === 'irontide' && q.n > S.odyssey.lampsLit);
    D.ui.txt(lamp ? L >= lamp.need ? `Lamp ${roman(lamp.n)} can be lit: see Wren` : `Light ${L.toFixed(1)} of ${lamp.need} for Lamp ${roman(lamp.n)}` : `Light ${L.toFixed(1)}`, V.w - 28, 24, 13, '#fff1c8', 'right', D.util.FONT_U, 700);
    D.ui.txt(`${Math.floor(S.wallet.mats.scrap || 0)} scrap   ·   ${S.iron.stripes} stripe${S.iron.stripes === 1 ? '' : 's'}`, V.w - 28, 45, 13, CREAM, 'right', D.util.FONT_U, 700);
    if (this.tab === 'front') this.front(busy); else if (this.tab === 'garage') this.shop(busy); else this.crew(busy);
    if (!busy && (D.ui.button(24, V.h - 58, 178, 42, 'Back through the Gate', { size: 13 }) || D.hit('pause'))) this.home();
  }

  /** a dark table, a lamp over it, and the map laid out */
  private table() {
    const D = this.game.deep, V = D.V, ctx = D.ctx; this.map ??= drawMap();
    ctx.fillStyle = '#15100b'; ctx.fillRect(0, 0, V.w, V.h); const m = this.mapRect();
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 40; ctx.fillStyle = '#000'; ctx.fillRect(m.x, m.y, m.w, m.h); ctx.restore(); ctx.drawImage(this.map, m.x, m.y, m.w, m.h);
    const g = ctx.createRadialGradient(V.w * 0.42, V.h * 0.45, V.h * 0.25, V.w * 0.42, V.h * 0.45, V.w * 0.72); g.addColorStop(0, 'rgba(255,196,110,0.1)'); g.addColorStop(0.55, 'rgba(40,20,8,0.22)'); g.addColorStop(1, 'rgba(8,5,3,0.86)'); ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
  }
  private mapRect() { const V = this.game.deep.V, k = Math.max((V.w - 16) / MAP_W, (V.h - 16) / MAP_H), w = MAP_W * k, h = MAP_H * k; return { x: (V.w - w) / 2, y: (V.h - h) / 2, w, h }; }
  /** where a battle sits: the orders card covers the right side, so the front is drawn in what is left of it */
  nodePos(i: number) { const V = this.game.deep.V, [a, b] = MISSIONS[i].map; return { x: 70 + (a - 0.08) / 0.85 * (V.w - 370 - 130), y: 116 + (b - 0.3) / 0.56 * (V.h - 260) }; }

  private front(busy: boolean) {
    const D = this.game.deep, V = D.V, ctx = D.ctx, S = this.s(), s = S.iron, P = D.Input.pressed;
    // roads between the battles, inked over where the column has passed
    for (let i = 1; i < FRONT; i++) for (const k of OPENS[i].any ?? OPENS[i].all ?? []) { const a = this.nodePos(k), b = this.nodePos(i), mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.16, my = (a.y + b.y) / 2 - (b.x - a.x) * 0.1; ctx.lineCap = 'round'; ctx.setLineDash(s.won[k] ? [] : [3, 9]); ctx.strokeStyle = s.won[k] ? 'rgba(150,52,30,0.85)' : 'rgba(42,32,24,0.55)'; ctx.lineWidth = s.won[k] ? 3.4 : 2.4; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke(); } ctx.setLineDash([]);
    MISSIONS.forEach((m, i) => {
      const p = this.nodePos(i), open = battleOpen(s, i), won = s.won[i], on = this.sel === i, hov = !busy && D.hover(p.x - 46, p.y - 26, 92, 70), r = 17 + (hov || on ? 2 : 0);
      if (on) { ctx.strokeStyle = RUST; ctx.lineWidth = 2.5; for (const q of [0, 1]) { ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, r + 9 + q * 2.5, r + 7 - q, 0.2 - q * 0.35, 0.3 + q, 6.4 + q); ctx.stroke(); } } // circled in red pencil
      ctx.fillStyle = won ? '#56683a' : open ? RUST : '#8a7c62'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = 'rgba(255,244,214,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, r - 3.5, 0, Math.PI * 2); ctx.stroke();
      D.ui.txt(String(i + 1), p.x, p.y + 1, 16, '#fbf0d4', 'center', D.util.FONT_T, 800);
      const tag = (txt: string, y: number, sz: number, col: string) => { ctx.font = `800 ${sz}px ${D.util.FONT_T}`; const w = ctx.measureText(txt).width + 14; ctx.fillStyle = 'rgba(228,214,180,0.86)'; D.ui.rr(p.x - w / 2, y - 10, w, 20, 4); ctx.fill(); D.ui.txt(txt, p.x, y + 1, sz, col, 'center', D.util.FONT_T, 800); };
      tag(open || won ? m.name : '?', p.y + 37, 13.5, open || won ? INK : 'rgba(42,32,24,0.55)');
      const pins = [won && '✓', s.ace[i] && '★', s.heroic[i] && '◆'].filter(Boolean).join(' '); if (pins) D.ui.txt(pins, p.x + r + 4, p.y - r + 1, 13, '#5a2a14', 'left', D.util.FONT_U, 800);
      if (!busy && D.clickIn(p.x - 46, p.y - 26, 92, 74)) { if (open) { if (this.sel !== i) { this.sel = i; this.heroic = false; D.audio.SFX.click(); } } else D.ui.showToast('The road there is not open yet.', '#ffd8a0'); }
    });
    if (!busy) for (const [key, d] of [['ArrowRight', 1], ['KeyD', 1], ['ArrowLeft', -1], ['KeyA', -1]] as const) if (P[key]) { for (let k = 1; k <= FRONT; k++) { const n = (this.sel + d * k + FRONT * k) % FRONT; if (battleOpen(s, n)) { this.sel = n; this.heroic = false; D.audio.SFX.click(); break; } } }
    if (!busy && (D.ui.button(212, V.h - 58, 128, 42, 'The Range', { size: 13 }) || P['KeyR'])) { this.roll(RANGE_I, false); return; }
    // the orders: a typed sheet pinned over the map
    const m = MISSIONS[this.sel], w = 352, x = V.w - w - 24, y = 84, h = V.h - 104; this.sheet(x, y, w, h);
    D.ui.txt('ORDERS', x + 26, y + 34, 12, RUST, 'left', D.util.FONT_U, 800); D.ui.txt(m.name, x + 26, y + 62, 27, INK, 'left', D.util.FONT_T, 800); D.ui.txt(m.sub, x + 26, y + 88, 14, 'rgba(42,32,24,0.7)', 'left', D.util.FONT_U, 600);
    let yy = y + 122; yy = D.ui.wrap(cast(m.brief), x + 26, yy, w - 52, 14.5, INK, 1.45, 'left', 500) + 12; yy = D.ui.wrap(m.tip, x + 26, yy, w - 52, 13, '#7a4a20', 1.4, 'left', 700) + 14;
    const rec = [s.won[this.sel] ? 'Won' : 'Not yet won', s.best[this.sel] ? `best: ${s.best[this.sel]} knocked out` : '', s.ace[this.sel] ? 'no tank lost' : ''].filter(Boolean).join('  ·  '); yy = D.ui.wrap(rec, x + 26, yy, w - 52, 12.5, 'rgba(42,32,24,0.75)', 1.4, 'left', 700);
    const by = y + h - 70, T = tankDef(s.tank);
    if (s.won[this.sel]) { // the heroic version: offered once the battle has been won
      const hy = by - 116; ctx.fillStyle = this.heroic ? 'rgba(162,65,42,0.16)' : 'rgba(42,32,24,0.06)'; D.ui.rr(x + 20, hy, w - 40, 62, 6); ctx.fill(); ctx.strokeStyle = this.heroic ? RUST : 'rgba(42,32,24,0.35)'; ctx.lineWidth = 1.6; ctx.strokeRect(x + 34, hy + 13, 15, 15); if (this.heroic) { ctx.beginPath(); ctx.moveTo(x + 36, hy + 20); ctx.lineTo(x + 41, hy + 26); ctx.lineTo(x + 52, hy + 9); ctx.lineWidth = 3; ctx.stroke(); }
      D.ui.txt(`Heroic: one life, better crews${s.heroic[this.sel] ? '  ◆' : ''}`, x + 58, hy + 21, 13.5, INK, 'left', D.util.FONT_U, 800); D.ui.txt(cast(m.heroic), x + 34, hy + 45, 11.5, 'rgba(42,32,24,0.8)', 'left', D.util.FONT_U, 600);
      if (!busy && (D.clickIn(x + 20, hy, w - 40, 62) || P['KeyH'])) { this.heroic = !this.heroic; D.audio.SFX.click(); }
    }
    D.ui.txt(`Taking ${T.name}, ${T.role}`, x + 26, by - 26, 13, 'rgba(42,32,24,0.85)', 'left', D.util.FONT_U, 700); ctx.fillStyle = '#4a3a28'; D.ui.rr(x + w - 98, by - 42, 74, 30, 15); ctx.fill(); if (!busy && D.ui.button(x + w - 98, by - 42, 74, 30, 'Change', { size: 12 })) this.go('garage');
    if (!busy && (D.ui.button(x + 24, by, w - 48, 50, 'Roll out', { primary: true, size: 18 }) || P['Enter'])) { this.roll(this.sel, this.heroic); return; }
    const act = Object.entries(S.odyssey.quests).filter(([, v]) => v === 'active').map(([k]) => k).filter((k) => /iron|lamp5|lamp7|mercy/.test(k)); act.slice(0, 2).forEach((q, i) => D.ui.txt(questName(q), 356, V.h - 46 + i * 20, 13.5, '#ffd8a0', 'left', D.util.FONT_U, 700));
  }
  private sheet(x: number, y: number, w: number, h: number) { const D = this.game.deep, ctx = D.ctx; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = PAPER; D.ui.rr(x, y, w, h, 3); ctx.fill(); ctx.restore(); ctx.fillStyle = D.ui.grad(0, y, 0, y + h, [[0, 'rgba(255,246,214,0.45)'], [0.3, 'rgba(255,246,214,0)'], [1, 'rgba(110,70,30,0.2)']]); ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + 9.5, y + 9.5, w - 19, h - 19); for (const q of [x + 20, x + w - 20]) { ctx.fillStyle = '#6a5230'; ctx.beginPath(); ctx.arc(q, y + 8, 5, 0, 7); ctx.fill(); ctx.fillStyle = BRASS; ctx.beginPath(); ctx.arc(q - 1, y + 7, 3.4, 0, 7); ctx.fill(); } }

  // ---------------- the Garage ----------------
  private stage(dt: number) {
    const D = this.game.deep, s = this.s(); D.setView();
    if (!this.garage) { D.ctx.fillStyle = '#0d0b09'; D.ctx.fillRect(0, 0, D.V.w, D.V.h); this.loadGarage(); return; }
    clear2D(D.ctx); showGL(true); const id = this.look || s.iron.tank; this.garage.render(dt, id as TankKind, !!s.iron.tanks[id], s.settings.reducedMotion);
  }
  private loading = false;
  private loadGarage() { if (this.loading) return; this.loading = true; import('./war/garage').then(({ Garage }) => { this.loading = false; if (this.tab === 'garage') this.garage = new Garage(this.s().settings.quality); }); }

  private shop(busy: boolean) {
    const D = this.game.deep, V = D.V, ctx = D.ctx, S = this.s(), s = S.iron, W = Math.min(660, V.w * 0.54), x0 = 24, y0 = 92, H = V.h - 172, cw = W / 5, rh = H / 4, nw = cw - 16, nh = 70;
    ctx.fillStyle = 'rgba(16,12,9,0.78)'; D.ui.rr(x0, y0, W, H, 8); ctx.fill(); ctx.strokeStyle = 'rgba(210,165,72,0.3)'; ctx.lineWidth = 1; ctx.stroke();
    const at = (id: string) => { const n = node(id); return { x: x0 + 8 + n.x * cw, y: y0 + rh / 2 - nh / 2 + n.y * rh }; };
    for (const n of TREE) for (const k of n.needs) { const a = at(k), b = at(n.id), ok = levelOf(s, k) > 0; ctx.strokeStyle = ok ? 'rgba(210,165,72,0.75)' : 'rgba(236,224,196,0.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x + nw, a.y + nh / 2); ctx.bezierCurveTo(a.x + nw + 14, a.y + nh / 2, b.x - 14, b.y + nh / 2, b.x, b.y + nh / 2); ctx.stroke(); }
    let tip = '';
    for (const n of TREE) {
      const p = at(n.id), lv = levelOf(s, n.id), lock = nodeLocked(S, n.id), hov = D.hover(p.x, p.y, nw, nh), tank = n.kind === 'tank', on = tank && this.look === n.id;
      ctx.fillStyle = lv ? (tank ? '#5a3a24' : '#3c3a2a') : lock && lock !== 'Not enough scrap' ? '#1c1813' : '#2a231a'; D.ui.rr(p.x, p.y, nw, nh, 6); ctx.fill(); ctx.strokeStyle = on ? '#fff0c8' : hov ? BRASS : lv ? 'rgba(210,165,72,0.55)' : 'rgba(236,224,196,0.16)'; ctx.lineWidth = on ? 2.4 : 1.4; ctx.stroke();
      ctx.font = `800 13px ${D.util.FONT_U}`; const sz = Math.min(13, 13 * (nw - 14) / ctx.measureText(n.name).width); D.ui.txt(n.name, p.x + nw / 2, p.y + 18, sz, lv || !lock ? CREAM : 'rgba(236,224,196,0.62)', 'center', D.util.FONT_U, 800);
      if (!tank) for (let k = 0; k < n.max; k++) { ctx.fillStyle = k < lv ? BRASS : 'rgba(236,224,196,0.16)'; ctx.fillRect(p.x + nw / 2 - n.max * 6.5 + k * 13 + 1, p.y + 32, 11, 5); } else D.ui.txt(s.tank === n.id ? 'chosen' : lv ? 'yours' : tankDef(n.id).role, p.x + nw / 2, p.y + 36, 11, s.tank === n.id ? '#9fe8b0' : 'rgba(236,224,196,0.65)', 'center', D.util.FONT_U, 700);
      const c = nodeCost(n.id, lv); D.ui.txt(lock === 'done' ? (tank ? '' : 'finished') : c ? `${c} scrap` : 'a gift', p.x + nw / 2, p.y + 55, 11.5, !lock ? '#ffd88a' : lock === 'Not enough scrap' ? '#d08a6a' : 'rgba(236,224,196,0.4)', 'center', D.util.FONT_U, 700);
      if (hov) tip = (tank ? tankDef(n.id).line : n.desc) + (lock && lock !== 'done' ? `   (${lock})` : '');
      if (!busy && D.clickIn(p.x, p.y, nw, nh)) { if (tank) { this.look = n.id; D.audio.SFX.click(); } else if (buyNode(S, n.id)) { D.audio.SFX.buy(); this.game.markDirty(); } else if (lock !== 'done') D.ui.showToast(lock, '#ffb090'); }
    }
    D.ui.txt(tip || 'Scrap comes from every battle, won or lost.', 224, V.h - 38, 13.5, tip ? CREAM : 'rgba(236,224,196,0.55)', 'left', D.util.FONT_U, 600);
    // the tank on the turntable
    const T = tankDef(this.look || s.tank), own = !!s.tanks[T.id], w = Math.min(400, V.w - W - 72), x = V.w - w - 24, h = 226, y = V.h - h - 24, lock = own ? '' : nodeLocked(S, T.id);
    ctx.fillStyle = 'rgba(16,12,9,0.78)'; D.ui.rr(x, y, w, h, 8); ctx.fill(); D.ui.txt(T.name, x + 20, y + 28, 23, CREAM, 'left', D.util.FONT_T, 800); D.ui.txt(T.role, x + w - 20, y + 29, 13, BRASS, 'right', D.util.FONT_U, 800); D.ui.wrap(T.line, x + 20, y + 54, w - 40, 12.5, 'rgba(236,224,196,0.75)', 1.35, 'left', 500);
    const best = (f: (d: typeof T) => number) => Math.max(...TANKS.map(f)), bars: [string, number][] = [['Armour', T.hp / best((d) => d.hp)], ['Gun', T.dmg / best((d) => d.dmg)], ['Reach', T.pen / best((d) => d.pen)], ['Speed', T.vmax / best((d) => d.vmax)]];
    bars.forEach(([n, k], i) => { const bx = x + 20 + (i % 2) * (w / 2 - 10), yy = y + 100 + Math.floor(i / 2) * 20, bw = w / 2 - 92; D.ui.txt(n, bx, yy, 11.5, 'rgba(236,224,196,0.7)', 'left', D.util.FONT_U, 700); ctx.fillStyle = 'rgba(236,224,196,0.14)'; ctx.fillRect(bx + 54, yy - 3, bw, 6); ctx.fillStyle = BRASS; ctx.fillRect(bx + 54, yy - 3, bw * k, 6); });
    D.ui.txt(`${T.key} (E): ${T.does}`, x + 20, y + 144, 12, '#a8e8dc', 'left', D.util.FONT_U, 700);
    if (own) { if (D.ui.button(x + 20, y + h - 60, w - 40, 44, s.tank === T.id ? 'This is the one' : 'Take this one', { primary: s.tank !== T.id, disabled: s.tank === T.id || busy, size: 15 })) { s.tank = T.id; D.audio.SFX.buy(); this.game.markDirty(); } }
    else if (D.ui.button(x + 20, y + h - 60, w - 40, 44, T.id === 'gallow' ? 'Not for sale' : lock && lock !== 'Not enough scrap' ? lock : `Build it: ${nodeCost(T.id, 0)} scrap`, { primary: !lock, disabled: !!lock || busy, size: 14 }) && buyNode(S, T.id)) { D.audio.SFX.buy(); D.ui.showToast(`${T.name} rolls out of the shed.`, '#ffe2a8'); this.game.markDirty(); }
  }

  // ---------------- the crew ----------------
  private crew(busy: boolean) {
    const D = this.game.deep, V = D.V, ctx = D.ctx, S = this.s(), s = S.iron, gap = 18, w = Math.min(268, (V.w - 48 - gap * 3) / 4), h = Math.min(470, V.h - 210), x0 = V.w / 2 - (w * 4 + gap * 3) / 2, y = 96;
    ctx.fillStyle = 'rgba(12,8,5,0.5)'; ctx.fillRect(0, 0, V.w, V.h);
    CREW.forEach((c, i) => {
      const x = x0 + i * (w + gap), r = s.crew[c.id] || 0, cost = rankCost(r); this.sheet(x, y, w, h);
      ctx.fillStyle = 'rgba(90,70,44,0.22)'; ctx.fillRect(x + 22, y + 26, w - 44, 136); ctx.save(); ctx.beginPath(); ctx.rect(x + 22, y + 26, w - 44, 136); ctx.clip(); drawCrew(ctx, c.id, x + w / 2, y + 96, 1.12, s && S.settings.reducedMotion ? 0.4 : this.t); ctx.restore(); ctx.strokeStyle = 'rgba(42,32,24,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 22, y + 26, w - 44, 136);
      D.ui.txt(c.name, x + 22, y + 186, 22, INK, 'left', D.util.FONT_T, 800); D.ui.txt('▲'.repeat(r), x + w - 22, y + 186, 14, RUST, 'right', D.util.FONT_U, 800); D.ui.txt(c.job, x + 22, y + 207, 12, 'rgba(42,32,24,0.72)', 'left', D.util.FONT_U, 600);
      D.ui.wrap(c.line, x + 22, y + 232, w - 44, 12.5, '#6a3a1a', 1.35, 'left', 600);
      c.ranks.forEach((q, k) => { const yy = y + 286 + k * 36, on = r > k; ctx.fillStyle = on ? RUST : 'rgba(42,32,24,0.2)'; ctx.beginPath(); ctx.moveTo(x + 23, yy + 5); ctx.lineTo(x + 29, yy - 5); ctx.lineTo(x + 35, yy + 5); ctx.fill(); D.ui.wrap(q, x + 43, yy, w - 62, 12, on ? INK : 'rgba(42,32,24,0.6)', 1.25, 'left', on ? 800 : 600); });
      if (D.hover(x, y + 270, w, 40)) D.ui.txt(c.does, V.w / 2, V.h - 74, 13, CREAM, 'center', D.util.FONT_U, 600);
      if (r >= 3) D.ui.txt('Nothing left to teach', x + w / 2, y + h - 38, 13, 'rgba(42,32,24,0.6)', 'center', D.util.FONT_U, 700);
      else if (D.ui.button(x + 20, y + h - 58, w - 40, 40, `Train: ${cost} stripe${cost > 1 ? 's' : ''}`, { size: 13, primary: s.stripes >= cost, disabled: busy || s.stripes < cost }) && trainCrew(s, c.id)) { D.audio.SFX.buy(); D.ui.showToast(`${c.name}: ${c.ranks[r]}`, '#ffe2a8'); this.game.markDirty(); }
    });
    D.ui.txt('A stripe for each battle first won, each won without losing a tank, and each won heroic.', 224, V.h - 38, 13, 'rgba(236,224,196,0.7)', 'left', D.util.FONT_U, 600);
    // how you like to fight
    const o = s.opts, bx = V.w - 24; if (!busy && D.ui.button(bx - 188, V.h - 58, 188, 42, `Aim assist: ${o.assist ? 'on' : 'off'}`, { size: 13 })) o.assist = !o.assist;
  }
}

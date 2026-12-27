// World 3: Iron Tide (spec 2.8). Through the Iron Gate the world hardens into 3D mud and rust. A campaign of five
// battles along a front line, the Workshop (scrap), and the battles themselves: the Maus, lanes and capture points,
// armour angles, the paper plane crossing into 3D. HUD, dialogue and panels are drawn on the 2D layer on top.
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { CharId, GameState } from '../../state/gamestate';
import { CHARS, relName } from '../../story/characters';
import { CHAPTER5 } from '../../story/chapter5';
import { DialogueRunner, resolve, questName } from '../../story/dialogue';
import { typeText } from '../nexus/ui';
import { drawPerson } from '../nexus/people';
import { ODYSSEY_MOODS } from '../../engine/music';
import { LAMPS } from '../../systems/light';
import { morphStage } from '../../systems/skyward';
import { showGL, clear2D } from '../../engine/gl';
import { WORKSHOP, workshopCost, recordBattle, ironLight } from '../../systems/irontide';
import { Battle3D, MISSIONS } from './war/battle';
import { BattleView3D } from './war/view';
const BATTLES = MISSIONS;

type Mode = 'camp' | 'battle' | 'results';
const INK = '#2a2418', PAPER = '#d8ccb0';

export function irontideRealm(game: Game): Realm {
  const D = game.deep;
  let s: GameState = game.state;
  let mode: Mode = 'camp', t = 0;
  let battle: Battle3D | null = null, view: BattleView3D | null = null, bi = 0, briefT = 0, quitT = 0, lastDraw = 0;
  let dlg: DialogueRunner | null = null, reported = 0;
  const queue: string[] = [];
  let result: { won: boolean; scrap: number; pearls: number; first: boolean; kills: number; ace: boolean } | null = null;
  let bot = false;

  const say = (text: string, col = '#ffd8a0') => D.ui.showToast(text, col);
  function startScene(id: string) { dlg = new DialogueRunner(s, CHAPTER5, id); reported = 0; }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) say(m[reported].text, m[reported].col); }

  function startBattle(i: number) {
    bi = i; view?.dispose(); battle?.dispose();
    battle = new Battle3D(MISSIONS[i], s.iron.up, s.settings.quality, s.settings.reducedMotion);
    view = new BattleView3D(D, battle); view.quality = s.settings.quality; view.calm = s.settings.reducedMotion; briefT = 6; quitT = 0;
    mode = 'battle'; showGL(true); void morphStage;
    D.audio.musicSet(ODYSSEY_MOODS.ironBattle);
  }
  function endBattle() {
    const b = battle!;
    const r = recordBattle(s, bi, b);
    result = { won: b.state === 'won', ...r, kills: b.kills, ace: b.state === 'won' && b.livesLost === 0 };
    if (bi === 0 && b.gallowDown && !s.odyssey.flags.gallowFate) queue.push('gallow_down');
    if (b.state === 'won' && bi === 0) s.odyssey.quests.q_iron = 'done';
    if (s.odyssey.lampsLit === 4 && ironLight(s.iron) >= LAMPS[4].need && s.odyssey.quests.q_lamp5 !== 'done') { s.odyssey.quests.q_lamp5 = 'active'; }
    mode = 'results'; showGL(false);
    D.audio.musicSet(ODYSSEY_MOODS.iron);
    game.markDirty(); game.save(true);
  }
  function goHome() { showGL(false); game.travel('nexus3d', undefined, { kind: 'unbolt', fromCol: '#5a4a36', toCol: '#3a2a4a', world: 'nexus', label: 'The Nexus', dur: 3.2, forms: ['tank', 'diver'], rim: '#fff1c8' }); }

  // ---------------- the campaign map ----------------
  const nodePos = (i: number) => { const V = D.V; return { x: V.w * (0.14 + i * 0.16), y: V.h * (0.5 + (i % 2 ? -0.12 : 0.1)) }; };
  function camp() {
    const V = D.V, ctx = D.ctx;
    D.setView();
    // a war map on stained paper
    ctx.fillStyle = D.ui.grad(0, 0, 0, V.h, [[0, '#3a3428'], [1, '#1e1a14']]); ctx.fillRect(0, 0, V.w, V.h);
    const mx = 30, my = 90, mw = V.w - 60, mh = V.h - 220;
    ctx.fillStyle = PAPER; D.ui.rr(mx, my, mw, mh, 8); ctx.fill();
    ctx.fillStyle = 'rgba(120,90,50,0.18)'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(mx + ((i * 97) % mw), my + ((i * 53) % mh), 10 + (i % 7) * 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(60,40,20,0.35)'; ctx.lineWidth = 1; for (let x = mx; x < mx + mw; x += 40) { ctx.beginPath(); ctx.moveTo(x, my); ctx.lineTo(x, my + mh); ctx.stroke(); } for (let y = my; y < my + mh; y += 40) { ctx.beginPath(); ctx.moveTo(mx, y); ctx.lineTo(mx + mw, y); ctx.stroke(); }
    // the front line (a ragged red line) and the road between battles
    ctx.strokeStyle = '#8a2a1a'; ctx.lineWidth = 3; ctx.setLineDash([10, 6]); ctx.beginPath();
    for (let x = mx; x <= mx + mw; x += 20) { const y = my + mh * 0.5 + Math.sin(x * 0.02) * 40 + Math.sin(x * 0.07) * 10; if (x === mx) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
    D.ui.txt('IRON TIDE', V.w / 2, 40, 34, '#e8dcc0', 'center', D.util.FONT_T, 800);
    D.ui.txt('the front, as it stands', V.w / 2, 70, 14, 'rgba(232,220,192,0.6)', 'center', D.util.FONT_U, 600);
    ctx.strokeStyle = 'rgba(42,36,24,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); BATTLES.forEach((_, i) => { const p = nodePos(i); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke();
    BATTLES.forEach((bd, i) => {
      const p = nodePos(i), open = i === 0 || s.iron.won[i - 1], won = s.iron.won[i], hov = open && D.hover(p.x - 70, p.y - 34, 140, 110);
      ctx.fillStyle = won ? '#4a6a3a' : open ? '#8a2a1a' : 'rgba(60,50,40,0.5)';
      ctx.beginPath(); ctx.arc(p.x, p.y, hov ? 24 : 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      D.ui.txt(won ? '✓' : String(i + 1), p.x, p.y + 1, 18, '#f4ecd8', 'center', D.util.FONT_U, 800);
      D.ui.txt(bd.name, p.x, p.y + 40, 14, open ? INK : 'rgba(42,36,24,0.4)', 'center', D.util.FONT_T, 800);
      D.ui.txt(open ? bd.sub : 'beyond the line', p.x, p.y + 58, 11, open ? 'rgba(42,36,24,0.75)' : 'rgba(42,36,24,0.35)', 'center', D.util.FONT_U, 600);
      if (s.iron.ace[i]) D.ui.txt('ace', p.x + 26, p.y - 20, 11, '#8a6a1a', 'left', D.util.FONT_U, 800);
      if (open && !dlg && D.clickIn(p.x - 70, p.y - 34, 140, 110)) startBattle(i);
    });
    // the Workshop
    const wy = V.h - 116, ww = Math.min(260, (V.w - 360) / 3);
    D.ui.txt(`Workshop  ·  scrap ${Math.floor(s.wallet.mats.scrap || 0)}`, 30, wy - 12, 14, '#e8dcc0', 'left', D.util.FONT_U, 700);
    WORKSHOP.forEach((w, i) => {
      const lv = s.iron.up[w.id] || 0, c = workshopCost(w.id, lv), x = 30 + i * (ww + 10);
      if (D.ui.button(x, wy, ww, 56, isFinite(c) ? `${w.name} ${lv}/${w.max} — ${c}` : `${w.name} — max`, { size: 12.5, disabled: !isFinite(c) || (s.wallet.mats.scrap || 0) < c })) {
        s.wallet.mats.scrap = (s.wallet.mats.scrap || 0) - c; s.iron.up[w.id] = lv + 1; D.audio.SFX.buy(); say(`${w.name}: level ${lv + 1}`); game.markDirty();
      }
      if (D.hover(x, wy, ww, 56)) D.ui.txt(w.desc, x + ww / 2, wy + 70, 11.5, 'rgba(232,220,192,0.7)', 'center', D.util.FONT_U, 500);
    });
    if (D.ui.button(V.w - 250, V.h - 116, 220, 56, 'Back through the Gate', { size: 15 })) { goHome(); return; }
    const L = ironLight(s.iron), lamp = LAMPS.find((x) => x.world === 'irontide' && x.n > s.odyssey.lampsLit);
    D.ui.txt(lamp ? `Light ${L.toFixed(1)} / ${lamp.need} for Lamp ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][lamp.n]}` : `Light ${L.toFixed(1)}`, V.w - 30, 40, 13, '#fff1c8', 'right', D.util.FONT_U, 700);
    const act = Object.entries(s.odyssey.quests).filter(([, v]) => v === 'active').map(([k]) => k);
    act.slice(0, 2).forEach((q, i) => D.ui.txt(questName(q), V.w - 30, 62 + i * 20, 13, '#ffd8a0', 'right', D.util.FONT_U, 600));
    if (D.hit('pause') && !dlg) goHome();
  }

  // ---------------- the battle (war/battle.ts, war/view.ts) ----------------
  function battleFrame(dt: number) {
    const b = battle!, v = view!;
    briefT = Math.max(0, briefT - dt); quitT = Math.max(0, quitT - dt);
    const input = bot ? b.botInput() : v.input(dt);
    b.advance(Math.min(dt, 1 / 15), input);
    if (b.plane || b.player.reload > 0 || b.incoming()) briefT = Math.min(briefT, 0.6); // the fight has started: clear the briefing away
    if (D.hit('pause')) { if (quitT > 0) { b.state = 'lost'; } else { quitT = 2.5; say('Press Esc again to withdraw from the battle', '#ffd8a0'); } }
    if (b.state !== 'play') endBattle();
  }
  function battleHud(dt: number) {
    const b = battle!, v = view!, V = D.V, ctx = D.ctx;
    v.render(dt); v.hud();
    if (briefT > 0) {
      const a = Math.min(1, briefT / 0.8), w = Math.min(620, V.w - 60), x = V.w / 2 - w / 2, y = 84;
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(20,16,10,0.85)'; D.ui.rr(x, y, w, 150, 10); ctx.fill(); ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2; ctx.stroke();
      D.ui.txt(b.def.name.toUpperCase(), V.w / 2, y + 36, 26, '#e8dcc0', 'center', D.util.FONT_T, 800);
      D.ui.wrap(b.def.brief, x + 30, y + 70, w - 60, 15, '#e8dcc0', 1.4, 'left', 600);
      ctx.globalAlpha = 1;
    }
  }

  function resultsCard() {
    const V = D.V, ctx = D.ctx, r = result!;
    camp();
    ctx.fillStyle = 'rgba(10,8,4,0.6)'; ctx.fillRect(0, 0, V.w, V.h);
    const w = Math.min(560, V.w - 40), h = 300, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
    ctx.fillStyle = PAPER; D.ui.rr(x, y, w, h, 10); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    D.ui.txt(r.won ? 'VICTORY' : 'WITHDRAWN', V.w / 2, y + 54, 38, r.won ? '#3a5a2a' : '#8a2a1a', 'center', D.util.FONT_T, 800);
    D.ui.txt(`${BATTLES[bi].name}  ·  ${r.kills} knocked out${r.ace ? '  ·  ACE (no lives lost)' : ''}`, V.w / 2, y + 96, 14, INK, 'center', D.util.FONT_U, 700);
    D.ui.txt(`+${r.scrap} scrap${r.pearls ? `   ·   +${r.pearls} pearls` : ''}`, V.w / 2, y + 140, 22, INK, 'center', D.util.FONT_U, 800);
    D.ui.txt(r.first ? '+2 Light for the Lighthouse' + (r.ace ? ' (+½ for the ace)' : '') : '', V.w / 2, y + 176, 14, '#8a6a1a', 'center', D.util.FONT_U, 800);
    if (D.ui.button(V.w / 2 - 100, y + h - 74, 200, 52, 'Back to the map', { primary: true, size: 16 }) || D.hit('confirm')) { result = null; mode = 'camp'; }
    D.Input.clicks.length = 0;
  }

  function dialogueBox() {
    const d = dlg!, V = D.V, ctx = D.ctx;
    if (d.choosing) {
      const ch = d.choices(), cw = Math.min(700, V.w - 80);
      ch.forEach((c, i) => { const y = V.h - 30 - (ch.length - i) * 62; if (D.ui.button(V.w / 2 - cw / 2, y, cw, 52, `${i + 1}.  ${resolve(c.t, d.ctx)}`, { size: 16 }) || D.Input.pressed['Digit' + (i + 1)]) { d.choose(i); flush(); if (d.done) { flush(); dlg = null; game.markDirty(); } } });
      return;
    }
    const line = d.line; if (!line) { flush(); dlg = null; return; }
    const bw = Math.min(980, V.w - 60), bh = 150, bx = V.w / 2 - bw / 2, by = V.h - bh - 14;
    ctx.fillStyle = 'rgba(30,26,18,0.95)'; D.ui.rr(bx, by, bw, bh, 8); ctx.fill(); ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2; ctx.stroke();
    const sp = line.s; let tx = bx + 30, tw = bw - 60;
    if (sp !== 'narr' && sp !== 'sys' && CHARS[sp]) {
      ctx.save(); ctx.beginPath(); ctx.rect(bx + 10, by + 6, 150, bh - 12); ctx.clip(); drawPerson(D, CHARS[sp], bx + 84, by + bh + 50, { face: 1, t, scale: 1.6, talk: d.shown < d.text().length ? 1 : 0 }); ctx.restore();
      tx = bx + 176; tw = bw - 206;
      D.ui.txt(CHARS[sp].name, tx, by + 28, 19, CHARS[sp].color, 'left', D.util.FONT_T, 800);
      ctx.font = `800 19px ${D.util.FONT_T}`; D.ui.txt(relName(s, sp as CharId), tx + ctx.measureText(CHARS[sp].name).width + 12, by + 29, 11, 'rgba(232,220,192,0.5)', 'left', D.util.FONT_U, 600);
    }
    const txt = d.text();
    typeText(D, txt, tx, by + (sp === 'narr' || sp === 'sys' ? 34 : 62), tw, sp === 'sys' ? 14 : 17, sp === 'sys' ? '#c8e0a0' : '#efe6d0', d.shown, D.util.FONT_U, 500, 1.45);
    if (D.Input.clicks.length || D.Input.pressed['Space'] || D.Input.pressed['Enter'] || D.Input.pressed['KeyE']) { D.Input.clicks.length = 0; d.advance(); flush(); if (d.done) { flush(); dlg = null; game.markDirty(); game.save(); } }
  }

  const realm: Realm & { debug: unknown } = {
    id: 'irontide', dim: '3d', world: 'irontide',
    enter(state) {
      s = state; t = 0; mode = 'camp'; dlg = null; result = null; bot = false;
      document.title = 'Deepmaw: Odyssey — Iron Tide';
      D.audio.musicSet(ODYSSEY_MOODS.iron);
      s.iron.arrived = true;
      if (!s.odyssey.flags.ironArrived) queue.push('iron_arrive');
      s.odyssey.chapter = Math.max(s.odyssey.chapter, 5);
    },
    update(dt) {
      t += dt;
      if (dlg) { dlg.tick(dt); flush(); }
      if (mode === 'battle' && battle) battleFrame(dt);
      if (!dlg && mode === 'camp' && queue.length && t > 0.8) startScene(queue.shift()!);
    },
    render() {
      if (mode === 'battle' && battle && view) { const dtR = Math.min(0.25, Math.max(1 / 240, t - lastDraw)); lastDraw = t; battleHud(dtR); return; }
      if (mode === 'results' && result) resultsCard(); else camp();
      if (dlg) dialogueBox();
    },
    exit(): RealmResult { showGL(false); view?.dispose(); battle?.dispose(); battle = null; view = null; dlg = null; return { data: { light: ironLight(s.iron) } }; },
    debug: null,
  };
  realm.debug = {
    get mode() { return mode; }, get battle() { return battle; }, get dlg() { return dlg; }, get result() { return result; }, get view() { return view; },
    startBattle, goHome, set bot(v: boolean) { bot = v; }, get queue() { return queue; },
    /** run the battle with the bot pilot, without drawing (for tests) */
    fastForward(sec: number) { const b = battle; if (!b) return; for (let k = 0; k < sec * 30 && b.state === 'play'; k++) b.step(1 / 30, b.botInput()); if (b.state !== 'play') endBattle(); },
  };
  return realm;
}

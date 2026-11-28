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
import { Battle, BATTLES, WORKSHOP, POINTS, FIELD, PLANE_CD, workshopCost, recordBattle, ironLight, botPilot } from '../../systems/irontide';
import { BattleView } from './battleView';

type Mode = 'camp' | 'battle' | 'results';
const INK = '#2a2418', PAPER = '#d8ccb0';

export function irontideRealm(game: Game): Realm {
  const D = game.deep;
  let s: GameState = game.state;
  let mode: Mode = 'camp', t = 0;
  let battle: Battle | null = null, view: BattleView | null = null, bi = 0;
  let aim: { x: number; z: number } | null = null;
  let dlg: DialogueRunner | null = null, reported = 0;
  const queue: string[] = [];
  let result: { won: boolean; scrap: number; pearls: number; first: boolean; kills: number; ace: boolean } | null = null;
  let bot = false;

  const say = (text: string, col = '#ffd8a0') => D.ui.showToast(text, col);
  function startScene(id: string) { dlg = new DialogueRunner(s, CHAPTER5, id); reported = 0; }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) say(m[reported].text, m[reported].col); }

  function startBattle(i: number) {
    bi = i; battle = new Battle(i, s.iron.up, (s.portrait.seed + s.iron.battles * 31) | 0);
    view?.dispose(); view = new BattleView(D, i, morphStage(s.sky));
    view.quality = s.settings.quality;
    mode = 'battle'; showGL(true);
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

  // ---------------- the battle ----------------
  function battleFrame(dt: number) {
    const b = battle!, I = D.Input, V = D.V;
    // aim: the ground under the pointer
    const css = { x: (I.mx * V.sc) / V.dpr, y: (I.my * V.sc) / V.dpr };
    aim = view!.groundAt(css.x, css.y);
    if (bot) { botPilot(b, dt); }
    else if (b.plane) {
      b.steerPlane(aim, dt);
      if (D.Input.pressed['KeyQ']) { b.plane.t = 0; }
    } else {
      const drive = (D.held('up') ? 1 : 0) - (D.held('down') ? 1 : 0), steer = (D.held('right') ? 1 : 0) - (D.held('left') ? 1 : 0);
      b.control(drive, steer, aim, dt);
      if (I.pressed['Digit1'] && aim) b.pearlShell(aim);
      if (I.pressed['Digit2']) b.pump();
      if (I.pressed['Digit3']) b.steam();
      if (I.pressed['KeyQ']) { if (b.launchPlane()) say('The paper plane crosses into the sky', '#fffdf6'); }
    }
    b.step(dt);
    if (b.state !== 'play') endBattle();
  }
  function battleHud() {
    const b = battle!, V = D.V, ctx = D.ctx, p = b.player;
    clear2D(ctx); D.setView();
    // popups from events
    for (const e of b.events) { if (!e.text || e.t > 1.2) continue; const pr = view!.project(e.x, 6 + e.t * 6, e.z); if (pr.vis) D.ui.txt(e.text, pr.x, pr.y, e.kind === 'ricochet' ? 18 : 14, e.kind === 'ricochet' ? '#fff0a0' : e.kind === 'module' ? '#ff9a6a' : e.kind === 'cap' ? '#9ff8e8' : '#ffd8a0', 'center', D.util.FONT_U, 800, 1 - e.t / 1.2); }
    // health bars over enemies
    for (const tk of b.tanks) { if (!tk.alive || tk.player) continue; const pr = view!.project(tk.x, 6, tk.z); if (!pr.vis) continue; const w = 40, k = tk.hp / tk.maxHp; ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(pr.x - w / 2, pr.y, w, 5); ctx.fillStyle = tk.team === 0 ? '#5ae8d0' : '#ff8a4a'; ctx.fillRect(pr.x - w / 2, pr.y, w * k, 5); }
    // crosshair at the aim point
    if (aim && !b.plane) { const pr = view!.project(aim.x, 0.5, aim.z); ctx.strokeStyle = p.cd > 0 ? 'rgba(255,255,255,0.4)' : '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 12, 0, Math.PI * 2); ctx.moveTo(pr.x - 18, pr.y); ctx.lineTo(pr.x - 6, pr.y); ctx.moveTo(pr.x + 6, pr.y); ctx.lineTo(pr.x + 18, pr.y); ctx.stroke(); if (p.cd > 0) { ctx.strokeStyle = '#9fe8ff'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.cd / (p.def.reload * b.mods.reload))); ctx.stroke(); } }
    // top: tickets and capture points
    const bw = Math.min(520, V.w * 0.45), bx = V.w / 2 - bw / 2;
    ctx.fillStyle = 'rgba(20,16,10,0.7)'; D.ui.rr(bx - 10, 10, bw + 20, 58, 10); ctx.fill();
    const k0 = Math.max(0, b.tickets[0] / b.def.tickets), k1 = Math.max(0, b.tickets[1] / b.def.tickets);
    ctx.fillStyle = '#5ae8d0'; ctx.fillRect(bx, 20, (bw / 2 - 40) * k0, 10);
    ctx.fillStyle = '#ff8a4a'; ctx.fillRect(bx + bw - (bw / 2 - 40) * k1, 20, (bw / 2 - 40) * k1, 10);
    D.ui.txt(`${Math.ceil(b.tickets[0])}`, bx, 44, 13, '#5ae8d0', 'left', D.util.FONT_U, 800);
    D.ui.txt(`${Math.ceil(b.tickets[1])}`, bx + bw, 44, 13, '#ff8a4a', 'right', D.util.FONT_U, 800);
    b.caps.forEach((c, i) => { const x = V.w / 2 - 30 + i * 30; ctx.fillStyle = c <= -0.99 ? '#5ae8d0' : c >= 0.99 ? '#ff8a4a' : '#d8d0c0'; ctx.beginPath(); ctx.arc(x, 36, 11, 0, Math.PI * 2); ctx.fill(); D.ui.txt('ABC'[i], x, 37, 11, '#1a1410', 'center', D.util.FONT_U, 800); });
    D.ui.txt(b.def.name, V.w / 2, 60, 11, 'rgba(232,220,192,0.7)', 'center', D.util.FONT_U, 600);
    // bottom-left: the Maus
    ctx.fillStyle = 'rgba(20,16,10,0.7)'; D.ui.rr(14, V.h - 96, 300, 82, 12); ctx.fill();
    D.ui.txt('THE MAUS', 30, V.h - 78, 12, '#e8dcc0', 'left', D.util.FONT_U, 800);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(30, V.h - 66, 268, 10); ctx.fillStyle = p.hp / p.maxHp > 0.35 ? '#9fe8a0' : '#ff6a5a'; ctx.fillRect(30, V.h - 66, 268 * (p.hp / p.maxHp), 10);
    D.ui.txt(`lives ${b.lives}   kills ${b.kills}${p.tracks > 0 ? '   TRACKS!' : ''}${p.jam > 0 ? '   TURRET!' : ''}`, 30, V.h - 40, 12, '#e8dcc0', 'left', D.util.FONT_U, 700);
    if (!p.alive && p.respawn > 0) D.ui.txt(`Bailing water… back in ${Math.ceil(p.respawn)}`, V.w / 2, V.h / 2, 24, '#ffd8a0', 'center', D.util.FONT_T, 800);
    // abilities (clickable)
    const ab: [string, string, number, number, () => void][] = [
      ['1', 'Pearl shell', b.pearlCd, 9, () => { if (aim) b.pearlShell(aim); }],
      ['2', 'Bilge pump', b.pumpCd, 30, () => b.pump()],
      ['3', 'Steam', b.steamCd, 18, () => b.steam()],
      ['Q', b.plane ? 'Plane: back' : 'Paper plane', b.plane ? 0 : b.planeCd, PLANE_CD, () => { if (b.plane) b.plane.t = 0; else b.launchPlane(); }],
    ];
    ab.forEach(([key, name, cd, max, fn], i) => {
      const x = V.w - 4 * 112 - 10 + i * 112, y = V.h - 80;
      if (D.ui.button(x, y, 104, 62, `${name}`, { size: 12.5, disabled: cd > 0 })) fn();
      D.ui.txt(cd > 0 ? `${Math.ceil(cd)}s` : key, x + 52, y + 50, 11, '#e8dcc0', 'center', D.util.FONT_U, 700, 0.8);
      if (cd > 0) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; D.ui.rr(x, y, 104 * (cd / max), 62, 10); ctx.fill(); }
    });
    if (b.plane) { D.ui.txt(`PAPER PLANE  ·  ${Math.ceil(b.plane.t)}s  ·  bombs ${b.plane.bombs}  ·  ${'♥'.repeat(Math.max(0, b.plane.hp))}`, V.w / 2, 96, 16, '#fffdf6', 'center', D.util.FONT_U, 800); D.ui.txt('point to steer · click to drop a bomb · Q to come back', V.w / 2, 118, 12, 'rgba(255,253,246,0.75)', 'center', D.util.FONT_U, 600); }
    // minimap
    const mm = 120, mx0 = V.w - mm - 16, my0 = 80;
    ctx.fillStyle = 'rgba(20,16,10,0.6)'; ctx.fillRect(mx0, my0, mm, mm);
    const toM = (x: number, z: number) => ({ x: mx0 + ((x + FIELD) / (FIELD * 2)) * mm, y: my0 + mm - ((z + FIELD) / (FIELD * 2)) * mm });
    POINTS.forEach(([x, z], i) => { const q = toM(x, z); ctx.strokeStyle = b.caps[i] <= -0.99 ? '#5ae8d0' : b.caps[i] >= 0.99 ? '#ff8a4a' : '#d8d0c0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q.x, q.y, 6, 0, Math.PI * 2); ctx.stroke(); });
    for (const tk of b.tanks) { if (!tk.alive) continue; const q = toM(tk.x, tk.z); ctx.fillStyle = tk.player ? '#ffffff' : tk.team === 0 ? '#5ae8d0' : '#ff8a4a'; ctx.fillRect(q.x - (tk.player ? 3 : 2), q.y - (tk.player ? 3 : 2), tk.player ? 6 : 4, tk.player ? 6 : 4); }
    if (b.plane) { const q = toM(b.plane.x, b.plane.z); ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, Math.PI * 2); ctx.fill(); }
    // fire on click (anywhere that isn't a button)
    for (const c of D.Input.clicks.splice(0)) { void c; if (b.plane) b.bomb(); else b.fire(); }
    if (D.hit('pause')) { b.state = 'lost'; endBattle(); }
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
      if (mode === 'battle' && battle && view) { view.render(battle, t, aim); battleHud(); return; }
      if (mode === 'results' && result) resultsCard(); else camp();
      if (dlg) dialogueBox();
    },
    exit(): RealmResult { showGL(false); battle = null; view?.dispose(); view = null; dlg = null; return { data: { light: ironLight(s.iron) } }; },
    debug: null,
  };
  realm.debug = {
    get mode() { return mode; }, get battle() { return battle; }, get dlg() { return dlg; }, get result() { return result; }, get view() { return view; },
    startBattle, goHome, set bot(v: boolean) { bot = v; }, get queue() { return queue; },
    /** run the battle with the bot pilot, without drawing (for tests) */
    fastForward(sec: number) { const b = battle; if (!b) return; for (let k = 0; k < sec * 30 && b.state === 'play'; k++) { botPilot(b, 1 / 30); b.step(1 / 30); } if (b.state !== 'play') endBattle(); },
  };
  return realm;
}

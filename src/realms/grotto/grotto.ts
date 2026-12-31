// World 4: the Still Grotto (spec 2.9). A calm, bioluminescent cave where you are a small ancient turtle-like
// creature tending a pearl bed. Click to make glow; buy helpers; catch golden pearls; evolve; sleep the Long Sleep.
// The Grotto keeps working while you're elsewhere, and (at half speed, up to 12 hours) while the game is closed.
import { perk } from '../../systems/account';
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { GameState } from '../../state/gamestate';
import { CHARS, relName } from '../../story/characters';
import { CHAPTER4, DREAMS } from '../../story/chapter4';
import { CHAPTER6, rootsScene } from '../../story/chapter6';
import { DialogueRunner, applyEffects, resolve, questName } from '../../story/dialogue';
import { typeText } from './own/nexus-ui';
import { LAMPS } from '../../systems/light';
import { ODYSSEY_MOODS } from '../../engine/music';
import {
  HELPERS, CLICK_UPS, FORMS, ACHIEVEMENTS, helperCost, perSecond, perClick, click, buyHelper, buyUp, upAvailable, formOf, catchGolden, goldenInterval,
  sellQuote, sell, mossFor, longSleep, grottoLight, fmtBig, totalHelpers, OFFLINE_CAP_H, weather, moodOf,
} from '../../systems/grotto';
import { glowTide, guestMood, LIKES } from '../../refraction/rules';
import { on } from '../../refraction/mutators';
import { drawTurtle, drawPearlBed } from './art';
import { LORE_BY_ID } from '../../lore/entries';

type Tab = 'helpers' | 'ups' | 'basin';
export interface SleptSummary { secs: number; glow: number; capped: boolean; dream: string | null }

export function grottoRealm(game: Game): Realm {
  const D = game.deep;
  let s: GameState = game.state;
  let t = 0, squash = 0, tab: Tab = 'helpers', showAch = false;
  let dlg: DialogueRunner | null = null, reported = 0;
  const queue: string[] = [];
  let slept: SleptSummary | null = null;
  const pops: { x: number; y: number; t: number; text: string; col: string }[] = [];
  const motes: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [];
  let golden: { x: number; y: number; t: number } | null = null;
  let goldenIn = 40;
  let combo = 0, comboT = 0;
  let formSeen = 0;

  const say = (text: string, col = '#9ff8e8') => D.ui.showToast(text, col);
  const g = () => s.grotto;
  function startScene(id: string) { dlg = new DialogueRunner(s, { ...CHAPTER4, ...CHAPTER6 }, id); reported = 0; }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) say(m[reported].text, m[reported].col); }

  // layout
  const L = () => { const V = D.V, pw = Math.min(420, V.w * 0.36); return { pw, px: V.w - pw - 16, bedX: (V.w - pw) * 0.5, bedY: V.h * 0.62, bedR: Math.min(90, V.h * 0.12) }; };

  function onBedClick(x: number, y: number) {
    const a = click(g());
    squash = 1; combo++; comboT = 0.6;
    pops.push({ x: x + (Math.random() - 0.5) * 30, y: y - 20, t: 0, text: '+' + fmtBig(a), col: g().frenzy > 0 ? '#ffe27a' : '#e8fff8' });
    for (let i = 0; i < 6; i++) motes.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 140, t: 0, c: g().frenzy > 0 ? '#ffe27a' : '#9ff8e8' });
    // a soft chime that climbs with a run of clicks, then resolves
    const sc = [0, 2, 4, 7, 9, 12, 14, 16];
    D.audio.tone(D.audio.midi(69 + sc[Math.min(combo - 1, sc.length - 1) % sc.length]), 0.35, 'sine', 0.07, 0, 0, 3000, D.audio.sfxBus);
  }

  function hud() {
    const V = D.V, ctx = D.ctx, G = g(), l = L();
    const ps = perSecond(G);
    D.ui.txt(`${fmtBig(G.glow)} glow`, l.bedX, 46, 38, '#e8fff8', 'center', D.util.FONT_T, 700);
    D.ui.txt(`${fmtBig(ps)} per second${G.frenzy > 0 ? `   ·   GOLDEN ×7  ${Math.ceil(G.frenzy)}s` : ''}`, l.bedX, 80, 15, G.frenzy > 0 ? '#ffe27a' : 'rgba(232,255,248,0.75)', 'center', D.util.FONT_U, 600);
    // the evolution
    const f = formOf(G), next = FORMS[f + 1];
    D.ui.txt(FORMS[f].name, 24, 34, 20, '#c8ffe8', 'left', D.util.FONT_T, 700);
    if (next) {
      const k = Math.min(1, Math.log10(1 + G.ever) / Math.log10(1 + next.at));
      D.ui.rr(24, 48, 200, 8, 4); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
      D.ui.rr(24, 48, 200 * k, 8, 4); ctx.fillStyle = '#9ff8e8'; ctx.fill();
      D.ui.txt(`next: ${next.name} at ${fmtBig(next.at)} glow ever`, 24, 70, 11.5, 'rgba(232,255,248,0.6)', 'left', D.util.FONT_U, 500);
    }
    if (G.moss > 0) D.ui.txt(`moss ${G.moss}  (+${G.moss * 6}% forever)`, 24, 90, 12, '#a8e8a0', 'left', D.util.FONT_U, 600);
    const Lt = grottoLight(G), lamp = LAMPS.find((x) => x.world === 'grotto' && x.n > s.odyssey.lampsLit);
    D.ui.txt(lamp ? `Light ${Lt.toFixed(1)} / ${lamp.need} for Lamp ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][lamp.n]}` : `Light ${Lt.toFixed(1)}`, 24, 110, 12, '#fff1c8', 'left', D.util.FONT_U, 600, 0.8);
    const active = Object.entries(s.odyssey.quests).filter(([, v]) => v === 'active').map(([k]) => k);
    active.slice(0, 2).forEach((q, i) => D.ui.txt(questName(q), l.px - 16, 30 + i * 20, 13, '#fff1c8', 'right', D.util.FONT_U, 600, 0.85));
  }

  const helperName = (id: string) => 'the ' + HELPERS.find((h) => h.id === id)!.name.replace(/^The /, '');
  /** g-guests: how somebody feels about where they've been put */
  function face(x: number, y: number, m: number) {
    const ctx = D.ctx; ctx.fillStyle = m > 0 ? '#ffe28a' : m < 0 ? '#ff9a8a' : '#a8c8c4'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#0a2224';
    for (const d of [-3, 3]) { ctx.beginPath(); ctx.arc(x + d, y - 2, 1.3, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#0a2224'; ctx.lineWidth = 1.5; ctx.beginPath(); if (m > 0) ctx.arc(x, y + 0.5, 4, 0.3, Math.PI - 0.3); else if (m < 0) ctx.arc(x, y + 7, 4, Math.PI + 0.5, -0.5); else { ctx.moveTo(x - 3.5, y + 4); ctx.lineTo(x + 3.5, y + 4); } ctx.stroke();
  }
  /** g-tidal: where the tide is, and whether anything is there to catch it */
  function tideGauge() {
    const l = L(), ctx = D.ctx, k = glowTide(weather.t) / 3, x = l.bedX - 110, y = 108, high = k > 0.34; D.ui.rr(x, y, 220, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); D.ui.rr(x, y, Math.max(10, 220 * k), 10, 5); ctx.fillStyle = high ? '#ffe27a' : '#6fc8d8'; ctx.fill();
    ctx.fillStyle = '#fff1c8'; ctx.fillRect(x + 220 * 0.333, y - 3, 1.5, 16);
    D.ui.txt(!high ? 'The tide of glow is out' : weather.open ? 'High tide, and the Basin is open' : 'High tide. Open the Basin to catch it', l.bedX, y + 28, 13, high ? '#ffe27a' : 'rgba(232,255,248,0.6)', 'center', D.util.FONT_U, 600);
  }
  /** g-snow, falling past everything */
  function snow(sw: number) {
    const ctx = D.ctx, V = D.V, still = s.settings.reducedMotion; ctx.fillStyle = 'rgba(240,250,255,0.8)';
    for (let i = 0; i < 90; i++) { const sp = 18 + (i * 13) % 26, x = ((i * 137.5 + (still ? 0 : Math.sin(t * 0.5 + i) * 18)) % sw + sw) % sw, y = 70 + ((i * 71 + (still ? 0 : t * sp)) % (V.h * 0.78 - 70)); ctx.globalAlpha = 0.3 + (i % 5) * 0.12; ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.8, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 0.85; ctx.fillStyle = '#dcecf4'; ctx.beginPath(); ctx.moveTo(0, V.h); for (let x = 0; x <= sw; x += 24) ctx.lineTo(x, V.h - 11 + Math.sin(x * 0.021) * 5 + Math.sin(x * 0.053) * 3); ctx.lineTo(sw, V.h - 8); ctx.lineTo(sw, V.h); ctx.fill(); ctx.globalAlpha = 1;
  }

  function shop() {
    const V = D.V, ctx = D.ctx, G = g(), l = L();
    D.ui.rr(l.px, 16, l.pw, V.h - 32, 20); ctx.fillStyle = 'rgba(8,30,32,0.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(159,248,232,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    // tabs
    const tabs: [Tab, string][] = [['helpers', 'Helpers'], ['ups', 'Upgrades'], ['basin', 'Basin & Sleep']];
    const tw = (l.pw - 32) / 3;
    tabs.forEach(([id, name], i) => {
      const x = l.px + 16 + i * tw, on = tab === id;
      D.ui.rr(x, 28, tw - 6, 34, 17); ctx.fillStyle = on ? 'rgba(159,248,232,0.28)' : 'rgba(159,248,232,0.08)'; ctx.fill();
      D.ui.txt(name, x + (tw - 6) / 2, 45, 13, on ? '#e8fff8' : 'rgba(232,255,248,0.65)', 'center', D.util.FONT_U, 700);
      if (D.clickIn(x, 28, tw - 6, 34)) { tab = id; D.audio.SFX.click(); }
    });
    let y = 76;
    const rowH = Math.min(70, (V.h - 120) / 7.2);
    if (tab === 'helpers') {
      for (const h of HELPERS) {
        const owned = G.helpers[h.id] || 0, cost = helperCost(h.id, owned);
        const seen = owned > 0 || G.ever >= h.base * 0.4;
        const can = G.glow >= cost, hov = D.hover(l.px + 12, y, l.pw - 24, rowH - 6);
        D.ui.rr(l.px + 12, y, l.pw - 24, rowH - 6, 12); ctx.fillStyle = !seen ? 'rgba(255,255,255,0.03)' : can ? (hov ? 'rgba(159,248,232,0.22)' : 'rgba(159,248,232,0.12)') : 'rgba(255,255,255,0.05)'; ctx.fill();
        if (!seen) { D.ui.txt('???', l.px + 28, y + rowH / 2 - 3, 15, 'rgba(232,255,248,0.3)', 'left', D.util.FONT_U, 700); y += rowH; continue; }
        D.ui.txt(h.name, l.px + 28, y + 20, 15, can ? '#e8fff8' : 'rgba(232,255,248,0.55)', 'left', D.util.FONT_U, 700);
        D.ui.txt(`${fmtBig(cost)} glow  ·  +${fmtBig(h.rate * moodOf(G, h.id) * (G.ups.includes('patience') ? 1.5 : 1))}/s each${on(s, 'g-snow') && h.id === 'moss' ? ', asleep' : on(s, 'g-snow') && h.id === 'shrimp' ? ', skating' : ''}`, l.px + 28, y + 40, 11.5, can ? '#9ff8e8' : 'rgba(159,248,232,0.45)', 'left', D.util.FONT_U, 600);
        D.ui.txt(`${owned}`, l.px + l.pw - 34, y + rowH / 2 - 3, 24, 'rgba(232,255,248,0.7)', 'right', D.util.FONT_T, 700);
        if (D.clickIn(l.px + 12, y, l.pw - 24, rowH - 6)) {
          if (buyHelper(G, h.id)) { D.audio.SFX.buy(); game.markDirty(); } else D.audio.SFX.nope?.();
        }
        if (on(s, 'g-guests') && owned) { const m = guestMood(G.helpers, h.id); face(l.px + l.pw - 34 - 14 - String(owned).length * 15, y + rowH / 2 - 3, m > 1.05 ? 1 : m < 0.95 ? -1 : 0); }
        if (hov) D.ui.wrap(on(s, 'g-guests') ? `${h.desc} Works better beside ${helperName(LIKES[h.id][0])}. Can’t stand ${helperName(LIKES[h.id][1])}.` : h.desc, l.bedX, l.bedY + l.bedR + 40, (V.w - l.pw) * 0.8, 13, 'rgba(232,255,248,0.75)', 1.3, 'center');
        y += rowH;
      }
    } else if (tab === 'ups') {
      const list = CLICK_UPS.filter((u) => !G.ups.includes(u.id));
      if (!list.length) D.ui.txt('Everything learned, for now.', l.px + 28, y + 20, 14, 'rgba(232,255,248,0.6)', 'left', D.util.FONT_U, 600);
      for (const u of list) {
        const av = upAvailable(G, u), can = av && G.glow >= u.cost;
        D.ui.rr(l.px + 12, y, l.pw - 24, rowH - 6, 12); ctx.fillStyle = can ? 'rgba(255,226,122,0.16)' : 'rgba(255,255,255,0.05)'; ctx.fill();
        D.ui.txt(av ? u.name : '(not yet)', l.px + 28, y + 20, 15, can ? '#fff1c8' : 'rgba(232,255,248,0.5)', 'left', D.util.FONT_U, 700);
        D.ui.wrap(av ? `${u.desc}  ·  ${fmtBig(u.cost)} glow` : 'Keep tending. It will come.', l.px + 28, y + 40, l.pw - 60, 11.5, 'rgba(232,255,248,0.6)', 1.25);
        if (av && D.clickIn(l.px + 12, y, l.pw - 24, rowH - 6)) { if (buyUp(G, u.id)) { D.audio.SFX.buy(); say(u.name, '#ffe27a'); game.markDirty(); } else D.audio.SFX.nope?.(); }
        y += rowH;
      }
    } else {
      // the Basin
      D.ui.txt('The Basin', l.px + 28, y + 10, 18, '#e8fff8', 'left', D.util.FONT_T, 700);
      y = D.ui.wrap('Pour glow into the Basin and it settles into pearls, for every world. The more you pour, the less each drop is worth.', l.px + 28, y + 34, l.pw - 56, 12, 'rgba(232,255,248,0.65)', 1.35) + 6;
      for (const frac of [0.1, 0.5, 1]) {
        const amt = Math.floor(G.glow * frac), q = Math.round(perk(s, 'tending', sellQuote(G, amt)));
        if (D.ui.button(l.px + 28, y, l.pw - 56, 40, `Pour ${frac === 1 ? 'all' : Math.round(frac * 100) + '%'} (${fmtBig(amt)}) → ${q} pearl${q === 1 ? '' : 's'}`, { disabled: q < 1, size: 13 })) {
          const p = sell(G, s, amt); say(`+${p} pearls`, '#fff4d6'); D.audio.SFX.bigpearl?.(); game.markDirty();
        }
        y += 48;
      }
      D.ui.txt(`pearls: ${Math.floor(s.deep.pearls)}`, l.px + 28, y + 8, 13, '#fff4d6', 'left', D.util.FONT_U, 700);
      y += 40;
      // the Long Sleep
      D.ui.txt('The Long Sleep', l.px + 28, y, 18, '#e8fff8', 'left', D.util.FONT_T, 700);
      const m = mossFor(G);
      y = D.ui.wrap(`Give this age back to the moss. Glow, helpers and most upgrades are gone; your evolution stays, and every moss adds 6% to all glow, forever. Moss now: ${m} (more with every million).`, l.px + 28, y + 24, l.pw - 56, 12, 'rgba(232,255,248,0.65)', 1.35) + 2;
      if (D.ui.button(l.px + 28, y + 14, l.pw - 56, 44, m >= 1 ? `Sleep the Long Sleep (+${m} moss)` : 'Not yet (1 moss at a million glow this age)', { disabled: m < 1, primary: m >= 1, size: 14 })) {
        startScene('gardener_sleep'); pendingSleep = true;
      }
    }
  }
  let pendingSleep = false;

  function sleptCard() {
    const V = D.V, ctx = D.ctx, sm = slept!;
    ctx.fillStyle = 'rgba(2,14,16,0.6)'; ctx.fillRect(0, 0, V.w, V.h);
    const w = Math.min(620, V.w - 40), h = sm.dream ? 330 : 230, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
    D.ui.rr(x, y, w, h, 24); ctx.fillStyle = 'rgba(10,40,42,0.96)'; ctx.fill(); ctx.strokeStyle = 'rgba(159,248,232,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    D.ui.txt('While you slept…', V.w / 2, y + 48, 30, '#e8fff8', 'center', D.util.FONT_T, 700);
    const hrs = Math.floor(sm.secs / 3600), mins = Math.floor((sm.secs % 3600) / 60);
    D.ui.txt(`${hrs ? hrs + 'h ' : ''}${mins}m away${sm.capped ? ` (the Grotto keeps ${OFFLINE_CAP_H} hours at most)` : ''}`, V.w / 2, y + 84, 14, 'rgba(232,255,248,0.7)', 'center', D.util.FONT_U, 600);
    D.ui.txt(`+${fmtBig(sm.glow)} glow`, V.w / 2, y + 128, 34, '#9ff8e8', 'center', D.util.FONT_T, 700);
    if (sm.dream) {
      D.ui.txt('and you dreamt:', V.w / 2, y + 170, 13, 'rgba(232,255,248,0.6)', 'center', D.util.FONT_U, 600);
      D.ui.txt(LORE_BY_ID[sm.dream]?.title ?? sm.dream, V.w / 2, y + 200, 20, '#c8b8ff', 'center', D.util.FONT_T, 700);
      D.ui.txt('(it is in the Archive)', V.w / 2, y + 226, 12, 'rgba(200,184,255,0.6)', 'center', D.util.FONT_U, 500);
    }
    D.ui.txt('click to wake', V.w / 2, y + h - 30, 13, `rgba(232,255,248,${0.5 + 0.3 * Math.sin(t * 3)})`, 'center', D.util.FONT_U, 600);
    if (D.Input.clicks.length || D.hit('confirm') || D.hit('pause')) { D.Input.clicks.length = 0; slept = null; }
  }

  function dialogueBox() {
    const d = dlg!, V = D.V, ctx = D.ctx;
    if (d.choosing) {
      const ch = d.choices(), cw = Math.min(700, V.w - 80);
      ch.forEach((c, i) => { const y = V.h - 30 - (ch.length - i) * 62; if (D.ui.button(V.w / 2 - cw / 2, y, cw, 52, `${i + 1}.  ${resolve(c.t, d.ctx)}`, { size: 16 }) || D.Input.pressed['Digit' + (i + 1)]) { d.choose(i); flush(); if (d.done) closeDlg(); } });
      return;
    }
    const line = d.line; if (!line) { closeDlg(); return; }
    const bw = Math.min(980, V.w - 60), bh = 150, bx = V.w / 2 - bw / 2, by = V.h - bh - 14;
    D.ui.rr(bx, by, bw, bh, 22); ctx.fillStyle = 'rgba(8,32,34,0.94)'; ctx.fill(); ctx.strokeStyle = 'rgba(159,248,232,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    const sp = line.s; let tx = bx + 30, tw = bw - 60;
    if (sp !== 'narr' && sp !== 'sys') {
      ctx.save(); ctx.beginPath(); ctx.rect(bx + 10, by + 6, 150, bh - 12); ctx.clip();
      drawTurtle(D, bx + 70, by + 120, { t, scale: 1.4, gardener: sp === 'gardener', form: formOf(g()), talk: d.shown < d.text().length ? 1 : 0 });
      ctx.restore();
      tx = bx + 176; tw = bw - 206;
      const nm = sp === 'you' ? (s.odyssey.name || 'You') : CHARS[sp]?.name ?? sp;
      D.ui.txt(nm, tx, by + 28, 19, CHARS[sp]?.color ?? '#9ff8e8', 'left', D.util.FONT_T, 700);
      if (CHARS[sp]) { ctx.font = `700 19px ${D.util.FONT_T}`; D.ui.txt(relName(s, sp as never), tx + ctx.measureText(nm).width + 12, by + 29, 11, 'rgba(232,255,248,0.45)', 'left', D.util.FONT_U, 600); }
    }
    const txt = d.text();
    if (sp === 'narr') typeText(D, txt, tx, by + 34, tw, 18, '#dff4ee', d.shown, D.util.FONT_U, 400, 1.45);
    else if (sp === 'sys') typeText(D, txt, tx, by + 34, tw, 14.5, '#9fe0c0', d.shown, D.util.FONT_U, 500, 1.5);
    else typeText(D, txt, tx, by + 62, tw, 17, '#f0fffa', d.shown, D.util.FONT_U, 500, 1.45);
    if (D.Input.clicks.length || D.Input.pressed['Space'] || D.Input.pressed['Enter'] || D.Input.pressed['KeyE']) { D.Input.clicks.length = 0; d.advance(); flush(); if (d.done) closeDlg(); }
  }
  function closeDlg() {
    flush();
    const id = dlg?.scene.id;
    dlg = null; game.markDirty(); game.save();
    if (id === 'roots_wake' || id === 'roots_who') { const r = rootsScene(s); if (r) queue.push(r); } // you had slept already
    if (id === 'gardener_sleep' && pendingSleep) {
      pendingSleep = false;
      const m = longSleep(g());
      if (m) { say(`You sleep. The moss remembers. +${m} moss`, '#a8e8a0'); D.audio.SFX.evolve?.(); s.portrait.history.push('#7ad08a'); const r = rootsScene(s); if (r) queue.push(r); }
    }
  }

  function goUp() {
    game.travel('nexus3d', undefined, { kind: 'bloom', fromCol: '#0a3a3a', toCol: '#3a2a4a', world: 'nexus', label: 'The Nexus', dur: 3.0, forms: ['shell', 'diver'], rim: '#7fffe0' });
  }

  const realm: Realm & { debug: unknown } = {
    id: 'grotto', dim: '2d', world: 'grotto',
    enter(state, _from, data) {
      s = state; t = 0; dlg = null; showAch = false;
      document.title = 'Deepmaw: Odyssey — the Still Grotto';
      D.audio.musicSet(ODYSSEY_MOODS.grotto);
      formSeen = formOf(g());
      if (data && data.slept) slept = data.slept as SleptSummary;
      if (!g().arrived) { g().arrived = true; g().lastTick = Date.now(); queue.push('grotto_arrive'); }
      else { const r = rootsScene(s); if (r && !queue.includes(r)) queue.push(r); }
      s.odyssey.chapter = Math.max(s.odyssey.chapter, 4);
    },
    update(dt) {
      weather.here = true; weather.open = tab === 'basin'; t += dt; squash = Math.max(0, squash - dt * 5);
      if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
      for (const p of pops) { p.t += dt; p.y -= 50 * dt; }
      while (pops.length && pops[0].t > 1) pops.shift();
      for (const m of motes) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 40 * dt; }
      while (motes.length && motes[0].t > 1.4) motes.shift();
      if (motes.length > 300) motes.splice(0, motes.length - 300);
      if (dlg) { dlg.tick(dt); flush(); }
      // golden pearls
      if (!golden) { goldenIn -= dt; if (goldenIn <= 0) { golden = { x: -40, y: D.V.h * (0.2 + Math.random() * 0.35), t: 0 }; D.audio.SFX.relic?.(); } }
      else { golden.t += dt; golden.x += 70 * dt; if (golden.x > (D.V.w - L().pw) + 40) { golden = null; goldenIn = goldenInterval(g(), Math.random()); } }
      // the evolution
      const f = formOf(g());
      if (f > formSeen) { formSeen = f; say(`You have become: ${FORMS[f].name}`, '#c8ffe8'); D.audio.SFX.evolve?.(); s.portrait.history.push('#9ff8e8'); queue.push('gardener_form'); }
      if (!dlg && !slept && queue.length && t > 1.2) startScene(queue.shift()!);
    },
    render() {
      const V = D.V, ctx = D.ctx, G = g(), l = L();
      D.setView();
      // while somebody speaks (or the night's card is up) a click is theirs: it must not also buy a helper or leave by the well
      const held = dlg || slept ? D.Input.clicks.splice(0) : [];
      // the cave
      ctx.fillStyle = D.ui.grad(0, 0, 0, V.h, [[0, '#04161a'], [0.55, '#0a2a2c'], [1, '#06181a']]); ctx.fillRect(0, 0, V.w, V.h);
      const sw = V.w - l.pw;
      // ceiling and glowworms (one per worm owned, up to 60)
      ctx.fillStyle = '#031012'; ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= sw + 40; x += 40) ctx.lineTo(x, 60 + Math.sin(x * 0.03) * 24 + (x % 80 ? 10 : 0)); ctx.lineTo(sw + 40, 0); ctx.fill();
      const worms = Math.min(60, G.helpers.worm || 0);
      for (let i = 0; i < worms; i++) { const x = 30 + ((i * 97) % Math.max(60, sw - 60)), len = 30 + (i * 37) % 70; ctx.strokeStyle = 'rgba(160,255,230,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 60 + len); ctx.stroke(); D.ui.glow(x, 62 + len, 7, '#9ff8e8', 0.6 + 0.3 * Math.sin(t * 2 + i)); }
      // distant glowing mushrooms and the pool
      for (let i = 0; i < 14; i++) { const x = (i * 131) % sw, h = 20 + (i * 17) % 40, y = V.h * 0.78 - (i % 3) * 8; ctx.fillStyle = 'rgba(40,90,90,0.8)'; ctx.fillRect(x - 2, y - h, 4, h); D.ui.glow(x, y - h, 16, i % 2 ? '#9ff8e8' : '#c8a8ff', 0.4); ctx.fillStyle = i % 2 ? '#7ae8d8' : '#b898f0'; ctx.beginPath(); ctx.ellipse(x, y - h, 12, 6, 0, Math.PI, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(40,120,120,0.35)'; ctx.beginPath(); ctx.ellipse(l.bedX, V.h * 0.8, sw * 0.42, 40, 0, 0, Math.PI * 2); ctx.fill();
      // moss beds (one tuft each, up to 40)
      for (let i = 0; i < Math.min(40, G.helpers.moss || 0); i++) { const x = 20 + (i * 71) % (sw - 40), y = V.h * 0.84 + (i % 4) * 10; ctx.fillStyle = 'rgba(120,220,120,0.7)'; ctx.beginPath(); ctx.ellipse(x, y, 16, 6, 0, 0, Math.PI * 2); ctx.fill(); D.ui.glow(x, y, 12, '#a8ff9a', 0.3); }
      // coral lamps along the back wall
      for (let i = 0; i < Math.min(16, G.helpers.coral || 0); i++) { const x = 40 + (i * 113) % (sw - 80), y = V.h * 0.7; ctx.strokeStyle = '#ff9aa8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 30); ctx.lineTo(x - 8, y - 42); ctx.moveTo(x, y - 22); ctx.lineTo(x + 9, y - 36); ctx.stroke(); D.ui.glow(x, y - 36, 20, '#ffb0b8', 0.5); }
      // the jelly choir, drifting
      for (let i = 0; i < Math.min(12, G.helpers.choir || 0); i++) { const x = (sw * 0.15 + i * 57 + Math.sin(t * 0.3 + i) * 30) % sw, y = 140 + (i * 41) % 120 + Math.sin(t + i) * 8; D.ui.glow(x, y, 18, '#c8a8ff', 0.5); ctx.fillStyle = 'rgba(200,170,255,0.7)'; ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, Math.PI * 2); ctx.fill(); }
      // the temple silhouette and the Leviathan's breath
      if (G.helpers.temple) { ctx.fillStyle = 'rgba(160,220,210,0.12)'; ctx.beginPath(); ctx.moveTo(sw * 0.75, V.h * 0.72); ctx.lineTo(sw * 0.82, V.h * 0.42); ctx.lineTo(sw * 0.89, V.h * 0.72); ctx.fill(); }
      if (G.helpers.breath) for (let i = 0; i < 8; i++) { const y = V.h - ((t * 40 + i * 70) % V.h); ctx.strokeStyle = 'rgba(200,255,250,0.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sw * 0.1 + i * 9, y, 4 + i % 3, 0, Math.PI * 2); ctx.stroke(); }
      // lantern shrimp swimming loops
      for (let i = 0; i < Math.min(24, G.helpers.shrimp || 0); i++) { const a = t * (0.4 + (i % 5) * 0.07) + i; const x = l.bedX + Math.cos(a) * (120 + (i % 4) * 30), y = l.bedY - 120 + Math.sin(a * 1.3) * 50; D.ui.glow(x, y, 10, '#ffe0a0', 0.6); ctx.fillStyle = '#ffb08a'; ctx.beginPath(); ctx.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2); ctx.fill(); }
      if (on(s, 'z-onecolour')) { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, sw, V.h); ctx.globalCompositeOperation = 'source-over'; }
      if (on(s, 'g-snow')) snow(sw);
      // the pearl bed, the Gardener, and you
      drawPearlBed(D, l.bedX, l.bedY, l.bedR, t, squash, G.frenzy > 0);
      const gx = Math.max(90, l.bedX - l.bedR * 2.6), gy = l.bedY + l.bedR * 0.55;
      drawTurtle(D, gx, gy, { t, scale: 1.25, gardener: true, talk: dlg?.line?.s === 'gardener' ? 1 : 0 });
      drawTurtle(D, l.bedX + l.bedR * 2.1, l.bedY + l.bedR * 0.55, { t, scale: 1.1, face: -1, form: formOf(G), bob: Math.abs(Math.sin(t * 2)) * (squash > 0.3 ? 4 : 0) });
      if (!s.rel.gardener.met && !dlg) D.ui.glow(gx, gy - 80, 14, '#ffe28a', 0.5 + 0.4 * Math.sin(t * 4));
      // golden pearl
      if (golden) { const gy2 = golden.y + Math.sin(golden.t * 2) * 14; D.ui.glow(golden.x, gy2, 40, '#ffe27a', 0.8); D.ui.drawPearl(golden.x, gy2, 14, true); }
      // motes and pops
      for (const m of motes) { ctx.globalAlpha = Math.max(0, 1 - m.t / 1.4); ctx.fillStyle = m.c; ctx.beginPath(); ctx.arc(m.x, m.y, 2.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      for (const p of pops) D.ui.txt(p.text, p.x, p.y, 18, p.col, 'center', D.util.FONT_U, 800, 1 - p.t);
      hud(); if (on(s, 'g-tidal')) tideGauge();
      shop();
      // bottom-left buttons
      if (!dlg && D.ui.button(16, V.h - 60, 150, 44, 'Up the Well', { size: 14 })) { goUp(); return; }
      if (!dlg && D.ui.button(176, V.h - 60, 170, 44, `Achievements ${G.ach.length}/${ACHIEVEMENTS.length}`, { size: 13 })) showAch = !showAch;
      if (showAch) {
        const w = Math.min(520, sw - 40), x = (sw - w) / 2, y = 120, h = 30 + ACHIEVEMENTS.length * 24;
        D.ui.rr(x, y, w, h, 16); ctx.fillStyle = 'rgba(8,30,32,0.95)'; ctx.fill();
        ACHIEVEMENTS.forEach((a, i) => D.ui.txt(`${G.ach.includes(a.id) ? '✦' : '·'}  ${G.ach.includes(a.id) ? a.name : '???'}`, x + 24, y + 26 + i * 24, 14, G.ach.includes(a.id) ? '#fff1c8' : 'rgba(232,255,248,0.35)', 'left', D.util.FONT_U, 600));
        if (D.Input.clicks.length) { D.Input.clicks.length = 0; showAch = false; }
      }
      if (held.length) D.Input.clicks.push(...held);
      if (slept) { sleptCard(); return; }
      if (dlg) { dialogueBox(); return; }
      // input
      if (D.hit('pause')) { goUp(); return; }
      if (D.hit('confirm')) onBedClick(l.bedX, l.bedY - l.bedR * 0.4);
      for (const c of D.Input.clicks.splice(0)) {
        if (golden && Math.hypot(c.x - golden.x, c.y - golden.y) < 40) {
          const r = catchGolden(G, Math.random()); golden = null; goldenIn = goldenInterval(G, Math.random());
          say(r.kind === 'frenzy' ? 'Golden pearl! Everything glows seven times brighter for 30 seconds' : `Golden pearl! +${fmtBig(r.amt)} glow`, '#ffe27a'); D.audio.SFX.bigpearl?.();
          continue;
        }
        if (Math.hypot(c.x - l.bedX, (c.y - (l.bedY - l.bedR * 0.3)) * 1.3) < l.bedR * 1.35) { onBedClick(c.x, c.y); continue; }
        if (Math.abs(c.x - gx) < 50 && c.y > gy - 70 && c.y < gy + 10) {
          if (!s.rel.gardener.met) startScene('grotto_arrive');
          else { s.odyssey.flags.riddle = ((s.odyssey.flags.riddle as number) || 0) + 1; startScene('gardener_idle'); }
        }
      }
      void perClick; void applyEffects;
    },
    exit(): RealmResult { dlg = null; slept = null; g().lastTick = Date.now(); return { data: { light: grottoLight(g()) } }; },
    debug: null,
  };
  realm.debug = {
    get slept() { return slept; }, get dlg() { return dlg; }, get tab() { return tab; }, set tab(v: Tab) { tab = v; },
    spawnGolden() { golden = { x: 200, y: 200, t: 0 }; }, get golden() { return golden; }, layout: L, startScene, goUp,
  };
  return realm;
}

/** Dream selection for the "While you slept…" card: a new dream if there's one left, otherwise sometimes an old one. */
export function pickDream(s: GameState, r: number): string | null {
  const left = DREAMS.filter((d) => !s.grotto.dreams.includes(d));
  if (left.length) return left[Math.floor(r * left.length)];
  return r < 0.3 ? DREAMS[Math.floor(r / 0.3 * DREAMS.length)] : null;
}
export { totalHelpers };

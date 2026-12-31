// The Wardrobe (your real Diver stands beside the card, wearing what you pick), the Collections, and the Post Office.
import type { DeepAPI } from '../deep/types';
import type { Game } from '../../engine/game';
import type { GameState } from '../../state/gamestate';
import { COSMETIC, COSMETICS, MAX_MARKS, SLOTS, buy, has, openLetter, sealLetter, wear, type Slot } from '../../systems/wardrobe';
import { GROUPS, LADDERS, ROMAN_R, RUNGS, earned } from '../../systems/collections';
import { FONT_G, FONT_M } from './ui';

const PARCH = '#f1e6d0', DIM = 'rgba(241,230,208,0.62)', GOLD = '#ffe28a', SEA = '#9fe0c0';
const marks = (n: number) => `${n} Tide Mark${n === 1 ? '' : 's'}`;
let picked: string | null = null;

/** returns true when what the Diver wears has changed */
export function wardrobePanel(D: DeepAPI, s: GameState, x: number, y: number, w: number, h: number): boolean {
  const ctx = D.ctx, I = D.Input; let changed = false;
  D.ui.txt('The Wardrobe', x + 28, y + 42, 30, PARCH, 'left', FONT_G, 700); D.ui.txt(marks(s.wallet.tideMarks), x + w - 28, y + 42, 13, SEA, 'right', FONT_M, 600);
  let yy = y + 82; const cols = 5, gap = 10, cw = (w - 56 - gap * (cols - 1)) / cols, sw = Math.min(46, h * 0.075);
  for (const slot of Object.keys(SLOTS) as Slot[]) {
    D.ui.txt(SLOTS[slot], x + 28, yy, 17, PARCH, 'left', FONT_G, 700); yy += 18;
    COSMETICS.filter((c) => c.slot === slot).forEach((c, i, all) => {
      const cx = x + 28 + (i % cols) * (cw + gap), cy = yy + Math.floor(i / cols) * (sw + 8), own = has(s, c.id), on = s.wardrobe.wear[slot] === c.id && own, over = I.mx >= cx && I.mx <= cx + cw && I.my >= cy && I.my <= cy + sw;
      const g = ctx.createLinearGradient(cx, cy, cx + cw, cy + sw); g.addColorStop(0, c.cols[0]); g.addColorStop(1, c.cols[1] ?? c.cols[0]);
      ctx.globalAlpha = own ? 1 : over ? 0.7 : 0.38; D.ui.rr(cx, cy, cw, sw, 9); ctx.fillStyle = g; ctx.fill(); ctx.globalAlpha = 1;
      ctx.lineWidth = on || picked === c.id ? 3 : 1; ctx.strokeStyle = on ? GOLD : picked === c.id ? PARCH : 'rgba(241,230,208,0.25)'; D.ui.rr(cx, cy, cw, sw, 9); ctx.stroke();
      if (over && I.clicks.length) { if (own) { wear(s, c.id); changed = true; D.audio.SFX.buy(); } else D.audio.SFX.click(); picked = c.id; }
      if (i === all.length - 1) yy += Math.ceil(all.length / cols) * (sw + 8) + 16;
    });
  }
  const c = picked ? COSMETIC[picked] : null, by = y + h - 78;
  if (!c) D.ui.txt('Pick a colour. The bright ones are yours.', x + 28, by - 22, 14, DIM);
  else {
    const own = has(s, c.id); D.ui.txt(c.name, x + 28, by - 40, 20, PARCH, 'left', FONT_G, 700);
    D.ui.txt(own ? (s.wardrobe.wear[c.slot] === c.id ? 'You are wearing this. Pick it again to take it off.' : 'Yours.') : c.need ? `Yours when you reach: ${c.need.text}` : s.wallet.tideMarks < c.cost! ? `Costs ${marks(c.cost!)}. Levels and weekly challenges pay them.` : `Costs ${marks(c.cost!)}.`, x + 28, by - 16, 13, DIM);
    if (!own && c.cost && D.ui.button(x + 28, by, 190, 46, `Buy: ${marks(c.cost)}`, { primary: true, disabled: s.wallet.tideMarks < c.cost, size: 14 }) && buy(s, c.id)) { wear(s, c.id); changed = true; D.audio.SFX.buy(); }
  }
  return changed;
}

let group = 0;
export function collectionsPanel(D: DeepAPI, s: GameState, x: number, y: number, w: number, h: number) {
  const ctx = D.ctx, n = earned(s);
  D.ui.txt('Collections', x + 30, y + 42, 30, PARCH, 'left', FONT_G, 700); D.ui.txt(`${n} of ${RUNGS}`, x + w - 30, y + 42, 14, GOLD, 'right', FONT_M, 600);
  const tw = (w - 60 - 10 * (GROUPS.length - 1)) / GROUPS.length; GROUPS.forEach((g, i) => { if (D.ui.button(x + 30 + i * (tw + 10), y + 70, tw, 38, g, { size: 14, primary: i === group })) group = i; });
  const L = LADDERS.filter((l) => l.group === GROUPS[group]), cw = (w - 90) / 2;
  L.forEach((l, i) => {
    const cx = x + 30 + (i % 2) * (cw + 30), cy = y + 142 + Math.floor(i / 2) * 92, got = s.collections[l.id] || 0, done = got >= l.rungs.length, next = l.rungs[Math.min(got, l.rungs.length - 1)], v = l.get(s), prev = got ? l.rungs[got - 1] : 0;
    D.ui.txt(got ? `${l.name} ${ROMAN_R[got - 1]}` : l.name, cx, cy, 19, got ? PARCH : DIM, 'left', FONT_G, 700);
    D.ui.txt(done ? 'complete' : `${(Math.floor(v * 10) / 10).toLocaleString('en-GB')} / ${next.toLocaleString('en-GB')}`, cx + cw, cy, 12, done ? SEA : DIM, 'right', FONT_M, 500);
    D.ui.txt(l.what, cx, cy + 22, 12.5, DIM);
    // one segment per rung: how far up the ladder, at a glance
    const k = l.rungs.length, gw = (cw - 5 * (k - 1)) / k;
    for (let j = 0; j < k; j++) { const bx = cx + j * (gw + 5), f = j < got ? 1 : j === got ? Math.max(0, Math.min(1, (v - prev) / (next - prev))) : 0; D.ui.rr(bx, cy + 38, gw, 7, 3.5); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill(); if (f > 0.02) { D.ui.rr(bx, cy + 38, Math.max(7, gw * f), 7, 3.5); ctx.fillStyle = f >= 1 ? (done ? SEA : GOLD) : 'rgba(255,226,138,0.55)'; ctx.fill(); } }
  });
}

/** The Post Office: real text boxes, so letters copy and paste properly. */
export function openPostOffice(game: Game) {
  const ov = document.getElementById('overlay')!, S = () => game.state, el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const render = (msg = '', code = '') => {
    const s = S(), own = s.wardrobe.own.map((id) => COSMETIC[id]).filter(Boolean);
    ov.innerHTML = `<div class="box post"><h2>The Post Office</h2>
      <p>Send a friend Tide Marks or something from your Wardrobe. What you seal leaves your save; whoever opens the letter gets it. Each letter opens once per player.</p>
      <div class="pick"><span>Enclose</span><select id="po-item"><option value="">nothing to wear</option>${own.map((c) => `<option value="${c.id}">${c.name} (${SLOTS[c.slot].toLowerCase()})</option>`).join('')}</select></div>
      <div class="pick"><span>Tide Marks</span><input id="po-marks" type="number" min="0" max="${Math.min(MAX_MARKS, s.wallet.tideMarks)}" value="0"><small>of ${s.wallet.tideMarks}</small></div>
      <div class="pick"><span>A few words</span><input id="po-note" type="text" maxlength="140" placeholder="optional"></div>
      <div class="row"><button class="primary" id="po-seal">Seal it</button></div>
      <textarea id="po-code" spellcheck="false" aria-label="Trade Letter" placeholder="Paste a letter here to open it. Sealed letters appear here too."></textarea>
      <div class="row"><button id="po-copy">Copy letter</button><button id="po-open">Open this letter</button><button id="po-close">Close</button></div><div class="msg" id="po-msg" role="status"></div></div>`;
    el<HTMLTextAreaElement>('po-code').value = code; el('po-msg').textContent = msg;
    el('po-seal').onclick = () => { try { const c = sealLetter(S(), { item: el<HTMLSelectElement>('po-item').value || undefined, marks: +el<HTMLInputElement>('po-marks').value, note: el<HTMLInputElement>('po-note').value }, crypto.randomUUID()); game.save(true); render('Sealed. Copy it and send it to someone. If you change your mind, open it yourself.', c); el<HTMLTextAreaElement>('po-code').select(); } catch (e) { el('po-msg').textContent = (e as Error).message; } };
    el('po-copy').onclick = async () => { const t = el<HTMLTextAreaElement>('po-code'); if (!t.value) { el('po-msg').textContent = 'There’s no letter to copy yet.'; return; } t.select(); try { await navigator.clipboard.writeText(t.value); el('po-msg').textContent = 'Copied.'; } catch { document.execCommand?.('copy'); el('po-msg').textContent = 'Selected: press Cmd+C to copy.'; } };
    el('po-open').onclick = () => { try { const r = openLetter(S(), el<HTMLTextAreaElement>('po-code').value); game.save(true); const got = [r.item?.name, r.marks ? marks(r.marks) : ''].filter(Boolean).join(' and '); render(`From ${r.letter.from}: ${got}.${r.letter.note ? ` “${r.letter.note}”` : ''}`); } catch (e) { el('po-msg').textContent = (e as Error).message; } };
    el('po-close').onclick = close;
  };
  const close = () => { ov.classList.remove('on'); ov.innerHTML = ''; ov.onkeydown = null; };
  ov.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } };
  render(); ov.classList.add('on'); el('po-item').focus();
}

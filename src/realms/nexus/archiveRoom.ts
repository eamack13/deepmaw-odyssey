// The Archive, browsed: a shelf at a time, a page at a time, with every citation a way through to the next one. At the foot there's
// a box for asking for a page by the right word (src/lore/stacks.ts), and at fourteen minutes past, a door.
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { LORE, LORE_BY_ID, type LoreEntry } from '../../lore/entries';
import { askFor } from '../../lore/stacks';
import { roomOpen } from '../../systems/pages';
import { typeText, FONT_G, FONT_M } from './ui';

const PARCH = '#f1e6d0', LILAC = '#c8b8ff';
const SHELVES: [string, RegExp][] = [['All', /./], ['The Deep', /^(TAB|MYTH|PRO|HER|SURV|CENSUS)/], ['The city', /^(HYMN|LANE|ROOF|NICHE|WICK|SKETCH|MARKET|HARBOUR|FORM|KEY|LATE|FOUNTAIN|CAL|SAINT|BUR|PAINT|LAMP|BRINE|MORT|GALLERY|COIN|LED|TIDE|KEEP)/], ['The sky', /^(SKY|PAGE|BUOY|WING|GULL|EGG)/], ['Steel', /^(IRON|STEEL|SOUP)/], ['Sleep', /^(DREAM|MOSS|GARDEN)/], ['The fleet', /^(ARM|WAR|FLT)/], ['The small world', /^(SML|PET|GLASS|LTR|CARD)/], ['The loops', /^(LOG|ERA|REF|FACET|DRAWER|ROOM)/]];
export class ArchiveRoom {
  private sel = ''; private shelf = 0; private page = 0; asking = false; private word = ''; private said = ''; private saidT = 0; private back: string[] = [];
  /** where the box is, for the tests */ box = [0, 0]; private s: GameState | null = null; private lastDraw = 0;
  constructor(private open: () => boolean) { addEventListener('keydown', this.key, true); }
  dispose() { removeEventListener('keydown', this.key, true); }
  private key = (e: KeyboardEvent) => {
    if (!this.asking) return; if (!this.open()) { this.asking = false; return; } e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === 'Escape') { this.asking = false; this.word = ''; } else if (e.key === 'Backspace') this.word = this.word.slice(0, -1); else if (e.key === 'Enter') this.ask(); else if (e.key.length === 1 && /[\p{L} ]/u.test(e.key) && this.word.length < 18) this.word += e.key.toUpperCase();
  };
  /** the right word brings the page; and anything else gets an answer too */
  ask() {
    const s = this.s!, q = askFor(this.word), had = s.lore.found; this.asking = false; this.saidT = 6; if (!this.word.trim()) { this.said = ''; return; }
    if (q && had.includes(q.page)) this.said = 'You’ve had that one. It says that you were very polite.'; else if (q && !had.includes(q.from)) this.said = 'Yes. But you can’t have read that yet. Come back when you have.'; else if (q) { had.push(q.page); this.sel = q.page; this.shelf = 0; this.page = 0; this.said = 'A drawer opens. It’s not the one you were looking at.'; } else this.said = ['No drawer of that name.', 'It’s out. Somebody has it. (It’s you.)', 'We’ve a page about that. It’s about something else.', 'Would you spell that? No. Never mind.'][this.word.length % 4];
    this.word = '';
  }
  draw(D: DeepAPI, s: GameState, x: number, y: number, w: number, h: number, close: () => void, enter: () => void) {
    this.s = s; const now = performance.now(), dt = Math.min(0.1, (now - this.lastDraw) / 1000); this.lastDraw = now; this.saidT -= dt; const { ctx, ui, Input: I } = D, found = LORE.filter((e) => s.lore.found.includes(e.id));
    ui.txt('The Archive', x + 30, y + 40, 30, LILAC, 'left', FONT_G, 700); ui.txt(`${found.length} of ${LORE.length} pages found`, x + w - 152, y + 44, 13, 'rgba(241,230,208,0.65)', 'right', FONT_M, 600);
    // the shelves
    let tx = x + 30; SHELVES.forEach(([n, re], i) => { const c = found.filter((e) => re.test(e.id)).length; if (!c && i) return; ctx.font = `700 14px ${FONT_G}`; const tw = ctx.measureText(n).width + 18; if (tx + tw > x + w - 24) return; if (i === this.shelf) { ctx.fillStyle = 'rgba(200,184,255,0.2)'; ui.rr(tx, y + 62, tw, 26, 6); ctx.fill(); } ui.txt(n, tx + tw / 2, y + 75, 14, i === this.shelf ? '#fff' : 'rgba(241,230,208,0.75)', 'center', FONT_G, 700); if (D.clickIn(tx, y + 60, tw, 30)) { this.shelf = i; this.page = 0; this.sel = ''; } tx += tw + 5; });
    const L = found.filter((e) => SHELVES[this.shelf][1].test(e.id)), lw = Math.min(330, w * 0.36), rowH = 27, rows = Math.max(4, Math.floor((h - 214) / rowH)), pages = Math.max(1, Math.ceil(L.length / rows)); this.page = Math.max(0, Math.min(pages - 1, this.page));
    if (!this.sel && L.length) this.sel = L[this.page * rows].id;
    if (!this.asking) { const P = I.pressed, k = L.findIndex((e) => e.id === this.sel), go = (n: number) => { const q = L[Math.max(0, Math.min(L.length - 1, n))]; if (q) { this.sel = q.id; this.page = Math.floor(L.indexOf(q) / rows); } }; if (P['ArrowDown'] || P['KeyS']) go(k + 1); if (P['ArrowUp'] || P['KeyW']) go(k - 1); if (P['ArrowRight'] || P['KeyD']) go((this.page + 1) * rows); if (P['ArrowLeft'] || P['KeyA']) go((this.page - 1) * rows); }
    L.slice(this.page * rows, (this.page + 1) * rows).forEach((e, i) => { const yy = y + 112 + i * rowH, on = e.id === this.sel; if (on) { ctx.fillStyle = 'rgba(200,184,255,0.15)'; ctx.fillRect(x + 24, yy - 13, lw, 26); } if (!s.lore.read.includes(e.id)) { ctx.fillStyle = '#ffcf6a'; ctx.beginPath(); ctx.arc(x + 30, yy, 3, 0, 7); ctx.fill(); } this.fit(D, e.title, x + 40, yy, lw - 24, 15, on ? '#fff' : 'rgba(241,230,208,0.9)'); if (D.clickIn(x + 24, yy - 13, lw, rowH)) { this.sel = e.id; this.back = []; } });
    if (pages > 1) { const py = y + h - 78; if (ui.button(x + 28, py - 15, 40, 30, '‹', { size: 17 })) { this.page = (this.page + pages - 1) % pages; this.sel = ''; } ui.txt(`${this.page + 1} of ${pages}`, x + 28 + 78, py, 13, 'rgba(241,230,208,0.75)', 'center', FONT_M, 600); if (ui.button(x + 28 + 116, py - 15, 40, 30, '›', { size: 17 })) { this.page = (this.page + 1) % pages; this.sel = ''; } }
    // the page itself
    const e: LoreEntry | undefined = LORE_BY_ID[this.sel], rx = x + lw + 58, rw = w - lw - 92; if (e) { if (!s.lore.read.includes(e.id)) s.lore.read.push(e.id); this.fit(D, e.title, rx, y + 122, rw, 26, PARCH); this.fit(D, `${e.id}  ·  ${e.src}`, rx, y + 152, rw, 12.5, 'rgba(200,184,255,0.85)', FONT_M, 500); typeText(D, e.text.replace('{name}', s.odyssey.name || 'Diver'), rx, y + 186, rw, 18.5, '#ece4f4', Infinity, FONT_G, 500, 1.5);
      const cy = y + h - 150; ui.txt('See also', rx, cy, 13, 'rgba(201,162,74,0.9)', 'left', FONT_M, 600); ctx.font = `600 13px ${FONT_M}`; let cx = rx + Math.max(78, ctx.measureText('See also').width + 14); for (const id of e.cites) { const c = LORE_BY_ID[id], known = s.lore.found.includes(id), t = known ? c.title : '???'; ctx.font = `700 14px ${FONT_G}`; const tw = Math.min(rw - 80, ctx.measureText(t).width + 18); if (cx + tw > rx + rw) break; ctx.strokeStyle = known ? 'rgba(200,184,255,0.55)' : 'rgba(200,184,255,0.2)'; ctx.lineWidth = 1; ui.rr(cx, cy - 13, tw, 26, 6); ctx.stroke(); this.fit(D, t, cx + 9, cy, tw - 12, 14, known ? LILAC : 'rgba(200,184,255,0.45)'); if (known && D.clickIn(cx, cy - 14, tw, 28)) { this.back.push(this.sel); this.sel = id; if (!SHELVES[this.shelf][1].test(id)) this.shelf = 0; this.page = Math.floor(found.filter((q) => SHELVES[this.shelf][1].test(q.id)).findIndex((q) => q.id === id) / rows); } cx += tw + 7; }
      if (this.back.length && ui.button(rx + rw - 74, cy + 22, 74, 28, 'Back', { size: 13 })) { this.sel = this.back.pop()!; } }
    // asking
    const ax = rx, ay = y + h - 80, aw = Math.min(300, rw - 160); ctx.fillStyle = this.asking ? 'rgba(236,224,196,0.95)' : 'rgba(236,224,196,0.12)'; ui.rr(ax, ay, aw, 36, 5); ctx.fill(); ui.txt(this.asking ? this.word + (Math.floor(now / 500) % 2 ? '|' : ' ') : 'Ask for a page by a word…', ax + 14, ay + 18, 15.5, this.asking ? '#2a2036' : 'rgba(241,230,208,0.75)', 'left', FONT_G, 600); if (D.clickIn(ax, ay, aw, 36)) { this.asking = true; this.word = ''; } if (this.asking && ui.button(ax + aw + 8, ay, 70, 36, 'Ask', { size: 14, primary: true })) this.ask(); if (this.saidT > 0 && this.said) ui.txt(this.said, ax, ay + 52, 13.5, '#ffe28a', 'left', FONT_G, 600, Math.min(1, this.saidT));
    this.box = [ax + 40, ay + 18];
    if (roomOpen(s) && ui.button(x + 28, y + h - 46, lw - 6, 34, 'There’s a door behind the shelves', { size: 14, primary: true })) { enter(); return; }
    close();
  }
  private fit(D: DeepAPI, t: string, x: number, y: number, w: number, z: number, col: string, font = FONT_G, wt = 700) { D.ctx.font = `${wt} ${z}px ${font}`; const m = D.ctx.measureText(t).width; while (t.length > 1 && D.ctx.measureText(t + '…').width > w && m > w) t = t.slice(0, -1); D.ui.txt(m > w ? t.trimEnd() + '…' : t, x, y, z, col, 'left', font, wt); }
}

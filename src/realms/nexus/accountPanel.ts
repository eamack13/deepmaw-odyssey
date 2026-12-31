// The Account page of the Nexus menu: your level, the eight skills, and today's and this week's challenges.
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { DAY_XP, SKILLS, SKILL_IDS, WEEK_XP, levelOf, levelReward, skillOf, target, taskText } from '../../systems/account';
import { FONT_G, FONT_M } from './ui';

const PARCH = '#f1e6d0', DIM = 'rgba(241,230,208,0.62)', GOLD = '#ffe28a';
const COL: Record<string, string> = { swimming: '#5fc7dd', flight: '#ffcf6a', command: '#ff9a7a', gunnery: '#d08a52', seafaring: '#a9b8c8', tending: '#8fd49a', heart: '#ff8fae', lore: '#c8b8ff' };

export function accountPanel(D: DeepAPI, s: GameState, x: number, y: number, w: number, h: number) {
  const ctx = D.ctx, A = s.account, L = levelOf(A.xp), next = levelReward(L.n + 1);
  const bar = (bx: number, by: number, bw: number, bh: number, k: number, col: string) => { D.ui.rr(bx, by, bw, bh, bh / 2); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill(); if (k > 0.01) { D.ui.rr(bx, by, Math.max(bh, bw * Math.min(1, k)), bh, bh / 2); ctx.fillStyle = col; ctx.fill(); } };
  // the level, in a ring that fills
  const cx = x + 92, cy = y + 96, R = 48; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  D.ui.glow(cx, cy, R * 1.5, GOLD, 0.12); ctx.strokeStyle = GOLD; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.005, L.into / L.need)); ctx.stroke(); ctx.lineCap = 'butt';
  D.ui.txt(String(L.shown), cx, cy + 1, 40, PARCH, 'center', FONT_G, 700);
  const tx = x + 166; D.ui.txt(s.odyssey.name || 'Diver', tx, y + 66, 30, PARCH, 'left', FONT_G, 700);
  if (A.titles.length) { const t = A.title || 'no title'; if (D.ui.button(tx, y + 88, Math.max(150, t.length * 8.5 + 40), 30, A.title ? `“${t}”` : 'Choose a title', { size: 13 })) A.title = A.titles[(A.titles.indexOf(A.title) + 1) % A.titles.length]; }
  else D.ui.txt('Your first title comes at level 5', tx, y + 100, 13, DIM);
  D.ui.txt(`${Math.floor(L.into).toLocaleString('en-GB')} / ${L.need.toLocaleString('en-GB')} XP${L.tide ? `  ·  Tide ${L.tide}` : ''}`, tx, y + 134, 12, DIM, 'left', FONT_M, 500);
  const rx = x + w - 30; D.ui.txt(`Next: +${next.pearls} pearls${next.marks ? ` · ${next.marks} Tide Mark${next.marks > 1 ? 's' : ''}` : ''}`, rx, y + 88, 14, GOLD, 'right'); if (next.title) D.ui.txt(`and a title: “${next.title}”`, rx, y + 111, 13, DIM, 'right');
  D.ui.txt(`${s.wallet.tideMarks} Tide Mark${s.wallet.tideMarks === 1 ? '' : 's'}  ·  ${A.finished} challenge${A.finished === 1 ? '' : 's'} done`, rx, y + 134, 12, DIM, 'right', FONT_M, 500);
  // skills on the left, challenges on the right
  const top = y + 178, cw = (w - 90) / 2, x2 = x + 60 + cw;
  D.ui.txt('Skills', x + 30, top, 20, PARCH, 'left', FONT_G, 700);
  SKILL_IDS.forEach((k, i) => {
    const yy = top + 34 + i * 42, q = skillOf(s, k); D.ui.txt(SKILLS[k].name, x + 30, yy, 15, PARCH, 'left', undefined, 700); D.ui.txt(String(q.n), x + 30 + cw, yy, 15, COL[k], 'right', FONT_M, 600);
    { let l = q.n ? `+${q.n}% ${SKILLS[k].gives}` : `from ${SKILLS[k].from}`; const U = '"Rubik", system-ui, sans-serif', wide = (f: string, v: string) => { ctx.font = f; return ctx.measureText(v).width; }; const lx = Math.max(94, wide(`700 16px ${U}`, SKILLS[k].name) + 14), room = cw - lx - wide(`600 16px ${U}`, String(q.n)) - 14; if (wide(`500 14px ${U}`, l) > room) { while (l.length > 1 && ctx.measureText(l + '…').width > room) l = l.slice(0, -1); l = l.trimEnd() + '…'; } D.ui.txt(l, x + 30 + lx, yy, 14, q.n ? 'rgba(241,230,208,0.85)' : DIM); } bar(x + 30, yy + 13, cw, 6, q.into / q.need, COL[k]);
  });
  let yy = top;
  for (const [T, head, week, pay] of [[A.day, 'Today', false, `${DAY_XP} XP, 60 pearls each`], [A.week, 'This week', true, `${WEEK_XP} XP, 3 Tide Marks each`]] as [typeof A.day, string, boolean, string][]) {
    D.ui.txt(head, x2, yy, 20, PARCH, 'left', FONT_G, 700); D.ui.txt(pay, x2 + cw, yy, 11.5, DIM, 'right'); yy += 32;
    for (const id of T.ids) { const t = target(id, week), ok = T.done.includes(id), v = ok ? t : Math.min(t, T.prog[id] || 0); D.ui.txt(taskText(id, week), x2, yy, 14, ok ? '#9fe0c0' : PARCH); D.ui.txt(ok ? 'done' : `${Math.floor(v).toLocaleString('en-GB')} / ${t.toLocaleString('en-GB')}`, x2 + cw, yy, 12, ok ? '#9fe0c0' : DIM, 'right', FONT_M, 500); bar(x2, yy + 13, cw, 6, v / t, ok ? '#9fe0c0' : GOLD); yy += 40; }
    yy += 14;
  }
}

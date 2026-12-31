// The dialogue box, shared by every realm: speaker bust, typewriter text, numbered choices.
// Click / Space / Enter / E advance; 1-2-3 or click choose. Returns 'done' when the scene is over.
import { cast } from './cast';
import type { DeepAPI } from '../realms/deep/types';
import type { CharId, GameState } from '../state/gamestate';
import { DialogueRunner, resolve } from './dialogue';
import { CHARS, relName } from './characters';
import { portraitOf } from '../realms/nexus/personPortrait';
import { drawDiver, drawPerson } from '../realms/nexus/people';
import { gothicPanel, typeText, FONT_G, FONT_M } from '../realms/nexus/ui';

export function drawDialogue(D: DeepAPI, s: GameState, d: DialogueRunner, t: number): 'open' | 'done' {
    const V = D.V, ctx = D.ctx;
    const line = d.line, bw = Math.min(980, V.w - 60), bh = 156, bx = V.w / 2 - bw / 2, by = V.h - bh - 12;
    if (d.choosing) {
      const ch = d.choices();
      const cw = Math.min(700, V.w - 80);
      ch.forEach((c, i) => {
        const y = V.h - 30 - (ch.length - i) * 62;
        if (D.ui.button(V.w / 2 - cw / 2, y, cw, 52, `${i + 1}.  ${resolve(c.t, d.ctx)}`, { size: 16 }) || D.Input.pressed['Digit' + (i + 1)]) { D.audio.SFX.click(); d.choose(i); }
      });
      return d.done ? 'done' : 'open';
    }
    if (!line) return 'done';
    gothicPanel(D, bx, by, bw, bh, 0.92);
    const sp = line.s;
    let tx = bx + 30, tw = bw - 60;
    if (sp !== 'narr' && sp !== 'sys') {
      // bust
      ctx.save(); ctx.beginPath(); ctx.rect(bx + 12, by + 4, 150, bh - 8); ctx.clip();
      if (sp === 'you') drawDiver(D, bx + 90, by + bh + 120, { face: 1, walk: 0, moving: false, form: s.deep.form, t, scale: 2, morph: s.sky.morphSeen });
      else if (portraitOf(sp)) { // a still photograph, breathing a little, leaning in while they speak
        const talk = d.shown < d.text().length, k = 1.02 + Math.sin(t * 1.3) * 0.004, w = 150 * k, h = (bh - 8) * k; ctx.drawImage(portraitOf(sp)!, bx + 87 - w / 2, by + bh - 4 - h + (talk ? Math.abs(Math.sin(t * 7)) * -1.2 : 0) + 2, w, h);
      } else if (CHARS[sp]) drawPerson(D, CHARS[sp], bx + 88, by + bh + 104, { face: 1, t, scale: 1.75, talk: d.shown < d.text().length ? 1 : 0 });
      ctx.restore();
      tx = bx + 180; tw = bw - 210;
      if (sp === 'gran') { tx = bx + 30; tw = bw - 60; } const nm = sp === 'gran' ? 'Mara’s gran' : sp === 'you' ? (s.odyssey.name || 'You') : d.scene.id.startsWith('stall_') ? CHARS[sp]?.name ?? sp : cast(CHARS[sp]?.name ?? sp);
      D.ui.txt(nm, tx, by + 28, 20, sp === 'gran' ? '#ffcf8a' : sp === 'you' ? '#bff8ee' : CHARS[sp]?.color ?? '#fff', 'left', FONT_G, 700);
      if (sp !== 'you' && CHARS[sp]) D.ui.txt(relName(s, sp as CharId), tx + ctx.measureText(nm).width + 14, by + 29, 11, 'rgba(255,241,200,0.45)', 'left', FONT_M, 600);
    }
    const txt = d.text();
    if (sp === 'narr') typeText(D, txt, tx, by + 34, tw, 21, '#e8e0f0', d.shown, FONT_G, 500, 1.4);
    else if (sp === 'sys') typeText(D, txt, tx, by + 34, tw, 15, '#9fe0c0', d.shown, FONT_M, 400, 1.6);
    else typeText(D, txt, tx, by + 60, tw, 18, '#f4eef8', d.shown, D.util.FONT_U, 500, 1.45);
    if (d.shown >= txt.length) D.ui.txt('▸', bx + bw - 26, by + bh - 22, 16, `rgba(255,241,200,${0.5 + 0.4 * Math.sin(t * 5)})`, 'center');
    else D.ui.txt('click or Space: show all', bx + bw - 22, by + bh - 14, 11, 'rgba(255,241,200,0.35)', 'right');
    if (D.Input.clicks.length || D.Input.pressed['Space'] || D.Input.pressed['Enter'] || D.Input.pressed['KeyE']) {
      D.Input.clicks.length = 0;
      d.advance();
    }
    return d.done ? 'done' : 'open';
}

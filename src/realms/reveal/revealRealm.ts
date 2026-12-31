// The Reveal (spec 2.6): the Leviathan dies, the screen cracks like glass, the music dies,
// a cold login appears, the player types a name, and they wake in the Nexus.
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { GameState } from '../../state/gamestate';
import { applyEffects } from '../../story/dialogue';
import { FONT_M } from '../nexus/ui';
import { ODYSSEY_MOODS } from '../../engine/music';

interface Shard { pts: [number, number][]; cx: number; cy: number; vx: number; vy: number; rot: number; vr: number; delay: number }
const TERM = '#cfe9d8';
// ARG: the static hides a message in hex. "YOU WROTE THIS."
const HIDDEN_HEX = '59 4f 55 20 57 52 4f 54 45 20 54 48 49 53 2e';

export function revealRealm(game: Game): Realm & { capturesText: boolean; debug: unknown } {
  const D = game.deep;
  let s: GameState;
  let t = 0, snap: HTMLCanvasElement | null = null;
  let phase: 'crack' | 'fall' | 'silence' | 'login' | 'name' | 'welcome' | 'drip' = 'crack';
  let pt = 0; // time in phase
  let cracks: [number, number][][] = [], shards: Shard[] = [];
  let impact: [number, number] = [0, 0];
  let lines: string[] = [], shown = 0, name = '';
  let drops: { x: number; y: number; ch: string; v: number }[] = [];
  let lastTyped = 0;

  const go = (p: typeof phase) => { phase = p; pt = 0; };

  const onKey = (e: KeyboardEvent) => {
    if (phase !== 'name') return;
    if (e.key === 'Backspace') { name = name.slice(0, -1); e.preventDefault(); key(); return; }
    if (e.key === 'Enter') { confirm(); e.preventDefault(); return; }
    if (e.key.length === 1 && /[\p{L}\p{N} .'\-_]/u.test(e.key) && name.length < 16) { name += e.key; key(); e.preventDefault(); }
  };
  addEventListener('keydown', onKey);

  function key() { D.audio.tone(1400 + Math.random() * 300, 0.03, 'square', 0.025, 0.8); }

  function buildCracks() {
    const V = D.V;
    impact = [V.w * 0.52, V.h * 0.44];
    const n = 15, rings = [60, 150, 280, 460, 900];
    const angs: number[] = [];
    for (let i = 0; i < n; i++) angs.push((i / n) * Math.PI * 2 + (Math.sin(i * 7.3) * 0.18));
    cracks = angs.map((a, i) => {
      const pts: [number, number][] = [[impact[0], impact[1]]];
      let r = 0, aa = a;
      while (r < 1400) { r += 50 + ((i * 31 + r) % 40); aa += Math.sin(r * 0.03 + i) * 0.08; pts.push([impact[0] + Math.cos(aa) * r, impact[1] + Math.sin(aa) * r]); }
      return pts;
    });
    // shards: cells between neighbouring rays and rings
    shards = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < rings.length - 1; j++) {
      const a0 = angs[i], a1 = angs[(i + 1) % n] + (i === n - 1 ? Math.PI * 2 : 0), r0 = j === 0 ? 0 : rings[j], r1 = rings[j + 1];
      const pts: [number, number][] = [];
      for (const [a, r] of [[a0, r0], [a1, r0], [a1, r1], [a0, r1]] as [number, number][]) pts.push([impact[0] + Math.cos(a) * r, impact[1] + Math.sin(a) * r]);
      const cx = pts.reduce((q, p) => q + p[0], 0) / 4, cy = pts.reduce((q, p) => q + p[1], 0) / 4;
      shards.push({ pts, cx, cy, vx: (cx - impact[0]) * 0.4 + (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 80, rot: 0, vr: (Math.random() - 0.5) * 2.5, delay: (r0 / 900) * 0.6 + Math.random() * 0.25 });
    }
  }

  function confirm() {
    if (phase !== 'name') return;
    const nm = name.trim() || 'Diver';
    s.odyssey.name = nm;
    s.odyssey.revealed = true;
    s.odyssey.revealedAt = Date.now();
    applyEffects(s, { lore: ['LOG-0002'], flags: { revealed: 1 } });
    game.markDirty(); game.save(true);
    lines.push(`> IDENTIFY: ${nm.toUpperCase()}`, '', `> WELCOME BACK, ${nm.toUpperCase()}.`, '> RESUMING FROM THE LAST SAFE PLACE . . .', '> WAKE UP.');
    D.audio.tone(55, 3, 'sine', 0.25, 0.8);
    go('welcome');
  }

  const realm = {
    id: 'reveal' as const, dim: '2d' as const, world: 'deep' as const, capturesText: false,
    enter(state: GameState) {
      s = state; t = 0; name = ''; lines = []; shown = 0; drops = [];
      snap = document.createElement('canvas');
      snap.width = game.canvas.width; snap.height = game.canvas.height;
      snap.getContext('2d')!.drawImage(game.canvas, 0, 0);
      buildCracks();
      go('crack');
      D.audio.musicSet(null);
      D.audio.SFX.crack();
      D.audio.tone(2600, 0.5, 'triangle', 0.08, 0.4);
    },
    update(dt: number) {
      t += dt; pt += dt;
      realm.capturesText = phase === 'name';
      if (phase === 'crack') {
        if (pt > 0.55 && pt - dt <= 0.55) { D.audio.SFX.crack(); D.audio.noise(0.6, 0.25, 3000, 0.7, 'highpass'); }
        if (pt > 1.5) { go('fall'); D.audio.noise(1.4, 0.3, 2400, 0.5, 'highpass', 0, 0.3); }
      } else if (phase === 'fall') {
        for (const sh of shards) { if (pt < sh.delay) continue; sh.vy += 1500 * dt; sh.cx += sh.vx * dt; sh.cy += sh.vy * dt; sh.rot += sh.vr * dt; }
        if (pt > 2.4) go('silence');
      } else if (phase === 'silence') {
        if (pt > 2.2) {
          go('login');
          lines = ['> CONNECTION LOST', '> . . .', '> CONNECTION RESTORED', '', '> WELCOME BACK, DIVER.', `> SESSION ${String(s.odyssey.session).padStart(4, '0')} RESTORED.`, '> LAST LOGIN: SESSION 0000 — [DATE CORRUPTED]', ''];
          shown = 0;
          D.audio.musicSet(ODYSSEY_MOODS.login);
        }
      } else if (phase === 'login' || phase === 'welcome') {
        const total = lines.join('\n').length;
        const before = shown;
        shown = Math.min(total, shown + dt * 34);
        if (Math.floor(shown) !== Math.floor(before) && t - lastTyped > 0.045) { key(); lastTyped = t; }
        if (phase === 'login' && shown >= total && pt > 1) go('name');
        if (phase === 'welcome' && shown >= total && pt > 2.6) {
          go('drip');
          const V = D.V; drops = [];
          lines.forEach((ln, i) => [...ln].forEach((ch, k) => { if (ch !== ' ') drops.push({ x: V.w / 2 - 330 + k * 11.2, y: V.h * 0.26 + i * 26, ch, v: 20 + Math.random() * 80 }); }));
        }
      } else if (phase === 'drip') {
        for (const d of drops) { d.v += 900 * dt * Math.random(); d.y += d.v * dt; }
        if (pt > 2.2) game.travel('nexus3d', undefined, { kind: 'fold', fromCol: '#0a3a4a', toCol: '#2a1a3a', world: 'nexus', dur: 3.6, page: 'ocean', forms: ['fish', 'diver'], rim: '#fff1c8' });
      }
    },
    render() {
      const V = D.V, ctx = D.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, game.canvas.width, game.canvas.height);
      D.setView();
      const sc = V.sc / 1; // virtual → canvas pixels: setView scales by V.sc
      if (phase === 'crack' && snap) {
        ctx.drawImage(snap, 0, 0, V.w, V.h);
        const k = Math.min(1, pt / 0.5) * (pt > 0.55 ? 1 : 0.55) + (pt > 0.55 ? 0 : 0);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
        for (const c of cracks) { const n = Math.max(1, Math.floor(c.length * Math.min(1, k))); ctx.beginPath(); c.slice(0, n).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 0.8;
        for (const c of cracks) { ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p[0] + 1.5, p[1] + 1.5) : ctx.moveTo(p[0] + 1.5, p[1] + 1.5))); ctx.stroke(); }
        if (pt < 0.15) { ctx.fillStyle = `rgba(255,255,255,${0.6 - pt * 4})`; ctx.fillRect(0, 0, V.w, V.h); }
      } else if (phase === 'fall' && snap) {
        for (const sh of shards) {
          if (sh.cy > V.h + 400) continue;
          const ox = sh.pts.reduce((q, p) => q + p[0], 0) / 4, oy = sh.pts.reduce((q, p) => q + p[1], 0) / 4;
          ctx.save();
          ctx.translate(sh.cx, sh.cy); ctx.rotate(sh.rot); ctx.translate(-ox, -oy);
          ctx.beginPath(); sh.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
          ctx.save(); ctx.clip(); ctx.drawImage(snap, 0, 0, V.w, V.h); ctx.restore();
          ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.restore();
        }
      } else if (phase !== 'crack') {
        // the terminal: phosphor on black, faint scanlines, a hidden message in the static
        ctx.font = `400 11px ${FONT_M}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(207,233,216,0.045)';
        for (let i = 0; i < 6; i++) ctx.fillText(HIDDEN_HEX, 30 + ((i * 97) % 300), 40 + i * 113);
        ctx.fillStyle = 'rgba(207,233,216,0.03)'; for (let y = 0; y < V.h; y += 3) ctx.fillRect(0, y, V.w, 1);
        if (phase === 'silence') { if (pt > 1.4 && Math.sin(t * 8) > 0) { ctx.fillStyle = '#ff3a4a'; ctx.fillRect(V.w / 2 - 330, V.h * 0.26, 10, 18); } return; }
        const x = V.w / 2 - 330, y0 = V.h * 0.26;
        if (phase === 'drip') {
          ctx.font = `600 18px ${FONT_M}`; ctx.fillStyle = TERM;
          for (const d of drops) { ctx.globalAlpha = Math.max(0, 1 - pt / 2); ctx.fillText(d.ch, d.x, d.y); ctx.fillRect(d.x + 4, d.y - d.v * 0.08, 1, d.v * 0.08); }
          ctx.globalAlpha = 1;
          return;
        }
        ctx.font = `600 18px ${FONT_M}`;
        let left = shown;
        lines.forEach((ln, i) => {
          if (left <= 0) return;
          const part = ln.slice(0, Math.floor(left));
          ctx.fillStyle = ln.startsWith('> WELCOME') ? '#ffffff' : TERM;
          ctx.fillText(part, x, y0 + i * 26);
          left -= ln.length + 1;
        });
        D.ui.glow(V.w / 2, V.h * 0.4, 420, '#3a6a4a', 0.12);
        if (phase === 'name') {
          const yy = y0 + lines.length * 26;
          ctx.fillStyle = TERM; ctx.fillText(`> IDENTIFY: ${name.toUpperCase()}`, x, yy);
          ctx.font = `600 18px ${FONT_M}`; const w = ctx.measureText(`> IDENTIFY: ${name.toUpperCase()}`).width;
          if (Math.sin(t * 8) > 0) { ctx.fillStyle = '#ff3a4a'; ctx.fillRect(x + w + 4, yy, 10, 18); }
          D.ui.txt('type a name, then press Enter', x, yy + 54, 13, 'rgba(207,233,216,0.5)', 'left', FONT_M, 400);
          if (D.ui.button(x, yy + 80, 160, 40, '↵  ENTER', { size: 14 })) confirm();
          if (!name && D.ui.button(x + 176, yy + 80, 240, 40, 'Just call me Diver', { size: 13 })) { name = 'Diver'; confirm(); }
        }
      }
      void sc;
      D.Input.clicks.length = 0;
    },
    exit(): RealmResult { realm.capturesText = false; return {}; },
    debug: null as unknown,
  };
  realm.debug = { get phase() { return phase; }, typeName(n: string) { name = n; }, confirm, skip() { if (phase === 'crack' || phase === 'fall' || phase === 'silence') { go('silence'); pt = 99; } if (phase === 'login') { shown = 1e9; } } };
  return realm;
}

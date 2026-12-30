// The settings card: the same one from every world. Real sliders and buttons (DOM), so trackpad and keyboard both just work.
import type { Game } from './game';

/** Volumes the player set, applied to the synth's two buses. Called every frame: the audio only exists after the first key or click. */
export function applyVolumes(game: Game) {
  const A = game.deep.audio, st = game.state.settings;
  if (A.musBus) { const v = 0.55 * st.music; if (Math.abs(A.musBus.gain.value - v) > 0.002) A.musBus.gain.value = v; }
  if (A.sfxBus) { const v = 0.9 * st.sound; if (Math.abs(A.sfxBus.gain.value - v) > 0.002) A.sfxBus.gain.value = v; }
}
/** how much of a shake or a flash the player wants, 0..1 (calm motion means none) */
export const shakeOf = (g: Game) => (g.state.settings.reducedMotion ? 0 : g.state.settings.shake);
export const flashOf = (g: Game) => (g.state.settings.reducedMotion ? Math.min(0.3, g.state.settings.flash) : g.state.settings.flash);

const SLIDERS = [['music', 'Music'], ['sound', 'Sound effects'], ['shake', 'Screen shake'], ['flash', 'Flashes']] as const;
export function openSettings(game: Game, done?: () => void) {
  const ov = document.getElementById('overlay')!, st = game.state.settings;
  ov.innerHTML = `<div class="box settings"><h2>Settings</h2>
    ${SLIDERS.map(([k, n]) => `<label><span>${n}</span><input type="range" id="st-${k}" min="0" max="100" step="5" value="${Math.round(st[k] * 100)}"><output>${Math.round(st[k] * 100)}%</output></label>`).join('')}
    <div class="pick"><span>Quality</span>${['low', 'medium', 'high'].map((q) => `<button data-q="${q}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div>
    <div class="pick"><span>Motion</span><button data-m="0">Full</button><button data-m="1">Calm</button></div>
    <p>Calm motion turns off shakes, sways and hard flashes. Quality changes take hold the next time you enter a world.</p>
    <div class="row"><button class="primary" id="st-close">Done</button><button id="st-codes">Save codes</button></div></div>`;
  ov.classList.add('on');
  const mark = () => { ov.querySelectorAll<HTMLButtonElement>('[data-q]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.q === st.quality))); ov.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.m === '1') === st.reducedMotion))); };
  mark();
  for (const [k] of SLIDERS) { const el = document.getElementById('st-' + k) as HTMLInputElement; el.oninput = () => { st[k] = +el.value / 100; (el.nextElementSibling as HTMLOutputElement).value = el.value + '%'; applyVolumes(game); if (k === 'sound') game.deep.audio.SFX.click?.(); }; }
  ov.querySelectorAll<HTMLButtonElement>('[data-q]').forEach((b) => { b.onclick = () => { st.quality = b.dataset.q as typeof st.quality; mark(); }; });
  ov.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => { b.onclick = () => { st.reducedMotion = b.dataset.m === '1'; mark(); }; });
  const close = () => { ov.classList.remove('on'); ov.innerHTML = ''; ov.onkeydown = null; game.markDirty(); game.save(); done?.(); };
  ov.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } };
  document.getElementById('st-close')!.onclick = close;
  document.getElementById('st-codes')!.onclick = () => { close(); game.openSaveCodes(); };
  document.getElementById('st-music')!.focus();
}

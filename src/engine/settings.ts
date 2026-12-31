// The settings card: the same one from every world. Real sliders and buttons (DOM), so trackpad and keyboard both just work.
import type { Game } from './game';
import { applyAccess, FIXED, KEYS, keyName, moveKey, pressFor } from './access';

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
    <div class="pick"><span>Small print</span><button data-t="0">Normal</button><button data-t="1">Larger</button><button data-t="2">Largest</button></div>
    <div class="pick"><span>Colours</span><button data-c="full">Full</button><button data-c="redgreen">Red and green</button><button data-c="blueyellow">Blue and yellow</button></div>
    <p>Calm motion turns off shakes, sways and hard flashes. If red and green (or blue and yellow) look alike to you, Colours pulls them apart. Quality changes take hold the next time you enter a world.</p>
    <div class="row"><button class="primary" id="st-close">Done</button><button id="st-keys">Move the keys</button><button id="st-codes">Save codes</button></div></div>`;
  ov.classList.add('on');
  const mark = () => { ov.querySelectorAll<HTMLButtonElement>('[data-q]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.q === st.quality))); ov.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.m === '1') === st.reducedMotion))); ov.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.t! === st.textSize))); ov.querySelectorAll<HTMLButtonElement>('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === st.colours))); };
  mark();
  for (const [k] of SLIDERS) { const el = document.getElementById('st-' + k) as HTMLInputElement; el.oninput = () => { st[k] = +el.value / 100; (el.nextElementSibling as HTMLOutputElement).value = el.value + '%'; applyVolumes(game); if (k === 'sound') game.deep.audio.SFX.click?.(); }; }
  ov.querySelectorAll<HTMLButtonElement>('[data-q]').forEach((b) => { b.onclick = () => { st.quality = b.dataset.q as typeof st.quality; mark(); }; });
  ov.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => { b.onclick = () => { st.reducedMotion = b.dataset.m === '1'; mark(); }; });
  ov.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => { b.onclick = () => { st.textSize = +b.dataset.t!; mark(); }; });
  ov.querySelectorAll<HTMLButtonElement>('[data-c]').forEach((b) => { b.onclick = () => { st.colours = b.dataset.c as typeof st.colours; applyAccess(); mark(); }; });
  const close = () => { ov.classList.remove('on'); ov.innerHTML = ''; ov.onkeydown = null; game.markDirty(); game.save(); done?.(); };
  ov.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } };
  document.getElementById('st-close')!.onclick = close;
  document.getElementById('st-keys')!.onclick = () => openKeys(game, () => openSettings(game, done));
  document.getElementById('st-codes')!.onclick = () => { close(); game.openSaveCodes(); };
  document.getElementById('st-music')!.focus();
}

/** the keys: press one of these, and then the key you'd like it to be. The two change places, so nothing's ever left without one */
function openKeys(game: Game, done: () => void) {
  const ov = document.getElementById('overlay')!, st = game.state.settings; let on = '', note = 'The arrow keys, Enter and Esc always work, and stay as they are.';
  const draw = () => {
    ov.innerHTML = `<div class="box settings keys"><h2>Move the keys</h2><p>${note}</p><div class="grid">${KEYS.map(([c, , does]) => `<div><span>${does}</span><button data-k="${c}" aria-pressed="${on === c}">${on === c ? 'press a key…' : keyName(pressFor(st.keys, c))}</button></div>`).join('')}</div><div class="row"><button class="primary" id="ky-close">Done</button><button id="ky-reset">Put them all back</button></div></div>`;
    ov.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => { b.onclick = () => { on = on === b.dataset.k ? '' : b.dataset.k!; const k = on; draw(); if (k) ov.querySelector<HTMLButtonElement>(`[data-k="${k}"]`)!.focus(); }; });
    document.getElementById('ky-close')!.onclick = close; document.getElementById('ky-reset')!.onclick = () => { st.keys = {}; on = ''; note = 'All back where they were.'; draw(); document.getElementById('ky-reset')!.focus(); };
  };
  const close = () => { ov.onkeydown = null; ov.onkeyup = null; done(); };
  // a key let go after it was chosen mustn't also press the button it's standing on
  let spent = ''; ov.onkeyup = (e) => { if (e.code === spent) { e.preventDefault(); spent = ''; } };
  ov.onkeydown = (e) => { e.stopPropagation(); if (e.repeat) { if (on) e.preventDefault(); return; } if (!on) { if (e.key === 'Escape') { e.preventDefault(); close(); } return; } e.preventDefault(); const was = on; if (e.key === 'Escape') on = ''; else if (FIXED.test(e.code)) note = `${keyName(e.code)} has to stay where it is. Try another.`; else { spent = e.code; st.keys = moveKey(st.keys, on, e.code); note = `Done: ${keyName(e.code)}. If that key did something else, the two have changed places.`; on = ''; game.markDirty(); } draw(); ov.querySelector<HTMLButtonElement>(`[data-k="${was}"]`)!.focus(); };
  ov.classList.add('on'); draw(); ov.querySelector<HTMLButtonElement>('[data-k]')!.focus();
}

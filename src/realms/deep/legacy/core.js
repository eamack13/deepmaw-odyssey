'use strict';
// =====================================================================
// core.js — utilities, canvas/view, input, audio + music, save data
// =====================================================================
const TAU = Math.PI * 2, hyp = Math.hypot;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.random() * a.length | 0];
// frame-rate independent exponential smoothing toward b
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const angWrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const fmt = n => Math.round(n).toLocaleString('en-US');
function mulberry(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgba(h, a) { const c = hex2rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
function mix(h1, h2, t) { const a = hex2rgb(h1), b = hex2rgb(h2); return `rgb(${lerp(a[0], b[0], t) | 0},${lerp(a[1], b[1], t) | 0},${lerp(a[2], b[2], t) | 0})`; }
const easeOut = t => 1 - Math.pow(1 - t, 3), easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeBack = t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();

const FONT_T = '"Fraunces", Georgia, serif', FONT_U = '"Rubik", "Segoe UI", system-ui, sans-serif';

// ---------------- canvas & virtual view ----------------
// Everything is laid out in "virtual" units: the view is always >= 1000 wide and >= 720 tall.
const cv = env.canvas, ctx = cv.getContext('2d');
const V = { w: 1280, h: 720, sc: 1, dpr: 1 };
const darkCv = document.createElement('canvas'), dctx = darkCv.getContext('2d');
function resize() {
  V.dpr = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.max(320, innerWidth) * V.dpr, ph = Math.max(320, innerHeight) * V.dpr;
  cv.width = pw | 0; cv.height = ph | 0;
  V.sc = Math.min(ph / 720, pw / 1000);
  V.w = pw / V.sc; V.h = ph / V.sc;
  darkCv.width = Math.ceil(pw / 3); darkCv.height = Math.ceil(ph / 3);
}
const setView = () => ctx.setTransform(V.sc, 0, 0, V.sc, 0, 0);

// ---------------- input ----------------
const Input = { keys: {}, pressed: {}, mx: V.w / 2, my: V.h / 2, mdown: false, clicks: [], rclick: false, mouseMode: false, touch: false, moveT: 0, wheel: 0 };
const ACT = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  bite: ['Space', 'KeyJ', 'KeyZ'], dash: ['ShiftLeft', 'ShiftRight', 'KeyK', 'KeyX'], sonar: ['KeyQ', 'KeyL'], shock: ['KeyE', 'KeyC'], verb: ['KeyR'],
  pause: ['Escape', 'KeyP'], mute: ['KeyM'], confirm: ['Enter', 'Space'],
};
const held = a => ACT[a].some(k => Input.keys[k]);
const hit = a => ACT[a].some(k => Input.pressed[k]);
addEventListener('keydown', e => {
  if (!Input.keys[e.code]) Input.pressed[e.code] = true;
  Input.keys[e.code] = true;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) { Input.mouseMode = false; }
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  audioInit();
});
addEventListener('keyup', e => { Input.keys[e.code] = false; });
addEventListener('blur', () => { Input.keys = {}; if (typeof onBlur === 'function') onBlur(); });
const toV = e => [e.clientX * V.dpr / V.sc, e.clientY * V.dpr / V.sc];
cv.addEventListener('pointermove', e => {
  const [x, y] = toV(e); const moved = hyp(x - Input.mx, y - Input.my);
  Input.mx = x; Input.my = y; Input.touch = e.pointerType === 'touch';
  if (moved > 2) { Input.mouseMode = true; Input.moveT = performance.now(); }
});
cv.addEventListener('pointerdown', e => {
  const [x, y] = toV(e); Input.mx = x; Input.my = y; Input.touch = e.pointerType === 'touch';
  if (e.button === 2) { Input.rclick = true; return; }
  Input.mdown = true; Input.clicks.push({ x, y }); audioInit();
  if (Input.touch) Input.mouseMode = true;
});
addEventListener('pointerup', () => { Input.mdown = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { Input.wheel += e.deltaY; }, { passive: true });
function endInputFrame() { Input.pressed = {}; Input.clicks = []; Input.rclick = false; Input.wheel = 0; }
// consume a click inside a rect (for UI)
function clickIn(x, y, w, h) { for (let i = 0; i < Input.clicks.length; i++) { const c = Input.clicks[i]; if (c.x >= x && c.x <= x + w && c.y >= y && c.y <= y + h) { Input.clicks.splice(i, 1); return true; } } return false; }
const hover = (x, y, w, h) => !Input.touch && Input.mx >= x && Input.mx <= x + w && Input.my >= y && Input.my <= y + h;

// ---------------- save ----------------
const SAVE_KEY = 'deepmaw.v2';
function freshSave() {
  return {
    pearls: 0, cleared: 0, form: 0,
    up: { fins: 0, jaws: 0, scales: 0, burst: 0, lure: 0 },
    ab: { ironjaw: false, rudder: false, glow: false, sonar: false, shock: false },
    relics: {}, stars: {}, best: {}, feats: {}, seenShop: false, hard: false,
    stats: { eaten: 0, kills: 0, rocks: 0, pearls: 0, deaths: 0, bosses: 0, runs: 0 }, muted: false, ending: false, newShop: [],
  };
}
// ODYSSEY: the Deep save now lives inside the shared GameState (env.loadSave / env.persist).
// The shape is unchanged from deepmaw.v2, so old saves import as-is.
let SAVE = env.loadSave(freshSave);
function persist() { env.persist(SAVE); }

// ---------------- audio ----------------
let AC = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = SAVE.muted ? 0 : 0.7; master.connect(AC.destination);
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(master);
    sfxBus = AC.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(comp);
    musBus = AC.createGain(); musBus.gain.value = 0.55; musBus.connect(comp);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2 | 0, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    Music.next = AC.currentTime + 0.1;
  } catch (e) { AC = null; }
}
function setMuted(m) { SAVE.muted = m; persist(); if (master) master.gain.value = m ? 0 : 0.7; }
/** everything but the music drops away for `sec` seconds, then comes back */
function duck(sec, to = 0.18) { if (!AC) return; const g = sfxBus.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0.9 * to, t + 0.05); g.setValueAtTime(0.9 * to, t + sec * 0.6); g.linearRampToValueAtTime(0.9, t + sec); }
function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0, filt = 0, bus = null, at = 0) {
  if (!AC || SAVE.muted) return;
  const t = at || AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(15, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o; if (filt) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); node = f; }
  node.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq, q = 1, type = 'bandpass', delay = 0, sweep = 0, bus = null, at = 0) {
  if (!AC || SAVE.muted) return;
  const t = at || AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(freq * sweep, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const SFX = {
  bite() { noise(0.07, 0.25, 1600, 1.4); tone(220, 0.09, 'triangle', 0.16, 0.5); },
  chomp() { noise(0.12, 0.3, 900, 1); tone(160, 0.16, 'sine', 0.25, 0.4); },
  gulp() { tone(420, 0.18, 'sine', 0.18, 0.4); noise(0.1, 0.08, 1200, 3, 'bandpass', 0.04); },
  clank() { tone(900, 0.12, 'square', 0.05, 0.7, 0, 2500); noise(0.08, 0.15, 4000, 5); },
  hurt() { tone(140, 0.32, 'sawtooth', 0.14, 0.45, 0, 700); noise(0.25, 0.25, 500, 0.8, 'lowpass'); },
  dash() { noise(0.28, 0.16, 280, 1.2, 'bandpass', 0, 6); },
  pearl(i = 0) { tone(midi(84 + [0, 2, 4, 7, 9, 12, 14, 16][i % 8]), 0.12, 'sine', 0.06); },
  bigpearl() { [0, 4, 7, 12].forEach((s, i) => tone(midi(79 + s), 0.25, 'sine', 0.07, 0, i * 0.05)); },
  relic() { [0, 4, 7, 11, 14, 19].forEach((s, i) => tone(midi(72 + s), 0.6, 'triangle', 0.07, 0, i * 0.07)); },
  kill() { noise(0.2, 0.2, 700, 0.8, 'lowpass'); tone(300, 0.2, 'sine', 0.1, 0.5); },
  crack() { noise(0.35, 0.35, 300, 0.7, 'lowpass'); noise(0.15, 0.2, 2500, 2); tone(80, 0.3, 'sine', 0.3, 0.5); },
  zap() { for (let i = 0; i < 6; i++) tone(rand(300, 1600), 0.05, 'square', 0.05, 0.5, i * 0.025); noise(0.25, 0.12, 3500, 1); },
  sonar() { tone(1200, 0.9, 'sine', 0.12, 0.5); tone(1800, 0.6, 'sine', 0.05, 0.5, 0.05); },
  warn() { tone(196, 0.3, 'sawtooth', 0.05, 1, 0, 900); },
  telegraph() { noise(0.3, 0.06, 2400, 5, 'bandpass', 0, 0.4); },
  buy() { [0, 7, 12, 16].forEach((s, i) => tone(midi(67 + s), 0.3, 'triangle', 0.09, 0, i * 0.05)); },
  nope() { tone(180, 0.15, 'square', 0.04, 0.8, 0, 900); },
  click() { tone(880, 0.05, 'sine', 0.05); },
  roar() { tone(55, 1.6, 'sawtooth', 0.18, 0.6, 0, 400); noise(1.4, 0.3, 200, 0.8, 'lowpass', 0, 0.5); tone(41, 2, 'sine', 0.4, 0.7); },
  bossHit() { noise(0.15, 0.3, 700, 1); tone(110, 0.25, 'sine', 0.3, 0.5); },
  victory() { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(midi(60 + s), 1.2, 'triangle', 0.08, 0, i * 0.09)); tone(midi(36), 2, 'sine', 0.3); },
  evolve() { for (let i = 0; i < 12; i++) tone(midi(55 + i * 2), 0.5, 'sine', 0.05, 1, i * 0.08); },
  death() { tone(330, 1.6, 'sawtooth', 0.1, 0.15, 0, 900); noise(1.3, 0.3, 600, 0.6, 'lowpass', 0, 0.2); },
  splash() { noise(0.4, 0.2, 1200, 0.8, 'bandpass', 0, 0.3); },
  rumble() { tone(36, 2.2, 'sine', 0.4, 0.8); noise(2, 0.22, 140, 0.7, 'lowpass'); },
};

// ---------------- generative music ----------------
// each stage passes a mood; bosses switch to a driving variant
const Music = { cfg: null, next: 0, step: 0, gain: 1 };
function musicSet(cfg) { if (Music.cfg && cfg && Music.cfg.id === cfg.id) return; Music.cfg = cfg; Music.step = 0; if (AC) Music.next = AC.currentTime + 0.12; }
const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], phryg: [0, 1, 3, 5, 7, 8, 10], penta: [0, 2, 4, 7, 9, 12, 14] };
const deg = (cfg, d) => { const s = SCALES[cfg.scale], o = Math.floor(d / s.length); return cfg.root + s[((d % s.length) + s.length) % s.length] + 12 * o; };
function musicTick() {
  if (!AC || !Music.cfg || SAVE.muted) { if (AC) Music.next = Math.max(Music.next, AC.currentTime); return; }
  const c = Music.cfg, spb = 60 / c.bpm / 2;
  if (Music.next < AC.currentTime - 0.2) Music.next = AC.currentTime + 0.05;
  while (Music.next < AC.currentTime + 0.18) { scheduleStep(c, Music.step, Music.next, spb); Music.next += spb; Music.step++; }
}
function scheduleStep(c, s, t, spb) {
  const bar = Math.floor(s / 8) % c.prog.length, chord = c.prog[bar], b = s % 8;
  const v = c.vol || 1;
  if (b === 0) { [0, 2, 4].forEach(k => tone(midi(deg(c, chord + k)), spb * 8.5, c.pad || 'sine', 0.018 * v, 0, 0, 1200, musBus, t)); }
  if (c.boss) {
    if (b % 2 === 0) { tone(midi(deg(c, chord) - 24), spb * 0.9, 'sawtooth', 0.05 * v, 0, 0, 500, musBus, t); }
    if (b === 0 || b === 4) { tone(110, 0.25, 'sine', 0.35 * v, 0.3, 0, 0, musBus, t); }
    if (b === 2 || b === 6) noise(0.12, 0.12 * v, 1800, 0.8, 'bandpass', 0, 0, musBus, t);
    if (b % 2 === 1) noise(0.04, 0.05 * v, 8000, 1, 'highpass', 0, 0, musBus, t);
    if (b === 3 || b === 7) tone(midi(deg(c, chord + 4 + (s % 3))), spb * 0.8, 'square', 0.02 * v, 0, 0, 1800, musBus, t);
  } else {
    if (b === 0 || (b === 4 && c.bassBusy)) tone(midi(deg(c, chord) - 12), spb * 3.5, 'triangle', 0.05 * v, 0, 0, 0, musBus, t);
    const pat = c.arp; if (pat && pat[b] !== null && pat[b] !== undefined) tone(midi(deg(c, chord + pat[b]) + 12), spb * 1.6, c.lead || 'triangle', 0.022 * v, 0, 0, 2400, musBus, t);
  }
}
const MOODS = {
  menu: { id: 'menu', root: 57, scale: 'dorian', bpm: 76, prog: [0, 5, 3, 4], arp: [0, null, 2, 4, null, 2, 7, null] },
  shop: { id: 'shop', root: 60, scale: 'lydian', bpm: 92, prog: [0, 3, 4, 0], arp: [0, 4, 2, 4, 7, 4, 2, 4], bassBusy: true },
};

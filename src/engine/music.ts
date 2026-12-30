// The shared leitmotif and the per-world arrangements (spec 2.3, 2.18).
// The original Deepmaw synth plays everything; this module only adds data and a "sting" player.
import type { DeepAPI, MusicCfg } from '../realms/deep/types';

/**
 * The leitmotif: eight scale degrees that every world arranges in its own way.
 * It rises like a question and falls back one step short of home — the game never fully resolves.
 */
export const LEITMOTIF: { d: number; len: number }[] = [
  { d: 0, len: 1 }, { d: 2, len: 1 }, { d: 4, len: 2 }, { d: 3, len: 1 },
  { d: 2, len: 1 }, { d: 5, len: 2 }, { d: 4, len: 1 }, { d: 1, len: 3 },
];

export interface Arrangement { root: number; scale: string; bpm: number; wave: OscillatorType; filt: number; octave: number; vol: number }

export const ARRANGEMENTS: Record<string, Arrangement> = {
  nexus: { root: 50, scale: 'phryg', bpm: 66, wave: 'triangle', filt: 1400, octave: 12, vol: 0.05 },
  deep: { root: 45, scale: 'minor', bpm: 72, wave: 'sine', filt: 1800, octave: 12, vol: 0.06 },
  skyward: { root: 67, scale: 'major', bpm: 120, wave: 'triangle', filt: 3200, octave: 12, vol: 0.05 },
  irontide: { root: 41, scale: 'minor', bpm: 92, wave: 'sawtooth', filt: 700, octave: 0, vol: 0.045 },
  grotto: { root: 57, scale: 'lydian', bpm: 60, wave: 'sine', filt: 2400, octave: 12, vol: 0.05 },
  armada: { root: 43, scale: 'dorian', bpm: 58, wave: 'sawtooth', filt: 900, octave: 0, vol: 0.04 },
  undertow: { root: 57, scale: 'dorian', bpm: 104, wave: 'square', filt: 3600, octave: 12, vol: 0.03 },
  smallworld: { root: 62, scale: 'lydian', bpm: 84, wave: 'triangle', filt: 2600, octave: 12, vol: 0.05 },
  rush: { root: 62, scale: 'major', bpm: 132, wave: 'square', filt: 1800, octave: 12, vol: 0.035 },
  reveal: { root: 38, scale: 'phryg', bpm: 50, wave: 'sine', filt: 900, octave: 0, vol: 0.05 },
};

/** Play the leitmotif once in a world's arrangement. Used by every Seam. */
export function playLeitmotif(D: DeepAPI, world: string, speed = 1, delay = 0) {
  const A = ARRANGEMENTS[world] || ARRANGEMENTS.nexus;
  const AC = D.audio.AC;
  if (!AC || D.SAVE.muted) return;
  const sc = D.audio.SCALES[A.scale];
  const beat = 60 / A.bpm / 2 / speed;
  let t = AC.currentTime + 0.05 + delay;
  for (const n of LEITMOTIF) {
    const deg = n.d, o = Math.floor(deg / sc.length), note = A.root + sc[((deg % sc.length) + sc.length) % sc.length] + 12 * o + A.octave;
    D.audio.tone(D.audio.midi(note), beat * n.len * 1.6, A.wave, A.vol, 0, 0, A.filt, D.audio.musBus, t);
    t += beat * n.len;
  }
}

/** Background music for the new realms, built on the original generative system. */
export const ODYSSEY_MOODS: Record<string, MusicCfg> = {
  // The Nexus: slow phrygian, a candle-lit organ pad, the leitmotif's first four notes in the arp.
  nexus: { id: 'nexus', root: 50, scale: 'phryg', bpm: 62, prog: [0, 1, 5, 3], arp: [0, null, 2, null, 4, null, 3, null], pad: 'triangle', lead: 'sine', vol: 0.9 },
  nexusLit: { id: 'nexusLit', root: 50, scale: 'dorian', bpm: 66, prog: [0, 3, 5, 4], arp: [0, null, 2, 4, null, 3, 2, null], pad: 'triangle', lead: 'triangle', vol: 0.9 },
  studio: { id: 'studio', root: 53, scale: 'minor', bpm: 54, prog: [0, 5, 3, 6], arp: [0, null, null, 4, null, null, 7, null], pad: 'sine', lead: 'sine', vol: 0.8 },
  // Skyward: bouncy, major, almost too sweet; the arp is the leitmotif's opening in 6/8-ish triplets, with one wrong note.
  skyward: { id: 'skyward', root: 67, scale: 'major', bpm: 108, prog: [0, 4, 5, 3], arp: [0, 2, 4, 2, 4, 7, 4, 2, 0, 2, 4, 6], pad: 'triangle', lead: 'triangle', vol: 0.85 },
  skyFlight: { id: 'skyFlight', root: 69, scale: 'lydian', bpm: 126, prog: [0, 3, 4, 3], arp: [0, 4, 7, 4, 9, 7, 4, 2], pad: 'sine', lead: 'triangle', bassBusy: true, vol: 0.85 },
  skyNight: { id: 'skyNight', root: 62, scale: 'dorian', bpm: 84, prog: [0, 5, 3, 4], arp: [0, null, 4, null, 7, null, 9, null], pad: 'sine', lead: 'sine', vol: 0.8 },
  skyDefense: { id: 'skyDefense', root: 64, scale: 'major', bpm: 132, prog: [0, 5, 3, 4], arp: [0, 2, 4, 0, 7, 4, 2, 4], pad: 'triangle', lead: 'square', bassBusy: true, vol: 0.75 },
  // the Rush: a barrel organ, a little too fast, playing the leitmotif as if it had always been a happy tune
  rush: { id: 'rush', root: 62, scale: 'major', bpm: 132, prog: [0, 3, 4, 0], arp: [0, 2, 4, null, 3, 2, 5, 4], pad: 'triangle', lead: 'square', bassBusy: true, vol: 0.6 },
  rushStreet: { id: 'rushStreet', root: 62, scale: 'major', bpm: 96, prog: [0, 5, 3, 4], arp: [0, null, 2, 4, null, 3, 2, 5, 4, null, 1, null], pad: 'triangle', lead: 'triangle', vol: 0.65 },
  // the Grotto: slow lydian, soft sine pads, long gaps between notes; the leitmotif's first two notes, like breathing
  grotto: { id: 'grotto', root: 57, scale: 'lydian', bpm: 52, prog: [0, 3, 4, 3], arp: [0, null, null, 2, null, null, 4, null, null, null, null, null], pad: 'sine', lead: 'sine', vol: 0.7 },
  // Iron Tide: a low, grinding minor march; the leitmotif in the bass like an engine turning over
  iron: { id: 'iron', root: 41, scale: 'minor', bpm: 80, prog: [0, 5, 3, 4], arp: [0, null, null, 0, null, 3, null, null], pad: 'sawtooth', lead: 'triangle', vol: 0.6 },
  ironBattle: { id: 'ironBattle', root: 43, scale: 'phryg', bpm: 112, prog: [0, 1, 0, 5], arp: [0, 0, 3, 0, 5, 0, 3, 1], pad: 'sawtooth', lead: 'square', bassBusy: true, boss: true, vol: 0.55 },
  // the Eras: the city's own theme, in major, a bell and a small organ; and the Coral Kingdom, breathing
  fair: { id: 'fair', root: 60, scale: 'major', bpm: 104, prog: [0, 4, 3, 0], arp: [0, 2, 4, null, 2, 4, 5, null, 4, 2, 1, null], pad: 'triangle', lead: 'triangle', vol: 0.7 },
  launch: { id: 'launch', root: 65, scale: 'major', bpm: 76, prog: [0, 3, 0, 4], arp: [0, null, 4, null, 2, null, 5, null, 4, null, null, null], pad: 'sine', lead: 'triangle', vol: 0.7 },
  festival: { id: 'festival', root: 62, scale: 'major', bpm: 92, prog: [0, 3, 4, 0], arp: [0, null, 2, 4, null, 3, 2, null, 5, null, 4, 1], pad: 'triangle', lead: 'triangle', vol: 0.75 },
  coral: { id: 'coral', root: 57, scale: 'lydian', bpm: 60, prog: [0, 4, 3, 0], arp: [0, null, 2, null, 4, null, 3, 2, null, 5, null, 4], pad: 'sine', lead: 'sine', vol: 0.85 },
  login: { id: 'login', root: 33, scale: 'phryg', bpm: 40, prog: [0, 1], arp: [null, null, null, null, null, null, null, null], pad: 'sine', vol: 0.6 },
};

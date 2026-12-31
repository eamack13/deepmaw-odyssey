// Typed view of the original Deepmaw engine (src/realms/deep/legacy/*.js).
// The engine is plain JavaScript stitched into one factory by vite.config.ts; this file
// describes the parts of its API that the TypeScript shell uses.

/* eslint-disable @typescript-eslint/no-explicit-any */
export type DeepSave = {
  pearls: number;
  cleared: number;
  form: number;
  up: Record<string, number>;
  ab: Record<string, boolean>;
  relics: Record<string, boolean[]>;
  stars: Record<string, { clear?: boolean; relics?: boolean; flawless?: boolean; seenBoss?: boolean }>;
  best: Record<string, number>;
  feats: Record<string, boolean>;
  seenShop: boolean;
  hard: boolean;
  stats: Record<string, number>;
  muted: boolean;
  ending: boolean;
  newShop: string[];
  [k: string]: any;
};

export interface DeepEnv {
  canvas: HTMLCanvasElement;
  loadSave(fresh: () => DeepSave): DeepSave;
  persist(save: DeepSave): void;
  /** Odyssey hooks called from inside the original game. */
  hooks: {
    revealed(): boolean;
    onReveal(): void;
    onNewGame(): void;
    onToNexus(): void;
    onStageClear(si: number, first: boolean): void;
    onEvent(kind: string, data?: any): void;
    openSaveCodes(): void;
    sessionNumber(): number;
    /** how much shake and flash the player wants, 0..1 */
    feel(): { shake: number; flash: number };
    /** extra pearls for a finished dive, from the Swimming skill (none before the Reveal) */
    swimPerk(pearls: number): number;
    /** dark dives (night.js): whether they are open, what day it is, and one more done */
    /** what the Refraction changes (facet.js): the rules in force, the borrowed ability, and who likes you best */
    rules(): string[]; kept(k: string): boolean; verb(): string; bestFriend(): string; tideAt(t: number): { dir: number; warn: number }; giftFor(pearls: number): number; /** a dive with nobody in it, and one chair (once in a save) */ odd(seen?: boolean): boolean;
    nightOpen(): boolean; today(): number; onNight(stage: string, clean: boolean): void;
  };
}

export type TxtFn = (s: string, x: number, y: number, size: number, col: string, align?: CanvasTextAlign, font?: string, weight?: number, alpha?: number) => void;

export interface DeepAPI {
  G: any;
  readonly PL: any;
  readonly LV: any;
  SAVE: DeepSave;
  frame(dt: number): void;
  startStage(si: number, o?: { bossOnly?: boolean }): void;
  freshSave(): DeepSave;
  persist(): void;
  resize(): void;
  setView(): void;
  checkFeats(): void;
  V: { w: number; h: number; sc: number; dpr: number };
  ctx: CanvasRenderingContext2D;
  cv: HTMLCanvasElement;
  Input: {
    keys: Record<string, boolean>;
    pressed: Record<string, boolean>;
    mx: number;
    my: number;
    mdown: boolean;
    clicks: { x: number; y: number }[];
    rclick: boolean;
    mouseMode: boolean;
    touch: boolean;
    wheel: number;
  };
  ACT: Record<string, string[]>;
  hit(a: string): boolean;
  held(a: string): boolean;
  clickIn(x: number, y: number, w: number, h: number): boolean;
  hover(x: number, y: number, w: number, h: number): boolean;
  endInputFrame(): void;
  audio: {
    audioInit(): void;
    duck(sec: number, to?: number): void;
    tone(freq: number, dur: number, type?: OscillatorType, vol?: number, slide?: number, delay?: number, filt?: number, bus?: AudioNode | null, at?: number): void;
    noise(dur: number, vol: number, freq: number, q?: number, type?: BiquadFilterType, delay?: number, sweep?: number, bus?: AudioNode | null, at?: number): void;
    musicSet(cfg: MusicCfg | null): void;
    musicTick(): void;
    setMuted(m: boolean): void;
    SFX: Record<string, (...a: any[]) => void>;
    MOODS: Record<string, MusicCfg>;
    midi(n: number): number;
    SCALES: Record<string, number[]>;
    readonly AC: AudioContext | null;
    readonly musBus: GainNode | null;
    readonly sfxBus: GainNode | null;
  };
  ui: {
    txt: TxtFn;
    wrap(s: string, x: number, y: number, maxW: number, size: number, col: string, lh?: number, align?: CanvasTextAlign, weight?: number): number;
    panel(x: number, y: number, w: number, h: number, fill?: string, stroke?: string, r?: number): void;
    button(x: number, y: number, w: number, h: number, label: string, o?: { primary?: boolean; disabled?: boolean; key?: string | null; size?: number; icon?: string }): boolean;
    rr(x: number, y: number, w: number, h: number, r: number): void;
    pearlCount(x: number, y: number, n: number, size?: number, align?: string): void;
    showToast(s: string, col?: string): void;
    /** low: one at a time along the bottom edge, so a toast never covers an open panel */
    toastBox(): { w: number; bottom: number };
    drawToasts(dt: number, low?: boolean): void;
    drawUIParts(dt: number): void;
    menuBackdrop(t: number, depth?: number): void;
    heroPreview(x: number, y: number, s: number, t: number, o?: any): void;
    drawIcon(k: string, x: number, y: number, s: number, col: string): void;
    drawPearl(x: number, y: number, r: number, big?: boolean): void;
    drawRelic(x: number, y: number, s: number, t: number): void;
    drawHeart(x: number, y: number, s: number, fill: number): void;
    glow(x: number, y: number, r: number, col: string, a?: number): void;
    grad(x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient;
    radial(x: number, y: number, r0: number, r1: number, stops: [number, string][]): CanvasGradient;
    eyeAt(x: number, y: number, r: number, iris?: string, look?: number, white?: string): void;
    drawHero(s: number, o: any): void;
    drawFish(L: number, h: number, o: any): void;
    ART: Record<string, (e: any) => void>;
    fmt(n: number): string;
    fmtTime(s: number): string;
  };
  data: {
    STAGES: any[];
    UPGRADES: any[];
    ABILITIES: any[];
    FEATS: any[];
    HERO_FORMS: any[];
    FORMS: any[];
    EDEF: Record<string, any>;
    BOSS_MAKERS: Record<string, () => any>;
    totalRelics(): number;
    starsFor(i: number): number;
  };
  util: {
    clamp(v: number, a: number, b: number): number;
    lerp(a: number, b: number, t: number): number;
    damp(a: number, b: number, k: number, dt: number): number;
    mulberry(seed: number): () => number;
    easeOut(t: number): number;
    easeInOut(t: number): number;
    easeBack(t: number): number;
    mix(a: string, b: string, t: number): string;
    rgba(h: string, a: number): string;
    hex2rgb(h: string): [number, number, number];
    TAU: number;
    FONT_T: string;
    FONT_U: string;
    RM: boolean;
  };
  setSave(s: Partial<DeepSave>): void;
}

export interface MusicCfg {
  id: string;
  root: number;
  scale: string;
  bpm: number;
  prog: number[];
  arp?: (number | null)[];
  lead?: OscillatorType;
  pad?: OscillatorType;
  bassBusy?: boolean;
  boss?: boolean;
  vol?: number;
}

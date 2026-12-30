// The dialogue system: data-driven scenes, choices and their effects on the shared state.
import { LORE_BY_ID } from '../lore/entries';
import { perk } from '../systems/account';
import type { CharId, GameState, Traits } from '../state/gamestate';
import { cast, recast } from './cast';
import { on } from '../refraction/mutators';
import { rhyme } from '../refraction/rules';
import { clampTrait } from '../state/gamestate';
import { relLevel, REL_LEVELS, CHARS } from './characters';
import { portraitSpec, describePortrait } from '../portrait/spec';

export type Speaker = CharId | 'you' | 'narr' | 'sys' | 'gran';
export type Text = string | ((c: Ctx) => string);
export interface Line { s: Speaker; t: Text; cond?: (c: Ctx) => boolean }
export interface Effects {
  aff?: Partial<Record<CharId, number>>;
  traits?: Partial<Traits>;
  flags?: Record<string, number | boolean | string>;
  quests?: Record<string, 'active' | 'done'>;
  lore?: string[];
  history?: string[];
  tideMarks?: number;
  pearls?: number;
  romance?: CharId;
  event?: string; // a named event the realm reacts to (e.g. 'kindle', 'openStudio')
}
export interface Choice { t: Text; to?: string; fx?: Effects; cond?: (c: Ctx) => boolean }
export interface Scene {
  id: string;
  who?: CharId; // whose scene this is (marks them met, records it as seen)
  lines: Line[];
  choices?: Choice[];
  fx?: Effects; // applied when the scene ends (or when choices are shown, before choosing)
  next?: string; // continue into another scene
}
export interface Ctx { s: GameState; name: string; portrait: string; flag(k: string): number | boolean | string | undefined; aff(c: CharId): number; level(c: CharId): number; lit: number }

export function makeCtx(s: GameState): Ctx {
  let p: string | null = null;
  return {
    s,
    name: s.odyssey.name || 'Diver',
    get portrait() { return (p ??= describePortrait(portraitSpec(s))); },
    flag: (k) => s.odyssey.flags[k],
    aff: (c) => s.rel[c].aff,
    level: (c) => relLevel(s.rel[c].aff),
    lit: s.odyssey.lampsLit,
  };
}

export const resolve = (t: Text, c: Ctx) => (typeof t === 'function' ? t(c) : t).replace(/\{name\}/g, c.name);

export interface EffectReport { messages: { text: string; col: string }[]; events: string[] }

/** Apply effects to the state and report what visibly changed (every change is shown to the player). */
export function applyEffects(s: GameState, fx: Effects | undefined, rep: EffectReport = { messages: [], events: [] }): EffectReport {
  if (!fx) return rep;
  if (fx.aff) for (const [k, v] of Object.entries(fx.aff) as [CharId, number][]) {
    const r = s.rel[k], before = relLevel(r.aff);
    r.aff = Math.max(0, Math.min(100, r.aff + v));
    const after = relLevel(r.aff);
    if (after > before) {
      rep.messages.push({ text: `${CHARS[k]?.name ?? k}: ${REL_LEVELS[after].name}`, col: CHARS[k]?.color ?? '#fff' });
      if (CHARS[k]) s.portrait.history.push(CHARS[k].color);
    } else if (v > 0) rep.messages.push({ text: `${CHARS[k]?.name ?? k} ♥`, col: CHARS[k]?.color ?? '#fff' });
  }
  if (fx.traits) for (const [k, v] of Object.entries(fx.traits) as [keyof Traits, number][]) s.traits[k] = clampTrait(s.traits[k] + v);
  if (fx.flags) Object.assign(s.odyssey.flags, fx.flags);
  if (fx.quests) for (const [k, v] of Object.entries(fx.quests)) {
    if (s.odyssey.quests[k] !== v) rep.messages.push({ text: v === 'done' ? `Done: ${questName(k)}` : `New: ${questName(k)}`, col: '#ffe28a' });
    s.odyssey.quests[k] = v;
  }
  if (fx.lore) for (const id of fx.lore) if (!s.lore.found.includes(id)) { s.lore.found.push(id); rep.messages.push({ text: `Lore found: ${LORE_BY_ID[id]?.title ?? id}`, col: '#c8b8ff' }); }
  if (fx.history) s.portrait.history.push(...fx.history);
  if (fx.tideMarks) { s.wallet.tideMarks += fx.tideMarks; rep.messages.push({ text: `+${fx.tideMarks} Tide Mark${fx.tideMarks > 1 ? 's' : ''}`, col: '#9fe0c0' }); }
  if (fx.pearls) { const n = fx.pearls > 0 ? Math.round(perk(s, 'heart', fx.pearls)) : fx.pearls; s.deep.pearls += n; rep.messages.push({ text: `${n > 0 ? '+' : ''}${n} pearls`, col: '#fff4d6' }); }
  if (fx.romance) s.rel[fx.romance].romance = true;
  if (fx.event) rep.events.push(fx.event);
  if (s.portrait.history.length > 64) s.portrait.history.splice(0, s.portrait.history.length - 64);
  return rep;
}

// quest names live with the quest data; a small registry keeps this module free of imports cycles
const QUEST_NAMES: Record<string, string> = {};
export function registerQuests(q: Record<string, string>) { Object.assign(QUEST_NAMES, q); }
export function questName(k: string) { return QUEST_NAMES[k] || k; }

/** Runs one scene at a time: which line is showing, which choices are available. */
export class DialogueRunner {
  scene: Scene;
  lines: Line[];
  i = 0;
  shown = 0; // characters revealed (typewriter)
  done = false;
  choosing = false;
  readonly report: EffectReport = { messages: [], events: [] };
  constructor(public s: GameState, public scenes: Record<string, Scene>, start: string) {
    this.seed = Math.floor(s.time.total); this.scene = this.load(start);
    this.lines = this.filtered();
  }
  private seed = 0;
  private load(id: string): Scene {
    const sc = this.scenes[id];
    if (!sc) throw new Error('Missing scene ' + id);
    if (sc.who) { const r = this.s.rel[sc.who]; r.met = true; if (!r.seen.includes(sc.id)) r.seen.push(sc.id); }
    return sc;
  }
  private filtered() { const c = makeCtx(this.s); return this.scene.lines.filter((l) => !l.cond || l.cond(c)); }
  get ctx() { return makeCtx(this.s); }
  get line(): Line | null { return this.lines[this.i] ?? null; }
  text(): string {
    const l = this.line; if (!l) return ''; recast(this.s); const raw = resolve(l.t, this.ctx), t = this.scene.id.startsWith('fair_') || this.scene.id.startsWith('act_') || this.scene.id.startsWith('stall_') ? raw : cast(raw);
    // x-rhyme: whoever speaks last has to add something, and would rather not
    if (on(this.s, 'x-rhyme') && this.i === this.lines.length - 1) { const r = rhyme(l.s, this.scene.id.length + this.seed); if (r) return `${t} … ${r}`; }
    return t;
  }
  choices(): Choice[] { const c = this.ctx; return (this.scene.choices || []).filter((ch) => !ch.cond || ch.cond(c)); }
  /** advance: finishes the typewriter first, then moves to the next line */
  advance(): void {
    if (this.done || this.choosing) return;
    const full = this.text().length;
    if (this.shown < full) { this.shown = full; return; }
    if (this.i < this.lines.length - 1) { this.i++; this.shown = 0; return; }
    const ch = this.choices();
    if (ch.length) { applyEffects(this.s, this.scene.fx, this.report); this.choosing = true; return; }
    this.finishScene(this.scene.next);
  }
  choose(k: number) {
    if (!this.choosing) return;
    const ch = this.choices()[k];
    if (!ch) return;
    this.choosing = false;
    applyEffects(this.s, ch.fx, this.report);
    this.goto(ch.to);
  }
  private finishScene(next?: string) {
    applyEffects(this.s, this.scene.fx, this.report);
    this.goto(next);
  }
  private goto(next?: string) {
    if (!next) { this.done = true; return; }
    this.scene = this.load(next);
    this.lines = this.filtered();
    this.i = 0; this.shown = 0;
    if (!this.lines.length) this.advance();
  }
  tick(dt: number, cps = 75) { if (!this.choosing && !this.done) this.shown = Math.min(this.text().length, this.shown + dt * cps); }
}

// Contextual, adaptive hints (docs/research/onboarding-ui.md, rules 1–5): a hint appears only when its situation holds
// and the player hasn't done the thing after a delay; it never pauses play; it retires for good once the player has
// done it twice (remembered in the save). At most one hint shows at a time, at most 8 words.

export interface HintDef {
  id: string;
  /** ≤ 8 words */
  text: string;
  /** seconds the situation must hold (with the action undone) before the hint shows */
  delay: number;
  /** the situation in which the hint is relevant */
  when: () => boolean;
  /** true on frames when the player is doing the thing (counted on rising edges) */
  doing: () => boolean;
}

export class Hints {
  private timers = new Map<string, number>();
  private was = new Map<string, boolean>();
  private shown: { def: HintDef; t: number } | null = null;
  constructor(private defs: HintDef[], private flags: Record<string, unknown>) {
    for (const d of defs) if (d.text.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length > 8) throw new Error(`hint too long: ${d.id}`);
  }
  retired(id: string) { return Number(this.flags['hint_' + id] ?? 0) >= 2; }
  update(dt: number) {
    for (const d of this.defs) {
      if (this.retired(d.id)) continue;
      const now = d.doing(), before = this.was.get(d.id) ?? false; this.was.set(d.id, now);
      if (now && !before) { this.flags['hint_' + d.id] = Number(this.flags['hint_' + d.id] ?? 0) + 1; this.timers.set(d.id, 0); }
      if (now || !d.when()) { this.timers.set(d.id, 0); continue; }
      this.timers.set(d.id, (this.timers.get(d.id) ?? 0) + dt);
    }
    // keep the current hint until it's done or irrelevant; then pick the next due one
    if (this.shown) {
      const d = this.shown.def;
      if (this.retired(d.id) || d.doing() || !d.when()) this.shown = null; else this.shown.t += dt;
    }
    if (!this.shown) { const due = this.defs.find((d) => !this.retired(d.id) && (this.timers.get(d.id) ?? 0) >= d.delay); if (due) this.shown = { def: due, t: 0 }; }
  }
  /** the hint to draw, with a 0..1 fade */
  current(): { text: string; alpha: number } | null {
    if (!this.shown) return null;
    return { text: this.shown.def.text, alpha: Math.min(1, this.shown.t / 0.35) };
  }
}

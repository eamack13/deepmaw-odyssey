// Where an evening happens (src/story/evenings.ts): two places, a camera, and how the two of you are sitting or standing.
// Nobody walks there. The picture goes dark, and you're there; afterwards it goes dark, and you're back where you were.
import type { Stage, Who } from '../../story/evenings';
import { GROUND_Y } from './plaza';
import { onCity } from './places';

type P4 = [number, number, number, number]; // x, floor, z, heading
export interface StageDef { me: P4; them: P4; sit: boolean; cam: [number, number, number]; look: [number, number, number]; drift: [number, number]; music: string; dry?: [number, number, number, number] }
const G = GROUND_Y, TOP = G - 2.1 + 30.8;
/** the Dark Hour (src/story/darkHour.ts): the top of the Steps looking out through the Tide Gate; and forty feet down, at a blue door */
export const DARK: { steps: StageDef; door: StageDef } = {
  steps: { me: [-2.15, G - 0.96, 16.6, 0.22], them: [2.1, G - 0.96, 16.55, -0.22], sit: false, cam: [0.15, G + 3.0, 10.2], look: [0, G - 2.2, 22.4], drift: [0.22, 0.1], music: 'studio' },
  door: { me: [1.5, -12, 65.7, 0.45], them: [2.75, -12, 64.7, -0.65], sit: false, cam: [-2.5, -9.75, 61.2], look: [0.45, -10.95, 68], drift: [0.3, 0.08], music: 'studio' },
};
export const STAGES: Record<Stage, StageDef> = {
  // the top of the Salt Steps, looking in at the two of you with the town and the Lighthouse behind
  steps: { me: [-0.42, G, 11.5, 0.12], them: [0.42, G, 11.5, -0.14], sit: true, cam: [1.3, G + 1.15, 14.5], look: [0, G + 1.42, 11], drift: [0.5, 0.1], music: 'nexusLit' },
  // the gallery, outside the glass
  gallery: { me: [-0.5, TOP, -15.35, 0.35], them: [0.45, TOP, -15.3, -0.35], sit: false, cam: [2.6, TOP + 1.9, -10.6], look: [0, TOP + 1.25, -15.6], drift: [0.45, 0.12], music: 'studio' },
  // the empty square
  square: { me: [-0.5, G, 5.2, Math.PI / 2], them: [0.5, G, 5.2, -Math.PI / 2], sit: false, cam: [0.4, G + 1.35, 9.6], look: [0, G + 1.15, 5.2], drift: [1.5, 0.15], music: 'festival' },
  // one small awning in Lantern Lane, and the rain all round it
  awning: { me: [-23.95, G, -5.42, 0.2], them: [-23.25, G, -5.42, -0.2], sit: false, cam: [-22.9, G + 1.5, -1.2], look: [-23.6, G + 1.3, -5.6], drift: [0.35, 0.08], music: 'nexus', dry: [-24.5, -22.7, -6.2, -4.9] },
  // the end of the west pier, from behind, with the whole sea in front
  pier: { me: [-19.75, 0.1, 16.95, 0.08], them: [-18.95, 0.1, 17.1, -0.1], sit: true, cam: [-18.2, 1.75, 13.6], look: [-19.6, 0.95, 18.6], drift: [0.35, 0.08], music: 'launch' },
};
/** the same evenings in the new city, each composed afresh for where it now happens */
const HIGH = G + 42.1, DEEP = 20.4;
const NEW_STAGES: Record<Stage, StageDef> = {
  // the top step, the two of you from below, the dinosaur over one shoulder and the tower over the other
  steps: { me: [-0.42, G, 29.6, 0.12], them: [0.42, G, 29.6, -0.14], sit: true, cam: [1.7, G + 0.9, 33.0], look: [-0.1, G + 1.35, 29], drift: [0.5, 0.1], music: 'nexusLit' },
  // outside the glass, with the whole city under your boots
  gallery: { me: [-0.5, HIGH, 4.35, 0.35], them: [0.45, HIGH, 4.4, -0.35], sit: false, cam: [3.3, HIGH + 1.9, 8.8], look: [0, HIGH + 1.2, 4.1], drift: [0.45, 0.12], music: 'studio' },
  // the paving between the fountain and the inn's window
  square: { me: [0.3, G, 22.6, Math.PI / 2], them: [1.3, G, 22.6, -Math.PI / 2], sit: false, cam: [2.2, G + 1.3, 27.0], look: [0.8, G + 1.2, 22.6], drift: [1.5, 0.15], music: 'festival' },
  // one small awning against the terrace wall in the Well court
  awning: { me: [-23.75, G, -12.05, 0.2], them: [-23.05, G, -12.05, -0.2], sit: false, cam: [-21.9, G + 1.45, -8.0], look: [-23.5, G + 1.3, -12.2], drift: [0.35, 0.08], music: 'nexus', dry: [-24.7, -22.1, -13, -11.5] },
  // the edge of the harbour, feet over the water
  pier: { me: [-24.4, G - 0.6, 37.55, 0.08], them: [-23.6, G - 0.6, 37.5, -0.1], sit: true, cam: [-22.7, G + 1.05, 34.2], look: [-24.1, G + 0.25, 39.4], drift: [0.35, 0.08], music: 'launch' },
};
const NEW_DARK: { steps: StageDef; door: StageDef } = {
  steps: { me: [-2.3, G - 0.9, 34.8, 0.22], them: [2.3, G - 0.9, 34.8, -0.22], sit: false, cam: [0.15, G + 2.9, 28.4], look: [0, G - 2.2, 41], drift: [0.22, 0.1], music: 'studio' },
  door: { ...DARK.door, me: [1.5, -12, 65.7 + DEEP, 0.45], them: [2.75, -12, 64.7 + DEEP, -0.65], cam: [-2.5, -9.75, 61.2 + DEEP], look: [0.45, -10.95, 68 + DEEP] },
};
const OLD_STAGES = { ...STAGES }, OLD_DARK = { ...DARK };
onCity((c) => { Object.assign(STAGES, c === 'new' ? NEW_STAGES : OLD_STAGES); Object.assign(DARK, c === 'new' ? NEW_DARK : OLD_DARK); });
export class EveningStage {
  k = 0; private dir = 0; private then: (() => void) | null = null;
  on: { def: StageDef; who: Who; stage: Stage; t: number } | null = null;
  get busy() { return this.dir !== 0; }
  /** the picture goes dark; `then` happens while it is; the picture comes back */
  cut(then: () => void) { this.then = () => { this.spin = 0; then(); }; this.dir = 1; }
  step(dt: number) { if (this.on) this.on.t += dt; if (!this.dir) return; this.k += this.dir * dt * 1.7; if (this.k >= 1.12 && this.dir > 0) { this.dir = -1; this.k = 1.12; const f = this.then; this.then = null; f?.(); } else if (this.k <= 0 && this.dir < 0) { this.k = 0; this.dir = 0; } }
  /** the point they go round */ private get mid() { return this.on?.stage === 'square' && STAGES.square ? STAGES.square.look[0] : 0; }
  /** going round, slowly, and minding the drain */
  spin = 0;
  dance(dt: number, on: boolean): { me: P4; them: P4 } | null {
    if (!this.on || (!on && this.spin === 0)) return null; if (on) this.spin += dt * 0.55; const a = this.spin, [x0, y, z0] = [this.mid, this.on.def.me[1], this.on.def.me[2]], r = 0.46, c = Math.cos(a) * r, q = Math.sin(a) * r, h = Math.atan2(c, -q);
    return { me: [x0 - c, y, z0 + q, h], them: [x0 + c, y, z0 - q, h + Math.PI] };
  }
  /** the camera, drifting a little, as if it were trying not to be noticed */
  shot(calm: boolean) { const { def, t } = this.on!, a = calm ? 0 : Math.sin(t * 0.13), b = calm ? 0 : Math.sin(t * 0.09 + 1); return { cam: [def.cam[0] + a * def.drift[0], def.cam[1] + b * def.drift[1], def.cam[2]] as [number, number, number], look: def.look }; }
}

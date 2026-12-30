// The realm interface (spec 2.18). Every world and every view implements it.
import type { GameState } from '../state/gamestate';

export type RealmId = 'deep' | 'reveal' | 'nexus2d' | 'nexus3d' | 'skyward' | 'irontide' | 'grotto' | 'armada' | 'smallworld' | 'rush' | 'undertow' | 'refraction';

export interface RealmResult {
  /** where the player should go next (if the realm decided) */
  next?: RealmId;
  /** anything worth reporting to the shared systems */
  data?: Record<string, unknown>;
}

export interface Realm {
  readonly id: RealmId;
  /** '2d' realms draw on the shared 2D canvas; '3d' realms own a WebGL canvas. */
  readonly dim: '2d' | '3d';
  /** Which world's playtime this realm counts toward (feeds the Portrait). */
  readonly world: import('../state/gamestate').WorldId;
  enter(state: GameState, from: RealmId | null, data?: Record<string, unknown>): void;
  /** Advance the simulation by dt seconds (variable; realms that need it run their own fixed step). */
  update(dt: number): void;
  /** Draw the current frame. */
  render(): void;
  exit(): RealmResult;
  /** True when the realm consumed input this frame through its own fixed-step logic (the Deep). */
  readonly ownsInputFrame?: boolean;
  /** True while the realm is taking typed text (global hotkeys like M for mute are suspended). */
  readonly capturesText?: boolean;
  /** True while a large panel covers the middle of the screen (toasts move out of its way). */
  readonly panelOpen?: boolean;
  /** True while nothing may cover the view (a battle): toasts wait, and are shown afterwards. */
  readonly holdToasts?: boolean;
}

# Audit of the original Deepmaw source (M0)

The original game is in `original/deepmaw/` (kept untouched for reference). The working copy is
`src/realms/deep/legacy/` and every change there is marked with an `ODYSSEY` comment.

## Size and shape

| File | Lines | What it does |
|---|---|---|
| `core.js` | 185 | maths helpers, the canvas and its 1000×720 "virtual view", keyboard/pointer input, the save (`deepmaw.v2` in localStorage), the WebAudio synth (sound effects and the generative music system) |
| `art.js` | 347 | every creature is drawn in code: the hero's five forms, fourteen enemy types, pearls, relics, hearts, icons, ambush gates, chasers |
| `world.js` | 466 | the six stages as data (palettes, music, rosters) plus a segment-based level builder (`open`, `narrow`, `shaft`, `fork`, `room`, `chase`), terrain collision, currents, tangleweed, backgrounds, darkness and light |
| `entities.js` | 444 | the player controller (swim, bite, charge-lunge, dash, sonar, shock), enemy AI, knockback "slams", pickups, projectiles, particles |
| `bosses.js` | 454 | six bosses (Snapjaw, Moray Matriarch, Kelp Wyrm, Pale Mother, Lurker, Leviathan), each with telegraphs, a vulnerability window, two phases and a death sequence |
| `ui.js` | 407 | title, map, shop, logbook, HUD, results, evolution, death, pause and ending screens; a small immediate-mode button system |
| `main.js` | 308 | game flow, ambush rooms, chase sequences, the camera, rendering a dive, and the main loop (fixed 120 Hz simulation with interpolated rendering) |

All seven files are classic scripts that share one global scope. There are no dependencies and no build step.

## What is good (keep it)

- **Feel.** The fixed 120 Hz step with interpolation gives smooth, jitter-free swimming. Hitstop, screen shake, knockback slams ("SLAM!", "BOWLED!", "IMPALED!") and the charge-lunge make combat punchy.
- **Readable danger.** Every enemy and boss attack is telegraphed (flash, wind-up, red danger zones).
- **Variety per stage.** Ambush rooms with gates, forks with a safe and a rich route, chase sequences, geodes behind Iron Jaw, hidden relics behind Sonar, darkness that makes light a resource.
- **Art in code.** No image files, so the whole game fits in a single HTML file.
- **Audio in code.** A generative music system: each stage defines a root, scale, tempo, chord progression and arpeggio. That makes it straightforward to arrange a shared leitmotif for every world.

## How it was integrated (M1)

- The seven files are stitched into one factory function `createDeepLegacy(env)` at build time (`vite.config.ts`). Inside, every name and behaviour is the same as before. The factory returns an API that the TypeScript shell uses: the input system, the synth, the UI helpers and the game itself.
- The save moved into the shared `GameState` (`state.deep`) with the same shape, so `deepmaw.v2` saves import as they are. The old key is left untouched.
- The engine no longer runs its own `requestAnimationFrame`; the shell calls `frame(dt)` while the Deep is the active realm.
- New hooks: the Reveal (after the Leviathan), "Surface to the Nexus" on the map after the Reveal, save codes on the title and map screens, and the stage-clear event for the Lighthouse.

## Bugs found

### 1. The glitchy crab opening (fixed)

**What the owner saw:** at the start of Stage 1 (Sunlit Shallows), the crabs look glitchy.

**The cause:** two systems fought over where each crab is, every simulation step.
1. The crab AI snapped the crab to the floor: `e.y = floorAt(e.x) - 0.55r`.
2. Then the generic swimmer movement ran on it, because crabs were not marked as anchored. It added velocity, then ran `collideTerrain` with a radius of `0.8r`. That radius is bigger than the snap height, so the crab was always "inside" the floor. The collision pushed it 0.25r back up and *reflected its horizontal velocity off the slope normal*.

The visible results:
- **jitter on slopes**: horizontal speed changes every step, and the leg animation stutters
- **juddering against rocks**: in the Crab Ring the boulder's push-out lifts the crab onto the rock, then the snap drops it back inside. It visibly vibrates whenever its patrol pushes it into the boulder (the Crab Ring spawns crabs at random positions, often right beside the boulder)
- **floating while stunned**: the stun branch returns before the snap, so a bitten crab drifts off the floor
- **teleporting after knockback**: a lunged crab flies, then snaps to the floor in a single frame when the knock ends
- the separation pass shoved crabs vertically, and the snap undid it
- crabs spawned at `0.7r` and the AI used `0.55r`, so every crab jumped on its first frame

**The fix:** crabs and isopods are now *walkers* with their own movement (`walkerStep` in `entities.js`):
- they only move sideways
- they follow the floor exactly
- they treat boulders, geodes, closed ambush gates and pillars as walls, and turn their patrol away from them
- after a knock they fall back with gravity and land with a small puff of sand
- they lean with the slope

**Regression test:** `tests/e2e/scenarios/03-crab-regression.cjs`. It checks three things every build:
- crabs stay within 0.01 px of the floor on slopes, with no vertical reversals
- a crab pushed into the Crab Ring boulder never enters it and never moves more than 8 px in a frame
- a knocked crab flies, falls smoothly and lands

### 2. Other notes (not bugs that players see, recorded for later)

- `collideTerrain` contains `o.x += nx * depth * 0.0`, a dead line. It is left as it is to preserve feel.
- Many enemies use `Math.random()`. Facet determinism (M11) only needs seeded *generation*, not seeded combat, so this stays.
- The dash also triggers on right-click. That is optional: Shift and K both dash, so trackpad players are fine.
- Wheel input is collected but never used.

## Twist hints planted (spec 2.6)

These are subtle on purpose:
- The title subtitle glitches for two frames every 17 seconds, to `session 0001 — restoring`.
- In the Ancient Deep, a mural rune flickers for a heartbeat into a diver's helmet with a fish inside.
- The Logbook is headed `entry 0001`. It carries a field note in someone else's hand: *"Don't trust the light at the bottom. — D."* D is the Diver Who Came Before.
- About 1 in 16 death tips reads: *"You were faster last time."*
- The ending never finishes the first time: the glass cracks instead.

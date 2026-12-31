# Iron Tide (tanks)

This project is **one game and nothing else**. It belongs to a larger game, Deepmaw: Odyssey, that is looked after somewhere else. Do not think about the rest of it, do not look for it, do not spend anything on it.

Read `GAME.md` first: what this game is, what would make it better, what must never change. Then the papers in `docs/`, and `docs/larger-story.md` once: the story and characters every game shares, and how the games join.

## Working on it
- `npm install`, then `npm run dev`. The first screen offers Play, A new game, and Everything unlocked.
- `npm run build` makes `play/DeepmawOdyssey.html`, one file that opens with a double-click. The browser tests use it.
- Before a push: `npx tsc --noEmit`. Before you call a piece of work done: also `npx vitest run`, `npm run build`, the browser tests for what you touched (`node tests/e2e/run.cjs <name>`), and `node tools/check.cjs`. Before you say the game is ready to go home: every test.
- The game's browser tests may never have been run on this project alone. Run them all once near the start, in the background, and fix any that expect something that isn't here.
- Every bug you fix gets a test. Look at screenshots (`tests/e2e/out/`) and judge them honestly.
- **Commit and push to this branch at least every five minutes while you work**, even when something is half done, as long as it type-checks. Never push to `main`, and never force a push.
- Keep going without stopping to ask; note decisions in `GAME.md`.

## Yours, and not yours
Change only this game's own files:
- `src/realms/irontide/`
- `src/systems/irontide.ts`
- `src/assets/textures/iron/`
- `tests/unit/irontide.test.ts`
- `tests/unit/war-herd.test.ts`
- `tests/unit/wararmour.test.ts`
- `tests/unit/warballistics.test.ts`
- `tests/unit/warbank.test.ts`
- `tests/unit/warbuildings.test.ts`
- `tests/unit/wardeath.test.ts`
- `tests/unit/wardrive.test.ts`
- `tests/unit/warfair.test.ts`
- `tests/unit/warfall.test.ts`
- `tests/unit/warfeel.test.ts`
- `tests/unit/warflight.test.ts`
- `tests/unit/warground.test.ts`
- `tests/unit/warmind.test.ts`
- `tests/unit/warmissile.test.ts`
- `tests/unit/warnav.test.ts`
- `tests/unit/warplane.test.ts`
- `tests/unit/warride.test.ts`
- `tests/unit/warriver.test.ts`
- `tests/unit/warscope.test.ts`
- `tests/unit/warteam.test.ts`
- `tests/unit/wartip.test.ts`
- `tests/e2e/scenarios/10-irontide.cjs`
- `tests/e2e/scenarios/10b-ironfront.cjs`
- `tests/e2e/scenarios/22-ballistics.cjs`
- `tests/e2e/scenarios/23-range.cjs`
- `tests/e2e/scenarios/24-picture.cjs`
- `tests/e2e/scenarios/25-minds.cjs`
- `tests/e2e/scenarios/26-driving.cjs`
- `tests/e2e/scenarios/27-armour.cjs`
- `tests/e2e/scenarios/28-real-machines.cjs`
- `tests/e2e/scenarios/30-edges.cjs`
- `tests/e2e/scenarios/47-gun-and-wall.cjs`
- `tests/e2e/scenarios/48-buttons.cjs`
- `src/story/chapter5.ts`
- `src/story/chapter7.ts`
- new files inside those, or in `src/assets/irontide/`, `tests/unit/irontide-*.test.ts`, `tests/e2e/scenarios/irontide-*.cjs`

Everything else in `src/` is a **copy** of a shared piece (the engine, the drawing, the save, a few characters). Changes to a copy are lost when this game goes home. If you need one changed, write it under "Asks" in `GAME.md` and find another way for now. `node tools/check.cjs` tells you if you touched one.

The larger game also uses these files of yours, so everything they export must keep its name and meaning:
- `src/realms/irontide/war/fx.ts`
- `src/realms/irontide/war/models.ts`
- `src/realms/irontide/war/picture.ts`
- `src/realms/irontide/war/plane.ts`
- `src/realms/irontide/war/terrain.ts`
- `src/realms/irontide/war/trees.ts`
- `src/story/chapter5.ts`
- `src/story/chapter7.ts`
- `src/systems/irontide.ts`

## Rules
1. **Original.** Nothing copied from another game, or from a real army, navy or company: no models, maps, names, music, characters or insignia. New assets are CC0 only, with the licence checked on the live page, put in `src/assets/irontide/` and listed in `GAME.md` with name, link and licence.
2. **60 frames a second on an ordinary laptop** with built-in graphics. Costly effects sit behind the quality setting.
3. **Trackpad and keyboard are enough.** The settings (large print, colours, calm motion, movable keys, quality) keep working.
4. No flashing, no gore, no sexual content, no grinding needed to get on.
5. **Old saves always open.** Its save is `iron` in `src/state/gamestate.ts`. Never rename or remove what is in it; new things go in this game's own state with a starting value.
6. The game's own name for its world, and how it is entered and left, stay: it leaves by `game.travel('nexus3d', …)`.

## When it's ready
Fill in "What changed" in `GAME.md` in plain words and push. In the main chat the owner says "bring irontide home", and the files above are put back into the larger game and tested there.

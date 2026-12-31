# The Refraction (the ending, and starting again)

This project is **one game and nothing else**. It belongs to a larger game, Deepmaw: Odyssey, that is looked after somewhere else. Do not think about the rest of it, do not look for it, do not spend anything on it.

Read `GAME.md` first: what this game is, what would make it better, what must never change. Then the papers in `docs/`, and `docs/larger-story.md` once: the story and characters every game shares, and how the games join.

## Working on it
- `npm install`, then `npm run dev`. The first screen offers Play, A new game, and Everything unlocked.
- `npm run build` makes `play/TheRefraction.html`, the whole game in one file that opens with a double-click, and `play/TheRefraction.zip`, which the owner downloads from this branch. The browser tests use the first. Build and push the zip whenever there is something new worth playing, and tell the owner it's there.
- Before a push: `npx tsc --noEmit`. Before you call a piece of work done: also `npx vitest run`, `npm run build`, the browser tests for what you touched (`node tests/e2e/run.cjs <name>`), and `node tools/check.cjs`. Before you say the game is ready to go home: every test.
- The game's browser tests may never have been run on this project alone. Run them all once near the start, in the background, and fix any that expect something that isn't here.
- Every bug you fix gets a test. Look at screenshots (`tests/e2e/out/`) and judge them honestly.
- **Commit and push to this branch after every noticeable change**, as long as it type-checks. Never push to `main`, and never force a push.
- Keep going without stopping to ask; note decisions in `GAME.md`.

## Yours, and not yours
Change only this game's own files:
- `src/realms/refraction/`
- `src/refraction/`
- `src/story/chapter13.ts`
- `src/story/chapter13b.ts`
- `tests/unit/refraction.test.ts`
- `tests/unit/facetrules.test.ts`
- `tests/e2e/scenarios/41-days-that-are-over.cjs`
- new files inside those, or in `src/assets/refraction/`, `tests/unit/refraction-*.test.ts`, `tests/e2e/scenarios/refraction-*.cjs`

**The `own/` folder** holds models and scene code that began in another game. They are this game's now: nothing else uses these copies, so change them, rewrite them or throw them away. **This game should look, move and sound like nothing but itself.** Where something in `own/` or in the shared art makes it feel like another game, replacing it is good work.

Everything else in `src/` is **the plug**: what joins this game to the hub (starting up, saves, light, pearls, choices, dialogue, coming and going) and basic drawing. Don't edit it here; those changes don't go home. If the game needs one of those pieces to work differently, copy it into `own/` and use your copy. Only if the plug itself is wrong, write it under "Asks" in `GAME.md`. `node tools/check.cjs` tells you if you touched it.

The larger game also uses these files of yours, so everything they export must keep its name and meaning:
- `src/realms/refraction/eras.ts`
- `src/refraction/bends.ts`
- `src/refraction/echo.ts`
- `src/refraction/frames.ts`
- `src/refraction/gossip.ts`
- `src/refraction/mutators.ts`
- `src/refraction/newFacet.ts`
- `src/refraction/rules.ts`
- `src/refraction/state.ts`

## Rules
1. **Original.** Nothing copied from another game, or from a real army, navy or company: no models, maps, names, music, characters or insignia. New assets are CC0 only, with the licence checked on the live page, put in `src/assets/refraction/` and listed in `GAME.md` with name, link and licence.
2. **60 frames a second on an ordinary laptop** with built-in graphics. Costly effects sit behind the quality setting.
3. **Trackpad and keyboard are enough.** The settings (large print, colours, calm motion, movable keys, quality) keep working.
4. No flashing, no gore, no sexual content, no grinding needed to get on.
5. **Old saves always open.** Its save is `refraction, loops, ledger` in `src/state/gamestate.ts`. Never rename or remove what is in it; new things go in this game's own state with a starting value.
6. The game's own name for its world, and how it is entered and left, stay: it leaves by `game.travel('nexus3d', …)`.

## When it's ready
Fill in "What changed" in `GAME.md` in plain words and push. In the main chat the owner says "bring refraction home", and the files above are put back into the larger game and tested there.

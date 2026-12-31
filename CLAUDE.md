# The Refraction (the ending, and starting again)

This project is **one game and nothing else**. It belongs to a larger game, Deepmaw: Odyssey, that is looked after somewhere else. Do not think about the rest of it, do not look for it, do not spend anything on it.

Read `GAME.md` first: what this game is, what would make it better, what must never change. Then the papers in `docs/`.

## Working on it
- `npm install`, then `npm run dev`. The first screen offers Play, A new game, and Everything unlocked.
- `npm run build` makes `play/DeepmawOdyssey.html`, one file that opens with a double-click. The browser tests use it.
- Before every push: `npx tsc --noEmit`, `npx vitest run`, `npm run build`, `node tests/e2e/run.cjs`, and `node tools/check.cjs`.
- Every bug you fix gets a test. Look at screenshots (`tests/e2e/out/`) and judge them honestly.
- Commit and push often. Keep going without stopping to ask; note decisions in `GAME.md`.

## Yours, and not yours
Change only this game's own files:
- `src/realms/refraction/`
- `src/refraction/`
- `src/story/chapter13.ts`
- `src/story/chapter13b.ts`
- `tests/unit/refraction.test.ts`
- `tests/unit/facetrules.test.ts`
- `tests/unit/leaves.test.ts`
- `tests/e2e/scenarios/39-turn-the-crystal.cjs`
- `tests/e2e/scenarios/41-days-that-are-over.cjs`
- `tests/e2e/scenarios/42-three-other-loops.cjs`
- new files inside those, or in `src/assets/refraction/`, `tests/unit/refraction-*.test.ts`, `tests/e2e/scenarios/refraction-*.cjs`

Everything else in `src/` is a **copy** of a shared piece (the engine, the drawing, the save, a few characters). Changes to a copy are lost when this game goes home. If you need one changed, write it under "Asks" in `GAME.md` and find another way for now. `node tools/check.cjs` tells you if you touched one.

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

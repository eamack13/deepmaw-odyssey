# The Nexus (the hub city)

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
- `src/realms/nexus/`
- `src/realms/reveal/`
- `src/portrait/`
- `src/assets/textures/char/`
- `src/assets/models/char/`
- `tests/unit/crowd.test.ts`
- `tests/unit/density.test.ts`
- `tests/unit/signs.test.ts`
- `tests/unit/wardrobe.test.ts`
- `tests/unit/portrait.test.ts`
- `tests/unit/bridges.test.ts`
- `tests/unit/sitting.test.ts`
- `tests/unit/darkhour.test.ts`
- `tests/e2e/scenarios/11-plaza.cjs`
- `tests/e2e/scenarios/12-explore.cjs`
- `tests/e2e/scenarios/13-sweep.cjs`
- `tests/e2e/scenarios/19-wardrobe.cjs`
- `tests/e2e/scenarios/20-hub.cjs`
- `tests/e2e/scenarios/21-bureau.cjs`
- `tests/e2e/scenarios/46-people.cjs`
- `src/story/bureau.ts`
- `src/story/chapter1.ts`
- `src/story/evenings.ts`
- `src/story/facets.ts`
- `src/story/market.ts`
- `src/story/mystery.ts`
- `src/story/waiting.ts`
- `src/story/darkHour.ts`
- `src/story/sitting.ts`
- new files inside those, or in `src/assets/hub/`, `tests/unit/hub-*.test.ts`, `tests/e2e/scenarios/hub-*.cjs`

Everything else in `src/` is a **copy** of a shared piece (the engine, the drawing, the save, a few characters). Changes to a copy are lost when this game goes home. If you need one changed, write it under "Asks" in `GAME.md` and find another way for now. `node tools/check.cjs` tells you if you touched one.

The larger game also uses these files of yours, so everything they export must keep its name and meaning:
- `src/portrait/portrait.ts`
- `src/portrait/spec.ts`
- `src/realms/nexus/assets3d.ts`
- `src/realms/nexus/crowd.ts`
- `src/realms/nexus/districts.ts`
- `src/realms/nexus/diverModel.ts`
- `src/realms/nexus/kit3d.ts`
- `src/realms/nexus/landmarks.ts`
- `src/realms/nexus/people.ts`
- `src/realms/nexus/personModel.ts`
- `src/realms/nexus/personPortrait.ts`
- `src/realms/nexus/sky.ts`
- `src/realms/nexus/ui.ts`
- `src/story/facets.ts`

## Rules
1. **Original.** Nothing copied from another game, or from a real army, navy or company: no models, maps, names, music, characters or insignia. New assets are CC0 only, with the licence checked on the live page, put in `src/assets/hub/` and listed in `GAME.md` with name, link and licence.
2. **60 frames a second on an ordinary laptop** with built-in graphics. Costly effects sit behind the quality setting.
3. **Trackpad and keyboard are enough.** The settings (large print, colours, calm motion, movable keys, quality) keep working.
4. No flashing, no gore, no sexual content, no grinding needed to get on.
5. **Old saves always open.** Its save is `odyssey, rel, traits, portrait, lore, wardrobe` in `src/state/gamestate.ts`. Never rename or remove what is in it; new things go in this game's own state with a starting value.
6. The game's own name for its world, and how it is entered and left, stay: it leaves by `game.travel('nexus3d', …)`.

## When it's ready
Fill in "What changed" in `GAME.md` in plain words and push. In the main chat the owner says "bring hub home", and the files above are put back into the larger game and tested there.

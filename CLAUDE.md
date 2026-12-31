# Iron Tide (tanks)

This project is **one game and nothing else**. It belongs to a larger game, Deepmaw: Odyssey, that is looked after somewhere else. Do not think about the rest of it, do not look for it, do not spend anything on it.

Read `GAME.md` first: what this game is, what would make it better, what must never change. Then the papers in `docs/`, and `docs/larger-story.md` once: the story and characters every game shares, and how the games join.

## Working on it
- `npm install`, then `npm run dev`. The first screen offers Play, A new game, and Everything unlocked.
- `npm run build` makes `play/IronTide.html`, the whole game in one file that opens with a double-click, and `play/IronTide.zip`, which the owner downloads from this branch. The browser tests use the first. Build and push the zip whenever there is something new worth playing, and tell the owner it's there.
- Before a push: `npx tsc --noEmit`. Before you call a piece of work done: also `npx vitest run`, `npm run build`, the browser tests for what you touched (`node tests/e2e/run.cjs <name>`), and `node tools/check.cjs`. Before you say the game is ready to go home: every test.
- The game's browser tests may never have been run on this project alone. Run them all once near the start, in the background, and fix any that expect something that isn't here.
- Every bug you fix gets a test. Look at screenshots (`tests/e2e/out/`) and judge them honestly.
- **Commit and push to this branch after every noticeable change**, as long as it type-checks. Never push to `main`, and never force a push.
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

**The `own/` folder** holds models and scene code that began in another game. They are this game's now: nothing else uses these copies, so change them, rewrite them or throw them away. **This game should look, move and sound like nothing but itself.** Where something in `own/` or in the shared art makes it feel like another game, replacing it is good work.

Everything else in `src/` is **the plug**: what joins this game to the hub (starting up, saves, light, pearls, choices, dialogue, coming and going) and basic drawing. Don't edit it here; those changes don't go home. If the game needs one of those pieces to work differently, copy it into `own/` and use your copy. Only if the plug itself is wrong, write it under "Asks" in `GAME.md`. `node tools/check.cjs` tells you if you touched it.

The larger game also uses these files of yours, so everything they export must keep its name and meaning:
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

## When something is finished
Two levels, and both are automatic:
1. **Every noticeable change** is pushed to this branch. Nothing else happens; half-done work is fine here.
2. **When a piece of work is finished and good to play**, say in plain words under "What changed" in `GAME.md` what is new, run the checks above and `npm run build`, and push **with the new `play/IronTide.zip`**. That zip is the signal: GitHub then copies this game's own files into the full game, checks it, opens it, rebuilds the owner's one big file and pushes it. It takes several minutes.

So never push the zip with something broken or half done in it. After pushing one, look once, later, whether it worked: `gh api 'repos/eamack13/deepmaw-odyssey/actions/runs?branch=game/irontide&per_page=1' --jq '.workflow_runs[0] | .status, .conclusion'`. If it failed, the full game has simply kept its last working version: `gh api repos/eamack13/deepmaw-odyssey/commits/<sha>/check-runs` says what went wrong; fix it here and push a new zip. A clash with `main` is for the main chat: tell the owner. Leave `.github/` and `tools/` as they are.

# Progress log

Plain English: what's done, what's next, and what to try.

## How to play
Open **`play/DeepmawOdyssey.html`** (double-click it in Finder). Nothing to install. Progress saves automatically in
your browser. To move progress to a newer build, use **Save codes** (title screen, map, or the Nexus menu): copy
the code, open the new build, paste it into Import.

## M0 — Audit and docs ✅
- Read all of the original Deepmaw (`docs/audit.md`).
- **Fixed the glitchy crabs.** Two pieces of code were fighting over where each crab stands, every frame. Crabs
  now walk properly: they hug the floor, stop at rocks instead of vibrating against them, and fall back down
  smoothly after you knock them flying. An automated test checks this every build.
- Wrote `docs/design.md` (including your three additions: pixel art only in the Undertow, grandeur, and the
  pacing rules), `docs/story.md` and `docs/atmospheres.md`.

## M1 — The shell ✅
- The game is now a TypeScript + Vite project, built into the single file `play/DeepmawOdyssey.html`.
- The original Deepmaw runs inside the new shell unchanged (same feel, same art, same music).
- Old saves (`deepmaw.v2`) import automatically on first launch, with nothing lost.
- Save codes (Export/Import) are on the title and map screens.
- Fonts are built into the file, so it looks right offline.

### Testing
- Automated browser playthroughs (Playwright, headless Chromium) run against the built single file:
  - boot
  - old-save import
  - the crab regression
  - all six stages and bosses played start to finish by a bot
  - keyboard and trackpad controls
- Unit tests cover save migrations and save codes.
- Any console error fails the build.
- Commands (for future sessions):
  - `npm run build` builds dist/ and play/
  - `npm test` runs the unit tests
  - `node tests/e2e/run.cjs` runs the browser playthroughs; screenshots go to `tests/e2e/out/`

## Known issues
- (none known in M1)

## Next
M2: the Reveal (glass crack + login + name), the Nexus in 2D, the Portrait, the first characters and Chapter I.

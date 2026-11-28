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

## M2 — The Reveal, the Nexus, the Portrait, Chapter I ✅
- **The Reveal.** Beat the Leviathan and the ending starts as usual, then breaks: the glass cracks and falls away,
  two seconds of silence, then the login (`WELCOME BACK, DIVER. SESSION 0001 RESTORED.`). Type your name. If your
  old save already beat the Leviathan, pressing Continue takes you straight there.
- **The Nexus (2D).** A rainy, gothic, drowned city:
  - the dying Lighthouse with a beam that sweeps the whole scene, lightning, candle-lit windows and water reflections
  - the Tide Gate back into the Deep, Mother Brine's Market, the Archive, the Painter's Studio
  - locked places that show a glimpse of their world: the Sky Stair, the Iron Gate, the Grotto Well, the Armada Pier, the Observatory
- **You** are a fish in a water-filled diving helmet (your fish form from the Deep is visible inside).
- **People:** Wren Vane, Cassius Thorne, the Painter and Mother Brine (with Mortimer the crab). Every conversation
  has choices. Choices change how much each person likes you, with level-ups shown on screen, and shift six
  personality traits that the Portrait paints.
- **The Portrait.** A procedural painting of your Diver, different for every player. It changes with time spent in
  each world, with your choices, and (later) with every time loop. View it in the Studio or the menu, and **save it as an image**.
- **Chapter I: The Dying Light.** Wake up, meet everyone, get painted, light the first of the Lighthouse's fourteen
  lamps. The city visibly wakes up: lamp posts relight, more windows glow, the beam strengthens, more people on the street.
- **The Archive:** your Deep relics now carry lore tablets (18), plus Nexus fragments. Every entry links to others.
- **Menu (Esc or ☰):** Portrait, Archive, People (relationship levels), Dive, Save codes, Sound, Quality.

### What to try
1. If you have an old save that beat the game, press Continue. Otherwise beat the Leviathan.
2. Type a name at the login.
3. Walk up the promenade (click where you want to go). Talk to everyone. Read the note on the Steps.
4. Light the first lamp, then open the menu and look at your Portrait and the Archive.

## Known issues
- The Sky Stair opens after Lamp I, but Skyward itself is the next milestone (M3). The stair tells you so.
- The Archive list doesn't scroll yet (it shows what fits; fine for now, needed once lore grows).
- Sound: the new realms reuse the original synth; music for the Nexus is generative, not yet a full score.

## Next
M3: **Skyward**, with the paper plane (launch, glide, upgrade), the metamorphosis into a penguin, and the tower defense.

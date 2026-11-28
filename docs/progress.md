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

## M3 — Skyward ✅
- **The Sky Stair is open.** Climb it from the Nexus (after Lamp I). The rain stops in mid-air and turns into rising
  sunlight, and you come out on a sunny, felt-stitched clifftop above the sea. It is meant to feel like the opposite of the Nexus.
- **The First Page.** A torn page in your own handwriting says FOLD ME. Pip folds it into your first paper plane.
- **People:** Pip and Bramble Featherstone, sixty years married; Bramble keeps forgetting, and Pip keeps her company.
  Fennimore runs a “fish restaurant” and is terrified of you. A grey penguin with no face stands at the cliff edge
  (and then it doesn't). Cassius turns up for a race.
- **Flying (the Learn to Fly part).** Launch off the ramp, glide as far as you can, and earn paper.
  - Steer by pointing above or below the plane (or W/S, ↑/↓). Circle the pointer around the plane to loop.
  - Skim the water for style. A shallow, fast touch on the water skips like a stone.
  - Rockets: hold Space or press and hold. Boosters: B or the BOOST button.
  - **Six launch sites**, one over each Deep stage, each with a new idea:
    - the Shallows: rings and tricks
    - the Coral Kingdom: warm updrafts
    - the Kelp Cathedral: flocks to ride, and kelp that grabs
    - the Twilight Drop: storms and pale arms rising from the water
    - Midnight Hollow: a night flight lit only by the Lighthouse beam
    - the Ancient Deep: a race against Cassius
  - The old bosses' shadows move under the water as you fly over them.
- **Pip's Hangar:** six upgrades (ramp, wings, body, rocket, glider, boosters). Your craft changes shape as you go:
  Paper Plane, Kite-Wing, Sail-Glider, Rocket-Wing, and something stranger. Your relics from the Deep add a little lift.
- **The metamorphosis.** As you upgrade, you slowly become a penguin, in five stages:
  - a feather
  - a beak
  - fins turning into wings
  - waddling
  - a penguin

  Each stage has a little scene. Wren notices the change back in the Nexus. The creature inside your diving helmet changes too.
- **Defend the Nests (the Kingdom Rush part).** Four maps and five towers. Each tower has two upgrade levels, then a choice
  of two branches. Your Diver is the hero:
  - click the sand to move it
  - **Belly Flop** (key 1) stuns everything around it
  - **Paper Strike** (key 2) sends your plane across the map to bomb a spot

  Each map has three stars, plus **Heroic** and **Iron** modes once you've won it.
- **How flying and defending connect.** Buoys you reach while flying scout the defense maps and earn new tower types.
  Defense wins open new launch sites.
- **Chapters II and III.** Bring Skyward's light home to relight **Lamp II**, then **Lamp III**. Wren notices you've changed,
  and asks you a question: *wings or fins?* Penguins start visiting the Nexus. The Iron Gate wakes up.
- **Lore:** 16 new fragments: the First Page, six buoy inscriptions, Pip's blueprints, Bramble's nest book, the Grey Ones,
  Fennimore's menu (read the first letters), two new hymn verses, and more.
- **Music:** Skyward has its own bright, bouncy arrangement, a faster one for flying, a hushed one for the night flight,
  and a march for the defense.

### Testing (M3)
- New browser playthrough (`07-skyward`):
  - climb the stair and watch the arrival
  - fly all six launch sites with real launches, rockets and boosters
  - buy upgrades with real clicks
  - run the whole metamorphosis
  - a bot defends the Shoreline Nests to three stars; a look at the Last Nest
  - carry the light home and light Lamps II and III
- Unit tests (18 new):
  - the flight physics: longer flights with upgrades, deterministic, never NaN, and skipping
  - the economy: costs, payouts and Light
  - the metamorphosis
  - unlocks, and the save migration
  - every defense map's layout and waves
  - bot wins on maps 1–3 with three stars, and the Last Nest
  - Heroic and Iron, and the defense being deterministic
- Earlier milestones re-run: boot, old-save import, the crab regression, all six Deep stages and bosses, input, and
  the Reveal through Chapter I.

### What to try (M3)
1. In the Nexus, walk right to the Sky Stair (or use the menu: *Climb to Skyward*).
2. Fly a few times and buy a ramp and wings in the Hangar. Try skipping off the water and looping.
3. Reach the first buoy, then press **Defend** and save the eggs.
4. Keep going until you have a beak. Then go home and show Wren.

## Known issues
- The Iron Gate opens after Lamp III, but Iron Tide is milestone M6. The gate tells you so.
- Pip's glider for two (his and Bramble's flight to their island) is set up in the story but pays off in a later chapter.
- Skyward is 2D only. The paper plane crossing into 3D arrives with Iron Tide (M6).
- The defense map scales to fit the window. On very wide screens there's empty sky at the sides.
- The Archive list doesn't scroll yet (it shows what fits; fine for now, needed once lore grows).
- Sound: the new realms reuse the original synth; music for the Nexus is generative, not yet a full score.

## Next
M4: **the Nexus in 3D** (Three.js; the same city bent into a ring around the Lighthouse) and **the Seams** (2D↔3D folds,
palette bleeds, the shared leitmotif in each world's arrangement). After that: M5, the Still Grotto (idle and offline).

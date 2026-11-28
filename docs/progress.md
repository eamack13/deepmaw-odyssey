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
- **The Sky Stair opens after Lamp I.** Climb it and the rain stops mid-air and turns into sunlight. You meet
  **Pip and Bramble**, an old penguin couple (sixty years married; Bramble is starting to forget things).
- **The First Page:** a torn page in your own handwriting. Fold it into your first paper plane (or read it first).
- **Learn to Fly:** launch off the ramp, dive for speed, climb for height, skim the sea, ride updrafts and flocks,
  fly through rings, then splash. Pearls for distance, height, speed and style. Paper and tower parts float in the sky.
- **Pip's Workshop:** six upgrades (Ramp, Wings, Body, Rockets, Glider, Boosters). The craft grows from Paper Plane →
  Kite-Wing → Sail-Glider → Rocket-Wing → the Lantern Moth.
- **The metamorphosis:** every 5 upgrades your fish turns a little more into a penguin, in six stages, with a short
  scene each time. You keep a small fish tail. You can see the change inside your helmet in the Nexus too.
- **Six launch sites,** one over each original Deepmaw stage, each with a new idea:
  - rings and updrafts
  - gull flocks that carry you up
  - tentacles that grab you
  - a night flight lit only by the Lighthouse beam
  - a race against Cassius
  - gravity tides

  The old bosses' silhouettes drift under the water.
- **The Nests (tower defense):** three maps (Puffin Point, the Twin Coves, Lighthouse Shoal), five towers with
  branching upgrades (Coral Spire, Pearl Cannon, Jelly Coil, Kelp Snare, Lighthouse Beam), your penguin as the hero
  (click to move, Belly Slide), 3 stars, plus Heroic and Iron modes.
- **The halves feed each other:** flying scouts new maps and finds tower parts; winning nests opens new launch sites.
- **Lamps II and III** are lit with Skyward Light, from the Lamp Room door. The city wakes a little more each time.

### What to try
Light Lamp I, then walk right to the Sky Stair. Fly a few times, buy upgrades, watch yourself change, defend Puffin
Point, then go back down and kindle Lamp II. Try the night flight over the Twilight Drop, and race Cassius.

## Known issues
- The Iron Gate opens with Lamp III, but Iron Tide is milestone 6. Until then it is a glimpse only.
- The Archive list doesn't scroll yet (it shows what fits; fine for now, needed once lore grows).
- Sound: the new realms reuse the original synth; music for the Nexus is generative, not yet a full score.

## Next
M4: **the Nexus in 3D** (Three.js), and the Seams that fold 2D into 3D on camera.

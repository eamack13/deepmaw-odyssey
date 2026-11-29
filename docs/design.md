# Deepmaw: Odyssey — Design

This is the working design, distilled from the master prompt (Part 2 is the spec, Part 3 is the soul)
and the owner's later additions. Where they conflict, the order of authority is: the owner's latest
message, then Part 2, then Part 3.

> **The owner's rule:** everything he said has to be in the game, and every piece has to be fun, deep and connected.

## 1. The shape of the game

A 20–25 minute dark, beautiful 2D fish game (**the Deep**, the original Deepmaw) is a **disguise**. When the
Leviathan dies, the screen cracks like glass, the music dies, and a cold login appears:
`WELCOME BACK, DIVER. SESSION 0001 RESTORED.` The player types a name and wakes in **the Nexus**, a drowned
gothic city around a dying **Lighthouse**. From there, six worlds open. A **Portrait** in the Lighthouse records
who the player is becoming. At the top waits **the Refraction**, which restarts reality as a new **Facet**.

| # | World | Mode | Feeling (never stated) |
|---|---|---|---|
| 1 | The Deep (+ Return to the Deep, + the Undertow) | 2D side-scroller; top-down pixel-art Zelda tribute | fear and the hidden depths |
| 2 | Skyward | launch-and-glide + tower defense; fish → penguin | joy and hope |
| 3 | Iron Tide | 3D tank war + paper-plane strikes | anger and discipline |
| 4 | The Still Grotto | idle clicker with offline earnings | rest and contentment |
| 5 | The Grey Armada | naval command + carrier flights | ambition and grief |
| 6 | The Small World | a tiny planet; dogfights around the globe | seeing your whole life from above |
| — | The Nexus | 2D or 3D hub | waking life |
| — | The Rush | 1–3 minute party minigames | play |
| — | The Refraction | Eras (the past) and Facets (the loop) | memory, and choosing who to be |

**The hidden theme:** one mind in many pieces (a dark, gothic *Inside Out 2*). The worlds are feelings, the
lore notes are fragments of the self, and the Portrait is the body that holds them together. The game never says this.
**The emotional promise:** laugh, cry, and in the end feel lovable and that love is real. The person who
recognises you in every loop is where that lives.

## 2. Owner's design additions (applied to every milestone from M2 on)

### 2.1 Pixel art: only the Undertow
- **The Undertow** (the Deep's top-down mode) is rendered in **16-bit pixel art** as a tribute to the original
  *Legend of Zelda*. It has a low-resolution buffer scaled up with nearest-neighbour, a limited palette per
  dungeon, tile-based rooms, and screen-by-screen room transitions.
- It has its **own pixel-style Seam in and out**. Going in, the side-view image dithers and down-samples into
  chunky pixels, then the camera flips to top-down. Coming out, it runs in reverse, with a mosaic dissolve back to the smooth painted Deep.
- **Pixel art appears nowhere else.** Every other world is smooth vector or low-poly. This keeps the Undertow
  feeling like a memory: an older, simpler game hiding inside the Deep.

### 2.2 Grandeur: the world must feel huge
- **Dramatic lighting everywhere, done cheaply:**
  - god rays (gradient quads)
  - glow (cached radial sprites)
  - fog (layered gradients)
  - bloom (additive glow sprites, not post-processing)
  - **Lighthouse beams sweeping the scene**
  - bioluminescence, lightning flashes, firelight flicker

  In 3D: baked vertex colours, emissive materials and a few billboards. No real-time shadows on Low.
- **Scale contrast:** a tiny player against huge bosses, ships, tanks and the Lighthouse. The camera frames
  the player small against giants at key moments.
- **Glimpses of the unreachable:** locked portals that show what is behind them, distant districts on the
  skyline, and **the Lighthouse visible from every world** (on the horizon, as a beam in the sky, or as a light under the water).
- **A cinematic arrival for every world:** the first entry is a staged moment (camera, music swell, title card), not a cut.
- **The Nexus visibly changes as the Lighthouse brightens:** more windows lit, rain thinning, colour returning
  to the facades, new bridges and districts, the beam reaching further, more people in the streets.
- **Music and silence for epic moments:** the music drops out before reveals, and the leitmotif returns at arrivals.
- **Fast on a MacBook:** sprites, gradients and baked light over expensive effects. A quality setting (Low / Medium / High)
  scales particle counts, beam layers and 3D detail. Target 60 fps, never below 45.

### 2.3 Content and pacing: an MMO's worth of content, a fast main path
- **Dozens of hours of content, and plenty to keep doing after that.**
- **Every session visibly moves something forward:** a lamp, a relationship level, a new tower, a new Portrait
  trait, a lore entry, an Account Level reward. The game ends each session with a short "today you…" summary.
- **The main path is fast.** A focused player can finish the main story and unlock every area fairly quickly.
  Story gates ask for *completion* (beat this, find that), never for grinding currency. Lamp costs are set so
  that normal play in a world already pays for its lamp.
- **The dozens of hours come from depth, not grind:**
  - mastery (3 stars, Heroic and Iron modes, boss rematches)
  - collections (bestiary, relics, lore, cosmetics, achievements)
  - side quests and character arcs, the Rush, skills and prestige
  - the time loop (every Facet different)

## 3. The Seams (transitions are the game)

Every crossing between worlds is crafted:
- the palette bleeds from one world into the next
- the music crossfades through a **shared leitmotif** (`src/engine/music.ts`), rearranged per world
- the art morphs (a dissolve, and in M4 a 2D→3D fold on camera)
- the Portrait flickers once on screen

Styles: `ink` (the default: ink blots eat the old world), `crack` (the Reveal), `rise` (surfacing),
`fold` (2D↔3D, M4), `pixel` (the Undertow only).

## 4. The Portrait

A layered, procedurally generated painting of the Diver (`src/portrait/portrait.ts`), fully deterministic from the save:
- **Base:** the Diver's suit, helmet and the fish inside, painted on a dark canvas in an ornate frame.
- **World influence:** each world adds its own layer, weighted by the share of playtime spent there:
  - the Deep: scales, abyssal dark, glowing freckles and a lure
  - Skyward: down, feathers, brightness
  - Iron Tide: rust, rivets, stone, scars
  - the Grotto: moss, lichen, age
  - the Armada: salt crust, medals, a black ribbon
  - the Small World: a halo of tiny stars
- **Loops:** every Facet adds a **crack of refracted light** across the canvas.
- **Expression:** choices move six traits (warmth, guard, mirth, sorrow, courage, wonder), which shape the eyes,
  brow and mouth of the fish, the tilt of the helmet and the background mood.
- **History colours:** the palette is drawn from what you did (bosses beaten, characters befriended).
- **Uniqueness:** a per-save seed sets brushstroke placement, background composition and small idiosyncrasies,
  so no two players' portraits match.
- **It matters in play:**
  - characters comment on it
  - some doors and lore need a portrait state (for example "more feather than scale")
  - it can be exported as a PNG
- **ARG:** a few brushstrokes hide letters that only line up at certain trait balances.

## 5. The Nexus

- A drowned gothic city at the edge of sea and sky. The **Lighthouse** in the centre is dying, and relighting it is the main story.
- **One layout, two renderings:** 2D side-scroller after the Deep or Skyward; 3D third-person after Iron Tide,
  the Grotto, the Armada or the Small World (M4).
- **Landmarks:**
  - portals to every world
  - the Forge, the Market (Mother Brine), the Vault, the Hall of Trophies, the Archive (lore), the Bestiary
  - the Painter's Studio, the Rush arena, the Quest Board, the Wardrobe, the Post Office (Trade Letters)
  - the characters' homes, and districts that open as lamps are lit
- **Controls:** click or tap to walk, A/D or the arrow keys to walk, E or click to interact, Esc for the menu.
- **The Lighthouse has fourteen lamps:**
  - twelve are relit through the worlds, two per world, each tied to a story chapter
  - the thirteenth is lit by the Refraction
  - the fourteenth has never been lit, and is the final open question
- **Each lamp lit:** the beam grows, a district opens, a chapter begins, and the city changes visibly.

## 6. Worlds (summary; see each `docs/fun/<world>.md` when built)

- **The Deep:** the original, intact. Post-game *Return to the Deep* adds harder stages, hidden stages, boss
  rematches with new patterns and daily dives. **The Undertow** is a top-down pixel-art dungeon layer with keys,
  locked doors, puzzle rooms, item-gated paths and mini-boss dungeons, reached through Seams from the side-scrolling stages.
- **Skyward:**
  - the paper plane, folded from the **First Page**, is launched off a ramp, glides, and is upgraded from paper plane to kite-wing to sail-glider to rocket-wing to something stranger
  - you fly over the six Deepmaw stages seen from above, with the bosses' silhouettes below the surface
  - each zone adds a new idea: updrafts and storms, rings, flocks, grabbing things, night flights by lighthouse beam, rival races, weather physics
  - as flight upgrades climb, the fish slowly becomes an original penguin design
  - Kingdom Rush–style tower defense of the shoreline nests (Coral Spire, Pearl Cannon, Jelly Coil, Kelp Snare, Lighthouse Beam), with the penguin as the hero unit; 3 stars plus Heroic and Iron modes per map
  - flight scouts maps and earns tower parts; defense victories unlock launch sites
- **Iron Tide:**
  - a 3D portal arrival (the 2D→3D fold); you are the fish sloshing in the cockpit of a rusted, waterlogged Maus, with **no insignia of any kind**
  - War Thunder-lite combat (armour angles, ricochets, module damage, shell travel time) with a research tree
  - lanes, objectives and crew abilities in the League style
  - enemy crews: crab light tanks, eel tank destroyers, octopus artillery, pufferfish flak and squid smoke
  - Q switches to the paper plane for dive strikes
  - 3–6 minute matches and a map campaign
- **The Still Grotto:**
  - an ancient turtle-like creature tends a glowing grotto; click for pearls, buy helpers and generators
  - quitting sends you to sleep here, earning offline with a "While you slept…" summary and the occasional dream (a lore fragment)
  - exponential tiers, golden-pearl events, achievements, prestige, and Mope.io-style evolution
  - rules (Research Batch 2, `docs/research/idle-games.md`): offline earns 100% of the idle rate for up to 12 hours,
    then tapers; the return is a celebration (count-up, what grew, at most one dream a day); prices from one table
    (×1.12–1.15 per purchase, ×2 milestones at 10/25/50); three stage shifts change the board (the pool → the turtle's
    garden → the deep spring); the prestige is **Stillness** (square root: about 4× earnings to double); golden pearls
    are a bonus, never a gate; no dailies, streaks or time-gates; **rest is the best strategy** (an idle multiplier up
    to ×2 for leaving the Grotto alone, reset by clicking); readable numbers (≤ 4 significant digits)
- **The Grey Armada:**
  - endless grey seas; command a ship (steer, broadsides, torpedoes, damage control) or fly the paper plane off a carrier and land it again
  - ghost fleets at night and a commander with a secret grief
  - sunk ships become dive sites in the Deep
- **The Small World:** a *Little Prince* mini-Earth you can circle in about two minutes, with paper-plane dogfights
  around the globe and a single guarded flower at the heart of a major story thread.

## 7. The Rush

A party arena with 1–3 minute minigames against bots:
- tank bumper battles (the Maus), Bridge Duels, pearl-dive races, paper-plane dogfights
- pufferfish hot-potato, Lighthouse king-of-the-hill, portrait-painting duels
- new minigames with every loop

It feeds account XP and cosmetics.

## 8. The Refraction

- **Eras:** shine the Lighthouse beam on ruins to visit the past. The past changes the present: plant kelp then,
  and a forest stands now; save a ship then, and its treasure waits now.
- **Facets:** restart the whole game from Stage 1, keeping memories, some heirlooms, the Portrait and what the
  characters half-remember. You can fold forward to places reached before.
- **The Facet Generator:** seeded from the player's name, the Portrait, the loop number and past choices. It sets:
  - atmosphere (palette, weather, time of day, music mode, lighting)
  - 2–4 of **100+ mutators**
  - remixed stage chunks
  - **at least one new verb or system per Facet**
  - story variations, generated lore, rare anomalies, and Echoes (ghosts of your past loops)
- **The twist:** the login was written by you, in a later loop.
- **Rules (Research Batch 2, `docs/research/time-loops.md`):** no Facet runs on a clock (you choose when to use the
  Refraction); fold forward to any world reached before within 60 s of a new Facet; the Refraction sequence is
  skippable after the first time; the confirmation lists exactly what you keep and what resets; every Facet differs in
  kind (≥ 1 new verb, ≥ 2 mutators, new atmosphere), never only in difficulty; each Facet's first scene reacts to ≥ 2
  facts from the last; each main character gets at most one "I remember" moment per Facet, and it carries information;
  the Diver never knows more than the player; the Archive is the loop's log (a linked web, marked by Facet); the
  Refraction opens only once the first Facet's Nexus is known; Eras show their changes happening; a difficulty assist
  is offered after 3 failures so the story is never walled.

## 9. Characters

See `docs/story.md`. Relationships are real systems:
- affection rises through quests, gifts, choices and time
- scenes deepen with each relationship level
- characters react to the Portrait, to your choices and to who else you're close to

Romance is open to any player. Characters also fall in love with each other.

## 10. Progression and economy

- **Currencies:** pearls (everywhere), one material per world, and **Tide Marks** (tradeable).
- **Account Level:** 1–100 with a reward every level, prestige after that, plus daily and weekly challenges.
- **Skills:** Swimming, Flight, Command, Gunnery, Seafaring, Tending, Heart and Lore.
- **The cross-world matrix** is in `docs/economy.md`.
- **Trading:** v1 is the NPC Market plus offline **Trade Letters** (cosmetics and Tide Marks only); v2 is online, once a server exists.
- **Pacing:**

  | When | What the player has |
  |---|---|
  | 0–25 min | the Deep prologue |
  | hour 1 | the Nexus plus two worlds |
  | the main path | every world open, without grinding |
  | 10–50+ hours | mastery, collections and the full story |
  | after that | infinite Facets, prestige and the ARG |

## 11. Technical architecture

- **Platform:** TypeScript, Vite, Canvas 2D (the original engine), Three.js for 3D (M4 on). It builds to a single
  self-contained file, `play/DeepmawOdyssey.html`, plus `dist/`.
- **Realm interface:** `enter(state, from, data)`, `update(dt)`, `render()`, `exit() → result` (`src/engine/realm.ts`).
- **One `GameState`** (`src/state/gamestate.ts`) with versioned saves, migrations and save codes (`src/state/save.ts`).
- **Seam layer:** `src/engine/seam.ts`. **Leitmotif and moods:** `src/engine/music.ts`.
- **Data-driven content:** the Nexus layout, characters, dialogue, lore, and later stages, towers, tanks, ships, mutators and minigames.
- **Simulation:** seeded RNG wherever generation must be reproducible; fixed-step simulation where feel matters.
- **Input:** one abstraction, click/tap plus keyboard. Nothing ever *needs* right-click, the scroll wheel or dragging
  (dragging is offered in 3D areas as an optional way to turn the camera; see §12).

## 12. 3D controls and exploration rules (owner's direction, 2026-11-28)

These apply to **every 3D area**: the Nexus now, and each future 3D world. The shared code is
`src/engine/thirdPerson.ts` (`Body`, `World`, `OrbitCam`); a 3D area only supplies its collision blocks.

### Controls
| Input | Does |
|---|---|
| **W A S D** | Walk, **relative to the camera** (W is always "away from the camera"). |
| **← →** | Spin the camera around the Diver. |
| **↑ ↓** | Tilt the camera up and down (clamped so it never goes under the ground or straight overhead). |
| **Click and drag** | Also turns the camera. Optional, never required: a short click still means "walk there". |
| **Space** | Jump. About 1.25 m high, with a floaty apex ("hang time"), coyote time (0.1 s after leaving a ledge) and a jump buffer (0.14 s), so it forgives late or early presses. Landing kicks up dust and makes a soft thud. |
| **Click the ground / a person** | Walk there / walk over and talk. While click-walking, the camera drifts round behind you unless you are turning it. |
| **E / Enter** | Interact with the nearest thing (the nearest on your own level, so a note on a roof isn't read from the street). |

- The camera pulls in when a wall would come between it and the Diver, so you are never hidden.
- Things up to 0.46 m high (steps, kerbs) are walked up; anything higher needs a jump. You can't walk off the island
  into the sea, but you can jump off a roof; falling far below the world puts you back in the plaza.
- **2D areas:** the Deep is swimming and Skyward is flight, so there is no jump there; a 2D area that has ground gets
  Space-to-jump with the same feel rules when one is built.

### Exploration rules (for the Nexus and every future 3D world)
1. **Not a corridor.** Every area has at least one side street or alley off the main path, and at least one loop that
   brings you back to where you started a different way (a shortcut).
2. **Verticality.** At least two levels you can reach: stairs you can climb, and roofs, balconies or ledges you reach
   by jumping. Jump routes are readable: crates, barrels, awnings and stairs step up in heights the jump can clear.
3. **Hidden places.** At least one room or nook you only find by looking (an alley's side, behind a gate).
4. **Rewards for curiosity.** Collectibles and lore notes sit at the ends of the detours: on roofs, in niches, behind
   landmarks. The main story never needs them; they add Tide Marks, Archive fragments and small mysteries.
5. **Readable from afar.** Landmarks (the Lighthouse especially) are visible from everywhere, so you can always find
   your way back. Glowing collectibles show where a route leads before you know how to reach it.
6. **Cheap.** Collision is axis-aligned boxes; no physics engine.

### What the first Nexus slice has (built)
- **Lantern Lane:** an alley under an arch off the west side of the plaza, past a **hidden niche** behind an iron gate,
  into **Lantern Court** (a lantern shrine "for someone missing").
- **Rooftops:** an outside stair, a balcony and a crate lead up to a **roof garden**; a **plank bridge** crosses to a
  second roof; an **awning and a crate** bring you back down into the lane (a loop).
- **The stilt walkway** runs from Lantern Court behind the Lighthouse (past the Wick Hall window) to the Sky Stair and
  back into the plaza (a second loop).
- **The Studio porch roof**, reached crate → barrel → porch.
- **The Sky Stair**'s first turns can be climbed.
- **Collectibles:** seven **Returned Keys** (all seven: a lore fragment and 7 Tide Marks) and five hidden **notes**
  (LANE-1, ROOF-1, NICHE-1, WICK-1, SKETCH-1), plus the note signed *D.* on the Salt Steps.

## 13. Landmarks (signature showpieces)

Every world gets at least one truly unique, hand-designed showpiece: something you'd describe to a friend, visible
from far away, that makes the place memorable. Landmarks are always bespoke (our own geometry and art), even where
the surrounding streets are kit-bashed from CC0 pieces. Built ones are marked ✅.

| World | Landmark | What makes it memorable |
|---|---|---|
| **The Nexus** | ✅ **The Golden Fountain** (Lighthouse Plaza) | A gilded long-necked dinosaur rears out of an octagonal basin, water arcing from its mouth toward the Lighthouse and pouring from its raised forefoot; four gilded fish spout from the rim. The plaque honours "the first mayor of Vey, a large and gentle animal". You can jump onto the rim. |
| The Nexus | ✅ **The Lighthouse of Vey** | Fourteen lamps, a sweeping double beam, visible from everywhere; it changes as each lamp is lit. |
| The Nexus | ✅ **The Bell Without a Rope** (Lantern Lane arch) | A bronze bell no one can reach; it tolls before every Seam crossing. |
| The Nexus | **The Glass Orrery** (future district) | A drowned observatory whose brass planets still turn under water, one per Facet. |
| The Deep | **The Leviathan's ribcage** | A cathedral of bone on the trench floor, lit by the relics inside it. |
| Skyward | **The Six Launches / the Albatross Spire** | A cliff of nests and paper-plane launch rails above the cloud sea. |
| Iron Tide | **The sunken Maus** | The rusted giant tank half-buried in the mud, weeds trailing from its tracks: your cockpit, seen from outside. |
| The Grotto | **The Lantern Turtle** | An ancient turtle carrying a lit garden on its shell across the still pool. |
| The Grey Armada | **The Mourning Flagship** | A grey battleship hung with red mourning banners, its searchlight sweeping the fog. |
| The Small World | **The One Flower** | A single enormous red flower on a tiny planet under a starry sky. |
| The Refraction | **The Fourteenfold Window** | A rose window of fourteen panes, each a different Facet of the same street. |

Rules: a landmark gets its own silhouette (readable as a black shape), its own light, a little motion (water, a
beam, a swing), and a lore line. Never reuse a landmark's geometry elsewhere.

## 14. Art sources and packaging (owner's guidance, 2026-11-28)

- **Reuse a small library smartly:** tiling textures, shared modular pieces, and procedural variation (grime, moss,
  cracks, colour shifts) rather than thousands of unique textures. Polish and cleanliness beat size: no obviously
  repeated-looking areas. Up to ~1 GB total is acceptable, but aim far lower.
- **Mix sources:** the best CC0 assets plus our own procedural and generated art. Warp, recolour, recombine and
  kit-bash until nothing looks stock (rules and log: `docs/assets.md`).
- **Delivery:** `play/DeepmawOdyssey.zip` → unzip → double-click `DeepmawOdyssey.html`. No server, install or terminal.
  Every asset is embedded in the HTML (data: URLs), because browsers block loading separate files from `file://`.
  `npm run build` makes the zip; `npm run zipcheck` unzips it and opens it exactly as a double-click would, failing on
  any error, any non-embedded request or any asset that didn't load.

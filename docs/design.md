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
- **Input:** one abstraction, click/tap plus keyboard. Nothing ever needs right-click, the scroll wheel or dragging.

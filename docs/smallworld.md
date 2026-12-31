# World 6: the Small World (build-ready design)

Sources: `DEEPMAW_ODYSSEY_PROMPT.md` 2.11; `docs/design.md` §6; `docs/story.md`; `docs/core-canon.md`; `docs/atmospheres.md`;
`docs/research/arcade-flight.md` (F1–F13), `retention.md` (R1–R13). Chapters follow `src/systems/light.ts`:
**XI. The Small World** (lamp 11, Light 8) and **XII. The Ledger** (lamp 12, Light 20).

**Status (2026-12-30): built and released.** Left out on purpose: two of the feeds (decision 196). Files as built: `src/systems/smallworld/`, `src/realms/smallworld/`, `src/story/chapter11.ts`, `chapter12.ts`, `letters.ts`, `src/realms/nexus/observatory.ts`, `ledger.ts`.

**In one line:** a planet you can walk round in six minutes and fly round in two, with one flower on it, and somebody who says she isn't guarding it.
**In kind, not degree:** every other world is bigger than you. This one is small enough to look after. You fight in its sky and garden on its ground.

A homage to the *feeling* of a famous small planet, not to its picture: no prince, no scarf in the wind, no fox, no baobabs, no glass dome, no sheep.

---

## 1. The first five minutes

| Time | What happens | What the player does | What it teaches |
|---|---|---|---|
| 0:00 | **Seam `bloom`.** The Observatory's eyepiece. The Diver looks in; the eye looking back is a planet | E at the telescope | — |
| 0:08 | 3 s of silence and stars. A coloured marble with a moving line of dusk. The Diver falls toward it, slowly, and the horizon closes behind the feet | nothing | scale |
| 0:20 | Standing on a hill the size of a kitchen. A tree the size of a coat stand. The sea starts four steps away | WASD: the ground curves down and away, the camera keeps "up" up | walking a ball |
| 0:50 | A line of round stones leads over the curve. Each step shows a little more of a red thing | follows it | the horizon is close: go and see |
| 1:20 | **The One Flower.** As tall as the Diver. A wooden chair beside it, a watering can, a woman mending a kite: Aster Vale | talks (scene `aster_arrive`) | who's here |
| 2:10 | Hint: **E** *water* | waters it; the soil sparkles (R10) | done looks done |
| 2:30 | A shadow crosses the flower, then the whole hill: a black paper plane, low, taking a petal's worth of light | — | the threat |
| 2:45 | Aster: "They come at noon. Noon comes round often here." Your plane unfolds | Q: the plane lifts from where you stand | on foot ↔ flying at any spot |
| 3:00 | One raider ("Moth"), slow. Hint: **Space** when the cross fills | shoots it down; it unfolds into a letter addressed to nobody | dogfight round a ball |
| 4:10 | Chase takes you past dusk: night side, tiny city lights, a lighthouse no taller than your knee | one lap | you can see all of it |
| 4:50 | Land by the chair (hold S near the ground). The flower has turned. Toward you. Aster doesn't mention it | — | the mystery |

## 2. Core loop

**Morning** (on foot, 2–4 min): water, mend, build, meet people. → **Noon** (in the air, 2–3 min): raiders come over the horizon; a dogfight round the globe. → **Dusk:** something you built lights up; a letter; a line. Days pass because *you* ring the little bell by the chair, never by a clock.

**One session:** two or three days, one new building, one scene. Nothing wilts while you're away (R1, R4). If you've been gone a month the flower is a hand taller and Aster has saved the letters.

## 3. Controls

| | On foot | In the plane |
|---|---|---|
| WASD | walk (relative to the camera) | W/S throttle, A/D rudder |
| Arrows | turn and tilt the view | bank and pitch |
| Pointer | — | point-to-fly if turned on |
| Space / click | jump / walk to the spot | guns |
| E | use, talk, water, pick up | land where you are (below 25 m, slow) |
| Q | take off | fly home to the chair by itself |
| F | — | hold: follow the target (**on by default as a held key hint in the first three fights**) |
| V | — | flares (confetti) |
| B | open the building sheet | drop seeds |

Jump is higher here (gravity 0.6). From the highest hill a running jump lasts 1.8 s. A secret: jump at the pole at noon, 2.6 s.

## 4. The ball: maths the builder needs

- Planet radius **R = 90 m** (circumference 565 m). Running without a stop at 4.4 m/s takes 2 min 10 s; strolling and looking, about 6 min.
- **Flight is scaled 1 : 8,** so the shared flight model keeps its numbers. Cruise is 57 m/s in the model = 7.1 m/s here; at height 45 m (radius 135, lap 848 m) that is
  **119 s a lap**. Boost 11 m/s = 77 s. Stall 36 / 8 = 4.5 m/s. The plane is drawn 1.1 m long. Engines fade from 90 m and stop at 110 m.
- Reuse `Aircraft.step` by simulating in **local flat metres × 8** and rebasing: each step, "down" = −normalize(pos); gravity along it; after moving, re-rotate the velocity and orientation by the change in local up (parallel transport). Unit test: flying "level" for a lap returns to the start within 3 m and 2°.
- **Levelling** (F1) uses local up. **Bullets** curve with the ball: speed 100 m/s, range 90 m, gravity toward the centre so they follow the horizon a little.
- **Walking:** `engine/thirdPerson.ts` assumes a flat world. Don't bend it. Write `engine/planetWalk.ts`: position as a unit vector + height; tangent-frame movement; heights from one function `h(n)` (simplex, 4 octaves, seeded; sea level 0; peaks ≤ 9 m); obstacles as cones on the sphere. Reuse `Body` constants (coyote time, buffer, hang).
- **Poles aren't special:** no latitude or longitude in movement code. Test: walk a figure eight across both poles, no spin.
- **Camera:** up vector = local up, smoothed 0.25 s; 5.5 m behind, 2.6 m up on foot; FOV 60. On so small a ball, tilt down 8° so the ground doesn't vanish. In the plane: 5 m back, rolls at most 35% (0% reduced motion).

## 5. Look and light

Palette (atmospheres.md): night `#0b1230`, dusk `#3a3f8a`, sea `#4a8adf`, land `#6ac86a`, lamplight `#ffe8a8`, **flower `#ff5a6a`: used on nothing else.**

- **One sun, and it moves only when the bell rings** (a day passes in 6 s, a joy each time). In between, the terminator creeps, one lap per 20 min, so dusk is always somewhere: you can walk to it. Forty sunsets are possible; there's an achievement for the first and none for more.
- **Watercolour:** a paper-grain multiply over the frame at 12%; ink edge lines only on buildings; flat-shaded land with vertex colours and 3% noise.
- **Stars:** 1,200 points. **After each story step one goes dark** above the planet, always the same direction. Nobody explains it. If the player looks for it with the Observatory, the sheet says *"counted: one fewer."*
- **The seven lands:** continents are stylised kinds of place, no real outlines: the Cold Cap (penguins the size of a thumb), Long Wall Hills, the Lamp City (night side toy skyline), Sand Triangles, the Rainy Isles, the Great Wood, the Quiet Sea. Landmarks are *kinds* (a leaning tower, a big clock, a gate, a wall, stone heads looking the wrong way), each redesigned: the tower leans because a cat sleeps on one side.
- **UI:** watercolour paper, Fraunces italic. No bars on foot. In the air: three hearts of folded paper.
- **Music:** `smallworld` (lydian, 84 bpm), celesta waltz; in dogfights a snare joins and leaves.

**Shot list**
1. The planet through the eyepiece.
2. The curve: the Diver on the hill, the flower half risen above the horizon.
3. **The One Flower** under stars, chair, watering can (landmark).
4. A dogfight with the whole planet in frame, dusk line behind.
5. The night side: a city that fits in a hand, its windows lit.
6. The Lighthouse of Vey: a star too low and too regular, on the horizon in every shot from the Cold Cap.
7. The Little Harbour with a rusted anchor from the Armada.
8. The flower facing the camera.

**Budget:** ≤ 160 draw calls: planet 1 (icosphere, 40k triangles, vertex colour), sea 1, sky 1, props instanced (≤ 40 kinds), planes ≤ 10. ≤ 200k triangles.

## 6. CC0 assets needed

Pages I opened and read on 2026-12-27.

| Need | Candidate | Page | Licence |
|---|---|---|---|
| Trees, bushes, flowers, rocks | Stylized Nature MegaKit (110+ models, glTF) | https://quaternius.com/packs/stylizednaturemegakit.html | CC0 |
| Little houses, towers | Ultimate Buildings Pack (76 models; no glTF: convert) | https://quaternius.com/packs/ultimatetexturedbuildings.html | CC0 |
| | Simple Buildings Pack (10 models; convert), better for the tiniest skyline | https://quaternius.com/packs/simplebuildings.html | CC0 |
| Farm, mill, barn | Farm Buildings Pack (13; convert) | https://quaternius.com/packs/farmbuildings.html | CC0 |
| Animals (thumb-sized) | Ultimate Animated Animal Pack (12, glTF) | https://quaternius.com/packs/ultimateanimatedanimals.html | CC0 |
| Ruins | Ultimate Modular Ruins Pack (90; convert) | https://quaternius.com/packs/ultimatemodularruins.html | CC0 |
| Observatory dome, odd machines | Ultimate Space Kit (92, glTF) | https://quaternius.com/packs/ultimatespacekit.html | CC0 |
| Harbour | Pirate Kit (71, glTF) | https://quaternius.com/packs/piratekit.html | CC0 |
| Chair, can, table, books | Fantasy Props MegaKit (200+, glTF; free tier) | https://quaternius.com/packs/fantasypropsmegakit.html | CC0 |
| Paper and linen for UI | Rough Linen, colormass and Rico Cilliers | https://polyhaven.com/a/rough_linen | CC0 |

Use ≤ 45 models, merged per kind, ≤ 1.5 MB. **Bespoke in code:** the planet, the sky, the planes, and above all **the flower** (stem as a swept curve with 14 leaves; 28 petals in two rings, each a bent quad strip with a translucent shader; it turns, breathes at 0.2 Hz, closes at night. One thorn.) No Earth map is used.

## 7. Raiders and dogfights

**The Moths:** black paper planes folded from letters nobody answered. They want warmth, so they come for the flower. Shot down, each opens into a letter you may read (60 one-line letters, hand-written, never repeated until all are seen).

| Kind | Hearts | Speed | Behaviour | The problem | Tell |
|---|---|---|---|---|---|
| **Moth** | 1 | 6 | straight for the flower, weaves | intercept | flutter sound |
| **Swift** | 2 | 9 | chases you; breaks off after 6 s (F6) | shake it with a dive | whistle |
| **Folder** | 3 | 5 | drops a paper wall behind it (4 s) | go round or over | rustle, 1 s |
| **Mirror** | 2 | yours | copies what you did 3 s ago | set it up, then meet it | its shadow is in front |
| **Kite** | 6 | 4 | string of 8 paper charges below | cut the string (1 hit) | hums |
| **The Unsent** (boss) | 12 | 8 | a letter as large as the harbour, folds into three shapes: crane, dart, boat | each shape has one open side | creases glow 1.2 s |

- You have 3 hearts; +1 per building (max 6). Lost all: the plane folds itself around you and drops you by the chair; the raiders take one petal of *light* (it regrows with the next watering). Never lose progress.
- At most 2 attack you at once (F7). Noon size: 3 Moths on day 1, one more budget point a day (Moth 1, Swift 2, Folder 3, Mirror 3, Kite 4), capped at 14.
- **Horizon play:** nobody can see through the planet. Fly low and round, and you come out behind them. That's the whole tactic of this world, and it's taught by a Swift doing it to you on day 3.
- A **horizon arrow** on the edge points to the next raider the shortest way round.
- Every raider but the Kite flies the same `Aircraft.step` as you (F8). The Kite drifts on a path.
- Guns: 6 shots/s, one shot = ⅓ heart, range 90 m; lead mark within 60 m; hold F to follow.

## 8. Missions and days

| Day | Name | New | Win |
|---|---|---|---|
| 1 | **Noon** | first Moths | keep the flower lit |
| 2 | **Post** | carry a letter to the Lamp City on foot, across dusk | deliver it |
| 3 | **Over the Edge** | Swifts, the horizon trick | 5 down |
| 4 | **Rain for One** | fold a cloud: fly rings round it 3 times to pull it over the Sand Triangles | it rains |
| 5 | **The Wall Behind It** | Folders | through 6 walls |
| 6 | **The Wrong Side of the Sea** | build the Little Harbour; a tiny ship arrives with nobody aboard | harbour built |
| 7 | **What You Did Three Seconds Ago** | Mirrors | 3 down |
| 8 | **Two Suns** | the moon passes: a dogfight in an eclipse, by lamplight | 10 down |
| 9 | **Kite Day** | Kites; the thumb-high citizens cheer | 2 down |
| 10 | **The Unsent** | boss, §10 | open it |

Between them any number of free days. **Flights of fancy** (optional, repeatable, 1–2 min): a lap race against your own best ghost; ten rings pole to pole; a bottle drop into the Quiet Sea.

## 9. Progression and what it feeds

**Light** (`smallLight(s.small)`), max 28:

| Source | Light | Max |
|---|---|---|
| Story day done | 1½ | 15 |
| Building raised (8) | 1 | 8 |
| Land befriended (its small errand done) | ½ each of 7, and ½ for all | 4 |
| A lap under 100 s | 1 | 1 |

Lamp XI (8) = days 1–4 (6) + 2 buildings. Lamp XII (20) = all days (15) + 5 buildings. The lap and the lands are extra.

**Stardust** (`wallet.mats.stardust`): 6 per Moth, 12 Swift, 20 others, 60 a story day, 15 a first errand. Buildings cost stardust *and* a material from another world, so this is where all the worlds meet:

| Building | Stardust | Also | Does |
|---|---|---|---|
| Lamp-post | 20 | — | a lamp at dusk; +1 heart |
| Little Harbour | 60 | 60 salvage (Armada) | the tiny ship visits: 1 trade a day |
| Observatory | 90 | 120 salvage | looks at each world you've been to; shows the Lighthouse |
| Windmill | 60 | 80 paper (Skyward) | updraft ring over the Great Wood; +1 heart |
| Forge the size of a kettle | 60 | 60 scrap (Iron Tide) | guns +15% |
| Pond | 40 | 30 moss (Grotto) | the Gardener's smallest cousin; +1 heart |
| Post box | 80 | — | letters you shot down can be answered (5 replies by choice) |
| A second chair | 30 | — | nothing. Aster sits closer |

If a player hasn't enough of a material, the sheet names the place it comes from and shows the building as a dotted outline. All eight are affordable by day 10 from normal play in the other worlds; five need 60 or less of anything.

**Feeds:** → the Deep: from the Observatory you may drop one lamp into the sea: a lit reef in the stage you choose. → Skyward: the *Horizon fold*: glide +6%. → Iron Tide: noon raids teach the *low pass*: the plane's cooldown 30 → 26 s. → Grotto: pond links them: +5% glow. → the Rush: the globe arena (`rush.md`, game 4). → Refraction: the flower's seed (an heirloom, `refraction.md` §7).
**Account:** Flight, Tending, Lore, Heart.

## 10. The story, scene by scene

**Aster Vale's voice sheet.** *Sounds like* a watchmaker talking to a kettle. *Rhythm:* small exact remarks, then a large one by accident. *Says:* sizes, times of day, "roughly", names of tools. *Never says:* that she's lonely; that the flower is hers; "forever". *Look:* sixty, short grey hair, overalls, ink on both hands, one glove.

**The truth.** Aster was a Glasswright's apprentice who ground the lens through which the Small World is seen. She looked through it, saw how little everything was, and stepped in to get away from being small. The flower grew where she first cried. It isn't hers, or yours. It's the one thing here that isn't a model of something. **Open, never answered:** why it sometimes turns to the player; why stars go dark above it.

Files: `src/story/chapter11.ts`, `chapter12.ts`. Lines ≤ 140 characters.

**XI. The Small World**
1. `aster_arrive`. aster: "Mind the sea. People trip on it." / "You're roughly the right size. That's rare. Most visitors are countries." / Choice: "Whose flower is it?" → "Nobody's. I sit here for the chair." / "It's beautiful." → "It's red. The rest you brought with you."
2. `aster_noon`. "They come at noon. Noon comes round often here."
3. `letter_first`. A Moth unfolds: *"I have started this four times. Are you well?"* Not signed. Aster: "They want reading. Failing that, they want warm."
4. `small_city` (day 2). The mayor of the Lamp City is as tall as a match and speaks very, very quietly; you have to stand still for 5 s to hear: "WE CAN SEE YOU FROM HERE. WE ALWAYS COULD."
5. `aster_cloud` (day 4). "I had a teacher. He said, make it perfect and it'll keep still. Glass does. That's what's wrong with it."
6. `see_home` (from the Cold Cap at dusk). narr: *A star, too low, blinking every fourteen seconds. You know that lamp. You've oiled it.* aster: "Is someone waiting there?" Choice: "Yes." / "I hope so." / "She'd say not." (Wren hears of the answer in scene 7.)
7. `lamp11`: Wren. "You're sunburnt on one side. How small was it?" … "Did you wave? …I didn't. I was cleaning the glass. It took a while."

**XII. The Ledger** (this chapter happens in both places)
8. `ledger_door`: the Ledger Room opens in the Lighthouse. A lectern, a lamp, a shut book with your name on the spine. Under your name, another one, also yours. Wren: "Not yet." She locks it. The key stays in the door.
9. `aster_leaving` (day 8, eclipse). "I came here so nothing would be bigger than me. Then that came up. I've been outranked by a plant for thirty years."
10. `cass_postcard` (day 9). A postcard from Cass: "BEEN ROUND IT. TWICE. C." Under it, smaller: "It doesn't get further away, does it. Whatever you fly from."
11. `the_unsent` (day 10). The boss is one letter, written by Wren in another loop, to you, never sent. Each shape you open shows a line:
    crane: *"I decided not to tell you."* dart: *"The last time I told you, you left."* boat: *"I wrote your name down so somebody would have it."*
    **You don't destroy it. The last action is E, not Space: unfold.** The guns stop working and Space does nothing, once the third side is open.
12. `flower_turns`. The flower faces you. Aster, packing up her chair: "I only came for the chair." She leaves the chair. Choice: take a seed / leave it be. (Neither is better. `seedTaken`.) The thorn: if you touch the stem the Diver pulls back a hand, and looks at it, for a long time. The dream in Chapter IV said you'd thank it. If you press E: *"Thank you."* Nothing answers. The achievement is called *Roughly*.
13. `wren_ledger`. The heart of the chapter: the Ledger Room, the lamp, no music. You put the letter on the lectern. **No scene in the game is quieter.**
    - wren: "I wondered where that got to." / "It says what you think it says."
    - She opens the book. Names. All in her hand. All yours: the player's name, then others. (Names from past Facets when there are any; before that, 9 written ones, crossed through with care.)
    - wren: "I count them when I can't sleep. Don't make it weird."
    - Choices: "How many?" → "Enough to need a second book." / "Why didn't you tell me?" → "I did. Once. You were very kind about it. Then you left." / (say nothing; turn the page) → she lets you.
    - The last line of the last page is today's date in her hand and a space. She holds out the pen. **The player signs** (types their name, or presses Enter for the name they have).
    - wren: "There. Now it's your fault as well."
    - If romanced: she doesn't move her hand from the page. If not: "You've terrible handwriting. You always have."
14. `lamp12`. The Lantern Stair opens. "One more, and then the one nobody's lit. Up there it's quieter. Or louder. Father could never say which."

**What choices change:** Portrait: a halo of tiny stars; a petal if the seed was taken; ink on the fingers after signing. Facet facts: `ledgerSigned`, `seedTaken`, `answeredHome`.

**Lore:** SML-1 to -5 (Aster's notes, sizes of things), GLASS-3 (the apprentices' roll, one name cut out), LTR-01 to -60 (letters), LED-1 (first page). They cite LOG and TAB entries; GLASS-3 contradicts Aster on who cut it out.

## 11. Saves

```ts
export interface SmallState {
  days: Record<string, boolean>; built: Record<string, boolean>; lands: Record<string, boolean>;
  letters: string[]; replies: Record<string, string>; watered: number; bells: number; bestLap: number; seed: 'none' | 'taken' | 'left'; starsOut: number;
}
```
`freshSmall()`, `GameState.small`, next SAVE_VERSION with an identity migration. `worldLight('smallworld')` → `smallLight(s.small)`. `odyssey.ledger: string[]` (names signed, one per Facet) is outside `small` because it survives everything.

## 12. Files

`src/systems/smallworld.ts` (days, raiders, buildings, Light: pure) · `src/engine/planet.ts` (height, transport, frames: pure) · `src/engine/planetWalk.ts` · `src/engine/flight/` with an `up(pos)` hook · `src/realms/smallworld/smallworld.ts`, `flower.ts`, `sky.ts`, `raiders.ts` · story chapters 11 and 12.

## 13. Tests

Unit: parallel transport lap ≤ 3 m and 2°; lap 119 ± 3 s; walk through both poles without a spin; levelling to local up ≤ 1.5 s; no raider sits on your tail > 7 s; ≤ 2 attackers; horizon trick works (a bot that goes round beats one that doesn't); a plain bot wins days 1–10 on Easy; Light: 8 and 20 reachable as written; no state gets worse with `now` + 1 year; letters don't repeat until all are seen; migration; writing rules.
E2e: arrive, water, take off, shoot one, land, build the lamp-post, ring the bell; sign the ledger; keys only; 8 shots; draw calls ≤ 160; reduced motion.

**Prototype first (one day):** planet + walk + plane + one Moth in grey. If walking across the horizon doesn't make you smile, change R (try 70 and 120) before anything else is built.

## 14. What to cut first

1. Flights of fancy other than the lap. 2. Mirrors. 3. Replies to letters. 4. Three of the seven lands. 5. Kites.
**Never cut:** the curve, the watering, ending the boss with E, the Ledger Room.

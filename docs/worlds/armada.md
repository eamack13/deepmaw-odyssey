# World 5: the Grey Armada (build-ready design)

Sources: `DEEPMAW_ODYSSEY_PROMPT.md` 2.10; `docs/design.md` §6; `docs/story.md`; `docs/core-canon.md`; `docs/atmospheres.md`;
`docs/research/naval-combat.md` (rules N1–N14), `arcade-flight.md` (F1–F13), `retention.md` (R1–R13).
Chapters follow `src/systems/light.ts`: **IX. The Grey Armada** (lamp 9, Light 8) and **X. Salt and Medals** (lamp 10, Light 20).

**In one line:** you command a small tired warship for a captain who gives every order as if it were the last one she'll be allowed.
**In kind, not degree:** Iron Tide is about armour and nerve at close range. The Armada is about *time*: you act now for something that lands in eight seconds.

---

## 1. The first five minutes

| Time | What happens | What the player does | What it teaches |
|---|---|---|---|
| 0:00 | **Seam.** On the Armada Pier the planks turn to steel under the Diver, one by one, and rivets walk up the diving suit. Silence for 2 s: only a hull groaning | walks | — |
| 0:12 | The deck of a destroyer, the **Second Bell**. Fog. A grey searchlight passes over. The Lighthouse beam, very faint, crosses behind it | walks on the deck (WASD) | this is the ship; it's a place |
| 0:30 | Captain Harrow at the rail, her back to you. Six lines (scene `armada_arrive`) | reads, picks one of two answers | her voice |
| 1:00 | "Take her out, then." The camera pulls back to the ship camera. Hint: **W** *half ahead* | W, then A/D | orders, rudder (N1, N2) |
| 1:30 | A floating mine line gives a reason to turn. The bow answers in 0.3 s; the rest follows | steers through a 120 m gap | weight, and that it's safe |
| 2:10 | A practice hulk to port. The guns on that side swing round; the **splash zone** fills. Hint: **click** *when it's full* | one salvo; it lands 6 s later; the hulk rolls over | timing, not sums (N4) |
| 2:50 | The lookout: "Smoke, green ninety!" One enemy cutter comes out of the fog (always within 25 s of the hulk sinking) | first real fight; it takes 2–3 salvos to sink and can't sink you (ship held at ≥ 25%) | closing pays (N10) |
| 4:20 | It goes down with its lamp still lit. A bell somewhere else answers it. Harrow counts under her breath | watches 3 s | the tone |
| 4:40 | A shape in the fog four times your height: **the Mourning Flagship**, red banners. Fog closes. Mission chart opens | chooses the next mission | the goal |

Losing in these five minutes isn't possible. (Win first, lose later.)

## 2. Core loop

**One mission (4–6 min):** chart → deck (10 s, talk if you want) → sail toward something you can see → fight, or fly, or both → a name for the wall → harbour.
**One session:** 1–3 missions, one new fitting, one scene.
**The whole world:** eight missions, six names, one letting-go.

Inside a fight, about every 6 s the player answers one question: *turn, fire, mend or fly?*

- **Ship resource: crew (12 hands).** Fires and leaks each take 3 hands while being mended (max 3 at once). Each 3 hands away slows reload by 10% (30% at most). Hands come back when it's done. There's no other bar beside hull.
- **Plane resource: ink.** 60 s of flight per launch; damage costs ink. At 0 ink the plane folds itself and falls back to the deck (never a death).

## 3. Controls

Everything works with keys alone, or keys and a one-finger trackpad. No drag, wheel or right-click.

| | Ship | Plane (same as Iron Tide after the change in BATCH-3-SUMMARY #9) |
|---|---|---|
| W / S | next / previous speed order: astern, stop, half, full | throttle |
| A / D | rudder while held; centres itself | rudder |
| ← → ↑ ↓ | look round / tilt | bank / pitch |
| Pointer | sets where the guns want to point | point-to-fly if turned on |
| Click or Space | fire what bears on the pointer | guns |
| Tab | next target (keyboard aiming: guns track it; fire with Space) | next target |
| 1 / 2 / 3 | guns / torpedoes / depth charges | — |
| B | — | bomb |
| E | send hands to the nearest fire or leak | — |
| F | — | hold: follow the target |
| Q | launch the plane | back to the bridge (the plane flies itself home) |
| V | smoke (one, 60 s to refill) | flares |
| H | hold for the ship's horn | — |
| Esc | pause | pause |

Weapon choice is automatic by bearing unless 1–3 is pressed: pointer within 35° of the bow → torpedoes; astern → charges; else guns.
If nothing bears: the reticle becomes an outline, with a small arrow for the way to turn (N5).

## 4. Camera

- **Ship:** behind and above the bridge: 26 m back, 13 m up, FOV 55. It turns with the ship at 60% of its rate, plus the player's look. Pointer in the outer 15% of the screen turns the view slowly (reduced motion: arrows only).
- **Salvo:** no cutaway. The camera leans 4° toward the salvo; the shells glow **pale blue** so they can be followed (Schell).
- **Broadside kick:** 0.12 s, 0.25 m; none in reduced motion.
- **Swell:** the camera takes 25% of the ship's roll (0% reduced motion).
- **Plane:** Iron Tide's chase camera.
- **Deck on foot:** `engine/thirdPerson.ts`, deck 58 × 7 m, all rails solid.
- **Bridge ↔ cockpit:** one continuous 2.5 s move from the bridge down to the catapult, no cut. Second time on: 1 s.

## 5. Look and light

Palette (atmospheres.md): shadow `#1a1f26`, storm `#2c333b`, sea `#5a646e`, foam `#c8ccd0`, searchlight `#f4f2ea`, brass `#a8894a`, faded naval blue `#3d5266`, mourning red `#7a1f2a`.
**One rule for red:** only on the Flagship's banners, on losses, and on Harrow's ribbon. Enemy marks are amber, never red.

- **Sky:** overcast dome from an HDRI at 1k, 20% contrast; one moving shaft of light (a cone with an alpha texture) follows the mission's goal.
- **Sea:** one 2.4 km grid, 3 Gerstner waves in the vertex shader (amplitudes 1.4 / 0.7 / 0.3 m, lengths 90 / 41 / 17 m); the same function in TS for buoyancy. Foam from crest height; wakes are two ribbon meshes per ship. Fog from 700 to 1,900 m makes it endless.
- **Night (missions 3, 6, 8):** moon at 15°, searchlights (2 spots at most; others are cones without light), ghost lanterns `#9fd8c8`.
- **Ships are grey for different reasons:** ours painted, theirs rusted, ghosts salt-white with no reflection in the water. (Players may notice. Nobody says it.)
- **UI:** weathered brass and canvas pennants; Cormorant Garamond; numbers in Rubik. A compass strip on top, hull and hands bottom left. **No map.** Lookout calls name bearings: "Smoke, red forty!"
- **Music:** `armada` arrangement (dorian, 58 bpm), a hymn. Bells mark each sinking, both sides.

**Shot list** (each is an e2e screenshot)
1. The Diver on the deck in fog, a searchlight crossing.
2. The Flagship: a wall of steel, red banners, the player's ship tiny at its foot. (Scale contrast.)
3. A full broadside at dusk, six pale blue shells in the air.
4. The paper plane leaving the catapult over a torn wake.
5. Landing: the wires, the lantern man, the deck rising.
6. The ghost fleet with lanterns, no reflections.
7. The Second Bell's wreck seen from the Deep, a relic in its hold.
8. The Lighthouse beam passing over the whole battle, from beyond a coast you can't reach.

**Budget:** ≤ 180 draw calls (sea 1, sky 1, ship ≤ 14 merged by material, 6 ships visible, instanced spray and shells), ≤ 250k triangles, one 1024 shadow map around the player's ship. Ships are built in code from parts (as the tanks are) and merged.

## 6. CC0 assets needed

Pages I opened and read on 2026-12-27. Licences as shown on them (Poly Haven: polyhaven.com/license; ambientCG: docs.ambientcg.com/license). The builder still checks the file at download.

| Need | Candidate | Page | Licence |
|---|---|---|---|
| Overcast sky | Kloofendal Overcast (Pure Sky), Greg Zaal | https://polyhaven.com/a/kloofendal_overcast_puresky | CC0 |
| Fog mornings | Kloofendal Misty Morning (Pure Sky), Greg Zaal | https://polyhaven.com/a/kloofendal_misty_morning_puresky | CC0 |
| Night | Kloppenheim 07 (Pure Sky), Greg Zaal and Jarod Guest | https://polyhaven.com/a/kloppenheim_07_puresky | CC0 |
| Hull plate | Metal Plate 02, Rob Tuytel | https://polyhaven.com/a/metal_plate_02 | CC0 |
| Rust (enemies) | Rusty Metal 04, Amal Kumar; or Rust 004 | https://polyhaven.com/a/rusty_metal_04 ; https://ambientcg.com/view?id=Rust004 | CC0 |
| Deck | Wood Floor Deck, Dimitrios Savva | https://polyhaven.com/a/wood_floor_deck | CC0 |
| Deck clutter: crates, ropes, barrels, cannon | Pirate Kit (71 models, glTF) | https://quaternius.com/packs/piratekit.html | CC0 |
| Small civilian boats for silhouettes | Ships Pack (6 models; no glTF, convert from Blend/OBJ). I saw the page, not the models: check they're not too toy-like | https://quaternius.com/packs/ships.html | CC0 |
| Fish crew | Animated Fish Pack (7 models) and the fish already in the Deep | https://quaternius.com/packs/animatedfish.html | CC0 |
| Harrow, deckhands | already in the repository (`models/char`, the universal body and animations) | — | see docs/assets.md |

Textures at 1k JPG, HDRIs reduced to 1k: target **≤ 1.8 MB** for the world. **Warships, guns, banners, searchlights: built in code.** No real ship is copied, no flags or insignia: pennants are plain colour fields and a bell.

## 7. Ships, enemies, weapons

### Player ship: the Second Bell (destroyer, 58 m)
Hull 1,000. Speeds: astern 4, half 11, full 19 m/s (faster than life on purpose). Stop → full 8 s. Half circle 14 s at half, 17 s at full.

| Weapon | Arc | Reload | Range | Flight | Damage |
|---|---|---|---|---|---|
| 3 twin guns | 35°–145° each side | 6 s | 1,200 m | 130 m/s, lands in 2–9 s | 6 shells × 40; +50% inside 400 m |
| 4 torpedoes | ±35° ahead | 24 s | 900 m | 32 m/s, visible track | 380 each |
| Depth charges | ±40° astern | 10 s | 60 m | sinks 2 s | 300, radius 22 m |

**Splash zone:** an oval on the water where the salvo would land *if the target holds course*, 26 m wide at 300 m and 60 m at 1,200 m. It fills over 1.2 s while the aim is steady: a filled zone has the small size, a rushed one is 1.8 times wider. No random element beyond where in the oval each shell falls, seeded. Expect 40–60% of shells to hit from a filled zone at 600 m, so: cutter 2–3 salvos, frigate 6–7, battleship 25 by guns alone (that's why you use torpedoes or the plane).

### Enemies: the Blackwater Line (crews of eels and rays; a rival fleet, not evil ones)

| Type | Hull | Speed | Attack | The problem it sets | Tell |
|---|---|---|---|---|---|
| **Cutter** | 240 | 24 | light guns, 60 per 4 s | fast: lead it or let it close | bow wave |
| **Frigate** | 700 | 17 | broadside 6 × 28 per 8 s | cross its bow, not its side | guns swing 1.5 s before firing |
| **Lancer** (torpedo boat) | 320 | 26 | 3 torpedoes, 300 each, per 20 s, spread so that only one of a fan can hit | turn toward the tracks and comb them | flare, then white tracks (≥ 5 s warning) |
| **Diver** (submarine) | 420 | 9 | 1 torpedo, 350, per 18 s | invisible except a thin wake; its air lasts 40 s, faster when pinged by charges; then it must surface for 15 s | a wake, a ping |
| **Battleship** | 2,600 | 12 | 4 × 85 per 12 s, range 1,400 | can't be out-gunned: smoke, torpedoes, or the plane | turrets turn 3 s; shells whistle 1 s |
| **Gull** (aircraft) | 60 | 70 | 1 bomb, 160 | your deck guns fire by themselves; the plane is the answer | siren |

At most 2 enemies attack at once (Easy 1); others circle, keep pace and look good doing it (N6). No hit takes more than 35% of the player's hull.
AI per ship: `approach → broadside → extend → repair`, with `nerve` 0–1 deciding when it breaks. Below 25% hull with nerve < 0.4 it strikes its pennant: **let it go** (+1 mercy, a name's worth of talk later) or sink it (+salvage).

### Ordinary bonuses in the plane
Bombs 220 (radius 14 m), 4 per launch; guns hurt cutters, gulls and gun crews (a strafed battleship turret is silent 10 s). Flak: puffs appear 1.0 s before they hurt, in a visible box; turning out of the box is always possible.

### Landing on the deck
A lantern man on the stern shows three lamps: high, right, low. Catch box: 9 m wide, 5 m tall, 26 m long; speed 25–60 m/s; ±25° of the deck's heading. Within 300 m the assist helps up to 30%. A miss = go round, no harm. Three misses = the plane folds itself aboard and Harrow says nothing.
First landing: +1 Light.

## 8. Missions

All seas ≤ 2.4 km. Three landmarks in each, one always visible. The **encounter clock**: if nothing new has been seen or said for 45 s, the next item in the mission's list appears (a sail, a whale's back, a bell buoy, a drifting piano). Difficulty scales enemy hull and accuracy, never the number of things to watch.

| # | Mission | Kind | What's new | Win | Fight size | Mark (½ Light) |
|---|---|---|---|---|---|---|
| 1 | **First Watch** | tutorial battle | steering, salvo | sink the cutter | 1 cutter | no fires |
| 2 | **The Milk Run** | escort | torpedo tracks; three supply boats that sing | 2 of 3 boats arrive | 2 cutters, 2 lancers | all 3 |
| 3 | **Lanterns** | night, no shooting for 3 min | the ghost fleet sails alongside; keep station in the line | hold place until the bell | 0; then 1 frigate | never leave the line |
| 4 | **Paper Over Steel** | plane | catapult, bombs, flak, landing | bomb the battleship's two turrets and land | 1 battleship (leaves at half hull), 3 gulls | land first try |
| 5 | **The Quiet Below** | hunt | submarines, charges | sink or surface 3 divers | 3 divers, 1 cutter | let one go |
| 6 | **Harrow's Hour** | night, story | where her ship, the **First Bell**, was lost; you sail the same course she did | reach the place; defend it 3 min | 2 frigates, 2 lancers | under half hull never |
| 7 | **The Line** | fleet action | you signal 3 allied ships (T: follow / hold / turn together) | break 5 ships | 3 frigates, 1 battleship, 1 lancer | lose no ally |
| 8 | **The Mourning Flagship** | finale | see §10; three phases: guns, fog, bell | ring the bell | the Flagship, 6,000 hull | no guns fired in phase 3 |

**After the campaign: Open Water.** Seeded patrols (8–12 min, any time, no timers) with one twist from: fog, two moons, a race with a cutter, an old rival, a stowaway, a calm. Pays salvage. No Light: nothing is owed.

## 9. Progression and what it feeds

**Light** (`armadaLight(s.armada)`), max 28:

| Source | Light | Max |
|---|---|---|
| Mission won the first time | 2 | 16 |
| Mission mark | ½ | 4 |
| Name brought home (each) | 1 | 6 |
| First deck landing; the First Bell's wreck visited in the Deep | 1 each | 2 |

Lamp IX (8) = missions 1–4 and nothing else (the first landing and the first name make it 10). Lamp X (20) = all eight missions + the landing + three names. No marks are ever needed.

**Names.** Six nameplates of the First Bell's crew. One is always given in the story of missions 3, 6 and 8 (that's enough for Lamp X); three lie in side scenes (a bottle in Open Water, one Mother Brine sells for 1 pearl and an apology, one in the wreck in the Deep). Each has a two-line story read by Harrow.

**Salvage** (`wallet.mats.salvage`): 30 + 10 × mission number, +4 per ship, halves after the third win of the same mission. Fittings, 3 levels each, 40 / 90 / 160: *Rifled barrels* (range +10%), *Quick hands* (repair −15%), *Broad rudder* (half circle −1 s), *Deep tubes* (torpedo +5 m/s), *Thicker paper* (plane ink +10 s), *Louder horn* (nothing at all; it's just much louder). Each level shows on the model.

**Feeds:**
- → **the Deep:** each mission's largest wreck becomes a dive site (3-minute stage from existing chunks, with one relic). Flag `wreck_<n>`.
- → **the Small World:** 60 salvage builds the Little Harbour there; 120 the Observatory rail (`smallworld.md` §9).
- → **Skyward:** *Hangar Sixty's catapult*: +8% ramp speed.
- → **Iron Tide:** *naval barrel*: a third shell type for the Maus? **No** (tank rule 11). Instead: smoke that lasts 3 s longer.
- → **Pip and Bramble:** the hymn from mission 3 is "a song from the Armada" (story.md).
- ← **Iron Tide:** if Gallow was spared he sends six crabs: +2 hands. ← **Skyward:** plane upgrades raise ink by up to +15 s. ← **the Grotto:** Stillness lowers the time a fire takes by up to 10%.
- **Account:** Seafaring (sailing, landing, repair), Gunnery (hits), Command (T signals), Flight.

## 10. The story, scene by scene

**Harrow's voice sheet.** *Sounds like* a captain reading her own report. *Rhythm:* complete formal sentences; one short one when it hurts. *Says:* ranks, times, bearings, "noted", the exact number of the lost. *Never says:* "I'm fine"; the First Bell's name until mission 6; a contraction, except to Cass, late.

**The truth.** On the night the sea rose, the First Bell was trapped with the Undertow opening beneath the convoy. Harrow, ashore with a fever, gave the order by lamp for the ship to flood its own hold and close the hole. All 41 obeyed. She has told everyone the ship was lost in a storm. The ghost fleet performs that last hour each night: an Echo, not ghosts. It repeats because she repeats it.

Scenes live in `src/story/chapter9.ts` and `chapter10.ts`. Lines ≤ 140 characters.

**IX. The Grey Armada**
1. `armada_arrive` (first time on deck).
   - narr: *Rivets climb your sleeves. By the time you count them you are standing on a warship.*
   - ilse: "You are late by nine years or early by one. The log is unclear."
   - ilse: "I am Captain Harrow. This is the Second Bell. You will not ask about the first."
   - Choice: "What happened to the first?" (guard −1, ilse +2) → "Noted. The question, not the answer." / "Where do you want me?" (ilse +4) → "At the wheel. The last helmsman wept on it. It sticks."
2. `armada_first_kill` (end of mission 1). Harrow counts to eleven aloud. "Crew of eleven. Somebody should say it." Choice: say it with her / look at the sea. Sets `countedWithIlse`.
3. `armada_milk` (after 2). The supply boats' singing. "They sing because I once told them sound carries. I meant it as a warning."
4. `cass_aboard` (before 3). Cass came as a stowaway: "I didn't stow away. I boarded. Quietly. In a barrel." ilse: "There is a stowaway in my pickles." Cass, to you: "She said *my pickles* like a court martial. Diver, I think I'm in trouble."
5. `armada_lanterns` (in 3, over the ghost line). narr: *Forty-one lanterns. You can see the sea through the men holding them.* ilse: "Keep station. They like it when the line is straight." You: nothing. The hymn. (The leitmotif, whole, for the first time in a choir.)
6. `armada_paper` (before 4). ilse: "A paper aircraft. I have filled in the form. Under *material* I wrote *yes*."
7. `lamp9` (after 4): Wren. "You smell of brass. And someone else's grief. Lamp nine. Don't drip on it."

**X. Salt and Medals**
8. `gallow_letter` (after 5). Gallow by radio: "TELL YOUR CAPTAIN I STILL HAVE HER SHELL IN MY WALL. IT IS A GOOD SHELL. SHE MAY HAVE IT BACK." ilse: "I aimed for the kettle." If Gallow wasn't spared, the letter is from his corporal, and it is only the shell.
9. `harrow_hour` (in 6, at the place). The confession. ilse: "It was not a storm." / "I had a fever and a lamp. I spelled it out. FLOOD. HOLD. CLOSE. Three words." / "They answered: *Aye.* It is a very short word to be the last." Choice: "You gave the order." (honest; ilse +10) / "They chose to answer." (kind; ilse +8) / say nothing, and take the wheel (ilse +12). No choice loses anything.
10. `cass_ilse_rail` (after 7; only if Cass isn't romanced by the player). Two silhouettes at the rail, seen from the bridge, not quite heard. Cass: "I've been to the bottom. Twice." ilse: "How was it?" Cass: "…Quiet. I hated it." They don't touch. The lantern between them does.
    If the player and Cass are together: Cass and Harrow play cards and Cass loses all her medals.
11. `flagship` (mission 8). The Mourning Flagship is no enemy ship: it's every ship Harrow has mourned, bolted together, its searchlight looking for the First Bell. It has no crew. Phase 1: it fires, you fight. Phase 2: fog; only bells tell where it is. Phase 3: its guns fall silent if yours do. Harrow takes the lamp. You hold the ship in its light for 40 s, by rudder alone, while she spells three new words. **The player sees them one letter at a time: HOME. ALL. HANDS.**
12. `letting_go`. The forty-one lanterns go out one by one, not sadly: the way windows do at bedtime. The sea opens like an eye: a Seam into the Deep. The First Bell goes down, slowly, properly, with someone watching. ilse: "Time, 04:10. Ship's company dismissed." A pause. "That was the first true thing in this log."
    If `countedWithIlse`: she asks you to count with her. It is 41 presses of Space, one per name, at your own speed. (Skippable; reduced to 6 names if held.)
13. `lamp10`: Wren holds Harrow's nine-year-old log. "She's given it to the Archive. It's mostly weather. Then it isn't." The Small World can be seen from the Observatory rail.

**Later:** if you find the wreck in the Deep, a lamp in the hold blinks one word: *AYE.*
**Gallow and Ilse's meeting** is for the Refraction's chapter (story.md: late). Here only the shell travels.

**What each choice changes:** Harrow's farewell line; whether Cass wears a black ribbon from now on; the Portrait (salt crust, one medal pinned upside down if you never counted); Facet facts `ilse_told`, `ilse_silent`.

**Lore** (`src/lore/entries.ts`): ARM-LOG-01 to -06 (Harrow's log, its weather a lie), ARM-SIG-41 (the signal), WAR-ROOK-1 (Admiral Rook's order that every loss be called weather), HYMN-9:1, BRINE-7 (an advert for fog). They must cite IRON-1, DEEP notes and one another; Rook and Harrow contradict each other on the hour.

## 11. Saves

```ts
export interface ArmadaState {
  won: Record<string, boolean>; mark: Record<string, boolean>; best: Record<string, number>; // keyed by mission id, never by index
  names: string[]; up: Record<string, number>; landings: number; mercies: number; sunk: number; patrols: number; wrecks: string[];
}
```
`freshArmada()`, `GameState.armada`, SAVE_VERSION + 1 with an identity migration (as v2 → v3). `worldLight('armada')` → `armadaLight(s.armada)`. Records keyed by id, because `withDefaults` keeps saved arrays as they are.
A mission saves only at its end. Quitting in the middle costs nothing but the mission. Flags: `armadaArrived`, `chapter9Done`, `chapter10Done`.
In a new Facet: missions reset; names, `letting_go` seen, and Harrow's half-memory stay (`refraction.md` §7).

## 12. Files

`src/systems/armada.ts` (pure sim: sea height, steering, ballistics, damage, AI, encounter clock, missions as data, Light) · `src/realms/armada/armada.ts` (Realm: deck, chart, missions) · `war/shipModel.ts` (ships in code) · `war/sea.ts` · `war/view.ts` · `src/engine/flight/` (moved from Iron Tide) · `src/story/chapter9.ts`, `chapter10.ts`. Seam `rivet` exists; `rise` for leaving.

## 13. Tests

Unit: steering numbers (N2); arcs don't overlap; filled splash zone hits ≥ 90% of 200 straight targets; no hit > 35%; at most 2 attackers; encounter log never > 45 s over 20 seeds; landmark visible at 500 positions; closing bot beats standing-off bot; **a plain bot wins missions 1–8 on Easy within 8 min each**; imperfect landings: 90% within 3 tries; Light max 28, 8 and 20 reachable without marks; migration keeps everything; story lines pass `writing.test.ts`.
E2e: arrive, sink the cutter, launch, land, mission end, back to the Nexus; keys-only run of mission 1; 8 shots above; draw calls ≤ 180 and no console errors; reduced motion: camera roll = 0.

## 14. What to cut first

1. Open Water twists (ship with fog and calm). 2. Allied signals in mission 7 (allies act alone). 3. Gulls. 4. The submarine (mission 5 becomes a frigate duel in fog). 5. Two of the six fittings.
**Never cut:** the splash zone, landing on the deck, *Lanterns*, *Harrow's Hour*, the letting go.

**Build order:** sim with bots → grey boxes, missions 1 and 4 playable → sea and light → ships → story → the rest.

# Deepmaw: Odyssey — 50 assets per area (200 total)

How to use this file: put it in the repo as `docs/asset-list-200.md` and give Claude Code the message at the bottom.

**Rules:**
- CC0 only. Re-check the licence on the live page before downloading.
- Recolour to the area's palette.
- Kit-bash, vary scale/rotation/tint, instance anything repeated, and add LOD.
- The Lighthouse stays bespoke.
- Log everything in `docs/assets.md`.

## The verified sources

**✅ = page opened and CC0 confirmed (28 Nov 2026).** Specific item names inside a pack still need confirming once downloaded (pack pages don't always list every model).

| Code | Pack | Link | Contents | Status |
|---|---|---|---|---|
| **QV** | Quaternius — Medieval Village MegaKit | https://quaternius.com/packs/medievalvillagemegakit.html | 304 modular pieces: walls, floors, stairs, roofs, doors, windows, vines (part free, full kit paid) | ✅ |
| **QN** | Quaternius — Stylized Nature MegaKit | https://quaternius.com/packs/stylizednaturemegakit.html | 116 models: 40 trees, 35 plants/flowers, 27 rocks, grass, bushes | ✅ |
| **QP** | Quaternius — Fantasy Props MegaKit | https://quaternius.com/packs/fantasypropsmegakit.html | 211 props: market stalls, chests, furniture, books, tools, potions, breakables | ✅ |
| **QC** | Quaternius — Universal Base Characters | https://quaternius.com/packs/universalbasecharacters.html | 6 rigged humanoid bases + 20 hairstyles | ✅ |
| **QA** | Quaternius — Universal Animation Library | https://quaternius.com/packs/universalanimationlibrary.html | 120+ humanoid animations (walk, run, swim, sit, emotes…) | ✅ |
| **QT** | Quaternius — Animated Tanks Pack | https://quaternius.com/packs/animatedtanks.html | 4 animated tanks (stylised; use as a base) | ✅ |
| **QD** | Quaternius — Animated Dinosaur Pack | https://quaternius.com/packs/animateddinosaurs.html | 6 animated dinosaurs (the golden fountain) | ✅ |
| **QF** | Quaternius — Animated Fish Pack | https://quaternius.com/packs/animatedfish.html | 7 animated aquatic species | ✅ |
| **QK** | Quaternius — Pirate Kit | https://quaternius.com/packs/piratekit.html | 71 models: ships, docks, props, animated characters | ✅ |
| **QR** | Quaternius — Ultimate Modular Ruins | https://quaternius.com/packs/ultimatemodularruins.html | 90 ruins/dungeon pieces and props | ✅ |
| **QAN** | Quaternius — Ultimate Animated Animal Pack | https://quaternius.com/packs/ultimateanimatedanimals.html | 12 animated animals (species to check after download) | ✅ |
| **KC** | Kenney — Castle Kit | https://kenney.nl/assets/castle-kit | 75 files (already partly used) | ✅ |
| **KN** | Kenney — Nature Kit | https://kenney.nl/assets/nature-kit | 330 assets | ✅ |
| **KT** | Kenney — Tower Defense Kit | https://kenney.nl/assets/tower-defense-kit | 160 assets | ✅ |
| **KP** | Kenney — Particle Pack | https://kenney.nl/assets/particle-pack | 80 particle textures | ✅ |
| **PH** | Poly Haven (textures, HDRI skies, models) | https://polyhaven.com/textures · https://polyhaven.com/hdris · https://polyhaven.com/models | thousands; all CC0 | ✅ |
| **AC** | ambientCG (textures) | https://ambientcg.com/list | thousands; all CC0 | ✅ (in use already) |
| **OP1** | OpenGameArt — animated penguin (340 tris; walk, idle, swim) | https://opengameart.org/content/penguin-0 | rigged and animated | ✅ CC0 |
| **OP2** | OpenGameArt — animated low-poly penguin (684 tris) | https://opengameart.org/content/penguin-low-poly-animated-3d-model | rigged and animated | ✅ CC0 |
| **OT** | OpenGameArt — cartoon turtle (rig + walk cycle) | https://opengameart.org/content/turtle-0 | turtle with texture maps | ✅ CC0 |
| **KX** | Other Kenney 3D kits (Pirate, Survival, Furniture, Fantasy Town, City, UI Pack…) | https://kenney.nl/assets | browse the 3D filter | 🔎 site-wide licence is CC0; open each page to confirm |

For textures, the **AC/PH** entries give a search word. Pick the darkest, most weathered match, at 1K with colour + normal + roughness.

---

## 1. THE NEXUS (drowned gothic city) — 50
**Layout first** (see the message at the bottom). The city needs clear districts, sightlines to the Lighthouse, and sealed collision.

| # | Asset | Source |
|---|---|---|
| 1 | Stormy night sky / HDRI (recoloured violet) | PH HDRIs: "night", "overcast" |
| 2 | Wet cobble plaza | AC (in use ✅) |
| 3 | Alley cobble | AC (in use ✅) |
| 4 | Building stone (ashlar, weathered) | AC "Bricks" / PH "castle wall" |
| 5 | Dark foundation stone (wet basalt) | AC "Rock" / PH "rock wall" |
| 6 | Roof slate tiles | AC "RoofingTiles" / PH "roof" |
| 7 | Cracked damp plaster facades | AC "Plaster" / PH "plaster" |
| 8 | Old painted wood (doors, shutters) | AC "Wood" / PH "painted wood" |
| 9 | Rusted wrought iron | AC "Rust" / PH "rusty metal" |
| 10 | Moss and algae overlay on stone | AC "Moss" / PH "moss" |
| 11 | Grime, leaks and damp decals | AC "Decals"/"Leaking" |
| 12 | Puddle masks (wet reflective spots) | AC decals / procedural |
| 13 | Canal water normals | three.js Water example / AC "Water" |
| 14 | Gothic townhouse walls (modular) | QV walls |
| 15 | Steep gothic roofs | QV roofs |
| 16 | Doors (varied) | QV doors |
| 17 | Windows and shutters | QV windows |
| 18 | Exterior stairs and balconies | QV stairs/floors |
| 19 | Climbing vines and ivy | QV vines / QN plants |
| 20 | Castle towers, arches, walls | KC (in use ✅, extend) |
| 21 | Ruined walls (drowned district) | QR |
| 22 | Broken columns and statues | QR |
| 23 | Market stalls with awnings | QP market stalls |
| 24 | Crates, barrels, sacks | QP breakables |
| 25 | Chests | QP chests |
| 26 | Tables, chairs, benches | QP furniture |
| 27 | Books and scrolls (the Archive) | QP books |
| 28 | Potion bottles and jars (Brine's stall) | QP potions |
| 29 | Hanging shop signs | QP / KX Fantasy Town |
| 30 | Street lamps and lanterns | QP / KX |
| 31 | Candles and candelabras | QP |
| 32 | Docks, piers, mooring posts | QK docks |
| 33 | Rowboats and small boats (canals) | QK / QAN-Ships pack |
| 34 | Anchors, ropes, nets, buoys | QK props |
| 35 | Cannons (old harbour defences) | QK |
| 36 | Dead or wind-bent trees | QN trees |
| 37 | Planters, potted plants, flowers | QN plants |
| 38 | Rocks along the waterline | QN rocks / KC rocks ✅ |
| 39 | **Golden dinosaur fountain** (dino + carved basin, gold PBR) | QD dinosaur + KC/QR basin + PH "gold" |
| 40 | Townsfolk (crowds) | QC bases + QA animations |
| 41 | Wren, Cassius, the Painter, Mother Brine (re-dressed) | QC + hair + custom outfits |
| 42 | The Diver (body from QC, bespoke helmet) | QC + bespoke |
| 43 | Walk / idle / sit / talk animations | QA |
| 44 | Mortimer the crab | QF / QAN (check) |
| 45 | Fish in the helmet / in canals | QF |
| 46 | Gulls and crows | QAN (check) / KX |
| 47 | Banners and flags | KC flags ✅ |
| 48 | Rain, mist, splash and ember particles | KP |
| 49 | Distant skyline silhouettes | rendered from QV buildings |
| 50 | Bell (the Bell Without a Rope) | QP / bespoke |

---

## 2. IRON TIDE (realistic tank war) — 50
**Note on tanks:** the free CC0 tank packs are stylised. For the War Thunder look:
- Build **the Maus bespoke**: sloped armour plates, road wheels, segmented tracks, mantlet, bolts, hatches.
- Give it **PH/AC painted-metal, rust and mud PBR materials** and decals.
- Use **QT** only as a base for enemy tanks, then reshape them heavily.

| # | Asset | Source |
|---|---|---|
| 1 | Overcast / smoky day sky HDRI | PH HDRIs: "overcast", "cloudy" |
| 2 | Meadow grass ground | PH "grass" / AC "Grass" |
| 3 | Forest floor (leaves, needles) | PH "forest ground" / AC "Ground" |
| 4 | Churned mud | PH "mud" / AC "Ground" |
| 5 | Dirt road | AC "Ground" |
| 6 | Gravel / rubble | AC "Gravel" |
| 7 | Rock face / cliffs | PH "rock face" / AC "Rock" |
| 8 | Mountain rock (distant) | PH "cliff" |
| 9 | Snow (winter map) | AC "Snow" / PH "snow" |
| 10 | Sand (desert map) | AC "Ground" sand |
| 11 | River water | three.js Water / AC "Water" |
| 12 | Tank track decals in mud | AC decals / procedural |
| 13 | Shell craters and scorch decals | AC decals |
| 14 | Painted steel (Maus, tanks) | AC "PaintedMetal" / PH "painted metal" |
| 15 | Rusted steel | AC "Rust" |
| 16 | Camouflage patterns | procedural over painted metal |
| 17 | Mud splatter on vehicles | AC decals |
| 18 | **The Maus** (bespoke model) | bespoke + 14–17 |
| 19 | Crab light tank | QT base, reshaped |
| 20 | Eel tank-destroyer | QT base, reshaped |
| 21 | Octopus artillery | QT base, reshaped |
| 22 | Pufferfish flak tank | QT base, reshaped |
| 23 | Squid smoke tank | QT base, reshaped |
| 24 | Enemy biplanes (Red Baron dogfights) | KX / OpenGameArt CC0 "biplane" 🔎 |
| 25 | Conifer trees | QN / KN |
| 26 | Broadleaf trees | QN / KN |
| 27 | Burnt / dead trees | QN / KN |
| 28 | Bushes and hedgerows | QN / KN |
| 29 | Grass clumps (instanced) | QN grass / KN |
| 30 | Wildflowers / ferns | QN plants |
| 31 | Boulders | QN rocks / KN |
| 32 | Village houses | QV (re-materialised realistic) |
| 33 | Ruined houses | QR / QV damaged |
| 34 | Church / bell tower (landmark) | QV + KC |
| 35 | Barns / farm buildings | Quaternius Farm Buildings: https://quaternius.com/packs/farmbuildings.html 🔎 |
| 36 | Stone bridge over the river | KC / QR |
| 37 | Wooden fences and walls | KN / QV |
| 38 | Sandbags | KX Survival / bespoke |
| 39 | Tank traps (hedgehogs) | bespoke (simple) |
| 40 | Barbed wire | bespoke + alpha texture |
| 41 | Wrecked vehicles | QT reshaped and burnt |
| 42 | Ammo crates, fuel drums | QP / KX Survival |
| 43 | Telegraph poles and wires | bespoke |
| 44 | Capture-point flags (A/B/C) | KC flags |
| 45 | Mines (yours and the enemy's) | bespoke |
| 46 | Explosion flipbooks | KP |
| 47 | Smoke and dust flipbooks | KP |
| 48 | Muzzle flash, tracers, flares | KP |
| 49 | Debris chunks | procedural |
| 50 | Gallow's tank "The Unreasonable Objection" (hero enemy) | QT base + bespoke details |

---

## 3. SKYWARD (Learn to Fly, rebuilt as 2.5D) — 50
| # | Asset | Source |
|---|---|---|
| 1 | Bright day sky HDRI | PH HDRIs: "clear sky" |
| 2 | Sunset sky (alt zone) | PH HDRIs: "sunset" |
| 3 | Night sky (night flight zone) | PH HDRIs: "night" |
| 4 | Ocean surface with depth colour | three.js Water / AC "Water" |
| 5 | Sea foam and shore wash | AC / procedural |
| 6 | Sea cliffs (rock) | PH "cliff" / AC "Rock" |
| 7 | Grassy clifftop | AC "Grass" |
| 8 | Sand beaches | AC "Ground" sand |
| 9 | **Penguin hero** (rigged, animated) | OP1 or OP2 |
| 10 | Pip and Bramble (penguin variants: scarf, glasses) | OP1/OP2 + bespoke accessories |
| 11 | Crowd penguins | OP1/OP2 instanced |
| 12 | Fish-to-penguin morph stages | bespoke blend from QF fish to OP penguin |
| 13 | Paper plane (tier 1) | bespoke + AC "Paper" |
| 14 | Kite-wing craft | bespoke + AC "Fabric" |
| 15 | Sail-glider | bespoke + AC "Fabric"/"Wood" |
| 16 | Rocket-wing | bespoke + AC "Metal" |
| 17 | Paper texture (creases) | AC "Paper" |
| 18 | Cardboard texture | AC "Cardboard" |
| 19 | Launch ramp (wood) | KN / QK planks + AC "Wood" |
| 20 | Catapult (Fennimore's) | KT / QP |
| 21 | Floating islands | KN terrain pieces |
| 22 | Trees on islands | QN |
| 23 | Rocks | QN |
| 24 | Flowers / tall grass | QN |
| 25 | Nests | bespoke + QN twigs |
| 26 | Tower: Coral Spire | KT base + bespoke coral |
| 27 | Tower: Pearl Cannon | KT cannon tower |
| 28 | Tower: Jelly Coil | KT base + bespoke |
| 29 | Tower: Kelp Snare | KT base + QN plants |
| 30 | Tower: Lighthouse Beam | KT base + bespoke lamp |
| 31 | Tower-defense paths and tiles | KT |
| 32 | Defense enemies (sky and sea creatures) | QF / QAN / Quaternius Ultimate Monsters 🔎 |
| 33 | Gulls / flocks to ride | QAN (check) / KX |
| 34 | Boss silhouettes under water | Deep boss art rendered as shadows |
| 35 | Updraft visuals (heat shimmer columns) | KP |
| 36 | Storm clouds | KP smoke + volumetric sprites |
| 37 | Fluffy cumulus clouds | KP / bespoke billboards |
| 38 | Rings / trick hoops | bespoke |
| 39 | Buoys and far marks | QK buoys |
| 40 | Lighthouses on islands (night zone) | QK / KC |
| 41 | Pip's workshop | QV + QP tools |
| 42 | Workbench, tools, glue pots | QP |
| 43 | Foldhaven paper houses | QV re-textured with paper |
| 44 | Bunting, flags and kites | KC flags / bespoke |
| 45 | Fireworks / rocket trail | KP |
| 46 | Speed lines and wind streaks | KP |
| 47 | Splash on crash | KP |
| 48 | Feather particles | bespoke sprite |
| 49 | Rival plane (Cassius) | bespoke variant of 13–16 |
| 50 | UI frames (felt and paper style) | Kenney UI Pack 🔎 / bespoke |

---

## 4. THE STILL GROTTO (idle clicker cave) — 50
| # | Asset | Source |
|---|---|---|
| 1 | Cave rock walls (wet, dark) | PH "rock" / AC "Rock" |
| 2 | Cave floor (sand and pebbles) | AC "Ground" / "Gravel" |
| 3 | Glowing veins (emissive overlay) | procedural on 1 |
| 4 | Still pool water and caustics | three.js Water + generated caustics |
| 5 | Moss carpet | AC "Moss" |
| 6 | **The turtle** (6 evolution forms) | OT + bespoke shells |
| 7 | The Gardener (ancient turtle) | OT variant + moss/coral shell |
| 8 | Shell Nursery shells (teacup, helmet, bell, tank piece, frame) | QP props as shells |
| 9 | Glowworms | bespoke |
| 10 | Lantern shrimp | QF (check) / bespoke |
| 11 | Moss beds | QN plants + moss |
| 12 | Coral lamps | bespoke + QN |
| 13 | Jelly choir | bespoke translucent jellies |
| 14 | Oyster temple | QR + bespoke shells |
| 15 | The Leviathan's breath (giant shadow) | bespoke |
| 16 | Pearls (helper output) | bespoke PBR pearl |
| 17 | Oysters and clams | QK / bespoke |
| 18 | Golden pearl (event) | bespoke gold |
| 19 | Glowing mushrooms | QN (mushrooms) / KN |
| 20 | Crystals | QR / KN 🔎 |
| 21 | Stalactites and stalagmites | KN / QN rocks |
| 22 | Roots (the Root Library) | QN tree roots |
| 23 | Sleeping pools | bespoke |
| 24 | Backward Garden plants | QN plants, reversed growth |
| 25 | Fish in pools | QF |
| 26 | Ferns and lichens | QN |
| 27 | Hanging vines | QV vines / QN |
| 28 | Stone steps and paths | QR / KC |
| 29 | Ancient shell foundation (Bed of the First Gardener) | bespoke |
| 30 | Basin (sell glow for pearls) | QR fountain / bespoke |
| 31 | Dream bubbles | KP / bespoke |
| 32 | Floating spores and dust | KP |
| 33 | Bioluminescent sparkles | KP |
| 34 | Water drips | KP |
| 35 | Light shafts from above | bespoke additive planes |
| 36 | Click burst particles | KP |
| 37 | Frenzy gold particles | KP |
| 38 | Achievement plaques (stone) | QR |
| 39 | Moss / prestige ceremony ring | bespoke |
| 40 | Sleeping turtle pose | OT + pose |
| 41 | Helper upgrade props (better lanterns) | QP |
| 42 | Candles in alcoves | QP |
| 43 | Old books (the Gardener's riddles) | QP books |
| 44 | Small bridges over pools | KC / QR |
| 45 | Ruined arches | QR |
| 46 | Coral clusters | bespoke + QN |
| 47 | Kelp strands | QN plants recoloured |
| 48 | Starfish and urchins | QF / bespoke |
| 49 | "While you slept" dream vignette art | bespoke |
| 50 | Ambient cave sound bed (drips, hum, breath) | Kenney audio 🔎 / bespoke synth |

---

## How to get all of this

1. **Allowed domains** (Claude Code environment → Network access) should include:
   `quaternius.com`, `*.quaternius.com`, `itch.io`, `*.itch.io`, `*.itch.zone`, `kenney.nl`, `*.kenney.nl`, `polyhaven.com`, `*.polyhaven.com`, `*.polyhaven.org`, `ambientcg.com`, `*.ambientcg.com`, `acg-download.struffelproductions.com`, `opengameart.org`, `*.opengameart.org`.
2. **If Claude Code can't download a pack** (Quaternius sometimes routes through itch.io or Patreon):
   - Download it yourself on your Mac (the free versions are fine).
   - Upload it on GitHub with **Add file → Upload files** into an `incoming/` folder. GitHub's web upload takes up to 25 MB per file.
   - Tell Claude Code it's there.
3. **Free vs. full:** the Medieval Village MegaKit has a free partial version and paid full versions. Start with the free one, and only pay if a gap appears.

## Message for Claude Code
> Read docs/asset-list-200.md. It lists 50 assets per area with verified CC0 sources.
>
> 1. **Fix the Nexus layout first.** It is badly laid out:
>    - Redesign it as clear districts around the Lighthouse (plaza, market, harbour, Studio row, archive steps, canals) with readable paths, landmarks visible from everywhere, and no dead ends or clutter blocking movement.
>    - Draw the plan in docs/nexus-layout.md before building.
>    - Then seal collision everywhere as per the earlier feedback.
> 2. **The Maus must stop looking like rectangles.** Build it bespoke and detailed:
>    - sloped armour, road wheels, segmented animated tracks, a gun mantlet, hatches, bolts
>    - painted-metal, rust and mud PBR materials, and decals
>
>    Reshape the QT tanks for enemies the same way.
> 3. **Then work through all 200 rows area by area** (Nexus, Iron Tide, Skyward, Grotto):
>    - Download from the listed sources, re-verify each licence, process and recolour.
>    - Replace every flat or procedural stand-in, and log each asset in docs/assets.md.
>    - List any pack you can't download so I can fetch it by hand.
>    - Before/after screenshots for each area.

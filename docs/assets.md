# Third-party assets log

Every external asset used in the game is listed here, with its source, creator, licence, verification date, what was
changed and where it is used. **Only CC0 assets are allowed** (see `docs/asset-plan.md`). The Lighthouse is always
bespoke: no third-party asset is used on it.

## In the game

Licences were checked on each live page on 2026-11-28 (ambientCG: "All assets are released under the Creative Commons
CC0 license, making them free to use without attribution"; Kenney: "Download this package (75 assets) for free, CC0
licensed!", and the pack's own `License.txt`: "License: (Creative Commons Zero, CC0)"). Downloads went to a scratch
folder outside the repository; only the processed files below were committed.

### Textures (`src/assets/textures/`) — ambientCG, CC0 1.0

| Shipped file | Source asset (live page) | Creator | What was changed | Size | Used for |
|---|---|---|---|---|---|
| `plaza-cobble_color.jpg` | Paving Stones 046 — https://ambientcg.com/view?id=PavingStones046 | ambientCG (Lennart Demes) | 1K → 512 px; desaturated and gradient-mapped to the Nexus stone ramp (`#0d0a14 → #1e1a2a → #3a3446 → #6a6470`); JPEG q80 | 48 KB | the Lighthouse Plaza floor |
| `plaza-cobble_normal.jpg` | same (NormalGL map) | ambientCG | 1K → 512 px, q82 | 79 KB | " |
| `plaza-cobble_rough.jpg` | same (Roughness map) | ambientCG | 1K → 256 px, greyscale, q75 | 13 KB | " (wet sheen variation) |
| `alley-cobble_color.jpg` | Paving Stones 151 — https://ambientcg.com/view?id=PavingStones151 | ambientCG | 512 px; gradient-mapped to a darker stone ramp (`#0d0a14 → #1e1a2a → #4a4456`) | 59 KB | Lantern Lane, the niche, Lantern Court |
| `alley-cobble_normal.jpg` | same (NormalGL) | ambientCG | 512 px | 54 KB | " |
| `wet-planks_color.jpg` | Planks 037 A — https://ambientcg.com/view?id=Planks037A | ambientCG | 512 px; gradient-mapped to wet violet-brown (`#0d0a14 → #241a20 → #3e2e30 → #5e4c48`) | 38 KB | the stilt walkway, plank bridge, porch roof, awning, the Well's frame |
| `wet-planks_normal.jpg` | same (NormalGL) | ambientCG | 512 px | 23 KB | " |
| `patina-metal_color.jpg` | Metal 063 — https://ambientcg.com/view?id=Metal063 | ambientCG | 256 px; gradient-mapped to verdigris (`#0d0a14 → #1f2a2a → #3a5a54 → #4f8a7d`) | 13 KB | balcony railings |
| `patina-metal_normal.jpg` | same (NormalGL) | ambientCG | 256 px | 1 KB | " |

### Models (`src/assets/models/castle/`) — Kenney Castle Kit 2.0, CC0 1.0

Source: https://kenney.nl/assets/castle-kit (Kenney, www.kenney.nl). Geometry is used unchanged (GLB); the pack's shared
`colormap.png` was replaced by **`src/assets/textures/castle-colormap.png`**: every swatch recoloured by hue family into
the Nexus palette (sandstone and greys → slate stone ramp; browns → wet wood; reds → mourning wine `#5a1f2a`; blues
and lilacs → violet slate; greens → verdigris; yellows → candle amber), 64-colour PNG, 3 KB.

| Piece | Size | Used for (all recoloured) |
|---|---|---|
| `tower-square-arch.glb` | 30 KB | the arch over the mouth of Lantern Lane |
| `wall-doorway.glb` | 38 KB | the ruined doorway into Lantern Court |
| `wall.glb`, `wall-half.glb` | 17 + 12 KB | the low crenellated harbour parapet on the south quay |
| `wall-pillar.glb` | 18 KB | parapet end posts; the Iron Gate's pillars (rust-tinted) |
| `metal-gate.glb` | 23 KB | the half-open gate at the hidden niche; the walkway gate; the Iron Gate (scaled up, rust-tinted) |
| `rocks-large.glb` | 16 KB | tumbled rocks at the island's waterline |
| `flag-banner-long.glb` | 7 KB | mourning banners on the terrace and in Lantern Court (tinted wine red) |

**Budget:** 515 KB of asset files (≈ 690 KB once inlined into the single-file build), well under the 3 MB limit for the
first area.

## Iron Tide and the asset pass (2026-11-28)

Licences checked on the live pages the same day (ambientCG: CC0 for every asset; Kenney: "CC0 licensed!" on each
kit page, and `License.txt` in each zip). Processed by `tools/assets/process.py` (committed; every rule is in it).

### Textures (`src/assets/textures/iron/`), ambientCG, CC0 1.0: graded (not recoloured) toward the Iron Tide palette
| Shipped | Source | Use |
|---|---|---|
| `grass_*` | https://ambientcg.com/view?id=Grass004 | battlefield grass (1024 colour, 512 normal) |
| `dirt_*` | https://ambientcg.com/view?id=Ground037 | dirt patches, village ground |
| `mud_*` | https://ambientcg.com/view?id=Ground054 | river banks |
| `rock_*` | https://ambientcg.com/view?id=Rock030 | cliffs and mountains (triplanar) |
| `gravel_*` | https://ambientcg.com/view?id=Gravel022 | roads |
| `rust_*` | https://ambientcg.com/view?id=Rust004 | tank armour (under the paint colour) |
| `bark_*` | https://ambientcg.com/view?id=Bark014 | tree trunks |
| `bricks_*` | https://ambientcg.com/view?id=Bricks105 | houses, chimneys |
| `plaster_*` | https://ambientcg.com/view?id=PaintedPlaster017 | houses |
| `roof_*` | https://ambientcg.com/view?id=RoofingTiles014A (muted, 2026-12-27) | roofs |
| `stone_*` | https://ambientcg.com/view?id=Bricks076A (lightened, 2026-12-27) | stone houses, plinths, bridges |
| `worn_*` | https://ambientcg.com/view?id=PaintedPlaster010 (muted, 2026-12-27) | shell-worn plaster over brick |
| `timber_*` | https://ambientcg.com/view?id=Planks012 (2026-12-27) | beams, shutters, doors, floors |
| `concrete_*` | https://ambientcg.com/view?id=Concrete034 | bridges |
| `moss_*` | https://ambientcg.com/view?id=Ground037 (its own colours, 2026-12-27) | mossy patches between the grass |
| `sky.webp` | https://ambientcg.com/view?id=DaySkyHDRI057B (upper half of the 4K tone-mapped picture, 2048 × 512, 2026-12-27) | the battle sky, and the light it casts on metal and mud |
| `iron/sky_dawn.webp` | https://ambientcg.com/view?id=MorningSkyHDRI013B (CC0; matched to the original on 2026-12-30; upper half, 2048 × 512) | the misty and early battles |
| `iron/sky_dusk.webp` | https://ambientcg.com/view?id=EveningSkyHDRI046B (CC0; matched to the original on 2026-12-30; upper half, 2048 × 512) | the evening battles, Mercy among them |
| `iron/sky_night.webp` | https://ambientcg.com/view?id=NightSkyHDRI008 (CC0; matched to the original on 2026-12-30; upper half, 2048 × 512) | Low Lantern |
| `iron/sky_storm.webp` | https://ambientcg.com/view?id=DaySkyHDRI068B (CC0; matched to the original on 2026-12-30; upper half, 2048 × 512) | the rain battles |

### Models (`src/assets/models/<pack>/`), Kenney, CC0 1.0: geometry unchanged, colours remapped per world
| Pack (source page) | Models | Recolour | Used for |
|---|---|---|---|
| Nature Kit — https://kenney.nl/assets/nature-kit | 72 (rocks, cliffs, stumps, logs, bushes, grass, flowers, statues, fences, …) | material colours mapped per world in `engine/kit.ts` | Iron Tide rocks; the Nexus asset pass |
| Fantasy Town Kit — https://kenney.nl/assets/fantasy-town-kit | 33 (windmill, watermill, carts, stalls, fences, lantern, banners, …) | swatch map → `kenney/town-nexus.png`, `town-iron.png` | villages; the Nexus |
| Survival Kit — https://kenney.nl/assets/survival-kit | 21 (barrels, crates, tents, workbenches, …) | `survival-*.png` | villages; the Nexus |
| Graveyard Kit — https://kenney.nl/assets/graveyard-kit | 34 (iron fences, lanterns, crypts, gravestones, pines, hay, …) | `graveyard-*.png` | the Nexus; villages |
| Pirate Kit — https://kenney.nl/assets/pirate-kit | 20 (boats, docks, crates, wrecks, rocks, …) | `pirate-*.png` | the Nexus harbour |
| Furniture Kit — https://kenney.nl/assets/furniture-kit | downloaded, not used yet | — | interiors (later) |

Our own (not third-party): the tanks, aircraft, houses, bridges and the realistic trees are authored in code.
Total shipped assets: about 6.7 MB (play/DeepmawOdyssey.zip is 4.2 MB).

## Quaternius megakits for the Nexus districts (2026-11-29)

Licence checked on each live page the same day (quaternius.com pack pages link the CC0 1.0 deed,
`creativecommons.org/publicdomain/zero/1.0`, and the itch.io pages say "CC0"). Fetched through itch.io by
`tools/assets/fetch_itch.py` (it refuses a pack whose live page doesn't say CC0), processed by
`tools/assets/process.py … quat-models`: glTF → GLB with the textures stripped out, and the shared trim-sheet
textures graded toward the Nexus palette (desaturated, cooled toward violet, darkened) once, so every piece shares them.

| Pack (source page) | Shipped | Recolour | Used for |
|---|---|---|---|
| Medieval Village MegaKit — https://quaternius.com/packs/medievalvillagemegakit.html | 54 modules in `src/assets/models/qv/` (walls, windows, doors, balconies, roofs, stairs, chimneys, ivy, …), 2.9 MB; texture sets in `src/assets/textures/qv/` (brick, plaster, rock trim, round tiles, uneven brick, wood trim, metal ornaments, ivy), 1.4 MB | trim sheets graded to the Nexus palette; glass replaced by a candle-lit emissive pane; bound by material name in `engine/kit.ts` | Studio Row townhouses, the Market's façades, Archive Steps |
| Fantasy Props MegaKit — https://quaternius.com/packs/fantasypropsmegakit.html | 48 props in `src/assets/models/qp/` (stalls, barrels, crates, sacks, lanterns, candles, books, potions, chests, banners, …), 3.2 MB; texture sets in `src/assets/textures/qp/`, 0.9 MB | graded the same way; banners tinted mourning wine | the Market, the Harbour, Studio Row |
| Universal Base Characters — https://quaternius.com/packs/universalbasecharacters.html (zip's `License_Standard.txt`: CC0 1.0) | `src/assets/models/char/body.glb` (the rigged male base body, 724 KB; no textures shipped) | geometry smoothed and loosened into a canvas suit in code; every material replaced (canvas, leather, brass, lead) | the Diver (`src/realms/nexus/diverModel.ts`) |
| Universal Base Characters (people) | `char/body_f.glb` (988 KB), hairstyles `hair_simpleparted/long/buns.glb`, `eyebrows_female.glb`; textures `src/assets/textures/char/` (skin 1024 px colour + normal, two greyscale hair textures, eyes) | skin graded slightly; clothing is ours (procedural wool, leather, brass) assigned by bone region; hair tinted per character | Cass, Wren (`src/realms/nexus/personModel.ts`) |
| Universal Animation Library — https://quaternius.com/packs/universalanimationlibrary.html (zip's `License.txt`: CC0 1.0) | `src/assets/models/char/anims.glb`: 9 of its 43 clips (idle, walk, jog, jump start/loop/land, interact, talking idle, swim), skeleton only, 1.6 MB | rotation tracks only, so the clips fit the base body | the Diver's animation |

## Considered, not used

| Host | Status (2026-11-28) | Notes |
|---|---|---|
| Quaternius packs hosted on Google Drive (Animated Tanks, Animated Dinosaurs, Animated Fish, Ultimate Modular Ruins, Ultimate Animated Animals, Pirate Kit, Farm Buildings) | drive.google.com and drive.usercontent.google.com are blocked by this environment's network | not fetched; the tanks are authored in code instead |
| Poly Haven (polyhaven.com, api.polyhaven.com, dl.polyhaven.org, cdn.polyhaven.com) | blocked by this environment's network | not fetched; ambientCG covers the same materials |
| OpenGameArt low-poly penguin and turtle | CC0 on the live pages, but `.blend` only; Blender isn't available here | not used yet (Skyward's penguin is drawn in code) |
| poly.pizza | Cloudflare bot check (site-side, not our network) | skipped; it was only a Lighthouse reference, and the Lighthouse stays bespoke |
| opengameart.org | reachable | licences vary per item; nothing needed yet |

## Rules for adding an asset (for any future session)

1. Open the live page and confirm the licence string says CC0. Record the date.
2. Download into a scratch folder, never straight into the repository. Keep only the maps we use (colour and normal),
   resized to 512 px or less.
3. Recolour to the world palette (desaturate, then tint toward the art-direction colours), so no asset keeps its stock look.
4. Commit the processed files under `src/assets/textures/` or `src/assets/models/` and add a row to the tables above.
5. Keep the first area's total under 3 MB.
6. Never use a third-party asset on the Lighthouse.

The processing used for this batch (resize, gradient-map, colormap recolour) is a short Pillow script; its rules are
the ramps listed above, so it can be redone by hand for new assets.

## Skyward models (2026-12-27; converted to .glb with headless Blender; in use on the Nest Defense beach, `defense3d.ts`)
Licences checked on each live page.

| Source | Files (`src/assets/models/sky/`) | Licence | For |
|---|---|---|---|
| Penguin, low poly, animated, by methodical pixel — https://opengameart.org/content/penguin-low-poly-animated-3d-model | `penguin.glb` (idle, swim, walk) | CC0 | the pilot, Pip, Bramble, the colony, the grey ones |
| Crab, low poly, animated, by methodical pixel — https://opengameart.org/content/crab-low-poly-animated-3d-model | `crab.glb` (idle, walk) | CC0 | Shore Crab |
| Quaternius Animated Cute Fish — https://quaternius.com/packs/cutefish.html | `puffer.glb`, `angler.glb`, `fish.glb` (materials made opaque) | CC0 | Pufferfish, Gulper, the hero as a fish |
| Quaternius Pirate Kit — https://quaternius.com/packs/piratekit.html | `palm1`–`palm3`, `rock1`–`rock3`, `rock5`, `cliff1`, `cliff2`, `dock`, `dockpole`, `cannon`, `barrel`, `bucket`, `chest`, `anchor`, `boat` | CC0 | the Nest Defense beach, the Nest, the Pearl Cannon |
| ambientCG Ground080 (sand) and Grass004 — https://ambientcg.com/view?id=Ground080 and https://ambientcg.com/view?id=Grass004 | `src/assets/textures/sky/sand_*.jpg`, `grass_*.jpg` (512 px) | CC0 | the beach and the grass by the nest |
| Poly Haven Marble Cliff 03 — https://polyhaven.com/a/marble_cliff_03 | `src/assets/textures/sky/cliff_*.webp` (768 px) | CC0 | the cliffs, stacks and arches of the flights |
| Poly Haven Raw Plank Wall — https://polyhaven.com/a/raw_plank_wall | `src/assets/textures/sky/plank_*.webp` (512 px) | CC0 | the launch ramp and the craft |
| Our own (`tools/assets/nest_models.py` with `sculpt.py`: shapes written as formulas, no outside source) | `src/assets/models/nest/*.glb` | ours | every tower, creature, boss, penguin and prop of the Nest Defense |
| Our own (`tools/assets/bake_clouds.cjs`, no source images) | `src/assets/textures/sky/clouds.webp` | ours | the clouds of the flights and the Nest |

| Our own (`tools/assets/rush_models.py` with `sculpt.py`) | `src/assets/models/nest/r_*.glb` | ours | the Rush: figures, hats, tin tanks, booths' pieces |
| Our own (string pictures and code: `src/realms/undertow/sprites.ts`, `paint.ts`, `font.ts`, `chip.ts`) | none | ours | the Undertow: every tile, creature, letter and tune, drawn and written for this game |
| Our own (built in code: `src/realms/armada/hulls.ts`, `props.ts`, `steel.ts`, `water.ts`) | none | ours | the Grey Armada: eleven ship types, rocks, wrecks, buoys, sea and sky. No real ship was copied, no flags or insignia |

## Effects (2026-12-27)
| Source | Files | Licence | For |
|---|---|---|---|
| Smoke particle assets by Kenney — https://opengameart.org/content/smoke-particle-assets | `src/assets/textures/fx/puffs.webp` (four puffs and two fireballs, relit and recoloured, packed in one 768 × 384 atlas; the spark and glow cells are ours) | CC0 (live page and licence file) | Iron Tide's smoke, fire, dust and explosions |

## Iron Tide's trees (2026-12-30)
| Source | Files | Licence | For |
|---|---|---|---|
| Poly Haven: Fir Tree 01 — https://polyhaven.com/a/fir_tree_01, Pine Tree 01 — https://polyhaven.com/a/pine_tree_01, Island Tree 02 — https://polyhaven.com/a/island_tree_02 (twig, leaf and bark pictures only) | `src/assets/textures/iron/foliage.webp`, put together and recoloured by `tools/foliage-atlas.py` | CC0 (https://polyhaven.com/license) | every tree, bush and hedge in Iron Tide, and the four trees in the Nexus's square |

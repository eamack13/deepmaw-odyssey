# The Nexus (the hub city)

A drowned gothic city walked in third person, built round a dying Lighthouse. Every other game is reached through a door here. People live in it, lines get longer, an office asks for forms you have already filled in.

**How it plays:** Walk, meet someone, choose how to be, see it change your Portrait, bring Light home from a world, kindle a lamp, and watch the city wake and a new place open.

**What it should feel like:** Kafkaesque, wet black stone, brass and candlelight, crooked verticals. Funny in a dry voice, never gory. The city starts nearly colourless and gains colour with each lamp.

> A person can change without becoming unworthy of recognition.

That is what the whole game is about, and it is **never said out loud**. It shows in small things: a beak nobody mentions, a form filled in before you arrived, somebody who knows your face. The voice is short plain sentences, dry and kind; jokes come from people being serious; no lectures.

## What is in it today
- Districts: the square, Studio Row, the Market, the Harbour, the Archive Steps, the Lantern Quarter, the offices
- Wren, Cass Thorne, the Painter and Mother Brine, with evenings, suppers and a romance each for Wren and Cass
- The Painter’s Portrait (procedural, made from your choices), the Archive (198 pages), the Mystery board, the Wardrobe, Collections, Account
- The Reveal: the Deep’s ending cracks like glass, and a login screen welcomes you back

## What would make it better
Start by playing it from its first minute to its last, and list everything rough. Then:
- The player character: blended movement, collar and helmet that never clip
- Water, light, materials and camera from docs/polish-notes.md
- More shops and real doors; a real Post Office building
- People with blended animation, all in one style
- Speed: under 250 draw calls in the square

## Never change
- Other games borrow this one’s people, kit pieces, sky and panels: keep every exported name working
- Never say outright what the notes really are
- Cass is a woman; her id in the code stays `cassius`

## The plan being built
The city is being rebuilt from the ground up. The plan is `docs/hub-build.md`; the mood and detail of every place is in `docs/hub-design-2.md`, and the map is `docs/pictures/hub-map-2.png`. What already exists and mustn't be lost: `docs/the-hub.md`. Every change from the plan, and why: `docs/hub-decisions.md`. Until the new city is finished it sits behind a setting, switched off.

## How it plugs into the larger game
- **Entered** from a city called the Nexus and left the same way. Here a plain screen stands in for it.
- **Light**, which lights the lamps of a lighthouse there: none: this is where Light is spent. Fourteen lamps, twelve lit by the worlds, the 13th by the Refraction, the 14th never. How much this game earns must not change without an entry under Asks.
- **Pearls** are one purse shared by every game.
- **Choices** move traits and friendships that the Painter's Portrait and later scenes read. The whole story, its people and how the games join: `docs/larger-story.md`.

---
## What changed
**New look: one corner (Vey on the water, step 1).** In the menu inside the game: “New look: one corner”. The edge of Lamp Square, the Grand Canal, two bridges, the first houses of the Row and the mouth of the floating market, all in one style. Run over the bridges, get in the boat (E, or jump), fall in and climb out, and press J. The plan is `docs/hub-canals.md`; how it differs is in `docs/hub-decisions.md`. The rest of the city hasn't changed.

**The new city (being built, switched off by default).** Turn it on with the button on the first screen, or from the menu in the game: “New city (being built)”. The whole of Vey built again from the plan in `docs/hub-build.md`: Lamp Square, the Eighth Step inn, the Market, Studio Row, the Bureau, the Hill and the Archive, the Harbour, the Rush pier and the Observatory. New menus and a drawn map (Tab). An inn with a dog, a piano (keys 1 to 8) and a room of your own whose shelf fills up with what you’ve done. Five regulars who notice where you’ve been. A football. A wheel, a lift with no doors, and a slide from the Archive to the harbour. The Bureau keeps a file on you, and it’s all true. Every lamp from the first to the thirteenth wakes something you can see from the top of the Steps.

## Decisions
Where the new city differs from its plan, and why, is in `docs/hub-decisions.md`.

## Asks (changes wanted in shared pieces)

## Assets added
All from Poly Haven, all CC0 (https://polyhaven.com/license), made smaller and packed into `src/assets/hub/`. The new city uses nothing else that isn’t made in code.

**Surfaces** (`src/assets/hub/stone/`): sett = [cobblestone_floor_08](https://polyhaven.com/a/cobblestone_floor_08), cobble = [cobblestone_square](https://polyhaven.com/a/cobblestone_square), flag = [monastery_stone_floor](https://polyhaven.com/a/monastery_stone_floor), block = [medieval_blocks_03](https://polyhaven.com/a/medieval_blocks_03), ashlar = [seaworn_sandstone_brick](https://polyhaven.com/a/seaworn_sandstone_brick), rubble = [castle_wall_slates](https://polyhaven.com/a/castle_wall_slates), brick = [medieval_red_brick](https://polyhaven.com/a/medieval_red_brick), whitebrick = [whitewashed_brick](https://polyhaven.com/a/whitewashed_brick), plaster = [worn_mossy_plasterwall](https://polyhaven.com/a/worn_mossy_plasterwall), slate = [roof_slates_03](https://polyhaven.com/a/roof_slates_03), shingle = [roof_slates_02](https://polyhaven.com/a/roof_slates_02), clay = [clay_roof_tiles_03](https://polyhaven.com/a/clay_roof_tiles_03), plank = [weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks), beam = [old_planks_02](https://polyhaven.com/a/old_planks_02), paint = [brown_planks_03](https://polyhaven.com/a/brown_planks_03), concrete = [concrete_slab_wall](https://polyhaven.com/a/concrete_slab_wall), metal = [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02), render = [painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall).

**Things** (`src/assets/hub/props/`): [wine_barrel_01](https://polyhaven.com/a/wine_barrel_01), [wooden_crate_01](https://polyhaven.com/a/wooden_crate_01), [street_lamp_02](https://polyhaven.com/a/street_lamp_02), [Lantern_01](https://polyhaven.com/a/Lantern_01), [wicker_basket_01](https://polyhaven.com/a/wicker_basket_01), [wicker_basket_02](https://polyhaven.com/a/wicker_basket_02), [wooden_bucket_01](https://polyhaven.com/a/wooden_bucket_01), [wooden_bucket_02](https://polyhaven.com/a/wooden_bucket_02), [watering_can_metal_01](https://polyhaven.com/a/watering_can_metal_01), [planter_box_01](https://polyhaven.com/a/planter_box_01), [planter_pot_clay](https://polyhaven.com/a/planter_pot_clay), [potted_plant_02](https://polyhaven.com/a/potted_plant_02), [potted_plant_04](https://polyhaven.com/a/potted_plant_04), [fern_02](https://polyhaven.com/a/fern_02), [painted_wooden_bench](https://polyhaven.com/a/painted_wooden_bench), [painted_wooden_table](https://polyhaven.com/a/painted_wooden_table), [painted_wooden_chair_01](https://polyhaven.com/a/painted_wooden_chair_01), [painted_wooden_stool](https://polyhaven.com/a/painted_wooden_stool), [wooden_stool_01](https://polyhaven.com/a/wooden_stool_01), [round_wooden_table_01](https://polyhaven.com/a/round_wooden_table_01), [round_wooden_table_02](https://polyhaven.com/a/round_wooden_table_02), [WoodenTable_01](https://polyhaven.com/a/WoodenTable_01), [Rockingchair_01](https://polyhaven.com/a/Rockingchair_01), [GreenChair_01](https://polyhaven.com/a/GreenChair_01), [tea_set_01](https://polyhaven.com/a/tea_set_01), [brass_pot_01](https://polyhaven.com/a/brass_pot_01), [brass_vase_04](https://polyhaven.com/a/brass_vase_04), [jug_01](https://polyhaven.com/a/jug_01), [mantel_clock_01](https://polyhaven.com/a/mantel_clock_01), [vintage_grandfather_clock_01](https://polyhaven.com/a/vintage_grandfather_clock_01), [wooden_bookshelf_worn](https://polyhaven.com/a/wooden_bookshelf_worn), [ornate_mirror_01](https://polyhaven.com/a/ornate_mirror_01), [GothicBed_01](https://polyhaven.com/a/GothicBed_01), [GothicCommode_01](https://polyhaven.com/a/GothicCommode_01), [chess_set](https://polyhaven.com/a/chess_set), [lantern_chandelier_01](https://polyhaven.com/a/lantern_chandelier_01), [brass_candleholders](https://polyhaven.com/a/brass_candleholders), [wooden_candlestick](https://polyhaven.com/a/wooden_candlestick), [lifebuoy](https://polyhaven.com/a/lifebuoy), [rubber_boots](https://polyhaven.com/a/rubber_boots), [wooden_ladder](https://polyhaven.com/a/wooden_ladder), [large_castle_door](https://polyhaven.com/a/large_castle_door), [large_iron_gate](https://polyhaven.com/a/large_iron_gate), [standing_chalkboard_01](https://polyhaven.com/a/standing_chalkboard_01), [CashRegister_01](https://polyhaven.com/a/CashRegister_01), [croissant](https://polyhaven.com/a/croissant), [food_apple_01](https://polyhaven.com/a/food_apple_01), [lemon](https://polyhaven.com/a/lemon), [carrot_cake](https://polyhaven.com/a/carrot_cake), [bronze_whale_statue](https://polyhaven.com/a/bronze_whale_statue), [concrete_cat_statue](https://polyhaven.com/a/concrete_cat_statue), [Ukulele_01](https://polyhaven.com/a/Ukulele_01), [fancy_picture_frame_01](https://polyhaven.com/a/fancy_picture_frame_01), [ocean_buoy](https://polyhaven.com/a/ocean_buoy), [old_tyre](https://polyhaven.com/a/old_tyre), [throw_pillows_01](https://polyhaven.com/a/throw_pillows_01), [barrel_stove](https://polyhaven.com/a/barrel_stove).

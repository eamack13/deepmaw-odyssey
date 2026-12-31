# The Nexus (the hub city)

Vey: islands and canals under a dying Lighthouse, walked in third person. Every other game is reached through a door here. People live in it, lines get longer, an office asks for forms you have already filled in.

**How it plays:** Walk, meet someone, choose how to be, see it change your Portrait, bring Light home from a world, kindle a lamp, and watch the city wake and a new place open.

**What it should feel like:** Kafkaesque: weathered plaster, wet stone, brass and lamplight, and an office that knows your name. Funny in a dry voice. Gory only when you press J, on purpose, and there’s a setting for that. The city starts nearly colourless and gains colour with each lamp.

> A person can change without becoming unworthy of recognition.

That is what the whole game is about, and it is **never said out loud**. It shows in small things: a beak nobody mentions, a form filled in before you arrived, somebody who knows your face. The voice is short plain sentences, dry and kind; jokes come from people being serious; no lectures.

## What is in it today
- One city on the water: Lamp Square, the Row, the floating Market, the Eighth Step inn, the Harbour, the Bureau, the Hill and the Archive, the Observatory, the Rush pier
- Sixteen particular strangers, two queues, four boats you can ride, canals you can fall in, and J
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

## The plan it was built from
`docs/hub-canals.md` (map: `docs/pictures/hub-canals-map.png`) wins; `docs/hub-build.md` and `docs/hub-design-2.md` fill in what it doesn’t mention. Every change from them, and why: `docs/hub-decisions.md`. The old city’s files are still here because the larger game borrows from them, but nobody is sent there any more.

## How it plugs into the larger game
- **Entered** from a city called the Nexus and left the same way. Here a plain screen stands in for it.
- **Light**, which lights the lamps of a lighthouse there: none: this is where Light is spent. Fourteen lamps, twelve lit by the worlds, the 13th by the Refraction, the 14th never. How much this game earns must not change without an entry under Asks.
- **Pearls** are one purse shared by every game.
- **Choices** move traits and friendships that the Painter's Portrait and later scenes read. The whole story, its people and how the games join: `docs/larger-story.md`.

---
## What changed
**Vey, on the canals. This is the city everyone gets now, in every save, old ones too.** Everything you had is still yours, and every door, note, key and scene is in its new place on the map (Tab).
- **One look everywhere.** One paintbox, one kind of house, canals between the islands, bridges between the banks, and the whole city upside down in the water.
- **Sixteen strangers instead of a crowd.** A man who is late, a woman who sweeps the same slab, two men and a ladder, a waltz on a bridge, somebody’s dogs, a hat that won’t be caught (it can be), one who takes notes about you. They turn up as the lamps are lit. Clerks queue at Window 9, which is shut, and inside the Bureau.
- **Boats.** Four go round the canals. E or a jump gets you in; Space gets you off. Fall in and you climb out at the nearest steps.
- **J.** Strangers only: they come back from the Bureau with a form. Everybody with a name ducks, or catches it, and says something. Stalls, barrels and crates go over. Menu: “When you punch: blood / rainbow dust”.
- **It changes you.** Each head is a point of Dust. Your Portrait darkens at 1, 5, 15, 40 and 100. The Painter asks, Wren goes quiet, and your file at the Bureau lists each one with the time. Kindness (patting the dog, catching the hat, listening to people, lighting lamps) slowly brings the picture back; one speck stays. Nothing in the story is shut because of it.
- An inn with a dog, a piano (keys 1 to 8) and a room of your own; new menus; a lift, a slide, a big wheel and a flume.

## Decisions
Where the new city differs from its plan, and why, is in `docs/hub-decisions.md`.

## Asks (changes wanted in shared pieces)

## Assets added
All from Poly Haven, all CC0 (https://polyhaven.com/license), made smaller and packed into `src/assets/hub/`. The city uses nothing else that isn’t made in code.

**Surfaces** (`src/assets/hub/stone/`): sett = [cobblestone_floor_08](https://polyhaven.com/a/cobblestone_floor_08), cobble = [cobblestone_square](https://polyhaven.com/a/cobblestone_square), flag = [monastery_stone_floor](https://polyhaven.com/a/monastery_stone_floor), block = [medieval_blocks_03](https://polyhaven.com/a/medieval_blocks_03), ashlar = [seaworn_sandstone_brick](https://polyhaven.com/a/seaworn_sandstone_brick), rubble = [castle_wall_slates](https://polyhaven.com/a/castle_wall_slates), brick = [medieval_red_brick](https://polyhaven.com/a/medieval_red_brick), whitebrick = [whitewashed_brick](https://polyhaven.com/a/whitewashed_brick), plaster = [worn_mossy_plasterwall](https://polyhaven.com/a/worn_mossy_plasterwall), slate = [roof_slates_03](https://polyhaven.com/a/roof_slates_03), shingle = [roof_slates_02](https://polyhaven.com/a/roof_slates_02), clay = [clay_roof_tiles_03](https://polyhaven.com/a/clay_roof_tiles_03), plank = [weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks), beam = [old_planks_02](https://polyhaven.com/a/old_planks_02), paint = [brown_planks_03](https://polyhaven.com/a/brown_planks_03), concrete = [concrete_slab_wall](https://polyhaven.com/a/concrete_slab_wall), metal = [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02), render = [painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall).

**Things** (`src/assets/hub/props/`): [wine_barrel_01](https://polyhaven.com/a/wine_barrel_01), [wooden_crate_01](https://polyhaven.com/a/wooden_crate_01), [street_lamp_02](https://polyhaven.com/a/street_lamp_02), [Lantern_01](https://polyhaven.com/a/Lantern_01), [wicker_basket_01](https://polyhaven.com/a/wicker_basket_01), [wicker_basket_02](https://polyhaven.com/a/wicker_basket_02), [wooden_bucket_01](https://polyhaven.com/a/wooden_bucket_01), [wooden_bucket_02](https://polyhaven.com/a/wooden_bucket_02), [watering_can_metal_01](https://polyhaven.com/a/watering_can_metal_01), [planter_box_01](https://polyhaven.com/a/planter_box_01), [planter_pot_clay](https://polyhaven.com/a/planter_pot_clay), [potted_plant_02](https://polyhaven.com/a/potted_plant_02), [potted_plant_04](https://polyhaven.com/a/potted_plant_04), [fern_02](https://polyhaven.com/a/fern_02), [painted_wooden_bench](https://polyhaven.com/a/painted_wooden_bench), [painted_wooden_table](https://polyhaven.com/a/painted_wooden_table), [painted_wooden_chair_01](https://polyhaven.com/a/painted_wooden_chair_01), [painted_wooden_stool](https://polyhaven.com/a/painted_wooden_stool), [wooden_stool_01](https://polyhaven.com/a/wooden_stool_01), [round_wooden_table_01](https://polyhaven.com/a/round_wooden_table_01), [round_wooden_table_02](https://polyhaven.com/a/round_wooden_table_02), [WoodenTable_01](https://polyhaven.com/a/WoodenTable_01), [Rockingchair_01](https://polyhaven.com/a/Rockingchair_01), [GreenChair_01](https://polyhaven.com/a/GreenChair_01), [tea_set_01](https://polyhaven.com/a/tea_set_01), [brass_pot_01](https://polyhaven.com/a/brass_pot_01), [brass_vase_04](https://polyhaven.com/a/brass_vase_04), [jug_01](https://polyhaven.com/a/jug_01), [mantel_clock_01](https://polyhaven.com/a/mantel_clock_01), [vintage_grandfather_clock_01](https://polyhaven.com/a/vintage_grandfather_clock_01), [wooden_bookshelf_worn](https://polyhaven.com/a/wooden_bookshelf_worn), [ornate_mirror_01](https://polyhaven.com/a/ornate_mirror_01), [GothicBed_01](https://polyhaven.com/a/GothicBed_01), [GothicCommode_01](https://polyhaven.com/a/GothicCommode_01), [chess_set](https://polyhaven.com/a/chess_set), [lantern_chandelier_01](https://polyhaven.com/a/lantern_chandelier_01), [brass_candleholders](https://polyhaven.com/a/brass_candleholders), [wooden_candlestick](https://polyhaven.com/a/wooden_candlestick), [lifebuoy](https://polyhaven.com/a/lifebuoy), [rubber_boots](https://polyhaven.com/a/rubber_boots), [wooden_ladder](https://polyhaven.com/a/wooden_ladder), [large_castle_door](https://polyhaven.com/a/large_castle_door), [large_iron_gate](https://polyhaven.com/a/large_iron_gate), [standing_chalkboard_01](https://polyhaven.com/a/standing_chalkboard_01), [CashRegister_01](https://polyhaven.com/a/CashRegister_01), [croissant](https://polyhaven.com/a/croissant), [food_apple_01](https://polyhaven.com/a/food_apple_01), [lemon](https://polyhaven.com/a/lemon), [carrot_cake](https://polyhaven.com/a/carrot_cake), [bronze_whale_statue](https://polyhaven.com/a/bronze_whale_statue), [concrete_cat_statue](https://polyhaven.com/a/concrete_cat_statue), [Ukulele_01](https://polyhaven.com/a/Ukulele_01), [fancy_picture_frame_01](https://polyhaven.com/a/fancy_picture_frame_01), [ocean_buoy](https://polyhaven.com/a/ocean_buoy), [old_tyre](https://polyhaven.com/a/old_tyre), [throw_pillows_01](https://polyhaven.com/a/throw_pillows_01), [barrel_stove](https://polyhaven.com/a/barrel_stove).

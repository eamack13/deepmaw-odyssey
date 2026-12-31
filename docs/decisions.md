# Decisions log

Every judgment call made without asking, and why. Newest at the bottom of each milestone.

## M0 / M1: foundation

1. **The original engine is wrapped, not rewritten.** The seven JS files are stitched into one factory function at build time (`vite.config.ts`, the `deep-legacy` plugin). *Why:* the owner loves the current feel. A TypeScript rewrite of 2,600 dense lines would risk changing timing, physics and art in many small ways. Wrapping keeps it byte-for-byte the same game while letting the TypeScript shell reuse its input, synth and UI helpers.
2. **One shared input system and one shared synth.** The new realms use Deepmaw's `Input` (click/tap plus keyboard, in the virtual 1000×720 view) and its WebAudio synth. *Why:* the spec asks for one input abstraction and for the original music system to be extended, not replaced.
3. **Pearls are one wallet** (`state.deep.pearls`), shared by every world. *Why:* "pearls everywhere". Keeping the original field means old saves need no conversion.
4. **Save key `deepmaw.odyssey`, version 1.** The old `deepmaw.v2` is read on first boot and never deleted, so an older build keeps working. An unreadable save is copied aside (`.corrupt.<time>`), never destroyed.
5. **Save codes look like `DMO1.<base64url JSON>.<crc32>`.** The checksum catches a truncated or mangled paste and gives a plain-English error. Import/Export opens as a normal HTML dialog, because canvas text cannot be copied or pasted.
6. **Fonts are bundled** with `@fontsource` (Fraunces, Rubik, Cormorant Garamond, IBM Plex Mono) instead of the Google Fonts link. *Why:* the owner double-clicks a file and may be offline. A failed font request also logs a console error, and any console error fails the build.
7. **Tests drive frames directly.** `game.autoLoop = false` lets Playwright advance the game by exact amounts of time, so a full six-stage playthrough takes about a minute and gives the same result every run.
8. **The crab fix is a dedicated "walker" movement**, not a tweak of the numbers. Isopods share it. See `docs/audit.md`.
9. **The twist is planted lightly**: the title glitch, the mural, the logbook and a rare death tip. The page title stays "Deepmaw" before the Reveal.
10. **After the Leviathan the original ending plays for about 5 seconds, then breaks.** The first time, it never reaches its "Return to the map" button. Old saves that already beat the Leviathan get the Reveal the next time they press Continue.

## M2: the Reveal, the Nexus, the Portrait

11. **The player in the Nexus is a fish inside a diving suit, breathing through a water-filled glass helmet.** *Why:* it explains "Diver", keeps the fish from the prologue, and is the right mix of gothic and absurd. The Portrait paints the Diver, so what's in the helmet can change (scales, feathers, iron…).
12. **The Nexus layout is one list of landmarks along a promenade** (`src/realms/nexus/layout.ts`). The 2D view unrolls it as a side-scroller. M4's 3D view will bend it into a ring around the Lighthouse. Same data, two renderings.
13. **Lighthouse progress is "Light".** Each world contributes Light (the Deep: clears, relics and stars). Lamps cost Light, and Lamp 1 can always be afforded after the prologue, so the first chapter never asks for grinding.
14. **Dialogue, characters, lore entries and the Nexus layout are plain data files** (`src/story/*.ts`, `src/lore/*.ts`). New content means adding entries, not engine code.
15. **The recurring number is 0001** (the session), plus **XIV / 14** (the Lighthouse's fourteen lamps, of which twelve can be lit; the other two are a mystery for later loops).
16. **Walkers resolve walls again after crowd separation**, and their sideways shove from other walkers is limited to 1.5 px per step. The crab regression test caught two crabs shoving each other into the Crab Ring boulder (a 12 px pop).
17. **The Nexus ground line sits high (190 px above the bottom), with ankle-deep water below it.** The camera looks up at the Lighthouse by a limited amount and drops back down during conversations, so the people talking are always visible above the dialogue box. *Why:* the first screenshots showed the street off-screen.
18. **The Portrait has two layers:** a pure `portraitSpec(state)` (unit-tested for determinism and uniqueness) and a canvas painter. It is cached and only repainted when the spec changes.
19. **Cassius intercepts you only after you take a few steps up the Steps**, so the arrival narration and his scene never run into each other.
20. **Skyward is teased but not playable in M2.** The open Sky Stair says, in plain words, that it is the next milestone, rather than pretending.

## M3: Skyward

21. **Skyward's Nest is a diorama, not a walkable hub.** The clifftop is one sunny screen: people and places are clicked,
    and four big buttons (Fly, Hangar, Defend, Nexus) do the rest. *Why:* Skyward is the "just one more run" world; the
    walking, talking hub is the Nexus. It also keeps trackpad play to single clicks.
22. **Steering is by pointer position, not dragging.** The pointer sets a *target* pitch; the craft turns toward it at a
    rate set by its Glider upgrades. Circling the pointer around the plane loops it. W/S and ↑/↓ work too.
    Rockets: hold Space or press and hold. Boosters: B or a big on-screen button. *Why:* trackpad-only, no drag (spec 1.5).
23. **The flight is real physics** (lift, drag, angle of attack, stall), stepped at 120 Hz and run at 2.6× real time.
    *Why:* skill (diving for speed, holding the best angle, skipping) should beat the autopilot, and flights should last
    seconds early and about a minute late, not several minutes.
24. **Skipping on water.** A shallow, fast touch skips like a stone (twice per flight). It's the fish remembering water.
25. **Paper is Skyward's material** (`wallet.mats.paper`). Pearls (the shared wallet) come from rings and first defense wins.
    The Deep's relics add up to +18% lift: the cross-world link "Deep relics unlock plane parts", without blocking anyone.
26. **The metamorphosis is driven by upgrades bought** (fish → a feather → beaked → half → waddling → penguin, at 3/8/14/21/28
    of 32). Each stage plays a short scene, adds a colour to the Portrait's history, and changes the pilot, the hero unit
    and the creature in your Nexus helmet. *Why:* "as your flight upgrades climb, your fish slowly becomes a penguin".
27. **Each launch site is one of the six Deep stages seen from above,** and each adds one new idea (rings, updrafts,
    flocks + kelp, storms + grabbing arms, a night flight by Lighthouse beam, a race against Cassius). The old bosses'
    silhouettes move under the water.
28. **Flight and defense feed each other** exactly as specified: buoys scout defense maps and earn tower parts (Jelly Coil,
    Kelp Snare, Lighthouse Beam); defense wins open launch sites 3, 5 and 6.
29. **The defense simulation is pure logic** (`defenseSim.ts`) with a bot, so balance is unit-tested: the bot three-stars
    maps 1–3, and the Last Nest needs the penguin hero. Heroic and Iron give 3 eggs instead of 1, so a single leak isn't
    an instant loss for a player on a trackpad.
30. **Skyward's Light:** 1½ per buoy, ½ per far mark, 1 per star, ½ per Heroic/Iron badge (max 28). Lamp II (8) and
    Lamp III (20) are reachable by normal play without any Heroic or Iron wins (the no-grinding rule).
31. **Save version 2.** Adds the `sky` block and the character Fennimore; the v1→v2 migration is a no-op and the defaults
    fill the new fields. Old saves and old save codes still load.
32. **Original penguin design:** round, slate-blue (never pure black) backs, cream bellies, coral beaks and a single curl
    of crest, with felt stitching. Not the Learn to Fly or Kingdom Rush penguins.
33. **"Something slightly off at the edges"** is built from small things: a faint wrong grey vignette in every flight, the
    colony waving a little too long, a faceless grey penguin at the cliff edge that isn't there when you look again, and
    grey ones among the enemies on the Last Nest. Never explained.
34. **The Iron Gate opens at Lamp III but says honestly that Iron Tide is a later milestone**, as the Sky Stair did in M2.

## M4: the Nexus in 3D and the Seams

35. **One Nexus realm, two renderings.** `nexus2d` and `nexus3d` are the same code (`nexusRealm(game, view)`): story,
    people, panels, quests and saving are shared; only drawing and picking differ. The Diver's place in the city is one
    number (`nexusX`), which is a position along the promenade in 2D and an angle on the ring in 3D.
36. **The 3D city is the promenade bent into a ring** around the Lighthouse's island (90% of the circle; the gap opens
    onto the sea). Facades stand on the outer edge of the street; the lagoon and the Lighthouse fill the middle.
37. **The facades and the people in 3D are the 2D paintings themselves,** captured once into textures and stood up in a
    low-poly, rain-soaked city (an "HD-2D" look). *Why:* the spec says the landmarks and NPCs must be the same in both
    views, and this makes that literally true; it also keeps the art style continuous across the Fold.
38. **When the city is 3D.** The spec ties it to returning from Iron Tide, the Grotto, the Armada and the Small World.
    None of those exist yet, so the story introduces it early: after Lamp III the Iron Gate wakes, and leaning on it
    *folds* the city into 3D (Chapter IV is called "The Fold"). After that, the menu can switch views at any time.
    Coming home from the Deep or Skyward always brings you back to the 2D city, as specified.
39. **Camera:** third-person, trailing the Diver along the curving street, so the facades rise on one side and the
    Lighthouse on the other. It follows on its own; there is no mouse-look and nothing needs dragging. Click the street
    to walk, click people and doors to go and talk; A/D walk along the ring, W/S walk the way you're facing.
40. **Performance budget:** the skyline and spires are instanced (2 draw calls), rain is one shader-animated line mesh,
    at most four lamp-post point lights, fog hides the far side. Quality Low lowers the resolution, the rain and the
    lights; High uses the full Retina resolution.
41. **The Fold Seam:** the old view tips back like a page hinged at the bottom, in perspective, over the new one, with a
    line of light along the hinge, the leitmotif and the Portrait's flicker. The same Seam runs in both directions.
    Every Seam now also captures the WebGL layer, so a crossing out of 3D shows the 3D frame dissolving.
42. **Three.js is bundled into the single file** (the build grows to about 1.7 MB). No network is needed.

## M5: the Still Grotto

43. **The lamps were re-ordered so the Grotto comes before Iron Tide,** matching the build order. Lamp IV is now the
    Grotto's ("IV. While You Slept"), Lamp V Iron Tide's, Lamp VI the Grotto's again, Lamp VII Iron Tide's ("Mercy").
    The Grotto Well opens at Lamp III, alongside the Iron Gate. The Forge opens at Lamp IV.
44. **Glow is the Grotto's own currency,** with idle-game numbers. It reaches the shared pearl wallet only through
    the Basin, which pays a logarithm of all the glow ever sold. *Why:* "Grotto pearls fund Deep upgrades" without the
    idle numbers breaking every other economy ("soft diminishing returns so numbers never break").
45. **The Grotto ticks everywhere.** While the game is open it runs at full speed wherever you are; while it's closed it
    runs at half speed (75% with Lucid Dreaming) for up to 12 hours, computed from a timestamp on load.
46. **"Leaving the game sends you here":** if you were away for more than a minute (and have been to the Grotto), the
    game opens in the Grotto with a *While you slept…* card, often with a dream (a lore fragment). Otherwise it opens
    where you were.
47. **The Long Sleep (prestige)** gives moss = √(this age's glow / 1,000,000); each moss is +6% to everything, forever.
    The evolution (by glow earned across all ages) and two upgrades survive it.
48. **You are a turtle-like creature in the Grotto, not the Diver.** The spec says so; the story says the Grotto is
    where you are every time you close your eyes up there.
49. **The Gardener speaks only in riddles that come true later.** Eight of them, each pointing at a future beat
    (Pip and Bramble, the tank, Ilse's ship, the flower, the fourteenth lamp, meeting your echo).
50. **The Grotto returns you to the 3D city** (spec 2.5). If you hadn't yet seen the Fold, it happens on the way up.
51. **Save version 3** adds the `grotto` block and the Gardener; the migration is a no-op (defaults fill the block).

## M6: Iron Tide

52. **Iron Tide is a 3D realm sharing the one WebGL canvas** (`engine/gl.ts`) with the 3D Nexus. The HUD, dialogue and
    the war map are drawn on the 2D layer on top.
53. **The battle simulation is pure logic** (`systems/irontide.ts`) on an x/z plane, with a bot pilot; balance is
    unit-tested and the e2e playthrough can fast-forward a whole battle without drawing every frame.
54. **Armour angles are simplified to three plates** (front within 65° of the nose, rear past 130°) with a ricochet
    window at 52–72°: the "angle your armour" lesson of War Thunder, readable on a trackpad.
55. **Controls:** W/S drive, A/D turn, pointer aims the turret (raycast onto the ground), click fires, 1/2/3 abilities,
    Q the paper plane (pointer steers, click bombs, Q returns). All abilities are also on-screen buttons.
56. **Battles end on tickets** (kills cost 25, holding more points drains the other side), with reinforcement columns
    every 26 s, so a battle lasts 3–5 minutes for a person.
57. **Allies are Minnow tankettes** (small teal fish-crewed tanks) so the lanes feel alive; they respawn.
58. **No insignia, anywhere.** The Maus is rusted with every marking painted out (and the lore says so).
59. **Sergeant Gallow is battle one's boss.** When his crab is knocked out you choose to spare him or leave; the
    choice is remembered (Wren mentions it at Lamp V), ready for Chapter VII, Mercy.
60. **Save version 4** adds the `iron` block and Gallow.

## The 3D Nexus: controls, exploration and the first CC0 assets (2026-11-28)

61. **One shared third-person controller** (`engine/thirdPerson.ts`): `Body` (walk, jump, step-up, wall slide),
    `World` (axis-aligned blocks over a base ground) and `OrbitCam`. Every 3D area uses it, so controls feel the same
    everywhere. No physics engine: boxes are enough for stairs, ledges, roofs and alleys, and they're cheap.
62. **Arrow keys now turn the camera, never walk** (owner's direction). WASD walks relative to the camera. Drag also
    turns the camera, but clicks are only acted on when the button comes up, so a drag never starts a walk.
63. **Jump tuning:** 7.6 m/s up, gravity 24, gravity × 0.45 near the apex (hang time), coyote 0.1 s, buffer 0.14 s:
    about 1.25 m high and 0.7 s in the air. Jump routes are built around that (crate → barrel → porch is 0.8 / 0.8 / 0.6 m).
64. **Falls can't tunnel:** landing checks every floor passed during the frame (a bug found by the stair test).
65. **Interaction is per level:** E only reaches things within 2.2 m of your height, so a rooftop note isn't read
    from the street.
66. **Fog fix:** the fog colour, the sky dome's horizon and the scene background are one colour (`#1a1326`), and the
    sky darkens upward to near-black with a dim moon and faint clouds. The old vertical mist "walls" were removed;
    mist is two low horizontal sheets.
67. **The Grotto Well and the Iron Gate are lamp-gated portals in the 3D plaza** (Lamp III), so the worlds the other
    session built stay reachable, while the first area's story stays focused. The old "Fold" (2D → 3D at the Iron Gate)
    is retired: the Nexus is always 3D, and the Iron Gate opens straight into Iron Tide.
68. **First third-party assets** (all CC0, licences checked on the live pages): four ambientCG texture sets and eight
    Kenney Castle Kit pieces, recoloured to the Nexus palette before committing (`docs/assets.md`). The Lighthouse stays
    100% bespoke. Kenney pieces load asynchronously; their collision is authored as boxes, so the world is walkable
    before the models arrive.
69. **Retired tests:** `06-reveal-nexus` (the 2D Nexus) and `08-nexus3d` (the 2D↔3D toggle) are gone with the 2D Nexus.
    `12-explore` covers the controls and exploration; `07`, `09` and `10` now run against the 3D plaza.

## M7 (first-release scope): the opening mystery

70. **The Rush (old M7) is postponed.** `docs/core-canon.md` narrows the first release to the Deep, the 3D arrival, the
    Nexus slice, Wren, the Painter, the Portrait, **one early mystery** and Skyward. The mystery was the one piece
    missing, so it is the next milestone.
71. **A clue board, not a puzzle.** "Why does everyone act as if you are late?" gathers ten clues from things you have
    already seen (the login, the note signed D., Wren's slip, the Painter's "late, but then you always are", the
    Keeper's loose page) and things you find by exploring (the niche, the roof, the sketch, the Wick Hall window, the
    shrine). Exploration feeds the story, not just a counter.
72. **The question deepens instead of resolving** (canon §3 keeps it open). With five clues, Wren hears the question;
    her answer slips ("the first time") and she says she *chooses* to recognise you (canon §2: recognition is chosen).
    Three answers: press, be kind, or joke, each with its own affection and trait changes.
73. **Correction to 67, per `docs/core-canon.md` §5:** in the first release, the Grotto Well and the Iron Gate are
    visible, locked doors ("locked from the other side. Not yet."), whatever the lamp count. `FIRST_RELEASE` in
    `realms/nexus/nexusPlaza.ts` controls it; a save flag `unlockFuture` opens them (the tests for those worlds use it),
    so the built worlds aren't lost, only held back.
74. **Landmarks** (owner's direction): every world gets bespoke showpieces, listed in `docs/design.md` §13. The first
    is the Golden Fountain, a gilded sauropod in the Lighthouse Plaza, built from our own procedural geometry.
75. **Weathering in the shader, not in textures:** tiled CC0 textures get a world-space noise for grime, wet patches
    and moss (`weather()` in `realms/nexus/assets3d.ts`), so repeats never line up. It costs a few shader ops.
76. **Delivery is a zip** (`play/DeepmawOdyssey.zip`, made by `npm run build`): one folder, one HTML file with every
    asset embedded as data: URLs, plus a short "How to play". `npm run zipcheck` unzips it and opens it via file://,
    exactly like a double-click, and fails on any error, any non-embedded request, or any asset that didn't load.

## Owner Playtest Feedback #1 (2026-11-28)

77. **The Nexus capsule is measured, not guessed** (0.88 × 2.1 m from the model's bounds), and the controller
    stands on the highest floor under its whole footprint. Landing that overlaps anything nudges the body free; in the
    air nothing above the feet lets you through. A sweep bot (BFS over the district with the real controller) is the
    acceptance test: 0 stuck spots, 0 pockets.
78. **Invisible barriers above roofs are tagged 'barrier'** so they stop the player but not the camera.
79. **Every crossing transforms the Diver** (`engine/forms.ts`): the silhouette is drawn offscreen and composited with
    a rim light, so it reads over any world; a unit test forbids a crossing without one.
80. **Iron Tide uses cannon-es** (pure JS, embeds in the single file, has a raycast vehicle). Its raycast wheels
    enforce zero side-slip, which a 10 m hull can't break, so tank yaw is applied to the hull's orientation with
    inertia while suspension, slopes, collisions and tipping stay physical.
81. **A grade-compensating engine and a parking brake:** without them the Maus slid back down an 18° slope.
82. **One-shot keys are consumed when handled** (a Proxy over the pressed map), so a press acts once regardless of
    frame timing (it had laid three mines from one press).
83. **The plane rule:** while you fly, the Maus is dug in and invulnerable; a crash returns you to it. No resets.
84. **Realistic trees are our own** (`war/trees.ts`): bark from ambientCG, painted leaf/needle cards, instanced per
    600 m chunk; the Kenney trees looked like toys next to the photo terrain.
85. **Iron Tide (preview)** in the Nexus menu lets the owner play it while the story keeps the Iron Gate locked.
86. **Nexus districts kit-bashed and merged per material** (`districts.ts`, `engine/kit.ts mergeKit`): a street of
    Quaternius modules costs a handful of draw calls; collision boxes are written beside each piece, never derived from
    the render meshes.
87. **Townhouses on one side of each street only**, so the Lighthouse stays visible down Studio Row and across the Market.
88. **Pier rails are 1.5 m (three ropes) and solid to that height**: the sweep bot jumped a 1 m rail and wedged itself on
    the island's outer ledge. A taller, visible rail is honest; an invisible wall would not be.
89. **The Diver is a rigged Quaternius base body with UAL clips** (rotation tracks only, so the clips fit this body), a
    ground fit that keeps the lead soles on the floor, and a helmet that stays level on the corselet. The canvas suit is the
    base body smoothed (Taubin, 40 passes) and loosened along its normals, so it reads as cloth, not muscle.
90. **Portrait looks map to world time** (`diverLook`): feathers = Skyward, iron = Iron Tide, moss = the Grotto,
    salt = the Deep × 0.12 + the Armada. The Deep's share is damped because every new save starts as nearly all Deep.
91. **Research is blocked by the network** (2026-11-29): the protocol requires full sources and every research host
    fails to resolve here; the request to allow them was rejected. Research files are not written from snippets; the
    owner is asked (progress.md, NEEDS OWNER). Build work that doesn't depend on new research continues.
92. **Cassius Thorne → Cass Thorne** (owner, Feedback #2): both love interests are women. Same role, arc, secret, voice
    and recurring bit; Ilse's slow-burn romance is now with Cass. Internal ids stay `cassius` / `metCassius` so saves and
    affection carry over; every player-facing name, pronoun and the story bible changed.
93. **Ground shine −25%** (Feedback #2 §2.5): cobble roughness +0.1 to +0.12, metalness down ~35%, wet patches smaller;
    the puddle meshes keep their mirror finish so highlights remain.
94. **Six point lights in the Nexus** (Batch 1 research: every point light costs every lit pixel; adding one at runtime
    recompiles shaders): the Lighthouse, the fountain, the shrine, Wren's lantern, the Market and the Archive. Lamp posts
    and wall lanterns glow with emissive glass and sprites instead.
95. **Merge by material signature, after everything loads** (`Plaza.mergeStatics`): anything that moves, is clicked, or
    swaps its own material stays separate; landmarks are clicked through invisible hit-boxes so their meshes can merge.
96. **Shared kit materials** (`engine/kit.ts`): one material per (pack family, material name, look), so identical
    materials from different model files merge.
97. **The plaza is composed on one axis** (Feedback #3): the fountain moved 0.5 m onto x = 0 and onto a dais; string
    lights, scattered benches and the floor ring/paths were removed; props live only in named vignettes.
98. **People are one model type** (`personModel.ts`): the Quaternius female base body with its own face/skin texture,
    clothing regions split by bone into separate materials (skin, wool coat, leather boots), accessories on bones, and a
    CC0 hairstyle rebound to the body's skeleton by bone name. Cass and Wren first; the old box figures stay invisible as
    click/facing stand-ins until each model loads.
99. **Typing speed 75 characters/s** (was 52), and a "click or Space: show all" cue while a line types (Feedback #3).
100. **Interiors live inside their buildings** (no separate interior scene): the village-kit house gets an open round
     doorway, collision becomes four walls with a door gap and a ceiling block, and the room is furnished. The Studio's
     door is a real hinged door, shut and solid until you've met the Painter (its locked scene stays true); the Archive
     is always open. Each interior has one warm light (the Nexus now has 7 point lights; budget note in progress.md).
101. **Barks are short, rare and in voice.** One person at a time, only people you've met, 2.6–6.5 m away, then that
     person waits 45 s and everyone waits 9 s; never the same line twice in a row. Drawn as a small italic line above
     their head in their name colour, with a soft note. The lines follow the voice sheets in `docs/story.md`.
102. **No dark hole may read as a doorway.** A building you can't enter shows a closed door; street-level windows that
     are unlit get shutters. Lantern Court's two old houses are now kit townhouses like the terrace.
103. **Cass dresses like a diver, not in a gown:** an open coat cut at the thigh over trousers and boots, belted, two
     rows of brass buttons. Attachments that need their own rotation or scale go inside a wrapper group (attach()
     overwrites the object's transform).
104. **Research Batch 2 done** (`docs/research/BATCH-2-SUMMARY.md`). Learn to Fly's rebuild goes feel → camera →
     balance simulator → teaching → 3D look → dialogue, in that order: the owner called it unplayable, and the research
     says feel and framing make or break a launch game before art does.
105. **The Refraction has no clock** (Deathloop's model, not Outer Wilds'): our loop is a whole game long, so a timer
     would be cruel; fold-forward and skippable resets prevent the "commute" Outer Wilds players complain about.
106. **The Grotto rewards resting:** an idle multiplier for leaving it alone, a prestige called Stillness, no dailies.
     The theme (rest and contentment) becomes the mechanic.
107. **The Nest Defense keeps fixed build spots and five towers**, and gets a fixed tilted 3D camera with no scrolling
     (answering Doucet's "No 3D" argument without giving up light and depth).
108. **Learn to Fly controls command a turn *rate*, not an angle.** The stick ramps in over 0.25 s and out over 0.15 s;
     full stick turns about 97°/s on screen (it was about 280°/s), less at low speed; the glider upgrade raises it. With
     no input, the assist eases the nose toward the best glide angle. A stalled wing weathervanes nose-down by itself
     (recovery under 1.5 s, unit-tested), after a "nose down!" warning and a wobble. The camera hard-limits its zoom so
     the craft never enters the top 15% of the screen, and leads further ahead at speed. A run ends if the craft makes
     no progress for 4 s.
109. **Body and Glider upgrades were too weak** (+5% for the first Body level against the "every level ≥ +6%" rule):
     both now take 10% per level off drag (was 8% and 9%).
110. **Feedback #4: no flat, untextured surfaces.** Hand-built shapes (shrine, curbs, quay walls, archways, the Tide Gate,
     the Salt Steps, the island's sides, parapets, the well) use the Quaternius village textures through
     `engine/kit.ts` `stoneMat()` and `texBox()`, which set UVs to real-world size (brick at ~1.6 m a tile) or squeeze
     them into one band of the RockTrim trim sheet (dressed slab, flagstones, coursed blocks).
111. **Lantern Court's roof-garden houses are kit houses with walkable roofs:** the Quaternius walls (scaled to the
     5.6 m roof) live in `districts.ts` `flatHouse()`, the roofs and collision stay in plaza.ts. House E now faces the
     court. The shrine moved north of the new path so the path runs clear from the lane arch to the Archive Steps.
112. **Shadows are soft and never black:** PCF with radius 3.5 and `shadow.intensity` 0.55 for the moon. Puddles are a
     thin glossy film the stones show through (the old black mirrors read as holes).
113. **The far city is built, not cut out:** one merged mesh with gables, stepped towers with spires and chimneys,
     colour fading with distance, and instanced windows (about a third lit). Windows keep normal fog so they never
     float without their building.
114. **The Tide Gate gets a frame and an approach without new walkable ground:** carved pillars, a two-centred arch of
     voussoirs, a brass keystone, braziers, a plaque ("THE TIDE GATE · down into the Deep"), and lamp posts down the
     Salt Steps. No stepping stones into the water: anything that looks walkable must be walkable.
115. **Props sit on the ground, checked by test:** the note stones are pale pebbles on paper with their origin at the
     floor; 11-plaza asserts every note is within 6 cm of the floor beneath it.
116. **The Nest Defense never sends a wave by itself** (research rule 5): after a wave has spawned, a 20 s window counts
     down only the call-early bonus; the next wave waits for the player, and the button pulses when the bonus is gone.
117. **Counters, so no tower dominates** (unit-tested: each single tower fails to three-star at least one of maps 2–4,
     a mixed build wins them all): urchins are heavily armoured (0.7), drift jellies resist stings (0.85), and pearls
     burst on the sand so floaters drift over them. The bot builds what counters the coming waves.

## 118. The Nest Defense is drawn in 3D under an unchanged 2D layout
The camera is orthographic and tilted 52°, with world depth stretched by 1/sin(tilt), so ground points land exactly on the
old 2D coordinates. Clicks, ranges, menus and balance did not change; only the picture did. Creatures and props are CC0
models (docs/assets.md); the towers, urchin, eel and jellies are built in code because no CC0 set matched them.
Imported materials are rebuilt as plain standard ones: the exporter's physical materials stopped drawing on the second
board opened in a session. `15-nest-defense` checks that by counting the hero's pixels.

## 119. A launch assist prevents stalls for the first 3 seconds
Confirmed the owner's note: holding ↑ off the ramp stalled the wing at once. For the first 3 seconds of a flight the
requested pitch is held within 72% of the stall angle, so holding ↑ simply climbs. After that a stall is yours to manage
(it still recovers by itself). e2e 14 holds ↑ from the ramp and checks for zero stalls and zero warnings.

## 120. The Nest is laid out by casting its old screen positions onto the ground
The 3D Nest keeps the 2D layer's spots (Pip at 20% across, and so on) and finds the ground point under each one, so the
clicks, hover labels and buttons work at any window size without a second layout to keep in step. In a conversation the
camera moves in on the speaker, which replaces the small 2D portrait for penguins; people like Cass keep theirs.

## 121. The zip check measures the settled scene
The check asked for 30 separate castle-kit meshes, but the Nexus merges static meshes once everything has loaded (30+
become 14), so it passed only when it happened to look before the merge. It now waits for the mesh count to hold still
for 3 s and measures kit triangles (20,604 today, 15,000 required), and prints what it saw when it fails.

## 122. Iron Tide runs in fixed steps, and the plane helps its pilot
- **Fixed steps:** the battle always advances in 1/60 s steps and the models are drawn between the last two, so motion is
  smooth at any refresh rate and the battle plays the same at 30 or 120 Hz. Cameras follow the drawn models.
- **Flying:** left and right bank the plane (up to about 65°) and it turns with the bank; let go and it levels. A climb
  too steep to last eases down; a dive is held for bombing. Shift gives free rolls. Top speed is about 400 km/h (was 580).
- **Fairness:** no hit takes more than 40% of your plane; missiles come at least 10 s apart with a beep, an arrow and a
  flares prompt; one fighter shoots at a time, in bursts; flak needs 5 s to find you and scatters when you turn.
- **The rim:** near the mountains round the map the pilot turns back on their own ("Edge of the battle").

## 123. Iron Tide's tanks and ground are built in code, lit by a photograph
- **Tanks:** all eight are bespoke (`war/tankModel.ts`), not downloaded: each needs its own outline, moving links, a barrel
  that recoils and one shared paint shader (camouflage, chips, rust, dust, mud), and none may carry an insignia. The physics
  sizes and armour did not change, so the balance is the same. Links are drawn within 60 m and wheels within 140 m.
- **Grass:** stood up by the graphics card in tiles round the camera, thinner on Medium, sparse on Low, nothing above 45 m.
  Reduced motion calms the wind. It never grows on roads, floors, craters or rock.
- **Tracks:** prints last the whole battle (the newest 6,000 pieces, about 1.8 km of driving in all) and flatten the grass.
- **Sky:** the old sky skipped colour conversion and came out near black; it is now a CC0 photograph turned so that its sun
  is the one casting the shadows. The brighter sky needed dark edges on the plane's readouts.

## 124. Houses break where they are hit
- **How:** a house is a few plain meshes until the first blow; then its walls and roof are cut along Voronoi cells
  (`war/buildings.ts`). A blow removes the cells near it, and anything they held up follows. Each piece's fall is worked out
  once and played back by the graphics card, then joins a still heap, so a collapse costs a handful of draws.
- **When it comes down:** when its strength is spent, or when less than half its walls stand. The rubble stays all battle
  as low cover. A quarter of the houses start the battle already shelled.

## 125. Bottom-heavy tanks, honest hits, and saves that cannot fail quietly
- **Tipping:** past about 24° from the slope under it, a hull is turned back toward its tracks at a steady roll. Measured in
  four missions of three minutes each: six tanks went over before, none after (one leaned hard for a second).
- **Hits:** a crescent on the side the blow came from, merged for bursts. Camera knocks are smooth, never in the sight, and
  off with reduced motion.
- **Saves:** three backups, one every ten minutes. A damaged save loads the newest backup. Two failed saves in a row show a
  warning with a save code; if storage is full, the oldest backups give way to the save itself.

## 126. The Account watches, the worlds never report
- **How it counts:** `systems/account.ts` reads numbers already in the save about once a second and turns growth into
  experience. No world needs to know it exists, and a world that starts over in a new Facet takes nothing away.
- **Old saves:** what was already done is worth experience on first sight, but never finishes that day's challenges.
- **Pace:** level 100 needs about 95,000 XP. After it the climb starts over as a new Tide; levels keep paying.
- **Challenges:** three a day and two a week, dealt from the date and the Portrait's seed, only from worlds already reached.
  Missing a day costs nothing and there are no streaks to lose.
- **Before the Reveal** it says nothing, so the disguise holds.

## 127. One settings card, real sliders
- Music, sound effects, shake and flashes have separate sliders (page elements, so keyboard and trackpad both work).
  Calm motion always means no shake and at most 30% flashes. The Deep, the Nexus and the crossings obey them now.
- A toast never covers an open panel: while one is open, toasts wait their turn along the bottom edge.

## 128. Cosmetics are the only thing that can be traded
- **The Wardrobe:** 24 colours for the suit, the helmet and the fish. Most cost Tide Marks and can be traded; a few are earned
  (levels, skills) and cannot. What you wear goes over what the Portrait paints; feathers, rust, moss and salt still show.
- **Trade Letters** open with Lamp VII, as the lamp table says. A copy of something you own arrives as half its price.
- **Collections:** 28 ladders, 144 rungs, each worth experience. A rung earned stays earned in every Facet.

## 129. Mother Brine keeps her stall
- The 3D city had left her stall shuttered, though Chapter I says you meet her. She now stands behind an open counter with
  Mortimer on her shoulder, with her original scenes and her Market, and she calls out as you pass.

## 130. Foundations for the last four worlds
- The Rush, the Grey Armada, the Small World and the Refraction each have their own part of the save, a Light rule and a
  registered realm, laid down before anyone builds them, so four builders never edit the same shared file.
- New parts of the save need no version bump: `withDefaults` fills them, and a unit test loads an old save to prove it.
- Nothing in the city leads to a world until it is built and tested.
131. **Order of work, set by the owner (2026-12-30):** Iron Tide, the hub overhaul, then the rest. Learn to Fly returns to
    2D with the 3D models rendered flat as sprites, later; `wip/flight` keeps its art, not its 3D presentation.
132. **"Kafkaesque" means the city's logic, not a horror skin:** an endless, polite bureaucracy. Counters that are closed
    for your convenience, corridors that lead back to themselves, forms about you that were filled in before you came,
    officials who are kind and cannot help. Original places and words; no names or scenes from Kafka's books.
133. **Iron Tide combat rebuild comes straight after the hub** (2026-12-30), in the order of section 14 of
    `docs/iron-tide-combat.md`. Each measured bug gets a failing test before its fix. It comes before Learn to Fly and the rest.
134. **The Bureau of Arrivals** (2026-12-30) is the hub's Kafkaesque centre: a new district rather than changes to old ones. It
    adds a clue to "Why does everyone act as if you are late?" and answers nothing (canon keeps the question open).
135. **The hub's cost** (2026-12-30): the city's shadows are drawn once and kept, since nothing in it moves; whoever walks has a soft
    shade underfoot. Feathers, seaweed, fountain drops and crowds are each drawn together. High quality went from 542 draw calls
    a frame to about 300, with some 60 more people in the streets.
136. **The gun sight is set for 200 m** (2026-12-30) until the range finder sets another range, so close shots land where you look.
    Leaving the sight puts it back. Outside the sight the gun still works out the arc for you.
137. **The sight sits straight above the gun, not above the leaning hull** (2026-12-30): otherwise shots drift sideways of the sight
    by over a metre at long range whenever the tank leans.
138. **The Range keeps no score** (2026-12-30): no scrap, no lives, nothing shoots back, and wrecks are replaced.
139. **AgX instead of ACES in Iron Tide** (2026-12-30): compared in daylight and in flames. ACES burned fire cores and clouds to
    flat white; AgX keeps their colour. The garage still uses ACES.
140. **Three shadow maps made to act as one sun, and our own crease shading** (2026-12-30) instead of the CSM and N8AO add-ons: one
    lookup per pixel on most of the screen, one final pass, nothing extra to download. The far map is redrawn every fourth frame.
141. **A tree is one draw, and all far trees together are one more** (2026-12-30): real branches near you (185 m on High, 150 on
    Medium, 90 on Low; up to three times that through the sight), painted cards beyond, from eight sides and from above.
142. **Planes are never turned round at the edge of the map** (2026-12-30, the owner's request; replaces the pilot who banked for
    home). The same hills and river are carried on past the edge in every direction, laid in squares as you fly.
143. **The enemy's head is four plain files** (2026-12-30): `ai/nav.ts`, `driver.ts`, `senses.ts`, `gunner.ts`, joined by `ai/brain.ts`. No drawing in
    any of them. Crews share one report board per side, and a report takes 1.5 s to reach the others. F4 shows it all (`ai/minds.ts`).
144. **Beached tanks can claw free, and railings do not stop shells** (2026-12-30). A hull lying on a bank with its wheels in the air used to
    be stuck for good, for the player too; bridges now have earth ramps at both ends, so there is no lip to climb.
145. **One ground for eyes, tracks and shells** (2026-12-30). The drawn mesh, `heightAt` and the physics now split every square of ground the same
    way (they differed by up to 2 m). cannon-es also tested only two of a square's four corners before a ray could hit it, so about 1 short ray
    in 20 (a wheel, a step of a shell) went through a hillside; `physics.ts` gives it all four.
146. **Springs by weight** (2026-12-30). The Maus bobs at 1.2 times a second as the document asks; lighter tanks ride stiffer (up to 2.3).
147. **Ramming** (2026-12-30): damage goes with speed squared and the other's share of the weight, never over 35% of a tank at once, never between
    friends. A tank pushed by one 1.6 times its weight skids instead of holding like a post.
148. **Armour is cut from the drawn tank, and one function decides every shot** (2026-12-30). `war/armour.ts` takes its plates from the shapes the
    player sees (within 10 cm), so turrets can be hit and slopes count. The sight, the shell and the enemy gunners all ask the same `shoot()`, so
    they cannot disagree. There is no random roll. One hit never takes more than 35% of the Maus.
149. **The hit camera** (2026-12-30): 1.5 s, under the map (or in the dark corner of the sight), can be switched off on the pause card. Drawn only for
    shots of yours that go through.
150. **The convoy keeps behind the Maus, and the lantern must be attacked from close by** (2026-12-30). The better enemy won both missions by itself
    in under 200 s: the carriers drove out in front, and four tanks shelled the lantern from 420 m. Raiders now have to come within 95 m of it.
151. **Crews have a grade** (2026-12-30): green in the first three missions, regular after, veteran in the heroic ones. It changes how fast they react
    and how well they lay the gun, never health, damage or what they know. Fewer attack at once in the normal missions too.
152. **Bridges gather a tank in** (2026-12-30): a hull about to catch a corner on an end post slides to the middle and straightens, for every tank.
153. **The aiming circle is the only chance in a shot** (2026-12-30), for the enemy as well: they wait for the gun to steady before firing. Below 5 pixels
    the circle is not drawn, since it would hide the mark. At the sight the gun's own cloud is left out and drawn thin on the glass.
154. **A supply carrier never dies to one shell** (2026-12-30): two of four were lost in a blink to shells from over 300 m, which the player could do nothing
    about. A hit takes at most 35%, its cargo burns instead of blowing up, and a carrier shot at while it waits pulls back for nine seconds.
155. **No shader reads more than sixteen textures** (2026-12-30). On the owner's machine the ground of Iron Tide was missing on Medium and High: its shader read
    seventeen, and most graphics cards refuse that. The test machine allows thirty-two and the tests ran on Low, so nothing noticed. The six bump maps are now
    layers of one texture (twelve in all), every browser test reports a shader over sixteen, and test 28 plays Medium and High.
156. **How the crews fight** (2026-12-30): each weighs about two dozen places and takes the best; a commander for each side hands out jobs every three seconds
    (cover fire, going round, holding, reserve), attacks in pushes, and lets only two, three or four aim at the player at once. Green crews push less often.
    The first battle leans the player's way on normal (enemy reserves 800, slower waves). A tank lying on its side rights itself after four seconds.
157. **Flying comes before section 14's step 6** (2026-12-30): fighters can only use height and speed if the plane has real lift and drag, so section 7's
    flight model and the fighter AI were built together, straight after the tank AI. The plane follows the document's table (dive pull-outs measured at 120 m/s).
158. **Balance, normal only** (2026-12-30): Rustwater's clock is 11 minutes; at Low Lantern the next attack waits until fewer than four are left, and the last
    one or two give up after two and a half minutes; the 6:15's engine has 3800 health. Heroic keeps its numbers except Rustwater's clock (7 minutes).
159. **Pop-ups wait during a battle** (2026-12-30): rewards and lore notices are shown once it is over, never across the view.
160. **A plane lands itself on L** (2026-12-30): flying a slope by hand on a trackpad is fiddly, so one key (or button) brings the plane in, on every battlefield, and any hand
    on the stick takes it back. The landing strip mends and rearms. Enemies leave you alone when you are low over your own strip.
161. **The strip is for coming back, not for setting out** (2026-12-30): taking off still puts you at 220 m at once. A run along the strip follows every landing.
162. **What fools a missile** (2026-12-30): real guidance at 22 g cannot be out-turned by this plane, so its eye is fooled by a turn that starts suddenly in the last second and
    a half, not by one it has had time to get used to. Flares work from 750 m in, unless it is straight ahead or astern. No dice for the turn: the same turn always works.
163. **B drops one bomb; held, the rest follow a quarter of a second apart** (2026-12-30), so there is no switch to remember.
164. **Ruts, crown and ditch are shaded, not modelled** (2026-12-30): a map of the distance to the road gives the ground its ruts and crumbling edges. A finer mesh round the
    camera would show a few centimetres more and cost a second terrain; the physics ground is the ground you see.
165. **The battle screen is clear by default** (2026-12-30): no panels and no button row for a keyboard player; buttons come with touch, with Tab, or when the pointer goes to
    their corner. What has not changed for a while fades. N hides the map.
166. **A tank dies of what was hit** (2026-12-30): ammunition throws the turret, fuel or engine burns, crew slumps, anything else is a blast. No dice. Your own wreck stays
    where it fell; you are back on the road behind it in 7.5 s.
167. **Two hazes, only in Iron Tide** (2026-12-30): a thin blue one with distance and a pale one lying in the valley, written into three.js's fog and switched on by a fog
    density below zero, so no other realm's picture changes.
168. **Sounds and strengths live in `war/feel.ts`** (2026-12-30): layers per sound, everything outside arrives at 340 m/s, the air takes the high notes first, 24 voices at most.
169. **Houses are one batch per material** (2026-12-30): about 180 draws became about 12; a broken house swaps its own piece of the batch.
170. **A card with the orders stands before each battle** (2026-12-30) until every shader is compiled, instead of a black first frame.
171. **You are warned, then fought** (2026-12-30): a crew that lays its gun on you shows a glint and a tone for 0.6 s, and the first shell of a crew you had not noticed lands
    beside you. In exchange the enemy now really does fight you: two, three or four at a time, picked from those who have seen you.
172. **A tank is one skin, the far land one batch** (2026-12-30): hull, belts, turret, gun and barrel are bones of a single mesh, so Medium draws about 247 things, not 369.
173. **The picture shrinks before the game slows** (2026-12-30): in Iron Tide, late frames lower the render size in tenths (never under 65%); it recovers slowly and backs off
    when a step up does not hold. It is off in browser tests, which draw in software.
174. **The 6:15 stops three times for water on normal** (2026-12-30), and one gun fewer aims at you there: the better enemy had made the train slip by.
175. **Every try at a mission is a new throw of the dice** (2026-12-30). `startBattle(i, hero, dice)`; tests pass the dice, players get a random one. Before, every try was the same battle.
176. **Enemies stop for a moment to fire, and swing wide before they come at your side** (2026-12-30): the short halt is what makes them hit; the wide swing is what makes flanking readable. First contact at Kelpford comes at about half a minute, not two.
177. **Tanks stop at the edge of the chart; planes and shells go on** (2026-12-30). A hidden wall that only tanks touch. The owner asked for planes never to be turned round.
178. **A heavy tank goes through a house and flattens its rubble** (2026-12-30). For light tanks the rubble stays as low cover.
179. **At most 10 enemies at Eel Crossing (14 heroic)** (2026-12-30): an idle player met 47.
180. **From the plane you can read what enemies are about** (2026-12-30): "going round" and "falling back" under their marks. On the ground you must work it out.
181. **Learn to Fly is side-on again, made of the 3D models** (2026-12-30): one long lens from the side, the sea cut open like an aquarium, so height, distance and what is under you read at a glance.
182. **The Nest Defense starts over from what each creature asks of you** (2026-12-30): shells crack to pearls, backs count hits, flounders hide from towers, menders heal, sharks charge. Bosses never destroy a tower:
    they warn for 2.4 s, and a Belly Flop in that time stops them. Heroic and Iron give 5 eggs, not 1. The practice beach pays 20 paper once and no stars.

183. **The Rush is a fairground seen from one seat** (2026-12-30): a street you walk along sideways and four stages with fixed cameras, like the Nest. Everyone is the chunky sculpted figure, you included. In Tin Maus
    your rivals sit round the table as giants, because the tanks are toys. The place, the characters and the games are ours; there is no fee, no lives system and nothing to lose by leaving.
184. **Finished worlds are no longer locked** (2026-12-30): `FIRST_RELEASE` is off. The Iron Gate and the Grotto Well open at Lamp III and the Rush at Lamp V, as the story says. (Corrects 73, whose reason was that they weren't finished.)
185. **The Rush's door is on the Market's east quay** (2026-12-30): an arch, a plank stair over the water and a tent door, with the big wheel behind it over the roofs, seen from the plaza. Before Lamp V it is there, dark: CLOSED, for fun.
186. **What rivals say after a round is about that round** (2026-12-30): each has a line for winning and for coming last in each booth (`QUIPS` in `src/story/rush.ts`).
187. **The Armada and the Small World come before the Refraction** (2026-12-30): the Refraction is about everything else, so it is built when everything else stands. Order: Rush and Chapter VI, the Grey Armada, the Undertow,
    the Small World, the Refraction, then romance and lore, then the last polish.
188. **Lamp VI asks for 14 Grotto Light** (2026-12-30), reachable without the hardest meditations.
189. **The Undertow is drawn small and shown big** (2026-12-30): 320 × 200, scaled up in whole squares and then fitted smoothly to the window, so it fills any screen. Pixel art stays there and nowhere else.
190. **Each world has its own crossing** (2026-12-30): the Armada's is a signal lamp's shutter, the Undertow's is the picture breaking into squares. Iron Tide keeps the rivets.
191. **Dark dives live beside the original Deep, not in it** (2026-12-30): one new file (`night.js`) that does nothing in an ordinary dive. Their records, purse and moons are separate; original stages, stars and best times are untouched, and a test checks it.
192. **The daily dive follows the player's own clock** (2026-12-30): same stage and twist for everyone on a date, paid once a day, and missing a day costs nothing but the count.
193. **The Small World's door is a telescope** (2026-12-30): an Observatory on a deck behind the Lighthouse, open from Lamp X. You fall in by the eyepiece the first time only.
194. **The Ledger Room is a real room** (2026-12-30): a low door in the Lighthouse's foot. You sign by holding a key and watching your name being written. Names stay in the book for every life; a second signing goes under the first.
195. **The Unsent is opened, not shot down** (2026-12-30): fly to the side it can't fold and press E. Shooting it only folds it again.
196. **What the Small World gives the others** (2026-12-30): the paper walls teach Skyward's plane the Horizon Fold (6% less drag from lift); the pond gives the Grotto one moss. The lamp dropped into the Deep and the Iron Tide low pass were left out: the first touches the original game's stages, the second a plane the owner says feels good.
197. **The Lantern Stair is climbed, not skipped** (2026-12-30): W and S walk you round the spiral. The landing windows are leaded glass drawn in code; the fourteen panes at the top are pictures taken of one small street, dressed fourteen ways.
198. **The beam has its own sea** (2026-12-30): drowned roofs in a light scene of their own, where the sea is simply missing inside the beam. After a day in the past, the present is shown growing for six seconds, then stays changed in the square until the crystal is turned.
199. **One act in each past day, and its price is said aloud** (2026-12-30): three offered, one allowed. The past is golden and holds no blue until the water comes under a door at the end.
200. **From the second Facet every door you've been through is open** (2026-12-30), and the founders' plate on the Salt Steps lists them. Lamps take Light from any world and are lit in five goes. The first supper alone is enough for all twelve.
201. **What turning the crystal costs is listed before you agree** (2026-12-30), including what you did in the past days. The old save is set aside first; if the browser has no room for it, nothing is turned.
202. **Borrowed abilities are on R** (2026-12-30), and so far only in the Deep: Recall puts you back eight seconds, Whistle fetches your closest friend.
203. **Changed rules never punish** (2026-12-30): "nothing can kill you" is a floor under your health in every world; the glow's tide costs nothing while you're away; with one colour, scenery goes grey but people, creatures and gauges keep theirs.
204. **Keys that end a scene are spent** (2026-12-30): walking into the square clears whatever was pressed to get there, so skipping the login can't open something by accident.
205. **The soup contest is for charity and can be lost** (2026-12-30): losing costs nothing but the pearl, and Mother Brine charges half, rather than nothing, afterwards.
206. **What you did in a day that's over stays put** (2026-12-30): the creatures you were kind to help in the Deep, the kelp, PATIENCE or the old heron stand in the square, and people mention it. No meter shows it.
207. **Four loops can be played: the table, the flame, the race and the five places to sit** (2026-12-30). Each has its own opening, its own rule and an ending of its own. The other eight frames in the design stay out of the panes until they're as good; the crystal never offers one that isn't finished.
208. **Every borrowed ability works in the square, the Deep and in the air** (2026-12-30). In the air it's once a flight, with a button on the screen.
209. **The Evening Tide is where a changed town is explained** (2026-12-30): three things that are different, the weather, small ads, and on the back four slips of paper from the Archive. People mention the same three in passing. This replaces a separate archive entry for each slip.
210. **Eight small wrong things, each once in a save, never explained** (2026-12-30). The design has twenty-four; these are the ones that need no words. They're counted only when you've actually been near.
211. **Echoes are you, not a ghost** (2026-12-30): one minute of your longest walk and flight from a life that's over, pale gold. They wave, or fly beside you. The tank echo is left out: help you can't command felt worse than none.
212. **The end that isn't one comes from the third life on, after all four days** (2026-12-30). The words round the helmet are the player's own. Afterwards the login says only "DIVER." and the game goes on.
213. **Evenings: one person at a time, a dozen minutes or a new lamp apart** (2026-12-30). Wren has six and Cass five. In a new life the love is gone but the evening isn't: some of them are offered again, and are slightly different because you've been. Cass isn't an option once Cass has chosen Ilse.
214. **The way home can't be failed** (2026-12-30). Pip and Bramble's flight flies itself; staying near them makes them fly better. It's asked once, in any life after the first.
215. **The Painter's last sitting is a painting you can spoil** (2026-12-30). Hold still and you're finished: the Portrait stops changing. Move, and you smear it, and the Painter's the better for it. "Finished" can always be undone from the Portrait card.
216. **The Dark Hour is settled at one minute** (2026-12-30). The Lamplighters and the Tidebound are both right. The light goes out for a minute, the sea goes home, and there's a street under it. If you keep it, Mara waits on the seventh step and you can see it again whenever you like.
217. **Loose pages turn up while you play** (2026-12-30): each world has a shelf, and its next page arrives after a few minutes there, never two close together. The Archive now has shelves, pages to turn and links to follow; before, anything past the first screen couldn't be read.
218. **The puzzle chain needs nothing outside the game** (2026-12-30): a menu, a letter shift, a book cipher and a clock. A test solves all of it. Three steps instead of four: the "every fourteenth word" one made a bad page.
219. **The waiting room keeps real time** (2026-12-30): it's behind the Archive's shelves at fourteen minutes past any hour. Once you're in, you can stay as long as you like.
220. **Easier to see and to hold** (2026-12-30): three sizes of print, three sets of colours, and every key can be moved. A moved key swaps places with the one it lands on, so nothing is ever lost, and prompts in every world show the new letter. It works underneath the worlds, so none of them needed changing.
221. **Farmland in Iron Tide** (2026-12-30): furrows run the way their field lies, up to three pastures a map are orchards, and houses still lived in have a yard with a fence, hay, logs or a cart. A tank flattens all of it. Shells that land in the river stand the water up.

## 222. Doing less, for the same picture
The owner found the game slow, in the tank battles and elsewhere. What was done, and the rule for later work: nothing is drawn that could not be made out.
- Iron Tide: walls, hedges and boulders (`war/herd.ts`) are drawn in full near you, as a simple stand-in further off, and not at all out of view: 3.4 M triangles a frame became 1.6 M on Medium, 1.3 M became 0.75 M on Low. The grass is pictures of whole clumps on crossed cards, a third of the work of single blades and thicker. It lies flat under the tanks.
- Shaders were built for the bare screen and then again for the picture on the first frame, and six more when the plane was called. `Picture.prepare` builds them behind the loading card.
- `engine/pace.ts`: every 3D world draws a smaller picture when frames come late, Iron Tide also gives up grass, far shadows and edge smoothing in two steps, and the machine's level is remembered (`deepmaw.pace` in local storage).
- The city is merged by squares of 22 m with shared corners, small things only within 24 to 60 m: 1.53 M became 1.13 M triangles.
- Lamps out of range cost one comparison per pixel in every world.
- A browser drawing without the graphics card says so once, in plain words.
Measured by counting, and by software drawing here; not on the owner's computer.

## 223. Four buttons that never hide (2026-12-30)
The owner: too many buttons, and they should stay up without hovering. This replaces "no button row by default" in iron-tide-combat.md.
- Tank: Scope, shell, the tank's trick, Plane. Repair joins on the left only while something is broken, so nothing else moves. In the sight, the trick's place holds Range.
- Plane: Bomb, Missile, Flares, Back. The rest have keys, named in one quiet line above; with a finger on the screen they become buttons.
- Health, shell and mission no longer fade. A click on a button never reaches the gun (it used to fire it).

## 224. Each game can be worked on alone
The owner wants to work on one game without the others being thought about or paid for. So each has a project of its own on a branch `game/<id>`: that game, copies of the few shared pieces, its papers, and a door where the city would be.
- The branches share no history with `main`, so a stray merge can't delete the other nine games. `tools/handoff/bring.cjs` brings home only what the game owns, and merges it.
- A game alone keeps its save under its own name, so trying things there never touches the real one.
- Shared pieces change only on `main`; a game asks in its `GAME.md`.
- Each game's long browser tests are run when that game is worked on (owner's word, 2026-12-31), not all ten at once.

## 225. No game runs on another game's code
The Armada was drawn with the tank game's effects, and several games with the hub's kit, so changing one could change another. Each now has its own copy in `src/realms/<game>/own/`, free to drift. The games meet only at the plug, and at the hub (owner's wish, 2026-12-31). It costs about 1 MB of code in the full game.

## 226. A finished game goes into the full game by itself
A new `play/<Game>.zip` on a game's branch is the signal that a change is finished. GitHub then brings that game into `main`, type-checks, runs the unit tests, rebuilds the full game, opens the game from it, and pushes. If a step fails, or a shared file clashes, `main` stays as it was. Tried for real with the Grotto on 2026-12-31: it worked (owner's wish).

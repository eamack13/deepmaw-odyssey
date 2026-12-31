# Progress log

## MASTER CHECKLIST (every open item from docs/feedback.md #1–#3 and docs/overhaul-1.md)
Ticked only when done, tested and screenshotted. Details live in the sections further down.
Reference while working on any area: [polish-notes.md](polish-notes.md) (the owner's list of effects, feel and known bugs).

**Working on one game at a time (decision 224, `tools/handoff/README.md`)**
- [x] Ten projects, one per game, on `game/<id>` branches; each type-checks, passes its unit tests, builds and opens alone
- [x] A finished game goes into the full game by itself (decision 226), tried for real with the Grotto
- [x] `docs/the-hub.md`: the hub explained in full, for people, not programmers
- [ ] As each game is worked on: run all its browser tests alone (hub, skyward 07/16/17, irontide 22 to 48 and armada 33 not yet run that way), then bring it home and release

**Feedback #4 (top priority: Lantern Court and a city-wide pass; `docs/feedback.md`)**
- [x] 1. A carved stone shrine (plinth, niche, offering ledge, candles, a note under glass) from kit pieces; the lamp post on its own base
- [x] 2. Every large facade detailed (trim, cornices, pilasters, window frames, doors, ivy, grime, moss, texture variation, depth); no large flat untextured surface anywhere (the stone roof-garden houses first)
- [x] 3. Break up the empty cobble (curbs, steps, drains, gutters, worn paths, edged puddles, border stones, benches and planters with purpose), clear walking routes kept
- [x] 4. No floating or dropped props (the dark lump in front of the player); everything sits on the ground (an automated check)
- [x] 5. Soft shadows that match real objects; no hard black angular shapes
- [x] 6. Background buildings with depth, rooflines, lit windows and layering, not flat cutouts
- [x] 7. The blue portal (the Grotto Well) gets a dramatic frame and approach: arch, steps, lights, a sign of where it leads
- [x] City-wide eye-level pass: every district walked and screenshotted (`docs/shots/fb4-*.png`); flat kit walls, the niche, the steps and the island sides re-textured. Tests 11–13 pass (0 stuck spots); 11-plaza checks every note sits on the ground

**Feedback #3**
- [x] Central plaza redesigned with intent: one avenue on the axis from the Salt Steps to the Lighthouse, the fountain moved onto it and framed on a dais with symmetric benches and trees, props only in vignettes (dock edge, flower seller, door pots), framed entrances, string lights and floor patches removed; checked at eye level (`docs/shots/plaza-*.png`)
- [x] All of Cass's text is female (swept every scene, lore, the 2D Nexus and comments)
- [x] Click/Space finishes a typing line instantly (tested in 12-explore), typing faster (75 chars/s), with a cue
- [x] Cass redesigned on the Quaternius base body: dark coat with silver-blue hem, wine scarf, her polished helmet, short dark hair (`docs/shots/people-*.png`)

**Feedback #6 (owner’s order: Iron Tide, then the hub, then the rest; `docs/feedback.md`)**
- [x] Iron Tide finished and merged (ten missions, crew, garage, Mercy; its combat rebuild is the next list below)
- [x] Hub: nobody can fall through or sink into the floor (find the cause; test every walkable spot)
- [x] Hub: nothing overlaps or z-fights; every prop sits properly
- [x] Hub: characters never T-pose, during or after a conversation (e2e 46)
- [ ] Hub: the player character works (movement, animation, collar, camera)
- [x] Hub: natural proportions for the women NPCs (waist, folded skirts; seen front and side)
- [x] Hub: layout redone from a whole-city plan
- [x] Hub: a Kafkaesque city (offices, doors, forms, waiting, scale), in its look, its people and its writing
- [ ] Hub: water, light, materials, atmosphere and camera from the polish notes
- [x] Learn to Fly back to realistic 2D, using the 3D models flattened (side-on, long lens, the sea cut open; e2e 14)

**The rest of the worlds (in this order: decision 187)**
- [x] The Rush: street, four booths (duel, puffer, sitting, Tin Maus), hats, Gallow's crate, its door in the Market (e2e 31; `docs/shots/rush-*.jpg`)
- [x] Chapter VI, The Deep Roots: the Long Sleep, the Painter's terms, Lamp VI (e2e 32)
- [x] The Grey Armada (`docs/worlds/armada.md`): seven missions and a patrol, the deck to walk on, the plane, chapters IX and X, its pier in the harbour (e2e 33; `docs/shots/armada-*.jpg`)
- [x] The Undertow (`docs/worlds/undertow.md`): 49 rooms, three tools, four keepers, the wreck of the First Bell, Chapter VIII, its drain in Lantern Court (e2e 34; `docs/shots/undertow-*.jpg`)
- [x] Return to the Deep: six dark dives, one changed trick per keeper, a daily dive (e2e 35; `docs/shots/dark-*.jpg`)
- [x] The Small World (`docs/worlds/smallworld.md`): a planet to walk and fly round, ten days, seven errands, eight buildings, sixty letters, a lap; the Observatory and the Ledger Room in the hub; chapters XI and XII (e2e 36, 37; `docs/shots/small-*.jpg`)
- [ ] The Refraction
- [x] Evenings with Wren (six) and Cass (five), and a second look at some of them in later lives (`docs/shots/eve-*.jpg`)
- [x] The way home: Pip and Bramble's last flight, the island, the nest (e2e 43)
- [x] The Painter's last sitting: hold still and be finished, or move and spoil it (e2e 43)
- [x] The Dark Hour: the light goes out for a minute, the sea goes home, and there's a street under it (e2e 43)
- [x] The kettle: Gallow and Harrow, nine years late (unit test; its scenes on deck not yet looked at)
- [x] Lore: 198 pages, an Archive with shelves and links, loose pages, a puzzle chain, the waiting room (`docs/lore/README.md`; e2e 44)
- [x] Feedback #8, buttons: four that never hide, clicks never fire the gun (e2e 48, decision 223)
- [~] Feedback #8, speed: grass cards, herds, a most for pixels and smoke, half-rate shadows, city by squares (decision 222); still: loading times, the owner's word on a real machine
- [~] Last polish: 200 assets, accessibility, jank hunt (accessibility done: print size, colours, movable keys, e2e 45; Iron Tide fields, orchards, yards, fireball, water columns, round bushes, canteen steam and guns stopped by walls done, `docs/shots/tide-*.jpg`; closing names no longer freeze on Escape; every menu checked with everything owned, using the finished save `play/saves/100-percent.txt`, e2e 49: three clues were never shown on the Mystery board, tasks asked for pages there were none of, unreadable launch sites, orders off their sheet, buttons over stage 6. Next: jank hunt world by world, convoy bunching in mission 4, bridge foam, 200 assets)

**Iron Tide combat (the owner’s instructions: [iron-tide-combat.md](iron-tide-combat.md)). Next after the hub; built in the order of its section 14**
- [x] Section 2 + bugs 1, 2, 6, 7, 12: one `war/ballistics.ts` that every shell, bullet, bomb, mark and enemy calls; gun right on slopes; gun mark in the scope; honest bomb marker and lead circle; scope ×3/×5/×7/×10
- [x] Section 13: The Range (targets, ramps, enemy tanks with armour view, moving targets, circling planes, bomb circles, predicted against real path, sliders that copy their values)
- [x] Section 12.1: picture pipeline (half-float, 4× multisampling, one final pass; ACES against AgX; grade, exposure, bloom)
- [x] Section 12.2: grounding (three snapped shadow cascades, contact shapes, ambient occlusion, baked darkness, cloud shadows)
- [x] Section 12.3: trees and plants (speckling, leaf clusters, light through leaves, species, far versions, forest edges, blast sway)
- [x] Section 11.1: AI driving (cost grid, A*, danger cost, spacing, stuck ladder). Five missions, three minutes each: crawling 19.5% before, 7.2% after; longest jam 32.5 s before, 3.9 s after; bunched 53.7% before, 10.9% after
- [x] Section 11.2: AI seeing, hearing and remembering, with no cheating
- [x] Section 11.4: AI gunnery (target value, drifting aim error, line of fire). Shots that hit: 18.2% before, 25.8% after; hits that hurt 62% before, 83% after; hits on friends 11 before, 1 after; still target at 400 m: 46 to 84% by gun
- [x] Section 6 + bug 3: player driving (rolls on 15 to 28 m, brakes in under 1.4 s to half speed, 0.2 s pause before reverse, squat, dip and lean, ground types, slopes, ramming, walls give way, wheels on the drawn ground). Mud thrown by the outside track and the change of sound by ground come with sections 12.6 and 10. Enemy crawling fell from 7.2% to 4.5%, because wheel rays no longer miss the ground
- [x] Section 5 + bugs 8, 9: armour plates cut from the drawn tank, one `shoot()` for sight, shell and enemy gunners (200 random shots: 198 agree, the other 2 graze a track edge), crew and parts inside, honest blast, hit camera
- [x] Section 3: drop, steady glowing shells, near-miss crack, impacts by surface (earth, stone, wood, water, steel), the aiming circle (0.8 m at 800 m when still, up to five times that; no shell ever leaves it)
- [x] Section 4: the scope (two marks, drop marks, range finder and sight setting, will-it-go-through mark in colour and shape, thin smoke on the glass so you can follow your shell)
- [x] Section 11.3: AI choosing positions (cover, hull-down, peek and shoot, angling, falling back): built and measured; watched by an outside reviewer
- [x] Section 11.5: AI teamwork (commander, base of fire, flankers, reserve, attack limits, radio lines). Flankers reach a side in 75% of attacks at Kelpford, 92% at Low Lantern, 71% at Three Aces; at Octopus Ridge and Eel Crossing few live to get there (the test's own pilot never misses)
- [ ] Section 11.6: a personality for each enemy (crab, squid, eel and Gallow done), allies on the same brain (done), fighters that use height (done: climb, dive, a short burst, up and away; dodge or lead you over their flak when followed)
- [x] Section 11.7: fair difficulty: reaction times, a glint and a tone, the first shell lands beside you, and enemies that do fight you (`warfair.test.ts`)
- [x] Section 11.8: battle test on 20 real seeds for each of the nine missions (`node tests/e2e/battles.cjs`). Crawling 2.3 to 7.5%, longest jam 9.7 s (once in 180 battles; its cause is fixed), bunched under 10% except the convoy, a still target under 450 m hit 23 to 65% by mission, 31 to 73% of hits do something, no shot at anything unseen, friends hit 0 to 8 times per 20 battles, AI under 0.45 ms. Over target: idle 36 s (guards with nothing to see; they now look round, and 3.4 s is the longest since)
- [x] Owner: planes must not be turned round at the edge of the map; the land has to carry on past it
- [x] Found on the way: a Maus could be caught for good on a bridge’s end post; village windmills were a pair of sails lying in the grass with an unseen block round them (now real windmills that turn); convoy, lantern and the first missions retuned for the better enemy
- [x] Section 12.4: ground, road, grass, mud, rock, river bank (`docs/shots/it-road.png`, `it-river.png`; ruts are shaded, decision 164)
- [x] Section 12.4 leftovers: ploughed lines, orchards and water columns done (`docs/shots/tide-*.jpg`), white water at the bridge piers done
- [x] Section 12.5: the Maus and the other tanks: materials, detail, mud, dust, soot and wet by where they drive, scars where shells struck, a whipping aerial (`it-tank-wear.png`)
- [x] Section 12.5 leftovers: skirt flaps that move, sagging tracks (done: road wheels follow the ground, belts bend, skirts swing)
- [x] Section 12.6: effects (muzzle blast, pressure wave through the grass, sun-lit smoke that thins into the ground, explosions in four beats, a look for every impact; `it-blast.png`)
- [x] Section 12.8: a closer camera and a clear screen
- [x] Section 10: weight (`war/feel.ts`), layered and late sound, a reload you can hear, a look, sound and word for every result (`warfeel.test.ts`)
- [ ] Section 7 + bugs 4, 5: the real wing, the helper, point-to-fly, buffet and stall, the camera, launching and landing. Done: the wing (every row of the handling table is a test), the helper, point-to-fly, buffet, stall warning, wingtip streaks, the camera, a landing strip in every battlefield that mends and rearms (L lands by itself: 60 of 60 approaches), C to look at the nearest enemy, wing damage above 160 m/s, engine and wind sound. To do: a launch run as an extra
- [x] Section 8 + bug 10: guns that meet at 350 m, one lit round in four, too hot after 5 s; bombs with a marker that knows houses and trees (300 drops, worst miss 1 cm), a 1.2 s fuse, a string by holding B, deadly to 16 m and hurting to 30; missiles that run out of breath and can be beaten by flares or a late hard turn; flak that shoves
- [x] Section 12.7: two hazes, clouds you can fly into, wingtip streaks, a mood per mission (`it-haze.png`, `it-cloud.png`)
- [x] Section 12.7 leftover: sun shafts on High (`it-sun-shafts.png`); found on the way: the quality setting never reached the picture, so Low and High both ran Medium's
- [x] Section 9 + bug 11: deaths with a cause: thrown turrets, burnt-out hulls, crews that run for it, and a scene with a card when the Maus is lost (`it-deaths.png`, `it-maus-lost.png`, `wardeath.test.ts`). Planes: engine, wings and tail hurt separately; a wing or the tail breaks off, the rest falls burning, hits what is under it and stays as a wreck; the camera stays with yours for 2.5 s
- [x] Seen on the way: the river breaks into puddles in the valleys past the edge of the map
- [x] Section 12.9: quality levels, draws under 250 in the nine shots (180 / 115 / 209 / 122 …), F3 overlay, shaders compiled behind an orders card, the picture shrinks before the game slows (`pace.test.ts`)
- [ ] Section 12.9 leftover: fewer new objects made each frame in the battle loop
- [x] Section 14: outside reviewer: in ten blind pairs the new version was picked ten times; what the reviewer broke is fixed and guarded by `30-edges` (edge of the chart, houses that held the Maus, tanks thrown up at the start, praise for shooting friends, landing by itself then crashing, the swamped crossing, graphics memory)
- [x] Section 14 leftovers from the review: villages too sparse, straight field edges from the air, cube bushes far off in the scope, the gun barrel goes through house walls, the blast's fireball is flat

**Feedback #5 (from chat; `docs/feedback.md`)**
- [ ] Skyward flying: replace the assets made in code with real models and textures (sky, clouds, landmarks, craft, bosses)
- [x] Skyward tower defense: every tower, creature, boss and penguin is a sculpted model (`tools/assets/nest_models.py`, 54 models)
- [ ] The centre of the Nexus is the best-looking place in the game (people, shops, draw calls, one more honest look)
- [ ] Jank hunt: play every world start to finish, list everything rough, fix it with a test for each bug
- [ ] Go through `docs/polish-notes.md` area by area until each line is used or has a reason not to be

**Characters (overhaul §3)**
- [~] The Diver: one coherent rigged model (done: rigged, animated, Portrait looks); still to do: seated helmet/collar with no interpenetration, walk-cycle recording
- [~] Wren, Cass and the Painter rebuilt on the base body (Wren: lantern, cape, buns; the Painter: robe, wide hat, paint smudge for a face, brush). Cass's silhouette fixed: an open, double-breasted diving coat cut at the thigh, brass buttons, a belt with a brass buckle, trousers and boots (`docs/shots/people-cass*.png`); still to do: other NPCs (Brine, passers-by)
- [x] Cassius → Cass Thorne in story.md and dialogue (pronoun sweep: see Feedback #3)

**The Nexus (overhaul §2, feedback #1)**
- [~] City layout redesign: districts built (Studio Row, Market, Harbour, Archive Steps); nexus-layout.md needs the whole-city map rewrite
- [~] Honest doors: the Painter's Studio is a real room (a hinged door that opens once you've met the Painter; easel with the Portrait, canvases, paints, candles) and the Archive is a candle-lit library you walk into (lectern opens the Archive); house doors are closed wooden doors; Lantern Court's houses rebuilt with the kit (closed doors, lanterns, pots) and the stone roof-garden houses get a closed door and street-level shutters, so no dark hole reads as an open doorway (`docs/shots/lantern-court-*.png`); still to do: shops
- [ ] Smooth blended animation for player and NPCs (Diver done; NPCs pending)
- [x] Ground shine −25%
- [x] Zero stuck spots (sweep passes)
- [~] District soundscapes done (Market chatter, Harbour creak and bell buoy, Archive clock, Studio Row chimes); barks done (Wren, Cass and the Painter say a line in their own voice as you pass, `docs/shots/nexus-bark.png`); still to do: more people
- [~] Draw-call budget ≤ 250 everywhere (plaza 321; districts done)

**Skyward: Learn to Fly (overhaul §4, feedback #1 §4)**
- [~] 2.5D/3D presentation: in the game (`realms/skyward/flight3d.ts`: sky dome, shader sea with distance-faded ripples, clouds at every depth, cliff and ramp, the Lighthouse, 3D buoys, five craft models lit over your shoulder, a fish-to-penguin pilot; `docs/shots/skyward-3d-*.png`); still: the Blender penguin, 3D rings and particles, the Nest in 3D
- [x] Flight rebuilt with CC0 models: the fish or penguin really rides the craft, cloth-winged planes, a new sea (tileable wave map, whitecaps), cumulus clouds, a rocky home island with palms, 3D rings, scraps, kelp, arms, storms and updrafts (shots/skyward-3d-*.png). Still 2D: Cass's rival craft, bird flocks
- [x] The Nest in 3D (`nest3d.ts`): the cliff top with palms, Pip's Hangar tent, Fennimore's stall, the ramp with your craft, the colony, the grey one on its sea stack; Pip, Bramble, Fennimore and you as animated penguins in fitted clothes; the camera frames whoever is speaking (shots/skyward-3d-nest*.png).
- [x] Hangar shows your real craft and pilot in 3D on a slow turntable (`craftPortrait.ts`); Cass flies a midnight-blue glider in person; the Paper Strike is your craft crossing the beach with its shadow; explosions throw pooled sand and spray instead of flat white discs (shots/skyward-3d-hangar.png, skyward-3d-cass.png, nest-defense-3d-strike.png)
- [x] Smoothed controls with ramp-up and assist; forgiving, readable physics (stall warning, self-recovering stall, wind streaks show speed); every upgrade level ≥ +6% (unit-tested balance simulator)
- [x] Camera always frames the craft (projected focus, zoom-to-fit, hard limit); no stuck state (e2e 14-flight: 8 random-input runs, 0 bad frames)
- [x] First-flight tutorial (one ≤ 6-word prompt beside the craft, world slowed until you do it); run summary recommends the next upgrade with its effect
- [~] (more to come with later chapters) Pip and Bramble's dialogue rewritten to the voice sheets (Pip in numbers and parts; Bramble losing nouns, keeping feelings): the arrival, hangar, defense and morph lines done; still: the remaining Chapter II scenes

**Skyward: Tower Defense (overhaul §5)**
- [x] The Nest Defense beach in 3D with CC0 models: sand, sea, palms, animated crabs, fish and penguins, built towers (`defense3d.ts`, shots/nest-defense-3d-*.png, e2e 15)
- [x] Shop info + range preview (range ring and damage per second against the next wave, before you buy) ✓; click any enemy for its stats ✓; next-wave preview with traits ✓; pause-and-build, ½×/1×/2× ✓; target priority ✓; retry from wave N−2 with a loss tip ✓; no lock-and-key and no dominant tower (unit-tested; counters: urchins armour 0.7, drift jellies resist stings 0.85, pearls can't hit floaters) ✓; still: distinct readable tower art, bestiary
- [x] 13 kinds of creature, each stopped by something different; elites; a boss on each map whose trick you can stop with a Belly Flop; Heroic/Iron; three hero powers on dials; call-early bonus; wave-clear fanfare; branching upgrades with pictures; a card the first time each creature comes and a book of them (`defenseSim.ts`, `defenseView.ts`; shots/nests-*.png)
- [x] Bramble's practice beach: placing, upgrading, moving the hero, Belly Flop, selling (`lesson.ts`; unit test and e2e 15 play it through)

**Iron Tide (overhaul §6, feedback #1 §3)**
- [x] Smooth motion at any refresh rate (fixed 1/60 s steps, drawn in between); weighty self-levelling plane, Shift for free rolls; visible missiles with a beep, arrow and flares prompt; no one-hit deaths; fairer flak and fighters; the pilot turns back at the map's edge; the briefing clears when the fight starts (e2e 10, `warplane.test.ts`; shots/irontide-missile-warning.png)
- [x] Smoke, fire and explosions from Kenney's CC0 shapes, pooled and drawn in five batches (shots/irontide-explosion.png)
- [x] Bespoke detailed Maus and seven distinct tanks with links that really run round the wheels, chipped paint, rust and mud; ground that blends by height, with relief and wet mud; a photographed sky that lights everything (shots/irontide-maus.png, irontide-tanks.png)
- [x] 3D grass with wind and wildflowers, flattened into tracks that stay all battle (shots/irontide-tracks.png); trees with tapered tops and evenly lit leaves
- [x] Destructible buildings: new half-timbered, brick, stone and shell-worn houses; a shell knocks out the wall it hits, what stood on it falls, and the rubble stays as cover (shots/irontide-house-*.png)
- [x] The river (depth, current, shore foam), arched stone bridges, a smooth road, real boulders (shots/irontide-river.png)
- [x] Scope steady at every angle, above the horizon too; drop marks right uphill and downhill; zoom label fixed; tests fire shells through it (shots/irontide-scope.png)
- [~] Slower, weightier planes ✓; smoothed input ✓; auto-level ✓; HUD ✓; still: the optional mouse-aim mode
- [x] Missiles: lock warning, working flares, no one-shot deaths, hit feedback

**Progression (prompt §2.16)**
- [x] Account Level with a reward every level and titles, eight skills, three daily and two weekly challenges (`systems/account.ts`, menu → Your Account; e2e 18, shots `account-*.png`)
- [x] Settings card: music, sound, shake and flash sliders, quality, calm motion
- [x] Collections: 28 ladders, 144 rungs (`systems/collections.ts`)
- [x] The Wardrobe (24 colours on your real Diver) and Trade Letters (`systems/wardrobe.ts`, e2e 19); docs/multiplayer.md
- [x] Mother Brine and Mortimer at an open stall in the 3D Market, with her scenes and shop
- [ ] Skill perks; a real Post Office building in the city (it opens from the menu at Lamp VII for now)

**Research (overhaul §1, research-protocol.md)**
- [x] Batch 1 (onboarding, game feel, three.js, hubs, story) and its summary
- [~] Batch 1 changes: hints ✓, lights ✓, footsteps ✓, dialogue tests ✓, ambience ✓, honest doors ✓, barks ✓, shake slider ✓ (Deep, Nexus, crossings; Iron Tide with its next merge)
- [x] Batch 2: Learn to Fly, tower defense, time loops, idle, and its summary (`docs/research/BATCH-2-SUMMARY.md`)
- [~] Batch 2 changes: design rules for the Refraction and the Grotto written into design.md ✓; Learn to Fly changes 1–6 and TD changes 7–10 are the Skyward items above
- [ ] Batch 3: tank combat, flight, naval, party games, retention

**Assets and quality (feedback #1)**
- [ ] Big CC0 asset pass across the Nexus, Skyward, Iron Tide and the Grotto with before/after screenshots (the 200-asset list)
- [ ] Nothing looks like a programmer prototype; automated tests for every bug

**Then:** the original milestones (the Grey Armada, the Small World, the Rush, the Refraction, …) at the same bar.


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
- **The Sky Stair is open.** Climb it from the Nexus (after Lamp I). The rain stops in mid-air and turns into rising
  sunlight, and you come out on a sunny, felt-stitched clifftop above the sea. It is meant to feel like the opposite of the Nexus.
- **The First Page.** A torn page in your own handwriting says FOLD ME. Pip folds it into your first paper plane.
- **People:** Pip and Bramble Featherstone, sixty years married; Bramble keeps forgetting, and Pip keeps her company.
  Fennimore runs a “fish restaurant” and is terrified of you. A grey penguin with no face stands at the cliff edge
  (and then it doesn't). Cassius turns up for a race.
- **Flying (the Learn to Fly part).** Launch off the ramp, glide as far as you can, and earn paper.
  - Steer by pointing above or below the plane (or W/S, ↑/↓). Circle the pointer around the plane to loop.
  - Skim the water for style. A shallow, fast touch on the water skips like a stone.
  - Rockets: hold Space or press and hold. Boosters: B or the BOOST button.
  - **Six launch sites**, one over each Deep stage, each with a new idea:
    - the Shallows: rings and tricks
    - the Coral Kingdom: warm updrafts
    - the Kelp Cathedral: flocks to ride, and kelp that grabs
    - the Twilight Drop: storms and pale arms rising from the water
    - Midnight Hollow: a night flight lit only by the Lighthouse beam
    - the Ancient Deep: a race against Cassius
  - The old bosses' shadows move under the water as you fly over them.
- **Pip's Hangar:** six upgrades (ramp, wings, body, rocket, glider, boosters). Your craft changes shape as you go:
  Paper Plane, Kite-Wing, Sail-Glider, Rocket-Wing, and something stranger. Your relics from the Deep add a little lift.
- **The metamorphosis.** As you upgrade, you slowly become a penguin, in five stages:
  - a feather
  - a beak
  - fins turning into wings
  - waddling
  - a penguin

  Each stage has a little scene. Wren notices the change back in the Nexus. The creature inside your diving helmet changes too.
- **Defend the Nests (the Kingdom Rush part).** Four maps and five towers. Each tower has two upgrade levels, then a choice
  of two branches. Your Diver is the hero:
  - click the sand to move it
  - **Belly Flop** (key 1) stuns everything around it
  - **Paper Strike** (key 2) sends your plane across the map to bomb a spot
  - **Call the Colony** (key 3) brings three penguins to hold the path beside you

  Bramble's practice beach (offered first) teaches all of it in three small waves.

  Each map has three stars, plus **Heroic** and **Iron** modes once you've won it.
- **How flying and defending connect.** Buoys you reach while flying scout the defense maps and earn new tower types.
  Defense wins open new launch sites.
- **Chapters II and III.** Bring Skyward's light home to relight **Lamp II**, then **Lamp III**. Wren notices you've changed,
  and asks you a question: *wings or fins?* Penguins start visiting the Nexus. The Iron Gate wakes up.
- **Lore:** 16 new fragments: the First Page, six buoy inscriptions, Pip's blueprints, Bramble's nest book, the Grey Ones,
  Fennimore's menu (read the first letters), two new hymn verses, and more.
- **Music:** Skyward has its own bright, bouncy arrangement, a faster one for flying, a hushed one for the night flight,
  and a march for the defense.

### Testing (M3)
- New browser playthrough (`07-skyward`):
  - climb the stair and watch the arrival
  - fly all six launch sites with real launches, rockets and boosters
  - buy upgrades with real clicks
  - run the whole metamorphosis
  - a bot defends the Shoreline Nests to three stars; a look at the Last Nest
  - carry the light home and light Lamps II and III
- Unit tests (18 new):
  - the flight physics: longer flights with upgrades, deterministic, never NaN, and skipping
  - the economy: costs, payouts and Light
  - the metamorphosis
  - unlocks, and the save migration
  - every defense map's layout and waves
  - bot wins on maps 1–3 with three stars, and the Last Nest
  - Heroic and Iron, and the defense being deterministic
- Earlier milestones re-run: boot, old-save import, the crab regression, all six Deep stages and bosses, input, and
  the Reveal through Chapter I.

### What to try (M3)
1. In the Nexus, walk right to the Sky Stair (or use the menu: *Climb to Skyward*).
2. Fly a few times and buy a ramp and wings in the Hangar. Try skipping off the water and looping.
3. Reach the first buoy, then press **Defend** and save the eggs.
4. Keep going until you have a beak. Then go home and show Wren.

## M4 — The Nexus in 3D, and the Seams ✅
- **The Fold.** After Lamp III, lean on the Iron Gate. The street under you creases like a page, then folds, and the
  Nexus becomes a 3D city: a ring of gothic streets around the Lighthouse's island, in the rain, with a sweeping beam.
- **The same city, both ways.** The shops, the Archive, the Studio, the gates and the people in 3D are the same paintings
  as in 2D, standing in a 3D city. Everything works in 3D: talking, choices, the Lamp Room, the Market, the Portrait,
  the Archive and the menu.
- **Controls in 3D:**
  - click the street to walk there; click someone or a door to walk over and use it
  - A / D or ← → to walk; W / S to walk the way you're facing
  - E to interact; Esc for the menu
  - the camera follows on its own (no dragging, no mouse-look)
- **Which view, when.** Coming back from the Deep or Skyward always brings you to the 2D city (that's the rule). After
  the Fold, the menu has **See the city in 3D / 2D** to switch whenever you like. The game remembers which one you were in.
- **The Seams.** Crossing between 2D and 3D uses a new Fold transition: the old view tips back like a page, with a line of
  light along the hinge, the leitmotif, and the Portrait flickering. Every other crossing (into the Deep, up to Skyward,
  home again) still has its own ink, rise or crack transition, and now also works out of the 3D city.
- **Quality setting** (menu): Low / Medium / High change the resolution, the rain and the number of lights.
- The Painter has something to say about it. There's a new note in the Archive (GALLERY-3).

### Testing (M4)
- New browser playthrough (`08-nexus3d`):
  - the Fold from the Iron Gate
  - walking by keyboard, and by clicking the street
  - clicking Wren in 3D to talk
  - panels over the 3D city, and every quality level
  - switching back to 2D and to 3D again
  - the Sky Stair from 3D, and coming home to 2D
  - reloading while in 3D
- All earlier playthroughs re-run (Deep regression, the Reveal, Skyward).

### What to try (M4)
1. Light Lamp III (or load a save that has), then walk to the Iron Gate at the far end of the city and press E.
2. Walk around the ring to the Lighthouse. Click Wren. Open the menu and switch views back and forth.

## M5 — The Still Grotto ✅
- **The Grotto Well** opens with Lamp III. Climb into the bucket and go down into a calm, glowing cave.
- **You are a small, ancient turtle-like creature** tending a pearl bed. **The Gardener**, an old turtle with a moss
  beard, speaks only in riddles that turn out to be true later.
- **Click the pearl bed** to make glow. It bounces, sparkles and chimes, and a quick run of clicks plays a rising little tune.
- **Seven kinds of helpers** glow on their own: Glowworms, Lantern Shrimp, Moss Beds, Coral Lamps, a Jelly Choir, an
  Oyster Temple, and the Leviathan's Breath. You can see every one of them fill the cave.
- **Upgrades** unlock as you play (twice-as-strong clicks, clicks that scale with your glow, Patience, Lucid Dreaming…).
- **Golden pearls** drift past every minute or two. Catch one for seven times the glow for 30 seconds, or a big lump of glow.
- **Evolution:** six forms, from Hatchling to the Ancient. Moss grows on your shell, a lantern on your brow, then a
  little reef with its own fish.
- **The Long Sleep (prestige):** give the age back to the moss for permanent bonuses. You keep your evolution.
- **15 achievements.**
- **The Basin** turns glow into pearls for every world. Each pour is worth a little less, so the Grotto can't break the
  other worlds' economies.
- **While you slept…** The Grotto keeps working while you play elsewhere, and at half speed for up to 12 hours while the
  game is closed. Next time you open the game, you wake up in the Grotto to a card showing what you earned, and often a
  **dream**. Each dream is a new lore fragment; one of them holds the name of Wren's missing father.
- **Chapter IV: While You Slept.** Lamp IV is lit with the Grotto's light (in the 3D city). You tell Wren your dream.
- The Grotto takes you back up to the **3D** city, as the design says.
- New lore: the Gardener's rule, seven dreams, a new hymn verse.

### Testing (M5)
- New browser playthrough (`09-grotto`):
  - down the Well, and the Gardener's greeting
  - 30 real clicks on the pearl bed, and buying a helper by clicking its row
  - a busy grotto, a golden pearl caught by clicking, and every tab
  - up to the 3D city, and Lamp IV with Wren
  - closing the game for five hours (simulated), then waking up to *While you slept…* with a dream
- Unit tests (14 new):
  - clicks, helpers and upgrades
  - offline earnings: half speed, the 12-hour cap, Lucid Dreaming
  - the golden frenzy (and that it doesn't run while you sleep)
  - the Basin's diminishing returns
  - the Long Sleep, the six forms and achievements
  - Lamp IV being reachable
  - a simulated first hour of play reaching Moss-Back
  - the save migration

### What to try (M5)
1. Walk to the Grotto Well (far end of the city) and go down. Click the pearl bed a lot. Buy a Glowworm.
2. Close the game and come back later.

## M6 — Iron Tide ✅ (first campaign)
- **Through the Iron Gate** (from the 3D city, after the Fold). The world hardens into 3D mud, rust and smoke.
- **The Maus:** you're a fish in the flooded cockpit of the biggest tank ever built. It's rusted and waterlogged, with
  every marking painted out. (No insignia of any kind, anywhere.) You can see yourself in its glass dome.
- **Controls:**
  - W / S drive, A / D turn
  - point to aim the turret; click to fire a water blast (it takes a moment to arrive, so lead your target)
  - 1 pearl shell (arcing, lands where you point), 2 bilge pump (repair), 3 steam burst
  - **Q: the paper plane** lifts off and crosses into 3D. Point to steer it, click to drop bombs, Q to come back.
  - every ability is also an on-screen button
- **War Thunder-lite:** front, side and rear armour. Angle your hull and shells ricochet. Tracks and turrets can be
  knocked out. Artillery shells arc and land late.
- **League-flavoured lanes:** three capture points (A, B, C). Hold them to drain the enemy's tickets. Allied Minnow
  tankettes fight alongside you, and enemy reinforcements keep coming.
- **The enemy crews:** crab light tanks, eel tank-destroyers (no turret: flank them), octopus artillery, pufferfish flak
  (dangerous to your plane) and squid smoke tanks.
- **The campaign:** five battles along a front line, from the Mud at Kelpford to Smoke over Rustwater.
- **The Workshop:** spend scrap on armour, reload and engine.
- **Sergeant Gallow,** an elderly crab commander, is Kelpford's boss. When his tank goes down, you choose: spare him,
  or leave without a word. People remember.
- **Chapter V:** Iron Tide's light relights **Lamp V**. The Rush starts stringing its bunting (it opens in M7).
- New lore: the painted-out tank, Gallow's service record, a new hymn verse.

### Testing (M6)
- New browser playthrough (`10-irontide`):
  - through the Gate, and Gallow on the radio
  - clicking the first battle on the map
  - driving with W/D, aiming with the pointer and clicking to fire
  - the paper plane: launch, steer, bomb, return
  - a whole battle played to victory by a bot pilot
  - Gallow's choice, and Lamp V with Wren
- Unit tests (9 new):
  - armour plates and ricochets
  - shell travel time
  - the bot winning battles, and the Workshop mattering
  - the paper plane
  - determinism, rewards and Light, and the save migration

### What to try (M6)
1. In the 3D city, walk to the Iron Gate and press E.
2. Fight at Kelpford. Try angling the Maus toward a crab and watch its shells bounce off. Press Q mid-battle.

## Testing, as of M6
10 browser playthroughs (`node tests/e2e/run.cjs`, about 20 minutes) and 66 unit tests (`npm test`), all passing.

## Known issues
- Pip's glider for two (his and Bramble's flight to their island) is set up in the story but pays off in a later chapter.
- Skyward itself is 2D; the paper plane crosses into 3D in Iron Tide.
- In the 3D city, people and facades are flat paintings standing in 3D (on purpose). Walk-cycle frames for the Diver are few.
- The 3D city was checked in a software renderer only; real-GPU frame rates on the MacBook are still to be measured.
  If it stutters, set Quality to Low in the menu.
- Iron Tide's research tree (more tanks and crews) isn't built yet; the Workshop is its first step. Lamp VII needs it.
- In Iron Tide, driving needs the keyboard (W A S D), as the design says; everything else works with the trackpad.
- The lamps were re-ordered so the Grotto (built now) comes before Iron Tide (next): Lamp IV is the Grotto's, Lamp V Iron Tide's.
- The Archive now holds over 60 fragments, more than the list can show at once. Scrolling is still to come.
- Light from the Rush, the Armada and the Small World isn't possible yet, so Lamps VI onward wait for later milestones
  (Lamp VI needs a few Long Sleeps in the Grotto, Lamp VII needs Iron Tide's research tree).
- The defense map scales to fit the window. On very wide screens there's empty sky at the sides.
- Sound: the new realms reuse the original synth; music for the Nexus is generative, not yet a full score.

## Next
M7: **the Rush** (the minigame arena: tank bumper battles as the Maus, Bridge Duels, pearl-dive races, paper-plane
dogfights, pufferfish hot-potato, Lighthouse king-of-the-hill, portrait-painting duels) plus **Account Level** (1–100,
a reward every level), the eight **Skills**, and daily/weekly challenges.
Iron Tide follow-ups for later: the research tree of tanks and crews, Chapter VII (Mercy), Heroic battles, and tank
victories unlocking Grotto generators.

---

## Direction change from the owner (2026-11-28) — read this before building anything else

New documents (all on `main`):
- `docs/core-canon.md`: **first-release scope** and what is canon, likely, secret or not to build yet
- `docs/art-direction.md`: the visual language; required reading before any visual work
- `docs/asset-plan.md`: asset sites are blocked by this environment's network policy; nothing was downloaded

What changes:
1. **The Nexus is always 3D, from the first arrival.** The required sequence:
   1. the Leviathan dies
   2. the glass cracks
   3. the music dies away
   4. `WELCOME BACK, DIVER. SESSION 0001 RESTORED.`
   5. the player enters a name
   6. a dramatic Seam: the 2D ocean folds, dissolves and becomes a 3D drowned gothic city
   7. the player wakes in the **3D Nexus near the Lighthouse**

   The M4 "Fold after Lamp III" gate and the 2D Nexus rendering are no longer requirements. Remove the 2D Nexus as a
   destination: the Deep and Skyward return to the 3D Nexus.
2. **Visual quality pass on a small Nexus vertical slice** before expanding:
   1. a recognisable Lighthouse (stone, brass, windows, lantern light, rain)
   2. a wet cobblestone plaza with puddles, reflections, fog and water at the edges
   3. a designed Wren silhouette
   4. a distinctive Painter's Studio
   5. a framed, painterly Portrait
   6. a coherent gothic UI frame and readable type
   7. ambient animation: rain, the moving beam, drifting mist, hanging signs, water ripples, candle flicker

   Nothing counts as done until it is visible in a checked screenshot.
3. **First release scope:** the Deep prologue, the 3D arrival, the Nexus slice, Wren, the Painter, the Portrait, one early
   mystery ("why does everyone act as if you are late?"), and Skyward. **Iron Tide and the Grotto (built in M5–M6)
   should be gated behind visible-but-locked portals** until the slice is polished, unless the owner says otherwise.

Note on parallel work: two Claude sessions worked on this repo at the same time. Session `…sy9UUQPrnW21bsmvD` built M0–M2
and an alternative M3 (pushed to branch `claude/optimistic-fermat-5g62v4` for reference only; `main`'s M3 is the
canonical one). Session `…thxCe2D2rhMNnJ6re` built `main`'s M3–M6. Only one session should build at a time, to
avoid conflicting rewrites of the same files.

**Next step:** implement item 1 (the always-3D Nexus arrival), then item 2, following `docs/art-direction.md`.

## The 3D Nexus vertical slice — the Lighthouse Plaza (2026-11-28)

**The Nexus is now always 3D.** After the Leviathan:
1. the glass cracks
2. the music dies
3. `WELCOME BACK, DIVER. SESSION 0001 RESTORED.`
4. you type your name
5. the screen folds into the 3D city
6. the camera cranes down out of the rain onto the Salt Steps, where the Diver gets up

Every route back to the Nexus (from the Deep, Skyward, the Grotto, Iron Tide) now lands in the 3D plaza. The old 2D
Nexus is no longer used.

What you'll see, each item checked in a screenshot of the running game (`tests/e2e/out/m4b-*.png`, `v-*.png`):
- **The Lighthouse of Vey:**
  - a tapering stone tower with string courses
  - stained-glass windows spiralling up it
  - a brass-banded arched door
  - a brass gallery, and a glass lantern room holding fourteen lamps
  - a verdigris dome with a fish weather vane
  - a double beam that sweeps the city (it stutters before Lamp I)
- **A wet cobblestone plaza:**
  - painted cobbles with a sheen
  - mirror puddles with rain ripples, and a pool of light where the beam passes
  - fog, drifting mist, seaweed at the waterline
  - the Salt Steps running down into the lagoon
- **The Painter's Studio:** a crooked, leaning house with a red door, a hanging palette-and-brush sign, a candle-lit
  north window (canvases turned to the wall, a sheet over one easel), and a skylight.
- **Wren:** a long black coat with a short cape, a blunt black bob with a fringe, and a lantern held low that lights the cobbles. She turns to look at you.
- **The Painter:** a wide flat-brimmed hat, a long robe, a pink smear where the face should be, a brush. **Cassius:** a lean
  silver-black suit, a long red scarf, his helmet under one arm.
- **The Diver in 3D:** a canvas-and-brass suit, an air tank, and a glass helmet full of water with a fish swimming inside.
- **Ambient animation:** rain, the beam, drifting mist, swinging signs, flickering candles and lanterns, rippling
  puddles, swaying seaweed, the lagoon's swell, lightning with distant thunder.
- **The gothic UI:** black lacquer and brass frames for the name plate, the fourteen-lamp ring, labels, menus, the
  Lamp Room, the Portrait and the Archive.

**Controls (updated, see below):** WASD walks relative to the camera, arrow keys turn the camera, Space jumps, click
the ground to walk there, click a person or door to go and talk or open it. E interacts, Esc opens the menu.

**Known gaps (honest list):**
- Cassius's hair reads as a block from behind.
- The camera can pass close to lamp posts near the plaza's south-east corner.
- Mother Brine and her Market are not in the 3D plaza yet (scope: Wren, the Painter, the Portrait first).
- Skyward, the Grotto and Iron Tide still open from here only where the story already opened them.
- In the headless test browser, 3D renders through a slow software renderer, so the 3D playthrough takes about 5
  minutes. On a real Mac it runs at normal speed.

## Your playtest feedback, done: fog, camera, jumping, exploration, and real CC0 assets (2026-11-28)

**What changed, in plain English:**
- **Fog and sky:** no more flat lavender wall or speckle. The distance now fades into a dark night sky that runs from
  near-black overhead to a deep violet horizon, with a dim moon, faint clouds, and the far towers fading out.
- **Camera:** WASD walks relative to where the camera looks. **← →** spin the camera round you, **↑ ↓** tilt it.
  Click-and-drag also turns it (optional). The camera slides in when a wall would hide you.
- **Jumping:** Space jumps (about 1.25 m, with a floaty top, forgiving timing), with landing dust and a soft thud.
  (The Deep is swimming and Skyward is flight, so neither has a jump.)
- **Exploration:** the plaza now opens into a district. Through an arch on the west side, **Lantern Lane** runs past a
  **hidden niche** (behind a half-open iron gate) into **Lantern Court**. An **outside stair**, a balcony and a crate
  lead to a **roof garden**; a **plank bridge** crosses to another roof; an awning and a crate bring you back down
  into the lane. A **stilt walkway** goes behind the Lighthouse, past the Wick Hall window, to the Sky Stair and back
  to the plaza. The Studio's **porch roof** is reachable by crate → barrel → porch. The Sky Stair's first turns can be
  climbed. These rules are in `docs/design.md` §12 for every future 3D world.
- **Things to find:** seven **Returned Keys** (all seven gives a lore fragment and 7 Tide Marks) and five hidden
  **notes** that go to the Archive. Counts show on the HUD and in the menu.
- **The Grotto Well and the Iron Gate** are now in the 3D plaza (Lantern Court and the east quay), dark until Lamp III.
- **Real CC0 assets:** ambientCG paving, planks and metal, and Kenney Castle Kit pieces (the lane arch, the court
  doorway, the harbour parapet, rocks, banners, gates), all recoloured to the Nexus palette. Logged in `docs/assets.md`.
  About 0.5 MB on disk. The Lighthouse is still entirely ours.

**Try it:** open `play/DeepmawOdyssey.html`, get to the Nexus, and walk west through the arch. Look up for glowing keys.

**Known gaps:**
- Camera pull-in only checks solid blocks, not thin decorations (banners, signs); it may pass through those.
- Click-to-walk walks in a straight line (no path-finding round buildings); WASD is the main way to explore.

## M7 — The opening mystery: "Why does everyone act as if you are late?" (2026-11-28)

The first release's one early mystery (`docs/core-canon.md`) is now something you can follow:
- After two clues, a quest appears: **Why does everyone act as if you are late?**
- **Menu → The Mystery** shows a board of ten clue cards: the ones you have found (with where you found them) and blanks
  for the rest. Half come from the story (the login, the note signed D., Wren's slip, the Painter, the Keeper's page);
  half come from exploring (the niche, the roof garden, the sketch on the porch roof, the Wick Hall window, the shrine).
- With **five clues**, talk to Wren and she hears the question. Her answer doesn't solve it: it deepens it (and adds
  Archive fragment LATE-1). How you respond (press, be kind, joke) changes how she feels about you and the Portrait.

**Try it:** explore the lane, the niche and the rooftops, then open the menu.

## Your art and packaging direction, done (2026-11-28)

- **Download and play:** `play/DeepmawOdyssey.zip` (1.25 MB). Unzip it, open the `DeepmawOdyssey` folder, and
  double-click **DeepmawOdyssey.html**. No server, install or terminal; works offline. Every texture and model is
  embedded in that one file, because browsers block loading separate files from a double-clicked page. Tested exactly
  that way: the test unzips the zip into a fresh folder and opens it as a file:// page; all 10 textures and 37 model
  pieces loaded, with no outside requests and no errors. `npm run build` remakes the zip every time.
- **First landmark: the Golden Fountain** in the middle of the Lighthouse Plaza: a gilded long-necked dinosaur on a
  plinth in an octagonal basin, water arcing from its mouth, four gilded fish spouting from the rim, lit from inside
  the basin. You can jump onto the rim; press E to read the plaque (a lore fragment). More landmarks per world are
  listed in `docs/design.md` §13.
- **No repeated-looking ground:** tiled textures now get procedural grime, wet patches and moss that vary across the
  world, so the tiles never line up into a visible pattern.
- **A correction:** `docs/core-canon.md` says Iron Tide and the Grotto are future content shown only as locked doors.
  I'd let them open at Lamp III; they now stay visible but locked ("Not yet") in the first release. Nothing was deleted.

## Messages check (2026-11-28)
Every message you sent reached this session, including the ones queued during the usage limit: the design additions
(pixel art only in the Undertow, grandeur, content and pacing), the GitHub push retry, the 3D-first Nexus, the
visual-quality correction (sent twice), the asset plan, the core canon (the Refracted World Bible), the playtest
feedback (fog, camera, jumping, exploration), the two asset-host messages, and the art and packaging direction. All
are in the docs (`design.md` §2.1–2.3, §12–14, `atmospheres.md`, `art-direction.md`, `core-canon.md`, `assets.md`).
The Undertow's pixel art is a written rule for now: the Undertow itself is future content in the canon.

## Next
- Done since: the Lantern Court doorway now recolours to stone; the Bell Without a Rope hangs in the Lantern Lane
  arch and tolls before every Seam crossing (Tide Gate, Sky Stair).
- Done since (polish pass, checked in screenshots):
  - the fountain's water is continuous streams with landing ripples, not dotted drops
  - every dark window in the district now has a lamp at which it lights up: with five lamps lit, stained glass glows
    all round the plaza, so the city visibly comes back as you progress
  - the Kenney stone walls get the same procedural grime and moss as the ground
  - **Skyward's hub:** slow god rays from a big soft sun, towering cloud cliffs on the horizon (scale), sun glitter on
    the sea, a shaded cliff with a sunlit rim, the Lighthouse on the far horizon as a proper silhouette with its beam
    sweeping (brighter per lamp: a glimpse of home), and the faint "wrong grey" at the screen's edges
  - **Skyward's flight screen:** soft god rays, far cloud cliffs on the horizon, and the Lighthouse behind you on the
    horizon, shrinking as you fly away
  - **The fold into 3D (your required step 6) was weak, and is fixed:** right after the login the folding "page" was
    a snapshot of a nearly black screen, so it read as a black panel. Now the page is a painted 2D ocean (sunlit
    surface, god rays, kelp, bubbles, the broken Leviathan far below) that tips back in perspective, shading as it
    turns, light leaking from the crease, its far edge coming apart into rising sparks, and the 3D city showing
    through; it ends on a crane shot over the whole district
  - **Skyward's nest defence:** each beach is now painted (once, cached): dune shading, wind ripples, grain, a wet
    band and rolling foam at the waterline, shells, pebbles, driftwood, and grass tufts with flowers around the nest
- Next: the Lamp Room as a real 3D place at the top of the Lighthouse (the city seen from above, the fourteen lamps
  around the great lens), then the Studio interior.
- Then, per the old plan and only after the first-release slice is solid: the Rush, Account Level and Skills.

## Owner Playtest Feedback #1 (2026-11-28): checklist

Top priority; no new content until these are done. Full text in `docs/feedback.md`. An item is ticked only when it is
tested AND visible in a checked screenshot.

**Urgent, first**
- [x] Camera pitch in all 3D areas (the Nexus; Iron Tide's camera is part of its rebuild): ↑/↓ tilt freely (high enough to see the whole Lighthouse, the beam and the skyline), ←/→ rotate, optional drag, zoom in/out; never clips into walls. Screenshot looking straight up at the beam.
- [ ] Big CC0 asset pass across the Nexus, Skyward, Iron Tide and the Grotto (buildings, props, furniture, stalls, signs, statues, plants, trees, rocks, water details, birds, fish, vehicles, debris, lanterns), recoloured, varied, instanced, with LOD; logged in `docs/assets.md`; before/after screenshots per area.

**1. The Nexus: zero soft-locks, solid ground**
- [x] Feet stand on the ground, never sink (character height and ground snapping)
- [x] Measure the collision capsule; seal every gap the player shouldn't enter (invisible barriers); designed paths, jumps and secrets stay open
- [x] Never fall through the floor or get stuck: an automatic "unstuck" safety net (last safe spot)
- [x] An automated sweep test (a bot walking and jumping into every edge and corner) finds stuck spots; fix every one

**2. Transitions: every crossing is a dramatic moment**
- [x] A strong, distinct, lore-meaningful transition for every crossing (2D↔3D, Deep → Nexus, Nexus → Skyward, Nexus → Iron Tide, Nexus → Grotto, and all returns): crack, fold, melt or tear; the character visibly transforms; sound and music swell
- [x] The player always sees they are the same character crossing (the Diver's silhouette holds while the world rebuilds; the Portrait flickers)
- [x] Every transition documented in `docs/atmospheres.md`

**3. Iron Tide: rebuild properly**
- [x] A real physics library (Rapier or cannon-es): solid collision (tanks vs walls, buildings, rocks, each other; shells hit, explode or ricochet)
- [x] Gravity and ballistics (shell drop and travel time); tanks with mass and suspension that climb, slide and can tip
- [x] Mines (player and enemies); flares to decoy planes and missiles
- [x] Aiming works everywhere including above the horizon (no glitching)
- [x] Sniper/scope mode (Shift, optional right-click, an on-screen button) with a range finder and drop markings
- [x] Free camera rotation (arrows and/or drag) that never clips through terrain
- [x] Weighty, controllable driving (W/S throttle, A/D steer, momentum, braking, turning)
- [x] Full 3D plane: pitch, roll, yaw; climb miles up and dive; free look; guns, missiles and bombs; bombs inherit speed and arc; a CCIP impact marker
- [x] AI enemy planes and real dogfights, with lead indicators
- [x] No soft resets: the tank is parked safely while flying, or a clear, fair rule if it's destroyed; the plane can still fly and land
- [x] Enormous maps (kilometres): hills, mountains, valleys, rivers, forests, villages, roads, ruins
- [~] Realistic CC0 textures and models; terrain blending, normal maps, lighting, shadows, fog, haze, dust, smoke, muzzle flash, explosions, debris; no ray tracing; LOD, instancing, quality settings (done; the tank models still need more detail, see below)
- [x] A full mode: objectives, varied missions, enemy tactics, progression

**4. Skyward: full visual overhaul**
- [ ] Depth: parallax, real lighting and shading, shadows, clouds, water with reflections and foam, atmosphere (consider 2.5D)
- [ ] A proper CC0 (or much better authored) animated penguin; quality assets for cliffs, ramp, sea, islands, birds and props

**5. Quality bar (always)**
- [ ] Nothing looks like a programmer prototype
- [ ] Automated tests for collision, stuck spots and every bug above
- [ ] Before calling a milestone done: play it via the bots and compare the screenshots honestly against this feedback

### Camera pitch: done (2026-11-28)
↑ now looks up and ↓ looks down, from steeply above the Diver to about 80° up at the sky. When you look up, the camera
drops low behind the Diver and tilts toward the sky, so the whole Lighthouse, its beam and the skyline fit in frame.
Scroll, a trackpad pinch, or the + and − keys zoom (3 to 18 m). The camera pulls in when a wall or a roof would come
between it and you, and never goes under the floor. Looking up now shows stars, drifting clouds and the beam
sweeping overhead. Checked in screenshots: looking up at the Lighthouse and beam from the plaza, the skyline from the
west terrace, and straight up. Unit tests cover the look-up range, the floor clamp and zoom.

### 1. The Nexus: zero soft-locks, solid ground (done, 2026-11-28)
What was wrong, measured rather than guessed:
- **Feet sank 7 cm** (the Diver's model reaches below the point the physics stands on; the others by 3 cm). Every
  model is now lifted by its own measured offset; a test checks the lowest point of the model sits on the floor.
- **The collision capsule was too thin and short** (0.64 × 1.75 m against a model 0.89 m wide and 2.09 m tall), so
  arms, tank and helmet poked through walls. It's now 0.88 × 2.1 m. The niche doorway was widened to suit.
- **The Salt Steps' collision didn't match their visible steps** (up to 25 cm out). It now matches exactly.
- **Wedging:** while jumping you could drift into a rim or a crate (the "walk up a step" allowance applied in the
  air), then land wedged beside it. Fixed: in the air nothing above your feet lets you through; you stand on the
  highest surface anywhere under your footprint (a capsule, not a point); and any landing that overlaps something
  nudges you to the nearest free spot.
- **Sealed:** no crawlspace under the outside stair (solid masonry now); no invisible ledges on the lamp-post tops or
  above the Studio's roof (invisible barriers above roofs, which the camera ignores so it can still look over them);
  the lane lamp post no longer stands against the crate.
- **Safety net:** the game remembers your last safe spot. Fall into the sea (a jump off the island) or get wedged,
  and the tide puts you back there, with a splash and a message. No resets.
- **The sweep bot** (`tests/e2e/scenarios/13-sweep.cjs`): starting at the plaza, it explores everywhere it can reach
  with the real controller and collision, walking and jumping in 16 directions from every spot: 6,299 places and
  about 200,000 simulated moves. Its first run found 253 stuck spots and 54 pockets; it now finds **0 stuck spots and
  0 pockets** (every reachable place leads back to the plaza), and no standing spot above the designed heights.

### 2. Transitions: every crossing is a moment (done, 2026-11-28)
Every crossing between worlds now has its own transition, and in every one **your silhouette stays on screen**,
rim-lit, shudders, flashes and **transforms** into the form you take in the new world, with a swelling chord, a hit at
the transformation, the leitmotif and the Portrait's flicker. The full table is in `docs/atmospheres.md`:
- Nexus → Deep: **the Drowning** (the sea rises up the screen and swallows the plaza; Diver → fish)
- Deep → Nexus and the first arrival: **the fold** (the 2D sea folds away into the 3D city; fish → Diver)
- Nexus → Skyward: **the Tear** (the rain freezes, the city tears like paper onto sunlight; Diver → fish in a paper plane)
- Skyward → Nexus: **the Crumple** (the sunny page crumples and drops into the rain; plane → Diver)
- Nexus → Iron Tide: **Riveting** (iron shutters slam shut with sparks, then grind open onto the mud; Diver → tank)
- Iron Tide → Nexus: **Unbolting** (the plates fall away onto the city; tank → Diver)
- Nexus → Grotto: **the Melt** (the city runs down like wax into the Grotto's glow; Diver → small soft-shelled one)
- Grotto → Nexus: **the Bloom** (light rises out of the Well and opens the city; shell → Diver)
Checked in screenshots at three moments of each crossing. A unit test fails if any crossing is ever added as a plain
cut or without a transformation, or if two crossings out of the Nexus share a transition.

### 3. Iron Tide, rebuilt (2026-11-28): first full version
Iron Tide is a new game now (code in `src/realms/irontide/war/`). What you get:
- **Real physics (cannon-es):** the terrain is a heightfield; houses, rocks, bridges and tanks are solid. Tanks are
  raycast vehicles with mass and suspension on every road wheel: they climb (an engine that finds extra force on a
  grade, up to about 35°), slide on steeper slopes and can tip (after a few seconds upside down the crew rights it).
  A parking brake holds you on a hillside. Steering builds and runs down with inertia.
- **Ballistics:** shells fly with travel time and drop (430 m/s for the Maus: a 1 km shot takes 2.3 s). They raycast
  against everything: they hit houses, explode on the ground, and **ricochet** off armour struck at a glancing angle
  (a shell's penetration against the plate's thickness over the cosine of the angle). Side hits can break tracks,
  front hits can jam the turret. HE shells (2) splash; AP (1) penetrates.
- **Aiming anywhere:** the crosshair is the camera's ray, so looking above the horizon is just a long shot; the gun
  solves the arc. A ring shows where the gun really points while the turret catches up.
- **Scope (Shift, right-click or the button):** zoom ×4/×8/×12 (scroll), a range finder, and gravity-drop marks in
  hundreds of metres: in the scope the gun fires where you look, so you hold over using the marks.
- **Camera:** arrows or drag orbit freely, scroll zooms, it never goes under the ground or through houses, and stops
  short of tree crowns.
- **Mines (M), flares (F), repair (R):** mines arm after two seconds and blow tracks; crab crews lay them on the road
  too. Flares decoy missiles.
- **The plane (Q):** a full 3D flight model (pitch ↑↓, roll ←→, rudder A/D, throttle W/S) that can climb above 8 km
  and dive back. Guns (Space), missiles that lock (R), bombs (B) that keep the plane's speed and arc, with a CCIP
  pipper showing where they'll land, lead circles on enemy fighters, flares. **The rule:** while you fly, the crew
  digs the Maus in and it cannot be hurt; if your plane goes down you're simply back in the Maus (no reset, no life
  lost).
- **AI:** enemy tanks pick targets they can see, lead them, close in or hold at range (tank destroyers), and back out
  when stuck; artillery lobs from the hills; flak tracks planes; fighters dogfight with lead, break when you're on
  their tail, and fire missiles.
- **Battlefields:** generated valleys 2.4 km across: mountains on every side, hills and ridges, a river with
  bridges, a road through four villages (plastered, brick and timber houses with tiled roofs, some already ruins,
  windmills, a watermill, carts and stalls), forests of realistic trees (bark-textured trunks, leaf and needle
  canopies; tanks knock them down), rocks. Photo textures (grass, dirt, mud, rock, gravel) blended by slope, height,
  river and road; haze, sun shadows, ambient light; dust, smoke, fire, muzzle flash, explosions with debris, craters.
- **Five missions:** Kelpford (capture three villages; Gallow appears), Octopus Ridge (destroy four artillery
  batteries), the Flak Orchard (destroy flak and shoot down fighters), Eel Crossing (hold the bridge five minutes),
  the Grey Shore (escort four carriers). The Workshop upgrades armour, reload and engine.
- **To try it now:** Nexus menu → **Iron Tide (preview)**. (In the story it stays a locked door for the first release.)
- **Tested** (`tests/e2e/scenarios/10-irontide.cjs`): the Maus rests on its suspension; W drives with momentum; D
  turns; a house stops it; aiming at the sky stays valid; shells fly and drop; a glancing hit ricochets and a square
  one penetrates; the scope has a range; mines trigger; flares launch; the plane climbs and rolls; CCIP is predicted;
  bombs keep the plane's speed; the Maus can't be destroyed while you fly; a crash returns you without a reset; all
  five missions build, run and end.
- **Honest gaps:** the tank models are better lit and textured but still blocky (they need bevels, more parts and a
  proper Maus silhouette); performance on a real MacBook isn't measured here (about 600 draw calls and 1M triangles
  per frame, which a Mac GPU should handle; the Quality setting thins trees and drops shadows); the AI drives
  straight at goals rather than along roads.

## Where things stand (2026-11-29, saved before a usage limit)

**Playable now:** `play/DeepmawOdyssey.zip` (8.6 MB; unzip and double-click `DeepmawOdyssey.html`, works offline; the
double-click check passes). The new tank game is in it: from the Nexus menu choose **Iron Tide (preview)**.

### Finished
- **Iron Tide rebuilt** (real physics tanks, ballistics, ricochet, scope with range finder and drop marks, mines,
  flares, a full 3D plane with CCIP bombs, missiles and dogfights, five missions, big generated valleys, realistic trees).
- **The Nexus**: zero stuck spots and zero pockets in the sweep-bot test; feet on the ground; camera looks up.
- **Transitions**: every crossing is its own transformation (documented in `docs/atmospheres.md`).
- **Quaternius kits downloaded and ready** (CC0, checked on the live pages): Medieval Village MegaKit (54 building
  modules) and Fantasy Props MegaKit (48 props), recoloured to the Nexus palette, logged in `docs/assets.md`, and
  hooked into the model loader (`src/engine/kit.ts`). They are in the build but **not placed in the Nexus yet**.
- **The Nexus district plan** is drawn in `docs/nexus-layout.md`.

### Half-done
- **Nexus districts** (asset-list step 1): plan written, kits ready; the building itself hasn't started.
- **Iron Tide polish**: tanks are still fairly blocky; the AI drives straight at goals instead of using roads;
  performance on a MacBook is unmeasured.
- **Full test run**: unit tests and the Iron Tide, sweep and zip tests pass; the whole browser suite needs one more
  complete run on this build.

### Exact next steps (from `docs/asset-list-200.md`)
1. **Build the Nexus districts** from `docs/nexus-layout.md`: a canal east of the plaza with two bridges; **Studio Row**
   (Quaternius townhouses on the south side of a street, so the Lighthouse stays visible); **the Market** across the
   second bridge (stalls, crates, barrels, lanterns, banners, Brine's shuttered stall); **the Harbour** piers either side
   of the Salt Steps with Kenney Pirate boats, the east pier looping back to the Market; **Archive Steps** at the west end
   of Lantern Lane's axis. Seal every collision box, keep the sweep test at 0 stuck / 0 pockets, take before/after
   screenshots.
2. **The bespoke Maus**: sloped armour plates, road wheels, segmented animated tracks, gun mantlet, hatches, bolts,
   painted metal with rust, mud and decals. Then reshape the enemy tanks (the Quaternius tank pack can't be downloaded,
   see below, so they're built in code).
3. **The rest of the 200 assets**, area by area (the Nexus, Iron Tide, Skyward, the Grotto): re-check each licence on
   its live page, recolour, log in `docs/assets.md`, before/after screenshots, and list any pack that can't be fetched.
4. **Skyward visual overhaul** (feedback item 3): depth / 2.5D and a proper penguin model.

### Hosts you still need to allow (or upload the files to `incoming/`)
- **Poly Haven**: `polyhaven.com`, `api.polyhaven.com`, `dl.polyhaven.org`, `cdn.polyhaven.com`
- **Google Drive** (the older Quaternius packs live there: Animated Tanks, Animated Dinosaurs, Animated Fish, Ultimate
  Modular Ruins, Ultimate Animated Animals, Pirate Kit, Farm Buildings): `drive.google.com`,
  `drive.usercontent.google.com`
- **The OpenGameArt penguin and turtle** are `.blend` files only, and Blender isn't available here: either allow the
  Blender download, or upload glTF/GLB exports of them.

## The Nexus districts and the new Diver (2026-11-29)

### Districts built (from `docs/nexus-layout.md`), each committed on its own
- **Studio Row** (done): a stone canal bridge east from the plaza, between the Painter's Studio and the Sky Stair, onto
  a cobbled quay street. Six Quaternius townhouses (brick ground floors, plaster and timber upper storeys, shuttered
  round windows, balconies, ivy, round-tile roofs, chimneys) line the south side, so the Lighthouse stays in view down
  the street. The street ends at **the Tidewatch**, a narrow tower with a tide gauge marked in fourteen bands. Iron
  railings along the water; lamp posts that light up as lamps are kindled. Screenshots: `docs/shots/nexus-studio-row*.png`,
  `docs/shots/nexus-canal-bridge.png`.
- **The Market** (done): through a passage in Studio Row and over a second bridge. A cobbled square with stalls and
  carts, apples, crates, barrels, a potion seller's table with candles, a market well, festoon lights strung across the
  square, banners, and a row of houses closing its south side. **Mother Brine's stall** is shuttered ("BACK WHEN THE
  TIDE TURNS"), with a new note (MARKET-1) chalked on the shutter. Screenshots: `docs/shots/nexus-market*.png`.
- Both pass the sweep-bot test: **0 stuck spots, 0 pockets** (two small traps the bot found were sealed).
- **The Harbour** (done): plank piers on piles either side of the Salt Steps with 1.5 m rope rails; the east pier
  loops from the Steps to the Market's west quay; the west pier ends at a T-head with crates, a chest, a lamp, moored
  boats and a new note (HARBOUR-1); a wreck lies out in the water. Screenshots: `docs/shots/nexus-harbour-*.png`.
- **The Archive Steps** (done): broad stone steps at the west end of Lantern Lane's axis up to the Archive's
  lantern-lit door; E opens the Archive. Screenshot: `docs/shots/nexus-archive-steps.png`.
- All four districts pass the sweep: 0 stuck spots, 0 pockets (11-plaza, 12-explore and 13-sweep all pass).

### The Diver, rebuilt (your request)
- A rigged **Quaternius Universal Base Character** animated with the **Universal Animation Library** (both CC0): idle,
  walk, jog, jump (start, in the air, landing), talking idle. The base body is smoothed and loosened into a baggy
  **worn canvas suit** (woven texture, stains, stitched repair patches), with **leather gloves**, tall **leather boots with
  brass toe caps, brass bands and lead soles**, a **riveted brass corselet**, **lead weights** front and back, a belt and a knife.
- The **helmet is bespoke**: a round polished brass bonnet with a bolted front port, grilled side ports, an air valve and
  gooseneck, glass, **seawater inside**, rising bubbles, and **the fish swimming in it**, looking out of the front port.
  The helmet stays level while the body moves, like a real one sitting on its corselet.
- **It changes with the Portrait**, using the same numbers that paint it: **feathers** (Skyward) as a ruff and a plume,
  **iron** (Iron Tide) as riveted plates and rust on the brass, **moss** (the Grotto) as patches and verdigris, **salt**
  (the Deep, the Armada) as a white crust on the canvas, brass and lead. Suit, brass and fish colours come from the Portrait too.
- The boots stand exactly on the floor (a ground fit; the test for feet on the ground now checks the new Diver).
- Screenshots: `docs/shots/diver-front-side-back.png`, `diver-helmet.png`, `diver-portrait-looks.png`.
- **Still to do (overhaul §3):** the helmet and corselet are separate rigid parts; the overhaul asks for one
  coherent skinned model with no interpenetration, and a walk-cycle recording.

## NEXT (start here)

### Owner Playtest Feedback #3 (2026-11-29) — done (see the master checklist); notes kept below for reference
Saved verbatim in `docs/feedback.md`.
1. **Redesign the central plaza with intent** (it's prettier but chaotic). One clear main path from spawn (the Salt
   Steps) to the Lighthouse; the fountain as a framed centrepiece; symmetry or a deliberate composition; props grouped
   into purposeful vignettes (a market corner, a dock edge, a seating area), never scattered; clean open walking space;
   every district entrance clearly visible and framed. Remove the "random planks" (the benches as placed) and the "dark
   rectangular patches" (the fountain ring and paths: they're mis-rotated, and a bug stops most of them rendering).
   Judge it from the player's eye level, not just from above.
   - Technical note for the ring/paths bug: the merged mesh (colour `8e7f9c`) only appears when lifted about 20 cm, and
     even bright red with culling off it doesn't show at its real height (bounding sphere looked valid). Investigate the
     island slab/ground layering, or drop the ring/paths and design the floor pattern into the ground texture instead.
2. **Dialogue:** check *all* of Cass's text for male wording (the intro narration line was fixed in `chapter1.ts`
   line 45; re-check every scene, the 2D Nexus, lore and barks). Make the dialogue box finish the current line
   instantly on click/Space (then advance on the next press).
3. **Cass's redesign:** she's still the old blocky figure; build her (and Wren, then the Painter) on the Quaternius
   female base body with hair, outfit and materials per `docs/story.md` (voice sheets and look).

## Owner Playtest Feedback #2 / Overhaul #1 (2026-11-29): checklist

The top priority now (`docs/overhaul-1.md`; saved in `docs/feedback.md` and the prompt). Every item goes research →
design → real assets → honest player review with screenshots → done.

### 1. Research (docs/research/)
- [ ] tower-defense.md · [ ] launch-upgrade.md · [ ] flight-and-tanks.md · [ ] hubs.md · [ ] game-feel.md · [ ] dialogue.md

### 2. The Nexus: full redesign
- [ ] Rewrite docs/nexus-layout.md for the whole city (top-down map, districts, loops, shortcuts, sightlines, moods, landmarks)
- [x] Studio Row, the Market, the Harbour piers, the Archive Steps built with the new kits (first pass, this session)
- [ ] Rebuild the plaza core and the Lantern Quarter with the kits; dense dressing (clutter, signs, lights, plants, life)
- [ ] Doors: no gaps in frames; open doors lead into real interiors (shops, the Studio, the Archive, homes) or are boarded
- [ ] Smooth blended animation for the player and NPCs (no snapping or sliding)
- [ ] Ground: 25% less wet shine, keep puddle highlights
- [ ] Zero stuck spots after every change

### 3. Characters
- [ ] The Diver: one coherent rigged model, seated helmet and collar, no clipping; Portrait add-ons that never clip; front/side/back + walk recording
- [ ] Cassius Thorne → Cass Thorne (a woman); docs/story.md, all dialogue, the Ilse subplot
- [ ] Wren and Cass: distinctive gothic designs on the Quaternius base characters (hair, outfits, faces)
- [ ] All NPCs in one polished style

### 4. Skyward: Learn to Fly rebuild
- [x] 2.5D/3D presentation (sky, clouds, water, light, shadows), animated penguin, good craft models, particles
- [x] Smoothed controls with ramp-up and an assist; forgiving, readable physics; every upgrade visible
- [x] Camera always frames the craft; fix the stuck state
- [x] First-flight tutorial; a run summary that says what to upgrade next
- [x] Pip and Bramble's dialogue rewritten

### 5. Skyward: Tower Defense redesign
- [x] Shop info and range preview before buying; distinct readable towers; bestiary and next-wave preview
- [x] Escalating difficulty (new enemies per map, elites, bosses, Heroic/Iron); hero abilities, call-early bonus, fanfare, branching upgrades
- [x] A tutorial map

### 6. Iron Tide polish
- [ ] Bespoke Maus and better enemy tanks; better ground textures and an HDRI-style sky
- [ ] 3D instanced grass with wind that tanks flatten into tracks
- [ ] Destructible buildings (staged damage, rubble that stays)
- [x] Scope steady at every angle, above the horizon too; drop marks right uphill and downhill; zoom label fixed; tests fire shells through it (shots/irontide-scope.png)
- [ ] Slower, weightier planes; smoothed input; optional mouse-aim; auto-level; HUD
- [ ] Missiles: lock warning, working flares, no one-shot deaths, clear hit feedback

## NEEDS OWNER
- **Research sites are blocked, so the research protocol (`docs/research-protocol.md`) can't be followed yet.** This
  environment's network only allows the asset hosts. Every research page fails to load (tested 2026-11-29:
  gamedeveloper.com, gdcvault.com, en.wikipedia.org, reddit.com, threejs.org, developer.valvesoftware.com, pcgamer.com,
  vice.com, uxdesign.cc, medium.com, maddymakesgames.com, steamcommunity.com, web.archive.org, youtube.com, eurogamer.net,
  automaton-media.com, critpoints.net, aztez.com). I asked to add them to the environment's allowed hosts; the
  environment service rejected the change. **What I need:** in claude.ai's environment settings for this repository,
  either set network access to "unrestricted" for research sessions, or add at least: `www.gamedeveloper.com`,
  `gamedeveloper.com`, `gdcvault.com`, `www.gdcvault.com`, `media.gdcvault.com`, `en.wikipedia.org`, `www.reddit.com`,
  `old.reddit.com`, `threejs.org`, `discourse.threejs.org`, `developer.valvesoftware.com`, `maddymakesgames.com`,
  `www.pcgamer.com`, `automaton-media.com`, `www.vice.com`, `wireframe.raspberrypi.com`, `uxdesign.cc`, `medium.com`,
  `steamcommunity.com`, `web.archive.org`, `www.youtube.com`, `www.eurogamer.net`, `iwataasks.nintendo.com`,
  `www.gdconf.com`, `critpoints.net`, `aztez.com`, `eieio.games`, `www.fortressofdoors.com`, `blog.runevision.com`.
  Until then I'm doing the build work in overhaul-1.md that doesn't depend on new research, and I won't write
  research files from search snippets.
- ~~Poly Haven~~ and ~~Google Drive~~: now allowed and reachable (2026-11-29); used in the next asset passes.
- ~~Blender~~: solved; `pip install bpy` works (Blender 5.3 headless), so the CC0 penguin can be converted.

## Research and Batch 1 changes (2026-11-29)
- **Research Batch 1 done** under the research protocol, reading full sources (blocked ones listed): onboarding/UI,
  game feel, three.js performance, hub design, story/dialogue/romance. Summary and ranked changes:
  `docs/research/BATCH-1-SUMMARY.md`.
- **Implemented so far:** the permanent controls bar is gone; contextual hints appear only when needed and retire after
  you've done the thing twice (`engine/hints.ts`, unit-tested); lights are no longer created at runtime; point lights
  cut from 15 to 6.
- **Performance pass (measured with `renderer.info`, Medium quality, including the shadow pass):**

  | View | Draw calls before → after | Point lights |
  |---|---|---|
  | Lighthouse Plaza | 552 → 321 | 15 → 6 |
  | Studio Row | 328 → 124 | 15 → 6 |
  | The Market | 306 → 132 | 15 → 6 |

  How: one shared material per Quaternius/Kenney material (so pieces from different files merge), a city-wide merge of
  every static mesh by material signature once everything has loaded (895 meshes → 52), invisible hit-boxes for the
  fountain and the Studio so their meshes can merge, and the Diver's bolts, boots and helmet merged per bone (99 → about
  20 draw calls). The plaza is still over the 250 budget: the three old NPC figures and the glow sprites are what's
  left; the NPC redesign replaces the figures.
- **Cass Thorne** (was Cassius): name, pronouns, story bible and all dialogue updated; saves carry over.
- **Ground shine** down about 25% (puddles keep their highlights).
- **Next:** footsteps and landing dip for the Diver, district ambience,
  honest doors, dialogue unit tests and voice sheets, then the character redesigns (Diver as one skinned model, Wren and
  Cass on the Quaternius base bodies), then Batch 2 research (Learn to Fly, tower defense, time loops, idle).

### The plaza centre rebuild (in progress, 2026-11-29)
You asked why the centre still looks bad: it was still the original blocky code-built houses, flat floor and box people.
In progress: the west terrace rebuilt from the Quaternius village kit (done in source), real card-leaf trees in stone
planters, benches round the fountain, string lights across the square, Quaternius crates and barrels instead of the
black boxes, brighter castle arches, an iron balustrade along the open north shores, and a distant skyline of real
houses half under water. Still being fixed: the dark ring and paths round the fountain don't render yet, and two paths
point the wrong way. `play/` is the last fully tested build (the performance pass); the centre lands in it once its
screenshots and tests pass.

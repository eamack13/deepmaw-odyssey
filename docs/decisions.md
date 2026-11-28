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

21. **New save fields (`state.skyward`) don't bump the save version.** `migrate()` always fills missing fields from defaults, so older saves gain them automatically and nothing is lost. The version bumps only when a field changes meaning.
22. **Flight is an arcade glide model, not real aerodynamics.** The flight path turns toward the nose (faster with speed and wing), gravity trades height for speed, drag bleeds speed, and below your "lift speed" you sink. The first tuning let a single glider upgrade cruise for 100 seconds, so the sink rule was added. Measured distances: about 45 m on the first flight, 400 m after one level of everything, 1.4 km at level 2, 2.6 km at level 3 and 4.5 km at the maximum, over the Shallows.
23. **Pitch follows the pointer's height** relative to the plane, so trackpad players never need to hold or drag to steer. Holding the button burns rockets (holding is allowed; dragging is never required). Keys: ↑ ↓ / W S, Space, B.
24. **The metamorphosis advances every five upgrade levels** (30 levels in total → 6 stages: Fish, Downy Fish, Finwinged, Halfling, Nearly a Bird, Penguin). The penguin always keeps a small fish tail: the thing you keep from the water.
25. **The penguin is an original breed**, the "spray-browed tern-penguin": slate-blue, not black, with a cream belly, coral beak, white spray-mark, three-feather crest and fish tail. It is not Learn to Fly's or Kingdom Rush's penguin.
26. **The tower defense was built by a separate agent in its own folder** (`src/realms/skyward/defense/`), with a pure simulation and its own unit tests, then integrated by the lead. This follows the brief's one-agent-per-world approach.
27. **Skyward and the nests feed each other:**
    - Nests are scouted by flying 600 m and 1,200 m.
    - Launch sites 3–5 open by winning nests.
    - Tower parts float high over the far seas and unlock the Jelly Coil (3 parts), the Kelp Snare (6) and the Lighthouse Beam (10).
28. **The Lighthouse is visible from Skyward,** tiny on the horizon with its beam sweeping (the grandeur rule). In the Twilight night flight, its beam is the only way to see the rings.
29. **Lamps II and III use Skyward Light thresholds of 8 and 20.** Lamp II arrives after roughly 20–30 minutes of Skyward. Lamp III comes after seeing most of it. Kindling now works for any lamp from the Lamp Room door.

# Atmospheres

The transitions between atmospheres are the point of the game. Every world has a complete identity:
palette, light, music, sound, UI frame, type and voice. The jolt of contrast at each Seam is
deliberate: horror makes the penguins softer, and the penguins make the war colder.

**Rules that apply everywhere:**
- **Grandeur, done cheaply** (owner's addition):
  - every world has its signature dramatic light (god rays, glow, fog, additive bloom sprites, lightning, firelight, bioluminescence)
  - every world has a **sweeping Lighthouse beam** or a visible Lighthouse somewhere in the scene
  - every world has one scale-contrast shot (tiny player, enormous thing)
  - every world has one glimpse of somewhere not yet reachable
- **Pixel art only in the Undertow.** Everywhere else is smooth: painted vector shapes in 2D, low-poly with baked light in 3D.
- **Silence is an instrument.** Before every reveal or arrival the music drops out for one to three seconds.
- **The leitmotif** (eight notes that rise like a question and stop one step short of home) is in every world's music, arranged for that world.

| World | Palette | Light | Music | Sounds | UI frame | Type | Voice of the writing |
|---|---|---|---|---|---|---|---|
| **The Nexus** | bruise-violet night `#140d1f`, wet slate `#2a2f44`, candle amber `#ffb35a`, verdigris `#4f8a7d`, lighthouse white-gold `#fff1c8` | rain-slick reflections, candle windows that flicker, the dying Lighthouse beam that sweeps and stutters, lightning on the horizon | slow phrygian organ pads, a solo viola-like lead, the leitmotif half-heard; at 0 lamps almost silent, adding instruments with each lamp | rain on stone, distant bells, gulls that sound wrong, the Lighthouse's lamp ticking | thin brass filigree corners, black lacquer panels, a wax-seal accent | Cormorant Garamond (display), Rubik (UI) | gothic, dry, melancholy, funny at the edges; noir narration |
| **The Deep** | the original per-stage palettes: sunlit turquoise → coral pink → kelp gold → twilight blue → midnight black → ancient ember | god rays near the surface, darkness with light holes below, bioluminescent lures | the original generative score, per-stage moods; boss drums | the original synth effects | navy panels with pearl-gold, as originally made | Fraunces + Rubik | the original: clear, adventurous, a little ominous |
| **The Undertow** | 16-bit, 16–24 colours per dungeon: teal ruins, coral dungeon, kelp temple, abyss crypt | flat pixel light with dithered torch circles; the darkness is a dither pattern | chiptune square and triangle arrangements of the leitmotif, 4-channel feel | 8-bit-style blips and stairs jingles, synthesised | chunky pixel border, a hearts and keys HUD in the Zelda tradition | a pixel bitmap font (drawn in code) | terse, old-game cryptic ("IT'S DANGEROUS TO SWIM ALONE") |
| **Skyward** | cotton-candy sky `#bfe6ff`, cream clouds, butter yellow `#ffe27a`, penguin black and white, coral beaks; at the edges a faint wrong grey | bright, soft, bloom on everything; sunset streaks; night flights lit only by the Lighthouse beam | major-key, bouncy, a glockenspiel and ukulele feel, the leitmotif in a jaunty 6/8; almost too sweet; a single wrong note now and then | whooshes, flags flapping, penguin chirps, crowd "ooh"s | rounded, puffy, stitched like felt | Rubik, rounded and bold | relentlessly cheerful, with something slightly off ("Everyone is so happy here! Everyone!") |
| **Iron Tide** | mud `#4a3b2a`, rust `#8a4a26`, gunmetal `#3b4148`, smoke grey, signal red sparingly; no insignia ever | low overcast, smoke columns, muzzle flashes, burning wrecks for firelight, a pale Lighthouse beam crossing the cloud ceiling | low brass, timpani, distorted bass; the leitmotif as a marching cadence in minor | engines, treads, ricochets, the slosh of water in the cockpit, radio static | riveted steel plates, stencilled labels, a gauge-style HUD | IBM Plex Mono (stencil-like HUD), Rubik | clipped, military, grim humour; the crews are sea creatures and take it very seriously |
| **The Still Grotto** | deep teal `#0e3a3a`, moss `#6aa85a`, bioluminescent cyan `#7fffe0`, warm pearl `#fff4d6` | soft glow from every living thing, drifting motes, no hard shadows; the Lighthouse seen far above through a hole in the cave roof | slow lydian music box and soft pads, water drips as rhythm; the leitmotif as a lullaby | drips, chimes, a slow heartbeat when sleeping, the pearl "tink" | rounded stone tablets with moss on the edges | Fraunces italic, Rubik | quiet, kind, a little sleepy; the Gardener speaks in riddles |
| **The Grey Armada** | sea grey `#5a646e`, storm `#2c333b`, foam white, a faded naval blue, brass; mournful red for losses | overcast with shafts of light breaking through, searchlights at night, ghost-ship lanterns, flak bursts | dorian strings and low horns, epic and mournful, choir pads; the leitmotif as a hymn | waves, hull groans, bells, distant guns, gulls | weathered brass and canvas, flag pennants | Cormorant Garamond, Rubik | elegiac and epic; Captain Harrow's formal, grieving voice |
| **The Small World** | starry ink `#0b1230`, tiny bright continents in pastel, ocean blue, the flower's red | a big starry sky, sunlight sweeping across the globe as it turns, the Lighthouse a tiny star on the horizon of the planet | lydian celesta and harp, wistful waltz; the leitmotif played slowly, like a lullaby someone half-remembers | wind, a tiny world humming, plane engines like insects | watercolour paper with hand-drawn edges | Fraunces italic | whimsical and wistful, *Little Prince* tone |
| **Eras (the past)** | each place in gold: warm sepia highlights, saturated living colour | golden hour all the time, dust motes, full sunlight above water | the same world's theme in major, busier, with a crowd | bustle, voices, life | the world's frame, gilded | the world's | nostalgic, alive, slightly unreal |
| **The Reveal / login** | black, phosphor green-white `#cfe9d8`, a single red cursor | none, then a CRT glow | silence, then a single low drone | a single key-click per typed letter | none | IBM Plex Mono | cold, terse, wrong |

## The Seams between atmospheres (rebuilt for Owner Playtest Feedback #1, item 4)

Every crossing is a moment, not a cut, and every one says something about the place you're entering. Three things are
the same in all of them, so you always know it is **you** crossing:
- **Your silhouette holds** in the middle of the screen, rim-lit in the new world's colour, while the world changes
  around it. Near the heart of the crossing it **shudders**, then a **flash and rings** hit (Majora's Mask style) and it
  **transforms** into the form you take in the new world.
- **Sound:** a low chord and a filtered rush swell from the start; at the transformation a bright hit and a falling
  tone; then the leitmotif in the new world's arrangement.
- **The Portrait flickers** once, above the silhouette.
- Leaving a 3D world, only the world itself breaks (not the HUD).

| Crossing | Seam | What happens (lore) | You become |
|---|---|---|---|
| The Deep → the Reveal | **the shattering** | the Leviathan dies, the glass cracks across the screen, the music dies, silence, then the login | (the login) |
| the Reveal → the Nexus (first time) | **the fold**, ocean page | a painted 2D sea tips back like a page, its far edge coming apart into sparks, and the 3D drowned city is underneath; a crane shot over the district | fish → **the Diver** |
| the Nexus → the Deep (Tide Gate) | **the Drowning** | the sea rises up the screen and swallows the plaza; under the waterline the city wavers and gives way to the Deep; bubbles | the Diver → **the fish** |
| the Deep → the Nexus (surfacing) | **the fold** | the Deep's own picture folds back and away into the 3D city | fish → **the Diver** |
| the Nexus → Skyward (Sky Stair) | **the Tear** | the rain freezes mid-air, the city tears like paper along a ragged line and the halves pull apart onto sunlight; the frozen rain turns to golden motes | the Diver → **the fish in a paper plane** |
| Skyward → the Nexus | **the Crumple** | the bright page creases, balls up and drops away into the rain | paper plane → **the Diver** |
| the Nexus → Iron Tide (Iron Gate) | **Riveting** | rusted iron shutters slam shut over the city with a shower of sparks, then grind open onto the mud | the Diver → **the tank** |
| Iron Tide → the Nexus | **Unbolting** | the battlefield is plated over, then the plates fall away one by one onto the city | tank → **the Diver** |
| the Nexus → the Grotto (the Well) | **the Melt** | the city runs down the screen in columns like wax; the Grotto's bioluminescence comes up behind | the Diver → **the small soft-shelled one** |
| the Grotto → the Nexus | **the Bloom** | light rises out of the Well and opens the city around you | shell → **the Diver** |
| the Deep ↔ the Undertow | **pixel seam** (future) | dithering and mosaic down to 16-bit, then the top-down flip | — |
| any → the Refraction | **prismatic split** (future) | the screen separates into colour bands, then reassembles | — |

The code: `src/engine/seam.ts` (the crossings) and `src/engine/forms.ts` (the silhouettes).

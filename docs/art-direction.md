# Art direction

**Goal:** nothing on screen should read as an AI prototype made of circles, boxes, flat colours and default UI.
Primitive shapes exist only as invisible collision and gameplay volumes. Everything the player sees is authored to
one visual language.

**One sentence:** *a gothic-surreal drowned city painted in wet black stone, oxidised brass and candlelight, lit by
a dying lighthouse; each world beyond it is the same craft in a different emotional key.*

- **3D (the Nexus and 3D worlds):** original stylised low-poly. Flat-shaded facets, vertex colour plus small
  hand-made canvas textures, baked or faked lighting, a few strong light sources.
- **2D (the Deep, Skyward, UI):** original illustrated vector and painterly art. Layered shapes with gradients,
  rim light, texture strokes; never a bare circle where a shape could carry character.
- **Pixel art only in the Undertow.**
- No copied assets, and no recognisable characters or designs from other games.

---

## 1. Palettes per world

Each world has 5 core colours plus one accent. The accent should cover less than 5% of the screen.

| World | Deep shadow | Body | Mid | Light | Highlight | Accent |
|---|---|---|---|---|---|---|
| **The Nexus** | `#0d0a14` night ink | `#1e1a2a` wet black stone | `#3a3446` slate | `#6a6470` rain grey | `#fff1c8` lighthouse white-gold | `#ffb35a` candle amber; `#4f8a7d` verdigris (secondary) |
| **The Deep** | per stage, from the original Deepmaw palettes | | | | | relic gold `#ffcf6a` |
| **Skyward** | `#34475c` penguin slate | `#8fd0ff` sky | `#bfe6ff` haze | `#fffaf0` cloud cream | `#fff3c0` sun | `#ff8a5c` coral; a faint wrong grey `#78787f` at the edges |
| **Iron Tide** | `#1a1410` | `#4a3b2a` mud | `#3b4148` gunmetal | `#8a4a26` rust | `#d8d0c0` smoke | `#c83a2a` signal red (sparingly; never insignia) |
| **The Grotto** | `#061a18` | `#0e3a3a` deep teal | `#2f5f48` moss | `#6aa85a` lichen | `#fff4d6` pearl | `#7fffe0` bioluminescence |
| **The Grey Armada** | `#1a1f26` | `#2c333b` storm | `#5a646e` sea grey | `#c8ccd0` foam | `#f4f2ea` searchlight | `#7a1f2a` mourning red |
| **The Small World** | `#0b1230` starry ink | `#3a3f8a` dusk | `#4a8adf` ocean | `#6ac86a` land | `#ffe8a8` starlight | `#ff5a6a` the flower |
| **Eras (the past)** | each world's palette shifted warm: shadows toward umber, highlights to gold `#ffd890` | | | | | |

**Rule:** the Nexus at 0 lamps is nearly monochrome violet-black. Each lamp lit restores colour: more amber windows,
verdigris on the roofs, warmer sky. The palette itself is a progress bar.

---

## 2. Shape and silhouette rules

- **Silhouette first.** Every character, landmark and interactive object must be recognisable as a black shape at
  64 px tall. Check it by filling with black in a screenshot.
- **The Nexus speaks in verticals:** tall narrow gables, pointed arches, spires, lancet windows, leaning chimneys.
  Everything is slightly crooked (1–4°): drowned buildings settle.
- **Water at the base of everything:** every building meets water or wet stone with a darker band (a waterline mark).
  Doors carry painted water-level notches.
- **Scale contrast:** the Lighthouse is at least 12× the Diver's height, and is visible from every area of the slice.
- **Characters:** a distinct outer shape plus one bright accent each.

  | Character | Defining shape | Accent |
  |---|---|---|
  | Wren | narrow long coat, short shoulder cape, a blunt black bob with a fringe, the lantern held low | lantern amber |
  | the Painter | tall, with a wide flat-brimmed hat; the coat flares; the face is a smear of paint | the brush |
  | Mother Brine | a stout pyramid of shawls, with Mortimer the crab on one shoulder | — |
  | Cass Thorne | tall and sharp, a long wine scarf trailing, her polished helmet under one arm, a white streak in jaw-length black hair | — |
  | the Diver | a round glass helmet (the readable "head"), a heavy collar ring, boots | the air tank on the back |

- **Props** use the same three shapes everywhere: the pointed arch, the riveted ring, the hanging lantern. Repetition makes it a place.
- **Avoid:** perfect spheres, unbevelled cubes, symmetrical blobs, and labels doing a silhouette's job.

## 3. Materials

| Material | Look (stylised) | How (cheap) |
|---|---|---|
| Wet black stone | near-black blue-violet with lighter top edges; reflective sheen in puddles | vertex colour gradient, high specular or low roughness, a canvas noise texture; puddles are dark mirror decals with ripple rings |
| Cobblestone | rounded dark stones, mortar in slate, rain sheen | 256–512 px canvas texture (generated once), normal-ish shading by drawing a highlight on each cobble's top |
| Oxidised brass | ochre-gold with verdigris in the crevices | two-tone vertex colours: brass `#b8913a`, patina `#4f8a7d` on downward-facing faces |
| Salt-stained wood | grey-brown planks with white salt crust near the waterline | canvas plank texture with a white gradient at the bottom |
| Seaweed | hanging strands at waterlines, swaying | thin alpha strips, animated in the vertex shader or by CPU sway |
| Candle wax | cream drips on ledges, warm subsurface glow | small emissive meshes plus an additive glow sprite |
| Cracked stained glass | jewel tones in lead lines, some panes missing | an emissive canvas texture on window quads; broken panes are dark |
| Fog | low, banded, violet-grey; thicker over water | scene fog plus 2–4 large soft billboard planes drifting |
| Rain | thin bright streaks, splashes on puddles | one Points/LineSegments buffer recycled; splash sprites on the ground |
| Paper (Skyward) | cream with ink writing, torn edges | canvas texture |

## 4. Lighting

- **Key light: the Lighthouse beam**, a rotating additive cone mesh. Where it sweeps, a moving pool of light crosses the
  plaza. It stutters at 0 lamps and grows steadier with each lamp lit.
- **Fill:** dim violet hemisphere light (sky) against near-black ground.
- **Practicals:** candle windows (emissive), lanterns (emissive plus glow sprite plus a small point light on High only),
  lamp posts.
- **Weather light:** lightning flashes the whole sky and fog for 0.1–0.2 s every 8–20 s, followed by thunder.
- **No real-time shadows on Low.** Medium: one shadow-casting light (the beam's moon fill). High: soft shadows for the
  Diver and the characters only. Contact shadows are blob decals under everyone, always.
- **Bloom** is faked with additive sprites around emissives, never full-screen post-processing on Low or Medium.
- **Colour grading per world** comes from fog colour plus hemisphere colours, not shaders.

## 5. UI style

- **The Nexus frame:** black lacquer panels (`rgba(14,10,22,0.92)`), thin oxidised-brass borders with corner brackets
  and small rivets, an optional wax-seal accent for important choices. Panels are slightly inset with a 1 px inner highlight.
- **Skyward frame:** cream felt-stitched cards with a slate ink border, rounded corners, a coral primary button.
- **Buttons:** primary is filled (candle amber in the Nexus, butter yellow in Skyward); secondary is outlined brass. Never
  rely on colour alone: primary also has a heavier weight and a small glyph.
- **Dialogue:** the speaker's painted bust on the left, the name in their colour, a typewriter line, and numbered choices
  as brass-edged plaques.
- **Diegetic where possible:** the fourteen-lamp ring is the progress HUD, and quest hints are chalk marks and lit windows.

## 6. Typography

| Role | Typeface | Use |
|---|---|---|
| Display (Nexus, titles, names) | **Cormorant Garamond** 500/700 | chapter cards, place names, character names |
| Story narration | Cormorant Garamond 500 italic | narrator lines |
| UI body and dialogue | **Rubik** 500/600 | buttons, character speech, menus (readability) |
| Deep and Skyward display | **Fraunces** 800 | the original Deepmaw's voice; Skyward titles |
| Terminal and lore IDs | **IBM Plex Mono** 400/600 | the login, `LOG-0001`, system hints |

All fonts are bundled (OFL), never fetched. Minimum on-screen size is 13 px (virtual) for body text and 11 px for labels.
Contrast is at least 4.5:1 against the panel.

## 7. Animation and VFX rules

- **Everything breathes:** idle characters sway or blink (blink every 3–6 s), lanterns swing on their hooks, signs swing,
  seaweed sways, candle flames flicker (two sines, never random noise per frame).
- **Water:** ripple rings in puddles where rain lands; slow waves at the edges; reflections stretch vertically.
- **The beam** rotates continuously (about 12 s per turn). Its stutter at 0 lamps is a pattern, not noise.
- **Mist** drifts horizontally at 2–6 units per second in 2–4 layers.
- **Seams:** every transition has a shape (ink bleed, glass crack, the 2D→3D fold, the pixel seam) and the Portrait
  flickers once in the middle.
- **Feedback:** every interaction gets motion plus sound: a door creaks open, a choice plaque presses in, a lamp blooms.
- **Budgets:**
  - Low: at most 400 rain drops, 2 fog planes, no point lights
  - Medium: 900 drops, 3 fog planes, 2 point lights
  - High: 1500 drops, 4 fog planes, 6 point lights
  - Target 60 fps, never below 45, on an integrated-GPU MacBook.

## 8. Reusable asset kits (build once, reuse everywhere)

All made in code (procedural low-poly plus canvas textures) unless verified CC0 assets are added later (see `docs/asset-plan.md`).

| Kit | Pieces | First used in |
|---|---|---|
| **Drowned Facade Kit** | wall segment (3 widths), gable roof, spire, lancet window (lit or dark), arched door, waterline band, balcony, chimney | the Nexus plaza |
| **Lighthouse Kit** | tapered stone tower sections, brass gallery ring with railings, lantern room with 14 lamps, the beam cone, the door arch | the Lighthouse |
| **Street Kit** | lamp post (lit or unlit), hanging sign, bollard, mooring post, railing, steps, bridge plank | the plaza edges |
| **Ground Kit** | cobblestone tile, flagstone tile, puddle decal, water plane with an edge foam strip, kelp clump | the plaza floor |
| **Clutter Kit** | crate, barrel, rope coil, lantern, candle cluster, bottle, chain | dressing |
| **Studio Kit** | crooked house shell, red door, north skylight, easel, canvas stack, paint pots, sheet-covered portrait | the Painter's Studio |
| **Character Kit** | shared rig (hips, spine, head, arms; low-poly), coat and cape shells, hats, lanterns, the Diver suit and helmet | Wren, the Painter, the Diver |
| **Weather Kit** | rain buffer, splash sprites, fog planes, lightning flash, mist cards | every outdoor scene |
| **UI Kit** | lacquer panel, brass frame, button plaque, dialogue bust frame, title card, lamp ring | every screen |
| **Portrait Kit** | ornate frame (carved, gilt), canvas with brushwork, the trait layers | the Studio, the menu, Seams |

**Process rule:** a kit piece counts as done only when it is visible in the running game and checked in a screenshot.

# OVERHAUL #1 — Owner Playtest Feedback #2 (2026-11-29)

This is the top priority. It overrides the old milestone order until it's done. Also save this file's contents as "Owner Playtest Feedback #2" at the end of DEEPMAW_ODYSSEY_PROMPT.md and in docs/feedback.md, and turn every item into a checklist in docs/progress.md.

## 0. The core problem, and the new standard

The owner's verdict: **the game is ugly and janky, and because it looks janky it *feels* janky.** Almost everything needs a near-complete visual and feel overhaul using the new assets (docs/asset-list-200.md). The Market is the one section that is starting to look right; that's the minimum bar, and everything must go well beyond it.

**From now on, do it right the first time, so the owner doesn't have to send it back.** For every feature:
1. **Research** what makes that genre great (section 1) and write the findings down.
2. **Design** it on paper (docs/), with the player's first 5 minutes, the core loop and how it is taught.
3. **Build** it with real assets, real animation and real feedback (sound, particles, camera).
4. **Review it honestly as a player.** Take screenshots and short recordings, and compare them against a reference game. List what still looks or feels cheap, and fix it.
5. Only then mark it done.

Never ship placeholder shapes, sliding or popping animations, clipping parts, untaught mechanics, or unexplained UI.

## 1. Research first (use web search; write docs/research/<genre>.md for each)

Do real research before redesigning: developer postmortems, GDC talks, design articles, and player discussions on gaming forums (Reddit r/gamedesign, r/towerdefense, r/truegaming, Steam reviews, etc.). For each genre, summarise **what makes it engaging, what makes it fail, and the concrete rules we will adopt**, in our own words. Take ideas and principles, never copied content or IP.

- **Tower defense** (Kingdom Rush, Bloons TD 6, Plants vs. Zombies, Defense Grid):
  - readable towers
  - preview before buying
  - enemy variety that demands different answers
  - the difficulty curve
  - hero units
  - upgrade paths
  - wave previews
  - pacing and the "one more level" pull
- **Launch / upgrade games** (Learn to Fly 1–3, Burrito Bison, Toss the Turtle):
  - why each run feels like progress
  - readable physics
  - the satisfying upgrade loop
  - the camera
  - teaching through play
- **Arcade flight and tank combat** (War Thunder arcade, World of Tanks, Wings of Glory-style biplane games):
  - forgiving but weighty flight
  - aim assists
  - readable damage
  - destructible environments
- **Hubs and level design** (Hypixel SkyBlock hub, WoW capital cities, Zelda towns, Dark Souls' Firelink, Hollow Knight's Dirtmouth):
  - landmarks
  - sightlines
  - districts
  - paths that loop back
  - how a hub teaches without signs
- **Game feel / juice** (Vlambeer's "The Art of Screenshake", Steve Swink's *Game Feel*): responsive input, animation easing, feedback.
- **Writing for game dialogue:**
  - short, specific and characterful lines
  - subtext
  - every line either reveals character or moves the story
  - avoid generic "AI-sounding" prose

## 2. THE NEXUS: full redesign (it has roughly one good section)

1. **Redesign the whole city layout**, not just one district at a time. Rewrite docs/nexus-layout.md with:
   - a top-down map
   - districts around the Lighthouse (Lighthouse Plaza, the Market, Studio Row, the Harbour and piers, the Archive Steps, the canals and bridges, the portal gates)
   - main loops and shortcuts
   - sightlines to the Lighthouse from everywhere
   - each district's mood and landmark (the golden dinosaur fountain is one)
   
   It must flow seamlessly: no dead ends, no awkward corridors, no empty plazas.
2. **Rebuild it with the new kits** (Quaternius Medieval Village, Fantasy Props, Castle Kit, nature, Pirate Kit docks), dressed densely and believably: lived-in, with clutter, signs, lights, plants and life.
3. **Doors:**
   - Fix every gap in door frames.
   - Doors either open into real interiors you can enter (shops, the Studio, the Archive, homes), or are clearly closed and boarded.
   - Never an open doorway you can't walk through.
4. **Animations:** smooth and blended (crossfade between idle, walk and run, foot planting, no snapping or sliding), for the player and the NPCs.
5. **Ground:** the stone and cobbles look good, but reduce the wet shine by about 25% (raise roughness and lower specular/clearcoat), keeping some puddle highlights.
6. **Keep zero stuck spots.** Run the collision sweep test after every change.

## 3. CHARACTERS: redesign

- **The Diver (player):** the parts currently clip through each other (the helmet, collar and body don't flow).
  - Rebuild it as one coherent rigged model with skinned parts that move together, a properly seated helmet and collar, no interpenetration, and smooth animation.
  - Keep the Portrait-driven variations (feathers, iron, moss, salt) as clean add-ons that never clip.
  - Show front, side and back screenshots, plus a walk-cycle recording.
- **The two love interests are both women.** Wren Vane stays. **Cassius Thorne becomes a woman**, keeping the rival-diver role, arc, secret and voice. Choose a fitting name, for example "Cass Thorne".
  - Update docs/story.md, all dialogue, and the Ilse subplot (Ilse's romance becomes with Cass, or adjust as fits the story).
  - Give both distinctive, attractive, tasteful character designs (stylised, gothic, memorable silhouettes, expressive faces and hair, good outfits) built from the Quaternius base characters, plus custom hair, outfits and materials.
- **All NPCs:** a consistent, polished style, no primitive shapes.

## 4. SKYWARD — Learn to Fly: rebuild (currently unplayable because it's so ugly)

- **Visuals:** a complete overhaul to a beautiful 2.5D or 3D presentation, with:
  - depth, lighting, shading, shadows, clouds, real water and sky
  - a proper animated penguin (the OpenGameArt CC0 penguins, converted with Blender headless via `pip install bpy`)
  - good-looking craft models
  - particles and juice
- **Controls:** the arrow keys are far too sensitive. Add smoothing and ramp-up on input, a lower turn rate, and optional "assist" behaviour.
- **Physics:** stalling happens too easily and doesn't make sense. Retune it so flight is readable and forgiving:
  - gentle stall warnings
  - easy recovery
  - an obvious relationship between angle and speed
  - every upgrade has a visible effect
- **Bugs:** after launch the craft can get stuck and disappear off camera. Fix the camera to always frame the craft, and fix the stuck state.
- **Teaching:** a short, playable tutorial on the first flight, with on-screen hints for each control and mechanic, and a run summary that explains what to upgrade next.
- **Dialogue:** Pip and Bramble's lines currently read as generic AI slop. Rewrite them with the docs/research/dialogue.md rules:
  - specific, funny and warm
  - consistent with docs/story.md and the world bible
  - short exchanges with real subtext
  
  Story and dialogue are a key part of this game: treat every line as important.

## 5. SKYWARD — Tower Defense: redesign from the research

The current version is generic, bland, unclear and never gets hard. Redesign it using docs/research/tower-defense.md:
- **Know before you buy:** hovering or tapping a tower in the shop shows what it does, its damage, range, rate and specialty, its upgrade path, and a range preview on the map before placing.
- **Distinct, readable towers** with great sprites/models, animations, and clear projectiles and effects. Each one answers a different problem: armoured, flying, fast, swarm, shielded, boss.
- **Readable enemies:**
  - a bestiary entry the first time each appears
  - a "next wave" preview
  - visual tells for traits (armour, flying, speed)
- **Escalating difficulty** that actually gets hard: new enemy types each map, elite waves, bosses, Heroic and Iron challenge modes.
- **Exciting:**
  - hero abilities on cooldown
  - a call-early bonus
  - satisfying hit feedback
  - wave-clear fanfare
  - stars
  - meaningful upgrade choices (branching specialisations)
- **Intuitive:** a tutorial map that teaches placing, upgrading, selling and hero use. No guessing.

## 6. IRON TIDE: polish and fixes (it's getting better; the trees are good)

- **Assets:** a better Maus (bespoke, detailed, PBR materials, no box-tank look) and better enemy tanks, plus Poly Haven/ambientCG textures for ground, rock and mud, and an HDRI sky.
- **Grass:** replace the flat grass texture with real 3D instanced grass (blades/clumps with wind sway) that gets crushed and flattened where tanks drive, leaving visible tracks.
- **Destructible buildings:** buildings take damage and collapse when shot (staged damage into debris and rubble, dust, physics chunks), and the rubble stays as cover and terrain.
- **Scope:** fix the scope errors. The reticle, zoom, range and drop marks must be stable at every angle, including above the horizon. Add an automated test.
- **Planes: slow them down and make them more realistic.**
  - Lower top speed and turn/roll rates, and add inertia. They're currently far too agile.
  - Add smoothed keyboard input with ramp-up so the arrow keys aren't twitchy.
  - Add an optional mouse-aim flight mode (the plane follows the cursor, War Thunder arcade style). Keep it fully trackpad-friendly.
  - Make flight forgiving: auto-level when there's no input, stall recovery, a clear horizon and speed/altitude HUD.
- **Rockets/missiles:** they currently kill the player instantly. Rebalance damage:
  - the player gets a missile-lock warning, time to react, and flares that actually work
  - no one-shot deaths from full health
  - clear feedback about what hit you
- Polish the plane until a newcomer can take off, fly, bomb, dogfight and land in their first minute.

## 7. Then continue the original plan, at the new standard

When sections 2–6 are done (each with honest screenshots and recordings in docs/progress.md), resume the original milestones and the 200-asset list at this same quality bar. Every new world, mode and feature follows section 0: research → design → real assets → player review → done.

**Commit and push after every completed item. Keep docs/progress.md current in plain English.**

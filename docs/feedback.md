# Owner feedback

## Owner Playtest Feedback #1

OWNER PLAYTEST FEEDBACK — 2026-11-28. Top priority. First, save this entire message verbatim as a new section "Owner Playtest Feedback #1" at the end of DEEPMAW_ODYSSEY_PROMPT.md and in docs/feedback.md, and add every item below to docs/progress.md as a checklist. Fix these before building any new content. Nothing is done until it is tested AND visible in a checked screenshot.

## 1. IRON TIDE: rebuild it properly (currently not acceptable)
Physics and collision (use a real physics library from npm, e.g. Rapier (@dimforge/rapier3d-compat) or cannon-es. Don't hand-roll it):
- Solid collision everywhere: tanks cannot drive through walls, buildings, rocks or each other. Shells cannot pass through walls; they hit, explode or ricochet.
- Real gravity and ballistics: shells drop over distance and have travel time; tanks have mass, suspension, climb and slide on slopes, and can tip.
- Mines: the player and enemies can lay mines.
- Flares: tanks can fire flares to decoy enemy planes and missiles.

Aiming and camera:
- Aiming must work everywhere, including above the horizon. The current behaviour (camera/turret glitching when the cursor goes above the horizon) must be gone.
- Add a War Thunder-style sniper/scope mode (e.g. Shift or right-click optional, plus an on-screen button for trackpad) with a range finder and gravity-drop markings so I can aim high for long shots.
- The camera can be rotated freely (arrow keys and/or drag), and it never clips through terrain.

Driving: it currently doesn't work well. Rebuild it to feel weighty and controllable (W/S throttle, A/D steer, with real momentum, braking and turning).

The plane (full 3D flight, not 2D):
- Full pitch, roll and yaw. I must be able to climb miles above the battlefield and dive back down.
- The camera can look up and down and around while flying.
- Guns, missiles and bombs. Bombs inherit the plane's forward speed and fall in an arc (not straight down). Show a bomb-impact predictor (a CCIP-style marker on the ground) so I can see where they will land.
- AI enemy planes: real dogfights (Snoopy vs the Red Baron feel), with lead indicators for guns.
- While I'm flying, my tank must NOT die and restart the game: either the tank is protected/parked safely, or if it is destroyed, the plane can still fly and land, with a clear, fair rule. No soft resets.

The battlefield:
- Enormous maps (kilometres across): hills, mountains, valleys, rivers, forests, villages, roads, ruins. Not a grey blob with sticks.
- Use realistic CC0 textures and models from the allowed sites (grass, dirt, mud, rock, cliffs, trees, buildings, tank-scale props) for a grounded, War Thunder / World of Tanks look: terrain texture blending, normal maps, good lighting, shadows, fog, atmospheric haze, dust, smoke, muzzle flash, explosions and debris.
- Aim for "as realistic as possible" but NO ray tracing. It must still run smoothly on my MacBook: use LOD, instancing for trees and grass, and the quality settings.
- Flesh out the whole mode: objectives, varied missions, enemy tactics, progression. Make it a game worth playing on its own.

## 2. THE NEXUS: zero soft-locks, solid ground
- Feet must stand ON the ground, never sink into it. Fix the character's height and ground snapping.
- Measure the player's collision capsule. Make every gap the player shouldn't enter physically impossible to enter: behind barrels, between doorways and walls, between decorations, cracks between meshes. Add invisible collision barriers wherever needed. Designed paths, jumps and secret spots stay open; everything else is sealed.
- Never fall through the floor, never get stuck. Add an automatic "unstuck" safety net (if stuck or falling out of bounds, return to the last safe spot) AND write an automated test that sweeps the map (a bot jumping and walking into every edge and corner) to find stuck spots, and fix every one it finds.

## 3. SKYWARD (Learn to Fly): full visual overhaul
- It currently looks flat and amateur: no depth, shading or shadows. Rebuild the visuals with depth: parallax layers, real lighting and shading, shadows, clouds, water with reflections and foam, and atmosphere. Consider making it 2.5D (3D-rendered with side-on gameplay) if that's the best way to get depth.
- Use a proper CC0 penguin model (or a much better authored one) with animation, and quality CC0 assets for the cliffs, ramp, sea, islands, birds and props. It must look like a real, polished game.

## 4. TRANSITIONS: every crossing between worlds must be a dramatic moment
- Every move between worlds and dimensions (2D↔3D, Deep → Nexus, Nexus → Skyward, Nexus → Iron Tide, Nexus → Grotto, and all returns) gets a strong, distinct, lore-meaningful transition, in the spirit of Majora's Mask mask transformations and the screen-shattering Reveal: the screen cracks, folds, melts or tears, the character visibly transforms, sound and music swell.
- The player must always clearly see that they are the SAME character crossing over (for example, the Diver's silhouette holding through the transition while the world rebuilds around them, and the Portrait flickering).
- Right now some crossings have no real transition. Fix that, and document each transition in docs/atmospheres.md.

## 5. QUALITY BAR (applies to everything from now on)
- Nothing may look like a programmer prototype (plain shapes, flat colours, default UI). Use CC0 assets (recoloured to our palette) plus proper authored and procedural art everywhere.
- Every mode must be robust: no clipping, no passing through solid objects, no soft-locks, no game-restarting bugs. Add automated tests for collision, stuck-spots and every bug above so they can't come back.
- Before saying a milestone is done, play it via the bots, look at the screenshots honestly, and compare them against this feedback.

Work in this order: (1) Nexus collision and soft-locks, (2) transitions, (3) Iron Tide rebuild, (4) Skyward visual overhaul. Commit and push to main after each, and update docs/progress.md in plain English.

TWO MORE URGENT ITEMS from the owner (add to docs/feedback.md and the checklist):

1. CAMERA PITCH IN ALL 3D AREAS: I can't tilt the camera up. I can't even see the top of the Lighthouse or its beam, which is the centerpiece of the game. Let me look up and down freely: Up/Down arrow keys tilt, Left/Right rotate, plus optional click-drag, and a zoom in/out. Allow looking high enough to see the whole Lighthouse, the beam sweeping the sky and the skyline. The camera must never clip into walls (pull in when blocked). Test it with screenshots looking straight up at the Lighthouse beam.

2. FAR MORE ASSETS, EVERYWHERE: the game still looks bare and ugly. Do a big asset pass across the Nexus, Skyward, Iron Tide and the Grotto. Pull many more CC0 models and textures from the allowed sites (Kenney, ambientCG, Quaternius via itch where possible, OpenGameArt CC0 only):
   - buildings and facades, props, furniture, crates and barrels, market stalls, signs, statues
   - plants, trees, grass, rocks and cliffs, water details, birds and fish
   - vehicles, debris, lights and lanterns
   Recolor them to our palette, and kit-bash and vary them so nothing looks repeated. Dense, lived-in, detailed scenes, not empty plazas. Use instancing and LOD so it stays smooth on a MacBook. The size budget can grow (up to hundreds of MB is fine). Log every asset in docs/assets.md. Before/after screenshots for every area.

Do the camera fix first (quick), then the asset pass alongside the earlier feedback items.

---

# Owner Playtest Feedback #2 (2026-11-29)

(Saved verbatim from docs/overhaul-1.md.)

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

---

# Owner Playtest Feedback #3 (2026-11-29)

- The new plaza is better-looking but chaotic, with no flow: random planks scattered on the ground, dark rectangular
  patches, props placed at random, string lights crossing at odd angles. It reads as assets stuck together.
- Redesign the central plaza with intent: one clear main path from spawn to the Lighthouse, the fountain as a framed
  centrepiece, symmetry or deliberate composition, props grouped into purposeful vignettes (a market corner, a dock
  edge, a seating area) instead of scattered, clean open walking space, and every district entrance clearly visible
  and framed. Remove the random planks and patches. Check it from the player's eye level, not just from above.
- Dialogue bug: the intro still says "A man in a silver-black diving suit". Cass is now a woman; fix all of her text.
  Also, the dialogue box types out too slowly; let a click/space finish the line instantly.
- Cass is still the old blocky figure; she needs her redesign.

# Owner Playtest Feedback #4 (2026-11-29)

Saved verbatim; every item is in the master checklist in `docs/progress.md`.

The lantern shrine area (by the blue portal and the well) still looks bad:
1. The shrine is a plain black box with a lamp post jammed into it. Replace it with a proper carved stone shrine (plinth, niche, offering ledge, candles, a note pinned under glass) built from kit pieces and props; the lamp post stands on its own base.
2. The big building on the left is a flat dark wall. Give every large facade real detail: trim, cornices, pilasters, window frames, doors, ivy, grime and moss, texture variation, depth. No large flat untextured surfaces anywhere in the city.
3. The ground is a huge empty cobble expanse. Break it up: curbs, steps, drains, gutters, worn paths, puddles with edges, border stones, benches and planters placed with purpose. Keep clear walking routes.
4. Remove stray floating or dropped objects (the dark lump in front of the player). Every prop sits correctly on the ground.
5. Fix hard black angular shadow shapes; soften shadows and make sure they match real objects.
6. Background buildings must not look like flat cutouts: add depth, rooflines, lit windows, layering.
7. The blue portal needs a dramatic frame and approach (an arch, steps, lights, a sign of where it leads).

Then do a city-wide pass: walk every district at eye level, screenshot each one, and fix anything that looks like a placeholder or random clutter, at the quality bar of docs/overhaul-1.md.

# Owner feedback #5 (from chat, December 2026)

Said in chat rather than in a playtest list; every item is in the master checklist in `docs/progress.md`.

- "Especially keep getting more assets and make the game look less buggy. It's really janky in many places."
- "Especially improve the assets of the games that just use Claude assets. Like the learn to fly. And the bloons."
  (Skyward's flying and its tower defense: replace shapes made in code with real models and textures.)
- "Just make the whole thing 100% improved": existing parts need enhancing, and there are new parts and assets to add.
- The main centre of the Nexus "needs to look the absolute best".
- Keep going from one part to the next until the whole game is finished.
- Push to GitHub every five minutes while working.
- Use the polish notes (`docs/polish-notes.md`) as each area is reached.

# Owner feedback #6 (from chat, 2026-12-30)

**Order set by the owner: Iron Tide, then the hub (the Nexus), then everything else. Learn to Fly's change to 2D comes later.**

## The hub: a complete overhaul, straight after Iron Tide
1. It is still janky and jarring, and things overlap in places.
2. You fall through the floor in places.
3. You can clip into the floor where it is all at the same level.
4. The layout needs fixing; it may need to be redone completely.
5. The main character has issues and "doesn't work".
6. Characters go into a T-pose after you talk to them.
7. The women NPCs' chests are too big; make their proportions natural.
8. Make it Kafkaesque.

## Learn to Fly (later)
- Back to 2D, but made from the 3D assets, flattened: a realistic 2D look.

## Details that make the hub and the other 3D worlds look good
The owner sent the polish list again, for the hub and every 3D world. It is `docs/polish-notes.md`.

## Feedback #7 (2026-12-30): Iron Tide combat
The owner sent full instructions for the tanks, guns, scope, planes, deaths, enemy AI and graphics, saved word for word in
[iron-tide-combat.md](iron-tide-combat.md). The two biggest complaints are the graphics and the enemy AI.

## Feedback #8 (2026-12-30): speed and buttons
- The tank game is extremely laggy, and the whole game is slow in a lot of spots: use tricks that look good and cost little.
- The grass glitches near the tank.
- There are too many buttons. They should stay up; no hovering over them to see them.

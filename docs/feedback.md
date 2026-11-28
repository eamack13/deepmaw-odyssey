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

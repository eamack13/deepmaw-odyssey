# Polish notes (from the owner, 2026-12-27)

A reference list, not a plan. Check it whenever you work on an area and use what fits. Don't go back to finished areas
just for this, and don't redo anything that already works. The owner's feedback, `docs/decisions.md` and the research
rules win any conflict. Leave the original Deep's look and feel alone. Numbers are starting points: tune them.

It must stay at 60 fps on a MacBook with integrated graphics. Expensive effects go behind the quality setting, with a
cheaper version on Low and Medium; if an effect costs too much, use a convincing fake. Trackpad and keyboard must
always be enough.

## Bugs to fix when you reach that area (confirm each one first)
**Iron Tide**
- [x] Tanks and camera use raw physics positions, so movement can stutter at 120 Hz. Render from cannon-es `interpolatedPosition` and `interpolatedQuaternion`
- [x] A missile does 520 damage and the plane has 100 HP. No one-hit deaths from full health
- [x] Incoming-missile warning: faster beeps as it closes, a direction arrow and a flares prompt
- [x] The plane is twitchy and stays banked when you let go. Ramp the input, add inertia, lower the top speed, auto-level
- [x] `fx.ts` creates new objects for every tracer and debris chunk. Pool or instance them and dispose of materials

**Learn to Fly**
- [x] `docs/shots/skyward-3d-launch.png` shows a stall right off the ramp. A first launch shouldn't stall in the first 3 seconds (fixed: launch assist, decision 119; e2e 14 holds ↑ off the ramp)

**Shared systems**
- [x] A failed save is silent. Warn the player, offer the save code and keep rotating backups (three, one every ten minutes; a damaged save loads the newest)
- [~] `settings.reducedMotion` exists but the new worlds never use it (now in the Nexus pause menu, follows the computer's own setting on a fresh game; used by Iron Tide's shake and wind and the Seams; still: Skyward, the Grotto)

## Water (Skyward sea, Nexus harbour, Iron Tide rivers, later the Grey Armada)
- Gerstner waves: rolling swells with sharp crests
- Jacobian foam: whitecaps where waves fold over, plus foam at shores and wakes
- Buoyancy: boats, buoys and debris float, bob and tilt on the same waves the player sees
- Depth absorption: clear in the shallows, darker and bluer with depth
- Water caustics: moving light patterns on the seabed and Grotto walls
- Planar reflection: calm water and big puddles only, at low resolution
- Fresnel: water reflects more at shallow angles

## Materials and light
- PBR materials with normal, roughness and ambient occlusion maps
- Procedural noise: break up repeating textures; add grime, moss, wear
- Fractal (layered) noise: fog, clouds, candle flicker and light through water
- Ambient occlusion: baked first, SSAO on High only
- Soft directional shadows, plus contact shadows under characters and props
- Subsurface scattering, faked cheaply: skin, wax, jellyfish, leaves, coral
- Fresnel rim light: separate characters from dark backgrounds
- Emissive bloom: lamps, the Lighthouse, lasers, thrusters, glowing creatures. Keep glow sprites on Low and Medium
- ACES filmic tone mapping: already on; keep it and tune the exposure
- Color grading per world, and stronger contrast so the player, doors and main path stand out

## Sky and atmosphere
- Raymarched clouds: High only, at reduced resolution; sprite clouds elsewhere
- Volumetric and height fog: thicker near the ground and deep underwater
- Atmospheric perspective: distant things fade toward the sky color
- Chromatic aberration and vignette: subtle, only for low health, dashes, explosions and Seams. Off with reduced motion

## Physics and animation
- Cloth simulation: flags, sails, capes, awnings. A few hero pieces simulated, the rest moved by a shader
- Voronoi fracture: buildings and props break into believable chunks, pre-cut rather than calculated mid-battle
- Inverse kinematics: feet on steps and slopes, heads that look at you, hands that reach what they hold
- GPU instancing: grass, trees, windows, debris, crowds
- GPU particles: rain, spray, smoke, sparks, bubbles, embers. Soft edges where they meet surfaces
- Decals: craters, tracks and scorch marks

## Game feel and controls
- Coyote time: already in the Nexus; use it anywhere you can jump
- Input buffering: remember early presses for about 0.12 s
- Hitstop: 2-4 frames on heavy impacts only
- Screen shake with trauma decay: intensity = trauma squared, smooth noise (Iron Tide ✓). Keep it out of the calm Nexus
- Normalized diagonal movement: never faster on diagonals
- Variable jump height: letting go of jump early makes a shorter jump
- Acceleration curves, and a visible response within 100 ms
- Hit markers, damage direction indicator (Iron Tide ✓: a red crescent on the side the blow came from), recoil, anticipation and follow-through
- Light aim assist with an off switch
- Easing on all menu, camera and pop-up motion

## Camera
- Spring arm: pulls in when blocked, eases back out
- Look-ahead, and a field of view that widens slightly with speed
- Fade anything blocking the player
- Frame the speaker's face in dialogue

## 2D visuals
- Parallax scrolling with several depth layers
- Squash and stretch on jumps, landings and impacts
- Hit flash: enemies turn white for a frame or two when hit
- Particle bursts with velocity damping: sparks, dust and bubbles that slow and fade

## Teaching, UI and settings
- Learn by doing, with short hints that retire
- Clear signposting, less HUD clutter, the most important number biggest
- Separate volume sliders, shake and flash sliders, text size, colorblind-safe markers, remappable keys

## Balance
- Telegraphed attacks, and at least two good answers to every enemy
- A difficulty curve with breathers, and real risk and reward
- Upgrades that change how you play, and balanced currency sources and sinks

## Sound and world
- Procedural Web Audio: keep extending the existing synthesizer
- Layered impacts with pitch variation, adaptive music, ducking under dialogue, spatial audio, silence before big moments
- Environmental storytelling, characters who react to what the player just did, idle animations, subtext in dialogue

## Architecture and performance
- Finite state machines for new players and enemies (IDLE, MOVE, ATTACK, HURT). Don't rewrite working code just to add them
- Fixed timestep with interpolated rendering: identical at 60, 120 and 144 Hz
- Object pooling: bullets, particles, enemies, debris
- Data-driven config: stats, waves and layouts in data files
- Dynamic resolution, steady frame pacing, LOD, culling, draw-call batching, shader warm-up during Seams, a hidden fps overlay

## How to work
- Avoid overengineering: the simplest thing that works, with no unused abstractions
- OODA loop: Observe the existing files and dependencies, Orient, Decide, then Act. Always look before writing or debugging
- Add one major effect at a time. Take before and after screenshots, check the cost, and keep it only if it looks better and stays fast
- Add a regression test for every bug fixed, plus soak tests, random-input tests and soft-lock checks
- If Ultracode is on, use parallel agents only where the work splits cleanly, never let two agents edit the same files at once, and have an agent that didn't write the code test it before calling it done

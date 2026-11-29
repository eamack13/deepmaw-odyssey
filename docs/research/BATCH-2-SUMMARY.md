# Research Batch 2 — summary and ranked changes

Topics (each file has its question tree, research log, rules and self-audit):
- 6. Launch / upgrade games (Skyward: Learn to Fly): `launch-upgrade.md`
- 7. Tower defense (Skyward: the Nest Defense): `tower-defense.md`
- 8. Time-loop design (the Refraction): `time-loops.md`
- 9. Idle / clicker games (the Still Grotto): `idle-games.md`

Sources: 30+ pages read in full, including developer-written Tier 1 sources for every topic (Rami Ismail, Yowan
Langlais, Nolen Royalty, Steve Swink, Itay Keren, Anthony Pecorella, Lars Doucet, George Fan, the X-Morph: Defense
devs, Alex and Kelsey Beachum, Greg Kasavin, Pawel Kroenke, Dinga Bakaba, the Idle Idol devs), and Steam player
complaints for Learn to Fly 3, Kingdom Rush, Kingdom Rush Frontiers, Outer Wilds and Cookie Clicker. Blocked hosts are
listed in each file.

## The top rules across the batch

1. **Feel first, numbers second.** A launch is fun with nothing bought (Ismail; Royalty). The response, not the input,
   carries the feel: ramped input, speed-dependent turning, a forgiving stall (Swink).
2. **Something to buy after nearly every run, and you feel it** (Royalty on Learn to Fly vs Burrito Bison).
3. **The camera frames the craft and what's ahead:** projected focus plus zoom-to-fit (Keren).
4. **Total information, total time control** in the TD: click anything for numbers, wave previews, pause-and-build
   (Doucet; Steam complaints about Kingdom Rush).
5. **No lock-and-key, no dominant tower, no one-solution maps** (Doucet; Steam).
6. **Knowledge is the loop's progress; never a commute, never a clock** (Beachum; Bakaba; Outer Wilds complaints).
7. **Leaving is rewarded; no time-gates; luck never gates progress** (Pecorella; Cookie Clicker complaints).
8. **Shapes explain themselves; ≤ 8 words on screen** (Langlais; Fan).
9. **Balance with a simulation, after every system exists** (Royalty; the Idle Idol devs; Pecorella's models).

## Ranked changes (what we build, in order)

| # | Change | Rules | Where |
|---|---|---|---|
| 1 | **Learn to Fly flight feel:** input ramp and assist, speed-dependent pitch rate, a readable stall (warning, wobble, easy recovery), angle ↔ speed made obvious | launch 4–6 | `systems/skyward.ts`, `realms/skyward/flight.ts` |
| 2 | **Learn to Fly camera and stuck-state fix:** projected focus, zoom-to-fit, craft always in the middle 70%; a run always ends within 4 s of resting | launch 7–8 | `flight.ts`; new e2e scenario (random-input flight) |
| 3 | **Learn to Fly balance simulator** (unit test): zero-upgrade run affords an upgrade; ≥ 80% of the first 20 runs buy something; each level ≥ +6% distance | launch 1–3, 11 | `systems/skyward.ts`, `tests/unit` |
| 4 | **Learn to Fly run summary + first-flight tutorial:** one recommended next upgrade with its visible effect; one prompt at a time, ≤ 6 words, beside the craft | launch 12–13 | `flight.ts`, `skyward.ts` |
| 5 | **Learn to Fly 3D presentation:** sky, sea, clouds, light and shadow; the penguin; craft parts with visual stages; best-distance flag in the sea | launch 3, 10; overhaul §4 | `realms/skyward` (three.js scene) |
| 6 | **Pip and Bramble rewritten** to their voice sheets | overhaul §4 | `story/` |
| 7 | **TD information and time:** shop hover range + DPS; click-anything panel; wave preview with counts and traits; pause-and-build; ½×/1×/2×; call-early reward; no build timer | TD 1–5 | `defenseView.ts`, `defenseSim.ts` |
| 8 | **TD fairness tests:** every enemy hit by ≥ 3 towers; single-tower bot loses a map a mixed build wins | TD 6–7 | `tests/unit` |
| 9 | **TD matches short and retryable:** ≤ 8 min; retry from wave N−2; a loss summary with a counter | TD 11 | `defenseSim.ts`, `defenseView.ts` |
| 10 | **TD presentation:** a fixed tilted 3D camera, towers with faces and visual stages, on-hit effects | TD 10, 13 | overhaul §5 |
| 11 | **Refraction design rules** written into design.md (no clock, fold forward in 60 s, skippable, every Facet different in kind, rationed memory) | loops 1–12 | `docs/design.md` |
| 12 | **Grotto design rules** written into design.md (offline = idle rate, Stillness prestige, rest is the best strategy, no dailies) | idle 1–12 | `docs/design.md` |

Changes 1–6 are overhaul §4 (Learn to Fly rebuild), which is next in the priority order. Changes 7–10 are overhaul §5.
Changes 11–12 are design-doc updates now and code when those milestones are built.

## What this changes in earlier plans

- **Learn to Fly is not a re-skin:** the owner's "unplayable because it's so ugly" plus the research put feel and camera
  first, then the 3D look. (Recorded in `docs/decisions.md`.)
- **The TD keeps fixed build spots and five towers** (the research supports both); Doucet's "No 3D" is answered with a
  fixed camera and no scrolling rather than staying 2D.
- **The Refraction has no clock**, against the Outer Wilds model, following Deathloop.
- **The Grotto rewards resting**: an idle multiplier for leaving it alone, so its mechanic matches its mood.

# Research Batch 2, topic 7: tower defense (Skyward: the Nest Defense)

Method: `docs/research-protocol.md`. Sources were read in full unless marked blocked. "Source says" and "our reading"
are kept apart.

## Question tree

**Root:** what keeps a tower defense engaging for hours, and fair when it's hard?

1. Can players read every tower's job at a glance, before buying?
2. Can they read enemy traits (armour, floating, speed) on sight?
3. How do wave previews and time control make planning possible?
4. How do you introduce one new problem at a time?
5. How do upgrade branches change *how* a tower is used, not only its numbers?
6. How do heroes or player powers add agency without becoming mandatory?
7. How long can a failing match drag on before it's unfair?
8. `[NEW]` How many towers is too many? (X-Morph cut 58 down)
9. `[NEW]` Fixed build spots or free placement / mazing?
10. `[NEW]` 2D or 3D for a TD? (Doucet argues against 3D)
11. `[NEW]` What makes a level feel like it has "one correct solution", and how do we avoid that?

## Research log

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|
| 1 | Protocol's starting source: "Lessons learned from Defender's Quest" | listed starting point | gamedeveloper.com/design/lessons-learned-from-defender-s-quest | — | **Dead:** redirects to the Design index. Searched for Lars Doucet's real articles (rows 2 and 6) | — |
| 2 | "Defender's Quest tower defense design" | Doucet's own design rules | https://www.gamedeveloper.com/design/optimizing-tower-defense-for-focus-and-thinking---defender-s-quest | 1 | Doucet's two principles: *let* the player focus, *test* their thinking. Rules: no scrolling; total information (click anything for full stats, wave previews say who comes, how many, where; translate "+50%" into actual numbers); total time control (pause and still build; ¼× to 4×); short-range towers must hit much harder because range is overvalued; the board must be readable at a glance; no lock-and-key enemies, and above all no "air units only anti-air can hit"; no physical click-the-coin chores; few towers (choices "different, balanced, limited, clear"); mazing vs fixed paths changes everything | Q10 (he argues against 3D, half-seriously); Q8 |
| 3 | Q1/Q9 visual readability; lead: PvZ (listed study) | the casual-friendly TD everyone cites | https://www.pcgamer.com/making-of-plants-vs-zombies/ (pp. 1–3) | 1 (George Fan's own words) | Fan made towers *plants* so they could have faces and character ("every tower in a tower defence game has zero personality"); the art supports the gameplay: a peashooter looks like it spits; "someone who doesn't even know English could play"; he cut a deck-building layer because "I really dislike games when … I have to do a lot of work to understand what's going on" | How do we give our towers faces? |
| 4 | Lead from row 3: Fan's GDC 2012 tutorial talk | teaching a TD | https://www.gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan | 1 (talk coverage, quotes) | Ten rules: blend the tutorial in; do, not read; spread mechanics out (money only after level 10); get them to do it once; ≤ 8 words on screen; passive messages; adaptive tips only for players doing the wrong thing; no noise; visuals teach; use what people already know | Q4: one new idea per map |
| 5 | Kingdom Rush (listed study): level-by-level analysis | how KR introduces problems | https://www.gamedeveloper.com/design/kingdom-rush---the-wonderful-campaign-level-design | 2 | David Harlow: KR's first wave is three goblins against three barracks soldiers, so you *see* blocking work; each level adds one idea (Farmlands: resources; Pagras: terrain and two paths); fixed build spots; calling a wave early pays gold equal to the seconds skipped and recharges spells; two cooldown spells (Rain of Fire 80 s, Reinforcements 10 s) for agency; each tower: three levels, then a choice of two branches | Call-early is a reward for confidence |
| 6 | Snowball from row 2: Doucet's "Upgrades, Equipment, and Skill Trees" (he cites it) | Q5: branches | https://www.gamedeveloper.com/design/upgrades-equipment-and-skill-trees | 1 | An interesting choice is *different, balanced, limited, clear*; "+Finesse" is unclear, "+10% crit chance" is clear; the fundamental choice in his game is "a few strong things or lots of weak things"; in-battle "boosting" unlocks techniques over time; *kleenex testing* (a fresh tester who's never seen the game, given no help) | Our branches: do both halves play differently? |
| 7 | Q8/Q10: a 3D TD's developer, for the disagreement | Doucet says avoid 3D; who disagrees? | https://www.gamedeveloper.com/design/combining-tower-defense-with-a-shooter-game-design-implications | 1 (X-Morph: Defense devs) | They started with 58 tower choices and 92 add-ons, playtests said far too many; cut redundant towers ("players trying to figure out which one is better"); removed the time limit for building between waves (it "only added unnecessary tension"); unified costs (one energy bar = one tower) so you stop checking prices | Unify or simplify costs? Our five towers are already few |
| 8 | Player complaints: Kingdom Rush on Steam, most helpful negative | Tier 3 | https://steamcommunity.com/app/246420/negativereviews/?browsefilter=toprated | 3 | One dominant tower (Tesla) makes "no strategy in a strategy game"; late levels feel like "one specific solution the designers intended"; "the game gives you incredibly little information" ("What waves are coming up? What is the cooldown?"); you can't tell whether a top upgrade "even works" (no on-hit indicator); you must replay levels for stars to have enough upgrades | Rules on info, on-hit feedback, no forced replay |
| 9 | Player complaints: Kingdom Rush Frontiers on Steam | more Tier 3, the sequel | https://steamcommunity.com/app/458710/negativereviews/?browsefilter=toprated | 3 | No fast-forward in a slow game; 40-minute levels with no checkpoint, lost to a final wave; a boss that destroys towers one by one with no counter; no way to set target priority; "finding the 1 or 2 very specific correct builds" | Length cap; retry from a wave; target priority |
| 10 | Reddit r/TowerDefense and r/btd6; Ironhide interviews (Kodeco, Brooks Weaver); Siege of Centauri dev journal | listed starting points / Ironhide's own words | reddit.com; kodeco.com; sites.google.com; forums.sinsofasolarempire2.com | — | **Blocked:** Reddit returned 403; the other hosts were refused by the proxy. Not used | — |

## Notes by source (source says → our reading)

- **Doucet (focus and thinking):** says give total information, total time control, no scrolling, no lock-and-key,
  no air units that only one tower can hit, few towers. → *Ours:* our TD already uses fixed spots and five towers. We
  need: pause-and-build, speed 1×/2× (and ½×), click-any-enemy stats, wave preview with counts, numbers instead of
  percentages, and a check that the **jelly (floats over kelp)** isn't a lock-and-key (it isn't: every other tower hits
  it; keep it that way).
- **Doucet (half-point "No 3D"):** says top-down 3D is "heads and shoulders", costs more and tempts scrolling. He marks
  it as personal preference. **Disagreement:** X-Morph: Defense (row 7) and Kingdom Rush's own later 3D-ish art show it
  can work. → *Ours:* a fixed, slightly tilted 3D camera over a small island (no scrolling, the whole map always in
  view), towers modelled with clear silhouettes and faces. This takes the benefit (light, water, depth) without
  scrolling or zooming.
- **Fan (PvZ):** says towers with faces have character; art explains function; one idea at a time; ≤ 8 words.
  → *Ours:* each tower's shape says its job (Coral Spire = a spitting spire, Pearl Cannon = a clam that lobs, Jelly Coil
  = tentacles, Kelp Snare = grasping kelp, Lighthouse Beam = a little lamp). Each gets eyes.
- **Harlow on Kingdom Rush:** says the first wave is staged so the new mechanic visibly works; call-early pays.
  → *Ours:* stage each map's first wave to show its new idea succeeding; call-early gives shells equal to the seconds
  skipped.
- **Doucet (upgrades):** says choices must be different, balanced, limited, clear. → *Ours:* each branch pair must
  change *how* the tower plays (e.g. Black Pearl = one huge slow splash vs Pearl Gatling = a stream), with an exact
  number in its description.
- **X-Morph devs:** say they cut redundant towers and removed the build timer. → *Ours:* no build timer between waves;
  the next wave starts when you press it (or call it early).
- **Steam players (KR, KR Frontiers):** say one dominant tower, one-solution levels, missing info, no fast-forward,
  long levels without checkpoints, invisible upgrade effects, boss that deletes towers. → *Ours:* each is a rule below.

## Principles

1. **Let the player focus; test their thinking** (Doucet).
2. **Everything is legible before you commit** (Doucet's total information; Fan's "art supports gameplay"; Steam
   complaints about missing info).
3. **Time is the player's** (Doucet's pause-and-build; X-Morph removing build timers; KR Frontiers' "no fast-forward").
4. **One new problem at a time, staged so the answer works the first time** (Fan; Harlow on KR).
5. **Every problem has more than one answer** (Doucet's no lock-and-key; Steam's "one correct build").
6. **Few, distinct towers, and branches that change how they play** (Doucet; X-Morph's cut from 58).
7. **Failure is short and informative** (KR Frontiers' 40-minute losses; Steam "doesn't telegraph what you're doing
   wrong").

## What great games do (concrete)

- Plants vs. Zombies: towers with faces; the peashooter looks like what it does; money appears only after level 10
  (Fan).
- Kingdom Rush: fixed build spots; barracks that block; call-early for gold; two cooldown powers; three levels then a
  branch (Harlow).
- Defender's Quest: pause-and-build; ¼× to 4× speed; click anything for numbers; wave preview with traits (Doucet).
- X-Morph: Defense: cut redundant towers; no build timer between waves (X-Morph devs).

## Failure modes and player complaints

- A dominant tower ends strategy (KR's Tesla, Steam).
- "One correct build" levels, found only by replaying (KR and Frontiers, Steam).
- No wave info, no cooldown info, no numbers (Steam).
- No fast-forward; very long levels with no checkpoint (Frontiers, Steam).
- Upgrades whose effect you can't see (Steam: "does spiked armour even work?").
- A boss that destroys towers with no counter (Frontiers, Steam).
- Air units that only one tower can hit (Doucet).
- Too many towers, decision paralysis (X-Morph's 58).

## Our rules for Deepmaw: Odyssey (numbered, testable)

1. **Shop info before purchase:** hovering a tower in the shop shows its range ring on the map, its damage per second
   against the next wave's enemies (a number), its target type (ground / floating / both) and one ≤ 8-word line.
2. **Click anything:** clicking an enemy or tower shows its full stats (HP, armour, speed, what it resists, in plain
   numbers); enemies show a health bar only once hurt.
3. **Wave preview:** the next wave's icon strip shows each enemy type and count, with its trait icons (armour, float,
   fast) before you start it.
4. **Time control:** pause at any time *and* still build, upgrade and sell; speeds ½×, 1×, 2×. *Test:* building while
   paused works (e2e).
5. **No build timer:** the next wave starts only when the player presses it; **call early** pays shells equal to the
   seconds skipped (and is announced with a sound).
6. **No lock-and-key:** every enemy can be damaged by at least three of the five towers. *Test:* a unit test over
   ENEMIES × TOWERS asserts it (e.g. floaters ignore kelp's root but not its damage-dealing branch; armour only reduces).
7. **No dominant tower:** a simulated "spam one tower type" run must lose at least one map that a mixed build wins.
   *Test:* a defenseSim bot plays every map with each single-tower strategy and a mixed one.
8. **One new idea per map, staged:** each map introduces at most one new enemy or mechanic, and its first wave is small
   enough that the intended answer visibly works.
9. **Branches play differently:** each branch pair differs in *behaviour* (target count, area, control, damage type),
   not only numbers; each description includes an exact number.
10. **Every upgrade is visible:** each level changes the tower's model (3 stages + 2 branch looks) and its shot effect;
    special effects (burn, stun, shred) show on the enemy when they apply.
11. **Short, retryable matches:** a map lasts ≤ 8 minutes at 1×; on a loss, "retry from wave N−2" is offered, and the
    loss screen names the enemy that leaked most and one suggested counter.
12. **Bosses never delete towers** without a visible wind-up (≥ 2 s) and a counter (stun or move).
13. **Towers have faces:** each tower has eyes and an idle animation; it reacts when it fires (PvZ).
14. **Target priority:** each tower can be set to first / strongest / closest (default first).
15. **Teaching:** the first map teaches by doing, ≤ 8 words per prompt, and adaptive tips only when the player is doing
    the wrong thing (e.g. no tower near the path after 10 s).

## Apply next (code, assets, docs)

- `defenseData.ts`: audit each enemy against rule 6 and each branch pair against rule 9; add exact numbers to every
  description.
- `defenseSim.ts`: a bot for rule 7 (single-tower strategies vs mixed) as a unit test; retry-from-wave state.
- `defenseView.ts`: shop hover range ring and DPS readout; click-anything panel; wave preview strip with counts and
  traits; pause-and-build; ½×/1×/2×; call-early reward; target priority; loss summary.
- Presentation (overhaul §5, with Learn to Fly's 3D work): a fixed tilted 3D camera over the island, no scrolling;
  modelled towers with faces and 3 visual stages; on-hit effects.
- A tutorial map (overhaul §5) built to rule 15.

## Open questions (and how we'd test them)

- Fixed 3D camera vs 2D: does the tilted 3D view stay readable with 30+ enemies on screen? *Test:* a screenshot at the
  densest wave of each map; enemies and their health bars must not overlap the towers' faces.
- Heroes: KR players complain heroes became mandatory. Do we need one? *Test:* add a single optional power first (the
  Lighthouse flash, a cooldown), and check rule 7's bot wins every map without it.
- Is ½× needed, or is pause enough? *Test:* playtest the boss maps.

## Self-audit

- [x] 4–6+ full sources, 2+ Tier 1: Doucet ×2 (T1), George Fan interview and talk coverage (T1), X-Morph devs (T1),
  Harlow on Kingdom Rush (T2), Steam reviews for KR and KR Frontiers (T3).
- [x] Leads followed: Doucet → his upgrades article; Fan's interview → his GDC talk; Doucet's "No 3D" → X-Morph (a 3D
  TD) for the counter-view; KR (listed) → Steam complaints about it. Logged.
- [x] Disagreement: Doucet's "No 3D" vs X-Morph and KR's later art; Doucet's "no physical challenges" vs PvZ's
  click-the-sun (he names PvZ as a good game with different goals).
- [x] Player complaints: two Steam threads of most-helpful negative reviews.
- [x] Rules are specific and testable (numbers, unit tests, e2e).
- [x] No snippets relied on; blocked: Reddit (403), Kodeco, Brooks Weaver's Ironhide interview, Stardock forum, the dead
  Defender's Quest URL.
- [x] Saturation: the Steam reviews repeated Doucet's points (information, time control, lock-and-key) almost one for
  one, so the core is saturated. Gap: Ironhide's own words (blocked).

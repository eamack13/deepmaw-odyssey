# RESEARCH PROTOCOL — Deep Game-Design Research for Deepmaw: Odyssey

Put this file in `docs/research-protocol.md`. It is the **mandatory method** for every research pass (overhaul-1.md section 1, and any future research). Its purpose is to stop shallow, snippet-based research and replace it with **real investigation that follows leads**, the way a good researcher or game designer actually learns a craft.

Game development is a deep rabbit hole. **Go down it on purpose, with a map.**

---

## Part A — Why this exists

The first research pass was 9 searches that mostly read search snippets. That is not research. Snippets are summaries of summaries. They miss nuance, they repeat SEO filler, and they never surface the *surprising* ideas that make a game great.

Good research:
- **reads primary sources**: developer talks, postmortems, designers' own writing, technical documentation
- **follows references**: a talk mentions a book, a book mentions a game, the game's designer has a blog
- **looks for disagreement**: designers argue, players complain, and both teach you more than praise
- **asks sharper questions as it learns**: the first question is never the best one
- **turns knowledge into concrete, testable rules** for *this* game

---

## Part B — The method (follow it for EVERY topic)

### Step 1. Write the question tree first
Before searching, write a **question tree** at the top of the topic's file:
- one **root question** (e.g. "What makes a tower defense game engaging for hours?")
- 5–10 **branch questions** (e.g. "How do great TDs make towers readable before purchase?")
- leave room for **new branches discovered during research**. Add them as you go and mark them `[NEW]`.

### Step 2. Search wide, then go deep
- **Wide pass:** 5–8 varied searches per topic. Use different phrasings, plus the names of specific games, designers, studios, talks and forums.
- **Pick the best sources.** Rank by:
  - **Tier 1:** the developer's own words (GDC Vault talks, postmortems on Game Developer / Gamasutra, studio blogs, designers' personal blogs, official documentation)
  - **Tier 2:** serious analysis (well-regarded design YouTube channels and essays, academic papers, long-form criticism)
  - **Tier 3:** player discussions (Reddit, Steam reviews, ResetEra, forums). Use these for **what players feel**: complaints, delights, failure modes.
  - **Avoid:** SEO listicles, AI-generated content farms, anything that can't be traced to a real person or game.
- **Deep pass:** actually open and read (or, for videos, read transcripts and descriptions where available) **at least 4–6 sources per topic**, with **at least 2 Tier 1**.

### Step 3. Snowball (follow the leads)
Every source you read will mention other things: a game, a designer, a talk, a book, a term of art. **Follow the most promising 2–3 leads from each good source.** This is the rabbit hole, and it is where the best findings come from. Examples:
- A Kingdom Rush article mentions "tower placement on fixed build spots" → research why fixed spots work vs. free placement.
- A Juice talk mentions "hit stop" → research hit stop in fighting games.
- An Outer Wilds talk mentions "knowledge-based progression" → research Return of the Obra Dinn and Her Story.

**Depth budget:**
- Follow leads up to **3 hops** away from the original question.
- Spend no more than ~25% of a topic's effort on tangents.
- Record every hop in the research log (Step 5) so the path is visible.

### Step 4. Hunt for disagreement and failure
For every major principle, actively search for:
- designers who **disagree** with it
- games that **broke the rule and succeeded**
- **player complaints** about games that followed it badly (e.g. "reddit tower defense boring why", "steam reviews idle game prestige feels bad")

Record the tension. Strong rules come from understanding *when* a principle applies.

### Step 5. Keep a research log (proof of depth)
Each topic file must include a **Research Log** table:

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|

The log shows the logical path: question → source → new question → next source.

### Step 6. Extract, don't summarise
For each source, write notes that are:
- **specific**: a named mechanic, number, example or technique, not "good feedback is important"
- **in our own words**: paraphrase; one short quote (under 15 words) at most per source, if the exact wording matters
- **traceable**: every claim links to the source it came from
- **separated**: clearly mark *what the source says* vs. *our interpretation*

### Step 7. Turn findings into rules for THIS game
End each topic with:
1. **Principles**, each with the sources that support it
2. **What great games do**, with concrete examples
3. **Failure modes and player complaints**
4. **Our rules for Deepmaw: Odyssey**: numbered, specific, testable (e.g. "Every tower shows range, damage type and target priority in the shop before purchase")
5. **Apply next**: the exact changes this implies for our code, assets and design docs
6. **Open questions**: what we still don't know, and how we'd test it in a playtest

### Step 8. Self-audit before moving on
Before closing a topic, answer honestly at the bottom of the file:
- [ ] Did I read at least 4–6 full sources, including 2+ Tier 1? (List them.)
- [ ] Did I follow at least 3 leads (snowball) and log them?
- [ ] Did I find at least one disagreement or counterexample?
- [ ] Did I include real player complaints?
- [ ] Is every rule specific and testable?
- [ ] Did I avoid relying on snippets, and say so when a source was blocked?
- [ ] **Saturation check:** are the last 2–3 sources mostly repeating what I already have? If not, keep going.

If any box is unchecked, keep researching.

### Honesty rules
- Never claim to have read something you couldn't open. If a page is blocked or paywalled, say so and don't rely on it.
- Never invent sources, quotes, numbers or URLs.
- The example sources below are **starting points to verify**, not guaranteed links. Check each one; if it's dead, find the real equivalent.

---

## Part C — Batches (research, then build, then research the next)

Do the research in batches, **committing each topic's file as it's finished**. After each batch:
1. Write `docs/research/BATCH-n-SUMMARY.md`: the top rules and the ranked changes.
2. **Implement the changes** from that batch (per overhaul-1.md). Don't wait for approval; record decisions in docs/decisions.md.
3. Then start the next batch.

New research can and should change earlier plans. Note the change in docs/decisions.md.

### BATCH 1 — affects everything now
1. Onboarding, tutorials and UI/UX
2. Game feel, juice and animation
3. Three.js art direction and laptop performance
4. Hub / world design (the Nexus)
5. Story, characters, dialogue and romance

### BATCH 2 — Skyward and the core systems
6. Launch / upgrade games (Learn to Fly)
7. Tower defense
8. Time-loop design
9. Idle / clicker games (the Grotto)

### BATCH 3 — Iron Tide and future worlds
10. Tank combat
11. Arcade flight and dogfighting
12. Naval combat
13. Party minigames (the Rush)
14. Healthy retention and the "one more turn" pull

---

## Part D — Topic guides: questions, games and example sources

For each topic: **starting questions**, **games to study**, **example sources to begin from (verify each)**, and **likely rules to test**. Expand all of these through the snowball method.

### 1. Onboarding, tutorials and UI/UX
**Questions:**
- How do great games teach without walls of text?
- When should hints appear and disappear?
- How do you design a HUD hierarchy?
- How do you onboard a player returning after days away?
- How do you make tooltips and previews feel natural?

**Study:**
- Plants vs. Zombies (gradual teaching)
- Portal (teaching through level design)
- Celeste (assist mode, teaching through play)
- Hades (contextual hints, codex)
- Super Mario Bros. 1-1 (wordless teaching)
- Kingdom Rush (tower info before purchase)

**Example sources:**
- PvZ onboarding GDC talk, "How I Got My Mom to Play Through Plants vs. Zombies": https://www.gdcvault.com/play/1015541/How-I-Got-My-Mom
- Super Mario Bros. 1-1 design analyses (search Game Maker's Toolkit / Eurogamer on World 1-1)
- Celeste assist mode writing by its developers (search "Celeste assist mode Maddy Thorson")

**Likely rules:**
- Never show a wall of tutorial text.
- Place prompts beside the object they refer to.
- Use short verbs ("Aim", "Boost").
- Let players replay tutorials.
- Fade hints once mastered.

### 2. Game feel, juice and animation
**Questions:**
- What are anticipation, follow-through, easing, hit stop, squash and stretch, and screen shake, and how much is too much?
- How do you blend animations smoothly (crossfades, foot planting)?
- How does audio layering make an action feel heavy?
- How does input latency affect feel?

**Study:**
- Celeste, Hades, Dead Cells, Cuphead, Super Mario Odyssey, Vlambeer games
- Skullgirls (animation)

**Example sources:**
- "Juice It or Lose It" (Jonasson and Purho): https://www.youtube.com/watch?v=Fy0aCDmgnxg
- "The Art of Screenshake" (Jan Willem Nijman, Vlambeer). Search for the talk.
- Steve Swink, *Game Feel* (book): search for summaries and the author's own articles.
- Skullgirls animation talk: https://www.youtube.com/watch?v=mhpT_TwhI3w
- Game Developer, "Anatomy of a successful attack": https://www.gamedeveloper.com/design/anatomy-of-a-successful-attack

**Likely rules:**
- Every big action has anticipation, an active moment and recovery.
- Heavy actions get low sound, recoil, dust and a brief shake.
- Never shake the screen for minor hits.
- Responsiveness beats realism.
- Character animation always crossfades, never snaps.

### 3. Three.js art direction and laptop performance
**Questions:**
- How do stylised-realistic browser games look great?
- What lighting, colour grading, fog and post-processing should we use, and what does each cost?
- Draw calls, instancing, merging, texture compression (KTX2/Basis), mipmaps, LOD, shadow budgets, quality tiers.
- How do you keep downloaded assets stylistically consistent?

**Study:**
- Three.js showcase projects
- Bruno Simon's portfolio
- the threejs-journey community
- stylised games like Sea of Thieves, Tunic and Breath of the Wild (art direction lessons)

**Example sources:**
- Three.js manual, optimising lots of objects: https://threejs.org/manual/#en/optimize-lots-of-objects
- Three.js manual, tips: https://threejs.org/manual/#en/tips
- Three.js manual, loading glTF: https://threejs.org/manual/#en/load-gltf
- Three.js docs on InstancedMesh, LOD, KTX2Loader, EffectComposer
- Sea of Thieves art/water talks (search GDC "Sea of Thieves water")

**Likely rules:**
- InstancedMesh for repeated props.
- Merge static geometry.
- Few shadow-casting lights.
- Compressed small textures.
- Low/Medium/High quality tiers.
- Strong palette, fog and lighting over expensive realism.
- Measure frame time before adding effects.
- One material family per district.
- Never place photoreal textures beside cartoon models without recolouring.

### 4. Hub / world design (the Nexus)
**Questions:**
- How do landmarks and sightlines guide players?
- How do you give each district an identity (silhouette, sound, light temperature)?
- How big should a hub be?
- How do interiors reward entry?
- How does NPC placement create rhythm?
- What makes hubs feel cluttered or confusing?

**Study:**
- Dirtmouth (Hollow Knight)
- Firelink Shrine (Dark Souls)
- Clock Town (Majora's Mask)
- Kakariko (Zelda)
- the House of Hades
- WoW cities
- the Hypixel SkyBlock hub (and what players say is cluttered)

**Example sources:**
- Hades narrative and hub discussion with Greg Kasavin: https://www.gdconf.com/news/roguelikes-and-narrative-design-hades-creative-director-greg-kasavin-gdc-podcast-ep-16
- Kevin Lynch, *The Image of the City* (paths, edges, districts, nodes, landmarks). Search for summaries applied to level design.
- Level-design writing on "weenies" (Disney's landmark technique applied to games)

**Likely rules:**
- The Lighthouse is visible from nearly everywhere.
- Every district gets its own silhouette, soundscape and light colour.
- Any core service is 30–45 seconds away.
- Key NPCs stand on natural paths.
- Imply scale with glimpsed, locked and distant spaces.

### 5. Story, characters, dialogue and romance
**Questions:**
- How do you write characters with wants, contradictions and boundaries?
- How does dialogue avoid sounding generic?
- How do relationship systems work beyond "approval goes up"?
- How do you pace romance, keep it opt-in and handle rejection?
- How does hub dialogue react to events?

**Study:**
- Mass Effect, Persona 5, Hades, Stardew Valley, Baldur's Gate 3
- Disco Elysium (voice and writing)
- Night in the Woods (dialogue)

**Example sources:**
- David Gaider, "Save the Date: Writing Video Game Romance" (GDC): https://www.gdcvault.com/play/1017833/Save-the-Date-Writing-Video
- Hades reactive-dialogue system discussions (Supergiant interviews and talks)
- Disco Elysium writing postmortems and interviews

**Likely rules:**
- Every major character has a goal independent of the player.
- Affection can't be farmed by flattery.
- Romance is explicit, optional, paced and reversible.
- "No" is valid.
- Every line reveals a belief, fear, desire or choice.
- Characters react to recent events.
- Cut every generic line.

### 6. Launch / upgrade games (Skyward flight)
**Questions:**
- How soon should the first satisfying launch come?
- How often should upgrades visibly change the flight?
- What should the camera do at high speed?
- How do you make crashes fast, funny and informative?
- Which skill expressions can beat raw upgrades?

**Study:** Learn to Fly 1–3, Burrito Bison, Toss the Turtle, Luftrausers, Tiny Wings, Alto's Odyssey (feel and beauty).

**Example sources:**
- The design of Vlambeer's Luftrausers: https://www.gamedeveloper.com/design/the-design-of-vlambeer-s-luftrausers
- "Juice It or Lose It" (above)
- Player discussions on Learn to Fly progression (Reddit, Kongregate and Armor Games comments)

**Likely rules:**
- The first launch is fun with no upgrades.
- Every early upgrade visibly or audibly changes something.
- No grinding 10 runs for one purchase.
- Skill (skimming, rings, boost timing) can beat raw stats.
- The camera always frames the craft.

### 7. Tower defense
**Questions:**
- Can players read every tower's job at a glance, before buying?
- Can they read enemy traits?
- How do wave previews enable planning?
- How do you introduce one new problem at a time?
- How do upgrade branches change *how* a tower is used?
- How do heroes add agency?
- How long can a failing match drag on?

**Study:** Kingdom Rush (all), Bloons TD 6, Defender's Quest, Plants vs. Zombies, Defense Grid, Dungeon Defenders, Mindustry.

**Example sources:**
- Lessons learned from Defender's Quest (Lars Doucet): https://www.gamedeveloper.com/design/lessons-learned-from-defender-s-quest
- The PvZ onboarding talk (above)
- Ironhide (Kingdom Rush) interviews on tower design
- Reddit r/TowerDefense and r/btd6 threads on what makes TDs boring or great

**Likely rules:**
- A unique silhouette, colour, sound and projectile per tower.
- Shop tooltips with range previews before purchase.
- Show the next wave's threat.
- One new enemy mechanic at a time.
- Upgrade branches change playstyle.
- A loss explains why.

### 8. Time-loop design
**Questions:**
- How does knowledge become progression?
- How do repeated places gain meaning?
- How do you avoid repeated chores?
- What should persist?
- How do you handle already-seen dialogue?
- Who chooses when to reset?

**Study:** Outer Wilds, Hades, Majora's Mask, Returnal, Deathloop, The Forgotten City, 12 Minutes, Return of the Obra Dinn.

**Example sources:**
- Outer Wilds GDC, "Sparking Curiosity-Driven Exploration Through Narrative": https://www.gdcvault.com/play/1026857/Sparking-Curiosity-Driven-Exploration-Through
- Hades narrative talks and Greg Kasavin interviews
- Deathloop and Arkane design interviews

**Likely rules:**
- Each loop adds knowledge, a route, a relationship change or a capability.
- Nothing long and unskippable.
- Keep a clear discovery journal.
- Curate memorable Facets instead of random noise.
- Wren's recognition evolves.

### 9. Idle / clicker games (the Grotto)
**Questions:**
- What growth shapes work?
- What is the upgrade cadence in the first hour?
- How do you make prestige feel like transformation rather than loss?
- What are fair, transparent offline caps?
- Does active play matter?
- How do you avoid manipulative pressure?

**Study:** Cookie Clicker, Clicker Heroes, Melvor Idle, Antimatter Dimensions, Kittens Game, A Dark Room, Universal Paperclips.

**Example sources:**
- Idle games GDC talk, "Idle Games: The Mechanics and Monetization of Self-Playing Games": https://www.gdcvault.com/play/1022065/Idle-Games-The-Mechanics-and (YouTube mirror: https://www.youtube.com/watch?v=L2S1_VbcP4U)
- Kongregate's "The Math of Idle Games" blog series (search for it)
- Universal Paperclips design discussions (Frank Lantz)

**Likely rules:**
- Explain offline earnings.
- Cap offline progress fairly.
- Prestige gives permanent, understandable benefits.
- Active play offers choices, not just clicking.
- No FOMO or streak punishments.

### 10. Tank combat (Iron Tide)
**Questions:**
- Third-person aim vs. scope?
- How do you show armour angles and ricochets without a wiki?
- Modules and repairs?
- Shell arcs and range markers?
- How do you make tank weight feel good without feeling sluggish?
- How do you communicate destruction?
- Why do players hate unexplained one-shots?

**Study:** World of Tanks, War Thunder ground, Battlefield tanks, Foxhole, Battlezone (2016), Tiny Tanks / Wii Tanks (readability).

**Example sources:**
- "Anatomy of a successful attack" (above)
- War Thunder and World of Tanks developer diaries on armour and damage models
- Reddit r/WorldofTanks and r/Warthunder threads on frustration (spotting, one-shots, RNG)

**Likely rules:**
- Every non-penetration says why.
- Every penetration feels great.
- Heavy but responsive handling.
- The scope is optional.
- No unexplained deaths.
- A tactically rich battlefield over an empty, huge one.

### 11. Arcade flight and dogfighting
**Questions:**
- Mouse-aim vs. direct controls?
- What auto-level and assists?
- How should keyboard and trackpad smoothing work?
- How do you prevent disorientation?
- How should dogfight AI pursue, break off and re-engage?
- When should lead indicators appear?

**Study:** Ace Combat 7, Crimson Skies, War Thunder arcade air, Luftrausers, Star Wars: Squadrons, Wings of Glory and other WW1 biplane games, Snoopy vs. the Red Baron.

**Example sources:**
- The Luftrausers design article (above)
- War Thunder "mouse aim / instructor" explanations (Gaijin wiki and dev blogs)
- Ace Combat developer interviews on accessibility

**Likely rules:**
- Assist-first flight.
- Input ramps up smoothly.
- The horizon is always readable.
- Enemies telegraph.
- Lead indicators only in range.
- Slower, heavier planes for our game.

### 12. Naval combat (the Grey Armada)
**Questions:**
- How should ship handling feel?
- How do you make the time between salvos tense?
- How do carriers and planes work?
- How do you keep a big ocean readable?

**Study:** World of Warships, Sea of Thieves, Battlestations: Midway, Assassin's Creed IV (naval), Sid Meier's Pirates!

**Example sources:** World of Warships dev blogs; Sea of Thieves GDC talks (ship handling, water); AC IV naval design interviews.

### 13. Party minigames (the Rush)
**Questions:**
- How do you teach a minigame in 5 seconds?
- How long should rounds be?
- Fairness vs. chaos?
- How do you keep it fun with bots?

**Study:** Mario Party (all), Pokémon Stadium, WarioWare, Fall Guys, Jackbox, Wii Play / Wii Party.

**Example sources:** WarioWare design interviews (Nintendo "Iwata Asks"); Fall Guys GDC/postmortem talks.

### 14. Healthy retention
**Questions:**
- What makes players return because they *want* to?
- What goal structures work (short, mid, long)?
- What are reward schedules, and how do you avoid manipulation?
- How do you welcome someone back after a break?

**Study:** Stardew Valley, Hades, Animal Crossing (gentle daily rhythm), Minecraft (self-directed goals), Destiny (what players feel is manipulative).

**Example sources:** Self-Determination Theory in games (Ryan and Rigby, *Glued to Games*); GDC talks on ethical game design and dark patterns (search "dark patterns game design GDC").

---

## Part E — Message to paste into Claude Code

> I uploaded docs/research-protocol.md. Follow it exactly for all research: question tree first, a wide search pass, then read at least 4–6 real sources per topic (2+ Tier 1), snowball by following leads up to 3 hops, hunt for disagreement and player complaints, keep the research log table, write specific testable rules, and pass the self-audit before moving on. Treat the listed sources as starting points to verify. Research Batch 1 now (5 topics), committing each topic file as you finish it, then write BATCH-1-SUMMARY.md and implement the changes per overhaul-1.md without waiting for me. Then Batch 2, then Batch 3. Never rely on snippets; say when a source was blocked.

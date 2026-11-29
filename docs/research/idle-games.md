# Research Batch 2, topic 9: idle / clicker games (the Still Grotto)

Method: `docs/research-protocol.md`. Sources were read in full unless marked blocked. "Source says" and "our reading"
are kept apart.

The Grotto (design.md §6): an ancient turtle tends a glowing grotto; click for pearls, buy helpers and generators;
quitting sends you to sleep here, earning offline, with a "While you slept…" summary and the occasional dream (a lore
fragment); exponential tiers, golden-pearl events, achievements, prestige, evolution. Mood: rest and contentment.

## Question tree

**Root:** how does an idle game stay pleasant, honest and surprising for a long time, and fit a world about rest?

1. What cost and production curves make progress feel steady but never trivial?
2. How should prestige work so a reset feels like a leap, not a loss?
3. How should offline earnings work so leaving is rewarded, never punished?
4. How do you keep new things arriving (new modes, not only bigger numbers)?
5. Where do active play and luck (golden events) fit without making progress depend on RNG?
6. How can an idle game carry story and feeling?
7. `[NEW]` How do you balance it without months of testing?
8. `[NEW]` Which "retention" tricks cross into time-gating or compulsion, and how do we avoid them (healthy-play rule)?

## Research log

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|
| 1 | Anthony Pecorella, "The Math of Idle Games" I (read in topic 6) | the cost/production seesaw | https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i | 1 | cost = base × rate^owned (AdVenture Capitalist's Lemonade Stand: rate 1.07); production grows linearly × multipliers; milestone multipliers (×2 at 25 and 50 owned) bump you back up; if the newest generator always dominates, older ones stop mattering; bulk-buy formulas | Q4: keep older generators relevant |
| 2 | Pecorella, Part II | alternative growth models | https://www.gamedeveloper.com/design/the-math-of-idle-games-part-ii | — | **Dead:** redirects to the Design index (also tried the other URL from search; same) | — |
| 3 | Pecorella, Part III | Q2 prestige | https://www.gamedeveloper.com/design/the-math-of-idle-games-part-iii | 1 | Prestige gives the "ladder climbing" leap (he compares it to launch games like Burrito Bison) and reins numbers back in; square-root formulas: to double prestige currency you need about 4× the previous run's earnings (cube root: 8×); formulas that ignore previous runs (Egg, Inc., Clicker Heroes) let you reset at the same point repeatedly; make both runs and resets "bumpy" (fast and slow stretches); a model is a feel guide, not a simulation | Square root for us? |
| 4 | Pecorella's GDC talk, as reported | why idle games work (and the shame around them) | https://www.gamedeveloper.com/design/the-rise-of-games-you-mostly-don-t-play | 1 (talk coverage, quotes) | "There's constant positive growth and feedback … a celebratory moment every time that you return"; "a natural energy system without the need for an energy currency"; the genre began as satire (Progress Quest, Cow Clicker, Candy Box, Cookie Clicker as a parody of Candy Box); "classic" spreadsheet style is giving way to richer visuals | Q6: the satire/feeling lineage |
| 5 | Q7: balancing in practice | a dev's account of getting it wrong | https://www.gamedeveloper.com/design/balancing-tips-how-we-managed-math-on-idle-idol | 1 | Idle Idol's devs: a 1.1× cost/reward rule went wrong fast ("even a 0.01 difference" mattered by the 20th upgrade); hand-set prices felt right early but stalled late; the fix was a formula on the *exponent* (the order of magnitude: 10, 1000, 1 million…); balanced active skills by the charts felt "bland", so some are deliberately unequal; spreadsheets that change every price at once; a "calculator" tab | A unit-tested price table |
| 6 | Player complaints: Cookie Clicker on Steam, most helpful negative | Tier 3 | https://steamcommunity.com/app/1454400/negativereviews/?browsefilter=toprated | 3 | "The game punishes you for closing it with dramatically reduced CPS"; late game "almost completely dependent on Golden Cookie combos … waiting for RNG to allow you to actually play"; Sugar Lumps (about one a day) mean "around three years of simply waiting" for an achievement: "not engaging … just time-gating"; a settings toggle that irreversibly broke a save | Q3, Q5, Q8 |
| 7 | Q6, story in idle games: Universal Paperclips | the genre's most-praised narrative | https://www.vice.com/en/article/universal-paperclips-depth-desire | 2 (essay with Frank Lantz quoted) | Lantz: an addictive game gives "first-hand experience of what it means to be fully compelled by an arbitrary goal"; the path is "full of twists … plateaus; periods of sudden, mind-boggling expansion and dull, slow waiting"; at several points *all* sub-goals vanish and are replaced by a new set (new stages); the theme (the paperclip maximiser) and the mechanics are the same thing | Q4: replace the whole board at milestones |
| 8 | Lead from row 7's search: A Dark Room | the other narrative idle classic | https://media.gdcvault.com/GDC+2021/ArthurDavis_ADarkRoomNarrativeReview.pdf | 2 (GDC narrative review) | Starts with one button ("light fire") and terse lines; old text fades as it's no longer needed; the game unfurls into new modes (village, map, ship); the protagonist's cruelty is revealed through the mechanics (villagers become prisoners); the story lives in the gaps | Q6: rest, not cruelty, is our theme |
| 9 | Lead from row 7: IF50's essay on Universal Paperclips; Lantz's interviews (PCGamesInsider) | more of Lantz's own words | https://if50.substack.com/p/2017-universal-paperclips | 2 | Fetched; it repeats the stage-shift structure from row 7 (saturation). PCGamesInsider and the New Yorker were not reachable (proxy) | — |
| 10 | Incremental game (Wikipedia) | genre history to check the lineage in row 4 | https://en.wikipedia.org/wiki/Incremental_game | 2 | Confirms the lineage (Progress Quest, Cow Clicker, Candy Box!, A Dark Room, Cookie Clicker) and that offline progress is standard | — |

**Blocked / dead:** Pecorella Part II (redirect), the GDC "Idle Chatter" slides (SlideShare not reachable), Lantz's
PCGamesInsider interview and the New Yorker piece (proxy), Reddit r/incremental_games (403).

## Notes by source (source says → our reading)

- **Pecorella I and III:** say exponential costs vs linear production, milestone multipliers, square-root prestige
  (about 4× earnings to double), bumpy pacing. → *Ours:* cost rate 1.12–1.15 per purchase (gentler than 1.07 tiers
  would be at our smaller scale; tuned by test), ×2 milestones at 10/25/50 owned, a square-root "Stillness" prestige.
- **Pecorella's talk:** says the return is a "celebratory moment". → *Ours:* the "While you slept…" summary is a
  celebration: animated count-up, what grew, one dream.
- **Idle Idol devs:** say balance on orders of magnitude, accept deliberate imbalance where it feels better, keep one
  table that drives every price. → *Ours:* one data table; a unit test that simulates a session.
- **Cookie Clicker players:** say closing is punished, late game waits on RNG, daily gates feel like waiting, a
  setting broke saves. → *Ours:* each is a rule below; and the save system already has codes and migrations.
- **Lantz / Paperclips:** says the whole board changes at milestones, and the theme *is* the mechanic.
  → *Ours:* the Grotto's theme is rest and contentment, so the mechanic must *reward stopping*: the best income comes
  from leaving it alone, and the prestige is called **Stillness**. Three stage shifts change the board (the pool, the
  turtle's garden, the deep spring).
- **A Dark Room:** shows a game can start with one button and terse text and unfold into new modes; story lives in
  gaps. → *Ours:* begin with one glowing moss and one line from the Gardener; reveal the turtle's garden only after the
  first stage shift.

## Principles

1. **Leaving is rewarded, never punished** (Pecorella's "celebratory return"; Cookie Clicker complaint).
2. **Bumpy, honest growth:** fast stretches and slow ones, milestones that bump you back up (Pecorella; Lantz).
3. **New modes, not only bigger numbers:** the board changes at milestones (Lantz; A Dark Room).
4. **Luck spices; it never gates** (Cookie Clicker complaint).
5. **No time-gates or daily chores** (Cookie Clicker's Sugar Lumps complaint; our healthy-play principle).
6. **Theme and mechanic are one** (Lantz).
7. **Balance by a single table and a simulation** (Idle Idol devs; Pecorella's models).

## What great games do (concrete)

- AdVenture Capitalist: ×2 milestones at 25 and 50 owned; offline earnings (Pecorella).
- Realm Grinder / Antimatter-style square-root prestige: doubling needs ~4× earnings (Pecorella III).
- Universal Paperclips: three stages that replace every sub-goal; the theme is the mechanic (Lantz).
- A Dark Room: one button, terse text, unfolding modes (GDC review).

## Failure modes and player complaints

- Reduced earnings when the game is closed (Cookie Clicker, Steam).
- Late progress that depends on lucky event combos (Cookie Clicker, Steam).
- One-per-day resources that make goals take years (Cookie Clicker, Steam).
- Irreversible settings that break saves (Cookie Clicker, Steam).
- A cost rule that drifts out of control by the 20th upgrade (Idle Idol devs).
- The newest generator always dominating, so old ones don't matter (Pecorella I).

## Our rules for Deepmaw: Odyssey (numbered, testable)

1. **Offline is at least as good as idle-online:** offline earnings = 100% of the idle rate, for up to 12 hours (then
   it tapers, never stops). *Test:* unit test: 8 h offline ≥ 8 h idle-online.
2. **The return is a celebration:** the "While you slept…" panel counts up the pearls, names what grew, and shows one
   dream (a lore fragment) at most once per real day; dismissed with one click.
3. **Prices from one table:** cost = base × r^owned with r between 1.12 and 1.15 per tier; ×2 milestones at 10, 25 and
   50 owned; every price comes from the table. *Test:* the table is generated and checked (monotonic, no tier's next
   purchase more than 30 min of its current income at the expected point).
4. **Older helpers stay useful:** each generator tier's best moment comes at a different stage (milestones shift it).
   *Test:* the session simulation shows at least 3 different tiers being the best buy at different times.
5. **Three stage shifts** change the board (new space, new verb), roughly at 20 min, 1 h and 3 h of play; the theme
   explains each (the pool → the turtle's garden → the deep spring).
6. **Stillness (prestige):** square-root formula (to double it, earn about 4× your last run); first available after the
   second stage shift; the confirmation shows exactly what you keep and what resets, and the new rate.
7. **Golden pearls are a bonus, never a gate:** without clicking a single golden pearl, every stage shift and Stillness
   is reachable within 1.5× the time. *Test:* the session sim without golden events.
8. **No time-gates, no dailies:** nothing is limited per real day except the dream (a gift, not a currency); no
   streaks, no losses for missing a day.
9. **Rest is the best strategy:** the highest income per real minute comes from *not* clicking (idle multiplier rises
   while you leave the Grotto alone, up to ×2 after 2 minutes, reset by clicking). The theme is the mechanic.
10. **Click feel:** every click gives a pearl pop, a soft chime (varied pitch), and a ripple; bulk buy ×1/×10/max.
11. **No destructive setting without a confirmation and an undo** (and saves are versioned already).
12. **Numbers stay readable:** suffixes (thousand, million…) up to 10^33, then scientific; never more than 4
    significant digits on screen.

## Apply next (code, assets, docs)

- When the Grotto is built (milestone M4): `src/systems/grotto.ts` with the price table and a session simulator; unit
  tests for rules 1, 3, 4, 6 and 7; the stage shifts; Stillness; the "While you slept…" panel; the idle multiplier
  (rule 9).
- `docs/design.md` §6: add rules 1–12 and the rest-is-the-strategy decision; note it in `docs/decisions.md`.
- Story: the Gardener's lines for each stage shift and for Stillness, to the voice sheet ("riddles that turn out to be
  literal").

## Open questions (and how we'd test them)

- Is ×2 for leaving it alone enough to make players actually rest? *Test:* playtest; watch how often players click
  after the multiplier is explained.
- Does a 12-hour offline cap feel stingy? *Test:* ask after a weekend away; tapering should avoid a hard wall.
- How long until the first stage shift feels right (20 min?) *Test:* time 5 first sessions.

## Self-audit

- [x] 4–6+ full sources, 2+ Tier 1: Pecorella I and III (T1), Pecorella's GDC talk coverage (T1), Idle Idol devs (T1),
  Vice on Paperclips with Lantz quoted (T2), A Dark Room GDC review (T2), IF50 (T2), Wikipedia (T2), Steam reviews (T3).
- [x] Leads followed: Pecorella I → III and his talk; Paperclips → A Dark Room (same search, the other narrative idle
  classic) → IF50; Idle Idol (from Pecorella's search) for practice. Logged.
- [x] Disagreement: Pecorella frames retention as the genre's strength; Lantz frames compulsion as the *subject* to be
  examined; Cookie Clicker players call its gates "just time-gating". We side with health: no gates.
- [x] Player complaints: Cookie Clicker's most helpful negative Steam reviews.
- [x] Rules are specific and testable (rates, caps, simulations).
- [x] No snippets relied on; blocked sources listed above.
- [x] Saturation: IF50 repeated Vice's points about Paperclips; the math sources agree. Gap: Part II (alternative growth
  models) was unreachable.

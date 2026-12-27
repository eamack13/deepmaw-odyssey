# Research Batch 2, topic 6: launch / upgrade games (Skyward: Learn to Fly)

Method: `docs/research-protocol.md`. Everything below is from sources I opened and read in full, unless it says otherwise.
"Source says" and "our reading" are kept apart.

## Question tree

**Root:** what makes a launch-and-upgrade game (Learn to Fly, Burrito Bison, Toss the Turtle) satisfying for a whole
playthrough instead of a grind, and what does that mean for a 3D Skyward?

1. How soon should the first satisfying launch come, and is it fun with no upgrades at all?
2. How often must the player be able to afford something, and how big must each upgrade feel?
3. How do you make an upgrade *visible* (the player sees and feels the change)?
4. What should the camera do at speed and at height, so the craft is always framed and the player can read what's ahead?
5. How do crashes and run ends stay quick, funny and informative ("what do I buy next")?
6. Which skills can beat raw stats (timing, skimming, rings, boost timing)?
7. How do you teach the mechanics without walls of text?
8. `[NEW]` How should the upgrade cost curve be shaped (and how do you balance it without playing for hours)?
9. `[NEW]` What does "game feel" mean for a craft you steer only up and down (one axis, few inputs)?
10. `[NEW]` Where do the big moments come from: big walls, milestones, a rival, the world itself?

## Research log

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|
| 1 | Protocol's starting source: "The design of Vlambeer's Luftrausers" | listed starting point | gamedeveloper.com/design/the-design-of-vlambeer-s-luftrausers | — | **Dead:** the URL redirects to Game Developer's design index; I searched for the real equivalent (row 2) | — |
| 2 | "Luftrausers design Vlambeer gamedeveloper" | find the real article | https://www.gamedeveloper.com/audio/q-a-why-vlambeer-returned-to-its-roots-with-i-luftrausers-i- | 1 | Rami Ismail: a skilled player beats the final boss "without unlocking a thing"; unlocks change *style*, not the skill ceiling; the focus was "everything feels great" (momentum, spectacle, barely surviving). Each of 125 plane builds has its own music layer combination | Can our upgrades change *how it sounds* as well as numbers? (Q3) |
| 3 | Lead from row 2: Vlambeer's remake felt better than the original jam game | how they knew it felt right | (same Q&A) | 1 | They rebuilt from memory of how it *felt*; when they finally played the original it was "boring and flat". Feel is tuned against an imagined target, not a spec | How do we test feel? → Swink (row 7) |
| 4 | "Burrito Bison Juicy Beast postmortem" | Burrito Bison is a listed study game | https://www.gamedeveloper.com/business/in-case-of-emergency-make-burrito-bison-3 | 1 | Yowan Langlais (Juicy Beast): removed every mini-game HUD; the object itself shows what it does (a gummy with a punching glove punches down); hit timing lives in the enemy's idle animation; the giant wall became carvable, and carved cake *stays* between runs so progress is visible; auto-slam when falling from high enough; health bars made progress legible | Is "visible persistent progress in the world" a rule? (Q3, Q10) |
| 5 | Kongregate's Burrito Bison Q&A; Juicy Beast's own making-of page | second Juicy Beast source | blog.kongregate.com/burrito-bison-q-a-with-juicy-beast; juicybeast.com/?p=4378 | — | **Blocked:** the proxy refused both hosts. Not used | — |
| 6 | Lead from row 4 ("launching game … like any you played in your browser"), searched for a developer who studied Learn to Fly directly | a dev who compared the genre's best and worst | https://eieio.games/blog/sisyphus-needs-a-nap | 1 | Nolen Royalty replayed Learn to Fly 1–3, Burrito Bison Revenge and Toss the Turtle before making his own launcher. **Learn to Fly felt good:** enough money after about every flight to buy something, and each upgrade, though small, is *noticed*. **Burrito Bison felt bad:** several launches between purchases; upgrades like "a helper will sometimes appear" that then didn't appear for runs. His rule: balance so an average run buys the next level; big "gadgets" are paid for by achievements reached naturally. Lesson: balance holistically (give yourself infinite money, add every system, *then* balance) | Disagreement with row 4: Juicy Beast's own players loved BB; why did it feel bad to him? (F2P stretch, row 4's "Video Ads" section) |
| 7 | "Game feel" (Batch 1 lead: Steve Swink) | Q9: feel with few inputs | https://www.gamedeveloper.com/design/game-feel-the-secret-ingredient | 1 | Swink's six parts: input, response, context, polish, metaphor, rules. A one-button input can still feel sensitive if the *response* varies across time and state (Strange Attractors, Mario's jump). Context: objects spaced relative to the avatar's motion give it meaning. Metaphor: players bring expectations ("a penguin in a rocket" should wobble, not handle like a jet) | How do we space rings, updrafts and rocks against our craft's turning circle? |
| 8 | Q4 camera; lead from Batch 1 three.js notes to side-scroller cameras | the overhaul's camera bug ("craft disappears off camera") | https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers | 1 | Itay Keren: lerp smoothing can let a very fast subject hit the screen edge before the camera catches up; physics smoothing (SmoothDamp) is smoother but lags; *projected focus* (aim at position + velocity × t) keeps what's ahead in view; forward focus about 25% of the screen ahead; zoom-to-fit frames everything that matters (Smash Bros. zooms out as players spread) | Combine: projected focus + zoom out with speed and height |
| 9 | Q2/Q8 cost curves | how to set upgrade prices | https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i | 1 | Anthony Pecorella (Kongregate): cost = base × growth^owned, production grows slower, so costs eventually outrun income; multiplier steps (×2 at 25 and 50 owned) bump you back up; if the newest purchase always dominates, older choices stop mattering. Bulk-cost and max-affordable formulas | Our run income must grow with distance roughly as fast as prices grow |
| 10 | Q2/Q3: upgrade design failure modes | find a critic who disagrees | https://www.gamedeveloper.com/design/how-to-power-up-players-with-upgrades | 2 | Josh Bycer: don't put major upgrades (damage, health) beside minor ones (reload, zoom) on one currency: they're false choices; the player should be able to buy every major upgrade through normal play; allow a respec if choices can trap you | Learn to Fly 3 players asked for bulk upgrade/downgrade (row 13) |
| 11 | Alto's Adventure (listed study: feel and beauty) | how a beautiful runner keeps "one more go" | https://www.vice.com/en/article/powder-play-the-making-of-altos-adventure-851 | 2 (journalism, quotes the devs) | Ryan Cash (Snowman): playtesters kept playing until 4 a.m.; weather, day-night and nature were added late and made it; you beat your best distance as a thrill; tricks chain into score multipliers, so skill beats distance | Day and weather as reward (Q10) |
| 12 | Tiny Wings (listed study) | skill beats stats: timing on hills | https://en.wikipedia.org/wiki/Tiny_Wings | 2 | The whole game is timing taps to dive down hills and release to fly up them; inspired by Nathan McCoy's Wavespark. Illiger interviews (Kill Screen, App Agent, GameStar) **blocked** by the proxy | Our "skim" and "dive" should be a timing skill like this |
| 13 | Player complaints: Learn to Fly 3 on Steam | Tier 3: what players feel | https://steamcommunity.com/app/589870/reviews/?browsefilter=toprated ; .../negativereviews/ ; .../discussions/0/ | 3 | Top review praises that "everything can be unlocked for free with very little grinding", clearly listed goals, and the community's guides on "what all of the unlocks and parts do" (i.e. the game doesn't explain them itself). Negative reviews are mostly about lag. Forum threads: "Bulk upgrading/downgrading", "How to beat story mode in 6 days" (players race the day count). The Steam store page and Reddit were **blocked** (403) | Explain parts in-game; offer a quick "buy best next" |
| 14 | Lead from row 6: "Toss the Turtle", Learn to Fly 2 | Q5 crashes | — | — | Not read: no developer-written source found in reach; the Flash games themselves can't be played here | Open question (below) |

**Blocked or dead sources (not relied on):** the protocol's Luftrausers URL (redirect), Kongregate blog, juicybeast.com,
Kill Screen, App Agent, GameStar, the Steam store page, Reddit, gamegrin.com, and web.archive.org (connections reset
during this session).

## Notes by source (source says → our reading)

- **Ismail (Luftrausers):** says a good player can win with nothing unlocked; a bad one dies in thirty seconds whatever
  they use. Unlocks change the *character* of the plane, and each part has its own music layer.
  → *Ours:* upgrades should change how the craft looks and sounds, not only numbers. The first flight must already feel
  great, with nothing bought.
- **Langlais (Burrito Bison 3):** says the HUD for mini-games was hard to understand and distracting, so they removed it
  and made the shapes explain themselves. The old all-or-nothing wall gave no feedback; the carvable wall shows
  progress that persists between runs. They removed the tutorial text for hit timing ("who likes that?").
  → *Ours:* signs and hazards must explain themselves by shape. Use persistent world marks (your best-distance flag stays
  planted in the sea).
- **Royalty (Sisyphus Needs a Nap):** says Learn to Fly works because you can buy *something* after nearly every flight
  and each purchase is felt; Burrito Bison Revenge didn't, for him, because purchases were rare and some had invisible
  effects. Balance after every system exists, not before.
  → *Ours:* a hard rule on affordability and a test that simulates runs.
- **Swink (Game Feel):** says sensitivity can come from the *response* even with a one-button input: change over time
  (acceleration), across states (ground/air), across combinations. Objects spaced too tightly feel oppressive; too wide
  feel trivial.
  → *Ours:* the current arrow keys snap the pitch target (owner: "far too sensitive"). Input should ramp up over time,
  and the turn rate should depend on speed.
- **Keren (Scroll Back):** says lerp alone loses a fast subject; projected focus and zoom-to-fit keep what matters in the
  frame.
  → *Ours:* the "craft disappears off camera" bug is a framing problem: aim the camera at position + velocity × 0.6 s,
  and pull back (wider) with speed and height, clamped so the craft is always inside the middle 70% of the screen.
- **Pecorella (Math of Idle Games):** says exponential costs against slower production create the "seesaw", and
  multipliers reset the balance.
  → *Ours:* prices grow about 1.5× per level; distance (and so income) grows with upgrades; checked by a balance test.
- **Bycer (Upgrades):** says mixing major and minor upgrades on one currency creates false choices and traps.
  → *Ours:* keep five clear lines (ramp, glider, sled, rocket, payload), each major; quality-of-life comes free.
- **Cash (Alto's Adventure):** says the nature, weather and day-night were added late and made the game; passing your
  best distance is a thrill; trick chains beat raw distance.
  → *Ours:* the sky changes as you go further (dawn → clouds → storm → night), and your previous best is marked.

## Principles

1. **The first launch is already fun** (Ismail; Royalty; Batch 1 onboarding rule "no wall of text").
2. **Buy something after nearly every run, and feel it** (Royalty, with Learn to Fly as the example; Pecorella for the
   curve; Bycer on false choices).
3. **Progress is visible in the world**, not only in a number (Langlais's carvable wall; Alto's best-distance thrill).
4. **The response, not the input, carries the feel** (Swink): smoothing, ramp-up, speed-dependent turning, an obvious
   angle ↔ speed relationship.
5. **The camera frames the craft and what's ahead** (Keren): projected focus, zoom-to-fit.
6. **Things explain themselves by shape** (Langlais's affordances): updrafts look like rising air, rings look like
   rings, a rock looks hard.
7. **Skill can beat stats** (Ismail; Tiny Wings; Alto's chains): skimming, ring chains and well-timed boosts pay
   more than raw distance.

## What great games do (concrete)

- Learn to Fly: something to buy after nearly every flight; small but noticeable upgrades; clearly listed goals
  (Royalty; Steam review).
- Burrito Bison: Launcha Libre: carvable walls that keep their damage; enemies whose idle animation is the timing cue;
  auto-slam from high enough (Langlais).
- Luftrausers: each part changes the soundtrack; a pro can win with nothing (Ismail).
- Tiny Wings: one input, all timing, on terrain shaped for it (Wikipedia).
- Alto's Adventure: weather and day-night as wonder; trick chains multiply score (Vice).

## Failure modes and player complaints

- Several launches between purchases, and purchases with invisible effects (Royalty on Burrito Bison Revenge).
- A game stretched for ads loses the condensed two-hour arc (Langlais admits the web audience disliked it).
- Players had to rely on community guides to learn what parts do (Steam review, row 13): the game didn't explain.
- No bulk buying/selling of upgrades (Steam forum thread title, row 13).
- Over-sensitive controls and opaque stalling (our own owner feedback, `docs/feedback.md` #2 §4).
- The camera losing a fast object (Keren's lerp caveat; our "craft disappears off camera" bug).

**Disagreement:** Juicy Beast's numbers show Burrito Bison players loved it (4.8–5/5 on mobile), while Royalty found it
a chore. The difference is the F2P stretch (Langlais: "take the original 2 hour experience and stretch it"). Our game is
not F2P, so we follow the condensed Learn to Fly arc: a full Skyward chapter takes about 1–2 hours.

## Our rules for Deepmaw: Odyssey (numbered, testable)

1. **Zero-upgrade launch:** with nothing bought, the first flight reaches at least the first ring line and pays enough
   for one upgrade. *Test:* a simulated default run's income ≥ the cheapest upgrade.
2. **Affordability:** across the first 20 simulated runs (average play, buying the cheapest useful upgrade each time),
   the player can buy at least one upgrade after ≥ 80% of runs, and never goes 3 runs without one.
3. **Every level is felt:** each upgrade level changes at least one of distance (≥ +6% on the simulated run), a visible
   part on the craft, or a sound layer. *Test:* the sim shows +distance per level; the craft model shows ≥ 3 visual
   stages per line.
4. **Inputs ramp:** pitch input accelerates from 0 to full over ≥ 0.25 s and decays over 0.15 s; the turn rate falls as
   speed falls; with no input the craft eases back to a gentle glide angle (assist, on by default).
5. **Stalls are readable and forgiving:** a stall warning (sound + wobble + a hint) shows ≥ 0.8 s before a stall;
   recovery is "nose down", and takes ≤ 1.5 s. A stall never ends a run by itself.
6. **Angle ↔ speed is obvious:** diving visibly speeds you up (wind lines, rising pitch of the wind sound); climbing
   visibly slows you.
7. **The camera always frames the craft:** projected focus (position + velocity × ~0.6 s), zoom-to-fit with speed and
   height, the craft always inside the middle 70% of the screen. *Test:* an automated flight with random inputs checks
   the craft's screen position every frame.
8. **No stuck state:** a run always ends within 4 s of the craft coming to rest or sinking. *Test:* the automated
   flight asserts a run ends.
9. **Self-explaining world:** updrafts, rings, flocks and hazards are recognisable by shape, with a one-time
   contextual hint the first time each appears (Batch 1 hints system), never a text wall.
10. **Persistent marks:** your best distance is a flag in the sea that you fly past; a "new best" moment when you do.
11. **Skill pays:** a ring chain or a clean skim pays at least as much as 20% more distance would. A good player can clear
    the first zone's goal with half the upgrades a casual player needs.
12. **Run summary explains what to buy:** after every run, a summary with distance, best, coins earned and *one*
    recommended next upgrade with its visible effect ("Longer wings: you'll glide 12% further").
13. **First-flight tutorial is played, not read:** the first flight pauses the world for one prompt at a time
    (launch, pitch, boost, glide), each ≤ 6 words, beside the craft, and resumes on use.
14. **Upgrades are major, one currency** (Bycer); bulk "buy next" in the shop; refunds allowed (respec) for free.

## Apply next (code, assets, docs)

- `src/systems/skyward.ts`: add a run simulator (deterministic bot) for rules 1–3 and 11, with unit tests; retune
  stall, lift and drag (rules 5–6); price curve about ×1.5 per level.
- `src/realms/skyward/flight.ts`: input ramp, assist, stall warning, camera with projected focus and zoom-to-fit,
  the stuck-state guard, best-distance flag, the first-flight tutorial; then the 3D presentation (three.js scene: sky,
  sea, clouds, the island ramp, the penguin and craft), per overhaul §4.
- Shop: visible effect line per upgrade; "buy next" button; refund.
- Assets: the penguin (OpenGameArt CC0, converted with Blender headless), craft parts with 3 visual stages per line.
- `docs/story.md`: Pip and Bramble's voice sheets already exist; rewrite their Skyward lines to them.
- New e2e scenario: an automated flight with random inputs (camera framing, no stuck state, no console errors).

## Open questions (and how we'd test them)

- How long should one flight last? Our TS = 2.6 makes flights "tens of seconds"; Learn to Fly flights are about 20–40 s.
  *Test:* time 10 runs in a playtest; aim for a median of 25–35 s.
- Do Toss the Turtle-style "bounce" mechanics (skipping on water) fit our sea? Not researched in depth (no developer
  source in reach). *Test:* prototype a skim-bounce and check rule 11's payout.
- Is mouse-aim steering better than keys on a trackpad? *Test:* the owner's next playtest, both modes available.

## Self-audit

- [x] Read 4–6+ full sources, 2+ Tier 1: Ismail Q&A (T1), Langlais's Burrito Bison 3 making-of (T1), Royalty's Sisyphus
  postmortem (T1), Swink's Game Feel (T1), Keren's Scroll Back (T1), Pecorella's Math of Idle Games I (T1), Bycer (T2),
  Vice on Alto (T2), Tiny Wings (T2), Steam reviews and forum (T3).
- [x] Followed at least 3 leads (rows 3, 6, 7, 8, 9 are leads from earlier rows or Batch 1) and logged them.
- [x] Found disagreement: Burrito Bison loved by its players (Langlais's numbers) vs. a chore to Royalty; explained by
  the F2P stretch.
- [x] Player complaints: Steam (guides needed to understand parts; bulk upgrade threads), Royalty's complaints as a
  player, our owner's feedback.
- [x] Every rule is specific and testable (numbers or a named test).
- [x] No snippets relied on; blocked sources listed above (Kill Screen, App Agent, GameStar, Kongregate, Juicy Beast,
  Steam store, Reddit, archive.org).
- [x] Saturation: Bycer and Alto repeated points already in hand (visible progress, skill pays); Steam added little new.
  The one gap is a developer source for Learn to Fly itself and Toss the Turtle; none was reachable.

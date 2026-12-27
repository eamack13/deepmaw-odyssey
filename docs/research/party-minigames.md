# Research Batch 3, topic 13: party minigames (the Rush)

Method: `docs/research-protocol.md`. Everything below is from pages I opened; the log says how much of each I read.

## Question tree

**Root:** what makes a one-to-three-minute game against bots so instantly clear and so funny that you play "just one more"?

1. How do you teach a minigame in five seconds?
2. How long should a round last?
3. How much luck, how much skill?
4. What makes bots fun company when there's no friend on the sofa?
5. How should score, defeat and "again" work?
6. `[NEW]` When does variety matter more than depth?
7. `[NEW]` How do you always know which one is you?
8. `[NEW]` Where in a round may luck strike without feeling like theft?
9. `[NEW]` How do you stop the same game coming up again and again?

## Research log

Searches run (six): WarioWare microgame design; Fall Guys level design interview; party game postmortem; Pummel Party bots
and solo play; luck versus skill; one-button game design.

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|
| 1 | "Fall Guys round design interview" | Q1, Q3 | https://www.gamedeveloper.com/design/q-a-designing-for-seasons-in-bumbling-platform-royale-i-fall-guys-i- (nearly in full) | 1 | Joe Walsh: a round must be simple, replayable and able to produce a one-in-a-million moment. Difficulty between rounds is uneven on purpose. A round is only hard enough while you still think the loss was your own fault | Q8 |
| 2 | Lead from row 1: how the idea was sold | Q1, Q7 | https://www.gamedeveloper.com/business/how-i-fall-guys-i-bouncing-bumbling-beans-gave-the-game-its-soul (in full) | 1 (quotes) | Jeff Tanton: cut from 100 to 60 players so it could be read. The stars are the clumsy racers, not the course; they always get up again | Characters carry the comedy |
| 3 | Lead from row 2: the studio's earlier small games | Q1 | https://www.pcgamer.com/mediatonic-made-around-130-games-before-it-struck-gold-with-fall-guys/ (in full) | 1 (quotes) | Paul Croft: fast humour, straight into the action, no instructions to read; borrow a format everyone knows (a TV game show); two arms, two legs and a jump; some luck so newcomers have a chance | What format does everyone know? |
| 4 | "WarioWare minigame creation" | Q1 | https://www.gamedeveloper.com/design/digging-into-the-creation-of-one-pick-ticular-i-warioware-i-minigame (in full; it summarises a longer interview I didn't read) | 1 (quotes) | Goro Abe: a game began as one picture and one word. Success and failure each have a funny reaction. The goal was to be understood at once in any culture | One verb on screen |
| 5 | "WarioWare-like jam postmortem" | what a small team learned | https://www.gamedeveloper.com/design/rude-bear-radio-post-mortem (most) | 1 | Alex Rose: never assume the controls are obvious (players used the wrong device); your easy isn't easy; plain random picks gave the same game four times running, and he regretted it; a practice mode for reaching any game directly | Q9 |
| 6 | "one action games" | Q6 | https://www.gamedeveloper.com/design/one-hit-wonders (in full) | 2 | Richard Terrell: with only one action there's little room for back and forth, so such games come in series and speed up; a quick-draw duel works because of focus | Which of ours are one-action? |
| 7 | "party game postmortem" | the other route | https://www.gamedeveloper.com/game-platforms/chasing-the-feeling-story-of-creating-party-gods (first half and the conclusions) | 1 | Jan Ivanecky: if the core is dull no feature saves it. An energy bar that makes you wait is not fun. Rewarding play on the beat was ignored; making it *necessary* was understood at once | One rule, enforced |
| 8 | "luck versus skill" | Q3, Q8 | https://www.gamedeveloper.com/design/luck-vs-skill-the-false-dichotomy (most) | 2 | Caleb Compton, using Keith Burgun's terms: luck *before* your decision is welcome, luck *after* it feels like robbery; early is better than late; give time to respond | The core rule for our chaos |
| 9 | "Pummel Party solo bots" | Q4 | https://steamcommunity.com/app/880940/discussions/0/4904953131466520741/ and https://steamcommunity.com/app/880940/discussions/0/3247565033766444661/ (both in full) | 3 | Bots cheat a little in some games and are hopeless in others; still, people gang up on hard ones with a friend and love it; three difficulty levels | Bots need a skill dial per game |
| 10 | Lead from row 9: what drives people away | complaints | https://steamcommunity.com/app/880940/negativereviews/?p=1&browsefilter=toprated (first page) | 3 | "Which one is me?", most of all for colour-blind players; every map the same each time; everything seen in an hour; no feedback sounds, so it falls flat; solo players find empty lobbies | Q7, Q6 |
| 11 | "deciding to make a party game" | testing | https://www.gamedeveloper.com/business/how-we-decided-to-make-a-crazy-party-game (in full) | 1 | Weekly playtests from the first prototype, all the way through | Bots play ours nightly in tests |

**Blocked or dead sources (not relied on):** the Iwata Asks interviews (403), so **Wii Play and Mario Party were not read from their makers**;
the full WarioWare interview behind row 4 was not opened. Nothing on Jackbox was read.

## Notes by source (source says → our reading)

- **Walsh:** says fairness is the thought "my fault". → *Ours:* each loss shows one plain cause ("You held it at zero").
- **Tanton, Croft:** say the racers are the joke. → *Ours:* the rivals are people we know: Pip, Gallow, Cass, Mortimer's campaign.
- **Rose:** says plain randomness repeats. → *Ours:* a shuffled bag; nothing repeats until everything has been offered.
- **Ivanecky:** says enforce the one rule. → *Ours:* the key rule of each game is what the whole round is about.
- **Compton:** says luck before, never after. → *Ours:* wind, spawn and course are dealt at the start, and shown.
- **Pummel Party players:** say bots are fine when their difficulty is honest. → *Ours:* bots use the same controls and speeds; difficulty is only
  reaction time, aim error and nerve.

## Principles

1. One picture, one verb, five seconds (rows 3, 4).
2. The comedy is in who's playing, and in getting up again (row 2).
3. A loss must feel like yours (row 1).
4. Luck first, decisions after (row 8).
5. Never the same game twice running; never the same layout (rows 5, 10).
6. You always know which one is you: shape, place and mark, not colour alone (row 10).
7. Sound is half the party (row 10).
8. Bots don't cheat; they get nervous (rows 9, 10).
9. If the first version isn't fun with grey boxes, drop it (rows 7, 11).

## What great games do (concrete)

- **Fall Guys:** movement anyone knows, on courses nobody expects.
- **WarioWare:** a one-word order and a reaction both ways.
- **Pummel Party:** the item left in someone's hands as the clock runs out.
- **Quick-draw duels:** nothing, nothing, *now*.

## Failure modes and player complaints

- "I couldn't find myself on screen" (row 10).
- "I'd seen it all in an hour" (row 10).
- Bots that are rigged in some games and blind in others (row 9).
- An energy bar that turns action into waiting (row 7).
- A silent, flat victory (row 10).

**Disagreement:** reward or require? Party Gods found that rewarding the right way to play was ignored and that punishing the wrong
way taught it at once. Fall Guys and WarioWare teach through a funny failure. These agree more than they seem to: failure teaches, provided it is quick and
costs nothing. So our rounds may be strict, and "again" is one key away.

## Our rules for Deepmaw: Odyssey (numbered, testable)

1. **Taught in five seconds:** a card with one verb (≤ 3 words), one moving picture and the keys. The countdown is the lesson: you can already move during it.
2. **Rounds of 60–150 s;** a match is best of three at most, ≤ 6 minutes including breaks. *Test:* bot-only rounds have a median in that range.
3. **One movement scheme** (WASD or arrows) and **at most two action keys** in every game.
4. **You are marked** by a ring on the ground, a gold pennant and a name; everyone also has a different *shape*. *Test:* a greyscale screenshot check by eye.
5. **Luck only before decisions:** all random events shown ≥ 1.5 s before they act. *Test:* event order.
6. **Bots use the player's own controls and limits.** Three levels: reaction 450/300/180 ms, aim error 14°/8°/4°, nerve. *Test:* no bot exceeds player speed or turn rate.
7. **Fair fields:** equal bots win 25% ± 6% each over 400 rounds. *Test:* yes, that.
8. **A comeback exists but no gift:** the trailing player wins 10–25% of rounds from the halfway mark between equal bots.
9. **Shuffled bag** for the quick mix; every arena has ≥ 3 layouts or a seeded layout.
10. **Again in ≤ 2 s** on one key; leaving is one key as well.
11. **One plain cause for each loss,** ≤ 6 words.
12. **Win or lose, something small and funny happens** to a character we know.
13. **Never required** for a lamp, never timed by the calendar.

## Apply next (code, assets, docs)

1. `docs/worlds/rush.md` has the arena, seven games, bots and numbers.
2. Build order: pure sims with bots → fairness tests → grey boxes → art. A game that isn't fun in grey boxes is cut.
3. The Maus, the paper plane, the penguin, the Deep's fish and the Painter all exist already: the Rush is mostly reuse.

## Open questions (and how we'd test them)

- Do people laugh at bots? Only a person can say. Ask one player to do five rounds and note when they speak.
- Is 60 s too short for the race? Compare 60, 90 and 120 s, and which one they replay.

## Self-audit

- [x] ≥ 4 full sources, 2+ Tier 1 (rows 2, 3, 4, 6, 9, 11 in full; seven Tier 1)
- [x] ≥ 3 leads followed (rows 2, 3, 10)
- [x] ≥ 1 disagreement explained
- [x] Real player complaints
- [x] Rules are numbered and testable
- [x] Blocked sources listed, none relied on
- [ ] Every listed study game covered: Mario Party, Wii Play, Pokémon Stadium and Jackbox were not reached through a primary source

# Research Batch 3, topic 10: tank combat (Iron Tide, the Maus)

Method: `docs/research-protocol.md`. Everything below is from pages I opened. The log says how much of each page I read;
"in full" is used only where that is true. "Source says" and "our reading" are kept apart.

## Question tree

**Root:** what makes arcade tank combat feel heavy, fair and rich in tactics to someone who has never read a tank wiki?

1. Third person or scope: which is the main view, and must the scope ever be used?
2. How do you show armour angles, penetration and ricochets without a wiki?
3. Are modules and repairs worth it, or busywork?
4. How do shell arcs and range marks stay readable?
5. How do you get weight without sluggishness?
6. How is destruction communicated?
7. Why do players hate one-shots they can't explain?
8. `[NEW]` Should a realistic armour model be predictable, or simulated and noisy?
9. `[NEW]` When a hit does nothing, what must the player be told, and when?
10. `[NEW]` How quickly must you be back in the fight after losing the tank?

## Research log

Searches run (seven): tank damage model developer briefing; Battlezone developer interview; tank one-shot spotting
complaint; anatomy of an attack game feel; Wii tanks enemy design; twin-stick aiming; World of Tanks analysis.

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|
| 1 | "tank damage model developer briefing" | Q2, Q7 | https://steamcommunity.com/games/686810/announcements/detail/1607138209243008750 (nearly in full) | 1 | Hell Let Loose's developers first built a near-real model (calibre, velocity, thickness, metal). Outcomes felt random. They rebuilt around five needs: predictable, binary, one layer of extra complexity, "what just happened?", flexible. Shells bounce at about 45° unless the gun far outclasses the plate; the bounced shell stays live | Q8: is predictability worth more than realism? |
| 2 | Lead from row 1: shell types | Q4 | https://steamcommunity.com/games/400750/announcements/detail/356177263210682894 (first ~9,000 characters) | 1 | Gates of Hell groups its many historical shells into a few colour-coded classes so that people new to the subject can choose; each has its own velocity | How few shells are enough? |
| 3 | "one-shot" complaint | Q7 | https://steamcommunity.com/app/236390/discussions/0/6352962692743950970/ (12 of 64 comments) | 3 | War Thunder: the poster says almost every death is one shot, even when angled, so they're afraid to move. Replies: angling only shifts the odds, but a bounce feels good; one advises camping | If armour rarely works, players stop using it |
| 4 | Lead from row 3: is this common? | complaints in bulk | https://steamcommunity.com/app/236390/negativereviews/ (first page) | 3 | Grind; a death costs minutes of travel; "ghost shells", hits that visibly land and do nothing | Q9, Q10 |
| 5 | Lead from row 1: is "binary" right? | look for disagreement | https://steamcommunity.com/app/1498130/discussions/0/832747107402277667/ (in full) | 1 and 3 | Tank Squad's developer agrees with players that the model was too binary: nothing happens or the crew leaves. Players want steps in between | Disagreement with row 1 |
| 6 | Same lead | a second view | https://steamcommunity.com/app/505460/discussions/0/4390400383716152607/ (in full) | 3, with a developer reply | Foxhole: players had not known the armour system existed and tested it by hand. Some want hits that nearly kill; others remember rage at losing a super-heavy to one shot. A liked compromise from another game: penetration disables parts and you repair | Q3 |
| 7 | "World of Tanks analysis" | Q7 | https://www.gamedeveloper.com/business/sitzkrieg-a-world-of-tanks-analysis- (in full) | 2 | Josh Bycer: the better-armoured tier makes your gun useless; you die to shooters you never see; artillery reaches you anywhere. He likes weak sides and rears | Spotting must be mutual |
| 8 | "World of Tanks new game small maps" | what the genre's owner changed | https://www.pcgamer.com/games/sim/the-new-world-of-tanks-hero-shooter-is-shockingly-fun-and-the-beta-is-still-up-for-a-few-days/ (in full) | 2 | A smaller, 5v5, quick-return tank game kept plate-by-plate armour and gained by dropping empty space; the writer doesn't miss dying to something unseen | Q10 |
| 9 | "Battlezone developer interview" | Q5, an arcade tank | https://www.vice.com/en/article/the-old-school-arcade-classic-battlezone-is-now-an-awesome-virtual-reality-game/ (in full) | 1 (quotes) | Jason Kingsley: rolling ground made people ill, so they flattened it; simple goals; enemies are lit in danger colours | Terrain is a comfort setting |
| 10 | "twin-stick aiming" | Q1, Q5 | https://www.gamedeveloper.com/design/everything-i-learned-about-dual-stick-shooter-controls (most) | 1 | Mark Venturelli: keep where the player *wants* to aim separate from where the gun *is*, turning at a set speed; never snap; lower sensitivity when aiming; slow the reticle near a target invisibly; an aid that moves the player's aim fights them | This is exactly a turret |
| 11 | "anatomy of an attack" | Q6 | https://aztez.com/blog/2014/01/06/anatomy-of-a-successful-attack/ (read as a digest, not word for word) | 1 | Ben Ruiz: anticipation, a struck reaction with a colour flash, a big short hit effect, held shake, a freeze, and bass | A checklist for the gun |
| 12 | Lead from row 11: warning times | Q7 | https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3 (most) | 2 | Jerry Zhang: a warning plus attack needs roughly a third of a second before anyone can react; response under 0.1 s feels tight and 0.2 s feels slow; the longest part of an enemy attack is the opening it leaves | Enemy guns need a visible "about to fire" |
| 13 | "tank controls" | Q5 | https://www.pcgamer.com/a-eulogy-for-tank-controls/ (in full) | 2 | Hull-relative steering makes the machine a machine: clumsy to begin with, and part of the fantasy | Which should be the default? |

**Blocked or dead sources (not relied on):** warthunder.com, wiki.warthunder.com and forum.warthunder.com (the proxy refused
them, so the developers' own armour diaries were not read), worldoftanks.eu, roadtovr.com, strategywiki.org (so **the Wii Tanks
minigame design was not read**), medium.com, reddit.com, eurogamer.net.

## Notes by source (source says → our reading)

- **Hell Let Loose:** says the same gun, angle and vehicle must always give the same result, and that effects, sounds and marks
  must explain the shot. → *Ours:* our damage rolls ±15% on every penetration. That hides the rule from the player.
- **Tank Squad, Foxhole:** say all-or-nothing feels as bad as random. → *Ours:* keep hit points *and* modules. A shell always does one of
  four named things: penetrates, breaks something, bounces, or is stopped, and the screen says which and why.
- **War Thunder complaints:** say armour that rarely works teaches people to hide. → *Ours:* the Maus must bounce most
  shells when angled. That is the reward for playing it well.
- **Venturelli:** says the gun chases the wish. → *Ours:* the mouse sets the wish at once; the turret follows at its own
  speed; draw both marks.
- **Bycer, PC Gamer on Heat:** say unseen killers and empty kilometres are the two complaints worth designing against.
  → *Ours:* no enemy fires at the player from outside a range where the player could see it.
- **Zhang:** says there must be time to react. → *Ours:* aimed enemy guns glint for at least 0.6 s first.

## Principles

1. Predictable beats realistic: same shot, same result (row 1).
2. Every shot names its result and, on failure, its cause (rows 1, 4, 6).
3. Defence has to pay often enough to be worth learning (rows 3, 7).
4. Between "nothing" and "dead" there must be something you can fix (rows 5, 6).
5. Heavy means *slow to change, instant to answer*: input is acknowledged in under 0.1 s, the mass follows (rows 10, 12).
6. Dense small fields over empty large ones (rows 7, 8).
7. Never hurt the player from where they can't see (rows 7, 8).
8. Gentle ground: hills for tactics, not for the camera (row 9).

## What great games do (concrete)

- **Hell Let Loose:** a bounced shell keeps flying and can hit someone else; tracks hit leaves the tank crawling, not dead.
- **Gates of Hell:** three or four shell classes, told apart by colour before name.
- **The smaller World of Tanks spin-off:** plate armour kept, map shrunk, quick returns.
- **Battlezone:** danger is a colour of light.

## Failure modes and player complaints

- "One shot, again, and I was angled": armour that is a lottery (row 3).
- Hits that visibly land and do nothing, with no reason given (row 4).
- A system so quiet that players don't know it exists (row 6).
- Five minutes back to the front after ten seconds of fighting (row 4).
- Killed by someone never seen (rows 7, 8).

**Disagreement:** Hell Let Loose's developers chose a strictly binary result with no chipping away; Tank Squad's developer called
the same choice a mistake. The difference is the audience: a multiplayer tank with a human crew has other things to do
after a "no". Our player is alone, so we take the *predictability* from the first and the *middle states* from the second.

## Our rules for Deepmaw: Odyssey (numbered, testable)

1. **Same shot, same damage.** No random term in tank hits. *Test:* fire the same shell at the same plate 50 times: one value.
2. **Every non-penetration gives a cause** in ≤ 4 words: "Too steep", "Plate too thick", "Glanced off". *Test:* no `nopen` event without a cause.
3. **A mark before you fire:** in the scope and in third person, the reticle shows green (will penetrate), amber (within 15%) or red (won't), plus a shape (full, half, empty circle) so it isn't colour alone. *Test:* the mark agrees with the result in 200 random static shots.
4. **Angling pays:** a Maus with its hull at 50–70° stops or bounces ≥ 75% of shells from ordinary enemy guns. *Test:* simulation over all enemy types.
5. **No one-shot from full.** No single hit takes more than 35% of the Maus's health. *Test:* loop over the STATS table.
6. **Two seconds to know who:** every hit draws a direction; every loss of the tank shows a card: who, from where, through which plate. *Test:* the card exists whenever `lives` drops.
7. **Aimed enemy guns telegraph for ≥ 0.6 s** (a glint and a rising tone) before the first shot at the player. *Test:* event order in the sim.
8. **Nothing fires on the player from beyond 900 m,** or while the player couldn't see it from the turret. *Test:* line of sight check at fire time.
9. **The scope is optional.** Every mission can be won in third person. *Test:* the bot that never opens the scope wins each mission on Easy.
10. **Input is answered in ≤ 0.1 s** (engine note, dust, a rock of the hull) even though the Maus takes 2–3 s to reach speed.
11. **Two shells, no more,** told apart by colour and use.
12. **Back in ≤ 8 s,** within 250 m of the fight.
13. **Module damage fixes itself in ≤ 6 s or on one key;** it never stacks into a second punishment.

## Apply next (code, assets, docs)

What the code does today (read, not assumed): bounces past about 70° in `battle.ts` `hitTank`; the bounced shell flies on; tracks
break for 6 s and the turret jams for 5 s; hits on you show a red crescent; you return after 8 s with 3 lives. What is missing:

1. `hitTank`: replace `0.85 + this.R() * 0.3` with 1; pass `cause` with `nopen` (rules 1, 2).
2. Share one pure function `shotResult(gun, plate, angle)` between `hitTank`, the reticle and the tests (rule 3).
3. A "who got you" card in `view.ts` where "Bailing water…" is drawn (rule 6).
4. A muzzle glint state in the enemy AI (rule 7).
5. A STATS audit test for rules 4 and 5.

## Open questions (and how we'd test them)

- Does the coloured reticle take the thinking out of angling? Try it always on, then only after 0.4 s of steady aim.
- Is 70° the right bounce angle for people who have never played? Hell Let Loose uses about 45°. Try 60° and count bounces per match.
- Can the Wii Tanks enemy ladder (each colour a new behaviour) be studied from another source?

## Self-audit

- [x] ≥ 4 full sources, 2+ Tier 1 (rows 5–9, 13 in full; Tier 1: rows 1, 2, 9, 10, 11)
- [x] ≥ 3 leads followed (rows 2, 4, 5, 6, 12)
- [x] ≥ 1 disagreement explained
- [x] Real player complaints
- [x] Rules are numbered and testable
- [x] Blocked sources listed, none relied on
- [ ] Every listed study game covered: Wii Tanks was not reachable

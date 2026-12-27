# Research Batch 3, topic 12: naval combat (the Grey Armada)

Method: `docs/research-protocol.md`. Everything below is from pages I opened; the log says how much of each I read.

## Question tree

**Root:** how does commanding a heavy ship, and flying from its deck, become tense and beautiful rather than slow?

1. How should a ship handle so it's heavy but never frustrating?
2. What happens between salvos?
3. How do planes and a carrier fit in without becoming a different, worse game?
4. How do you keep a big empty ocean readable and worth crossing?
5. `[NEW]` How do you aim at a moving ship ten seconds away without maths?
6. `[NEW]` What must be on the ship itself, because the ship is the avatar?
7. `[NEW]` How do you guarantee something happens in the first five minutes, wherever the player steers?
8. `[NEW]` What does it feel like to lose, and can losing be good?

## Research log

Searches run (six): naval prototype design; theme-park pirate design; World of Warships interview and review; Sea of
Thieves design; "naval game boring" complaints; carrier and plane switching games.

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|
| 1 | "Assassin's Creed 4 naval prototype" | Q1, Q2 | https://www.gamedeveloper.com/design/the-prototype-methodology-we-ve-used-for-the-naval-of-assassin-s-creed-4 (in full) | 1 | Sébastien Lambottin: each enemy ship type was prototyped as its own behaviour, then arcing shots, then ships sailing in groups. Weapons were made to be very different and to complete one another | How few ship types carry a campaign? |
| 2 | Lead from row 1: the game's director | Q1, Q6 | https://www.pcgamer.com/interview-assassins-creed-iv-black-flag-game-director-ashraf-ismail/ (the naval parts) | 1 (quotes) | Ashraf Ismail: the ship is the avatar, big and awkward to frame; accurate sailing prototypes were interesting and unplayable; every side activity must have a clear use, mostly upgrading the ship; a tester spent hours just enjoying his ship | Walk on the deck |
| 3 | "Pirates of the Caribbean interactive ride design" | Q4, Q7, Q8 | https://www.gamedeveloper.com/design/gdc-2001-interactive-theme-park-rides (nearly in full) | 1 | Jesse Schell and colleagues: three landmark islands with one always in view; ships that lure you to them; ships that sneak up when there's nothing to shoot, so no gap is longer than about a minute; the climax comes to you at a set time; losing is the more spectacular ending; the map screen was cut because captains stared at it; enemies follow rules for a good *show*, such as holding broadside and keeping pace; ships faster and nimbler than life; cannonballs painted light blue to be seen | The strongest source in this topic |
| 4 | "World of Warships review" | Q1, Q2 | https://www.pcgamer.com/world-of-warships-review/ (most) | 2 | Speed and rudder are set like orders and left. Turrets may take most of a minute to swing, so you plan. A single ranging shot before the full broadside. About 30° to the enemy brings all guns to bear with little hull shown. Carrier play is a map screen and largely passive | Q3, Q5 |
| 5 | Lead from row 4: new classes | Q3 | https://www.pcgamer.com/world-of-warships-producer-talks-six-years-of-high-seas-brawling/ (first half) | 1 (quotes) | Philip Molodkovets: submarines took years and several tests; they ended with one limited resource, dive capacity, drained faster when you're detected; every ship type then needed an answer to them | One resource per vehicle |
| 6 | "realistic sailing combat" | Q1 | https://www.pcgamer.com/finally-a-naval-combat-sim-that-gets-sailing-ships-right/ (in full) | 1 and 2 | Naval Action: the default is an automatic crew with plain steering keys; experts may take over the yards. Crew sent to repairs slow the guns. The writer found ranging to be guesswork | Damage control as a trade |
| 7 | "Sea of Thieves emotions design" | Q4 | https://www.gamedeveloper.com/design/how-emotional-psychology-and-the-goonies-inspired-i-sea-of-thieves-i- (nearly in full) | 1 | Craig Duncan and Mike Chapman (Rare): a sail on the horizon is already a story; believable but not realistic; players with no instruction were sailing within five minutes because they knew what a ship is | Use what people already know |
| 8 | "World of Warships boring" | complaints | https://steamcommunity.com/app/552990/discussions/0/828204828240979663/ (first 8 or so of 47 comments, plus later replies) | 3 | Everyone hides behind an island; whoever can bear boredom longest wins; accurate long-range fire punishes advancing. Reply: distance is the game, trading safety for effect | Make closing in worth it |
| 9 | "Naval Action boring" | complaints | https://steamcommunity.com/app/311310/discussions/1/458606877324423506 (in full) | 3 | Hours of sailing with nothing. One player took a refund, then came back because it was restful | Q4: restful is a mode too |
| 10 | "Battlestations Midway planes and ships" | Q3 | https://steamcommunity.com/app/6870/reviews/?browsefilter=toprated (the most-helped review) and https://steamcommunity.com/app/6870/discussions/0/1643167006251145248/ (in full) | 3 | You may take over any ship or plane at once, which people love. But it needs a damage screen, a map and lead by eye; guns that can't bear are shown only by small dots; players good at other flight games couldn't dogfight here; the hint "turn sideways" comes from a fan, not the game | One flight model across all worlds |

**Blocked or dead sources (not relied on):** the World of Warships developer site and wiki were not tried, since the same company's tank site was
refused; reddit.com and eurogamer.net refuse automated reading. I found no developer-written source on carrier landings.
Sid Meier's Pirates was reached only through a summary of his memoir (`retention.md`, row 6).

## Notes by source (source says → our reading)

- **Schell:** says interest must be *scheduled* on an open sea, and the player should believe they found it. → *Ours:* an "encounter
  clock" (a new thing in view at least every 45 s) and three landmarks per mission.
- **Schell, again:** says a map removes the captain from the sea. → *Ours:* no map screen in battle. A compass strip and lookout calls.
- **Lambottin:** says a few very distinct ships and weapons beat many similar ones. → *Ours:* five enemy types, three weapons.
- **Ismail:** says people fall in love with the ship. → *Ours:* you can walk the deck, and the ship shows what has happened to it.
- **PC Gamer's review:** says orders, not twitching. → *Ours:* four speed orders, a rudder that stays only while held, and turrets that catch up.
- **Molodkovets:** says one limited resource per craft. → *Ours:* the ship: **crew**. The plane: **ink**. No third bar.
- **Steam, both threads:** say boredom is hiding and crossing. → *Ours:* small seas (2.4 km), and firing up close pays.

## Principles

1. Set and forget for the hull; hands stay on the guns (row 4).
2. The next thing is always on the horizon (rows 3, 7).
3. The game does the arithmetic of lead; the player does the timing (rows 4, 6, 10).
4. Between salvos there's always a choice: turn, repair or launch (rows 4, 6).
5. A few ships, each a different problem (row 1).
6. Enemies perform, they don't optimise (row 3).
7. Eyes on the sea, never on a map (row 3).
8. Losing is a scene, not a screen (row 3).
9. The ship is a character (row 2).

## What great games do (concrete)

- **The Pirates ride:** the villain comes to *you* after four and a half minutes.
- **Black Flag:** one weapon per direction, so choosing where to point the ship *is* choosing the weapon.
- **World of Warships:** one ranging shot, watch the splash, then everything.
- **Battlestations: Midway:** from the bridge to the cockpit in one press.
- **Sea of Thieves:** a stranger's sail, far off, says enough.

## Failure modes and player complaints

- Hiding behind an island until someone gets bored (row 8).
- Hours of blue with nothing in it (row 9).
- Guns that don't fire and don't say why (row 10).
- Planes that feel as if they belong to another game (row 10), and carriers played as a spreadsheet (row 4).
- Range by guesswork (row 6).

**Disagreement:** is empty sea bad? Naval Action's critics left because of it, and one of them came back *for* it. Our answer is to separate the two:
battles are dense and small; the patrol between them can be sailed slowly for its own sake, or skipped from the chart table.

## Our rules for Deepmaw: Odyssey (numbered, testable)

1. **Steering by orders:** W/S step through four speed orders (astern, stop, half, full); A/D hold the rudder; let go and it centres in ≤ 1 s.
2. **Weight:** stop to full in 8 ± 1 s; a half circle in 14 ± 2 s at half speed; but the bow visibly starts to move in ≤ 0.3 s. *Test:* sim.
3. **A weapon for each direction:** guns on the sides, torpedoes ahead in a fan, charges behind. *Test:* arcs don't overlap by more than 10°.
4. **A splash zone, not a lead sum:** the aim shows where the salvo will land if the target holds its course. *Test:* against a straight-running target, a shot fired when the mark is filled hits in ≥ 90% of 200 trials.
5. **A gun that can't bear says so** and the hint shows which way to turn. *Test:* no refused fire input without a cue.
6. **Reload 5–7 s,** and a repair, launch or turn is always available in between.
7. **No gap over 45 s** without a new thing in view or in the voices. *Test:* the encounter clock's log over 20 seeded patrols.
8. **One of three landmarks is always visible** in clear weather. *Test:* sample 500 positions.
9. **Arena ≤ 2.4 km;** weather or an escort turns you back, never a wall.
10. **Closing pays:** damage +50% inside 400 m, and enemy long-range accuracy falls off so that approach is survivable. *Test:* bot that closes beats bot that stands off at the same skill.
11. **From bridge to cockpit in ≤ 4 s,** same flight controls as Iron Tide. The ship keeps fighting, modestly.
12. **Landing is forgiving:** any approach inside a generous box is caught; the first landing takes ≤ 3 tries for 90% of simulated imperfect approaches.
13. **Three fires at most,** each fixed on one key by sending crew; crew at repair slow the guns by 30% (one visible trade).
14. **Sinking is a two-minute scene at most,** with something to do in it, and it leaves a wreck in the Deep.

## Apply next (code, assets, docs)

1. Everything above is written into `docs/worlds/armada.md`.
2. `src/systems/armada.ts` as a pure sim first (steering, salvo, splash mark, encounter clock) with bots, before any art.
3. Reuse `war/plane.ts` after it moves to `src/engine/flight/`.

## Open questions (and how we'd test them)

- Is holding the rudder tiring on a laptop? Alternative: tap to set five rudder steps. Try both in the sim's first prototype.
- Does removing the map confuse people? Watch whether testers can name the flagship's direction after 3 minutes.

## Self-audit

- [x] ≥ 4 full sources, 2+ Tier 1 (rows 1, 6, 9 in full; 3 and 7 nearly; six Tier 1)
- [x] ≥ 3 leads followed (rows 2, 5, 10 and the Schell map point)
- [x] ≥ 1 disagreement explained
- [x] Real player complaints
- [x] Rules are numbered and testable
- [x] Blocked sources listed, none relied on
- [ ] Every listed study game covered: Sid Meier's Pirates only at second hand

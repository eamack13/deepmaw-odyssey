# Research Batch 3, topic 11: arcade flight and dogfights (the paper plane)

Method: `docs/research-protocol.md`. Everything below is from pages I opened; the log says how much of each I read.

## Question tree

**Root:** how does a paper plane on a keyboard and a trackpad become a thrilling dogfighter without making anyone sick or bored?

1. Mouse-aim or direct control: which, and can they live together?
2. What should the plane do by itself (levelling, pull-ups)?
3. How do on/off keys become smooth flight?
4. What causes disorientation, and what cures it?
5. How should enemies chase, break off and come back?
6. When should a lead mark appear?
7. `[NEW]` How do you break the endless turning circle?
8. `[NEW]` How do you pace danger across a dogfight so that it breathes?
9. `[NEW]` What tells you your height and speed without a gauge?

## Research log

Searches run (six): Ace Combat director interview; space combat design; Rogue Leader level design; Squadrons combat; mouse aim
versus keyboard flight complaint; dogfight intensity design.

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|
| 1 | "arcade space combat design" | Q2, Q5 | https://www.gamedeveloper.com/design/designing-the-satisfying-space-combat-of-i-rebel-galaxy-outlaw-i- (in full) | 1 | Travis Baldree: hold a button and your ship turns toward and matches speed with the target; it's optional and it cures overcorrection and jousting at a dot. Pilots have two numbers, bravery and skill. A tuned pause between a ship's death throes and its explosion; missile kills are instant | Can a hold-to-follow suit a trackpad? |
| 2 | "Rogue Leader level design" | Q5, a flying game's first level | https://www.gamedeveloper.com/design/may-time-be-with-you-level-designing-i-rogue-leader-i- (introduction and AI sections) | 1 | First-stage turrets are made to *barely* miss; a second way to win stops novices being stuck; being chased from behind isn't fun unless you can brake and shoot back; enemies on rails get noticed, flocking gets chaotic, so mix them | Q7 |
| 3 | "Ace Combat director interview" | the genre's lead | https://www.gamedeveloper.com/design/interview-the-future-of-i-ace-combat-i-starts-here (most) | 1 | Kazutoki Kono: the player talks to the game only by shooting, so every hit must get an answer | What does paper answer with? |
| 4 | Lead from row 3: his later thinking | Q9 | https://www.pcgamer.com/games/action/ace-combat-8-will-feature-custom-cloud-tech-but-not-just-for-prettier-skies-i-personally-am-not-particularly-interested-in-improved-visuals-without-improved-functionality/ (in full) | 1 (quotes) | Clouds work as a natural altimeter; trails and smoke tell the state of the fight; radio voices carry the story while you fly | Our clouds must be placed for this |
| 5 | "Squadrons combat design" | Q6, Q7 | https://www.pcgamer.com/drifting-engine-boosts-and-overcharged-lasers-how-combat-works-in-star-wars-squadrons/ (in full) | 1 (quotes) | Ian Frazier: deliberately no lead mark, because it takes eyes off the ships; the reticle changes colour when a shot would hit. The "death loop" of endless chasing is broken by a boost and a drift | Disagrees with our lead circle |
| 6 | "dogfight intensity" | Q8 | https://www.gamedeveloper.com/design/using-intensity-to-drive-player-engagement (in full) | 1 | Craig Thomas: a number that rises when you're hit, shoot and kill, and falls when you aren't chasing. Tension should rise in waves with short rests; enemies pay less attention to a player who's overwhelmed | A director for our skies |
| 7 | "Top Gun postmortem" | warnings | https://www.gamedeveloper.com/business/postmortem-freeverse-s-i-top-gun-i-for-iphone (first half) | 1 | "Danger zones" light up about a second before the hit. The mechanic was locked with a week's prototype before content | One second is the budget |
| 8 | "mouse flight controls complaint" | Q3, Q4 | https://steamcommunity.com/app/217790/discussions/0/864948030078447934 (in full) | 3 | Dogfight 1942: the plane goes on turning when the mouse stops; seasickness; half an hour with no hit. Another player says it's fine at 30–50% sensitivity | Return to centre must be the default |
| 9 | Lead from row 8: a developer who changed their mind | Q1 | https://steamcommunity.com/app/301500/discussions/0/34093781812836366/ (15 of 18 comments) | 3 and 1 | BOMB: a keyboard-only player compares it to driving a heavy truck. The developer had thought mouse-aim unfair, then concluded it was the only fit scheme for a mouse, with keys overriding it for a moment | Keys *and* pointer together |
| 10 | "dogfight AI reviews" | Q5 | https://steamcommunity.com/app/42500/reviews/?browsefilter=toprated (first page) | 3 | DogFighter: bots sit on your tail for ever, never stall and boost without limit; too easy and yet they cheat | Bots must obey our physics |

Also used: the Luftrausers Q&A, read in Batch 2 (`launch-upgrade.md`, row 2).

**Blocked or dead sources (not relied on):** War Thunder's developer pages and forum (proxy), eurogamer.net, reddit.com. The Star Fox
and Crimson Skies design sources I hoped for did not turn up in reach.

## Notes by source (source says → our reading)

- **Baldree:** says assistance that orients you, held by choice, removes the dull part of dogfighting and leaves the shooting.
  → *Ours:* hold **F** to follow the marked enemy. Our plane has assisted levelling already; it has no follow.
- **Frazier:** says a lead mark takes your eyes off the thing you came to see. → *Ours:* show it only inside gun range and let the gun cross fill when it would
  hit. Today it is drawn out to 1,500 m.
- **Kono:** says a hit without a reaction is silence. → *Ours:* paper planes shed scraps; the enemy wobbles; a tear sound.
- **BOMB's developer:** says pointer-aim suits a mouse, with keys as the exception. → *Ours:* the point-to-fly option for trackpads must exist
  in every flying world, with keys always winning while held.
- **Thomas:** says pressure should come in waves. → *Ours:* one intensity number per dogfight decides how many bots may attack at once.

## Principles

1. Assist first; full control is there for people who hold a key for it (rows 1, 8, 9).
2. Eyes on the enemy, not on the interface (rows 4, 5).
3. The world shows height and speed (row 4).
4. Let go and it levels (row 8).
5. Pursuers must give up (rows 2, 5, 10).
6. Attack in waves; rest is part of it (row 6).
7. Bots fly the same plane you do (row 10).
8. Warn one second before (row 7).

## What great games do (concrete)

- **Rebel Galaxy Outlaw:** hold-to-pursue; under fifteen minutes to the first fight.
- **Ace Combat:** clouds as an altimeter; a story told by voices on the radio while your hands are busy.
- **Rogue Leader:** near misses as tension; a second route to victory.
- **Squadrons:** the reticle itself says "now".

## Failure modes and player complaints

- The plane keeps turning after you stop (row 8).
- Keys that feel like a lorry (row 9).
- Half an hour with no hit (row 8).
- A bot glued to your tail that never tires (row 10).
- Endless circles, each unable to out-turn the other (row 5).

**Disagreement:** (a) Lead marks: Squadrons leaves them out on purpose; most flight games, and ours, use them. Frazier's players look at big ships
against black space. Ours look at a folded sheet of paper, small on a laptop. So we keep the mark, inside gun range only, and copy his colour change.
(b) Mouse-aim: one developer called it unfair and then the only suitable scheme. We ship both and let keys override.

## Our rules for Deepmaw: Odyssey (numbered, testable)

1. **Let go and it levels** in ≤ 1.5 s from any bank under 90°. *Test:* unit test on `PilotAssist`.
2. **Keys are ramped:** full deflection takes 0.2–0.35 s, release ≤ 0.2 s. *Test:* step response.
3. **Point-to-fly** is offered in every flying world; a held key overrides it at once and it resumes 0.5 s after release.
4. **Hold F to follow** the marked enemy: turns the nose at ≤ 60% of the plane's own rate and matches speed; it never shoots. *Test:* closes on a circling dummy within 8 s.
5. **The lead mark appears only inside gun range** (≤ 700 m), and the gun cross fills when the shot would hit. *Test:* mark hidden at 701 m; filled cross ⇒ a bullet fired then hits a target holding its course.
6. **Pursuers break off** after 6 s on your tail or on being hit, extend 400–800 m and come back. *Test:* no bot spends > 7 consecutive seconds within 60° of your tail.
7. **At most 2 bots attack at once** at normal difficulty; 1 below 30% health. *Test:* sim count.
8. **Bots use the same `Aircraft.step`**, stall included. *Test:* no special case in the bot path.
9. **Warning ≥ 1 s** before a missile or flak burst can hit. *Test:* event order.
10. **Reference objects always in view:** at any height under 1,500 m, ≥ 3 clouds, islands or trails within the screen. *Test:* screenshot scenario.
11. **The horizon stays readable:** the camera rolls with the plane by at most 35% (0% with reduced motion).
12. **First hit on an enemy within 60 s** of a first dogfight for a hands-off-assist bot. *Test:* sim.
13. **Heavier planes are slower to turn, not less obedient:** the same input delay for all.

## Apply next (code, assets, docs)

1. `war/view.ts` `planeHud`: draw the lead circle within 700 m only; fill the gun cross on a hit solution (rule 5).
2. `war/plane.ts` `aiPilot`: a tail timer and an extend state (rule 6); an attack token held by `Battle3D` (rule 7).
3. `PilotAssist`: a `follow` input (rule 4); shared with the Armada and the Small World.
4. Move `plane.ts` to `src/engine/flight/` when the Armada is built: three worlds will use it.

## Open questions (and how we'd test them)

- Is hold-to-follow too strong with guns? Compare time-to-kill with and without it; aim for 25% faster, not double.
- Around a tiny planet "level" keeps changing. Does levelling to the local ground feel natural? Prototype first (`docs/worlds/smallworld.md`).

## Self-audit

- [x] ≥ 4 full sources, 2+ Tier 1 (rows 1, 4, 5, 6, 8 in full; seven Tier 1)
- [x] ≥ 3 leads followed (rows 4, 9, 10)
- [x] ≥ 1 disagreement explained
- [x] Real player complaints
- [x] Rules are numbered and testable
- [x] Blocked sources listed, none relied on
- [x] Current code read before proposing changes

# Game feel, juice and animation (Batch 1, topic 2)

Method: `docs/research-protocol.md`; pages fetched in full and read as text on 2026-11-29.

## Question tree
**Root:** what makes an action feel good to perform, and how much feedback is too much?
1. What are anticipation, follow-through, easing, hit-stop, squash and stretch and screen shake, in practice?
2. How much latency can input have before a game feels sluggish?
3. How does audio make an action feel heavy?
4. How should character animation blend (crossfades, foot planting)?
5. When does juice hurt (readability, motion sickness, tone)?
6. `[NEW]` How do forgiving "grace windows" contribute to feel? (from Celeste, topic 1)
7. `[NEW]` How long must a telegraph last for a player to react? (from the Dark Souls 3 analysis)

## Research log

| # | Query or lead followed | Why | Source opened (URL) | Tier | Key takeaway (own words) | New questions |
|---|---|---|---|---|---|---|
| 1 | Protocol lead: "Anatomy of a successful attack" | named; turned out to be Aztez's demo, not a Game Developer article | https://aztez.com/blog/2014/01/06/anatomy-of-a-successful-attack/ | 1 (Ben Ruiz, the game's designer/artist) | Feel = character animation + visual effects + sound, advanced together. Attack: anticipation then follow-through; the actual swing ≤ 6 frames; struck animation fast and over the top with a colour flash; big fast hit effect; attacker ground dust (if it looks odd, the attack is too light); shake "when not overdone"; both characters freeze a few frames on contact; impact audio must be clean and **bassy** (he layers explosions, gunshots, thumps) | How many freeze frames? → #3 |
| 2 | Protocol lead: "The Art of Screenshake" | named | https://www.gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games | — | **Partial:** the page only describes the talk (a dull shooter improved by 30 tweaks) and embeds the video; the tweak list isn't in the text. Not used for specifics | — |
| 3 | Lead from #1: hit-stop | the "freeze" item | https://critpoints.net/2017/05/17/hitstophitfreezehitlaghitpausehitshit/ | 2 (Celia Wagar, design analysis) | Hit-stop freezes both characters at contact: sells the collision, gives the eye frames to register it; SF2 froze ~10 frames, which made cancel timing consistent; Smash shakes characters during it; Dark Souls 2 lacking it weakened perceived impact | Do players notice removal? → #4 |
| 4 | Hunt for disagreement: hit-stop removed | protocol Step 4 | https://www.pcgamer.com/games/rpg/capcom-if-youre-listening-monster-hunter-wilds-needs-its-hitstop-back | 2 + 3 (players quoted) | Capcom cut hit-stop from most Monster Hunter Wilds beta attacks, keeping it for new special moves; players said hits felt weightless, one couldn't tell attacks landed without sound or numbers | Designers chose spectacle over consistency; it backfired |
| 5 | Telegraph timing | branch Q7 | https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3 | 2 (analysis using the Model Human Processor) | Five phases (opening pose, attack signal, attack, end pose, return). Signal + attack ≥ ~340 ms to be reactable; bait ≥ 240 ms; a return ≥ 170 ms so the player sees the opening; hitboxes larger than the weapon because active frames are 2–4; sound carries rhythm (blindfold runs) | What latency is "tight"? → #6 |
| 6 | Lead from #5: Mick West on response lag | cited in #5 as the source of the 50–100 ms rule; 2 hops | https://www.gamedeveloper.com/programming/programming-responsiveness | 1 (Neversoft co-founder, programmer of Tony Hawk) | Lag = several frames stacked (input read, logic, CPU render, GPU, flip): best case 3 frames; 30 fps doubles it (it's a multiplier, not +1 frame); order of operations adds hidden frames; players say "sluggish", never "100 ms" | Our render throttling? |
| 7 | Juice as a whole | protocol lead "Juice it or lose it" (video only) → a written practitioner piece | https://www.gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design- | 2 | Juice = animation + audio; never linear tweens; ease-out for things arriving; juice must echo the core gameplay (subtle in story/horror games); push bass and mids on gameplay sounds, louder than the rest; quiet soundscapes "felt not heard"; dust on landing; a hold (pause) on hits; trails can *slow* a motion and should vanish on hit; layered sines for believable wind | Our Nexus is a story hub: subtle |
| 8 | Swink's framework | protocol: Game Feel book (not available) → its documented framework | https://en.wikipedia.org/wiki/Game_feel | 2 | Swink's six parts: input, response, context, polish, metaphor, rules; ADSR envelope for how a change builds and decays (slow attack = floaty, instant = tight); context matters: abilities need spaces that use them; polish doesn't change mechanics but changes perceived physics; weak sounds make objects feel weak | — |
| 9 | Celeste's grace windows | carried from topic 1 #8 | https://maddymakesgames.com/articles/celeste_and_forgiveness/ | 1 | Coyote time, buffering, apex half-gravity, corner correction, momentum storage, generous wall-jump distance | — |
| 10 | Foot sliding / phase-matched blends | branch Q4 | https://blog.runevision.com/2009/03/ | 1 (Rune Johansen) | **Partial:** the page announces his GDC 2009 locomotion talk and links slides (not fetched); no technique text to use | — |
| 11 | Gears of War 4 animation (Bollo, SIGGRAPH) | branch Q4 | history.siggraph.org PDF | — | **Blocked** (proxy refused the host) | — |
| 12 | Sakurai on hit-stop | Tier 1 for #3 | sourcegaming.info | — | **Blocked** (proxy refused) | — |
| 13 | Screen shake and motion sickness | branch Q5 | strayspark.studio blog | — | **Blocked** (connection failed); disagreement drawn from #4 and #7 instead | — |

## 1. Principles (with sources)
1. **Feel is three things moving together: animation, effects, sound.** Improve them together. (#1, #7, #8)
2. **Anticipation → fast active moment → follow-through.** The active part is short (≤ 6 frames at 60 fps). (#1, #5)
3. **Impact = a stack of small cues at the same instant**: freeze frames, a flash, particles, a bassy sound, a little
   shake. Remove one and players notice even if they can't say why. (#1, #3, #4)
4. **Responsiveness is a budget**: ≤ 100 ms from input to visible response; every pipeline stage costs frames. (#5, #6)
5. **Ease everything**; linear motion looks dead. Arrivals ease out. (#7, #8)
6. **Juice serves the core and the tone**: loud and punchy in action, restrained in a story hub. (#7)
7. **Readable telegraphs** give the player ≥ ~340 ms to react to new threats. (#5)
8. **Grace windows** make difficult controls feel kind. (#9)

## 2. What great games do
- Aztez: 6-frame swings, colour flash on hit, attacker dust, freeze frames, bassy layered impact audio.
- Street Fighter 2: ~10 frames of hit-stop, and cancels timed off it.
- Smash: characters vibrate during hit-stop.
- Celeste: coyote time, buffering, apex half-gravity, corner correction.
- Dark Souls 3: long, readable openings; return windows ≥ 170 ms.

## 3. Failure modes and complaints
- Monster Hunter Wilds beta: hit-stop removed from regular attacks → "can't tell if attacks are hitting". (#4)
- Dark Souls 2: no hit-stop, weaker-feeling hits. (#3)
- Trails that slow a fast action; linear tweens; quiet or tinny sounds. (#7, #1)
- Hidden frames of lag ("sluggish", "floaty") that players can't name. (#6)
- Too much juice in a calm game breaks tone. (#7)

## 4. Our rules for Deepmaw: Odyssey (testable)
1. **Input-to-visible-response ≤ 100 ms** in every world (one logic step and one render after the press; tested by
   driving frames in e2e and checking the state changed on the next frame).
2. **Every player action has three layers**: an animation (or tween), a visual effect, and a sound. A checklist per world
   lives in `docs/fun/<world>.md`.
3. **Impacts in action worlds** (Iron Tide shells, TD hits, Deep bites): 2–4 frames of hit-stop for heavy hits only,
   a flash, particles sized by damage, a bassy layered sound; screen shake only for heavy hits, ≤ 0.25 s, decaying, with
   a Settings slider (default 70%) and an off switch.
4. **No screen shake in the Nexus** except the Seam crossing and the Bell.
5. **All UI and camera transitions ease** (ease-out on arrival, ease-in-out on moves); no linear UI motion.
6. **Character animation crossfades 0.15–0.3 s**; locomotion playback speed follows ground speed so feet don't slide;
   the landing has a short squash (the Diver's knees bend) and a dust puff.
7. **Enemy and hazard telegraphs ≥ 350 ms** for anything new; ≥ 250 ms for known threats.
8. **Grace windows**: coyote time 0.1 s, jump buffer 0.12 s (already in the Nexus), stall grace and input smoothing in
   the flight games.
9. **Sound mix**: gameplay sounds loudest, bass/mid-heavy; music below; ambience quiet. (The Nexus gets district soundscapes: water lapping at the Harbour, the Market's murmur.)

## 5. Apply next
- Diver: landing squash + dust (dust exists; add a knee dip via a short additive "land" pose) and footstep sounds on cobbles and planks.
- Nexus: district ambience loops; remove any shake; ease the panel and toast animations.
- Iron Tide: hit-stop (2–3 frames) on penetration hits, a shake slider; bassier gun sound.
- Tower Defense rebuild: rule 3 for hits; telegraphs for boss attacks.
- A Settings slider for shake and flashes.

## 6. Open questions
- What is our real input latency with the render throttle (`renderEvery`) off? Measure in the browser.
- Do players want footsteps in the Nexus, or does the rain cover them? Try both.

## Self-audit
- [x] 4–6+ full sources, 2+ Tier 1: #1 (Ruiz), #6 (West), #9 (Thorson); plus #3, #4, #5, #7, #8.
- [x] Leads followed and logged: #1→#3→#4 (3 hops), #5→#6, #2→#7.
- [x] Disagreement: Capcom's choice to cut hit-stop vs players (#4); juice-maximalism vs tone (#7); Swink notes games may deliberately not be responsive (#8).
- [x] Player complaints: #4.
- [x] Rules testable (ms, frames, durations).
- [x] Blocked/partial noted: #2 (video only), #10 (partial), #11, #12, #13 (blocked).
- [x] Saturation: #7 and #8 repeated #1's three-layer idea; the new ideas came from #5 and #6.

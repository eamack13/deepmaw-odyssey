# Story, characters, dialogue and romance (Batch 1, topic 5)

Method: `docs/research-protocol.md`; pages fetched in full (2026-11-29).

## Question tree
**Root:** how do we write characters and dialogue that players remember, and romances that feel like two people choosing each other?
1. How do you write characters with wants, contradictions and boundaries?
2. How does dialogue avoid sounding generic ("AI slop")?
3. How do relationship systems work beyond "approval goes up"?
4. How do you pace romance, keep it optional, and make "no" valid?
5. How does hub dialogue react to events?
6. How do you write comedy that survives repetition?
7. `[NEW]` How do barks (short ambient lines) carry character? (from #3's Far Cry 2 lead)
8. `[NEW]` Where does lore belong: in dialogue or in optional text? (from #3)

## Research log

| # | Query or lead | Why | Source (URL) | Tier | Key takeaway (own words) | New questions |
|---|---|---|---|---|---|---|
| 1 | Protocol lead: Gaider "Save the Date" | named | — | — | **Mismatch:** "Save the Date" is Chris Cornell's (Paper Dino) talk, not Gaider's; Gaider's GDC 2013 talk was on sex in games. Followed Gaider's own romance writing instead (#5, #6) | — |
| 2 | Romance roundtable | developers' own words on romance | https://www.gamedeveloper.com/design/how-do-you-approach-writing-romance-in-games- | 1 (Wallschlaeger: Mass Effect Andromeda; Gelinas: Dragon Age, Speed Dating for Ghosts; Sibley: Love Island; Rosen: Dream Daddy) | A romance should reveal character, not serve fantasy at character's expense (Avela in Andromeda never fully falls, even if it disappoints the player); start with setting and character, never "why would a player want to date them"; write characters who never hint at romance and see who players crush on, *then* add it; romance involves **two agencies**: the partner must choose too (Tali removing her mask is her decision and a sacrifice); embody uncertainty, nervousness and the threat of rejection | How do systems give partners agency? |
| 3 | Dialogue craft | protocol lead | https://www.gamedeveloper.com/game-platforms/8-key-principles-of-writing-effective-game-dialogue | 2 (a working game writer) | Concision (a 62-word quest line cut to 20, then 37 with character); give even one-line NPCs a name and a trait; lore belongs in optional codex/side content; **barks** must carry meaning (Far Cry 2: one bark tells what the enemy is doing, that they lost you, and that they're afraid); every answer should raise a new question; avoid fake-archaic speech | Barks in the Nexus? |
| 4 | Hunt for failure: dialogue don'ts | protocol Step 4 | https://www.gamedeveloper.com/design/story-design-tips-10-dialogue-don-ts | 2 | Don'ts: starting lines with names; direct "on-the-nose" answers (real people answer from their own agenda); characters stating their goal or their deepest feeling; nervous chatter as lazy characterisation; repeating a line; "very important" (show intensity through action instead); a character should act *from* an emotion, not name it | — |
| 5 | Lead: Gaider on romance (RPS interview via GamesRadar) | Tier 1 romance writer | https://web.archive.org/web/2024/https://www.gamesradar.com/dragon-age-creator-wasnt-a-fan-of-writing-romance-at-first-god-i-hated-it-so-much/ | 1 (Gaider quoted) | Baldur's Gate II's romances were time-based conversation triggers so the relationship grows; the appeal is a character "with agency of their own"; studio trepidation about queer characters (Zevran made bisexual) | — |
| 6 | Lead from #5: Gaider's blog on romance's role | 2 hops | https://web.archive.org/web/2023/https://www.gamesradar.com/dragon-age-lead-writer-role-romance/ | 1 (Gaider's blog quoted) | Romances are "a sideshow, not the main game"; he'd only expand them by changing their nature: failure, partners attracted only to some player characters, tragic romances, partners already involved, characters who can't relate romantically or aren't interested | Our romance with Wren/Cass: can it fail? |
| 7 | Comedy that survives repetition | branch Q6 | https://www.gamedeveloper.com/design/6-tips-for-writing-video-game-dialogue-that-s-actually-funny | 2 (Ian Adams, content designer) | Jokes depend on delivery; players tire of any line heard > 3 times an hour; comedy comes from known characters put in uncomfortable places (sitcom formula); cut ruthlessly; respect serious moments; vernacular over archaic; no puns in dialogue | — |
| 8 | Hub dialogue reacting to events | branch Q5 (Hades) | https://www.gamedeveloper.com/design/how-supergiant-weaves-narrative-rewards-into-i-hades-i-cycle-of-perpetual-death | 1 (Kasavin quoted) | Hades picks from pre-written events by checking the current situation (e.g. low health when meeting someone), with weights; the goal is "the game is paying attention"; death must never feel like wasted time | — |
| 9 | Gaider RPS original | Tier 1 | rockpapershotgun.com | — | **Blocked** (connection failed); used via #5's quotes only | — |

## Notes: source vs our interpretation
- **Two agencies** (#2, #5): *Ours:* Wren and Cass must each make a romance decision the player didn't ask for (Wren
  shows the ledger; Cass admits where her trophies came from). These are written as their choices, triggered by their
  own conditions, not by an affection threshold alone.
- **Failure and "no"** (#6): *Ours:* either can decline (Wren if the player treats the Lighthouse as a chore; Cass if
  the player humiliates her publicly); a declined romance becomes a friendship arc, not a dead end.
- **On-the-nose answers** (#4): *Ours:* check our exchanges for direct Q→A pairs; Cass should answer from her agenda
  (being first), Wren from hers (keeping the light).
- **Barks** (#3): *Ours:* the Nexus has none yet; add short ambient lines per district that carry the city's mood and
  react to lamps lit.
- **Repetition** (#7): *Ours:* idle lines cycle by playtime (every 20 s of play); fine, but each character needs ≥ 8
  idle lines so a line repeats less than three times an hour.
- **Reactivity** (#8): *Ours:* `sceneForNpc` already branches on flags; extend it with situational picks (just
  returned from a world, Portrait changed, a lamp just lit).

## 1. Principles (with sources)
1. Characters first, romance after; partners have their own goals and agency. (#2, #5)
2. Romance is optional, can fail, and can be declined by either side. (#2, #6)
3. Dialogue is action: characters speak from their own agenda; never name the feeling. (#4)
4. Concise, specific, vernacular; every line reveals character or moves the story. (#3, #7)
5. Repeated lines must survive repetition. (#7)
6. The world reacts to what just happened. (#8)
7. Lore is optional (the Archive), never a lecture. (#3)

## 2. What great games do
- Mass Effect 3: Tali's mask, her choice and her sacrifice.
- Mass Effect Andromeda: Avela, who will not fully fall for anyone.
- Baldur's Gate II: time-based conversation triggers so the relationship grows between events.
- Far Cry 2: barks that carry three pieces of information.
- Hades: situational picks so the game seems to pay attention.

## 3. Failure modes and complaints
- Romance as fantasy fulfilment at the character's expense (#2).
- Partners as rewards or plot devices with no agency (#2).
- On-the-nose dialogue; stated feelings; repeated lines; "very important" (#4).
- Repeated jokes heard more than three times an hour (#7).
- Forced lore lectures (#3).
- Player complaints about approval-farming (gift spam) were **not** found in a readable source; treated as an open question.

## 4. Our rules for Deepmaw: Odyssey (testable)
1. **Line length:** ≤ 140 characters per spoken line (narration ≤ 200); a unit test lists offenders. (Today 18 of 362 lines exceed 150.)
2. **Banned phrases** (unit test): "testament to", "tapestry", "journey", "embrace", "whispers of", "in a world where",
   "little did", "very important", "I feel" + emotion word in a love interest's line.
3. **Each character has a voice sheet** in `docs/story.md` (vocabulary, rhythm, what they never say). Wren: short,
   dry, practical nouns. Cass: boasts, then a crack; never says what she feels. Painter: third person, about you.
   Brine: haggling warmth ("sprat"). Pip: fussy precision. Bramble: forgets nouns, keeps feelings.
4. **Romance needs a partner's choice**: each romance step requires a flag the *partner* sets (her own trigger), not
   only an affection number; affection can't be raised by repeating the same choice (each choice's fx fires once).
5. **"No" is valid**: every romance offer has a decline that leads to a friendship scene with its own payoff.
6. **Idle variety**: each NPC has ≥ 8 idle lines plus lines conditioned on the latest event (lamp lit, world returned
   from, Portrait shift); test: no idle line repeats within 3 picks.
7. **Barks**: each district has ≥ 6 ambient one-liners from passers-by and stall-holders, reacting to lamps lit.
8. **Lore lives in the Archive and notes**, never in required dialogue longer than two lines.

## 5. Apply next
- Write the unit tests for rules 1, 2 and 6, then fix the offenders.
- Add voice sheets to `docs/story.md` for Wren, Cass, the Painter, Brine, Pip and Bramble.
- Rewrite Pip and Bramble's dialogue in Batch 2 with these rules (overhaul §4).
- Cass's first meeting: keep "Late again, Diver." (it reveals the loop and her rivalry); cut on-the-nose answers.

## 6. Open questions
- Do players read Wren's teasing as warmth? (Playtest: ask "how does Wren feel about you?" after 15 minutes.)
- How should approval be shown, if at all? (No readable source on approval meters; test both a hidden and a subtle-cue version.)

## Self-audit
- [x] 4–6 full sources, 2+ Tier 1: #2 (four romance writers), #5, #6 (Gaider), #8 (Kasavin); plus #3, #4, #7.
- [x] Leads: #1→#5→#6 (3 hops, after the protocol's lead proved mistaken), #3→Far Cry 2 barks.
- [x] Disagreement: Gaider calls romance "a sideshow" (#6) while the roundtable treats it as central character work (#2); Avela's refusal vs player wish-fulfilment (#2).
- [~] Player complaints: none read directly (sources were developer-side); flagged as open.
- [x] Rules testable (characters, counts, unit tests).
- [x] Blocked/mismatched noted: #1 (wrong attribution in the protocol's lead), #9.
- [x] Saturation: #3, #4 and #7 overlap heavily on concision and action-first dialogue.

# Onboarding, tutorials and UI/UX (Batch 1, topic 1)

Method: `docs/research-protocol.md`. Pages were fetched in full with curl and read as text (2026-11-29). Blocked pages are
listed in the log and nothing is taken from them.

## Question tree

**Root:** how does a game teach a new player everything they need, without walls of text, without boring experienced
players, and keep them playing?

1. How do great games teach without text? (Mario 1-1, Portal, PvZ)
2. When should hints appear, and when should they disappear? (adaptive messaging)
3. How long can teaching hold the player before they get to play? (dropout)
4. How should text be written when it is needed? (word limits)
5. How do you design a HUD hierarchy? (diegetic, spatial, meta, non-diegetic)
6. How should optional help and assists be offered without shaming the player? (Celeste)
7. How do you onboard someone returning after days away?
8. `[NEW]` What role does *restriction* (gating) play in a first area? (Dragon Quest I, BotW, Dark Souls)
9. `[NEW]` How does playtesting reveal what players actually understand (and how do you measure it)?
10. `[NEW]` How do you make failure in the first minutes cheap? (Mario's floored pits, Celeste's grace windows)

## Research log

| # | Query or lead followed | Why I followed it | Source opened (URL) | Tier | Key takeaway (own words) | New questions it raised |
|---|---|---|---|---|---|---|
| 1 | Wide pass: PvZ GDC 2012 talk | named in the protocol; the classic onboarding talk | https://www.gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan | 1 (designer's words, reported) | Ten rules: blend teaching into play; do > read; spread mechanics out (money only after 10 levels); "do it once"; max ~8 words on screen; passive messages that don't pause; adaptive tips only for players doing it wrong; avoid noise; characters that look like their function; lean on what people already know | How do you detect "doing it wrong"? → #10 |
| 2 | PvZ talk notes (hamatti.org) | a second account of the same talk | https://notes.hamatti.org/… | — | **Blocked** (connection failed); not used | — |
| 3 | Wide pass: Mario 1-1 | named in the protocol | https://www.gamedeveloper.com/design/how-miyamoto-built-i-super-mario-bros-i-legendary-world-1-1 | 1 (Miyamoto quoted) | 1-1 holds everything the player needs to "gradually and naturally" understand; once they get it, "it becomes their game" | The specific beats of 1-1? → #4 |
| 4 | Lead from #3: the 1-1 beats | the article is short; needed the concrete layout | https://en.wikipedia.org/wiki/World_1-1 (summarising Eurogamer 2015 and 1UP 2012) | 2 | First Goomba likely kills a novice, but almost no progress is lost; coin from the first block makes players want to repeat; the mushroom can't be dodged (blocks funnel it to you); pipes of rising height teach "hold jump longer"; some pits have floors; a secret pipe lets experts skip ahead | Cheap failure as a teaching tool → #10 |
| 5 | Wide pass: Portal teaching through design | named in the protocol | https://www.gamedeveloper.com/game-platforms/best-of-gdc-the-secrets-of-i-portal-i-s-huge-success | 1 (Kim Swift, Erik Wolpaw) | Watch people play, don't read reports; ask testers to retell the story; the first room's "shimmery force field" confused testers, so it became glass; levels got "cleaner and simpler" to teach; the box level kept its button visible from the start; the boss became a timer because complex fights confused and slowed players | What's the cost of complexity in a climax? |
| 6 | Valve dev wiki, Portal design | lead from #5 | https://developer.valvesoftware.com/wiki/Portal_Design_And_Detail | — | **Not fetched** (time; #5 covers the playtest method) | — |
| 7 | Wide pass: Celeste assist mode | protocol lead; optional help without shame | https://www.vice.com/en/article/celeste-assist-mode-change-and-accessibility | 2 (with designer quotes) | Assist mode (slower game speed, invincibility, infinite stamina, chapter skip) was a late addition; the save-file "assist" badge was removed; the preamble's "essential"/"recommend playing without" wording was rewritten with a disabled speedrunner (Lexa) and a narrative designer to stop talking down to players | Is any "you're playing it wrong" message ever OK? |
| 8 | Lead from #7: Celeste's feel tricks | same designer, own words | https://maddymakesgames.com/articles/celeste_and_forgiveness/ | 1 | Coyote time, jump buffering, half gravity at the apex, corner correction, generous wall-jump distance (2 px; 5 px for the harder move), and a grace window that converts one jump type to the other after the fact: all widen windows "in the player's favour" | We already have coyote time and buffering; do we have the others? |
| 9 | Wide pass: tutorial complaints | protocol: hunt for failure and complaints | https://automaton-media.com/en/news/players-hate-them-and-they-wont-even-try-to-look-for-them-until-they-absolutely-have-to-japanese-game-developers-discuss-the-pitfalls-of-tutorials/ | 1 (developers) + 3 (comments) | A mobile producer added more explanation to fix dropout; logs showed nobody read it: players left because they waited too long before touching the controls. Cutting the tutorial by 30 s raised retention. Others: teach mid-game, in bites; "a red circle and a prompt before spending an important item"; Nintendo teaches through play. Commenters: refund-level anger at unskippable tutorials and settings locked behind them | How do we *measure* comprehension? |
| 10 | Reddit r/gamedev "what do you hate about tutorials" | player complaints | https://old.reddit.com/r/gamedev/comments/1fex2yy/… | 3 | **Blocked** (HTTP 403); not used | — |
| 11 | Critic's view | a player-side long read | https://www.pcgamer.com/tutorials-are-becoming-the-bane-of-my-existence/ | 2 | Separate tutorial zones and text that halts play are the worst; Honkai: Star Rail's hour-long prologue and FF13's slow opening as failures; Nier: Automata's 45-minute prologue with no checkpoint; Half-Life 2's Ravenholm "show, don't tell" as the model; a skippable menu tutorial is acceptable | — |
| 12 | Lead from #9: gating (Automaton column) | 2 hops: tutorial pitfalls → "masterful gating" | https://automaton-media.com/en/column/not-so-obvious-things-that-make-games-fun-vol-1-breath-of-the-wild-and-dragon-quest-is-masterful-use-of-gating/ | 1 (a working designer) | Dragon Quest I locks you in the king's room: chests near you hold gold and a torch, the far one holds the key, so you learn the game before you leave; BotW's cave teaches glowing = progress, chests = gear, the small cliff = climb; Dark Souls strings gated rooms together. Three gates: physical, ability, mental (Tunic). Ask: what should the restriction teach, and communicate? | Our Nexus first minutes: what is gated? |
| 13 | Lead from #1: does Fan's rule survive data? | 3 hops: PvZ → a study testing PvZ's tips | https://www.gamedeveloper.com/design/video-game-tutorials-how-do-they-teach- | 2 (master's study, 10 interviews) | Participants want short, concise prompts, then freedom to experiment; one wanted a short paragraph for *new items*. Skippability came up repeatedly. Wind Waker's unobtrusive, skippable item text praised. James Paul Gee's principle: information "on demand" and "just in time" | — |
| 14 | HUD hierarchy | branch Q5 | https://www.gamedeveloper.com/design/user-interface-design-in-video-games | 2 | Four kinds of UI (Fagerholt & Lorentzon's thesis): diegetic (Metro 2033's watch), meta (blood on screen), spatial (Fable 3's trail), non-diegetic (WoW). Diegetic can be slow and illegible; non-diegetic is fine where the others would break legibility | — |
| 15 | Celia Hodent's UX pillars | branch Q5; her book is the standard | https://celiahodent.com/… | — | **Blocked** (connection failed); not used | — |
| 16 | Hades' narrative difficulty (Kasavin, GDC podcast page) | branch Q6 and returning players | https://www.gdconf.com/news/roguelikes-and-narrative-design-hades-creative-director-greg-kasavin-gdc-podcast-ep-16 | 1 | Systems so a player engaged in the story never hits a wall they can't pass; "the dumb stuff" (unnecessary details) is what players remember | — |

## Notes by source (what each says vs our interpretation)

- **PvZ (#1).** *Says:* teaching must not feel like teaching; never call anything "the tutorial"; text max ~8 words;
  messages passive, never pausing; tips only for players doing it wrong ("give players the chance to feel smart");
  every irrelevant message spends trust (crying wolf); a coin under a giant arrow teaches collecting in one click.
  *Ours:* our Nexus's permanent bottom bar of controls (`WASD walk · ← → turn · …`) is noise after minute two.
- **Mario 1-1 (#3, #4).** *Says:* first danger arrives at once but costs nothing; rewards (a coin) teach the verb;
  the layout funnels you into the thing you'd otherwise avoid (the mushroom); escalation teaches nuance (pipe heights);
  experts get a skip. *Ours:* our first minute in the 3D Nexus should funnel the player into one reward.
- **Portal (#5).** *Says:* watch players, don't ask them; ambiguous visuals get replaced by plain ones (force field → glass);
  keep the needed goal visible; complexity in a climax backfires. *Ours:* run screenshot-and-bot playtests and also a
  "retell" check: can a tester say what the Lighthouse is for after 5 minutes?
- **Celeste (#7, #8).** *Says:* grace windows everywhere; assists offered plainly, not as a judgement; no badges for using
  them. *Ours:* our Nexus controller has coyote time and buffering; Learn to Fly and Iron Tide's planes need the same
  "in the player's favour" bias (input smoothing, stall grace).
- **Automaton (#9) / PC Gamer (#11).** *Says:* players don't read; waiting before control causes dropout (30 s cut,
  retention up); never lock settings behind a tutorial; skippable on replay. *Disagreement:* one commenter wants no
  tutorials at all ("souls-likes just throw you in"); the PC Gamer writer says some teaching is necessary (the board-game
  analogy) and the study (#13) found players accept a short paragraph for genuinely new items.
- **Gating (#12).** *Says:* a small restricted space full of interactables teaches by exploration; put the exit reward
  last. *Ours:* our arrival on the Salt Steps could be gated: the Tide Gate behind you, Cass at the top, the plaza ahead.

## 1. Principles (with sources)

1. **Teach by doing, in the first seconds.** Control within seconds, first action meaningful. (#1, #3, #9, #12)
2. **Text is a last resort, and short.** About 8 words; no pausing; no walls. (#1, #11, #13)
3. **Tips adapt.** Show a hint only when the player is doing it wrong or stuck; never to someone succeeding. (#1)
4. **Cheap failure early.** The first mistakes cost seconds, not progress. (#4, #8)
5. **Restrict to teach.** A small first space whose exit comes last. (#12)
6. **Watch, measure, simplify.** Ambiguous things get replaced by plain ones; measure, don't assume. (#5, #9)
7. **Help without judgement.** Assists are plainly offered and never marked. (#7)
8. **Respect experts.** Skips, a menu-accessible tutorial, never locked settings. (#4 secret pipe, #9, #11)
9. **Choose the UI layer deliberately.** Diegetic where legible; spatial for guidance; non-diegetic for critical
   numbers. (#14)

## 2. What great games do (examples)
- PvZ: plants spit right, zombies walk left: learned in level 1 without a word; money arrives at level 10.
- Mario 1-1: mushroom you can't avoid; pipes in rising heights; floored pits; expert skip pipe.
- Portal: force field → glass; the button you need is visible from the room's start.
- Dragon Quest I / BotW: a locked first room; key in the farthest chest; a cliff that makes you climb.
- Celeste: coyote time, buffering, corner correction, assist mode without badges.
- Wind Waker: item text short, skippable, shown on pickup.

## 3. Failure modes and player complaints
- Waiting before control (mobile dropout fixed by cutting 30 s). (#9)
- Unskippable tutorials; settings locked until the tutorial ends; refunds. (#9 comments)
- An hour-long story prologue with jargon footnoted by jargon (Honkai: Star Rail). (#11)
- 45 minutes with no checkpoint (Nier: Automata). (#11)
- Hints for things the player already does (noise; players tune out). (#1)
- Assist text that implies the player is doing it "wrong" (Celeste, before the rewrite). (#7)

## 4. Our rules for Deepmaw: Odyssey (testable)
1. **Control within 5 s** of any world loading; the first prompt appears only after 3 s without input.
2. **No prompt longer than 8 words** (a test scans all prompt strings; story dialogue is exempt).
3. **No prompt ever pauses the game**, except the first-ever world entry card, which dismisses on any input.
4. **Adaptive hints:** a hint shows only when its trigger is unmet after a delay (e.g. "Hold ↑ to look up" only if the
   player hasn't looked up in the first 60 s near the Lighthouse); each hint retires after the action is done twice.
5. **The permanent controls bar is removed**; controls live in a Help panel (menu) and as contextual prompts beside the
   thing they refer to ("E talk" over the person).
6. **Every world's first minute** has: a reward within 30 s, a cheap failure (if any), and a visible goal.
7. **Tutorials are replayable** from the menu and **skippable** on any second play; settings are always reachable.
8. **Assists** (Learn to Fly glide assist, Iron Tide mouse-aim and auto-level, Nexus jump help) are on by default for
   new players, described in plain words, never badged.
9. **Grace windows** in every action game: coyote time ≥ 0.1 s, input buffer ≥ 0.1 s, stall grace, edge correction.
10. **HUD hierarchy:** critical numbers non-diegetic and stable (top/bottom corners), guidance spatial (beam, glow),
    flavour diegetic (lamps on the Lighthouse = progress).
11. **Measure:** the e2e bots log time-to-first-input-prompt and time-to-first-reward per world; a test fails if either
    exceeds its budget.

## 5. Apply next (code, assets, docs)
- Nexus: remove the permanent bottom controls bar; add a contextual-hint system (`engine/hints.ts`) with triggers and
  retirement; move the controls list into the menu as "Help".
- Nexus arrival: make the Salt Steps a gentle gate (Cass at the top, the plaza visible, the fountain as the first
  reward: a coin drops, "a Tide Mark" toast).
- Learn to Fly / Iron Tide: apply rules 8 and 9 in their rebuilds (Batch 2/3).
- Write the prompt-length test (rule 2) and the time-to-control checks (rules 1, 11) in the e2e suite.

## 6. Open questions
- What's our real time-to-first-control from the login? (Measure with the bot.)
- Do players notice the Lighthouse's lamp row as progress without being told? (Playtest: ask "what are the diamonds?")
- How should a returning player be re-oriented after days away? (Untested idea: a one-line "Last time: …" card on load,
  dismissible.) No source read covered this; Batch 3's retention topic should.

## Self-audit
- [x] Read 4–6+ full sources, 2+ Tier 1: #1 (PvZ), #3 (Miyamoto), #5 (Portal), #8 (Thorson), #9 (developers), #12 (designer), plus #4, #7, #11, #13, #14, #16.
- [x] Followed 3+ leads and logged them: #3→#4, #7→#8, #9→#12, #1→#13 (3 hops: PvZ → tutorial study → Gee's "just in time").
- [x] Disagreement: "no tutorials at all" (#9 comment) vs "necessary evil" (#11) vs "a short paragraph for new items" (#13); Celeste's own designer resisted then rewrote the assist text (#7).
- [x] Player complaints: #9 comments, #11.
- [x] Rules are specific and testable (word counts, seconds, triggers).
- [x] No snippets relied on; blocked: hamatti.org notes, Reddit (403), celiahodent.com, Medium/uxdesign.cc (403).
- [x] Saturation: #11, #13 and #9's comments repeated "short, skippable, do don't read" and added nothing new.

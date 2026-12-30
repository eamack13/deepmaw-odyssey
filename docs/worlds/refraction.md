# The Refraction: Eras and Facets (build-ready design)

Sources: `DEEPMAW_ODYSSEY_PROMPT.md` 2.13; `docs/design.md` §8; `docs/story.md`; `docs/core-canon.md`;
`docs/research/time-loops.md` (loop rules L1–L12), `retention.md` (R1–R13). Chapter **XIII. The Refraction** (lamp 13).
The other worlds: `armada.md`, `smallworld.md`, `rush.md`.

**In one line:** at the top of the Lighthouse a crystal shows you every other way it could have gone, and lets you pick one, and something goes missing.

**The law everything here obeys** (canon): *the Refraction can't create from nothing; each new possibility displaces another.*
So each Facet **gives one verb and takes one thing.** The player is told both before agreeing. Nothing else in the game does this: it is what makes a new Facet a choice and not a reward.

---

## 1. The first five minutes (the Lantern Stair, after Lamp XII)

| Time | What happens | What the player does | What it teaches |
|---|---|---|---|
| 0:00 | The Lantern Stair: a spiral inside the Lighthouse's lens, 14 landings, 12 lit. Each step rings the next note of the hymn | climbs (WASD) | the leitmotif is the stair |
| 0:40 | On each lit landing a pane shows that world, as it is now: the Flagship's lantern, the flower, the Maus asleep | looks, or doesn't | everything you did is here |
| 1:20 | The Lens Chamber. 3 s of silence. **The Fourteenfold Window**: a rose window, fourteen panes, each the same street, each different. In one it's snowing. In one there's no Lighthouse. In one, you, from behind | walks up | the landmark |
| 1:50 | The beam's wheel. Hint: **A / D** *turn the beam* | the beam swings over the drowned roofs outside; where it crosses the fountain, the water is gone and there are people | the past is still there |
| 2:20 | Hold it there 2 s: the light sets like amber into a bridge. Hint: **E** *step into it* | steps out of the window | Eras |
| 2:30 | **Seam: `prism`** (new): white splits into seven, slides together as gold. The Nexus **above water**, 400 years dry, a festival morning. Bells. Dust in the light | arrives as a visitor in a diving suit; everyone thinks it's a costume | golden, warm, wrong |
| 3:10 | A boy sells you kelp seed. "It grows in water." "What water?" | takes it; there's one patch of earth by the canal | plant something |
| 4:20 | The way back is where the beam falls. As you go through: roots, stems, a **forest growing up through the present-day canal in 6 s, in front of you** (L11) | watches | what you do then is now |
| 5:00 | In the kelp forest that wasn't there a door that wasn't there | goes in | the reason to do it again |

## 2. Core loop

**Eras (inside a Facet):** find a ruin → turn the beam → 15–25 min in one hand-made place → one act → see the present change → use what changed.
**Facets (the large loop):** look at the fourteen panes → read what one offers, and what it costs → sign off → wake in the Deep → play a different game with the same people → climb again.

No clock on either. A Facet ends when *you* turn the crystal (L1).

## 3. Controls

On foot the Nexus controls. **At the beam:** A/D turn, W/S raise and lower, hold E 2 s to set it. **At the window:** ← → from pane to pane, ↑ ↓ detail, E to choose, Esc back; click works for all. No drag. Typing only at the login and with the pen; both accept Enter alone.

## 4. Camera

Third person as in the Nexus. The beam: camera behind the lens, FOV 40, slow. In an Era: 10% lower than usual and 10% further back; every Era has one crane shot at arrival (5 s, skippable). At the window: fixed, the panes fill the height. The Facet change: §9.

## 5. Look and light

**The Lens Chamber:** black iron `#15171d`, glass `#dfe9f2`, and all fourteen panes' colours on the floor. One light. Dust.
**Eras are the only golden places in the game:** highlights `#ffd890`, mid `#c8925a`, shadows umber `#4a3020`, sky `#f2dcb0`; low sun from the west in every one; the world's own theme in major; UI gilded. **Never blue.** The first blue thing in an Era is water coming in under a door, at its end.
**Facets:** see the atmosphere axes in §8.2.

**The Fourteenfold Window:** a ring of 14 wedge meshes, each with a 256² render of the same Nexus street, rendered one pane a frame when the player isn't looking straight at it (14 frames for a refresh; static on low quality). The 13th shows the present. **The 14th is dark, and slightly warm.** E on it: *"No."* Nothing else, ever, whatever the player has done.

**Shot list:** 1. the stair, twelve lamps below; 2. the Window; 3. the beam laid like a road over the roofs; 4. Vey above water at noon with the Lighthouse half built; 5. the Coral Kingdom awake; 6. kelp rising through the canal; 7. the Keeper, old, among the young; 8. Wren recognising you.

**Budget:** Chamber ≤ 120 draw calls (panes cached). Eras ≤ 200, reuse Nexus modules.

## 6. CC0 assets needed

Pages opened and read on 2026-12-27; all CC0.

| Need | Candidate | Page |
|---|---|---|
| Vey above water: streets, roofs, stairs | Medieval Village MegaKit (300+ pieces, glTF; partly in the repository as `qv`) | https://quaternius.com/packs/medievalvillagemegakit.html |
| The Coral Kingdom's halls, half-built Lighthouse | Ultimate Modular Ruins Pack (90; no glTF: convert) | https://quaternius.com/packs/ultimatemodularruins.html |
| Gardens, orchards, the Launch Field | Stylized Nature MegaKit (110+, glTF) | https://quaternius.com/packs/stylizednaturemegakit.html |
| Festival stalls, tools, the Glasswrights' tables | Fantasy Props MegaKit (200+, glTF) | https://quaternius.com/packs/fantasypropsmegakit.html |
| People of Vey | Universal Base Characters; Universal Animation Library (120+) (both partly in the repository) | https://quaternius.com/packs/universalbasecharacters.html ; https://quaternius.com/packs/universalanimationlibrary.html |
| Animals at the fair | Ultimate Animated Animal Pack (12, glTF) | https://quaternius.com/packs/ultimateanimatedanimals.html |
| Night Facets | Satara Night (No Lamps), Greg Zaal | https://polyhaven.com/a/satara_night_no_lamps |
| Storm Facets | Approaching Storm, Greg Zaal | https://polyhaven.com/a/approaching_storm |
| The dry sea bed | Coast Sand 01, Rob Tuytel | https://polyhaven.com/a/coast_sand_01 |

≤ 2.5 MB. Bespoke: the crystal, the Window, the beam, the young Lighthouse.

## 7. The four Eras (hand-made)

Each: 15–25 min, one place ≤ 120 × 120 m, 5–8 people with two lines each, **three possible acts, of which you may do one**, a scene with the Keeper, one thing you can't stop. Before and after are both built, so the change can be *seen*. An Era can be visited again, in the same Facet the act stands.

| Era | Ruin (where the beam falls) | The place | Acts → what is there now | Can't stop |
|---|---|---|---|---|
| **1. The Dry Festival** | the Golden Fountain | Vey above water, the day the Glasswrights show the crystal | plant **kelp** → the canal forest and its door · hold back the ferry *Patience* → her hull and hold lie in the harbour now, dry inside · let the festival's caged **heron-fish** go → it, very old, fishes on the Salt Steps and takes you across the canal | the crystal is lit at noon |
| **2. The Coral Kingdom Awake** | any wall of the Coral Kingdom stage (from the Deep: the beam reaches down there after Era 1) | halls of living coral, a court; Snapjaw a young gatekeeper, the Matriarch a mother, the Pale Mother a singer | keep Snapjaw's post for him for a night → he lets you through without a fight, and salutes · carry the Matriarch's eggs up → 5 small morays guard you in stage 2 · learn the Pale Mother's song → she can be sung to instead of fought | the light going out of the coral |
| **3. Kelpford Fair** | the Iron Gate | the village before the war: a crab cooking contest, Corporal-to-be Gallow, 19, in an apron | lose to him (he keeps cooking a week longer → his canteen stands in the mud: repairs at Kelpford) · win (his medal; he brings it up for ever) · tell him to go home (→ in this Facet he did: he runs the flower stall; the column has another sergeant) | the drum |
| **4. The Launch Field** | the Sky Stair's top | the island where Pip and Bramble met; both 20 | tell Pip to ask today → they have a photograph, and she always finds it · ask her to write down the way → the flight in the best ending is possible in *any* Facet · do nothing but hold the ladder → Pip remembers a stranger; he never charges you again | the weather coming |

**The rule of care:** each act helps someone and costs someone a little; it's said at the moment you do it, in one line.

**The Keeper in the Eras.** Alistair Vane (canon; `story.md`'s table has "Aurel" in the Chapter IV dream: that dream name is his search's alias here, the name he gives his landlady), 70, in a young city, a lodger who mends lamps. He's looking for a street on which Evelyn is alive on the day after tomorrow.
*Voice sheet:* gentle, unfinished measurements. *Says:* "very nearly", street names, "she'd have…" *Never says:* Wren's name, first; you must.
1. Festival. "You're wet." / "You came down the stair. So there still is one." / "It's very nearly right here. The bakery's on the wrong side."
2. Coral. He's drawing. "I've seen four hundred and six of her. Every one was somebody."
3. Fair. You say: "Wren keeps the lamps." He drops a cup. "She was eleven. — She'd be — don't tell me. Yes. Tell me."
4. Launch Field. "I looked for one where nothing was missing. Do you know what they had in common? I wasn't in any of them."

## 8. Facets

### 8.1 What stays, what goes, what's half-remembered

| Stays | Half-remembered | Goes |
|---|---|---|
| the Portrait and its history | everyone's affection starts at ⅓ of what it was (Wren: ½) | the Deep's stages, form, upgrades, abilities |
| the Archive, marked by Facet | one memory each, told once per Facet, with new information (L7) | Skyward, Iron Tide, Armada, Small World progress |
| account level, skills, titles, hats, paintings | the Grotto: helpers gone, the turtle keeps **Stillness** and the first line of every dream | pearls, materials |
| Tide Marks | names you brought home for Harrow | quests, lamps |
| the ledger, your last note, Echoes | | rooms you furnished |
| **3 heirlooms** of anchor-iron | | |
| the list of places you've reached (fold forward) | | |

**Heirlooms:** choose 3 of what you own from this list (more are found): Grandfather Rust's bolt (the Maus starts with one module) · the First Page (the plane from minute one) · the oil can (a lamp stays lit) · the flower's seed · a nameplate · Cass's dented cup · the festival ticket · Bramble's photograph · Gallow's kettle · the heron-fish's feather · Mortimer's rosette · your own helmet, older. Each changes one thing and has one line when somebody recognises it. Nothing you own vanishes without having been listed (R11).

### 8.2 The generator

```ts
export interface FacetPlan {
  n: number; seed: number; frame: FrameId; verb: VerbId; missing: MissingId; mutators: MutId[];      // 2–4
  atmos: { palette: string; hour: string; weather: string; light: string; mode: string; grain: string };
  chunks: Record<string, number>; bends: BendId[]; anomaly: AnomalyId | null; echo: string[]; aim: AimId;
}
export function planFacets(s: GameState): FacetPlan[]   // three panes to choose from; pure
```

1. `seed = hashString(name + '|' + portrait.seed + '|' + n + '|' + dominantTraits + '|' + history.slice(-5).join())`, `R = mulberry32(seed)`.
2. **Frame** (the kind of game, below): from a shuffled bag; none repeats until all twelve are used. The three panes always show three different frames.
3. **Verb:** 2 candidates from the frame's list that you've never had; else the one longest ago.
4. **Missing:** from the frame's list, never something a chosen heirloom or this Facet's aim needs, never Wren, never the same twice running.
5. **Mutators:** 2, +1 from Facet 4, +1 from Facet 8. Weighted pick: ×3 if tagged with a world the frame uses; ×0 if its `not` tag clashes with another (`dark` with `blind`, two of the same `slot`), or if used in the last 3 Facets. At least one touches a world you spent the most time in, and one the least.
6. **Atmosphere:** one from each axis; must differ from the last Facet's in palette, hour and weather. The frame may fix one.
   - palette (10): dusk rose · ash · ink and one colour · verdigris · bone and brass · deep violet · winter · sodium lamp · seaglass · negative
   - hour (6): always dusk · noon that doesn't move · long night · dawn · the hour the bell rings · backwards
   - weather (8): still · storm · snow · warm rain · fog · falling paper · ash · leaves
   - light (6): lanterns only · one hard sun · moon · under water · candle · aurora
   - mode (7): the seven church modes · grain (4): clean · etching · watercolour · old film
   → 80,640 combinations. **All pass the contrast check:** text ≥ 4.5 : 1, enemy against background ≥ 3 : 1; `negative` and `ink` don't apply to warnings.
7. **Chunks:** each Deep stage is re-dealt from its authored pieces (~8 per stage, entrances and exits typed `low | mid | high`), path guaranteed by a search and by the swim bot. Skyward islands and the Undertow's rooms the same way.
8. **Bends** (§8.5): 3. **Anomaly:** 35% (§8.7). **Echoes:** up to 3.
9. **Check:** simulate that lamp goals can be met without what's missing; if not, re-roll with `seed + 1` (≤ 20, else fallback plan by frame).

### 8.3 Twelve frames: how each loop differs in kind

A frame changes what you're *trying to do*. This is what keeps Facet 9 from being Facet 2 with other colours.

| Frame | The aim of this Facet | How it's played | Verb (one of) | Missing (one of) |
|---|---|---|---|---|
| **The Return** (always Facet 2) | get everyone to one table for one supper | the known order, everything slightly off; people half-remember | Recall · Whistle | the Market's noise · one street |
| **The Thaw** | the Deep is frozen: bring one summer | on foot under the ice; heat from other worlds | Melt · Skate | the sea's colour |
| **The Long Night** | keep one lamp moving from place to place | no lamps are lit: you carry the light | Carry flame · Hush | the moon |
| **The Truce** | end the war without winning it | enemies talk first; fighting is the failure | Parley · Lend | Gallow's anger |
| **The Flood Goes Out** | the water has gone; the city's cellars are dry | the Undertow and streets below, on foot; ships lie on their sides | Dig · Rope | the tide |
| **The Trial** | someone took the Tidebound's bell, and all say it was you | gather witnesses across worlds; one is lying | Question · Pocket | your good name |
| **The Rival's Loop** | Cass is one step *ahead* this time | a race through places; she leaves you *her* leftovers | Swap · Taunt | your first trophy |
| **The Small Hours** | everyone is asleep but you and the Gardener | enter dreams from the Grotto; wake five people | Dream · Tuck in | noise |
| **The Gallery** | the Painter's finished your portrait; you must spoil it | paint, scratch, change yourself in five places | Smudge · Pose | your reflection |
| **The Wedding** | Pip and Bramble again, for the first time | errands, songs, the longest table; nobody fights | Dance · Bake | the word "remember" |
| **The Other Keeper** | Wren left; you keep the light | you run the Lighthouse; the worlds come to you | Trim · Signal | Wren's *answers* (she writes) |
| **The Quiet One** | nothing is wrong | no aim is given; the credits can be found by walking | Sit | the enemy |

Verbs in full: *Recall* put one place back as it was a minute ago · *Whistle* call whoever likes you best · *Melt* turn ice, wax, glass · *Skate* · *Carry flame* · *Hush* silence a circle: no alarms, no bells, no spells · *Parley* · *Lend* give your ability to somebody else and watch what they do · *Dig* · *Rope* tie any two things · *Question* ask an object where it's been · *Pocket* put a room in your pocket · *Swap* change places with what you see · *Taunt* · *Dream* walk into a sleeper · *Tuck in* stop a machine kindly · *Smudge* wipe an edge away: walls too · *Pose* become part of the scenery · *Dance* · *Bake* · *Trim* give one lamp's hour to another · *Signal* · *Sit*.
**Three new verbs are enough for launch** (Recall, Whistle, Swap): see §14. Every verb must work in at least three worlds.

### 8.4 The shape of a later Facet

- After the login you wake on the Salt Steps, not in stage 1. **"The Deep" door leads to stage 1** in its new arrangement; it's an hour of play that's always different (chunks, mutators), never compulsory after Facet 2.
- **Fold forward:** the Steps' brass plaque lists each place you've ever reached. Any one within 60 s of the login (L2).
- **Lamps:** in Facet ≥ 2 the twelve lamps are kindled in **five groups by any mix of worlds' Light**: total 6, 14, 22, 31, 40. (In Facet 1 `LAMPS` stays as it is.) You decide which worlds this Facet is about. About 3–5 h, or 90 min for someone who only follows the aim: the aim alone always gives 40.
- The aim ends in a scene; then the Stair is open. Or you may turn the crystal at any time.
- **Assist** after 3 failures (L12): *Lend me a hand* halves damage until the end of the fight. It isn't recorded.

### 8.5 Story bends (36; three per Facet, one from each column)

| Who's missing or changed | Who loves, who doesn't | Who lies, who knows |
|---|---|---|
| Mother Brine is 20 and has no crab yet | Cass and Harrow are married; it's going badly; it's going well | Fennimore knows about the loops and asks you to stop |
| Mortimer is mayor | Pip hasn't met Bramble; he sits next to her every day | the Painter tells the truth, all Facet |
| the Painter is a pupil of Wren's mother | Gallow writes letters to somebody; it's Harrow | Wren pretends *not* to know you (one line gives it away) |
| the Tidebound run the Lighthouse | Wren and Cass were friends | D.'s notes give false directions |
| the Keeper is home (only after all four Eras); he's a poor cook | no one's married; everyone's dancing | Mother Brine doesn't know something. She's terrified |
| Bramble forgets Pip (§10, scene 9) | the Gardener has a friend | Aster is hiding in the Observatory |
| Harrow never left port | the Lamplighters and the Tidebound have a choir | an Echo speaks |
| Cass isn't here; her coat is | Mortimer and a hat | the Archive has an entry you haven't written yet |
| the Unmoored have moored | two people wait for you at the same time | the ledger is in another hand |
| Pip is alone and talks as though he weren't | Fennimore and a fish | someone sells maps of tomorrow |
| Gallow's a sergeant of the other side | Harrow teaches Gallow to sail | the plaque's wrong by one letter |
| you're taller | the Painter falls for a finished picture | everyone lies, but kindly |

**Who might be lost:** at most one Facet in six has a real loss, always foretold twice, always with a way to be there for it, never as a punishment.
**Memory lines:** one per main character per Facet, from `facts` of the last (15 facts: who you loved, spared, forgave; last lamp; most-played world; what you wrote; what was missing …). The first scene uses two (L6). Wren: *see §10, scene 8*.

### 8.6 Generated lore

Not free text: **entries made of hand-written halves.** 60 openings, 60 middles, 60 ends, each tagged `{who, place, tone, claims}`; the builder joins those whose `claims` don't clash with `core-canon` facts, then may add one of 40 margin notes from another hand ("*No. — W.*"). ID `FCT-<n>-<k>`. 4 per Facet, no pair reused in 20. Each cites one entry the player has read. A test prints 200 for a person to read before release.

### 8.7 Anomalies (24; each at most once per save)

A door in the Deep with your real name's initial · the tide goes *up* the stairs · the moon follows you home · all signs say the same word for a minute · a stage with no enemies and one chair · Wren laughs, really laughs; nobody says why · a second Diver on the far quay who waves and is gone · the hymn sung wrong, better · a fish that remembers all your names · snow in one room · the Portrait blinks · a shop that sells yesterday · everyone's shadow points at the Lighthouse · the Maus purrs · the login has a typing mistake and corrects it · a letter from the player's own oldest save date · rain that falls from the sea into the sky · an empty frame with your outline · Mortimer walks forwards · the bell rings thirteen · the bell doesn't · a child asks if you're finished · the Gardener is standing somewhere else · a lamp lit that isn't one of the fourteen (gone when you look again).

### 8.8 Echoes

A recorder keeps the best or strangest minute of each world in a Facet: position and pose at 5 Hz, 60 s, delta-coded ≤ 4 kB; at most 8 kept. Up to 3 appear later: translucent, pale gold, a step behind the music. They **race** (Skyward, laps), **fight beside you** for 30 s (Iron Tide; damage real, once), **wave** (Nexus), or sit where you sat. They can't be talked to (canon: an action, not a person). From Facet 6 one Echo does something you never did. (Canon mystery 9. No comment.)

## 9. Turning the crystal

1. At the Window choose one of three panes. The sheet, in Wren's hand, exactly:
   **You keep** (list) · **You half keep** (list) · **You lose** (list) · **It gives you:** *(verb)* · **It takes:** *"something from the streets. It won't say which."* (from Facet 3: names it)
2. Three hooks of anchor-iron: hang three heirlooms.
3. **The pen.** *"Leave a word for whoever wakes up."* ≤ 60 characters, or leave it. The text is stored and drawn only as plain canvas text, never as HTML.
4. Hold E for 3 s. (So it can't happen by accident; letting go stops it. The save is first put into the rotating backups that `state/save.ts` already keeps, and a save code can be copied here.)
5. **The sequence** (38 s; skippable in ≤ 1 s from the second time): the beam goes round once past each world, and each sings its line of the hymn; the panes slide over one another; white; the split; dark water. **CONNECTION LOST.** Then the login: *WELCOME BACK, DIVER.* and under it, **the words the player wrote.**

That's the twist, and it's *done* and not told: the player reads their own line, in the terminal's type, as if from somebody else. The D. note on the Salt Steps is now in the player's phrase as well. In Facet 3 the note's older version is under it. **The game never says who wrote the first one.**

## 10. Chapter XIII, scene by scene

File: `src/story/chapter13.ts`; per-Facet openings `src/story/facets.ts`. Lines ≤ 140.

1. `stair_wren`. Wren at the foot of the Stair with two mugs. "Fourteen landings. Father used to do it with a lens on his back." / "I'll wait. I'm good at it. Don't make a thing of that."
2. `lens_first`. narr: *Fourteen windows onto one street. You've bought bread on it.* 
3. `era_1` … `era_4`: the Keeper's four scenes (§7). Chapter needs **two** Eras; the rest stay open.
4. `keeper_offer` (after two). keeper: "I can't come back by the stair. I've looked at it from here. It only goes the one way, for me." Choice: "Then I'll tell her." / "Tell her yourself." (gives you a letter) / "Come anyway." (he comes as far as the light; it costs him his hat, which arrives)
5. `wren_letter`. Wren doesn't open it. "He writes the way he talks. I'll need a week." If you brought the hat: she puts it on the hook that has been empty since Chapter I. *(The hook must be visible in the Wick Hall from the first release.)*
6. `tidebound_plea`. Their speaker, kind and partly right: "Every time you turn it something is not there afterwards. We've started writing down what we have." They give you a list. The last item is *you*.
7. `turn`. Wren, at the crystal. If she's told you of the ledger: "I'm not going to ask you to stay. I'm telling you that I noticed not asking." / Choice: turn it / not today (always allowed; nothing changes, she nods, the mugs are warm). `lamp13` lights by itself as it turns: `canKindle` isn't used; `refractionLight` = 1.
8. **`recognise_<n>`** (start of every Facet; always happens; never skippable the first time). She looks up from a wick. The line is chosen by how it stood between you:
   - loved: "You're late." A pause the length of a breath. "Your tea's not."
   - friends: "Oh, it's you. Good. Hold this."
   - cold: "I know you." She doesn't look glad. She moves her coat off the other chair.
   - were cruel: "You again." She has already put out a second cup. "Don't read into it."
   - Portrait unrecognisable: she looks a long time. "…There you are."
   40 lines in all, none repeated until used up; from Facet 3 one fact of the last Facet in the second line ("You smell of paint. Did you ever finish it?").
9. `bramble_morning` (bend). Pip, best coat, at her door. "Good morning. I'm Pip. I build things." Bramble: "Do you? I should like that." Each day of the Facet, a different first sentence; the answer is always yes. No music. *Nothing here may be collected.*
10. **The end that isn't one** (Facet 3 at the earliest, once the four Eras, the ledger and the letter are done): the First Diver's helmet on the Stair, your size, older. D.: a voice in your own choice of words (your past notes, in order). Choice: *put it down* / *put it on*. Either way the credits roll over the present street, and then the street goes on. Then: *an imperfect continuation*: from now on the login reads only **DIVER.**

**The 14th lamp:** never. The game doesn't count toward it, hint at a number, or react to trying.

## 11. The mutator library (112)

`id` · what is different. Each is a *rule*, none is only a number. `slot` prevents two that touch the same thing. S = a switch in existing code (≤ 2 h), M = new code (≤ 1 day). Data lives in `src/refraction/mutators.ts` as `{ id, world, slot, size, text, not?, hooks }`, with hooks into sims by name; a mutator without a unit test can't be in the list.

**The Deep**

| id | Rule | slot | |
|---|---|---|---|
| d-mirror | stages run right to left | layout | S |
| d-frozen | the surface is ice: air only at holes | surface | M |
| d-tides | gravity turns over every 40 s; a bell warns 3 s before | gravity | M |
| d-sinking | the sea is draining: the ceiling comes down behind you, never faster than you swim | surface | M |
| d-allies | the first kind of creature you meet is on your side | foes | S |
| d-chorus | creatures only move while the music plays; it has rests | time | M |
| d-lantern | you see only where you've bitten: bites glow | dark | M |
| d-inkblood | every hit leaves a cloud you can hide in | fx | S |
| d-shed | when hit you shed your shape and fall one form back, not hurt | life | M |
| d-hunger | you're full: eating too much makes you slow, letting go makes you quick | size | S |
| d-tinycourt | bosses are tiny and polite; their servants aren't | boss | S |
| d-bossfirst | the boss is at the start, chases you, and is asleep at the end | boss | M |
| d-twin | two of you, one set of keys, mirrored | body | M |
| d-current | the stage flows; you steer, you don't swim | move | S |
| d-gifts | killing pays nothing; feeding pays | goal | S |
| d-bells | doors open to notes: hum (E) the one you hear | doors | M |
| d-glass | walls are clear: you see what's coming, and it sees you | dark | S |
| d-longfish | you grow a tail that follows and can be tied round things | body | M |

**The Undertow**

| id | Rule | slot | |
|---|---|---|---|
| u-flip | up and down stairs lead sideways | layout | S |
| u-onekey | one key for all doors, but a door closes for each that opens | doors | S |
| u-shadow | the map is in the shadows on the floor, not on paper | dark | M |
| u-quiet | things wake at footsteps; swim-steps are silent | sound | M |

**Skyward: flight**

| id | Rule | slot | |
|---|---|---|---|
| s-inktrail | your trail sets into platforms; next flight can land on them | track | M |
| s-upstream | the wind blows from the goal; there are roads of calm | wind | S |
| s-heavyair | the air is thick low down, thin high up: skipping is flying | wind | S |
| s-night | only the Lighthouse's beam shows the clouds; it comes round every 14 s | dark | S |
| s-flock | birds copy you: lead 20 home | goal | M |
| s-paperrain | falling pages: each touched adds a fold (lift) and a sentence | pickups | S |
| s-tether | you're a kite: the string gives and takes | move | M |
| s-oneflight | one endless flight, with stops on roofs | goal | M |
| s-origami | press E in the air: refold (dart, glider, crane, boat) | craft | M |
| s-seaabove | the sea is on top; you dive up | gravity | S |

**Skyward: the nests**

| id | Rule | slot | |
|---|---|---|---|
| n-moving | paths change their course each wave, shown first | path | S |
| n-guests | the attackers are only hungry: feed them, and they leave | goal | S |
| n-walkers | towers walk; the penguin leads them | tower | M |
| n-onetower | one tower only; every upgrade in it | tower | S |
| n-tide | low tide opens a second path and the beach's build spots | path | M |
| n-inverse | you send the waves, a bot defends | role | M |
| n-lullaby | towers fall asleep if you don't stand by them now and then | tower | S |
| n-recycle | what is beaten comes back on your side, once | foes | S |

**Iron Tide**

| id | Rule | slot | |
|---|---|---|---|
| i-glass | all armour is glass: one hit each way, and you can see through it | armour | S |
| i-echo | shells come back: every shot returns 5 s later | shells | M |
| i-paint | tanks fight with paint: cover more ground, no wrecks | goal | M |
| i-moon | low gravity: jump jets, arcs a kilometre long | gravity | S |
| i-truce | a truce at every bell; whoever breaks it has everybody against them | time | S |
| i-magnet | shells are magnets, wrecks pull | shells | M |
| i-crew | no health bar: four crew who'd rather be asked than ordered | life | M |
| i-flooded | the field is under water: tanks float a little, sound carries | move | S |
| i-smallmaus | the Maus is as big as a cat; the war isn't | size | S |
| i-trade | the enemy's shells can be caught (click in time) and sent home | shells | M |
| i-fogofletters | the fog is made of letters: driving through reads them aloud, both ways | dark | S |
| i-parade | no guns: win the parade ground by drill (rhythm) | goal | M |
| i-backwards | the battle starts with the wrecks; un-shoot them | time | M |
| i-onebridge | only one bridge, and both need it | layout | S |

**The Still Grotto**

| id | Rule | slot | |
|---|---|---|---|
| g-backward | it runs backwards: you begin with all and give it away; the emptier, the brighter | goal | M |
| g-guests | helpers have opinions: they must like their neighbours | helpers | S |
| g-tidal | glow comes in tides; a basin must be open when it does | time | S |
| g-dark | clicking makes darkness; darkness buys sleep | goal | S |
| g-garden | the board is a garden: helpers grow where you put them | layout | M |
| g-song | each helper is a note; a tune pays more than a crowd | helpers | M |
| g-oneclick | one click a minute, and it matters | click | S |
| g-visitors | someone from another world sits down each time you come back | story | S |
| g-roots | dig down instead of up: things under the First Gardener | layout | M |
| g-snow | it's snowing in the cave; moss sleeps, the shrimp skate | season | S |

**The Grey Armada**

| id | Rule | slot | |
|---|---|---|---|
| a-nogun | ships have no guns: ram, tow, signal | weapons | M |
| a-sky | the ocean's in the sky: ships sail on the underside of clouds | gravity | S |
| a-ghostcrew | your crew is Echoes: quick, and they only do what they once did | crew | S |
| a-ice | pack ice: ships carve roads others can use | sea | M |
| a-chain | your ship is chained to the enemy's | layout | S |
| a-sail | no engines: wind and paper sails | move | M |
| a-becalmed | everything stands still when nobody fires | time | M |
| a-whale | the flagship is alive | boss | M |
| a-lamps | orders by lamp: three flashes, no words | command | S |
| a-tow | nothing sinks: it must be towed home, yours and theirs | goal | S |
| a-reversedtide | the sea level drops each minute: reefs, then roads | sea | M |
| a-paperfleet | the ships are paper: rain is the enemy | armour | S |

**The Small World**

| id | Rule | slot | |
|---|---|---|---|
| w-hollow | the planet's hollow, and you live on the inside | gravity | S |
| w-fast | a day is 40 s | time | S |
| w-two | a second planet; you can jump at noon | layout | M |
| w-shrink | it's smaller each day | size | S |
| w-cube | it's a cube; the edges are cliffs of gravity | gravity | M |
| w-dandelion | the flower is a clock: its seeds are your ammunition | flower | S |
| w-giant | you're as big as a hill: tread carefully | size | M |
| w-night | the sun is a lamp someone must carry round | dark | M |
| w-letters | the Moths bring answers; let them land | goal | S |
| w-string | everything's tied to its shadow | body | M |
| w-ocean | all sea, and one chair | layout | S |
| w-choir | each land sings; fly so that it's a chord | goal | M |

**The Rush**

| id | Rule | slot | |
|---|---|---|---|
| r-swapbodies | everybody plays somebody else | body | S |
| r-floorlava | the floor's a clock: only the hand is solid | layout | S |
| r-kind | points are what you *give* | goal | S |
| r-oneroom | all seven games at once, in one room | layout | M |
| r-audience | the crowd throws things in; it takes sides | luck | S |
| r-slowmo | time moves only when you do | time | M |
| r-ghosts | the rivals are your own last rounds | foes | S |
| r-blindfold | sound only, with an outline each bell | dark | M |

**The Nexus and its people**

| id | Rule | slot | |
|---|---|---|---|
| x-upsidedown | the city's built on its own reflection; doors in the water | layout | M |
| x-nowords | nobody speaks: pictures over their heads | speech | S |
| x-rhyme | everybody rhymes, and hates it | speech | S |
| x-swap | people have changed places: Gallow has the Lighthouse, Wren the tank | roles | S |
| x-market | everything costs a memory (an Archive entry, returned at the end) | price | S |
| x-rooftops | the water's higher: only the roofs | layout | M |
| x-carnival | all wear masks of each other | roles | S |
| x-smallsteps | the Diver is as tall as a cup | size | S |

**Everywhere**

| id | Rule | slot | |
|---|---|---|---|
| z-onecolour | only what matters has colour | sight | S |
| z-echoes | your Echo from yesterday walks your way, 10 min behind | body | M |
| z-song | each world's music is another's | sound | S |
| z-borrow | every ability is somebody's: ask, then give it back | price | S |
| z-halfway | all doors lead to the place you left before last | doors | S |
| z-shadow | your shadow can be sent ahead (E, 5 s) | body | M |
| z-weather | the weather is how Wren is | sight | S |
| z-gentle | nothing in this Facet can kill you, or be killed | life | S |

Count by group: 18 + 4 + 10 + 8 + 14 + 10 + 12 + 12 + 8 + 8 + 8 = **112**.

**First 30 to build** (mostly S; every main world is in it): d-mirror, d-allies, d-inkblood, d-gifts, d-glass, d-tides, u-onekey, s-night, s-heavyair, s-seaabove, s-inktrail, n-guests, n-onetower, n-recycle, i-glass, i-moon, i-truce, i-smallmaus, g-guests, g-snow, a-sky, a-tow, a-lamps, w-hollow, w-fast, w-letters, r-kind, x-rhyme, z-onecolour, z-gentle.

## 12. Saves

```ts
export interface FacetFact { n: number; frame: string; loved: CharId | null; hurt: CharId | null; lastLamp: number; world: WorldId; eras: Record<string, string>; note: string; missing: string }
export interface RefractionState {
  eras: Record<string, string>;            // era id → act chosen, this Facet
  plan: FacetPlan | null; past: FacetFact[]; // last 40
  heirlooms: string[]; hung: string[]; verbs: string[]; mutSeen: string[]; frames: string[]; reached: string[];
  echoes: { w: WorldId; n: number; d: string }[]; notes: string[]; anomalies: string[]; ending: boolean; turned: number;
}
export function newFacet(s: GameState, plan: FacetPlan, now: number): GameState  // pure: the table in §8.1 is its test
```
Eras and saves: `freshRefraction()`, next SAVE_VERSION. `loops` and `odyssey.session` go up by one. The note ≤ 60 characters, control characters stripped. `newFacet` starts from `freshState` and copies the "stays" list by name, so anything new added later **resets unless listed**, and a test prints both lists. Size: ≤ 60 kB in all.

**lamp code:** `LAMPS` unchanged for Facet 1; `lampNeeds(s)` returns the five pooled steps when `loops > 0`; `worldLight('refraction')` = `turned > 0 ? 1 : 0`.

## 13. Files and tests

`src/refraction/generator.ts`, `frames.ts`, `mutators.ts`, `bends.ts`, `loreParts.ts`, `newFacet.ts`, `echo.ts` (all pure) · `src/realms/refraction/stair.ts`, `window.ts`, `eras/*.ts` · Seam kind `prism` · story `chapter13.ts`, `facets.ts`.

Unit: 500 seeds × 12 Facets: a verb not had before while any is left; ≥ 2 mutators; no slot clash; atmosphere differs in three axes; frames don't repeat within 12; aim reachable without the missing thing; plan the same for the same save. `newFacet`: the exact table, twice in a row, and after a save and load. Contrast of all 10 palettes. Every chunk arrangement of 200 seeds finished by the swim bot. Lore: no banned claim, no repeated pair. All mutators have a test and a line ≤ 60 characters. 40 recognition lines, each reachable. The 14th pane never answers anything but *No.*
E2e: climb; beam; Era 1 with each act, present before and after; turn the crystal; read your own words at the login; fold forward to Skyward ≤ 60 s; skip the sequence ≤ 1 s; load an old save after Facet 3; reduced motion: no flashes (the white rises over 1.5 s for all: ≤ 3 flashes a second is a law, not a setting).

## 14. What to cut first

1. Anomalies beyond 8. 2. Frames beyond 5 (keep Return, Truce, Long Night, Rival's Loop, Quiet One). 3. Verbs beyond 3 (Recall, Whistle, Swap). 4. Eras 3 and 4. 5. Mutators beyond the first 30. 6. The window's live panes (use painted ones).
**Smallest Refraction worth releasing:** the Stair, Eras 1 and 2, one real Facet 2 (The Return) with your own words at the login, recognition, fold forward, 30 mutators.
**Never cut:** gives one, takes one; the note; "You're late." / "Your tea's not."; the list before you agree.

**Build order:** `newFacet` and its test → generator → five mutators in the Deep → login note → Era 1 → Stair and Window → Facet 2 opening → everything else as data.

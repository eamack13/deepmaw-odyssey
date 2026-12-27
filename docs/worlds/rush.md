# The Rush (build-ready design)

Sources: `DEEPMAW_ODYSSEY_PROMPT.md` 2.12; `docs/design.md` §7; `docs/story.md`; `docs/atmospheres.md`;
`docs/research/party-minigames.md` (P1–P13), `arcade-flight.md`, `tank-combat.md`, `retention.md`.
The Rush opens at Lamp V. It lights no lamp and nothing in the main story waits behind it (P13).

**In one line:** a fairground on the city's roofs where people who are at war, in love or running for mayor hit each other with small tanks.
**In kind, not degree:** everywhere else you're becoming someone. Here nobody minds who you are.

---

## 1. The first five minutes

| Time | What happens | What the player does | What it teaches |
|---|---|---|---|
| 0:00 | The Crooked Mile, Far Quarters. Bunting between chimneys, a brass band of three, a wheel turning. The Diver walks under an arch: **THE RUSH** and beneath it, smaller, *no refunds, no reasons* | walks (it's a real place, no Seam) | where it is |
| 0:20 | Mortimer the crab on a barrel with a megaphone; Mother Brine translates (`rush_open`) | 4 lines, 1 choice | the host |
| 0:50 | Seven striped booths in a ring, each with a moving toy of its game on the roof. One glows | walks to it, E | choose by looking |
| 1:00 | **Card:** a toy tank bumping another off a table. Verb: **SHOVE.** Keys below: WASD, Space | already able to drive during the count (P1) | the rule |
| 1:08 | **Tin Maus:** first round, 75 s, against Pip, Gallow and Cass | drives, falls off, comes back | — |
| 2:25 | Result: a wobbling podium. Gallow: "I WAS PUSHED BY WIND." One cause line for you: *"Turned your back on Cass."* | **Space:** again (≤ 2 s) | again is one key |
| 2:27 | Round 2, other table | — | layouts change |
| 3:45 | **Quick mix** opens: a bag of all games, shuffled | Space | the main mode |
| 5:00 | Second game: **Bridge Duel**. Verb: **WAIT.** | presses too soon and falls in. Laughs | — |

## 2. Core loop

**Round 60–150 s → podium 5 s → again / next.** One bag = 7 rounds, ≈ 12 min, ending at any time without loss.
Points: 4 / 2 / 1 / 0. After a bag, a small parade with whoever won.
**Tickets** (counter on the save, not a currency you can earn elsewhere): 1 for playing, +1 for a win, +1 the first time you do a game's trick. They buy hats and booth decorations. No timers, no daily bonus, nothing expires (R1).

**Modes:** *Quick mix* (default) · *Pick a booth* · *Best of three* against one rival you choose · *Practice* (no bots, no score).

## 3. Controls

One scheme for all seven (P3): **WASD or arrows** to move, **Space or click** for the verb, **E** for the second action where there is one. The pointer aims only in games 5 and 7 and both also work from the keyboard.
Esc: pause, "leave" is one press more. H: hat wave, any time, does nothing.
**You are marked** in every game by a ring on the ground, a gold pennant above and your own silhouette (P4). Rivals have a colour *and* a shape on their pennant: Cass a diamond, Gallow a square, Pip a circle, others a triangle.

## 4. Camera

One fixed, tilted camera per arena that frames all living players (zoom-to-fit, 0.35 s smoothing, never closer than 12 m), as in the nest defense. Game 4 uses the plane camera, game 3 a side view.
Shake ≤ 0.1 s, only for things you did. Reduced motion: none, and the zoom steps instead of sliding.

## 5. Look and light

The Nexus palette turned to evening: night `#141a2e`, brick `#4a3a44`, lamplight `#ffc87a`, bunting in five faded colours `#c8584a` `#e8b04a` `#5a9a8a` `#5a7ab8` `#b87aa8`, sea fog below the roofs `#33506a`.
- Every arena is **a fairground stall built of what the city had:** table tops, a drained fountain, a plank between chimneys, bath tubs. Nothing glows that isn't a lamp.
- 1 directional moon, 1 hemisphere light, 4 point lights at most; lamps are sprites. Crowd: 60 instanced silhouettes on the roofs that jump when something happens, still under reduced motion.
- Confetti: 120 instanced quads, 1.2 s.
- Music: a barrel organ plays the leitmotif at 132 bpm (new arrangement `rush`: root 62, major, `square`, filter 1800, octave 12, vol 0.035); +6% speed in the last 20 s. Each verb, hit and fall has its own sound (sound is half of it).

**Shot list:** 1. arch and booths at dusk; 2. Tin Maus: four toy tanks on a kitchen table; 3. a duel on the plank, mid-fall; 4. planes round a globe on a stand; 5. a pufferfish about to go, three faces; 6. the lamp hill with the real Lighthouse behind it (landmark in frame); 7. four portraits on easels; 8. the podium, Gallow third.

**Budget:** ≤ 120 draw calls per arena, ≤ 100k triangles. One arena loaded at a time, ≤ 0.6 s to build.

## 6. CC0 assets needed

Mostly already in the repository: the Maus in code, `penguin.ts`, the Deep's fish forms, the paper plane, `models/town`, `castle`, `qp`, `pirate`, `char`. New, opened and read on 2026-12-27:

| Need | Candidate | Page | Licence |
|---|---|---|---|
| Fairground parts: spinning beams, flags, platforms | Platformer Game Kit (112 models, glTF) | https://quaternius.com/packs/ultimateplatformer.html | CC0 |
| Spectators and stand-ins | Cute Animated Monsters Pack (21, glTF). **Only as distant crowd shapes:** near the camera they'd clash with our characters | https://quaternius.com/packs/cutemonsters.html | CC0 |
| Table, bottles, fruit, stools | Fantasy Props MegaKit | https://quaternius.com/packs/fantasypropsmegakit.html | CC0 |
| Painted wood | Blue Painted Planks, Rob Tuytel | https://polyhaven.com/a/blue_painted_planks | CC0 |

≤ 14 new models, ≤ 0.5 MB.

## 7. The bots

Seven characters; three join each round, the nearest in rank first (keeps it close without helping anybody).

| Bot | Plays like | Best at | Weakness | On winning | On losing |
|---|---|---|---|---|---|
| **Cass** | takes risks for show | duels, planes | can't resist a taunt: H makes her turn (once per round) | "Twice. That was the second." | "The sun was in my… it's night. Fine." |
| **Gallow** | straight at the leader | Tin Maus | never looks behind | "THAT WAS A PINCH, BUCKET." | "I WAS PUSHED BY WIND." |
| **Pip** | perfect lines, no improvising | races | a surprise costs him 0.6 s | "Eleven degrees. I said eleven." | "The plank was not to specification." |
| **Bramble** | wanders, then does something wonderful | potato, painting | forgets the rule once per round | "Did I? Oh, Pip, look, I—" | "It was lovely, though." |
| **Harrow** (after Lamp IX) | defends | lamp hill | never leaves a post | "Noted." | "The loss is recorded." |
| **Fennimore** (penguin who runs the 'fish restaurant') | runs away from fish-shaped players | races | panics near you | "I w-won? Is it a trap?" | "Naturally. Naturally." |
| **Mortimer** | sideways only | potato | sideways only | (a small flag: VOTE) | (a smaller flag: RECOUNT) |

**Skill** (P6), set per game from your last five results, never shown and never outside these limits:

| Level | Reaction | Aim error | Nerve (how long they hold on) |
|---|---|---|---|
| Gentle | 450 ms | 14° | low |
| Even | 300 ms | 8° | middle |
| Sharp | 180 ms | 4° | high |

Bots move with the player's own speeds and turn rates. They see only what's on screen. All randomness from `mulberry32(roundSeed)`.
In the first round a player ever plays of a game, all bots are Gentle.

## 8. The seven games

### 1. Tin Maus: SHOVE
Four toy tanks on a table. Drive into someone to push them off. **75 s**, points = tanks you sent off − your falls; fall = back in 1.5 s with 1 s of protection.
Numbers: table 24 × 16 m; speed 7 m/s; turn 140°/s; **Space: dash** 14 m/s for 0.35 s, 1.6 s to refill. Push = relative speed × 1.1 (front), hit from behind × 1.6, hit head-on both × 0.6. In the last 20 s the table's flaps fold down, announced by 3 s of creaking (P5).
Layouts: kitchen table · chessboard with two sliding rooks · a table with a hole (the pie).
Cause lines: "Turned your back on Cass." / "Dashed at the edge."

### 2. Bridge Duel: WAIT
A plank between chimneys. Two fencers with umbrellas, best of five. **Space: strike. E: hold a guard. A/D: step.**
A lamp above goes amber, amber, **green** after 1.4–4.0 s. A strike before green: you stumble one step. First clean strike after green knocks the other back 1.2 m; three from the centre and they're in the canal. A strike into a guard opens *you* for 0.5 s; a guard held > 1.2 s drops.
≈ 90 s. Layouts: plank · wet plank (steps slide) · two planks. With four players: semi-finals side by side.
Trick: win by letting them fall.

### 3. Pearl Dash: DIVE
A race down a well and back. Side view, four lanes that cross. **105 s at most.** Hold Space to go down, let go to float up; A/D to weave. 12 pearls: taking one slows you 4% each, dropping them (E) is a burst. First over the rim 6 points, each pearl 1.
The well is made of eight pieces from 14, dealt by the seed (currents, a sleepy eel, an echo chamber, a lift). The Deep's fish forms and swim feel. Trick: swim through the eel's ring while it sleeps.

### 4. Round the Globe: CHASE
Paper planes about a globe on a brass stand (radius 40 m; same code as `smallworld.md`). **120 s**, 3 hearts, back in 2 s. 1 point a hit, 2 for a fold-up. Ink rings give 3 s of double guns; everyone sees them 2 s before they open.
Before the Small World is known it's the harbour buoys instead (flat, 300 m). If the flight code isn't shared yet, this game waits.
Trick: hit someone who's been following you.

### 5. Hot Pufferfish: PASS
Pufferfish the size of a pumpkin; it gets rounder and hums higher. **Space or click: throw** to the one you face (dotted arc shown); move freely in an 18 m round bath. If it goes off on you: out; last one wins. 3 goes with 4 players ≈ 80 s.
Fuse 9–16 s, dealt when the round starts, and *readable:* size and pitch give the time left to ± 1.5 s (luck first, then decisions: P5). Catching within 0.25 s of arrival (Space) = a quick return with +2 s on the fuse. You can't pass it back to who gave it to you for 1 s.
Later goes: 2 fish. The fish is in training to be a flak tank (story.md) and enjoys all of this.

### 6. King of the Lamp: STAND
A spiral hill with a lamp at the top. Stand in its light alone for a total of **30 s** to win; ≤ 150 s. Shove (Space, 1.2 s), jump (E). The beam sweeps every 14 s and pushes anyone in it who's been king for > 8 s in a row: 2 s warning, and it always favours the challengers.
Two arms of the spiral move at 0:45. Trick: win with 0 shoves.

### 7. The Sitting: PAINT
The Painter shows a subject for 6 s (Gallow's hat, a kettle, *regret*). Then **50 s** to paint it: pointer to paint with four colours and a wide brush, or keys (arrows move, Space paints; a steadier hand makes up for speed). A real score from three measures: shape overlap (IoU on 48 × 48) 50%, colour histogram 30%, daring (covered area near 45%) 20%. Bots' paintings are the subject with their own error: Pip's has a ruler's edges; Bramble forgets a part and adds the island.
The Painter gives each one sentence: "Darling, no. (Keep it.)" "It isn't the kettle. It's what the kettle thinks." The winner's hangs in the arcade until somebody beats it (saved as 48 × 48 indexed, ≤ 1.2 kB, 7 at most).
Trick: beat the Painter's own (appears after 10 sittings; they paint you).

### One more in every Facet
The generator (`refraction.md` §8) deals one of these eight rule cards on top of a game; none is "faster": *everybody is it* (potatoes ×4) · *ice* · *lights out, lamps on your hats* · *teams: you and whoever you were unkindest to* · *big heads, big hitboxes* · *the loser chooses the next* · *you play Mortimer (sideways)* · *your ghost from the last Facet plays the fourth*.

## 9. Progression and what it feeds

- **Account XP:** 20 a round, 35 for a win, 100 for the first trick in each game; after 20 rounds in one sitting half (soft limit, stated plainly). Skills: Gunnery (1), Flight (4), Swimming (3), Heart (5, 7), Command (6).
- **Hats** (tickets; 24 at 5–60): worn on the plaza, by the tank and by the penguin too. *Bunting* (6), *booth paint* (7). A shelf for tricks: 7 + 1.
- **Pearls:** 6–12 a round, up to 150 per hour of play time (`time.total`, never the calendar).
- **Friendship:** a round with someone gives +1 affection, up to +3 per chapter. Best of three with a rival opens their Rush scene.
- ← **From the worlds:** Skyward's better wings show on your plane (looks only). Iron Tide's paint on the tank. Equipment never gives an advantage here.
- → **To the worlds:** the shelf of eight gives the Lighthouse one string of lamps. **No Light.** It is just nicer.

## 10. Story: small scenes, no chapter

The Rush opens with Lamp V ("someone has to be glad about something"). Files: `src/story/rush.ts`.

1. `rush_open`. Mortimer clicks into a megaphone. brine: "He says welcome. He says vote. He says the fish is not to be fed, duckling." Choice: "Is it safe?" → "It's cheap, sprat." / "Who's he running against?" → "Dignity. It's close."
2. `rush_gallow` (3 rounds with him). "MY LADS NEVER HAD A FAIR. THERE WAS A WAR ON. …THERE IS STILL A WAR ON. ANOTHER ROUND."
3. `rush_pip_bramble` (5 rounds). Bramble wins at painting and doesn't remember the subject. She's painted the island. Pip doesn't say anything for a while. "It's to scale," he says.
4. `cass_trophies` (after Lamp VII or 12 rounds). The trophy booth has your scratch marks on every one of Cass's cups. She sees you see. cass: "They were just lying there. In your… wake." / "Someone should've picked them up, Diver. You never did. You never looked back." Choice: "Keep them." (cassius +12, warmth +1) / "Win one with me." (cassius +14, mirth +1 → next round is a team game) / "They're mine." (guard +1; she puts them down, one by one, very straight). From here her cups have real dents. Sets `cassTrophiesKnown`.
5. `mortimer_votes` (20 rounds). Election night. He loses by one vote. It was Mother Brine's. "He'd have hated it, sprat."
6. `wren_rush` (after Lamp IX, once, dusk). Wren at the arch with her coat on. "I'm not staying. Which one has the least shouting?" The Sitting. She paints the lamp. She's good. "I've had the subject in front of me for thirty years." / "Don't hang it." (It's hung.)

What persists into Facets: the paintings, one hat, and a line from whoever you beat last.

## 11. Saves

```ts
export interface RushState {
  rounds: Record<string, number>; wins: Record<string, number>; tricks: Record<string, boolean>; form: Record<string, number[]>; // last five places per game
  tickets: number; hats: Record<string, boolean>; hat: string; deco: Record<string, boolean>; bag: string[]; art: Record<string, string>; pearlSec: number; pearlPaid: number;
}
```
`freshRush()`, `GameState.rush`, next SAVE_VERSION with an identity migration. `Realm.world` = `'nexus'` (no WorldId needed). Saved after each round.

## 12. Files

`src/systems/rush/` one pure sim per game with the interface below, plus `bots.ts`, `bag.ts`, `score.ts` · `src/realms/rush/rush.ts` (street, booths, card, podium) · `src/realms/rush/arenas/*.ts` · `src/story/rush.ts`.

```ts
export interface MiniGame<S> {
  id: string; verb: string; secs: number; layouts: string[];
  create(seed: number, layout: string, players: PlayerDef[]): S;
  step(s: S, dt: number, input: PadInput[]): void;      // fixed 1/60; no DOM, no Math.random
  bot(s: S, i: number, skill: Skill, r: () => number): PadInput;
  done(s: S): number[] | null;                           // places
  cause(s: S, i: number): string;                        // ≤ 6 words
}
```

## 13. Tests

For every game, from the interface, with bots: 400 rounds of equal skill → each seat wins 25% ± 6%; median length within the game's range, none over 150 s; Sharp beats Gentle ≥ 70% (skill counts) and ≤ 95% (hope counts); the last at half-time wins 10–25%; no bot passes the player's speed; warnings ≥ 1.5 s before events; `cause` ≤ 6 words; same seed → same result. Bag: no repeat until empty, and never the last of the old bag first in the new. Painting: the subject itself scores ≥ 95, an empty canvas ≤ 20.
E2e: walk in, card, one round of each, again in ≤ 2 s, leave; keys only for games 5 and 7; a greyscale screenshot of each (you can find yourself: checked by eye); 8 shots.

## 14. What to cut first

1. Round the Globe (until the Small World exists). 2. King of the Lamp. 3. Wet and double planks. 4. Booth paint.
**Smallest good Rush:** Tin Maus, Bridge Duel, Hot Pufferfish, The Sitting; quick mix; Cass, Gallow, Pip, Bramble; the trophy scene.

**Build order:** interface + bots + tests for the four → grey boxes, one evening of play → drop what isn't funny → art → street → the rest.

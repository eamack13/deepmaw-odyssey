# The Deep

*Written from the game as it stands (`src/realms/deep/legacy/`). This is the original Deepmaw, the first thing anybody plays.*

**In one line:** a small fish goes down, eats, changes shape, and meets something at the bottom that has been waiting.

## 1. What it is supposed to be
- A complete little game by itself: six stages, about ten minutes each the first time, bright at the top and black at the bottom. A player who never finds out there is more should still be happy with it.
- Quick, clean and fair. You always know what hit you, and what to do about it. Losing costs time, never progress: half your pearls come home with you.
- Quietly, the first page of a longer story. You start as a fry and change five times, and nobody ever calls it strange. At the bottom the Leviathan is titled *First and Last*. Beating it begins the Reveal: that this was only the start.
- **Its look is finished.** Drawn 2D, soft shapes, no pictures loaded. The owner likes it. Fix and tune; do not redesign.

## 2. Playing
WASD, arrows or the mouse to swim. Space or click bites; hold to charge a lunge. Shift or right-click dashes. Q is Sonar, E is the Shock Organ, once bought.
Each stage: swim from left to right through designed pieces (open water, a squeeze, a shaft, a fork, a sealed room, a chase), find three relics, reach the lair, beat the boss. Then the shop, sometimes a new form, and the next stage down.

## 3. Stages
| # | Stage | Its idea | Creatures | Boss | How the boss is beaten |
|---|---|---|---|---|---|
| 1 | Sunlit Shallows | learn to swim and bite | minnow, crab, jelly | **Snapjaw**, King of the Shallows | dodge the claws; when one is stuck in the sand, bite his face |
| 2 | Coral Kingdom | colour, and teeth | + pufferfish, barracuda, eel | **The Moray Matriarch** | watch which burrow bubbles; dodge, then bite while she is stretched out |
| 3 | Kelp Cathedral | currents (needs the Rudder Fin) | pike, urchin | **The Kelp Wyrm** | bait the charge into a wall, bite while it is dazed |
| 4 | Twilight Drop | the light goes | lanternfish, squidling, angler | **The Pale Mother** | sever two tentacles to open her head; bite fast to escape a grab |
| 5 | Midnight Hollow | almost blind | gulper, isopod | **The Lurker**, Light That Lies | only one lure is real; when red eyes open, dodge, then bite |
| 6 | The Ancient Deep | ruins older than the sea | shade | **The Leviathan**, First and Last | bite the three glowing scars, then the head after a lunge |

## 4. Growing
- **Forms:** Fry → Finling → Hunter → Deepmaw → Abyssal, after stages 1, 3, 5 and 6. Bigger, faster, harder bite, one more heart each (3 to 7).
- **Upgrades**, five tiers each; a new tier opens with each stage cleared: Fins (speed), Jaws (bite and reach), Scales (hearts), Burst Fin (the dash, untouchable for a moment), Pearl Lure (pull).
- **Abilities:** Iron Jaw (cracked rock, armour, urchins), Rudder Fin (torrents), Glow Gland (sight), Sonar (hidden things), Shock Organ (everything nearby).
- **Three relics and three stars** in every stage, twelve feats, a logbook of creatures. All are for people who like finding things; none is needed to finish.

## 5. After the ending
- **Abyssal Tides:** any stage again with tougher creatures and half as many pearls again.
- **Dark dives** (`night.js`), after the seventh lamp: the six stages with the lights out, each boss with one changed trick: Snapjaw's claws throw sparks; the Matriarch leaves shards in the hole she used; the Wyrm's wake hangs and burns; the Pale Mother puts your light out, humming first; the false lights spit; the Leviathan burns where it misses. One is offered each day.
- **Turned dives** (`facet.js`): when a crystal elsewhere has been turned, something down here is different (some creatures walk with you, and so on).
- **Kept promises** (`kept.js`): Snapjaw may not want to fight somebody who once let him out of a trap; five young morays may follow you; the Pale Mother remembers being sung to.
- All three ask first (`G.night`, `G.fx`, `G.kept`). **An ordinary dive must never be touched by any of them**, nor its records or stars.

## 6. How it connects
- Beating the Leviathan the first time starts the Reveal (`env.hooks`).
- **Light:** 1 for each boss, a half for each relic, a quarter for each star: up to 19.5. The first six are the first lamp of the Lighthouse. Later, together with the Undertow below the city, the eighth.
- Pearls go into the one purse every game shares.
- Its shape and choices are read elsewhere: the city shows what form you reached, and people mention bosses. So `SAVE.cleared`, `form`, `up`, `ab`, relics and stars keep their names and meaning.
- `core.js` and `ui.js` (text, buttons, panels, toasts, sound) draw the menus of **every** other game. Treat them as a public library.

## 7. Rules for anything new
1. A fair warning before every hit: something moves, glows or makes a sound first.
2. No random damage, no unavoidable damage, no stage that can be made unfinishable.
3. One new idea at a time, taught by the place before it is asked for.
4. Names and lines in the same voice: short, dry, a little sad, never explained.
5. It is the fastest-loading part of the game. Keep it free of picture and model files.

## 8. Where things are
`world.js` stages and level pieces · `entities.js` the swimmer, creatures, forms · `bosses.js` the six · `art.js` drawing · `ui.js` map, shop, logbook, feats · `main.js` the loop · `core.js` canvas, input, sound, saving · `night.js`, `facet.js`, `kept.js` see §5 · `deepRealm.ts` the door to the larger game.

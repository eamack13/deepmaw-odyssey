# The Undertow (Chapter VIII, Return to the Deep)

*Built 2026-12-30 (e2e 34 and 35). Pixel art lives here and nowhere else. An original top-down adventure in the old tradition: no maps, names, tunes, characters or pictures from any other game.*

**In one line:** under the city there is a drain that was never a drain, and somebody has been trying the doors.

## 1. What it is
- Seen from above, one screen at a time, 20 × 11 tiles of 16 pixels, drawn at 320 × 200 and scaled up in whole pixels. 16 to 24 colours to a place. Darkness is a dither.
- You are the Diver. Your life is **air**, shown as bubbles. A knife, and three tools found on the way.
- One old cistern to walk about in (15 rooms) and four places inside it (35 rooms): **the Sluice**, **the Coral Choir**, **the Kelp Temple**, and **the First Bell**, a wreck.
- Everything is said in few words and capitals, the way old games said things, because there was no room.

## 2. Tools
| Tool | Found in | Does | Opens |
|---|---|---|---|
| **Hand bell** | the Sluice | a ring goes out: stuns, wakes bell-stones | glass |
| **Anchor** | the Coral Choir | thrown and hauled: pulls you to posts, pulls iron to you, strips shields | gaps |
| **Lamp** | the Kelp Temple | light; lights torches, burns kelp, holds the shy things still | kelp, the dark |

## 3. Controls
WASD or arrows move. Space or click: knife. E: talk, read, open; otherwise use the tool in your hand. 1 2 3 choose the tool. M: the map. Esc: pause.

## 4. Creatures
crab (wanders) · urchin (slides from wall to wall, can't be cut) · jelly (drifts to you, pulses) · eel (waits in the wall for you to line up) · husk (an empty suit with a shield) · spitter (its bubbles can be knocked back) · mites (many) · **a door that walks** (the First Bell only).
Keepers of the four places: **the Sluicekeeper** (charges; stuck in the wall, its back is open) · **the Choir** (three heads; only the one singing is open) · **the Weaver** (comes in the dark; the lamp holds it) · **the Hole** (not an enemy: a leak. You stop it with everything you have).

## 5. Rules for rooms
- Every room teaches or asks one thing. Nothing can be made unwinnable: blocks go back when you leave.
- No door needs a tool found behind it. A test walks every room, tile by tile, with the tools you would have.
- Falling costs one bubble and puts you back at the door. Out of air: you wake at the entrance of the place, with everything you found.
- Secrets: six bubbles' worth of extra air (each found whole), eight chalk notes.

## 6. Story: Chapter VIII
1. After Lamp VII, Wren at the Lighthouse: the key from Chapter VI fits the drain. She gives you her father's map, the one with the hole in the middle. You are to fill it in.
2. Under the city there are doors, and on the doors there is chalk: NOT THIS ONE. NOT THIS ONE. It is Aurel's hand. He came this way, trying doors. You never see him.
3. The **Office of Drains**: one clerk, one window, a very long queue of nobody. The hermit in a teapot sells air.
4. The three **weights** open the stair down to the wreck. The ship lies across a hole in the world with its hold full of sea, on purpose. Whoever flooded it did it from the inside. Nobody has told you whose ship it is. The plate says FIRST BELL.
5. In the wreck: a corridor of doors, each with a chalk cross. The last has a circle, and no handle on this side. A coat hangs beside it. It is dry.
6. You stop the leak and ring the ship's bell. Far away, on the surface, a grey ship answers. That is how the Armada finds you: Lamp VIII opens its pier.
7. Wren gets the map back, filled in, and the coat, if you took it. (Taking it, or leaving it for him, is remembered.)

## 7. Light
The Deep gives 6 for its keepers, always. Each of the four places gives 5, and the bell gives 4: **30, exactly Lamp VIII**, with nothing else needed. Relics and stars from the Deep's stages are extra, and so are the dark dives.

## 8. Return to the Deep
From the Deep's own map, once Lamp VII is lit: **dark dives**. The same stages with the lights out, more and quicker creatures, and one keeper's trick changed in each. A new one is offered every day. The original stages stay exactly as they are.

## 9. Sound
Four channels: two squares, a triangle, a little noise. The shared tune, small. Each place has its own key and speed.

## 10. What it is supposed to be
- **A small complete adventure**, two to three hours, that feels like a cartridge somebody left in a drawer: exact, quiet, a little unkind to look at and very kind to play.
- **A search for somebody who isn't there.** Aurel, Wren's father, went down here and tried every door. You only ever find where he has been: chalk crosses, a good nook he sat in, a dry coat. The further down, the shorter his notes. **He is never met here, and nobody says what he was looking for.**
- **It turns the city over.** Above, everything has a sign and an office. Below, there is one Office of Drains with one clerk and a very long queue of nobody. Same people, smaller words.
- **Feeling, place by place:** the cistern, curious; the Sluice, orderly and cross; the Coral Choir, solemn and slightly out of tune; the Kelp Temple, shy; the First Bell, held breath.

## 11. The five places
| Place | Subtitle | Teaches | Keeper | What you leave with |
|---|---|---|---|---|
| The cistern, *the Undertow* | IT WAS NEVER A DRAIN | walking, cutting, reading signs; returns as each tool opens more | none | the way down, once three weights are set |
| The Sluice | LEVEL WITH THE WATER | plates, sliding blocks, three notes | the Sluicekeeper | the hand bell, a weight |
| The Coral Choir | PLEASE DO NOT APPLAUD | gaps and posts, iron and scales | the Choir | the anchor, a weight |
| The Kelp Temple | NOBODY IS WATCHING. IT IS TRYING TO | darkness, torches, burning a way | the Weaver | the lamp, a weight |
| The First Bell | a wreck | all three tools together | the Hole | the bell, the filled-in map, the coat (or not) |

## 12. How it connects
- **Entered** by the iron key from Chapter VI, turned in the drain in Lantern Court, after Lamp VII. Left the same way.
- **Light** counts toward the Deep's total: 5 for each of the four places, 4 for the bell; dark dives a half each. With the Deep's six bosses that is exactly Lamp VIII.
- **The bell** is what the grey ships hear; ringing it opens their pier (Chapter IX).
- **The map, and the coat** (taken or left) are remembered (`flags.auMap` and the others in `chapter8.ts`) and spoken of later. Choices here also move traits and friendships, which the Portrait elsewhere reads.

## 13. Where things are
`src/systems/undertow/sim.ts` the rules, with no drawing · `maps.ts` every room as text · `state.ts` the save and light · `bot.ts` the walker that proves each room can be done · `src/realms/undertow/` pictures, sound, screens · `src/story/chapter8.ts` the words.

## 14. Good next steps
1. Play it start to finish; mark every room as *clear*, *dull* or *unfair*. Rework the dull and unfair ones, one idea each.
2. Life in the picture: water that moves, a second frame for every creature, dust, drips, footsteps by floor.
3. Each keeper announced by its room before you see it, and three clear stages in each fight.
4. A map screen that remembers what you couldn't open yet, and with what.
5. Large print and Low quality.

# Rebuild the hub: the city of Vey

Work on the branch **`game/hub`**. Save this as `docs/hub-build.md` and link it from `GAME.md`. If `HUB_DESIGN_2.md` and `HUB_MAP_2.png` came with it, save them as `docs/hub-design-2.md` and `docs/pictures/hub-map-2.png`. They describe the mood and detail of every place. **This file decides what gets built and in what order.** It replaces any earlier hub overhaul plan. `docs/the-hub.md` is the list of what already exists and must not be lost.

I don't code. Don't stop to ask me for approval. Keep going, commit and push after every noticeable change, and write to me in plain English.

---

## 1. The goal

Small enough to know by heart, warm enough to stay in, strange enough to keep looking at, quick enough never to resent.

I want it to be perfect. For this job that means **fewer things, each completely finished**. If time or speed runs short, build less. Never build everything to half quality.

---

## 2. Your freedom to change this plan

This plan was measured on paper. Nobody has walked it. You will see things in the running game that it couldn't. **If something in it turns out bad, fix it. You don't need permission.**

### Fixed: don't change these
- The story, the characters, who they are and what happens in their scenes.
- The nine doors, which lamp opens each one, and where each leads. The fourteen lamps. The fourteenth never lights, and nobody explains it.
- The Lighthouse is the centre of the city and the tallest thing in it. The golden dinosaur fountain is close beside it.
- Rainy night, richer than today. Dry, polite, Kafkaesque comedy. Never horror.
- Every daily errand is on one level.
- Bigger than today's city, and it must look denser.
- Old saves keep working.
- It runs smoothly on a MacBook, with a trackpad and keyboard.

### Defaults: change them when you can show it's better
Everything else with a number or a position in this file: street widths, building places, the exact spots of doors and people, camera distances, colours, what each lamp changes, the inn, the lift, the slide, the order inside a stage.

### Yours entirely
Every prop, small scene, house shape, texture, sound, passing line and technical method, plus anything this file doesn't mention.

### How to change a default
1. **Try it as written first**, at least in grey blocks. Don't reject it from reading.
2. **Say what's wrong in one sentence** a player would say. "I keep bumping into the post." "This corner is dull."
3. **Build the better version and compare the two** from the same spots, with screenshots, or by walking the same trip.
4. **Keep the better one.** Add a line to `docs/hub-decisions.md`: what the plan said, what was wrong, what you did.
5. If it affects something later in this file, carry the change through, so the plan and the game never disagree.

### What the freedom is not for
- Skipping something because it's hard, slow or fiddly. If something can't be done well, say so in the log and leave it out completely. Don't leave a poor version in.
- Adding more. A change should make the city better, not fuller. New ideas go in the "later" list in section 9.
- Lowering a test in section 8 so that it passes. If a test itself is wrong, explain why in the log and replace it with a better one.

If you think something under **Fixed** is a mistake, build it as written, and put your case under "For Emmet" in the log. I'll decide.

---

## 3. What is wrong today

Confirm each one, and make sure the rebuild can't bring it back.

- He goes from still to full speed in one frame, and stops in one frame. There's no run.
- The camera points down at the paving and goes inside the dinosaur's tail, lamps and posts.
- You can fall through the floor in places, or sink into it.
- People snap into a stiff T-pose after you talk to them. Passers-by stand in front of the camera during conversations. One walker's coat has a hole in the back.
- The women's proportions are unnatural.
- Ground, walls, sky, sea and shadow are all the same purple. Puddles look like dark stains.
- Buildings and props overlap. Plain home-made shapes stand beside detailed houses. The far city is flat boxes.
- Panels cover the lamp row and name plate. Four typefaces, about twenty text sizes, blue web buttons inside brass panels, half-empty screens, text with nothing behind it.
- It draws up to 571 objects a frame at Medium.

---

## 4. The map

Origin at the middle of the Lighthouse. **+x is east, +z is south, metres.** Checked on paper: no building boxes overlap, and the lantern room can be seen from everywhere tested except the middle and east end of the quay.

### Ground

| Place | Height | Outline (x, z) |
|---|---|---|
| **Lamp Square** | 0 | (-15,-7) (-9,-13) (13,-13) (17,-6) (17,10) (22,20) (23,28) (14,31) (-12,31) (-15,26) |
| **Salt Steps** | 0 down to -1.2 | x -4 to 4, z 30 to 37 |
| **Market** | 0 | (17,1) (23,-3) (60,-3) (62,12) (58,19) (30,18) (24,14) (17,12) |
| **Rush pier** | 0.3 | (55,16) (62,14) (66,27) (56,30) |
| **Quay (Studio Row)** | 0 | (12,-13.5) (62,-13.5) (62,-3) (58,-3) (58,-9) (24,-9) (23,-6) (12,-6) |
| **Stillwater canal** | water at -1.4 | x 12 to 66, z -20.8 to -13.7. One bridge, x 35.5 to 40.5 |
| **Bureau island** | 0 | x 18 to 60, z -43.5 to -21 |
| **Hill, lower** (Lantern Lane, Well court) | climbs 0 to 2.5 | (-20,-13) (-34,-13) (-36,-9) (-46,-7) (-44,10) (-36,14) (-15,14) (-15,8) (-20,8) |
| **Hill, upper** (Archive terrace) | 5 | (-20,-14) (-20,-32) (-36,-34) (-60,-31) (-61,-12) (-50,-6) (-36,-9) (-34,-13) |
| **Harbour stair** | 2.5 down to -0.6 | (-37,13) (-30,13) (-28.5,27) (-33.5,27) |
| **Harbour** | -0.6 | (-12,29.5) (-30,26) (-49,24) (-51,37) (-30,39) (-14,35.5) (-4,34) |
| **Armada Pier** | -0.6 | (-42,37) (-46,48) (-43,49) (-38,38) |
| **Observatory deck** | 0.3 | (-12,-33.5) (-4,-35) (-2,-29) (-10,-27) |
| Walk from tower to Observatory | 0 to 0.3 | about 3 m wide, (-3,-9) to (-7,-28) |
| Walk from Observatory to Hill | 0.3 to 5 | about 2.5 m wide, (-12,-31) to (-20,-25). **Steep: 4.7 m of climb in about 10 m. It must be a proper stair, or bend it to make it longer** |

### Buildings

| Building | x | z | Height of roof above its ground |
|---|---|---|---|
| Lighthouse | radius 5.5 at the foot | | 52, lantern room at 44 |
| Painter's Studio | 17 to 23 | -6 to 1 | 7 |
| Studio Row, west block | 24 to 40 | -9 to -3 | up to 11 |
| Studio Row, east block (Post Office at its east end) | 42.4 to 58 | -9 to -3 | up to 11 |
| Market's south shops | 30 to 52 | 13 to 18 | 8 |
| Bureau of Arrivals | 22 to 56 | -43 to -25 | 34 |
| The Eighth Step, inn | -27 to -15 | 15 to 26 | 9 |
| Hill's front houses | -20 to -15 | -6 to 9 | 8 |
| Paternoster house | -20 to -15 | -14 to -8 | 9 |
| Lane houses | -34 to -27 | -1 to 7 | 8 |
| Archive | -58 to -46 | -26 to -14 | 18 |
| Rooftop houses | -44 to -32 | -30 to -24 | 8 |
| Harbour sheds | -46 to -34 | 23 to 27 | 5 |

The Row's houses must vary in width, lean, colour and roof inside those boxes. The boxes are limits, not shapes.

### Doors, people, posts

| Doors | (x, z) | | People and things | (x, z) |
|---|---|---|---|---|
| Tide Gate | (0, 42) | | Dinosaur fountain, 6 m basin | (-6, 17) |
| Sky Stair | (17, -11.5) | | Wren | (3, 8) |
| Iron Gate | (21, 25) | | Cass | (-3, 29) |
| Drain | (-9, 8) | | Painter | outside the Studio |
| Grotto Well | (-26, -6) | | Mother Brine | first corner of the Market, seen from the square |
| Rush | (58, 16) | | Noticeboard | right of the great door |
| Armada Pier | (-44, 47) | | Mara | seventh step |
| Observatory | (-8, -30.5) | | Arrival spot, facing the tower | (0, 29.5) |
| Lantern Stair | (-6.4, 1) | | Inn door | (-15, 20) |

**The fourteen posts**, one for each lamp, each near what it wakes: I (15,-9), II (28,-12.4), III (-29.5,-3.5), IV (25.5,10), V (55,10.5), VI (-10.5,4), VII (56,-12.4), VIII (-38,34), IX (-22,31.5), X (-7,-33), XI (8,-4), XII (-8,-4), XIII (7,28.5), XIV (4,14). Number XIV has no glass and no flame, and the crowd walks round it.

**Guides in the ground.** A stone water channel (the Rill) runs from the Archive terrace down Lantern Lane, through the fountain and out down the Steps. A brass line in the paving makes one loop past every place.

### Trips to protect

| To Wren from | Running at 7 m/s | | To Wren from | Running |
|---|---|---|---|---|
| Drain | 2 s | | Grotto Well | 7 s |
| Lantern Stair | 3 s | | Rush | 9 s |
| Iron Gate, Sky Stair | 5 s | | Observatory | 9 s |
| Tide Gate | 6 s | | Armada Pier | 11 s |

If you move things, no trip may get more than 15% longer without something better in exchange.

---

## 5. Stage one: does it feel right in grey?

No art yet. This is where a bad plan gets caught cheaply.

1. **Walking.** Walk 4.4 m/s, run 7 (Shift, an "always run" setting, or clicking far away). Full speed in about 0.2 s, stopped in about 0.25 s. Feet match the ground. He slides past corners and never catches on them. Try it on the old map first.
2. **Camera.** About 5.8 m behind, nearly level (8° down), field of view 58°. It has a solid body and can't enter anything that is drawn. It comes in fast and goes back slowly. Thin things and people fade when they're in the way. Any touch from the player stops all automatic movement for 2 s. Wider in the square, closer in lanes, closer still indoors.
3. **Conversations.** Over the shoulder, both faces clear, best of four angles. Anyone in the way leaves. When it ends, the person turns back to what they were doing, with no stiff pose for even one frame.
4. **The whole city in grey blocks,** at real sizes, with thick floors and proper collision. Every door, person, note, key, story scene, evening, errand and second-time-round day works in its new place. The game can be played from beginning to end.
5. **Walk it.** Do each trip in section 4, both ways. Then wander for twenty minutes. Write down every place that is dull, tight, confusing or annoying, and **use your freedom here**. Changing grey blocks costs minutes. Changing finished streets costs days.

**Keep the new city behind a setting,** switched off, because finished work on this branch flows into the full game by itself. Players keep the old city until section 7 is done. The walking, camera and conversation fixes can go live straight away.

**Stage one is done when** every trip is right, nothing can be fallen through, and you'd enjoy running around it with no art at all. Then tell me how to switch it on, so I can walk it too. Don't wait for me. Carry on, and take in what I say when I say it.

---

## 6. Stage two: the square, the inn, the Market

This is the hub people will remember. Take these three, and the menus, to final quality before you touch anything else.

### Lamp Square
- From the arrival spot, one picture: a clear wet path to the great door with Wren's lantern beside it, the dinosaur just to the left, the inn glowing behind it, the Market's gold on the right, the Archive's round window high on the left. **This picture sells the game.** Work on it until you'd use it as the cover.
- The Lighthouse looks four hundred years old: rough blocks with weed and tide marks at the foot, paler stone above, rust, repairs, a spiral of lit windows.
- The dinosaur is old gold, wet, dented, polished on one foot. Real water. The tail stays inside the basin.
- Never more than about 12 m of bare paving in any direction.

### The Eighth Step
- A low, crooked inn, open from the first minute. You walk in with no loading. The rain goes quiet, the camera draws close, the light turns to honey.
- A long fire with a dog, a bar made from half a boat, a window seat facing the fountain, a piano that plays on keys 1 to 8, a keeper who remembers you.
- **Your room upstairs.** A shelf that fills with one object from each big thing you've done. A mirror that is the Wardrobe. A window over the square. Everything in it is also in the menu.

### The Market
- A crooked covered street, not a square. Stalls on both sides, 5 m clear between them, a patched glass and iron roof that leaks into buckets.
- Every stall can be recognised by its shape at 15 m. A clam fountain halfway. The passage through to the quay.
- At the start only Brine and three stalls are open, all at the square end. It fills from that end as lamps are lit.
- The way through to the Rush is finished. The Rush pier itself belongs to stage three.

### Light, rain and colour
- Night is deep blue, violet only in the clouds. Stone is grey, brown and slate. Houses have real faded colours.
- Each direction has its own light: gold in the Market, pale green at the Bureau, candle orange on the Hill, sea-green at the harbour. **White-gold belongs to the tower alone.**
- About 60% dark and cool, 30% middling, 10% bright and warm. The brightest part is where you'd want to go. The darkest place you can stand still shows texture.
- Wet stone smears every lamp. Puddles sit in real dips, with broken edges, and reflect the tower. Rain stops at the edge of a roof.
- The beam passes every six seconds and lights the rain, the walls and the water.

### People
- About twenty to begin with, up to 45 in the square and Market later. Never two alike in view. They step aside, look at the helmet and shelter in a downpour.
- **Five regulars** with a name, a face and a small daily round: the inn's keeper, the lamp boy, the newspaper girl, the bread woman, the harbour master.
- After each world, two or three people react to what you just did.
- **A line overheard in passing plays once.** After that they nod or stay quiet. At least 20 s between remarks near you. Nobody interrupts you except Cass, once, at the start.
- Clicking or Space shows all the text at once.

### The errand
Home, Wren, lamp, next world, **in under 30 seconds** if you hurry.
- You come home beside your door, facing the tower, walking within half a second. No panel opens.
- If a lamp is ready, Wren lifts her lantern, a bell gives one note, and she walks out toward you.
- "Light the lamp" is the first choice. The scene lasts about 10 s, a key skips it, and it ends looking at whatever has just woken.
- A small plate then offers one key straight to the next world, and fades if ignored.

### Menus and text
- Black lacquer, thin brass line, cream letters. **Two typefaces:** Cormorant Garamond for names and story, Rubik for everything else. **Five sizes:** 34, 22, 18, 16, 14. One button style, one panel frame, one spacing step of 8.
- **Buttons are always visible and say what they do.** Nothing appears only on hover. Fewer buttons than now.
- While walking, the screen has only the fourteen lamps, a menu button, and one line on a solid plate when the errand changes.
- When a panel opens, everything else on the screen hides. Same place, same size, close button top right, Escape goes back one step.
- **Tab** opens a drawn map. Click any place you've been to, or any open world, and go. Anything you can do by walking, you can do from the menu.
- The Lamp Room answers one question: what do I do next? The Wardrobe shows him from boots to helmet, with nothing over him.

### Three small toys
A football that stays where you left it, with a goal chalked between two bollards. The piano. Sitting anywhere, with the camera finding a good picture. They give nothing and are never listed anywhere.

**Stage two is done when** it passes section 8 for these places, and someone who didn't build it would rather stay than leave.

---

## 7. Stage three: the rest of the city

One place at a time, each finished before the next, in this order.

1. **Studio Row and the Bureau.** Eight warm, crooked houses facing one cold building that runs off into fog at both ends. The hall stays as it is, polished. Add the file they keep on you, which lists what you really did, in office language.
2. **The Hill.** Lantern Lane, the Well court with real greenery, the Archive with your pages on its shelves, the rooftop loop with its keys. **The Paternoster:** a lift with no doors that goes up to the Archive terrace. Stay on over the top and you step out in the Bureau.
3. **The Harbour and the Armada Pier.** Low, windy, everything moving a little. **The Flume** slides you down here from the Archive in about four seconds.
4. **The Rush.** Dark until lamp V, then the brightest thing in the east. The wheel works, and you can ride it.
5. **The Observatory.** Deliberately empty and quiet.
6. **The city beyond:** detailed drowned houses close by, varied rooflines behind them, soft shapes in fog.

**Each lamp changes something you can see from the top of the Steps.** Start from the table in `docs/hub-design-2.md`, section 19. One good change is enough. Three is a bonus.

**Strange things.** Only these, so that they stay strange: the crowd avoids the fourteenth post, the lift comes out in the Bureau, the Bureau's file on you, and what's already in the story. Nobody ever explains them.

Then switch the new city on for everyone, delete the old one, and update `docs/the-hub.md` and `docs/nexus-layout.md` to match what was really built.

---

## 8. How we know it's good

### Checked by tests
- Every door, person, note and key can be reached. No stuck spots, no holes in the floor, no ways out of the world.
- Nothing floats, sinks or overlaps. No two surfaces share the same height and flicker.
- The camera is never inside anything from 2,000 random spots on the paths, and he is always at least 70% visible.
- 40 conversations at busy times: both faces clear, nobody between, no stiff poses afterwards.
- The lantern room is visible from every arrival spot, and from every main path except the quay.
- Every menu at 1024×640, 1280×800 and 1920×1080, at all three text sizes, with an empty save and a full one: no text touching an edge, overlapping or under 14.
- At most 250 draws and 900,000 triangles at Medium, from 60 set viewpoints.
- Every story scene, evening, errand and second-time-round day plays through. An old save loads somewhere sensible.

Your tests can't measure real speed. Keep F3 showing fps, the slowest frame and draws, and ask me to read them out. The target is a steady 60 at Medium.

### Judged by looking
Use a separate agent that didn't build it. Give it screenshots taken at eye level while walking, not flattering angles. Tell it to find faults, not to approve.
- Is any direction dull when you turn all the way round?
- With the picture blurred, do you still know where to go?
- With the interface hidden, can you tell which place this is?
- Does everything look made by the same hand?
- Does it look like one of these, which players have said about other hubs: an airport, grey, a maze, huge and empty, cluttered, dead?

**After each stage:** list everything wrong, fix the worst twenty, and look again. Repeat until a round finds nothing you'd be embarrassed to show me. Then stop polishing and move on.

---

## 9. Later, not now

Good ideas that would spread the work too thin. Don't start any until section 7 is finished and I've said yes: more regulars and their running quarrels, skimming stones, the rooftop race against your own ghost, crossing the Market without touching the ground, borrowed umbrellas, coins in the fountain, choosing the weather from your bed, tomorrow's newspaper, the rest of the small strange things.

Add your own ideas here.

---

## 10. What to tell me

After each stage, in plain English:
- What I can go and look at, and how to get to it.
- **What you changed from this plan, and why.**
- What still isn't good enough.
- What you couldn't check.

Don't tell me it's perfect. Tell me what you'd fix next.

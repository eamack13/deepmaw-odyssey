# What changed from the plan, and why

The plan is `hub-build.md`. Newest at the bottom of each part.

## Stage one
- **`docs/the-hub.md` wasn't there.** The plan relies on it, so I wrote it from the code before touching anything.

- **RULE FROM EMMET: the new city is not based on the old one, at all.** No old building, street, stair, roof, landmark model, prop layout or scene composition is moved across or copied. What carries over is only what the plan calls fixed (story, people, where the doors lead, the lamps, saves) and the invisible workings (walking, camera, menus, saving). `src/realms/nexus/vey/` must never import `districts.ts`, `bureau.ts` or `landmarks.ts`; a test checks it.
- **The Bureau's hall.** The plan said "the hall stays as it is, polished". Emmet's rule above came later, so the hall is built new too. What happens in it stays.
- **The sea is 1 m below the square, not 1.4.** At 1.4 the eighth step was dry. Now the tide covers it, which is what the inn is named after.

## Stages two and three
- **Wren doesn’t walk out to meet you.** Built as written she would slide: her model stands and talks but has no walk, and sliding looks worse than standing. When a lamp’s ready the bell gives its one note, her lantern flares, and she turns to face you wherever you are.
- **The Paternoster stands outside its house, not inside it.** Inside, all you’d see from the square was a door. Now it’s a brass and brick tower at the corner of the square with cabins going up and down in the open, and a gallery from its top to the Archive’s terrace.
- **The passage from the Market to the quay is always open.** The plan opened it at Lamp II. Closing it only made early trips longer, and gave nobody anything when it opened. Lamp II still lights the windows and strings the lamps between the tower and the Hill.
- **Lamp Square is fuller than the map.** Emmet saw it and said it looked open. There’s an old tree, a chestnut stove, a kiosk, a boat being mended and strings of lamps, and still a clear run to the tower.
- **The wheel stands across the pier, not along it,** so that from the top of the Steps you see it as a circle and not a line.
- **“Light the lamp” is on Wren’s own prompt, not a choice inside the talk.** Each lamp has one short scene with her and it’s only ever played once. A choice that jumped past it would lose you a piece of the story you can’t get back. A key still hurries it.
- **The Cheese faces the Well court, not the lane.** On the lane the hill climbed over its own shop window.
- **Overheard remarks happen once, ever.** After that people nod. Between any two there are at least twenty seconds.

## For Emmet
Nothing yet.

## Vey on the water, step 1: one corner (docs/hub-canals.md)

`hub-canals.md` now wins over `hub-build.md` and `hub-design-2.md`. Step 1 is behind the menu button **New look: one corner**. Work stops there until Emmet answers.

- **Where it lives:** `src/realms/nexus/look/`, a scene of its own beside the city, so nothing that works now is touched. `palette.ts` is the one file with colours (tested by `hub-palette.test.ts`); `draw.ts` the one material, the windows, the water and the sky; `build.ts` the one house, bridge, bank, boat and stall; `figure.ts` and `strangers.ts` the people; `gore.ts` what J throws about; `corner.ts` puts them together. It is all drawn by the game: no photographs, no new files to download.
- **The strangers are new models**, not the old crowd in new coats. The plan says to reuse the walk; but the old bodies were half of "smooth plastic people in front of grimy photographs", and shape is what tells people apart from behind. They are turned shapes in the same paint as the walls. No recorded animation: each walk is a handful of numbers.
- **J and the house rules.** `CLAUDE.md` rule 4 says no gore. Emmet's plan asks for this, in cartoon form, with a setting that turns it to rainbow dust. The plan wins. Still no flashing, no children, nobody with a name.
- **Bridges rise 1.12 m**, a little more than a low hump, so that a boat with the Diver sitting in it goes under.
- **The Diver's suit** has lost its blotches here, because nobody else has any.
- **Dust** is counted already (`odyssey.flags.dust`, absent in old saves). The Portrait, Wren, the Painter and the Bureau's file don't react to it yet: step 2.
- **Not in the corner yet:** named people who duck, the gull, the other eleven strangers, doors that open, the notes. The settings page belongs to the shared engine, so the blood or rainbow choice is in this game's own menu.
- **Where it stopped:** step 1 built, tested (`hub-corner`), pictures taken. Next is step 2, in the plan's order: shared materials everywhere, ground and canals, move the buildings, then the people.

## After Emmet saw the corner
His words: much better, likes the continuity, expand it, same camera; but a little too happy. The blood must be disturbingly large and graphic, and all of it more Kafkaesque and gritty.

- **The plan's six materials stay, weathered.** Same hues, darker and greyer (`palette.ts`). The plan's "clean, no grime" is reversed on his word: plaster peels to brick, stone streaks, slabs crack, paint comes off. It's still drawn, not photographed, so it still matches.
- **The office is everywhere.** Pipes along every house and over the canals to the Bureau, notices, clocks that disagree (they all have a 13), horns that announce things, and in every lit window of the Bureau the same man. Washing is the same shirt forty times. Stalls sell papers, eels and turnips.
- **The queue** at Window 9, which is shut. They turn their heads when you're near. If one dies the rest step forward.
- **J:** about nine seconds of it, on the heartbeat, higher than the first floor; it runs down walls, pools, gets on the camera and stays on him for two minutes. The body twitches. The head has something to say. Rainbow dust still replaces all of it.
- **Kept from before:** no flashing, no children, nobody with a name.

## J, after "make it more"

Emmet: more blood, real pieces, properly gross, and different each time. So there are eight ways of it (`look/deaths.ts`): the head comes off whole; it bursts; it swells and then bursts; everything between the chin and the belt goes; he comes in half and the top half crawls to you; the top of the head comes off; it hangs by a strap; there are only boots. They come out of a shuffled bag, so all eight turn up before any repeats, and an arm sometimes goes as well. How they fall, and when, varies too.

- Pieces (`look/chunks.ts`): meat, ribs, bones, skull, brain, eyes, teeth, jaw, gut, coat and a heart that takes a while to stop. They bounce, stain, stick to walls and slide down, and can be kicked.
- The settled lines still hold: strangers only, never children, nothing flashes, everybody comes back from the Bureau, and rainbow dust replaces all the red.
- It is held to a budget by `hub-deaths`, straight after the worst of the eight.

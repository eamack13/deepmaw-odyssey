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

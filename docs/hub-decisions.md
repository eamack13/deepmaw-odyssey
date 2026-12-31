# What changed from the plan, and why

The plan is `hub-build.md`. Newest at the bottom of each part.

## Stage one
- **`docs/the-hub.md` wasn't there.** The plan relies on it, so I wrote it from the code before touching anything.

- **RULE FROM EMMET: the new city is not based on the old one, at all.** No old building, street, stair, roof, landmark model, prop layout or scene composition is moved across or copied. What carries over is only what the plan calls fixed (story, people, where the doors lead, the lamps, saves) and the invisible workings (walking, camera, menus, saving). `src/realms/nexus/vey/` must never import `districts.ts`, `bureau.ts` or `landmarks.ts`; a test checks it.
- **The Bureau's hall.** The plan said "the hall stays as it is, polished". Emmet's rule above came later, so the hall is built new too. What happens in it stays.
- **The sea is 1 m below the square, not 1.4.** At 1.4 the eighth step was dry. Now the tide covers it, which is what the inn is named after.

## For Emmet
Nothing yet.

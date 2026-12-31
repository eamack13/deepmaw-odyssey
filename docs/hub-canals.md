# Vey on the water: one city, one look

Branch **`game/hub`**. Save this as `docs/hub-canals.md` and the map as `docs/pictures/hub-canals-map.png`. **Where this disagrees with `hub-build.md` or `hub-design-2.md`, this wins.** Everything it doesn't mention stays as you built it: walking, camera, menus, saves, story, the lift, the slide, the rides.

I'm nearly out of credits. **Do step 1, show me, and stop.** No subagents. No long test runs until step 3. Reuse what's built: this is mostly changing materials and moving things, not making them again.

---

## What's wrong

The city has better detail than the old one and less charm. It looks like pieces of several cities.

- `vey/stuff.ts` has **19 surfaces**. The `vey` folder uses about **675 different colour values**. One house can mix rubble, brick, plaster and timber.
- The Bureau looks like a modern office tower next to cottages. Rich, poor, rich, poor, every ten steps.
- The walls are grimy photographs and the people are smooth plastic. They don't belong in the same picture.
- The ground stops at a hard edge and the sea starts. The water is round the city and never in it.
- Everybody is the same long coat in a different colour.

The old plan caused some of this: it asked for houses that never match, and a different light in each direction. **Forget both rules.**

---

## The one rule

**Everything in Vey was made by the same people, in the same workshop, from the same six things.** If something doesn't pass that test, change it or take it out. Fewer things that match beat more things that don't.

### The six materials
| | Used for | Colour |
|---|---|---|
| **Pale stone** | bottom of every wall, quays, bridges, steps, door and window frames, the Lighthouse, the Bureau, the Archive | `#d8cbb0` |
| **Plaster** | every wall above the stone. Four shades only | rose `#c98f7c`, ochre `#d2a765`, cream `#dcc9a3`, terracotta `#b8694c` |
| **Clay tile** | every roof, no exceptions but domes | `#a8573c` |
| **Dark wood** | doors, beams, boats, piers, stalls, mooring posts | `#4a3426` |
| **Green paint** | every shutter, shop front and railing | `#2f5a4c` |
| **Old gold** | lamps, signs, the dinosaur, the Diver's helmet, small trim | `#c9a04a` |

Cloth (awnings, sails, washing) comes in **cream and one red, `#a63d34`**. Domes and the Observatory are green copper, `#5f8f7c`.

- **Paving:** one pattern of pale stone slabs everywhere, with a plain stone kerb at the water. Wood only on the piers. No cobbles beside flagstones.
- **Remove** `rubble`, `brick`, `whitebrick`, `shingle`, `slate`, `concrete`, `cobble`, `sett` and timber framing from the city.
- **Put every colour in one file** and have everything read from it. Add a test that fails if a `vey` file has a colour of its own. Lights and the doors to other worlds are the only exceptions.

### One style of drawing
**Clean and slightly painted.** Take the grime and photo noise out of the wall textures: soft, large, gentle variation, clear edges, a little darker at the foot of walls and under ledges. Then treat people, props, boats and plants the same way: same roughness, same amount of detail, same colours. Nothing sharper or dirtier than its neighbour.

### One kind of house
Three or four tall storeys, narrow, side by side, sharing walls. Stone foot, plaster wall, arched windows with pale stone frames, green shutters, a balcony here and there, tile roof, tall flared chimney. They vary by **height, width, shade and where the balcony is**, and by nothing else. A little lean is fine. No shacks. No poor street and rich street.

**The Bureau** is the same stone and the same arched window, repeated far too many times, with no shutters, no balcony and no colour, rising straight out of the water. It's strange because it's the same as everything else with the life taken out.

### One light
Warm lamplight everywhere, blue night everywhere, the tower's white-gold beam over it all. Only the doors to the other worlds bring in other colours, so they stand out. Keep the rain, and lift the darkness so that you can always read the buildings.

---

## The water

This is what gives the city its flow. **You should never be more than about ten seconds from a bridge.**

- **The Grand Canal** (7 m) runs from the sea up the east side of the square. **The Narrow Water** (4 m) runs up the west side. **The Stillwater** joins them behind the tower. So Lamp Square is an island, with bridges on both sides and the sea in front.
- **The Market floats.** A small canal (3.5 m) goes down the middle of it. Half the stalls are boats. You walk along either bank and cross two little bridges.
- **Houses stand in the water,** with doorsteps going down into it and a boat tied at the door.
- **The edge is never just an edge.** Every bank has a stone kerb, a dark wet line, a green weedy line, then water. And every few metres something crosses it: steps, a boat, a striped mooring post, a ladder, a net.
- **The sea is a lagoon.** Shallow, calm, blue-green, never black. It holds the lights in long soft reflections. Further out are posts, a few low islands with a lit window, sails and mist. Put this in place of the ring of flat black buildings.
- **Water sits 0.7 m below the paving.** The Salt Steps are still eight, each 0.1 m high, and the sea still covers the eighth.
- **Bridges** are humped, pale stone, 2 to 2.5 m wide, low enough to run over without slowing. Every one is a small view of the canal.
- **Boats move.** Three or four glide the canals on slow rounds. You can jump on one and ride it.
- Fall in and you climb out at the nearest steps, dripping. Nothing is lost.

---

## The map

See the picture. Lighthouse in the middle, +x east, +z south, metres. The ground is about **39% smaller** than the test version. On paper nothing overlaps, and every door is within about 10 seconds' run of Wren.

| Island | Outline (x, z) |
|---|---|
| **Lamp Square** | (-13,-9) (-8,-12) (9,-12) (14,-8) (14,20) (12,27) (-12,27) (-14,20) (-14,-8) |
| **Salt Steps** | x -4 to 4, z 27 to 34 |
| **Market and Studio Row** | (21,-12) (45,-12) (45,17) (23,17) (21,14), with the market canal cut out at z 3.5 to 7 |
| **The Rush pier** | (45,8) (53,8) (54,24) (46,24) |
| **Bureau** | x 18 to 44, z -38 to -19 |
| **The Hill** | (-42,-30) (-36,-33) (-18,-32) (-18,24) (-29,24) (-30,14) (-40,12) (-42,-4). Terrace north of z -12, at +4 m. The rest climbs gently from 0 to 1.5 m, and is level at every bridge |
| **Harbour** | (-18,24) (-18,33) (-38,34) (-40,24) |
| **Armada Pier** | (-37,33) (-33,33) (-35,44) (-39,43) |
| **Observatory** | (-13,-24) (-12,-32) (-5,-33) (-3,-24) |

**Buildings** (x range, z range): Studio Row 23–33, -8–0 and 35.5–43.5, -8–0, with fronts on both the quay and the Market. South shops 25–43, 10.5–17. Bureau 18–44, -38–-20. Painter's Studio 8.5–14, -7–-1. Front houses -22–-18, -8–8, standing in the Narrow Water. Lane houses -33–-27, -2–6. Inn -29–-19.5, 14–23.5. Lift -22–-18, -16–-12. Archive -41–-31, -28–-16. Rooftop houses -29–-23, -31–-26. Shed -39–-31, 24.5–28.

**Bridges.** Over the Grand Canal at z -10, 1.75 and 8.75. Over the market canal at x 28 and 39. Over the Stillwater to the Bureau at x 31, and to the Observatory from (-5,-11.5). Over the Narrow Water at z -10 (lift), 10.5 (Lantern Lane, under the bell), 19 (inn) and 25.5 (harbour). From the Observatory to the terrace at z -28, with the climb done as a proper stair on the terrace side.

**Doors:** Tide Gate (0,38). Sky Stair (23,-10). Iron Gate (11,24). Drain (-9,8). Well (-24.5,-4). Rush (47,10). Armada (-37,41.5). Observatory (-8,-29). Lantern Stair (-6.6,1). **Fountain** (-6,16). **Wren** (3,8). **Arrival** (0,26), facing the tower.

Move the posts, notes, keys, regulars, brass line, stream and slide to match. If a position is bad when you see it, change it and note it in `hub-decisions.md`.

---

## The people

**About fourteen strangers on the streets, not eighty.** Each has their own shape, walk and habit, so you'd recognise them from behind:

1. A very tall man with tiny steps, always late.
2. A round woman who sweeps the same slab and never finishes.
3. Two old men carrying a long ladder, who can't get round corners.
4. A man chasing his hat. He never gets it.
5. A couple who waltz slowly on a bridge, in the way.
6. A woman arguing with a gull.
7. A man asleep on his feet, who sways.
8. Somebody walking backwards, quite calm.
9. A waiter with a tall stack of plates, wobbling.
10. A woman being pulled along by three small dogs.
11. A man who tiptoes from doorway to doorway, hiding from nobody.
12. A stilt walker lighting the lamps.

Add your own if they're as easy to tell apart. Speed, bounce, lean, arm swing and pauses all differ. A few changes to the walk you already have are enough: no new recorded animation.

---

## J is for punch

**Press J and he punches. Hit a stranger, and their head pops off in a big, silly fountain of blood.** Think old samurai film or cartoon, not a hospital.

- **The punch:** quick wind-up, lunge, big brass fist. It can be done while walking. It hits the nearest stranger in front of him, within about 1.6 m. It also knocks over stalls, barrels and plates.
- **The hit:** the game holds still for a twentieth of a second, small shake, a wet pop.
- **The head** flies off spinning, bounces, rolls, and floats if it goes in the canal. Hats come off separately.
- **The blood** sprays from the shoulders in three pulses over about a second and a half, high and arcing, bright red, lit by the lamps. It splashes on paving and on him, runs into the canal, and the rain washes it away in about half a minute.
- **The body** stands for a second, feels for its head, and falls over.
- **Everyone nearby** screams, drops things and runs, or jumps in the canal. They're wary of you for a while.
- **They come back.** A few minutes later the same person walks out of the Bureau with a stamped form, head on slightly crooked, and gets on with their day. They cross the street when they see you.
- **Safe from J:** anyone with a name you can talk to, because the story needs them. They duck, or catch your fist, and have something to say about it. There are no children among the strangers. Animals dodge.
- A setting turns the blood into **rainbow dust**. Blood is the default.

**It changes you.** Each one gives a point of **Dust**, a small red-gold spark that goes into his helmet, and is counted in the save. Dust darkens the Portrait in steps you can see:

| Dust | The Portrait |
|---|---|
| 1 | a speck of red on the collar |
| 5 | the eyes follow you, the smile is a little too wide |
| 15 | darker behind him, brass going black, red under the varnish |
| 40 | teeth. The fish in the helmet has changed |
| 100 | something else is wearing the suit |

People notice too. Wren gets quieter, the Painter asks what you've been doing, and the Bureau's file lists every one of them, with times. Nothing in the story is locked because of it. Kindness slowly brings the portrait back, but the speck on the collar never goes.

*For the build:* the crowd is played back in a shader, so give each person a "no head" switch that hides the head's points, and throw a separate head. One pool of particles and one pool of stains is enough. Old saves start with no Dust.

---

## Order

### Step 1: one corner, then stop
Build the corner marked in red on the map (x 8 to 24, z -3 to 12): the edge of the square, the Grand Canal, two bridges, the first houses of the Row, the mouth of the floating market, a boat, and three of the strangers. Final materials, final water, final light. J works.

Put it behind a menu button called **"New look: one corner"**. Take four screenshots at eye level. **Push, send me the link and the pictures, and stop until I answer.** This is the only time to stop.

It's right when a stranger to the game would say it was all drawn by one person, and when it isn't clear where the city ends and the water begins.

### Step 2: the rest of the city
Change the shared materials first, everywhere, in one go. Then the ground and canals, then move the buildings, then the people. Commit after each.

### Step 3: check and switch over
Every door, note, key and scene can be reached. The floor is solid. Old saves work. Medium stays inside the limits in `hub-build.md`. Then make this the city everyone gets.

If credits run out part way, leave it working and write down exactly where you stopped.

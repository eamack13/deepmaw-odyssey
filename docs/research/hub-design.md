# Hub and world design: the Nexus (Batch 1, topic 4)

Method: `docs/research-protocol.md`; pages fetched in full (2026-11-29).

## Question tree
**Root:** how should the Nexus be laid out so that it's easy to read, a pleasure to cross, and worth coming back to?
1. How do landmarks and sightlines guide players without signs?
2. How do districts get distinct identities?
3. How big should a hub be; what are the costs of size?
4. How should paths connect (loops, shortcuts, one entrance vs many)?
5. Where should people (NPCs) and services stand?
6. What makes hubs feel cluttered, confusing or empty?
7. `[NEW]` How do lighting and sound pull players along? (Rogers: the squint test; Splash Mountain's audible landmark)
8. `[NEW]` Wide vs narrow spaces: what does each communicate? (Rogers' Indy queue notes)

## Research log

| # | Query or lead | Why | Source (URL) | Tier | Key takeaway (own words) | New questions |
|---|---|---|---|---|---|---|
| 1 | Protocol lead: "weenies" | landmarks that pull | https://web.archive.org/web/2020/https://craphound.com/disneylandleveldesign.txt (live host refused) | 1 (notes of Scott Rogers' GDC 2009 talk) | The castle pulls you down one linear street to a hub where more landmarks open up and you choose; landmarks change altitude for drama; switchbacks show more; **light leads** (after fireworks only the exit stays lit); **squint test**: the main path is the brightest thing; side paths "make you feel smart"; each land has a crowd style (Adventureland deliberately choked, New Orleans Square full of nooks); always somewhere to sit; theme generic items but keep them recognisable; narrow = danger, wide = exploration | Is there evidence of what happens *without* a landmark? → #3 |
| 2 | Lead from #1: a game analysis of weenies | 2 hops: talk → applied analysis | https://www.gamedeveloper.com/design/what-mario-learned-from-mickey-mouse---part-3-decision-making-and-weenies | 2 | Weenies work by staging, size, form, colour and motion; some are visible **only from their own district** to protect its mood (Splash Mountain only from Frontierland); a hub is the open space where several weenies compete and the player decides; Odyssey's Sand Kingdom chains weenies near→far for a linear path, Seaside Kingdom uses a central landmark visible from everywhere as a hub with spokes; some weenies are visible but only reachable by a back road | Our Lighthouse = Bubblaine's glass? |
| 3 | Lead from #1: failure cases | protocol Step 4: counterexamples | https://web.archive.org/web/2023/https://www.above-the-garage.com/wienies/ (live host refused) | 1 (a game developer's essay, with Bob Thomas's Disney history quotes) | Walt insisted on **one entrance** so everyone is oriented the same way; forced perspective on Main Street makes the castle look farther (and the walk out shorter); a sound can be a landmark (Splash Mountain's splash heard before seen); **failures:** Space Mountain's new entrance and the Pirates entrance with no landmark: a restaurant behind a sign was so invisible it only opened on desperate days; trees grew and hid old landmarks | Our districts' entrances must be visible |
| 4 | Hub structure in a real game | Tier 1 game example | https://www.pcgamer.com/how-to-design-a-great-metroidvania-map/ | 1 (Team Cherry: Pellen and Gibson) | Town at the top, Forgotten Crossroads as the heart, areas wrapped around it; places must "make sense" (a lake exists to explain the city's rain); **cut the biggest area** because the world was already overwhelming to hold in your head; get as many connections between areas as possible; a true, mappable space (no paradox rooms); block out with plain tiles, test, then dress | Size limits → our rule |
| 5 | Lynch's five elements | protocol lead | https://en.wikipedia.org/wiki/The_Image_of_the_City | 2 | People form mental maps from paths, edges, districts, nodes and landmarks; the most successful node is unique *and* intensifies its surroundings | — |
| 6 | Hades hub (Kasavin) | protocol lead | https://www.gdconf.com/news/roguelikes-and-narrative-design-hades-creative-director-greg-kasavin-gdc-podcast-ep-16 | 1 | **Partial for this topic:** the page has no hub-layout detail; one useful note: the unnecessary "dumb stuff" is what players remember, so fill the hub with it | — |
| 7 | Hypixel SkyBlock hub complaints | player complaints about a cluttered hub | hypixel.net threads; notenoughcoins guide; hypixelskyblock wiki changelog | 3 | **Blocked** (all three hosts refused or failed); the search summary said the old hub was "functional but messy" and the 2026 revamp grouped areas by skill, but that is a snippet and is **not** used as evidence | — |
| 8 | Dark Souls level design article | Firelink | gamedeveloper.com (URL guessed) | — | **Not found** (the URL landed on an index page); not used | — |

## Notes: source vs our interpretation
- **One entrance, one first landmark** (#1, #3). *Ours:* the player always arrives up the Salt Steps from the Tide Gate
  (or a Seam), facing the Lighthouse: good. The Golden Fountain should sit on that line as the first, near landmark.
- **The hub is where several landmarks compete** (#2). *Ours:* the plaza must show at least three district landmarks:
  the Tidewatch (east, down Studio Row), the Archive's lantern-lit door (west, down Lantern Lane's axis) and the Market's
  festoon glow (south-east). Each should be visible from the fountain.
- **District landmarks visible only from their district** (#2) vs **the Lighthouse visible from everywhere** (#4's
  central heart, Bubblaine's glass). Both: the Lighthouse is the global landmark; secondary landmarks are local.
- **Light and sound lead** (#1, #3). *Ours:* main paths get warm lamps and puddle highlights; side paths stay dim.
  Each district gets a sound landmark (the Market's murmur and a busker, the Harbour's creaking boats and bell buoy).
- **Size** (#4): Team Cherry cut their biggest area. *Ours:* stop growing outward; densify instead.
- **Failures** (#3): entrances without landmarks die. *Ours:* every interior door gets a lamp and a sign.

## 1. Principles (with sources)
1. One global landmark visible from every main path; local landmarks per district. (#2, #4)
2. A single arrival point that orients everyone the same way. (#3)
3. A hub is a decision space with several visible pulls. (#1, #2)
4. Light and sound lead; the main path passes the squint test. (#1, #3)
5. Districts differ in crowd style, width and mood (narrow = tension, wide = rest). (#1)
6. Connect areas in loops; make the space truly mappable. (#4)
7. Small and dense beats big and empty; cut what overloads memory. (#4)
8. Unnecessary details are what players remember. (#6)

## 2. What great games and places do
- Disneyland: castle at the end of Main Street; forced perspective; one entrance; land-specific landmarks.
- Super Mario Odyssey: chained landmarks for linear levels; a central landmark-hub for open ones.
- Hollow Knight: the Crossroads at the heart; a lake that exists to explain the rain.
- Splash Mountain: a landmark you hear before you see.

## 3. Failure modes and complaints
- Entrances without landmarks: unvisited attractions (Disneyland's hidden restaurant). (#3)
- Worlds too big to hold in your head (Hollow Knight's cut Bone Forest). (#4)
- Landmarks hidden by growth (trees around the Haunted Mansion). (#3)
- Player complaints about cluttered hubs: not read (sources blocked).

## 4. Our rules for the Nexus (testable)
1. **The Lighthouse lantern is visible** (≥ 20 px on a 1280×800 frame) from every main-path node; tested by a
   screenshot/raycast check at 12 fixed viewpoints.
2. **From the Golden Fountain, three district landmarks are visible**: the Tidewatch, the Archive door lamps, the Market
   festoons.
3. **Arrival**: every entry into the Nexus faces the Lighthouse, with the fountain on the line of sight.
4. **Squint test**: main paths are the brightest ground in their frame (warm lamps every ≤ 12 m on main paths; side
   paths dimmer). Checked by a luminance sample in screenshots.
5. **Every district has a sound landmark** audible within ~25 m (Market chatter and busker; Harbour creak and bell
   buoy; Studio Row's chimes; Archive's clock).
6. **Every door is honest** (overhaul §2.3): lit and enterable, or boarded and dark.
7. **No growth outward until density is right**: each district has ≥ 1 person or creature, ≥ 1 sit spot, ≥ 3 clusters of
   props against walls.
8. **Loops**: the sweep bot's graph has a cycle through every district (plaza → Studio Row → Market → pier → Salt Steps
   → plaza; plaza → Lantern Lane → Court → walkway → Sky Stair → plaza).
9. **Mappable**: every district reachable within 40 s of walking from the fountain (Diver speed 4.4 m/s ≈ 175 m).

## 5. Apply next
- Rewrite `docs/nexus-layout.md` with a measured top-down map (overhaul §2.1) using these rules.
- Add lamp posts along main paths (Studio Row has them; the pier and the Market need more), dim the side paths.
- Add district ambience loops (procedural audio is available in the engine).
- Put people in the districts (Brine's crab Mortimer on her shutter; a busker; a fisher on the west pier).
- Board up every non-enterable door; light the enterable ones; build the first interiors (the Studio, the Archive).

## 6. Open questions
- Is the Lighthouse readable at night from the Market (fog density 0.017)? Measure with rule 1's check.
- Do players find the Archive Steps without a prompt? Watch the first bot-free playtest.

## Self-audit
- [x] 4–6 full sources, 2+ Tier 1: #1 (Rogers), #3 (developer essay), #4 (Team Cherry), plus #2, #5, #6.
- [x] Leads: #1→#2→Odyssey's kingdoms (3 hops), #1→#3, #4 (from the protocol's Dirtmouth lead).
- [x] Disagreement/counterexample: district-only landmarks (#2) vs a landmark visible everywhere (#4); Disneyland's own landmark-less entrances failing (#3).
- [~] Player complaints: Hypixel threads blocked; the only failure evidence is developer/historian accounts (#3, #4).
- [x] Rules testable (pixels, metres, seconds, counts).
- [x] Blocked noted: #7 (three hosts), #8; #6 partial.
- [x] Saturation: #2 and #3 both restated #1's core; the new material came from the failure cases.

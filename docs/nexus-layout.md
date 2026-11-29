# The Nexus layout: districts around the Lighthouse

The owner's direction (`docs/asset-list-200.md`): clear districts around the Lighthouse, readable paths, landmarks visible
from everywhere, no dead ends or clutter blocking movement, and sealed collision. This is the plan; the code follows it
(`src/realms/nexus/plaza.ts` for the core, `src/realms/nexus/districts.ts` for the districts).

## The plan (north is up; one character ≈ 4 m)

```
                         ~ ~ ~ ~ ~ ~ ~ open sea ~ ~ ~ ~ ~ ~ ~
     ┌──────────── stilt walkway (behind the Lighthouse) ────────────┐
     │                                                                │
  ARCHIVE      LANTERN COURT        ▲ THE LIGHTHOUSE ▲          SKY STAIR
  STEPS ═══╗   (shrine, well)       ███  (Wick Hall)  ███            ╱
  (Archive ║   roof garden ▓▓        ███████████████████         ╱
  doors)   ║        │                       │                      │
           ╚═ Lantern Lane ══ arch ══  LIGHTHOUSE PLAZA  ══ Studio ══╪══ canal bridge ══ STUDIO ROW ══▶
              (niche)                  (Golden Fountain)    (Painter)│   ~~~~ canal ~~~~   (townhouses,
                                              │                      │                     balconies, ivy)
              west quay                  Salt Steps                  │
                                              │                 canal bridge
     HARBOUR (west piers, rowboats) ══ TIDE GATE ══ HARBOUR (east piers, wreck, cannon)    │
                                              ▼                              THE MARKET (stalls, lanterns,
                                        (down into the Deep)                  banners, Brine's shuttered stall)
```

## Districts

| District | Where | What it is | Landmarks and assets |
|---|---|---|---|
| **Lighthouse Plaza** | centre | the hub: the Lighthouse door, Wren, the Golden Fountain | the Lighthouse (bespoke), the fountain (bespoke), lamp posts, puddles |
| **Studio Row** | east, across a canal | a street of tall, narrow gothic townhouses leading from the Painter's Studio | Quaternius Medieval Village modules (plaster and brick walls, shuttered windows, balconies, round-tile roofs, ivy), Kenney lanterns |
| **The Market** | south-east, across a second canal bridge | a square of stalls under lanterns and banners; Mother Brine's stall is shuttered ("back when the tide turns": future content) | Quaternius Fantasy Props (stalls, crates, barrels, sacks, potions, books, candles), Kenney Fantasy Town carts |
| **The Harbour** | south, either side of the Salt Steps | piers on stilts, moored rowboats, a wreck, an old harbour cannon, rope and nets; the Tide Gate down into the Deep | Kenney Pirate Kit (docks, boats, wreck, cannon), Survival Kit barrels |
| **Lantern Quarter** | west, through the Lantern Lane arch | the lane, the hidden niche, Lantern Court (shrine, the Grotto Well), the roof garden and plank bridge | existing, plus Quaternius ivy and iron fences |
| **Archive Steps** | north-west of Lantern Court | broad stone steps up to the Archive's doors (the Archive opens from the menu; the Archive Below is future content) | Quaternius Medieval Village stairs, a brick façade with a round door |
| **The canals** | between the plaza and the east districts | a canal with two bridges: the city is drowned, and water runs through it | canal water (the plaza's water material), bridge decks with railings |

## Rules (apply to every district)

1. **Sightlines:** the Lighthouse (36 m) is visible from every district's main path. Buildings beside a path stay
   lower than the line from the path to the lantern room where possible.
2. **Readable paths:** every district has one main path (cobble or plank) at least 4 m wide and one landmark at its end.
3. **No dead ends without a reward:** a side path ends at a note, a key, a view or a shortcut back.
4. **Sealed collision:** every building is a solid box; walls of a district edge are solid; gaps narrower than the
   Diver (0.88 m) are filled. The sweep bot (`tests/e2e/scenarios/13-sweep.cjs`) must find 0 stuck spots and 0 pockets.
5. **Dense, not cluttered:** props sit against walls and in corners, never in the middle of a path.
6. **Everything recoloured** to the Nexus palette (`docs/art-direction.md`); the Lighthouse stays bespoke.

## The Lighthouse Plaza: composition (Owner Playtest Feedback #3)

```
                         LIGHTHOUSE DOOR (x 0)
              lamp  ·                         ·  lamp
                  [tree]  bench   ║   bench  [tree]
                          ┌───────╨───────┐
   LANTERN LANE  ═ arch ══│   ◆ FOUNTAIN ◆ │══════ Studio ══ pillars+lanterns ══ canal bridge → STUDIO ROW
   (terrace: pots         │    (on dais)   │
    at every door)        └───────╥───────┘
                  [tree]  bench   ║   bench  [tree]
                          lamp    ║    lamp
   DOCK EDGE (barrels,            ║                 FLOWER SELLER (stall, cart,
   bottles, rope, bucket)         ║                 pots) by the IRON GATE
              parapet ═══ pillar  ▼  pillar ═══ parapet
                         SALT STEPS (you arrive here) → the Harbour piers
```

- **One axis** (x = 0): the Salt Steps (arrival) → the avenue → the fountain → the Lighthouse door.
- **The centrepiece**: the Golden Fountain on that axis, on a 12 m square dais of darker stone with a kerb.
  Four benches flank the avenue, facing the fountain; a tree in a stone planter at each corner. Symmetric.
- **Vignettes, never scattered props**: the dock edge (south-west), the flower seller (south-east), flower pots at
  each terrace door, the Studio's supplies (the crate-and-barrel jump route) by its porch.
- **Framed entrances**: Lantern Lane's arch with banners (west); stone pillars with lanterns at the canal bridge (east);
  the parapet pillars and lamps at the Salt Steps (south); the Lighthouse door (north).
- **Open walking space**: nothing stands on the avenue or around the dais; lamps line the avenue's edges.

# Core canon — implementation reference

A short working reference distilled from *The Refracted World Bible*. It does not replace the Bible; when in
doubt, the Bible's full text wins, and this file says what is fixed, what may move, what stays secret and what
not to build yet.

> **The emotional core:** *A person can change without becoming unworthy of recognition. Love does not require
> someone to remain the same.*
>
> Never stated as doctrine. Shown through places, histories, mechanics and relationships. Every feature should be
> checkable against it: does this let the player change, and still be known?

---

## 1. First release scope

**Build and polish:**
1. **The completed 2D Deepmaw prologue:** six stages, six bosses, intact.
2. **The Leviathan victory and the first 3D Nexus arrival**, in this exact order:
   1. beat the Leviathan
   2. the screen cracks like glass
   3. the music dies away
   4. `WELCOME BACK, DIVER. SESSION 0001 RESTORED.`
   5. the player enters a name
   6. a dramatic Seam: the 2D ocean folds, dissolves and becomes a 3D drowned gothic city
   7. the player wakes in the **3D** Nexus, near the Lighthouse
3. **A polished, small 3D Nexus vertical slice** centred on the Lighthouse of Vey. Beauty and atmosphere over size.
4. **Wren, the Painter, the Portrait, and one early Nexus mystery.**
5. **Skyward** as the first additional world.

**Represent, don't build:** every other world and district appears only as lore, locked routes, distant landmarks,
artefacts and future portals.

**The Nexus is always 3D**, from the very first arrival. There is no 2D-Nexus requirement.
- Third-person, trackpad-friendly: WASD/arrows or click-to-walk, an automatic follow camera, click or E to interact.
- No required dragging and no right-click.

---

## 2. Immutable canon (do not contradict)

**Cosmology**
- The setting is the **Refracted Sea**: seven realities, all materially real, not dreams or simulations.

  | World | Its nature |
  |---|---|
  | the Deep | fear, appetite, secrecy, survival |
  | Skyward | hope, transformation, dangerous optimism |
  | Iron Tide | anger, discipline, duty |
  | the Still Grotto | rest, patience, memory |
  | the Grey Armada | ambition, grief, responsibility |
  | the Small World | perspective, tenderness, insignificance |
  | the Nexus | waking life, where contradictions meet |

- **The Lighthouse of Vey** stands at their intersection, built around a crystal called **the Refraction**. Its light
  is dying. The Nexus is drowning. History restarts each time the Refraction is activated (a new **Facet**).
- **The Lighthouse has fourteen lamps.** Thirteen were ignited when the Glasswrights first divided the light. The
  fourteenth has **never** been lit. (In play: lamps are relit through the worlds; the 14th stays the saga's open
  question.)

**The seven laws of reality**

| Law | What it is | What it cannot do |
|---|---|---|
| The Tide | things return | never perfectly ("returns everything except the reason") |
| The Light | recognition between realities; reveals Eras, Echoes, possible selves, wished-for truths | too much becomes surveillance or obsession |
| The Refraction | divides one possibility into many | cannot create from nothing; every new possibility displaces another |
| Ink | possibility given temporary form (the First Page, lore, Portrait pigment) | repeated stories start believing they are true |
| Iron | permanence; anchor-iron resists change between Facets | it protects identity and can trap it |
| Echoes | actions reality remembers strongly enough to perform again | not ghosts; most cannot change |
| Seams | places where realities touch | crossing always changes something |

**History** (discovered through contradictory fragments, never told as exposition)
- **The Nexus was once the city of Vey.** It drowned *without being destroyed*: the sea rose through every mirror and
  window at once, and people still live on upper floors, rooftops and bridges.
- The **Glasswrights** made the Refraction, seeking one ideal history. It amplified the worlds' differences instead.
  Their emblem is a circle divided into fourteen.
- **Keeper Alistair Vane** lost his wife **Evelyn**, and used the Refraction to search for a Facet where she lived. He
  refused every imperfect one. His search accelerated the loop.
- **The player kills the Leviathan, the sea breaks, and the login welcomes them back.** The login was written by a
  Diver, in some sense the player, in another loop.

**Characters (fixed truths)**
- **Wren Vane** is the Keeper's daughter. Guarded, dry, funny once earned. She recognises the Diver in every Facet.
  That recognition is **chosen, not compelled**. She loves her father and refuses to repeat his choices.
- **The Painter** paints the Diver's Portrait and cannot finish it while the Diver keeps changing.
- **The Portrait** is the visual record of who the Diver is becoming. It is procedural, unique per player, and never "finished".
- **The emotional resolution:** the player chooses an imperfect continuation. Loving a changed person never requires
  restoring who they were. You owe someone honesty and care in the present, not the person you used to be.

**Tone and rules of craft**
- Gothic, surreal, classical, sometimes absurd; never gory.
- Species never determine morality or faction.
- No copied assets, no recognisable protected characters, no insignia on the Maus.

---

## 3. Likely canon (current intent; may change in development)

- **The opening mystery** (first release): **"Why does everyone act as if you are late?"** Its first clues are the note
  signed *D.* on the Salt Steps, the Logbook's "entry 0001", and Wren's slip ("I'd know that face anywhere").
- **Nexus places to show first:** the Salt Steps (where the Diver wakes), the Lighthouse (Lens Chamber, Wick Hall,
  Keeper's Quarters seen through a window), and the Painter's Studio. The Bell Without a Rope rings before major Seam
  events, so it can foreshadow the Skyward crossing.
- Names in current code to reconcile with the Bible:
  - the Drowned Steps → **the Salt Steps**
  - "the Keeper" → **Alistair Vane**
  - "Mother Brine's Market" → **Blackglass Market**
- The **saga** runs in five Movements across Lamps 1–14. The first release covers **Movement I, "Welcome Back"** (Lamps 1–3: wonder, comedy, unease).
- **Skyward:**
  - Foldhaven, the Six Launches over the Deep's six reaches, the Nestward Coast (tower defense)
  - Pip and Bramble, and the metamorphosis as both a cultural and a religious controversy
  - sadness treated as weather
  - a hidden Ministry of Pleasant Weather (Bellweather) exporting storms, foreshadowed but not resolved
- **Mother Brine** is from a future loop. **Cass** (formerly Cassius) is a loop *behind*, presenting the Diver's leftovers as her own
  firsts. Both are revealed later.
- **The Leviathan's arena** is a lock sealing the Deep from the Nexus. The Leviathan may once have been a guardian or a Diver.
- **Lore IDs** follow the Bible's style (`LOG-0001`, `HYMN-3:7`, `TAB-IV-12`, `POR-…`, `WAR-…`). Every entry cites
  others, and contradictions are welcome. *Note:* the Bible's sample `LOG-0001` ("Do not let the Painter finish the
  left hand…") differs from the note currently in the game. Reconcile it by keeping the in-game note as the Steps note
  and adopting the Bible's text as `LOG-0001` proper.
- **Leitmotif:** one melody (the Bible says seven notes) rearranged per world. The hidden eighth variation is silence and the Lighthouse bell.

---

## 4. Intentional mysteries (never fully answer in the first release; some never)

1. Who wrote the first `WELCOME BACK`?
2. Why did the Glasswright emblem already have fourteen divisions?
3. What lies beneath the Grotto's First Gardener?
4. Why do stars go dark above the Small World?
5. Was the Leviathan once a Diver?
6. Who painted the earliest Portrait?
7. Why does Mother Brine fear the fourteenth lamp?
8. Who was Wren in the Facet where her name is first in the ledger?
9. Can an Echo create a truly original action?
10. Is the Nexus a meeting point, or the remains of another world?
11. Does the player's body exist beneath the suit?
12. Why does the flower sometimes turn toward the player?
13. What happens to Facets after the player leaves?
14. **Who is reading the lore entries?** Hinted subtly and poetically. Never a cheap "it's a simulation" twist.

Also kept open: **the identity of the First Diver**, and **the fourteenth lamp's conditions**. Its conditions
accumulate across Facets through freely continued care. It never responds to completionism, sacrifice or maximised affection.

---

## 5. Future content — do NOT build yet

Represent these only as lore, locked doors, distant landmarks, artefacts and future portals:
- **Worlds:** Iron Tide (the Maus, the Riveted Crown and Free Columns), the Still Grotto, the Grey Armada (Ilse Harrow,
  the Mourning Fleet), the Small World (Aster Vale, the flower), the Refraction and Eras, Facets and their generator.
- **Nexus districts:** the Low Lanterns, the full Blackglass Market, Saint Orra's Ward, the Crooked Mile (the Rush), the
  Gallery Quarter, the Unmoored, the Archive Below, the Post Office of Impossible Addresses (Trade Letters).
- **Expanded cast:** Mara Vey and the Tidebound, Curator Sable and the Gallery, Doctor Quill Orra, Admiral Rook,
  Bellweather, Oona Coil, Nacre, Juniper Brine. They may be *named* in lore; not yet met.
- **Systems:** Account Level and skills, Trade Letters, the calendar and festivals, legal cases, the Undertow, Return to
  the Deep, the Rush minigames.
- **Late story:** Movements II–V, Facet archetypes, Wren's ledger, the fourteenth lamp's ending.

> Implementation note (2026-11-28): the repository already contains working builds of the Grotto and Iron Tide (M5–M6),
> made in a parallel session before this scope was set. They are not deleted. Under this scope they should be gated
> behind future portals (visible, not enterable) until the first release is polished, or explicitly kept by the owner.

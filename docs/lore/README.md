# The lore, for whoever writes the next page

For the people making the game. **Nothing in the first section is ever said in the game.** Pages live in
`src/lore/entries.ts` (found in places) and `src/lore/stacks.ts` (loose pages, the wrong drawer). `docs/core-canon.md`
says what's fixed. This says how to add to it.

## What it's all secretly about
Every note is a piece of one person, and most of the sayers don't know. We never say it. We never say the city is a mind.
A page may get close enough to be felt, and then it makes a joke about soup.

## Rules
1. Every page cites at least one other page, by id, and the other page exists. A test checks.
2. Pages may disagree. The crabs' account and the eels' account are both filed. Nobody corrects them.
3. Under about 60 words. The funny ones are played dead straight. The sad ones get one small object.
4. Original only: no lines, saints, beasts or places out of anybody else's book, film or game.
5. The recurring numbers: **14** (XIV; the pane that doesn't light, the month that's blank, the chair that's yours),
   **406** (windows with somebody in), **0001** (the session that's always being restored). Use them sparingly, and never explain.
6. The fourteenth pane only ever says *No.* Nobody finds out who wrote the first note.

## Who believes what
| Who | Where the world came from | What they want |
|---|---|---|
| Eels | A lonely hole (MYTH-1) | To be asked |
| Crabs | A good floor, and somebody left the sea on it (MYTH-2) | It noted that they were there |
| The Order of the Feather | Wings are lent, and the address is under the clouds (WING-1) | To write back |
| The Column | Stores (STEEL-2). Unofficially, a shellfish that got hurt (STEEL-1) | The war to be about something |
| The Fleet | Two boats afraid of the dark (FLT-1) | Company |
| The turtle | Something has to stay put (MOSS-1) | To be sat with |
| The flower | There was only a here because she'd come (PET-1) | Water at six |
| Lamplighters | The dark's a job (LAMP-1) | To keep it lit |
| Tidebound | The sea remembers (TIDE-1, TIDE-2) | To let it go out |
| The Bureau | See Form 1 | Form 2 |

## The Leviathan
It isn't a villain. It dreamed that it was small and somebody was kind to it (MYTH-4). When it turns over, the sea tilts.
It'll wake when nobody needs it to be asleep (PRO-3).

## The first bargain, and what it costs
Fish fly because one knocked on the sky and paid in memories (MYTH-3, SKY-4, MYTH-6). The sky never wanted them (WING-6).
Every change of shape in the game costs something small that you'd only notice near water.

## The Refraction
Thirteen sides stand by themselves; the fourteenth has to be held (FACET-1, FACET-2). Each turn loses something and
finds something (FACET-3, FACET-4), and they turn out to be the same thing in another coat.

## The Painter
Can't paint the last bit. Buys mirrors and sends them back (PAINT-1). Never does the eyes first (PAINT-2).

## The calendar
Fourteen months: Firstlight, (2), Owing, (4), Crab's Holiday, (6), Low Water, (8), Returns, (10), Glass, (12), Almost, and
one that's hung facing the wall. The even ones haven't been found. They're the best places to add new seasons.

## Saints
Odile of the Queue (waiting), Barnaby Unpunctual (lateness), Hesper of the Small Repair (wire), and an empty plinth with wet
footprints leading away from it.

## How pages turn up
- **In places:** look, talk, win, sit. `entries.ts`; each says where.
- **Loose:** play in a world and its next page turns up: the first after 150 seconds there, then one every 200, and never
  two within 150 seconds of each other (`src/systems/pages.ts`).
- **By asking:** a box at the foot of the Archive. Wrong words get an answer too.

## The puzzle (spoilers)
1. Fennimore's menu (SKY-6): first letters → **LOOK DOWN** → *The Wrong Drawer*.
2. That page's last line is fourteen letters on. Turned back: "Mortimer cannot open this one. Ask for the **HERON**."
3. *Regarding the Heron* gives page and word numbers: "**SOMEBODY** was listening."
4. *What the Heron Saw* says there's a room at fourteen minutes past any hour, for a minute. The Archive then shows a door at
   that time, by the player's own clock.
5. Go in, wait or knock, and you're down as present (ROOM-1).
6. With three quarters of everything found, *The Last Page* turns up. It's a question, rubbed out. It isn't yes and it isn't no.

`tests/unit/stacks.test.ts` solves all of it. If you edit SKY-6, CAL-9 or HER-1, run that test: the words are counted.

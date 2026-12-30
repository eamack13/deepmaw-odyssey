# Multiplayer: what exists, and the plan

**Today the game is single-player.** Nothing in it talks to a server, and nothing in it may claim to be online until a
server exists. What makes it feel alive now: rivals and Cass, bot armies, the colony, and Trade Letters.

## Now: Trade Letters (v1)
- A letter is text: `DML1.<contents>.<checksum>`. One player seals it and sends it any way they like; the other opens it.
- It carries **cosmetics and Tide Marks only** (up to 20). Tide Marks buy cosmetics and nothing else.
- What is sealed leaves the sender's save. A letter opens once per save, and the sender can open it to take it back.
- **What it cannot prevent:** without a server, one letter opened in two saves gives two copies, and a letter can be forged.
  That is why nothing in a letter can touch progress. Text from a letter is stripped of markup and cut to length.

## Later, in this order
| Step | What | Needs |
|---|---|---|
| 1. Ghosts | race another player's best flight or Rush score, sent as a code like a Trade Letter | replays from seeds and inputs; no server |
| 2. Leaderboards | daily seeds with one shared table | a small server, scores checked by replaying the inputs |
| 3. Accounts and trading | a real market; letters become server records, opened once anywhere | sign-in, moderation, a trade history |
| 4. Shared Nexus | see other Divers in the plaza, wave, set off together | a room server, about 10 updates a second, interpolation |
| 5. Play together | co-op nest defence and Iron Tide missions, the Rush head to head, dogfights over the Small World | the server decides hits; prediction on the player's side |

## What the code already does for this
- Randomness that matters is seeded (`engine/rng.ts`), and battles and nests run in fixed steps, so a run can be replayed.
- The save is one versioned object, and every world reads and writes only its own part of it.
- Cosmetics are data (`systems/wardrobe.ts`): showing another player means sending three ids.

## Rules that do not change
- Everything can be finished alone. Playing with others never sells power.
- No personal details in codes or on servers beyond the Diver's chosen name.
- Losing the connection never loses progress.

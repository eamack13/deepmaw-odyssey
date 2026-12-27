# Research Batch 3: summary and ranked changes

Topics (each file has its question tree, research log, rules and self-audit):
- 10. Tank combat (Iron Tide): `tank-combat.md`
- 11. Arcade flight (the paper plane, everywhere): `arcade-flight.md`
- 12. Naval combat (the Grey Armada): `naval-combat.md`
- 13. Party minigames (the Rush): `party-minigames.md`
- 14. Why people come back (all worlds): `retention.md`

Sources: about 60 pages opened, of which roughly half were read in full or nearly so; each log says which. Every topic has at least five
Tier 1 sources (developers writing or quoted). Player complaints come from War Thunder, Foxhole, Dogfight 1942,
BOMB, DogFighter, World of Warships, Naval Action, Battlestations: Midway, Pummel Party and Destiny 2.
**Not covered from a primary source:** Wii Play, Mario Party, Pokémon Stadium, Jackbox, Sid Meier's Pirates, Star Fox, Crimson Skies, Stardew Valley and
Minecraft. Blocked hosts are listed in each file.

## The top rules across the batch

1. **Every result explains itself.** A shell, a bomb, a lost round: what happened and why, in a few words (Hell Let Loose; Walsh).
2. **Same action, same result.** Luck comes before the decision, never after (Hell Let Loose; Compton).
3. **Assist first, mastery behind a held key** (Baldree; Naval Action; BOMB).
4. **Eyes on the world, not the interface.** No battle maps; reticles that say "now"; clouds as altimeters (Schell; Frazier; Kono).
5. **Something new in view at least every 45 seconds,** and danger that comes in waves (Schell; Thomas).
6. **Bots obey the player's rules,** and pursuers give up (DogFighter and Pummel Party complaints; Baldree).
7. **Losing is a scene** with something in it, and "again" is one key away (Schell; Kasavin; Croft).
8. **Small dense places** beat large empty ones (Bycer; PC Gamer; both naval threads).
9. **Never punish absence; come back to one thing** (Hodent; Eguchi; Destiny 2 players; Stratton).
10. **Different in kind, never the same climb again** (Destiny 2; confirms the Facet rule from Batch 2).

## Ranked changes (what we build, in order)

Rank = how much a player would notice ÷ how much work it is. Changes 1–7 improve what exists. The rest are new worlds.

| # | Change | Rules | Where |
|---|---|---|---|
| 1 | **Remove the ±15% damage roll; give each "No penetration" a cause** ("Too steep", "Plate too thick") | tank 1–2 | `realms/irontide/war/battle.ts` `hitTank` |
| 2 | **Reticle shows the result before you fire:** colour and shape, from one shared `shotResult()` | tank 3 | `battle.ts`, `view.ts`, `scope.ts` |
| 3 | **"Who got you" card** while the Maus bails water: who, from where, through which plate | tank 6 | `view.ts` (where "Bailing water…" is drawn) |
| 4 | **Enemy fighters give up and come back:** break off after 6 s, two attackers at most | flight 6–7 | `plane.ts` `aiPilot`; an attack token in `battle.ts` |
| 5 | **Lead circle inside 700 m only; the gun cross fills when a shot would hit** | flight 5 | `view.ts` `planeHud` (drawn to 1,500 m today) |
| 6 | **Welcome back:** one line, a ≤ 3-sentence recap after a week, one aim, controls again after a month | retention 4–6 | new `systems/welcome.ts`; `state.lastSeen` exists |
| 7 | **Muzzle glint ≥ 0.6 s** before an aimed enemy gun fires; no shots from out of sight | tank 7–8 | enemy AI in `battle.ts` |
| 8 | **STATS audit tests:** no hit > 35% of the Maus; angled Maus stops ≥ 75% | tank 4–5 | `tests/unit` |
| 9 | **Hold F to follow** a marked enemy | flight 4 | `PilotAssist`; then shared. F is flares today: move flares to V |
| 10 | **Point-to-fly option** for trackpads, keys override | flight 3 | `PilotAssist` |
| 11 | **A seed line on leaving each world** | retention 3 | one function per world; shown by the Seam |
| 12 | **Assist after 3 failures** in every world | retention 8 | shared helper; Skyward and Iron Tide first |
| 13 | **Move the flight model** to `src/engine/flight/` (no behaviour change) | — | needed by 14, 15 and 16 |
| 14 | **The Rush** | party 1–13 | `docs/worlds/rush.md` |
| 15 | **The Grey Armada** | naval 1–14 | `docs/worlds/armada.md` |
| 16 | **The Small World** | flight 1–13 | `docs/worlds/smallworld.md` |
| 17 | **The Refraction** | loops 1–12 (Batch 2), retention 11 | `docs/worlds/refraction.md` |

Order of worlds: the Rush first. It's the smallest, it opens at Lamp V so players can reach it soonest, and its bots and round
shell are reused. Then the Armada, the Small World, the Refraction, in the order of the lamps.

## What this changes in earlier plans

- **The Armada has no map screen.** Captains stare at maps (Schell). A chart table exists *between* battles only.
- **"Endless grey ocean" becomes small battle seas** (≤ 2.4 km) that look endless through fog and swell.
- **Damage randomness goes.** Batch 1's "readable combat" pointed here; now two developers have said why.
- **The scope stays optional** and every mission must be winnable without it.
- **For the owner to decide: daily and weekly challenges.** The master prompt (2.16) asks for them and design.md names "daily dives". The research says
  expiring goals turn play into a chore. Suggested middle way: keep the challenges, drop the expiry. Three are always open, you may swap one at any time,
  and a new dive is there whenever you ask, seeded by a counter instead of the date.

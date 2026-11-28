# Economy and the cross-world matrix

**Rules (owner's pacing addition):**
1. The main path never asks you to grind. Lamps are **thresholds of Light**, not purchases. Normal play in a world is enough to light its lamps.
2. Every session visibly moves something forward.
3. The depth (dozens of hours) lives in mastery, collections, side stories, prestige and Facets.

## Currencies
| Currency | Where it comes from | What it's for |
|---|---|---|
| **Pearls** (one wallet, `state.deep.pearls`) | everywhere: the Deep, Skyward runs, Grotto clicks, matches | upgrades in every world, the Market, cosmetics |
| **Light** (per world, not spent) | progress in a world (Deep: 1 per boss, ½ per relic, ¼ per star) | kindling the Lighthouse's lamps |
| **Tide Marks** (tradeable) | rare: gifts, achievements, Account Level rewards, Trade Letters | cosmetics, trading with other players (v1: copy-paste Trade Letters) |
| **World materials** | each world's own: paper (Skyward), scrap (Iron Tide), moss (Grotto), salvage (Armada), stardust (Small World) | that world's upgrades and cross-world recipes |

## The cross-world matrix (every world feeds the others)
| From → To | Link |
|---|---|
| Grotto → the Deep | Grotto pearls fund Deep upgrades (same wallet) |
| the Deep → Skyward | Deep relics unlock paper-plane parts (each relic tablet is also a blueprint) |
| Skyward → Iron Tide | towers become tank modules (a Coral Spire becomes a coral-plated turret) |
| Iron Tide → Grotto | tank victories unlock Grotto generators |
| Armada → Small World | naval salvage builds Small World structures |
| Armada → the Deep | sunk ships become new dive sites |
| Skyward → everywhere | the paper plane flies into Iron Tide, the Armada and the Small World |
| everything → the Lighthouse | Light per world kindles lamps, opening districts and chapters |
| everything → the Portrait | time and choices in each world paint the Diver |

## Lamp thresholds (M2 values; tuned in docs/balance/)
| Lamp | World | Need |
|---|---|---|
| I | the Deep | 6 (beating the prologue gives ≥ 6) |
| II, III | Skyward | 8, 20 |
| IV, VI | the Grotto | 8, 20 |
| V, VII | Iron Tide | 8, 20 |
| VIII | the Deep (Return to the Deep) | 30 |
| IX, X | the Armada | 8, 20 |
| XI, XII | the Small World | 8, 20 |
| XIII | the Refraction | — |
| XIV | never | — |

Skyward's Light (M3): 1½ per buoy reached, ½ per far mark, 1 per defense star, ½ per Heroic or Iron badge, max 28.
Lamp II (8) and Lamp III (20) need no Heroic or Iron wins. Paper is Skyward's material: flights and defenses pay it,
the Hangar spends it. Details and curves: `docs/balance/skyward.md`.

The Grotto's Light (M5): 2 per evolution, ½ per achievement, 1 per Long Sleep (up to 5), max 22.5. Glow reaches the
shared pearl wallet only through the Basin: pearls = ⌊12 · log₁₀(1 + sold/50)^1.6⌋ for all the glow ever sold.

The Deep's maximum Light is 6 bosses + 9 (18 relics × ½) + 4.5 (18 stars × ¼) = 19.5. Lamp VIII asks for 30, so it
needs Return to the Deep content (M8), as intended.

## Mother Brine's Market (v1)
Cosmetic and story items only. Jars (30 pearls, repeatable, small fragments), the Steps Lantern (120, cosmetic), and
MORTIMER FOR MAYOR (25, starts a side story). Nothing in the Market is needed for the main path.

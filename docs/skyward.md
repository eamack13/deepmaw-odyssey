# Skyward balance

All numbers live in `src/systems/skyward.ts` (flight, economy, Light) and `src/realms/skyward/defenseData.ts` (defense).
`tests/unit/skyward.test.ts` checks the shape of every curve below.

## Flight model
A point-mass glider: lift ⟂ airflow = `liftK · cl · v²`, drag ∥ airflow = `(cd0 + k·cl²) · v²`, `cl = 3.2 · angle of attack`,
with a stall past `stall` radians. Best lift-to-drag is `liftK / (2·√(cd0·k))`:

| | fresh | fully upgraded |
|---|---|---|
| launch speed | 20 m/s off an 18 m ramp | 50 m/s off a 36 m ramp |
| best L/D | ≈ 3.6 | ≈ 13 (≈ 15 with all relics) |
| rocket | none | 21 m/s² for 3.7 s |
| boosters | 0 | 4 × 11 m/s kicks |

Physics runs at **2.6× real time**, so a 150-second glide lasts about a minute on screen. Flights are capped at 230 s
(physics time). Relics from the Deep add up to +18% lift ("relic tablets are also blueprints").

## Distance by upgrades bought (cheapest-first, autopilot at best L/D)
| upgrades | paper spent | distance |
|---|---|---|
| 0 | 0 | ~75 m |
| 6 | ~110 | ~190 m |
| 8 | ~160 | ~330 m (first buoy 220 m) |
| 10 | ~230 | ~600 m (second buoy 420 m) |
| 14 | ~410 | ~920 m (third 700 m) |
| 16 | ~535 | ~1250 m (fourth 1050 m) |
| 20 | ~875 | ~1780 m (fifth 1500 m) |
| 22 | ~1100 | ~2300 m (last 2100 m) |
| 32 | ~3300 | 3000+ m (far marks need skill, rings and flocks) |

A human player who skips, rides updrafts and flocks, and dives for speed beats these numbers; the autopilot is the floor.

## Payout per run
`paper = dist/14 + height/9 + topSpeed/6` (each × (1 + 0.25·zone)) `+ style + pickups`. Pearls come only from rings
(×2 at night). First run ≈ 10 paper; a mid-game run ≈ 100–170.

## Upgrade costs
`cost = base · growth^level`: Ramp 12·1.75ⁿ, Wings 16·1.8ⁿ, Body 14·1.75ⁿ, Rocket 30·1.9ⁿ, Glider 20·1.85ⁿ, Boosters 26·2ⁿ.
Total to max everything ≈ 3,300 paper.

## Metamorphosis thresholds (upgrades bought)
Fish 0 · a single feather 3 · beaked 8 · half and half 14 · waddling 21 · penguin 28 (of 32).

## Light for the Lighthouse
1½ per buoy (9), ½ per far mark (3), 1 per defense star (12), ½ per Heroic (2), ½ per Iron (2): **max 28**.
Lamp II needs 8 (e.g. three buoys + the first map at 3 stars). Lamp III needs 20 (all buoys, ten stars and a far mark or two).

## Defense
Start shells 260 / 300 / 340 / 460. Eggs 20 (Heroic/Iron: 3). Stars: lose ≤2 eggs → 3, ≤9 → 2, else 1.
Heroic: enemies ×1.45 HP and an extra wave ×1.5 count. Iron: every wave at once (9 s apart), +200 shells, max 5 towers,
first three tower types. Enemy HP grows 3% per wave. Rewards: paper 30 + 20·map + 10·stars (+40 Heroic/Iron);
first win also gives 40 + 20·map pearls.

Bot results (unit-tested): maps 1–3 three stars with the half-fish hero; the Last Nest needs the penguin hero (morph ≥ 3).

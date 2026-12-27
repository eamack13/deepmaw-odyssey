# Fun check: the Still Grotto (World 4)

## The first five minutes
1. Down the Grotto Well in a bucket exactly your size. The rain stops being sound. You are not a fish or a penguin
   here: you're a small, soft-shelled, very old creature who has always been tending this cave.
2. The Gardener (an ancient turtle with a moss beard and sea-glass spectacles) says: touch it, and it will glow.
3. You click the pearl bed. It bounces, sparkles, and chimes; a run of quick clicks climbs a little scale. The number goes up.
4. Fifteen glow buys a Glowworm. It hangs from the ceiling and glows on its own. Then a Lantern Shrimp swims loops
   around the bed. The cave visibly fills up with what you've bought.
5. A golden pearl drifts past. You catch it. Everything glows seven times brighter for thirty seconds.

## The core loop
Click → glow → helpers (seven tiers, each ~10× the last) → more glow per second → upgrades unlock as you play
(Polished Shell, Nacre Flippers, the Echo Tap, Patience, Lucid Dreaming, A Nose for Gold, the Inner Tide) →
evolve (Hatchling → Shellback → Moss-Back → Lantern Turtle → Reef-Bearer → the Ancient) → the Long Sleep (prestige)
for moss (+6% forever, each) → faster every age.

## Leaving is part of it
The Grotto keeps working while you're elsewhere in the game (full speed), and while the game is closed (half speed,
75% with Lucid Dreaming, up to 12 hours). When you come back you **wake in the Grotto** to *While you slept…*: how
long, how much, and often a **dream**, which is a lore fragment (the Keeper's name comes from one).

## How it connects
- **The Basin** turns glow into pearls for every world (the shared wallet), with diminishing returns so the idle numbers
  can never break the Deep or Skyward economies: even an absurd 10¹⁶ glow pays under 2,000 pearls.
- **Light** for the Lighthouse: 2 per evolution, ½ per achievement, 1 per Long Sleep (up to 5). Lamp IV needs 8
  (the Lantern Turtle and a handful of achievements); Lamp VI needs 20 (a few ages of sleeping).
- The Grotto returns you to the **3D** city (spec 2.5).
- Iron Tide (M6) will feed it new generators (spec: tank victories unlock Grotto generators).

## The "aha" moments
- The cave filling with your helpers: you can *see* the glowworms, the shrimp, the moss, the coral lamps, the jelly choir.
- The first *While you slept…* card with a dream on it.
- The first Long Sleep: you give everything back to the moss, wake small, and everything grows faster.
- The Gardener's riddles turn out to be true later (one is about Pip and Bramble, one about a tank, one about a ship's bell…).

## After 1 hour
Moss-Back or Lantern Turtle; Lamp IV lit; most helpers owned; a few golden pearls; the first dream.

## After 10 hours
Several Long Sleeps; the Reef-Bearer; Lamp VI's light; all achievements but the hardest; every dream dreamt.

## What would make it boring, and how it's prevented
| Risk | Prevention |
|---|---|
| Clicking is a chore | Clicking is never required for long: helpers overtake clicks within minutes. Clicks feel good (bounce, sparkle, a rising chime) and later upgrades make clicks scale with glow per second |
| Waiting with nothing to do | Golden pearls, upgrades that unlock by doing (50 clicks, 25 helpers, catching gold), visible evolution, riddles |
| Numbers become meaningless | Big numbers are formatted (1.2K, 3.4M, 5.6B…); the Basin and Light use logarithms, so the rest of the game stays balanced |
| Prestige feels like loss | The evolution, two "lessons" (Lucid Dreaming, A Nose for Gold) and the achievements stay; moss makes the next age visibly faster; the Gardener explains it kindly |
| Too far from the story | Arriving, the Keeper's name in a dream, the riddles, the dreams in the Archive, and Lamp IV |

## QA challenge
- *"Can the Basin be abused to flood the other worlds with pearls?"* No: pearls are a log of total glow ever sold (unit-tested).
- *"Does offline time ever pay more than playing?"* No: half speed, no frenzies, 12-hour cap (unit-tested).
- *"Is Lamp IV reachable without hours of waiting?"* A simulated relaxed hour (three clicks a second, buying sensibly)
  reaches Moss-Back (unit-tested); Lantern Turtle is about the next hour, or a night of sleeping.

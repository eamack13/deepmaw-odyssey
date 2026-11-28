# Fun check: Skyward (World 2)

## The first five minutes
1. The rain on the Sky Stair stops in mid-air and turns into rising sunlight. You come out on a felt-green clifftop
   above a painted sea. It is the opposite of the Nexus on purpose: the contrast is the point (spec 2.3).
2. The torn page (the First Page, `PAGE-1`) is in your own handwriting: FOLD ME. Pip folds it into a plane in seven folds.
   You meet Bramble, who asks if you've met. (She will ask again. That's the story.)
3. First flight: click to launch, steer by pointing. A fresh plane goes about 75 m and splashes. You get paper anyway.
4. Two or three runs buy the first ramp and wing upgrades. You see the distance jump. You find the skip (a shallow,
   fast touch on the water skips like a stone) and the loop (circle the pointer around the plane).
5. Around run six to ten you pass the first buoy. A new launch site opens, Pip tells you the nests are under attack,
   and the defense opens. A feather has appeared on your dorsal fin.

## The core loop
Fly → earn paper (distance, height, speed, style, pickups) → upgrade (six parts) → fly further → reach the buoy →
new launch site, a tower part, a scouted defense map → defend the nests → the defense win opens more launch sites.
Upgrades also drive the **metamorphosis**, so every purchase moves the story and the Portrait, not just a number.

## The "aha" moments
- **The skip.** You were about to splash and instead you bounce, twice, and keep flying.
- **The flock.** You catch the terns and they carry you; the run that was dying becomes your best.
- **The beak.** You open the Hangar and your pilot has a beak. You didn't choose it. Bramble compliments it and asks who you are.
- **Night over Midnight Hollow.** The screen goes dark; only the Lighthouse beam sweeps across. You realise the Lighthouse
  you've been relighting is the one lighting your way here. Lights low over the water are lures (the Lurker's).
- **The race.** Cassius has a plane folded from a very expensive map. Beating him to the last buoy wins the Leviathan's tooth.
- **"Thank you, {name}."** Bramble learns a new name for the first time in a year, because you saved the eggs.

## Each zone adds a new idea (not just distance)
| Launch site | New idea |
|---|---|
| Sunlit Shallows | rings in trick lines, loops, skims, skipping |
| Coral Kingdom | warm updrafts (ride the shimmering columns) |
| Kelp Cathedral | flocks to ride; kelp that reaches up and grabs |
| Twilight Drop | storm fronts (headwind/tailwind, heavy rain); pale arms rise out of the water when you come close |
| Midnight Hollow | night flight lit only by the Lighthouse beam; lying lights (lures) |
| the Ancient Deep | a race against Cassius; the Leviathan's shape under everything |

The old bosses' silhouettes move under the water in every zone (Snapjaw, the Matriarch, the Wyrm, the Pale Mother, the
Lurker, the Leviathan): you are flying over the game you just finished.

## The Nest Defense
- Four maps (Shoreline Nests, Coral Steps, Kelp Shelf, the Last Nest), 8–12 waves each, two of them with two entrances.
- Five towers (Coral Spire, Pearl Cannon, Jelly Coil, Kelp Snare, Lighthouse Beam), two levels then a branch choice each
  (Fire Coral / Staghorn, Black Pearl / Pearl Gatling, Man-o'-War / Box Jelly, Strangler / Kelp Forest, Searchlight / Lamp of XIV).
- Enemies with real counters: urchins are armoured (use stings or beams), jellies float over kelp and resist stings,
  pufferfish puff up when hit, eels are fast (slow them), gulpers are bosses, and the grey ones are... grey.
- Your hero is you: still a fish in a puddle before the halfway, a penguin after. It blocks one enemy, slaps, Belly Flops
  (stun), and calls in the Paper Strike (your plane crosses the map and bombs).
- 3 stars on eggs saved; **Heroic** (3 eggs, tougher, an extra elite wave) and **Iron** (3 eggs, at most 5 towers, every
  wave at once) for each map once it's won.

## After 1 hour
All six launch sites flown, three defense maps won, the pilot is half penguin, Lamp II is lit (Wren notices the beak),
Lamp III is close. Fennimore has told you most of his menu. You may have noticed the menu's first letters spell LOOK DOWN.

## After 10 hours
Far marks on every zone; every defense map at three stars with Heroic and Iron badges; the Moth (the strangest craft);
fully penguin; Cassius beaten. Later milestones carry Skyward forward: the plane flies into Iron Tide, the Armada and the
Small World, and Facets (M11) will remix the zones with mutators.

## What would make it boring, and how it's prevented
| Risk | Prevention |
|---|---|
| Flying is just holding one angle | Pointer steering with loops, skips, skims, rings, updrafts, flocks and grabbing things; each zone changes the rules |
| Grinding the same zone for paper | New zones pay more per metre (×1.25 per zone), and the payout counts height, speed and style, not only distance |
| Upgrades feel like numbers | Every upgrade moves the metamorphosis; the craft changes shape at five tiers; the Hangar shows what changed |
| Tower defense is solved by spam | Armour, magic resistance, floaters and puffing force mixed builds; branch choices; the hero matters on the last map |
| Flights drag on late game | Physics runs at 2.6× real time; a long late flight is about a minute; Esc bails out and still pays |
| It's too sweet | That's deliberate, and so is the wrong grey creeping in at the screen edges, the colony waving too long, and the grey one at the cliff edge |

## QA challenge (independent review notes)
- *"Is the pointer steering too twitchy on a trackpad?"* Pitch is rate-limited by the craft (Glider upgrades handling);
  the pointer sets a target angle, never the angle itself, and keys still work.
- *"Can you softlock the zones?"* No: zone 3 needs map 1 won, zone 5 needs map 2, zone 6 needs map 3; each of those maps is
  scouted by an earlier buoy, and maps 1–3 are won by a simple bot with three stars (unit-tested).
- *"Is Lamp III reachable without Heroic/Iron?"* Yes: all buoys (9) + three far marks (1.5) + ten stars = 20.5.

# Fun check — the Reveal and the Nexus (M2)

## The first 5 minutes
1. **The ending won't finish.** The Leviathan falls and the familiar "The deep is silent" ending plays. Then the
   screen darkens a little, a scanline glitches across it, and **the glass cracks** from the centre with two hard
   cracks of sound. The shards fall away into black.
2. **Silence.** Two full seconds of nothing, then a red cursor.
3. **The login types itself:** `WELCOME BACK, DIVER. SESSION 0001 RESTORED. LAST LOGIN: SESSION 0000 — [DATE CORRUPTED]`.
   It asks you to identify yourself. You type your name. *It already called you Diver before you told it anything.*
4. **The letters drip into rain**, and ink bleeds open onto a drowned gothic city. The camera holds on an enormous
   dying Lighthouse (**THE NEXUS** title card), then glides down the promenade to a tiny figure on the Steps: you, a
   fish in a water-filled diving helmet.
5. Narration sets the absurd-gothic tone ("You are still a fish. You are also wearing a diving suit."). A dry note
   on the steps is in *your* handwriting. A smug rival intercepts you within ten steps ("Late again, Diver"). Wren
   threatens you with tiny scissors.

## The core loop (Chapter I)
Walk → meet someone → choose how to be → see it change the Portrait → bring light home from a world → kindle a lamp
→ the city visibly wakes → a new place opens. The Nexus loop is short: about 10–15 minutes for Chapter I.

## The "aha" moments
- **The Portrait reveal.** The Painter pulls the sheet away and it's *you*, the fish in the helmet. It is painted
  with your history: your form from the Deep, scales and freckles from the dives, and an expression made from the
  choices you've just made. The Painter asks how you want to be painted.
- **Wren's slip:** "I'd know that face anywhere." She hears it a second after you do.
- **Kindling the lamp.** The music cuts. The camera tilts up the tower. The lamp catches, a bell rings by itself,
  lamp posts and windows wake all down the street, and the beam swings out further than before.

## What changes after 1 hour and after 10 hours
- **1 hour:** one lamp lit; the Sky Stair has wind on it; Cassius has moved to the Hall of Trophies; Mother Brine's
  jars are being opened; the Archive holds a dozen tablets with cross-references to chase; the Portrait has started
  to drift with your choices.
- **10 hours (later milestones):** most lamps lit; districts open (the Rush, the Post Office, the Forge); the rain
  thins and colour comes back to the sky; the streets are full; the Portrait is unmistakably *yours*; relationships
  have reached Close and Devoted with their own scenes; the 3D Nexus exists.

## What would make it boring, and what prevents it
| Risk | Prevention |
|---|---|
| A hub that's just a menu | It's a place: rain, lightning, a sweeping beam, townsfolk, glimpses through locked portals, people who react to you |
| Walking too far | The promenade is short at first (about 30 seconds end to end); click-to-walk; a quest arrow always points the way |
| Talking heads | Every conversation has a choice, every choice visibly changes something (a heart, a level-up toast, a trait, the Portrait) |
| Grinding for the first lamp | Lamp I is always affordable once the prologue is done; the story gate is meeting people, not currency |
| Nothing new on return | Idle lines rotate and react to the Portrait, traits and lamps; the welcome card greets you by name; new tablets are filed when you surface |
| Locked doors feel like walls | Each closed place shows a glimpse (a sky, smoke, a glowing well) and the lamp numeral that wakes it |

## QA challenge (answered)
- *"Is the Cassius interception annoying on return visits?"* It fires once (`metCassius`).
- *"Can you softlock the first lamp?"* No. If the Deep's Light were short, Wren sends you back through the Tide Gate
  with a clear instruction, and every boss and relic adds Light. Unit test: Chapter I with every choice reaches the lamp.
- *"Does the first lamp change enough?"* Lamp posts along the promenade relight, more windows glow, the beam
  strengthens and stops sputtering, two townsfolk become six, the music changes from phrygian to dorian, and the
  Sky Stair's glimpse goes from dead to windy.

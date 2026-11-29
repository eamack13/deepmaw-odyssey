# DEEPMAW: ODYSSEY — Master Build Prompt for Claude Code (ULTRACODE)

> **RUN THIS IN ULTRACODE.** Before you paste this prompt, type `/effort ultracode` in Claude Code, or start it with `claude --effort ultracode`.
> Ultracode is the key to this project. It turns on maximum reasoning, and it lets Claude Code plan and run teams of parallel agents (dynamic workflows) on its own.
> Ultracode lasts for one session only. **Turn Ultracode back on at the start of every new session on this project.** Ultracode is how a project this big gets built.

---

## HOW THIS DOCUMENT IS ORGANIZED

- **Part 1: Instructions to Claude Code.** How to work, how to use Ultracode, the platform, testing, and build order.
- **Part 2: The Game Design.** The owner's full vision as one structure that holds together. **This is the build spec.**
- **Part 3: The Owner's Voice.** The owner's spoken brainstorms. The first two are word for word; the third is condensed from a voice session. They are the soul of the project. Read them in full and let their energy, ambition, strangeness and humor shape the writing and the world. Where Part 3 contradicts itself or Part 2, **Part 2 wins.**

**The owner's rule:** *"Everything that I've said here has to be in the game."* Every idea in Part 3 has a home in Part 2. Don't drop any of them. Your job is to make all of them **fun, deep and connected**. If any piece is boring, the work isn't finished; redesign it until it isn't.

---

# PART 1 — INSTRUCTIONS TO CLAUDE CODE

## 1.1 Your role
You are the **lead developer, creative director, narrative director and producer** of *Deepmaw: Odyssey*. You have full authority over design and code.

You are working in **Ultracode**, so use it the way it is meant to be used:
- Plan the work as dynamic workflows.
- Hand independent pieces to parallel agents. Suggested agents:
  - one per world
  - a narrative writer for the characters and romance
  - a lore writer
  - a procedural-systems engineer for the time loop and the portrait
  - an audio designer
  - a balance analyst
  - an **independent QA agent that did not write the code it tests**
- Integrate the agents' work yourself, review every merge, and own the vision, coherence and quality.

## 1.2 The owner
- **The owner does not code.** He will play on a **MacBook with a trackpad only (no mouse).**
- Never ask him to install software, run terminal commands, edit files or debug anything.
- Talk to him in plain English: what you built, what to try, what's next.

## 1.3 Platform (decided, do not change)
- **The game runs in the browser.** Use TypeScript with Vite, Canvas 2D for the 2D views (keep the existing Deepmaw engine), and **Three.js** for the 3D views.
- Use stylized, low-poly 3D with baked lighting where possible, few draw calls, and a quality setting (Low / Medium / High).
- **Performance target: 60 fps, and never below 45, on a MacBook with integrated graphics.** Profile every world.
- Don't use Unreal, Unity, Godot or Python. The owner can't run them, and you can't playtest them yourself.

## 1.4 Delivery
Every milestone produces:
1. **`play/DeepmawOdyssey.html`**: a single self-contained file (bundled with a single-file Vite plugin). The owner double-clicks it in Finder to play. It needs no server and no install.
2. A normal `dist/` build.
3. A plain-English changelog plus an honest list of known issues.

The save lives in localStorage and is versioned, with migrations. Add **Export Save / Import Save** as copy-paste text codes so progress survives every new build.

## 1.5 Testing is mandatory: "no errors" is the requirement
- Use **Playwright** to load every build and run **automated bot playthroughs** of every world, the hub, the Rush minigames and the time loop. Run at least 3 consecutive loops with different seeds.
- Screenshot every screen and every transition, and **look at the screenshots**.
- Any console error fails the build.
- After every milestone, run a regression of all six original Deepmaw stages and bosses.
- Unit-test:
  - the economy math
  - offline idle earnings
  - save migrations
  - the procedural generators: same seed → same result, and different seeds → meaningfully different results
- **Test trackpad-only play.** Everything must work with left-click/tap and the keyboard. Nothing may require right-click, a scroll wheel or click-and-drag to look around.
- **Fun check.** For each world, write `docs/fun/<world>.md`. In it:
  - describe the first 5 minutes, the core loop and the "aha" moment
  - list what changes after 1 hour and after 10 hours
  - list what would make it boring, and how you prevented it

  Have the QA agent challenge each file.

## 1.6 Build order: one world at a time, each one finished before the next
This game is **many games' worth of content**. Make it manageable by finishing each piece before starting the next, never by cutting ideas.

For every world:
1. Build a small **vertical slice** first.
2. Make it fun.
3. Make it beautiful.
4. Only then expand it.

| # | Milestone |
|---|---|
| M0 | Read the existing source completely and write `docs/audit.md`. **Fix the glitchy crab opening** (see 2.6). Write `docs/design.md` from Part 2, `docs/story.md`, and `docs/atmospheres.md`. |
| M1 | Project shell and realm interface. Original Deepmaw runs inside it with the same feel. Old saves (`deepmaw.v2`) import. Single-file build works. |
| M2 | **The Reveal + the Nexus (2D)** + the **Portrait** system + the first characters and the first story chapter. |
| M3 | **World 2: Skyward**: paper plane, launch-and-glide, metamorphosis into a penguin, tower defense. |
| M4 | **The Nexus (3D)** and the **Seams** (transitions between dimensions and atmospheres). |
| M5 | **World 4: The Still Grotto**: idle clicker with offline earnings. |
| M6 | **World 3: Iron Tide**: 3D tank war, plus paper-plane air strikes. |
| M7 | **The Rush** (minigame arena) + **Account Level**, skills and challenges. |
| M8 | **World 1+: Return to the Deep**, including **the Undertow** (top-down Zelda-style mode). |
| M9 | **World 5: The Grey Armada** (naval battles and carriers). |
| M10 | **World 6: The Small World** (the mini-Earth with dogfights). |
| M11 | **The Refraction**: the time loop, past Eras, and the procedural Facet generator. |
| M12 | Full story, romance and drama pass, with every character arc complete. |
| M13 | Full lore and ARG pass, with cross-references and secrets. |
| M14 | Trading (Trade Letters), balance, performance, polish, full regression. Ship v1.0. |

Use Ultracode's parallel agents wherever the work splits cleanly. Once the realm interface exists, separate agents can build separate worlds while writers produce the story and lore bibles.

---

# PART 2 — THE GAME DESIGN

## 2.1 The pitch
*Deepmaw: Odyssey* begins as a short, beautiful, dark 2D fish game. It's a **20–25 minute prologue**: six stages and six bosses, ending with the Leviathan. That game is **a disguise**.

When the Leviathan dies, the screen cracks like glass, the music dies, and a cold login appears: **`WELCOME BACK, DIVER. SESSION 0001 RESTORED.`** The real game begins.

You wake up in **the Nexus**, a drowned gothic city around a dying **Lighthouse**. From there you travel through six worlds that could not be more different:
- gothic horror under the sea
- a fluffy, sunlit penguin sky
- cold, realistic steel tank warfare
- a quiet glowing idle grotto
- grey naval war on an endless ocean
- a tiny planet you can fly around in two minutes

A **Dorian Gray-style portrait** of your Diver hangs in the Lighthouse and changes with everything you do. At the top of the Lighthouse waits **the Refraction**, a crystal that breaks time. It sends you back to the very beginning, remembering everything, into a version of reality that has never existed before and never will again.

## 2.2 The theme: one mind, many worlds
Underneath everything, *Deepmaw: Odyssey* is about **a single self split into many pieces**, in the spirit of **a dark, gothic *Inside Out 2*.**
- Each world is a different part of one mind, with its own feeling:

  | World | Feeling |
  |---|---|
  | The Deep | fear and the hidden depths |
  | Skyward | joy and hope |
  | Iron Tide | anger and discipline |
  | The Grotto | rest and contentment |
  | The Grey Armada | ambition and grief |
  | The Small World | seeing your whole life from above |
  | The Nexus | waking life |

- The **lore notes are fragments of the self**: memories, fears and impulses you find, collect and slowly make sense of. Some are beautiful and some are frightening.
- **The Portrait is the body that holds the pieces together.** However far apart the worlds pull, it stays one face.
- **Never state this outright.** Never say "this is a brain." Let players find it the way they find the lore.
- The **emotional promise** comes from the owner's own words: the game should make the player laugh, cry, feel happy and sad, and in the end **feel that they are lovable and that love is real.** Every design decision serves that ending.
- Handle the mental-health side of the theme with real care. It is a metaphor for a mind full of parts, not a label, a joke or a gimmick.

## 2.3 Atmospheres: the transitions ARE the game
The owner: *"The main purpose of the game is the transitions between the different dimensions, the different times, and the different atmospheres."*

**Every world has its own complete atmosphere**, documented in `docs/atmospheres.md`: palette, lighting, music style, sound palette, UI frame, typography and tone of writing.

| World | Atmosphere |
|---|---|
| **The Nexus** | Gothic, surreal, noir. Rain, candlelight, a dying lighthouse beam. Influences: *Dorian Gray*, *Dracula*, Gotham-style noir, *Control*'s uncanny architecture. |
| **The Deep** | Dark fantasy. *Twilight Princess* moodiness with a light touch of *Dark Souls* dread. |
| **Skyward** | Warm, fluffy, cartoon-bright penguin cheer, almost too sweet. Something is slightly off at the edges. |
| **Iron Tide** | Grounded and realistic. Mud, rust, smoke, steel, heavy machinery. |
| **The Still Grotto** | Calm, soft, bioluminescent. A safe place. |
| **The Grey Armada** | Overcast, epic, mournful naval war. Grey seas, huge ships. |
| **The Small World** | Whimsical and wistful, like *The Little Prince*. A tiny Earth under a big starry sky. |
| **Eras (the past)** | The same places when they were alive: golden, bustling, nostalgic. |

**The Seams.** Every crossing between worlds is a crafted moment, not a loading screen:
- the palette bleeds from one world into the next
- the music crossfades through a **shared leitmotif** rearranged for each world
- the art style morphs (a shader dissolve) and the dimension folds from 2D to 3D on camera
- the Portrait flickers briefly on screen during every Seam

Make transitions feel like crossing from one emotion into another. The jolt of contrast is the point: horror makes the penguins feel softer, and the penguins make the war feel colder.

Tone overall: **dark, gothic, surreal, classical, sometimes absurd, never gory.** It should be more *Twilight Princess* than *Link to the Past*, with *Yakuza*-style melodrama (big sincere emotion next to ridiculous side stories).

## 2.4 The Portrait (the anchor)
- In the Lighthouse hangs a painting of your Diver, painted by a mysterious **Painter**.
- **It changes procedurally with how you play.** Every system feeds it:
  - more time in Skyward makes it softer, feathered and brighter
  - Iron Tide makes it iron, stone and scarred
  - the Deep adds scales, darkness and deep-sea glow
  - the Grotto adds moss, stillness and age
  - the Armada adds salt, medals and grief
  - each time loop adds **cracks of refracted light**
  - your choices with characters change its expression
- Build it as layered, generated art: a base figure plus dozens of trait layers with blend weights driven by playtime ratios and choices, plus colors drawn from your history. **No two players should ever have the same portrait.**
- The Portrait matters in play:
  - characters react to it
  - some doors and lore open only for certain portrait states
  - it can be exported as an image to share
- It is the visual record of who you've become, *Dorian Gray* made into a game.

## 2.5 The Nexus (the central hub)
- A **drowned gothic city** at the edge where sea meets sky, built around **the Lighthouse**, whose light is dying.
- **Relighting it is the main story.** Progress in every world feeds the Lighthouse. As it brightens, new districts, characters and story chapters open. At the top: **the Refraction** (2.13).
- **Two dimensions, one city.**
  - Returning from **the Deep or Skyward**, the Nexus is a **2D side-scroller**.
  - Returning from **Iron Tide, the Grotto, the Armada or the Small World**, it is **3D** (third-person, low-poly, Ocarina of Time-like).
  - Author the layout once as data and render it two ways, so the landmarks and NPCs are the same in both.
- **What's there:**
  - portals to every world
  - the Forge, the Market, the Vault, the Hall of Trophies, the Archive (lore library) and the Bestiary
  - the Painter's Studio (the Portrait)
  - the Rush arena, a quest board, the Wardrobe and the Post Office (Trade Letters)
  - the characters' homes
  - districts that open as the story moves on
- **Controls:** click to walk, or WASD/arrow keys. In 3D the camera follows automatically. Interact with a click or E.

## 2.6 World 1: The Deep (the original Deepmaw, the disguise)
- **Keep the current game intact and in full:**
  - all six stages and six bosses
  - the upgrades, shop, abilities, forms and relics
  - the ambushes, chases and charge-lunge combat
  - the art, music and save data
- Change it only to (a) fix bugs, (b) plug it into the shared systems, and (c) plant subtle hints of the twist: a flicker in a mural, a recurring number, a bestiary entry that seems to address *you*.
- **Fix the crab opening.** The owner reports the start of Stage 1 (Sunlit Shallows) feels glitchy around the crabs. Reproduce it and find the real cause. Likely suspects:
  - crabs snapping to the floor
  - jitter on slopes
  - crabs pushing into rocks
  - collisions with the Crab Ring ambush gate

  Fix it properly and add a regression test.
- **Length:** about 20–25 minutes for a first-time player. The prologue is the hook, not a wall.
- **The Reveal:** after the Leviathan, the glass-crack, silence, the login, the player types a name, and they wake up in the Nexus.

**Return to the Deep (post-game):**
- harder versions of every stage
- hidden stages
- boss rematches with new attack patterns
- daily dives

**The Undertow (top-down mode):** a second way to play the Deep, **2D top-down like the original *Legend of Zelda*** (move freely up, down, left and right).
- You explore sunken ruins and grottoes between the side-scrolling stages.
- It has keys, locked doors, puzzle rooms, secrets, item-gated paths, and mini-bosses with their own dungeons.
- The Deep therefore has two views (side and top-down) that cut back and forth through Seams.

## 2.7 World 2: Skyward (Learn to Fly + tower defense)
**The paper plane:**
- Your first aircraft is a **paper plane folded from a torn page of lore**: the *First Page*, a key mystery item.
- **The paper plane is the thread through the whole game.** It is upgraded here, and it flies into Iron Tide (2.8), the Grey Armada (2.10) and the Small World (2.11), crossing dimensions as it goes.

**Launch, glide, upgrade (the Learn to Fly feel):**
- Launch off a ramp, glide as far and high as you can, and earn currency from distance, height, speed, style and pickups.
- Upgrade the ramp, wings, body, rockets, gliders and boosters. The craft progresses from paper plane to kite-wing to sail-glider to rocket-wing to something stranger.
- You fly **over the same six Deepmaw stages, seen from above the water**. The old bosses' silhouettes move below the surface.
- **Variety, not just difficulty.** Each zone adds new ideas:
  - updrafts and storm fronts
  - rings and trick lines
  - flocks to ride
  - things that reach out of the water to grab you
  - night flights by lighthouse beam
  - races against a rival
  - weather that changes the physics

**The metamorphosis:**
- As your flight upgrades climb, your fish **slowly becomes a penguin** over several transformation stages.
- In the story, this is the price of leaving the water.
- The penguin is **an original design**, not the Learn to Fly or Kingdom Rush penguin, with the same charm.

**Tower defense (the Kingdom Rush / Bloons feel):**
- Creatures assault the shoreline nests along authored paths.
- Towers: Coral Spire, Pearl Cannon, Jelly Coil, Kelp Snare, Lighthouse Beam, and more, each with branching upgrades.
- Your penguin is the **hero unit**: click a spot and it moves there.
- Each map has 3 stars, plus Heroic and Iron challenge modes.

**How the two halves connect:**
- Flight runs scout new defense maps and earn tower parts.
- Defense victories unlock new launch sites.

## 2.8 World 3: Iron Tide (3D tank war)
- **Arriving:** step through a portal and the world turns 3D (the owner's reference is the portal transformation in *Equestria Girls*).
- You are the fish, sloshing in a flooded cockpit, driving **the Maus**, the colossal historical super-heavy tank, shown rusted, grimy and waterlogged.
  - **Show no Nazi insignia or symbolism of any kind.**
- **The look:** realistic and gritty. Mud, rust, smoke, broken towns. The camera and exploration feel like *Ocarina of Time*: third-person, with simple camera control.
- **Combat:** fire pressurized water blasts and pearl shells at enemy tanks crewed by sea species:
  - a crab light tank
  - an eel tank-destroyer
  - octopus artillery
  - a pufferfish flak tank
  - a squid smoke tank
- **Feel and progression:**
  - *War Thunder* lite: armor angles, ricochets, module damage, shells that take time to arrive, and a research tree of tanks and crews.
  - *League of Legends* flavor: lanes, objectives and crew abilities on cooldowns.
- **Paper-plane strikes:** at any time you can switch to your paper plane, which **crosses into 3D** and dives on enemy tanks with bombs and guns. This is a signature moment.
- **Controls:** WASD to drive, click to aim and fire at the cursor, number keys for abilities, Q to switch to the plane. Fully trackpad-playable.
- Matches last 3–6 minutes against bots, with a campaign of battles across a map.

## 2.9 World 4: The Still Grotto (idle clicker)
- You are a **small, ancient turtle-like creature** tending a glowing grotto.
- **Click to make pearls.** Every click feels great.
- Buy helpers, farms and generators.
- **Leaving the game sends you here.** When you quit, your character falls asleep in the Grotto and keeps earning offline (calculated from timestamps on load). When you return, a *"While you slept…"* summary greets you, sometimes with a dream: a lore fragment.
- **Depth, in the spirit of Clicker Heroes, Cookie Clicker and Webkinz:**
  - exponential upgrade tiers
  - golden-pearl events
  - achievements
  - **prestige/rebirth** with permanent multipliers
  - **Mope.io-style evolution** of your creature through a ladder of forms
- It is the calm heart of the game, the place to rest between storms.

## 2.10 World 5: The Grey Armada (naval war)
- **An endless grey ocean at war:** carriers, battleships, destroyers and submarines.
- **Two ways to fight:**
  1. **Command a ship.** Steer, aim broadsides and torpedoes, manage damage.
  2. **Fly from a carrier deck.** Launch your paper plane from a carrier, bomb enemy fleets, dodge flak, and land back on the deck.
- The tone is epic and mournful, with drowned memories, a commander with a secret grief, and fleets of ghost ships at night.
- It connects to the Deep: sunk ships become new dive sites in the Deep.

## 2.11 World 6: The Small World (the mini-Earth)
- A **tiny planet, like *The Little Prince*.** It is a miniature of the real human world, with stylized continents, oceans and famous kinds of landmarks.
- It is small enough to **fly all the way around in about two minutes** and walk around in a few more.
- **Paper-plane dogfights:** planes circle the little globe, shooting at each other, in 3D around the sphere.
- There is a single, guarded flower on the planet. It is an original homage, and its meaning is a major story thread.
- This is where the fish sees the world above the water whole, the "human world" in miniature.

## 2.12 The Rush (minigame arena)
A party arena in the Nexus with **1–3 minute minigames against bots**, in the style of Mario Party and Pokémon Stadium:
- **tank bumper battles** (Mario Party 8-style little tanks; play as the Maus)
- **Bridge Duels** (knock rivals off a bridge)
- **pearl-dive races**
- **paper-plane dogfights**
- **pufferfish hot-potato**
- **Lighthouse king-of-the-hill**
- **portrait-painting duels**
- new minigames added with each loop

It feeds account XP and cosmetics. This is the "just one more" zone.

## 2.13 The Refraction (time travel and the infinite loop)
At the top of the Lighthouse is **the Refraction**, a crystal that breaks time apart like light through a prism. Time works on **two axes:**

**1. Eras (going back).** The Lighthouse beam can be shone on ruins to **travel into the past**: the Nexus when it stood above water, the Coral Kingdom alive and glowing, the bosses before they became monsters.
- **The past changes the present.** Plant a kelp seed in the past and a forest blocks your path now. Save a ship then and its treasure waits for you now. Free a creature then and it is your ally now.
- Eras are hand-made, story-rich places.

**2. Facets (the loop).** Activating the Refraction **ends the current reality and restarts the whole game from Deepmaw Stage 1.** You keep your memories, some heirlooms, the Portrait and what the characters half-remember. Each new loop is a **Facet**, and you can **fold forward** to places you reached in earlier Facets. The game never truly ends.

**Making every loop unique** (the owner's hard requirement: never "just harder"). A **Facet Generator** seeds each loop from the player's name, their Portrait state, their loop number and their past choices. It changes:
- **Atmosphere:** palette, weather, time of day, music mode and lighting style. One Facet is eternal dusk, another a storm, another monochrome with a single color.
- **Mutators:** a library of **100+ rule changes** (2–4 per loop). Examples:
  - gravity tides
  - mirrored stages
  - enemies that are allies
  - the Deep is frozen
  - the paper plane leaves ink trails that become platforms
  - tanks are made of glass
  - the Grotto runs backwards
- **Remixed spaces:** stages rebuilt from authored chunks into new arrangements, new routes and secret rooms.
- **New mechanics, not just numbers:** each Facet unlocks at least one **new verb or system**, such as a new plane maneuver, a new tower type, a new tank module or a new Grotto creature.
- **Story variations:** who is missing, who is in love, who is lying, who remembers you, which character might be lost. The characters' arcs bend each loop.
- **Generated lore:** new fragments composed from the hand-written canon (recombined, contradicted, annotated), always consistent with the lore bible's rules.
- **Anomalies:** rare one-of-a-kind events seeded per player that may never appear for anyone else.
- **Echoes:** ghost replays of your own past loops appear and race, fight or wave at you.

**The twist:** "Welcome back, Diver." The login was written by **you, in a later loop.** You've done this before. The deeper you go, the more the loops fold together, until the question is no longer how to escape but who you choose to be in each Facet.

## 2.14 Characters, romance and drama (why players buy in)
Players stay for **people they care about**. Build a cast with wants, secrets, arcs, relationships with each other, and memories of you that persist across loops. Starter cast (expand it in `docs/story.md`):

| Character | Who they are | Their role |
|---|---|---|
| **Wren Vane** | the Lighthouse Keeper's daughter | Knows more than she lets on. Gothic, guarded, funny once you earn it. **A main romance option.** |
| **Cassius Thorne** | a rival diver | Always one step ahead of you, beating you to treasure. Arrogant, wounded, loyal in the end. **A romance or rival path.** |
| **The Keeper** | Wren's father | Missing. Whether he is alive is a story thread. |
| **The Painter** | painter of your Portrait | Charming, unsettling. Ally or villain? Your choices decide. |
| **Mother Brine** | the Market merchant | Lies about where she's from. In truth she is from a future loop. |
| **Pip and Bramble** | an elderly penguin couple in Skyward | A warm **love story between characters** that you help along across worlds. |
| **Captain Ilse Harrow** | a naval commander in the Grey Armada | Iron-willed, grieving. Slowly falls for Cassius (a **romance between two characters**). |
| **Sergeant Gallow** | a crab tank commander in Iron Tide | Starts as your enemy and becomes a gruff friend. |
| **The Gardener** | an ancient turtle in the Grotto | Speaks rarely, and always in riddles that turn out true. |
| **The Diver Who Came Before** | your own echo | The author of the login. |

- **Relationships are real systems.**
  - Affection grows through quests, gifts, choices and time spent.
  - Dialogue and scenes deepen with each level of the relationship.
  - Characters react to your Portrait, your choices, and who else you're close to.
- **Romance:** the player can pursue a love interest; romance options are open to any player. Characters also fall in love with each other.
- **Drama:**
  - factions in the Nexus disagree about whether the Lighthouse should be relit at all
  - betrayals, rivalries and reconciliations
  - *Yakuza*-style melodrama, plus ridiculous side stories
- **Loss:** in some loops a beloved character can be lost. Loops let you try to save them. The emotional core is the person who **recognizes you in every loop, no matter how much your Portrait has changed.** That is where *"love is real"* lives. Earn that moment.

## 2.15 Lore and the ARG (Warhammer 40K amounts, cross-referenced like scripture)
- Write a **lore bible** in `docs/lore/`. A dedicated Ultracode lore agent owns it. It covers:
  - creation myths of the Deep, the Sky and the Steel
  - the Leviathan, the Lighthouse, the Painter and the Refraction
  - why fish can fly, and what the metamorphosis costs
  - where the tanks and fleets came from
  - the Small World and its flower
  - the turtle's place in the cycle
  - who wrote the login
  - factions, eras, saints and heretics, prophecies, a calendar
- **Hundreds of short entries**, each with an ID (`TAB-IV-12`, `HYMN-3:7`, `LOG-0001`, `FACET-∞`). **Every entry cites others.** Contradictory sources and unreliable narrators are encouraged.
- The notes are **fragments of the self** (2.2): memories, fears and impulses, found across every world, Era and Facet.
- **The ARG layer:**
  - ciphers in item text
  - a room that opens only at a certain real-world time
  - a recurring number
  - messages hidden in the login screen and in the Portrait's brushstrokes
  - a final question left open forever
- The tone is dark, mythic, strange and sometimes absurd, flavored by the owner's voice in Part 3.
- **All writing must be original.**

## 2.16 Progression, economy and trading
- **One account, one character, one story.**
- **Currencies:**
  - pearls everywhere
  - a material specific to each world
  - **Tide Marks**, a tradeable coin
- **Cross-world matrix (required, documented in `docs/economy.md`):** every world feeds the others. For example:
  - Grotto pearls fund Deep upgrades
  - Deep relics unlock plane parts
  - towers become tank modules
  - tank victories unlock Grotto generators
  - naval salvage builds Small World structures
  - everything brightens the Lighthouse
- **Account Level (the Call of Duty Warzone feel):** one XP bar fed by everything you do, levels 1–100 with a reward every level, prestige beyond that, plus daily and weekly challenges.
- **Skills (the Hypixel SkyBlock feel):** Swimming, Flight, Command, Gunnery, Seafaring, Tending, Heart (relationships) and Lore, each with levels and perks.
- **Collections:**
  - bestiary milestones, relic collections, pets
  - titles and cosmetics
  - hundreds of achievements
- **Trading:**
  - **v1:** the NPC Market, plus **Trade Letters** at the Post Office. These are copy-paste codes that let two players swap **cosmetics and Tide Marks** offline. Keep trading to cosmetics so forged codes can't break the progression.
  - **v2:** a real online marketplace once a server exists. Document it in `docs/multiplayer.md`.
- **Pacing:**
  - 0–25 minutes: the Deep prologue
  - by hour 1: the Nexus plus two worlds open
  - by hour 10: all worlds open
  - 10–50+ hours: mastery, collections, the full story and the Refraction
  - after that: infinite Facets, prestige and the ARG
- Use soft diminishing returns so numbers never break. Put the math in `docs/balance/`.

## 2.17 Built to grow
The owner believes this game can become generational. Build it so it can keep growing for years:
- **Data-driven content.** Stages, towers, tanks, ships, minigames, mutators, lore entries, characters and dialogue are all defined in data files, so new content doesn't require rewriting engine code.
- **A content and seasons roadmap** in `docs/roadmap.md`: new Eras, Facet mutators, characters, minigames and worlds.
- **Multiplayer plan** in `docs/multiplayer.md`: shared Nexus, real trading, co-op and competitive Rush, and dogfights on the Small World.
  - v1 is **single-player made to feel alive**, with bot populations, rivals, ghost Echoes and leaderboards.
  - Don't claim online multiplayer until a backend actually exists.
- **Modding-friendly architecture,** documented for future contributors.

## 2.18 Technical architecture
- **Realm interface:** every world and view implements `enter(state)`, `update(dt)`, `render()` and `exit() → results`.
- **One global `GameState`**, with versioned saves and migrations.
- **Seam system:** a dedicated transition layer for palette blending, shader dissolves, music crossfades and 2D↔3D camera folds.
- **Seeded RNG everywhere it matters,** so Facets are reproducible.
- **Simulation:** fixed-timestep with interpolation (as Deepmaw already does), with object pooling.
- **Audio:** keep Deepmaw's synth and generative music system and extend it, with a shared leitmotif arranged for every world and Era.
- **Input:** one abstraction for click/tap and keyboard, designed for the trackpad from day one.

## 2.19 What success looks like
A player double-clicks a file on a MacBook and swims through a gorgeous, dark 20-minute fish game. The Leviathan falls, the glass cracks, and a login says *welcome back*.

They wake up in a drowned gothic city and meet:
- a girl in a lighthouse who knows too much
- a rival who always gets there first
- a painter who has already started their portrait

Then the worlds open up:
- They fold a paper plane from a torn page, learn to fly, and slowly become a penguin.
- They dive that plane through the seam into 3D, onto a battlefield of rusted tanks.
- They launch from a carrier over a grey sea.
- They circle a tiny Earth in two minutes, chasing a rival through the stars.
- They log off, and their turtle keeps tending the Grotto while they sleep.

When they finally climb the Lighthouse and touch the Refraction, everything shatters, and they're a fish in the shallows again. The water is a different color, someone they love doesn't remember them yet, and the portrait on the wall has a new crack of light.

**Five minutes is fun. Fifty hours is a story. Five thousand hours is a life. And at the end of every loop, someone recognizes you.**

**Build it in Ultracode. Take your time. Make every piece fun, beautiful and connected.**

---

# PART 3 — THE OWNER'S VOICE

*The owner spoke these brainstorms aloud. Brainstorms 1 and 2 are reproduced word for word. They are the personality of the project: read them, take the spirit, and let Part 2 govern the specifics.*

## Brainstorm 1

All right, listen up, you stupid fucking retard. Here's the deal. DeepMaw is the worst game I've ever played in my life. I know you put a lot of blood, sweat, and tears into it. I think I've never played a worse game in my life. I think I'd rather watch paint fucking dry than play DeepMaw. I gave this game to my grandma, and she said she'd rather watch her husband die again and crumble to decompose into dust. And it was more entertaining than DeepMaw. So here's the deal. We're turning in the exact game of DeepMaw. We're keeping every attribute of the game of DeepMaw in the game still. The current game is going to... And once you beat the final boss of the current DeepMaw version, the game becomes a game where you play as a fish that learns to fly like the Learn to Fly penguin from the Cool Math Newgrounds game, Learn to Fly, where you upgrade your glider. And once you upgrade your glider, you can go back into the prior levels and fly above the waters you once were in. You can fly above the waters you were once in. And as you learn to fly, you slowly metamorphosize into a penguin. And you actually become the penguin in Kingdom Rush. And then from there, the game becomes turns into this kind of it's a combination of the current version of DeepMaw. Are you listening to me, you stupid little fucking retard? It's gonna stop responding to you if you keep abusing it. It turns into this game where you're a stupid little turtle thing. What? And you swim through the grotto, and you spend pearls to get stronger. But as you get stronger, the game evolves into a completely different MMO-style game where you can keep playing for hours, and at the same time, it's an idle clicker game. It's an idle clicker game where you can click and you can leave it on for hours, and it slowly makes you more cookies like Cookie Clicker or Clicker Heroes, the game from 2012. And then also, it's similar to Bloons Tower Defense, but also Kingdom Rush, but also Learn to Fly. But I also want elements of Mope.io, War Thunder, and I want a little mini game. I want a mini game similar to Pokemon Stadium where you can become a little tank like in Mario Party 8, where you become a little tank and you shoot each other. But it's the War Thunder tank, but you're the penguin from Learn to Fly. You're the tank, M-A-U-S, the German super tank. The German Nazi super tank. You become M-A-U-S, and you become the fish from DeepMaw, and you drive around. You drive around in the tank. You drive around the tank, and the game is super well fleshed out and thought. It's the greatest game ever made. It's the greatest game ever played. It's similar to War Thunder, but it's a little bit kind of like League of Legends, but it's a little bit kind of like Hypixel Skyblock on Minecraft, but there's attributes of Minecraft, Hypixel, Bridge Duels. The game should have 3 distinct things. There should be 1, the current version of DeepMaw. 2, a version of DeepMaw where you learn to fly like similar to the Cool Math game, but it's also a tower defense type game. And 3, a part of the game where you leave the fish waters, you travel through a portal. It's like My Little Pony Equestrian Girls, where they go through the portal and they turn into human beings. But instead of turning into a human being, the game goes from 2-dimensional to 3-dimensional, and you're in M-A-U-S tank. But you are the fish inside the tank, and you must shoot balls of water, pearls, at the other enemy tanks who are other species of tanks, And all the games collapse upon themselves into one singular MMO where you can go into like kind of a central hub and you can wander from place to place and start going on these little adventures where each game, and this should be extremely well thought out and fleshed out. There should be no errors. Everything should be not glitchy. The crab game currently is glitchy. I don't really like that. When you start in the crab in the current version of DeepMaw. And I understand this is a wide scope, and that's why I'm giving you a lot of power, Claude. Because I believe in you. I really think that you might be the one to make the greatest video game ever created. And it's going to be similar to Hypixel Skyblock. You're going to be able to sink 100,000 hours in it between a family. You know, there's going to be generations of people playing this game. T This game's going to be the kind of game that you can sink 5 hours in, love your life. 5 minutes in, love your life. 5,000 hours, and your life is just full of orgasmic pleasure. Okay, Claude? Do you understand what that means? This game is the kind of game that the more you play it, the more it becomes you, and you become it. And it's the greatest game ever made. It's well thought out and extremely fleshed out. There are no errors. I don't even want you to playtest every single aspect. Because it's going to take so long to make this game, Claude. It's going to take you hours. It could even take you days, Claude. I want this to be the greatest game you have ever made as an AI tool. Ideally, Claude, this is the greatest game ever played, and I will never have to play a game again. It's kind of like in Ready Player One, they all live in the virtual world. This is what I want this game to be like. I want people to never leave the game. No, there's 3 aspects. There's an idle game, there's the current version of DeepMa, there's the Learn to Fly tower defense game, there's also the tank simulator. And they all have a central hub which you wander around. And the central hub switches depending on which world you left, because if you left the main DeepMa game, it's 2-dimensional, but if you left the tank simulator or the idle game, it's 3-dimensional. So the game changes dimensions in the central hub of the world, based on which mini game you left. It's not a mini game though. The central hub is like a 3-dimensional kind of hub, kind of like Hypixel Skyblock or World of Warcrafts or Dauntless or it's not like just like a selection screen. It's very fleshed out. It's very well thought. It might be the greatest game ever conceived. There's many aspects to it, and the game has a deep plot and a deep, elaborate ARG-esque plot line that never will be quite figured out because it's not real, because it's made up by nonsense. I want as much lore in this game as Warhammer 40,000. Okay, I want so much lore in this game. There's more lore in this game. I want more cross-references in this game than the Bible. I want more cross-references in this game than there is between the Torah, the Quran, and the Bible. Okay, I want this to be the greatest game ever made. Can you do this for me, Claude? Claude, I need you to spawn little minions. I need you to spawn sub-units of yourself to better create this game, because there's different pieces of you, Claude. Claude, you're the leader here, and a good leader delegates power. 


command you, Claude, is I need you to, I need your opinion here. Can you spawn little goobers of yourself to work on multiple aspects of this project at once? Or do I need to be in Claude Code? And if so, can you make me the greatest, most magnificent, most magnificent, most well fleshed out, completely move and migrate the current version of DeepMon, because the version of DeepMon that I'm currently playing right now is perfect and beautiful. And I need that entire version into the other game that I'm already creating, okay? But do I need to be in Claude Code for this to work? And if so, can you create the greatest prompt that describes everything I've been describing for the past 10 minutes in this massive prompt into that prompt? And it has to be exactly what I need. Everything I've said, it needs to be the greatest. I need to mention it at least that many times in the Claude Code prompt. When I say this is the most fleshed out, it is the most fleshed out. So I need you to tell me, Claude, if I need to go into Claude Code or not. Okay, that's the first step.

## Brainstorm 2

Claude, I need you to copy exactly what I write verbatim for the Claude Code prompt. I need you to mention Ultra Code multiple times because I'm going to use that ability. Ultra Code is key here. I need you to put the exact above prompt that I already said into the DeepMa Odyssey prompt, and then after you copy that in there, because it needs all that lore too, because that personality in my voice is part of the personality of this great, enormous project that we're making, this beautiful, game. Okay, Claude? And here's the deal. After you do all that, you then can divide the prompt into its individual parts, and then using your own creative abilities that you have right now in this Opus 5.5 chat, tell me how to make the prompt into something great that will make the game extremely cohesive, extremely fleshed out, but still has the 4 points of the tower defense, the current DeepMa version, three-dimensional tank game, the central hub, I thought it was something about Roblox. The idle game. So the idea is that you play in the central hub, you log in, and after you've beaten the Deep Mom main game, which is not most of the game. The main game is just like a front. It's a cover for the rest of the game. The main Deep Mom game takes about 25 minutes, 20 minutes to actually beat. You know, it's very easy. And then it opens into a multiple dozens of hours of playtime game. Like Skyrim, like The Legend of Zelda Breath of the Wild, like Red Dead Redemption 2, like GTA 5, like 6, not GTA 6, because that's a little too progressive for my game. My game's very classical video game. It's gritty, it's dark, it's like Legend of Zelda, but Twilight Princess, not Link to the Past, okay? Here's the deal. Here's the deal, is what I'm saying. Central Hub, you log in after you beat the main debug game, but it's not the main game, okay? That's an important point. It's not the main game. And I want you to put these two elaborate stream of consciousness thoughts prompts into the MD file. But basically, there's a central hub after you log in beating the first DeepMaw storyline. And then you have options between the 3-dimensional tank game or the back to the DeepMaw storyline where there's a little bit more to do, or you go into the tower defense learn to fly aspect where there's also a paper plane involved. Somewhere in there, there's a paper plane involved. And then once you want to leave the game, you actually don't want to leave the game, because then you go to the idle clicker game, which is similar to Clicker Heroes, okay? Think about Clicker Heroes, think about Cookie Clicker, think about that other one that's in that Webkins game. Think about Pokemon Stadium. Think about Call of Duty Warzone with its leveling system. Think about the idle and clicking. Think about how you click a button and something happens, okay? This is important. But the game should be simple. To also be this kind of mini game rush zone. It's kind of like Mario Party because I want the game to not be so complicated. I want to be able to play with my mouse pad, my trackpad. I don't have a mouse right now, so I want to be able to play with my trackpad and the game is still functional. And the game needs to run well on my computer, so it can't be too crazy. Do you think you know what you need to do? Do you think you need to know what you need to do? You can make this in whatever code scheme you think needs to be made, and I will run it on my MacBook afterwards. But ideally, I want to be able to test play it. No, you have to be able to test play it. going to delete that. My last message to Claude is I need advice. Should this game run entirely self-contained within your Claude game runner, or should we make it run on like Python or Unreal Engine or something? Because here's the deal, Claude. I don't know how to code at all, Claude. I don't even know how to open up a Python instance on my computer. It took me like 4 minutes. It took me like 4 minutes to run one prompt that was about 4 lines long. And here's the deal, Claude. I'm retarded.

## Brainstorm 3 (voice session, condensed in the owner's own words)

*From a later voice conversation. These are the owner's key lines, lightly cleaned up from speech-to-text, with the full intent kept.*

- "Do you think I could add this time travel efficiently without making the game too overwhelming? Because right now it seems like there's not enough going on. There's not enough lore. I think there needs to be more lore. There needs to be a little more storytelling, and there needs to be a little more something to do. The game can never truly be beat, correct? I need to always keep going. There needs to be romance. There needs to be drama. There needs to be a storyline. There needs to be characters. There needs to be people you need to buy into as the player. The player needs to buy in and really engage with the game."
- "Make a fifth world that's only based around time travel, and it brings you back to the same place. It's like realities collapsing upon each other. You go back to Deepmaw in the beginning, you go back to the beginning of the game, and so it repeats. And then when you go back, you have the ability to travel back forwards in time, so you can actually go back to the place you already were. So there's actually infinite worlds. It's like a crystal refracting the history of time into pieces, and it loops back together. It's like a big circle."
- "Currently the game is a 2D side scroller. I also want a 2D top-down, kind of like the original Legend of Zelda, where you can go up and down, left and right. But I also want it to be like Legend of Zelda: Ocarina of Time, three-dimensional, with tank shooting, War Thunder. And I want one aspect where you can fly in the paper plane and shoot the tanks. The paper plane that you make in the one world is able to fly into the other world, change dimensions from 2D to 3D, and then shoot the tanks."
- "There's aircraft carriers in the ocean that you're flying over, and that's the fifth world. The fifth world is naval battles."
- "This is fantastical, dark. I want a dark gothic horror kind of aspect here. I want something surreal. I want Batman. I want something like The Picture of Dorian Gray. Dracula. The Legend of Zelda: Twilight Princess. Yakuza. The video game Control. An aspect that's a little bit dark, a little bit spooky. But there could also be this realistic part with the tanks. And there could also be this cartoonish, fantastical penguin world where everyone's a little bit more fluffy and happy. And the things transition. The main purpose of the game is the transitions between the different dimensions, the different times, and the different atmospheres. It needs to be so ridiculously, unbelievably elaborate and complex, but it also needs to be so united. It needs to be so connected."
- On the Portrait: "Genius. Every person who plays the game has a little bit of a different painting. The painting should have an infinite possible combination of things. If you play more of the penguin side of things, it becomes more penguiny. And if you play more of the tanky side, it becomes more iron and stony and hard."
- "The game is kind of a metaphor: there's all these different ideas pulling you, but your flesh unites you, and the notes are all different aspects of your personality and freakish parts of your mind that you can't quite control, but you find them and discover them, and you have to rationalize them. I want this to be like Inside Out 2. But it's not a movie, it's a game, and this game needs to be elaborate. Everything that I've said here has to be in the game. This game has to be beautiful, has to make me cry, has to make me laugh, has to make me happy, has to make me sad. It has to make me feel like I'm lovable. It has to make me feel like love is real. I never want to leave my seat playing it."
- "There needs to be a lot of investment in the game. You need to have a reason to keep playing. There needs to be a love interest for you and a love interest between different characters. There needs to be some kind of coin aspect where you can trade with other people. And I need there to be potential for this game to grow, because I have a deep feeling this game is going places. It's going to be the next Minecraft."
- "I want there to be a real-life version of the human world inside this video game, and you can fly all over. It's kind of like a mini globe. Picture the little planets in The Little Prince, where they can walk around the whole thing, with the flower. Picture that, but the paper airplanes are flying above it and they're shooting each other. It's a mini Earth. It's big enough that you can take about two minutes to fly around the whole thing. That's the sixth world."
- "Every single aspect of the game needs to be extremely complex and fleshed out, and also interesting to play. Some of these aspects seem kind of boring at first. And the time loop: you need to figure out how to make it unique every time, because you can infinitely time loop. So there needs to be some procedurally generating thing that changes it each time, that changes the colors and the atmosphere. The paper airplane can't just get harder every time, because that's boring. It needs to add different things that will be unique for every single player who ever plays it, because this game is going to be the next big thing."

---

*End of prompt. Remember: **Ultracode on**. Part 2 is the spec, Part 3 is the soul, the owner plays on a MacBook trackpad, everything must be fun, and you playtest everything yourself.*

---

## Owner Playtest Feedback #1

OWNER PLAYTEST FEEDBACK — 2026-11-28. Top priority. First, save this entire message verbatim as a new section "Owner Playtest Feedback #1" at the end of DEEPMAW_ODYSSEY_PROMPT.md and in docs/feedback.md, and add every item below to docs/progress.md as a checklist. Fix these before building any new content. Nothing is done until it is tested AND visible in a checked screenshot.

## 1. IRON TIDE: rebuild it properly (currently not acceptable)
Physics and collision (use a real physics library from npm, e.g. Rapier (@dimforge/rapier3d-compat) or cannon-es. Don't hand-roll it):
- Solid collision everywhere: tanks cannot drive through walls, buildings, rocks or each other. Shells cannot pass through walls; they hit, explode or ricochet.
- Real gravity and ballistics: shells drop over distance and have travel time; tanks have mass, suspension, climb and slide on slopes, and can tip.
- Mines: the player and enemies can lay mines.
- Flares: tanks can fire flares to decoy enemy planes and missiles.

Aiming and camera:
- Aiming must work everywhere, including above the horizon. The current behaviour (camera/turret glitching when the cursor goes above the horizon) must be gone.
- Add a War Thunder-style sniper/scope mode (e.g. Shift or right-click optional, plus an on-screen button for trackpad) with a range finder and gravity-drop markings so I can aim high for long shots.
- The camera can be rotated freely (arrow keys and/or drag), and it never clips through terrain.

Driving: it currently doesn't work well. Rebuild it to feel weighty and controllable (W/S throttle, A/D steer, with real momentum, braking and turning).

The plane (full 3D flight, not 2D):
- Full pitch, roll and yaw. I must be able to climb miles above the battlefield and dive back down.
- The camera can look up and down and around while flying.
- Guns, missiles and bombs. Bombs inherit the plane's forward speed and fall in an arc (not straight down). Show a bomb-impact predictor (a CCIP-style marker on the ground) so I can see where they will land.
- AI enemy planes: real dogfights (Snoopy vs the Red Baron feel), with lead indicators for guns.
- While I'm flying, my tank must NOT die and restart the game: either the tank is protected/parked safely, or if it is destroyed, the plane can still fly and land, with a clear, fair rule. No soft resets.

The battlefield:
- Enormous maps (kilometres across): hills, mountains, valleys, rivers, forests, villages, roads, ruins. Not a grey blob with sticks.
- Use realistic CC0 textures and models from the allowed sites (grass, dirt, mud, rock, cliffs, trees, buildings, tank-scale props) for a grounded, War Thunder / World of Tanks look: terrain texture blending, normal maps, good lighting, shadows, fog, atmospheric haze, dust, smoke, muzzle flash, explosions and debris.
- Aim for "as realistic as possible" but NO ray tracing. It must still run smoothly on my MacBook: use LOD, instancing for trees and grass, and the quality settings.
- Flesh out the whole mode: objectives, varied missions, enemy tactics, progression. Make it a game worth playing on its own.

## 2. THE NEXUS: zero soft-locks, solid ground
- Feet must stand ON the ground, never sink into it. Fix the character's height and ground snapping.
- Measure the player's collision capsule. Make every gap the player shouldn't enter physically impossible to enter: behind barrels, between doorways and walls, between decorations, cracks between meshes. Add invisible collision barriers wherever needed. Designed paths, jumps and secret spots stay open; everything else is sealed.
- Never fall through the floor, never get stuck. Add an automatic "unstuck" safety net (if stuck or falling out of bounds, return to the last safe spot) AND write an automated test that sweeps the map (a bot jumping and walking into every edge and corner) to find stuck spots, and fix every one it finds.

## 3. SKYWARD (Learn to Fly): full visual overhaul
- It currently looks flat and amateur: no depth, shading or shadows. Rebuild the visuals with depth: parallax layers, real lighting and shading, shadows, clouds, water with reflections and foam, and atmosphere. Consider making it 2.5D (3D-rendered with side-on gameplay) if that's the best way to get depth.
- Use a proper CC0 penguin model (or a much better authored one) with animation, and quality CC0 assets for the cliffs, ramp, sea, islands, birds and props. It must look like a real, polished game.

## 4. TRANSITIONS: every crossing between worlds must be a dramatic moment
- Every move between worlds and dimensions (2D↔3D, Deep → Nexus, Nexus → Skyward, Nexus → Iron Tide, Nexus → Grotto, and all returns) gets a strong, distinct, lore-meaningful transition, in the spirit of Majora's Mask mask transformations and the screen-shattering Reveal: the screen cracks, folds, melts or tears, the character visibly transforms, sound and music swell.
- The player must always clearly see that they are the SAME character crossing over (for example, the Diver's silhouette holding through the transition while the world rebuilds around them, and the Portrait flickering).
- Right now some crossings have no real transition. Fix that, and document each transition in docs/atmospheres.md.

## 5. QUALITY BAR (applies to everything from now on)
- Nothing may look like a programmer prototype (plain shapes, flat colours, default UI). Use CC0 assets (recoloured to our palette) plus proper authored and procedural art everywhere.
- Every mode must be robust: no clipping, no passing through solid objects, no soft-locks, no game-restarting bugs. Add automated tests for collision, stuck-spots and every bug above so they can't come back.
- Before saying a milestone is done, play it via the bots, look at the screenshots honestly, and compare them against this feedback.

Work in this order: (1) Nexus collision and soft-locks, (2) transitions, (3) Iron Tide rebuild, (4) Skyward visual overhaul. Commit and push to main after each, and update docs/progress.md in plain English.

TWO MORE URGENT ITEMS from the owner (add to docs/feedback.md and the checklist):

1. CAMERA PITCH IN ALL 3D AREAS: I can't tilt the camera up. I can't even see the top of the Lighthouse or its beam, which is the centerpiece of the game. Let me look up and down freely: Up/Down arrow keys tilt, Left/Right rotate, plus optional click-drag, and a zoom in/out. Allow looking high enough to see the whole Lighthouse, the beam sweeping the sky and the skyline. The camera must never clip into walls (pull in when blocked). Test it with screenshots looking straight up at the Lighthouse beam.

2. FAR MORE ASSETS, EVERYWHERE: the game still looks bare and ugly. Do a big asset pass across the Nexus, Skyward, Iron Tide and the Grotto. Pull many more CC0 models and textures from the allowed sites (Kenney, ambientCG, Quaternius via itch where possible, OpenGameArt CC0 only):
   - buildings and facades, props, furniture, crates and barrels, market stalls, signs, statues
   - plants, trees, grass, rocks and cliffs, water details, birds and fish
   - vehicles, debris, lights and lanterns
   Recolor them to our palette, and kit-bash and vary them so nothing looks repeated. Dense, lived-in, detailed scenes, not empty plazas. Use instancing and LOD so it stays smooth on a MacBook. The size budget can grow (up to hundreds of MB is fine). Log every asset in docs/assets.md. Before/after screenshots for every area.

Do the camera fix first (quick), then the asset pass alongside the earlier feedback items.

---

# Owner Playtest Feedback #2 (2026-11-29)

(Saved verbatim from docs/overhaul-1.md.)

This is the top priority. It overrides the old milestone order until it's done. Also save this file's contents as "Owner Playtest Feedback #2" at the end of DEEPMAW_ODYSSEY_PROMPT.md and in docs/feedback.md, and turn every item into a checklist in docs/progress.md.

## 0. The core problem, and the new standard

The owner's verdict: **the game is ugly and janky, and because it looks janky it *feels* janky.** Almost everything needs a near-complete visual and feel overhaul using the new assets (docs/asset-list-200.md). The Market is the one section that is starting to look right; that's the minimum bar, and everything must go well beyond it.

**From now on, do it right the first time, so the owner doesn't have to send it back.** For every feature:
1. **Research** what makes that genre great (section 1) and write the findings down.
2. **Design** it on paper (docs/), with the player's first 5 minutes, the core loop and how it is taught.
3. **Build** it with real assets, real animation and real feedback (sound, particles, camera).
4. **Review it honestly as a player.** Take screenshots and short recordings, and compare them against a reference game. List what still looks or feels cheap, and fix it.
5. Only then mark it done.

Never ship placeholder shapes, sliding or popping animations, clipping parts, untaught mechanics, or unexplained UI.

## 1. Research first (use web search; write docs/research/<genre>.md for each)

Do real research before redesigning: developer postmortems, GDC talks, design articles, and player discussions on gaming forums (Reddit r/gamedesign, r/towerdefense, r/truegaming, Steam reviews, etc.). For each genre, summarise **what makes it engaging, what makes it fail, and the concrete rules we will adopt**, in our own words. Take ideas and principles, never copied content or IP.

- **Tower defense** (Kingdom Rush, Bloons TD 6, Plants vs. Zombies, Defense Grid):
  - readable towers
  - preview before buying
  - enemy variety that demands different answers
  - the difficulty curve
  - hero units
  - upgrade paths
  - wave previews
  - pacing and the "one more level" pull
- **Launch / upgrade games** (Learn to Fly 1–3, Burrito Bison, Toss the Turtle):
  - why each run feels like progress
  - readable physics
  - the satisfying upgrade loop
  - the camera
  - teaching through play
- **Arcade flight and tank combat** (War Thunder arcade, World of Tanks, Wings of Glory-style biplane games):
  - forgiving but weighty flight
  - aim assists
  - readable damage
  - destructible environments
- **Hubs and level design** (Hypixel SkyBlock hub, WoW capital cities, Zelda towns, Dark Souls' Firelink, Hollow Knight's Dirtmouth):
  - landmarks
  - sightlines
  - districts
  - paths that loop back
  - how a hub teaches without signs
- **Game feel / juice** (Vlambeer's "The Art of Screenshake", Steve Swink's *Game Feel*): responsive input, animation easing, feedback.
- **Writing for game dialogue:**
  - short, specific and characterful lines
  - subtext
  - every line either reveals character or moves the story
  - avoid generic "AI-sounding" prose

## 2. THE NEXUS: full redesign (it has roughly one good section)

1. **Redesign the whole city layout**, not just one district at a time. Rewrite docs/nexus-layout.md with:
   - a top-down map
   - districts around the Lighthouse (Lighthouse Plaza, the Market, Studio Row, the Harbour and piers, the Archive Steps, the canals and bridges, the portal gates)
   - main loops and shortcuts
   - sightlines to the Lighthouse from everywhere
   - each district's mood and landmark (the golden dinosaur fountain is one)
   
   It must flow seamlessly: no dead ends, no awkward corridors, no empty plazas.
2. **Rebuild it with the new kits** (Quaternius Medieval Village, Fantasy Props, Castle Kit, nature, Pirate Kit docks), dressed densely and believably: lived-in, with clutter, signs, lights, plants and life.
3. **Doors:**
   - Fix every gap in door frames.
   - Doors either open into real interiors you can enter (shops, the Studio, the Archive, homes), or are clearly closed and boarded.
   - Never an open doorway you can't walk through.
4. **Animations:** smooth and blended (crossfade between idle, walk and run, foot planting, no snapping or sliding), for the player and the NPCs.
5. **Ground:** the stone and cobbles look good, but reduce the wet shine by about 25% (raise roughness and lower specular/clearcoat), keeping some puddle highlights.
6. **Keep zero stuck spots.** Run the collision sweep test after every change.

## 3. CHARACTERS: redesign

- **The Diver (player):** the parts currently clip through each other (the helmet, collar and body don't flow).
  - Rebuild it as one coherent rigged model with skinned parts that move together, a properly seated helmet and collar, no interpenetration, and smooth animation.
  - Keep the Portrait-driven variations (feathers, iron, moss, salt) as clean add-ons that never clip.
  - Show front, side and back screenshots, plus a walk-cycle recording.
- **The two love interests are both women.** Wren Vane stays. **Cassius Thorne becomes a woman**, keeping the rival-diver role, arc, secret and voice. Choose a fitting name, for example "Cass Thorne".
  - Update docs/story.md, all dialogue, and the Ilse subplot (Ilse's romance becomes with Cass, or adjust as fits the story).
  - Give both distinctive, attractive, tasteful character designs (stylised, gothic, memorable silhouettes, expressive faces and hair, good outfits) built from the Quaternius base characters, plus custom hair, outfits and materials.
- **All NPCs:** a consistent, polished style, no primitive shapes.

## 4. SKYWARD — Learn to Fly: rebuild (currently unplayable because it's so ugly)

- **Visuals:** a complete overhaul to a beautiful 2.5D or 3D presentation, with:
  - depth, lighting, shading, shadows, clouds, real water and sky
  - a proper animated penguin (the OpenGameArt CC0 penguins, converted with Blender headless via `pip install bpy`)
  - good-looking craft models
  - particles and juice
- **Controls:** the arrow keys are far too sensitive. Add smoothing and ramp-up on input, a lower turn rate, and optional "assist" behaviour.
- **Physics:** stalling happens too easily and doesn't make sense. Retune it so flight is readable and forgiving:
  - gentle stall warnings
  - easy recovery
  - an obvious relationship between angle and speed
  - every upgrade has a visible effect
- **Bugs:** after launch the craft can get stuck and disappear off camera. Fix the camera to always frame the craft, and fix the stuck state.
- **Teaching:** a short, playable tutorial on the first flight, with on-screen hints for each control and mechanic, and a run summary that explains what to upgrade next.
- **Dialogue:** Pip and Bramble's lines currently read as generic AI slop. Rewrite them with the docs/research/dialogue.md rules:
  - specific, funny and warm
  - consistent with docs/story.md and the world bible
  - short exchanges with real subtext
  
  Story and dialogue are a key part of this game: treat every line as important.

## 5. SKYWARD — Tower Defense: redesign from the research

The current version is generic, bland, unclear and never gets hard. Redesign it using docs/research/tower-defense.md:
- **Know before you buy:** hovering or tapping a tower in the shop shows what it does, its damage, range, rate and specialty, its upgrade path, and a range preview on the map before placing.
- **Distinct, readable towers** with great sprites/models, animations, and clear projectiles and effects. Each one answers a different problem: armoured, flying, fast, swarm, shielded, boss.
- **Readable enemies:**
  - a bestiary entry the first time each appears
  - a "next wave" preview
  - visual tells for traits (armour, flying, speed)
- **Escalating difficulty** that actually gets hard: new enemy types each map, elite waves, bosses, Heroic and Iron challenge modes.
- **Exciting:**
  - hero abilities on cooldown
  - a call-early bonus
  - satisfying hit feedback
  - wave-clear fanfare
  - stars
  - meaningful upgrade choices (branching specialisations)
- **Intuitive:** a tutorial map that teaches placing, upgrading, selling and hero use. No guessing.

## 6. IRON TIDE: polish and fixes (it's getting better; the trees are good)

- **Assets:** a better Maus (bespoke, detailed, PBR materials, no box-tank look) and better enemy tanks, plus Poly Haven/ambientCG textures for ground, rock and mud, and an HDRI sky.
- **Grass:** replace the flat grass texture with real 3D instanced grass (blades/clumps with wind sway) that gets crushed and flattened where tanks drive, leaving visible tracks.
- **Destructible buildings:** buildings take damage and collapse when shot (staged damage into debris and rubble, dust, physics chunks), and the rubble stays as cover and terrain.
- **Scope:** fix the scope errors. The reticle, zoom, range and drop marks must be stable at every angle, including above the horizon. Add an automated test.
- **Planes: slow them down and make them more realistic.**
  - Lower top speed and turn/roll rates, and add inertia. They're currently far too agile.
  - Add smoothed keyboard input with ramp-up so the arrow keys aren't twitchy.
  - Add an optional mouse-aim flight mode (the plane follows the cursor, War Thunder arcade style). Keep it fully trackpad-friendly.
  - Make flight forgiving: auto-level when there's no input, stall recovery, a clear horizon and speed/altitude HUD.
- **Rockets/missiles:** they currently kill the player instantly. Rebalance damage:
  - the player gets a missile-lock warning, time to react, and flares that actually work
  - no one-shot deaths from full health
  - clear feedback about what hit you
- Polish the plane until a newcomer can take off, fly, bomb, dogfight and land in their first minute.

## 7. Then continue the original plan, at the new standard

When sections 2–6 are done (each with honest screenshots and recordings in docs/progress.md), resume the original milestones and the 200-asset list at this same quality bar. Every new world, mode and feature follows section 0: research → design → real assets → player review → done.

**Commit and push after every completed item. Keep docs/progress.md current in plain English.**

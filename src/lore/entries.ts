// The lore bible's first fragments. Every entry cites others. Unreliable narrators welcome.
// IDs: TAB (tablets carried by the Deep's relics), HYMN (inscriptions of the Nexus), LOG (the login
// and the Diver Who Came Before), COIN (Mother Brine's coins), GALLERY (the Painter's notes).
// The notes are fragments of the self: memories, fears and impulses. Never say so.

export interface LoreEntry { id: string; title: string; src: string; text: string; cites: string[]; where: string }

export const LORE: LoreEntry[] = [
  // ---- the Deep's tablets: each relic carries one (stage I..VI, relic 1..3) ----
  { id: 'TAB-I-1', title: 'The First Swallow', src: 'tablet, Sunlit Shallows', where: 'relic 1, Sunlit Shallows', cites: ['HYMN-1:1', 'TAB-VI-3'],
    text: 'Before the sea had a bottom, there was one fish and it was hungry. It ate a minnow, and the minnow was a memory of light. It ate a crab, and the crab was a memory of being told no. Every mouthful made it larger and every largeness made it lonelier. (Compare the Lighthouse hymn, which says the opposite, and is lying.)' },
  { id: 'TAB-I-2', title: 'On Crabs', src: 'tablet, Sunlit Shallows', where: 'relic 2, Sunlit Shallows', cites: ['TAB-I-1', 'COIN-∞'],
    text: 'Crabs walk sideways because they are trying not to face what is coming. This is the oldest wisdom in the shallows and also the stupidest. One crab, in the reign of the Fourth Tide, faced forward. He was elected mayor. (See also: the claims of the crab Mortimer, who says this was him.)' },
  { id: 'TAB-I-3', title: 'Snapjaw’s Lament', src: 'tablet, Sunlit Shallows', where: 'relic 3, Sunlit Shallows', cites: ['TAB-II-1', 'HYMN-3:7'],
    text: 'I guarded the shallows with both claws because I only had two things to guard with. Nobody told me the face is the soft part. Nobody tells you anything, in the shallows. You find out when something small and fast arrives and is not afraid of you.' },
  { id: 'TAB-II-1', title: 'The Coral Census', src: 'tablet, Coral Kingdom', where: 'relic 1, Coral Kingdom', cites: ['TAB-I-3', 'ERA-0'],
    text: 'Population of the Coral Kingdom, Year of the Bright Reef: forty thousand anemones, nine hundred polyp-priests, one queen in the burrows. Population, Year of the Dark Reef: unrecorded. The census-taker was eaten mid-count. She was very close to finishing. Her last tally mark is still on the wall, a little longer than the others.' },
  { id: 'TAB-II-2', title: 'The Matriarch’s Burrows', src: 'tablet, Coral Kingdom', where: 'relic 2, Coral Kingdom', cites: ['TAB-II-1', 'GALLERY-2'],
    text: 'She dug five doors into the reef so that no one would ever know which one she would come out of. Then she forgot which one was home. Every lunge since is her checking.' },
  { id: 'TAB-II-3', title: 'Colour', src: 'tablet, Coral Kingdom', where: 'relic 3, Coral Kingdom', cites: ['HYMN-1:2', 'TAB-IV-1'],
    text: 'The Kingdom kept its colours in a vault, the way other kingdoms keep gold. When the light above failed, they took them out one by one and spent them. The pinks went first. The blues last. Somewhere below there is a vault with a single grey in it, saved for an emergency.' },
  { id: 'TAB-III-1', title: 'The Cathedral Without a Roof', src: 'tablet, Kelp Cathedral', where: 'relic 1, Kelp Cathedral', cites: ['HYMN-3:7', 'TAB-III-3'],
    text: 'The kelp grows toward a light that is not there anymore. The priests of the Cathedral say it remembers. The heretics say it is guessing. Both groups agree that it is beautiful and that the currents are trying to kill everyone.' },
  { id: 'TAB-III-2', title: 'Psalm of the Current', src: 'tablet, Kelp Cathedral', where: 'relic 2, Kelp Cathedral', cites: ['TAB-III-1'],
    text: 'Hold your rudder against what pushes. / Not because you will win, / but because the pushing / should have to work for it.' },
  { id: 'TAB-III-3', title: 'The Wyrm’s Confession', src: 'tablet, Kelp Cathedral', where: 'relic 3, Kelp Cathedral', cites: ['TAB-III-1', 'LOG-0003'],
    text: 'I was a strand of kelp that wanted to move. I prayed for it every tide. The prayer was answered in the worst way prayers are answered: exactly. Now I cannot stop moving. I charge the walls so that something, for a moment, will hold still.' },
  { id: 'TAB-IV-1', title: 'Where the Sunlight Gives Up', src: 'tablet, Twilight Drop', where: 'relic 1, Twilight Drop', cites: ['TAB-II-3', 'HYMN-1:1'],
    text: 'There is a depth at which the sunlight, having come so far, simply stops. It does not fade. It gives up, all at once, like a person sitting down in the snow. The lanternfish were born there, from the light’s last thought, which was: someone should keep going.' },
  { id: 'TAB-IV-2', title: 'The Pale Mother’s Arms', src: 'tablet, Twilight Drop', where: 'relic 2, Twilight Drop', cites: ['TAB-IV-1', 'TAB-V-2'],
    text: 'Eight arms, and she held on to everything with all of them. Her children grew up and swam away and she held on to the water where they had been. Grabbing is a kind of grief. Sever two of anything and she will let go of the rest, briefly, to look at what she lost.' },
  { id: 'TAB-IV-3', title: 'Ink', src: 'tablet, Twilight Drop', where: 'relic 3, Twilight Drop', cites: ['GALLERY-1', 'TAB-IV-2'],
    text: 'Squid ink and painter’s ink are the same ink. One is used to hide. One is used to show. The difference is which way you are facing when you spill it.' },
  { id: 'TAB-V-1', title: 'Total Dark', src: 'tablet, Midnight Hollow', where: 'relic 1, Midnight Hollow', cites: ['TAB-V-3', 'HYMN-3:7'],
    text: 'In total dark you learn the only rule: every light is either food or a mouth. You learn to love some lights anyway. That is the second rule, and nobody teaches it. You have to come up with it on your own, alone, down there.' },
  { id: 'TAB-V-2', title: 'The Gulper King', src: 'tablet, Midnight Hollow', where: 'relic 2, Midnight Hollow', cites: ['TAB-I-1'],
    text: 'The Gulper King has a mouth bigger than his body. This is a common condition among kings.' },
  { id: 'TAB-V-3', title: 'The Light That Lies', src: 'tablet, Midnight Hollow', where: 'relic 3, Midnight Hollow', cites: ['LOG-0001', 'TAB-V-1'],
    text: 'Three lights hung in the Hollow and only one was the Lurker’s. The others were what it had learned you wanted to see. Note, scratched beneath in a newer hand: “Don’t trust the light at the bottom. — D.”' },
  { id: 'TAB-VI-1', title: 'The Ancient Deep', src: 'tablet, the Ancient Deep', where: 'relic 1, the Ancient Deep', cites: ['ERA-0', 'HYMN-1:1'],
    text: 'There were pillars here before there was water. Someone carved them and someone drowned them and someone, a long time after, swam between them and thought: this was a city. It was. It was the same city. Look up.' },
  { id: 'TAB-VI-2', title: 'First and Last', src: 'tablet, the Ancient Deep', where: 'relic 2, the Ancient Deep', cites: ['TAB-I-1', 'LOG-0002'],
    text: 'The Leviathan was the first fish, grown so large it became the bottom of the sea. Everything that has ever swum swam on its back. When it dies the sea will have no floor, and you will fall through into the room behind the water. (Annotation, in the Lighthouse ledger: “It dies every time. The room is always there.”)' },
  { id: 'TAB-VI-3', title: 'The Glass', src: 'tablet, the Ancient Deep', where: 'relic 3, the Ancient Deep', cites: ['LOG-0002', 'TAB-I-1'],
    text: 'The sea is a pane of glass and the world is the room on the other side, and the fish swim up against it all their lives without knowing. Some of them, at the very end, see a face looking back. The face is wearing a helmet. The face is theirs.' },

  // ---- the Nexus ----
  { id: 'HYMN-1:1', title: 'Lamplighters’ Hymn, verse 1', src: 'carved over the Studio door', where: 'meeting the Painter', cites: ['TAB-I-1', 'HYMN-1:2'],
    text: 'Fourteen lamps for fourteen hours / of a night that does not end. / Light them, keeper, with the light / of everything you’ve been.' },
  { id: 'HYMN-1:2', title: 'Lamplighters’ Hymn, verse 2', src: 'carved on the first lamp', where: 'lighting the first lamp', cites: ['HYMN-1:1', 'TAB-II-3'],
    text: 'Twelve we light with what we gather, / one we light with what we lose, / one is lit by someone else. / (You do not get to choose.)' },
  { id: 'HYMN-3:7', title: 'The Tidebound Creed', src: 'chalked on the seawall', where: 'the seawall plaque', cites: ['HYMN-1:2', 'TAB-III-1'],
    text: 'THE LIGHT IS WHAT KEEPS US DROWNED. LET IT GO OUT AND THE SEA WILL GO HOME. (Underneath, smaller: the sea is home. — a Lamplighter)' },
  { id: 'ERA-0', title: 'The Plaque on the Steps', src: 'brass plaque, the Drowned Steps', where: 'the plaque on the Steps', cites: ['TAB-VI-1', 'TAB-II-1'],
    text: 'THESE STEPS ONCE LED DOWN TO THE HARBOUR. THEY NOW LEAD DOWN TO THE HARBOUR. THE HARBOUR HAS CHANGED. — Civic Society of the Nexus, Year of the Bright Reef' },
  { id: 'LOG-0001', title: 'Note on the Steps', src: 'a note, signed D.', where: 'the note on the Steps', cites: ['LOG-0002', 'TAB-V-3'],
    text: 'You made it. Good. Don’t tell her you remember. You won’t, anyway. Light the lamps. Let them paint you. Don’t climb to the top until you know who you want to be. — D.' },
  { id: 'LOG-0002', title: 'Session Log 0001', src: 'the login screen', where: 'the Reveal', cites: ['LOG-0001', 'TAB-VI-3'],
    text: 'CONNECTION LOST. CONNECTION RESTORED. WELCOME BACK, DIVER. SESSION 0001 RESTORED. LAST LOGIN: SESSION 0000 — [DATE CORRUPTED]. (Why is it 0001 and not 0000? Who logged in at 0000?)' },
  { id: 'LOG-0003', title: 'The Keeper’s Logbook, a loose page', src: 'found in the lamp room', where: 'lighting the first lamp', cites: ['HYMN-1:2', 'TAB-III-3'],
    text: 'Lamp one relit by a diver from below. Wren says it’s the first time. It isn’t. I have written this sentence before, in this handwriting, on this page. I am going up the stairs tonight to find out how many times. If I am not back by the fourteenth hour, tell her I — (the rest is water damage)' },
  { id: 'COIN-∞', title: 'A Tide Mark from the Future', src: 'Mother Brine’s coin', where: 'Mother Brine’s gift', cites: ['TAB-I-2', 'LOG-0002'],
    text: 'Obverse: the Lighthouse, all fourteen lamps lit. Reverse: a crab, facing forward. The year is stamped very clearly and you cannot read it, the way you cannot read clocks in dreams.' },
  { id: 'GALLERY-1', title: 'Painter’s Notebook: on Faces', src: 'the Studio', where: 'the Studio, after your sitting', cites: ['TAB-IV-3', 'GALLERY-2'],
    text: 'A face is a place where all the weather of a life comes to the surface. I do not paint faces. I paint the weather. Diver’s weather is changeable, with a chance of everything.' },
  { id: 'GALLERY-2', title: 'Painter’s Notebook: on Finishing', src: 'the Studio', where: 'the Studio, a second visit', cites: ['GALLERY-1', 'TAB-II-2'],
    text: 'Every painter knows the terror of the last brushstroke. After it, the thing is only itself forever. I have never finished a portrait. I have been told this is a character flaw. I have been told this by people whose portraits are finished, and look at them.' },

  // ---- Skyward ----
  { id: 'PAGE-1', title: 'The First Page', src: 'the torn page, read against the sun', where: 'reading the page before you fold it', cites: ['TAB-VI-3', 'SKY-2', 'LOG-0001'],
    text: '\u2026and the fish who learned to fly forgot how to swim, and did not mind, until \u2014 (torn). The paper is older than the Nexus. The handwriting is yours. The other side is blank, which means somewhere there is a second page with the rest of the sentence on it, and someone has it.' },
  { id: 'SKY-1', title: 'The Nesting Song', src: 'sung by the penguins of the nests', where: 'saving Puffin Point', cites: ['SKY-2', 'HYMN-1:1'],
    text: 'Up is good and up is bright / and nothing ever falls at night / and if it falls it falls in fun / and lands, and laughs, and everyone / is happy. Happy. Everyone. (Every verse ends with \u201ceveryone\u201d. There are four hundred verses. Nobody has ever been allowed to sing a sad one.)' },
  { id: 'SKY-2', title: 'On Metamorphosis', src: 'Bramble, remembering', where: 'becoming a penguin', cites: ['PAGE-1', 'TAB-I-1', 'SKY-1'],
    text: 'Every penguin in the nests was something else once. A fish, mostly. You stay up here long enough and the sky grows feathers on you. Nobody minds. That is what worries me, dear. Nobody minds anything up here. Somebody ought to.' },
  { id: 'SKY-3', title: 'Cassius\u2019s Plane', src: 'scratched on the wing of a silver paper plane', where: 'beating Cassius in the race', cites: ['PAGE-1', 'LOG-0001'],
    text: 'The wing is folded from a torn page. The handwriting on it is yours. He says he found it first. He says it is older than yours. Hold the two planes edge to edge and the tear lines match.' },
  { id: 'LOG-0004', title: 'The Keeper\u2019s Logbook, a second page', src: 'found in the lamp room', where: 'lighting the second lamp', cites: ['LOG-0003', 'SKY-1'],
    text: 'Went up the Sky Stair today. The sky up there is too happy. I asked a penguin when it last rained and she laughed for a very long time and then stopped all at once. Who is keeping it that way? And what are they keeping out?' },
];

export const LORE_BY_ID: Record<string, LoreEntry> = Object.fromEntries(LORE.map((e) => [e.id, e]));
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
/** The tablet carried by relic k (0..2) of Deep stage si (0..5). */
export const relicLoreId = (si: number, k: number) => `TAB-${ROMAN[si]}-${k + 1}`;

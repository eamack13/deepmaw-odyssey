// The Stacks: loose pages (docs/lore/README.md is the bible they keep to). Each world has its own shelf, and one page turns up for
// every few minutes you spend there (src/systems/pages.ts). Short; every one cites another; they needn't agree. Never explained.
import type { LoreEntry } from './entries';
import type { WorldId } from '../state/gamestate';

type Row = [id: string, title: string, src: string, cites: string, text: string];
const SHELF: Partial<Record<WorldId, Row[]>> = {
  deep: [
    ['MYTH-1', 'How the Deep Was Made', 'told by eels', 'TAB-I-1 MYTH-2', 'First there was a hole. It was lonely, so it asked for something to be the hole of. The sea was the first thing to say yes. It’s been regretting it, on and off, twice a day.'],
    ['MYTH-2', 'How the Deep Was Made (Corrected)', 'told by crabs', 'MYTH-1 TAB-I-2', 'There was no hole. There was a perfectly good floor, and somebody left the sea on it, and it went through. We’re not saying who. We’re saying that eels weren’t there and we were.'],
    ['MYTH-3', 'The First Bargain', 'tablet, chipped', 'SKY-4 MYTH-6', 'A fish swam up until there wasn’t any more water, and knocked. The sky opened a little way and said: what have you got? The fish said: I can remember all of the sea. The sky said: that’ll do.'],
    ['MYTH-4', 'What the Leviathan Dreamed', 'tablet, very large', 'BUOY-VI PRO-3', 'It dreamed that it was small, and somebody was kind to it. It’s been turning over ever since, trying to get back to that side of the pillow. When the sea tilts, that’s all it is. Let it sleep.'],
    ['MYTH-5', 'Why the Sea Is Salt', 'two hands, arguing', 'TAB-IV-2 TIDE-1', 'Because of everybody who’s ever stood next to it. (No. Because of the salt.) (Where did the salt come from?) (Oh. Oh, no.)'],
    ['MYTH-6', 'What It Costs', 'tablet, feathers in the wax', 'MYTH-3 SKY-4', 'To be a bird: one gill, both fins, the taste of salt. To be a fish again: the bird. Nobody’s ever been told the price beforehand. Nobody’s ever asked for their money back. They do sometimes stand near water, though, and look as if they’d come into a room and forgotten why.'],
    ['PRO-1', 'First Prophecy of the Anglerfish', 'scratched in the dark', 'TAB-V-1 PRO-2', 'A small thing will come down with a light on it that isn’t bait. We will not know what to do about this. We will do what we always do. It’ll be a shame.'],
    ['PRO-2', 'Second Prophecy of the Anglerfish', 'scratched underneath', 'PRO-1 TAB-V-3', 'It came. We did. It was.'],
    ['PRO-3', 'The Sleeper’s Clause', 'tablet, the Ancient Deep', 'MYTH-4 TAB-VI-1', 'It will wake when nobody needs it to be asleep. There’s a list of people who need it to be asleep. It’s got everyone on it. One of the names is written very small, as if it was hoping not to be a bother.'],
    ['HER-1', 'The Heresy of the Second Fish', 'a banned psalm', 'TAB-I-1 LOG-0003', 'They teach that there was one fish. There were two. The other one was the one it was telling the story to. It’s in every line, if you look: somebody’s listening.'],
    ['HER-2', 'The Heresy of the Shallow End', 'a pamphlet, soggy', 'TAB-III-1 HER-1', 'That one may simply go back up. That there’s no shame in it. That the Deep keeps nobody, and never has, and only looks a bit hurt. The Cathedral burned four copies of this and a duck.'],
    ['SURV-1', 'A Diver’s Rule', 'inside a dropped glove', 'TAB-V-1 LOG-0003', 'Up slower than your bubbles. Down slower than your nerve. If you see yourself coming the other way, keep left. — D.'],
    ['SURV-2', 'What’s in the Pockets', 'a drowned coat', 'SURV-1 KEY-ALL', 'One key. One ticket, for a cloakroom, numbered 14. Half a bun. A note in your own handwriting that says: don’t eat the bun. The half that’s left is the half with the note in it.'],
    ['SURV-3', 'On Pressure', 'tablet, bent', 'TAB-VI-1 SURV-1', 'At one fathom it’s a hand on your shoulder. At forty it’s a crowd. At four hundred it’s one person again, very close, who’s waited a long time and only wants you to say something first.'],
    ['CENSUS-1', 'The Other Census', 'tablet, small neat tallies', 'TAB-II-1 KEEP-2', 'Counted, on the way down: four hundred and six windows with somebody in. Counted, on the way back up: four hundred and six, and me. I’ve put it as four hundred and six. I don’t want to make a fuss.'],
  ],
  nexus: [
    ['CAL-1', 'The Calendar of Vey: First Month', 'nailed up in the Wick Hall', 'WICK-1 CAL-14', 'FIRSTLIGHT. Thirty days. Nothing’s gone wrong yet. Traditional gift: a wick. Traditional weather: rain. It’s unlucky to say “here we go again,” and everybody does.'],
    ['CAL-3', 'Third Month', 'the same calendar', 'CAL-1 MARKET-1', 'THE MONTH OF OWING. Twenty-nine days. All debts are due, but nobody’s in. The Bureau is closed, for joy.'],
    ['CAL-5', 'Fifth Month', 'the same calendar', 'CAL-3 COIN-∞', 'CRAB’S HOLIDAY. Eleven days, taken sideways. It starts on a different date each year so as not to be caught.'],
    ['CAL-7', 'Seventh Month', 'the same calendar', 'CAL-5 TIDE-1', 'LOW WATER. On the seventh night you may see a roof that isn’t there. It’s polite to wave. It’s more polite not to say who waved back.'],
    ['CAL-9', 'Ninth Month', 'the same calendar', 'CAL-7 ROOF-1', 'RETURNS. People bring back what they borrowed. Every year somebody brings back a ladder. Every year nobody lent one.'],
    ['CAL-11', 'Eleventh Month', 'the same calendar', 'CAL-9 HYMN-10:1', 'GLASS. Too cold to say anything important out of doors. The words fall down. Children collect them, and in spring there’s a good deal of trouble.'],
    ['CAL-13', 'Thirteenth Month', 'the same calendar', 'CAL-11 LATE-1', 'ALMOST. The longest one. It feels as if somebody’s just about to come in. Keep a chair clear.'],
    ['CAL-14', 'Fourteenth Month', 'the back of the same calendar', 'CAL-13 CAL-1', 'There’s a page for it. It’s blank. It’s got a good picture, though: a door, with light coming under. Whoever hung this has turned it to face the wall, gently, as you’d turn a sleeper.'],
    ['SAINT-1', 'Saint Odile of the Queue', 'a candle-end, Lantern Court', 'FORM-14 SAINT-2', 'Patron of waiting. She stood in line at the Bureau for forty years and was then told that it was the wrong line. She said, “I know. I liked the people.” They’ve named the line after her. It hasn’t moved.'],
    ['SAINT-2', 'Saint Barnaby Unpunctual', 'a medal, worn smooth', 'SAINT-1 LATE-1', 'Was late for his own martyrdom, and so wasn’t. His feast is the day after whenever you remembered it.'],
    ['SAINT-3', 'Saint Hesper of the Small Repair', 'inside a mended lantern', 'KEEP-1 HYMN-1:1', 'She never built anything. She went round after the builders with a bit of wire. When she died the whole city was found to be held together with bits of wire. Do not pull the wire.'],
    ['SAINT-4', 'The Unnamed Saint', 'an empty niche', 'NICHE-1 SAINT-3', 'There’s a plinth, and a pair of stone boots on it, and wet footprints leading away. People leave fish. The fish are gone by morning. The Bureau of Saints lists the vacancy as “ongoing.”'],
    ['BUR-1', 'Form 2: Application for Form 1', 'the Bureau of Arrivals', 'FORM-14 BUR-2', 'To be completed before Form 1. If you haven’t got Form 1, state why, on Form 1. This form will be returned to you unread as proof that it was received.'],
    ['BUR-2', 'Memorandum on Chairs', 'the Bureau, pinned', 'BUR-1 SAINT-1', 'It’s come to our attention that visitors have been sitting in the chairs. The chairs are for people who’re waiting. People who’re sitting are clearly comfortable, and may go home.'],
    ['BUR-3', 'The Clerk’s Letter to His Mother', 'never posted', 'BUR-2 HARBOUR-1', '“I’m doing very well. I have a window. Nobody has ever come to it. Today I could see somebody a long way off, in a round helmet, and I sharpened all of my pencils. They went to window eleven.”'],
    ['BUR-4', 'Lost Property, Shelf 14', 'an inventory', 'BUR-3 KEY-ALL', 'One umbrella, open. One afternoon. A left turn. Somebody’s good name. The word that was on the tip of your tongue. A diver’s helmet (claimed) (claimed) (claimed).'],
    ['BUR-5', 'Notice Regarding This Notice', 'the Bureau, everywhere', 'BUR-4 BUR-1', 'This notice replaces the last notice, which said that there would be no more notices. We apologise for any peace it may have caused.'],
    ['PAINT-1', 'The Painter’s Receipts', 'a drawer in the Studio', 'GALLERY-1 PAINT-2', 'Blue: nine tubes. White: none, one uses the bit that’s left. Red: one, on account, for somebody’s scarf. Mirrors: returned. Mirrors: returned. Mirrors: please stop sending these.'],
    ['PAINT-2', 'Advice to a Pupil', 'on the back of a hand (painted)', 'PAINT-1 SKETCH-1', 'Never begin with the eyes, darling. They’ll watch you do the rest. (I once did the eyes first. We’ve been together for thirty years. I’ve never dared to do the mouth.)'],
    ['LAMP-1', 'Lamplighters’ Oath', 'the Wick Hall, over the door', 'HYMN-1:1 TIDE-1', 'I’ll light it if it’s dark. I’ll light it if it isn’t. I’ll not ask who it’s for. If I’m asked, I’ll say: whoever’s last. If I’m last I’ll leave it on.'],
    ['BRINE-2', 'Brine’s Terms of Business', 'under the counter', 'MARKET-1 COIN-∞', '1. No credit. 2. All right. 3. You’ll break it. 4. I’ve got you another. 5. I knew you when you were taller. 6. Nobody touches the crab.'],
    ['MORT-1', 'Mortimer’s Manifesto', 'a very low poster', 'TAB-I-2 FOUNTAIN-1', 'FORWARD! (Drawing of a crab, side on.) Longer tides. Softer rocks. An enquiry into gulls. Everybody will be listened to, one claw at a time. I’ve been mayor before and I’d know what to do differently, which is nothing.'],
  ],
  skyward: [
    ['WING-1', 'The Order of the Feather', 'a hatch in the Hangar', 'SKY-4 WING-2', 'We hold that wings are given, not grown; that whoever gives them can be written to; and that the address is on the underside of clouds. We’ve got very good at flying upside down. We’ve got less good at landing.'],
    ['WING-2', 'What the Order Read', 'pencilled on a cloud chart', 'WING-1 PAGE-1', 'It took nine years to get under the right cloud. It says THIS WAY UP. There’s an arrow. The arrow’s pointing at whoever’s reading it.'],
    ['WING-3', 'A List of Things That Can Fly', 'the Nest schoolroom', 'TAB-I-2 SKY-4', 'Birds. Fish (one). Kites. Rumours. Time, but only if you’re enjoying it. Bees, though they’ve been told. Bramble’s hat. Pip says that anything can, once.'],
    ['WING-4', 'Pip’s Rivet Song', 'hummed, written down by an egg', 'SKY-3 WING-3', 'One for the wing and one for the seam / one for the girl on the other end of the beam / fifty-eight, fifty-nine, and I’ll tell you what: / I’d count them again. I’d count the lot.'],
    ['WING-5', 'Weather for Tomorrow', 'chalked at the launch site', 'BUOY-III WING-2', 'Wind: yes. Visibility: as far as you’d want. Chance of rain: it’s been spoken to. Falling: some, later.'],
    ['WING-6', 'The Sky’s Side of It', 'a very faint page', 'MYTH-3 WING-1', 'I didn’t ask for the sea. I only said what have you got. They all give me something, and I’ve nowhere to put it. If you’re passing, would you take some of it back? It’s in the big one, on the left. It’s mostly names.'],
    ['GULL-1', 'Minutes of the Gulls', 'dropped from a height', 'MORT-1 WING-5', 'Present: everybody. Apologies: none, ever. Motion: that it’s ours. Carried. Motion: that that’s ours. Carried. A chip was seen. The meeting closed.'],
    ['EGG-1', 'An Egg’s Diary', 'very small writing', 'SKY-1 SKY-5', 'Day 1: dark. Day 2: dark. Day 3: somebody’s sitting on me and telling me about an island. Day 4: I’ve decided to be a pilot. Day 5: loud. Somebody with a round head is shouting “NOT THIS ONE.” I like them.'],
  ],
  irontide: [
    ['STEEL-1', 'Where the Tanks Came From', 'a mess-hall story', 'DREAM-4 STEEL-2', 'There was a shellfish who was hurt, once, and made his shell thicker. And then he was hurt again. Look, you can see where this is going. It’s got a turret on it.'],
    ['STEEL-2', 'Where the Tanks Came From (Official)', 'the Quartermaster', 'STEEL-1 IRON-2', 'Stores.'],
    ['STEEL-3', 'Column Standing Orders', 'painted on a door', 'IRON-3 STEEL-2', '1. If it moves, salute it. 2. If it doesn’t, paint it. 3. If it’s been painted, and it’s moved, fetch the Sergeant. 4. The Sergeant’s been painted.'],
    ['STEEL-4', 'A Field in Kelpford', 'cut into a gatepost', 'IRON-2 STEEL-5', 'Took it Monday. Lost it Tuesday. Took it Wednesday. Farmer came out Thursday and asked if we’d mind the gate. We said sorry. We’ve minded the gate.'],
    ['STEEL-5', 'The Goat of Kelpford', 'eleven signed statements', 'STEEL-4 ARM-LOG-05', 'All agree on the horns. Six say that it was at the bridge at noon. Five say the mill, at noon. It ate the map. It’s believed to be the only party who knows where the front is.'],
    ['STEEL-6', 'Letter Home, Censored', 'found in a boot', 'STEEL-3 LTR-01', '“Dear Mum, I’m at ■■■■■■ and it’s very ■■■■. The food’s ■■■■■■. I miss the ■■■.” On the back the censor has written: “He misses the dog. I thought you’d want to know. I miss mine.”'],
    ['STEEL-7', 'On the Ghost Column', 'whispered, then typed', 'ERA-0 STEEL-1', 'They come over the hill at dusk with no lamps. They’re your own numbers. You wave, and one of them waves back. You think: that’s how I wave.'],
    ['STEEL-8', 'What the War’s About', 'a schoolbook', 'STEEL-4 PRO-3', 'Pages 1 to 40 have been torn out. Page 41 begins, “and that’s why.” Somebody’s underlined it.'],
    ['SOUP-1', 'Mrs. Gallow’s Soup', 'a card, much stained', 'IRON-2 SAINT-3', 'Salt. Stir. Taste. If there’s only you, make it for two anyway, and shout. Somebody’ll come. In sixty years, somebody’s always come.'],
    ['STEEL-9', 'Last Will of a Turret', 'chalk, inside', 'IRON-1 STEEL-7', 'To the crabs in the next field: the view. To whoever tows me: sorry. To the lad who called me “old girl”: that was very nice. I didn’t say so. I went “clank.” I hoped you’d know.'],
  ],
  grotto: [
    ['MOSS-1', 'The Turtle’s Place in It', 'grown, not written', 'GARDEN-1 MOSS-2', 'Something has to stay where it is, so that everything else can tell that it’s moved.'],
    ['MOSS-2', 'How Old Is the Gardener', 'asked by children, answered by moss', 'MOSS-1 CAL-14', 'Older than the pond. Younger than the drip. He was here before the question. He’ll be here when you’ve gone to find a pencil.'],
    ['MOSS-3', 'Instructions for a Seed', 'on a packet with nothing in it', 'MOSS-1 GARDEN-1', 'Put it in the dark. Tell it something true. Go away. That’s the hard bit. Most people dig it up to see if it liked them.'],
    ['MOSS-4', 'The Glowworm’s Complaint', 'in light, on a wall', 'HYMN-1:1 MOSS-2', 'Everybody says how restful. I’m working.'],
    ['MOSS-5', 'What the Drip Says', 'a very patient transcript', 'MOSS-2 DREAM-8', 'In. In. In. In. In. In. In. In. In. In. In. In. In. (pause) Come in.'],
    ['MOSS-6', 'A Fish’s Complaint About You', 'bubbles, translated', 'MOSS-4 LOG-0003', 'You go to sleep in the good chair. You talk. You said a name four times, and then you said sorry to it. We’ve voted, and you can stay.'],
    ['DREAM-9', 'Dream: the Fourteenth Chair', 'while you slept', 'MOSS-5 ROOM-1', 'A long room, and chairs along one side. You’re in one. You’ve a ticket. They call the number before yours. They call it again. Everybody in the room is looking at you as if you ought to help.'],
    ['DREAM-10', 'Dream: Somebody Else’s', 'while you slept', 'DREAM-9 SOUP-1', 'This one isn’t yours. It’s about a goat. You enjoy it very much. In the morning there’s a small apology on the mat, and a hoofprint.'],
  ],
  armada: [
    ['FLT-1', 'Where the Fleets Came From', 'the wardroom, late', 'ARM-LOG-01 FLT-2', 'A boat was afraid of the dark, and asked another boat to come and stand next to it. That’s all a fleet is. The guns are for afterwards, when they were both afraid.'],
    ['FLT-2', 'The Ship’s Cat’s Log', 'a pawprint, dated', 'FLT-1 ARM-LOG-02', '0400: awake. 0401: they’re awake. 0600: sea still there; have looked at it. 1200: slept on the chart of where we’re going. We’re now going to where I was lying.'],
    ['FLT-3', 'Flags and Their Meanings', 'the signal locker', 'ARM-SIG-41 SML-5', 'Red: danger. Yellow: sickness. Blue: I’m going. White: I’m tired of this. A picture of a door: we don’t know. We’ve only the one. It was in the locker when the ship was new.'],
    ['FLT-4', 'The Fog’s Statement', 'condensed on a window', 'BRINE-7 FLT-1', 'I never hid anybody. I stood in front of them. There’s a difference. If you’d walked up to me, and said please, I’d have been a nice morning.'],
    ['FLT-5', 'Things Not to Whistle at Sea', 'the bosun', 'FLT-4 HYMN-5:1', 'A wind. A hymn. Anything the wreck knows the second verse to.'],
    ['FLT-6', 'Burial of a Kettle', 'the log of a supply boat', 'ARM-LOG-07 ARM-LOG-02', 'We had words said over it. It’d done eleven years. It whistled once on the way down. The cook’s taken it hard.'],
    ['FLT-7', 'Rook’s Fourth Decoration', 'an engraved box, empty', 'WAR-ROOK-1 STEEL-8', 'For Conspicuous Weather. The medal itself has been entered as “drizzle.”'],
    ['FLT-8', 'Bottle, With Message', 'found eleven times', 'FLT-3 LTR-01', '“If you’re reading this, I’m on the island. It’s all right. There’s a tree. Don’t come and get me: come and stay.” There’s no position. There’s a thumbprint, and it’s yours.'],
  ],
  smallworld: [
    ['PET-1', 'The Flower’s Place in It', 'on a leaf, from the inside', 'SML-1 PET-2', 'I didn’t come here. There was only a here because I’d come. I don’t like to go on about it.'],
    ['PET-2', 'Aster’s Rules for the Hill', 'a slate', 'PET-1 SML-2', 'Water at six. No shouting downhill: it comes round behind you. If the sun sets and you weren’t ready, move your chair.'],
    ['PET-3', 'Astronomical Note', 'the back of a seed packet', 'SML-4 PET-2', 'There’s a planet behind us that’s exactly the same size, and always has been, and always turns away just as I look. I’ve left a cup out for it.'],
    ['PET-4', 'The Smallest War', 'the Lamp City Gazette', 'STEEL-8 SML-2', 'Broke out at the pump, a little after nine. Four hundred and three against three. By ten nobody could remember which were the three. There was cake. It’s been declared a draw, and a holiday.'],
    ['PET-5', 'How to Say Goodbye on a Round Thing', 'a well, echoing', 'PET-2 LTR-W', 'Walk away. Don’t look back. In about an hour you’ll be here again. Say: oh, hello.'],
    ['PET-6', 'The Moths’ Defence', 'eaten into a letter', 'LTR-01 PET-3', 'We only ever eat what nobody’s going to send. We’ve had some lovely ones. We’ve had whole marriages. We cry, you know. It’s just that you can’t hear it, at that size.'],
  ],
  refraction: [
    ['FACET-1', 'On the Number of Facets', 'the Glasswrights’ hall', 'GLASS-3 FACET-2', 'If you cut a stone with fourteen sides you can stand it on thirteen of them.'],
    ['FACET-2', 'Same Subject, Later Hand', 'the margin', 'FACET-1 REF-1', 'You can stand it on the other one as well. But you’ve got to hold it. You’ve got to go on holding it.'],
    ['FACET-3', 'What Was Lost in the Last Turn', 'the Tidebound’s list, copied', 'REF-2 FACET-2', 'One street. Two bells. A kind of blue. The other word for “home.” Mr. Tull, who sold string. A joke; everybody can remember laughing at it.'],
    ['FACET-4', 'What Was Found', 'the same list, turned over', 'FACET-3 MORT-1', 'A street. Somebody who’s good at the accordion. An extra Thursday. Mr. Tull’s string: all of it, in one ball, in the middle of the square, warm.'],
    ['FACET-5', 'To the Next One', 'taped to the wheel', 'LOG-0002 FACET-2', 'It pulls to the left. She takes two sugars and says one. When they ask you if you’re late, say yes. It’s such a relief to them. — D.'],
    ['ERA-9', 'The Era After This One', 'an unhung calendar', 'CAL-14 ERA-0', 'Reported by three people who couldn’t have been there. All mention the smell of bread. None of them mention the sea. When they’re asked about the sea they look at you kindly.'],
  ],
};
const WHERE: Partial<Record<WorldId, string>> = { deep: 'a loose page, the Deep', nexus: 'a loose page, about the city', skyward: 'a loose page, Skyward', irontide: 'a loose page, Iron Tide', grotto: 'a loose page, the Grotto', armada: 'a loose page, the Grey Armada', smallworld: 'a loose page, the Small World', refraction: 'a loose page, the top of the Lighthouse' };
export const PAGES: Record<string, string[]> = Object.fromEntries(Object.entries(SHELF).map(([w, r]) => [w, r!.map((q) => q[0])]));

/** thirteen (or, as the Bureau has it, fourteen) places on */
const turn = (t: string, by: number) => t.replace(/[a-z]/gi, (c) => { const b = c < 'a' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + by + 26) % 26) + b); });
/** the wrong drawer: pages you can only have by asking for them by the right word (the box at the foot of the Archive) */
export const ASKED: Row[] = [
  ['DRAWER-1', 'The Wrong Drawer', 'the Archive, a drawer that wasn’t there', 'SKY-6 DRAWER-2', 'You asked for that by name. Good. This drawer’s full of things that were filed under what they meant. Everything in it has been put ' + 'fourteen places on. You’ll want the next page: ' + turn('Mortimer cannot open this one. Ask for the heron.', 14)],
  ['DRAWER-2', 'Regarding the Heron', 'the wrong drawer', 'DRAWER-1 DRAWER-3', 'There isn’t a heron. There was a chair, and it stood in the shallows on one leg, and people were polite. Its report runs to a single line, and it’s in the numbers of other pages, and the numbers of their words. CAL-9 : 10. HER-1 : 18. HER-1 : 31. That’s what it knew. Ask for the first.'],
  ['DRAWER-3', 'What the Heron Saw', 'the wrong drawer', 'DRAWER-2 ROOM-1', 'Somebody. It says “somebody.” It wouldn’t be drawn. But it kept the time, as herons do. There’s a room in the Archive that isn’t there, and it’s there at fourteen minutes past. Any hour. For a minute. Bring a ticket: you’ve had one in your pocket since the sea.'],
  ['ROOM-1', 'Minutes of the Waiting Room', 'on the fourteenth chair', 'DRAWER-3 SURV-2 DREAM-9', 'Present: thirteen, and a coat. Apologies: received, with thanks, from the person who’ll be sitting here. Matters arising: whether anybody’s coming. It was agreed to leave the door. Any other business: the clock is right. It’s the rest of it that’s wrong. Next meeting: this one.'],
  ['FACET-∞', 'The Last Page', 'found behind all of the others', 'ROOM-1 LOG-0001 FACET-5', 'There’s a question on it, and space for an answer. The question’s been rubbed out, by a thumb, over and over, until the paper shines. You can see that it was short. You can see that it was about you. Underneath, in every hand you’ve ever had, somebody’s written the same thing. It isn’t yes. It isn’t no.'],
];
/** the word, the page it brings, and the page it's hidden in */
export const WORDS: { word: string; page: string; from: string }[] = [
  { word: 'LOOKDOWN', page: 'DRAWER-1', from: 'SKY-6' },
  { word: 'HERON', page: 'DRAWER-2', from: 'DRAWER-1' },
  { word: 'SOMEBODY', page: 'DRAWER-3', from: 'DRAWER-2' },
];
export const askFor = (t: string) => { const w = t.toUpperCase().replace(/[^A-Z]/g, ''); return WORDS.find((q) => q.word === w || 'THE' + q.word === w); };
export const nthWord = (text: string, n: number) => text.replace(/[()“”.,:;?!]/g, '').split(/\s+/)[n - 1];

const make = (r: Row, where: string): LoreEntry => ({ id: r[0], title: r[1], src: r[2], cites: r[3].split(' '), text: r[4], where });
export const STACKS: LoreEntry[] = [...Object.entries(SHELF).flatMap(([w, r]) => r!.map((q) => make(q, WHERE[w as WorldId]!))), ...ASKED.map((q) => make(q, q[0] === 'ROOM-1' ? 'a room at fourteen minutes past' : q[0] === 'FACET-∞' ? 'when there’s nothing else left to find' : 'asking for it by the right word'))];

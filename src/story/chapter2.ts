// Chapters II and III — The First Page, and Wings or Fins. Skyward: the paper plane, Pip and Bramble,
// the metamorphosis, the Nest Defense, and what Wren sees when you come home.
import type { Scene, Ctx } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({
  q_fly: 'Reach the buoy over the Shallows',
  q_defend: 'Defend the Shoreline Nests',
  q_lamp2: 'Bring Skyward’s light to Lamp II',
  q_lamp3: 'Light Lamp III',
  q_race: 'Beat Cassius to the last buoy',
});

const sky = (c: Ctx) => c.s.sky;

export const CHAPTER2: Record<string, Scene> = {
  // ---------------- arriving ----------------
  sky_arrive: {
    id: 'sky_arrive',
    lines: [
      { s: 'narr', t: 'The rain stops in mid-air. Every drop hangs there for a moment, then turns into sunlight and falls upward.' },
      { s: 'narr', t: 'You come out of the cloud onto a cliff top above a sea so blue it looks painted on. The grass is felt. The clouds have stitches.' },
      { s: 'narr', t: 'On a nail at the top of the stair, the torn page flutters. This time you can reach it.' },
      { s: 'narr', t: 'It is written in your handwriting. Most of it has run in the wet. One line hasn’t: FOLD ME.' },
      { s: 'pip', t: 'Bramble! BRAMBLE! A fish has come up the stair!' },
      { s: 'bramble', t: 'Oh, how lovely. Hello, dear. Have we met?' },
      { s: 'pip', t: '…No, love. Not yet.' },
      { s: 'pip', t: 'Pip Featherstone. That’s my Bramble. Sixty years married, come the spring.' },
    ],
    choices: [
      { t: '“What is this place?”', to: 'sky_place', fx: { aff: { pip: 3 }, traits: { wonder: 1 } } },
      { t: '“I need to learn to fly.”', to: 'sky_fly', fx: { aff: { pip: 4 }, traits: { courage: 1 } } },
      { t: '“Sixty years? How did you meet?”', to: 'sky_met', fx: { aff: { pip: 3, bramble: 5 }, traits: { warmth: 2 } } },
    ],
    fx: { lore: ['PAGE-1'], flags: { skyArrived: true }, quests: { q_sky: 'done' } },
  },
  sky_place: {
    id: 'sky_place', who: 'pip',
    lines: [
      { s: 'pip', t: 'Skyward! Top of the world. Where the happy birds live. Everyone is very happy here.' },
      { s: 'pip', t: 'Everyone!' },
      { s: 'narr', t: 'Behind him, three penguins wave at you in perfect unison. They keep waving a little longer than waving should go on.' },
    ],
    next: 'sky_fold',
  },
  sky_fly: {
    id: 'sky_fly', who: 'pip',
    lines: [
      { s: 'pip', t: 'Ha! A fish who wants to fly. Well, you’ve come up the right stair. I’ve been building wings for sixty years.' },
      { s: 'pip', t: 'Haven’t finished a pair yet. But I’ve been building them.' },
    ],
    next: 'sky_fold',
  },
  sky_met: {
    id: 'sky_met', who: 'bramble',
    lines: [
      { s: 'bramble', t: 'On an island, dear. Out past the very last buoy. He fell out of the sky into my nest.' },
      { s: 'pip', t: 'I was LANDING.' },
      { s: 'bramble', t: 'He was falling. I said yes anyway.' },
      { s: 'narr', t: 'She smiles at Pip as if she has just met him and likes what she sees. Perhaps she has.' },
    ],
    next: 'sky_fold',
  },
  sky_fold: {
    id: 'sky_fold', who: 'pip',
    lines: [
      { s: 'pip', t: 'Now then. That page in your fin. Paper that wants to be folded is paper that wants to fly. Give it here.' },
      { s: 'narr', t: 'His flippers are old and quick and certain. Seven folds. The First Page becomes a plane.' },
      { s: 'pip', t: 'Off the ramp, glide as far as you can, and bring me back paper. Every scrap you bring, I’ll build you something better.' },
      { s: 'pip', t: 'Mind you… wings change a body. Up here, they always do.' },
      { s: 'sys', t: 'Press FLY. Steer by moving the pointer above or below your plane (or W / S, ↑ / ↓). Circle the pointer around the plane to loop. Skim the water to skip like a stone. Reach the buoy to open the next launch site.' },
    ],
    fx: { quests: { q_fly: 'active' }, flags: { foldedPage: true }, history: ['#ffe27a'] },
  },

  // ---------------- Pip ----------------
  pip_first_flight: {
    id: 'pip_first_flight', who: 'pip',
    lines: [
      { s: 'pip', t: (c) => `Ha! ${Math.floor(sky(c).best[0])} metres! Not bad for a fish. Not bad for a penguin, even.` },
      { s: 'pip', t: 'The paper you brought back: bring it to the Hangar and I’ll make you something. A better ramp, to start. Speed is everything, at the beginning.' },
    ],
    fx: { aff: { pip: 3 }, flags: { pipFirstFlight: true } },
  },
  pip_nests: {
    id: 'pip_nests', who: 'pip',
    lines: [
      { s: 'pip', t: 'You flew over the shoreline. Did you see them? Down on the sand?' },
      { s: 'pip', t: 'Things are coming up out of the sea. Crabs, eels, worse. Every night a few more. They’re after the eggs.' },
      { s: 'bramble', t: 'The eggs. Someone has to mind the eggs. I used to mind the eggs.' },
      { s: 'pip', t: 'You did, love. Best egg-minder on the cliff.' },
      { s: 'pip', t: '{name}, the colony will fight, but they need someone at the front. Someone small and stubborn. Build towers on the stones; we’ll give you what we can.' },
      { s: 'sys', t: 'Defend the Nests: click a stone to build a tower. Click a tower to upgrade or sell it. Click the sand to move your hero. Belly Flop and the Paper Plane strike are on the buttons (or keys 1 and 2).' },
    ],
    fx: { quests: { q_defend: 'active' }, flags: { pipNests: true } },
  },
  pip_after_defend: {
    id: 'pip_after_defend', who: 'bramble',
    lines: [
      { s: 'narr', t: 'The colony comes back up the cliff in a long, wobbling line, each penguin carrying one egg like it is made of light.' },
      { s: 'bramble', t: 'Thank you, {name}.' },
      { s: 'narr', t: 'Pip goes very still.' },
      { s: 'pip', t: 'She said your name. She hasn’t learned a new name in a year.' },
      { s: 'pip', t: '…Fly the coral, next. The kelp after. I’ve got blueprints from the reef I can finally use.' },
    ],
    fx: { aff: { pip: 8, bramble: 8 }, traits: { warmth: 1, sorrow: 1 }, quests: { q_defend: 'done', q_lamp2: 'active' }, lore: ['SKY-2'], flags: { brambleSaidName: true } },
  },
  pip_idle: {
    id: 'pip_idle', who: 'pip',
    lines: [
      { s: 'pip', t: 'Sky’s good today. The buoys are out. The terns are in a mood.', cond: (c) => !!sky(c).goal[0] },
      { s: 'pip', t: 'Two hundred and twenty metres to the first buoy. Fish have done stranger things. Not many.', cond: (c) => !sky(c).goal[0] },
      { s: 'pip', t: 'Each launch site down the coast flies over a different part of the old sea. You’ll see what lives under it, if you look.', cond: (c) => !!sky(c).goal[0] && !sky(c).goal[2] },
      { s: 'pip', t: 'I’m building something in the shed. For Bramble and me. Never you mind what. It has wings.', cond: (c) => !!sky(c).goal[2] },
      { s: 'pip', t: 'Bring the light home to your lighthouse, {name}. We can see it from here, you know. It looks lonely.', cond: (c) => c.s.odyssey.quests.q_lamp2 === 'active' || c.s.odyssey.quests.q_lamp3 === 'active' },
    ],
  },

  // ---------------- Bramble ----------------
  bramble_idle: {
    id: 'bramble_idle', who: 'bramble',
    lines: [
      { s: 'bramble', t: (c) => c.s.odyssey.flags.brambleSaidName ? 'Hello, {name}. I remembered! Pip wrote it on my flipper.' : 'Hello, dear. Have we met? You have a kind sort of face for a fish.' },
      { s: 'bramble', t: (c) => ['Pip proposed to me in a rainstorm. Or he fell over. Both, I think.', 'Do you know, I can’t remember the island at all. Only that it was ours.', 'The sky is so blue here. Was it always this blue? It feels like it’s trying very hard.', 'Pip thinks I don’t notice the notes he leaves me. I notice. I just don’t know who wrote them.'][Math.floor(c.s.sky.runs / 3) % 4] },
    ],
    fx: { aff: { bramble: 1 } },
  },

  // ---------------- the metamorphosis ----------------
  morph_1: { id: 'morph_1', lines: [
    { s: 'narr', t: 'There is a feather on your dorsal fin. You did not put it there. It is very soft and entirely yours.' },
    { s: 'pip', t: 'Ah. The first one’s always a surprise. Leave it be. It knows what it’s doing.' },
  ], fx: { history: ['#fffaf0'], traits: { wonder: 1 } } },
  morph_2: { id: 'morph_2', lines: [
    { s: 'narr', t: 'Your mouth has hardened at the edges into the beginning of a beak.' },
    { s: 'bramble', t: 'What a handsome beak. Have we met?' },
    { s: 'pip', t: 'Yes, love. It’s the fish. The fish is becoming one of us.' },
  ], fx: { history: ['#ff8a5a'], aff: { bramble: 2 } } },
  morph_3: { id: 'morph_3', lines: [
    { s: 'narr', t: 'Your fins are wings now. Short, black, useless in water. You keep trying to swim in the air anyway, and the air lets you.' },
    { s: 'pip', t: 'That’s the halfway. The price of leaving the water. Nobody pays it all at once.' },
  ], choices: [
    { t: '“Will I be able to go back?”', fx: { traits: { sorrow: 1, guard: 1 } }, to: 'morph_3b' },
    { t: '“I don’t mind. I like it up here.”', fx: { traits: { mirth: 1, wonder: 1 }, aff: { pip: 3 } } },
  ], fx: { history: ['#2a3550'] } },
  morph_3b: { id: 'morph_3b', who: 'pip', lines: [
    { s: 'pip', t: 'Back to being a fish? Oh, you’ll always be a fish. That’s the trouble. You’ll be both, for good.' },
    { s: 'pip', t: 'Bramble was a fish, once. Did you know? She swam up the stair sixty-one years ago. She doesn’t remember. I do.' },
  ], fx: { lore: ['SKY-4'] } },
  morph_4: { id: 'morph_4', lines: [
    { s: 'narr', t: 'You waddle. You hate that you waddle. Everyone on the cliff loves that you waddle.' },
    { s: 'fennimore', t: '(from behind the counter, very quietly) Oh thank goodness. Oh thank goodness.' },
  ], fx: { history: ['#fff4dc'], traits: { mirth: 2 } } },
  morph_5: { id: 'morph_5', lines: [
    { s: 'narr', t: 'You are a penguin.' },
    { s: 'narr', t: 'You remember being a fish the way you remember a dream: completely, and then all at once not at all, and then, in the evening, completely again.' },
    { s: 'bramble', t: 'Oh! Hello, dear. Have we met? You look like someone I used to know.' },
  ], fx: { history: ['#2a3550', '#ffe27a'], lore: ['SKY-7'], traits: { sorrow: 1, wonder: 1 } } },

  // ---------------- Fennimore's (a ridiculous side story) ----------------
  fennimore_meet: {
    id: 'fennimore_meet', who: 'fennimore',
    lines: [
      { s: 'narr', t: 'A stall at the cliff’s edge, under a striped awning: FENNIMORE’S — THE FINEST FISH RESTAURANT IN THE SKY.' },
      { s: 'fennimore', t: 'W-welcome to Fennimore’s! Finest fish restaurant in the— in the—' },
      { s: 'narr', t: 'He looks at you. He looks at the menu. He looks at you.' },
      { s: 'fennimore', t: '…Salad. We serve salad. We have always served salad. The sign is about— it’s a pun.' },
    ],
    choices: [
      { t: '“What’s the pun?”', to: 'fennimore_pun', fx: { aff: { fennimore: 3 }, traits: { mirth: 1 } } },
      { t: '“I would love a salad.”', to: 'fennimore_salad', fx: { aff: { fennimore: 6 }, traits: { warmth: 1 } } },
      { t: '“Relax. I’m off duty.”', to: 'fennimore_relax', fx: { aff: { fennimore: 4 }, traits: { mirth: 2 } } },
    ],
    fx: { lore: ['SKY-6'] },
  },
  fennimore_pun: { id: 'fennimore_pun', who: 'fennimore', lines: [
    { s: 'fennimore', t: 'It’s— it’s a restaurant… for fish. As in, fish come here. To eat. Salad. As guests. Honoured guests. Please don’t tell anyone about the other sign.' },
    { s: 'narr', t: 'There is no other sign. You check. There is a rectangle of paler felt where a sign used to be.' },
  ] },
  fennimore_salad: { id: 'fennimore_salad', who: 'fennimore', lines: [
    { s: 'fennimore', t: 'One salad! Coming right up! No fish in it! Not one! I checked it twice! I checked it for fish!' },
    { s: 'narr', t: 'It is a very good salad. He watches you eat every leaf with the expression of a man defusing a bomb.' },
  ], fx: { pearls: 0 } },
  fennimore_relax: { id: 'fennimore_relax', who: 'fennimore', lines: [
    { s: 'fennimore', t: 'Off duty! Ha! Ha ha. Yes. And when are you on duty? Roughly? To the nearest hour?' },
  ] },
  fennimore_idle: {
    id: 'fennimore_idle', who: 'fennimore',
    lines: [
      { s: 'fennimore', t: (c) => [
        'Today’s special is kelp! It has never been near a fish! It has barely been near the sea!',
        'A customer asked for “the usual” today and I fainted. It was a tern. Terns eat fish. I’d forgotten.',
        'I’ve redone the menu. Read it out loud. Go on. No— in order. The first letters. No reason.',
        'Chief Fennimore of the Catapult is my cousin. He’s very brave. I’m very… present.',
        (c.s.sky.up.ramp || 0) >= 5 ? 'You’re using my cousin’s catapult! He’ll be so proud. He’ll be so worried.' : 'Some days I think I’d like to be a fish. Just to see what I’m so frightened of.',
      ][(c.s.odyssey.flags.fennimoreTalks as number || 0) % 5] },
    ],
    fx: { aff: { fennimore: 1 } },
  },

  // ---------------- the grey one ----------------
  grey_one: {
    id: 'grey_one',
    lines: [
      { s: 'narr', t: 'At the very edge of the cliff there is a penguin, grey all over, facing the sea.' },
      { s: 'narr', t: 'It does not have a face. That is the first thing. The second thing is that it is waving at you without turning round.' },
      { s: 'narr', t: 'When you look again there is no one there, only a grey feather, which is warm.' },
    ],
    fx: { lore: ['SKY-5'], flags: { sawGrey: true }, traits: { guard: 1, wonder: 1 } },
  },

  // ---------------- Cassius races you ----------------
  cassius_sky: {
    id: 'cassius_sky', who: 'cassius',
    lines: [
      { s: 'narr', t: 'Someone is already on the last launch site, sitting in a silver-blue plane folded from what looks like a very expensive map.' },
      { s: 'cassius', t: 'Fancy meeting you up here. Nice beak.' },
      { s: 'cassius', t: 'Race you to the buoy. Loser buys the Leviathan’s tooth back from the cleaners.' },
    ],
    choices: [
      { t: '“You’re on.”', fx: { aff: { cassius: 4 }, traits: { courage: 1 }, quests: { q_race: 'active' } } },
      { t: '“Why do you always get there first?”', to: 'cassius_sky_why', fx: { aff: { cassius: 3 }, traits: { wonder: 1 }, quests: { q_race: 'active' } } },
    ],
    fx: { flags: { cassiusSky: true } },
  },
  cassius_sky_why: { id: 'cassius_sky_why', who: 'cassius', lines: [
    { s: 'cassius', t: 'Because I don’t stop to look at things. You stop to look at everything. It’s infuriating. It’s—' },
    { s: 'cassius', t: 'Just fly.' },
  ] },
  cassius_sky_won: { id: 'cassius_sky_won', who: 'cassius', lines: [
    { s: 'narr', t: 'Cassius lands a long minute after you, very straight-backed, as though he meant to.' },
    { s: 'cassius', t: 'Headwind.' },
    { s: 'cassius', t: '…Fine. The tooth is yours. I’ll tell the Hall of Trophies. They’ll be devastated. I’ll be fine.' },
  ], fx: { aff: { cassius: 6 }, quests: { q_race: 'done' }, lore: ['SKY-3'], tideMarks: 1 } },
  cassius_sky_lost: { id: 'cassius_sky_lost', who: 'cassius', lines: [
    { s: 'cassius', t: 'First. Again. You’d think it would get boring. It does not get boring.' },
    { s: 'cassius', t: 'Go on. Again. I’ll wait at the buoy. I always wait at the buoy.' },
  ], fx: { aff: { cassius: 1 } } },

  // ---------------- the Lighthouse: Lamps II and III (played in the Nexus) ----------------
  wren_lamp2: {
    id: 'wren_lamp2', who: 'wren',
    lines: [
      { s: 'wren', t: 'You smell of sunlight. It’s disgusting. Come on, then. Lamp two.' },
      { s: 'narr', t: 'She leads you up the stair. The light you carry is warm and buttery and does not want to be put in a lamp.' },
    ],
    fx: { event: 'kindle' },
  },
  wren_after_lamp2: {
    id: 'wren_after_lamp2', who: 'wren',
    lines: [
      { s: 'wren', t: 'Two lamps. The beam reaches the Steps now. Someone down there cheered. Nobody cheers here.' },
      { s: 'wren', t: 'Hold still.' },
      { s: 'narr', t: 'She takes your helmet in both hands and turns it to the light.' },
      { s: 'wren', t: (c) => (c.s.sky.morphSeen >= 2 ? 'There’s a beak. You have the beginning of a beak. Inside the helmet. Did you know?' : 'There’s a feather in your helmet. Floating. Is that yours?') },
    ],
    choices: [
      { t: '“It happens up there. It’s fine.”', to: 'wren_change_fine', fx: { aff: { wren: 3 }, traits: { mirth: 1 } } },
      { t: '“Does it bother you?”', to: 'wren_change_bother', fx: { aff: { wren: 5 }, traits: { warmth: 1, wonder: 1 } } },
      { t: '“I didn’t notice.”', to: 'wren_change_notice', fx: { aff: { wren: 2 }, traits: { guard: 1 } } },
    ],
    fx: { flags: { chapter2Done: true }, quests: { q_lamp2: 'done', q_lamp3: 'active' }, lore: ['HYMN-2:1'] },
  },
  wren_change_fine: { id: 'wren_change_fine', who: 'wren', lines: [
    { s: 'wren', t: 'Everything’s fine with you. You were fine when you came up the Steps with a face full of Leviathan.' },
    { s: 'wren', t: 'It’s fine. You’re right. Go and finish whatever you are.' },
  ] },
  wren_change_bother: { id: 'wren_change_bother', who: 'wren', lines: [
    { s: 'narr', t: 'She thinks about it properly, which you are learning is the only way she does anything.' },
    { s: 'wren', t: 'No. It bothers me that it doesn’t. I should mind. People change and you lose them. That’s the rule.' },
    { s: 'wren', t: 'I just keep looking and it’s still you.' },
  ], fx: { aff: { wren: 2 } } },
  wren_change_notice: { id: 'wren_change_notice', who: 'wren', lines: [
    { s: 'wren', t: 'Liar. You check your reflection in every puddle on the promenade. I’ve watched you. That’s not a compliment.' },
  ] },
  wren_lamp3: {
    id: 'wren_lamp3', who: 'wren',
    lines: [
      { s: 'wren', t: 'Lamp three. You know, my father used to say the third lamp is where it gets hard. The first two you light for yourself.' },
    ],
    fx: { event: 'kindle' },
  },
  wren_after_lamp3: {
    id: 'wren_after_lamp3', who: 'wren',
    lines: [
      { s: 'wren', t: 'Three. The Iron Gate’s awake. You can hear it from here, grinding. Something enormous is on the other side.' },
      { s: 'wren', t: 'Before you go anywhere else. Answer me one thing, and don’t be clever.' },
      { s: 'wren', t: 'If you could choose. Wings or fins?' },
    ],
    choices: [
      { t: '“Wings.”', to: 'wren_wings', fx: { traits: { courage: 2, wonder: 1 }, flags: { wingsOrFins: 'wings' }, history: ['#ffe27a'] } },
      { t: '“Fins.”', to: 'wren_fins', fx: { traits: { guard: 1, sorrow: 1 }, flags: { wingsOrFins: 'fins' }, history: ['#0a3a4a'] } },
      { t: '“Whichever one you’d still recognise.”', to: 'wren_either', fx: { traits: { warmth: 3 }, aff: { wren: 6 }, flags: { wingsOrFins: 'either' }, history: ['#ffcf8a'] } },
    ],
    fx: { quests: { q_lamp3: 'done' }, flags: { chapter3Done: true }, lore: ['HYMN-2:2'] },
  },
  wren_wings: { id: 'wren_wings', who: 'wren', lines: [
    { s: 'wren', t: 'Of course. Everyone who climbs that stair says wings. My father said wings.' },
    { s: 'wren', t: 'He was up there when the lamps went out. I keep thinking he just kept going up.' },
  ], fx: { aff: { wren: 3 } } },
  wren_fins: { id: 'wren_fins', who: 'wren', lines: [
    { s: 'wren', t: 'Hm. Nobody says fins. Fins are for going down, and down is where the dark is.' },
    { s: 'wren', t: '…I think that might be the bravest answer. Don’t tell anyone I said that.' },
  ], fx: { aff: { wren: 4 } } },
  wren_either: { id: 'wren_either', who: 'wren', lines: [
    { s: 'narr', t: 'For a moment Wren Vane has absolutely nothing to say.' },
    { s: 'wren', t: 'That is a terrible answer. That is the worst answer anyone has ever given me.' },
    { s: 'wren', t: 'I’d recognise either. Obviously. Go away. Go and do something enormous.' },
  ] },
  // ---------------- The Fold (M4): the city learns a new direction ----------------
  irongate_fold: {
    id: 'irongate_fold',
    lines: [
      { s: 'narr', t: 'You put your hand on the Iron Gate. It is warm, and it is vibrating, the way a held breath vibrates.' },
      { s: 'narr', t: 'Something on the other side is very large, and very solid, and has more directions than you are used to.' },
      { s: 'narr', t: 'The street under your boots creases like a page. Then it folds.' },
    ],
  },
  irongate_fold_again: {
    id: 'irongate_fold_again',
    lines: [{ s: 'narr', t: 'You lean on the Iron Gate, and the city folds again, as easily as turning a page.' }],
  },
  the_fold: {
    id: 'the_fold',
    lines: [
      { s: 'narr', t: 'The Nexus has depth now. The promenade curves away from you in both directions and meets itself around the Lighthouse, which is enormous, and was always enormous, and you were only ever seeing one side of it.' },
      { s: 'narr', t: 'The rain falls past you, not just down the screen of the world. It is colder like this. It is also more beautiful. Both are true.' },
      { s: 'painter', t: '(from somewhere behind you, delighted) Oh, you’ve gone round. Everyone goes round eventually. It’s much harder to paint you from all sides, darling. I shall have to charge more.' },
      { s: 'sys', t: 'The Nexus in 3D: click the street to walk there, click people and doors, or use A / D (W / S walks the way you’re facing). The camera follows on its own. Esc opens the menu, where you can switch the view back to 2D at any time.' },
    ],
    fx: { lore: ['GALLERY-3'], traits: { wonder: 2 }, history: ['#3a2a4a'] },
  },
  irongate_soon: {
    id: 'irongate_soon',
    lines: [
      { s: 'narr', t: 'The Iron Gate is awake. Behind the bars: mud, smoke, and something huge made of rust, breathing like an engine.' },
      { s: 'sys', t: 'Iron Tide (the tank war) is a later milestone. Next to be built: the Nexus in 3D and the Seams (M4).' },
    ],
  },
};

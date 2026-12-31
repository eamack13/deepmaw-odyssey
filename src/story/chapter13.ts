// Chapter XIII: The Refraction. A stair, a window with fourteen panes, days that are over, and a crystal that gives one thing and takes one.
import type { Scene, Speaker } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({ q_stair: 'Climb the Lantern Stair', q_beam: 'See what the beam falls on', q_eras: 'Stand in two days that are over', q_turn: 'Decide about the crystal' });
const wren: Speaker = 'wren', keeper: Speaker = 'keeper';

import { CHAPTER13B } from './chapter13b';

export const CHAPTER13: Record<string, Scene> = {
  ...CHAPTER13B,
  // ---------------------------------------------------------------- the stair and the room at the top
  stair_wren: { id: 'stair_wren', who: 'wren', lines: [
    { s: 'narr', t: 'Wren’s at the foot of the stair. She has two mugs. She’s giving a lot of attention to the steam.' },
    { s: wren, t: 'Fourteen landings. Father used to do it with a lens on his back.' },
    { s: wren, t: 'It hums, if you tread evenly. If you tread like you usually do it still hums. It just sounds worried.' },
    { s: wren, t: 'I’ll wait. I’m good at it. Don’t make a thing of that.' },
  ], fx: { flags: { stairWren: true }, quests: { q_stair: 'active' }, aff: { wren: 3 } } },
  stair_mug: { id: 'stair_mug', who: 'wren', lines: [{ s: wren, t: 'It’s still hot. I’ve made it twice. That’s all the news from down here.' }] },
  lens_first: { id: 'lens_first', lines: [
    { s: 'narr', t: 'The last step doesn’t ring. The door’s lighter than it looks, and then for about three seconds nothing makes any noise at all.' },
    { s: 'narr', t: 'Fourteen windows onto one street. You’ve bought bread on it.' },
    { s: 'narr', t: 'On its stand, hung from nothing you’d want to lean on, is the crystal. It’s about the size of a head. It looks as though it’s listening to something else.' },
  ], fx: { flags: { lensSeen: true }, quests: { q_stair: 'done', q_beam: 'active' }, lore: ['REF-1'] } },
  gem_wait: { id: 'gem_wait', lines: [
    { s: 'narr', t: 'It fits a hand. Every face of it has a room in it, and every room has somebody just leaving.' },
    { s: 'narr', t: 'There’s a label tied to the stand, in Wren’s writing. NOT UNTIL YOU KNOW WHAT IT COSTS. Underneath: I MEAN IT. Underneath: PLEASE.' }] },
  era_shut: { id: 'era_shut', lines: [{ s: 'narr', t: 'You hold the light there. It falls on the same day as before, and the day goes on without you.' }] },

  // ---------------------------------------------------------------- Era 1: the Dry Festival
  fest_arrive: { id: 'fest_arrive', lines: [
    { s: 'narr', t: 'Bells. It’s warm, and it smells of bread. You’re standing at the bottom of the sea, about four hundred years too early for it.' },
    { s: 'narr', t: 'A man with a ribbon walks all the way round you. “Best costume,” he says, and pins a ticket on your chest. “What are you meant to be?”' },
  ], choices: [
    { t: '“A diver.”', to: 'fest_diver', fx: { traits: { mirth: 1 } } },
    { t: '“I haven’t decided.”', to: 'fest_undecided', fx: { traits: { wonder: 1 } } },
  ], fx: { flags: { festTicket: true }, lore: ['ERA-1'] } },
  fest_diver: { id: 'fest_diver', lines: [{ s: 'narr', t: '“And what do they do?” You tell him. He laughs until he has to hold on to a stall. “In what?” he says.' }] },
  fest_undecided: { id: 'fest_undecided', lines: [{ s: 'narr', t: '“Oh, very good,” he says. “Very now.” He writes it down. The show starts at noon, he says. Don’t stand where it says not to stand.' }] },
  fest_ribbon: { id: 'fest_ribbon', lines: [{ s: 'narr', t: '“The Glasswrights light it at noon,” says the man with the ribbon. “I don’t know what it does. I’ve been told it’s a very good one.”' }] },
  fest_baker: { id: 'fest_baker', lines: [
    { s: 'narr', t: '“Two streets over, he’ll tell you,” says the baker. “There’s a lodger comes in every day and says I’m on the wrong side. Of what? I say. He says, of the road.”' },
    { s: 'narr', t: 'She gives you a roll. It’s hot. You can’t eat it, with the helmet on. You keep it anyway.' }] },
  fest_glass: { id: 'fest_glass', lines: [
    { s: 'narr', t: 'Three Glasswrights on a platform, and a cloth over something on a stand. The youngest has burn marks on both hands. She’s about nineteen.' },
    { s: 'narr', t: '“It’s so we can find the good one,” she says. “The good what?” “The good way for it to go. And then keep it.” She says it as you’d say a sum.' }], fx: { lore: ['GLASS-4'] } },
  fest_gate: { id: 'fest_gate', lines: [{ s: 'narr', t: 'The street goes on, up to the hill where a Lighthouse is being built. It’s about as high as a house. Somebody has left a ladder and a lunch.' }] },
  fest_canal: { id: 'fest_canal', lines: [{ s: 'narr', t: 'A long stone trench, dry as a biscuit, right through the middle of the city. Children race carts in it. There’s a sign: PURPOSE UNKNOWN. PLEASE DO NOT FILL.' }] },
  // the boy, the seed, and the marigolds
  fest_boy: { id: 'fest_boy', lines: [
    { s: 'narr', t: 'A boy with a tray. He’s got one thing on it. “Kelp seed,” he says. “Last one. It grows in water.”' },
    { s: 'narr', t: '“What water?” you say. He looks at the sky, and at the ground, and at you. “I didn’t say it was a good seed.”' },
  ], choices: [
    { t: 'Buy it.', to: 'fest_seed', fx: { flags: { festSeed: true } } },
    { t: 'Not now.', to: 'fest_noseed' },
  ] },
  fest_seed: { id: 'fest_seed', lines: [{ s: 'narr', t: 'It’s a penny. He’s so surprised that he gives you change. “There’s earth by the trench,” he says. “It’s Mrs. Ansty’s, though. She’s got it just how she likes it.”' }] },
  fest_noseed: { id: 'fest_noseed', lines: [{ s: 'narr', t: '“No, I wouldn’t either,” he says, and straightens it on the tray.' }] },
  fest_boy2: { id: 'fest_boy2', lines: [{ s: 'narr', t: '“It’s got to go in earth first,” says the boy. “Then you wait for the water.” He says it kindly. He doesn’t want you to be disappointed.' }] },
  fest_ansty: { id: 'fest_ansty', lines: [{ s: 'narr', t: '“My sister said marigolds wouldn’t take, here,” says Mrs. Ansty. “She comes on Sunday. I’m not going to say anything. I’m just going to stand her here.”' }] },
  fest_plant: { id: 'fest_plant', lines: [
    { s: 'narr', t: 'It’s the only earth in the street, and it’s full of marigolds. To put the seed in, some of them would have to come out. Mrs. Ansty is watching you, and smiling.' },
  ], choices: [
    { t: 'Plant it. Lift the marigolds.', to: 'act_kelp' },
    { t: 'Leave them be.', to: 'fest_leave' },
  ] },
  act_kelp: { id: 'act_kelp', lines: [
    { s: 'narr', t: 'You lift five marigolds, as carefully as gloves will do it, and press the seed in with a thumb.' },
    { s: 'narr', t: 'It costs Mrs. Ansty five marigolds, and Sunday. She stands them in a cup. “I expect you know best,” she says, and looks at the hole.' },
  ], fx: { event: 'act:kelp', traits: { wonder: 1 } } },
  // the only boat in the city
  fest_perrin: { id: 'fest_perrin', lines: [
    { s: 'narr', t: 'A boat, on trestles, in the middle of a dry street. PATIENCE, it says. An old man is walking round it with a pot of tar, finding places he’s done already.' },
    { s: 'narr', t: '“Forty years,” says Perrin. “They were very good about it for the first thirty. She’s for the bonfire, tonight. It’s fair. She’s a lot of wood.”' }] },
  fest_stoker: { id: 'fest_stoker', lines: [
    { s: 'narr', t: 'A big cheerful man with an axe, and forty children behind him. “There’s always a bonfire,” he says. “It’s the only thing they’ll remember, when they’re old.”' },
  ], choices: [
    { t: '“Not that one.”', to: 'act_patience' },
    { t: 'Say nothing.', to: 'fest_leave' },
  ] },
  act_patience: { id: 'act_patience', lines: [
    { s: 'narr', t: 'He looks at the boat. He looks at the old man, who’s stopped walking. “No,” he says, and puts the axe over his shoulder. “No, I don’t suppose I could have.”' },
    { s: 'narr', t: 'It costs forty children a bonfire. The smallest one sits down in the road, and explains to you, with a good deal of feeling, that it was going to be a big one.' },
  ], fx: { event: 'act:patience', traits: { courage: 1 } } },
  // the bird in the cage
  fest_heron: { id: 'fest_heron', lines: [
    { s: 'narr', t: 'THE ASTONISHING HERON-FISH, ONE PENNY. It’s got a beak at one end and a tail at the other, and it’s looking past you, at where a horizon would be.' },
    { s: 'narr', t: 'Beside the cage is a girl in her best dress. She caught it herself. At noon they’re going to give her a rosette, and her name’s going to be said out loud.' },
  ], choices: [
    { t: 'Open the cage.', to: 'act_heron' },
    { t: 'Leave it shut.', to: 'fest_leave' },
  ] },
  act_heron: { id: 'act_heron', lines: [
    { s: 'narr', t: 'It thinks about it. It gets out one leg at a time, like someone leaving a bath. Then it’s a long way up, and it goes round the square twice, and then it’s gone.' },
    { s: 'narr', t: 'It costs a girl a rosette. She doesn’t cry. She watches it the whole way. “It didn’t even look back,” she says. You can’t tell if she’s angry.' },
  ], fx: { event: 'act:heron', traits: { warmth: 1 } } },
  fest_leave: { id: 'fest_leave', lines: [{ s: 'narr', t: 'You leave it as it is. It’s four hundred years ago. It was always going to be as it is.' }] },
  fest_spent: { id: 'fest_spent', lines: [{ s: 'narr', t: 'You put a hand out, and it isn’t there. It’s only that the light goes through it. One day lets you do one thing, it seems, and you’ve done it.' }] },
  // the lodger
  keeper_fest: { id: 'keeper_fest', who: 'keeper', lines: [
    { s: 'narr', t: 'There’s a man of about seventy on the bench by the fountain, mending a lamp that isn’t his. His coat is dry. He’s got a chalk line down one sleeve, to measure streets with.' },
    { s: keeper, t: 'You’re wet.' },
    { s: 'narr', t: 'Nobody else has said it.' },
    { s: keeper, t: 'You came down the stair. So there still is one.' },
    { s: keeper, t: 'It’s very nearly right, here. The bakery’s on the wrong side. She’d have crossed the road. That’s eleven more steps, and then, you see…' },
  ], choices: [
    { t: '“Who would?”', to: 'keeper_who', fx: { traits: { sorrow: 1 } } },
    { t: '“You’re the Keeper.”', to: 'keeper_known', fx: { traits: { courage: 1 } } },
  ], fx: { flags: { keeperEra1: true }, lore: ['KEEP-1'] } },
  keeper_who: { id: 'keeper_who', who: 'keeper', lines: [
    { s: keeper, t: 'Evelyn. My wife. It was a Thursday. I’m only looking for one with a Friday in it.' },
    { s: 'narr', t: 'He holds the lamp up to the light, to see if it’s mended. It is. He takes it to bits again.' }] },
  keeper_known: { id: 'keeper_known', who: 'keeper', lines: [
    { s: keeper, t: 'Here I’m Mr. Aurel. Second floor back. I mend things. The landlady says I’m no trouble.' },
    { s: keeper, t: 'You needn’t say you’ve seen me. You needn’t say you haven’t. She’d have… whoever keeps it now, I mean. They’ll have enough to do.' }] },
  keeper_fest2: { id: 'keeper_fest2', who: 'keeper', lines: [{ s: keeper, t: 'It’s lit at noon, I believe. I’ve seen it lit in a good many. I generally look at something else.' }] },
  // what can't be stopped
  fest_noon: { id: 'fest_noon', lines: [
    { s: 'narr', t: 'The bell. Everybody stops. The youngest of the Glasswrights takes the cloth off, and for a moment there are fourteen of everyone.' },
    { s: 'narr', t: 'It’s very beautiful. People clap. Somebody’s lifted a baby up to see it.' },
    { s: 'narr', t: 'Behind them, in the baker’s window, the glass has gone blue. It’s the first blue you’ve seen all day. It’s coming out from under the door, about as fast as you’d walk.' },
    { s: 'narr', t: 'The children have found it. They’re jumping in it. “Look,” says the boy with the tray, to you, delighted. “Water.”' },
  ], fx: { event: 'eraEnd', traits: { sorrow: 1 }, lore: ['ERA-2'] } },
  after_kelp: { id: 'after_kelp', lines: [{ s: 'narr', t: 'There’s always been a forest in that canal. You remember it. You also remember there not being one. The two of them sit side by side, quite politely.' }], fx: { flags: { kelpForest: true } } },
  after_patience: { id: 'after_patience', lines: [{ s: 'narr', t: 'She’s always been in the harbour. People say a madman built her on dry land. They say she took ninety people off, that first night, and went back for the dog.' }], fx: { flags: { patienceHull: true } } },
  after_heron: { id: 'after_heron', lines: [{ s: 'narr', t: 'There’s always been a heron on the Steps. It’s so old nobody asks. It lets people sit by it. It’s been seen to look for somebody, over their heads.' }], fx: { flags: { oldHeron: true } } },

  // ---------------------------------------------------------------- Era 2: the Coral Kingdom Awake
  coral_arrive: { id: 'coral_arrive', lines: [
    { s: 'narr', t: 'It’s the Coral Kingdom, and all the lights are on. They’re gold. They’re in the walls, and the walls are breathing.' },
    { s: 'narr', t: 'Everyone’s dressed. There’s a queue. A very small crab with a very large collar steps out in front of you, and puts up a claw. “Halt,” he says. “If that’s all right.”' },
  ], choices: [
    { t: 'Halt.', to: 'coral_halt', fx: { traits: { warmth: 1 } } },
    { t: '“Who’s asking?”', to: 'coral_who', fx: { traits: { courage: 1 } } },
  ], fx: { lore: ['ERA-3'] } },
  coral_halt: { id: 'coral_halt', lines: [{ s: 'narr', t: 'He’s so pleased that he forgets the next part. “Nobody ever does,” he says. “Snapjaw. Gate. It’s my first week. You can go in. You could always go in.”' }] },
  coral_who: { id: 'coral_who', lines: [{ s: 'narr', t: '“Snapjaw,” he says, and draws himself up as far as your knee. “I’m the gate.” You’ve met him. He was the size of a house, then. He’d have been older.' }] },
  coral_snap: { id: 'coral_snap', lines: [
    { s: 'narr', t: '“I’m on until morning,” says Snapjaw. “I’ve never done a night. It’s my mother’s birthday, as well. It’s all right. She’s got lots of us.”' },
  ], choices: [
    { t: '“Go. I’ll stand here.”', to: 'act_gate' },
    { t: '“Good luck.”', to: 'coral_luck' },
  ] },
  coral_luck: { id: 'coral_luck', lines: [{ s: 'narr', t: '“Halt,” he says to the next one, practising. It’s a jellyfish. It doesn’t.' }] },
  act_gate: { id: 'act_gate', lines: [
    { s: 'narr', t: 'He gives you the collar. It goes round your wrist. You stand at the gate all night, and halt nine people, and are called “sir” once, by a snail.' },
    { s: 'narr', t: 'It costs him his first night’s pay, and the captain’s good opinion. He comes back at dawn with cake. “She cried,” he says. “She’d done a list of who wouldn’t come.”' },
  ], fx: { event: 'act:gate', traits: { warmth: 1 } } },
  coral_mother: { id: 'coral_mother', lines: [
    { s: 'narr', t: 'A long green moray is lying round five eggs, three times. “They want light,” she says. “They want to be up at the top, on the warm shelf. And I can’t leave four to carry one.”' },
  ], choices: [
    { t: 'Carry them up, all five.', to: 'act_eggs' },
    { t: '“I’m sorry.”', to: 'coral_sorry' },
  ] },
  coral_sorry: { id: 'coral_sorry', lines: [{ s: 'narr', t: '“No, no,” she says. “It’s sums, that’s all. I keep hoping that it’ll come out different.”' }] },
  act_eggs: { id: 'act_eggs', lines: [
    { s: 'narr', t: 'One at a time, in both hands, up nineteen turns of a coral stair. They’re warm. The last of them turns over in its sleep and leans on your thumb.' },
    { s: 'narr', t: 'It costs the lamplighters the warm shelf. They’ll put the lamps somewhere else; it’ll be a bit darker, on this side. “Good hands,” the Matriarch says. She’ll have said it to them, too.' },
  ], fx: { event: 'act:eggs', traits: { warmth: 1 } } },
  coral_singer: { id: 'coral_singer', lines: [
    { s: 'narr', t: 'In the round hall somebody white, with a great many arms, is folding music and putting it in a trunk. “Nobody came tonight,” she says. “It’s all right. It’s a sad one. I’d not come.”' },
  ], choices: [
    { t: '“Teach it to me.”', to: 'act_song' },
    { t: '“Perhaps tomorrow.”', to: 'coral_tomorrow' },
  ] },
  coral_tomorrow: { id: 'coral_tomorrow', lines: [{ s: 'narr', t: '“Perhaps,” she says. She takes one sheet back out of the trunk, and looks at it, and doesn’t fold it.' }] },
  act_song: { id: 'act_song', lines: [
    { s: 'narr', t: 'It’s eight notes. You know them. You’ve been walking up them. She sings the first, and you sing it back, badly, and she’s so happy that she loses the place.' },
    { s: 'narr', t: 'It costs her the song. She gives it to you, the way you’d give a coat; she won’t sing it again. “I’ll know it if I hear it,” says the Pale Mother. “I shouldn’t think I’ll hear it.”' },
  ], fx: { event: 'act:song', traits: { wonder: 1 } } },
  coral_clerk: { id: 'coral_clerk', lines: [{ s: 'narr', t: 'A seahorse with a ledger wants to know if you are Delivery. You say you’re a visitor. He looks for the column. There isn’t one. He rules one, very neatly, and writes: 1.' }] },
  coral_lamps: { id: 'coral_lamps', lines: [{ s: 'narr', t: '“They eat the light, and give it back at night,” says an old shrimp on a ladder. “You’ve only to talk to them. It doesn’t matter what about. I do prices.”' }] },
  coral_child: { id: 'coral_child', lines: [{ s: 'narr', t: 'A small fish swims up to your helmet and looks at itself in it. “Is it you in there,” it says, “or me?” It doesn’t wait to find out.' }] },
  coral_throne: { id: 'coral_throne', lines: [{ s: 'narr', t: 'A throne, with nobody in it. There’s a card on the cushion: BACK SOON. The barnacles on the card have had barnacles of their own.' }] },
  keeper_coral: { id: 'keeper_coral', who: 'keeper', lines: [
    { s: 'narr', t: 'He’s sitting under a bell of air the size of an umbrella, with a drawing-board. He doesn’t look up. He’s got the line of a cheek, and he’s looking for the rest.' },
    { s: keeper, t: 'I’ve seen four hundred and six of her.' },
    { s: keeper, t: 'Every one was somebody. That’s the trouble. You’d say “Evelyn?”, and they’d turn round, and they’d be so kind about it.' },
  ], choices: [
    { t: '“Then stop.”', to: 'keeper_stop', fx: { traits: { courage: 1 } } },
    { t: 'Sit down beside him.', to: 'keeper_sit', fx: { traits: { warmth: 1 } } },
  ], fx: { flags: { keeperEra2: true }, lore: ['KEEP-2'] } },
  keeper_stop: { id: 'keeper_stop', who: 'keeper', lines: [
    { s: keeper, t: 'Yes. That’s what the forty-first said.' },
    { s: keeper, t: 'I had a… there was somebody waiting for me. I told her I’d be back for supper. One can’t very well go back late for that. Not that late.' }] },
  keeper_sit: { id: 'keeper_sit', who: 'keeper', lines: [
    { s: 'narr', t: 'You sit. The air smells of pencil. After a while he moves the board round, so that you can see it.' },
    { s: keeper, t: 'It’s very nearly her. It’s the eyes. I keep giving her my daughter’s.' }] },
  keeper_coral2: { id: 'keeper_coral2', who: 'keeper', lines: [{ s: keeper, t: 'The coral dims at the turn of the tide. I’d stand clear of the gate. Nobody does. I’ve told them in eleven of these.' }] },
  coral_dim: { id: 'coral_dim', lines: [
    { s: 'narr', t: 'It starts at the far end. One wall stops breathing. Then the lamp on it goes, not out, just inwards, as if it had thought of something.' },
    { s: 'narr', t: 'The old shrimp is still on his ladder. He’s talking to them. He’s stopped doing prices. He’s telling them what a nice day it’s been.' },
    { s: 'narr', t: 'It’s blue, where the gold was. You didn’t see it get in.' },
  ], fx: { event: 'eraEnd', traits: { sorrow: 1 } } },
  after_gate: { id: 'after_gate', lines: [{ s: 'narr', t: 'In the Sunlit Shallows there’s an enormous old crab who won’t fight one particular diver. He’s never said why. He’s got half a collar, in with his treasures.' }], fx: { flags: { snapjawFriend: true } } },
  after_eggs: { id: 'after_eggs', lines: [{ s: 'narr', t: 'There are five morays in the Coral Kingdom, not quite grown, who’ve been told a story about a pair of hands. They’re on your side. They always were.' }], fx: { flags: { morayFive: true } } },
  after_song: { id: 'after_song', lines: [{ s: 'narr', t: 'You find that you’re humming. A long way down, in the Twilight Drop, something enormous has turned its head.' }], fx: { flags: { paleSong: true } } },

  // ---------------------------------------------------------------- what he asks you, and what she says
  keeper_offer: { id: 'keeper_offer', who: 'keeper', lines: [
    { s: 'narr', t: 'When you turn round to go, he’s got up. He’s standing where your light falls, and looking at his own hand in it.' },
    { s: keeper, t: 'I can’t come back by the stair. I’ve looked at it, from here. It only goes the one way, for me.' },
    { s: keeper, t: 'You’ll be seeing her, I expect. Whoever it is that keeps the lamps.' },
  ], choices: [
    { t: '“I’ll tell her.”', to: 'offer_tell', fx: { flags: { keeperSaid: 'tell' }, aff: { wren: 3 } } },
    { t: '“Tell her yourself.”', to: 'offer_letter', fx: { flags: { keeperSaid: 'letter', keeperLetter: true } } },
    { t: '“Come anyway.”', to: 'offer_come', fx: { flags: { keeperSaid: 'come', keeperHat: true }, traits: { courage: 1 } } },
  ], fx: { quests: { q_eras: 'done', q_turn: 'active' }, flags: { keeperOffer: true } } },
  offer_tell: { id: 'offer_tell', who: 'keeper', lines: [{ s: keeper, t: 'Say that I’m… say it’s very nearly right, here. No. Say that I was mending something.' }] },
  offer_letter: { id: 'offer_letter', who: 'keeper', lines: [
    { s: 'narr', t: 'He writes it standing up, on the drawing-board, on the back of a cheek and half an eye. It takes him four lines. He folds it as though it might go off.' },
    { s: keeper, t: 'It isn’t finished. She’ll be used to that.' }] },
  offer_come: { id: 'offer_come', who: 'keeper', lines: [
    { s: 'narr', t: 'He comes as far as the light. He takes one step, and there’s a wind from nowhere, and then he’s standing where he was, without his hat.' },
    { s: keeper, t: 'Ah,' }, { s: keeper, t: 'she always said it was too big for me. Would you…?' }] },
  wren_letter: { id: 'wren_letter', who: 'wren', lines: [
    { s: 'narr', t: 'She’s reading your face before you’ve got to the bottom step. She puts both of the mugs down.' },
    { s: wren, t: 'He’s in there. Isn’t he?', cond: (c) => c.flag('keeperSaid') === 'tell' },
    { s: 'narr', t: 'You tell her that he was mending something. She nods, for a while. “A lamp,” she says. “It’d be a lamp. He’d have had it to bits.”', cond: (c) => c.flag('keeperSaid') === 'tell' },
    { s: 'narr', t: 'You hold out the letter. She knows the fold. She doesn’t open it. She turns it over, and looks at the half an eye.', cond: (c) => c.flag('keeperSaid') === 'letter' },
    { s: wren, t: 'He writes the way he talks. I’ll need a week.', cond: (c) => c.flag('keeperSaid') === 'letter' },
    { s: 'narr', t: 'You hold out the hat. She takes it by the brim. She walks past you and puts it on the hook by the lamp-room door, the empty one, the one she’s never explained.', cond: (c) => c.flag('keeperSaid') === 'come' },
    { s: wren, t: 'It’s still warm. That’s ridiculous. Isn’t that ridiculous.', cond: (c) => c.flag('keeperSaid') === 'come' },
    { s: wren, t: 'Thank you for not saying it in the doorway.' },
  ], fx: { flags: { wrenLetter: true }, aff: { wren: 9 }, lore: ['KEEP-3'] } },
  tidebound_plea: { id: 'tidebound_plea', who: 'mara', lines: [
    { s: 'mara', t: 'You’ve been up. I can hear it on you. You ring slightly.' },
    { s: 'mara', t: 'I won’t shout. I’m tired of being the one who shouts.' },
    { s: 'mara', t: 'Each time it’s turned, something isn’t there afterwards. Nobody misses it. That’s how it’s done. So we’re writing down what we have.' },
    { s: 'narr', t: 'She gives you a list. It’s long, and in a lot of different hands. A blue door. The smell of the ropewalk. Mr. Tull. Both of the bells. The last line’s in fresh ink. It’s you.' },
    { s: 'mara', t: 'Do what you like. You will. Only read it first, so that somebody has.' },
  ], fx: { flags: { tideList: true }, aff: { mara: 5 }, lore: ['REF-2'] } },
  turn: { id: 'turn', who: 'wren', lines: [
    { s: 'narr', t: 'She’s come up. She never comes up. She stands on the other side of the crystal, and there are fourteen of her in it, and they all look tired.' },
    { s: wren, t: 'I’m not going to ask you to stay. I’m telling you that I noticed not asking.', cond: (c) => !!c.flag('ledgerSigned') },
    { s: wren, t: 'It gives you one thing. It takes one. It doesn’t say which until after. That’s not a riddle, it’s just rude.' },
    { s: wren, t: 'You’ll know me. You won’t know that you do. I’ll put the kettle on in any case.' },
  ], choices: [
    { t: 'Look at what it offers.', to: 'turn_look', fx: { flags: { mayTurn: true } } },
    { t: '“Not today.”', to: 'turn_not', fx: { flags: { mayTurn: true }, aff: { wren: 4 } } },
  ] },
  turn_look: { id: 'turn_look', who: 'wren', lines: [{ s: wren, t: 'Three of the panes are for you. Read all of it. Read the small part. I wrote the small part.' }] },
  turn_not: { id: 'turn_not', who: 'wren', lines: [{ s: 'narr', t: 'She nods. She gives you a mug. It’s warm. You both look out for a while at the one you’ve got.' }] },
  turn_again: { id: 'turn_again', who: 'wren', lines: [{ s: wren, t: 'It’ll keep. It’s kept this long. Drink that.' }] },
};
/** the lines Wren wakes you with are in facets.ts */
export const ACTS: Record<string, string[]> = { festival: ['kelp', 'patience', 'heron'], coral: ['gate', 'eggs', 'song'] };

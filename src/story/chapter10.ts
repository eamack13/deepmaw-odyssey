// Chapter X: Salt and Medals. What the First Bell was told to do, who told it, and how a thing that happens every night is
// allowed to stop.
import type { GameState } from '../state/gamestate';
import type { Scene } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({ q_hour: 'Sail the course Harrow has drawn', q_flagship: 'Find the Mourning Flagship', q_lamp10: 'Bring Harrow’s light to Lamp X' });

export const CHAPTER10: Record<string, Scene> = {
  gallow_letter: { id: 'gallow_letter', who: 'ilse', lines: [
    { s: 'narr', t: 'The radio clears its throat. It isn’t switched on.' },
    { s: 'gallow', t: 'TELL YOUR CAPTAIN I’VE STILL GOT HER SHELL IN MY WALL. IT’S A GOOD SHELL. SHE CAN HAVE IT BACK.', cond: (c) => c.s.iron.gallow !== 'sunk' },
    { s: 'ilse', t: 'I aimed for the kettle.', cond: (c) => c.s.iron.gallow !== 'sunk' },
    { s: 'gallow', t: 'YOU GOT THE KETTLE.', cond: (c) => c.s.iron.gallow !== 'sunk' },
    { s: 'narr', t: 'It isn’t Gallow. It’s a young crab, reading very carefully. The Sergeant left a list of things to be returned. There’s one item on it. It’s a shell, and it’s addressed to her.', cond: (c) => c.s.iron.gallow === 'sunk' },
    { s: 'ilse', t: 'I aimed for the kettle. I have never told anyone that I hit it.', cond: (c) => c.s.iron.gallow === 'sunk' },
    { s: 'narr', t: 'She puts a clean sheet over the chart, and draws one line on it without a ruler. It’s perfectly straight. She’s drawn it before.' },
    { s: 'ilse', t: 'Tomorrow night I would like you to sail this. I will tell you what is at the end of it when we are there.' },
  ], fx: { quests: { q_hour: 'active' }, aff: { ilse: 3 }, lore: ['ARM-LOG-05'] } },

  harrow_hour: { id: 'harrow_hour', who: 'ilse', lines: [
    { s: 'narr', t: 'The last lamp. There’s nothing here. The compass has gone round twice and then lain down.' },
    { s: 'ilse', t: 'It was not a storm.' },
    { s: 'ilse', t: 'I have told everyone that it was a storm. I told Admiral Rook, and he gave me a medal for the weather.' },
    { s: 'ilse', t: 'The sea had opened, here, and there was a convoy sailing into it. The First Bell was the only thing the right size to close it with.' },
    { s: 'ilse', t: 'I was ashore. I had a fever and a lamp. I spelled it out. Flood. Hold. Close. Three words.' },
    { s: 'ilse', t: 'They answered: Aye. It is a very short word to be the last.' },
  ], choices: [
    { t: '“You gave the order.”', to: 'hour_order', fx: { aff: { ilse: 10 }, traits: { courage: 1 }, flags: { ilse_told: 'order' } } },
    { t: '“They chose to answer.”', to: 'hour_answer', fx: { aff: { ilse: 8 }, traits: { warmth: 1 }, flags: { ilse_told: 'answer' } } },
    { t: 'Say nothing. Take the wheel.', to: 'hour_wheel', fx: { aff: { ilse: 12 }, traits: { mirth: -1 }, flags: { ilse_told: 'silent', ilse_silent: true } } },
  ], fx: { lore: ['ARM-SIG-41'] } },
  hour_order: { id: 'hour_order', who: 'ilse', lines: [
    { s: 'ilse', t: 'Yes.' }, { s: 'ilse', t: 'Nine years, and you are the first person to say it back to me. I had thought that it would be louder.' }], next: 'hour_end' },
  hour_answer: { id: 'hour_answer', who: 'ilse', lines: [
    { s: 'ilse', t: 'That is kind. It may even be so.' }, { s: 'ilse', t: 'I have been so occupied with what I said. I had not thought of it as a thing that they said.' }], next: 'hour_end' },
  hour_wheel: { id: 'hour_wheel', who: 'ilse', lines: [
    { s: 'narr', t: 'You put your hands on it. It sticks, a little to the left. After a while hers are there too, and it doesn’t.' }, { s: 'ilse', t: 'Thank you. That was the correct thing to say.' }], next: 'hour_end' },
  hour_end: { id: 'hour_end', who: 'ilse', lines: [
    { s: 'ilse', t: 'Company, to starboard. They come whenever I stop here. I would like, on this occasion, not to be moved.' }] },
  hour_after: { id: 'hour_after', who: 'ilse', lines: [
    { s: 'narr', t: 'There’s a brass plate caught in the anchor chain, and with it, unbroken, an egg. TIBB MARROW. STOKER.' },
    { s: 'ilse', t: 'I had forbidden the hen.' },
  ], fx: { quests: { q_hour: 'done' }, aff: { ilse: 4 }, lore: ['ARM-LOG-06'] } },

  cass_ilse_rail: { id: 'cass_ilse_rail', lines: [
    { s: 'narr', t: 'From the bridge you can see two people at the rail, with a lantern on the deck between them. You can’t quite hear. You hear anyway.' },
    { s: 'cassius', t: 'I’ve been to the bottom. Twice.' },
    { s: 'ilse', t: 'How was it?' },
    { s: 'cassius', t: '…Quiet. I hated it.' },
    { s: 'narr', t: 'They don’t touch. The lantern’s light does: it goes a little way up one coat, and a little way up the other, and it’s the same light.' },
  ], fx: { flags: { cassIlse: true }, quests: { q_flagship: 'active' } } },
  cass_ilse_cards: { id: 'cass_ilse_cards', lines: [
    { s: 'narr', t: 'Cass and the Captain are playing cards on an upturned crate. Cass is losing. Cass has been losing for some time.' },
    { s: 'cassius', t: 'I bet the medals. Diver. I bet all of them. I don’t even have medals, I had to win hers first.' },
    { s: 'ilse', t: 'I have now lost them and won them back four times. I find that it wears off some of the shine. Deal.' },
  ], fx: { flags: { cassIlse: true }, quests: { q_flagship: 'active' } } },

  flagship: { id: 'flagship', who: 'ilse', lines: [
    { s: 'narr', t: 'Close to, it isn’t a ship. It’s all of them: every bow and bridge she ever wrote down as weather, bolted together, with one searchlight, going over the water again and again.' },
    { s: 'ilse', t: 'It has no crew. I have been a fool. It is not hunting us. It is looking for the First Bell, and it does not know that it can stop.' },
    { s: 'ilse', t: 'Cease firing. I will need the lamp. Please hold us in its light until I have finished. It will not take long. It is three words.' },
  ], fx: { quests: { q_flagship: 'active' } } },

  letting_go: { id: 'letting_go', who: 'ilse', lines: [
    { s: 'narr', t: 'Across the water, one after another, the lanterns are going out. It isn’t sad. It’s how windows go at bedtime.' },
    { s: 'narr', t: 'The sea opens beside them, very gently, like an eye that has been awake a long time. The First Bell turns toward it. Someone aboard rings her out.' },
    { s: 'ilse', t: 'Time, ten past four. Ship’s company dismissed.' },
    { s: 'narr', t: 'She waits until there’s only water. Then she takes out the log, and a pencil, and crosses out one word nine years back, and writes another over it.' },
    { s: 'ilse', t: 'That is the first true thing in this book.' },
  ], fx: { aff: { ilse: 8 }, flags: { lettingGo: true }, history: ['#dfe6ee', '#7a1f2a'] } },
  // the two of them, at last (docs/story.md: opposite sides of the same war). He's brought her shell back. She's got his kettle.
  kettle: { id: 'kettle', who: 'gallow', lines: [
    { s: 'narr', t: 'There’s a rowing boat alongside. It’s being rowed badly, in a circle, by a crab in a dented helmet. There’s a white flag on it. It’s a tea towel.' },
    { s: 'gallow', t: 'PERMISSION TO COME— oh, you’re just up there. Permission to come aboard, ma’am. I’ve brought your shell back.' },
    { s: 'narr', t: 'It’s in his lap, in a blanket. Somebody’s polished it.' },
    { s: 'ilse', t: 'It is eleven miles from Kelpford. I had the elevation wrong. I have thought about it every day for nine years.' },
    { s: 'gallow', t: 'Went straight through the kitchen. In one wall, stopped in the other. Nobody in. I’d gone out to shout at a goat.' },
    { s: 'ilse', t: 'I did not know that. I was told: “kettle destroyed.” I assumed that somebody had been holding it.' },
    { s: 'narr', t: 'Nobody says anything. The boat bumps against the hull. It’s a small sound. She’s listened for it for nine years, on and off.' },
  ], choices: [
    { t: 'Put the kettle on.', to: 'kettle_on', fx: { traits: { warmth: 2 }, aff: { ilse: 10, gallow: 10 } } },
    { t: '“You’ve both been carrying the same thing.”', to: 'kettle_same', fx: { traits: { wonder: 1, sorrow: 1 }, aff: { ilse: 8, gallow: 8 } } },
  ], fx: { flags: { kettleDone: true } } },
  kettle_on: { id: 'kettle_on', who: 'ilse', lines: [
    { s: 'narr', t: 'There isn’t one. She goes below, and comes back with a parcel. It’s nine years old. It’s addressed to THE OCCUPANT, KELPFORD. She’s never been able to think what to put in the letter.' },
    { s: 'gallow', t: '…It’s got a whistle on it.' },
    { s: 'ilse', t: 'I understood that yours had one.' },
  ], next: 'kettle_tea' },
  kettle_same: { id: 'kettle_same', who: 'ilse', lines: [
    { s: 'gallow', t: 'I have NOT. Mine’s a shell. Hers is a— what’s hers?' },
    { s: 'narr', t: 'She goes below. She comes back with a parcel. THE OCCUPANT, KELPFORD. It’s a kettle. It’s been wrapped for nine years.' },
    { s: 'ilse', t: 'I could not find out if there still was one. An occupant.' },
  ], next: 'kettle_tea' },
  kettle_tea: { id: 'kettle_tea', who: 'ilse', lines: [
    { s: 'narr', t: 'They have it on deck, out of the good cups. The hen sits on the shell. By the second pot they’re arguing about whose fault Tuesday was.' },
    { s: 'gallow', t: 'You were a rotten shot, ma’am. I want you to know that I told everyone so. At the time.' },
    { s: 'ilse', t: 'Thank you, Sergeant. That is the kindest thing that anybody has said about it.' },
    { s: 'narr', t: 'He leaves without the shell. She’s got it on the chart table now, holding down the corner of the map with Kelpford on.' },
  ], fx: { aff: { ilse: 6, gallow: 6 }, lore: ['ARM-LOG-07'], history: ['#c9a24a'] } },
  // if there was nobody left to row it
  kettle_alone: { id: 'kettle_alone', who: 'ilse', lines: [
    { s: 'narr', t: 'There’s a kettle on the chart table, in brown paper. THE OCCUPANT, KELPFORD. It’s stamped: RETURNED. NOBODY OF THAT NAME.' },
    { s: 'ilse', t: 'I was going to say that I was sorry about the other one. I had left it rather late.' },
    { s: 'narr', t: 'She puts it on. It’s got a whistle. She lets it go on for a good deal longer than you’d need to.' },
  ], fx: { flags: { kettleDone: true }, aff: { ilse: 6 }, traits: { sorrow: 2 }, lore: ['ARM-LOG-07'] } },
  letting_after: { id: 'letting_after', who: 'ilse', lines: [
    { s: 'narr', t: 'On the deck, dry as if it had been posted: SORLEY FINCH. FIRST OFFICER.' },
    { s: 'ilse', t: 'He sent me a proposal of marriage in the form of a weather report. I corrected the pressure and returned it.' },
    { s: 'ilse', t: 'I believe I shall write “yes” on it now, and keep it somewhere dry.', cond: (c) => !!c.flag('countedWithIlse') },
    { s: 'ilse', t: 'It was a good report. I did not tell him so.', cond: (c) => !c.flag('countedWithIlse') },
    { s: 'ilse', t: 'Go home, helmsman. Take the light with you. I find that I would like to see it from out here.' },
  ], fx: { quests: { q_flagship: 'done', q_lamp10: 'active', q_armada: 'done' }, aff: { ilse: 5 }, lore: ['WAR-ROOK-1'] } },

  wren_lamp10: { id: 'wren_lamp10', who: 'wren', lines: [
    { s: 'narr', t: 'Wren is sitting on the lamp-room floor with a book in her lap. It’s swollen with salt. It says LOG on the front, and then, smaller, PRIVATE, and then that’s been crossed out.' },
    { s: 'wren', t: 'She’s given it to the Archive. The Captain. She walked it here herself.' },
    { s: 'wren', t: 'She stopped at every stair. I think she’s been at sea since she was twelve.' },
    { s: 'wren', t: 'It’s mostly weather. Then it isn’t.' },
    { s: 'wren', t: 'My father answered her, that night. It’s in here. She asked the shore if anyone had seen.' },
    { s: 'wren', t: 'He sent back: “I saw. I will leave the light on.”' },
    { s: 'wren', t: 'So that’s what he was doing, all those years. I thought he was just bad at bedtime.' },
  ], choices: [
    { t: '“He kept his word.”', to: 'lamp10_word', fx: { aff: { wren: 6 }, traits: { warmth: 1 } } },
    { t: '“Then let’s leave it on.”', to: 'lamp10_on', fx: { aff: { wren: 7 }, traits: { courage: 1 } } },
  ], fx: { event: 'kindle', quests: { q_lamp10: 'done' } } },
  lamp10_word: { id: 'lamp10_word', who: 'wren', lines: [{ s: 'wren', t: 'He did. He could have mentioned it. Pass me the taper.' }] },
  lamp10_on: { id: 'lamp10_on', who: 'wren', lines: [{ s: 'wren', t: 'Yes. All right. Yes.' }, { s: 'narr', t: 'She lights the taper first try, which she never does.' }] },
  wren_after_lamp10: { id: 'wren_after_lamp10', who: 'wren', lines: [
    { s: 'narr', t: 'Ten. The beam goes out over the harbour, over the grey line of the fog, and on. Somewhere out there a ship puts its own lights out, all of them, for one minute, and then puts them on again.' },
    { s: 'wren', t: 'You can see something new from the Observatory rail. It’s very small. It has a tree on it.' },
    { s: 'wren', t: 'I waved. Something waved back. I’ve decided to be calm about that.' },
  ], fx: { flags: { chapter10Done: true }, lore: ['HYMN-10:1'], tideMarks: 2 } },

  brine_name: { id: 'brine_name', who: 'brine', lines: [
    { s: 'narr', t: 'There’s a brass plate on the stall, between the eels and the second-hand wishes. LISE QUILL. GUNNER.' },
    { s: 'brine', t: 'Came up in a net. I’ve been waiting for a sailor to be ashamed at. You’ll do, poppet.' },
    { s: 'brine', t: 'One pearl, and you say you’re sorry it took so long.' },
  ], choices: [
    { t: '“I’m sorry it took so long.” (1 pearl)', to: 'brine_name_yes', cond: (c) => c.s.deep.pearls >= 1, fx: { pearls: -1, traits: { warmth: 1 }, flags: { brineName: true } } },
    { t: 'Leave it there.', to: 'brine_name_no' },
  ] },
  brine_name_yes: { id: 'brine_name_yes', who: 'brine', lines: [
    { s: 'brine', t: 'There. Was that so hard? She’d have been thirty-one. She had a dreadful laugh. Tell your Captain it’s paid.' }] },
  brine_name_no: { id: 'brine_name_no', who: 'brine', lines: [{ s: 'brine', t: 'She’ll keep. She’s had practice.' }] },
};

/** which of the two rail scenes this player gets */
export const railScene = (s: GameState) => (s.rel.cassius.romance ? 'cass_ilse_cards' : 'cass_ilse_rail');

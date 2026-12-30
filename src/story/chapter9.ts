// Chapter IX: The Grey Armada. A captain who gives every order as if it were the last one she'll be allowed, a stowaway in
// the pickles, and a line of ships with nobody in them. Harrow speaks as if reading her own report: full sentences, ranks,
// times, and no contractions.
import type { Scene } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({ q_armada: 'Sail with Captain Harrow', q_lamp9: 'Bring the Armada’s light to Lamp IX' });

export const CHAPTER9: Record<string, Scene> = {
  armada_arrive: { id: 'armada_arrive', who: 'ilse', lines: [
    { s: 'narr', t: 'Rivets climb your sleeves, one at a time, in no hurry. By the time you’ve counted them you’re standing on a warship.' },
    { s: 'narr', t: 'There’s a woman at the rail with her back to you. She’s watching a patch of water exactly like all the other water.' },
    { s: 'ilse', t: 'You are late by nine years, or early by one. The log is unclear.' },
    { s: 'ilse', t: 'I am Captain Harrow. This is the Second Bell. You will not ask about the first.' },
  ], choices: [
    { t: '“What happened to the first?”', to: 'arrive_ask', fx: { aff: { ilse: 2 }, traits: { guard: -1 } } },
    { t: '“Where do you want me?”', to: 'arrive_post', fx: { aff: { ilse: 4 }, traits: { warmth: 1 } } },
  ], fx: { quests: { q_armada: 'active' }, flags: { armadaArrived: true, metIlse: true }, lore: ['ARM-LOG-01'], history: ['#3d5266'] } },
  arrive_ask: { id: 'arrive_ask', who: 'ilse', lines: [{ s: 'ilse', t: 'Noted. The question, not the answer.' }], next: 'arrive_out' },
  arrive_post: { id: 'arrive_post', who: 'ilse', lines: [{ s: 'ilse', t: 'At the wheel. The last helmsman wept on it. It sticks.' }], next: 'arrive_out' },
  arrive_out: { id: 'arrive_out', who: 'ilse', lines: [
    { s: 'ilse', t: 'The chart table is behind you. There is a cutter somewhere in this fog that thinks the sea belongs to it.' },
    { s: 'ilse', t: 'Take her out. Bring her back. I would like both halves of that done.' },
  ] },

  armada_first_kill: { id: 'armada_first_kill', who: 'ilse', lines: [
    { s: 'narr', t: 'The cutter goes down with its lamp still lit. You can see it for a while under the water, getting smaller, like somebody going downstairs.' },
    { s: 'ilse', t: '…nine. Ten. Eleven.' },
    { s: 'ilse', t: 'A cutter has a crew of eleven. They have boats and they can swim. I count them regardless. Somebody should.' },
  ], choices: [
    { t: 'Count with her.', to: 'kill_count', fx: { aff: { ilse: 6 }, traits: { warmth: 1 }, flags: { countedWithIlse: true } } },
    { t: 'Look at the sea.', to: 'kill_sea', fx: { aff: { ilse: 2 }, traits: { mirth: -1 } } },
  ] },
  kill_count: { id: 'kill_count', who: 'ilse', lines: [
    { s: 'narr', t: 'You say the numbers together. It takes about as long as you’d think. At eleven she nods, once, the way you nod at a door that has shut properly.' },
    { s: 'ilse', t: 'Thank you. The log will say: weather, fair.' },
  ] },
  kill_sea: { id: 'kill_sea', who: 'ilse', lines: [{ s: 'ilse', t: 'It does not look back. I have checked. The log will say: weather, fair.' }] },

  armada_milk: { id: 'armada_milk', who: 'ilse', lines: [
    { s: 'narr', t: 'The supply boats tie up at the harbour wall, still singing. It’s a song about a goat. There are a great many verses, and the goat is fine in all of them.' },
    { s: 'ilse', t: 'They sing because I once told them that sound carries. I had meant it as a warning.' },
    { s: 'ilse', t: 'I have not corrected them. It is on my list.' },
  ], fx: { aff: { ilse: 3 }, lore: ['ARM-LOG-02'] } },

  cass_aboard: { id: 'cass_aboard', who: 'cassius', lines: [
    { s: 'ilse', t: 'There is a stowaway in my pickles.' },
    { s: 'cassius', t: 'I didn’t stow away. I boarded. Quietly. In a barrel.' },
    { s: 'ilse', t: 'The barrel was in use.' },
    { s: 'cassius', t: 'So were the pickles, for a while. They’re very good pickles, Captain.' },
    { s: 'ilse', t: 'They are my pickles.' },
    { s: 'narr', t: 'She goes to write it down. Cass watches her go, dripping slightly, with an expression you haven’t seen there before.' },
    { s: 'cassius', t: 'She said “my pickles” like a court martial. Diver, I think I’m in trouble.' },
  ], choices: [
    { t: '“You smell of vinegar.”', to: 'cass_vinegar', fx: { aff: { cassius: 3 }, traits: { mirth: 1 } } },
    { t: '“You could just talk to her.”', to: 'cass_talk', fx: { aff: { cassius: 5 }, traits: { warmth: 1 } } },
  ], fx: { flags: { cassAboard: true } } },
  cass_vinegar: { id: 'cass_vinegar', who: 'cassius', lines: [{ s: 'cassius', t: 'I smell of tactics.' }] },
  cass_talk: { id: 'cass_talk', who: 'cassius', lines: [{ s: 'cassius', t: 'I dive into holes in the sea for money. I’m not a lunatic.' }] },

  armada_lanterns: { id: 'armada_lanterns', who: 'ilse', lines: [
    { s: 'narr', t: 'Forty-one lanterns. You can see the sea through the men holding them.' },
    { s: 'ilse', t: 'Keep station. They like it when the line is straight.' },
    { s: 'narr', t: 'None of them look at you. They’re all looking the same way, at a place ahead of the line where there isn’t anything. Somebody starts to hum. It goes from ship to ship.' },
    { s: 'narr', t: 'You know the tune. You’ve heard it in pieces: from a music box, a well, a fountain that shouldn’t have worked. This is what the pieces were from.' },
    { s: 'ilse', t: 'It is a hymn for lamplighters. They sang it when they had their hands full. That is all I will say about it at this time.' },
  ], fx: { aff: { ilse: 4 }, lore: ['HYMN-9:1'], history: ['#9ff8e8'] } },
  lanterns_after: { id: 'lanterns_after', who: 'ilse', lines: [
    { s: 'narr', t: 'Something is lying on the deck where nobody left it. A brass plate, the size of a playing card, wet. ODUYA CRANE. SIGNALMAN.' },
    { s: 'ilse', t: 'That was on his door.' },
    { s: 'narr', t: 'She holds it for some time, and then she has it screwed to the wall, and then she has it taken down and screwed on straight.' },
  ], fx: { aff: { ilse: 5 }, lore: ['ARM-LOG-03'] } },

  armada_paper: { id: 'armada_paper', who: 'ilse', lines: [
    { s: 'ilse', t: 'A paper aircraft.' },
    { s: 'narr', t: 'It’s standing on the stern where the soup is normally served. Someone has folded it a small pair of wheels.' },
    { s: 'ilse', t: 'I have filled in the form. Under “material” I wrote “yes”.' },
    { s: 'ilse', t: 'The deck will be going up, and down, and away from you. A man will hold up lanterns. Do what the lanterns say.' },
    { s: 'ilse', t: 'He is never wrong, and he is very sensitive.' },
  ], fx: { flags: { armadaPaper: true }, aff: { ilse: 2 } } },
  paper_after: { id: 'paper_after', who: 'ilse', lines: [
    { s: 'ilse', t: 'You came back. I had filled in the other form as well, to save time.' },
    { s: 'narr', t: 'She tears it in half, then in half again, and puts the pieces in her pocket rather than the sea.' },
    { s: 'ilse', t: 'There is light enough aboard for your Lighthouse, I think. Take it to the young woman with the lamp.' },
    { s: 'ilse', t: 'We will still be here. We are always still here.' },
  ], fx: { quests: { q_lamp9: 'active' }, flags: { chapter9Told: true }, aff: { ilse: 5 }, lore: ['ARM-LOG-04'] } },

  wren_lamp9: { id: 'wren_lamp9', who: 'wren', lines: [
    { s: 'wren', t: 'You smell of brass. And someone else’s grief.' },
    { s: 'wren', t: 'Lamp nine. Don’t drip on it.' },
    { s: 'narr', t: 'She has laid out the wick already, and trimmed it, and trimmed it again. There’s a small heap of trimmings. She’s been up here for a while.' },
    { s: 'wren', t: 'My father used to say the Armada steers by us. I thought that was a nice thing to say to a child.' },
    { s: 'wren', t: 'Then I looked in the book. Nine years ago, one night, somebody signalled him from the sea.' },
    { s: 'wren', t: 'He wrote down the time. He didn’t write down what they said.' },
  ], choices: [
    { t: '“I think I know who sent it.”', to: 'lamp9_know', fx: { aff: { wren: 5 }, traits: { warmth: 1 } } },
    { t: '“What time was it?”', to: 'lamp9_time', fx: { aff: { wren: 4 }, traits: { wonder: 1 } } },
  ], fx: { event: 'kindle', quests: { q_lamp9: 'done' } } },
  lamp9_know: { id: 'lamp9_know', who: 'wren', lines: [{ s: 'wren', t: 'Then don’t tell me until they’ve told you themselves. It’s only polite.' }] },
  lamp9_time: { id: 'lamp9_time', who: 'wren', lines: [{ s: 'wren', t: 'Ten past four. He underlined it. He never underlined anything, he said it frightened the page.' }] },
  wren_after_lamp9: { id: 'wren_after_lamp9', who: 'wren', lines: [
    { s: 'narr', t: 'Far out, past the harbour wall, a grey ship you can’t quite see answers the lamp. Long, long, short. Then nothing, as if embarrassed.' },
    { s: 'wren', t: 'That’s “thank you”. In very old navy. Nobody’s said that to this building in my lifetime.' },
    { s: 'wren', t: 'There’s an Observatory round the back, by the way. It’s been locked since the lamp went out.' },
    { s: 'wren', t: 'It’s just unlocked itself. I’d like you to be the one to find that alarming.' },
  ], fx: { flags: { chapter9Done: true }, lore: ['HYMN-9:2'], tideMarks: 2 } },
};

/** what Captain Harrow says when you walk up to her, by how far the two of you have got */
export function harrowIdle(won: (id: string) => boolean, flag: (k: string) => unknown, aff: number): Scene {
  const L: string[][] = [];
  if (!won('first_watch')) L.push(['The chart table is behind you. It has not moved.'], ['I have been told that you can swim. I would prefer that it did not come up.']);
  if (won('first_watch')) L.push(['The sea is calm. I do not trust it, but I have written “calm”.'], ['A ship is a promise made of steel. It is a poor material for it.', 'We had no other.']);
  if (won('milk_run')) L.push(['The goat song has reached the engine room. I have issued a memorandum.', 'They have set the memorandum to music.']);
  if (won('lanterns')) L.push(['You kept your place in the line.', 'I noticed. I am telling you that I noticed.']);
  if (flag('cassAboard')) L.push(['Your friend has been taught to tie a bowline. Your friend has tied it to my chair.', 'I was in the chair. Noted.']);
  if (won('paper_over_steel')) L.push(['The lantern man has asked for a taller box. He says you have given him ambitions.']);
  if (won('quiet_below')) L.push(['I listened to them breathing, under us. One forgets that the enemy breathes.', 'It is inconvenient, and I recommend it.']);
  if (won('harrows_hour')) L.push(['I slept. Four hours. I have entered it in the log as an incident.'], ['You know, now. You have not looked at me differently.', 'I had prepared a remark for if you did. I shall have to keep it.']);
  if (won('mourning_flagship')) L.push(['I do not know what I am for, without them to be sorry to.', 'It is a very roomy feeling. I am told that it is normal.'], ['The weather today is weather. You may read the log if you like.']);
  if (aff >= 45) L.push(['When you are ashore I set a place for you regardless. It is not sentiment. It is a table for six.']);
  const say = L[Math.floor(Math.random() * L.length)]; return { id: 'ilse_idle', who: 'ilse', lines: say.map((t) => ({ s: 'ilse' as const, t })) };
}
export function cassDeck(won: (id: string) => boolean): Scene {
  const L = [['I’ve been given a mop. It’s the most trusting thing anyone’s ever done to me.'], ['She does her rounds at four. Every night, ten past. Stands right there. I pretend to be a barrel.'], ['I asked what the medals were for. She said “attendance”.']];
  if (won('harrows_hour')) L.push(['She told me about the First Bell. All of it, standing up. Then she asked if I wanted soup.', 'I’ve had whole years with less in them than that soup.']);
  if (won('mourning_flagship')) L.push(['She laughed this morning. I was there. It sounded like something being unscrewed.']);
  const say = L[Math.floor(Math.random() * L.length)]; return { id: 'cass_deck', who: 'cassius', lines: say.map((t) => ({ s: 'cassius' as const, t })) };
}

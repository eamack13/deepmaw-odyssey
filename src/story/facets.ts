// What happens after the crystal has been turned (docs/worlds/refraction.md, 8 and 10): Wren wakes you, and there's a table to fill.
import type { CharId, GameState } from '../state/gamestate';
import type { FacetFact, Stood } from '../refraction/state';
import { registerQuests, type Ctx, type Scene, type Speaker } from './dialogue';

registerQuests({ q_supper: 'Get everyone to one table', q_supper_sit: 'Sit down to supper' });
const wren: Speaker = 'wren';

/** Eight ways for each way it can stand between you. [what she says, and what she does or says after it] */
export const KNOWS: Record<Stood, [string, string][]> = {
  loved: [
    ['You’re late.', 'Your tea’s not.'],
    ['There you are. I’d got as far as the second mug before I knew why.', 'Sit. It’s the chair you like. I think it’s the chair you like.'],
    ['I’ve been cross with somebody all morning. It’s you, isn’t it?', 'I’m not now. It’s annoying how fast it goes.'],
    ['Don’t say anything yet. I want to see if I can do it.', 'Two sugars. Ha.'],
    ['I left the lamp in the window. I told myself it was for boats.', 'It’s never once been for boats.'],
    ['You’ve got wet all down one side. The left one. You always come in left side first.', 'I don’t know how I know that. I’m keeping it.'],
    ['I dreamt you were on the stair. You were taking your time.', 'You were humming. You’ve no idea how badly you hum.'],
    ['Hello, stranger.', 'No. That’s not right, is it? Hello.'],
  ],
  friends: [
    ['Oh, it’s you. Good. Hold this.', 'Not like that. You always hold it like that.'],
    ['You’ll do. Can you reach that hook? No, you never can, can you?', 'I wonder why I said never.'],
    ['Mind the third step. You’ve—', 'I was going to say you’ve fallen on it before. How funny.'],
    ['I’ve a wick to cut and only the two hands. You’re just in time for once.', 'For once. Listen to me.'],
    ['You’ve a face I’ve told jokes to.', 'None of them were any good. You were very kind about it.'],
    ['I put out two mugs. I thought, who’s that for, you daft woman?', 'It was for you. That’s a load off.'],
    ['Diver. That’s right, isn’t it? It feels short for something.', 'Never mind. It’ll come back or it won’t.'],
    ['Don’t stand there dripping. You can drip by the stove.', 'There’s a mark on the floor where you do it. Look.'],
  ],
  cold: [
    ['I know you.', 'You can have the other chair. I’ll move the coat.'],
    ['We’ve met. I don’t think we finished.', 'It’s all right. We can start in the middle.'],
    ['You’re the one who doesn’t say much.', 'I’ve been thinking of things I should’ve asked. I had a list. It’s gone.'],
    ['I’d a feeling somebody was owed an answer. I don’t know if it’s you or me.', 'Sit down, anyway.'],
    ['You came back. I’d have put money on not.', 'I’d have lost it. I don’t mind.'],
    ['Oh. You.', 'I’m not being short with you. It’s only that you looked as if you’d a boat waiting.'],
    ['I had you down as weather. Something that passes.', 'Weather doesn’t wipe its feet. Thank you.'],
    ['Do you take milk? I ought to know that. It bothers me that I don’t.', 'Tell me again. I’ll write it down.'],
  ],
  cruel: [
    ['You again.', 'I’d already put out a second cup. Don’t read into it.'],
    ['I’ve a sore place I can’t find. It got worse when you came in.', 'It’s warm in here, at least. Shut the door behind you.'],
    ['I’ve been rude to you in my head all morning.', 'I expect you’d earned it. I expect I’ll stop.'],
    ['Somebody said something to me once and I’ve lost what it was. I’ve only got the feeling.', 'You can sit. I didn’t say you couldn’t sit.'],
    ['If you’re here to be clever, the lamps are down there and they don’t care.', 'If you’re not, there’s tea.'],
    ['I nearly didn’t open the door.', 'I nearly didn’t. That’s all. Come in.'],
    ['You look sorry. You can’t know what for. I don’t either.', 'Let’s neither of us know, then, and get on.'],
    ['I’ve forgiven you for something. I did it on Tuesday. I’ve no idea what it was.', 'It was a big one. I had to sit down.'],
  ],
  unknown: [
    ['…There you are.', 'You’ve got to stop doing that to your face.'],
    ['Say something. Say anything.', '…No, there. It’s the bit before you speak. That’s you.'],
    ['I’d have walked past you in the street.', 'I’d have stopped, though. A bit further on.'],
    ['Turn round. And back. No.', 'Hm. It’s the boots. I’d know those boots anywhere.'],
    ['Somebody’s painted over you.', 'It’s all right. It’s come through at the corners.'],
    ['I’ve got a picture of you, and you’re no help at all with it.', 'The hands are right. We’ll start with the hands.'],
    ['Are you a relation?', 'You’re not. You’re the whole thing. Goodness.'],
    ['Give me a minute. It’s like a word.', 'Got it. Don’t ask me to say it.'],
  ],
};
/** the one she says this time: not one she has said before, until she has said them all */
export function pickKnow(s: GameState): { key: string; say: [string, string] } {
  const r = s.refraction, st: Stood = r.past[r.past.length - 1]?.stood ?? 'friends', L = KNOWS[st], left = L.map((_, i) => i).filter((i) => !r.greeted.includes(st + i)), i = left.length ? left[(r.past.length * 5 + s.portrait.seed) % left.length] : s.loops % L.length;
  return { key: st + i, say: L[i] };
}
/** from the third Facet on: one true thing about the last one */
export function lastTime(s: GameState): string {
  const p: FacetFact | undefined = s.refraction.past[s.refraction.past.length - 1]; if (!p) return '';
  const w: Partial<Record<string, string>> = { deep: 'You smell of the bottom. It’s in the wool. It doesn’t wash out, I’ve tried. When did I try?', skyward: 'There’s a bit of paper wing in your hair. It’s been there for ages, by the look of it.', irontide: 'You’ve tank grease under one nail. I’ve been wanting to say so for what feels like years.', grotto: 'You’ve moss on your shoulder. He only does that to people he likes.', rush: 'You’ve still got a fairground ticket stuck to your boot.', armada: 'You stand like somebody who’s been on a deck. You’re waiting for the floor to move.', smallworld: 'You keep looking at the edge of things, as though you could walk round and see the back.', nexus: 'You know where the loose stone is. You stepped over it without looking.' };
  return p.eras.festival ? 'I had a dream about bread, and a lot of flags. You were in it, being given a ticket.' : w[p.world] ?? w.nexus!;
}

export const GUESTS = ['cassius', 'painter', 'brine', 'pip', 'gallow', 'gardener'] as const satisfies readonly CharId[];
/** who can be asked: the people you have met, in this Facet or before it */
export const guests = (s: GameState) => GUESTS.filter((g) => g === 'cassius' || g === 'painter' || g === 'brine' ? s.rel[g].met || g === 'cassius' : s.rel[g].met || g === 'pip');
export const asked = (s: GameState, g: string) => s.refraction.told.includes(g);
export const toAsk = (s: GameState) => guests(s).filter((g) => !asked(s, g));
const has = (g: string) => (c: Ctx) => asked(c.s, g);

export const FACETS: Record<string, Scene> = {
  recognise: { id: 'recognise', who: 'wren', lines: [
    { s: 'narr', t: 'She’s doing a wick. She looks up from it.' },
    { s: wren, t: (c) => pickKnow(c.s).say[0] },
    { s: 'narr', t: 'It’s quiet for about as long as a breath.' },
    { s: wren, t: (c) => pickKnow(c.s).say[1] },
    { s: wren, t: (c) => lastTime(c.s), cond: (c) => c.s.loops >= 2 },
  ], fx: { aff: { wren: 2 }, event: 'recognised' }, next: 'facet_table' },
  facet_table: { id: 'facet_table', who: 'wren', lines: [
    { s: wren, t: 'I got the long table out. I don’t know what came over me. It takes four people to lift, and there was only me.' },
    { s: wren, t: 'I think I wanted everybody at it. Just the once. All the ones who say they can’t.' },
    { s: wren, t: 'You ask them. They always say no to me. I’ll do the potatoes.' },
  ], fx: { quests: { q_supper: 'active' } } },
  table_empty: { id: 'table_empty', lines: [
    { s: 'narr', t: (c) => { const n = toAsk(c.s).length, g = guests(c.s).length; return n === g ? 'A long table, a clean cloth, and a card in front of every chair. All the cards are blank.' : `A long table. ${g - n} of the ${g} cards have names on, in Wren’s capitals.`; } },
    { s: 'narr', t: 'Cass is down by the Steps, as if by accident.', cond: (c) => !asked(c.s, 'cassius') },
    { s: 'narr', t: 'The Painter’s on the east side of the square, pretending to look at a wall.', cond: (c) => !asked(c.s, 'painter') },
    { s: 'narr', t: 'Mother Brine’s behind her counter in the Market.', cond: (c) => guests(c.s).includes('brine') && !asked(c.s, 'brine') },
    { s: 'narr', t: 'You could leave word for Pip and Bramble at the Sky Stair.', cond: (c) => !asked(c.s, 'pip') },
    { s: 'narr', t: 'You could leave word for Gallow at the Iron Gate.', cond: (c) => guests(c.s).includes('gallow') && !asked(c.s, 'gallow') },
    { s: 'narr', t: 'You could shout down the Well for the Gardener. Gently.', cond: (c) => guests(c.s).includes('gardener') && !asked(c.s, 'gardener') },
  ] },
  sup_wren: { id: 'sup_wren', who: 'wren', lines: [
    { s: wren, t: (c) => { const n = toAsk(c.s).length; return n === 0 ? 'That’s everyone. They all said yes. I’ve gone and peeled too many. Go on, sit down before they change their minds.' : n === 1 ? 'One more. There’s always one more.' : `${['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][n]} still to ask. I’m not worried. I’ve only counted the forks four times.`; } },
  ] },
  sup_cassius: { id: 'sup_cassius', who: 'cassius', lines: [
    { s: 'cassius', t: 'Supper. With people. What’s the catch?' }, { s: 'you', t: 'There’s potatoes.' },
    { s: 'cassius', t: 'I’m busy. I’ve got a thing.' },
    { s: 'narr', t: 'Cass looks at the table for a while. There’s nothing in Cass’s hands, and no sign of a thing.' },
    { s: 'cassius', t: 'What time’s the thing? The other thing. Yours.' },
  ], fx: { aff: { cassius: 4 }, event: 'ask:cassius' } },
  sup_painter: { id: 'sup_painter', who: 'painter', lines: [
    { s: 'painter', t: 'All of them at once, darling? In that light?' },
    { s: 'painter', t: 'Eight faces, and every one of them chewing (nobody’s ever painted chewing. There’s a reason).' },
    { s: 'painter', t: 'I’ll come. I’ll sit at the end, where I can see it go wrong.' },
  ], fx: { aff: { painter: 4 }, event: 'ask:painter' } },
  sup_brine: { id: 'sup_brine', who: 'brine', lines: [
    { s: 'brine', t: 'Free supper? Who’s paying for the free supper?' }, { s: 'you', t: 'Nobody.' },
    { s: 'brine', t: 'Then it’s somebody I haven’t thought of. Mortimer, we’re going out.' },
    { s: 'narr', t: 'Mortimer puts up one claw. He’s got a bow tie on it. He must’ve had it ready.' },
  ], fx: { aff: { brine: 4 }, event: 'ask:brine' } },
  sup_pip: { id: 'sup_pip', who: 'pip', lines: [
    { s: 'narr', t: 'You pin a card to the rail and give the rope a tug. It goes up. After a while it comes down again, with a different card on it.' },
    { s: 'pip', t: 'YES. Bramble says yes as well. She says to ask what we can bring, so what can we bring?' },
    { s: 'pip', t: 'P.S. She’s bringing jam. P.P.S. It’s quite a lot of jam.' },
  ], fx: { aff: { pip: 4 }, event: 'ask:pip' } },
  sup_gallow: { id: 'sup_gallow', who: 'gallow', lines: [
    { s: 'narr', t: 'You tell the wire. It clicks to itself, a long way off, and then it clicks back.' },
    { s: 'gallow', t: 'Supper. Received. Is it an order?' }, { s: 'you', t: 'No.' },
    { s: 'gallow', t: '…Then I’ll have to think what I want. Stand by.' },
    { s: 'gallow', t: 'I want to come. That took a minute. I’ll wipe my feet. All of them.' },
  ], fx: { aff: { gallow: 4 }, event: 'ask:gallow' } },
  sup_gardener: { id: 'sup_gardener', who: 'gardener', lines: [
    { s: 'narr', t: 'You say it down the Well, not very loudly. You wait. A leaf comes up, on the breath of it.' },
    { s: 'gardener', t: 'Mm. Supper. I’ll be asleep, but I can be asleep there.' },
    { s: 'gardener', t: 'Start without me. I started last spring.' },
  ], fx: { aff: { gardener: 4 }, event: 'ask:gardener' } },
  supper: { id: 'supper', who: 'wren', lines: [
    { s: 'narr', t: 'They come. It takes a good while. Nobody wants to be the first, so for ten minutes the whole of them stand about admiring the fountain.' },
    { s: wren, t: 'Sit anywhere. Not there. Not there either. There.' },
    { s: 'cassius', t: 'I’m not staying long.', cond: has('cassius') },
    { s: 'brine', t: 'That’s a nice fork. What do you want for that fork?', cond: has('brine') },
    { s: 'gallow', t: 'Permission to pass the salt.', cond: has('gallow') },
    { s: 'pip', t: 'You don’t need permission, Sergeant! You just— oh. You’ve passed all of it.', cond: (c) => asked(c.s, 'pip') && asked(c.s, 'gallow') },
    { s: 'gardener', t: 'Mm.', cond: has('gardener') },
    { s: 'narr', t: 'The potatoes are burnt on one side. Everybody has some more.' },
    { s: 'painter', t: 'Nobody move, darlings.', cond: has('painter') },
    { s: 'narr', t: 'Everybody moves.' },
    { s: 'cassius', t: 'Is there any more of the jam?', cond: (c) => asked(c.s, 'cassius') && asked(c.s, 'pip') },
    { s: 'narr', t: 'Somebody starts the hymn, the slow one, and gets the second line wrong. Four other people get it wrong in the same place.' },
    { s: wren, t: 'We’ve done this before.' },
    { s: 'narr', t: 'It goes quiet. You can hear the lamp.' },
    { s: wren, t: 'It wasn’t as good as this. The time before. I burnt both sides.' },
  ], choices: [
    { t: 'Stay until the end.', to: 'supper_stay', fx: { traits: { warmth: 2 }, aff: { wren: 5 } } },
    { t: 'Help with the plates.', to: 'supper_plates', fx: { traits: { guard: -1 }, aff: { wren: 5, cassius: 3 } } },
  ] },
  supper_stay: { id: 'supper_stay', lines: [
    { s: 'narr', t: 'You stay until the candles are flat. The Gardener’s been moved twice, and hasn’t noticed. Someone’s put a coat round you. You don’t find out whose.' },
  ], fx: { event: 'supped' }, next: 'supper_end' },
  supper_plates: { id: 'supper_plates', lines: [
    { s: 'narr', t: 'You wash and Cass dries. Neither of you says a word about it. There’s one plate more than there were people, and it’s been used.' },
  ], fx: { event: 'supped' }, next: 'supper_end' },
  supper_end: { id: 'supper_end', who: 'wren', lines: [
    { s: wren, t: 'Look up.' },
    { s: 'narr', t: 'The Lighthouse has been warming itself at you all evening. It’s ready for every one of its lamps.' },
    { s: wren, t: 'Whenever you like. It doesn’t have to be tonight. But it could.' },
  ], fx: { quests: { q_supper: 'done' }, aff: { wren: 4, cassius: 4, painter: 3, brine: 3, pip: 3, gallow: 3, gardener: 3 }, tideMarks: 3 } },
  facet_lamp: { id: 'facet_lamp', who: 'wren', lines: [{ s: wren, t: 'It’s got enough. It doesn’t mind where from, this time. Stand back a bit. You always stand too near.' }], fx: { event: 'kindle' } },
  facet_after: { id: 'facet_after', who: 'wren', lines: [
    { s: wren, t: 'I thought that would feel like the first time. It felt like the time you know the words to.', cond: (c) => c.lit < 12 },
    { s: wren, t: 'That’s the twelve. The Stair’s open. It was open anyway. I only like to say so.', cond: (c) => c.lit >= 12 },
  ] },
  facet_idle: { id: 'facet_idle', who: 'wren', lines: [{ s: wren, t: (c) => ['It’ll take light from anywhere, now. I think it’s stopped being fussy. I think I have.', 'Somebody’s moved the bell by about an inch. Don’t look at me. I’d have moved it back.', 'I keep starting to tell you things, and you nod before I’ve got to the end.', 'You can go up whenever you like. I’ll be here. I’ve checked.'][(c.s.loops + c.lit) % 4] }] },
};

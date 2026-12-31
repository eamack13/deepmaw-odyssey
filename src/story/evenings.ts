// Evenings (docs/story.md): the part of the day after the lamps are done. Wren has twenty minutes, now and then; Cass happens to be passing.
// Each is one scene somewhere in the town, sitting or standing together. Nothing is missed for good: they'll ask again.
import type { CharId, GameState } from '../state/gamestate';
import type { Ctx, Scene, Speaker } from './dialogue';

const wren: Speaker = 'wren', cass: Speaker = 'cassius', narr: Speaker = 'narr';
export type Stage = 'steps' | 'gallery' | 'square' | 'awning' | 'pier';
export type Who = 'wren' | 'cassius';
export interface Evening { id: string; who: Who; stage: Stage; aff: number; lamps: number; /** worth having again in another life */ again?: boolean; when?: (s: GameState) => boolean }
const f = (s: GameState, k: string) => s.odyssey.flags[k];
const lit = (s: GameState) => (s.loops > 0 ? 12 : s.odyssey.lampsLit);
export const EVENINGS: Evening[] = [
  { id: 'ev_w1', who: 'wren', stage: 'steps', aff: 10, lamps: 2, again: true }, { id: 'ev_w2', who: 'wren', stage: 'gallery', aff: 18, lamps: 4 },
  { id: 'ev_w3', who: 'wren', stage: 'square', aff: 26, lamps: 7 }, { id: 'ev_w4', who: 'wren', stage: 'awning', aff: 32, lamps: 8 },
  { id: 'ev_w5', who: 'wren', stage: 'gallery', aff: 40, lamps: 9, again: true }, { id: 'ev_w6', who: 'wren', stage: 'steps', aff: 40, lamps: 11, again: true, when: (s) => !!f(s, 'ledgerSigned') || s.loops > 0 },
  { id: 'ev_c1', who: 'cassius', stage: 'pier', aff: 6, lamps: 2, again: true }, { id: 'ev_c2', who: 'cassius', stage: 'steps', aff: 14, lamps: 4 },
  { id: 'ev_c3', who: 'cassius', stage: 'square', aff: 20, lamps: 6 }, { id: 'ev_c4', who: 'cassius', stage: 'pier', aff: 26, lamps: 8, again: true, when: (s) => !!f(s, 'cassTrophiesKnown') || s.loops > 0 },
  { id: 'ev_c5', who: 'cassius', stage: 'gallery', aff: 32, lamps: 10, again: true },
];
export const EVENING = Object.fromEntries(EVENINGS.map((e) => [e.id, e]));
/** had already, in this life; or in one that's over, and only worth having once */
const had = (s: GameState, e: Evening) => !!f(s, 'eve_did_' + e.id) || (s.loops > 0 && !e.again && !!f(s, 'eve_past_' + e.id));
export const nextEvening = (s: GameState, who: Who) => EVENINGS.find((q) => q.who === who && !had(s, q)) ?? null;
/** the next evening somebody has in them, if they've one tonight: they want to know you well enough, and to have had some life in between */
export function dueEvening(s: GameState, who: Who): Evening | null {
  const e = nextEvening(s, who); if (!e || !s.rel[who].met || lit(s) < e.lamps || s.rel[who].aff < e.aff || (e.when && !e.when(s))) return null;
  const last = f(s, 'eve_time'); if (last === undefined) return e; return s.time.total - Number(last) > 720 || Number(f(s, 'eve_lamp')) !== s.odyssey.lampsLit ? e : null;
}
export function spent(s: GameState, id: string) { const e = EVENING[id]; if (!e) return; const F = s.odyssey.flags; F['eve_did_' + id] = true; F['eve_past_' + id] = true; F.eve_time = s.time.total; F.eve_lamp = s.odyssey.lampsLit; }

/** you said another night: they'll ask again, in a while */
export function notTonight(s: GameState) { s.odyssey.flags.eve_time = s.time.total - 360; s.odyssey.flags.eve_lamp = s.odyssey.lampsLit; }

const loved = (c: Ctx, w: CharId) => c.s.rel[w].romance;
const again = (t: string): { s: Speaker; t: string; cond: (c: Ctx) => boolean } => ({ s: narr, t, cond: (c) => c.s.loops > 0 });
/** may you say the other thing? One person at a time, and Cass can't wait for ever */
export const mayLove = (s: GameState, who: Who) => !s.rel.wren.romance && !s.rel.cassius.romance && !(who === 'cassius' && f(s, 'cassIlse'));
const over = (id: string, lines: Scene['lines'], fx: Scene['fx'] = {}): Scene => ({ id, lines, fx: { ...fx, event: 'eveningOver' } });

export const EVENING_SCENES: Record<string, Scene> = {
  ask_wren: { id: 'ask_wren', who: 'wren', lines: [{ s: wren, t: (c) => ({ ev_w1: 'The wicks are in. I’ve got twenty minutes. I’ve got a flask. I’m only saying what I’ve got.', ev_w2: 'Come up to the gallery. Bring your hands.', ev_w3: 'There’s nobody in the square. There’s a band, mind, over the water. I’m going to stand near it.', ev_w4: 'It’s coming on to rain. I know a place to watch it from.', ev_w5: 'I’d like to show you something. Up there. It isn’t a thing, exactly.', ev_w6: 'It’s warm. The Steps are dry, for once. Are you busy?' } as Record<string, string>)[nextEvening(c.s, 'wren')?.id ?? ''] ?? 'Twenty minutes?' }],
    choices: [{ t: 'Go with her.', fx: { event: 'evening:wren' } }, { t: '“Another night.”', to: 'ask_no_w' }] },
  ask_no_w: { id: 'ask_no_w', lines: [{ s: wren, t: 'It’ll keep. I’ve a good lid on it.' }], fx: { event: 'eveningNo' } },
  ask_cassius: { id: 'ask_cassius', who: 'cassius', lines: [{ s: cass, t: (c) => ({ ev_c1: 'I’m going to the end of the pier. I’ll be there first. You could be there second. It’s a good second.', ev_c2: 'Sit down, Diver, you look as if you’re standing up. Not here. Down there, where it’s dry.', ev_c3: 'You’ve never seen me juggle. People ask. They ask me to stop, mostly.', ev_c4: 'Pier. Now. I’ve got something to say and I’m only going to say it badly once.', ev_c5: 'I need an opinion. Yours will do. Somewhere high up, so I can jump.' } as Record<string, string>)[nextEvening(c.s, 'cassius')?.id ?? ''] ?? 'Coming?' }],
    choices: [{ t: 'Go with her.', fx: { event: 'evening:cassius' } }, { t: '“Not tonight.”', to: 'ask_no_c' }] },
  ask_no_c: { id: 'ask_no_c', lines: [{ s: cass, t: 'Fine. Good. I was busy anyway. I’ll be busy over there, if you want to look.' }], fx: { event: 'eveningNo' } },

  // ---------------------------------------------------------------- Wren
  ev_w1: { id: 'ev_w1', who: 'wren', lines: [
    again('You’ve got the cup with the glue in it before she’s said which is which.'),
    { s: narr, t: 'She’s brought a flask and two cups. One of the cups has been broken and glued. She gives you the other.' },
    { s: wren, t: 'I don’t do this. I sit down, sometimes. This is that, with somebody in the way.' },
    { s: wren, t: 'You can see four streets from here, now. Last winter it was one. I used to say good night to it. It seemed rude not to.' },
  ], choices: [{ t: '“What did it say?”', to: 'w1_said', fx: { traits: { mirth: 1 }, aff: { wren: 3 } } }, { t: '“Good night, four streets.”', to: 'w1_four', fx: { traits: { warmth: 1 }, aff: { wren: 4 } } }, { t: 'Drink your tea, and look at it with her.', to: 'w1_tea', fx: { traits: { guard: 1 }, aff: { wren: 3 } } }] },
  w1_said: over('w1_said', [{ s: wren, t: 'It was a street. It had manners. It didn’t say anything.' }, { s: wren, t: 'One night it did, a bit. It was a cat. I’ve not told anybody that.' }]),
  w1_four: over('w1_four', [{ s: narr, t: 'Four streets off, somebody turns a lamp down. It’s only bedtime. You both look at it for longer than that.' }, { s: wren, t: 'Don’t. Now I’ll have to do all four.' }]),
  w1_tea: over('w1_tea', [{ s: narr, t: 'It’s terrible tea. It’s been made by somebody who was thinking of something else, very carefully.' }, { s: wren, t: 'You’re good at that. Most people have to fill it in.' }]),

  ev_w2: { id: 'ev_w2', who: 'wren', lines: [
    { s: narr, t: 'The gallery’s cold, and it hums. She puts a pair of scissors in your glove and turns your wrist until it’s right.' },
    { s: wren, t: 'You take off the black, and you leave the brown. Less than you think. Less than that. There.' },
    { s: wren, t: 'My mother sang when she did it. Father counted. I swear at it. It’s the same wick.' },
    { s: narr, t: 'The flame stands up straight, like somebody who’s been spoken to. Her hand’s still on your wrist. She’s looking at the wick.' },
  ], choices: [{ t: '“Sing, then.”', to: 'w2_sing', fx: { traits: { courage: 1 }, aff: { wren: 4 } } }, { t: '“What did he count?”', to: 'w2_count', fx: { traits: { sorrow: 1 }, aff: { wren: 4 } } }, { t: 'Swear at the wick.', to: 'w2_swear', fx: { traits: { mirth: 2 }, aff: { wren: 5 } } }] },
  w2_sing: over('w2_sing', [{ s: wren, t: 'No.' }, { s: narr, t: 'You’re halfway down the ladder when it starts, up there, very quietly, and mostly wrong. You stand on the rung you’re on until it’s finished.' }]),
  w2_count: over('w2_count', [{ s: wren, t: 'Turns. A hundred and forty to a full wind. He’d stop at a hundred and thirty-nine and look at me, and I’d say it.' }, { s: wren, t: 'I still stop. I don’t know who I think’s going to say it.' }]),
  w2_swear: over('w2_swear', [{ s: narr, t: 'You say a word that you learned from a crab. It goes all the way round the gallery and comes back.' }, { s: wren, t: 'That’s good. That’s very good. That one’s going in the logbook.' }]),

  ev_w3: { id: 'ev_w3', who: 'wren', lines: [
    { s: narr, t: 'Across the water the Rush is still going. By the time it gets here it’s only the slow half of the tune.' }, { s: wren, t: 'I don’t dance. I want that understood. I’m going to stand here, and I may move.' }, { s: wren, t: 'You’re wearing eleven stone of lead. I don’t see that either of us has got anything to be proud of.' },
  ], choices: [{ t: 'Hold out your hand.', to: 'w3_dance', fx: { traits: { courage: 1, warmth: 1 }, aff: { wren: 6 } } }, { t: '“I’ll stand here. I may move.”', to: 'w3_near', fx: { traits: { mirth: 1 }, aff: { wren: 5 } } }] },
  w3_dance: over('w3_dance', [{ s: narr, t: 'You go round. That’s all it is, really: round, and mind the drain. The boots ring on every third beat, and it isn’t the right one.' }, { s: wren, t: 'You’re leading.' }, { s: 'you', t: '“I thought you were.”' }, { s: wren, t: 'Then who’s — no. Leave it. It’s going quite well.' }]),
  w3_near: over('w3_near', [{ s: narr, t: 'You stand next to each other, and you both move, slightly. Anybody looking would say that you were two people waiting for something.' }, { s: wren, t: 'This is the best dance I’ve been to.' }]),

  ev_w4: { id: 'ev_w4', who: 'wren', lines: [
    { s: narr, t: 'It’s a small awning. It was put up for one cheese. You stand under it with your shoulders in, and the rain comes down all round like a curtain.' },
    { s: wren, t: 'Mara Vey came. She was polite. She says if I let it go out, the sea would go home. She might be right. That’s what’s the matter with her.' },
    { s: wren, t: 'If it was only a tower. If there wasn’t a light. Would you still come up the Steps?' },
  ], choices: [{ t: '“I’d want to know who was in it.”', to: 'w4_who', fx: { traits: { warmth: 2 }, aff: { wren: 6 } } }, { t: '“I’d bring a lamp.”', to: 'w4_lamp', fx: { traits: { wonder: 1 }, aff: { wren: 5 } } }, { t: '“I don’t know.”', to: 'w4_know', fx: { traits: { guard: -2 }, aff: { wren: 4 } } }] },
  w4_who: over('w4_who', [{ s: narr, t: 'She doesn’t say anything. The rain does. After a bit she moves over, so that you’re out of the drip and she’s in it.' }]),
  w4_lamp: over('w4_lamp', [{ s: wren, t: 'You would, too. You’d bring a lamp to a lighthouse.' }, { s: wren, t: 'You did. You’ve brought me about eight.' }]),
  w4_know: over('w4_know', [{ s: wren, t: 'No. Nor do I.' }, { s: wren, t: 'That’s the first thing anybody’s said about it that I believe.' }]),

  ev_w5: { id: 'ev_w5', who: 'wren', lines: [
    again('You know what the cloth’s for. You’d know it anywhere. You sit down where you always sit, and find it’s warm.'),
    { s: narr, t: 'She’s turned the lens by hand, so that it shines on nothing: a long white road over the water, and nobody on it.' },
    { s: wren, t: 'I look down that every night. I’ve looked down it so long I’d stopped wondering what I’d do if somebody came up it.' },
    { s: wren, t: 'Then you came up the side. Dripping. I’d not planned for the side.' }, { s: narr, t: 'She’s got a cloth in her hands. She’s been cleaning the same bit of brass since you got here.' },
  ], choices: [
    { t: '“I’d like to stay. I mean with you.”', to: 'w5_love', fx: { romance: 'wren', aff: { wren: 12 }, traits: { courage: 1, guard: -2 } }, cond: (c) => mayLove(c.s, 'wren') },
    { t: '“You’re the best friend I’ve got. I checked.”', to: 'w5_friend', fx: { aff: { wren: 10 }, traits: { warmth: 2 } } },
    { t: '“The brass is clean, Wren.”', to: 'w5_brass', fx: { aff: { wren: 6 }, traits: { mirth: 1 } } }] },
  w5_love: over('w5_love', [{ s: narr, t: 'The cloth stops.' }, { s: wren, t: 'You’re sure. You’ve thought about it. You know I’m like this in the mornings as well.' }, { s: wren, t: 'All right. Yes. I’m going to say that once, and then I’m going to go and be busy.' }, { s: narr, t: 'She isn’t busy. She takes hold of two of your fingers, as if they’re something she’s been asked to mind. Out on the water, the road’s still there. Neither of you looks at it.' }], { flags: { lovesWren: true }, history: ['#ffcf8a'] }),
  w5_friend: over('w5_friend', [{ s: wren, t: 'You checked.' }, { s: 'you', t: '“There was a crab. You won.”' }, { s: wren, t: 'I’ve not had one of those since school. I don’t know where you keep them. Sit there. No, there, it’s warm.' }], { flags: { friendWren: true } }),
  w5_brass: over('w5_brass', [{ s: wren, t: 'So it is.' }, { s: narr, t: 'She folds the cloth in four, puts it in her pocket, and doesn’t know what to do with her hands. You stay until the lamp wants winding. It’s a good night. It’s all it has to be.' }]),

  ev_w6: { id: 'ev_w6', who: 'wren', lines: [
    { s: narr, t: 'The same step. The same two cups. She gives you the one with the glue.' }, { s: wren, t: 'You’ve earned the bad one.' },
    { s: wren, t: 'I’ve signed your name so many times I’d got used to it being ink. {name}. It’s odd. It’s got a noise.', cond: (c) => !!c.s.odyssey.name },
    { s: narr, t: 'She leans on you as you’d lean on a wall you’d built yourself. Quite soon she’s asleep. Your arm goes dead. You wouldn’t move it for the whole sea.', cond: (c) => loved(c, 'wren') },
    { s: wren, t: 'I’m not going to say anything else. I’ve a friend who knows how to sit.', cond: (c) => !loved(c, 'wren') },
    { s: narr, t: 'You count the streets. You get to eleven, and then you stop counting, because there isn’t a dark one left to start from.' },
  ], fx: { aff: { wren: 8 }, traits: { warmth: 1, sorrow: -1 }, event: 'eveningOver' } },

  // ---------------------------------------------------------------- Cass
  ev_c1: { id: 'ev_c1', who: 'cassius', lines: [
    again('She’s kept you the half without the bite in it. She doesn’t know why she knows you’d ask.'),
    { s: cass, t: 'Eleven minutes. Not that I was counting. I was here, and there was a clock.' }, { s: narr, t: 'She’s got a sandwich. It’s been cut in half, very exactly, and there’s a bite out of one of the halves.' }, { s: cass, t: 'I was testing it. It’s an exploding sandwich, some of the time. You’re welcome.' },
    { s: cass, t: 'Everybody comes here to look at the sea. I come to look at them giving up. Two minutes, most people. My record’s four hours.' },
  ], choices: [{ t: '“What were you looking for?”', to: 'c1_what', fx: { traits: { wonder: 1 }, aff: { cassius: 4 } } }, { t: '“Bet I can do five.”', to: 'c1_bet', fx: { traits: { courage: 1 }, aff: { cassius: 5 } } }] },
  c1_what: over('c1_what', [{ s: cass, t: 'The edge. Somebody has to find it first.' }, { s: cass, t: 'And there was nobody at home, that time. Which is restful. I’m a very restful person. Eat your half.' }]),
  c1_bet: over('c1_bet', [{ s: narr, t: 'You don’t do five. Nobody mentions it. At about two and a half she gives you the rest of the sandwich, and looks the other way while you eat it.' }, { s: cass, t: 'I’m calling that a draw. It isn’t. But I’m calling it.' }]),

  ev_c2: { id: 'ev_c2', who: 'cassius', lines: [
    { s: narr, t: 'She’s mending the red scarf. She’s bad at it. It’s got more thread in it than wool, and none of it’s the same red.' }, { s: cass, t: 'It’s nine hundred years old, and it belonged to a queen. All right. It’s from a stall. All right, it was on the ground.' },
    { s: cass, t: 'Here. Hold my helmet. Careful. That’s been to the bottom of the world.' }, { s: narr, t: 'There isn’t a scratch on it. There isn’t a scratch on it anywhere. You can see your whole self in it, upside down.' },
  ], choices: [{ t: 'Say nothing about it.', to: 'c2_kind', fx: { traits: { warmth: 2 }, aff: { cassius: 6 } } }, { t: '“It’s very clean.”', to: 'c2_clean', fx: { traits: { guard: -1 }, aff: { cassius: 3 } } }, { t: 'Thread the needle for her.', to: 'c2_thread', fx: { traits: { warmth: 1 }, aff: { cassius: 5 } } }] },
  c2_kind: over('c2_kind', [{ s: narr, t: 'You give it back the right way up. She looks at you, and at it, and puts it down very gently where neither of you has to see it.' }, { s: cass, t: '…You’re all right, Diver. For somebody so slow.' }]),
  c2_clean: over('c2_clean', [{ s: cass, t: 'I polish it. After. Every time. It takes hours.' }, { s: cass, t: 'It’s a very good polish.' }]),
  c2_thread: over('c2_thread', [{ s: narr, t: 'It takes four goes, in gloves. She doesn’t laugh until the third.' }, { s: cass, t: 'I could have done that. I did do that. I just did it before you were looking.' }]),

  ev_c3: { id: 'ev_c3', who: 'cassius', lines: [
    { s: cass, t: 'Three pearls. One Cass. No net. There’s never been a net.' }, { s: narr, t: 'One goes up. Two go up. Three go up, and for about as long as it takes to say so, it’s the best thing you’ve ever seen anybody do.' }, { s: narr, t: 'Then it’s raining pearls. One of them goes down the drain. You both listen to it, for a long time.' }, { s: cass, t: 'That’s how it ends. That’s the trick. It’s meant to be sad.' },
  ], choices: [{ t: 'Clap. Mean it.', to: 'c3_clap', fx: { traits: { warmth: 1 }, aff: { cassius: 6 } } }, { t: '“Show me how.”', to: 'c3_how', fx: { traits: { mirth: 1, wonder: 1 }, aff: { cassius: 6 } } }] },
  c3_clap: over('c3_clap', [{ s: narr, t: 'Lead gloves don’t clap so much as knock. She bows to the drain, to a bin, and last of all, and lower, to you.' }, { s: cass, t: 'Don’t tell Wren that I dropped one.' }, { s: 'wren', t: 'I can see you from here, Thorne.' }]),
  c3_how: over('c3_how', [{ s: cass, t: 'You throw the next one before you’re ready. That’s all it is. That’s all anything is.' }, { s: narr, t: 'She stands behind you, and moves your arms. You drop eleven. She counts them out loud, and by eleven she’s crying with laughing, and not hiding it, for once.' }]),

  ev_c4: { id: 'ev_c4', who: 'cassius', lines: [
    again('She’s going to say something, and it’s going to have a boast on the front of it. You wait for the back.'),
    { s: cass, t: 'You know, then. About the trophies. I found your things lying about and I said they were mine. All of them. For years.' }, { s: cass, t: 'I’ve never been first to anything. I get there, and it’s all warm, and there’s a chair that somebody’s just got up from.' }, { s: cass, t: 'I hated you. I’d never met you. I used to put my foot in your footprints, to see. Then you walked up the Steps and asked my name.' }, { s: narr, t: 'She’s looking at the sea very hard, as if it’s going to be in a test.' },
  ], choices: [
    { t: '“You were first to one thing. I’d like it to be you.”', to: 'c4_love', fx: { romance: 'cassius', aff: { cassius: 14 }, traits: { courage: 2 } }, cond: (c) => mayLove(c.s, 'cassius') },
    { t: '“Come along with me, then. Next to. Not behind.”', to: 'c4_friend', fx: { aff: { cassius: 10 }, traits: { warmth: 2 } } },
    { t: '“I’d have shared.”', to: 'c4_share', fx: { aff: { cassius: 5 }, traits: { sorrow: 1 } } }] },
  c4_love: over('c4_love', [{ s: cass, t: 'That’s — you can’t just — I had a whole speech. I had a bit with a sword in it.' }, { s: narr, t: 'She kisses the glass of your helmet. It leaves a mark. The fish looks at it for some time.' }, { s: cass, t: 'First. I was first. You’re a witness. Don’t you dare wash that.' }], { flags: { lovesCass: true }, history: ['#c9d6ff'] }),
  c4_friend: over('c4_friend', [{ s: cass, t: 'Next to. I’ve never tried it. Which side?' }, { s: 'you', t: '“Either.”' }, { s: cass, t: 'I’ll take the left. It’s the winning side. I’ve decided that just now, so I’m first at it.' }], { flags: { friendCass: true } }),
  c4_share: over('c4_share', [{ s: cass, t: 'I know. That’s what was so annoying about you. You left the good ones where I’d find them.' }, { s: narr, t: 'You didn’t. You don’t think you did. You don’t say so.' }]),

  ev_c5: { id: 'ev_c5', who: 'cassius', lines: [
    { s: narr, t: 'She’s got her helmet under her arm and a hammer in the other hand.', cond: (c) => loved(c, 'cassius') },
    { s: cass, t: 'I want a dent in it. A real one. I want you to do it, and I want to say how I got it, for the rest of my life, and for it to be true.', cond: (c) => loved(c, 'cassius') },
    { s: narr, t: 'It takes you three goes to hit it. It’s a very small dent. She puts the helmet on, and she looks at the whole city through it, and she can’t stop touching the place.', cond: (c) => loved(c, 'cassius') },
    { s: cass, t: 'I got this off somebody I love. There. It’s out. You’ve got the hammer, so you can’t say anything.', cond: (c) => loved(c, 'cassius') },
    { s: cass, t: 'I’ve bought somebody a kettle. A certain captain. It’s got a dent in it. She likes things that have been somewhere.', cond: (c) => !loved(c, 'cassius') && !!c.flag('cassIlse') },
    { s: cass, t: 'Is a kettle too much? It’s too much. It says “I’ve imagined your kitchen.” I’ll throw it in the sea. No. You take it. No, give it back.', cond: (c) => !loved(c, 'cassius') && !!c.flag('cassIlse') },
    { s: narr, t: 'You tell her it’s a good kettle. She holds it on her knee all the way through the sunset, like somebody else’s baby.', cond: (c) => !loved(c, 'cassius') && !!c.flag('cassIlse') },
    { s: cass, t: 'I thought I’d want to be up here on my own. First one up, last one down. It turns out that it’s only a view.', cond: (c) => !loved(c, 'cassius') && !c.flag('cassIlse') },
    { s: cass, t: 'It’s better with an idiot in it. That’s all. That was the opinion. You can go. Don’t, though.', cond: (c) => !loved(c, 'cassius') && !c.flag('cassIlse') },
  ], fx: { aff: { cassius: 8 }, traits: { warmth: 1 }, event: 'eveningOver' } },
};

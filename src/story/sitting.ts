// The last sitting (docs/story.md: the Painter, ally or villain). They said they'd ask again, and less nicely.
// Hold still and they finish you, and you stay that way. Or put your thumb in it. Neither is for ever.
import type { GameState } from '../state/gamestate';
import type { Scene } from './dialogue';

/** they ask again once the twelfth lamp's lit, or in any life after; until you've been through it once */
export const maySit = (s: GameState) => !!s.odyssey.flags.metPainter && !s.odyssey.flags.satDone && !s.odyssey.flags.painterDone && (s.loops > 0 || (s.odyssey.lampsLit >= 12 && !!s.odyssey.flags.painterAsked));

export const SITTING_SCENES: Record<string, Scene> = {
  sit_call: { id: 'sit_call', who: 'painter', lines: [
    { s: 'narr', t: 'The Studio door shuts behind you. It’s a hinge that wants oil. All the same, you didn’t hear it want any on the way in.' },
    { s: 'painter', t: 'I said I’d ask again, and less nicely. So here’s less nicely: I’ve already begun.' },
    { s: 'painter', t: 'It’s very nearly you. All it needs is for you to stop. A minute would do it (a minute, and then all the others).' },
    { s: 'painter', t: 'They’ve cleared a wall at the Gallery. North light. Nobody will ever paint over you, darling. I had it put in writing.' },
    { s: 'narr', t: 'The paint’s wet. It’s got your fish in it. The brush comes up, and you find that it’s quite hard to move.' },
  ], choices: [
    { t: 'Sit.', to: 'sit_begin' }, { t: '“Not today.”', to: 'sit_not' },
  ] },
  sit_begin: { id: 'sit_begin', who: 'painter', lines: [{ s: 'painter', t: 'Chin up. There. Now: don’t.' }], fx: { event: 'sitting' } },
  sit_not: { id: 'sit_not', who: 'painter', lines: [{ s: 'painter', t: 'It won’t dry. It’s waited for you before. It’s got very good at it.' }] },
  sit_thumb: { id: 'sit_thumb', who: 'painter', lines: [
    { s: 'narr', t: 'The brush stops. There’s a great deal of paint on your glove, and on the canvas there’s somebody halfway through being somebody else.' },
    { s: 'painter', t: 'You’ve put your thumb in it.' },
    { s: 'narr', t: 'They look at it for a long time, with their head on one side. You wait to be shouted at.' },
    { s: 'painter', t: 'Nobody’s ever touched one. They stand well back. They hold a glass of something, and they stand well back.' },
    { s: 'painter', t: 'It’s moving. Look at that. I’ve spent (I won’t say how long) getting them to stop, and the best thing in the room’s a smear.' },
  ], choices: [
    { t: '“Do yours.”', to: 'sit_yours', fx: { traits: { warmth: 2 }, aff: { painter: 20 }, flags: { painterMarked: true } } },
    { t: '“I’ll come back tomorrow. I’ll be different.”', to: 'sit_tomorrow', fx: { traits: { mirth: 1, wonder: 1 }, aff: { painter: 14 } } },
  ], fx: { flags: { painterThumb: true, satDone: true, painterFriend: true }, history: ['#e8a0c8'] } },
  sit_yours: { id: 'sit_yours', who: 'painter', lines: [
    { s: 'narr', t: 'You hold up your thumb. They go very still. They’re good at it. Then they bend down, and lift the brim of the hat, not much.' },
    { s: 'narr', t: 'You put your thumb where a face would be. When you take it away there’s a mark there. It isn’t a face. It’s a good deal more than there was.' },
    { s: 'painter', t: '…Oh. Is that where it goes?' },
  ], next: 'sit_after' },
  sit_tomorrow: { id: 'sit_tomorrow', who: 'painter', lines: [
    { s: 'painter', t: 'Yes. You will. I’d been thinking of that as the problem.' },
  ], next: 'sit_after' },
  sit_after: { id: 'sit_after', lines: [
    { s: 'narr', t: 'They write to the Gallery that night. It’s a short letter. It says that the wall can have a window put in it.' },
    { s: 'narr', t: 'Your Portrait’s back on its easel, with a thumb-mark in the corner where a signature goes.' },
  ] },
  sit_finished: { id: 'sit_finished', who: 'painter', lines: [
    { s: 'painter', t: 'There.' },
    { s: 'narr', t: 'It’s the best thing you’ve ever seen. It’s exactly you. It’s so exactly you that you check your hands.' },
    { s: 'painter', t: 'Finished. Do you know I’ve never said that out loud? It’s a horrid little word. It sounds like a lid.' },
    { s: 'narr', t: 'You ought to feel something about it. You look for it in all the usual places. Whatever you do today, it won’t show.' },
    { s: 'painter', t: 'You’re very quiet. They all go quiet. I’d (this is silly) I’d rather hoped that you’d be the one who said something.' },
  ], fx: { flags: { satDone: true }, event: 'finished', aff: { painter: 4 }, traits: { guard: 2 } } },
  sit_late: { id: 'sit_late', who: 'painter', lines: [
    { s: 'narr', t: 'It’s varnished. It’s got a small brass lamp of its own. You put your thumb on it, and push. It cracks like the top of a pudding.' },
    { s: 'narr', t: 'Underneath, it’s still wet.' },
    { s: 'painter', t: 'I never let it dry. I told them that it was dry. I don’t know why I — yes, I do. Go on. Do the chin. I was never happy with the chin.' },
  ], choices: [
    { t: '“Do yours.”', to: 'sit_yours', fx: { traits: { warmth: 2 }, aff: { painter: 20 }, flags: { painterMarked: true } } },
    { t: 'Do the chin.', to: 'sit_tomorrow', fx: { traits: { mirth: 2 }, aff: { painter: 14 } } },
  ], fx: { flags: { painterThumb: true, painterFriend: true }, event: 'unfinished', traits: { guard: -3 } } },
};
/** what they say while they work, by how it's going */
export const AT_WORK = {
  still: ['Lovely. Don’t breathe quite so personally.', 'The left eye is thinking. Could it not?', 'You’ll be so good at this.', 'Nearly. Nobody’s ever been so nearly.'],
  smear: ['Ah. No. That was an ear.', 'Darling. That’s wet.', 'You’re leaning on my best shadow.', 'Would you — that’s the third nose.', 'I shall simply paint faster (I shan’t enjoy it).'],
};

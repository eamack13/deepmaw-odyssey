// Chapter IV — While You Slept. The Grotto Well, the Gardener, the first dream, and the Keeper's name.
import type { Scene } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({
  q_well: 'Go down the Grotto Well',
  q_lamp4: 'Bring the Grotto’s light to Lamp IV',
});

/** Riddles that turn out true. Each one points at something that happens later (or in a later loop). */
export const RIDDLES = [
  'What you light, you will be asked to put out. What you put out, you will be asked to light. Both times, say yes.',
  'The bird who forgets is the one who flies. The bird who remembers carries her.',
  'A tank is a shell that forgot it was a turtle.',
  'There is a ship at the bottom of the sea with your name on its bell. Not yet. Not yet.',
  'The flower on the small world has one thorn and it is for you, and you will thank it.',
  'The fourteenth lamp is lit from the inside.',
  'You will meet yourself on a stair and you will both step aside, and that is how you will know.',
  'Sleep is just the Grotto keeping your place in the book.',
];

/** Dreams: what the Grotto shows you while you're away. Each one is a lore fragment. */
export const DREAMS = ['DREAM-1', 'DREAM-2', 'DREAM-3', 'DREAM-4', 'DREAM-5', 'DREAM-6'];

export const CHAPTER4: Record<string, Scene> = {
  well_first: {
    id: 'well_first',
    lines: [
      { s: 'narr', t: 'The Grotto Well is very old and very deep. Far down, something glows, slowly, in time with your breathing. Then slightly out of time, as if it is breathing for you.' },
      { s: 'narr', t: 'There is a rope. There is a bucket. The bucket is exactly your size.' },
    ],
    fx: { flags: { sawWell: true }, quests: { q_well: 'done' } },
  },
  grotto_arrive: {
    id: 'grotto_arrive',
    lines: [
      { s: 'narr', t: 'The rain stops being sound. Then it stops being anything.' },
      { s: 'narr', t: 'You are in a cave the colour of a held breath. Moss glows. Water drips upward from a pool, very slowly, and nobody minds.' },
      { s: 'narr', t: 'You are not in your diving suit. You are not a fish, or a penguin. You are small and soft-shelled and very, very old, and you have always been here, tending this.' },
      { s: 'gardener', t: 'Ah. There you are.' },
      { s: 'gardener', t: 'The pearl bed needs tending. It always does. Touch it, and it will glow for you.' },
    ],
    choices: [
      { t: '“Who are you?”', to: 'gardener_who', fx: { aff: { gardener: 4 }, traits: { wonder: 1 } } },
      { t: '“How long have I been here?”', to: 'gardener_long', fx: { aff: { gardener: 4 }, traits: { sorrow: 1 } } },
      { t: 'Touch the pearl bed.', to: 'gardener_touch', fx: { aff: { gardener: 5 }, traits: { warmth: 1, mirth: 1 } } },
    ],
    fx: { flags: { grottoArrived: true }, lore: ['GARDEN-1'], quests: { q_lamp4: 'active' } },
  },
  gardener_who: { id: 'gardener_who', who: 'gardener', lines: [
    { s: 'gardener', t: 'The one who keeps the place. You will call me the Gardener. You called me that last time, and the time before.' },
  ], next: 'gardener_rules' },
  gardener_long: { id: 'gardener_long', who: 'gardener', lines: [
    { s: 'gardener', t: 'Every time you close your eyes up there, you are here. You just don’t bring it back with you. Most people don’t.' },
  ], next: 'gardener_rules' },
  gardener_touch: { id: 'gardener_touch', who: 'gardener', lines: [
    { s: 'narr', t: 'You touch it. It glows. Something in your chest that has been clenched since the Leviathan unclenches, one notch.' },
    { s: 'gardener', t: 'Yes. Like that.' },
  ], next: 'gardener_rules' },
  gardener_rules: { id: 'gardener_rules', who: 'gardener', lines: [
    { s: 'gardener', t: 'Glow buys company. Company makes glow. When you leave, you sleep here, and the Grotto keeps working, a little slower. When you come back, I will tell you what you dreamt.' },
    { s: 'sys', t: 'Click the pearl bed to make glow. Buy helpers on the right: they glow on their own, even while you are away (up to 12 hours). Catch golden pearls when they drift by. The Basin turns glow into pearls for every world.' },
  ] },
  gardener_idle: {
    id: 'gardener_idle', who: 'gardener',
    lines: [{ s: 'gardener', t: (c) => RIDDLES[((c.s.odyssey.flags.riddle as number) || 0) % RIDDLES.length] }],
    fx: { aff: { gardener: 2 } },
  },
  gardener_form: {
    id: 'gardener_form', who: 'gardener',
    lines: [{ s: 'gardener', t: 'You have grown. Good. Things that are tended grow. Even you. Especially you.' }],
    fx: { aff: { gardener: 3 }, traits: { warmth: 1 } },
  },
  gardener_sleep: {
    id: 'gardener_sleep', who: 'gardener',
    lines: [
      { s: 'gardener', t: 'You want to sleep the long sleep. Everything you built here will go back into the moss. The moss will remember it for you.' },
      { s: 'gardener', t: 'You will wake small again. But you will grow faster, every time. That is what the moss is for.' },
    ],
  },
  wren_lamp4: {
    id: 'wren_lamp4', who: 'wren',
    lines: [
      { s: 'wren', t: 'You smell of moss. And of sleep. You were down the Well.' },
      { s: 'wren', t: 'My father used to go down there. He said he went to think. He came back looking ten years younger and ten years sadder. Lamp four. Come on.' },
    ],
    fx: { event: 'kindle' },
  },
  wren_after_lamp4: {
    id: 'wren_after_lamp4', who: 'wren',
    lines: [
      { s: 'wren', t: 'Four.' },
      { s: 'wren', t: 'Did you dream, down there? You did. You’ve got the face.' },
      { s: 'narr', t: 'You tell her about the dream. A man on a stair with a lantern, counting. Someone calling a name up the stairwell after him: Aurel. Aurel, come down.' },
      { s: 'narr', t: 'Wren goes very still.' },
      { s: 'wren', t: 'That’s my father’s name. Nobody’s said it in this city for years. Nobody but me.' },
      { s: 'wren', t: 'Who was calling him?' },
    ],
    choices: [
      { t: '“It sounded like you.”', to: 'wren_dream_you', fx: { aff: { wren: 5 }, traits: { warmth: 1, sorrow: 1 } } },
      { t: '“It sounded like me.”', to: 'wren_dream_me', fx: { aff: { wren: 3 }, traits: { wonder: 2 } } },
      { t: '“I couldn’t tell.”', to: 'wren_dream_unsure', fx: { aff: { wren: 2 }, traits: { guard: 1 } } },
    ],
    fx: { quests: { q_lamp4: 'done' }, flags: { chapter4Done: true, keeperName: true }, lore: ['DREAM-0'] },
  },
  wren_dream_you: { id: 'wren_dream_you', who: 'wren', lines: [
    { s: 'wren', t: 'I did call him. The last night. I called him down and he didn’t come.' },
    { s: 'wren', t: 'Thank you for telling me. I hate it. Thank you.' },
  ] },
  wren_dream_me: { id: 'wren_dream_me', who: 'wren', lines: [
    { s: 'narr', t: 'She looks at you for a long time, the way she looks at the lamps when one is guttering.' },
    { s: 'wren', t: 'That isn’t possible. You weren’t here. …Were you?' },
  ] },
  wren_dream_unsure: { id: 'wren_dream_unsure', who: 'wren', lines: [
    { s: 'wren', t: 'No. You never can, in dreams. Everyone sounds like everyone.' },
  ] },
};

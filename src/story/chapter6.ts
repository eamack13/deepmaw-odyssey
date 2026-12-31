// Chapter VI: The Deep Roots. What the Grotto is standing on, the dream at the bottom of the Long Sleep, and the first
// time the Painter asks for something back.
import type { GameState } from '../state/gamestate';
import type { Scene } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({ q_roots: 'Take the Long Sleep in the Grotto', q_terms: 'Hear what the Painter wants', q_lamp6: 'Bring the Grotto’s light to Lamp VI' });

export const CHAPTER6: Record<string, Scene> = {
  roots_call: { id: 'roots_call', who: 'gardener', lines: [
    { s: 'narr', t: 'The pool has dropped by the width of a hand. Where the water was there are roots, thick as your arm, going down.' },
    { s: 'gardener', t: 'You have lit five up there. Down here, they lean.' },
    { s: 'gardener', t: 'I tend what is above the moss. I have never been told what is below it. I have been told not to dig.' },
    { s: 'gardener', t: 'You could sleep, though. Sleeping isn’t digging.' },
  ], choices: [
    { t: '“What if I don’t wake up?”', to: 'roots_wake', fx: { aff: { gardener: 4 }, traits: { guard: 1 } } },
    { t: '“Who told you not to dig?”', to: 'roots_who', fx: { aff: { gardener: 5 }, traits: { wonder: 1 } } },
  ], fx: { quests: { q_roots: 'active' }, flags: { rootsCall: true } } },
  roots_wake: { id: 'roots_wake', who: 'gardener', lines: [{ s: 'gardener', t: 'Then I’ll keep your place. I’ve kept it before. You were gone a long time, and you complained about the pillow.' }] },
  roots_who: { id: 'roots_who', who: 'gardener', lines: [{ s: 'gardener', t: 'You did. It was good advice. You were very tired when you gave it.' }] },

  roots_dream: { id: 'roots_dream', lines: [
    { s: 'narr', t: 'You sleep, and the roots go down, and you go with them.' },
    { s: 'narr', t: 'Under the moss there is stone. Under the stone there are rooms. Somebody built them square, with a door in the middle of each wall, and then let the sea have them.' },
    { s: 'narr', t: 'You are looking at them from above, the way you’d look at a drawing. In one of the rooms there is a man with a lantern, very small. He tries a door. He writes something down. He tries the next.' },
    { s: 'narr', t: 'He stops, and looks straight up.' },
    { s: 'narr', t: 'You wake with your flipper closed. There’s a key in it, black with age. It’s cold, and it stays cold.' },
    { s: 'gardener', t: 'Ah. Well. You didn’t dig.' },
  ], fx: { quests: { q_roots: 'done', q_terms: 'active', q_lamp6: 'active' }, flags: { rootsDream: true, undertowKey: true }, aff: { gardener: 6 }, lore: ['DREAM-8'], history: ['#2a6a5a'] } },

  painter_terms: { id: 'painter_terms', who: 'painter', lines: [
    { s: 'narr', t: 'The Painter has turned your Portrait to the wall. It’s the first time the Studio has been tidy.' },
    { s: 'painter', t: 'Sit. No, don’t pose. Darling, I’ve started you six times. A fish. A bird. Something in a tank.' },
    { s: 'painter', t: 'Yesterday I put in a shell, and I don’t know why I put in a shell.' },
    { s: 'painter', t: 'I can’t finish somebody who won’t stop. And an unfinished picture (I say this fondly) isn’t kept.' },
    { s: 'painter', t: 'They hang the finished ones. The others get painted over.' },
    { s: 'painter', t: 'So here’s what I want. One sitting. You choose which of you it is, I finish it, and after that you stay that way.' },
  ], choices: [
    { t: '“And if I say no?”', to: 'terms_no', fx: { traits: { courage: 1 }, flags: { painterTerms: 'no' } } },
    { t: '“Who’s ‘they’?”', to: 'terms_they', fx: { aff: { painter: 4 }, traits: { wonder: 1 }, flags: { painterTerms: 'asked' } } },
    { t: '“Not today. Ask me again.”', to: 'terms_later', fx: { aff: { painter: 6 }, traits: { warmth: 1 }, flags: { painterTerms: 'later' } } },
  ], fx: { quests: { q_terms: 'done' }, flags: { painterAsked: true } } },
  terms_no: { id: 'terms_no', who: 'painter', lines: [
    { s: 'painter', t: 'Then I’ll choose. I’ve got a good memory, and I’m told I’m generous about chins.' },
    { s: 'narr', t: 'It’s said lightly. The brush in their hand has snapped, and they haven’t noticed.' },
  ], next: 'terms_end' },
  terms_they: { id: 'terms_they', who: 'painter', lines: [
    { s: 'painter', t: 'The people who buy them. They call it the Gallery. They’re very good to me. They have never once asked me to stop.' },
    { s: 'narr', t: 'They turn a little, so that the smear where a face would be is away from the light.' },
  ], next: 'terms_end' },
  terms_later: { id: 'terms_later', who: 'painter', lines: [
    { s: 'painter', t: 'Nobody says “again” to me. They say “beautiful”, and then they go home.' },
    { s: 'painter', t: 'Fine. I’ll ask again. I’ll ask less nicely.' },
  ], next: 'terms_end' },
  terms_end: { id: 'terms_end', lines: [
    { s: 'narr', t: 'On the way out you look at the back of the canvas. There are dates on it, in pencil, in a column. They aren’t all from this year.' },
    { s: 'narr', t: 'None of the others are crossed out. They’re just painted over.' },
  ] },

  wren_lamp6: { id: 'wren_lamp6', who: 'wren', lines: [
    { s: 'wren', t: 'You’ve got a key. Don’t show me. …Show me.' },
    { s: 'wren', t: 'That’s cistern iron. There’s a lock it fits, I think, and I’ve been told all my life it was a drain.' },
    { s: 'wren', t: (c) => (c.flag('painterAsked') ? 'And the Painter’s been in here asking what time you sleep. I said you didn’t. Lamp six.' : 'Lamp six. Mind the step, it’s wet again.') },
  ], fx: { event: 'kindle' } },
  wren_after_lamp6: { id: 'wren_after_lamp6', who: 'wren', lines: [
    { s: 'narr', t: 'Six. For a moment the light goes down as well as out, through the floor, through the stairs, and you can see rooms under the city. Then it’s only a floor.' },
    { s: 'wren', t: 'You saw that. Good. I’ve never known whether it was me.' },
    { s: 'wren', t: 'Father had a map with a hole in the middle. He said it was where the paper had worn out. He didn’t fold things there, though. I checked.' },
  ], choices: [
    { t: '“I saw him. In the dream. He was trying doors.”', to: 'after6_him', fx: { aff: { wren: 6 }, traits: { sorrow: 1, warmth: 1 } } },
    { t: 'Keep it to yourself, for now.', to: 'after6_keep', fx: { aff: { wren: 1 }, traits: { guard: 1 }, flags: { keptDream: true } } },
  ], fx: { quests: { q_lamp6: 'done' }, flags: { chapter6Done: true }, lore: ['HYMN-6:1'] } },
  after6_him: { id: 'after6_him', who: 'wren', lines: [
    { s: 'wren', t: 'Did he look cold?' },
    { s: 'narr', t: 'You tell her he had his coat on. She nods, and goes on nodding a little after she has stopped listening.' },
  ] },
  after6_keep: { id: 'after6_keep', who: 'wren', lines: [
    { s: 'wren', t: 'You’ve got your lips shut like a purse. All right. Tell me when it’s cheaper.' },
  ] },
};

/** what the Grotto has to say about it, if anything */
export function rootsScene(s: GameState): string | null {
  const f = s.odyssey.flags; if (s.odyssey.lampsLit < 5) return null;
  if (!f.rootsCall) return 'roots_call'; if (!f.rootsDream && s.grotto.sleeps > 0) return 'roots_dream'; return null;
}

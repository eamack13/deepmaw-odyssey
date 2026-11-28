// The opening mystery's conversation: "Why does everyone act as if you are late?" (docs/core-canon.md §3).
// It deepens the question rather than answering it. Wren's recognition is a choice, never compelled (§2).
import type { Scene } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({ q_late: 'Why does everyone act as if you are late?' });

export const MYSTERY: Record<string, Scene> = {
  wren_late: {
    id: 'wren_late', who: 'wren',
    lines: [
      { s: 'narr', t: 'You tell Wren what you have found. The note in your handwriting. The Painter’s “late, but then you always are”. LATE and AGAIN in the wax. A sketch dated tomorrow.' },
      { s: 'you', t: 'Why does everyone act as if I’m late?' },
      { s: 'narr', t: 'Wren trims a wick that does not need trimming.' },
      { s: 'wren', t: 'Because you are. Everyone in Vey has been waiting for you so long they’ve stopped saying it.' },
      { s: 'wren', t: 'I don’t know for what. I don’t know why it’s you. If I knew, I would have told you the first time.' },
      { s: 'narr', t: 'She hears it a moment after you do. The first time.' },
    ],
    choices: [
      { t: '“The first time?”', to: 'wren_late_press', fx: { aff: { wren: 2 }, traits: { courage: 1, wonder: 1 } } },
      { t: '“You don’t have to explain. Not yet.”', to: 'wren_late_wait', fx: { aff: { wren: 6 }, traits: { warmth: 2 } } },
      { t: '“So I’m fashionably late. To a drowned city.”', to: 'wren_late_joke', fx: { aff: { wren: 4 }, traits: { mirth: 2 } } },
    ],
  },
  wren_late_press: {
    id: 'wren_late_press', who: 'wren',
    lines: [
      { s: 'wren', t: 'Slip of the tongue. Don’t make it a thing.' },
      { s: 'wren', t: '…Fine. Sometimes I remember a conversation before it happens. Not the words. The shape. This one was shaped like you asking, and me not knowing.' },
      { s: 'wren', t: 'I decided a long time ago that I’d rather recognise people on purpose than by accident. So: I’m choosing to. That’s all you get.' },
    ],
    next: 'wren_late_end',
  },
  wren_late_wait: {
    id: 'wren_late_wait', who: 'wren',
    lines: [
      { s: 'narr', t: 'Wren looks at you for a long moment, as if checking you against something.' },
      { s: 'wren', t: 'Most people want an answer more than they want to be kind. Noted.' },
      { s: 'wren', t: 'For what it’s worth, I’d rather recognise you because I want to. Not because the city tells me to.' },
    ],
    next: 'wren_late_end',
  },
  wren_late_joke: {
    id: 'wren_late_joke', who: 'wren',
    lines: [
      { s: 'wren', t: 'Unfashionably. Dripping. With a fish in your hat.' },
      { s: 'narr', t: 'This time the smile stays a full second.' },
      { s: 'wren', t: 'Whatever you’re late for, it’ll wait. Everything here does. That’s the problem.' },
    ],
    next: 'wren_late_end',
  },
  wren_late_end: {
    id: 'wren_late_end', who: 'wren',
    lines: [
      { s: 'wren', t: 'If you want to know who’s been waiting longest, look at the Lighthouse. It’s been counting something since before I was born.' },
      { s: 'sys', t: 'The mystery deepens. (Archive: LATE-1)' },
    ],
    fx: { flags: { askedLate: true }, quests: { q_late: 'done' }, lore: ['LATE-1'], history: ['#ffcf8a'] },
  },
};

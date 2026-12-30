// Chapter XII: The Ledger. A letter that was never sent, a flower that turns round, and a book with your name in it, more than once.
import type { Scene, Speaker } from './dialogue';
import { registerQuests } from './dialogue';
import type { GameState } from '../state/gamestate';

registerQuests({ q_unsent: 'Find the side it can’t fold', q_ledger: 'Take the letter to Wren, in the Ledger Room', q_lamp12: 'Bring the Small World’s light to Lamp XII' });
const wren: Speaker = 'wren';

export const CHAPTER12: Record<string, Scene> = {
  ledger_door: { id: 'ledger_door', who: 'wren', lines: [
    { s: 'narr', t: 'It isn’t a cupboard. There’s a lectern, and a lamp, and a book, shut, with your name along its spine.' },
    { s: 'narr', t: 'Under your name there’s another one, crossed through. It’s also yours. You don’t know how you know.' },
    { s: wren, t: 'Not yet.' },
    { s: 'narr', t: 'She locks it. She does all three locks. Then she goes back up the stairs, and leaves the keys in the door.' },
  ], fx: { flags: { ledgerSeen: true }, aff: { wren: 2 } } },
  ledger_wait: { id: 'ledger_wait', lines: [{ s: 'narr', t: 'Three locks, three keys, all turned, all left there. You could. You find that you’d rather be asked.' }] },

  ledger_read: { id: 'ledger_read', lines: [
    { s: 'narr', t: 'The lamp’s been trimmed. The book is open at today, or at some day, and there’s your name, in your own writing, not getting any better.' },
    { s: 'narr', t: 'Above it are the others. You read them all, from the top. It seems polite.' }] },

  walls_start: { id: 'walls_start', who: 'aster', lines: [
    { s: 'aster', t: 'The fat ones leave a wall behind them. Paper. You can go over, or round, or through, and through feels exactly how you’d think.' },
    { s: 'aster', t: 'Get past six and they give up. They’re not proud. They’re stationery.' }] },
  sea_start: { id: 'sea_start', who: 'aster', lines: [
    { s: 'aster', t: 'We’ve had a card. “Kindly prepare a berth.” It’s from a ship about as long as your arm.' },
    { s: 'aster', t: 'There’s a good place, down the hill, on the sea side. It’s all sea side. You’ll want salvage, from those grey boats of yours.' }] },
  sea_after: { id: 'sea_after', who: 'aster', lines: [
    { s: 'narr', t: 'The ship comes round the edge of the world with one lamp lit, and ties itself up. There’s nobody on it. There’s a cup of tea on it, still hot.' },
    { s: 'aster', t: 'I like a thing that turns up. I’ve never been much good at it.' }], fx: { aff: { aster: 4 }, lore: ['SML-5'] } },
  mirror_start: { id: 'mirror_start', who: 'aster', lines: [
    { s: 'aster', t: 'Silver ones, today. They’re not following you. They’re doing whatever you did three seconds ago.' },
    { s: 'aster', t: 'So do something sensible, and then be there when it arrives. I never managed the first part.' }] },

  aster_leaving: { id: 'aster_leaving', who: 'aster', lines: [
    { s: 'narr', t: 'The moon is climbing over the hill, much too large, straight for the sun. All round the planet, very small dogs are barking.' },
    { s: 'aster', t: 'I came here so that nothing would be bigger than me.' },
    { s: 'aster', t: 'I sat down about there, and had a bit of a cry, not much, roughly a thimble. And in the morning that had come up.' },
    { s: 'aster', t: 'I’ve been outranked by a plant for thirty years.' },
  ], choices: [
    { t: '“You could have left.”', to: 'leaving_left', fx: { aff: { aster: 6 }, traits: { courage: 1 } } },
    { t: '“It’s a very good plant.”', to: 'leaving_plant', fx: { aff: { aster: 7 }, traits: { mirth: 1 } } },
  ] },
  leaving_left: { id: 'leaving_left', who: 'aster', lines: [{ s: 'aster', t: 'I’ve my hat on, haven’t I? I’ve had it on since the first Tuesday.' }] },
  leaving_plant: { id: 'leaving_plant', who: 'aster', lines: [{ s: 'aster', t: 'It is. Don’t tell it. It’ll want a second leaf doing.' }] },

  cass_postcard: { id: 'cass_postcard', lines: [
    { s: 'narr', t: 'There’s a postcard on the chair, held down with a pebble. The picture side is blank. “BEEN ROUND IT. TWICE. C.”' },
    { s: 'narr', t: 'And under that, smaller, in a pencil that had been sharpened for it: “It doesn’t get further away, does it. Whatever you fly from.”' },
    { s: 'aster', t: 'Tall? Borrowed my ladder to look at a penguin? Lovely manners. Took the ladder.' },
    { s: 'aster', t: 'It’s kites today. The whole city’s out. Cut the string first, they’re all string.' },
  ], fx: { flags: { cassPostcard: true }, aff: { cassius: 4 }, lore: ['CARD-C'] } },

  unsent_start: { id: 'unsent_start', who: 'aster', lines: [
    { s: 'narr', t: 'It comes over the edge of the world slowly, and it goes on coming. It isn’t written to nobody. You can read the front of it from here. It’s written to you.' },
    { s: 'aster', t: 'I’ve seen that one go by before. It’s never stopped.' },
    { s: 'aster', t: 'It’ll shut itself up whichever way you come. There’ll be a side it can’t. There always is.' },
  ], fx: { quests: { q_unsent: 'active' }, flags: { unsentSeen: true } } },
  the_unsent: { id: 'the_unsent', lines: [
    { s: 'narr', t: 'You undo it along its folds, one at a time. It lets you. It’s in a hand you know, from labels on oil cans.' },
    { s: 'narr', t: '“I decided not to tell you. The last time I told you, you left. I wrote your name down so that somebody would have it.”' },
    { s: 'narr', t: 'There’s no date. There’s a ring on it, from a lamp’s foot. It was written at the top of the Lighthouse, to you, before you ever came.' },
  ], fx: { quests: { q_unsent: 'done', q_ledger: 'active' }, flags: { unsentOpen: true }, lore: ['LTR-W'] } },
  flower_turns: { id: 'flower_turns', who: 'aster', lines: [
    { s: 'narr', t: 'You land by the chair. The flower has turned round. It’s facing you. It’s nowhere near where the sun is.' },
    { s: 'aster', t: 'I didn’t see that. I was packing.' },
    { s: 'aster', t: 'I only came for the chair. I’ve had a good long sit in it. I thought I’d go and be a small thing somewhere big, for a bit.' },
    { s: 'narr', t: 'She leaves the chair.' },
    { s: 'aster', t: 'There’s a seed. There’s only ever the one. You could take it. Or you could not.' },
  ], choices: [
    { t: 'Take the seed.', to: 'seed_take', fx: { flags: { seedTaken: true }, traits: { courage: 1 } } },
    { t: 'Leave it be.', to: 'seed_leave', fx: { flags: { seedLeft: true }, traits: { warmth: 1 } } },
  ], fx: { aff: { aster: 8 } } },
  seed_take: { id: 'seed_take', who: 'aster', lines: [
    { s: 'narr', t: 'It’s the size of a full stop. It’s warm. It weighs as much as a decision.' }, { s: 'aster', t: 'Somewhere it can be the tallest thing. It’s used to that.' }] },
  seed_leave: { id: 'seed_leave', who: 'aster', lines: [
    { s: 'narr', t: 'You leave it where it is. A petal moves, about as much as a petal would.' }, { s: 'aster', t: 'Good. I couldn’t think how to say it.' }] },
  thorn: { id: 'thorn', lines: [
    { s: 'narr', t: 'You put a hand on the stem. It has one thorn. You pull your hand back, and then you look at it for a long time.' },
    { s: 'narr', t: 'Somebody told you this would happen. It was in a dream, and it was the Gardener, and he said you’d thank it.' },
  ], choices: [
    { t: '“Thank you.”', to: 'thorn_thanks', fx: { flags: { roughly: true }, traits: { wonder: 1, warmth: 1 } } },
    { t: 'Say nothing.', to: 'thorn_none' },
  ] },
  thorn_thanks: { id: 'thorn_thanks', lines: [{ s: 'narr', t: 'Nothing answers. It’s the good kind of nothing.' }] },
  thorn_none: { id: 'thorn_none', lines: [{ s: 'narr', t: 'It’s only a thorn. You’ve had worse from doors.' }] },

  // ---------------------------------------------------------------- the Ledger Room (drawn by realms/nexus/ledger.ts, with no music)
  wren_ledger: { id: 'wren_ledger', who: 'wren', lines: [
    { s: 'narr', t: 'You put the letter on the lectern. She looks at it for as long as it takes to read it, and then for as long again.' },
    { s: wren, t: 'I wondered where that got to.' },
    { s: wren, t: 'It says what you think it says.' },
    { s: 'narr', t: 'She opens the book. It’s names. Page after page, all of them in her hand, and all of them, somehow, you.' },
    { s: wren, t: 'I count them when I can’t sleep. Don’t make it weird.' },
  ], choices: [
    { t: '“How many?”', to: 'ledger_many', fx: { traits: { courage: 1 } } },
    { t: '“Why didn’t you tell me?”', to: 'ledger_why', fx: { aff: { wren: 4 }, traits: { sorrow: 1 } } },
    { t: 'Say nothing. Turn the page.', to: 'ledger_turn', fx: { aff: { wren: 8 }, traits: { warmth: 1 } } },
  ] },
  ledger_many: { id: 'ledger_many', who: 'wren', lines: [{ s: wren, t: 'Enough to need a second book.' }], next: 'ledger_last' },
  ledger_why: { id: 'ledger_why', who: 'wren', lines: [{ s: wren, t: 'I did. Once. You were very kind about it. Then you left.' }], next: 'ledger_last' },
  ledger_turn: { id: 'ledger_turn', who: 'wren', lines: [{ s: 'narr', t: 'You turn the page. She lets you. She holds the corner down, so that it doesn’t spring back.' }], next: 'ledger_last' },
  ledger_last: { id: 'ledger_last', who: 'wren', lines: [
    { s: 'narr', t: 'On the last page the last line is today’s date, in her writing. After it there’s a space. The ink on the date is a week old.' },
    { s: wren, t: 'They’re all in my hand. I’ve never… Nobody’s ever done their own.' },
    { s: 'narr', t: 'She holds out the pen.' },
  ], fx: { event: 'sign' } },
  ledger_signed: { id: 'ledger_signed', who: 'wren', lines: [
    { s: wren, t: 'There. Now it’s your fault as well.' },
    { s: wren, t: 'You’ve terrible handwriting. You always have.', cond: (c) => !c.s.rel.wren.romance },
    { s: 'narr', t: 'She doesn’t move her hand from the page. After a while neither do you.', cond: (c) => !!c.s.rel.wren.romance },
    { s: 'narr', t: 'The lamp needs trimming. Nobody gets up to do it.' },
  ], fx: { flags: { ledgerSigned: true }, quests: { q_ledger: 'done', q_lamp12: 'active' }, aff: { wren: 10 }, lore: ['LED-1'], tideMarks: 3 } },

  wren_lamp12: { id: 'wren_lamp12', who: 'wren', lines: [
    { s: wren, t: 'You’re early. That’s new.' },
    { s: 'narr', t: 'She’s brought two tapers. She looks at them as though somebody else had put them in her hand.' },
    { s: wren, t: 'It seemed silly to have to keep passing it.' },
  ], fx: { event: 'kindle', quests: { q_lamp12: 'done', q_small: 'done' } } },
  wren_after_lamp12: { id: 'wren_after_lamp12', who: 'wren', lines: [
    { s: 'narr', t: 'Twelve. Above the lamp room, where there’s only ever been roof, there’s a stair now. It goes up into the light, and you can’t see the top of it.' },
    { s: wren, t: 'One more, and then the one nobody’s lit.' },
    { s: wren, t: 'It’s quieter up there. Or louder. Father could never say which.' },
  ], fx: { flags: { chapter12Done: true }, lore: ['HYMN-12:1'], tideMarks: 3 } },
};

/** the names in the book: those already signed first, then the ones she wrote for you */
export const NAMES_BEFORE = ['Tam Orrell', 'E. Finch', 'the one with the cough', 'Ada (two d’s, she said, then one)', 'Marrow', 'Jonquil Reyes', 'no name given, liked the stairs', 'Ansel', 'D.'];
export function ledgerNames(s: GameState, butLast = false): string[] { const signed = (s.ledger ?? []).slice(0, butLast ? -1 : undefined); return [...NAMES_BEFORE.slice(0, Math.max(0, 9 - signed.length)), ...signed]; }

// The Bureau of Arrivals: an errand that cannot be done properly, and can be done at once by the wrong sort of person.
// Everyone in it is kind and nobody can help (docs/decisions.md 132). It adds a clue to the opening mystery; it answers nothing.
import type { Scene } from './dialogue';

export const BUREAU: Record<string, Scene> = {
  bureau_ticket: { id: 'bureau_ticket', lines: [
    { s: 'narr', t: 'The machine considers you, coughs, and gives you a paper number: 4017. The board over the windows says NOW SERVING 0012.' },
    { s: 'narr', t: 'A man beside the bench leans over to look. “Oh, that’s a good one,” he says. “I had a 4017 once.”' },
  ], fx: { flags: { bureauTicket: true } } },
  bureau_ticket2: { id: 'bureau_ticket2', lines: [
    { s: 'narr', t: 'You take another number. It is also 4017.' },
  ] },
  bureau_queue: { id: 'bureau_queue', lines: [
    { s: 'narr', t: 'Fifteen people in the same hat, one behind the other. The last of them turns around.' },
    { s: 'narr', t: '“You can stand behind me, if you like. It doesn’t move. But it’s very well organised.”' },
    { s: 'you', t: 'How long have you been here?' },
    { s: 'narr', t: '“I’m early,” she says, with some pride. “They’ll see me when it’s time.”' },
  ], fx: { traits: { warmth: 1 } } },
  bureau_shut: { id: 'bureau_shut', lines: [
    { s: 'narr', t: 'PLEASE ASK AT WINDOW 14. You ask at window 14. PLEASE ASK AT WINDOW 1.' },
    { s: 'narr', t: 'Behind the shutter somebody is stamping, steadily, as if there were a great deal of it left.' },
  ] },
  bureau_appeals: { id: 'bureau_appeals', lines: [
    { s: 'narr', t: 'The door marked APPEALS opens on a corridor. The corridor turns left. It turns left again. There is a stair, and another left, and a door.' },
    { s: 'narr', t: 'You open it.' },
  ], fx: { event: '__appeals', flags: { bureauAppealed: true } } },
  bureau_noentry: { id: 'bureau_noentry', lines: [
    { s: 'narr', t: 'NO ENTRY. There is no handle on this side. On the other side, faintly, you can hear yourself turning left.' },
  ] },
  bureau_wait: { id: 'bureau_wait', lines: [
    { s: 'narr', t: 'The clerk at window 11 looks up, delighted. “Good evening! Do you have a number?”' },
    { s: 'narr', t: 'You do not have a number. “Then I can’t see you,” the clerk says warmly, looking straight at you. “There’s a machine by the door.”' },
  ], fx: { flags: { bureauAsked: true } } },
  bureau_window: { id: 'bureau_window', lines: [
    { s: 'narr', t: '“4017,” the clerk reads. “Lovely. We’re on 12.” Neither of you looks at the queue.' },
    { s: 'narr', t: '“Unless there are circumstances. Are you early, on time, or late?”' },
  ], choices: [
    { t: '“Early.”', to: 'bureau_early' },
    { t: '“On time.”', to: 'bureau_ontime' },
    { t: '“…Late, I think. Everyone says so.”', to: 'bureau_late', fx: { traits: { courage: 1 } } },
  ] },
  bureau_early: { id: 'bureau_early', lines: [
    { s: 'narr', t: '“Oh, well done. The early are asked to wait.” The clerk points to the end of the line, and gives you a sweet for it.' },
  ] },
  bureau_ontime: { id: 'bureau_ontime', lines: [
    { s: 'narr', t: '“On time! We don’t get many.” The clerk checks a drawer, then a second drawer. “We don’t get any. Please wait while we find out why.”' },
  ] },
  bureau_late: { id: 'bureau_late', lines: [
    { s: 'narr', t: 'The stamping behind the shutters stops. All of it. Down the length of the hall, fifteen hats turn round.' },
    { s: 'narr', t: '“There you are,” says the clerk, very quietly, and takes a form from the top of the pile. It has been on top of the pile for a long time.' },
    { s: 'narr', t: 'FORM 14, NOTICE OF LATE ARRIVAL. It is filled in already: your name, your helmet, the fish. The handwriting is yours. The ink is still wet.' },
    { s: 'you', t: 'I didn’t write this.' },
    { s: 'narr', t: '“No,” the clerk agrees. “You never have. But it saves such a lot of time.” Stamp. LATE. Stamp. AGAIN.' },
    { s: 'narr', t: 'You are given the carbon copy. The clerk keeps the original in a drawer with the others. It is quite a full drawer.' },
    { s: 'sys', t: 'Filed in the Archive: FORM-14' },
  ], fx: { flags: { bureauServed: true }, lore: ['FORM-14'], tideMarks: 3, history: ['#e8c878'] } },
  bureau_after: { id: 'bureau_after', lines: [
    { s: 'narr', t: '“All done!” says the clerk. “There’s nothing more we need from you until you’re next late.”' },
    { s: 'narr', t: 'The board changes, with a clack. NOW SERVING 0012.' },
  ] },
};

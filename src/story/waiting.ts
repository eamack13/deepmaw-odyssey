// The Waiting Room (src/realms/nexus/waitingRoom.ts). There at fourteen minutes past, for as long as you're in it.
import type { Scene } from './dialogue';
export const WAIT_SCENES: Record<string, Scene> = {
  wait_room: { id: 'wait_room', lines: [
    { s: 'narr', t: 'It’s a waiting room. There are fourteen chairs. Thirteen of them are warm. Yours has got your name on it, on a bit of tape, and the tape’s old.' },
    { s: 'narr', t: 'On the ninth chair there’s a coat, sitting up. The buttons are done. You say good evening to it. It seems rude not to.' },
    { s: 'narr', t: 'They’ve got to thirteen. Your ticket says 14. The clock’s right, you notice. It’s the same as the one on your wall.' },
    { s: 'narr', t: 'Under the door at the end there’s a light on, and now and then somebody walks past it, and stops, and doesn’t knock.' },
  ], choices: [{ t: 'Wait.', to: 'wait_wait' }, { t: 'Knock.', to: 'wait_knock' }] },
  wait_wait: { id: 'wait_wait', lines: [{ s: 'narr', t: 'You wait. It’s not so bad. You find that you’ve been doing it for a long time, and that you’re really very good.' }], next: 'wait_voice' },
  wait_knock: { id: 'wait_knock', lines: [{ s: 'narr', t: 'You knock. Whoever it is knocks back. It’s your knock: two, and then one, as if you’d thought of something.' }], next: 'wait_voice' },
  wait_voice: { id: 'wait_voice', lines: [
    { s: 'echo', t: 'Is that you? You’re early. Go back out. It’s lovely out. I’d only just got them all to sit down.' },
    { s: 'echo', t: 'I’ll keep the chair.' },
  ], next: 'wait_after' },
  wait_after: { id: 'wait_after', lines: [
    { s: 'narr', t: 'The light goes out under the door. The board says fifteen. Nobody gets up.' },
    { s: 'narr', t: 'When you stand, the coat’s holding out a sheet of paper. It’s the minutes. You’re down as present.' },
  ], fx: { lore: ['ROOM-1'], traits: { wonder: 2 }, event: 'eveningOver' } },
  wait_again: { id: 'wait_again', lines: [
    { s: 'narr', t: 'Fourteen chairs. Your tape’s been replaced. It’s in better handwriting.' },
    { s: 'narr', t: 'You sit with them for a while. The coat’s got a scarf on now. Nobody says why, and you say that it suits it.' },
  ], fx: { event: 'eveningOver' } },
};

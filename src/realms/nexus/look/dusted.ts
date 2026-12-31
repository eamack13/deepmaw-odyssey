// What people say about it (docs/hub-canals.md, "It changes you"). Nobody scolds, and nothing is shut to you. That's rather the point.
import type { Scene } from '../../../story/dialogue';
import { stepOf } from './dust';

export const DUST_SCENES: Record<string, Scene> = {
  dust_painter1: { id: 'dust_painter1', who: 'painter', lines: [
    { s: 'painter', t: 'Ah. Hold still. No, there, on the collar. I didn’t put that there.' },
    { s: 'painter', t: 'I’ve tried to paint it out. It’s been back three times. It’s only small.' },
  ], choices: [{ t: '“What is it?”', to: 'dust_painter1b' }, { t: 'Say nothing.', to: 'dust_painter1c' }] },
  dust_painter1b: { id: 'dust_painter1b', who: 'painter', lines: [{ s: 'painter', t: 'I was going to ask you.' }], fx: { event: 'showPortrait' } },
  dust_painter1c: { id: 'dust_painter1c', who: 'painter', lines: [{ s: 'painter', t: 'No. Well. It’s only small.' }], fx: { event: 'showPortrait' } },
  dust_painter2: { id: 'dust_painter2', who: 'painter', lines: [
    { s: 'painter', t: 'May I ask you something? You needn’t answer. I’ve turned you to face the wall at night. Lately.' },
    { s: 'painter', t: 'It’s the eyes. I painted them looking left. I’m very nearly sure I painted them looking left.' },
    { s: 'painter', t: 'What have you been doing?' },
  ], choices: [{ t: '“Nothing. Walking about.”', to: 'dust_painter2b' }, { t: '“They come back. They always come back.”', to: 'dust_painter2c' }, { t: '“I’ll stop.”', to: 'dust_painter2d' }] },
  dust_painter2b: { id: 'dust_painter2b', who: 'painter', lines: [{ s: 'painter', t: 'Yes. He’s smiling about it.' }], fx: { event: 'showPortrait' } },
  dust_painter2c: { id: 'dust_painter2c', who: 'painter', lines: [{ s: 'painter', t: 'They do. I’ve drawn a few of them since. They all ask me to do the neck again.' }], fx: { event: 'showPortrait' } },
  dust_painter2d: { id: 'dust_painter2d', who: 'painter', lines: [{ s: 'painter', t: 'That would help. Paint’s slow, but it does listen. Be decent near it and see.' }], fx: { event: 'showPortrait', traits: { warmth: 1 } } },
  dust_painter3: { id: 'dust_painter3', who: 'painter', lines: [
    { s: 'painter', t: 'I’ve run out of black. I bought more. I’m not using it. It’s going down anyway.' },
    { s: 'painter', t: 'There’s somebody standing behind you, in the picture. I haven’t the heart to look at who.' },
  ], fx: { event: 'showPortrait' } },
  dust_painter4: { id: 'dust_painter4', who: 'painter', lines: [
    { s: 'painter', t: 'I count things, when I’m nervous. I counted the teeth. Then I counted them again, and there were more.' },
    { s: 'painter', t: 'That isn’t your fish. I don’t know where your fish is.' },
  ], fx: { event: 'showPortrait' } },
  dust_painter5: { id: 'dust_painter5', who: 'painter', lines: [
    { s: 'narr', t: 'The Painter is sitting with their back to it. They don’t get up.' },
    { s: 'painter', t: 'It asked me my name last night. It was very polite.' },
    { s: 'painter', t: 'If you’re still in there, tap on the glass. …Thank you. Go and do something kind, would you? Quite a lot of it.' },
  ], fx: { event: 'showPortrait' } },
  dust_wren1: { id: 'dust_wren1', who: 'wren', lines: [{ s: 'wren', t: 'I heard something, over by the canal. Then I heard it stop.' }, { s: 'wren', t: 'You were over by the canal.' }] },
  dust_wren2: { id: 'dust_wren2', who: 'wren', lines: [{ s: 'wren', t: 'People are walking the long way round the square. I thought it was the rain.' }, { s: 'wren', t: 'It isn’t the rain, is it.' }] },
  dust_wren3: { id: 'dust_wren3', who: 'wren', lines: [{ s: 'wren', t: 'I’ll do the lamps with you. I said I would, and I will.' }, { s: 'wren', t: 'I’d just rather not talk while we do it.' }] },
  dust_wren4: { id: 'dust_wren4', who: 'wren', lines: [{ s: 'narr', t: 'Wren looks at your hands first, and then at you.' }, { s: 'wren', t: 'I used to leave the door on the latch for you.' }] },
  dust_wren5: { id: 'dust_wren5', who: 'wren', lines: [{ s: 'wren', t: 'Is it still you?' }, { s: 'narr', t: 'You nod. Something in the helmet nods a moment later.' }, { s: 'wren', t: 'All right. All right. …Then it can get better. Things do. I’ve got a whole tower that says so.' }] },
  dust_wren_quiet: { id: 'dust_wren_quiet', who: 'wren', lines: [{ s: 'wren', t: (c) => ['Evening.', 'Mm.', 'It’s late. I’ve the glass to clean.', '…'][Math.floor(c.s.time.total / 20) % 4] }] },
  dust_better: { id: 'dust_better', who: 'painter', lines: [
    { s: 'painter', t: 'Look. No, look! I came down this morning and there was some light in it.' },
    { s: 'painter', t: 'I’d like to say it was me. I was asleep. Whatever you’ve been doing, it’s that.' },
    { s: 'painter', t: 'The speck’s still there. I think the speck stays. I’ve stopped minding it.' },
  ], fx: { event: 'showPortrait' } },
};
/** what the Painter or Wren would rather talk about than the usual, if anything. Each says each thing once; never in the way of the story */
export function dustScene(f: Record<string, unknown>, who: 'painter' | 'wren'): string | null {
  const n = stepOf(f), key = 'dust_' + who, told = Number(f[key]) || 0; if (n > told) { f[key] = n; return key + n; } if (n < told) { f[key] = n; if (who === 'painter') return 'dust_better'; } return who === 'wren' && n > 2 ? 'dust_wren_quiet' : null;
}

// Chapter VIII: Return to the Deep. A drain that was never a drain, a father who tried every door, and a ship lying across a
// hole with its hold flooded from the inside. Under the city everything is said in few words, because there wasn't room.
import type { Effects, Scene } from './dialogue';
import { registerQuests } from './dialogue';
import type { GameState } from '../state/gamestate';
import type { AreaId } from '../systems/undertow/maps';

registerQuests({ q_drain: 'Try the iron key on the drain in Lantern Court', q_under: 'Fill in the hole in Aurel’s map', q_lamp8: 'Bring the Deep’s light to Lamp VIII' });

export const CHAPTER8: Record<string, Scene> = {
  drain_first: { id: 'drain_first', lines: [
    { s: 'narr', t: 'It’s a drain. It has always been a drain. There is a keyhole in the middle of it, very clean, with a small brass cover to keep out the rain.' },
    { s: 'narr', t: 'The key turns before you turn it.' },
  ], fx: { quests: { q_drain: 'done', q_under: 'active' }, flags: { drainOpen: true } } },
  wren_drain: { id: 'wren_drain', who: 'wren', lines: [
    { s: 'wren', t: 'You’ve still got the iron key. I can hear it. It hums when you walk past the court.' },
    { s: 'wren', t: 'I’ve been told that’s a drain since I could ask. Nobody ever told me what it drained.' },
    { s: 'narr', t: 'She unfolds her father’s map on the lamp-room floor. Every street is on it. In the middle there’s a hole you could put your hand through.' },
    { s: 'wren', t: 'Take it. If it goes anywhere, it goes there. I’d like it back with something in the middle.' },
  ], choices: [
    { t: '“Come with me.”', to: 'drain_come', fx: { aff: { wren: 5 }, traits: { warmth: 1 } } },
    { t: '“What do I do if I find him?”', to: 'drain_find', fx: { aff: { wren: 4 }, traits: { courage: 1 } } },
    { t: 'Fold it along her folds, not his.', to: 'drain_fold', fx: { aff: { wren: 7 }, traits: { wonder: 1 } } },
  ], fx: { flags: { drainTold: true, auMap: true }, quests: { q_drain: 'active' } } },
  drain_come: { id: 'drain_come', who: 'wren', lines: [{ s: 'wren', t: 'Somebody has to be here for the lamps. I used to think that was a reason. Go on, before I look for another one.' }] },
  drain_find: { id: 'drain_find', who: 'wren', lines: [{ s: 'wren', t: 'Tell him his dinner’s cold. …No. Tell him it’s warm. He’ll know I’m lying, and he’ll know it’s me.' }] },
  drain_fold: { id: 'drain_fold', who: 'wren', lines: [{ s: 'narr', t: 'She watches you do it. She doesn’t say anything, and it takes her a while.' }] },
  wren_map: { id: 'wren_map', who: 'wren', lines: [
    { s: 'narr', t: 'You put the map on the floor between you. She doesn’t look at the middle of it straight away. She checks the edges first, as if they might have moved.' },
    { s: 'wren', t: 'Fifty rooms. He drew every street in this city and he left out fifty rooms, and he told me the paper had worn out.' },
    { s: 'wren', t: (c) => c.flag('undCoat') === 'took' ? 'And that’s… Give it here. No. Hold it a minute. Let me look at it while somebody else is holding it.' : 'You saw his coat. And you left it there.' },
    { s: 'wren', t: (c) => c.flag('undCoat') === 'took' ? 'It’s dry. Nine years at the bottom of the sea. He always did find the one dry peg.' : 'Good. If he comes back through and it’s gone, he’ll think he’s got the wrong door.' },
    { s: 'narr', t: 'She finds the last door on the map, the one with no handle, and puts her finger on it. Then she draws a handle in, small, on this side.' },
  ], choices: [
    { t: '“We could look for the other side of it.”', to: 'map_other', fx: { aff: { wren: 9 }, traits: { courage: 1, warmth: 1 } } },
    { t: '“He rang the bell for you. I heard it.”', to: 'map_bell', fx: { aff: { wren: 5 }, traits: { mirth: 1 } } },
    { t: 'Sit with her until the lamps need doing.', to: 'map_sit', fx: { aff: { wren: 8 }, traits: { sorrow: 1, warmth: 1 } } },
  ], fx: { flags: { mapReturned: true }, quests: { q_under: 'done', q_lamp8: 'active' }, aff: { wren: 6 }, history: ['#2fa39a'] } },
  map_other: { id: 'map_other', who: 'wren', lines: [{ s: 'wren', t: 'We. Hm. I’m going to go and stand near a lamp until my face is a normal colour.' }] },
  map_bell: { id: 'map_bell', who: 'wren', lines: [{ s: 'wren', t: 'That was you. I know what you sound like. But thank you for offering him.' }] },
  map_sit: { id: 'map_sit', who: 'wren', lines: [{ s: 'narr', t: 'It takes until six. Neither of you mentions it.' }] },
  wren_lamp8: { id: 'wren_lamp8', who: 'wren', lines: [
    { s: 'wren', t: 'I heard a bell last night. Not ours. It came up through the floor, and the soup shook.' },
    { s: 'wren', t: 'There’s been a ship on the horizon since. Grey. I’ve waved. I don’t think it’s the sort that waves.' },
    { s: 'wren', t: 'Lamp eight. This is the one that shines straight down, did I say? It’s the only one that isn’t for anybody up here.' },
  ], fx: { event: 'kindle' } },
  wren_after_lamp8: { id: 'wren_after_lamp8', who: 'wren', lines: [
    { s: 'narr', t: 'Eight. The light goes down the outside of the tower and into the water and keeps going. A long way below, something very old turns over, comfortable.' },
    { s: 'wren', t: 'There. If he’s down there, he can see to read.' },
    { s: 'wren', t: 'And the grey ship’s got its lamp out. It’s signalling the pier. I know some of the code.' },
    { s: 'wren', t: 'It says “awaiting orders”. It’s been saying it all night.' },
    { s: 'wren', t: 'I think it means from anyone.' },
  ], fx: { quests: { q_lamp8: 'done' }, flags: { chapter8Done: true }, lore: ['HYMN-8:1'], history: ['#5b8fb0'] } },
};

// ---------------------------------------------------------------- under the city: pixel talk
export interface Say { n?: string; t: string; ch?: { t: string; go?: Say[]; fx?: Effects; do?: string }[] }
type S = GameState; const f = (s: S, k: string) => s.odyssey.flags[k];
export const ARRIVE: Say[] = [{ t: 'The iron lid shuts over you. It does it politely.' }, { t: 'There is a whole country down here. It is wet, and small, and you can only see one room of it at a time.' }, { t: 'WASD or arrows walk. Space is the knife. E reads, talks, opens, and uses what you carry.' }, { t: 'M is Aurel’s map. It fills in as you go.' }];
export const TOOL: Record<string, Say[]> = {
  bell: [{ t: 'A hand bell. Press E to ring it.' }, { t: 'It stops most things in their tracks. Glass does not like it at all.' }],
  anchor: [{ t: 'A small anchor on a long chain. Press E to throw it the way you face.' }, { t: 'It pulls you to posts. It pulls iron to you. It is not sentimental about gaps.' }],
  lamp: [{ t: 'A lamp. You can see your own hands. They look older than you left them.' }, { t: 'Press E at a cold torch, or at kelp. Shy things hold still if you face them with it.' }],
  key: [{ t: 'A key. It opens one door, then it stays there, out of loyalty.' }], bigkey: [{ t: 'The great key. It has a little face on it. It opens the red lock.' }], air: [{ t: 'A tank of somebody’s air, still good. You can hold one more breath, from now on.' }], pearls: [{ t: 'Forty pearls, and a note: “FOR THE BOAT”.' }], map: [{ t: 'A plan of the place, stamped OFFICE OF DRAINS. The rooms you haven’t seen are in grey. The office was not sure of them.' }],
  plate: [{ t: 'A brass nameplate, off a hammock. The name is nearly worn away. Someone rubbed it every night with a thumb.' }],
};
export const WEIGHT: Record<string, Say[]> = { sluice: [{ t: 'The first weight. It’s warm. The Sluicekeeper sits down in the middle of the room and looks relieved.' }], choir: [{ t: 'The second weight. The Choir holds a last chord, quite quietly. It was the last note of something. They’d lost it.' }], kelp: [{ t: 'The third weight. The Weaver folds itself up in the corner with its back to you. You turn the lamp down a little.' }] };
export const STATUE = (n: number): Say[] => [{ t: n >= 3 ? 'A stone diver holding out both hands. Three weights hang from them. Behind it the floor has gone down.' : `A stone diver, holding out both hands, like someone about to be given shopping. ${n ? `${n === 1 ? 'One weight hangs' : 'Two weights hang'} there.` : 'Three hooks. Nothing on them.'}` }];
export function talk(s: S, who: string): Say[] {
  const u = s.under, n = u.weights.filter((w) => w !== 'wreck').length; if (who === 'clerk') {
    if (!f(s, 'undClerk')) { s.odyssey.flags.undClerk = true; return [{ n: 'THE CLERK', t: 'Office of Drains. This is not a drain. I have to say that first. It’s the only form we have left.' }, { n: 'THE CLERK', t: 'You want to go down. Down is by weight. There are three weights. They were taken for cleaning.' }, { n: 'THE CLERK', t: 'One to the Sluice, one to the Choir, one to the Temple. In that order. I would not do them in another order. I would not do them.', ch: [{ t: 'Who took them?', go: [{ n: 'THE CLERK', t: 'It says here: “the doors did”. I don’t write these. I only stamp them.' }] }, { t: 'Has anyone else come through?', go: [{ n: 'THE CLERK', t: 'One gentleman. He had chalk. He asked which door goes home. I said, they all do, sir, it depends whose.' }, { n: 'THE CLERK', t: 'He thanked me. Nobody thanks me. I’ve kept the window open since.' }] }, { t: 'Is there a queue?', go: [{ n: 'THE CLERK', t: 'You are behind number six. Number six was my mother.' }] }] }]; }
    if (u.bell) return [{ n: 'THE CLERK', t: 'That was the bell. I felt it in the ink.' }, { n: 'THE CLERK', t: 'I’ve closed the file. I didn’t know they closed.' }]; if (n >= 3) return [{ n: 'THE CLERK', t: 'All three. Clean, too. South of the statue, then, and down.' }, { n: 'THE CLERK', t: 'There’s a ship at the bottom. We have it entered as a plug.' }];
    const L = ['North and east for the Sluice. Follow the noise. Everybody complains of the noise.', 'The Choir is south of the Sluice, behind glass. Ring first. They like to be rung.', 'The Temple is a long way west, past here, up the pipe. It’s dark. That’s on purpose.']; return [{ n: 'THE CLERK', t: L[n] }]; }
  if (who === 'hermit') { const price = 60; if (!f(s, 'undHermit')) { s.odyssey.flags.undHermit = true; return [{ n: 'A HERMIT CRAB', t: 'Don’t look at the shell. I know. It’s a teapot. The good ones had gone.' }, { n: 'A HERMIT CRAB', t: 'I sell air. One breath, never used. Sixty pearls. I’d keep it, but it doesn’t fit past the spout.' }]; }
    if (u.bought) return [{ n: 'A HERMIT CRAB', t: ['Sold out. I’m thinking of opening a second teapot.', 'If you see a gravy boat down there, about my size, say nothing. Just come and get me.', 'It’s very good for the acoustics. I sing in here. The Choir has asked me to stop.'][Math.floor(u.time / 40) % 3] }]; return [{ n: 'A HERMIT CRAB', t: `One breath, sixty pearls. You have ${u.pearls}.`, ch: u.pearls >= price ? [{ t: 'Buy the breath', do: 'buyair', go: [{ n: 'A HERMIT CRAB', t: 'Pleasure. Breathe in before you leave the shop, please. It’s the rules.' }] }, { t: 'Not today', go: [{ n: 'A HERMIT CRAB', t: 'It’ll keep. That’s the point of it.' }] }] : undefined }]; }
  return u.bell ? [{ n: 'THE NIGHT WATCH', t: 'Heard it, sir. Eight bells. I’m going to go and see if anybody’s made tea.' }] : !f(s, 'undSailor') ? ((s.odyssey.flags.undSailor = true), [{ n: 'THE NIGHT WATCH', t: 'Night watch, sir. All quiet. It’s been all quiet for a good while.' }, { n: 'THE NIGHT WATCH', t: 'I had the wheel. She was sat over the hole, just so. Then we opened our own taps. All forty-one of us, on the taps.', ch: [{ t: 'Who gave the order?', go: [{ n: 'THE NIGHT WATCH', t: 'Couldn’t say, sir. It came by lamp. Whoever sent it, their hand was shaking. You could see it in the dots.' }] }, { t: 'Were you afraid?', go: [{ n: 'THE NIGHT WATCH', t: 'I was busy, sir. It’s very good for you, being busy. I’ve been a bit less busy since.' }] }] }, { n: 'THE NIGHT WATCH', t: 'It’s still leaking, in the hold. Would you see to it? I can’t seem to hold a wheel.' }]) : [{ n: 'THE NIGHT WATCH', t: ['Is it morning, sir? No hurry. I only ask.', 'There’s a gentleman’s coat on the peg below. We thought it best not to touch it.', 'The doors down there walk, sir. They mean no harm. They’re looking for their houses.'][Math.floor(u.time / 40) % 3] }];
}
export const COAT: Say[] = [{ t: 'A keeper’s coat, on a peg beside the last door. It is dry. There is chalk in the pocket, and a list: BREAD. WICKS. WREN’S SHOES.', ch: [{ t: 'Take it home to her', do: 'coat:took', go: [{ t: 'It weighs almost nothing. It’s warm, the way a chair is warm.' }] }, { t: 'Leave it for him', do: 'coat:left', go: [{ t: 'You straighten the collar. It’s only polite.' }] }] }];
export const HOLD: Say[] = [{ t: 'The hold. The sea is still coming in, through a hole in nothing at all.' }, { t: 'Four wheels in the corners. Four lamps gone out. You have an anchor, and a light, and you have had worse Tuesdays.' }];
export const FIXED: Say[] = [{ t: 'The hole looks at you. Then it closes, like an eye that has finally been allowed to.' }, { t: 'It’s only a floor. In the middle of it, where it must always have been, there’s a ship’s bell.' }];
export const RUNG: Say[] = [{ t: 'It is very loud, and nothing breaks.' }, { t: 'Forty-one hammocks swing once, together, and are still.' }, { t: 'Far up, on the surface, a long way from here, a grey ship stops its engines. Someone on it is standing very straight.' }, { t: 'Long. Long. Short.' }, { t: 'You unfold the map. There is something in the middle of it now.' }];
export const BOSSLINE: Record<string, string> = { sluice: 'IT CHARGES WHAT IT SEES. WALLS ARE A SURPRISE TO IT EVERY TIME.', choir: 'ONLY THE ONE THAT SINGS CAN BE HURT. OR THROW THEM AN ANCHOR.', kelp: 'IT CANNOT BEAR TO BE LOOKED AT. HOLD THE LAMP ON IT.' };
export const areaName = (a: AreaId) => a;

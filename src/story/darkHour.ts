// The Dark Hour (docs/story.md: the Lamplighters and the Tidebound). Both of them are right. So Wren puts the light out for one
// minute, and the sea goes home, and there's a street down there with somebody's supper on.
import type { GameState } from '../state/gamestate';
import type { Scene, Line } from './dialogue';

/** Wren brings it up once you've met Mara and there's a light worth putting out */
export const mayDark = (s: GameState) => !!s.odyssey.flags.metMara && !s.odyssey.flags.darkDone && (s.loops > 0 || s.odyssey.lampsLit >= 11);
/** the scenes during which the sea's away */
export const SEA_AWAY = new Set(['dark_out', 'dark_door', 'dark_ask', 'dark_kept', 'dark_once', 'dark_again']);
/** the scenes during which the light's out (it goes first; it comes back first) */
export const LIGHT_OUT = new Set([...SEA_AWAY, 'dark_wick']);

const narr = 'narr', wren = 'wren', mara = 'mara';
const L = (s: string, t: string): Line => ({ s, t }) as Line;
export const DARK_SCENES: Record<string, Scene> = {
  ask_dark: { id: 'ask_dark', who: 'wren', lines: [
    L(wren, 'Mara Vey came to the door. The front door. She wiped her feet. I didn’t know what to do with that.'),
    L(wren, 'She wants the light out for one minute. She’s been asking for eleven years. I’ve been saying no before she’s finished the sentence.'),
    L(wren, 'I’ve sent word to the boats. Cass is going to count. I’d like you there. I don’t trust my hands.'),
  ], choices: [{ t: 'Go down to the Steps with her.', to: 'dark_go' }, { t: '“Not tonight.”', to: 'dark_not' }] },
  dark_go: { id: 'dark_go', who: 'wren', lines: [L(wren, 'One minute. I’ve done worse things for longer.')], fx: { event: 'darkGo' } },
  dark_not: { id: 'dark_not', who: 'wren', lines: [L(wren, 'No. No, quite right. Tomorrow. I’ll tell her that it’s the form.')], fx: { event: 'eveningNo' } },

  dark_steps: { id: 'dark_steps', who: 'wren', lines: [
    L(narr, 'The Salt Steps, at the bottom of the night. The sea’s right up to the eighth step, where it always is. The beam goes over.'),
    L(mara, 'You came. Both of you. I’d brought something to say if you didn’t. I’ll put it away.'),
    L(wren, 'If a boat goes on the rocks, Mara, I’ll never forgive you.'),
    L(mara, 'If one does, I’ll be the one who swims out to it. I always am.'),
  ], next: 'dark_wick' },
  dark_wick: { id: 'dark_wick', who: 'wren', lines: [
    L(narr, 'Wren’s run a cord down from the lamp room. She holds the end of it. She looks at it as if it were a tooth. Then she pulls.'),
    L(narr, 'You’ve never seen the city without it. You hadn’t known that it was making a sound.'),
    L('cassius', 'One! Two! I’m not frightened! Three!'),
  ], next: 'dark_out' },
  dark_out: { id: 'dark_out', who: 'mara', lines: [
    L(narr, 'Nothing happens, for about as long as it takes to be sorry.'),
    L(narr, 'Then the sea breathes in.'),
    L(narr, 'It goes back over the eighth step, and there’s a ninth. There’s a tenth. They go on down. They’re swept.'),
    L(mara, 'It isn’t cruel. I’ve tried to tell you. It’s only ever been looking at the light. You’d look too.'),
    L(narr, 'There’s a street down there. A window comes on in it. Then another one does.'),
  ], fx: { event: 'darkDown' } },
  dark_door: { id: 'dark_door', who: 'mara', lines: [
    L(narr, 'Forty feet down there’s a blue door. It’s open. There’s a smell of onions.'),
    L('gran', 'You’re late. It’s been on the table since the water came. Who are these? Have they eaten?'),
    L(mara, 'Gran. It’s only a minute. I can only —'),
    L('gran', 'Then you’ll want it in your hand. You’ve got tall. Stand up straight. I can see that light of yours from the kitchen, some nights. I thought: there, she’s in.'),
    L(narr, 'Wren doesn’t say anything. She’s holding the end of a cord that goes all the way up into the dark.'),
    L('cassius', 'Forty-nine! Fifty! Somebody say something!'),
  ], next: 'dark_ask' },
  dark_ask: { id: 'dark_ask', who: 'wren', lines: [
    L(wren, 'She could see it. The whole time. I thought that we were keeping something out.'),
    L(wren, 'It has to go back on. There’s a boat past the point: I counted it out myself. Tell me that it has to go back on.'),
  ], choices: [
    { t: '“It does. And tomorrow it can go out again. One minute, every night.”', to: 'dark_kept', fx: { flags: { darkKept: true }, traits: { warmth: 2, wonder: 1 }, aff: { mara: 16, wren: 8 } } },
    { t: '“It does. Once was a kindness. Twice is a wreck.”', to: 'dark_once', fx: { traits: { guard: 1, sorrow: 2 }, aff: { mara: 4, wren: 6 } } },
  ], fx: { flags: { darkDone: true }, history: ['#8ad0d8'] } },
  dark_kept: { id: 'dark_kept', who: 'mara', lines: [
    L(wren, 'Every night. I’d have to write to the boats. I’d have to do a sign. …I’d like to do a sign.'),
    L(mara, 'I asked for the dark. For all of it. I’ve got it on a banner. A minute’s — a minute’s very short, isn’t it? It’s long enough to say what you want for supper.'),
    L('gran', 'Shut the door, one of you. You’re letting the sea in.'),
  ], fx: { event: 'darkBack' } },
  dark_once: { id: 'dark_once', who: 'mara', lines: [
    L(mara, 'No. I know. I’d have said that, if it were my lamp.'),
    L(narr, 'She’s got a plate in both hands, with a cloth over it. She goes up the steps ahead of you, slowly, not spilling any.'),
  ], fx: { event: 'darkBack' } },
  dark_back: { id: 'dark_back', who: 'wren', lines: [
    L(narr, 'The light comes on. The sea looks up. You can feel it do it. It comes back up the steps, all of them, as if it had only gone to fetch something.'),
    L('cassius', 'Sixty! Sixty. I did that. That was me.'),
    { s: mara, t: 'Tomorrow, then.', cond: (c) => !!c.flag('darkKept') },
    { s: wren, t: 'Tomorrow. Bring your own cord.', cond: (c) => !!c.flag('darkKept') },
    { s: narr, t: 'Mara sits down on the seventh step and eats her supper. She doesn’t offer anybody any. Wren sits down beside her. Neither of them says a word.', cond: (c) => !c.flag('darkKept') },
    { s: narr, t: 'In the morning there’s a sign on the Steps, in Wren’s capitals. NO LIGHT FROM 9 TO 9.01. BY ORDER. MIND THE SEA. IT’S ONLY GOING HOME.', cond: (c) => !!c.flag('darkKept') },
  ], fx: { event: 'eveningOver', lore: ['TIDE-2'] } },

  // afterwards, if it's kept: Mara, on the seventh step
  mara_idle: { id: 'mara_idle', who: 'mara', lines: [
    { s: mara, t: (c) => ['She’s asked if you like onions. I said that you came with your own bowl.', 'I’ve had to change the banner. It says A MINUTE. People think it’s a complaint.', 'Wren was four seconds late with it last night. The sea waited. I’ve never seen it wait.', 'It isn’t dark down there. It’s only late. She keeps the hall light on.'][Math.floor((c.s.time.byWorld.nexus ?? 0) / 90) % 4] },
  ], choices: [{ t: '“Is it nearly nine?”', to: 'mara_nine' }, { t: 'Leave her to her step.', to: 'mara_bye' }] },
  mara_nine: { id: 'mara_nine', who: 'mara', lines: [L(mara, 'It’s always nearly nine. Come on.')], fx: { event: 'darkAgain' } },
  mara_bye: { id: 'mara_bye', who: 'mara', lines: [L(mara, 'Mind the eighth. It’s wet.')] },
  dark_again: { id: 'dark_again', who: 'wren', lines: [
    L(narr, 'Nine o’clock. Wren pulls the cord. She does it without looking, now.'),
    L(narr, 'The sea goes home. Down the street, one after another, they put the lights on for it.'),
    { s: 'gran', t: (c) => ['Is that the diver? They’re thin. Send them down. Bring that girl with the lamp.', 'I’ve done a pie! It’s a minute pie. I’ve had it in since yesterday’s!', 'Mind the — oh, they’ve minded it. Good.'][Math.floor((c.s.time.byWorld.nexus ?? 0) / 90) % 3] },
    L(wren, 'Fifty-eight. Fifty-nine.'),
  ], fx: { event: 'darkEnd' } },
};

// The way home: Pip has built the thing with two seats, and Bramble knows the way, or once did, and wrote it down.
import type { GameState } from '../state/gamestate';
import type { Scene } from './dialogue';

export interface Said { id: string; who: 'pip' | 'bramble'; x: number; t: string; when?: (s: GameState) => boolean }
const wrote = (s: GameState) => !!s.odyssey.flags.wayHome;
/** x: how far along they say it; below nothing: only when something happens. In order. */
export const ISLAND_TALK: Said[] = [
  { id: 'i1', who: 'pip', x: 20, t: 'Fourteen metres a second. Rivets, sixty. All present.' },
  { id: 'i2', who: 'bramble', x: 120, t: 'Oh, it’s all still here.' },
  { id: 'i3', who: 'pip', x: 215, t: 'I ought to say. I’ve not tested it with two.' },
  { id: 'i4', who: 'bramble', x: 310, t: 'You said that the last time. You said it on the way down.' },
  { id: 'i5', who: 'pip', x: 420, t: '…I did say that.' },
  { id: 'i6', who: 'bramble', x: 520, t: 'Who’s that in the, the — in the brass? Are they with us?' },
  { id: 'i7', who: 'pip', x: 610, t: 'They’re with us, love.' },
  { id: 'i8', who: 'bramble', x: 700, t: 'Left at the split rock. It’s in my writing.', when: wrote },
  { id: 'i8b', who: 'bramble', x: 700, t: 'There’s a rock, and it’s, it’s cross with itself. There! Go left.', when: (s) => !wrote(s) },
  { id: 'i9', who: 'pip', x: 790, t: 'There isn’t a left. It’s only ever been along.' },
  { id: 'i10', who: 'bramble', x: 870, t: 'Follow the warm. That’s the other half. Up you go.' },
  { id: 'i11', who: 'pip', x: 1010, t: 'Forty metres. Fifty. Bramble, I’m not even doing anything.' },
  { id: 'i12', who: 'bramble', x: 1150, t: 'You had a green scarf. You’d been sick in it.' },
  { id: 'i13', who: 'pip', x: 1260, t: 'I’d hoped you’d forgotten that one.' },
  { id: 'i14', who: 'bramble', x: 1370, t: 'I’ve forgotten nearly everything, Pip. I’m keeping that.' },
  { id: 'i15', who: 'pip', x: 1480, t: 'There. Oh, there. It’s smaller. Is it smaller?' },
  { id: 'i16', who: 'bramble', x: 1566, t: 'No, love. We’re only further along.' },
  { id: 'bounce1', who: 'pip', x: -1, t: 'That was the sea. One bounce. It’s rated for three.' },
  { id: 'bounce2', who: 'bramble', x: -1, t: 'Do it again!' },
];
/** may they ask? You've been round once, you've flown a fair way, and either she wrote it down or you've been round twice */
export const mayGoHome = (s: GameState) => s.loops >= 1 && !s.odyssey.flags.islandDone && s.sky.goal.filter(Boolean).length >= 2 && (!!s.odyssey.flags.wayHome || s.loops >= 2);

export const ISLAND_SCENES: Record<string, Scene> = {
  island_ask: { id: 'island_ask', who: 'pip', lines: [
    { s: 'narr', t: 'The shed’s open. There’s a glider in it, all made of pages, with a red stripe. It’s got two seats. The back one has a cushion.' },
    { s: 'pip', t: 'It’s done. I’ve checked it eleven times. I had to stop, I was checking the checks.' },
    { s: 'pip', t: 'There’s an island. It’s past the last buoy. I fell into her nest. I always said I’d take her back, and I always said when it’s finished.' },
    { s: 'pip', t: 'She wrote the way down once. It’s in the Nest, facing the wall. I’d never turned it round. I thought it was private.', cond: (c) => !!c.flag('wayHome') },
    { s: 'pip', t: 'I don’t know the way. She does. Some mornings. This is one of the mornings.', cond: (c) => !c.flag('wayHome') },
    { s: 'pip', t: 'It’s heavy, with two. It wants somebody beside it. Would you fly beside it?' },
  ], choices: [
    { t: '“Now?”', to: 'island_now', fx: { traits: { warmth: 2 }, aff: { pip: 8, bramble: 8 } } },
    { t: '“Give me a minute.”', to: 'island_wait' },
  ] },
  island_now: { id: 'island_now', who: 'pip', lines: [
    { s: 'bramble', t: 'Are we going somewhere? I’ve got my scarf on.' }, { s: 'pip', t: 'Now, then.' },
  ], fx: { event: 'island' } },
  island_wait: { id: 'island_wait', who: 'pip', lines: [{ s: 'pip', t: 'Take five. We’ve taken sixty years. Say the word.' }] },
  island_there: { id: 'island_there', lines: [
    { s: 'narr', t: 'There’s a nest in the grass. It’s very old, and very empty, and somebody’s kept it very clean. There’s a brass plate on it. P + B.' },
    { s: 'narr', t: 'Bramble gets down by herself. She walks once round it. She puts one foot in, and then the other.' },
    { s: 'bramble', t: 'I know this place.' },
    { s: 'narr', t: 'Pip says something about the wing. Then he sits down where he is, quite suddenly, with his flippers over his face.' },
    { s: 'bramble', t: 'You came through the roof. There wasn’t a roof. You said, “Excuse me.” You were upside down.' },
    { s: 'pip', t: 'Four metres ten. I said it was four metres ten.' },
    { s: 'narr', t: 'He gets up, and he asks her again. She says yes again. It doesn’t seem to matter much what the question was.' },
    { s: 'narr', t: 'You go and look at the sea. It leans, about a degree, and settles. When you look round they’ve got the sandwiches out, and there are three.' },
    { s: 'bramble', t: 'It’s you. You’re the one who was with us. Sit down, it’s only fish. Oh. It’s cheese. It’s only cheese.' },
  ], fx: { aff: { pip: 14, bramble: 14 }, traits: { warmth: 2, sorrow: -2 }, flags: { islandDone: true }, history: ['#ffb36a', '#f4a0c8'], event: 'islandHome' } },
  island_back: { id: 'island_back', lines: [
    { s: 'narr', t: 'You’re all back by teatime. Somebody’s got to do the wings.' },
    { s: 'narr', t: 'There’s a new thing on the wall of the Nest. It’s a painting of a very small island, seen from above, with every rock put in, and three people on it.' },
    { s: 'pip', t: 'She did that this morning. I didn’t tell her what it was. I just gave her the blue.' },
  ] },
  pip_after_home: { id: 'pip_after_home', who: 'pip', lines: [
    { s: 'pip', t: 'She asked me again today who I was. I said I was the one who fell in the nest. She said, “Oh, him!”' },
    { s: 'pip', t: 'Sixty-one years and she’s pleased every time. You can’t build that. I’ve looked at how you’d build it.' },
  ] },
  bramble_after_home: { id: 'bramble_after_home', who: 'bramble', lines: [
    { s: 'bramble', t: 'I’ve been somewhere. It was warm. Pip was there, and the, the — and you. I don’t need the word. I’ve got the picture.' },
  ] },
};

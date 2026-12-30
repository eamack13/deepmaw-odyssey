// Chapter XIII, the other two days that are over: Kelpford Fair, and the Launch Field (docs/worlds/refraction.md, 7).
import type { GameState } from '../state/gamestate';
import type { Ctx, Scene, Speaker } from './dialogue';

const keeper: Speaker = 'keeper';

/** your own words, oldest first: the last six you left */
export const words = (s: GameState) => s.refraction.notes.slice(-6);
export const CHAPTER13B: Record<string, Scene> = {
  // ---------------------------------------------------------------- Era 3: Kelpford, before the war
  fair_arrive: { id: 'fair_arrive', lines: [
    { s: 'narr', t: 'You know this place. You’ve only seen it in mud. There’s a green, and flags, and shell houses with their doors open, and everybody’s arguing about jam.' },
    { s: 'narr', t: 'There’s a contest on at the far end. Two pots. Behind one of them is a very young crab in a very clean apron. Nobody’s behind the other.' },
  ] },
  fair_gallow: { id: 'fair_gallow', lines: [
    { s: 'narr', t: 'He’s nineteen. He’s got a ladle in one claw and a book in the other, and he’s shut the book on a third thing, which he’s now looking for.' },
    { s: 'narr', t: '“Gallow,” he says. “I do soup. The other fellow’s gone home. If there’s only one of you, you don’t win, you see. You’re just there.”' },
  ], choices: [
    { t: 'Pick up the other ladle.', to: 'fair_cook' },
    { t: '“Go home. Today. Stay there.”', to: 'act_home' },
    { t: 'Not yet.', to: 'fair_later' },
  ] },
  fair_later: { id: 'fair_later', lines: [{ s: 'narr', t: '“No, no,” he says. “It’s got to stand for a bit, anyway. That’s what I’ve been telling people.”' }] },
  fair_cook: { id: 'fair_cook', lines: [
    { s: 'narr', t: 'The judges sit up. You’ve no idea what’s in the pot. It’s warm, and it’s moving slightly.' },
    { s: 'narr', t: '“Salt, stir, taste,” says Gallow, helpfully, to his rival. “It’s only when you do them. You can do anything if you do it when.”' },
  ], fx: { event: 'cook' } },
  act_lose: { id: 'act_lose', lines: [
    { s: 'narr', t: 'They give it to him. He holds the rosette out in front of him, to see it properly. “I’ll do another week,” he says. “I said I’d stop today. But I could do a week.”' },
    { s: 'narr', t: 'It costs Mrs. Pincher second place, which she’s had for thirty years, and which is you now. She’s very nice about it. She moves her chair.' },
  ], fx: { event: 'act:lose', traits: { warmth: 1 } } },
  act_win: { id: 'act_win', lines: [
    { s: 'narr', t: 'They give it to you. There’s a bit of clapping. Gallow claps loudest. He tastes yours, for a long time. “Oh, that’s good,” he says. “That’s annoyingly good.”' },
    { s: 'narr', t: 'It costs him Saturday. He’d told his mother. He folds the apron up very small, and says he expects he’ll find something else he’s good at.' },
  ], fx: { event: 'act:win', traits: { mirth: 1 } } },
  act_home: { id: 'act_home', lines: [
    { s: 'narr', t: 'He starts to laugh, and looks at you, and doesn’t. “She does want the window boxes done,” he says. He takes the apron off. He turns the pot down first.' },
    { s: 'narr', t: 'There’ll be a place in a line, now, with nobody in it. It’ll cost somebody that. By the tombola, a boy called Dredge is saying he’d like to see the sea.' },
  ], fx: { event: 'act:home', traits: { courage: 1 } } },
  fair_dredge: { id: 'fair_dredge', lines: [{ s: 'narr', t: '“Dredge,” says a boy crab, with a tombola ticket in each claw. “I haven’t won yet. I’ve never been anywhere. I’d go anywhere. I’d go now, if someone said.”' }] },
  fair_mother: { id: 'fair_mother', lines: [{ s: 'narr', t: '“That’s my youngest,” says Mrs. Gallow. “He can’t do anything quietly. I don’t know where he’ll end up.” She’s brought him a clean apron. He’s wearing a clean apron.' }] },
  fair_pincher: { id: 'fair_pincher', lines: [{ s: 'narr', t: '“Second,” says Mrs. Pincher, before you’ve asked. “Thirty years. You wouldn’t want to be first. They look at you differently.”' }] },
  fair_judge: { id: 'fair_judge', lines: [{ s: 'narr', t: 'Three judges, very full. “We’ve had eleven jams,” says the middle one. “If it isn’t soup, I’d ask you to keep it to yourself.”' }] },
  fair_kids: { id: 'fair_kids', lines: [{ s: 'narr', t: 'Three small ones are running round the pole. “It’s a race,” one tells you, going past. “We don’t know who’s in front,” says the next.' }] },
  fair_sign: { id: 'fair_sign', lines: [{ s: 'narr', t: 'KELPFORD. TWINNED WITH NOBODY, SO FAR. Beyond it there’s a road, and a gap in the hedge, and a great deal of barley.' }] },
  keeper_fair: { id: 'keeper_fair', who: 'keeper', lines: [
    { s: 'narr', t: 'He’s having tea. It’s in a proper cup, and he’s got his little finger out, in a tent full of crabs.' },
    { s: keeper, t: 'They’ve been very good about my having only the two arms.' },
    { s: keeper, t: 'I’ve stopped measuring this one. It isn’t it. There’s no street. But they will keep filling up the cup, and then one has to…' },
  ], choices: [
    { t: '“Wren keeps the lamps.”', to: 'keeper_wren' },
    { t: 'Have some tea.', to: 'keeper_tea' },
  ], fx: { flags: { keeperEra3: true } } },
  keeper_wren: { id: 'keeper_wren', who: 'keeper', lines: [
    { s: 'narr', t: 'He drops the cup. It takes a long time. It’s a good cup, and it doesn’t break, and it goes round and round on its edge until he puts his foot on it.' },
    { s: keeper, t: 'She was eleven.' },
    { s: keeper, t: 'She’d be… no. Don’t tell me.' },
    { s: keeper, t: 'Yes. Tell me.' },
    { s: 'narr', t: 'So you tell him. The coat. The two mugs. That she never sits down. That she says good morning to the oil. He listens with his hat off, like somebody in a church.' },
  ], fx: { flags: { keeperKnowsWren: true }, aff: { wren: 4 }, traits: { warmth: 1 } } },
  keeper_tea: { id: 'keeper_tea', who: 'keeper', lines: [
    { s: 'narr', t: 'It’s hot, and it tastes of kelp. You sit there, the two of you, with your knees up. You’ve got her name in your mouth the whole time.' },
    { s: keeper, t: 'You were going to say something. It’s all right. I generally find it keeps.' }] },
  keeper_fair2: { id: 'keeper_fair2', who: 'keeper', lines: [
    { s: keeper, t: 'She puts the milk in first? She would. Her mother did.', cond: (c) => !!c.flag('keeperKnowsWren') },
    { s: keeper, t: 'There’s a drum, about four o’clock. I’d have your tea before the drum.' }] },
  fair_drum: { id: 'fair_drum', lines: [
    { s: 'narr', t: 'It’s a long way off, to begin with. People think it’s for the fair. Somebody starts to dance.' },
    { s: 'narr', t: 'It comes through the gap in the hedge. It’s only one crab, with a drum, and a list. The drum is blue.' },
    { s: 'narr', t: 'He’s very polite. He reads out names. One at a time they put down what they’re holding: a spoon, a sack, a jar with the lid off.' },
    { s: 'narr', t: 'They go in a line, as they were. Some of them have still got rosettes on. The small ones go along beside, keeping step, until somebody calls them back for tea.' },
  ], fx: { event: 'eraEnd', traits: { sorrow: 1 } } },
  after_lose: { id: 'after_lose', lines: [{ s: 'narr', t: 'There’s a canteen at Kelpford, in the mud, with a red awning. It’s always been there. Both sides stop at it. It mends things, somehow, along with the soup.' }], fx: { flags: { canteenStands: true } } },
  after_win: { id: 'after_win', lines: [{ s: 'narr', t: 'Somewhere in Iron Tide there’s an old sergeant who’s never forgotten a pot of soup. You’ve got a rosette in your pocket. He can tell. He can always tell.' }], fx: { flags: { soupMedal: true } } },
  after_home: { id: 'after_home', lines: [{ s: 'narr', t: 'There’s a flower stall by the fountain. An old crab keeps it, very loudly. The Kelpford column is led by a Sergeant Dredge. He’s seen the sea now. He writes to say so.' }], fx: { flags: { gallowHome: true } } },

  // ---------------------------------------------------------------- Era 4: the Launch Field
  launch_arrive: { id: 'launch_arrive', lines: [
    { s: 'narr', t: 'It’s an island, and it’s mostly sky. There’s a shed, and a plank that goes out over the edge, and a nest somebody has clearly been fallen into.' },
    { s: 'narr', t: 'Up a ladder there’s a penguin of about twenty, explaining something to a roof. Down below there’s another, painting. She isn’t listening. She’s smiling, though.' },
  ] },
  launch_pip: { id: 'launch_pip', lines: [
    { s: 'narr', t: '“Hold that, would you?” says Pip, about the ladder. He’s got four pencils behind him somewhere. “It’s only that it moves. It’s eleven degrees out. I’ve told it.”' },
    { s: 'narr', t: 'He keeps looking down at the nest, and then very hard at the roof. There are pages sticking out of his satchel. The top one says SPEECH, DRAFT SEVEN.' },
  ], choices: [
    { t: '“Ask her today.”', to: 'act_ask' },
    { t: 'Hold the ladder. Say nothing.', to: 'act_ladder' },
    { t: 'Not yet.', to: 'launch_later' },
  ] },
  launch_later: { id: 'launch_later', lines: [{ s: 'narr', t: '“Take your time,” says Pip. “I’ll be here. That’s the trouble with ladders. There’s only the one way off, and it’s back.”' }] },
  act_ask: { id: 'act_ask', lines: [
    { s: 'narr', t: '“Today,” says Pip. “It isn’t till the spring. There’s an order to it. There’s a diagram.” He looks at the sky, and the diagram. He lets go of the diagram.' },
    { s: 'narr', t: 'It costs him the speech. All eleven pages go out over the edge, one after another, like something learning to fly. “That was the good draft,” he says.' },
  ], fx: { event: 'act:ask', traits: { courage: 1 } } },
  act_ladder: { id: 'act_ladder', lines: [
    { s: 'narr', t: 'You hold the ladder. It’s an hour, about. He tells you what a rivet is. Nobody asks you anything. The light goes round to the other side of the shed.' },
    { s: 'narr', t: 'It costs you the afternoon. You keep waiting for it to cost something else. “Thank you,” he says, at the bottom. “People generally talk.”' },
  ], fx: { event: 'act:ladder', traits: { warmth: 1 } } },
  launch_bramble: { id: 'launch_bramble', lines: [
    { s: 'narr', t: '“You’re standing in the sea,” says Bramble. You look down. You’re standing on the edge of her picture. It’s the island, from above, with every rock put in.' },
    { s: 'narr', t: '“I know the way here with my eyes shut,” she says. “I don’t know how you’d ever forget a thing like that.” She’s got the one sheet of paper. It’s nearly finished.' },
  ], choices: [
    { t: '“Write the way down. On the back.”', to: 'act_way' },
    { t: '“It’s lovely.”', to: 'launch_lovely' },
  ] },
  launch_lovely: { id: 'launch_lovely', lines: [{ s: 'narr', t: '“It’s only so I’ll have it,” she says. She puts in a very small ladder, and somebody up it.' }] },
  act_way: { id: 'act_way', lines: [
    { s: 'narr', t: 'She looks at you for a bit. Then she turns the painting over, and writes on the back. Left at the split rock. Follow the warm. She presses quite hard.' },
    { s: 'narr', t: 'It costs her the picture. It’s come through. There’s writing in the sky now, backwards, and she holds it up to look. “Well,” says Bramble, “I shan’t lose it.”' },
  ], fx: { event: 'act:way', traits: { wonder: 1 } } },
  launch_gull: { id: 'launch_gull', lines: [{ s: 'narr', t: 'A gull with a satchel is waiting for a signature. “There’s weather,” she says. “I’m not to say when. I’m to say there’s weather, and get a signature.”' }] },
  launch_plane: { id: 'launch_plane', lines: [{ s: 'narr', t: 'Wood, cloth, and a kitchen chair. On the side, in pencil, NUMBER ONE. Under it, in pencil, TWO. She’s been out over the edge once already. You can see where.' }] },
  launch_sock: { id: 'launch_sock', lines: [{ s: 'narr', t: 'It’s a real sock. It’s got a B on it. It’s pointing at you.' }] },
  launch_chick: { id: 'launch_chick', lines: [{ s: 'narr', t: 'A very small penguin is running off the end of a crate, with both arms out. It works for about a second. “Did you see?” it says. “Again.”' }] },
  keeper_launch: { id: 'keeper_launch', who: 'keeper', lines: [
    { s: 'narr', t: 'He’s at the edge, looking over it. He hasn’t got his chalk, or his board. His hands don’t seem to know what to do.' },
    { s: keeper, t: 'I looked for one where nothing was missing. I found a good many, in the end.' },
    { s: keeper, t: 'Do you know what they had in common? I wasn’t in any of them.' },
  ], choices: [
    { t: '“You’re missing from ours.”', to: 'keeper_ours', fx: { traits: { warmth: 1 } } },
    { t: 'Stand there with him.', to: 'keeper_stand', fx: { traits: { sorrow: 1 } } },
  ], fx: { flags: { keeperEra4: true } } },
  keeper_ours: { id: 'keeper_ours', who: 'keeper', lines: [
    { s: 'narr', t: 'He thinks about that. It’s a long way down, and there are gulls in it.' },
    { s: keeper, t: 'Am I? After all this while?' },
    { s: keeper, t: 'I’d thought it would have closed over. One does think that. One takes oneself out as carefully as one can.' }] },
  keeper_stand: { id: 'keeper_stand', who: 'keeper', lines: [
    { s: 'narr', t: 'You stand there. After a while he takes your arm. It’s the way old people do, as if it were you that needed it.' },
    { s: keeper, t: 'She’ll have kept the hook, I suppose. No. You needn’t say.' }] },
  keeper_launch2: { id: 'keeper_launch2', who: 'keeper', lines: [{ s: keeper, t: 'That’s rain, over there. I always liked it, from indoors.' }] },
  launch_rain: { id: 'launch_rain', lines: [
    { s: 'narr', t: 'It comes up over the edge of the world, and it’s blue. It’s the whole of the sky, that way. The sock turns round and points at the shed.' },
    { s: 'narr', t: 'The first drop lands on the plank. You can hear it. Then you can’t hear one of them, because it’s all of them.' },
    { s: 'narr', t: 'He’s down on one knee, or he’s slipped. She’s got her wing over the both of them. “Yes,” she’s saying. “What? Yes. What did you say?”', cond: (c) => !!c.flag('__ask') },
    { s: 'narr', t: 'He’s come down the ladder without touching it. She’s got her wing over the both of them. They’re not saying anything. There’s a page in his satchel, getting wet.', cond: (c) => !c.flag('__ask') },
    { s: 'narr', t: 'They’ve got sixty years. It’s no use telling them how many that is. You wouldn’t know how to hold your hands.' },
  ], fx: { event: 'eraEnd', traits: { sorrow: 1 } } },
  after_ask: { id: 'after_ask', lines: [{ s: 'narr', t: 'On the shelf in the Nest there’s a photograph, very wet, of two people laughing. Some days she can’t find a word all morning. She always finds that.' }], fx: { flags: { nestPhoto: true }, aff: { pip: 8, bramble: 8 } } },
  after_way: { id: 'after_way', lines: [{ s: 'narr', t: 'There’s a painting in the Nest that’s hung the wrong way round. Pip’s never asked. It says Left at the split rock. Follow the warm.' }], fx: { flags: { wayHome: true }, aff: { bramble: 8 } } },
  after_ladder: { id: 'after_ladder', lines: [{ s: 'narr', t: 'Pip will tell you about a stranger who once held a ladder for an hour and didn’t say a word. He’s never got over it. He does you a very good price.' }], fx: { flags: { pipOwes: true }, aff: { pip: 10 } } },

  // ---------------------------------------------------------------- in the square, afterwards
  stall_first: { id: 'stall_first', who: 'gallow', lines: [
    { s: 'gallow', t: 'FLOWERS! GET YOUR— oh. Hello. You’re close. I needn’t shout. I do, though. I like it.' },
    { s: 'gallow', t: 'Sixty years I’ve had this stall. Never saw a war. There was one, I’m told. A boy I knew led a column in it. He’s very well. He writes.' },
    { s: 'gallow', t: 'Somebody told me to go home, once, at a fair. I was going to follow a drum. I’ve wondered since. Small thing, isn’t it? Going home.' },
    { s: 'gallow', t: 'Take one. For somebody. They’re no good if you keep them.' },
  ], fx: { aff: { gallow: 6 }, flags: { stallMet: true } }, choices: [
    { t: 'One for Wren.', to: 'stall_wren' }, { t: 'One for Cassius.', to: 'stall_cass', cond: (c) => !!c.flag('metCass') }, { t: 'One for the Painter.', to: 'stall_painter', cond: (c) => !!c.flag('metPainter') },
  ] },
  stall_pick: { id: 'stall_pick', who: 'gallow', lines: [
    { s: 'gallow', t: 'Fresh in! I sang to them. They grew anyway. Who’s it for today?' },
  ], choices: [
    { t: 'One for Wren.', to: 'stall_wren' }, { t: 'One for Cassius.', to: 'stall_cass', cond: (c) => !!c.flag('metCass') }, { t: 'One for the Painter.', to: 'stall_painter', cond: (c) => !!c.flag('metPainter') }, { t: 'One for you.', to: 'stall_you' },
  ] },
  stall_again: { id: 'stall_again', lines: [{ s: 'gallow', t: 'One a day! That’s the rule. I made it up this morning. Come back tomorrow.' }] },
  stall_wren: { id: 'stall_wren', lines: [
    { s: 'narr', t: 'He picks a yellow one, and wraps it as if it might go off.' },
    { s: 'narr', t: 'The next time you pass the lamp there’s a yellow flower in the oil can. Nobody mentions it. She’s moved the can to where she can see it.' },
  ], fx: { aff: { wren: 2 }, event: 'stallDay' } },
  stall_cass: { id: 'stall_cass', lines: [
    { s: 'narr', t: 'He picks a red one, and salutes it.' },
    { s: 'narr', t: 'Cassius is wearing it within the minute. He tells everybody he won it.' },
  ], fx: { aff: { cassius: 2 }, event: 'stallDay' } },
  stall_painter: { id: 'stall_painter', lines: [
    { s: 'narr', t: 'He picks one that’s nearly blue. He’s been saving it.' },
    { s: 'narr', t: 'The Painter says thank you, and then paints it as a boat.' },
  ], fx: { aff: { painter: 2 }, event: 'stallDay' } },
  stall_you: { id: 'stall_you', lines: [
    { s: 'gallow', t: 'For ME? I’ve GOT flowers. I’m— no. No, nobody’s ever. Give it here.' },
    { s: 'narr', t: 'He puts it in his hat. He doesn’t shout anything for almost a minute.' },
  ], fx: { aff: { gallow: 3 }, event: 'stallDay' } },
  did_heron: { id: 'did_heron', lines: [
    { s: 'narr', t: 'It looks you over, slowly, one eye and then the other. It’s got a rosette on. You can’t read it any more.' },
    { s: 'narr', t: 'It shuffles along the step, about a foot. After a bit you understand that that’s for you.' },
    { s: 'narr', t: 'You sit. The tide goes out a little way and comes back. When you look round, it’s asleep, and it’s leaning.' },
  ], fx: { flags: { heronSat: true }, traits: { warmth: 1 } } },
  did_heron2: { id: 'did_heron2', lines: [{ s: 'narr', t: 'It’s kept your place.' }] },
  // the end that isn't one (docs/worlds/refraction.md, 10): never the same twice, because you wrote it
  helmet: { id: 'helmet', lines: [
    { s: 'narr', t: 'There’s a helmet on the landing, under the window with no picture in it. It’s brass, and it’s old, and it’s your size.' },
    { s: 'narr', t: 'Somebody’s written round the inside of the rim, very small, in pencil. It goes round more than once.' },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ s: 'echo' as const, t: (c: Ctx) => words(c.s)[i], cond: (c: Ctx) => !!words(c.s)[i] })),
    { s: 'narr', t: 'Whoever it was, they pressed too hard, and they rubbed one word out.', cond: (c) => words(c.s).length > 0 },
    { s: 'narr', t: 'It’s been rubbed out. All of it, all the way round, carefully, by somebody who had all day.', cond: (c) => !words(c.s).length },
    { s: 'echo', t: 'You made it. Good.' },
  ], choices: [{ t: 'Put it down.', to: 'helmet_down', fx: { traits: { guard: -2, warmth: 1 } } }, { t: 'Put it on.', to: 'helmet_on', fx: { traits: { courage: 2, wonder: 1 } } }] },
  helmet_down: { id: 'helmet_down', lines: [{ s: 'narr', t: 'You put it back where it was. Then you turn it round a bit, so that it’s got the view.' }], fx: { event: 'credits', flags: { helmetDown: true } } },
  helmet_on: { id: 'helmet_on', lines: [{ s: 'narr', t: 'It fits. It smells of you. Through this one the window isn’t empty: it’s got the street in it, and it’s got the lamps on.' }], fx: { event: 'credits' } },
};

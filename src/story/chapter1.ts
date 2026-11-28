// Chapter I — The Dying Light. You wake in the Nexus and light the first lamp.
import type { Scene, Ctx } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({
  q_wren: 'Find the Lighthouse',
  q_painter: 'Be looked at (the Painter’s Studio)',
  q_lamp: 'Light the first lamp',
  q_sky: 'Climb the Sky Stair',
  q_brine: 'Meet Mother Brine',
});

const portraitLine = (c: Ctx) => {
  const d = c.portrait;
  return `They painted you ${d}. I'd know that face anywhere.`;
};

export const CHAPTER1: Record<string, Scene> = {
  // ---------------- waking ----------------
  arrive: {
    id: 'arrive',
    lines: [
      { s: 'narr', t: 'Rain. Stone steps rising out of black water.' },
      { s: 'narr', t: 'You remember the Leviathan. You remember the glass breaking.' },
      { s: 'narr', t: 'You are still a fish. You are also wearing a diving suit. The helmet is full of seawater, and it is the only reason you can breathe.' },
      { s: 'narr', t: 'Above the roofs, a lighthouse is trying very hard to stay lit.' },
      { s: 'sys', t: 'Click or tap where you want to walk (or use A / D). Click people and doors, or press E, to interact. Esc opens the menu.' },
    ],
    fx: { quests: { q_wren: 'active' }, flags: { arrived: true } },
  },
  note_d: {
    id: 'note_d',
    lines: [
      { s: 'narr', t: 'A note, weighed down with a stone, perfectly dry despite the rain. The handwriting is yours. You have never seen it before.' },
      { s: 'echo', t: 'You made it. Good. Don’t tell her you remember. You won’t, anyway.' },
      { s: 'echo', t: 'Light the lamps. Let them paint you. Don’t climb to the top until you know who you want to be. — D.' },
    ],
    fx: { lore: ['LOG-0001'], flags: { readNoteD: true }, traits: { wonder: 1 } },
  },

  // ---------------- Cassius ----------------
  cassius_meet: {
    id: 'cassius_meet', who: 'cassius',
    lines: [
      { s: 'narr', t: 'A man in a silver-black diving suit is leaning on the Tide Gate with his helmet under one arm, as if he has been waiting a long time and wants you to know it.' },
      { s: 'cassius', t: 'Well. Look what crawled up the Steps.' },
      { s: 'cassius', t: 'Late again, Diver.' },
    ],
    choices: [
      { t: '“Again?”', to: 'cassius_again', fx: { aff: { cassius: 3 }, traits: { wonder: 1 } } },
      { t: '“Who are you supposed to be?”', to: 'cassius_who', fx: { aff: { cassius: 4 }, traits: { guard: 1, courage: 1 } } },
      { t: '“You look like you could use a friend.”', to: 'cassius_friend', fx: { aff: { cassius: 5 }, traits: { warmth: 2 } } },
    ],
  },
  cassius_again: {
    id: 'cassius_again', who: 'cassius',
    lines: [
      { s: 'cassius', t: 'Don’t do that. Don’t do the face. You always do the face.' },
      { s: 'cassius', t: 'I found the Leviathan’s tooth before you were born. I’d show you, but it’s at the cleaner’s.' },
    ],
    next: 'cassius_meet2',
  },
  cassius_who: {
    id: 'cassius_who', who: 'cassius',
    lines: [
      { s: 'cassius', t: 'Cassius Thorne. First diver to the bottom of the Kelp Cathedral. First to the Ancient Deep. First, generally.' },
      { s: 'cassius', t: 'Remember it this time.' },
    ],
    next: 'cassius_meet2',
  },
  cassius_friend: {
    id: 'cassius_friend', who: 'cassius',
    lines: [
      { s: 'narr', t: 'For a moment he doesn’t have an answer ready. It doesn’t suit him.' },
      { s: 'cassius', t: '…I look like I could use a rival. Fortunately for you, the position is open.' },
    ],
    next: 'cassius_meet2',
  },
  cassius_meet2: {
    id: 'cassius_meet2', who: 'cassius',
    lines: [
      { s: 'cassius', t: 'The girl at the Lighthouse will want to see you. Everyone always wants to see you. It’s exhausting.' },
      { s: 'cassius', t: 'Go on. Straight up the promenade, you can’t miss it, it’s the enormous dying thing. I’ll be here, being first at things.' },
    ],
    fx: { flags: { metCassius: true }, history: ['#9fb4ff'] },
  },

  // ---------------- Wren ----------------
  wren_meet: {
    id: 'wren_meet', who: 'wren',
    lines: [
      { s: 'narr', t: 'At the foot of the Lighthouse, a girl in a black coat is trimming a wick with a pair of very old scissors. She does not look up.' },
      { s: 'wren', t: 'If you’re here about the light, it’s going out. If you’re here about my father, he isn’t here. If you’re here to sell me something, I will cut you.' },
    ],
    choices: [
      { t: '“I’m here about the light.”', to: 'wren_light', fx: { aff: { wren: 4 }, traits: { wonder: 1 } } },
      { t: '“I’m sorry about your father.”', to: 'wren_father', fx: { aff: { wren: 6 }, traits: { warmth: 2 } } },
      { t: '“What are you going to cut me with, the tiny scissors?”', to: 'wren_scissors', fx: { aff: { wren: 5 }, traits: { mirth: 2 } } },
    ],
  },
  wren_light: {
    id: 'wren_light', who: 'wren',
    lines: [
      { s: 'wren', t: 'Huh. Nobody’s here about the light.' },
      { s: 'narr', t: 'She looks up. Something crosses her face, quick as a gull’s shadow.' },
      { s: 'wren', t: '…You. Sorry. You look like someone.' },
    ],
    next: 'wren_meet2',
  },
  wren_father: {
    id: 'wren_father', who: 'wren',
    lines: [
      { s: 'wren', t: 'You don’t know anything about my father.' },
      { s: 'narr', t: 'The scissors stop.' },
      { s: 'wren', t: '…Thank you. People usually ask if he left the lamps to anyone in his will.' },
    ],
    next: 'wren_meet2',
  },
  wren_scissors: {
    id: 'wren_scissors', who: 'wren',
    lines: [
      { s: 'wren', t: 'They’re wick scissors. They have cut worse than you.' },
      { s: 'narr', t: 'The corner of her mouth moves. It might have been a smile. It is gone before you can be sure.' },
    ],
    next: 'wren_meet2',
  },
  wren_meet2: {
    id: 'wren_meet2', who: 'wren',
    lines: [
      { s: 'wren', t: 'Wren. Wren Vane. My father kept this light. Fourteen lamps, all lit, every night, since before the city drowned.' },
      { s: 'wren', t: 'Eleven went out this year. Then the twelfth. Then the thirteenth. There’s one left, and it’s barely trying.' },
      { s: 'wren', t: 'Things that come up from the Deep carry light in them. Bosses. Relics. You’ve been down there. You smell like the bottom of the world.' },
      { s: 'wren', t: 'Father used to say a lamp only takes light from someone who knows who they are.' },
      { s: 'wren', t: 'So before I let you anywhere near my lamps, go and get looked at.' },
      { s: 'you', t: 'Looked at?' },
      { s: 'wren', t: 'The Painter. Further up the promenade, the crooked house with the red door. They’ve been painting you for weeks.' },
      { s: 'wren', t: 'Don’t ask me how. I stopped asking the Painter how.' },
    ],
    fx: { quests: { q_wren: 'done', q_painter: 'active' }, flags: { metWren: true }, history: ['#ffcf8a'] },
  },

  // ---------------- the Painter ----------------
  painter_meet: {
    id: 'painter_meet', who: 'painter',
    lines: [
      { s: 'narr', t: 'The Studio smells of turpentine and low tide. Canvases lean with their faces to the wall. One easel, under a sheet, faces the door.' },
      { s: 'painter', t: 'Ah. There you are. Late, but then you always are.' },
      { s: 'painter', t: 'Don’t drip on the floorboards, darling, drip on the rug. The rug has seen worse.' },
      { s: 'painter', t: 'I began it before you arrived. I always do.' },
      { s: 'narr', t: 'The Painter draws the sheet away.' },
    ],
    fx: { event: 'showPortrait' },
    next: 'painter_reveal',
  },
  painter_reveal: {
    id: 'painter_reveal', who: 'painter',
    lines: [
      { s: 'narr', t: (c) => `It is you. The suit, the helmet, the water, the fish inside — ${c.portrait}. An expression you didn’t know you had.` },
      { s: 'painter', t: 'It isn’t finished. It’s never finished. That’s rather the problem with you.' },
      { s: 'painter', t: 'Tell me. How would you like to be painted?' },
    ],
    choices: [
      { t: '“As I am.”', to: 'painter_asis', fx: { aff: { painter: 5 }, traits: { warmth: 1, guard: -1 }, flags: { paintStyle: 'true' } } },
      { t: '“As I want to be.”', to: 'painter_ideal', fx: { aff: { painter: 4 }, traits: { courage: 2, wonder: 1 }, flags: { paintStyle: 'ideal' } } },
      { t: '“Don’t paint me at all.”', to: 'painter_refuse', fx: { aff: { painter: 3 }, traits: { guard: 3 }, flags: { paintStyle: 'refuse' } } },
    ],
  },
  painter_asis: { id: 'painter_asis', who: 'painter', lines: [{ s: 'painter', t: 'Honest. Dreadfully unfashionable. I approve.' }], next: 'painter_meet2' },
  painter_ideal: { id: 'painter_ideal', who: 'painter', lines: [{ s: 'painter', t: 'Ambitious. The best portraits are lies we grow into.' }], next: 'painter_meet2' },
  painter_refuse: { id: 'painter_refuse', who: 'painter', lines: [{ s: 'painter', t: 'Ha! Oh, I like you. Too late, of course. But I like you.' }], next: 'painter_meet2' },
  painter_meet2: {
    id: 'painter_meet2', who: 'painter',
    lines: [
      { s: 'painter', t: 'Every place you go will leave something on you. Scales. Feathers. Rust. Grief. I’ll paint all of it.' },
      { s: 'painter', t: 'Come back whenever you like and see what you’re becoming. You can take a copy home, too. People love a copy.' },
      { s: 'painter', t: 'Go on, then. Wren is waiting, and she pretends she isn’t.' },
      { s: 'painter', t: 'Oh — and if you see Mother Brine, tell her I still have her umbrella. She’ll know which one.' },
    ],
    fx: { quests: { q_painter: 'done', q_lamp: 'active' }, flags: { metPainter: true }, history: ['#e8a0c8'], lore: ['HYMN-1:1'] },
  },

  // ---------------- the first lamp ----------------
  wren_lamp: {
    id: 'wren_lamp', who: 'wren',
    lines: [
      { s: 'wren', t: 'Well? Did they paint you?' },
      { s: 'wren', t: portraitLine },
      { s: 'narr', t: 'She hears what she said a second after you do.' },
      { s: 'wren', t: '…I mean. Come on. The lamp room’s up top. Mind the stairs. Three of them are lies.' },
    ],
    fx: { event: 'kindle' },
  },
  wren_lamp_short: {
    id: 'wren_lamp_short', who: 'wren',
    lines: [
      { s: 'wren', t: 'The lamp won’t take it yet. You need more light from the Deep in you.' },
      { s: 'wren', t: 'Go back down through the Tide Gate. Beat what lives there. Bring back what shines.' },
    ],
  },
  wren_after_lamp: {
    id: 'wren_after_lamp', who: 'wren',
    lines: [
      { s: 'narr', t: 'You pour the Deep into the lamp: every boss, every relic, every small fish you ate on the way down. It catches.' },
      { s: 'wren', t: 'Oh.' },
      { s: 'wren', t: 'Oh, it’s — look at it. Look at the city.' },
      { s: 'narr', t: 'Across the drowned city, windows wake one after another. Somewhere a bell rings by itself.' },
      { s: 'wren', t: 'Father said it would take someone from the bottom of the sea.' },
      { s: 'wren', t: 'Thank you, {name}.' },
    ],
    choices: [
      { t: '“Thank you for letting me help.”', to: 'wren_after2', fx: { aff: { wren: 6 }, traits: { warmth: 1 } } },
      { t: '“That’s one. Thirteen to go.”', to: 'wren_after2', fx: { aff: { wren: 4 }, traits: { courage: 1 } } },
      { t: '“You look even better in the light.”', to: 'wren_flirt', fx: { aff: { wren: 5 }, traits: { mirth: 1 }, flags: { flirtWren: 1 } } },
    ],
  },
  wren_flirt: {
    id: 'wren_flirt', who: 'wren',
    lines: [
      { s: 'narr', t: 'She turns away, very quickly, to adjust a lens that does not need adjusting.' },
      { s: 'wren', t: 'The lamp’s that way. Go and stand in it, then, if you like light so much.' },
    ],
    next: 'wren_after2',
  },
  wren_after2: {
    id: 'wren_after2', who: 'wren',
    lines: [
      { s: 'wren', t: 'The beam reaches the Sky Stair now. There’s wind up there again. I can hear it.' },
      { s: 'wren', t: 'Father climbed those stairs once. He came back covered in feathers and wouldn’t talk about it for a week.' },
      { s: 'wren', t: 'If you go up there… come back down. People don’t always.' },
    ],
    fx: { quests: { q_lamp: 'done', q_sky: 'active' }, flags: { chapter1Done: true }, lore: ['HYMN-1:2'] },
  },

  // ---------------- Mother Brine ----------------
  brine_meet: {
    id: 'brine_meet', who: 'brine',
    lines: [
      { s: 'narr', t: 'A market stall built from a beached rowing boat. Lanterns. Jars of things that might be pickles. A large woman in many shawls, and on her shoulder a crab who is visibly judging you.' },
      { s: 'brine', t: 'Well, if it isn’t a duckling in a fishbowl! Come here, sprat, let me look at you.' },
      { s: 'brine', t: 'Mother Brine. I’m from down the coast.' },
      { s: 'narr', t: 'There is no down the coast. The coast is down.' },
      { s: 'brine', t: 'And this is Mortimer. Say hello, Mortimer.' },
      { s: 'narr', t: 'Mortimer does not say hello.' },
    ],
    choices: [
      { t: '“Which coast?”', to: 'brine_coast', fx: { aff: { brine: 3 }, traits: { wonder: 1 }, flags: { brineSuspicious: true } } },
      { t: '“Hello, Mortimer.”', to: 'brine_mortimer', fx: { aff: { brine: 6 }, traits: { warmth: 1 }, flags: { mortimerWave: true } } },
      { t: '“What do you sell?”', to: 'brine_sell', fx: { aff: { brine: 3 }, traits: { mirth: 1 } } },
    ],
  },
  brine_coast: {
    id: 'brine_coast', who: 'brine',
    lines: [
      { s: 'brine', t: 'The one down. Don’t you worry your helmet about it.' },
      { s: 'narr', t: 'For half a second she looks up at the Lighthouse the way you’d look at a clock you already know the time on.' },
    ],
    next: 'brine_gift',
  },
  brine_mortimer: {
    id: 'brine_mortimer', who: 'brine',
    lines: [
      { s: 'narr', t: 'Mortimer raises one claw. Slowly. About an eighth of an inch.' },
      { s: 'brine', t: 'He’s never done that. Never! Not for anyone! Not even for the Keeper, and the Keeper brought him shrimp.' },
    ],
    next: 'brine_gift',
  },
  brine_sell: {
    id: 'brine_sell', who: 'brine',
    lines: [{ s: 'brine', t: 'Everything you’ll need, duckling. I’ve a very good memory for what people are going to need.' }],
    next: 'brine_gift',
  },
  brine_gift: {
    id: 'brine_gift', who: 'brine',
    lines: [
      { s: 'brine', t: 'Here. First one’s free.' },
      { s: 'narr', t: 'She presses a coin into your glove. A Tide Mark. The year stamped on it hasn’t happened yet.' },
      { s: 'brine', t: 'Don’t spend it all at once. Don’t spend it at all, really. Coins like that are hard to come by.' },
      { s: 'brine', t: 'Come back when you’ve pearls. I’ll have what you need. I always do.' },
      { s: 'narr', t: '(You remember the Painter’s message.)', cond: (c) => !!c.flag('metPainter') },
      { s: 'you', t: 'The Painter says they still have your umbrella.', cond: (c) => !!c.flag('metPainter') },
      { s: 'brine', t: 'Do they now. Tell them to keep it. It’s going to rain for a very long time.', cond: (c) => !!c.flag('metPainter') },
    ],
    fx: { tideMarks: 1, flags: { metBrine: true, brineCoin: true }, lore: ['COIN-∞'], history: ['#9fe0c0'], quests: { q_brine: 'done' } },
  },

  // ---------------- repeatable conversations (every visit says something new-ish) ----------------
  wren_idle: {
    id: 'wren_idle', who: 'wren',
    lines: [
      { s: 'wren', t: (c) => {
        const opts = [
          'The beam reaches the Steps again. You did that. Don’t make it weird.',
          'Father kept a logbook. Every lamp you light, I find another page of it. I’m not reading them in order. I’m scared to.',
          'Cassius came by. He says he lit a lamp once, “before it was cool.” Lamps have never been cool.',
          'If you see the Painter, don’t let them talk you into a second sitting. The second sitting is where they get you.',
        ];
        if (c.s.traits.sorrow > 3) opts.push('You look tired. Sit with me a minute. The lamps can wait a minute.');
        if (c.s.traits.mirth > 3) opts.push('Do you ever stop smiling in there? It’s unsettling. Keep doing it.');
        if (c.lit >= 1) opts.push('The windows on Candle Row are lit again. Old Mrs. Fennick waved at me. She hasn’t waved since the flood.');
        return opts[Math.floor(c.s.time.total / 20) % opts.length];
      } },
    ],
    fx: { aff: { wren: 1 } },
  },
  cassius_idle: {
    id: 'cassius_idle', who: 'cassius',
    lines: [
      { s: 'cassius', t: (c) => {
        const opts = [
          'Did you know I was the first person to ever stand on these steps? Not in order. But first.',
          'The Leviathan? Oh, I’ve beaten it. Twice. The second time I was holding a sandwich.',
          'You’re slower than I remember. Not that I remember. I’m just guessing. Accurately.',
          'Wren’s the only person in this city I can’t impress. I’ve tried juggling. Don’t ask about the juggling.',
        ];
        if (c.lit >= 1) opts.push('I would have lit that lamp, obviously. I was busy. Being first at a different thing.');
        return opts[Math.floor(c.s.time.total / 20) % opts.length];
      } },
    ],
    fx: { aff: { cassius: 1 } },
  },
  painter_idle: {
    id: 'painter_idle', who: 'painter',
    lines: [
      { s: 'painter', t: (c) => `Come, look. Today you are ${c.portrait}. Tomorrow, who knows? I certainly don’t, and I’m holding the brush.` },
    ],
    fx: { event: 'showPortrait', aff: { painter: 1 } },
  },
  brine_idle: {
    id: 'brine_idle', who: 'brine',
    lines: [{ s: 'brine', t: 'What’ll it be, sprat?' }],
    fx: { event: 'openMarket' },
  },
};

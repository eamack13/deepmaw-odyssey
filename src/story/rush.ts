// The Rush: six small scenes and some idle talk (docs/worlds/rush.md, section 10). No chapter, no Light: nobody here minds who you are.
import type { GameState } from '../state/gamestate';
import type { Scene } from './dialogue';
import { roundsOf } from '../systems/rush/score';

const R = (s: GameState, g: string) => s.rush.rounds[g] || 0;
export const RUSH: Record<string, Scene> = {
  rush_open: {
    id: 'rush_open',
    lines: [
      { s: 'narr', t: 'Somebody has put a fair on the roof. There’s a crab on a barrel, and he has a megaphone, and he clicks into it.' },
      { s: 'brine', t: 'He says welcome. He says vote. He says the fish is not to be fed, duckling.' },
      { s: 'narr', t: 'Mother Brine is standing next to him with a flask. She appears to be the translator.' },
      { s: 'sys', t: 'Walk with A and D, or the arrows. E at a booth to play. The wheel in the middle chooses for you.' },
    ],
    choices: [{ t: '“Is it safe?”', to: 'rush_open_safe' }, { t: '“Who’s he running against?”', to: 'rush_open_vote' }],
    fx: { flags: { rushOpen: true } },
  },
  rush_open_safe: { id: 'rush_open_safe', lines: [{ s: 'brine', t: 'It’s cheap, sprat.' }], fx: { traits: { mirth: 1 } } },
  rush_open_vote: { id: 'rush_open_vote', lines: [{ s: 'brine', t: 'Dignity. It’s close.' }], fx: { traits: { mirth: 1 } } },

  rush_gallow: { id: 'rush_gallow', who: 'gallow', lines: [
    { s: 'narr', t: 'Sergeant Gallow has climbed onto a crate to be at eye level with the booths. He’s looking at the lamps.' },
    { s: 'gallow', t: 'MY LADS NEVER HAD A FAIR. THERE WAS A WAR ON.' },
    { s: 'gallow', t: '…' },
    { s: 'gallow', t: 'THERE IS STILL A WAR ON. ANOTHER ROUND.' },
  ], fx: { aff: { gallow: 4 }, flags: { rushGallow: true } } },
  rush_pip_bramble: { id: 'rush_pip_bramble', who: 'bramble', lines: [
    { s: 'narr', t: 'Bramble’s canvas from this evening is leaning on the counter. The subject was a kettle. She’s painted an island.' },
    { s: 'bramble', t: 'I couldn’t remember what it was we were meant to be doing, and then I could remember this. Isn’t that funny?' },
    { s: 'narr', t: 'Pip looks at it for a while.' },
    { s: 'pip', t: 'It’s to scale.' },
  ], fx: { aff: { pip: 3, bramble: 3 }, flags: { rushIsland: true } } },
  cass_trophies: { id: 'cass_trophies', who: 'cassius',
    lines: [
      { s: 'narr', t: 'Cass has a shelf of cups behind the booth, polished. Every one of them has the same marks along the rim. You know those marks. They’re from your teeth.' },
      { s: 'narr', t: 'She sees you see.' },
      { s: 'cassius', t: 'They were just lying there. In your… wake.' },
      { s: 'cassius', t: 'Someone should’ve picked them up, Diver. You never did. You never looked back.' },
    ],
    choices: [
      { t: '“Keep them.”', to: 'cass_keep', fx: { aff: { cassius: 12 }, traits: { warmth: 1 } } },
      { t: '“Win one with me.”', to: 'cass_with', fx: { aff: { cassius: 14 }, traits: { mirth: 1 } } },
      { t: '“They’re mine.”', to: 'cass_mine', fx: { traits: { guard: 1 } } },
    ], fx: { flags: { cassTrophiesKnown: true }, history: ['#c9d6ff'] } },
  cass_keep: { id: 'cass_keep', who: 'cassius', lines: [{ s: 'cassius', t: 'I was going to.' }, { s: 'narr', t: 'She turns the nearest one so that the marks face the front.' }] },
  cass_with: { id: 'cass_with', who: 'cassius', lines: [{ s: 'cassius', t: 'With you. Not against.' }, { s: 'cassius', t: 'That’s disgusting. Which booth?' }] },
  cass_mine: { id: 'cass_mine', who: 'cassius', lines: [{ s: 'narr', t: 'She puts them down on the counter, one by one, very straight. She leaves the last one for you to take out of her hand.' }] },
  mortimer_votes: { id: 'mortimer_votes', lines: [
    { s: 'narr', t: 'It’s election night. There’s a hat with folded paper in it. Mortimer stands on his barrel, sideways, with his eyes shut.' },
    { s: 'brine', t: 'Dignity, eleven. Mortimer, ten.' },
    { s: 'narr', t: 'Nobody says anything. A small flag goes up: RECOUNT.' },
    { s: 'brine', t: 'It was mine, sprat. The one vote. He’d have hated it. All those meetings.' },
    { s: 'narr', t: 'She pours a capful from the flask and puts it on the barrel, where he can reach it.' },
  ], fx: { flags: { mortimerLost: true }, traits: { warmth: 1 } } },
  wren_rush: { id: 'wren_rush', who: 'wren', lines: [
    { s: 'narr', t: 'Wren is under the arch with her coat on.' },
    { s: 'wren', t: 'I’m not staying. Which one has the least shouting?' },
    { s: 'narr', t: 'She paints the lamp. She’s good.' },
    { s: 'wren', t: 'I’ve had the subject in front of me my whole life.' },
    { s: 'wren', t: 'Don’t hang it.' },
    { s: 'narr', t: 'It’s hung.' },
  ], fx: { aff: { wren: 6 }, flags: { wrenRush: true } } },

  talk_mortimer: { id: 'talk_mortimer', lines: [
    { s: 'narr', t: (c) => (c.flag('mortimerLost') ? 'Mortimer clicks. He has begun a new campaign. It is the same campaign.' : ['Mortimer clicks twice, left claw, and looks at you to see how that landed.', 'Mortimer unrolls a manifesto. It’s blank. He’s very proud of the margins.', 'Mortimer shakes your hand, sideways.'][roundsOf(c.s) % 3]) },
    { s: 'brine', t: (c) => (c.flag('mortimerLost') ? 'He says second time lucky. He says that every time.' : ['He says fewer walls. He keeps walking into them.', 'He says he’ll put it in writing. He can’t write, duckling.', 'He says you’ve an honest helmet.'][roundsOf(c.s) % 3]) },
  ] },
  talk_gallow: { id: 'talk_gallow', who: 'gallow', lines: [{ s: 'gallow', t: (c) => (R(c.s, 'tinmaus') > 6 ? 'SEVEN TIMES YOU HAVE PUT ME ON THAT FLOOR, BUCKET. I KNOW THAT FLOOR. IT’S A GOOD FLOOR.' : R(c.s, 'tinmaus') ? 'THE TABLE IS SLOPED. I HAVE FILED A COMPLAINT WITH THE TABLE.' : 'TOY TANKS. IT’S AN INSULT. WHICH ONE’S MINE?') }] },
  talk_cassius: { id: 'talk_cassius', who: 'cassius', lines: [{ s: 'cassius', t: (c) => (c.s.rush.wins.duel ? 'You blinked first. I just fell in first. There’s a difference, ask anyone.' : R(c.s, 'duel') ? 'You strike like you’re late for something. Wait for the green.' : 'Umbrellas. On a plank. If you go in the canal I’m not fetching you.') }] },
  talk_pip: { id: 'talk_pip', who: 'pip', lines: [{ s: 'pip', t: (c) => ['I’ve measured the bath. It’s round. I’ve told nobody.', 'The big wheel turns once every fifty-seven seconds. It should be fifty-eight.', 'Bramble picked the lamps. I hung them. They’re level.'][roundsOf(c.s) % 3] }] },
  talk_bramble: { id: 'talk_bramble', who: 'bramble', lines: [{ s: 'bramble', t: (c) => ['Hold him gently. He’s only cross because he’s full.', 'I came third! There were four of us, I think. Or it was yesterday.', 'Pip won’t go on the wheel. He says he’d want to fix it.'][roundsOf(c.s) % 3] }] },
  talk_painter: { id: 'talk_painter', who: 'painter', lines: [{ s: 'painter', t: (c) => (Object.keys(c.s.rush.art).length ? 'I’ve hung yours, darling. Low down. Children like it.' : R(c.s, 'sitting') ? 'You looked at the thing. That’s the mistake everybody makes.' : 'Six seconds to look, fifty to paint. I’d do it the other way round, but they’d never go home.') }] },
};

/** what someone has been waiting to say, or just how they are tonight */
export function rushScene(s: GameState, who: string): string {
  const f = s.odyssey.flags, n = roundsOf(s);
  if (who === 'gallow' && !f.rushGallow && n >= 3) return 'rush_gallow';
  if ((who === 'pip' || who === 'bramble') && !f.rushIsland && n >= 5) return 'rush_pip_bramble';
  if (who === 'cassius' && !f.cassTrophiesKnown && (n >= 12 || (s.odyssey.lampsLit >= 7 && n >= 4))) return 'cass_trophies';
  if (who === 'brine') who = 'mortimer';
  if (who === 'mortimer' && !f.mortimerLost && n >= 20) return 'mortimer_votes';
  return 'talk_' + who;
}
/** somebody has something new to say: a mark over their head */
export const rushNews = (s: GameState, who: string) => !rushScene(s, who).startsWith('talk_');
/** plays by itself when you walk in */
export function rushArrival(s: GameState): string | null { const f = s.odyssey.flags; if (!f.rushOpen) return 'rush_open'; if (s.odyssey.lampsLit >= 9 && !f.wrenRush) return 'wren_rush'; return null; }

/** what they say when they win, and when they come last, for each booth */
export const QUIPS: Record<string, Record<string, [string, string]>> = {
  cassius: { tinmaus: ['Twice. That was the second.', 'It’s a toy. I don’t practise with toys.'], duel: ['You strike like you’re late for something.', 'The sun was in my… it’s night. Fine.'], puffer: ['I just didn’t look at him.', 'He was looking at me. He has very kind eyes.'], sitting: ['Observation, Diver. It’s all I’ve ever done.', 'I was looking at the wrong thing.'] },
  gallow: { tinmaus: ['THAT WAS A PINCH, BUCKET.', 'I WAS PUSHED BY WIND.'], duel: ['EN GARDE. THAT’S CRAB FOR SORRY.', 'THE LAMP IS A CIVILIAN. I DON’T TAKE ORDERS FROM IT.'], puffer: ['DISCIPLINE. THE FISH HAD NONE.', 'I HAVE CLAWS. IT IS A BALLOON. WHO PLANNED THIS?'], sitting: ['IT’S A MAP. IT’S ALWAYS A MAP.', 'THAT IS EXACTLY WHAT IT LOOKED LIKE FROM MY SIDE.'] },
  pip: { tinmaus: ['Eleven degrees. I said eleven.', 'The table was not to specification.'], duel: ['Oh. Did I… do beg your pardon.', 'The plank was not to specification.'], puffer: ['It’s only geometry, if you don’t meet his eye.', 'I was calculating.'], sitting: ['It’s to scale.', 'I ran out of time at the grid.'] },
  bramble: { tinmaus: ['Did I? Oh, Pip, look, I—', 'I was being the pie.'], duel: ['I was only pointing at something!', 'It’s warm in there, actually. The canal.'], puffer: ['He likes me. I told him a secret.', 'Poor thing. He held on as long as he could.'], sitting: ['I just did the colours it felt like.', 'It was lovely, though.'] },
  painter: { sitting: ['I’m so sorry. I don’t know what came over me.', 'Magnificent. I’ve lost. I shall dine out on it.'] },
};

// Chapters II–III — The First Page / Wings or Fins. Skyward: joy and hope, almost too sweet.
import type { Scene, Ctx } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({
  q_fly: 'Fly the First Page',
  q_nest1: 'Defend Puffin Point',
  q_lamp2: 'Light the second lamp (Skyward Light)',
  q_lamp3: 'Light the third lamp (Skyward Light)',
  q_pip: 'Help Pip finish the glider',
});

const stageWord = (c: Ctx) => ['a fish', 'a fish with fluff on', 'a fish with feathery fins', 'half a bird', 'nearly a penguin', 'a penguin with a fish tail'][c.s.skyward.stage];

export const CHAPTER2: Record<string, Scene> = {
  sky_arrive: {
    id: 'sky_arrive',
    lines: [
      { s: 'narr', t: 'At the top of the Sky Stair the rain stops in mid-air, every drop hanging, and then all of it turns into sunlight at once.' },
      { s: 'narr', t: 'Clouds like stuffed pillows. A cliff covered in nests. A sky so blue it looks freshly painted, and somewhere, faintly, a smell of paint.' },
      { s: 'pip', t: 'Oh! Oh, Bramble, look — a visitor! A fish! In a hat!' },
      { s: 'bramble', t: 'It’s a helmet, Pip. Hello, dear. Have we met? You have a face I’ve met.' },
      { s: 'pip', t: 'Pip. And this is Bramble, my wife. Sixty years in the spring. She’s the clever one. I’m the one who falls off things.' },
      { s: 'pip', t: 'This blew up the stairs this morning and caught on my workshop. It’s got writing on it. Your writing, I think? Looks like a fish wrote it.' },
      { s: 'narr', t: 'A torn page. The ink is old and familiar and you cannot read it, the way you can’t read in dreams. Its edges are the edges of something much bigger.' },
      { s: 'pip', t: 'Can’t fly in a hat, dear. But you could fly THIS. Everybody up here flies. It’s the law. Well. It’s a strong suggestion.' },
    ],
    choices: [
      { t: 'Fold it carefully, along the old creases.', to: 'sky_fold', fx: { traits: { warmth: 1, guard: 1 }, aff: { pip: 4, bramble: 4 }, flags: { foldStyle: 'careful' } } },
      { t: 'Fold it fast. You want to FLY.', to: 'sky_fold', fx: { traits: { courage: 2, mirth: 1 }, aff: { pip: 6 }, flags: { foldStyle: 'fast' } } },
      { t: 'Try to read it first.', to: 'sky_read', fx: { traits: { wonder: 2 }, aff: { bramble: 6 }, lore: ['PAGE-1'], flags: { foldStyle: 'read' } } },
    ],
  },
  sky_read: {
    id: 'sky_read',
    lines: [
      { s: 'narr', t: 'You hold it to the sun. Through the paper, backwards, one line comes clear: “…and the fish who learned to fly forgot how to swim, and did not mind, until…”' },
      { s: 'bramble', t: 'Until what, dear?' },
      { s: 'narr', t: 'The page is torn exactly there.' },
    ],
    next: 'sky_fold',
  },
  sky_fold: {
    id: 'sky_fold',
    lines: [
      { s: 'narr', t: 'You fold the First Page into a paper plane. It sits in your gloves like it was always meant to be this shape.' },
      { s: 'pip', t: 'Lovely! Now: the ramp’s there, the sky’s there, and the sea’s down there, which is where you’ll end up. Everybody does. That’s the fun bit.' },
      { s: 'bramble', t: 'Point it up to climb, dear, down to go fast. And come back. People do forget to come back.' },
      { s: 'sys', t: 'Flying: move the pointer above or below your plane (or use ↑ ↓ / W S) to pitch. Dive to gain speed, climb to trade it for height. Later: hold Space (or the pointer button) for rockets, B for a burst.' },
    ],
    fx: { flags: { firstPage: true }, quests: { q_fly: 'active' }, history: ['#fbf7ec'], event: 'firstPage' },
  },

  // ---------------- the people of the nests ----------------
  pip_idle: {
    id: 'pip_idle', who: 'pip',
    lines: [
      { s: 'pip', t: (c) => {
        const o = [
          'I’m building a glider for two. For me and Bramble. We’re going to fly to the island where we met. It’s only a little way. Past the edge of the map.',
          'You fly like a fish! I mean that kindly. Mostly kindly.',
          'Bramble used to be the best flier in the nests. She did a loop over the Lighthouse once. On a dare. From me.',
          'Bring me paper from your flights and I’ll fold you better wings. It’s the least a falling-off-things expert can do.',
        ];
        if (c.s.skyward.stage >= 2) o.push(`Look at you. ${stageWord(c)}! It happens to everyone who stays up here long enough. It doesn’t hurt. I don’t think it hurts.`);
        if (Object.values(c.s.skyward.maps).some((m) => m.stars > 0)) o.push('You saved the nests! Everyone is so happy! Everyone. Absolutely everyone is happy.');
        return o[Math.floor(c.s.time.total / 15) % o.length];
      } },
    ],
    fx: { aff: { pip: 1 } },
  },
  bramble_idle: {
    id: 'bramble_idle', who: 'bramble',
    lines: [
      { s: 'bramble', t: (c) => {
        const o = [
          'Hello, dear. Have we met? You have a face I’ve met.',
          'Pip thinks I don’t know about the glider. I know. I just like watching him make it.',
          'Some mornings I wake up and I don’t know who that old penguin is, snoring next to me. And then he says good morning, and I decide it’s him. Every time.',
          'The sky is always this happy. Always. Isn’t that strange? Nobody else seems to think it’s strange.',
          'Don’t forget to come back down, dear. It’s easy to forget, up here. I’d know.',
        ];
        if (c.s.skyward.stage >= 4) o.push('You’re nearly one of us now. Keep the tail, dear. Keep something from where you came from.');
        return o[Math.floor(c.s.time.total / 15) % o.length];
      } },
    ],
    fx: { aff: { bramble: 1 } },
  },

  // ---------------- the metamorphosis, one stage at a time ----------------
  meta_1: { id: 'meta_1', lines: [{ s: 'narr', t: 'Something itches along your back. Down. Soft grey down, growing between your scales.' }, { s: 'pip', t: 'Ooh, fluff! That’s the first bit. Very fashionable.' }], fx: { traits: { wonder: 1 }, history: ['#ffffff'] } },
  meta_2: { id: 'meta_2', lines: [{ s: 'narr', t: 'Your fins have feathers on them now. When you move them, you feel the air push back.' }, { s: 'bramble', t: 'There it is. That’s the price of leaving the water, dear. It’s not a bad price. It’s just a price.' }], fx: { traits: { sorrow: 1, wonder: 1 }, history: ['#bfe6ff'] } },
  meta_3: { id: 'meta_3', lines: [{ s: 'narr', t: 'Half of you is a bird. You catch yourself preening. You catch yourself wanting to.' }, { s: 'narr', t: 'Somewhere far below, in the Deep, a shoal of minnows turns all at once, as if somebody called its name and then stopped.' }], fx: { traits: { sorrow: 1, courage: 1 }, history: ['#34475c'] } },
  meta_4: { id: 'meta_4', lines: [{ s: 'narr', t: 'Your mouth is a beak now. Coral-coloured. It is a very good beak.' }, { s: 'bramble', t: 'Keep the tail, dear. Promise me. Keep something from where you came from.' }], choices: [{ t: '“I promise.”', fx: { aff: { bramble: 8 }, traits: { warmth: 2 }, flags: { keptTail: true } } }, { t: '“Why? I like flying.”', fx: { aff: { bramble: 2 }, traits: { courage: 1, guard: 1 } } }] },
  meta_5: { id: 'meta_5', lines: [{ s: 'narr', t: 'You are a penguin. A spray-browed tern-penguin, slate and cream, with a crest of three feathers and, still, a small fish tail.' }, { s: 'pip', t: 'Welcome to the nests! Properly! You’re one of us!' }, { s: 'narr', t: 'Everyone is so happy. Everyone. You look at the too-blue sky and, for a moment, you wonder who painted it.' }], fx: { traits: { mirth: 1, wonder: 1 }, lore: ['SKY-2'], history: ['#ff8a5c'] } },

  // ---------------- the race ----------------
  rival_win: { id: 'rival_win', who: 'cassius', lines: [{ s: 'cassius', t: 'You — that was a fluke. The wind changed. My plane is older. It’s a classic.' }, { s: 'cassius', t: '…Good flying, Diver. Don’t tell anyone I said that. I’ll deny it in writing.' }], fx: { aff: { cassius: 6 }, traits: { courage: 1 }, lore: ['SKY-3'] } },
  rival_lose: { id: 'rival_lose', who: 'cassius', lines: [{ s: 'cassius', t: 'First again. It’s almost boring. Almost.' }, { s: 'cassius', t: 'Your nose drops when you get scared. Keep it level. I’m not helping, I’m gloating with details.' }], fx: { aff: { cassius: 2 } } },

  // ---------------- back in the Nexus: the lamps ----------------
  lamp_after_2: {
    id: 'lamp_after_2', who: 'wren',
    lines: [
      { s: 'wren', t: 'Two. Two lamps. The Hall of Trophies opened its shutters by itself. Cassius has already moved in.' },
      { s: 'wren', t: (c) => c.s.skyward.stage >= 2 ? 'You’ve got feathers. On your fins. Don’t — I’m not laughing. I’m not. It suits you.' : 'You smell like sunshine. It’s horrible. Come here.' },
      { s: 'wren', t: 'Father’s logbook has a new page. It just says: “The sky up there is too happy. Who is keeping it that way?”' },
    ],
    fx: { aff: { wren: 4 }, lore: ['LOG-0004'], quests: { q_lamp3: 'active' } },
  },
  lamp_after_3: {
    id: 'lamp_after_3', who: 'wren',
    lines: [
      { s: 'wren', t: 'Three lamps. Listen — you can hear it. Something big and iron grinding, past the Forge.' },
      { s: 'wren', t: 'The Iron Gate is open. Smoke on the other side. Engines.' },
      { s: 'wren', t: (c) => c.s.skyward.stage >= 4 ? 'And you’re… more bird than fish now. I’d still know you. I’ll always know you. That’s not a — that’s just a fact. About my eyes.' : 'Be careful out there. You don’t have to be the one who goes everywhere first. That’s Cassius’s job.' },
    ],
    fx: { aff: { wren: 5 }, flags: { chapter3Done: true } },
  },
  lamp_after_generic: { id: 'lamp_after_generic', who: 'wren', lines: [{ s: 'wren', t: 'Another one. The city’s brighter every time. I keep forgetting it used to be this colour.' }], fx: { aff: { wren: 3 } } },
};

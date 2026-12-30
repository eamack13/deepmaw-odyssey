// Chapter XI: The Small World. A planet you can walk round before supper, a flower that belongs to nobody, and Aster Vale, who
// is only there for the chair.
import type { GameState } from '../state/gamestate';
import type { Scene } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({ q_small: 'Look after the Small World', q_lamp11: 'Bring the Small World’s light to Lamp XI' });

export const CHAPTER11: Record<string, Scene> = {
  aster_arrive: { id: 'aster_arrive', who: 'aster', lines: [
    { s: 'aster', t: 'Mind the sea. People trip on it.' },
    { s: 'narr', t: 'She’s mending a kite with her teeth. There’s ink on both her hands, and one glove, on the wrong one.' },
    { s: 'aster', t: 'You’re roughly the right size. That’s rare. Most visitors are countries.' },
  ], choices: [
    { t: '“Whose flower is it?”', to: 'arrive_whose', fx: { aff: { aster: 5 }, traits: { wonder: 1 } } },
    { t: '“It’s beautiful.”', to: 'arrive_red', fx: { aff: { aster: 4 }, traits: { warmth: 1 } } },
    { t: '“What size is that?”', to: 'arrive_size', fx: { aff: { aster: 5 }, traits: { mirth: 1 } } },
  ], fx: { flags: { smallArrived: true }, quests: { q_small: 'active' }, lore: ['SML-1'] } },
  arrive_whose: { id: 'arrive_whose', who: 'aster', lines: [{ s: 'aster', t: 'Nobody’s. I sit here for the chair.' }], next: 'arrive_can' },
  arrive_red: { id: 'arrive_red', who: 'aster', lines: [{ s: 'aster', t: 'It’s red. The rest you brought with you.' }], next: 'arrive_can' },
  arrive_size: { id: 'arrive_size', who: 'aster', lines: [{ s: 'aster', t: 'One chair and a bit. I’ve a ruler somewhere. It’s also the tallest building.' }], next: 'arrive_can' },
  arrive_can: { id: 'arrive_can', who: 'aster', lines: [
    { s: 'aster', t: 'There’s a can by its foot, if you want something to do with your hands. It doesn’t need it. It likes it.' }] },

  aster_noon: { id: 'aster_noon', who: 'aster', lines: [
    { s: 'narr', t: 'A shadow goes over the flower, and then over the whole hill. It’s the shadow of something folded.' },
    { s: 'aster', t: 'They come at noon. Noon comes round often here.' },
    { s: 'aster', t: 'Paper. They want the warm, and it’s the only warm thing. You’ve a plane in your pocket. I can see the crease.' },
    { s: 'aster', t: 'Ring the bell when you’re ready. That’s what makes it noon. I’d not touch it till you’ve looked round.' },
  ], fx: { flags: { smallNoon: true } } },

  letter_first: { id: 'letter_first', who: 'aster', lines: [
    { s: 'narr', t: 'It’s a letter. It’s been folded so many times that it had forgotten. “I have started this four times. Are you well?” It isn’t signed.' },
    { s: 'aster', t: 'They want reading. Failing that, they want warm.' },
    { s: 'aster', t: 'You did it kindly. Most people would have stamped.' },
    { s: 'aster', t: 'That glitter’s stardust, roughly. I build with it. Lamp-posts, chairs. There’s a sheet on the back of mine: B, for build.' },
  ], fx: { aff: { aster: 4 }, flags: { letterFirst: true }, lore: ['LTR-01'] } },

  post_start: { id: 'post_start', who: 'aster', lines: [
    { s: 'aster', t: 'This one’s got an address on it. “The Mayor, Lamp City, Round the Back.” That’s about a hundred and sixty of your steps, over the edge.' },
    { s: 'aster', t: 'It’ll be night there. It’s nearly always night there. They like to have the windows on.' },
    { s: 'narr', t: 'She gives you the letter. In your glove it’s a letter. In hers it was a sail.' },
  ], fx: { flags: { smallPost: true } } },
  small_city: { id: 'small_city', lines: [
    { s: 'narr', t: 'The Mayor of the Lamp City is as tall as a match, and has got up on something to talk to you. You hold very still, and listen for as long as it takes.' },
    { s: 'narr', t: '“WE CAN SEE YOU FROM HERE,” says the Mayor, very, very quietly. “WE ALWAYS COULD.”' },
    { s: 'narr', t: 'Behind the Mayor every window in the city goes dark, and then on again, all together. It takes you a moment to understand that they’re waving.' },
  ], choices: [
    { t: 'Wave back.', to: 'city_wave', fx: { traits: { warmth: 1 }, flags: { cityWaved: true } } },
    { t: '“What was I doing?”', to: 'city_doing', fx: { traits: { wonder: 1 } } },
  ], fx: { lore: ['SML-2'] } },
  city_wave: { id: 'city_wave', lines: [{ s: 'narr', t: 'You wave, with one finger, so as not to cause any weather. There’s a sound like a teaspoon. It’s applause.' }] },
  city_doing: { id: 'city_doing', lines: [{ s: 'narr', t: '“ARRIVING,” says the Mayor. “MOSTLY. YOU’RE GETTING GOOD AT IT.”' }] },

  edge_start: { id: 'edge_start', who: 'aster', lines: [
    { s: 'aster', t: 'There’ll be quick ones today. They sit on your tail and don’t get off.' },
    { s: 'aster', t: 'But nobody can see through a planet. Go low, go round, and come out behind them. Works on nearly everyone.' },
    { s: 'aster', t: 'It worked on me for thirty years, and I live here.' },
  ] },

  aster_cloud: { id: 'aster_cloud', who: 'aster', lines: [
    { s: 'aster', t: 'The Sand Triangles have asked for rain. They were very polite about it. There’s one cloud, and it’s over the wrong place.' },
    { s: 'aster', t: 'Fly round it. A cloud’s only a thing that hasn’t decided. Three rings and it’ll think it was going there anyway.' },
  ] },
  cloud_after: { id: 'cloud_after', who: 'aster', lines: [
    { s: 'narr', t: 'It rains on the Sand Triangles for four minutes, on nobody else, and is over.' },
    { s: 'aster', t: 'I had a teacher. Lenses. He said, make it perfect and it’ll keep still.' },
    { s: 'aster', t: 'Glass does. That’s what’s wrong with it.' },
  ], choices: [
    { t: '“You made lenses?”', to: 'cloud_lens', fx: { aff: { aster: 6 }, flags: { asterLens: true } } },
    { t: '“Do you miss it?”', to: 'cloud_miss', fx: { aff: { aster: 7 }, traits: { sorrow: 1 } } },
  ], fx: { lore: ['SML-3', 'GLASS-3'] } },
  cloud_lens: { id: 'cloud_lens', who: 'aster', lines: [{ s: 'aster', t: 'One. It took nine years. I looked through it, and everything was so small that I thought, well, there’s room for me.' }] },
  cloud_miss: { id: 'cloud_miss', who: 'aster', lines: [{ s: 'aster', t: 'I miss the noise it made when you got it wrong. You don’t get a noise like that from a flower.' }] },

  see_home: { id: 'see_home', lines: [
    { s: 'narr', t: 'It’s dusk at the Cold Cap. Low over the ice there’s a star, too low, and blinking every fourteen seconds. You know that lamp. You’ve oiled it.' },
    { s: 'narr', t: 'Aster has walked up behind you. It isn’t far. Nowhere is.' },
    { s: 'aster', t: 'Is someone waiting there?' },
  ], choices: [
    { t: '“Yes.”', to: 'home_yes', fx: { traits: { warmth: 1 }, flags: { answeredHome: 'yes' } } },
    { t: '“I hope so.”', to: 'home_hope', fx: { traits: { sorrow: 1 }, flags: { answeredHome: 'hope' } } },
    { t: '“She’d say not.”', to: 'home_not', fx: { traits: { mirth: 1 }, flags: { answeredHome: 'not' } } },
  ], fx: { aff: { aster: 5 }, lore: ['SML-4'] } },
  home_yes: { id: 'home_yes', who: 'aster', lines: [{ s: 'aster', t: 'Then you’re only out. That’s a different thing from gone. I’d not mix them up.' }] },
  home_hope: { id: 'home_hope', who: 'aster', lines: [{ s: 'aster', t: 'It’s left on, isn’t it? People don’t leave things on for nobody. The oil alone.' }] },
  home_not: { id: 'home_not', who: 'aster', lines: [{ s: 'aster', t: 'Oh, one of those. Roughly how loudly does she say it?' }] },

  // ---------------------------------------------------------------- home, Lamp XI
  wren_lamp11: { id: 'wren_lamp11', who: 'wren', lines: [
    { s: 'wren', t: 'You’re sunburnt on one side. How small was it?' },
    { s: 'narr', t: 'You show her, with your hands. It’s the wrong size, but she nods.' },
    { s: 'wren', t: 'I had the telescope on it on Thursday. I wasn’t looking for you. I was looking at it, and you were on it.' },
    { s: 'wren', t: 'Did you wave?' },
    { s: 'wren', t: '…I didn’t. I was cleaning the glass. It took a while.' },
  ], choices: [
    { t: '“I could see the lamp from there.”', to: 'lamp11_saw', fx: { aff: { wren: 7 }, traits: { warmth: 1 } } },
    { t: '“That’s a very clean telescope.”', to: 'lamp11_clean', fx: { aff: { wren: 6 }, traits: { mirth: 1 } } },
  ], fx: { event: 'kindle', quests: { q_lamp11: 'done' } } },
  lamp11_saw: { id: 'lamp11_saw', who: 'wren', lines: [
    { s: 'wren', t: 'Every fourteen seconds?' }, { s: 'narr', t: 'You nod.' }, { s: 'wren', t: 'Good. It’s been running at fifteen. I’ve been standing on the gear.' }] },
  lamp11_clean: { id: 'lamp11_clean', who: 'wren', lines: [{ s: 'wren', t: 'It’s the cleanest it’s ever been. Don’t make it weird. Hold the taper.' }] },
  wren_after_lamp11: { id: 'wren_after_lamp11', who: 'wren', lines: [
    { s: 'narr', t: 'Eleven. The light goes round, and on the way it finds a door in the Lighthouse wall that you’ve walked past every day.' },
    { s: 'wren', t: 'That’s a cupboard.' },
    { s: 'narr', t: 'It has a lock on it. It has three. There’s light under it.' },
    { s: 'wren', t: 'It’s a cupboard with a book in it. We’ll see. Go and water something.' },
  ], fx: { flags: { ledgerDoor: true }, lore: ['HYMN-11:1'], tideMarks: 2 } },
};

/** what Aster has to say when nothing is the matter */
export function asterIdle(s: GameState): Scene {
  const D = s.small.days, B = s.small.built, pool: string[] = ['That’s the third time you’ve walked round. Roughly. I count with my feet up.', 'The sea’s eleven steps across at the narrow bit. I measured it wearing the wrong boots.', 'Forty-one sunsets is the most I’ve had in a day. You’ve to keep moving the chair.', 'It leaned that way yesterday. I haven’t mentioned it to it.', 'If you jump at the very top, at noon, you stay up long enough to think about it.'];
  if (D.post) pool.push('The Lamp City sent a parcel. It was a house. It’s for you, it’s about your size. As a hat.'); if (D.rain) pool.push('The triangles have grown a leaf. They’ve written to say so. Four pages.'); if (B.chair) pool.push('I moved mine because of the damp. Yours just happens to be there.'); if (B.lamp) pool.push('It came on at dusk and I hadn’t touched it. Nor had you. I didn’t say anything.'); if (B.harbour) pool.push('Ship’s in. Nobody aboard, on time, and it’s brought the post. I’ve worked with worse.'); if (D.mirror) pool.push('That silver one. I thought: I know that turn. It was mine. From before breakfast.'); if (D.suns) pool.push('My kettle’s still asking about the eclipse.'); if (s.small.lands.city) pool.push('The tower leans the other way now. They’ve had to reprint the postcards.');
  return { id: 'aster_idle', who: 'aster', lines: [{ s: 'aster', t: pool[(s.small.bells * 7 + s.small.watered * 3 + s.small.letters.length) % pool.length] }] };
}

// Chapter VII: Mercy. The last bridge, Sergeant Gallow's last order, and the case the Tidebound make for the dark.
import type { Scene } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({ q_mercy: 'Meet Gallow at the last bridge', q_lamp7: 'Bring Iron Tide’s light to Lamp VII' });
const spared = (c: { flag(k: string): unknown }) => c.flag('gallowFate') === 'spared';

export const CHAPTER7: Record<string, Scene> = {
  mercy_call: { id: 'mercy_call', who: 'gallow', lines: [
    { s: 'narr', t: 'The radio in the Maus clears its throat for a long time before anyone speaks.' },
    { s: 'gallow', t: 'Bucket. It’s Gallow. I have been given an order, and I thought you should hear it from me.' },
    { s: 'gallow', t: 'Hold the last bridge. All of us. There’s no one behind us any more, so I asked what the bridge was for.' },
    { s: 'gallow', t: (c) => spared(c) ? 'They told me to hold it. You spared me once. I would rather not owe you twice.' : 'They told me to hold it. So I’ll be on it. You know the way.' },
  ], fx: { quests: { q_mercy: 'active' } } },
  mercy_spared: { id: 'mercy_spared', who: 'gallow', lines: [
    { s: 'narr', t: 'Rain on the bridge. Gallow’s crew sit in a row on the parapet, four helmets in four laps. The youngest is asleep.' },
    { s: 'gallow', t: 'My own guns. I sat down for one minute in thirty years, and my own guns.' },
    { s: 'gallow', t: 'You held your fire while I was asking. Do you know nobody has ever done that? I had the next line ready. I didn’t need it.' },
  ], choices: [
    { t: '“What was the next line?”', to: 'gallow_line', fx: { aff: { gallow: 8 }, traits: { warmth: 1 } } },
    { t: '“What will you do now?”', to: 'gallow_now', fx: { aff: { gallow: 6 }, traits: { wonder: 1 } } },
  ], fx: { aff: { gallow: 20 }, quests: { q_mercy: 'done' }, lore: ['IRON-3'], history: ['#f1e6d0'] } },
  gallow_line: { id: 'gallow_line', who: 'gallow', lines: [
    { s: 'gallow', t: '“Then take me and leave the boy.” It’s a good line. I hope I never get to use it.' },
  ], next: 'mara_road' },
  gallow_now: { id: 'gallow_now', who: 'gallow', lines: [
    { s: 'gallow', t: 'I was rather hoping somebody would order me to stop. Nobody has the rank. So I’ll have to do it myself.' },
  ], next: 'mara_road' },
  mercy_sunk: { id: 'mercy_sunk', lines: [
    { s: 'narr', t: 'It is quiet on the bridge. The white flag has come loose from what is left of the turret, and it lies on the road, very clean.' },
    { s: 'narr', t: 'Three crabs are carrying a fourth up the bank. The one in the dented helmet is walking by himself. He looks at your tank once.' },
    { s: 'gallow', t: 'They all got out. I want you to know that. I want you to know it was not you who saw to it.' },
  ], fx: { aff: { gallow: -10 }, quests: { q_mercy: 'done' }, traits: { sorrow: 2, guard: 1 }, lore: ['IRON-3'], history: ['#6a6a70'] }, next: 'mara_road' },
  mara_road: { id: 'mara_road', who: 'mara', lines: [
    { s: 'narr', t: 'Someone is standing in the river below the bridge, up to the waist, as if it were a warm room.' },
    { s: 'mara', t: 'Don’t climb down. It’s cold if you aren’t used to it. I’m Mara Vey. You’ll have heard we want your lamps out.' },
    { s: 'mara', t: 'My grandmother’s door is forty feet down, at the bottom of your city. She can’t come home. She can see it, some nights.' },
    { s: 'mara', t: 'Every lamp you light, the sea stays. You’ve seen it stay. You thought it was the weather.' },
    { s: 'mara', t: (c) => c.flag('ironMercy') === 'sunk' ? 'I came to ask you for something. I don’t think today is the day I trust you with it.' : 'I’m not here to stop you. You stopped for him. I thought you might be someone who’d want to know.' },
  ], choices: [
    { t: '“Without the light, people drown.”', to: 'mara_people', fx: { aff: { mara: 3 }, traits: { courage: 1 } } },
    { t: '“What do you want me to do?”', to: 'mara_want', fx: { aff: { mara: 8 }, traits: { wonder: 1, warmth: 1 } } },
    { t: 'Say nothing. Listen to the river.', to: 'mara_listen', fx: { aff: { mara: 6 }, traits: { sorrow: 1 } } },
  ], fx: { flags: { metMara: true }, lore: ['TIDE-1'] } },
  mara_people: { id: 'mara_people', who: 'mara', lines: [
    { s: 'mara', t: 'Yes. Both of those are true. I’ve had longer to be tired of it than you have.' },
  ], next: 'mara_go' },
  mara_want: { id: 'mara_want', who: 'mara', lines: [
    { s: 'mara', t: 'Light the next one if you must. Then stand at the water’s edge and look at what it’s holding down. That’s all.' },
  ], next: 'mara_go' },
  mara_listen: { id: 'mara_listen', who: 'mara', lines: [
    { s: 'mara', t: '…Most people fill that bit with an argument. Thank you.' },
  ], next: 'mara_go' },
  mara_go: { id: 'mara_go', lines: [
    { s: 'narr', t: 'Then the river has nobody in it. On the parapet, in chalk, still wet: IT ISN’T DARK DOWN HERE. IT’S ONLY LATE.' },
  ], fx: { quests: { q_lamp7: 'active' } } },
  gallow_gift: { id: 'gallow_gift', who: 'gallow', lines: [
    { s: 'narr', t: 'A crab-tank is parked in your half of the Garage, polished to a mirror. There is a note on the hatch, and its author is hiding behind the door.' },
    { s: 'gallow', t: 'On loan. LOAN, I said. She pulls to the left and she doesn’t like hills. I have never let anyone else drive her.' },
    { s: 'gallow', t: 'If you whistle, some of the column will come. I didn’t order them to. I just said you might whistle.' },
  ], fx: { flags: { gallowGift: true }, lore: ['IRON-4'] } },
  wren_lamp7: { id: 'wren_lamp7', who: 'wren', lines: [
    { s: 'wren', t: (c) => c.flag('ironMercy') === 'sunk' ? 'Word gets here before you do. I’m not going to ask about the flag. Come up. It’s still a lamp.' : 'There’s an old crab at the bottom of the stairs who won’t come up. He says he’s waiting to see if it works.' },
    { s: 'wren', t: 'I heard who else you met. She used to bring Father eels. Lamp seven. Before I start agreeing with her.' },
  ], fx: { event: 'kindle' } },
  wren_after_lamp7: { id: 'wren_after_lamp7', who: 'wren', lines: [
    { s: 'narr', t: 'Seven lamps. Below the Salt Steps the water moves, the way a sleeper moves when someone opens the curtains.' },
    { s: 'wren', t: 'Did you see it draw back? Just then? …No. It stays. It always stays.' },
    { s: 'wren', t: 'The Post Office is sorting letters again. Some are addressed to people who haven’t been born. One is for you. It’s in your handwriting.' },
  ], fx: { quests: { q_lamp7: 'done' }, flags: { chapter7Done: true }, lore: ['HYMN-7:1'] } },
};

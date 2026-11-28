// Chapter V — Iron Tide. Through the Iron Gate: the Maus, Sergeant Gallow, and the paper plane in 3D.
import type { Scene } from './dialogue';
import { registerQuests } from './dialogue';

registerQuests({ q_iron: 'Win the battle at Kelpford', q_lamp5: 'Bring Iron Tide’s light to Lamp V' });

export const CHAPTER5: Record<string, Scene> = {
  irongate_open: {
    id: 'irongate_open',
    lines: [
      { s: 'narr', t: 'The Iron Gate swings open on its own. Beyond it the city does not fold, it hardens: rain into mud, cobbles into rust, music into engines.' },
      { s: 'narr', t: 'Your diving suit is full of water. So, it turns out, is the enormous thing waiting for you.' },
    ],
  },
  iron_arrive: {
    id: 'iron_arrive',
    lines: [
      { s: 'narr', t: 'You are in a cockpit the size of a chapel, flooded to the brim, and you are a fish again, and you are driving it.' },
      { s: 'narr', t: 'It is a tank. It is the largest tank that was ever built, rusted to the colour of old blood, weeds trailing from its tracks, and it has been waiting a very long time for someone small and wet to drive it.' },
      { s: 'narr', t: 'Someone has painted out every mark it ever had. Good.' },
      { s: 'gallow', t: '(over the radio, very loud) ATTENTION, UNIDENTIFIED BUCKET. This is Sergeant Gallow of the Kelpford Crab Column. You are in my mud.' },
      { s: 'gallow', t: 'Withdraw, or be pinched. Pinched SEVERELY.' },
      { s: 'sys', t: 'Iron Tide: W / S drive, A / D turn. Point to aim the turret; click to fire a water blast. 1: pearl shell (lands where you point). 2: bilge pump (repair). 3: steam burst. Q: your paper plane (point to steer, click to drop bombs). Angle your hull 50–70° to an enemy and their shells bounce off. Take the capture points to drain their tickets.' },
    ],
    choices: [
      { t: '“We’ll see who pinches whom.”', fx: { aff: { gallow: 3 }, traits: { courage: 2 } } },
      { t: '“I don’t want to fight you.”', fx: { aff: { gallow: 5 }, traits: { warmth: 1, guard: 1 } } },
    ],
    fx: { flags: { ironArrived: true }, quests: { q_iron: 'active' }, lore: ['IRON-1'] },
  },
  gallow_down: {
    id: 'gallow_down', who: 'gallow',
    lines: [
      { s: 'narr', t: 'Gallow’s crab-tank lies on its back in a crater, legs paddling at the sky. A hatch opens. An elderly crab in a dented helmet climbs out and stands very straight.' },
      { s: 'gallow', t: 'Well? Get on with it. The war is the only thing holding me together. Might as well let it finish the job.' },
    ],
    choices: [
      { t: 'Spare him and his crew.', to: 'gallow_spared', fx: { aff: { gallow: 15 }, traits: { warmth: 2 }, flags: { gallowFate: 'spared' }, history: ['#d8582a'] } },
      { t: 'Turn the turret away and leave without a word.', to: 'gallow_left', fx: { aff: { gallow: 6 }, traits: { guard: 2, sorrow: 1 }, flags: { gallowFate: 'left' } } },
    ],
  },
  gallow_spared: { id: 'gallow_spared', who: 'gallow', lines: [
    { s: 'gallow', t: '…Spared. By a bucket. My mother would laugh until her shell cracked.' },
    { s: 'gallow', t: 'I owe you a pinch, then. A friendly one. When you need a crab, whistle.' },
  ], fx: { lore: ['IRON-2'] } },
  gallow_left: { id: 'gallow_left', who: 'gallow', lines: [
    { s: 'narr', t: 'Behind you, very quietly, Sergeant Gallow salutes the back of your tank until it is out of sight.' },
  ], fx: { lore: ['IRON-2'] } },
  wren_lamp5: { id: 'wren_lamp5', who: 'wren', lines: [
    { s: 'wren', t: 'You smell of diesel and seawater. That’s new. Lamp five, then. Mind the stairs: you clank.' },
  ], fx: { event: 'kindle' } },
  wren_after_lamp5: { id: 'wren_after_lamp5', who: 'wren', lines: [
    { s: 'wren', t: 'Five. The Rush is opening; they’re stringing bunting across the Far Quarters. Someone has to be glad about something.' },
    { s: 'wren', t: (c) => c.s.odyssey.flags.gallowFate === 'spared' ? 'A crab came to the Lighthouse door today and asked if “the bucket” lived here. I said yes. Was that right?' : 'There’s a crab sergeant standing at the Iron Gate, at attention, facing the city. He won’t say why.' },
  ], fx: { quests: { q_lamp5: 'done' }, flags: { chapter5Done: true }, lore: ['HYMN-5:1'] } },
};

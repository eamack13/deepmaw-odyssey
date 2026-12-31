// Mother Brine's stock. Cosmetic or story items only: the main path never needs to be bought.
import type { Effects } from './dialogue';

export interface MarketItem { id: string; name: string; desc: string; cost: number; once: boolean; fx: Effects; brine: string }

export const MARKET: MarketItem[] = [
  { id: 'jar', name: 'A jar of something', desc: 'Pickled. Labelled in a hand you almost recognise. Contains one memory, or possibly an onion.', cost: 30, once: false,
    fx: { traits: { wonder: 1 }, flags: { jarsOpened: 1 } }, brine: 'Don’t open it near the Painter. They’ll want to paint what comes out.' },
  { id: 'lantern', name: 'The Steps Lantern', desc: 'A storm lantern that never quite goes out. Your Diver carries it through the Nexus.', cost: 120, once: true,
    fx: { flags: { cos_lantern: true }, history: ['#ffb35a'], traits: { courage: 1 } }, brine: 'Every diver needs a light of their own, sprat. Even the ones who bring it back for everyone else.' },
  { id: 'button', name: 'MORTIMER FOR MAYOR', desc: 'A campaign button. Mortimer has not announced a campaign. Mortimer does not need to.', cost: 25, once: true,
    fx: { flags: { mortimerCampaign: 1 }, history: ['#ff8a5c'], traits: { mirth: 2 }, aff: { brine: 4 } }, brine: 'He’ll remember this. He remembers everything. It’s why he’s so tired.' },
];

/** The jars hold short fragments, in order. */
export const JAR_LINES = [
  'Inside the jar: the smell of a kitchen you have never been in, and a song with the words missing.',
  'Inside the jar: a tiny, perfect storm. It rains on your glove for a moment and then is gone.',
  'Inside the jar: a note. "Buy the lantern. Trust me. — D." You check the date. It hasn’t happened yet.',
  'Inside the jar: nothing. It is the most relaxing nothing you have ever experienced.',
  'Inside the jar: the sound of somebody laughing at a joke you made. You don’t remember making it. You’re glad you did.',
];

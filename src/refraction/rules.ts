// The first thirty mutators as rules: small pure functions a world calls where the rule bites. No world is imported here and none
// has to know about Facets: it asks `on(state, id)` once when it starts, and calls the function where the comment says.
// The ones inside the original Deep engine live in realms/deep/legacy (it is plain script) and take these numbers through env.hooks.

// ---------------------------------------------------------------- the Deep
export const TIDES = { period: 40, warn: 3, pull: 150 };
/** d-tides: which way is down, -1 or 1, and how near the bell is (0..1 in the last three seconds) */
export function tideAt(t: number) { const k = t % TIDES.period; return { dir: Math.floor(t / TIDES.period) % 2 ? -1 : 1, warn: k > TIDES.period - TIDES.warn ? (k - TIDES.period + TIDES.warn) / TIDES.warn : 0 }; }
/** d-gifts: what a creature pays when it is fed instead of killed */
export const giftFor = (pearls: number) => Math.max(1, Math.round(pearls * 1.25));

// ---------------------------------------------------------------- the Undertow
/** u-onekey: open door `i`; for every one that opens, the next open one shuts. The way out (door 0) is never shut on you. */
export function oneKey(open: boolean[], i: number): boolean[] {
  if (open[i]) return open; const o = [...open]; o[i] = true;
  for (let k = 1; k < o.length; k++) { const j = (i + k) % o.length; if (j && o[j]) { o[j] = false; break; } } return o;
}

// ---------------------------------------------------------------- Skyward: flight (metres, seconds)
export const BEAM_EVERY = 14;
/** s-night: how much of what stands `x` metres along you can see, 0.06..1: the Lighthouse's beam sweeps the course every 14 s */
export function nightSeen(t: number, x: number, view = 900) { const beam = ((t % BEAM_EVERY) / BEAM_EVERY) * view * 1.6 - view * 0.3, d = Math.abs((((x % view) + view) % view) - beam); return Math.max(0.06, 1 - d / 170); }
/** s-heavyair: multiply lift and drag by this: 1.7 at the water, 1 at 60 m, 0.45 from 220 m up. Skipping off the thick is flying */
export const airAt = (y: number) => (y < 60 ? 1.7 - (0.7 * Math.max(0, y)) / 60 : Math.max(0.45, 1 - (y - 60) / 290));
/** s-seaabove: gravity points up and the sea is a ceiling: mirror heights about the middle of the sky */
export const seaAbove = { g: (g: number) => -g, y: (y: number, top: number) => top - y };
/** s-inktrail: last flight's path as platforms 12 m long; only where it flew level enough to stand on */
export function trailPlatforms(path: [number, number][], every = 12): { x0: number; x1: number; y: number }[] {
  const out: { x0: number; x1: number; y: number }[] = []; if (path.length < 2) return out; let from = path[0];
  for (const p of path) if (p[0] - from[0] >= every) { if (Math.abs(p[1] - from[1]) / (p[0] - from[0]) < 0.45) out.push({ x0: from[0], x1: p[0], y: (p[1] + from[1]) / 2 }); from = p; }
  return out.slice(-60);
}

// ---------------------------------------------------------------- Skyward: the nests
/** n-guests: a hit feeds instead of hurting. Full: it turns round and pays its bounty as thanks */
export function feed(e: { hp: number; maxHp: number }, dmg: number) { const hp = Math.max(0, e.hp - dmg); return { hp, fed: 1 - hp / e.maxHp, leaves: hp <= 0 }; }
/** n-onetower: the first tower is the only one; what another would have cost goes into it, and it can go past the usual top */
export const oneTower = { mayBuild: (built: number) => built === 0, maxLevel: (usual: number) => usual * 3, power: (lv: number) => 1 + 0.55 * lv + 0.05 * lv * lv };
/** n-recycle: a beaten one walks back up the path on your side, once, at a third of what it was */
export const recycle = (e: { maxHp: number; mine?: boolean; again?: boolean }) => (e.mine || e.again ? null : { hp: Math.ceil(e.maxHp / 3), maxHp: e.maxHp, mine: true, again: true });

// ---------------------------------------------------------------- Iron Tide
/** i-glass: any hit that lands is the end of it, whoever it hits; a graze (under 10% of a shell) still isn't */
export const glassHit = (dmg: number, full: number) => (dmg >= full * 0.1 ? Infinity : 0);
/** i-moon: a sixth of the weight; a shell keeps its speed, so it flies six times as far. Space jumps */
export const MOON = { g: 1 / 6, jump: 5.2 };
/** i-truce: a bell each 60 s, then 15 s in which nobody fires. Whoever fires is everybody's enemy until the next bell */
export const TRUCE = { every: 60, lasts: 15 };
export const inTruce = (t: number) => t >= TRUCE.every && t % TRUCE.every < TRUCE.lasts;
export function truceShot(t: number, who: string, outlaw: string | null) { return inTruce(t) ? who : outlaw; }
/** i-smallmaus: the player's tank at this scale; its shells do what they did, enemies aim from further off, it fits under things */
export const SMALL_MAUS = { scale: 0.22, speed: 1.5, seenFrom: 0.45 };

// ---------------------------------------------------------------- the Grotto
export const LIKES: Record<string, [string, string]> = { worm: ['moss', 'choir'], shrimp: ['coral', 'temple'], moss: ['worm', 'breath'], coral: ['shrimp', 'worm'], choir: ['temple', 'moss'], temple: ['choir', 'shrimp'], breath: ['moss', 'coral'] };
/** g-guests: a kind works at 160% beside the neighbours it likes, at 70% beside the one it can't stand; [likes, can't stand] */
export function guestMood(helpers: Record<string, number>, id: string) { const [yes, no] = LIKES[id] || []; return (helpers[yes] ? 1.6 : 1) * (helpers[no] ? 0.7 : 1); }
/** g-snow: moss sleeps, the shrimp skate */
export const snowRate = (id: string) => (id === 'moss' ? 0 : id === 'shrimp' ? 6 : 1);
/** g-tidal: glow comes in tides of a minute; at the ebb nearly nothing comes, at the flood three times as much. The average is fair */
export const glowTide = (t: number) => 0.1 + 2.9 * Math.max(0, Math.sin((t / 60) * Math.PI * 2)) ** 1.5;

// ---------------------------------------------------------------- the Armada
/** a-sky: turn a ship's place upside down under a ceiling of water at height `h` */
export const skySea = (y: number, h: number) => ({ y: h - y, roll: Math.PI });
/** a-tow: a ship at no health is adrift, not sunk; it counts when it has been brought within 60 m of home */
export const towState = (hp: number, toHome: number) => (hp > 0 ? 'afloat' : toHome < 60 ? 'home' : 'adrift');
/** a-lamps: three flashes, long or short: the only orders there are */
export const LAMP_ORDERS: Record<string, string> = { '...': 'follow', '---': 'hold', '..-': 'attack', '-..': 'cover', '.-.': 'tow', '-.-': 'home' };
export const lampOrder = (presses: number[]) => (presses.length < 3 ? null : LAMP_ORDERS[presses.slice(-3).map((s) => (s > 0.28 ? '-' : '.')).join('')] ?? null);

// ---------------------------------------------------------------- the Small World
/** w-hollow: which way is up, for someone `p` from the middle: outwards is down */
export const hollowUp = (p: [number, number, number]): [number, number, number] => { const l = Math.hypot(...p) || 1; return [-p[0] / l, -p[1] / l, -p[2] / l]; };
/** w-fast */
export const FAST_DAY = 40;
/** w-letters: a Moth that lands leaves a letter; one that is shot down takes the answer with it */
export const mothLands = (hit: boolean, unread: number) => (hit ? { unread, lost: 1 } : { unread: unread + 1, lost: 0 });

// ---------------------------------------------------------------- the Rush
/** r-kind: your score is what the others gained because of you */
export const kindScore = (gainOthers: number[]) => gainOthers.reduce((a, b) => a + Math.max(0, b), 0);

// ---------------------------------------------------------------- people, and everywhere
const COUPLETS: Record<string, string[]> = {
  wren: ['I’d tell you more. I’ve swept the floor.', 'I didn’t choose to talk this way. It’s only for the day.', 'I trimmed the wick. This makes me sick.', 'The oil’s low. I hate this so.'],
  cassius: ['I did that twice. It wasn’t nice.', 'I’m still the best. Forget the rest.', 'Stop smiling, Diver. I’m a survivor.'],
  painter: ['You’re paint, my dear. The rest’s unclear.', 'It’s nearly dry. Don’t ask me why.', 'I’d stop, but then I’d start again.'],
  brine: ['I’ve seen the bill, sprat. It rhymes with that.', 'The tide knows. So it goes.', 'That’s a penny owed, for the episode.'],
  pip: ['It flies! It tries!', 'I glued the wing. I can’t not sing.', 'Oh help, oh dear. It rhymes in here.'],
  bramble: ['The jam is made. I’m quite afraid.', 'Good morning, all. Mind the wall.'],
  gallow: ['Two shells, one gun. This isn’t fun.', 'At ease. I’ve said please.', 'The rust, the rain. I’ve rhymed again.'],
  ilse: ['No wind, no sail. An honest tale.', 'I plot, I steer. I’m still not here.'],
  gardener: ['The moss is slow. It’s good to grow.', 'Sit, or don’t. It will, or won’t.'],
  keeper: ['Very nearly. I mean that dearly.', 'She’d have known. The bird had flown.'],
  fennimore: ['Fish is fish. That’s not my wish.', 'I’m only here for the atmosphere.'],
};
/** x-rhyme: what somebody adds, against their will, to the last thing they say */
export function rhyme(who: string, seed: number): string | null { const c = COUPLETS[who]; return c ? c[Math.abs(seed) % c.length] : null; }
export const RHYMERS = Object.keys(COUPLETS);
/** z-onecolour: what keeps its colour: what you can take, use, talk to, or be hurt by */
export const keepsColour = (kind: string) => ['player', 'enemy', 'boss', 'person', 'pickup', 'door', 'warning'].includes(kind);
/** z-gentle: nobody's health goes below this; at it, they stop and sit down */
export const gentle = (hp: number, dmg: number) => Math.max(1, hp - dmg);

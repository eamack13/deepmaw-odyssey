// The mutator library (docs/worlds/refraction.md, section 11): 112 ways a world can be different. Each is a rule, not a number.
// Two in the same `slot` of the same world never meet. The generator only ever deals the ones that are `LIVE`: built into their
// world and tested, so the sheet never promises something that doesn't happen.
import type { GameState, WorldId } from '../state/gamestate';

export type MutWorld = WorldId | 'undertow' | 'nests' | 'rush' | 'all';
export interface MutDef { id: string; world: MutWorld; slot: string; size: 'S' | 'M'; /** ≤ 60 characters, for the sheet */ text: string; tags?: string[]; not?: string[] }
type Row = [id: string, slot: string, size: 'S' | 'M', text: string, tags?: string[], not?: string[]];
const W = (world: MutWorld, rows: Row[]): MutDef[] => rows.map(([id, slot, size, text, tags, not]) => ({ id, world, slot, size, text, tags, not }));

export const MUTATORS: MutDef[] = [
  ...W('deep', [
    ['d-mirror', 'layout', 'S', 'The stages run from right to left.'],
    ['d-frozen', 'surface', 'M', 'The surface is ice. There is air only at the holes.'],
    ['d-tides', 'gravity', 'M', 'Every 40 seconds the sea turns over. A bell warns you.'],
    ['d-sinking', 'surface', 'M', 'The sea is draining. The ceiling follows you down.'],
    ['d-allies', 'foes', 'S', 'The first kind of creature you meet is on your side.'],
    ['d-chorus', 'time', 'M', 'Creatures move only while the music plays. It has rests.'],
    ['d-lantern', 'dark', 'M', 'You see only where you have bitten.', ['dark']],
    ['d-inkblood', 'fx', 'S', 'Every hit leaves a cloud that you can hide in.'],
    ['d-shed', 'life', 'M', 'When hit, you drop a shape and keep your hearts.'],
    ['d-hunger', 'size', 'S', 'You are full. Eating slows you down.'],
    ['d-tinycourt', 'boss', 'S', 'The bosses are tiny and polite. Their servants aren’t.'],
    ['d-bossfirst', 'boss', 'M', 'The boss is at the start. It has seen you.'],
    ['d-twin', 'body', 'M', 'There are two of you, mirrored.'],
    ['d-current', 'move', 'S', 'The sea is going somewhere. You steer.'],
    ['d-gifts', 'goal', 'S', 'Killing pays nothing. Feeding pays.'],
    ['d-bells', 'doors', 'M', 'Doors open to a note. Hum it.'],
    ['d-glass', 'dark', 'S', 'The rock is clear. You see them. They see you.', [], ['dark']],
    ['d-longfish', 'body', 'M', 'You have a tail now. It can be tied round things.'],
  ]),
  ...W('undertow', [
    ['u-flip', 'layout', 'S', 'Stairs up and stairs down both lead sideways.'],
    ['u-onekey', 'doors', 'S', 'One key opens all doors. For each, another shuts.'],
    ['u-shadow', 'dark', 'M', 'The map is in the shadows on the floor.', ['dark']],
    ['u-quiet', 'sound', 'M', 'Things wake at footsteps. Swimming is silent.'],
  ]),
  ...W('skyward', [
    ['s-inktrail', 'track', 'M', 'Your trail sets. The next flight can land on it.'],
    ['s-upstream', 'wind', 'S', 'The wind blows from where you’re going.'],
    ['s-heavyair', 'wind', 'S', 'The air is thick low down, and thin high up.'],
    ['s-night', 'dark', 'S', 'It’s night. The Lighthouse shows you the clouds.', ['dark']],
    ['s-flock', 'goal', 'M', 'Birds copy you. Twenty of them want to go home.'],
    ['s-paperrain', 'pickups', 'S', 'It’s raining pages. Each one is a fold, and a sentence.'],
    ['s-tether', 'move', 'M', 'You are a kite. Somebody has the string.'],
    ['s-oneflight', 'goal', 'M', 'One flight. It doesn’t end. There are roofs to rest on.'],
    ['s-origami', 'craft', 'M', 'Refold yourself in the air.'],
    ['s-seaabove', 'gravity', 'S', 'The sea is on top. You dive up.'],
  ]),
  ...W('nests', [
    ['n-moving', 'path', 'S', 'The paths change each wave. You’re shown first.'],
    ['n-guests', 'goal', 'S', 'They’re only hungry. Feed them, and they leave.'],
    ['n-walkers', 'tower', 'M', 'The towers walk. Fennimore leads them.'],
    ['n-onetower', 'tower', 'S', 'One tower. Every upgrade goes into it.'],
    ['n-tide', 'path', 'M', 'At low tide there’s a second path.'],
    ['n-inverse', 'role', 'M', 'You send the waves. Somebody else defends.'],
    ['n-lullaby', 'tower', 'S', 'Towers fall asleep if nobody stands by them.'],
    ['n-recycle', 'foes', 'S', 'What you beat comes back on your side, once.'],
  ]),
  ...W('irontide', [
    ['i-glass', 'armour', 'S', 'All armour is glass. One hit, each way.'],
    ['i-echo', 'shells', 'M', 'Every shot comes back, five seconds later.'],
    ['i-paint', 'goal', 'M', 'Tanks fight with paint. Nobody is wrecked.'],
    ['i-moon', 'gravity', 'S', 'It weighs less. Shells fly a kilometre. So do you.'],
    ['i-truce', 'time', 'S', 'A truce at every bell. Don’t be the one to break it.'],
    ['i-magnet', 'shells', 'M', 'Shells are magnets. Wrecks pull.'],
    ['i-crew', 'life', 'M', 'No health bar. Four crew, who’d rather be asked.'],
    ['i-flooded', 'move', 'S', 'The field is under water. Tanks float, a little.'],
    ['i-smallmaus', 'size', 'S', 'The Maus is as big as a cat. The war isn’t.'],
    ['i-trade', 'shells', 'M', 'Shells can be caught, and sent home.'],
    ['i-fogofletters', 'dark', 'S', 'The fog is made of letters. Driving reads them aloud.', ['dark']],
    ['i-parade', 'goal', 'M', 'No guns. The parade ground is won by drill.'],
    ['i-backwards', 'time', 'M', 'It starts with the wrecks. Un-shoot them.'],
    ['i-onebridge', 'layout', 'S', 'There’s one bridge. Both sides need it.'],
  ]),
  ...W('grotto', [
    ['g-backward', 'goal', 'M', 'You begin with everything. Give it away.'],
    ['g-guests', 'helpers', 'S', 'The helpers have opinions about their neighbours.'],
    ['g-tidal', 'time', 'S', 'Glow comes in tides. Have the basin open.'],
    ['g-dark', 'goal', 'S', 'Clicking makes darkness. Darkness buys sleep.', ['dark']],
    ['g-garden', 'layout', 'M', 'Helpers grow where you put them.'],
    ['g-song', 'helpers', 'M', 'Each helper is a note. A tune pays more than a crowd.'],
    ['g-oneclick', 'click', 'S', 'One click a minute. It matters.'],
    ['g-visitors', 'story', 'S', 'Whenever you come back, somebody is sitting there.'],
    ['g-roots', 'layout', 'M', 'Dig down. There are things under the First Gardener.'],
    ['g-snow', 'season', 'S', 'It’s snowing in the cave. Moss sleeps, shrimp skate.'],
  ]),
  ...W('armada', [
    ['a-nogun', 'weapons', 'M', 'No guns. Ram, tow, signal.'],
    ['a-sky', 'gravity', 'S', 'The sea is in the sky. Ships sail under the clouds.'],
    ['a-ghostcrew', 'crew', 'S', 'Your crew are Echoes. They only do what they once did.'],
    ['a-ice', 'sea', 'M', 'Pack ice. Whoever goes first makes the road.'],
    ['a-chain', 'layout', 'S', 'You’re chained to the enemy’s ship.'],
    ['a-sail', 'move', 'M', 'No engines. Wind, and paper sails.'],
    ['a-becalmed', 'time', 'M', 'Everything stands still while nobody fires.'],
    ['a-whale', 'boss', 'M', 'The flagship is alive.'],
    ['a-lamps', 'command', 'S', 'Orders by lamp: three flashes, no words.'],
    ['a-tow', 'goal', 'S', 'Nothing sinks. Everything has to be towed home.'],
    ['a-reversedtide', 'sea', 'M', 'The sea drops each minute. Reefs, then roads.'],
    ['a-paperfleet', 'armour', 'S', 'The ships are paper. The enemy is rain.'],
  ]),
  ...W('smallworld', [
    ['w-hollow', 'gravity', 'S', 'The planet is hollow. You live on the inside.'],
    ['w-fast', 'time', 'S', 'A day is forty seconds.'],
    ['w-two', 'layout', 'M', 'There’s a second planet. You can jump at noon.'],
    ['w-shrink', 'size', 'S', 'It’s smaller each day.'],
    ['w-cube', 'gravity', 'M', 'It’s a cube. Mind the edges.'],
    ['w-dandelion', 'flower', 'S', 'The flower is a clock. Its seeds are what you have.'],
    ['w-giant', 'size', 'M', 'You’re as big as a hill. Tread carefully.'],
    ['w-night', 'dark', 'M', 'The sun is a lamp. Somebody has to carry it.', ['dark']],
    ['w-letters', 'goal', 'S', 'The Moths bring answers. Let them land.'],
    ['w-string', 'body', 'M', 'Everything is tied to its shadow.'],
    ['w-ocean', 'layout', 'S', 'It’s all sea, and one chair.'],
    ['w-choir', 'goal', 'M', 'Each land sings. Fly so that it’s a chord.'],
  ]),
  ...W('rush', [
    ['r-swapbodies', 'body', 'S', 'Everybody plays somebody else.'],
    ['r-floorlava', 'layout', 'S', 'The floor is a clock. Only the hand is solid.'],
    ['r-kind', 'goal', 'S', 'Points are what you give.'],
    ['r-oneroom', 'layout', 'M', 'All seven games at once, in one room.'],
    ['r-audience', 'luck', 'S', 'The crowd throws things in. It takes sides.'],
    ['r-slowmo', 'time', 'M', 'Time moves only when you do.'],
    ['r-ghosts', 'foes', 'S', 'Your rivals are your own last rounds.'],
    ['r-blindfold', 'dark', 'M', 'Sound only. An outline, at each bell.', ['dark']],
  ]),
  ...W('nexus', [
    ['x-upsidedown', 'layout', 'M', 'The city stands on its reflection. Doors are in water.'],
    ['x-nowords', 'speech', 'S', 'Nobody speaks. There are pictures over their heads.'],
    ['x-rhyme', 'speech', 'S', 'Everybody rhymes, and hates it.'],
    ['x-swap', 'roles', 'S', 'People have changed places. Gallow has the Lighthouse.'],
    ['x-market', 'price', 'S', 'Everything costs a memory. You get it back.'],
    ['x-rooftops', 'layout', 'M', 'The water’s higher. There are only roofs.'],
    ['x-carnival', 'roles', 'S', 'Everybody wears a mask of somebody else.'],
    ['x-smallsteps', 'size', 'S', 'You’re as tall as a cup.'],
  ]),
  ...W('all', [
    ['z-onecolour', 'sight', 'S', 'Only what matters has colour.'],
    ['z-echoes', 'body', 'M', 'Your Echo walks your way, ten minutes behind.'],
    ['z-song', 'sound', 'S', 'Each world’s music is another’s.'],
    ['z-borrow', 'price', 'S', 'Every ability is somebody’s. Ask, then give it back.'],
    ['z-halfway', 'doors', 'S', 'Doors lead to the place you left before last.'],
    ['z-shadow', 'body', 'M', 'Your shadow can be sent ahead.'],
    ['z-weather', 'sight', 'S', 'The weather is how Wren is.'],
    ['z-gentle', 'life', 'S', 'Nothing here can kill you, or be killed.'],
  ]),
];
export const MUT: Record<string, MutDef> = Object.fromEntries(MUTATORS.map((m) => [m.id, m]));

/** the first thirty (section 11), written and tested as rules in rules.ts */
export const FIRST30 = ['d-mirror', 'd-allies', 'd-inkblood', 'd-gifts', 'd-glass', 'd-tides', 'u-onekey', 's-night', 's-heavyair', 's-seaabove', 's-inktrail', 'n-guests', 'n-onetower', 'n-recycle', 'i-glass', 'i-moon', 'i-truce', 'i-smallmaus', 'g-guests', 'g-snow', 'a-sky', 'a-tow', 'a-lamps', 'w-hollow', 'w-fast', 'w-letters', 'r-kind', 'x-rhyme', 'z-onecolour', 'z-gentle'];
/** The ones a player can meet today. When a world gains its hook, add its id here: from then on it is dealt. */
export const LIVE = ['d-mirror', 'd-allies', 'd-inkblood', 'd-gifts', 'd-glass', 'd-tides', 'd-hunger', 'd-current', 'g-guests', 'g-snow', 'g-tidal', 'x-rhyme', 'z-onecolour', 'z-gentle'];

/** Is this rule in force in the player's Facet? */
export const on = (s: GameState, id: string) => !!s.refraction.plan?.muts.includes(id);
export function clash(a: MutDef, b: MutDef): boolean {
  return a.id === b.id || (a.world === b.world && a.slot === b.slot) || !!a.not?.some((t) => b.tags?.includes(t)) || !!b.not?.some((t) => a.tags?.includes(t));
}

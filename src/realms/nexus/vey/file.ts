// The file the Bureau of Arrivals keeps on you. Everything in it is true: it lists what you've really done, the way an office would.
import type { Line, Scene } from '../../../story/dialogue';
import type { GameState } from '../../../state/gamestate';
import { logOf, weight } from '../look/dust';
import { DRINKS } from './regulars';

const W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'], num = (n: number) => W[Math.floor(n)] ?? Math.floor(n).toLocaleString('en-GB'), some = (n: number, one: string, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`, Cap = (t: string) => t[0].toUpperCase() + t.slice(1), count = (r: Record<string, unknown> | undefined) => Object.values(r ?? {}).filter(Boolean).length, sum = (r: Record<string, number> | undefined) => Object.values(r ?? {}).reduce((a, b) => a + (b || 0), 0);
/** every entry that applies, oldest business first */
export function entries(s: GameState): string[] {
  const o: string[] = [], f = s.odyssey.flags, add = (on: unknown, t: () => string) => { if (on) o.push(t()); }, h = Math.floor(s.time.total / 3600), won = s.iron.won.filter(Boolean).length, rides = sum(s.rush.rounds);
  o.push(`Name given: ${s.odyssey.name || 'Diver'}. Name on file: withheld. Reason withheld: withheld.`);
  o.push(h < 1 ? 'Time present: under one hour. The subject has been advised that this is not long.' : `Time present: ${some(h, 'hour')}. The subject has not applied for any of them.`);
  add(s.deep.cleared > 0, () => `Entered the sea on business. Passed ${some(s.deep.cleared, 'keeper')} without an appointment.`);
  add(s.odyssey.lampsLit > 0, () => `Illuminations, unlicensed: ${num(s.odyssey.lampsLit)}. The Bureau’s own bulbs are now considered “dim”. See: complaints.`);
  add(s.time.byWorld.skyward > 60, () => 'Was seen above the city, being an aeroplane. No form exists. One has been started.');
  add(won, () => `Concluded ${some(won, 'engagement')} in a tank. Left the tank running. Fuel to be invoiced to the tank.`); add(s.iron.gallow === 'spared', () => 'Let a man go. The box for this is very small. It has been ticked very neatly.'); add(s.iron.gallow === 'sunk', () => 'One matter from the war. The page is blank. It isn’t a clerical error.');
  add(s.grotto.clicks > 0, () => `Touched a shell ${some(s.grotto.clicks, 'time')}. The shell has not complained.`); add(s.grotto.sleeps > 0, () => `Slept through ${some(s.grotto.sleeps, 'age')}. Did not sign out.`);
  add(rides, () => `Frivolity, competitive: ${some(rides, 'round')}. Won ${num(sum(s.rush.wins))}. The Bureau asks what was won.`);
  add(s.under.met, () => 'Came up through a drain. Arrivals by drain are to be stamped DEPARTED.'); add(s.under.falls > 2, () => `Fell. ${Cap(some(s.under.falls, 'time'))}. Each was reviewed and found to be downward.`);
  add(count(s.armada.won), () => `Took a ship out ${some(count(s.armada.won), 'time')} and, against the average, brought it back.`); add(s.armada.names.length, () => `Returned ${some(s.armada.names.length, 'name')} to the people they belonged to. The Bureau had them down as lost property.`); add(s.armada.mercies > 0, () => `Did not fire, when permitted to: ${some(s.armada.mercies, 'time')}. Under review. The review is going well.`);
  add(count(s.small.days), () => `Visited a planet smaller than this building. Wiped feet.`); add(s.small.watered > 0, () => `Watered things: ${num(s.small.watered)}. They grew. No further action.`);
  add(f.metPainter, () => 'Sat for a portrait. It’s a good likeness of somebody.'); add(f.bureauTicket, () => 'Holds ticket 4017. So does everybody.'); add(f.bureauAppealed, () => 'Appealed. The appeal arrived shortly after the subject did, by the same door.');
  add(Number(f.dogPats) > 0, () => `Has patted the dog ${some(Number(f.dogPats), 'time')}. This has been underlined by someone.`); add(DRINKS[String(f.drink)], () => `Drinks ${DRINKS[String(f.drink)].name}. Through a hatch. The Bureau has questions about the hatch.`); add(s.odyssey.session > 1, () => `This is session ${num(s.odyssey.session)}. The handwriting in the earlier files is also yours.`);
  return o;
}
const WHO: Record<string, string> = { late: 'the gentleman who was late', sweep: 'a sweeper', sleep: 'a sleeper', gull: 'a person with a gull', tiptoe: 'someone on tiptoe', waiter: 'a waiter', dogs: 'a walker of dogs (dogs unharmed)', hat: 'a man after his hat', ladder: 'the front of a ladder', ladder2: 'the back of a ladder', back: 'a man with a suitcase', waltz: 'half a waltz', waltz2: 'the other half of a waltz', stilts: 'a man on stilts', door: 'the bearer of a door', notes: 'our own man, taking notes', clerk: 'a member of the queue (place kept)' };
const clock = (t: number) => [Math.floor(t / 3600), Math.floor(t / 60) % 60, Math.floor(t) % 60].map((v) => String(v).padStart(2, '0')).join(':');
/** the other drawer: every one, with the time, a sheet at a time */
export function heads(s: GameState): Line[] {
  const f = s.odyssey.flags, l = logOf(f), n = Number(f.dust) || 0; if (!n) return []; const from = Number(f.headsAt ?? 0) % Math.max(1, l.length), page = l.slice(from, from + 6); f.headsAt = from + 6 >= l.length ? 0 : from + 6; const first = n - l.length + from + 1;
  return [{ s: 'narr', t: 'Behind it there’s a second folder, thinner, with a red edge.' }, { s: 'sys', t: `HEADS, SEPARATED FROM THEIR OWNERS: ${num(n)}. All since returned. None of them asked to be.` }, ...[0, 3].map((k) => page.slice(k, k + 3).map((q, i) => `No. ${first + k + i}, at ${clock(q.at)}: ${WHO[q.who] ?? 'a person'}.`).join('  ')).filter(Boolean).map((t) => ({ s: 'sys' as const, t })), { s: 'sys', t: weight(f) < n / 2 ? 'Conduct since: improved. The Bureau has no column for this, and has drawn one.' : 'Grounds given: none. Form 9 (Grounds) enclosed, blank, for convenience.' }];
}
/** it isn't all read out at once: four at a time, starting where you left off */
export function fileScene(s: GameState): Scene {
  const f = s.odyssey.flags, all = entries(s), at = Number(f.fileAt ?? 0) % all.length, page = Array.from({ length: Math.min(4, all.length) }, (_, i) => all[(at + i) % all.length]); f.fileAt = (at + page.length) % all.length;
  const L: Line[] = [{ s: 'narr', t: f.fileSeen ? 'Your drawer’s already open. It’s a bit fuller.' : 'A grey cabinet. One drawer’s open, about an inch. The label on it is your name, in handwriting you nearly know.' }, ...page.map((t) => ({ s: 'sys' as const, t })), ...heads(s), { s: 'narr', t: f.fileSeen ? 'You put it back. It’s quite a warm drawer.' : 'At the bottom, in pencil: “Seems all right.”' + (Number(f.dust) > 4 ? ' Somebody’s rubbed out “all”, and then “right”.' : '') + ' You put it back exactly where it was.' }]; return { id: 'bureau_file', lines: L, fx: { flags: { fileSeen: true } } };
}

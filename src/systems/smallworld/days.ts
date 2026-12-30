// The ten days, and every free one after (docs/worlds/smallworld.md §8). A day passes when you ring the bell by the chair.
import { mulberry32 } from '../../engine/rng';
import { KINDS, type Kind, type Plan } from './sky';
import { bite, hearts, STORY, type SmallState } from './state';
export interface Day { id: string; n: number; name: string; word: string; /** what to do, in one line */ do: string; kind: 'air' | 'foot'; raiders?: Kind[]; most?: number; goal?: Plan['goal']; need?: number }
export const DAYS: Day[] = [
  { id: 'noon', n: 1, name: 'Noon', word: 'They come for the warm.', do: 'Keep the Moths off the flower', kind: 'air', raiders: ['moth', 'moth', 'moth'], most: 2, goal: 'down', need: 3 },
  { id: 'post', n: 2, name: 'Post', word: 'One of them has an address on it.', do: 'Carry the letter to the Lamp City', kind: 'foot' },
  { id: 'edge', n: 3, name: 'Over the Edge', word: 'Nobody can see through a planet.', do: 'Bring down five: go round, come out behind', kind: 'air', raiders: ['moth', 'swift', 'moth', 'swift', 'swift'], most: 3, goal: 'down', need: 5 },
  { id: 'rain', n: 4, name: 'Rain for One', word: 'The Sand Triangles have been very polite about it.', do: 'Fly rings round the cloud, three times', kind: 'air', raiders: ['moth', 'moth'], most: 1, goal: 'rain', need: 3 },
  { id: 'walls', n: 5, name: 'The Wall Behind It', word: 'It folds as it goes.', do: 'Get past six paper walls', kind: 'air', raiders: ['folder', 'folder', 'moth'], most: 2, goal: 'walls', need: 6 },
  { id: 'sea', n: 6, name: 'The Wrong Side of the Sea', word: 'Somebody has written ahead for a berth.', do: 'Raise the Little Harbour', kind: 'foot' },
  { id: 'mirror', n: 7, name: 'What You Did Three Seconds Ago', word: 'It isn’t following you. It is remembering you.', do: 'Three Mirrors', kind: 'air', raiders: ['mirror', 'moth', 'mirror', 'moth', 'mirror'], most: 2, goal: 'down', need: 5 },
  { id: 'suns', n: 8, name: 'Two Suns', word: 'The moon is in the way.', do: 'Eight down, by lamplight', kind: 'air', raiders: ['moth', 'moth', 'swift', 'moth', 'folder', 'swift', 'moth', 'moth'], most: 3, goal: 'down', need: 8 },
  { id: 'kites', n: 9, name: 'Kite Day', word: 'The whole city has come out. Mind where you step.', do: 'Cut both Kites loose', kind: 'air', raiders: ['kite', 'moth', 'moth', 'swift', 'kite'], most: 2, goal: 'down', need: 5 },
  { id: 'unsent', n: 10, name: 'The Unsent', word: 'This one is addressed.', do: 'Find the side it can’t fold', kind: 'air', raiders: ['unsent'], most: 1, goal: 'unsent', need: 1 },
];
export const nextDay = (s: SmallState): Day | null => DAYS.find((d) => !s.days[d.id]) ?? null;
/** a free noon: more to do each time, up to fourteen points of trouble */
export function freeDay(s: SmallState, seed = s.bells): Day {
  const R = mulberry32(seed * 131 + 9), done = STORY.filter((d) => s.days[d]).length, pool = (['moth', 'swift', 'folder', 'mirror', 'kite'] as Kind[]).filter((_, i) => done >= [0, 3, 5, 7, 9][i]), list: Kind[] = []; let pts = Math.min(14, 3 + Math.floor(s.bells / 2)); while (pts > 0) { const c = pool.filter((k) => KINDS[k].cost <= pts), k = c[Math.floor(R() * c.length)]; list.push(k); pts -= KINDS[k].cost; }
  return { id: 'free', n: 0, name: 'Noon again', word: ['Noon comes round often here.', 'Same sun, new shadows.', 'They wrote ahead this time.', 'Aster has put the kettle on already.'][Math.floor(R() * 4)], do: `${list.length} over the horizon`, kind: 'air', raiders: list, most: 4, goal: 'down', need: list.length };
}
export function planFor(d: Day, s: SmallState, level: Plan['level']): Plan { return { id: d.id, raiders: d.raiders ?? [], most: d.most ?? 3, goal: d.goal ?? 'down', need: d.need ?? 1, bite: bite(s), hearts: hearts(s), level }; }
export const lapPlan = (s: SmallState, level: Plan['level']): Plan => ({ id: 'lap', raiders: [], most: 0, goal: 'lap', need: 8, bite: bite(s), hearts: hearts(s), level });

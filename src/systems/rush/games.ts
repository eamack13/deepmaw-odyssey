// The booths that are open, in the order they stand.
import type { MiniGame } from './game';
import { tinmaus } from './tinmaus';
import { duel } from './duel';
import { puffer } from './puffer';
import { sitting } from './sitting';

export const GAMES = [tinmaus, duel, puffer, sitting] as unknown as MiniGame[];
export const GAME: Record<string, MiniGame> = Object.fromEntries(GAMES.map((g) => [g.id, g]));

// The Small World: see docs/worlds/smallworld.md. Nothing in the city leads here until it is built.
import type { Game } from '../../engine/game';
import type { Realm } from '../../engine/realm';

export function smallworldRealm(game: Game): Realm {
  return { id: 'smallworld', dim: '3d', world: 'smallworld', enter() {}, update() { game.travel('nexus3d'); }, render() {}, exit() { return {}; } };
}

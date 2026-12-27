// The Rush: see docs/worlds/rush.md. Nothing in the city leads here until it is built.
import type { Game } from '../../engine/game';
import type { Realm } from '../../engine/realm';

export function rushRealm(game: Game): Realm {
  return { id: 'rush', dim: '3d', world: 'nexus', enter() {}, update() { game.travel('nexus3d', undefined, { kind: 'fold', fromCol: '#141a2e', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus', dur: 2.4, forms: ['diver', 'diver'] }); }, render() {}, exit() { return {}; } };
}

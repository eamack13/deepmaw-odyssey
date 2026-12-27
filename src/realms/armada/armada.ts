// The Grey Armada: see docs/worlds/armada.md. Nothing in the city leads here until it is built.
import type { Game } from '../../engine/game';
import type { Realm } from '../../engine/realm';

export function armadaRealm(game: Game): Realm {
  return { id: 'armada', dim: '3d', world: 'armada', enter() {}, update() { game.travel('nexus3d', undefined, { kind: 'fold', fromCol: '#141a2e', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus', dur: 2.4, forms: ['diver', 'diver'] }); }, render() {}, exit() { return {}; } };
}

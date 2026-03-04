import { type AIPlayer } from './types';
import { type GameState, type GameAction, GamePhase } from '../engine/gameState';
import { tilesMatch, tileToString, TileKind } from '../engine/tiles';
import { rankTilesForDiscard } from './shanten';
import { isWinningHandFromTiles } from '../engine/winDetection';

/**
 * Easy AI:
 * - Uses shanten but makes suboptimal choices ~30% of the time
 * - No defensive play
 * - Calls melds aggressively
 */
export const easyAI: AIPlayer = {
  decideAction(state: GameState, playerIndex: number): GameAction {
    const player = state.players[playerIndex];

    // Drawing phase — draw a tile
    if (state.phase === GamePhase.Drawing && state.activePlayer === playerIndex) {
      return { type: 'draw' };
    }

    // Discarding phase — pick a tile to discard
    if (state.phase === GamePhase.Discarding && state.activePlayer === playerIndex) {
      // Check for win first
      if (isWinningHandFromTiles(player.hand, player.melds)) {
        return { type: 'win' };
      }

      // Check for concealed kong
      const counts = new Map<string, number>();
      player.hand.forEach(t => {
        const key = tileToString(t);
        counts.set(key, (counts.get(key) || 0) + 1);
      });
      for (const [key, count] of counts) {
        if (count === 4) {
          const tile = player.hand.find(t => tileToString(t) === key);
          if (tile) return { type: 'concealed_kong', tileId: tile.id };
        }
      }

      // Rank tiles and discard
      const ranked = rankTilesForDiscard(player.hand, player.melds.length);

      // 30% chance of suboptimal play: pick from bottom half
      if (Math.random() < 0.3 && ranked.length > 2) {
        const bottomHalf = ranked.slice(0, Math.ceil(ranked.length / 2));
        const pick = bottomHalf[Math.floor(Math.random() * bottomHalf.length)];
        return { type: 'discard', tileId: pick.id };
      }

      // Optimal: discard the least useful tile (first in ranked)
      return { type: 'discard', tileId: ranked[0].id };
    }

    // Call window — decide whether to call
    if (state.phase === GamePhase.CallWindow && state.lastDiscard && state.lastDiscard.player !== playerIndex) {
      const discard = state.lastDiscard.tile;

      // Check win first
      const handWithDiscard = [...player.hand, discard];
      if (isWinningHandFromTiles(handWithDiscard, player.melds)) {
        return { type: 'win' };
      }

      // Aggressively call pong/kong
      const matchCount = player.hand.filter(t => tilesMatch(t, discard)).length;
      if (matchCount >= 3) return { type: 'kong' };
      if (matchCount >= 2) return { type: 'pong' };

      // Aggressively call chow (if next in turn)
      const nextPlayer = (state.lastDiscard.player + 1) % 4;
      if (nextPlayer === playerIndex && discard.kind === TileKind.Suited) {
        const chowTiles = findChowTiles(player.hand, discard);
        if (chowTiles) return { type: 'chow', tiles: chowTiles };
      }

      return { type: 'pass' };
    }

    return { type: 'pass' };
  },
};

function findChowTiles(hand: any[], discard: any): [string, string] | null {
  const suit = tileToString(discard)[0];
  const rank = Number(tileToString(discard).slice(1));
  const handStrs = hand.map((t: any) => ({ str: tileToString(t), tile: t }));

  const sequences: [number, number][] = [
    [rank - 2, rank - 1],
    [rank - 1, rank + 1],
    [rank + 1, rank + 2],
  ];

  for (const [r1, r2] of sequences) {
    if (r1 >= 1 && r1 <= 9 && r2 >= 1 && r2 <= 9) {
      const s1 = `${suit}${r1}`;
      const s2 = `${suit}${r2}`;
      const t1 = handStrs.find((h: any) => h.str === s1);
      const t2 = handStrs.find((h: any) => h.str === s2 && h.tile.id !== t1?.tile.id);
      if (t1 && t2) {
        return [t1.tile.id, t2.tile.id];
      }
    }
  }
  return null;
}

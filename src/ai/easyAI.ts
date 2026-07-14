import { type AIPlayer } from './types';
import { type GameState, type GameAction, GamePhase } from '../engine/gameState';
import { tilesMatch, tileToString, TileKind } from '../engine/tiles';
import { rankTilesForDiscard } from './shanten';
import { meetsWinRequirement } from '../engine/winCheck';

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
      const selfDrawContext = {
        kongReplacement: !!state.lastDrawFromDeadWall,
        lastTile: state.wall.live.length === 0,
      };
      if (meetsWinRequirement(player.hand, player.melds, player.bonusTiles, state, playerIndex, true, selfDrawContext)) {
        return { type: 'win', player: playerIndex };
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

      // 30% chance of suboptimal play: ranked is best-discard-first, so the
      // BACK half holds the useful tiles — sample from there to play worse
      if (Math.random() < 0.3 && ranked.length > 2) {
        const backHalf = ranked.slice(Math.floor(ranked.length / 2));
        const pick = backHalf[Math.floor(Math.random() * backHalf.length)];
        return { type: 'discard', tileId: pick.id };
      }

      // Optimal: discard the least useful tile (first in ranked)
      return { type: 'discard', tileId: ranked[0].id };
    }

    // Call window — decide whether to call
    if (state.phase === GamePhase.CallWindow && state.lastDiscard && state.lastDiscard.player !== playerIndex) {
      const discard = state.lastDiscard.tile;

      // Check win first
      const callContext = {
        robbedKong: !!state.lastDiscard.isKongRob,
        lastTile: state.wall.live.length === 0,
      };
      const handWithDiscard = [...player.hand, discard];
      if (meetsWinRequirement(handWithDiscard, player.melds, player.bonusTiles, state, playerIndex, false, callContext)) {
        return { type: 'win', player: playerIndex };
      }

      // Rob-the-kong window: only win or pass
      if (state.lastDiscard.isKongRob) return { type: 'pass' };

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

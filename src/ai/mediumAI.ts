import { type AIPlayer } from './types';
import { type GameState, type GameAction, GamePhase } from '../engine/gameState';
import { tilesMatch, tileToString, TileKind } from '../engine/tiles';
import { calculateShanten, rankTilesForDiscard } from './shanten';
import { meetsWinRequirement } from '../engine/winCheck';

/**
 * Medium AI:
 * - Accurate shanten-based decisions
 * - Basic defense: avoids discarding tiles that opponents recently called for
 * - Considers faan potential when calling melds
 * - Selective about calling chow/pong (won't call if it worsens hand)
 */
export const mediumAI: AIPlayer = {
  decideAction(state: GameState, playerIndex: number): GameAction {
    const player = state.players[playerIndex];

    // Drawing phase
    if (state.phase === GamePhase.Drawing && state.activePlayer === playerIndex) {
      return { type: 'draw' };
    }

    // Discarding phase
    if (state.phase === GamePhase.Discarding && state.activePlayer === playerIndex) {
      // Check for win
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

      // Rank tiles with defense awareness
      const ranked = rankTilesForDiscard(player.hand, player.melds.length);
      const dangerousTiles = getDangerousTiles(state, playerIndex);

      // Prefer safe tiles among equal-value discards
      const safeSorted = [...ranked];
      safeSorted.sort((a, b) => {
        const aStr = tileToString(a);
        const bStr = tileToString(b);
        const aDanger = dangerousTiles.has(aStr) ? 1 : 0;
        const bDanger = dangerousTiles.has(bStr) ? 1 : 0;
        // If shanten impact is similar, prefer the safer tile
        const aIdx = ranked.indexOf(a);
        const bIdx = ranked.indexOf(b);
        if (Math.abs(aIdx - bIdx) <= 2) {
          return aDanger - bDanger;
        }
        return aIdx - bIdx;
      });

      return { type: 'discard', tileId: safeSorted[0].id };
    }

    // Call window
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

      // Only call if it improves shanten
      const currentShanten = calculateShanten(player.hand, player.melds.length);

      // Check kong
      const matchCount = player.hand.filter(t => tilesMatch(t, discard)).length;
      if (matchCount >= 3) {
        return { type: 'kong' };
      }

      // Check pong — only if it improves hand
      if (matchCount >= 2) {
        const afterPong = player.hand.filter(t => !tilesMatch(t, discard));
        const newShanten = calculateShanten(afterPong, player.melds.length + 1);
        if (newShanten < currentShanten) {
          return { type: 'pong' };
        }
      }

      // Check chow — only if next in turn and improves hand
      const nextPlayer = (state.lastDiscard.player + 1) % 4;
      if (nextPlayer === playerIndex && discard.kind === TileKind.Suited) {
        const chowTiles = findChowTiles(player.hand, discard);
        if (chowTiles) {
          const afterChow = player.hand.filter(t =>
            t.id !== chowTiles[0] && t.id !== chowTiles[1]
          );
          const newShanten = calculateShanten(afterChow, player.melds.length + 1);
          if (newShanten < currentShanten) {
            return { type: 'chow', tiles: chowTiles };
          }
        }
      }

      return { type: 'pass' };
    }

    return { type: 'pass' };
  },
};

/**
 * Get tiles that opponents have been calling for (dangerous to discard).
 */
function getDangerousTiles(state: GameState, playerIndex: number): Set<string> {
  const dangerous = new Set<string>();
  for (let i = 0; i < 4; i++) {
    if (i === playerIndex) continue;
    // Tiles that appear in opponent melds are "hot" suit/values
    for (const meld of state.players[i].melds) {
      for (const tile of meld.tiles) {
        const str = tileToString(tile);
        const suit = str[0];
        const rank = Number(str.slice(1));
        dangerous.add(str);
        // Adjacent tiles are also somewhat dangerous
        if (['b', 'c', 'd'].includes(suit) && !isNaN(rank)) {
          if (rank > 1) dangerous.add(`${suit}${rank - 1}`);
          if (rank < 9) dangerous.add(`${suit}${rank + 1}`);
        }
      }
    }
  }
  return dangerous;
}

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

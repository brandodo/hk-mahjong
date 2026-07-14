import { type AIPlayer } from './types';
import { type GameState, type GameAction, GamePhase } from '../engine/gameState';
import { type Tile, tilesMatch, tileToString, TileKind } from '../engine/tiles';
import { calculateShanten, rankTilesForDiscard } from './shanten';
import { meetsWinRequirement } from '../engine/winCheck';

/**
 * Hard AI:
 * - Tracks all discards to model what tiles remain
 * - Defensive play: identifies safe tiles based on opponent discards
 * - Switches to full defense when opponents appear close to winning
 * - Only calls melds when it clearly improves the hand
 */
export const hardAI: AIPlayer = {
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

      // Check for concealed kong (keep hand concealed for scoring bonus if close to win)
      const currentShanten = calculateShanten(player.hand, player.melds.length);
      if (currentShanten > 1) {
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
      }

      // Assess danger level of opponents
      const opponentDanger = assessOpponentDanger(state, playerIndex);
      const defensive = opponentDanger > 0.6;

      // Rank tiles
      const ranked = rankTilesForDiscard(player.hand, player.melds.length);
      const safetyScores = computeSafetyScores(state, playerIndex);

      if (defensive) {
        // Full defense: prioritize safety over hand improvement
        const safeSorted = [...ranked];
        safeSorted.sort((a, b) => {
          const aSafe = safetyScores.get(tileToString(a)) ?? 0;
          const bSafe = safetyScores.get(tileToString(b)) ?? 0;
          // Higher safety = better discard candidate
          return bSafe - aSafe;
        });
        return { type: 'discard', tileId: safeSorted[0].id };
      }

      // Normal play: balance shanten improvement with safety
      const safeSorted = [...ranked];
      safeSorted.sort((a, b) => {
        const aIdx = ranked.indexOf(a);
        const bIdx = ranked.indexOf(b);
        const aSafe = safetyScores.get(tileToString(a)) ?? 0;
        const bSafe = safetyScores.get(tileToString(b)) ?? 0;
        // Weighted: 70% hand value, 30% safety
        const aScore = aIdx * 0.7 - aSafe * 0.3;
        const bScore = bIdx * 0.7 - bSafe * 0.3;
        return aScore - bScore;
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

      const currentShanten = calculateShanten(player.hand, player.melds.length);

      // In defensive mode, don't call unless winning
      const opponentDanger = assessOpponentDanger(state, playerIndex);
      if (opponentDanger > 0.7) {
        return { type: 'pass' };
      }

      // Kong — always call (free tile + scoring bonus)
      const matchCount = player.hand.filter(t => tilesMatch(t, discard)).length;
      if (matchCount >= 3) {
        return { type: 'kong' };
      }

      // Pong — only if significantly improves hand (shanten drop of 1+)
      if (matchCount >= 2) {
        const afterPong = player.hand.filter(t => !tilesMatch(t, discard));
        const newShanten = calculateShanten(afterPong, player.melds.length + 1);
        if (newShanten < currentShanten - 0) {
          return { type: 'pong' };
        }
      }

      // Chow — only if next in turn and improves shanten
      const nextPlayer = (state.lastDiscard.player + 1) % 4;
      if (nextPlayer === playerIndex && discard.kind === TileKind.Suited) {
        const chowTiles = findChowTiles(player.hand, discard);
        if (chowTiles) {
          const afterChow = player.hand.filter(t =>
            t.id !== chowTiles[0] && t.id !== chowTiles[1]
          );
          const newShanten = calculateShanten(afterChow, player.melds.length + 1);
          // Only call chow if it drops shanten AND we're not near tenpai (to keep hand concealed)
          if (newShanten < currentShanten && currentShanten > 1) {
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
 * Assess how dangerous opponents are (0 = safe, 1 = very dangerous).
 * Based on: few tiles in hand, many melds, few discards recently.
 */
function assessOpponentDanger(state: GameState, playerIndex: number): number {
  let maxDanger = 0;
  for (let i = 0; i < 4; i++) {
    if (i === playerIndex) continue;
    const opp = state.players[i];
    // Fewer hand tiles + more melds = closer to winning
    const handSize = opp.hand.length;
    const meldCount = opp.melds.length;
    // Low hand size with many melds is dangerous
    const danger = (meldCount * 0.2) + ((13 - handSize) * 0.05);
    maxDanger = Math.max(maxDanger, Math.min(1, danger));
  }
  return maxDanger;
}

/**
 * Compute safety scores for tiles. Higher = safer to discard.
 * Based on: tiles already discarded by opponents (safe to discard same),
 * tiles visible in melds, remaining wall size.
 */
function computeSafetyScores(state: GameState, playerIndex: number): Map<string, number> {
  const scores = new Map<string, number>();

  // Count all visible tiles (discards + melds)
  const visibleCounts = new Map<string, number>();
  for (let i = 0; i < 4; i++) {
    for (const d of state.players[i].discards) {
      const str = tileToString(d.tile);
      visibleCounts.set(str, (visibleCounts.get(str) || 0) + 1);
    }
    for (const meld of state.players[i].melds) {
      for (const tile of meld.tiles) {
        const str = tileToString(tile);
        visibleCounts.set(str, (visibleCounts.get(str) || 0) + 1);
      }
    }
  }

  // Tiles in own hand
  const player = state.players[playerIndex];
  for (const tile of player.hand) {
    const str = tileToString(tile);
    const visible = (visibleCounts.get(str) || 0);
    // More copies visible = safer (less likely opponent needs it)
    // 4 copies of each tile; if 3 visible, the 4th is very safe
    let safety = visible * 0.3;

    // Terminals and honors are generally safer
    if (tile.kind === TileKind.Wind || tile.kind === TileKind.Dragon) {
      safety += 0.1;
    } else if (tile.kind === TileKind.Suited) {
      const rank = Number(tileToString(tile).slice(1));
      if (rank === 1 || rank === 9) safety += 0.1;
    }

    // Tiles that opponents have discarded are safer
    for (let i = 0; i < 4; i++) {
      if (i === playerIndex) continue;
      if (state.players[i].discards.some(d => tileToString(d.tile) === str)) {
        safety += 0.2;
      }
    }

    scores.set(str, Math.max(scores.get(str) || 0, safety));
  }

  return scores;
}

function findChowTiles(hand: Tile[], discard: any): [string, string] | null {
  const suit = tileToString(discard)[0];
  const rank = Number(tileToString(discard).slice(1));
  const handStrs = hand.map(t => ({ str: tileToString(t), tile: t }));

  const sequences: [number, number][] = [
    [rank - 2, rank - 1],
    [rank - 1, rank + 1],
    [rank + 1, rank + 2],
  ];

  for (const [r1, r2] of sequences) {
    if (r1 >= 1 && r1 <= 9 && r2 >= 1 && r2 <= 9) {
      const s1 = `${suit}${r1}`;
      const s2 = `${suit}${r2}`;
      const t1 = handStrs.find(h => h.str === s1);
      const t2 = handStrs.find(h => h.str === s2 && h.tile.id !== t1?.tile.id);
      if (t1 && t2) {
        return [t1.tile.id, t2.tile.id];
      }
    }
  }
  return null;
}

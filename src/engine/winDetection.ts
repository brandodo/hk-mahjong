import { type Tile, tileToString } from './tiles';

/**
 * Check if tile notations form a winning hand.
 * Accepts 14 tile notation strings (e.g. "b1", "we", "dr").
 * For hands with exposed melds, pass only the concealed tiles + winning tile,
 * and the number of melds already formed.
 */
export function isWinningHand(tileNotations: string[], existingMelds: number = 0): boolean {
  const targetMelds = 4 - existingMelds;
  if (tileNotations.length !== targetMelds * 3 + 2) return false;
  if (checkThirteenOrphans(tileNotations) && existingMelds === 0) return true;
  if (checkSevenPairs(tileNotations) && existingMelds === 0) return true;
  return checkStandardHand(tileNotations, targetMelds);
}

function checkThirteenOrphans(tiles: string[]): boolean {
  if (tiles.length !== 14) return false;
  const required = ['b1','b9','c1','c9','d1','d9','we','ws','ww','wn','dr','dg','dw'];
  const counts = new Map<string, number>();
  tiles.forEach(t => counts.set(t, (counts.get(t) || 0) + 1));
  const hasAll = required.every(r => (counts.get(r) || 0) >= 1);
  if (!hasAll) return false;
  // 14th tile must be one of the 13 (forming a pair)
  return required.some(r => (counts.get(r) || 0) >= 2);
}

function checkSevenPairs(tiles: string[]): boolean {
  if (tiles.length !== 14) return false;
  const counts = new Map<string, number>();
  tiles.forEach(t => counts.set(t, (counts.get(t) || 0) + 1));
  const values = [...counts.values()];
  // All counts must be exactly 2 (7 pairs of distinct tiles)
  return values.length === 7 && values.every(c => c === 2);
}

function checkStandardHand(tiles: string[], targetMelds: number): boolean {
  const sorted = [...tiles].sort();
  return tryMelds(sorted, 0, false, targetMelds);
}

function tryMelds(tiles: string[], meldsFound: number, hasPair: boolean, targetMelds: number): boolean {
  if (tiles.length === 0) return meldsFound === targetMelds && hasPair;

  // Try pair (if we don't have one yet)
  if (!hasPair && tiles.length >= 2 && tiles[0] === tiles[1]) {
    const remaining = tiles.slice(2);
    if (tryMelds(remaining, meldsFound, true, targetMelds)) return true;
  }

  // Try three-of-a-kind (pong)
  if (tiles.length >= 3 && tiles[0] === tiles[1] && tiles[1] === tiles[2]) {
    const remaining = tiles.slice(3);
    if (tryMelds(remaining, meldsFound + 1, hasPair, targetMelds)) return true;
  }

  // Try sequence (chow) — only for suited tiles
  if (tiles.length >= 3) {
    const first = tiles[0];
    const suit = first[0];
    const rank = Number(first.slice(1));
    if (['b','c','d'].includes(suit) && !isNaN(rank) && rank <= 7) {
      const second = `${suit}${rank + 1}`;
      const third = `${suit}${rank + 2}`;
      const idx2 = tiles.indexOf(second, 1);
      if (idx2 > 0) {
        const idx3 = tiles.indexOf(third, idx2 + 1);
        if (idx3 > 0) {
          const remaining = [...tiles];
          remaining.splice(idx3, 1);
          remaining.splice(idx2, 1);
          remaining.splice(0, 1);
          if (tryMelds(remaining, meldsFound + 1, hasPair, targetMelds)) return true;
        }
      }
    }
  }

  return false;
}

/**
 * Check if a full hand (concealed tiles + melds) is a winning hand.
 * Used by the game engine with actual Tile objects.
 */
export function isWinningHandFromTiles(concealedTiles: Tile[], melds: Array<{ tiles: Tile[] }>): boolean {
  const notations = concealedTiles.map(t => tileToString(t));
  return isWinningHand(notations, melds.length);
}

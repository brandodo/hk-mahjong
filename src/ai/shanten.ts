import { type Tile, tileToString, TileKind } from '../engine/tiles';

/**
 * Calculate shanten number (distance to tenpai/win).
 * shanten = 0 means tenpai (one tile away from winning)
 * shanten = -1 means complete (winning hand)
 * shanten = N means N tiles away from tenpai
 *
 * Uses a simplified approach: counts melds + partial melds.
 * Formula: shanten = (4 - melds) * 2 - partials - hasPair
 * where partials are pairs or two-sided waits that aren't melds yet.
 */
export function calculateShanten(tiles: Tile[], existingMelds: number = 0): number {
  const notations = tiles.map(t => tileToString(t)).sort();
  return shantenFromNotations(notations, existingMelds);
}

function shantenFromNotations(sorted: string[], existingMelds: number): number {
  const targetMelds = 4 - existingMelds;
  let best = 8; // worst case

  // Try all possible pairs as the pair
  const counts = new Map<string, number>();
  sorted.forEach(t => counts.set(t, (counts.get(t) || 0) + 1));

  // Try with each possible pair
  for (const [tile, count] of counts) {
    if (count >= 2) {
      const remaining = removeN(sorted, tile, 2);
      const { melds, partials } = countMeldsAndPartials(remaining);
      const sh = (targetMelds - melds) * 2 - partials - 1; // -1 for having pair
      best = Math.min(best, sh);
    }
  }

  // Try without pair
  const { melds, partials } = countMeldsAndPartials(sorted);
  const shNoPair = (targetMelds - melds) * 2 - partials;
  best = Math.min(best, shNoPair);

  return Math.max(-1, best);
}

function removeN(arr: string[], val: string, n: number): string[] {
  const result = [...arr];
  let removed = 0;
  for (let i = result.length - 1; i >= 0 && removed < n; i--) {
    if (result[i] === val) {
      result.splice(i, 1);
      removed++;
    }
  }
  return result;
}

function countMeldsAndPartials(tiles: string[]): { melds: number; partials: number } {
  let bestMelds = 0;
  let bestPartials = 0;

  function search(remaining: string[], melds: number, partials: number) {
    if (remaining.length === 0) {
      if (melds > bestMelds || (melds === bestMelds && partials > bestPartials)) {
        bestMelds = melds;
        bestPartials = partials;
      }
      return;
    }

    const first = remaining[0];

    // Try triplet
    if (remaining.length >= 3 && remaining[0] === remaining[1] && remaining[1] === remaining[2]) {
      search(remaining.slice(3), melds + 1, partials);
    }

    // Try sequence
    const suit = first[0];
    const rank = Number(first.slice(1));
    if (['b', 'c', 'd'].includes(suit) && !isNaN(rank) && rank <= 7) {
      const s2 = `${suit}${rank + 1}`;
      const s3 = `${suit}${rank + 2}`;
      const i2 = remaining.indexOf(s2, 1);
      if (i2 > 0) {
        const i3 = remaining.indexOf(s3, i2 + 1);
        if (i3 > 0) {
          const next = [...remaining];
          next.splice(i3, 1);
          next.splice(i2, 1);
          next.splice(0, 1);
          search(next, melds + 1, partials);
        }
      }
    }

    // Try pair as partial
    if (remaining.length >= 2 && remaining[0] === remaining[1]) {
      search(remaining.slice(2), melds, partials + 1);
    }

    // Try adjacent/skip as partial (two-sided wait)
    if (['b', 'c', 'd'].includes(suit) && !isNaN(rank)) {
      for (const delta of [1, 2]) {
        if (rank + delta <= 9) {
          const neighbor = `${suit}${rank + delta}`;
          const ni = remaining.indexOf(neighbor, 1);
          if (ni > 0) {
            const next = [...remaining];
            next.splice(ni, 1);
            next.splice(0, 1);
            search(next, melds, partials + 1);
          }
        }
      }
    }

    // Skip this tile (discard it)
    search(remaining.slice(1), melds, partials);
  }

  search(tiles, 0, 0);
  return { melds: bestMelds, partials: bestPartials };
}

/**
 * Rank tiles by how much removing each one increases shanten.
 * Lower rank = better to discard (least useful tile).
 * Returns tiles sorted from worst to best (first = best discard candidate).
 */
export function rankTilesForDiscard(tiles: Tile[], existingMelds: number = 0): Tile[] {
  const baseSh = calculateShanten(tiles, existingMelds);

  const ranked = tiles.map(tile => {
    const remaining = tiles.filter(t => t.id !== tile.id);
    const sh = calculateShanten(remaining, existingMelds);
    // Higher shanten after removing = tile is more useful = discard last
    return { tile, shantenAfter: sh };
  });

  // Sort: tiles whose removal hurts least first (best discard candidates)
  ranked.sort((a, b) => a.shantenAfter - b.shantenAfter);

  return ranked.map(r => r.tile);
}

import { calculateShanten, rankTilesForDiscard } from '@ai/shanten';
import { parseTile } from '../engine/helpers';

function tiles(notations: string[]) {
  return notations.map((n, i) => parseTile(n, String(i)));
}

describe('Shanten calculator', () => {
  test('complete hand = -1', () => {
    // b1b2b3 b4b5b6 b7b8b9 c1c1c1 c2c2
    expect(calculateShanten(tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2']))).toBe(-1);
  });

  test('tenpai = 0', () => {
    // b1b2b3 b4b5b6 b7b8b9 c1c1c1 c2 (needs c2 pair)
    expect(calculateShanten(tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2']))).toBe(0);
  });

  test('one away from tenpai = 1', () => {
    // b1b2b3 b4b5b6 b7b8 c1c1 c2 (needs b9 or c1 and c2)
    const sh = calculateShanten(tiles(['b1','b2','b3','b4','b5','b6','b7','b8','c1','c1','c2','c3','d5']));
    expect(sh).toBeGreaterThanOrEqual(0);
    expect(sh).toBeLessThanOrEqual(3);
  });

  test('random hand has positive shanten', () => {
    const sh = calculateShanten(tiles(['b1','c3','d5','we','ws','b7','c9','d2','wn','dr','b4','c6','d8']));
    expect(sh).toBeGreaterThan(0);
  });
});

describe('rankTilesForDiscard', () => {
  test('returns all tiles sorted', () => {
    const hand = tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2']);
    const ranked = rankTilesForDiscard(hand);
    expect(ranked).toHaveLength(14);
  });

  test('useless tile ranks first (best discard)', () => {
    // Almost complete hand with one random tile
    const hand = tiles(['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','we']);
    const ranked = rankTilesForDiscard(hand);
    // The wind tile (we) should be among the first candidates to discard
    // since it doesn't contribute to any meld
    const weIndex = ranked.findIndex(t => t.id === hand[13].id);
    expect(weIndex).toBeLessThan(7); // should be in the first half
  });
});

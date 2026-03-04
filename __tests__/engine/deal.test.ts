import { dealTiles, type DealtHands } from '@engine/deal';
import { buildWall } from '@engine/wall';
import { TileKind } from '@engine/tiles';

describe('Dealing', () => {
  test('East gets 14 tiles, others get 13', () => {
    const result = dealTiles(buildWall(42));
    expect(result.hands[0]).toHaveLength(14); // East
    expect(result.hands[1]).toHaveLength(13); // South
    expect(result.hands[2]).toHaveLength(13); // West
    expect(result.hands[3]).toHaveLength(13); // North
  });

  test('bonus tiles are separated into bonus arrays', () => {
    const result = dealTiles(buildWall(42));
    for (let i = 0; i < 4; i++) {
      // No bonus tiles in hand
      const bonusInHand = result.hands[i].filter(t => t.kind === TileKind.Bonus);
      expect(bonusInHand).toHaveLength(0);
    }
  });

  test('total tiles dealt + remaining wall = 144', () => {
    const result = dealTiles(buildWall(42));
    const dealt = result.hands.flat().length + result.bonusTiles.flat().length;
    const remaining = result.wall.live.length + result.wall.dead.length;
    expect(dealt + remaining).toBe(144);
  });
});

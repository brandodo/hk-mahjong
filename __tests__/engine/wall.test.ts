import { buildWall, type Wall } from '@engine/wall';

describe('Wall', () => {
  test('wall contains all 144 tiles', () => {
    const wall = buildWall();
    const total = wall.live.length + wall.dead.length;
    expect(total).toBe(144);
  });

  test('dead wall has 14 tiles', () => {
    const wall = buildWall();
    expect(wall.dead).toHaveLength(14);
  });

  test('live wall has 130 tiles', () => {
    const wall = buildWall();
    expect(wall.live).toHaveLength(130);
  });

  test('wall is shuffled (not in creation order)', () => {
    const wall1 = buildWall(1);
    const wall2 = buildWall(2);
    const ids1 = wall1.live.map(t => t.id).join(',');
    const ids2 = wall2.live.map(t => t.id).join(',');
    expect(ids1).not.toBe(ids2);
  });

  test('same seed produces same wall', () => {
    const wall1 = buildWall(42);
    const wall2 = buildWall(42);
    expect(wall1.live.map(t => t.id)).toEqual(wall2.live.map(t => t.id));
  });
});

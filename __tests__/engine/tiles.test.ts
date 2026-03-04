import { createTileSet, Suit, TileKind, type Tile } from '@engine/tiles';

describe('Tile types', () => {
  test('full tile set has 144 tiles', () => {
    const tiles = createTileSet();
    expect(tiles).toHaveLength(144);
  });

  test('has 108 suited tiles (3 suits x 9 ranks x 4 copies)', () => {
    const tiles = createTileSet();
    const suited = tiles.filter(t => t.kind === TileKind.Suited);
    expect(suited).toHaveLength(108);
  });

  test('has 16 wind tiles', () => {
    const tiles = createTileSet();
    const winds = tiles.filter(t => t.kind === TileKind.Wind);
    expect(winds).toHaveLength(16);
  });

  test('has 12 dragon tiles', () => {
    const tiles = createTileSet();
    const dragons = tiles.filter(t => t.kind === TileKind.Dragon);
    expect(dragons).toHaveLength(12);
  });

  test('has 8 bonus tiles (4 flowers + 4 seasons)', () => {
    const tiles = createTileSet();
    const bonus = tiles.filter(t => t.kind === TileKind.Bonus);
    expect(bonus).toHaveLength(8);
  });

  test('each tile has a unique id', () => {
    const tiles = createTileSet();
    const ids = tiles.map(t => t.id);
    expect(new Set(ids).size).toBe(144);
  });
});

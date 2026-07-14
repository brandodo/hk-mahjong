import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { type Tile as TileType, TileKind, Suit, Wind, Dragon, BonusType } from '../engine/tiles';
import Tile from './Tile';

const SUIT_ORDER: Record<Suit, number> = { [Suit.Characters]: 0, [Suit.Bamboo]: 1, [Suit.Dots]: 2 };
const WIND_ORDER: Record<Wind, number> = { [Wind.East]: 0, [Wind.South]: 1, [Wind.West]: 2, [Wind.North]: 3 };
const DRAGON_ORDER: Record<Dragon, number> = { [Dragon.Red]: 0, [Dragon.Green]: 1, [Dragon.White]: 2 };

function tileSortKey(tile: TileType): number {
  switch (tile.kind) {
    case TileKind.Suited:
      return SUIT_ORDER[tile.suit] * 100 + tile.rank;
    case TileKind.Wind:
      return 300 + WIND_ORDER[tile.wind];
    case TileKind.Dragon:
      return 400 + DRAGON_ORDER[tile.dragon];
    case TileKind.Bonus:
      return 500 + (tile.bonusType === BonusType.Flower ? 0 : 10) + tile.number;
  }
}

type PlayerHandProps = {
  tiles: TileType[];
  onDiscard: (tileId: string) => void;
  canDiscard: boolean;
  highlightedTileIds?: Set<string>;
  /** Freshly drawn tile: rendered unsorted and visually separated at the right end. */
  drawnTile?: TileType | null;
};

export default function PlayerHand({ tiles, onDiscard, canDiscard, highlightedTileIds, drawnTile }: PlayerHandProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handlePress = (tile: TileType) => {
    if (!canDiscard) return;
    if (selectedId === tile.id) {
      // Tap again to discard
      onDiscard(tile.id);
      setSelectedId(null);
    } else {
      setSelectedId(tile.id);
    }
  };

  // Only separate the drawn tile if it's actually in the hand
  const drawn = drawnTile && tiles.some(t => t.id === drawnTile.id) ? drawnTile : null;
  const sortedTiles = [...tiles]
    .filter(t => t.id !== drawn?.id)
    .sort((a, b) => tileSortKey(a) - tileSortKey(b));

  return (
    <View style={styles.container}>
        {sortedTiles.map((tile) => (
          <Tile
            key={tile.id}
            tile={tile}
            faceUp
            selected={selectedId === tile.id}
            highlighted={highlightedTileIds?.has(tile.id) ?? false}
            onPress={() => handlePress(tile)}
            size="large"
          />
        ))}
        {drawn && (
          <View style={styles.drawnTileGap}>
            <Tile
              key={drawn.id}
              tile={drawn}
              faceUp
              selected={selectedId === drawn.id}
              highlighted={highlightedTileIds?.has(drawn.id) ?? false}
              onPress={() => handlePress(drawn)}
              size="large"
            />
          </View>
        )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 6,
    paddingBottom: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 4,
  },
  drawnTileGap: {
    marginLeft: 10,
  },
});

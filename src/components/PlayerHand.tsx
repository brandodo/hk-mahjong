import { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { type Tile as TileType } from '../engine/tiles';
import Tile from './Tile';

type PlayerHandProps = {
  tiles: TileType[];
  onDiscard: (tileId: string) => void;
  canDiscard: boolean;
};

export default function PlayerHand({ tiles, onDiscard, canDiscard }: PlayerHandProps) {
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

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.hand}
      >
        {tiles.map((tile) => (
          <Tile
            key={tile.id}
            tile={tile}
            faceUp
            selected={selectedId === tile.id}
            onPress={() => handlePress(tile)}
            size="large"
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  hand: {
    flexDirection: 'row',
    gap: 2,
    alignItems: 'flex-end',
    paddingTop: 12,
  },
});

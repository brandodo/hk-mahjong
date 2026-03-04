import { View, StyleSheet } from 'react-native';
import { type Tile as TileType } from '../engine/tiles';
import Tile from './Tile';

type OpponentHandProps = {
  tileCount: number;
  position: 'top' | 'left' | 'right';
};

export default function OpponentHand({ tileCount, position }: OpponentHandProps) {
  const isVertical = position === 'left' || position === 'right';
  // Use a dummy tile for backs — we just need the count
  const tiles = Array.from({ length: tileCount }, (_, i) => i);

  return (
    <View style={[styles.container, isVertical ? styles.vertical : styles.horizontal]}>
      {tiles.map((i) => (
        <View
          key={i}
          style={[
            styles.tileBack,
            isVertical ? styles.tileBackVertical : styles.tileBackHorizontal,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontal: {
    flexDirection: 'row',
    gap: 1,
  },
  vertical: {
    flexDirection: 'column',
    gap: 1,
  },
  tileBack: {
    backgroundColor: '#1B5E20',
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#0D3B0E',
  },
  tileBackHorizontal: {
    width: 22,
    height: 30,
  },
  tileBackVertical: {
    width: 30,
    height: 22,
  },
});

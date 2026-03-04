import { View, StyleSheet } from 'react-native';
import { type Tile as TileType } from '../engine/tiles';
import Tile from './Tile';

type DiscardPoolProps = {
  discards: TileType[];
};

export default function DiscardPool({ discards }: DiscardPoolProps) {
  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {discards.map((tile) => (
          <Tile key={tile.id} tile={tile} faceUp size="small" />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    justifyContent: 'center',
    maxWidth: 200,
  },
});

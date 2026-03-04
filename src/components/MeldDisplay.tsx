import { View, StyleSheet } from 'react-native';
import { type Meld } from '../engine/gameState';
import { MeldType } from '../engine/gameState';
import Tile from './Tile';

type MeldDisplayProps = {
  melds: Meld[];
};

export default function MeldDisplay({ melds }: MeldDisplayProps) {
  if (melds.length === 0) return null;

  return (
    <View style={styles.container}>
      {melds.map((meld, idx) => (
        <View key={idx} style={styles.meld}>
          {meld.tiles.map((tile, tileIdx) => (
            <Tile
              key={tile.id}
              tile={tile}
              faceUp={meld.type !== MeldType.ConcealedKong || (tileIdx === 1 || tileIdx === 2)}
              size="small"
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  meld: {
    flexDirection: 'row',
    gap: 1,
    borderRadius: 4,
    padding: 2,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
});

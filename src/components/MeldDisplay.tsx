import { View, StyleSheet } from 'react-native';
import { type Meld } from '../engine/gameState';
import { MeldType } from '../engine/gameState';
import { type Tile as TileType, TileKind } from '../engine/tiles';
import Tile from './Tile';

export function sortMeldTiles(meld: Meld): TileType[] {
  if (meld.type === MeldType.Chow) {
    return [...meld.tiles].sort((a, b) => {
      if (a.kind === TileKind.Suited && b.kind === TileKind.Suited) {
        return a.rank - b.rank;
      }
      return 0;
    });
  }
  return meld.tiles;
}

const SMALL_TILE_WIDTH = 30;
const SMALL_TILE_HEIGHT = 40;

type MeldDisplayProps = {
  melds: Meld[];
  position?: 'top' | 'bottom' | 'left' | 'right';
};

export default function MeldDisplay({ melds, position = 'bottom' }: MeldDisplayProps) {
  if (melds.length === 0) return null;

  const isVertical = position === 'left' || position === 'right';
  const rotation = position === 'left' ? '90deg' : position === 'right' ? '-90deg' : undefined;

  return (
    <View style={[styles.container, isVertical ? styles.containerVertical : styles.containerHorizontal]}>
      {melds.map((meld, idx) => (
        <View key={idx} style={[styles.meld, isVertical ? styles.meldVertical : styles.meldHorizontal]}>
          {sortMeldTiles(meld).map((tile, tileIdx) => {
            const isFaceUp = meld.type !== MeldType.ConcealedKong || (tileIdx === 1 || tileIdx === 2);

            if (rotation) {
              return (
                <View
                  key={tile.id}
                  style={{
                    width: SMALL_TILE_HEIGHT,
                    height: SMALL_TILE_WIDTH,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <View style={{ transform: [{ rotate: rotation }] }}>
                    <Tile tile={tile} faceUp={isFaceUp} size="small" />
                  </View>
                </View>
              );
            }

            return (
              <Tile key={tile.id} tile={tile} faceUp={isFaceUp} size="small" />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
    paddingHorizontal: 4,
  },
  containerHorizontal: {
    flexDirection: 'row',
  },
  containerVertical: {
    flexDirection: 'column',
  },
  meld: {
    gap: 1,
    borderRadius: 6,
    padding: 3,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  meldHorizontal: {
    flexDirection: 'row',
  },
  meldVertical: {
    flexDirection: 'column',
  },
});

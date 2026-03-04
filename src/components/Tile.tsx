import { Pressable, Text, View, StyleSheet } from 'react-native';
import { type Tile as TileType, TileKind, Suit, Wind, Dragon, BonusType } from '../engine/tiles';

type TileProps = {
  tile: TileType;
  faceUp?: boolean;
  selected?: boolean;
  onPress?: () => void;
  size?: 'small' | 'medium' | 'large';
};

const SUIT_SYMBOLS: Record<Suit, string[]> = {
  [Suit.Bamboo]:     ['', '🀐', '🀑', '🀒', '🀓', '🀔', '🀕', '🀖', '🀗', '🀘'],
  [Suit.Characters]: ['', '🀇', '🀈', '🀉', '🀊', '🀋', '🀌', '🀍', '🀎', '🀏'],
  [Suit.Dots]:       ['', '🀙', '🀚', '🀛', '🀜', '🀝', '🀞', '🀟', '🀠', '🀡'],
};

const WIND_SYMBOLS: Record<Wind, string> = {
  [Wind.East]: '🀀',
  [Wind.South]: '🀁',
  [Wind.West]: '🀂',
  [Wind.North]: '🀃',
};

const DRAGON_SYMBOLS: Record<Dragon, string> = {
  [Dragon.Red]: '🀄',
  [Dragon.Green]: '🀅',
  [Dragon.White]: '🀆',
};

const SUIT_LABELS: Record<Suit, string> = {
  [Suit.Bamboo]: 'B',
  [Suit.Characters]: 'C',
  [Suit.Dots]: 'D',
};

const WIND_LABELS: Record<Wind, string> = {
  [Wind.East]: 'E',
  [Wind.South]: 'S',
  [Wind.West]: 'W',
  [Wind.North]: 'N',
};

const DRAGON_LABELS: Record<Dragon, string> = {
  [Dragon.Red]: 'R',
  [Dragon.Green]: 'G',
  [Dragon.White]: 'W',
};

function getTileDisplay(tile: TileType): { symbol: string; label: string; color: string } {
  switch (tile.kind) {
    case TileKind.Suited:
      return {
        symbol: SUIT_SYMBOLS[tile.suit][tile.rank] ?? '',
        label: `${tile.rank}${SUIT_LABELS[tile.suit]}`,
        color: tile.suit === Suit.Characters ? '#CC0000' : tile.suit === Suit.Dots ? '#0066CC' : '#228B22',
      };
    case TileKind.Wind:
      return {
        symbol: WIND_SYMBOLS[tile.wind],
        label: WIND_LABELS[tile.wind],
        color: '#333',
      };
    case TileKind.Dragon:
      return {
        symbol: DRAGON_SYMBOLS[tile.dragon],
        label: DRAGON_LABELS[tile.dragon],
        color: tile.dragon === Dragon.Red ? '#CC0000' : tile.dragon === Dragon.Green ? '#228B22' : '#666',
      };
    case TileKind.Bonus:
      return {
        symbol: tile.bonusType === BonusType.Flower ? '🌸' : '🍂',
        label: `${tile.bonusType === BonusType.Flower ? 'F' : 'S'}${tile.number}`,
        color: tile.bonusType === BonusType.Flower ? '#CC0066' : '#CC6600',
      };
  }
}

const SIZES = {
  small: { width: 28, height: 38, fontSize: 18, labelSize: 8 },
  medium: { width: 36, height: 50, fontSize: 24, labelSize: 10 },
  large: { width: 44, height: 60, fontSize: 30, labelSize: 12 },
};

export default function Tile({ tile, faceUp = true, selected = false, onPress, size = 'medium' }: TileProps) {
  const dim = SIZES[size];

  if (!faceUp) {
    return (
      <View style={[styles.tile, styles.tileBack, { width: dim.width, height: dim.height }]}>
        <View style={styles.backPattern} />
      </View>
    );
  }

  const { symbol, label, color } = getTileDisplay(tile);

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.tile,
        styles.tileFace,
        { width: dim.width, height: dim.height },
        selected && styles.tileSelected,
      ]}
    >
      <Text style={[styles.symbol, { fontSize: dim.fontSize }]}>{symbol}</Text>
      <Text style={[styles.label, { fontSize: dim.labelSize, color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  tileFace: {
    backgroundColor: '#FFFFF0',
    borderColor: '#C0B090',
  },
  tileBack: {
    backgroundColor: '#1B5E20',
    borderColor: '#0D3B0E',
  },
  backPattern: {
    width: '60%',
    height: '60%',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#2E7D32',
    backgroundColor: '#1B7A24',
  },
  tileSelected: {
    transform: [{ translateY: -8 }],
    borderColor: '#FFD700',
    borderWidth: 2,
    shadowColor: '#FFD700',
    shadowOpacity: 0.4,
  },
  symbol: {
    lineHeight: 32,
  },
  label: {
    fontWeight: 'bold',
    marginTop: -2,
  },
});

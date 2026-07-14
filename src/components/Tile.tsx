import { Pressable, Text, View, StyleSheet } from 'react-native';
import { type Tile as TileType, TileKind, Suit, Wind, Dragon, BonusType } from '../engine/tiles';

type TileProps = {
  tile: TileType;
  faceUp?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  onPress?: () => void;
  size?: 'tiny' | 'small' | 'medium' | 'large';
};

const SUIT_SYMBOLS: Record<Suit, string[]> = {
  [Suit.Bamboo]:     ['', '\u{1F010}', '\u{1F011}', '\u{1F012}', '\u{1F013}', '\u{1F014}', '\u{1F015}', '\u{1F016}', '\u{1F017}', '\u{1F018}'],
  [Suit.Characters]: ['', '\u{1F007}', '\u{1F008}', '\u{1F009}', '\u{1F00A}', '\u{1F00B}', '\u{1F00C}', '\u{1F00D}', '\u{1F00E}', '\u{1F00F}'],
  [Suit.Dots]:       ['', '\u{1F019}', '\u{1F01A}', '\u{1F01B}', '\u{1F01C}', '\u{1F01D}', '\u{1F01E}', '\u{1F01F}', '\u{1F020}', '\u{1F021}'],
};

const WIND_SYMBOLS: Record<Wind, string> = {
  [Wind.East]: '\u{1F000}',
  [Wind.South]: '\u{1F001}',
  [Wind.West]: '\u{1F002}',
  [Wind.North]: '\u{1F003}',
};

const DRAGON_SYMBOLS: Record<Dragon, string> = {
  [Dragon.Red]: '\u{1F004}\uFE0E',
  [Dragon.Green]: '\u{1F005}',
  [Dragon.White]: '\u{1F006}',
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
        symbol: tile.bonusType === BonusType.Flower ? '\u{1F338}' : '\u{1F342}',
        label: `${tile.bonusType === BonusType.Flower ? 'F' : 'S'}${tile.number}`,
        color: tile.bonusType === BonusType.Flower ? '#CC0066' : '#CC6600',
      };
  }
}

const SIZES = {
  tiny: { width: 24, height: 32, fontSize: 22, labelSize: 7 },
  small: { width: 30, height: 40, fontSize: 28, labelSize: 8 },
  medium: { width: 38, height: 52, fontSize: 36, labelSize: 10 },
  large: { width: 46, height: 64, fontSize: 44, labelSize: 12 },
};

export default function Tile({ tile, faceUp = true, selected = false, highlighted = false, onPress, size = 'medium' }: TileProps) {
  const dim = SIZES[size];

  if (!faceUp) {
    return (
      <View style={[styles.tile, styles.tileBack, { width: dim.width, height: dim.height }]}>
        <View style={styles.backInner}>
          <View style={styles.backDiamond} />
        </View>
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
        highlighted && styles.tileHighlighted,
      ]}
    >
      <Text style={[styles.symbol, { fontSize: dim.fontSize, lineHeight: dim.fontSize * 1.1, color }]}>{symbol}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  tileFace: {
    backgroundColor: '#FFFFF5',
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 2.5,
    borderRightWidth: 2.5,
    borderTopColor: '#F5F0E0',
    borderLeftColor: '#EDE8D8',
    borderBottomColor: '#A89878',
    borderRightColor: '#B8A888',
    shadowColor: '#000',
    shadowOffset: { width: 1, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 6,
  },
  tileBack: {
    backgroundColor: '#0E6B30',
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomWidth: 2.5,
    borderRightWidth: 2.5,
    borderTopColor: '#2AAF5C',
    borderLeftColor: '#1E9B4A',
    borderBottomColor: '#074A1E',
    borderRightColor: '#085A22',
    shadowColor: '#000',
    shadowOffset: { width: 1, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 5,
  },
  backInner: {
    width: '70%',
    height: '70%',
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#2AAF5C',
    backgroundColor: '#0A7B34',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backDiamond: {
    width: 8,
    height: 8,
    backgroundColor: '#2AAF5C',
    transform: [{ rotate: '45deg' }],
    borderRadius: 1,
  },
  tileSelected: {
    transform: [{ translateY: -10 }],
    borderTopColor: '#FFE066',
    borderLeftColor: '#FFD700',
    borderBottomColor: '#B8860B',
    borderRightColor: '#DAA520',
    shadowColor: '#FFD700',
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 10,
  },
  tileHighlighted: {
    transform: [{ scale: 1.12 }],
    borderTopColor: '#80FFFF',
    borderLeftColor: '#60E0FF',
    borderBottomColor: '#008BA0',
    borderRightColor: '#00A0B8',
    backgroundColor: '#F0FFFF',
    shadowColor: '#00E5FF',
    shadowOpacity: 0.8,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  symbol: {
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  label: {
    fontWeight: 'bold',
    marginTop: -2,
  },
});

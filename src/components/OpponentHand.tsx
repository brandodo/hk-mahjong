import { View, StyleSheet } from 'react-native';

type OpponentHandProps = {
  tileCount: number;
  position: 'top' | 'left' | 'right';
};

export default function OpponentHand({ tileCount, position }: OpponentHandProps) {
  const isVertical = position === 'left' || position === 'right';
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
        >
          <View style={[styles.backAccent, isVertical ? styles.accentVertical : styles.accentHorizontal]} />
        </View>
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
    backgroundColor: '#0E6B30',
    borderRadius: 4,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderTopColor: '#2AAF5C',
    borderLeftColor: '#1E9B4A',
    borderBottomColor: '#074A1E',
    borderRightColor: '#085A22',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  tileBackHorizontal: {
    width: 22,
    height: 30,
  },
  tileBackVertical: {
    width: 30,
    height: 22,
  },
  backAccent: {
    backgroundColor: '#0A7B34',
    borderWidth: 0.5,
    borderColor: '#2AAF5C',
    borderRadius: 2,
  },
  accentHorizontal: {
    width: 12,
    height: 18,
  },
  accentVertical: {
    width: 18,
    height: 12,
  },
});

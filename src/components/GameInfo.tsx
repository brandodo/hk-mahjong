import { View, Text, StyleSheet } from 'react-native';
import { Wind } from '../engine/tiles';
import { GamePhase } from '../engine/gameState';

type GameInfoProps = {
  prevailingWind: Wind;
  seatWinds: [Wind, Wind, Wind, Wind];
  activePlayer: number;
  wallCount: number;
  turnNumber: number;
  phase: GamePhase;
};

const WIND_DISPLAY: Record<Wind, string> = {
  [Wind.East]: 'East',
  [Wind.South]: 'South',
  [Wind.West]: 'West',
  [Wind.North]: 'North',
};

const WIND_KANJI: Record<Wind, string> = {
  [Wind.East]: '\u{6771}',
  [Wind.South]: '\u{5357}',
  [Wind.West]: '\u{897F}',
  [Wind.North]: '\u{5317}',
};

export default function GameInfo({
  prevailingWind, seatWinds, activePlayer, wallCount, turnNumber, phase,
}: GameInfoProps) {
  const wallLow = wallCount <= 16;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.windKanji}>{WIND_KANJI[prevailingWind]}</Text>
        <Text style={styles.wind}>{WIND_DISPLAY[prevailingWind]} Round</Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={styles.wallLabel}>Wall</Text>
        <Text style={[styles.wallCount, wallLow && styles.wallCountLow]}>{wallCount}</Text>
        <Text style={styles.dot}>{'\u00B7'}</Text>
        <Text style={styles.info}>Turn {turnNumber}</Text>
        <Text style={styles.dot}>{'\u00B7'}</Text>
        <Text style={styles.turn}>{WIND_DISPLAY[seatWinds[activePlayer]]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(201, 163, 54, 0.3)',
    gap: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  windKanji: {
    color: '#FFD700',
    fontSize: 13,
    fontWeight: 'bold',
  },
  wind: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  info: {
    color: '#A0A0A0',
    fontSize: 10,
  },
  wallLabel: {
    color: '#A0A0A0',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  wallCount: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  wallCountLow: {
    color: '#FF7043',
  },
  dot: {
    color: '#555',
    fontSize: 10,
  },
  turn: {
    color: '#E8DCC8',
    fontSize: 10,
    fontWeight: '600',
  },
});

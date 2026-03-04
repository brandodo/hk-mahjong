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

export default function GameInfo({
  prevailingWind, seatWinds, activePlayer, wallCount, turnNumber, phase,
}: GameInfoProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.wind}>{WIND_DISPLAY[prevailingWind]} Round</Text>
      <Text style={styles.info}>Wall: {wallCount}</Text>
      <Text style={styles.info}>Turn: {turnNumber}</Text>
      <Text style={styles.turn}>
        {WIND_DISPLAY[seatWinds[activePlayer]]}'s turn
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 8,
    minWidth: 100,
  },
  wind: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  info: {
    color: '#C0C0C0',
    fontSize: 12,
  },
  turn: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
});

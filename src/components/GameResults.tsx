import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Wind } from '../engine/tiles';

type GameResultsProps = {
  scores: [number, number, number, number];
  seatWinds: [Wind, Wind, Wind, Wind];
  onPlayAgain: () => void;
  onHome: () => void;
};

const WIND_LABELS: Record<Wind, string> = {
  [Wind.East]: 'East',
  [Wind.South]: 'South',
  [Wind.West]: 'West',
  [Wind.North]: 'North',
};

export default function GameResults({ scores, seatWinds, onPlayAgain, onHome }: GameResultsProps) {
  // Sort players by score descending
  const ranked = scores
    .map((score, i) => ({ index: i, score, wind: seatWinds[i] }))
    .sort((a, b) => b.score - a.score);

  const winnerIndex = ranked[0].index;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Game Over</Text>

      <View style={styles.resultsCard}>
        {ranked.map((player, rank) => (
          <View
            key={player.index}
            style={[
              styles.playerRow,
              rank === 0 && styles.winnerRow,
            ]}
          >
            <Text style={styles.rank}>#{rank + 1}</Text>
            <View style={styles.playerInfo}>
              <Text style={[styles.playerName, rank === 0 && styles.winnerText]}>
                {WIND_LABELS[player.wind]}
                {player.index === 0 ? ' (You)' : ''}
              </Text>
              {rank === 0 && <Text style={styles.crown}>Winner</Text>}
            </View>
            <Text style={[
              styles.score,
              player.score > 0 ? styles.positive : player.score < 0 ? styles.negative : null,
              rank === 0 && styles.winnerText,
            ]}>
              {player.score > 0 ? '+' : ''}{player.score}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.buttonRow}>
        <Pressable style={styles.primaryButton} onPress={onPlayAgain}>
          <Text style={styles.primaryButtonText}>Play Again</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={onHome}>
          <Text style={styles.secondaryButtonText}>Home</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1f0d',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#c9a336',
    marginBottom: 24,
  },
  resultsCard: {
    backgroundColor: '#1a3a1a',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    maxWidth: 400,
    borderWidth: 2,
    borderColor: '#c9a336',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2a4a2a',
  },
  winnerRow: {
    backgroundColor: 'rgba(201, 163, 54, 0.15)',
    borderRadius: 8,
    borderBottomWidth: 0,
  },
  rank: {
    color: '#888',
    fontSize: 16,
    fontWeight: '600',
    width: 32,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: '#e8dcc8',
    fontSize: 18,
  },
  winnerText: {
    color: '#c9a336',
    fontWeight: 'bold',
  },
  crown: {
    color: '#c9a336',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  score: {
    fontSize: 20,
    fontWeight: '600',
    color: '#e8dcc8',
  },
  positive: {
    color: '#4ade80',
  },
  negative: {
    color: '#f87171',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
  },
  primaryButton: {
    backgroundColor: '#c9a336',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  primaryButtonText: {
    color: '#1a3a1a',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#c9a336',
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  secondaryButtonText: {
    color: '#c9a336',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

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

  return (
    <View style={styles.container}>
      <View style={styles.border} />

      <Text style={styles.title}>Game Over</Text>

      <View style={styles.resultsCard}>
        {ranked.map((player, rank) => (
          <View
            key={player.index}
            style={[
              styles.playerRow,
              rank === 0 && styles.winnerRow,
              rank < ranked.length - 1 && styles.rowBorder,
            ]}
          >
            <Text style={[styles.rank, rank === 0 && styles.winnerRank]}>#{rank + 1}</Text>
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
        <Pressable
          style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
          onPress={onPlayAgain}
        >
          <Text style={styles.primaryButtonText}>Play Again</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
          onPress={onHome}
        >
          <Text style={styles.secondaryButtonText}>Home</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B2618',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  border: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 4,
    borderColor: '#2A1810',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 24,
    textShadowColor: 'rgba(212, 175, 55, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  resultsCard: {
    backgroundColor: '#0D2818',
    borderRadius: 18,
    padding: 16,
    width: '100%',
    maxWidth: 400,
    borderWidth: 2,
    borderColor: '#D4AF37',
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 20,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  winnerRow: {
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderRadius: 10,
    borderBottomWidth: 0,
  },
  rank: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
    width: 32,
  },
  winnerRank: {
    color: '#D4AF37',
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: '#E8DCC8',
    fontSize: 18,
  },
  winnerText: {
    color: '#FFD700',
    fontWeight: 'bold',
  },
  crown: {
    color: '#D4AF37',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  score: {
    fontSize: 20,
    fontWeight: '600',
    color: '#E8DCC8',
  },
  positive: {
    color: '#4ade80',
  },
  negative: {
    color: '#f87171',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 32,
  },
  primaryButton: {
    backgroundColor: '#D4AF37',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 6,
  },
  primaryButtonText: {
    color: '#0D2818',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D4AF37',
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  secondaryButtonText: {
    color: '#D4AF37',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});

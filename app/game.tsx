import { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useGameStore } from '../src/store/gameStore';
import { GamePhase, type GameAction } from '../src/engine/gameState';
import GameBoard from '../src/components/GameBoard';
import ActionPrompt from '../src/components/ActionPrompt';

export default function GameScreen() {
  const router = useRouter();
  const { state, startGame, dispatch, reset } = useGameStore();

  useEffect(() => {
    // Always start fresh when entering game screen
    reset();
    startGame();
  }, []);

  if (!state) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>Dealing tiles...</Text>
      </View>
    );
  }

  if (state.phase === GamePhase.Finished) {
    const winnerName = state.winner != null
      ? ['East (You)', 'South', 'West', 'North'][state.winner]
      : 'No one';
    return (
      <View style={styles.finished}>
        <Text style={styles.finishedTitle}>
          {state.winner === 0 ? 'You Win!' : state.winner != null ? `${winnerName} Wins!` : 'Draw Game'}
        </Text>
        {state.selfDrawn && <Text style={styles.finishedSub}>Self-drawn win</Text>}
        <View style={styles.finishedButtons}>
          <Pressable style={styles.finishedButton} onPress={() => { reset(); startGame(); }}>
            <Text style={styles.finishedButtonText}>Play Again</Text>
          </Pressable>
          <Pressable style={[styles.finishedButton, styles.homeButton]} onPress={() => { reset(); router.replace('/'); }}>
            <Text style={styles.finishedButtonText}>Home</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const handleDiscard = (tileId: string) => {
    dispatch({ type: 'discard', tileId });
  };

  const handleAction = (action: GameAction) => {
    dispatch(action);
  };

  return (
    <View style={styles.container}>
      <GameBoard state={state} onDiscard={handleDiscard} />
      <ActionPrompt state={state} onAction={handleAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a472a',
    gap: 16,
  },
  loadingText: {
    color: '#FFD700',
    fontSize: 18,
  },
  finished: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a472a',
    gap: 16,
  },
  finishedTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  finishedSub: {
    fontSize: 16,
    color: '#C4A962',
  },
  finishedButtons: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 24,
  },
  finishedButton: {
    backgroundColor: '#8B4513',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D4A574',
  },
  homeButton: {
    backgroundColor: '#2d5a3a',
    borderColor: '#4a7a5a',
  },
  finishedButtonText: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

import { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useGameStore } from '../src/store/gameStore';
import GameBoard from '../src/components/GameBoard';

export default function GameScreen() {
  const { state, startGame, dispatch } = useGameStore();

  useEffect(() => {
    if (!state) {
      startGame();
    }
  }, []);

  if (!state) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>Dealing tiles...</Text>
      </View>
    );
  }

  const handleDiscard = (tileId: string) => {
    dispatch({ type: 'discard', tileId });
  };

  return <GameBoard state={state} onDiscard={handleDiscard} />;
}

const styles = StyleSheet.create({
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
});

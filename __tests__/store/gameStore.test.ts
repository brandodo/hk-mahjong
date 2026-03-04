import { useGameStore } from '@store/gameStore';
import { GamePhase } from '@engine/gameState';

describe('gameStore', () => {
  beforeEach(() => {
    useGameStore.getState().reset();
  });

  test('starts with null state', () => {
    expect(useGameStore.getState().state).toBeNull();
  });

  test('startGame creates a game state', () => {
    useGameStore.getState().startGame({ seed: 42 });
    const state = useGameStore.getState().state;
    expect(state).not.toBeNull();
    expect(state!.players).toHaveLength(4);
    expect(state!.phase).toBe(GamePhase.Discarding);
  });

  test('dispatch applies actions', () => {
    useGameStore.getState().startGame({ seed: 42 });
    const tileId = useGameStore.getState().state!.players[0].hand[0].id;
    useGameStore.getState().dispatch({ type: 'discard', tileId });
    const state = useGameStore.getState().state!;
    expect(state.phase).toBe(GamePhase.CallWindow);
    expect(state.players[0].hand).toHaveLength(13);
  });

  test('reset clears state', () => {
    useGameStore.getState().startGame({ seed: 42 });
    useGameStore.getState().reset();
    expect(useGameStore.getState().state).toBeNull();
  });
});

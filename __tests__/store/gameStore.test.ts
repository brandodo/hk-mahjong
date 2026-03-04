import { useGameStore } from '@store/gameStore';
import { GamePhase } from '@engine/gameState';

describe('gameStore', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useGameStore.getState().reset();
  });

  afterEach(() => {
    jest.useRealTimers();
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

  test('AI acts automatically after player discard', () => {
    useGameStore.getState().startGame({ seed: 42, difficulty: 'easy' });
    const tileId = useGameStore.getState().state!.players[0].hand[0].id;
    useGameStore.getState().dispatch({ type: 'discard', tileId });

    // AI should be scheduled in CallWindow
    expect(useGameStore.getState().state!.phase).toBe(GamePhase.CallWindow);

    // Advance timers — AI responds
    jest.advanceTimersByTime(2000);
    const stateAfter = useGameStore.getState().state!;
    // AI should have passed (or called), moving to Drawing phase or Discarding
    expect(stateAfter.phase).not.toBe(GamePhase.CallWindow);
  });

  test('AI continues taking turns until local player', () => {
    useGameStore.getState().startGame({ seed: 42, difficulty: 'easy' });
    const tileId = useGameStore.getState().state!.players[0].hand[0].id;
    useGameStore.getState().dispatch({ type: 'discard', tileId });

    // Keep advancing time to let all AI players take their turns
    for (let i = 0; i < 20; i++) {
      jest.advanceTimersByTime(2000);
      const s = useGameStore.getState().state;
      if (!s || s.phase === GamePhase.Finished) break;
      // If it's back to the local player's turn, stop
      if (s.activePlayer === 0) break;
    }

    const finalState = useGameStore.getState().state!;
    // Should eventually return to player 0 or game finishes
    expect(
      finalState.activePlayer === 0 || finalState.phase === GamePhase.Finished
    ).toBe(true);
  });
});

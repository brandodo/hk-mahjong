import { useGameStore } from '@store/gameStore';
import { GamePhase, type GameState } from '@engine/gameState';
import { Wind } from '@engine/tiles';
import { createTestState, parseTile } from '../engine/helpers';

/** 13-tile hand that wins on b2 (big dragons + pongs — comfortably over any minFaan) */
const WINNING_HAND = ['dr', 'dr', 'dr', 'dg', 'dg', 'dg', 'dw', 'dw', 'dw', 'b1', 'b1', 'b1', 'b2'];
/** 13 disconnected junk tiles that cannot win */
const JUNK_HAND = ['b1', 'b4', 'b7', 'c2', 'c5', 'c8', 'd3', 'd6', 'd9', 'we', 'ws', 'ww', 'wn'];

/** Replace the store's current hand with a crafted GameState (keeps round bookkeeping) */
function injectGameState(state: GameState) {
  const round = useGameStore.getState().round!;
  useGameStore.setState({ state, round: { ...round, currentGame: state } });
}

describe('gameStore', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useGameStore.getState().reset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('starts with null state and round', () => {
    expect(useGameStore.getState().state).toBeNull();
    expect(useGameStore.getState().round).toBeNull();
    expect(useGameStore.getState().lastHandResult).toBeNull();
  });

  test('startGame creates a game state and round state', () => {
    useGameStore.getState().startGame({ seed: 42 });
    const { state, round } = useGameStore.getState();
    expect(state).not.toBeNull();
    expect(state!.players).toHaveLength(4);
    expect(state!.phase).toBe(GamePhase.Discarding);
    expect(round).not.toBeNull();
    expect(round!.prevailingWind).toBe(Wind.East);
    expect(round!.dealerIndex).toBe(0);
    expect(round!.roundNumber).toBe(0);
    expect(round!.handNumber).toBe(0);
    expect(round!.scores).toEqual([0, 0, 0, 0]);
    expect(round!.gameOver).toBe(false);
    expect(round!.currentGame).toBe(state);
  });

  test('human is seat 0 and starts as East dealer', () => {
    useGameStore.getState().startGame({ seed: 42 });
    const state = useGameStore.getState().state!;
    expect(state.dealerIndex).toBe(0);
    expect(state.activePlayer).toBe(0);
    expect(state.seatWinds[0]).toBe(Wind.East);
    expect(state.players[0].hand).toHaveLength(14); // dealer hand
  });

  test('startGame threads minFaan and difficulty', () => {
    useGameStore.getState().startGame({ seed: 42, minFaan: 1, difficulty: 'hard' });
    const { state, round, difficulty } = useGameStore.getState();
    expect(state!.minFaan).toBe(1);
    expect(round!.minFaan).toBe(1);
    expect(difficulty).toBe('hard');
  });

  test('dispatch applies actions', () => {
    useGameStore.getState().startGame({ seed: 42 });
    const tileId = useGameStore.getState().state!.players[0].hand[0].id;
    useGameStore.getState().dispatch({ type: 'discard', tileId });
    const { state, round } = useGameStore.getState();
    expect(state!.phase).toBe(GamePhase.CallWindow);
    expect(state!.players[0].hand).toHaveLength(13);
    // round mirrors the current hand
    expect(round!.currentGame).toBe(state);
  });

  test('reset clears state, round and hand result', () => {
    useGameStore.getState().startGame({ seed: 42 });
    useGameStore.getState().reset();
    expect(useGameStore.getState().state).toBeNull();
    expect(useGameStore.getState().round).toBeNull();
    expect(useGameStore.getState().lastHandResult).toBeNull();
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

  describe('hand settlement', () => {
    test('discard win: payments applied, discarder pays double', () => {
      useGameStore.getState().startGame({ seed: 42 });

      // Seat 1 wins on seat 0's discard
      const crafted = createTestState({
        hands: [JUNK_HAND, WINNING_HAND, JUNK_HAND, JUNK_HAND],
        phase: GamePhase.CallWindow,
      });
      crafted.lastDiscard = { tile: parseTile('b2', 'discard-b2'), player: 0 };
      injectGameState(crafted);

      useGameStore.getState().dispatch({ type: 'win' });

      const { state, round, lastHandResult } = useGameStore.getState();
      expect(state!.phase).toBe(GamePhase.Finished);
      expect(state!.winner).toBe(1);

      expect(lastHandResult).not.toBeNull();
      expect(lastHandResult!.winner).toBe(1);
      expect(lastHandResult!.selfDrawn).toBe(false);
      expect(lastHandResult!.discarder).toBe(0);
      expect(lastHandResult!.faan!.total).toBeGreaterThanOrEqual(3);

      const p = lastHandResult!.points;
      expect(p).toBeGreaterThan(0);
      // Discarder (seat 0) pays double, seats 2/3 pay single, winner collects all
      expect(lastHandResult!.payments).toEqual([-2 * p, 4 * p, -p, -p]);
      // Cumulative scores updated, zero-sum
      expect(round!.scores).toEqual([-2 * p, 4 * p, -p, -p]);
      expect(round!.scores.reduce((a, b) => a + b, 0)).toBe(0);
    });

    test('self-drawn win: everyone pays double, no discarder', () => {
      useGameStore.getState().startGame({ seed: 42 });

      const crafted = createTestState({
        hands: [[...WINNING_HAND, 'b2'], JUNK_HAND, JUNK_HAND, JUNK_HAND],
        phase: GamePhase.Discarding,
        activePlayer: 0,
      });
      injectGameState(crafted);

      useGameStore.getState().dispatch({ type: 'win' });

      const { state, round, lastHandResult } = useGameStore.getState();
      expect(state!.phase).toBe(GamePhase.Finished);
      expect(state!.winner).toBe(0);
      expect(lastHandResult!.selfDrawn).toBe(true);
      expect(lastHandResult!.discarder).toBeNull();

      const p = lastHandResult!.points;
      expect(lastHandResult!.payments).toEqual([6 * p, -2 * p, -2 * p, -2 * p]);
      expect(round!.scores).toEqual([6 * p, -2 * p, -2 * p, -2 * p]);
    });

    test('draw game (wall exhausted): no payments, scores unchanged', () => {
      useGameStore.getState().startGame({ seed: 42 });

      const crafted = createTestState({
        hands: [JUNK_HAND, JUNK_HAND, JUNK_HAND, JUNK_HAND],
        phase: GamePhase.Drawing,
        activePlayer: 0,
      });
      crafted.wall = { ...crafted.wall, live: [] };
      injectGameState(crafted);

      useGameStore.getState().dispatch({ type: 'draw' });

      const { state, round, lastHandResult } = useGameStore.getState();
      expect(state!.phase).toBe(GamePhase.Finished);
      expect(state!.winner).toBeNull();
      expect(lastHandResult!.winner).toBeNull();
      expect(lastHandResult!.payments).toEqual([0, 0, 0, 0]);
      expect(round!.scores).toEqual([0, 0, 0, 0]);
    });
  });

  describe('nextHand', () => {
    test('non-dealer win rotates dealer and keeps cumulative scores', () => {
      useGameStore.getState().startGame({ seed: 42 });

      const crafted = createTestState({
        hands: [JUNK_HAND, WINNING_HAND, JUNK_HAND, JUNK_HAND],
        phase: GamePhase.CallWindow,
      });
      crafted.lastDiscard = { tile: parseTile('b2', 'discard-b2'), player: 0 };
      injectGameState(crafted);
      useGameStore.getState().dispatch({ type: 'win' });

      const scoresAfterHand = useGameStore.getState().round!.scores;
      useGameStore.getState().nextHand();

      const { state, round, lastHandResult } = useGameStore.getState();
      expect(round!.dealerIndex).toBe(1);
      expect(round!.handNumber).toBe(1);
      expect(round!.prevailingWind).toBe(Wind.East);
      expect(round!.scores).toEqual(scoresAfterHand);
      expect(lastHandResult).toBeNull();

      // Fresh hand dealt, dealer seat 1 is East with 14 tiles, seat 0 is North
      expect(state).not.toBeNull();
      expect(state!.phase).toBe(GamePhase.Discarding);
      expect(state!.dealerIndex).toBe(1);
      expect(state!.activePlayer).toBe(1);
      expect(state!.seatWinds[1]).toBe(Wind.East);
      expect(state!.seatWinds[0]).toBe(Wind.North);
      expect(state!.players[1].hand).toHaveLength(14);
      expect(state!.players[0].hand).toHaveLength(13);
      expect(state!.minFaan).toBe(round!.minFaan);
    });

    test('dealer win keeps the dealer for the next hand', () => {
      useGameStore.getState().startGame({ seed: 42 });

      const crafted = createTestState({
        hands: [[...WINNING_HAND, 'b2'], JUNK_HAND, JUNK_HAND, JUNK_HAND],
        phase: GamePhase.Discarding,
        activePlayer: 0,
      });
      injectGameState(crafted);
      useGameStore.getState().dispatch({ type: 'win' }); // dealer (seat 0) self-draws

      useGameStore.getState().nextHand();

      const { state, round } = useGameStore.getState();
      expect(round!.dealerIndex).toBe(0);
      expect(round!.handNumber).toBe(1);
      expect(state!.dealerIndex).toBe(0);
      expect(state!.seatWinds[0]).toBe(Wind.East);
    });

    test('draw keeps the dealer for the next hand', () => {
      useGameStore.getState().startGame({ seed: 42 });

      const crafted = createTestState({
        hands: [JUNK_HAND, JUNK_HAND, JUNK_HAND, JUNK_HAND],
        phase: GamePhase.Drawing,
        activePlayer: 0,
      });
      crafted.wall = { ...crafted.wall, live: [] };
      injectGameState(crafted);
      useGameStore.getState().dispatch({ type: 'draw' }); // draw game

      useGameStore.getState().nextHand();

      const { round } = useGameStore.getState();
      expect(round!.dealerIndex).toBe(0);
      expect(round!.handNumber).toBe(1);
      expect(round!.gameOver).toBe(false);
    });

    test('game over after final hand of the North round', () => {
      useGameStore.getState().startGame({ seed: 42 });

      // Put the round at the last dealership of the North round
      const finished = createTestState({
        hands: [WINNING_HAND, JUNK_HAND, JUNK_HAND, JUNK_HAND],
        phase: GamePhase.Discarding,
      });
      finished.phase = GamePhase.Finished;
      finished.winner = 0; // non-dealer wins -> dealership would pass beyond seat 3
      const round = useGameStore.getState().round!;
      useGameStore.setState({
        state: finished,
        round: {
          ...round,
          roundNumber: 3,
          prevailingWind: Wind.North,
          dealerIndex: 3,
          handNumber: 2,
          scores: [100, -20, -30, -50],
          currentGame: finished,
        },
      });

      useGameStore.getState().nextHand();

      const after = useGameStore.getState();
      expect(after.round!.gameOver).toBe(true);
      expect(after.round!.currentGame).toBeNull();
      expect(after.state).toBeNull();
      // Final scores preserved for the results screen
      expect(after.round!.scores).toEqual([100, -20, -30, -50]);
    });

    test('nextHand is a no-op while a hand is still in progress', () => {
      useGameStore.getState().startGame({ seed: 42 });
      const before = useGameStore.getState().state;
      useGameStore.getState().nextHand();
      expect(useGameStore.getState().state).toBe(before);
      expect(useGameStore.getState().round!.handNumber).toBe(0);
    });
  });
});

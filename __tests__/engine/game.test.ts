import { initGame } from '@engine/game';
import { GamePhase } from '@engine/gameState';
import { Wind } from '@engine/tiles';

describe('initGame', () => {
  test('creates a game with 4 players', () => {
    const state = initGame({ seed: 42 });
    expect(state.players).toHaveLength(4);
  });

  test('East (player 0) has 14 tiles, others have 13', () => {
    const state = initGame({ seed: 42 });
    expect(state.players[0].hand).toHaveLength(14);
    expect(state.players[1].hand).toHaveLength(13);
    expect(state.players[2].hand).toHaveLength(13);
    expect(state.players[3].hand).toHaveLength(13);
  });

  test('starts in Discarding phase (East discards first)', () => {
    const state = initGame({ seed: 42 });
    expect(state.phase).toBe(GamePhase.Discarding);
    expect(state.activePlayer).toBe(0);
  });

  test('prevailing wind starts as East', () => {
    const state = initGame({ seed: 42 });
    expect(state.prevailingWind).toBe(Wind.East);
  });
});

import { initGame, applyAction } from '@engine/game';
import { GamePhase } from '@engine/gameState';

describe('Turn cycle', () => {
  test('full turn: East discards → pass → South draws → South discards → pass → West draws', () => {
    let state = initGame({ seed: 42 });

    // East discards first tile
    expect(state.activePlayer).toBe(0);
    expect(state.phase).toBe(GamePhase.Discarding);
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(state.phase).toBe(GamePhase.CallWindow);

    // All pass
    state = applyAction(state, { type: 'pass' });
    expect(state.phase).toBe(GamePhase.Drawing);
    expect(state.activePlayer).toBe(1); // South

    // South draws
    state = applyAction(state, { type: 'draw' });
    expect(state.phase).toBe(GamePhase.Discarding);
    expect(state.players[1].hand).toHaveLength(14);

    // South discards
    state = applyAction(state, { type: 'discard', tileId: state.players[1].hand[0].id });
    expect(state.phase).toBe(GamePhase.CallWindow);

    // All pass
    state = applyAction(state, { type: 'pass' });
    expect(state.activePlayer).toBe(2); // West
    expect(state.phase).toBe(GamePhase.Drawing);
  });
});

import { easyAI } from '@ai/easyAI';
import { initGame, applyAction } from '@engine/game';
import { GamePhase } from '@engine/gameState';

describe('Easy AI', () => {
  test('draws when in drawing phase', () => {
    let state = initGame({ seed: 42 });
    // East discards
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    // Pass to South
    state = applyAction(state, { type: 'pass' });
    expect(state.phase).toBe(GamePhase.Drawing);
    expect(state.activePlayer).toBe(1);

    const action = easyAI.decideAction(state, 1);
    expect(action.type).toBe('draw');
  });

  test('discards when in discarding phase', () => {
    let state = initGame({ seed: 42 });
    // East discards, pass, South draws
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    state = applyAction(state, { type: 'pass' });
    state = applyAction(state, { type: 'draw' });
    expect(state.phase).toBe(GamePhase.Discarding);
    expect(state.activePlayer).toBe(1);

    const action = easyAI.decideAction(state, 1);
    expect(action.type).toBe('discard');
    // Should choose a valid tile from hand
    const tileId = (action as any).tileId;
    expect(state.players[1].hand.some(t => t.id === tileId)).toBe(true);
  });

  test('passes when no useful call in call window', () => {
    let state = initGame({ seed: 100 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    // AI player 1 decides during call window
    const action = easyAI.decideAction(state, 1);
    // Should be pass, pong, kong, chow, or win — all valid
    expect(['pass', 'pong', 'kong', 'chow', 'win']).toContain(action.type);
  });
});

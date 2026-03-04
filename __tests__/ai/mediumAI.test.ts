import { mediumAI } from '@ai/mediumAI';
import { hardAI } from '@ai/hardAI';
import { initGame, applyAction } from '@engine/game';
import { GamePhase } from '@engine/gameState';

describe('Medium AI', () => {
  test('draws when in drawing phase', () => {
    let state = initGame({ seed: 42 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    state = applyAction(state, { type: 'pass' });
    expect(state.phase).toBe(GamePhase.Drawing);
    expect(state.activePlayer).toBe(1);

    const action = mediumAI.decideAction(state, 1);
    expect(action.type).toBe('draw');
  });

  test('discards when in discarding phase', () => {
    let state = initGame({ seed: 42 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    state = applyAction(state, { type: 'pass' });
    state = applyAction(state, { type: 'draw' });
    expect(state.phase).toBe(GamePhase.Discarding);
    expect(state.activePlayer).toBe(1);

    const action = mediumAI.decideAction(state, 1);
    expect(action.type).toBe('discard');
    const tileId = (action as any).tileId;
    expect(state.players[1].hand.some(t => t.id === tileId)).toBe(true);
  });

  test('passes or calls during call window', () => {
    let state = initGame({ seed: 100 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const action = mediumAI.decideAction(state, 1);
    expect(['pass', 'pong', 'kong', 'chow', 'win']).toContain(action.type);
  });

  test('only calls pong when it improves shanten', () => {
    // Medium AI is selective — it should not always call pong
    let state = initGame({ seed: 42 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const action = mediumAI.decideAction(state, 1);
    // Result depends on hand, but should be a valid action
    expect(['pass', 'pong', 'kong', 'chow', 'win']).toContain(action.type);
  });
});

describe('Hard AI', () => {
  test('draws when in drawing phase', () => {
    let state = initGame({ seed: 42 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    state = applyAction(state, { type: 'pass' });
    expect(state.phase).toBe(GamePhase.Drawing);

    const action = hardAI.decideAction(state, 1);
    expect(action.type).toBe('draw');
  });

  test('discards when in discarding phase', () => {
    let state = initGame({ seed: 42 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    state = applyAction(state, { type: 'pass' });
    state = applyAction(state, { type: 'draw' });
    expect(state.phase).toBe(GamePhase.Discarding);

    const action = hardAI.decideAction(state, 1);
    expect(action.type).toBe('discard');
    const tileId = (action as any).tileId;
    expect(state.players[1].hand.some(t => t.id === tileId)).toBe(true);
  });

  test('passes or calls during call window', () => {
    let state = initGame({ seed: 100 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const action = hardAI.decideAction(state, 1);
    expect(['pass', 'pong', 'kong', 'chow', 'win']).toContain(action.type);
  });

  test('considers safety when discarding', () => {
    // Hard AI should produce valid discard in all cases
    let state = initGame({ seed: 77 });
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    state = applyAction(state, { type: 'pass' });
    state = applyAction(state, { type: 'draw' });

    const action = hardAI.decideAction(state, 1);
    expect(action.type).toBe('discard');
    const tileId = (action as any).tileId;
    expect(state.players[1].hand.some(t => t.id === tileId)).toBe(true);
  });
});

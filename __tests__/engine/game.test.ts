import { initGame, applyAction } from '@engine/game';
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

describe('applyAction — discard', () => {
  test('discarding moves tile from hand to discard pile', () => {
    const state = initGame({ seed: 42 });
    const tileToDiscard = state.players[0].hand[0];
    const next = applyAction(state, { type: 'discard', tileId: tileToDiscard.id });
    expect(next.players[0].hand).toHaveLength(13);
    expect(next.players[0].discards).toHaveLength(1);
    expect(next.players[0].discards[0].id).toBe(tileToDiscard.id);
  });

  test('after discard, enters CallWindow phase', () => {
    const state = initGame({ seed: 42 });
    const tileToDiscard = state.players[0].hand[0];
    const next = applyAction(state, { type: 'discard', tileId: tileToDiscard.id });
    expect(next.phase).toBe(GamePhase.CallWindow);
    expect(next.lastDiscard?.tile.id).toBe(tileToDiscard.id);
  });
});

describe('applyAction — draw', () => {
  test('draw takes tile from live wall', () => {
    let state = initGame({ seed: 42 });
    // East discards
    state = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    // All pass
    state = applyAction(state, { type: 'pass' });
    // South draws — should be in Drawing phase
    expect(state.phase).toBe(GamePhase.Drawing);
    const wallBefore = state.wall.live.length;
    state = applyAction(state, { type: 'draw' });
    expect(state.players[1].hand).toHaveLength(14);
    expect(state.wall.live.length).toBe(wallBefore - 1);
    expect(state.phase).toBe(GamePhase.Discarding);
  });
});

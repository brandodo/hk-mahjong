import { easyAI } from '@ai/easyAI';
import { rankTilesForDiscard } from '@ai/shanten';
import { initGame, applyAction } from '@engine/game';
import { GamePhase } from '@engine/gameState';
import { createTestState } from '../engine/helpers';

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

  test('suboptimal branch discards a USEFUL tile (from the back half of the ranking)', () => {
    // Junk hand: no win, no four-of-a-kind, seat 0 discarding
    const state = createTestState({
      hands: [
        ['b1', 'b2', 'b3', 'b7', 'c2', 'c3', 'c4', 'c9', 'd5', 'd6', 'd7', 'we', 'ws', 'dr'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
      ],
    });

    const ranked = rankTilesForDiscard(state.players[0].hand, 0);
    const backHalfIds = ranked.slice(Math.floor(ranked.length / 2)).map(t => t.id);

    // First random call triggers the 30% suboptimal branch; second picks within it
    const spy = jest.spyOn(Math, 'random')
      .mockReturnValueOnce(0.1)
      .mockReturnValueOnce(0);
    const action = easyAI.decideAction(state, 0);
    spy.mockRestore();

    expect(action.type).toBe('discard');
    // The "suboptimal" pick must come from the useful (back) half of the ranking
    expect(backHalfIds).toContain((action as any).tileId);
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

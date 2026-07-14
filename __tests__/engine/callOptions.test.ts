import { applyAction } from '@engine/game';
import { GamePhase } from '@engine/gameState';
import { getCallsForSeat, hasAnyCall } from '@engine/callOptions';
import { createTestState, parseTile } from './helpers';

const JUNK = ['d1', 'd4', 'd7', 'c2', 'c5', 'c8', 'we', 'ws', 'ww', 'wn', 'dr'];

describe('getCallsForSeat', () => {
  test('returns all-false when not in a call window', () => {
    const state = createTestState({
      hands: [
        ['b1', 'b1', 'b1', ...JUNK],
        ['b2', 'b2', ...JUNK],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const calls = getCallsForSeat(state, 1);
    expect(calls).toEqual({ canPong: false, canKong: false, canWin: false, chowOptions: [] });
    expect(hasAnyCall(calls)).toBe(false);
  });

  test('returns all-false for the discarder', () => {
    const state = createTestState({
      hands: [
        ['b1', 'b1', 'b1', 'b1', ...JUNK.slice(1)],
        ['b2', 'b2', ...JUNK],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    // Seat 0 discards a b1 but still holds three more
    const after = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(after.phase).toBe(GamePhase.CallWindow);
    expect(hasAnyCall(getCallsForSeat(after, 0))).toBe(false);
  });

  test('detects pong with 2 matching tiles (but not kong)', () => {
    const state = createTestState({
      hands: [
        ['b5', ...JUNK, 'c3', 'c4'],
        ['b5', 'b5', ...JUNK],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const after = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const calls = getCallsForSeat(after, 1);
    expect(calls.canPong).toBe(true);
    expect(calls.canKong).toBe(false);
    expect(calls.canWin).toBe(false);
  });

  test('detects kong with 3 matching tiles', () => {
    const state = createTestState({
      hands: [
        ['b5', ...JUNK, 'c3', 'c4'],
        [...JUNK, 'c1', 'c1'],
        ['b5', 'b5', 'b5', ...JUNK.slice(0, 10)],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const after = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const calls = getCallsForSeat(after, 2);
    expect(calls.canPong).toBe(true);
    expect(calls.canKong).toBe(true);
  });

  test('chow options only for the seat next in turn order', () => {
    const state = createTestState({
      hands: [
        ['b5', ...JUNK, 'c3', 'c4'],
        ['b3', 'b4', 'b6', 'b7', ...JUNK.slice(0, 9)],
        ['b3', 'b4', 'b6', 'b7', ...JUNK.slice(0, 9)],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const after = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });

    // Seat 1 (next in turn) can chow b5: [b3,b4], [b4,b6], [b6,b7]
    const calls1 = getCallsForSeat(after, 1);
    expect(calls1.chowOptions).toHaveLength(3);
    for (const [id1, id2] of calls1.chowOptions) {
      expect(after.players[1].hand.some(t => t.id === id1)).toBe(true);
      expect(after.players[1].hand.some(t => t.id === id2)).toBe(true);
    }

    // Seat 2 has the same tiles but is not next in turn — no chow
    const calls2 = getCallsForSeat(after, 2);
    expect(calls2.chowOptions).toHaveLength(0);
  });

  test('no chow options on honor discards', () => {
    const state = createTestState({
      hands: [
        ['we', ...JUNK, 'c3', 'c4'],
        ['b3', 'b4', 'b6', 'b7', ...JUNK.slice(0, 9)],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const after = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(getCallsForSeat(after, 1).chowOptions).toHaveLength(0);
  });

  test('detects win on the discard (min faan respected)', () => {
    const state = createTestState({
      hands: [
        ['b9', ...JUNK, 'c3', 'c4'],
        // Half flush + dragon pong waiting on b9 — well above min faan
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'dr', 'dr', 'dr', 'b5', 'b5'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const after = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const calls = getCallsForSeat(after, 1);
    expect(calls.canWin).toBe(true);
  });

  test('win below min faan is not offered', () => {
    const state = createTestState({
      hands: [
        ['b9', ...JUNK, 'c3', 'c4'],
        // Winning shape but only ~2 faan (concealed + no flowers) with minFaan 3
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'c1', 'c1', 'c1', 'c2', 'c2'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const after = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(getCallsForSeat(after, 1).canWin).toBe(false);
  });

  test('rob-the-kong window: only win is offered', () => {
    const state = createTestState({
      hands: [
        ['b5', ...JUNK, 'c3', 'c4'],
        ['b5', 'b5', ...JUNK], // could normally pong
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'dr', 'dr', 'dr', 'b9', 'b9'],
        [...JUNK, 'd2', 'd2'],
      ],
      phase: GamePhase.CallWindow,
    });
    // Simulate a rob window on b9 (seat 2 wins on b9)
    state.lastDiscard = { tile: parseTile('b9', 'rob-tile'), player: 0, isKongRob: true };

    const pongSeat = getCallsForSeat(state, 1);
    expect(pongSeat.canPong).toBe(false);
    expect(pongSeat.canKong).toBe(false);
    expect(pongSeat.chowOptions).toHaveLength(0);

    const winSeat = getCallsForSeat(state, 2);
    expect(winSeat.canWin).toBe(true);
    expect(winSeat.canPong).toBe(false);
  });
});

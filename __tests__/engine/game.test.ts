import { initGame, applyAction } from '@engine/game';
import { GamePhase } from '@engine/gameState';
import { Wind } from '@engine/tiles';
import { createTestState } from './helpers';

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
    expect(next.players[0].discards[0].tile.id).toBe(tileToDiscard.id);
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

describe('applyAction — win', () => {
  test('self-draw win: player draws winning tile and declares win', () => {
    // Player 0 has a hand that needs just one tile to win
    // b1b2b3 b4b5b6 b7b8b9 c1c1c1 + c2 (needs c2 pair)
    const state = createTestState({
      hands: [
        ['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c1','c1','c2','c2'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
      ],
    });

    // Player 0 already has 14 tiles and a winning hand, declare win
    const afterWin = applyAction(state, { type: 'win' });
    expect(afterWin.phase).toBe(GamePhase.Finished);
    expect(afterWin.winner).toBe(0);
    expect(afterWin.selfDrawn).toBe(true);
  });

  test('discard win: player claims discard to complete winning hand', () => {
    // Player 1 needs b9 to complete: b1b2b3 b4b5b6 b7b8[b9] drdrdr b5b5 (half flush + dragon pong)
    const state = createTestState({
      hands: [
        ['b9','d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['b1','b2','b3','b4','b5','b6','b7','b8','dr','dr','dr','b5','b5'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
      ],
    });

    // East discards b9
    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(afterDiscard.phase).toBe(GamePhase.CallWindow);

    // South declares win
    const afterWin = applyAction(afterDiscard, { type: 'win' });
    expect(afterWin.phase).toBe(GamePhase.Finished);
    expect(afterWin.winner).toBe(1);
    expect(afterWin.selfDrawn).toBe(false);
    expect(afterWin.winningTile).not.toBeNull();
  });

  test('discard win: winning tile is added to the winner hand (regression)', () => {
    const state = createTestState({
      hands: [
        ['b9','d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['b1','b2','b3','b4','b5','b6','b7','b8','dr','dr','dr','b5','b5'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
      ],
    });

    const discardedTile = state.players[0].hand[0]; // b9
    const afterDiscard = applyAction(state, { type: 'discard', tileId: discardedTile.id });
    const afterWin = applyAction(afterDiscard, { type: 'win' });

    expect(afterWin.winner).toBe(1);
    // The claimed discard must be in the winner's hand (full 14-tile hand)
    expect(afterWin.players[1].hand).toHaveLength(14);
    expect(afterWin.players[1].hand.some(t => t.id === discardedTile.id)).toBe(true);
    // And removed from the discarder's discard pile
    expect(afterWin.players[0].discards.some(d => d.tile.id === discardedTile.id)).toBe(false);
  });

  test('win with player specified awards only that seat', () => {
    // Both seat 1 and seat 3 could win on b9; a claim from seat 3 must award seat 3
    const state = createTestState({
      hands: [
        ['b9','d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['b1','b2','b3','b4','b5','b6','b7','b8','dr','dr','dr','b5','b5'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['b1','b2','b3','b4','b5','b6','b7','b8','dg','dg','dg','b5','b5'],
      ],
    });

    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const afterWin = applyAction(afterDiscard, { type: 'win', player: 3 });
    expect(afterWin.phase).toBe(GamePhase.Finished);
    expect(afterWin.winner).toBe(3);
  });

  test('win with player specified is rejected if that seat cannot win', () => {
    const state = createTestState({
      hands: [
        ['b9','d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['b1','b2','b3','b4','b5','b6','b7','b8','dr','dr','dr','b5','b5'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
      ],
    });

    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    // Seat 2 cannot win on b9 — claim must not award anyone (not even seat 1)
    const afterWin = applyAction(afterDiscard, { type: 'win', player: 2 });
    expect(afterWin.phase).toBe(GamePhase.CallWindow);
    expect(afterWin.winner).toBeNull();
  });

  test('win without player scans in turn order from discarder (closest wins)', () => {
    // Discarder is seat 1; seats 2 and 0 can both win on b9.
    // Turn order from seat 1 is 2 -> 3 -> 0, so seat 2 must win, not seat 0.
    const state = createTestState({
      hands: [
        ['b1','b2','b3','b4','b5','b6','b7','b8','dg','dg','dg','b5','b5'],
        ['b9','d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['b1','b2','b3','b4','b5','b6','b7','b8','dr','dr','dr','b5','b5'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
      ],
      activePlayer: 1,
    });

    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[1].hand[0].id });
    const afterWin = applyAction(afterDiscard, { type: 'win' });
    expect(afterWin.phase).toBe(GamePhase.Finished);
    expect(afterWin.winner).toBe(2);
  });

  test('cannot win with non-winning hand', () => {
    const state = createTestState({
      hands: [
        ['b1','b2','b3','b4','b5','b6','b7','b8','b9','c1','c2','c3','c4','c5'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
        ['d1','d2','d3','d4','d5','d6','d7','d8','d9','we','ws','ww','wn'],
      ],
    });

    // Player 0 tries to declare win but hand is not winning
    const result = applyAction(state, { type: 'win' });
    // Should not transition to finished
    expect(result.phase).not.toBe(GamePhase.Finished);
    expect(result.winner).toBeNull();
  });
});

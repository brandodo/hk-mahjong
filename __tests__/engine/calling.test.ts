import { applyAction } from '@engine/game';
import { GamePhase, MeldType } from '@engine/gameState';
import { createTestState } from './helpers';

describe('Pong', () => {
  test('player can pong a discarded tile if they have 2 matching tiles', () => {
    const state = createTestState({
      hands: [
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'c1', 'c2', 'c3', 'c4', 'c5'],
        ['b1', 'b1', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'd1', 'd2', 'd3', 'd4'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
        ['dr', 'dr', 'dr', 'dg', 'dg', 'dg', 'dw', 'dw', 'dw', 'we', 'we', 'ws', 'ws'],
      ],
    });

    // East discards b1
    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    expect(afterDiscard.phase).toBe(GamePhase.CallWindow);

    // South pongs (player 1 has two b1s)
    const afterPong = applyAction(afterDiscard, { type: 'pong' });
    expect(afterPong.players[1].melds).toHaveLength(1);
    expect(afterPong.players[1].melds[0].type).toBe(MeldType.Pong);
    expect(afterPong.players[1].melds[0].tiles).toHaveLength(3);
    expect(afterPong.phase).toBe(GamePhase.Discarding);
    expect(afterPong.activePlayer).toBe(1);
    // Hand should be 13 - 2 (used for pong) = 11
    expect(afterPong.players[1].hand).toHaveLength(11);
  });
});

describe('Chow', () => {
  test('next player in turn can chow a discarded tile to form a sequence', () => {
    const state = createTestState({
      hands: [
        ['b5', 'b2', 'b3', 'b4', 'c5', 'c6', 'c7', 'c8', 'c9', 'd1', 'd2', 'd3', 'd4', 'd5'],
        ['b3', 'b4', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'd1', 'd2', 'd3', 'd4'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
        ['dr', 'dr', 'dr', 'dg', 'dg', 'dg', 'dw', 'dw', 'dw', 'we', 'we', 'ws', 'ws'],
      ],
    });

    // East discards b5
    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });

    // South chows with b3, b4 from hand (forming b3-b4-b5)
    const b3Id = afterDiscard.players[1].hand[0].id; // b3
    const b4Id = afterDiscard.players[1].hand[1].id; // b4
    const afterChow = applyAction(afterDiscard, { type: 'chow', tiles: [b3Id, b4Id] });

    expect(afterChow.players[1].melds).toHaveLength(1);
    expect(afterChow.players[1].melds[0].type).toBe(MeldType.Chow);
    expect(afterChow.players[1].melds[0].tiles).toHaveLength(3);
    expect(afterChow.phase).toBe(GamePhase.Discarding);
    expect(afterChow.activePlayer).toBe(1);
    // Hand should be 13 - 2 (used for chow) = 11
    expect(afterChow.players[1].hand).toHaveLength(11);
  });
});

describe('Kong', () => {
  test('player can kong a discarded tile if they have 3 matching tiles', () => {
    const state = createTestState({
      hands: [
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'c1', 'c2', 'c3', 'c4', 'c5'],
        ['b1', 'b1', 'b1', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'd1', 'd2', 'd3', 'd4'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
        ['dr', 'dr', 'dr', 'dg', 'dg', 'dg', 'dw', 'dw', 'dw', 'we', 'we', 'ws', 'ws'],
      ],
    });

    // East discards b1
    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });

    // South kongs
    const afterKong = applyAction(afterDiscard, { type: 'kong' });
    expect(afterKong.players[1].melds).toHaveLength(1);
    expect(afterKong.players[1].melds[0].type).toBe(MeldType.Kong);
    expect(afterKong.players[1].melds[0].tiles).toHaveLength(4);
    // After kong, player draws replacement from dead wall, so they have 14 tiles total
    // Hand: 13 - 3 (used for kong) + 1 (replacement draw) = 11
    expect(afterKong.players[1].hand).toHaveLength(11);
    expect(afterKong.phase).toBe(GamePhase.Discarding);
    expect(afterKong.activePlayer).toBe(1);
  });
});

describe('Concealed Kong', () => {
  test('player can declare concealed kong with 4 matching tiles in hand', () => {
    const state = createTestState({
      hands: [
        ['b1', 'b1', 'b1', 'b1', 'b5', 'b6', 'b7', 'b8', 'b9', 'c1', 'c2', 'c3', 'c4', 'c5'],
        ['c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
        ['dr', 'dr', 'dr', 'dg', 'dg', 'dg', 'dw', 'dw', 'dw', 'we', 'we', 'ws', 'ws'],
      ],
    });

    // East declares concealed kong of b1
    const afterKong = applyAction(state, { type: 'concealed_kong', tileId: state.players[0].hand[0].id });
    expect(afterKong.players[0].melds).toHaveLength(1);
    expect(afterKong.players[0].melds[0].type).toBe(MeldType.ConcealedKong);
    expect(afterKong.players[0].melds[0].tiles).toHaveLength(4);
    // Hand: 14 - 4 (kong) + 1 (replacement) = 11
    expect(afterKong.players[0].hand).toHaveLength(11);
    expect(afterKong.phase).toBe(GamePhase.Discarding);
  });
});

describe('Add Kong', () => {
  test('player can add 4th tile to existing pong', () => {
    const state = createTestState({
      hands: [
        ['b1', 'b5', 'b6', 'b7', 'b8', 'b9', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'],
        ['c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'],
        ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'we', 'ws', 'ww', 'wn'],
        ['dr', 'dr', 'dr', 'dg', 'dg', 'dg', 'dw', 'dw', 'dw', 'we', 'we', 'ws', 'ws'],
      ],
    });

    // Manually add an existing pong of b1 to player 0
    const b1Tile = state.players[0].hand[0]; // b1
    state.players[0].melds = [{
      type: 'pong' as any,
      tiles: [
        { ...b1Tile, id: '900' },
        { ...b1Tile, id: '901' },
        { ...b1Tile, id: '902' },
      ],
      fromPlayer: 1,
    }];

    // East adds the b1 from hand to make kong
    const afterKong = applyAction(state, { type: 'add_kong', tileId: b1Tile.id });
    expect(afterKong.players[0].melds).toHaveLength(1);
    expect(afterKong.players[0].melds[0].type).toBe(MeldType.Kong);
    expect(afterKong.players[0].melds[0].tiles).toHaveLength(4);
    // Hand: 14 - 1 (added tile) + 1 (replacement) = 14
    expect(afterKong.players[0].hand).toHaveLength(14);
    expect(afterKong.phase).toBe(GamePhase.Discarding);
  });
});

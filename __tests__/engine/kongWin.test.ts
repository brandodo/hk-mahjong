import { applyAction } from '@engine/game';
import { GamePhase, MeldType } from '@engine/gameState';
import { scoreWinner } from '@engine/scoring';
import { faanToPoints } from '@engine/payment';
import { createTestState } from './helpers';

const JUNK = ['d1', 'd4', 'd7', 'c2', 'c5', 'c8', 'we', 'ws', 'ww', 'wn', 'dr'];

describe('Kong replacement draw tracking', () => {
  test('kong from discard sets currentDraw to the replacement tile', () => {
    const state = createTestState({
      hands: [
        ['b1', ...JUNK, 'c3', 'c4'],
        ['b1', 'b1', 'b1', ...JUNK.slice(0, 10)],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });

    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const afterKong = applyAction(afterDiscard, { type: 'kong' });

    expect(afterKong.currentDraw).not.toBeNull();
    expect(afterKong.lastDrawFromDeadWall).toBe(true);
    // Replacement tile is the last tile added to the caller's hand
    const hand = afterKong.players[1].hand;
    expect(hand[hand.length - 1].id).toBe(afterKong.currentDraw!.id);
  });

  test('concealed kong sets currentDraw and lastDrawFromDeadWall', () => {
    const state = createTestState({
      hands: [
        ['b1', 'b1', 'b1', 'b1', ...JUNK.slice(1)],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });

    const after = applyAction(state, { type: 'concealed_kong', tileId: state.players[0].hand[0].id });
    expect(after.currentDraw).not.toBeNull();
    expect(after.lastDrawFromDeadWall).toBe(true);
  });

  test('a normal draw resets lastDrawFromDeadWall', () => {
    const state = createTestState({
      hands: [
        ['b1', ...JUNK, 'c3', 'c4'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    let s = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    s = { ...s, lastDrawFromDeadWall: true }; // pretend a kong happened earlier
    s = applyAction(s, { type: 'pass' });
    s = applyAction(s, { type: 'draw' });
    expect(s.lastDrawFromDeadWall).toBe(false);
  });

  test('self-draw win after concealed kong records kong replacement (嶺上開花)', () => {
    // Dead wall in createTestState is all b9: after konging c1, the replacement
    // b9 completes b1..b8,b9 + b9 pair
    const state = createTestState({
      hands: [
        ['c1', 'c1', 'c1', 'c1', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b9'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'c2', 'c2'],
        [...JUNK, 'd2', 'd2'],
      ],
    });

    const afterKong = applyAction(state, { type: 'concealed_kong', tileId: state.players[0].hand[0].id });
    expect(afterKong.lastDrawFromDeadWall).toBe(true);
    const replacement = afterKong.currentDraw!;

    const afterWin = applyAction(afterKong, { type: 'win' });
    expect(afterWin.phase).toBe(GamePhase.Finished);
    expect(afterWin.winner).toBe(0);
    expect(afterWin.selfDrawn).toBe(true);
    // Winning tile is the replacement tile, not a stale draw
    expect(afterWin.winningTile?.id).toBe(replacement.id);
    expect(afterWin.winContext).toEqual({
      kongReplacement: true,
      lastTile: false,
      robbedKong: false,
    });

    const score = scoreWinner(afterWin);
    expect(score).not.toBeNull();
    expect(score!.elements.some(e => e.name === 'Kong Replacement Win')).toBe(true);
    expect(score!.points).toBe(faanToPoints(score!.total));
  });

  test('self-draw win on the last live-wall tile records lastTile (海底撈月)', () => {
    const state = createTestState({
      hands: [
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'c1', 'c1', 'c1', 'c2', 'c2'],
        [...JUNK, 'c3', 'c3'],
        [...JUNK, 'c4', 'c4'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    state.wall = { ...state.wall, live: [] }; // last tile was just drawn

    const afterWin = applyAction(state, { type: 'win' });
    expect(afterWin.phase).toBe(GamePhase.Finished);
    expect(afterWin.winContext?.lastTile).toBe(true);

    const score = scoreWinner(afterWin);
    expect(score!.elements.some(e => e.name === 'Last Tile Win')).toBe(true);
  });
});

describe('Robbing the kong (搶槓)', () => {
  function robSetup() {
    // Seat 0 has a pong of b9 and draws the 4th b9; seat 2 wins on b9
    const state = createTestState({
      hands: [
        ['b9', ...JUNK, 'c3', 'c4'],
        [...JUNK, 'c1', 'c1'],
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'dr', 'dr', 'dr', 'b5', 'b5'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const b9 = state.players[0].hand[0];
    state.players[0].melds = [{
      type: MeldType.Pong,
      tiles: [
        { ...b9, id: 'p900' },
        { ...b9, id: 'p901' },
        { ...b9, id: 'p902' },
      ],
      fromPlayer: 1,
    }];
    return { state, b9 };
  }

  test('add_kong opens a rob window when another player can win on the tile', () => {
    const { state, b9 } = robSetup();
    const after = applyAction(state, { type: 'add_kong', tileId: b9.id });

    expect(after.phase).toBe(GamePhase.CallWindow);
    expect(after.lastDiscard).toEqual(expect.objectContaining({ player: 0, isKongRob: true }));
    expect(after.lastDiscard?.tile.id).toBe(b9.id);
    expect(after.pendingKong).toEqual({ player: 0, tileId: b9.id, pongMeldIndex: 0 });
    // Tile removed from declarer's hand while window is open
    expect(after.players[0].hand.some(t => t.id === b9.id)).toBe(false);
    // Kong not completed yet
    expect(after.players[0].melds[0].type).toBe(MeldType.Pong);
    expect(after.players[0].melds[0].tiles).toHaveLength(3);
  });

  test('pong/kong/chow are rejected during a rob window', () => {
    const { state, b9 } = robSetup();
    const window = applyAction(state, { type: 'add_kong', tileId: b9.id });

    expect(applyAction(window, { type: 'pong' })).toBe(window);
    expect(applyAction(window, { type: 'kong' })).toBe(window);
    const anyTiles = window.players[1].hand.slice(0, 2).map(t => t.id) as [string, string];
    expect(applyAction(window, { type: 'chow', tiles: anyTiles })).toBe(window);
  });

  test('win during rob window awards the tile with robbedKong context', () => {
    const { state, b9 } = robSetup();
    const window = applyAction(state, { type: 'add_kong', tileId: b9.id });
    const afterWin = applyAction(window, { type: 'win', player: 2 });

    expect(afterWin.phase).toBe(GamePhase.Finished);
    expect(afterWin.winner).toBe(2);
    expect(afterWin.winningTile?.id).toBe(b9.id);
    expect(afterWin.winContext?.robbedKong).toBe(true);
    expect(afterWin.pendingKong).toBeNull();
    // Winner's hand contains the robbed tile
    expect(afterWin.players[2].hand.some(t => t.id === b9.id)).toBe(true);
    // Declarer keeps the pong (kong never completed)
    expect(afterWin.players[0].melds[0].type).toBe(MeldType.Pong);
    expect(afterWin.players[0].melds[0].tiles).toHaveLength(3);

    const score = scoreWinner(afterWin);
    expect(score!.elements.some(e => e.name === 'Robbing the Kong')).toBe(true);
  });

  test('pass during rob window completes the kong and draws a replacement', () => {
    const { state, b9 } = robSetup();
    const window = applyAction(state, { type: 'add_kong', tileId: b9.id });
    const handBefore = window.players[0].hand.length;

    const afterPass = applyAction(window, { type: 'pass' });

    expect(afterPass.phase).toBe(GamePhase.Discarding);
    expect(afterPass.activePlayer).toBe(0);
    expect(afterPass.pendingKong).toBeNull();
    expect(afterPass.lastDiscard).toBeNull();
    // Pong upgraded to kong including the added tile
    expect(afterPass.players[0].melds[0].type).toBe(MeldType.Kong);
    expect(afterPass.players[0].melds[0].tiles).toHaveLength(4);
    expect(afterPass.players[0].melds[0].tiles.some(t => t.id === b9.id)).toBe(true);
    // Replacement drawn from dead wall
    expect(afterPass.players[0].hand).toHaveLength(handBefore + 1);
    expect(afterPass.currentDraw).not.toBeNull();
    expect(afterPass.lastDrawFromDeadWall).toBe(true);
  });

  test('add_kong completes normally when nobody can rob', () => {
    const state = createTestState({
      hands: [
        ['b9', ...JUNK, 'c3', 'c4'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'c4', 'c4'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const b9 = state.players[0].hand[0];
    state.players[0].melds = [{
      type: MeldType.Pong,
      tiles: [
        { ...b9, id: 'p900' },
        { ...b9, id: 'p901' },
        { ...b9, id: 'p902' },
      ],
      fromPlayer: 1,
    }];

    const after = applyAction(state, { type: 'add_kong', tileId: b9.id });
    expect(after.phase).toBe(GamePhase.Discarding);
    expect(after.players[0].melds[0].type).toBe(MeldType.Kong);
    expect(after.pendingKong).toBeFalsy();
    expect(after.currentDraw).not.toBeNull();
    expect(after.lastDrawFromDeadWall).toBe(true);
  });
});

describe('scoreWinner', () => {
  test('returns null when there is no winner', () => {
    const state = createTestState({
      hands: [
        ['b1', ...JUNK, 'c3', 'c4'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'c4', 'c4'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    expect(scoreWinner(state)).toBeNull();
  });

  test('discard win: scores the full 14-tile hand including the claimed tile', () => {
    const state = createTestState({
      hands: [
        ['b9', ...JUNK, 'c3', 'c4'],
        ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'dr', 'dr', 'dr', 'b5', 'b5'],
        [...JUNK, 'c1', 'c1'],
        [...JUNK, 'd2', 'd2'],
      ],
    });
    const afterDiscard = applyAction(state, { type: 'discard', tileId: state.players[0].hand[0].id });
    const afterWin = applyAction(afterDiscard, { type: 'win', player: 1 });
    expect(afterWin.winner).toBe(1);

    const score = scoreWinner(afterWin);
    expect(score).not.toBeNull();
    // Half Flush (3) is only detectable with the winning b9 in the hand
    expect(score!.elements.some(e => e.name === 'Half Flush')).toBe(true);
    expect(score!.elements.some(e => e.name === 'Dragon Pong')).toBe(true);
    expect(score!.total).toBeGreaterThanOrEqual(3);
    expect(score!.points).toBe(faanToPoints(score!.total));
  });
});

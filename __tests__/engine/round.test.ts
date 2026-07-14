import { initRound, advanceRound, applyScores, startNewHand, type RoundState } from '@engine/round';
import { Wind } from '@engine/tiles';

describe('Round management', () => {
  test('initRound starts with East wind, dealer 0', () => {
    const round = initRound({ seed: 42 });
    expect(round.prevailingWind).toBe(Wind.East);
    expect(round.dealerIndex).toBe(0);
    expect(round.roundNumber).toBe(0);
    expect(round.handNumber).toBe(0);
    expect(round.gameOver).toBe(false);
    expect(round.currentGame).not.toBeNull();
  });

  test('current game has correct prevailing wind and seat winds', () => {
    const round = initRound({ seed: 42 });
    expect(round.currentGame!.prevailingWind).toBe(Wind.East);
    expect(round.currentGame!.seatWinds[0]).toBe(Wind.East);
    expect(round.currentGame!.seatWinds[1]).toBe(Wind.South);
    expect(round.currentGame!.seatWinds[2]).toBe(Wind.West);
    expect(round.currentGame!.seatWinds[3]).toBe(Wind.North);
    expect(round.currentGame!.dealerIndex).toBe(0);
    expect(round.currentGame!.activePlayer).toBe(0);
  });

  test('minFaan is carried into each hand (default 3)', () => {
    const round = initRound({ seed: 42 });
    expect(round.minFaan).toBe(3);
    expect(round.currentGame!.minFaan).toBe(3);

    const custom = initRound({ seed: 42, minFaan: 1 });
    expect(custom.minFaan).toBe(1);
    expect(custom.currentGame!.minFaan).toBe(1);

    // Survives advancing to the next hand
    const next = advanceRound(custom, 2);
    expect(next.minFaan).toBe(1);
    expect(next.currentGame!.minFaan).toBe(1);
  });

  test('the round dealer is dealt 14 tiles, others 13', () => {
    // initGame randomizes its own dealer; startNewHand must ensure the
    // 14-tile hand lands on the round's dealer seat. Run several seeds so
    // the random internal dealer varies.
    for (let seed = 1; seed <= 10; seed++) {
      const round = initRound({ seed });
      const game = round.currentGame!;
      for (let p = 0; p < 4; p++) {
        expect(game.players[p].hand.length).toBe(p === round.dealerIndex ? 14 : 13);
      }
    }
  });

  test('rotated dealer is dealt 14 tiles after dealership moves', () => {
    let round = initRound({ seed: 7 });
    round = advanceRound(round, 2); // non-dealer wins, dealer 0 -> 1
    const game = round.currentGame!;
    for (let p = 0; p < 4; p++) {
      expect(game.players[p].hand.length).toBe(p === 1 ? 14 : 13);
    }
    expect(game.activePlayer).toBe(1);
  });

  test('dealer stays when dealer wins', () => {
    const round = initRound({ seed: 42 });
    const next = advanceRound(round, 0); // dealer (seat 0) won
    expect(next.dealerIndex).toBe(0);
    expect(next.handNumber).toBe(1);
    expect(next.roundNumber).toBe(0);
    expect(next.prevailingWind).toBe(Wind.East);
    expect(next.currentGame).not.toBeNull();
  });

  test('dealer stays on draw (no winner)', () => {
    const round = initRound({ seed: 42 });
    const next = advanceRound(round, null);
    expect(next.dealerIndex).toBe(0);
    expect(next.handNumber).toBe(1);
    expect(next.roundNumber).toBe(0);
    expect(next.currentGame).not.toBeNull();
  });

  test('dealer rotates when non-dealer wins', () => {
    const round = initRound({ seed: 42 });
    const next = advanceRound(round, 2); // seat 2 won
    expect(next.dealerIndex).toBe(1);
    expect(next.handNumber).toBe(1); // second hand of the East round
    expect(next.roundNumber).toBe(0);
  });

  test('hand number keeps counting within a wind round, including redeals', () => {
    let round = initRound({ seed: 42 });
    round = advanceRound(round, 0);    // dealer redeal -> hand 1
    expect(round.handNumber).toBe(1);
    round = advanceRound(round, null); // draw redeal -> hand 2
    expect(round.handNumber).toBe(2);
    round = advanceRound(round, 1);    // non-dealer win -> hand 3, dealer 1
    expect(round.handNumber).toBe(3);
    expect(round.dealerIndex).toBe(1);
  });

  test('seat winds update with dealer rotation', () => {
    let round = initRound({ seed: 42 });
    round = advanceRound(round, 2); // dealer rotates to 1
    expect(round.currentGame!.seatWinds[1]).toBe(Wind.East); // new dealer is East
    expect(round.currentGame!.seatWinds[2]).toBe(Wind.South);
    expect(round.currentGame!.seatWinds[3]).toBe(Wind.West);
    expect(round.currentGame!.seatWinds[0]).toBe(Wind.North); // seat 0 is now North
  });

  test('prevailing wind advances after seat-3 dealership ends', () => {
    let round = initRound({ seed: 42 });
    // Non-dealer wins 4 times to pass the dealership 0 -> 1 -> 2 -> 3 -> (wind advance) 0
    round = advanceRound(round, 1); // dealer 0 -> 1
    expect(round.prevailingWind).toBe(Wind.East);
    round = advanceRound(round, 2); // dealer 1 -> 2
    expect(round.prevailingWind).toBe(Wind.East);
    round = advanceRound(round, 3); // dealer 2 -> 3
    expect(round.prevailingWind).toBe(Wind.East);
    round = advanceRound(round, 0); // seat-3 dealership ends -> South round
    expect(round.prevailingWind).toBe(Wind.South);
    expect(round.roundNumber).toBe(1);
    expect(round.dealerIndex).toBe(0);
    expect(round.handNumber).toBe(0);
    expect(round.gameOver).toBe(false);
    expect(round.currentGame!.prevailingWind).toBe(Wind.South);
    expect(round.currentGame!.seatWinds[0]).toBe(Wind.East); // dealer back to seat 0
  });

  test('dealer wins during seat-3 dealership do not advance the wind', () => {
    let round = initRound({ seed: 42 });
    round = advanceRound(round, 1);
    round = advanceRound(round, 2);
    round = advanceRound(round, 3); // dealer is now seat 3
    expect(round.dealerIndex).toBe(3);
    round = advanceRound(round, 3); // dealer 3 wins — stays, no wind advance
    expect(round.dealerIndex).toBe(3);
    expect(round.prevailingWind).toBe(Wind.East);
    round = advanceRound(round, 0); // non-dealer wins — wind advances
    expect(round.prevailingWind).toBe(Wind.South);
  });

  test('game ends after 4 full rounds', () => {
    let round = initRound({ seed: 42 });
    const windsSeen: Wind[] = [round.prevailingWind];
    // 16 non-dealer wins pass the dealership through all seats of all 4 winds
    for (let i = 0; i < 16; i++) {
      expect(round.gameOver).toBe(false);
      const winner = (round.dealerIndex + 1) % 4;
      round = advanceRound(round, winner);
      if (windsSeen[windsSeen.length - 1] !== round.prevailingWind) {
        windsSeen.push(round.prevailingWind);
      }
    }
    expect(round.gameOver).toBe(true);
    expect(round.currentGame).toBeNull();
    expect(windsSeen).toEqual([Wind.East, Wind.South, Wind.West, Wind.North]);
  });

  test('applyScores updates cumulative scores', () => {
    let round = initRound({ seed: 42 });
    round = applyScores(round, [10, -5, -3, -2]);
    expect(round.scores).toEqual([10, -5, -3, -2]);
    round = applyScores(round, [-4, 8, -2, -2]);
    expect(round.scores).toEqual([6, 3, -5, -4]);
  });

  test('scores survive round advancement', () => {
    let round = initRound({ seed: 42 });
    round = applyScores(round, [64, -32, -16, -16]);
    round = advanceRound(round, 2);
    expect(round.scores).toEqual([64, -32, -16, -16]);
  });

  test('startNewHand preserves unknown round fields on the game state', () => {
    const round = initRound({ seed: 42 });
    // spread-through sanity: currentGame retains engine fields
    const game = round.currentGame!;
    expect(game.winner).toBeNull();
    expect(game.turnNumber).toBe(0);
    const again = startNewHand(round as RoundState);
    expect(again.currentGame).not.toBeNull();
  });
});

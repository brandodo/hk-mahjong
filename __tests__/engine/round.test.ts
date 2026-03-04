import { initRound, advanceRound, applyScores } from '@engine/round';
import { Wind } from '@engine/tiles';
import { GamePhase } from '@engine/gameState';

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
    expect(round.currentGame!.dealerIndex).toBe(0);
  });

  test('dealer stays when dealer wins', () => {
    const round = initRound({ seed: 42 });
    const next = advanceRound(round, 0); // dealer (seat 0) won
    expect(next.dealerIndex).toBe(0);
    expect(next.handNumber).toBe(1);
    expect(next.roundNumber).toBe(0);
    expect(next.currentGame).not.toBeNull();
  });

  test('dealer stays on draw (no winner)', () => {
    const round = initRound({ seed: 42 });
    const next = advanceRound(round, null);
    expect(next.dealerIndex).toBe(0);
    expect(next.handNumber).toBe(1);
  });

  test('dealer rotates when non-dealer wins', () => {
    const round = initRound({ seed: 42 });
    const next = advanceRound(round, 2); // seat 2 won
    expect(next.dealerIndex).toBe(1);
    expect(next.handNumber).toBe(0);
  });

  test('seat winds update with dealer rotation', () => {
    let round = initRound({ seed: 42 });
    round = advanceRound(round, 2); // dealer rotates to 1
    expect(round.currentGame!.seatWinds[1]).toBe(Wind.East); // new dealer is East
    expect(round.currentGame!.seatWinds[0]).toBe(Wind.North); // seat 0 is now North
  });

  test('prevailing wind advances after full dealer rotation', () => {
    let round = initRound({ seed: 42 });
    // Non-dealer wins 4 times to rotate dealer through 0→1→2→3→0
    round = advanceRound(round, 1); // dealer 0→1
    expect(round.prevailingWind).toBe(Wind.East);
    round = advanceRound(round, 2); // dealer 1→2
    expect(round.prevailingWind).toBe(Wind.East);
    round = advanceRound(round, 3); // dealer 2→3
    expect(round.prevailingWind).toBe(Wind.East);
    round = advanceRound(round, 0); // dealer 3→0, round complete
    expect(round.prevailingWind).toBe(Wind.South);
    expect(round.roundNumber).toBe(1);
  });

  test('game ends after 4 full rounds', () => {
    let round = initRound({ seed: 42 });
    // Quickly advance through 4 rounds (16 dealer rotations)
    for (let r = 0; r < 4; r++) {
      for (let d = 0; d < 4; d++) {
        if (round.gameOver) break;
        const winner = (round.dealerIndex + 1) % 4;
        round = advanceRound(round, winner);
      }
    }
    expect(round.gameOver).toBe(true);
  });

  test('applyScores updates cumulative scores', () => {
    let round = initRound({ seed: 42 });
    round = applyScores(round, [10, -5, -3, -2]);
    expect(round.scores).toEqual([10, -5, -3, -2]);
    round = applyScores(round, [-4, 8, -2, -2]);
    expect(round.scores).toEqual([6, 3, -5, -4]);
  });
});

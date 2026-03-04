import { Wind } from './tiles';
import { type GameState, GamePhase } from './gameState';
import { initGame, type GameOptions } from './game';

/**
 * Tracks state across multiple hands in a game.
 * A full HK Mahjong game = 4 wind rounds, each with at least 4 hands.
 * Prevailing wind advances after each round completes.
 * Dealer stays if they win; otherwise rotates to next player.
 */

export type RoundState = {
  /** Current prevailing wind (East, South, West, North) */
  prevailingWind: Wind;
  /** Which round we're in (0-3, one per wind) */
  roundNumber: number;
  /** Which hand within the current round (0+, resets when round advances) */
  handNumber: number;
  /** Current dealer seat index (0-3) */
  dealerIndex: number;
  /** Cumulative scores for each player */
  scores: [number, number, number, number];
  /** Is the full game over? */
  gameOver: boolean;
  /** Current hand's game state */
  currentGame: GameState | null;
  /** Seed base for deterministic games */
  seedBase: number;
};

const WIND_ORDER: Wind[] = [Wind.East, Wind.South, Wind.West, Wind.North];

export function initRound(options: { seed?: number; scores?: [number, number, number, number] } = {}): RoundState {
  const seedBase = options.seed ?? Math.floor(Math.random() * 100000);
  const state: RoundState = {
    prevailingWind: Wind.East,
    roundNumber: 0,
    handNumber: 0,
    dealerIndex: 0,
    scores: options.scores ?? [0, 0, 0, 0],
    gameOver: false,
    currentGame: null,
    seedBase,
  };
  return startNewHand(state);
}

export function startNewHand(round: RoundState): RoundState {
  const seed = round.seedBase + round.roundNumber * 100 + round.handNumber;
  const seatWinds = computeSeatWinds(round.dealerIndex);
  const game = initGame({ seed });

  // Override seat winds and prevailing wind
  return {
    ...round,
    currentGame: {
      ...game,
      prevailingWind: round.prevailingWind,
      seatWinds,
      dealerIndex: round.dealerIndex,
      activePlayer: round.dealerIndex,
    },
  };
}

/**
 * After a hand finishes, advance the round state.
 * Returns updated RoundState with the next hand started,
 * or gameOver = true if all 4 rounds are done.
 */
export function advanceRound(round: RoundState, winnerIndex: number | null): RoundState {
  const dealerWon = winnerIndex === round.dealerIndex;
  let { dealerIndex, handNumber, roundNumber, prevailingWind, gameOver } = round;

  if (dealerWon || winnerIndex === null) {
    // Dealer stays — just increment hand number (extra hand)
    handNumber++;
  } else {
    // Rotate dealer
    const nextDealer = (dealerIndex + 1) % 4;

    if (nextDealer <= dealerIndex || (dealerIndex === 3 && nextDealer === 0)) {
      // Completed a full rotation — advance round
      // A round ends when dealer rotates past the starting seat for that round
      handNumber = 0;
      dealerIndex = nextDealer;

      if (nextDealer === 0) {
        // Full rotation complete — advance prevailing wind
        roundNumber++;
        if (roundNumber >= 4) {
          gameOver = true;
          return { ...round, roundNumber, gameOver, currentGame: null };
        }
        prevailingWind = WIND_ORDER[roundNumber];
      }
    } else {
      handNumber = 0;
      dealerIndex = nextDealer;
    }
  }

  const newRound: RoundState = {
    ...round,
    prevailingWind,
    roundNumber,
    handNumber,
    dealerIndex,
    gameOver,
    currentGame: null,
  };

  return startNewHand(newRound);
}

/**
 * Apply score changes to the round state.
 */
export function applyScores(round: RoundState, payments: number[]): RoundState {
  const scores = [...round.scores] as [number, number, number, number];
  for (let i = 0; i < 4; i++) {
    scores[i] += payments[i];
  }
  return { ...round, scores };
}

function computeSeatWinds(dealerIndex: number): [Wind, Wind, Wind, Wind] {
  const winds: Wind[] = [];
  for (let i = 0; i < 4; i++) {
    const offset = (i - dealerIndex + 4) % 4;
    winds.push(WIND_ORDER[offset]);
  }
  return winds as [Wind, Wind, Wind, Wind];
}

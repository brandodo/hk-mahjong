import { Wind } from './tiles';
import { type GameState } from './gameState';
import { initGame } from './game';

/**
 * Tracks state across multiple hands in a game.
 * A full HK Mahjong game = 4 wind rounds (East, South, West, North).
 * Within a round, the dealership passes through seats 0 -> 1 -> 2 -> 3.
 * The dealer redeals (keeps the dealership) when they win or the hand is a
 * draw; when a non-dealer wins, the dealership moves to the next seat.
 * When the dealership would pass beyond seat 3, the prevailing wind advances
 * and the dealership returns to seat 0. After the North round completes,
 * the game is over.
 */

export type RoundState = {
  /** Current prevailing wind (East, South, West, North) */
  prevailingWind: Wind;
  /** Which round we're in (0-3, one per wind) */
  roundNumber: number;
  /** Which hand within the current wind round (0+, includes dealer redeals; resets when the wind advances) */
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
  /** Minimum faan required to win, passed to each hand */
  minFaan: number;
};

const WIND_ORDER: Wind[] = [Wind.East, Wind.South, Wind.West, Wind.North];

export type RoundOptions = {
  seed?: number;
  scores?: [number, number, number, number];
  minFaan?: number;
};

export function initRound(options: RoundOptions = {}): RoundState {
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
    minFaan: options.minFaan ?? 3,
  };
  return startNewHand(state);
}

export function startNewHand(round: RoundState): RoundState {
  const seed = round.seedBase + round.roundNumber * 100 + round.handNumber;
  const seatWinds = computeSeatWinds(round.dealerIndex);
  const game = initGame({ seed, minFaan: round.minFaan });

  // initGame picks its own (random) dealer and deals that seat 14 tiles.
  // Rotate the dealt player states so the 14-tile dealer hand lands on
  // round.dealerIndex, preserving relative turn order.
  const players = [0, 1, 2, 3].map(
    (i) => game.players[(i - round.dealerIndex + game.dealerIndex + 4) % 4],
  ) as GameState['players'];

  // Override seat winds and prevailing wind
  return {
    ...round,
    currentGame: {
      ...game,
      players,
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
 * or gameOver = true (and currentGame = null) if all 4 rounds are done.
 *
 * @param winnerIndex seat of the winner, or null for a draw (wall exhausted)
 */
export function advanceRound(round: RoundState, winnerIndex: number | null): RoundState {
  const dealerStays = winnerIndex === null || winnerIndex === round.dealerIndex;

  let { dealerIndex, handNumber, roundNumber, prevailingWind } = round;

  handNumber++;

  if (!dealerStays) {
    dealerIndex++;
    if (dealerIndex > 3) {
      // Dealership passed beyond seat 3: the prevailing wind advances.
      dealerIndex = 0;
      handNumber = 0;
      roundNumber++;
      if (roundNumber >= 4) {
        // North round complete — game over.
        return {
          ...round,
          roundNumber,
          handNumber: 0,
          dealerIndex: 0,
          gameOver: true,
          currentGame: null,
        };
      }
      prevailingWind = WIND_ORDER[roundNumber];
    }
  }

  return startNewHand({
    ...round,
    prevailingWind,
    roundNumber,
    handNumber,
    dealerIndex,
    currentGame: null,
  });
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

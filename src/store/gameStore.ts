import { create } from 'zustand';
import { type GameState, type GameAction, GamePhase } from '../engine/gameState';
import { applyAction } from '../engine/game';
import { getCallsForSeat, hasAnyCall } from '../engine/callOptions';
import { type Difficulty } from './settingsStore';
import { easyAI } from '../ai/easyAI';
import { mediumAI } from '../ai/mediumAI';
import { hardAI } from '../ai/hardAI';
import { type AIPlayer } from '../ai/types';
import { initRound, advanceRound, applyScores, type RoundState } from '../engine/round';
import { scoreWinner, type FaanResult } from '../engine/scoring';
import { calculatePayment } from '../engine/payment';

const AI_DELAY_MIN = 500;
const AI_DELAY_MAX = 1500;
const LOCAL_PLAYER = 0; // Human player is always seat 0

function getAI(difficulty: Difficulty): AIPlayer {
  switch (difficulty) {
    case 'easy': return easyAI;
    case 'medium': return mediumAI;
    case 'hard': return hardAI;
  }
}

function randomDelay(): number {
  return AI_DELAY_MIN + Math.random() * (AI_DELAY_MAX - AI_DELAY_MIN);
}

/** Check if the local player (seat 0) has any call options during CallWindow */
function humanCanCall(state: GameState): boolean {
  return hasAnyCall(getCallsForSeat(state, LOCAL_PLAYER));
}

type CallWindowState = {
  /** Best AI action (highest priority among all AIs) */
  bestAIAction: GameAction;
  bestAIPriority: number;
  /** Whether the human has responded (call or pass) */
  humanResolved: boolean;
};

/** Settlement info for the most recently finished hand */
export type HandResult = {
  winner: number | null;      // seat index, null = draw game
  selfDrawn: boolean;
  discarder: number | null;   // seat that discarded the winning tile (null if self-drawn or draw game)
  faan: FaanResult | null;    // null on draw game
  points: number;             // faanToPoints(faan.total), 0 on draw game
  payments: [number, number, number, number]; // per-seat score deltas (all 0 on draw game)
};

export type StartGameOptions = {
  seed?: number;
  minFaan?: number;
  difficulty?: Difficulty;
};

type GameStore = {
  /** Current hand's game state (mirror of round.currentGame). Null before start / after game over. */
  state: GameState | null;
  /** Multi-hand round state: scores, roundNumber, prevailingWind, handNumber, dealerIndex, gameOver. */
  round: RoundState | null;
  /** Settlement of the last finished hand (set when a hand reaches Finished, cleared on nextHand). */
  lastHandResult: HandResult | null;
  difficulty: Difficulty;
  aiTimerId: ReturnType<typeof setTimeout> | null;
  callWindow: CallWindowState | null;
  /** Start a fresh full game (East round, hand 1, dealer seat 0). */
  startGame: (options?: StartGameOptions) => void;
  dispatch: (action: GameAction) => void;
  /** Called when the human player acts during call window (call or pass) */
  dispatchCallResponse: (action: GameAction) => void;
  /** After a hand finishes, advance dealership/wind and deal the next hand (or set round.gameOver). */
  nextHand: () => void;
  reset: () => void;
};

/** Compute faan, points and payments for a finished hand. */
function settleHand(state: GameState, discarder: number | null): HandResult {
  const winner = state.winner;
  if (winner == null) {
    // Draw game: no payments
    return { winner: null, selfDrawn: false, discarder: null, faan: null, points: 0, payments: [0, 0, 0, 0] };
  }

  // The engine puts the winning tile in the winner's hand and records winContext,
  // so scoreWinner sees the complete hand plus kong-replacement/last-tile/rob bonuses.
  const scored = scoreWinner(state)!;
  const effectiveDiscarder = state.selfDrawn ? null : discarder;
  const { payments } = calculatePayment(winner, effectiveDiscarder, scored.total);

  return { winner, selfDrawn: state.selfDrawn, discarder: effectiveDiscarder, faan: scored, points: scored.points, payments };
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,
  round: null,
  lastHandResult: null,
  difficulty: 'easy',
  aiTimerId: null,
  callWindow: null,

  startGame: (options) => {
    const prev = get().aiTimerId;
    if (prev) clearTimeout(prev);

    const difficulty = options?.difficulty ?? 'easy';
    const round = initRound({ seed: options?.seed, minFaan: options?.minFaan });
    const state = round.currentGame!;
    set({ round, state, difficulty, aiTimerId: null, callWindow: null, lastHandResult: null });

    scheduleAIIfNeeded(state, difficulty);
  },

  dispatch: (action) => {
    const store = get();
    if (!store.state || !store.round) return;

    if (store.aiTimerId) clearTimeout(store.aiTimerId);

    // Capture the discarder before the action resolves — the engine does not
    // record who discarded the winning tile.
    const discarder =
      action.type === 'win' &&
      store.state.phase === GamePhase.CallWindow &&
      store.state.lastDiscard
        ? store.state.lastDiscard.player
        : null;

    const newState = applyAction(store.state, action);

    let round: RoundState = { ...store.round, currentGame: newState };
    let lastHandResult = store.lastHandResult;

    // Hand just finished: settle scores
    if (newState.phase === GamePhase.Finished && store.state.phase !== GamePhase.Finished) {
      lastHandResult = settleHand(newState, discarder);
      if (lastHandResult.winner != null) {
        round = applyScores(round, lastHandResult.payments);
      }
    }

    set({ state: newState, round, lastHandResult, aiTimerId: null, callWindow: null });

    scheduleAIIfNeeded(newState, store.difficulty);
  },

  dispatchCallResponse: (action: GameAction) => {
    const store = get();
    if (!store.state || store.state.phase !== GamePhase.CallWindow || !store.callWindow) return;

    if (action.type === 'pass') {
      // Human passed. Now resolve: if AI has a non-pass action, use it. Otherwise pass.
      const cw = store.callWindow;
      if (cw.bestAIPriority > 0) {
        // AI wants to call — dispatch the AI action
        store.dispatch(cw.bestAIAction);
      } else {
        // Everyone passes
        store.dispatch({ type: 'pass' });
      }
    } else {
      // Human made a call (pong/kong/chow/win)
      // Check if AI has higher priority
      const cw = store.callWindow;
      const humanPriority = actionPriority(action);
      if (cw.bestAIPriority > humanPriority) {
        // AI outranks human — dispatch AI action
        store.dispatch(cw.bestAIAction);
      } else {
        // Human's call wins — attribute win claims to the human seat
        const humanAction: GameAction =
          action.type === 'win' ? { ...action, player: LOCAL_PLAYER } : action;
        store.dispatch(humanAction);
      }
    }
  },

  nextHand: () => {
    const store = get();
    if (!store.round || !store.state) return;
    if (store.state.phase !== GamePhase.Finished) return;

    if (store.aiTimerId) clearTimeout(store.aiTimerId);

    const round = advanceRound(store.round, store.state.winner);
    const state = round.currentGame; // null when round.gameOver
    set({ round, state, aiTimerId: null, callWindow: null, lastHandResult: null });

    if (state) scheduleAIIfNeeded(state, store.difficulty);
  },

  reset: () => {
    const prev = get().aiTimerId;
    if (prev) clearTimeout(prev);
    set({ state: null, round: null, lastHandResult: null, aiTimerId: null, callWindow: null });
  },
}));

function scheduleAIIfNeeded(state: GameState, difficulty: Difficulty) {
  if (state.phase === GamePhase.Finished) return;

  if (state.phase === GamePhase.CallWindow) {
    const ai = getAI(difficulty);

    // Compute best AI action across all AI players
    let bestAction: GameAction = { type: 'pass' };
    let bestPriority = 0;

    for (let p = 0; p < 4; p++) {
      if (p === LOCAL_PLAYER) continue;
      if (state.lastDiscard && state.lastDiscard.player === p) continue;

      const action = ai.decideAction(state, p);
      const priority = actionPriority(action);
      if (priority > bestPriority) {
        bestPriority = priority;
        bestAction = action;
      }
    }

    const callWindowState: CallWindowState = {
      bestAIAction: bestAction,
      bestAIPriority: bestPriority,
      humanResolved: false,
    };

    // If human can call, wait for them — store the call window state
    if (humanCanCall(state)) {
      useGameStore.setState({ callWindow: callWindowState });
      // Don't schedule any AI action — wait for human via dispatchCallResponse
      return;
    }

    // Human can't call (discarder or no options). If AI has a call, dispatch after delay.
    // If all AI pass too, dispatch pass after delay.
    const actionToDispatch = bestPriority > 0 ? bestAction : { type: 'pass' } as GameAction;
    const timerId = setTimeout(() => {
      const current = useGameStore.getState();
      if (current.state && current.state.phase === GamePhase.CallWindow) {
        current.dispatch(actionToDispatch);
      }
    }, randomDelay());

    useGameStore.setState({ aiTimerId: timerId, callWindow: null });
    return;
  }

  // Auto-draw for human player
  if (state.phase === GamePhase.Drawing && state.activePlayer === LOCAL_PLAYER) {
    const timerId = setTimeout(() => {
      const current = useGameStore.getState();
      if (current.state && current.state.phase === GamePhase.Drawing &&
          current.state.activePlayer === LOCAL_PLAYER) {
        current.dispatch({ type: 'draw' });
      }
    }, 300);

    useGameStore.setState({ aiTimerId: timerId });
    return;
  }

  // Drawing or Discarding phase: if active player is AI, schedule their action
  if (state.activePlayer !== LOCAL_PLAYER) {
    const ai = getAI(difficulty);
    const action = ai.decideAction(state, state.activePlayer);

    const timerId = setTimeout(() => {
      const current = useGameStore.getState();
      if (current.state && current.state.activePlayer !== LOCAL_PLAYER &&
          current.state.phase !== GamePhase.Finished) {
        current.dispatch(action);
      }
    }, randomDelay());

    useGameStore.setState({ aiTimerId: timerId });
  }
}

function actionPriority(action: GameAction): number {
  switch (action.type) {
    case 'win': return 4;
    case 'kong': return 3;
    case 'pong': return 2;
    case 'chow': return 1;
    default: return 0;
  }
}

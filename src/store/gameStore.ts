import { create } from 'zustand';
import { type GameState, type GameAction, GamePhase } from '../engine/gameState';
import { initGame, applyAction, type GameOptions } from '../engine/game';
import { type Difficulty } from './settingsStore';
import { easyAI } from '../ai/easyAI';
import { mediumAI } from '../ai/mediumAI';
import { hardAI } from '../ai/hardAI';
import { type AIPlayer } from '../ai/types';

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

type GameStore = {
  state: GameState | null;
  difficulty: Difficulty;
  aiTimerId: ReturnType<typeof setTimeout> | null;
  startGame: (options?: GameOptions & { difficulty?: Difficulty }) => void;
  dispatch: (action: GameAction) => void;
  reset: () => void;
};

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,
  difficulty: 'easy',
  aiTimerId: null,

  startGame: (options) => {
    // Clear any pending AI timer
    const prev = get().aiTimerId;
    if (prev) clearTimeout(prev);

    const difficulty = options?.difficulty ?? 'easy';
    const state = initGame(options ?? {});
    set({ state, difficulty, aiTimerId: null });

    // East (seat 0) starts discarding. If AI is East (not local), schedule AI
    scheduleAIIfNeeded(state, difficulty);
  },

  dispatch: (action) => {
    const store = get();
    if (!store.state) return;

    // Clear any pending AI timer
    if (store.aiTimerId) clearTimeout(store.aiTimerId);

    const newState = applyAction(store.state, action);
    set({ state: newState, aiTimerId: null });

    // After state transition, check if AI should act
    scheduleAIIfNeeded(newState, store.difficulty);
  },

  reset: () => {
    const prev = get().aiTimerId;
    if (prev) clearTimeout(prev);
    set({ state: null, aiTimerId: null });
  },
}));

function scheduleAIIfNeeded(state: GameState, difficulty: Difficulty) {
  if (state.phase === GamePhase.Finished) return;

  // In CallWindow, all AI players should evaluate and respond
  if (state.phase === GamePhase.CallWindow) {
    const ai = getAI(difficulty);
    // Check each AI player for call opportunities
    // In practice, the first AI that wants to call wins (priority: win > kong > pong > chow > pass)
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

    const timerId = setTimeout(() => {
      const current = useGameStore.getState();
      if (current.state && current.state.phase === GamePhase.CallWindow) {
        current.dispatch(bestAction);
      }
    }, randomDelay());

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

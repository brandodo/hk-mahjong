import { create } from 'zustand';
import { type GameState, type GameAction } from '../engine/gameState';
import { initGame, applyAction, type GameOptions } from '../engine/game';

type GameStore = {
  state: GameState | null;
  startGame: (options?: GameOptions) => void;
  dispatch: (action: GameAction) => void;
  reset: () => void;
};

export const useGameStore = create<GameStore>((set) => ({
  state: null,
  startGame: (options) => {
    const state = initGame(options ?? {});
    set({ state });
  },
  dispatch: (action) => {
    set((store) => {
      if (!store.state) return store;
      const newState = applyAction(store.state, action);
      return { state: newState };
    });
  },
  reset: () => set({ state: null }),
}));

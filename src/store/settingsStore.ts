import { create } from 'zustand';

export type Difficulty = 'easy' | 'medium' | 'hard';

type SettingsState = {
  difficulty: Difficulty;
  minFaan: number;
  soundEnabled: boolean;
  autoPass: boolean;
  setDifficulty: (d: Difficulty) => void;
  setMinFaan: (n: number) => void;
  toggleSound: () => void;
  toggleAutoPass: () => void;
};

export const useSettingsStore = create<SettingsState>((set) => ({
  difficulty: 'easy',
  minFaan: 3,
  soundEnabled: true,
  autoPass: false,
  setDifficulty: (d) => set({ difficulty: d }),
  setMinFaan: (n) => set({ minFaan: Math.max(0, Math.min(5, n)) }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  toggleAutoPass: () => set((s) => ({ autoPass: !s.autoPass })),
}));

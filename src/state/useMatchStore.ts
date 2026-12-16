/* PixelDunk — Zustand store del partido (Fase 1) */
/* Estado de UI únicamente: snapshot, pausa, estrategia. */
/* Nunca contiene lógica deportiva. */

import { create } from 'zustand';
import { MatchSnapshot } from '@/engine/types';

export interface MatchUIState {
  snapshot: MatchSnapshot | null;
  isPaused: boolean;
  strategy: { offense: string; defense: string };
  /** Versión del snapshot para detectar cambios en React. */
  snapshotVersion: number;
  setSnapshot: (snapshot: MatchSnapshot | null) => void;
  setPaused: (paused: boolean) => void;
  setStrategy: (offense: string, defense: string) => void;
  clearMatch: () => void;
}

export const useMatchStore = create<MatchUIState>((set) => ({
  snapshot: null,
  isPaused: false,
  strategy: { offense: 'balanced', defense: 'man-to-man' },
  snapshotVersion: 0,
  setSnapshot: (snapshot) =>
    set((state) => ({
      snapshot,
      snapshotVersion: state.snapshotVersion + 1,
    })),
  setPaused: (isPaused) => set({ isPaused }),
  setStrategy: (offense, defense) =>
    set({ strategy: { offense, defense } }),
  clearMatch: () =>
    set({ snapshot: null, isPaused: false, snapshotVersion: 0 }),
}));
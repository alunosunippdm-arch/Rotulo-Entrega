import { create } from 'zustand';
import type { FoodState } from '../types/food';
import { emptyLibrary, type LibraryAction } from '../../profile/library';

let send: ((action: LibraryAction) => void) | null = null;
export function setLibraryActions(handler: ((action: LibraryAction) => void) | null) { send = handler; }

export const useFoodStore = create<FoodState>()((set) => ({
  ...emptyLibrary(), alternatives: {},
  record: (food) => send?.({ type: 'record', food }),
  save: (code) => send?.({ type: 'save', code }),
  unsave: (code) => send?.({ type: 'unsave', code }),
  compare: (code) => send?.({ type: 'compare', code }),
  clearComparison: () => send?.({ type: 'clearComparison' }),
  cacheAlternatives: (code, foods) => set((s) => ({ alternatives: { ...s.alternatives, [code]: foods } })),
}));

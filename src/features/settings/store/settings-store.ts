import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SettingsState } from '@/features/settings/types/settings-state';
import { zustandStorage } from '@/lib/storage';

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      density: 'cozy',
      setDensity: (density) => set({ density }),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => zustandStorage),
    },
  ),
);

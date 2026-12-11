import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ThemeMode } from '@/design-system';
import { ssrSafeAsyncStorage } from '@/utils/ssr-storage';

export const APP_STORE_STORAGE_KEY = 'convera-app-state-v1';

export interface AppState {
  themeMode: ThemeMode;
  hasCompletedOnboarding: boolean;
  hasHydrated: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  setHasHydrated: (hydrated: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      themeMode: 'system',
      hasCompletedOnboarding: false,
      hasHydrated: false,
      setThemeMode: (themeMode) => set({ themeMode }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      resetOnboarding: () => set({ hasCompletedOnboarding: false }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: APP_STORE_STORAGE_KEY,
      storage: createJSONStorage(() => ssrSafeAsyncStorage),
      partialize: (state) => ({
        themeMode: state.themeMode,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
      onRehydrateStorage: () => () => {
        // Always mark hydrated once storage settles (including empty storage or SSR)
        queueMicrotask(() => {
          useAppStore.getState().setHasHydrated(true);
        });
      },
    },
  ),
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { APP_STORE_STORAGE_KEY, useAppStore } from '@/store/app.store';

describe('useAppStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useAppStore.setState({
      themeMode: 'system',
      hasCompletedOnboarding: false,
      hasHydrated: true,
    });
  });

  it('defaults to system theme and incomplete onboarding', () => {
    const state = useAppStore.getState();
    expect(state.themeMode).toBe('system');
    expect(state.hasCompletedOnboarding).toBe(false);
  });

  it('updates themeMode and persists state slice cleanly', () => {
    useAppStore.getState().setThemeMode('dark');
    useAppStore.getState().completeOnboarding();

    expect(useAppStore.getState().themeMode).toBe('dark');
    expect(useAppStore.getState().hasCompletedOnboarding).toBe(true);
    expect(APP_STORE_STORAGE_KEY).toBe('convera-app-state-v1');

    useAppStore.getState().resetOnboarding();
    expect(useAppStore.getState().hasCompletedOnboarding).toBe(false);
  });

  it('skips AsyncStorage safely during web SSR when window is undefined', async () => {
    const originalOS = Platform.OS;
    const originalWindow = globalThis.window;
    const setSpy = jest.spyOn(AsyncStorage, 'setItem');
    await Promise.resolve();
    setSpy.mockClear();

    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    Object.defineProperty(globalThis, 'window', { value: undefined, configurable: true });

    expect(() => useAppStore.getState().setThemeMode('light')).not.toThrow();
    await Promise.resolve();
    expect(setSpy).not.toHaveBeenCalled();

    setSpy.mockRestore();
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
  });
});

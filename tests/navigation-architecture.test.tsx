import React from 'react';
import { Keyboard, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { DesignThemeProvider } from '@/design-system';
import { ConveraTabBar } from '@/components/navigation/ConveraTabBar';
import { useAppStore } from '@/store/app.store';

const TEST_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  __esModule: true,
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    canGoBack: () => true,
  }),
  Redirect: ({ href }: { href: string }) => {
    const { Text } = require('react-native');
    return <Text>REDIRECT:{href}</Text>;
  },
}));

import IndexGateScreen from '@/app/index';
import WelcomeScreen from '@/app/welcome';
import SettingsTabScreen from '@/app/(tabs)/settings';

describe('Convera Phase 2 Navigation Architecture', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAppStore.setState({
      themeMode: 'system',
      hasCompletedOnboarding: false,
      hasHydrated: true,
    });
  });

  it('routes first-time users from index gate to /welcome and returning users to /(tabs)', async () => {
    const { rerender } = await render(
      <DesignThemeProvider initialMode="light">
        <IndexGateScreen />
      </DesignThemeProvider>,
    );
    expect(screen.getByText('REDIRECT:/welcome')).toBeTruthy();

    await act(async () => {
      useAppStore.setState({ hasCompletedOnboarding: true });
    });
    await rerender(
      <DesignThemeProvider initialMode="light">
        <IndexGateScreen />
      </DesignThemeProvider>,
    );
    expect(screen.getByText('REDIRECT:/(tabs)')).toBeTruthy();
  });

  it('completes onboarding on Welcome Get Started tap and navigates to /(tabs)', async () => {
    await render(
      <SafeAreaProvider initialMetrics={TEST_METRICS}>
        <DesignThemeProvider initialMode="light">
          <WelcomeScreen />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Get Started' }));
    expect(useAppStore.getState().hasCompletedOnboarding).toBe(true);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
  });

  it('renders custom 4-tab ConveraTabBar, emits haptic selection, and hides when Android keyboard opens', async () => {
    const mockEmit = jest.fn(() => ({ defaultPrevented: false }));
    const mockNavigate = jest.fn();
    const listeners: Record<string, () => void> = {};

    const addListenerSpy = jest.spyOn(Keyboard, 'addListener').mockImplementation(((
      eventName: string,
      cb: () => void,
    ) => {
      listeners[eventName] = cb;
      return { remove: jest.fn() };
    }) as never);

    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });

    const navState = {
      index: 0,
      routes: [
        { key: 'idx', name: 'index', params: undefined },
        { key: 'tls', name: 'tools', params: undefined },
        { key: 'hst', name: 'history', params: undefined },
        { key: 'set', name: 'settings', params: undefined },
      ],
    };

    const descriptors = Object.fromEntries(
      navState.routes.map((r) => [r.key, { options: {} }]),
    );

    await render(
      <SafeAreaProvider initialMetrics={TEST_METRICS}>
        <DesignThemeProvider initialMode="light">
          <ConveraTabBar
            state={navState}
            descriptors={descriptors}
            emitter={{ emit: mockEmit }}
            navigateToTab={mockNavigate}
          />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByRole('tab', { name: 'Home' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Tools' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'History' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Settings' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Tools' }));
    expect(mockNavigate).toHaveBeenCalledWith('tls');
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);

    // Keyboard conflict protection on Android
    await act(async () => {
      listeners.keyboardDidShow?.();
    });
    expect(screen.queryByRole('tab', { name: 'Home' })).toBeNull();
    await act(async () => {
      listeners.keyboardDidHide?.();
    });
    expect(screen.getByRole('tab', { name: 'Home' })).toBeTruthy();

    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    addListenerSpy.mockRestore();
  });

  it('wires Settings shell legal rows and ThemeSelector', async () => {
    await render(
      <SafeAreaProvider initialMetrics={TEST_METRICS}>
        <DesignThemeProvider initialMode="light">
          <SettingsTabScreen />
        </DesignThemeProvider>
      </SafeAreaProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Privacy Policy' }));
    expect(mockPush).toHaveBeenCalledWith('/settings/privacy');
  });
});

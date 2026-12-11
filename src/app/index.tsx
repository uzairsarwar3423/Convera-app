import React from 'react';
import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { useDesignTheme } from '@/design-system';
import { useAppStore } from '@/store/app.store';

/**
 * Initial launch gate routing first-time users to Welcome and returning users to Tabs.
 */
export default function IndexGateScreen() {
  const { theme } = useDesignTheme();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const hasCompletedOnboarding = useAppStore((s) => s.hasCompletedOnboarding);

  if (!hasHydrated) {
    return <View style={{ flex: 1, backgroundColor: theme.colors.canvas }} />;
  }

  return <Redirect href={hasCompletedOnboarding ? '/(tabs)' : '/welcome'} />;
}

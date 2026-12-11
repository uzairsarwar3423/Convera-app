import React, { useCallback } from 'react';
import { Tabs } from 'expo-router';

import { ConveraTabBar } from '@/components/navigation/ConveraTabBar';

type TabsTabBar = NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>;

export default function TabsLayout() {
  const renderTabBar = useCallback<TabsTabBar>(
    (props) => <ConveraTabBar {...props} />,
    [],
  );

  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        lazy: true,
      }}
      tabBar={renderTabBar}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="tools" options={{ title: 'Tools' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}

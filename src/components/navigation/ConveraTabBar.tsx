import React, { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { Clock, Home, LayoutGrid, Settings } from 'lucide-react-native';

import {
  BottomTabBar,
  type BottomTabItemConfig,
} from '@/components/navigation/navigation';
import { useHaptics } from '@/hooks/use-haptics';

export interface ConveraTabRoute {
  key: string;
  name: string;
}

export interface ConveraTabDescriptor {
  options?: {
    title?: string;
  };
}

export interface ConveraTabEmitter {
  emit: (options: {
    type: 'tabPress' | 'tabLongPress';
    target: string;
    canPreventDefault?: boolean;
  }) => { readonly type?: string; readonly defaultPrevented?: boolean } | object;
}

export interface ConveraTabBarProps {
  state: {
    index: number;
    routes: readonly ConveraTabRoute[];
  };
  descriptors: Record<string, ConveraTabDescriptor | undefined>;
  emitter: ConveraTabEmitter;
  navigateToTab: (routeKey: string) => void;
}

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    renderIcon: (color: string, focused: boolean) => React.ReactNode;
  }
> = {
  index: {
    label: 'Home',
    renderIcon: (color, focused) => (
      <Home size={21} strokeWidth={focused ? 2 : 1.5} color={color} />
    ),
  },
  tools: {
    label: 'Tools',
    renderIcon: (color, focused) => (
      <LayoutGrid size={21} strokeWidth={focused ? 2 : 1.5} color={color} />
    ),
  },
  history: {
    label: 'History',
    renderIcon: (color, focused) => (
      <Clock size={21} strokeWidth={focused ? 2 : 1.5} color={color} />
    ),
  },
  settings: {
    label: 'Settings',
    renderIcon: (color, focused) => (
      <Settings size={21} strokeWidth={focused ? 2 : 1.5} color={color} />
    ),
  },
};

/**
 * Custom Expo Router SDK 58 tab bar implementing Convera's 4-tab monochrome bar and Android keyboard guard.
 */
export function ConveraTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: ConveraTabBarProps) {
  const { triggerSelection } = useHaptics();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return undefined;
    }
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

  const items: BottomTabItemConfig[] = state.routes.map((route, idx) => {
    const focused = state.index === idx;
    const options = descriptors[route.key]?.options;
    const meta = TAB_CONFIG[route.name];
    const label =
      meta?.label ??
      (typeof options?.title === 'string' ? options.title : route.name);

    return {
      key: route.key,
      label,
      focused,
      testID: `tab-${route.name}`,
      icon: (color, isFocused) =>
        meta ? meta.renderIcon(color, isFocused) : null,
      onPress: () => {
        const event = emitter.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        }) as { defaultPrevented?: boolean };

        if (!focused && !event.defaultPrevented) {
          triggerSelection();
          navigateToTab(route.key);
        }
      },
      onLongPress: () => {
        emitter.emit({
          type: 'tabLongPress',
          target: route.key,
        });
      },
    };
  });

  return <BottomTabBar items={items} />;
}

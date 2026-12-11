import React, { useContext } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';

import { useDesignTheme } from '@/design-system';
import { IconButton } from '@/components/ui/buttons';
import { DesignText } from '@/components/ui/Text';

export interface TabItemProps {
  label: string;
  focused: boolean;
  icon: (color: string, focused: boolean) => React.ReactNode;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * Individual bottom navigation tab with restrained active indicator and >= 48dp touch area.
 */
export function TabItem({
  label,
  focused,
  icon,
  onPress,
  onLongPress,
  accessibilityLabel,
  testID,
}: TabItemProps) {
  const { theme } = useDesignTheme();
  const iconColor = focused ? theme.colors.textPrimary : theme.colors.textMuted;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.tabItem,
        { opacity: pressed ? 0.7 : 1 },
      ]}>
      <View
        style={[
          styles.activeBar,
          {
            backgroundColor: focused ? theme.colors.accent : 'transparent',
            borderRadius: theme.radius.full,
          },
        ]}
      />
      <View style={styles.tabIconSlot}>{icon(iconColor, focused)}</View>
      <DesignText
        variant="caption"
        tone={focused ? 'primary' : 'muted'}
        style={focused ? styles.activeLabel : undefined}
        numberOfLines={1}>
        {label}
      </DesignText>
    </Pressable>
  );
}

export interface BottomTabItemConfig {
  key: string;
  label: string;
  focused: boolean;
  icon: (color: string, focused: boolean) => React.ReactNode;
  onPress: () => void;
  onLongPress?: () => void;
  testID?: string;
}

export interface BottomTabBarProps {
  items: readonly BottomTabItemConfig[];
  style?: StyleProp<ViewStyle>;
}

/**
 * Custom docked bottom tab bar respecting safe-area bottom insets and 1px hairline border.
 */
export function BottomTabBar({ items, style }: BottomTabBarProps) {
  const { theme } = useDesignTheme();
  const insets = useContext(SafeAreaInsetsContext) ?? { top: 0, right: 0, bottom: 0, left: 0 };

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.tabBarContainer,
        {
          backgroundColor: theme.colors.tabBarBackground,
          borderTopColor: theme.colors.border,
          paddingBottom: Math.max(insets.bottom, theme.spacing.sm),
          minHeight: theme.layout.tabBarHeight + insets.bottom,
        },
        style,
      ]}>
      {items.map((item) => (
        <TabItem
          key={item.key}
          label={item.label}
          focused={item.focused}
          icon={item.icon}
          onPress={item.onPress}
          onLongPress={item.onLongPress}
          testID={item.testID}
        />
      ))}
    </View>
  );
}

export interface BackButtonProps {
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export function BackButton({
  onPress,
  accessibilityLabel = 'Go back',
  testID,
}: BackButtonProps) {
  const { theme } = useDesignTheme();
  return (
    <IconButton
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      variant="subtle"
      onPress={onPress}
      icon={<ArrowLeft size={20} strokeWidth={1.75} color={theme.colors.textPrimary} />}
    />
  );
}

export interface NavigationHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  showBorder?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function NavigationHeader({
  title,
  subtitle,
  onBack,
  rightSlot,
  showBorder = false,
  style,
}: NavigationHeaderProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      style={[
        styles.navHeader,
        {
          paddingHorizontal: theme.layout.screenPaddingHorizontal,
          paddingVertical: theme.spacing.md,
          borderBottomWidth: showBorder ? StyleSheet.hairlineWidth : 0,
          borderBottomColor: theme.colors.border,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      {onBack ? <BackButton onPress={onBack} /> : null}
      <View style={styles.flexOne}>
        <DesignText variant="headingLg" tone="primary" numberOfLines={1}>
          {title}
        </DesignText>
        {subtitle ? (
          <DesignText variant="bodySm" tone="secondary" numberOfLines={1}>
            {subtitle}
          </DesignText>
        ) : null}
      </View>
      {rightSlot}
    </View>
  );
}

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ScreenHeader({ title, subtitle, rightSlot, style }: ScreenHeaderProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      style={[
        styles.screenHeader,
        {
          paddingTop: theme.spacing.md,
          paddingBottom: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      <View style={styles.flexOne}>
        <DesignText variant="headingXl" tone="primary" numberOfLines={1}>
          {title}
        </DesignText>
        {subtitle ? (
          <DesignText variant="bodySm" tone="secondary" style={{ marginTop: 2 }}>
            {subtitle}
          </DesignText>
        ) : null}
      </View>
      {rightSlot}
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    gap: 4,
  },
  activeBar: {
    width: 20,
    height: 2.5,
    marginBottom: 2,
  },
  tabIconSlot: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeLabel: {
    fontWeight: '600',
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
  },
  screenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

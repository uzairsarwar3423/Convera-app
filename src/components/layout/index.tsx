import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useDesignTheme } from '@/design-system';

export interface SafeAreaWrapperProps {
  children: React.ReactNode;
  edges?: readonly Edge[];
  style?: StyleProp<ViewStyle>;
  backgroundColor?: string;
}

export function SafeAreaWrapper({
  children,
  edges = ['top', 'left', 'right'],
  style,
  backgroundColor,
}: SafeAreaWrapperProps) {
  const { theme } = useDesignTheme();

  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.safeArea,
        { backgroundColor: backgroundColor ?? theme.colors.canvas },
        style,
      ]}>
      {children}
    </SafeAreaView>
  );
}

export interface ResponsiveContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  maxWidth?: number;
}

export function ResponsiveContainer({
  children,
  style,
  maxWidth,
}: ResponsiveContainerProps) {
  const { theme } = useDesignTheme();

  return (
    <View style={styles.responsiveOuter}>
      <View
        style={[
          styles.responsiveInner,
          { maxWidth: maxWidth ?? theme.layout.maxContentWidth },
          style,
        ]}>
        {children}
      </View>
    </View>
  );
}

export interface ScreenContainerProps {
  children: React.ReactNode;
  edges?: readonly Edge[];
  padded?: boolean;
  keyboardAvoiding?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function ScreenContainer({
  children,
  edges = ['top', 'left', 'right'],
  padded = false,
  keyboardAvoiding = false,
  style,
  contentStyle,
}: ScreenContainerProps) {
  const { theme } = useDesignTheme();

  const inner = (
    <ResponsiveContainer
      style={[
        padded && { paddingHorizontal: theme.layout.screenPaddingHorizontal },
        contentStyle,
      ]}>
      {children}
    </ResponsiveContainer>
  );

  return (
    <SafeAreaWrapper edges={edges} style={style}>
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {inner}
        </KeyboardAvoidingView>
      ) : (
        inner
      )}
    </SafeAreaWrapper>
  );
}

export interface ScrollContainerProps extends ScrollViewProps {
  children: React.ReactNode;
  padded?: boolean;
  bottomInset?: number;
}

export function ScrollContainer({
  children,
  padded = true,
  bottomInset = 24,
  contentContainerStyle,
  style,
  ...rest
}: ScrollContainerProps) {
  const { theme } = useDesignTheme();

  return (
    <ScrollView
      style={[styles.flexOne, style]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        padded && { paddingHorizontal: theme.layout.screenPaddingHorizontal },
        { paddingBottom: bottomInset },
        contentContainerStyle,
      ]}
      {...rest}>
      {children}
    </ScrollView>
  );
}

export interface SectionContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
}

export function SectionContainer({ children, style, gap }: SectionContainerProps) {
  const { theme } = useDesignTheme();
  return (
    <View style={[{ gap: gap ?? theme.spacing.md, marginBottom: theme.layout.sectionGap }, style]}>
      {children}
    </View>
  );
}

export interface EmptyStateLayoutProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function EmptyStateLayout({ children, style }: EmptyStateLayoutProps) {
  const { theme } = useDesignTheme();
  return (
    <View
      style={[
        styles.emptyLayout,
        {
          paddingHorizontal: theme.spacing.xl,
          paddingVertical: theme.spacing.xxl,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  responsiveOuter: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
  },
  responsiveInner: {
    flex: 1,
    width: '100%',
  },
  emptyLayout: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

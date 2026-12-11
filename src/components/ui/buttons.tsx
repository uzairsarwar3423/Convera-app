import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useDesignTheme } from '@/design-system';
import { DesignText } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

export interface BaseButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shared accessible button foundation ensuring WCAG contrast and consistent touch targets.
 */
export function BaseButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  loadingLabel,
  leftIcon,
  rightIcon,
  fullWidth = true,
  compact = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: BaseButtonProps) {
  const { theme } = useDesignTheme();
  const isBlocked = disabled || loading;

  const height = compact
    ? theme.layout.buttonHeightCompact
    : variant === 'primary'
      ? theme.layout.buttonHeightPrimary
      : theme.layout.buttonHeightSecondary;

  const getColors = (pressed: boolean) => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: pressed ? theme.colors.accentPressed : theme.colors.accent,
          borderColor: 'transparent',
          borderWidth: 0,
          textColor: theme.colors.onAccent,
        };
      case 'secondary':
        return {
          backgroundColor: pressed ? theme.colors.border : theme.colors.surfaceElevated,
          borderColor: 'transparent',
          borderWidth: 0,
          textColor: theme.colors.textPrimary,
        };
      case 'destructive':
        return {
          backgroundColor: pressed ? theme.colors.errorSubtle : theme.colors.surfaceSecondary,
          borderColor: theme.colors.error,
          borderWidth: 1,
          textColor: theme.colors.error,
        };
      case 'tertiary':
        return {
          backgroundColor: pressed ? theme.colors.surfaceElevated : 'transparent',
          borderColor: 'transparent',
          borderWidth: 0,
          textColor: theme.colors.textPrimary,
        };
    }
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isBlocked, busy: loading }}
      disabled={isBlocked}
      onPress={onPress}
      style={({ pressed }) => {
        const palette = getColors(pressed && !isBlocked);
        return [
          styles.buttonBase,
          {
            height,
            borderRadius: theme.radius.md,
            backgroundColor: palette.backgroundColor,
            borderColor: palette.borderColor,
            borderWidth: palette.borderWidth,
            paddingHorizontal: compact ? theme.spacing.lg : theme.spacing.lg,
            alignSelf: fullWidth ? 'stretch' : 'auto',
            opacity: disabled ? 0.45 : pressed && !isBlocked ? 0.96 : 1,
            transform: [{ scale: pressed && !isBlocked ? theme.motion.pressScale : 1 }],
          },
          style,
        ];
      }}>
      <View style={[styles.contentRow, { gap: theme.spacing.sm }]}>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={
              variant === 'primary'
                ? theme.colors.onAccent
                : variant === 'destructive'
                  ? theme.colors.error
                  : theme.colors.textPrimary
            }
          />
        ) : (
          leftIcon
        )}
        <DesignText
          variant="labelMd"
          tone={
            variant === 'primary' ? 'onAccent' : variant === 'destructive' ? 'error' : 'primary'
          }
          numberOfLines={1}>
          {loading && loadingLabel ? loadingLabel : label}
        </DesignText>
        {!loading && rightIcon}
      </View>
    </Pressable>
  );
}

export type SpecificButtonProps = Omit<BaseButtonProps, 'variant'>;

export function PrimaryButton(props: SpecificButtonProps) {
  return <BaseButton variant="primary" {...props} />;
}

export function SecondaryButton(props: SpecificButtonProps) {
  return <BaseButton variant="secondary" {...props} />;
}

export function TertiaryButton(props: SpecificButtonProps) {
  return <BaseButton variant="tertiary" fullWidth={false} compact {...props} />;
}

export function DestructiveButton(props: SpecificButtonProps) {
  return <BaseButton variant="destructive" {...props} />;
}

export function LoadingButton({ loading = true, ...props }: BaseButtonProps) {
  return <BaseButton loading={loading} {...props} />;
}

export interface IconButtonProps {
  icon: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  variant?: 'surface' | 'subtle' | 'ghost';
  size?: number;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  variant = 'subtle',
  size = 44,
  disabled = false,
  testID,
  style,
}: IconButtonProps) {
  const { theme } = useDesignTheme();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: Math.max(size, 44),
          height: Math.max(size, 44),
          borderRadius: theme.radius.full,
          backgroundColor:
            variant === 'ghost'
              ? pressed
                ? theme.colors.surfaceElevated
                : 'transparent'
              : variant === 'surface'
                ? theme.colors.surface
                : pressed
                  ? theme.colors.surfaceElevated
                  : theme.colors.surfaceSecondary,
          borderWidth: variant === 'surface' ? 1 : 0,
          borderColor: variant === 'surface' ? theme.colors.border : 'transparent',
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed && !disabled ? 0.96 : 1 }],
        },
        style,
      ]}>
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttonBase: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 40,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

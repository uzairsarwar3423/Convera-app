import React from 'react';
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { type TypographyVariant, useDesignTheme } from '@/design-system';

export type TextTone =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'onAccent'
  | 'success'
  | 'warning'
  | 'error';

export interface DesignTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: TextTone;
  style?: StyleProp<TextStyle>;
}

/**
 * Typography primitive bound to Convera type scale and grayscale/semantic palette tokens.
 */
export function DesignText({
  variant = 'bodyMd',
  tone = 'primary',
  style,
  maxFontSizeMultiplier = 1.35,
  ...rest
}: DesignTextProps) {
  const { theme, isDark } = useDesignTheme();

  const colorMap: Record<TextTone, string> = {
    primary: theme.colors.textPrimary,
    secondary: theme.colors.textSecondary,
    muted: theme.colors.textMuted,
    accent: isDark ? theme.colors.accent : theme.colors.accentBorder,
    onAccent: theme.colors.onAccent,
    success: theme.colors.success,
    warning: theme.colors.warning,
    error: theme.colors.error,
  };

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[theme.typography[variant], { color: colorMap[tone] }, style]}
      {...rest}
    />
  );
}

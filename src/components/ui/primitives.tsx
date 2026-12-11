import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { ChevronRight, Info } from 'lucide-react-native';

import { type ThemeMode, useDesignTheme } from '@/design-system';
import { DesignText } from './Text';

export interface DividerProps {
  style?: StyleProp<ViewStyle>;
  insetLeft?: number;
}

export function Divider({ style, insetLeft = 0 }: DividerProps) {
  const { theme } = useDesignTheme();
  return (
    <View
      style={[
        styles.divider,
        {
          backgroundColor: theme.colors.border,
          marginLeft: insetLeft,
        },
        style,
      ]}
    />
  );
}

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'error';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  leftIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Badge({ label, tone = 'neutral', leftIcon, style }: BadgeProps) {
  const { theme } = useDesignTheme();

  const toneStyles: Record<
    BadgeTone,
    { bg: string; border: string; textTone: 'secondary' | 'onAccent' | 'success' | 'warning' | 'error' | 'primary' }
  > = {
    neutral: {
      bg: theme.colors.surfaceElevated,
      border: theme.colors.border,
      textTone: 'secondary',
    },
    accent: {
      bg: theme.colors.accent,
      border: theme.colors.accent,
      textTone: 'onAccent',
    },
    success: {
      bg: theme.colors.successSubtle,
      border: 'transparent',
      textTone: 'success',
    },
    warning: {
      bg: theme.colors.warningSubtle,
      border: 'transparent',
      textTone: 'warning',
    },
    error: {
      bg: theme.colors.errorSubtle,
      border: 'transparent',
      textTone: 'error',
    },
  };

  const current = toneStyles[tone];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: current.bg,
          borderRadius: theme.radius.sm,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
          gap: theme.spacing.xs,
        },
        style,
      ]}>
      {leftIcon}
      <DesignText variant="caption" tone={current.textTone} numberOfLines={1}>
        {label}
      </DesignText>
    </View>
  );
}

export interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({
  title,
  actionLabel,
  onActionPress,
  style,
}: SectionHeaderProps) {
  const { theme } = useDesignTheme();
  return (
    <View style={[styles.sectionHeaderRow, style]}>
      <DesignText variant="headingMd" tone="primary" style={styles.flexOne}>
        {title}
      </DesignText>
      {actionLabel && onActionPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onActionPress}
          hitSlop={8}
          style={({ pressed }) => [
            styles.sectionAction,
            { opacity: pressed ? 0.6 : 1, paddingVertical: theme.spacing.xs },
          ]}>
          <DesignText variant="bodySm" tone="secondary">
            {actionLabel}
          </DesignText>
          <ChevronRight size={15} strokeWidth={1.75} color={theme.colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export interface CategoryHeaderProps {
  title: string;
  count?: number;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
}

export function CategoryHeader({ title, count, subtitle, style }: CategoryHeaderProps) {
  const { theme } = useDesignTheme();
  return (
    <View style={[{ gap: theme.spacing.xs }, style]}>
      <View style={[styles.categoryTopRow, { gap: theme.spacing.sm }]}>
        <DesignText variant="headingMd" tone="primary">
          {title}
        </DesignText>
        {typeof count === 'number' ? <Badge label={String(count)} tone="neutral" /> : null}
      </View>
      {subtitle ? (
        <DesignText variant="bodySm" tone="secondary">
          {subtitle}
        </DesignText>
      ) : null}
    </View>
  );
}

export interface SettingsRowProps {
  title: string;
  subtitle?: string;
  value?: string;
  leftIcon?: React.ReactNode;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function SettingsRow({
  title,
  subtitle,
  value,
  leftIcon,
  trailing,
  showChevron = false,
  destructive = false,
  disabled = false,
  onPress,
  testID,
  style,
}: SettingsRowProps) {
  const { theme } = useDesignTheme();

  const content = (
    <View
      style={[
        styles.settingsRow,
        {
          minHeight: 54,
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          gap: theme.spacing.md,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}>
      {leftIcon ? <View style={styles.rowIcon}>{leftIcon}</View> : null}
      <View style={styles.flexOne}>
        <DesignText variant="bodyMd" tone={destructive ? 'error' : 'primary'}>
          {title}
        </DesignText>
        {subtitle ? (
          <DesignText variant="bodySm" tone="secondary" style={{ marginTop: 2 }}>
            {subtitle}
          </DesignText>
        ) : null}
      </View>
      {value ? (
        <DesignText variant="bodySm" tone="secondary" numberOfLines={1}>
          {value}
        </DesignText>
      ) : null}
      {trailing}
      {showChevron ? (
        <ChevronRight size={18} strokeWidth={1.5} color={theme.colors.textMuted} />
      ) : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? theme.colors.surfaceElevated : 'transparent',
      })}>
      {content}
    </Pressable>
  );
}

export interface ThemeSelectorProps {
  value?: ThemeMode;
  onChange?: (mode: ThemeMode) => void;
  style?: StyleProp<ViewStyle>;
}

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function ThemeSelector({ value, onChange, style }: ThemeSelectorProps) {
  const { mode, setMode, theme } = useDesignTheme();
  const activeMode = value ?? mode;

  const handleSelect = (nextMode: ThemeMode) => {
    setMode(nextMode);
    onChange?.(nextMode);
  };

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Theme appearance"
      style={[
        styles.segmentedTrack,
        {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.md,
          padding: 3,
          borderColor: theme.colors.border,
          borderWidth: 1,
        },
        style,
      ]}>
      {THEME_OPTIONS.map((option) => {
        const selected = activeMode === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${option.label} theme`}
            onPress={() => handleSelect(option.value)}
            style={[
              styles.segmentedOption,
              {
                borderRadius: theme.radius.sm,
                backgroundColor: selected ? theme.colors.surface : 'transparent',
                borderColor: selected ? theme.colors.border : 'transparent',
                borderWidth: selected ? 1 : 0,
              },
            ]}>
            <DesignText
              variant="bodySm"
              tone={selected ? 'primary' : 'secondary'}
              style={selected ? styles.semiBoldText : undefined}>
              {option.label}
            </DesignText>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface TooltipProps {
  message: string;
  label?: string;
  defaultOpen?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Tooltip({ message, label = 'More details', defaultOpen = false, style }: TooltipProps) {
  const { theme } = useDesignTheme();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((prev) => !prev)}
        hitSlop={8}
        style={[styles.tooltipTrigger, { gap: theme.spacing.xs }]}>
        <Info size={16} strokeWidth={1.6} color={theme.colors.textSecondary} />
        <DesignText variant="caption" tone="secondary">
          {label}
        </DesignText>
      </Pressable>
      {open ? (
        <View
          accessibilityLiveRegion="polite"
          style={[
            styles.tooltipBox,
            {
              marginTop: theme.spacing.xs,
              padding: theme.spacing.md,
              borderRadius: theme.radius.md,
              backgroundColor: theme.colors.surfaceSecondary,
              borderColor: theme.colors.border,
              borderWidth: 1,
            },
          ]}>
          <DesignText variant="bodySm" tone="secondary">
            {message}
          </DesignText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  categoryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowIcon: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  segmentedOption: {
    flex: 1,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  semiBoldText: {
    fontWeight: '600',
  },
  tooltipTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 32,
  },
  tooltipBox: {
    width: '100%',
  },
});

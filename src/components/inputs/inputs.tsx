import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  TextInput as RNTextInput,
  StyleSheet,
  View,
  type StyleProp,
  type TextInputProps as RNTextInputProps,
  type ViewStyle,
} from 'react-native';
import { Check, Eye, EyeOff, Minus, Plus, Search, X } from 'lucide-react-native';

import { useDesignTheme } from '@/design-system';
import { DesignText } from '@/components/ui/Text';

export interface TextInputProps extends Omit<RNTextInputProps, 'style'> {
  label?: string;
  helperText?: string;
  errorText?: string;
  leftIcon?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  borderless?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<ViewStyle>;
}

/**
 * Monochrome-first input field with optional borderless Spotlight mode and inline error validation.
 */
export function TextInput({
  label,
  helperText,
  errorText,
  leftIcon,
  rightAdornment,
  borderless = false,
  containerStyle,
  editable = true,
  onFocus,
  onBlur,
  ...rest
}: TextInputProps) {
  const { theme } = useDesignTheme();
  const [focused, setFocused] = useState(false);

  const showBorder = !borderless || Boolean(errorText);
  const borderColor = errorText
    ? theme.colors.error
    : focused
      ? theme.colors.accentBorder
      : theme.colors.border;

  const backgroundColor =
    borderless && focused
      ? theme.colors.surfaceElevated
      : borderless
        ? theme.colors.surfaceSecondary
        : theme.colors.surfaceSecondary;

  return (
    <View style={[{ gap: theme.spacing.xs }, containerStyle]}>
      {label ? (
        <DesignText variant="bodySm" tone="primary" style={styles.fieldLabel}>
          {label}
        </DesignText>
      ) : null}

      <View
        style={[
          styles.inputWell,
          {
            minHeight: theme.layout.inputHeight,
            borderRadius: borderless ? theme.radius.lg : theme.radius.md,
            backgroundColor,
            borderColor: showBorder ? borderColor : 'transparent',
            borderWidth: showBorder ? (focused || Boolean(errorText) ? 1.5 : 1) : 0,
            paddingHorizontal: theme.spacing.lg,
            gap: theme.spacing.sm,
            opacity: editable ? 1 : 0.55,
          },
        ]}>
        {leftIcon}
        <RNTextInput
          editable={editable}
          placeholderTextColor={theme.colors.textMuted}
          selectionColor={theme.colors.accentBorder}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            theme.typography.bodyMd,
            styles.nativeInput,
            Platform.OS === 'web'
              ? ({ outlineWidth: 0, backgroundColor: 'transparent' } as never)
              : undefined,
            { color: theme.colors.textPrimary },
          ]}
          {...rest}
        />
        {rightAdornment}
      </View>

      {errorText ? (
        <DesignText variant="caption" tone="error" accessibilityLiveRegion="polite">
          {errorText}
        </DesignText>
      ) : helperText ? (
        <DesignText variant="caption" tone="secondary">
          {helperText}
        </DesignText>
      ) : null}
    </View>
  );
}

export interface PasswordInputProps extends Omit<TextInputProps, 'secureTextEntry' | 'rightAdornment'> {
  initiallyVisible?: boolean;
}

export function PasswordInput({
  initiallyVisible = false,
  ...rest
}: PasswordInputProps) {
  const { theme } = useDesignTheme();
  const [visible, setVisible] = useState(initiallyVisible);

  return (
    <TextInput
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      rightAdornment={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          onPress={() => setVisible((prev) => !prev)}
          hitSlop={8}
          style={styles.inlineAdornmentButton}>
          {visible ? (
            <EyeOff size={18} strokeWidth={1.6} color={theme.colors.textSecondary} />
          ) : (
            <Eye size={18} strokeWidth={1.6} color={theme.colors.textSecondary} />
          )}
        </Pressable>
      }
      {...rest}
    />
  );
}

export interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
  accessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SearchInput({
  value,
  onChangeText,
  placeholder = 'Search tools or recent files...',
  onClear,
  accessibilityLabel = 'Search',
  containerStyle,
  testID,
}: SearchInputProps) {
  const { theme } = useDesignTheme();

  return (
    <TextInput
      testID={testID}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      accessibilityLabel={accessibilityLabel}
      borderless
      autoComplete="off"
      returnKeyType="search"
      autoCapitalize="none"
      autoCorrect={false}
      leftIcon={<Search size={18} strokeWidth={1.7} color={theme.colors.textSecondary} />}
      rightAdornment={
        value.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => {
              onChangeText('');
              onClear?.();
            }}
            hitSlop={8}
            style={styles.inlineAdornmentButton}>
            <X size={16} strokeWidth={1.8} color={theme.colors.textSecondary} />
          </Pressable>
        ) : null
      }
      containerStyle={containerStyle}
    />
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel = 'Options',
  style,
}: SegmentedControlProps<T>) {
  const { theme } = useDesignTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.segmentedTrack,
        {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radius.md,
          borderColor: theme.colors.border,
          borderWidth: 1,
          padding: 3,
        },
        style,
      ]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={[
              styles.segmentedButton,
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
              style={selected ? styles.semiBold : undefined}
              numberOfLines={1}>
              {option.label}
            </DesignText>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface SelectionRowProps {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  trailing?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function SelectionRow({
  title,
  description,
  selected,
  onPress,
  disabled = false,
  trailing,
  style,
}: SelectionRowProps) {
  const { theme } = useDesignTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={description ? `${title}. ${description}` : title}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.selectionRow,
        {
          borderRadius: theme.radius.md,
          padding: theme.spacing.md,
          backgroundColor: pressed ? theme.colors.surfaceElevated : theme.colors.surfaceSecondary,
          borderColor: selected ? theme.colors.accentBorder : theme.colors.border,
          borderWidth: selected ? 1.5 : 1,
          gap: theme.spacing.md,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}>
      <View
        style={[
          styles.radioOuter,
          {
            borderColor: selected ? theme.colors.accentBorder : theme.colors.borderStrong,
            backgroundColor: selected ? theme.colors.accent : 'transparent',
          },
        ]}>
        {selected ? <View style={[styles.radioInner, { backgroundColor: theme.colors.onAccent }]} /> : null}
      </View>

      <View style={styles.flexOne}>
        <DesignText variant="bodyMd" tone="primary" style={selected ? styles.semiBold : undefined}>
          {title}
        </DesignText>
        {description ? (
          <DesignText variant="bodySm" tone="secondary" style={{ marginTop: 2 }}>
            {description}
          </DesignText>
        ) : null}
      </View>

      {trailing}
    </Pressable>
  );
}

export interface CheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  style,
}: CheckboxProps) {
  const { theme } = useDesignTheme();

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={[styles.checkRow, { gap: theme.spacing.md, opacity: disabled ? 0.5 : 1 }, style]}>
      <View
        style={[
          styles.checkboxBox,
          {
            borderRadius: 6,
            backgroundColor: checked ? theme.colors.accent : theme.colors.surfaceSecondary,
            borderColor: checked ? theme.colors.accentBorder : theme.colors.borderStrong,
          },
        ]}>
        {checked ? <Check size={14} strokeWidth={2.5} color={theme.colors.onAccent} /> : null}
      </View>

      <View style={styles.flexOne}>
        <DesignText variant="bodyMd" tone="primary">
          {label}
        </DesignText>
        {description ? (
          <DesignText variant="bodySm" tone="secondary" style={{ marginTop: 2 }}>
            {description}
          </DesignText>
        ) : null}
      </View>
    </Pressable>
  );
}

export interface SwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Switch({
  value,
  onValueChange,
  label,
  description,
  disabled = false,
  accessibilityLabel,
  style,
}: SwitchProps) {
  const { theme } = useDesignTheme();

  const trackBg = value ? theme.colors.textPrimary : theme.colors.surfaceElevated;
  const thumbBg = value ? theme.colors.canvas : theme.colors.surface;

  const track = (
    <View
      style={[
        styles.switchTrack,
        {
          backgroundColor: trackBg,
          borderColor: value ? theme.colors.textPrimary : theme.colors.borderStrong,
          justifyContent: value ? 'flex-end' : 'flex-start',
        },
      ]}>
      <View
        style={[
          styles.switchThumb,
          {
            backgroundColor: thumbBg,
          },
        ]}
      />
    </View>
  );

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel ?? label ?? 'Toggle'}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      hitSlop={6}
      style={[
        styles.switchRow,
        { gap: theme.spacing.md, opacity: disabled ? 0.5 : 1 },
        style,
      ]}>
      {label || description ? (
        <View style={styles.flexOne}>
          {label ? (
            <DesignText variant="bodyMd" tone="primary">
              {label}
            </DesignText>
          ) : null}
          {description ? (
            <DesignText variant="bodySm" tone="secondary" style={{ marginTop: 2 }}>
              {description}
            </DesignText>
          ) : null}
        </View>
      ) : null}
      {track}
    </Pressable>
  );
}

export interface SliderProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unitLabel?: string;
  onChange: (value: number) => void;
  style?: StyleProp<ViewStyle>;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unitLabel = '',
  onChange,
  style,
}: SliderProps) {
  const { theme } = useDesignTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const clamped = Math.min(max, Math.max(min, value));
  const ratio = max > min ? (clamped - min) / (max - min) : 0;

  const updateFromLocationX = (locationX: number) => {
    if (trackWidth <= 0) return;
    const rawRatio = Math.min(1, Math.max(0, locationX / trackWidth));
    const rawVal = min + rawRatio * (max - min);
    const stepped = Math.round((rawVal - min) / step) * step + min;
    const next = Number(Math.min(max, Math.max(min, stepped)).toFixed(4));
    onChange(next);
  };

  return (
    <View style={[{ gap: theme.spacing.sm }, style]}>
      <View style={styles.sliderHeader}>
        {label ? (
          <DesignText variant="bodySm" tone="primary" style={styles.semiBold}>
            {label}
          </DesignText>
        ) : (
          <View />
        )}
        <DesignText variant="metaMono" tone="secondary">
          {clamped}
          {unitLabel}
        </DesignText>
      </View>

      <View style={[styles.sliderControlsRow, { gap: theme.spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label ?? 'value'}`}
          disabled={clamped <= min}
          onPress={() => onChange(Math.max(min, clamped - step))}
          style={[
            styles.stepBtn,
            {
              backgroundColor: theme.colors.surfaceSecondary,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.sm,
              opacity: clamped <= min ? 0.4 : 1,
            },
          ]}>
          <Minus size={14} color={theme.colors.textPrimary} />
        </Pressable>

        <View
          accessibilityRole="adjustable"
          accessibilityLabel={label ?? 'Slider'}
          accessibilityValue={{ min, max, now: clamped }}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={(e) => updateFromLocationX(e.nativeEvent.locationX)}
          onResponderMove={(e) => updateFromLocationX(e.nativeEvent.locationX)}
          style={styles.sliderTrackHitArea}>
          <View
            style={[
              styles.sliderTrack,
              { backgroundColor: theme.colors.surfaceElevated },
            ]}>
            <View
              style={[
                styles.sliderFill,
                {
                  width: `${ratio * 100}%`,
                  backgroundColor: theme.colors.accent,
                },
              ]}
            />
          </View>
          <View
            style={[
              styles.sliderThumb,
              {
                left: `${ratio * 100}%`,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.accentBorder,
              },
            ]}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label ?? 'value'}`}
          disabled={clamped >= max}
          onPress={() => onChange(Math.min(max, clamped + step))}
          style={[
            styles.stepBtn,
            {
              backgroundColor: theme.colors.surfaceSecondary,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.sm,
              opacity: clamped >= max ? 0.4 : 1,
            },
          ]}>
          <Plus size={14} color={theme.colors.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  fieldLabel: {
    fontWeight: '500',
  },
  semiBold: {
    fontWeight: '600',
  },
  inputWell: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nativeInput: {
    flex: 1,
    paddingVertical: 10,
  },
  inlineAdornmentButton: {
    padding: 4,
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  segmentedButton: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingVertical: 4,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  switchTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sliderControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderTrackHitArea: {
    flex: 1,
    height: 36,
    justifyContent: 'center',
  },
  sliderTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    borderRadius: 3,
  },
  sliderThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    marginLeft: -9,
  },
});

import React, { useContext, useEffect } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { AlertCircle, CheckCircle2, Inbox, X } from 'lucide-react-native';

import { useDesignTheme } from '@/design-system';
import {
  DestructiveButton,
  PrimaryButton,
  SecondaryButton,
} from '@/components/ui/buttons';
import { DesignText } from '@/components/ui/Text';

export interface LoadingIndicatorProps {
  label?: string;
  size?: 'small' | 'large';
  style?: StyleProp<ViewStyle>;
}

export function LoadingIndicator({
  label,
  size = 'small',
  style,
}: LoadingIndicatorProps) {
  const { theme } = useDesignTheme();

  return (
    <View style={[styles.loadingWrap, { gap: theme.spacing.sm }, style]}>
      <ActivityIndicator size={size} color={theme.colors.textPrimary} />
      {label ? (
        <DesignText variant="bodySm" tone="secondary">
          {label}
        </DesignText>
      ) : null}
    </View>
  );
}

export interface SkeletonLoaderProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Monochrome shimmer skeleton respecting OS Reduce Motion accessibility settings.
 */
export function SkeletonLoader({
  width = '100%',
  height = 20,
  borderRadius,
  style,
}: SkeletonLoaderProps) {
  const { theme } = useDesignTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0.55);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 0.7;
      return;
    }
    opacity.value = withRepeat(withTiming(1, { duration: 850 }), -1, true);
  }, [opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? theme.radius.sm,
          backgroundColor: theme.colors.surfaceElevated,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onActionPress,
  style,
}: EmptyStateProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      style={[
        styles.centeredState,
        { paddingVertical: theme.spacing.xl, gap: theme.spacing.md },
        style,
      ]}>
      <View
        style={[
          styles.stateIconBox,
          {
            backgroundColor: theme.colors.surfaceElevated,
            borderRadius: theme.radius.full,
          },
        ]}>
        {icon ?? <Inbox size={26} strokeWidth={1.5} color={theme.colors.textSecondary} />}
      </View>
      <View style={[styles.centeredTextGroup, { gap: theme.spacing.xs }]}>
        <DesignText variant="headingMd" tone="primary" style={styles.centeredText}>
          {title}
        </DesignText>
        <DesignText variant="bodySm" tone="secondary" style={styles.centeredText}>
          {description}
        </DesignText>
      </View>
      {actionLabel && onActionPress ? (
        <View style={styles.centeredActionWrap}>
          <SecondaryButton
            label={actionLabel}
            compact
            fullWidth={false}
            onPress={onActionPress}
          />
        </View>
      ) : null}
    </View>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  retryLabel = 'Try Again',
  onRetry,
  secondaryLabel,
  onSecondaryPress,
  style,
}: ErrorStateProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.stateBanner,
        {
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surfaceSecondary,
          borderColor: theme.colors.border,
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      <View style={[styles.bannerHeader, { gap: theme.spacing.sm }]}>
        <AlertCircle size={20} strokeWidth={1.75} color={theme.colors.error} />
        <DesignText variant="headingMd" tone="primary" style={styles.flexOne}>
          {title}
        </DesignText>
      </View>
      <DesignText variant="bodySm" tone="secondary">
        {message}
      </DesignText>
      {onRetry || onSecondaryPress ? (
        <View style={[styles.actionRow, { gap: theme.spacing.sm }]}>
          {onRetry ? (
            <SecondaryButton label={retryLabel} compact fullWidth={false} onPress={onRetry} />
          ) : null}
          {secondaryLabel && onSecondaryPress ? (
            <SecondaryButton
              label={secondaryLabel}
              compact
              fullWidth={false}
              onPress={onSecondaryPress}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export interface SuccessStateProps {
  title?: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function SuccessState({
  title = 'Conversion ready',
  description,
  style,
  children,
}: SuccessStateProps) {
  const { theme } = useDesignTheme();

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.stateBanner,
        {
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surfaceSecondary,
          borderColor: theme.colors.border,
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      <View style={[styles.bannerHeader, { gap: theme.spacing.sm }]}>
        <CheckCircle2 size={22} strokeWidth={1.75} color={theme.colors.success} />
        <DesignText variant="headingLg" tone="primary" style={styles.flexOne}>
          {title}
        </DesignText>
      </View>
      {description ? (
        <DesignText variant="bodySm" tone="secondary">
          {description}
        </DesignText>
      ) : null}
      {children}
    </View>
  );
}

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export function BottomSheet({ visible, onClose, title, children }: BottomSheetProps) {
  const { theme } = useDesignTheme();
  const insets = useContext(SafeAreaInsetsContext) ?? { top: 0, right: 0, bottom: 0, left: 0 };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlayScrim }]}>
        <Pressable style={styles.backdropDismissArea} onPress={onClose} accessibilityLabel="Close" />
        <View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderTopLeftRadius: theme.radius.xl,
              borderTopRightRadius: theme.radius.xl,
              paddingHorizontal: theme.spacing.xl,
              paddingTop: theme.spacing.md,
              paddingBottom: Math.max(insets.bottom, theme.spacing.xl),
              gap: theme.spacing.md,
            },
          ]}>
          <View
            style={[
              styles.dragHandle,
              { backgroundColor: theme.colors.borderStrong },
            ]}
          />
          {title ? (
            <DesignText variant="headingLg" tone="primary">
              {title}
            </DesignText>
          ) : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}

export interface ConfirmationDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const { theme } = useDesignTheme();

  return (
    <BottomSheet visible={visible} onClose={onCancel} title={title}>
      <DesignText variant="bodyMd" tone="secondary">
        {message}
      </DesignText>
      <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
        {destructive ? (
          <DestructiveButton
            label={confirmLabel}
            loading={loading}
            onPress={onConfirm}
          />
        ) : (
          <PrimaryButton
            label={confirmLabel}
            loading={loading}
            onPress={onConfirm}
          />
        )}
        <SecondaryButton label={cancelLabel} disabled={loading} onPress={onCancel} />
      </View>
    </BottomSheet>
  );
}

export type NotificationTone = 'neutral' | 'success' | 'error';

export interface ToastNotificationProps {
  visible: boolean;
  message: string;
  tone?: NotificationTone;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ToastNotification({
  visible,
  message,
  tone = 'neutral',
  onDismiss,
  style,
}: ToastNotificationProps) {
  const { theme, isDark } = useDesignTheme();

  if (!visible) return null;

  const indicatorColor =
    tone === 'success'
      ? theme.colors.success
      : tone === 'error'
        ? theme.colors.error
        : theme.colors.accent;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.toastBox,
        !isDark && theme.elevation.floatingLight,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      <View style={[styles.toastDot, { backgroundColor: indicatorColor }]} />
      <DesignText variant="bodySm" tone="primary" style={styles.flexOne}>
        {message}
      </DesignText>
      {onDismiss ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss notification" onPress={onDismiss} hitSlop={8}>
          <X size={16} strokeWidth={1.75} color={theme.colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export interface SnackbarProps {
  visible: boolean;
  message: string;
  actionLabel?: string;
  onActionPress?: () => void;
  onDismiss?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function Snackbar({
  visible,
  message,
  actionLabel,
  onActionPress,
  onDismiss,
  style,
}: SnackbarProps) {
  const { theme } = useDesignTheme();

  if (!visible) return null;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.toastBox,
        {
          backgroundColor: theme.colors.textPrimary,
          borderRadius: theme.radius.md,
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          gap: theme.spacing.md,
        },
        style,
      ]}>
      <DesignText
        variant="bodySm"
        style={[styles.flexOne, { color: theme.colors.canvas }]}>
        {message}
      </DesignText>
      {actionLabel && onActionPress ? (
        <Pressable accessibilityRole="button" onPress={onActionPress} hitSlop={8}>
          <DesignText variant="labelMd" style={{ color: theme.colors.accent }}>
            {actionLabel}
          </DesignText>
        </Pressable>
      ) : onDismiss ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onDismiss} hitSlop={8}>
          <X size={16} color={theme.colors.canvas} />
        </Pressable>
      ) : null}
    </View>
  );
}

export interface FadeInSectionProps {
  children: React.ReactNode;
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Lightweight 60fps Reanimated entrance wrapper that honors OS Reduce Motion settings.
 */
export function FadeInSection({ children, style }: FadeInSectionProps) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const translateY = useSharedValue(reduceMotion ? 0 : 8);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 1;
      translateY.value = 0;
      return;
    }
    opacity.value = withTiming(1, { duration: 180 });
    translateY.value = withTiming(0, { duration: 180 });
  }, [opacity, reduceMotion, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredState: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredTextGroup: {
    alignItems: 'center',
    maxWidth: 300,
  },
  centeredActionWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  stateIconBox: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateBanner: {
    borderWidth: 0,
  },
  bannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropDismissArea: {
    flex: 1,
  },
  sheetContainer: {
    borderTopWidth: 1,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  toastBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  toastDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});

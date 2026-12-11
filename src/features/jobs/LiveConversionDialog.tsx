import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';

import { DesignText, FileTypeIcon, SecondaryButton } from '@/components';
import { useDesignTheme } from '@/design-system';
import type { ConversionJobStatus } from '@/features/history/history.store';
import {
  getStagePresentation,
  getStageProgressBand,
} from '@/features/jobs/stage-labels';
import type { BackendJobStage } from '@/types/api';

export interface LiveConversionProgressPanelProps {
  toolName: string;
  formatPair?: string;
  filename: string;
  outputExtension?: string;
  status?: ConversionJobStatus;
  stage: BackendJobStage;
  statusMessage?: string;
  serverProgress?: number;
  isLiveConnected?: boolean;
  isPollingFallback?: boolean;
  isCancelling?: boolean;
  onCancel?: () => void;
  onCompleteAnimationEnd?: () => void;
}

/**
 * Smoothly steps integer-by-integer from 1 -> 100 following real backend stage/page progress.
 */
export function useLiveConversionProgress({
  status,
  stage,
  serverProgress,
  onCompleteAnimationEnd,
}: {
  status?: ConversionJobStatus;
  stage: BackendJobStage;
  serverProgress?: number;
  onCompleteAnimationEnd?: () => void;
}) {
  const isCompleted = status === 'completed' || stage === 'completed';
  const isTerminalError =
    status === 'failed' ||
    status === 'cancelled' ||
    stage === 'failed' ||
    stage === 'cancelled';

  const band = useMemo(() => getStageProgressBand(stage), [stage]);
  const [percent, setPercent] = useState<number>(() => (isCompleted ? 100 : 1));
  const percentRef = useRef<number>(percent);
  const targetRef = useRef<number>(isCompleted ? 100 : 1);
  const softCeilingRef = useRef<number>(band.ceiling);
  const completionTriggeredRef = useRef(false);
  const completeCbRef = useRef(onCompleteAnimationEnd);

  useEffect(() => {
    percentRef.current = percent;
  }, [percent]);

  useEffect(() => {
    completeCbRef.current = onCompleteAnimationEnd;
  }, [onCompleteAnimationEnd]);

  useEffect(() => {
    if (!isCompleted) {
      completionTriggeredRef.current = false;
    }
  }, [isCompleted]);

  useEffect(() => {
    if (isCompleted) {
      targetRef.current = 100;
      softCeilingRef.current = 100;
      return;
    }
    const explicit =
      typeof serverProgress === 'number' && Number.isFinite(serverProgress)
        ? Math.min(98, Math.max(1, Math.round(serverProgress)))
        : null;

    // Raise target only monotonically so numbers always climb smoothly with real backend pace
    const baseline = explicit !== null ? Math.max(band.floor, explicit) : band.floor;
    if (baseline > targetRef.current) {
      targetRef.current = baseline;
    }

    // Drift band ahead of real backend progress (up to 94% during active processing) without freezing at 62%
    const maxCap =
      stage === 'uploading_result' ? 98 : stage === 'finalizing' ? 93 : 88;
    const dynamicAhead =
      explicit !== null ? Math.min(maxCap, explicit + 14) : Math.min(maxCap, band.ceiling);
    if (dynamicAhead > softCeilingRef.current) {
      softCeilingRef.current = dynamicAhead;
    }
  }, [band.ceiling, band.floor, isCompleted, serverProgress, stage]);

  useEffect(() => {
    if (!isCompleted || percent < 100 || completionTriggeredRef.current) {
      return undefined;
    }
    completionTriggeredRef.current = true;
    const doneTimer = setTimeout(() => {
      completeCbRef.current?.();
    }, 340);
    return () => clearTimeout(doneTimer);
  }, [isCompleted, percent]);

  useEffect(() => {
    if (isTerminalError) {
      return undefined;
    }

    if (isCompleted) {
      const finishTimer = setInterval(() => {
        setPercent((prev) => {
          if (prev >= 100) return 100;
          const remaining = 100 - prev;
          const inc = remaining > 30 ? 4 : remaining > 12 ? 2 : 1;
          const next = Math.min(100, prev + inc);
          percentRef.current = next;
          return next;
        });
      }, 24);
      return () => clearInterval(finishTimer);
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const scheduleTick = () => {
      if (cancelled) return;
      const prevVal = percentRef.current;
      const hardTarget = targetRef.current;
      const ceiling = softCeilingRef.current;

      if (prevVal < hardTarget) {
        const next = Math.min(hardTarget, prevVal + 1);
        percentRef.current = next;
        setPercent(next);
      } else if (prevVal < ceiling) {
        const next = prevVal + 1;
        percentRef.current = next;
        setPercent(next);
      }

      const gap = Math.max(0, hardTarget - percentRef.current);
      const delay = gap >= 6 ? 32 : gap >= 1 ? 55 : 220;
      timeoutId = setTimeout(scheduleTick, delay);
    };

    timeoutId = setTimeout(scheduleTick, 55);
    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isCompleted, isTerminalError]);

  return percent;
}

/**
 * Clean dark-grey / white / black progress panel displaying real-time 1 -> 100% conversion state.
 */
export function LiveConversionProgressPanel({
  toolName,
  formatPair,
  filename,
  outputExtension = '.pdf',
  status,
  stage,
  statusMessage,
  serverProgress,
  isCancelling = false,
  onCancel,
  onCompleteAnimationEnd,
}: LiveConversionProgressPanelProps) {
  const { theme } = useDesignTheme();
  const isDark = theme.colors.scheme === 'dark';
  const reduceMotion = useReducedMotion();

  const percent = useLiveConversionProgress({
    status,
    stage,
    serverProgress,
    onCompleteAnimationEnd,
  });

  const isCompleted = (status === 'completed' || stage === 'completed') && percent >= 100;
  const { label } = getStagePresentation(stage);
  const activityLabel = isCompleted ? 'Done' : statusMessage || label;

  const progressRatio = useSharedValue(percent / 100);

  useEffect(() => {
    progressRatio.value = reduceMotion
      ? percent / 100
      : withTiming(percent / 100, {
          duration: 140,
          easing: Easing.out(Easing.cubic),
        });
  }, [percent, progressRatio, reduceMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(2, Math.min(100, progressRatio.value * 100))}%`,
  }));

  const cardBg = isDark ? '#141416' : '#FFFFFF';
  const elevatedBg = isDark ? '#1E1E22' : '#F4F4F5';
  const borderCol = isDark ? '#2A2A30' : '#E4E4E7';
  const trackBg = isDark ? '#27272D' : '#E4E4E7';
  const fillCol = isDark ? '#FFFFFF' : '#09090B';
  const primaryInk = isDark ? '#FAFAFA' : '#09090B';
  const secondaryInk = isDark ? '#A1A1AA' : '#52525B';

  return (
    <View
      testID="live-conversion-panel"
      accessibilityLiveRegion="polite"
      style={[
        styles.panelCard,
        {
          backgroundColor: cardBg,
          borderColor: borderCol,
          borderRadius: theme.radius.xl,
          padding: theme.spacing.xl,
          gap: theme.spacing.lg,
        },
      ]}>
      <View style={styles.headerRow}>
        <View style={styles.flexOne}>
          <DesignText variant="headingMd" style={{ color: primaryInk }} numberOfLines={1}>
            {toolName}
          </DesignText>
          {formatPair ? (
            <DesignText variant="caption" style={{ color: secondaryInk, marginTop: 2 }}>
              {formatPair}
            </DesignText>
          ) : null}
        </View>

        {isCompleted ? (
          <View
            style={[
              styles.doneIconWrap,
              {
                backgroundColor: elevatedBg,
                borderColor: borderCol,
                borderRadius: theme.radius.full,
              },
            ]}>
            <Check size={14} strokeWidth={2.5} color={primaryInk} />
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.fileChip,
          {
            backgroundColor: elevatedBg,
            borderRadius: theme.radius.md,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm + 2,
            gap: theme.spacing.sm + 2,
          },
        ]}>
        <FileTypeIcon
          extension={filename.includes('.') ? `.${filename.split('.').pop()}` : outputExtension}
          size="sm"
        />
        <DesignText
          variant="bodySm"
          numberOfLines={1}
          style={[styles.flexOne, { color: primaryInk, fontWeight: '500' }]}>
          {filename}
        </DesignText>
      </View>

      <View style={[styles.counterSection, { gap: theme.spacing.sm }]}>
        <DesignText
          testID="live-conversion-percent"
          style={[styles.heroPercent, { color: primaryInk }]}>
          {percent}%
        </DesignText>

        <View
          style={[
            styles.track,
            {
              backgroundColor: trackBg,
              borderRadius: theme.radius.full,
            },
          ]}>
          <Animated.View
            style={[
              styles.fill,
              fillStyle,
              {
                backgroundColor: fillCol,
                borderRadius: theme.radius.full,
              },
            ]}
          />
        </View>

        <DesignText
          testID="live-conversion-message"
          variant="bodySm"
          style={{ color: secondaryInk, marginTop: 2 }}
          numberOfLines={1}>
          {activityLabel}
        </DesignText>
      </View>

      {onCancel && !isCompleted && stage !== 'uploading_result' ? (
        <SecondaryButton
          testID="live-conversion-cancel"
          label={isCancelling ? 'Cancelling...' : 'Cancel'}
          compact
          disabled={isCancelling}
          onPress={onCancel}
        />
      ) : null}
    </View>
  );
}

export interface LiveConversionDialogProps extends LiveConversionProgressPanelProps {
  visible: boolean;
}

/**
 * Minimalist dark-grey / black / white conversion dialog tracking real-time 1 -> 100% progress.
 */
export function LiveConversionDialog({ visible, ...panelProps }: LiveConversionDialogProps) {
  const { theme } = useDesignTheme();
  const insets = useContext(SafeAreaInsetsContext) ?? { top: 0, right: 0, bottom: 0, left: 0 };
  const reduceMotion = useReducedMotion();
  const translateY = useSharedValue(28);

  useEffect(() => {
    if (visible) {
      translateY.value = reduceMotion
        ? 0
        : withSpring(0, { damping: 22, stiffness: 240 });
    } else {
      translateY.value = 28;
    }
  }, [reduceMotion, translateY, visible]);

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (panelProps.onCancel) {
          panelProps.onCancel();
        }
      }}>
      <View
        style={[
          styles.modalOverlay,
          {
            backgroundColor: 'rgba(9, 9, 11, 0.72)',
            paddingHorizontal: theme.spacing.lg,
            paddingBottom: Math.max(insets.bottom, theme.spacing.lg),
            paddingTop: Math.max(insets.top, theme.spacing.lg),
          },
        ]}>
        <Animated.View style={[styles.dialogWidth, sheetAnimStyle]}>
          <LiveConversionProgressPanel {...panelProps} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialogWidth: {
    width: '100%',
    maxWidth: 420,
  },
  panelCard: {
    borderWidth: 1,
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  flexOne: {
    flex: 1,
  },
  doneIconWrap: {
    width: 28,
    height: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterSection: {
    paddingTop: 4,
  },
  heroPercent: {
    fontSize: 48,
    lineHeight: 54,
    fontWeight: '700',
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: 6,
  },
});

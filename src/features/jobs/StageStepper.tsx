import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Check } from 'lucide-react-native';

import { Badge, DesignText } from '@/components';
import { useDesignTheme } from '@/design-system';
import { getStagePresentation, JOB_MILESTONES } from '@/features/jobs/stage-labels';
import type { BackendJobStage } from '@/types/api';

export interface StageStepperProps {
  stage: BackendJobStage;
  statusMessage?: string;
  isLiveConnected: boolean;
  isPollingFallback: boolean;
}

/**
 * Minimalist borderless stage progression showing authentic worker stages without fake percentages.
 */
export function StageStepper({
  stage,
  statusMessage,
  isLiveConnected,
  isPollingFallback,
}: StageStepperProps) {
  const { theme } = useDesignTheme();
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);
  const { label, milestoneIndex } = getStagePresentation(stage);

  useEffect(() => {
    if (reduceMotion || stage === 'completed' || stage === 'failed' || stage === 'cancelled') {
      pulse.value = 1;
      return;
    }
    pulse.value = withRepeat(withTiming(0.35, { duration: 700 }), -1, true);
  }, [pulse, reduceMotion, stage]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceSecondary,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
          gap: theme.spacing.lg,
        },
      ]}>
      <View style={styles.headerRow}>
        <View style={[styles.liveRow, { gap: theme.spacing.sm }]}>
          <Animated.View
            style={[
              styles.liveDot,
              pulseStyle,
              { backgroundColor: theme.colors.accent },
            ]}
          />
          <DesignText variant="headingMd" tone="primary">
            {statusMessage || label}
          </DesignText>
        </View>

        <Badge
          label={
            isLiveConnected
              ? 'Live'
              : isPollingFallback
                ? 'Polling'
                : 'Connecting'
          }
          tone="neutral"
        />
      </View>

      <View style={styles.milestonesRow}>
        {JOB_MILESTONES.map((step, index) => {
          const completed = index < milestoneIndex || stage === 'completed';
          const current = index === milestoneIndex && stage !== 'completed';

          return (
            <View key={step.key} style={styles.stepItem}>
              <View
                style={[
                  styles.stepCircle,
                  {
                    backgroundColor: completed
                      ? theme.colors.success
                      : current
                        ? theme.colors.accent
                        : theme.colors.surfaceElevated,
                  },
                ]}>
                {completed ? (
                  <Check size={12} strokeWidth={2.5} color="#FFFFFF" />
                ) : (
                  <DesignText
                    variant="caption"
                    style={{
                      color: current ? theme.colors.onAccent : theme.colors.textMuted,
                      fontWeight: '700',
                    }}>
                    {index + 1}
                  </DesignText>
                )}
              </View>
              <DesignText
                variant="caption"
                tone={current || completed ? 'primary' : 'muted'}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={styles.stepLabel}>
                {step.title}
              </DesignText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  liveRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  milestonesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    marginTop: 6,
    textAlign: 'center',
  },
});

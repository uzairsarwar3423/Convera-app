import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { DesignText } from '@/components';
import { useDesignTheme } from '@/design-system';
import {
  HISTORY_FILTER_CHIPS,
  type HistoryStatusFilter,
} from '@/features/history/history.utils';
import { useHaptics } from '@/hooks/use-haptics';
import { useResponsiveLayout } from '@/hooks/use-responsive';

export interface HistoryFilterBarProps {
  selected: HistoryStatusFilter;
  onSelect: (filter: HistoryStatusFilter) => void;
}

/**
 * Full-bleed horizontal borderless filter chips for conversion job statuses.
 */
export function HistoryFilterBar({ selected, onSelect }: HistoryFilterBarProps) {
  const { theme } = useDesignTheme();
  const { triggerSelection } = useHaptics();
  const { horizontalPadding } = useResponsiveLayout();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        styles.row,
        {
          paddingHorizontal: horizontalPadding,
          gap: theme.spacing.sm,
        },
      ]}>
      {HISTORY_FILTER_CHIPS.map((item) => {
        const active = selected === item.id;
        return (
          <Pressable
            key={item.id}
            testID={`history-filter-${item.id}`}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) {
                triggerSelection();
                onSelect(item.id);
              }
            }}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: active
                  ? theme.colors.textPrimary
                  : pressed
                    ? theme.colors.surfaceElevated
                    : theme.colors.surfaceSecondary,
                borderRadius: theme.radius.full,
                paddingHorizontal: theme.spacing.md + 2,
                paddingVertical: theme.spacing.sm,
              },
            ]}>
            <DesignText
              variant="bodySm"
              style={{
                color: active ? theme.colors.canvas : theme.colors.textPrimary,
                fontWeight: active ? '600' : '500',
              }}>
              {item.label}
            </DesignText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    minHeight: 38,
    justifyContent: 'center',
    borderWidth: 0,
  },
});

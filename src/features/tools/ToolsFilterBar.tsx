import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DesignText } from '@/components';
import { useDesignTheme } from '@/design-system';
import {
  CONVERA_TOOLS,
  TOOL_CATEGORIES,
  getToolsByCategory,
  type ToolCategory,
} from '@/features/tools/registry';
import { useHaptics } from '@/hooks/use-haptics';
import { useResponsiveLayout } from '@/hooks/use-responsive';

export type ToolsFilterOption = 'all' | ToolCategory;

export interface ToolsFilterBarProps {
  selected: ToolsFilterOption;
  onSelect: (filter: ToolsFilterOption) => void;
}

interface FilterChipItem {
  id: ToolsFilterOption;
  label: string;
  count: number;
}

/**
 * Full-bleed horizontal borderless filter chips for all tools or a single category.
 */
export function ToolsFilterBar({ selected, onSelect }: ToolsFilterBarProps) {
  const { theme } = useDesignTheme();
  const { triggerSelection } = useHaptics();
  const { horizontalPadding } = useResponsiveLayout();

  const items: FilterChipItem[] = [
    { id: 'all', label: 'All', count: CONVERA_TOOLS.length },
    ...TOOL_CATEGORIES.map((category) => ({
      id: category.id,
      label: category.shortLabel,
      count: getToolsByCategory(category.id).length,
    })),
  ];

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
      {items.map((item) => {
        const active = selected === item.id;
        return (
          <Pressable
            key={item.id}
            testID={`tools-filter-${item.id}`}
            accessibilityRole="tab"
            accessibilityLabel={`${item.label}, ${item.count} tools`}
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
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
              },
            ]}>
            <View style={[styles.chipInner, { gap: 6 }]}>
              <DesignText
                variant="bodySm"
                style={{
                  color: active ? theme.colors.canvas : theme.colors.textPrimary,
                  fontWeight: active ? '600' : '500',
                }}>
                {item.label}
              </DesignText>
              <DesignText
                variant="caption"
                style={{
                  color: active ? theme.colors.canvas : theme.colors.textSecondary,
                  opacity: active ? 0.8 : 1,
                }}>
                {item.count}
              </DesignText>
            </View>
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
    alignItems: 'center',
  },
  chipInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

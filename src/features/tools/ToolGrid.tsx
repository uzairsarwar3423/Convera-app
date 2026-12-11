import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ToolCard } from '@/components';
import { useDesignTheme } from '@/design-system';
import { useResponsiveLayout } from '@/hooks/use-responsive';
import type { ToolMetadata } from './registry';
import { renderToolIcon } from './tool-icons';

export interface ToolGridProps {
  tools: readonly ToolMetadata[];
  onSelectTool: (tool: ToolMetadata) => void;
  columns?: 2 | 3;
}

/**
 * Responsive 2-column (phone) / 3-column (tablet) grid with even flex rows across all widths.
 */
export function ToolGrid({ tools, onSelectTool, columns }: ToolGridProps) {
  const { theme } = useDesignTheme();
  const { gridColumns } = useResponsiveLayout();
  const activeColumns = columns ?? gridColumns;

  const rows: ToolMetadata[][] = [];
  for (let i = 0; i < tools.length; i += activeColumns) {
    rows.push(tools.slice(i, i + activeColumns));
  }

  return (
    <View style={{ gap: theme.layout.gridGap }}>
      {rows.map((rowItems, rowIndex) => {
        const emptySlots = activeColumns - rowItems.length;
        return (
          <View
            key={rowItems[0]?.id ?? rowIndex}
            style={[styles.row, { gap: theme.layout.gridGap }]}>
            {rowItems.map((tool) => (
              <View key={tool.id} style={styles.cell}>
                <ToolCard
                  testID={`tool-card-${tool.id}`}
                  title={tool.name}
                  formatPair={tool.formatPair}
                  description={tool.description}
                  icon={renderToolIcon(tool.id, theme.colors.textPrimary, 19)}
                  onPress={() => onSelectTool(tool)}
                />
              </View>
            ))}
            {Array.from({ length: emptySlots }).map((_, spacerIdx) => (
              <View key={`spacer-${spacerIdx}`} style={styles.cell} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  cell: {
    flex: 1,
  },
});

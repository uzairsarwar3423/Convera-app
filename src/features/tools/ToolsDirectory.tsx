import React from 'react';
import { StyleSheet, View } from 'react-native';

import { CategoryHeader, EmptyState, SectionContainer } from '@/components';
import { useDesignTheme } from '@/design-system';
import {
  TOOL_CATEGORIES,
  getToolsByCategory,
  searchTools,
  type ToolMetadata,
} from '@/features/tools/registry';
import { ToolGrid } from '@/features/tools/ToolGrid';
import type { ToolsFilterOption } from '@/features/tools/ToolsFilterBar';

export interface ToolsDirectoryProps {
  selectedFilter: ToolsFilterOption;
  searchQuery: string;
  onSelectTool: (tool: ToolMetadata) => void;
  onClearFilters: () => void;
}

/**
 * Organized multi-category tool directory with filtered grid and empty search fallback.
 */
export function ToolsDirectory({
  selectedFilter,
  searchQuery,
  onSelectTool,
  onClearFilters,
}: ToolsDirectoryProps) {
  const { theme } = useDesignTheme();
  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  if (!isSearching && selectedFilter === 'all') {
    return (
      <>
        {TOOL_CATEGORIES.map((category) => {
          const categoryTools = getToolsByCategory(category.id);
          return (
            <SectionContainer key={category.id}>
              <CategoryHeader
                title={category.title}
                count={categoryTools.length}
              />
              <ToolGrid tools={categoryTools} onSelectTool={onSelectTool} />
            </SectionContainer>
          );
        })}
      </>
    );
  }

  const baseTools = isSearching ? searchTools(trimmedQuery) : getToolsByCategory(selectedFilter as Exclude<ToolsFilterOption, 'all'>);
  const filteredTools =
    selectedFilter === 'all'
      ? baseTools
      : baseTools.filter((tool) => tool.category === selectedFilter);

  if (filteredTools.length === 0) {
    return (
      <SectionContainer>
        <View
          style={[
            styles.emptyContainer,
            {
              backgroundColor: theme.colors.surfaceSecondary,
              borderRadius: theme.radius.lg,
              paddingHorizontal: theme.spacing.lg,
            },
          ]}>
          <EmptyState
            title="No tools match your filter"
            description={
              isSearching
                ? `No utilities matched "${trimmedQuery}". Try another format or reset filters.`
                : 'No utilities found in this category.'
            }
            actionLabel="Show All 14 Tools"
            onActionPress={onClearFilters}
          />
        </View>
      </SectionContainer>
    );
  }

  const activeCategoryMeta = TOOL_CATEGORIES.find((c) => c.id === selectedFilter);

  return (
    <SectionContainer>
      <CategoryHeader
        title={activeCategoryMeta ? activeCategoryMeta.title : 'Matching Tools'}
        count={filteredTools.length}
      />
      <ToolGrid tools={filteredTools} onSelectTool={onSelectTool} />
    </SectionContainer>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    overflow: 'hidden',
  },
});

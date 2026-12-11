import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  ScreenContainer,
  ScreenHeader,
  ScrollContainer,
  SearchInput,
  SectionContainer,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import { TOOL_CATEGORIES, type ToolCategory, type ToolMetadata } from '@/features/tools/registry';
import { ToolsDirectory } from '@/features/tools/ToolsDirectory';
import { ToolsFilterBar, type ToolsFilterOption } from '@/features/tools/ToolsFilterBar';
import { useHaptics } from '@/hooks/use-haptics';
import { useResponsiveLayout } from '@/hooks/use-responsive';

const VALID_CATEGORY_IDS = new Set<string>(TOOL_CATEGORIES.map((c) => c.id));

function parseCategoryParam(raw?: string): ToolsFilterOption {
  if (raw && VALID_CATEGORY_IDS.has(raw)) {
    return raw as ToolCategory;
  }
  return 'all';
}

export default function ToolsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const { theme } = useDesignTheme();
  const { triggerSelection } = useHaptics();
  const { horizontalPadding } = useResponsiveLayout();

  const [filterOverride, setFilterOverride] = useState<{
    forParam: string | undefined;
    value: ToolsFilterOption;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedFilter =
    filterOverride && filterOverride.forParam === params.category
      ? filterOverride.value
      : parseCategoryParam(params.category);

  const handleSelectFilter = useCallback(
    (nextFilter: ToolsFilterOption) => {
      setFilterOverride({ forParam: params.category, value: nextFilter });
    },
    [params.category],
  );

  const handleSelectTool = useCallback(
    (tool: ToolMetadata) => {
      triggerSelection();
      router.push(`/tools/${tool.id}`);
    },
    [router, triggerSelection],
  );

  const handleClearFilters = useCallback(() => {
    setFilterOverride({ forParam: params.category, value: 'all' });
    setSearchQuery('');
  }, [params.category]);

  const paddedStyle = { paddingHorizontal: horizontalPadding };

  return (
    <ScreenContainer>
      <ScrollContainer padded={false}>
        <View style={paddedStyle}>
          <ScreenHeader title="Tools" />

          <SectionContainer style={{ marginBottom: theme.spacing.md }}>
            <SearchInput
              testID="tools-search-input"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search tools..."
              accessibilityLabel="Search all 14 tools"
            />
          </SectionContainer>
        </View>

        <SectionContainer style={{ marginBottom: theme.spacing.lg }}>
          <ToolsFilterBar selected={selectedFilter} onSelect={handleSelectFilter} />
        </SectionContainer>

        <View style={paddedStyle}>
          <ToolsDirectory
            selectedFilter={selectedFilter}
            searchQuery={searchQuery}
            onSelectTool={handleSelectTool}
            onClearFilters={handleClearFilters}
          />
        </View>
      </ScrollContainer>
    </ScreenContainer>
  );
}

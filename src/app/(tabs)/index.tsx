import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  ScreenContainer,
  ScrollContainer,
  SearchInput,
  SectionContainer,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import { useHistoryStore, type RecentJobRecord } from '@/features/history/history.store';
import {
  FeaturedToolsSection,
  HomeHeader,
  HomeSearchResults,
  HomeSpotlightBanner,
  QuickAccessSection,
  RecentFilesSection,
  ToolCategoriesSection,
} from '@/features/home/HomeSections';
import {
  getFeaturedTools,
  getQuickAccessTools,
  searchTools,
  type ToolCategory,
  type ToolMetadata,
} from '@/features/tools/registry';
import { useHaptics } from '@/hooks/use-haptics';
import { useResponsiveLayout } from '@/hooks/use-responsive';

export default function HomeScreen() {
  const router = useRouter();
  const { theme } = useDesignTheme();
  const { triggerSelection } = useHaptics();
  const { horizontalPadding } = useResponsiveLayout();
  const [searchQuery, setSearchQuery] = useState('');

  const recentJobs = useHistoryStore((s) => s.recentJobs);
  const toolUsageCounts = useHistoryStore((s) => s.toolUsageCounts);

  const featuredTools = useMemo(() => getFeaturedTools(), []);
  const hasUsageHistory = useMemo(
    () => Object.values(toolUsageCounts).filter((count) => count > 0).length >= 2,
    [toolUsageCounts],
  );
  const quickAccessTools = useMemo(
    () => getQuickAccessTools(toolUsageCounts),
    [toolUsageCounts],
  );

  const isSearching = searchQuery.trim().length > 0;
  const matchingTools = useMemo(
    () => (isSearching ? searchTools(searchQuery) : []),
    [isSearching, searchQuery],
  );
  const matchingJobs = useMemo(() => {
    if (!isSearching) return [];
    const normalized = searchQuery.trim().toLowerCase();
    return recentJobs.filter(
      (job) =>
        job.originalFilename.toLowerCase().includes(normalized) ||
        (job.outputFilename?.toLowerCase().includes(normalized) ?? false) ||
        job.toolName.toLowerCase().includes(normalized),
    );
  }, [isSearching, recentJobs, searchQuery]);

  const handleOpenTool = useCallback(
    (tool: ToolMetadata) => {
      triggerSelection();
      router.push(`/tools/${tool.id}`);
    },
    [router, triggerSelection],
  );

  const handleOpenCategory = useCallback(
    (category: ToolCategory) => {
      triggerSelection();
      router.push({
        pathname: '/(tabs)/tools',
        params: { category },
      });
    },
    [router, triggerSelection],
  );

  const handleBrowseAllTools = useCallback(() => {
    triggerSelection();
    router.push('/(tabs)/tools');
  }, [router, triggerSelection]);

  const handleOpenJob = useCallback(
    (job: RecentJobRecord) => {
      triggerSelection();
      router.push(`/jobs/${job.jobId}`);
    },
    [router, triggerSelection],
  );

  const handleOpenHistory = useCallback(() => {
    triggerSelection();
    router.push('/(tabs)/history');
  }, [router, triggerSelection]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  const handleQuickConvert = useCallback(() => {
    handleOpenTool(featuredTools[0]);
  }, [featuredTools, handleOpenTool]);

  const paddedSectionStyle = { paddingHorizontal: horizontalPadding };

  return (
    <ScreenContainer>
      <ScrollContainer padded={false}>
        <View style={paddedSectionStyle}>
          <HomeHeader />

          <SectionContainer style={{ marginBottom: theme.spacing.lg }}>
            <SearchInput
              testID="home-search-input"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search 14 tools, PDF, Word, Excel..."
              accessibilityLabel="Search tools or recent files"
            />
          </SectionContainer>
        </View>

        {isSearching ? (
          <View style={paddedSectionStyle}>
            <HomeSearchResults
              query={searchQuery}
              matchingTools={matchingTools}
              matchingJobs={matchingJobs}
              onSelectTool={handleOpenTool}
              onSelectJob={handleOpenJob}
              onClearSearch={handleClearSearch}
            />
          </View>
        ) : (
          <>
            <View style={paddedSectionStyle}>
              <SectionContainer>
                <HomeSpotlightBanner
                  onStartQuickTool={handleQuickConvert}
                  onBrowseTools={handleBrowseAllTools}
                />
              </SectionContainer>
            </View>

            <FeaturedToolsSection
              tools={featuredTools}
              onSelectTool={handleOpenTool}
              onPressSeeAll={handleBrowseAllTools}
            />

            <View style={paddedSectionStyle}>
              <QuickAccessSection
                title={hasUsageHistory ? 'Frequently Used' : 'Quick Access'}
                tools={quickAccessTools}
                onSelectTool={handleOpenTool}
                onPressSeeAll={handleBrowseAllTools}
              />

              <ToolCategoriesSection
                onSelectCategory={handleOpenCategory}
                onBrowseAll={handleBrowseAllTools}
              />

              <RecentFilesSection
                jobs={recentJobs}
                onSelectJob={handleOpenJob}
                onPressViewAll={handleOpenHistory}
                onPressBrowseTools={handleBrowseAllTools}
              />
            </View>
          </>
        )}
      </ScrollContainer>
    </ScreenContainer>
  );
}

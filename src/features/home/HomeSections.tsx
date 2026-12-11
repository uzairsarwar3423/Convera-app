import React, { useCallback } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { ArrowRight, ChevronRight, Moon, Sun } from 'lucide-react-native';

import {
  Badge,
  ConveraBrandMark,
  DesignText,
  Divider,
  EmptyState,
  FeaturedToolCard,
  FileTypeIcon,
  IconButton,
  PrimaryButton,
  RecentFileCard,
  SectionContainer,
  SectionHeader,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import type { RecentJobRecord } from '@/features/history/history.store';
import {
  TOOL_CATEGORIES,
  getToolsByCategory,
  type ToolCategory,
  type ToolMetadata,
} from '@/features/tools/registry';
import { ToolGrid } from '@/features/tools/ToolGrid';
import { renderCategoryIcon, renderToolIcon } from '@/features/tools/tool-icons';
import { useHaptics } from '@/hooks/use-haptics';
import { useResponsiveLayout } from '@/hooks/use-responsive';
import { formatRelativeTimestamp, getJobStatusPresentation } from '@/utils/formatters';

export function HomeHeader() {
  const { isDark, setMode, theme } = useDesignTheme();
  const { triggerSelection } = useHaptics();
  const { isSmallPhone } = useResponsiveLayout();

  const toggleTheme = () => {
    triggerSelection();
    setMode(isDark ? 'light' : 'dark');
  };

  return (
    <View
      style={[
        styles.headerRow,
        {
          paddingTop: isSmallPhone ? theme.spacing.md : theme.spacing.lg,
          paddingBottom: theme.spacing.md,
        },
      ]}>
      <View style={[styles.brandLeft, { gap: theme.spacing.md }]}>
        <ConveraBrandMark size={36} borderRadius={11} />
        <DesignText variant="headingXl" tone="primary" numberOfLines={1}>
          Convera
        </DesignText>
      </View>

      <IconButton
        testID="home-theme-toggle"
        accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        variant="subtle"
        onPress={toggleTheme}
        icon={
          isDark ? (
            <Sun size={19} strokeWidth={1.7} color={theme.colors.textPrimary} />
          ) : (
            <Moon size={19} strokeWidth={1.7} color={theme.colors.textPrimary} />
          )
        }
      />
    </View>
  );
}

export interface HomeSpotlightBannerProps {
  onStartQuickTool: () => void;
  onBrowseTools: () => void;
}

/**
 * Clean dark focal hero banner with single #F6BE00 action button and zero extra filler.
 */
export function HomeSpotlightBanner({
  onStartQuickTool,
  onBrowseTools,
}: HomeSpotlightBannerProps) {
  const { theme, isDark } = useDesignTheme();
  const { isSmallPhone } = useResponsiveLayout();

  const bannerBg = isDark ? theme.colors.surface : '#121215';

  return (
    <View
      style={[
        styles.spotlightBanner,
        {
          backgroundColor: bannerBg,
          borderRadius: theme.radius.lg,
          padding: isSmallPhone ? theme.spacing.lg : theme.spacing.xl,
          gap: theme.spacing.lg,
        },
      ]}>
      <DesignText
        variant={isSmallPhone ? 'headingLg' : 'headingXl'}
        style={{ color: '#FAFAFA' }}>
        Every File. One Place.
      </DesignText>

      <View style={[styles.spotlightActions, { gap: theme.spacing.sm }]}>
        <View style={styles.spotlightPrimaryWrap}>
          <PrimaryButton
            testID="spotlight-quick-convert"
            label="Convert a File"
            compact={isSmallPhone}
            rightIcon={<ArrowRight size={17} strokeWidth={2.1} color={theme.colors.onAccent} />}
            onPress={onStartQuickTool}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="All 14 Tools"
          onPress={onBrowseTools}
          style={({ pressed }) => [
            styles.spotlightSecondaryBtn,
            {
              height: isSmallPhone
                ? theme.layout.buttonHeightCompact
                : theme.layout.buttonHeightPrimary,
              borderRadius: theme.radius.md,
              backgroundColor: pressed ? '#27272A' : '#1E1E24',
              paddingHorizontal: isSmallPhone ? theme.spacing.md : theme.spacing.lg,
            },
          ]}>
          <DesignText variant="labelMd" style={{ color: '#FAFAFA' }}>
            All 14
          </DesignText>
        </Pressable>
      </View>
    </View>
  );
}

export interface FeaturedToolsSectionProps {
  tools: readonly ToolMetadata[];
  onSelectTool: (tool: ToolMetadata) => void;
  onPressSeeAll: () => void;
}

const FeaturedToolSeparator = React.memo(function FeaturedToolSeparator() {
  const { theme } = useDesignTheme();
  return <View style={{ width: theme.layout.gridGap }} />;
});

export function FeaturedToolsSection({
  tools,
  onSelectTool,
  onPressSeeAll,
}: FeaturedToolsSectionProps) {
  const { theme } = useDesignTheme();
  const { horizontalPadding, featuredCardWidth } = useResponsiveLayout();
  const cardWidth = Math.min(featuredCardWidth, 210);

  const keyExtractor = useCallback((item: ToolMetadata) => item.id, []);
  const renderFeaturedItem = useCallback(
    ({ item }: { item: ToolMetadata }) => (
      <FeaturedToolCard
        testID={`featured-tool-${item.id}`}
        title={item.name}
        subtitle={item.formatPair}
        formatPair=""
        icon={renderToolIcon(item.id, theme.colors.textPrimary, 19)}
        style={{ width: cardWidth }}
        onPress={() => onSelectTool(item)}
      />
    ),
    [cardWidth, onSelectTool, theme.colors.textPrimary],
  );

  return (
    <SectionContainer>
      <View style={{ paddingHorizontal: horizontalPadding }}>
        <SectionHeader
          title="Featured Tools"
          actionLabel="See All"
          onActionPress={onPressSeeAll}
        />
      </View>
      <FlatList
        horizontal
        data={tools}
        keyExtractor={keyExtractor}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToAlignment="start"
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={3}
        removeClippedSubviews={Platform.OS !== 'web'}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
        }}
        ItemSeparatorComponent={FeaturedToolSeparator}
        renderItem={renderFeaturedItem}
      />
    </SectionContainer>
  );
}

export interface QuickAccessSectionProps {
  title: string;
  tools: readonly ToolMetadata[];
  onSelectTool: (tool: ToolMetadata) => void;
  onPressSeeAll: () => void;
}

export function QuickAccessSection({
  title,
  tools,
  onSelectTool,
  onPressSeeAll,
}: QuickAccessSectionProps) {
  return (
    <SectionContainer>
      <SectionHeader title={title} actionLabel="See All" onActionPress={onPressSeeAll} />
      <ToolGrid tools={tools} onSelectTool={onSelectTool} />
    </SectionContainer>
  );
}

export interface ToolCategoriesSectionProps {
  onSelectCategory: (category: ToolCategory) => void;
  onBrowseAll: () => void;
}

export function ToolCategoriesSection({
  onSelectCategory,
  onBrowseAll,
}: ToolCategoriesSectionProps) {
  const { theme } = useDesignTheme();

  return (
    <SectionContainer>
      <SectionHeader title="Categories" actionLabel="All Tools" onActionPress={onBrowseAll} />
      <View
        style={[
          styles.groupedSurface,
          {
            backgroundColor: theme.colors.surfaceSecondary,
            borderRadius: theme.radius.lg,
          },
        ]}>
        {TOOL_CATEGORIES.map((category, idx) => {
          const count = getToolsByCategory(category.id).length;
          return (
            <React.Fragment key={category.id}>
              {idx > 0 ? <Divider insetLeft={64} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${category.title}, ${count} tools`}
                onPress={() => onSelectCategory(category.id)}
                style={({ pressed }) => [
                  styles.categoryListRow,
                  {
                    paddingHorizontal: theme.spacing.lg,
                    paddingVertical: theme.spacing.md,
                    gap: theme.spacing.md,
                    backgroundColor: pressed ? theme.colors.surfaceElevated : 'transparent',
                  },
                ]}>
                <View
                  style={[
                    styles.categoryIconWell,
                    {
                      backgroundColor: theme.colors.surfaceElevated,
                      borderRadius: 10,
                    },
                  ]}>
                  {renderCategoryIcon(category.id, theme.colors.textPrimary, 18)}
                </View>

                <View style={styles.flexOne}>
                  <DesignText variant="headingMd" tone="primary">
                    {category.title}
                  </DesignText>
                </View>

                <Badge label={`${count}`} tone="neutral" />
                <ChevronRight size={17} strokeWidth={1.6} color={theme.colors.textMuted} />
              </Pressable>
            </React.Fragment>
          );
        })}
      </View>
    </SectionContainer>
  );
}

function RecentJobRows({
  jobs,
  onSelectJob,
}: {
  jobs: readonly RecentJobRecord[];
  onSelectJob: (job: RecentJobRecord) => void;
}) {
  const { theme } = useDesignTheme();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      {jobs.map((job) => {
        const status = getJobStatusPresentation(job.status);
        return (
          <RecentFileCard
            key={job.jobId}
            filename={job.outputFilename ?? job.originalFilename}
            conversionLabel={job.toolName}
            timestampLabel={formatRelativeTimestamp(job.createdAt)}
            statusLabel={status.label}
            statusTone={status.tone}
            leadingBadge={
              <FileTypeIcon size="sm" extension={job.outputExtension ?? '.pdf'} />
            }
            onPress={() => onSelectJob(job)}
          />
        );
      })}
    </View>
  );
}

export interface RecentFilesSectionProps {
  jobs: readonly RecentJobRecord[];
  onSelectJob: (job: RecentJobRecord) => void;
  onPressViewAll: () => void;
  onPressBrowseTools: () => void;
}

export function RecentFilesSection({
  jobs,
  onSelectJob,
  onPressViewAll,
  onPressBrowseTools,
}: RecentFilesSectionProps) {
  const { theme } = useDesignTheme();

  return (
    <SectionContainer>
      <SectionHeader
        title="Recent Files"
        actionLabel={jobs.length > 0 ? 'History' : undefined}
        onActionPress={jobs.length > 0 ? onPressViewAll : undefined}
      />

      {jobs.length === 0 ? (
        <View
          style={[
            styles.groupedSurface,
            {
              backgroundColor: theme.colors.surfaceSecondary,
              borderRadius: theme.radius.lg,
              paddingHorizontal: theme.spacing.lg,
            },
          ]}>
          <EmptyState
            title="No recent files yet"
            description="Your converted files will appear here."
            actionLabel="Browse Tools"
            onActionPress={onPressBrowseTools}
          />
        </View>
      ) : (
        <RecentJobRows jobs={jobs.slice(0, 4)} onSelectJob={onSelectJob} />
      )}
    </SectionContainer>
  );
}

export interface HomeSearchResultsProps {
  query: string;
  matchingTools: readonly ToolMetadata[];
  matchingJobs: readonly RecentJobRecord[];
  onSelectTool: (tool: ToolMetadata) => void;
  onSelectJob: (job: RecentJobRecord) => void;
  onClearSearch: () => void;
}

export function HomeSearchResults({
  query,
  matchingTools,
  matchingJobs,
  onSelectTool,
  onSelectJob,
  onClearSearch,
}: HomeSearchResultsProps) {
  if (matchingTools.length === 0 && matchingJobs.length === 0) {
    return (
      <SectionContainer>
        <EmptyState
          title={`No matches for "${query.trim()}"`}
          description="Try PDF, Word, Excel, merge, or compress."
          actionLabel="Clear Search"
          onActionPress={onClearSearch}
        />
      </SectionContainer>
    );
  }

  return (
    <>
      {matchingTools.length > 0 ? (
        <SectionContainer>
          <SectionHeader title={`Matching Tools (${matchingTools.length})`} />
          <ToolGrid tools={matchingTools} onSelectTool={onSelectTool} />
        </SectionContainer>
      ) : null}

      {matchingJobs.length > 0 ? (
        <SectionContainer>
          <SectionHeader title={`Recent Matches (${matchingJobs.length})`} />
          <RecentJobRows jobs={matchingJobs.slice(0, 5)} onSelectJob={onSelectJob} />
        </SectionContainer>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  spotlightBanner: {},
  spotlightActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  spotlightPrimaryWrap: {
    flex: 1,
    minWidth: 168,
  },
  spotlightSecondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupedSurface: {
    overflow: 'hidden',
  },
  categoryListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 58,
  },
  categoryIconWell: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

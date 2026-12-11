import React, { useCallback, useState } from 'react';
import { FlatList, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  ConfirmationDialog,
  EmptyState,
  EmptyStateLayout,
  ErrorState,
  ScreenContainer,
  ScreenHeader,
  SearchInput,
  SecondaryButton,
  SectionContainer,
  SkeletonLoader,
  ToastNotification,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import type { RecentJobRecord } from '@/features/history/history.store';
import { HistoryFilterBar } from '@/features/history/HistoryFilterBar';
import { HistoryJobCard } from '@/features/history/HistoryJobCard';
import { useHistoryJobs } from '@/features/history/useHistoryJobs';
import { InAppFilePreviewModal } from '@/features/preview/InAppFilePreviewModal';
import { useResponsiveLayout } from '@/hooks/use-responsive';

export default function HistoryTabScreen() {
  const router = useRouter();
  const { theme } = useDesignTheme();
  const { horizontalPadding } = useResponsiveLayout();

  const {
    jobs,
    expiredCount,
    hasAnyJobs,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
    isRefreshing,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    loadError,
    actionError,
    clearActionError,
    toastMessage,
    dismissToast,
    busyJobId,
    isClearingExpired,
    refreshHistory,
    downloadJobOutput,
    shareJobOutput,
    retryFailedJob,
    deleteHistoryJob,
    clearExpiredJobs,
    getDisplayStatus,
  } = useHistoryJobs();

  const [pendingDeleteJob, setPendingDeleteJob] = useState<RecentJobRecord | null>(null);
  const [confirmClearExpiredOpen, setConfirmClearExpiredOpen] = useState(false);
  const [previewTargetJob, setPreviewTargetJob] = useState<RecentJobRecord | null>(null);

  const paddedStyle = { paddingHorizontal: horizontalPadding };

  const handleRetry = useCallback(
    async (record: RecentJobRecord) => {
      if (record.toolId === 'protect-pdf') {
        router.push('/tools/protect-pdf');
        return;
      }
      await retryFailedJob(record);
    },
    [retryFailedJob, router],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!pendingDeleteJob) return;
    const target = pendingDeleteJob;
    setPendingDeleteJob(null);
    await deleteHistoryJob(target);
  }, [deleteHistoryJob, pendingDeleteJob]);

  const handleConfirmClearExpired = useCallback(async () => {
    setConfirmClearExpiredOpen(false);
    await clearExpiredJobs();
  }, [clearExpiredJobs]);

  const keyExtractor = useCallback((item: RecentJobRecord) => item.jobId, []);

  const renderJobItem = useCallback(
    ({ item }: { item: RecentJobRecord }) => (
      <View style={{ paddingHorizontal: horizontalPadding }}>
        <HistoryJobCard
          job={item}
          effectiveStatus={getDisplayStatus(item)}
          busy={busyJobId === item.jobId}
          onPress={() => router.push(`/jobs/${item.jobId}`)}
          onPreview={() => setPreviewTargetJob(item)}
          onDownload={() => void downloadJobOutput(item)}
          onShare={() => void shareJobOutput(item)}
          onRetry={() => void handleRetry(item)}
          onDelete={() => setPendingDeleteJob(item)}
        />
      </View>
    ),
    [
      busyJobId,
      downloadJobOutput,
      getDisplayStatus,
      handleRetry,
      horizontalPadding,
      router,
      shareJobOutput,
    ],
  );

  const renderSeparator = useCallback(
    () => <View style={{ height: theme.spacing.md }} />,
    [theme.spacing.md],
  );

  const isEmptyFiltered = hasAnyJobs && jobs.length === 0;
  const showControls = hasAnyJobs || statusFilter !== 'all' || searchQuery.length > 0;

  const listHeader = (
    <View>
      <View style={paddedStyle}>
        <ScreenHeader
          title="History"
          rightSlot={
            expiredCount > 0 ? (
              <SecondaryButton
                testID="history-clear-expired-button"
                label="Clear Expired"
                compact
                fullWidth={false}
                loading={isClearingExpired}
                onPress={() => setConfirmClearExpiredOpen(true)}
              />
            ) : null
          }
        />

        {showControls ? (
          <SectionContainer style={{ marginBottom: theme.spacing.md }}>
            <SearchInput
              testID="history-search-input"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search history..."
              accessibilityLabel="Search conversion history"
            />
          </SectionContainer>
        ) : null}
      </View>

      {showControls ? (
        <SectionContainer style={{ marginBottom: theme.spacing.lg }}>
          <HistoryFilterBar selected={statusFilter} onSelect={setStatusFilter} />
        </SectionContainer>
      ) : null}

      <View style={[paddedStyle, { gap: theme.spacing.md }]}>
        {toastMessage ? (
          <ToastNotification
            visible
            message={toastMessage}
            tone="success"
            onDismiss={dismissToast}
          />
        ) : null}

        {actionError ? (
          <ErrorState
            title="Action failed"
            message={actionError}
            retryLabel="Dismiss"
            onRetry={clearActionError}
          />
        ) : null}
      </View>
    </View>
  );

  const listEmpty = (
    <View style={paddedStyle}>
      {isLoading ? (
        <View style={{ gap: theme.spacing.md }}>
          <SkeletonLoader height={116} borderRadius={theme.radius.lg} />
          <SkeletonLoader height={116} borderRadius={theme.radius.lg} />
          <SkeletonLoader height={116} borderRadius={theme.radius.lg} />
        </View>
      ) : loadError ? (
        <ErrorState
          title="Unable to load history"
          message={loadError}
          retryLabel="Retry"
          onRetry={() => void refreshHistory()}
        />
      ) : (
        <EmptyStateLayout>
          {isEmptyFiltered ? (
            <EmptyState
              title="No matching conversions"
              description="Try another status or search term."
              actionLabel="Show All"
              onActionPress={() => {
                setStatusFilter('all');
                setSearchQuery('');
              }}
            />
          ) : (
            <EmptyState
              title="No conversions yet"
              description="Converted files will appear here."
              actionLabel="Browse Tools"
              onActionPress={() => router.push('/(tabs)/tools')}
            />
          )}
        </EmptyStateLayout>
      )}
    </View>
  );

  const listFooter = hasNextPage ? (
    <View style={[styles.loadMoreWrap, { paddingHorizontal: horizontalPadding }]}>
      <SecondaryButton
        testID="history-load-more-button"
        label="Load More"
        compact
        fullWidth={false}
        loading={isFetchingNextPage}
        onPress={() => void fetchNextPage()}
      />
    </View>
  ) : null;

  return (
    <ScreenContainer>
      <FlatList
        data={isLoading || loadError ? [] : jobs}
        keyExtractor={keyExtractor}
        renderItem={renderJobItem}
        ItemSeparatorComponent={renderSeparator}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        ListFooterComponent={listFooter ?? undefined}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS !== 'web'}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void refreshHistory()}
            tintColor={theme.colors.textPrimary}
          />
        }
      />

      <ConfirmationDialog
        visible={Boolean(pendingDeleteJob)}
        title="Delete conversion?"
        message="This removes the record and any cached output file."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDeleteJob(null)}
      />

      <ConfirmationDialog
        visible={confirmClearExpiredOpen}
        title="Clear expired jobs?"
        message={`Remove ${expiredCount} expired ${expiredCount === 1 ? 'conversion' : 'conversions'} from history?`}
        confirmLabel="Clear Expired"
        cancelLabel="Cancel"
        destructive
        loading={isClearingExpired}
        onConfirm={() => void handleConfirmClearExpired()}
        onCancel={() => setConfirmClearExpiredOpen(false)}
      />

      <InAppFilePreviewModal
        visible={Boolean(previewTargetJob)}
        jobId={previewTargetJob?.jobId}
        filename={
          previewTargetJob?.outputFilename ?? previewTargetJob?.originalFilename ?? 'Document'
        }
        extension={previewTargetJob?.outputExtension ?? '.pdf'}
        localFileUri={previewTargetJob?.localFileUri}
        isDownloading={Boolean(previewTargetJob && busyJobId === previewTargetJob.jobId)}
        onClose={() => setPreviewTargetJob(null)}
        onDownload={
          previewTargetJob ? () => void downloadJobOutput(previewTargetJob) : undefined
        }
        onShare={previewTargetJob ? () => void shareJobOutput(previewTargetJob) : undefined}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  loadMoreWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
});

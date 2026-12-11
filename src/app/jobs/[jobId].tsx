import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  DesignText,
  DownloadFileCard,
  EmptyState,
  EmptyStateLayout,
  ErrorState,
  NavigationHeader,
  PrimaryButton,
  ScreenContainer,
  ScrollContainer,
  SecondaryButton,
  SectionContainer,
  SkeletonLoader,
  SuccessState,
} from '@/components';
import { useDesignTheme } from '@/design-system';
import { LiveConversionProgressPanel } from '@/features/jobs/LiveConversionDialog';
import { useJobLifecycle } from '@/features/jobs/useJobLifecycle';
import { InAppFilePreviewModal } from '@/features/preview/InAppFilePreviewModal';
import { getToolById } from '@/features/tools/registry';
import { useResponsiveLayout } from '@/hooks/use-responsive';
import { ConveraApi } from '@/services/api/convera-api';
import { shareOutputFile } from '@/services/files/file-transfer';
import { formatFileSize } from '@/utils/formatters';

function computeCompressionSavings(
  toolId: string | undefined,
  inputBytes?: number | null,
  outputBytes?: number | null,
): string | undefined {
  if (
    toolId !== 'compress-pdf' ||
    typeof inputBytes !== 'number' ||
    typeof outputBytes !== 'number' ||
    inputBytes <= 0 ||
    outputBytes >= inputBytes
  ) {
    return undefined;
  }
  const savedPct = Math.round(((inputBytes - outputBytes) / inputBytes) * 100);
  return savedPct > 0 ? `${savedPct}% smaller` : undefined;
}

export default function JobDetailScreen() {
  const { jobId } = useLocalSearchParams<{ jobId?: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme } = useDesignTheme();
  const { horizontalPadding } = useResponsiveLayout();
  const [previewVisible, setPreviewVisible] = useState(false);

  const {
    job,
    localRecord,
    activeStatus,
    activeStage,
    liveMessage,
    serverProgress,
    socketStatus,
    isPollingFallback,
    isLoading,
    loadError,
    actionError,
    clearActionError,
    refetch,
    isCancelling,
    isRetrying,
    isDownloading,
    downloadProgressRatio,
    cancelJob,
    retryJob,
    downloadAndSave,
    shareResult,
  } = useJobLifecycle(jobId);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/history');
  };

  const toolId = job?.toolId ?? localRecord?.toolId;
  const tool = getToolById(toolId);
  const title = tool?.name ?? localRecord?.toolName ?? 'Conversion Job';
  const originalName = job?.originalFilename ?? localRecord?.originalFilename ?? 'Document';

  const outputName =
    job?.outputFilename ??
    localRecord?.outputFilename ??
    `converted${tool?.outputExtension ?? '.pdf'}`;
  const outputSize = job?.outputSizeBytes ?? localRecord?.outputSizeBytes;
  const isDownloadedLocally = Boolean(localRecord?.localFileUri);
  const reductionBadge = computeCompressionSavings(toolId, job?.inputSizeBytes, outputSize);

  // Warm initial 10 preview pages silently as soon as job completes so tapping Preview is instant
  useEffect(() => {
    if (!jobId || activeStatus !== 'completed' || job?.isExpired || toolId === 'protect-pdf') {
      return;
    }
    void queryClient
      .prefetchQuery({
        queryKey: ['job-preview', jobId],
        queryFn: () => ConveraApi.getJobPreview(jobId, { fromPage: 1, toPage: 10 }),
        staleTime: 8 * 60 * 1000,
      })
      .catch(() => undefined);
  }, [activeStatus, job?.isExpired, jobId, queryClient, toolId]);

  const handleDownloadOrOpen = async () => {
    if (localRecord?.localFileUri) {
      await shareOutputFile(localRecord.localFileUri);
      return;
    }
    await downloadAndSave();
  };

  const handleRetryPress = async () => {
    if (toolId === 'protect-pdf') {
      router.replace('/tools/protect-pdf');
      return;
    }
    await retryJob();
  };

  if (!jobId) {
    return (
      <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
        <NavigationHeader title="Job Not Found" onBack={handleBack} showBorder />
        <EmptyStateLayout>
          <EmptyState
            title="Missing job identifier"
            description="Select a recent job from History or start a new conversion."
            actionLabel="Browse Tools"
            onActionPress={() => router.replace('/(tabs)/tools')}
          />
        </EmptyStateLayout>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <NavigationHeader
        title={title}
        subtitle={originalName}
        onBack={handleBack}
        showBorder
      />

      <ScrollContainer padded={false} bottomInset={36}>
        <View style={{ paddingHorizontal: horizontalPadding, paddingTop: theme.spacing.lg }}>
          {isLoading ? (
            <SectionContainer>
              <SkeletonLoader height={120} borderRadius={theme.radius.lg} />
              <SkeletonLoader height={88} borderRadius={theme.radius.lg} />
            </SectionContainer>
          ) : null}

          {loadError && !job && !localRecord ? (
            <SectionContainer>
              <ErrorState
                title="Unable to load job status"
                message={loadError}
                retryLabel="Retry"
                onRetry={() => void refetch()}
                secondaryLabel="Back to Tools"
                onSecondaryPress={() => router.replace('/(tabs)/tools')}
              />
            </SectionContainer>
          ) : null}

          {actionError ? (
            <SectionContainer>
              <ErrorState
                title="Action failed"
                message={actionError}
                retryLabel="Dismiss"
                onRetry={clearActionError}
              />
            </SectionContainer>
          ) : null}

          {(activeStatus === 'queued' || activeStatus === 'processing') && (
            <SectionContainer>
              <LiveConversionProgressPanel
                toolName={title}
                formatPair={tool?.formatPair}
                filename={originalName}
                outputExtension={tool?.outputExtension ?? localRecord?.outputExtension ?? '.pdf'}
                status={activeStatus}
                stage={activeStage}
                statusMessage={liveMessage}
                serverProgress={serverProgress}
                isLiveConnected={socketStatus === 'connected'}
                isPollingFallback={isPollingFallback}
                isCancelling={isCancelling}
                onCancel={() => void cancelJob()}
              />
            </SectionContainer>
          )}

          {(activeStatus === 'completed' && !job?.isExpired) && (
            <>
              <SectionContainer>
                <SuccessState
                  title="Ready"
                  description={
                    typeof job?.processingDurationMs === 'number'
                      ? `Completed in ${(job.processingDurationMs / 1000).toFixed(1)}s.`
                      : 'Your converted file is ready.'
                  }
                />
              </SectionContainer>

              <SectionContainer>
                <DownloadFileCard
                  outputFilename={outputName}
                  outputExtension={tool?.outputExtension ?? localRecord?.outputExtension ?? '.pdf'}
                  sizeLabel={formatFileSize(outputSize)}
                  reductionBadge={reductionBadge}
                  isDownloaded={isDownloadedLocally}
                  isDownloading={isDownloading}
                  onDownload={() => void handleDownloadOrOpen()}
                  onShare={() => void shareResult()}
                  onPreview={() => setPreviewVisible(true)}
                />
                {downloadProgressRatio !== null ? (
                  <DesignText variant="metaMono" tone="secondary" style={styles.centeredText}>
                    Downloading: {Math.round(downloadProgressRatio * 100)}%
                  </DesignText>
                ) : null}
              </SectionContainer>

              <SectionContainer>
                <SecondaryButton
                  label="Convert Another File"
                  onPress={() => router.replace(toolId ? `/tools/${toolId}` : '/(tabs)/tools')}
                />
              </SectionContainer>
            </>
          )}

          {(activeStatus === 'expired' || (activeStatus === 'completed' && job?.isExpired)) && (
            <SectionContainer>
              <ErrorState
                title="24-Hour Retention Expired"
                message={
                  isDownloadedLocally
                    ? 'The server copy was automatically purged after 24 hours, but your downloaded copy is still available on this device.'
                    : 'Source and converted files auto-delete from Convera servers after 24 hours.'
                }
                retryLabel={isDownloadedLocally ? 'Share Local Copy' : 'Start New Conversion'}
                onRetry={() => {
                  if (isDownloadedLocally) {
                    void shareResult();
                  } else {
                    router.replace(toolId ? `/tools/${toolId}` : '/(tabs)/tools');
                  }
                }}
              />
            </SectionContainer>
          )}

          {(activeStatus === 'failed' || activeStatus === 'cancelled') && (
            <>
              <SectionContainer>
                <ErrorState
                  title={activeStatus === 'cancelled' ? 'Conversion Cancelled' : 'Conversion Failed'}
                  message={
                    job?.errorMessage ??
                    localRecord?.errorMessage ??
                    (activeStatus === 'cancelled'
                      ? 'You cancelled this conversion job before completion.'
                      : 'The file could not be processed. Try retrying or choosing another file.')
                  }
                />
              </SectionContainer>

              <SectionContainer>
                {activeStatus === 'failed' ? (
                  <PrimaryButton
                    testID="job-retry-button"
                    label={
                      toolId === 'protect-pdf' ? 'Re-enter Password & Retry' : 'Retry Conversion'
                    }
                    loading={isRetrying}
                    onPress={() => void handleRetryPress()}
                  />
                ) : null}
                <SecondaryButton
                  label="Choose Another File"
                  onPress={() => router.replace(toolId ? `/tools/${toolId}` : '/(tabs)/tools')}
                />
              </SectionContainer>
            </>
          )}
        </View>
      </ScrollContainer>

      <InAppFilePreviewModal
        visible={previewVisible}
        jobId={jobId}
        filename={outputName}
        extension={tool?.outputExtension ?? localRecord?.outputExtension ?? '.pdf'}
        localFileUri={localRecord?.localFileUri}
        isDownloading={isDownloading}
        onClose={() => setPreviewVisible(false)}
        onDownload={() => void handleDownloadOrOpen()}
        onShare={() => void shareResult()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centeredText: {
    textAlign: 'center',
  },
});

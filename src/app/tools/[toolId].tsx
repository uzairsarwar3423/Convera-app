import React, { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';

import {
  EmptyState,
  EmptyStateLayout,
  NavigationHeader,
  ScreenContainer,
} from '@/components';
import { ConversionWorkflowScreen } from '@/features/conversion/ConversionWorkflowScreen';
import { useConversionSubmission } from '@/features/conversion/useConversionSubmission';
import { LiveConversionDialog } from '@/features/jobs/LiveConversionDialog';
import { useJobLifecycle } from '@/features/jobs/useJobLifecycle';
import { CONVERA_TOOLS, getToolById, type ToolMetadata } from '@/features/tools/registry';
import { useToolsCatalog } from '@/features/tools/useToolsCatalog';
import { ConveraApi } from '@/services/api/convera-api';

function LiveToolWorkflow({
  tool,
  onBack,
}: {
  tool: ToolMetadata;
  onBack: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { maxFileSizeBytes } = useToolsCatalog();
  const {
    isSubmitting,
    uploadProgress,
    preUploadStates,
    submitError,
    preUploadFiles,
    removePreUploadedFile,
    retryPreUpload,
    submitConversion,
    cancelUpload,
    clearError,
  } = useConversionSubmission(tool);

  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [activeFilename, setActiveFilename] = useState<string>('Document');

  const {
    job,
    localRecord,
    activeStatus,
    activeStage,
    liveMessage,
    serverProgress,
    socketStatus,
    isPollingFallback,
    isCancelling,
    cancelJob,
  } = useJobLifecycle(activeJobId ?? undefined);

  const handleCompleteAnimationEnd = useCallback(() => {
    if (!activeJobId) return;
    const targetJobId = activeJobId;
    setActiveJobId(null);
    router.push(`/jobs/${targetJobId}`);
  }, [activeJobId, router]);

  useEffect(() => {
    if (!activeJobId || activeStatus !== 'completed' || tool.id === 'protect-pdf') return;
    void queryClient
      .prefetchQuery({
        queryKey: ['job-preview', activeJobId],
        queryFn: () => ConveraApi.getJobPreview(activeJobId, { fromPage: 1, toPage: 10 }),
        staleTime: 8 * 60 * 1000,
      })
      .catch(() => undefined);
  }, [activeJobId, activeStatus, queryClient, tool.id]);

  const isTerminalFailure =
    activeStatus === 'failed' || activeStatus === 'cancelled' || activeStatus === 'expired';

  useEffect(() => {
    if (!activeJobId || !isTerminalFailure) return undefined;
    const targetJobId = activeJobId;
    const timer = setTimeout(() => {
      setActiveJobId(null);
      router.push(`/jobs/${targetJobId}`);
    }, 0);
    return () => clearTimeout(timer);
  }, [activeJobId, isTerminalFailure, router]);

  return (
    <>
      <ConversionWorkflowScreen
        tool={tool}
        onBack={onBack}
        maxFileSizeBytes={maxFileSizeBytes}
        uploadProgress={uploadProgress}
        preUploadStates={preUploadStates}
        submitError={submitError}
        isUploading={isSubmitting}
        onCancelUpload={cancelUpload}
        onClearSubmitError={clearError}
        onFilesPicked={(addedFiles, replaceAll) => {
          preUploadFiles(addedFiles, replaceAll);
        }}
        onFileRemoved={(fileId) => {
          removePreUploadedFile(fileId);
        }}
        onRetryFileUpload={(file) => {
          retryPreUpload(file);
        }}
        onSubmitConversion={async (files, backendOptions) => {
          setActiveFilename(files[0]?.name ?? 'Document');
          const created = await submitConversion(files, backendOptions);
          if (created) {
            setActiveJobId(created.jobId);
          }
        }}
      />

      <LiveConversionDialog
        visible={Boolean(activeJobId)}
        toolName={tool.name}
        formatPair={tool.formatPair}
        filename={job?.originalFilename ?? localRecord?.originalFilename ?? activeFilename}
        outputExtension={tool.outputExtension}
        status={activeStatus ?? 'queued'}
        stage={activeStage}
        statusMessage={liveMessage}
        serverProgress={serverProgress}
        isLiveConnected={socketStatus === 'connected'}
        isPollingFallback={isPollingFallback}
        isCancelling={isCancelling}
        onCancel={() => {
          void cancelJob();
        }}
        onCompleteAnimationEnd={handleCompleteAnimationEnd}
      />
    </>
  );
}

export default function ToolDetailRouteScreen() {
  const { toolId } = useLocalSearchParams<{ toolId?: string }>();
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/tools');
  };

  const tool = getToolById(toolId);

  if (!tool) {
    return (
      <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
        <NavigationHeader title="Tool Not Found" onBack={handleBack} showBorder />
        <EmptyStateLayout>
          <EmptyState
            title="Unknown utility"
            description={`Choose from our ${CONVERA_TOOLS.length} supported document and PDF utilities instead.`}
            actionLabel="Browse Tools"
            onActionPress={() => router.replace('/(tabs)/tools')}
          />
        </EmptyStateLayout>
      </ScreenContainer>
    );
  }

  return <LiveToolWorkflow tool={tool} onBack={handleBack} />;
}

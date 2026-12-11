import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useHistoryStore, type ConversionJobStatus } from '@/features/history/history.store';
import { getToolById } from '@/features/tools/registry';
import { useHaptics } from '@/hooks/use-haptics';
import { ConveraApi } from '@/services/api/convera-api';
import {
  downloadOutputFile,
  shareOutputFile,
} from '@/services/files/file-transfer';
import {
  jobSocketManager,
  type SocketConnectionStatus,
} from '@/services/realtime/socket-manager';
import type { BackendJobStage, JobDetailDto } from '@/types/api';
import { mapErrorToUserMessage } from '@/utils/error-mapper';

const POLLING_INTERVAL_MS = 1200;
const WS_FALLBACK_DELAY_MS = 1500;

function isTerminalStatus(status?: ConversionJobStatus): boolean {
  return (
    status === 'completed' ||
    status === 'failed' ||
    status === 'cancelled' ||
    status === 'expired'
  );
}

export function useJobLifecycle(jobId: string | undefined) {
  const queryClient = useQueryClient();
  const { triggerSuccess, triggerLightImpact } = useHaptics();

  const localRecord = useHistoryStore((s) =>
    jobId ? s.recentJobs.find((item) => item.jobId === jobId) : undefined,
  );
  const upsertJob = useHistoryStore((s) => s.upsertJob);

  const [socketStatus, setSocketStatus] = useState<SocketConnectionStatus>(() =>
    jobSocketManager.getStatus(),
  );
  const [timedOutFallbackKey, setTimedOutFallbackKey] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState<string | undefined>(undefined);
  const [liveProgress, setLiveProgress] = useState<number | undefined>(undefined);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgressRatio, setDownloadProgressRatio] = useState<number | null>(null);

  const queryKey = useMemo(() => ['job', jobId] as const, [jobId]);
  const localActive = !isTerminalStatus(localRecord?.status);
  const fallbackKey =
    jobId && localActive && socketStatus !== 'connected' ? `${jobId}:${socketStatus}` : null;
  const wsGraceExpired = fallbackKey !== null && timedOutFallbackKey === fallbackKey;

  const query = useQuery({
    queryKey,
    enabled: Boolean(jobId),
    queryFn: ({ signal }) => ConveraApi.getJob(jobId!, signal),
    refetchInterval: (q) => {
      const currentStatus = q.state.data?.status ?? localRecord?.status;
      if (isTerminalStatus(currentStatus)) {
        return false;
      }
      if (socketStatus === 'connected') {
        return false;
      }
      return wsGraceExpired ? POLLING_INTERVAL_MS : false;
    },
  });

  const job: JobDetailDto | undefined = query.data;
  const activeStatus = job?.status ?? localRecord?.status;
  const activeStage: BackendJobStage =
    job?.currentStage ?? (activeStatus === 'completed' ? 'completed' : 'queued');
  const isActive = !isTerminalStatus(activeStatus);

  // Sync fetched server job metadata into persisted local history without overwriting localFileUri
  useEffect(() => {
    if (!job) return;
    const tool = getToolById(job.toolId);
    upsertJob({
      jobId: job.jobId,
      toolId: job.toolId,
      toolName: tool?.name ?? localRecord?.toolName ?? job.toolId,
      formatPair: tool?.formatPair ?? localRecord?.formatPair ?? '',
      originalFilename: job.originalFilename,
      outputFilename: job.outputFilename ?? localRecord?.outputFilename,
      outputExtension: tool?.outputExtension ?? localRecord?.outputExtension,
      outputSizeBytes: job.outputSizeBytes ?? localRecord?.outputSizeBytes,
      localFileUri: localRecord?.localFileUri,
      status: job.isExpired ? 'expired' : job.status,
      createdAt: job.createdAt,
      expiresAt: job.expiresAt,
      errorCode: job.errorCode ?? undefined,
      errorMessage: job.errorMessage ?? undefined,
    });
  }, [job, localRecord?.formatPair, localRecord?.localFileUri, localRecord?.outputExtension, localRecord?.outputFilename, localRecord?.outputSizeBytes, localRecord?.toolName, upsertJob]);

  // Monitor WebSocket connectivity + 3-second polling fallback grace timer
  useEffect(() => {
    const unsubStatus = jobSocketManager.onStatusChange(setSocketStatus);
    return unsubStatus;
  }, []);

  useEffect(() => {
    if (!isActive || !fallbackKey) {
      return undefined;
    }
    const timer = setTimeout(() => setTimedOutFallbackKey(fallbackKey), WS_FALLBACK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [fallbackKey, isActive]);

  // Subscribe to Socket.IO /jobs events while active
  useEffect(() => {
    if (!jobId || !isActive) {
      return undefined;
    }

    return jobSocketManager.subscribeToJob(jobId, {
      onStage: (evt) => {
        setLiveMessage(evt.message);
        if (typeof evt.progress === 'number' && Number.isFinite(evt.progress)) {
          setLiveProgress(evt.progress);
        }
        queryClient.setQueryData<JobDetailDto>(queryKey, (prev) =>
          prev
            ? {
                ...prev,
                status: evt.stage === 'queued' ? 'queued' : 'processing',
                currentStage: evt.stage,
                progress:
                  typeof evt.progress === 'number' ? evt.progress : prev.progress,
              }
            : prev,
        );
      },
      onCompleted: (evt) => {
        triggerSuccess();
        setLiveMessage(undefined);
        setLiveProgress(100);
        queryClient.setQueryData<JobDetailDto>(queryKey, (prev) =>
          prev
            ? {
                ...prev,
                status: 'completed',
                currentStage: 'completed',
                progress: 100,
                outputFilename: evt.outputFilename ?? prev.outputFilename,
                outputSizeBytes: evt.outputSizeBytes ?? prev.outputSizeBytes,
                processingDurationMs: evt.processingDurationMs ?? prev.processingDurationMs,
                expiresAt: evt.expiresAt ?? prev.expiresAt,
                completedAt: new Date().toISOString(),
              }
            : prev,
        );
        void queryClient.invalidateQueries({ queryKey });
      },
      onFailed: (evt) => {
        setLiveMessage(undefined);
        queryClient.setQueryData<JobDetailDto>(queryKey, (prev) =>
          prev
            ? {
                ...prev,
                status: 'failed',
                currentStage: 'failed',
                errorCode: evt.errorCode ?? prev.errorCode,
                errorMessage: evt.errorMessage ?? prev.errorMessage,
              }
            : prev,
        );
        void queryClient.invalidateQueries({ queryKey });
      },
      onCancelled: () => {
        setLiveMessage(undefined);
        queryClient.setQueryData<JobDetailDto>(queryKey, (prev) =>
          prev
            ? {
                ...prev,
                status: 'cancelled',
                currentStage: 'cancelled',
              }
            : prev,
        );
        void queryClient.invalidateQueries({ queryKey });
      },
    });
  }, [isActive, jobId, queryClient, queryKey, triggerSuccess]);

  // Reconcile state & rejoin Socket.IO room when app returns from background
  useEffect(() => {
    if (!jobId) return undefined;
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void queryClient.invalidateQueries({ queryKey });
        if (isActive) {
          jobSocketManager.resubscribeJob(jobId);
        }
      }
    });
    return () => subscription.remove();
  }, [isActive, jobId, queryClient, queryKey]);

  const cancelJob = useCallback(async () => {
    if (!jobId) return;
    setActionError(null);
    setIsCancelling(true);
    try {
      const res = await ConveraApi.cancelJob(jobId);
      if (res.status === 'cancelled') {
        queryClient.setQueryData<JobDetailDto>(queryKey, (prev) =>
          prev ? { ...prev, status: 'cancelled', currentStage: 'cancelled' } : prev,
        );
      }
      await queryClient.invalidateQueries({ queryKey });
    } catch (err) {
      setActionError(mapErrorToUserMessage(err));
    } finally {
      setIsCancelling(false);
    }
  }, [jobId, queryClient, queryKey]);

  const retryJob = useCallback(async (): Promise<boolean> => {
    if (!jobId) return false;
    setActionError(null);
    setIsRetrying(true);
    try {
      const requeued = await ConveraApi.retryJob(jobId);
      queryClient.setQueryData<JobDetailDto>(queryKey, (prev) =>
        prev
          ? {
              ...prev,
              status: requeued.status,
              currentStage: requeued.currentStage,
              errorCode: null,
              errorMessage: null,
            }
          : prev,
      );
      await queryClient.invalidateQueries({ queryKey });
      return true;
    } catch (err) {
      setActionError(mapErrorToUserMessage(err));
      return false;
    } finally {
      setIsRetrying(false);
    }
  }, [jobId, queryClient, queryKey]);

  const downloadAndSave = useCallback(async (): Promise<{ uri: string; mimeType?: string } | null> => {
    if (!jobId) return null;
    setActionError(null);
    setIsDownloading(true);
    setDownloadProgressRatio(0);

    try {
      const info = await ConveraApi.getDownloadInfo(jobId);
      const savedUri = await downloadOutputFile({
        downloadUrl: info.downloadUrl,
        jobId,
        outputFilename: info.outputFilename,
        onProgress: (p) => {
          if (p.totalBytes > 0) {
            setDownloadProgressRatio(Math.min(1, p.bytesWritten / p.totalBytes));
          }
        },
      });

      const currentTool = getToolById(job?.toolId ?? localRecord?.toolId);
      upsertJob({
        jobId,
        toolId: job?.toolId ?? localRecord?.toolId ?? '',
        toolName: currentTool?.name ?? localRecord?.toolName ?? 'Conversion',
        formatPair: currentTool?.formatPair ?? localRecord?.formatPair ?? '',
        originalFilename: job?.originalFilename ?? localRecord?.originalFilename ?? info.outputFilename,
        outputFilename: info.outputFilename,
        outputExtension: currentTool?.outputExtension ?? localRecord?.outputExtension,
        outputSizeBytes: info.sizeBytes,
        localFileUri: savedUri,
        status: 'completed',
        createdAt: job?.createdAt ?? localRecord?.createdAt ?? new Date().toISOString(),
        expiresAt: job?.expiresAt ?? localRecord?.expiresAt,
      });

      triggerLightImpact();
      return { uri: savedUri, mimeType: info.mimeType };
    } catch (err) {
      setActionError(mapErrorToUserMessage(err));
      return null;
    } finally {
      setIsDownloading(false);
      setDownloadProgressRatio(null);
    }
  }, [job, jobId, localRecord, triggerLightImpact, upsertJob]);

  const localFileUri = localRecord?.localFileUri;

  const shareResult = useCallback(async () => {
    setActionError(null);
    try {
      if (localFileUri) {
        await shareOutputFile(localFileUri);
        return;
      }
      const downloaded = await downloadAndSave();
      if (downloaded) {
        await shareOutputFile(downloaded.uri, downloaded.mimeType);
      }
    } catch (err) {
      setActionError(mapErrorToUserMessage(err));
    }
  }, [downloadAndSave, localFileUri]);

  return {
    job,
    localRecord,
    activeStatus,
    activeStage,
    liveMessage,
    serverProgress:
      typeof liveProgress === 'number'
        ? liveProgress
        : typeof job?.progress === 'number'
          ? job.progress
          : undefined,
    socketStatus,
    isPollingFallback: isActive && socketStatus !== 'connected' && wsGraceExpired,
    isLoading: query.isLoading && !localRecord,
    loadError: query.error ? mapErrorToUserMessage(query.error) : null,
    actionError,
    clearActionError: () => setActionError(null),
    refetch: query.refetch,
    isCancelling,
    isRetrying,
    isDownloading,
    downloadProgressRatio,
    cancelJob,
    retryJob,
    downloadAndSave,
    shareResult,
  };
}

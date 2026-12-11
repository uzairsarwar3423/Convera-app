import { useCallback, useMemo, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { useHistoryStore, type RecentJobRecord } from '@/features/history/history.store';
import {
  filterHistoryJobs,
  getEffectiveJobStatus,
  getExpiredJobIds,
  mergeServerAndLocalJobs,
  type HistoryStatusFilter,
} from '@/features/history/history.utils';
import { getToolById } from '@/features/tools/registry';
import { useHaptics } from '@/hooks/use-haptics';
import { ConveraApi } from '@/services/api/convera-api';
import {
  deleteLocalJobFiles,
  downloadOutputFile,
  shareOutputFile,
} from '@/services/files/file-transfer';
import { ApiClientError, mapErrorToUserMessage } from '@/utils/error-mapper';

const PAGE_LIMIT = 20;

export function useHistoryJobs() {
  const queryClient = useQueryClient();
  const { triggerLightImpact, triggerSuccess } = useHaptics();

  const localJobs = useHistoryStore((s) => s.recentJobs);
  const upsertJob = useHistoryStore((s) => s.upsertJob);
  const removeJob = useHistoryStore((s) => s.removeJob);
  const removeJobsByIds = useHistoryStore((s) => s.removeJobsByIds);

  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [isClearingExpired, setIsClearingExpired] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const query = useInfiniteQuery({
    queryKey: ['jobs', 'history', statusFilter] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      ConveraApi.listJobs(
        {
          limit: PAGE_LIMIT,
          cursor: pageParam,
          status: statusFilter === 'all' ? undefined : statusFilter,
        },
        signal,
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const serverItems = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );

  const allMergedJobs = useMemo(
    () => mergeServerAndLocalJobs(serverItems, localJobs),
    [localJobs, serverItems],
  );

  const filteredJobs = useMemo(
    () =>
      filterHistoryJobs(allMergedJobs, {
        statusFilter,
        searchQuery,
      }),
    [allMergedJobs, searchQuery, statusFilter],
  );

  const expiredJobIds = useMemo(() => getExpiredJobIds(allMergedJobs), [allMergedJobs]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const refreshHistory = useCallback(async () => {
    setActionError(null);
    await query.refetch();
  }, [query]);

  const downloadJobOutput = useCallback(
    async (record: RecentJobRecord): Promise<{ uri: string; mimeType?: string } | null> => {
      setActionError(null);
      setBusyJobId(record.jobId);
      try {
        const info = await ConveraApi.getDownloadInfo(record.jobId);
        const savedUri = await downloadOutputFile({
          downloadUrl: info.downloadUrl,
          jobId: record.jobId,
          outputFilename: info.outputFilename,
        });

        const tool = getToolById(record.toolId);
        upsertJob({
          ...record,
          toolName: tool?.name ?? record.toolName,
          formatPair: tool?.formatPair ?? record.formatPair,
          outputFilename: info.outputFilename,
          outputExtension: tool?.outputExtension ?? record.outputExtension,
          outputSizeBytes: info.sizeBytes,
          localFileUri: savedUri,
          status: 'completed',
          expiresAt: info.expiresAt ?? record.expiresAt,
        });
        triggerLightImpact();
        showToast('Saved to device');
        return { uri: savedUri, mimeType: info.mimeType };
      } catch (err) {
        setActionError(mapErrorToUserMessage(err));
        return null;
      } finally {
        setBusyJobId(null);
      }
    },
    [showToast, triggerLightImpact, upsertJob],
  );

  const shareJobOutput = useCallback(
    async (record: RecentJobRecord) => {
      setActionError(null);
      setBusyJobId(record.jobId);
      try {
        if (record.localFileUri) {
          await shareOutputFile(record.localFileUri);
          return;
        }
        const info = await ConveraApi.getDownloadInfo(record.jobId);
        const savedUri = await downloadOutputFile({
          downloadUrl: info.downloadUrl,
          jobId: record.jobId,
          outputFilename: info.outputFilename,
        });
        const tool = getToolById(record.toolId);
        upsertJob({
          ...record,
          outputFilename: info.outputFilename,
          outputExtension: tool?.outputExtension ?? record.outputExtension,
          outputSizeBytes: info.sizeBytes,
          localFileUri: savedUri,
          status: 'completed',
          expiresAt: info.expiresAt ?? record.expiresAt,
        });
        await shareOutputFile(savedUri, info.mimeType);
      } catch (err) {
        setActionError(mapErrorToUserMessage(err));
      } finally {
        setBusyJobId(null);
      }
    },
    [upsertJob],
  );

  const retryFailedJob = useCallback(
    async (record: RecentJobRecord): Promise<boolean> => {
      setActionError(null);
      setBusyJobId(record.jobId);
      try {
        const requeued = await ConveraApi.retryJob(record.jobId);
        upsertJob({
          ...record,
          status: requeued.status,
          errorCode: undefined,
          errorMessage: undefined,
        });
        triggerSuccess();
        showToast('Conversion queued again');
        await queryClient.invalidateQueries({ queryKey: ['jobs', 'history'] });
        return true;
      } catch (err) {
        setActionError(mapErrorToUserMessage(err));
        return false;
      } finally {
        setBusyJobId(null);
      }
    },
    [queryClient, showToast, triggerSuccess, upsertJob],
  );

  const deleteHistoryJob = useCallback(
    async (record: RecentJobRecord): Promise<boolean> => {
      setActionError(null);
      setBusyJobId(record.jobId);
      try {
        try {
          await ConveraApi.deleteJob(record.jobId);
        } catch (err) {
          if (!(err instanceof ApiClientError && err.code === 'JOB_NOT_FOUND')) {
            throw err;
          }
        }

        deleteLocalJobFiles(record.jobId);
        removeJob(record.jobId);
        triggerLightImpact();
        showToast('Job deleted');
        await queryClient.invalidateQueries({ queryKey: ['jobs', 'history'] });
        return true;
      } catch (err) {
        setActionError(mapErrorToUserMessage(err));
        return false;
      } finally {
        setBusyJobId(null);
      }
    },
    [queryClient, removeJob, showToast, triggerLightImpact],
  );

  const clearExpiredJobs = useCallback(async () => {
    if (expiredJobIds.length === 0) return;
    setActionError(null);
    setIsClearingExpired(true);

    try {
      const results = await Promise.allSettled(
        expiredJobIds.map(async (jobId) => {
          try {
            await ConveraApi.deleteJob(jobId);
          } catch (err) {
            if (!(err instanceof ApiClientError && err.code === 'JOB_NOT_FOUND')) {
              throw err;
            }
          }
          deleteLocalJobFiles(jobId);
          return jobId;
        }),
      );

      const deletedIds = results
        .filter((res): res is PromiseFulfilledResult<string> => res.status === 'fulfilled')
        .map((res) => res.value);

      if (deletedIds.length > 0) {
        removeJobsByIds(deletedIds);
        triggerLightImpact();
        showToast(
          deletedIds.length === 1
            ? 'Cleared 1 expired job'
            : `Cleared ${deletedIds.length} expired jobs`,
        );
        await queryClient.invalidateQueries({ queryKey: ['jobs', 'history'] });
      }
    } catch (err) {
      setActionError(mapErrorToUserMessage(err));
    } finally {
      setIsClearingExpired(false);
    }
  }, [expiredJobIds, queryClient, removeJobsByIds, showToast, triggerLightImpact]);

  const hasAnyJobs = allMergedJobs.length > 0;
  const getDisplayStatus = useCallback(
    (record: RecentJobRecord) => getEffectiveJobStatus(record),
    [],
  );

  return {
    jobs: filteredJobs,
    allJobsCount: allMergedJobs.length,
    expiredCount: expiredJobIds.length,
    hasAnyJobs,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    isLoading: query.isLoading && !hasAnyJobs,
    isRefreshing: query.isRefetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    fetchNextPage: query.fetchNextPage,
    loadError: query.error && !hasAnyJobs ? mapErrorToUserMessage(query.error) : null,
    actionError,
    clearActionError: () => setActionError(null),
    toastMessage,
    dismissToast: () => setToastMessage(null),
    busyJobId,
    isClearingExpired,
    refreshHistory,
    downloadJobOutput,
    shareJobOutput,
    retryFailedJob,
    deleteHistoryJob,
    clearExpiredJobs,
    getDisplayStatus,
  };
}

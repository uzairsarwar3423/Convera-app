import type { RecentJobRecord } from '@/features/history/history.store';
import { useHistoryStore } from '@/features/history/history.store';
import {
  getLocalCacheSizeBytes,
  purgeLocalOutputsCache,
} from '@/services/files/file-transfer';
import { formatFileSize } from '@/utils/formatters';

export interface LocalCacheSummary {
  bytes: number;
  formattedSize: string;
  cachedFileCount: number;
}

/**
 * Computes disk usage of cached Convera output files alongside tracked local URIs.
 */
export function calculateLocalCacheSummary(
  jobs: readonly RecentJobRecord[] = useHistoryStore.getState().recentJobs,
): LocalCacheSummary {
  const bytes = getLocalCacheSizeBytes();
  const cachedFileCount = jobs.filter((item) => Boolean(item.localFileUri)).length;

  return {
    bytes,
    formattedSize: formatFileSize(bytes),
    cachedFileCount,
  };
}

/**
 * Deletes cached downloaded output files from disk and clears localFileUri references
 * while preserving conversion history records.
 */
export function purgeLocalCache(): LocalCacheSummary {
  purgeLocalOutputsCache();
  useHistoryStore.getState().clearAllLocalFiles();
  return calculateLocalCacheSummary(useHistoryStore.getState().recentJobs);
}

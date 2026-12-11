import type { RecentJobRecord, ConversionJobStatus } from '@/features/history/history.store';
import { getToolById } from '@/features/tools/registry';
import type { JobDetailDto } from '@/types/api';

export type HistoryStatusFilter = 'all' | 'completed' | 'failed' | 'expired';

export interface HistoryFilterChip {
  id: HistoryStatusFilter;
  label: string;
}

export const HISTORY_FILTER_CHIPS: readonly HistoryFilterChip[] = [
  { id: 'all', label: 'All' },
  { id: 'completed', label: 'Completed' },
  { id: 'failed', label: 'Failed' },
  { id: 'expired', label: 'Expired' },
];

export function isRecordExpired(record: RecentJobRecord, nowMs = Date.now()): boolean {
  if (record.status === 'expired') {
    return true;
  }
  if (!record.expiresAt) {
    return false;
  }
  const expiryMs = Date.parse(record.expiresAt);
  return Number.isFinite(expiryMs) && expiryMs <= nowMs;
}

export function getEffectiveJobStatus(
  record: RecentJobRecord,
  nowMs = Date.now(),
): ConversionJobStatus {
  if (record.status === 'completed' && isRecordExpired(record, nowMs)) {
    return 'expired';
  }
  return record.status;
}

export function mapBackendJobToRecord(
  dto: JobDetailDto,
  existing?: RecentJobRecord,
  nowMs = Date.now(),
): RecentJobRecord {
  const tool = getToolById(dto.toolId);
  const expiresMs = dto.expiresAt ? Date.parse(dto.expiresAt) : NaN;
  const expired =
    dto.isExpired ||
    dto.status === 'expired' ||
    (dto.status === 'completed' && Number.isFinite(expiresMs) && expiresMs <= nowMs);

  return {
    jobId: dto.jobId,
    toolId: dto.toolId,
    toolName: tool?.name ?? existing?.toolName ?? dto.toolId,
    formatPair: tool?.formatPair ?? existing?.formatPair ?? '',
    originalFilename: dto.originalFilename,
    outputFilename: dto.outputFilename ?? existing?.outputFilename,
    outputExtension: tool?.outputExtension ?? existing?.outputExtension,
    outputSizeBytes: dto.outputSizeBytes ?? existing?.outputSizeBytes,
    localFileUri: existing?.localFileUri,
    status: expired ? 'expired' : dto.status,
    createdAt: dto.createdAt,
    expiresAt: dto.expiresAt,
    errorCode: dto.errorCode ?? undefined,
    errorMessage: dto.errorMessage ?? undefined,
  };
}

/**
 * Merges paginated server jobs with local cached records so local output URIs survive server syncs
 * and recently cached jobs remain visible offline without fake placeholder records.
 */
export function mergeServerAndLocalJobs(
  serverItems: readonly JobDetailDto[],
  localJobs: readonly RecentJobRecord[],
  nowMs = Date.now(),
): RecentJobRecord[] {
  const localById = new Map<string, RecentJobRecord>();
  for (const item of localJobs) {
    localById.set(item.jobId, item);
  }

  const mergedById = new Map<string, RecentJobRecord>();

  for (const dto of serverItems) {
    const existing = localById.get(dto.jobId);
    mergedById.set(dto.jobId, mapBackendJobToRecord(dto, existing, nowMs));
  }

  for (const local of localJobs) {
    if (!mergedById.has(local.jobId)) {
      mergedById.set(local.jobId, {
        ...local,
        status: getEffectiveJobStatus(local, nowMs),
      });
    }
  }

  return Array.from(mergedById.values()).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
}

export function filterHistoryJobs(
  jobs: readonly RecentJobRecord[],
  options: {
    statusFilter: HistoryStatusFilter;
    searchQuery: string;
    nowMs?: number;
  },
): RecentJobRecord[] {
  const nowMs = options.nowMs ?? Date.now();
  const normalizedSearch = options.searchQuery.trim().toLowerCase();

  return jobs.filter((job) => {
    const effectiveStatus = getEffectiveJobStatus(job, nowMs);
    if (options.statusFilter !== 'all' && effectiveStatus !== options.statusFilter) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    const haystack = [
      job.originalFilename,
      job.outputFilename ?? '',
      job.toolName,
      job.toolId,
      job.formatPair,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedSearch);
  });
}

export function getExpiredJobIds(jobs: readonly RecentJobRecord[], nowMs = Date.now()): string[] {
  return jobs
    .filter((job) => getEffectiveJobStatus(job, nowMs) === 'expired')
    .map((job) => job.jobId);
}
